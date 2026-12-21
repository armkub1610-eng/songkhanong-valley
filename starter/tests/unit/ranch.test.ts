import { describe, expect, it } from 'vitest'
import { PEN } from '../../src/data/animals'
import { ITEMS, baseItem } from '../../src/data/items'
import { penSlot, shownAnimals } from '../../src/render/herd'
import { animalNeed, buyAnimal, collect, createRanch, feedHouse, missingGear, petAnimal, readRanch, setOutside, useBreeding, useMedicine, type Ranch } from '../../src/sim/animals'
import { createInventory } from '../../src/sim/inventory'
import { nextMorning } from '../../src/sim/overnight'
import { toSave, validateSave } from '../../src/sim/save'
import { buyForRanch, shopOffers } from '../../src/sim/shop'
import { createNewGame, type GameState } from '../../src/sim/state'
import { isWalkable } from '../../src/world/geometry'
import { getZone } from '../../src/world/zones'

const WAKE = { vitals: { energy: 100, energyMax: 100, fatigue: 0 }, wakeMinute: 360, fee: 0 } as never
const game = (): GameState => createNewGame([], 'z01-farm', 0, 6, 7)
const bought = (r: Ranch, kind: 'hen' | 'cow' | 'sheep') => {
  const b = buyAnimal(r, kind, 1e6)
  if (!b.ok) throw new Error(b.error)
  return b.ranch
}

