import { describe, expect, it } from 'vitest'
import { ITEMS } from '../../src/data/items'
import { SPRING } from '../../src/data/spring'
import { createClock, dayIndexOf } from '../../src/sim/clock'
import { countOf, createInventory, pickUp } from '../../src/sim/inventory'
import { toSave, validateSave } from '../../src/sim/save'
import { createSpring, dropEgg, eggsReady, eggWait, readSpring, springOpen, stepSoak, takeEggs, waterfallVolume, whoSoaks } from '../../src/sim/spring'
import { createNewGame } from '../../src/sim/state'

const tired = { energy: 10, energyMax: 100, fatigue: 60 }
const empty = () => ({ ...createInventory(), handItem: null })

describe('บ่อน้ำอุ่น', () => {
  it('3 วินาทีจริง = 30 นาทีในเกม พลัง +30 ล้า −20 และแบ่งเฟรมย่อยแล้วได้เท่ากัน', () => {
    const c = createClock(0, 600)
    const once = stepSoak(c, tired, 3)
    expect(once).toMatchObject({ clock: { minute: 630 }, vitals: { energy: 40, fatigue: 40 }, closed: false })
    let s = { clock: c, vitals: tired }
    for (let i = 0; i < 180; i++) s = stepSoak(s.clock, s.vitals, 1 / 60)
    expect(s.clock.minute).toBeCloseTo(630)
    expect(s.vitals.energy).toBeCloseTo(40)
  })
  it('หน้าหนาวฟื้นเพิ่ม 50% ไม่เกินเต็ม ไม่ต่ำกว่า 0', () => {
    const c = createClock(dayIndexOf(1, 3, 5), 600)
    expect(stepSoak(c, tired, 3).vitals).toMatchObject({ energy: 55, fatigue: 30 })
    expect(stepSoak(c, tired, 60).vitals).toMatchObject({ energy: 100, fatigue: 0 })
  })
  it('เปิด 06:00–24:00 แช่ถึงเที่ยงคืนแล้วต้องลุก เวลาไม่เลย', () => {
    expect([359, 360, 1439, 1440, 1500].map(springOpen)).toEqual([false, true, true, false, false])
    const s = stepSoak(createClock(0, 1430), tired, 3)
    expect(s).toMatchObject({ closed: true, clock: { minute: 1440 } })
    expect(s.vitals.energy).toBeCloseTo(20) // ได้ตามเวลาที่แช่จริง 10 นาที
  })
  it('ไข่สุกใน 1 ชั่วโมงในเกม ข้ามคืนได้ เซฟแล้วไม่หาย', () => {
    const c = createClock(0, 1000)
    let inv = pickUp(empty(), 'egg', 2).inv
    let s = createSpring()
    for (let i = 0; i < 2; i++) ({ spring: s, inv } = dropEgg(s, inv, c)!)
    expect(countOf(inv, 'egg')).toBe(0)
    expect(dropEgg(s, inv, c)).toBeNull()
    expect(eggWait(s, c)).toBe(60)
    expect(takeEggs(s, inv, { ...c, minute: 1059 }).taken).toBe(0)
    const g = createNewGame([], 'z01-farm', 0, 6, 1)
    g.life.spring = s
    s = validateSave(JSON.parse(JSON.stringify(toSave(g)))).state.life.spring
    const tomorrow = createClock(1, 360)
    expect(eggsReady(s, tomorrow)).toBe(2)
    const r = takeEggs(s, inv, tomorrow)
    expect(r).toMatchObject({ taken: 2, spring: { eggs: [] } })
    expect(countOf(r.inv, SPRING.eggItem)).toBe(2)
    expect(ITEMS[SPRING.eggItem]).toBeTruthy()
  })
  it('ถือไม่ไหว: ไข่คงอยู่ในบ่อ', () => {
    const full = { ...empty(), handItem: { id: 'wood', count: 1 }, items: [{ id: 'radish', count: 99 }, { id: 'corn', count: 99 }] }
    expect(takeEggs({ eggs: [0, 9e9] }, full, createClock(0, 700))).toMatchObject({ taken: 0, spring: { eggs: [0, 9e9] } })
  })
  it('ชาวบ้านแช่ตอนเย็นวันแดด ไม่แช่วันฝนหรือตอนทำงาน', () => {
    expect(whoSoaks(1, 18.5 * 60, 'sun').sort()).toEqual(['ing', 'nuan', 'pan'])
    expect(whoSoaks(1, 17.2 * 60, 'sun')).toEqual(['ing'])
    expect(whoSoaks(1, 18.5 * 60, 'rain')).toEqual([])
    expect(whoSoaks(1, 12 * 60, 'sun')).toEqual([])
  })
  it('เสียงน้ำตกดังขึ้นเมื่อเข้าใกล้', () => {
    expect(waterfallVolume(1)).toBe(1)
    expect(waterfallVolume(30)).toBe(0)
    expect(waterfallVolume(8)).toBeGreaterThan(waterfallVolume(14))
  })
  it('เซฟเก่าไม่มีช่อง life และข้อมูลเสียถูกทิ้ง', () => {
    const old = JSON.parse(JSON.stringify(toSave(createNewGame([], 'z01-farm', 0, 6, 1))))
    delete old.state.life
    expect(validateSave(old).state.life.spring).toEqual({ eggs: [] })
    expect(readSpring({ eggs: ['x', 5, null] })).toEqual({ eggs: [5] })
  })
})