describe('สัตว์เข้าเกม (เฟส 6)', () => {
  it('ร้าน: เล้าเดชขายไก่และอาหารไก่ คอกบัวผันขายวัว แกะ และฝากลมใต้ อู่ขายเครื่องมือครั้งเดียว', () => {
    const inv = createInventory()
    let r = createRanch()
    const ids = (shop: string) => shopOffers(shop, 'spring', inv, {}, r).map((o) => o.id)
    expect(ids('coop')).toEqual(['animal:hen', 'supply:chickenfeed', 'supply:medicine'])
    expect(ids('ranch')).toEqual(expect.arrayContaining(['animal:horse', 'animal:cow', 'animal:sheep', 'supply:hay', 'supply:medicine', 'supply:breeding']))
    expect(ids('smith')).toEqual(['gear:brush', 'gear:pail', 'gear:shears'])
    const buy = (shop: string, id: string, qty = 1, money = 1e5) => {
      const res = buyForRanch(shopOffers(shop, 'spring', inv, {}, r).find((o) => o.id === id)!, qty, r, 0, money)!
      if (res.ok) r = res.ranch
      return res
    }
    expect(buy('coop', 'animal:hen', 1, 1199)).toEqual({ ok: false, error: 'money' })
    expect(buy('coop', 'animal:hen')).toMatchObject({ ok: true, money: 1e5 - 1200 })
    expect(buy('coop', 'supply:chickenfeed', 2)).toMatchObject({ ok: true, money: 1e5 - 100 })
    expect(r.supplies.chickenfeed).toBe(10)
    expect(buy('ranch', 'supply:hay', 3)).toMatchObject({ ok: true, hay: 15 })
    expect(buy('smith', 'gear:pail')).toMatchObject({ ok: true })
    expect(ids('smith')).not.toContain('gear:pail')
    expect(buy('ranch', 'animal:horse')).toMatchObject({ ok: true, money: 1e5 })
    expect(ids('ranch')).not.toContain('animal:horse')
    for (let i = 0; i < 4; i++) buy('coop', 'animal:hen')
    expect(buy('coop', 'animal:hen')).toEqual({ ok: false, error: 'house' })
  })

  it('เลี้ยงวัวผ่านวงจรข้ามคืนจริงจนได้นมเกรดดี และผลผลิตทุกเกรดขายได้', () => {
    let s = game()
    s = { ...s, ranch: { ...bought(createRanch(), 'cow'), gear: { brush: true, pail: true, shears: true } }, hay: 99 }
    let item = ''
    for (let d = 0; d < 40 && item !== 'milk-good'; d++) {
      const got = collect(s.ranch, 'a1')
      if (got) (item = got.item), (s = { ...s, ranch: got.ranch })
      const fed = feedHouse(setOutside(petAnimal(s.ranch, 'a1'), 'barn', false), 'barn', s.hay)
      s = nextMorning({ ...s, ranch: fed.ranch, hay: s.hay - fed.used }, WAKE, 'sun').state
    }
    expect(item).toBe('milk-good')
    expect(ITEMS[item].sell).toBe(140)
    expect(baseItem('milk-good')).toBe('milk')
    expect(ITEMS['egg-gold'].sell).toBe(140)
    expect(ITEMS['egg-good']).toBeUndefined()
  })

  it('หิว 2 วันป่วย ใช้ยาหาย; ไม่มียารักษาไม่ได้', () => {
    let s: GameState = { ...game(), ranch: bought(createRanch(), 'hen') }
    for (let d = 0; d < 3; d++) s = nextMorning(s, WAKE, 'sun').state
    expect(animalNeed(s.ranch.animals[0])).toBe('sick')
    expect(useMedicine(s.ranch, 'a1')).toBeNull()
    const cured = useMedicine({ ...s.ranch, supplies: { ...s.ranch.supplies, medicine: 1 } }, 'a1')!
    expect(cured.animals[0].sickDays).toBe(0)
    expect(cured.supplies.medicine).toBe(0)
  })

  it('โหมดง่ายถูกรับไปรักษา โหมดยากตาย', () => {
    const run = (hard: boolean) => {
      let s: GameState = { ...game(), ranch: bought(createRanch(), 'hen') }
      const seen = { taken: 0, died: 0 }
      for (let d = 0; d < 8; d++) {
        const r = nextMorning(s, WAKE, 'sun', hard)
        s = r.state
        seen.taken += r.report.animals.taken.length
        seen.died += r.report.animals.died.length
      }
      return seen
    }
    expect(run(false)).toEqual({ taken: 1, died: 0 })
    expect(run(true)).toEqual({ taken: 0, died: 1 })
  })

  it('ผสมพันธุ์ใช้ยาในตู้ และได้ลูกหลัง 20 วัน', () => {
    let r = bought(createRanch(), 'sheep')
    expect(useBreeding(r, 'a1')).toBeNull()
    r = useBreeding({ ...r, supplies: { ...r.supplies, breeding: 1 } }, 'a1')!
    expect(r.supplies.breeding).toBe(0)
    let s: GameState = { ...game(), ranch: r }
    for (let d = 0; d < 20; d++) s = nextMorning({ ...s, ranch: feedHouse(s.ranch, 'barn', 9).ranch }, WAKE, 'sun').state
    expect(s.ranch.animals.map((a) => a.age === 0)).toEqual([false, true])
  })

  it('เครื่องมือที่ขาดและสิ่งที่ต้องทำก่อน', () => {
    const r = bought(createRanch(), 'cow')
    expect(missingGear(r, r.animals[0])).toBe('pail')
    expect(missingGear(bought(createRanch(), 'hen'), bought(createRanch(), 'hen').animals[0])).toBeNull()
    expect(animalNeed(r.animals[0])).toBe('pet')
  })

  it('เซฟ: เก็บคอกครบ เซฟก่อนเฟส 6 ได้คอกว่าง และตัวที่รูปร่างผิดถูกทิ้ง', () => {
    const s: GameState = { ...game(), ranch: bought(bought(createRanch(), 'hen'), 'cow') }
    expect(validateSave(JSON.parse(JSON.stringify(toSave(s)))).state.ranch).toEqual(s.ranch)
    const old = JSON.parse(JSON.stringify(toSave(s)))
    delete old.state.ranch
    expect(validateSave(old).state.ranch).toEqual(createRanch())
    const r = readRanch({ animals: [{ id: 'a7', kind: 'hen', name: 'แดง' }, { id: 'a7', kind: 'cow' }, { id: 'x', kind: 'hen' }, { id: 'a9', kind: 'toString' }, null] })
    expect(r.animals.map((a) => a.id)).toEqual(['a7'])
    expect(r.nextId).toBe(8)
  })

  it('คอกในฉาก: ทุกช่องอยู่ในที่ที่เดินถึง และตัวที่ป่วยแสดงก่อนเมื่อเกินจำนวน', () => {
    const zone = getZone('z01-farm')
    for (let i = 0; i < PEN.shown; i++) expect(isWalkable(zone, ...penSlot(i, zone.pen)), `ช่อง ${i}`).toBe(true)
    let r: Ranch = { ...createRanch(), level: { coop: 2, barn: 2 } }
    for (let i = 0; i < 10; i++) r = bought(r, 'hen')
    for (let i = 0; i < 5; i++) r = bought(r, 'cow')
    r.animals[14].sickDays = 1
    const shown = shownAnimals(r.animals)
    expect(shown).toHaveLength(PEN.shown)
    expect(shown.map((a) => a.id)).toContain('a15')
  })
})
