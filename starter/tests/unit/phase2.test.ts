import { describe, expect, it } from 'vitest'
import { CALENDAR, FESTIVAL_DAYS, SEASONS } from '../../src/data/calendar'
import { ENERGY, MONEY, SLEEP } from '../../src/data/energy'
import { WEATHER_CHANCE, WEATHERS } from '../../src/data/weather'
import { advanceClock, createClock, dateOf, dayIndexOf, formatDate, formatTime, hourOf, isFestival } from '../../src/sim/clock'
import { addFatigue, collapse, condition, createVitals, sleep, spendForTool } from '../../src/sim/energy'
import { nextMorning } from '../../src/sim/overnight'
import { createPlot } from '../../src/sim/plot'
import { loadAnySave, migrateV2, SaveError, toSave, validateSave } from '../../src/sim/save'
import { createNewGame } from '../../src/sim/state'
import { isStormy, isWet, toolCostMultiplier, weatherOn } from '../../src/sim/weather'

describe('นาฬิกาและปฏิทิน (4.1)', () => {
  it('30 วัน/ฤดู 4 ฤดู 120 วัน/ปี 7 วัน/สัปดาห์', () => {
    expect(dateOf(0)).toMatchObject({ year: 1, season: 'spring', day: 1, weekday: 0 })
    expect(dateOf(29)).toMatchObject({ season: 'spring', day: 30 })
    expect(dateOf(30)).toMatchObject({ season: 'summer', day: 1 })
    expect(dateOf(119)).toMatchObject({ year: 1, season: 'winter', day: 30 })
    expect(dateOf(120)).toMatchObject({ year: 2, season: 'spring', day: 1 })
    expect(dateOf(7).weekday).toBe(0)
    expect(dayIndexOf(2, 1, 5)).toBe(120 + 30 + 4)
    expect(dateOf(dayIndexOf(3, 3, 30))).toMatchObject({ year: 3, season: 'winter', day: 30 })
    expect(formatDate(0)).toBe('ปี 1 · ใบไม้ผลิ 1 จ.')
    expect(formatDate(36)).toBe('ปี 1 · ร้อน 7 อ.')
  })
  it('ตื่น 06:00 และ 1 นาทีเกม = 0.7 วินาทีจริง (06:00–24:00 ≈ 12.6 นาที)', () => {
    const c = createClock()
    expect(formatTime(c.minute)).toBe('06:00')
    expect(advanceClock(c, 0.7).clock.minute).toBeCloseTo(361, 6)
    const toMidnight = (CALENDAR.midnight - CALENDAR.wakeMinute) * CALENDAR.realSecondsPerMinute
    expect(toMidnight / 60).toBeCloseTo(12.6, 6)
    expect(advanceClock(c, toMidnight).clock.minute).toBeCloseTo(1440, 6)
    expect(hourOf({ dayIndex: 0, minute: 1500 })).toBe(1) // 01:00 หลังเที่ยงคืน
    expect(formatTime(1500)).toBe('01:00')
  })
  it('หลังเที่ยงคืนนับชั่วโมงที่ผ่าน และ 05:00 ล้มหลับ', () => {
    let c = { dayIndex: 0, minute: 1430 }
    let t = advanceClock(c, 0.7 * 20) // 23:50 → 00:10
    expect(t.lateHours).toBe(0)
    c = t.clock
    t = advanceClock(c, 0.7 * 60) // → 01:10 ผ่าน 01:00
    expect(t.lateHours).toBe(1)
    expect(t.collapsed).toBe(false)
    t = advanceClock(t.clock, 0.7 * 600)
    expect(t.clock.minute).toBe(CALENDAR.collapseMinute)
    expect(t.collapsed).toBe(true)
    expect(t.lateHours).toBe(4) // 02:00 03:00 04:00 05:00
    expect(advanceClock(createClock(), 0.7, CALENDAR.fastMultiplier).clock.minute).toBeCloseTo(420, 6) // ?fast=1
  })
})

describe('อากาศ (4.2)', () => {
  it('ตารางแต่ละฤดูรวมกัน 100 และใช้อากาศที่รู้จัก', () => {
    for (const s of SEASONS) {
      const row = WEATHER_CHANCE[s]
      expect(Object.values(row).reduce((a, b) => a + b, 0)).toBe(100)
      for (const k of Object.keys(row)) expect(WEATHERS).toContain(k)
    }
  })
  it('seed เดียวกันได้อากาศเดิม (พยากรณ์ล่วงหน้าได้) และสัดส่วนใกล้ตาราง', () => {
    expect(weatherOn(42, 17)).toBe(weatherOn(42, 17))
    const count: Record<string, number> = {}
    const N = 4000
    for (let seed = 0; seed < N; seed++) {
      const w = weatherOn(seed, 35) // ฤดูร้อนวันที่ 6 (ไม่ใช่เทศกาล)
      count[w] = (count[w] ?? 0) + 1
    }
    expect(count.sun / N).toBeGreaterThan(0.74)
    expect(count.sun / N).toBeLessThan(0.82)
    expect(count.rain / N).toBeGreaterThan(0.11)
    expect(count.storm / N).toBeGreaterThan(0.05)
    expect(count.storm / N).toBeLessThan(0.11)
    expect(count.fog).toBeUndefined() // หมอกลงมีเฉพาะฤดูหนาว
  })
  it('วันเทศกาลบังคับแดด', () => {
    for (const [si, s] of SEASONS.entries())
      for (const day of FESTIVAL_DAYS[s]) {
        const idx = dayIndexOf(1, si, day)
        expect(isFestival(idx)).toBe(true)
        for (let seed = 0; seed < 40; seed++) expect(weatherOn(seed, idx)).toBe('sun')
      }
  })
  it('ผลของอากาศ', () => {
    expect(isWet('rain')).toBe(true)
    expect(isWet('sun')).toBe(false)
    expect(isStormy('storm')).toBe(true)
    expect(isStormy('fog')).toBe(false)
    expect(toolCostMultiplier('rain')).toBe(1.5)
    expect(toolCostMultiplier('sun')).toBe(1)
  })
})

describe('พลังและความล้า (4.3)', () => {
  it('หักพลังตามเครื่องมือ ฝนเปลืองขึ้น 1.5 เท่า', () => {
    const v = createVitals()
    expect(v).toEqual({ energy: 100, energyMax: 100, fatigue: 0 })
    expect(spendForTool(v, 'hoe').vitals.energy).toBe(98)
    expect(spendForTool(v, 'can', 1.5).vitals.energy).toBe(97)
    expect(spendForTool(v, 'sow').vitals.energy).toBe(99)
    expect(createVitals(3).energyMax).toBe(130)
    expect(createVitals(99).energyMax).toBe(ENERGY.hardMax)
  })
  it('พลังหมดแล้วฝืน: ความล้า +2 ต่อครั้ง ถึง 100 หมดสติ', () => {
    let v = { energy: 1, energyMax: 100, fatigue: 0 }
    let r = spendForTool(v, 'hoe')
    expect(r.strained).toBe(true)
    expect(r.vitals).toMatchObject({ energy: 0, fatigue: 2 })
    v = { ...r.vitals, fatigue: 98 }
    r = spendForTool(v, 'hoe')
    expect(r.collapsed).toBe(true)
    expect(addFatigue({ energy: 5, energyMax: 100, fatigue: 0 }, ENERGY.lateHourFatigue).vitals.fatigue).toBe(8)
  })
  it('สัญญาณจากตัวละคร', () => {
    expect(condition({ energy: 80, energyMax: 100, fatigue: 0 })).toBe('fine')
    expect(condition({ energy: 50, energyMax: 100, fatigue: 0 })).toBe('sweat')
    expect(condition({ energy: 25, energyMax: 100, fatigue: 0 })).toBe('pant')
    expect(condition({ energy: 0, energyMax: 100, fatigue: 0 })).toBe('spent')
  })
  it('นอนก่อนตี 2 เต็ม, หลังตี 2 ตื่นสายพลังไม่เต็ม, หมดสติเสียค่ารักษา', () => {
    const tired = { energy: 10, energyMax: 100, fatigue: 60 }
    expect(sleep(tired, 22 * 60, 360)).toEqual({ vitals: { energy: 100, energyMax: 100, fatigue: 0 }, wakeMinute: 360, fee: 0 })
    const late = sleep(tired, 26 * 60 + 30, 360)
    expect(late.wakeMinute).toBe(SLEEP.lateWakeMinute)
    expect(late.vitals).toEqual({ energy: 70, energyMax: 100, fatigue: 18 })
    expect(collapse(tired, 1000)).toEqual({ vitals: { energy: 50, energyMax: 100, fatigue: 0 }, wakeMinute: 600, fee: 150 })
    expect(collapse(tired, 40).fee).toBe(40) // ไม่เก็บเกินเงินที่มี
  })
})

const fresh = (seed = 1) =>
  createNewGame(
    [createPlot('p1'), createPlot('p2', 'chili', 0, true, true), createPlot('p3', 'eggplant', 2, true, false), createPlot('p4', 'chili', 3, true, true)],
    'z01-farm',
    0,
    6,
    seed,
  )
const wakeFull = (s: ReturnType<typeof fresh>) => sleep(s.vitals, 22 * 60, CALENDAR.wakeMinute)
/** หา seed ที่วัน dayIndex เป็นอากาศที่ต้องการ */
const seedWith = (dayIndex: number, want: string) => {
  for (let seed = 1; seed < 5000; seed++) if (weatherOn(seed, dayIndex) === want) return seed
  throw new Error('ไม่พบ seed')
}

describe('ข้ามคืน (4.4)', () => {
  it('พืชโตวันละขั้นเฉพาะแปลงที่รด เช้าวันแดดดินกลับแห้ง', () => {
    const seed = [...Array(3000).keys()].find((s) => weatherOn(s, 2) === 'sun' && weatherOn(s, 3) === 'sun')! // วันที่ 3→4 แดดทั้งคู่
    const s0 = { ...fresh(seed), clock: { dayIndex: 2, minute: 1300 } }
    const { state, report } = nextMorning(s0, wakeFull(s0))
    expect(state.clock).toEqual({ dayIndex: 3, minute: 360 })
    const by = Object.fromEntries(state.plots.map((p) => [p.id, p]))
    expect(by.p2.growth).toBe(1) // รดแล้ว → โต 1 วัน
    expect(by.p3.growth).toBe(6) // ไม่ได้รด → ไม่โต (มะเขือระยะ 2 ≈ วันที่ 6 จาก 9)
    expect(by.p4.stage).toBe(3) // สุกแล้วไม่เกิน
    expect(state.plots.every((p) => !p.wet)).toBe(true)
    expect(report.grown).toEqual(['p2'])
    expect(report.weather).toBe('sun')
    expect(state.vitals.energy).toBe(100)
  })
  it('วันฝน: โตเองโดยไม่ต้องรด และเช้าวันฝนดินเปียก', () => {
    const seed = seedWith(2, 'rain')
    const s0 = { ...fresh(seed), clock: { dayIndex: 2, minute: 1300 } }
    const { state } = nextMorning(s0, wakeFull(s0))
    expect(state.plots.find((p) => p.id === 'p3')!.growth).toBe(7) // ฝนรดให้ → โตโดยไม่ต้องรด
    const seed2 = seedWith(3, 'rain')
    const s1 = { ...fresh(seed2), clock: { dayIndex: 2, minute: 1300 } }
    expect(nextMorning(s1, wakeFull(s1)).state.plots.filter((p) => p.crop).every((p) => p.wet)).toBe(true)
  })
  it('พายุทำลายพืชไม่เกินราว 10% ของแปลง', () => {
    const day = 30 + 5 // ฤดูร้อนวันที่ 6
    const seed = seedWith(day, 'storm')
    const plots = Array.from({ length: 400 }, (_, i) => createPlot(`q${i}`, 'chili', 1, true, true))
    const s0 = { ...createNewGame(plots, 'z01-farm', 0, 6, seed), clock: { dayIndex: day, minute: 1300 } }
    const { report, state } = nextMorning(s0, wakeFull(s0))
    expect(report.damaged.length).toBeGreaterThan(15)
    expect(report.damaged.length).toBeLessThan(65)
    expect(state.plots.filter((p) => !p.crop)).toHaveLength(report.damaged.length)
  })
  it('หมดสติ: หักค่ารักษาและตื่น 10:00', () => {
    const s0 = { ...fresh(), money: 500, clock: { dayIndex: 0, minute: CALENDAR.collapseMinute } }
    const { state, report } = nextMorning(s0, collapse(s0.vitals, s0.money))
    expect(state.money).toBe(350)
    expect(state.clock).toEqual({ dayIndex: 1, minute: 600 })
    expect(report.fee).toBe(150)
  })
  it('นอนก่อน 17:00: ชิดยังมาเก็บกล่องส่งของของวันนั้น', () => {
    const base = fresh(seedWith(2, 'sun'))
    const s0 = { ...base, clock: { dayIndex: 2, minute: 14 * 60 }, shipping: { ...base.shipping, box: [{ id: 'chili', count: 4 }] } }
    const { state, report } = nextMorning(s0, wakeFull(s0))
    expect(report.shipped).toBe(200)
    expect(state.money).toBe(MONEY.start + 200)
    expect(state.shipping.box).toEqual([])
    expect(state.shipping.shipped).toEqual({ chili: 4 })
  })
  it('เล่นข้ามหนึ่งฤดู (30 คืน): ถึงฤดูร้อน ไม่มีสถานะผิด', () => {
    let s = fresh(7)
    for (let i = 0; i < 30; i++) {
      s = { ...s, plots: s.plots.map((p) => (p.crop ? { ...p, wet: true } : p)) } // รดทุกวัน
      s = nextMorning(s, wakeFull(s)).state
      expect(validateSave(JSON.parse(JSON.stringify(toSave(s)))).state.clock.dayIndex).toBe(i + 1)
    }
    expect(dateOf(s.clock.dayIndex)).toMatchObject({ year: 1, season: 'summer', day: 1 })
    // พริกเป็นพืชฤดูร้อน → อยู่ต่อและสุก; มะเขือ (พืชฤดูใบไม้ร่วง) เหี่ยวตอนเปลี่ยนฤดู
    expect(s.plots.filter((p) => p.crop === 'chili').every((p) => p.stage === 3 && !p.withered)).toBe(true)
    expect(s.plots.find((p) => p.crop === 'eggplant')!.withered).toBe(true)
  })
})

/** เซฟรุ่น 2 ตัวอย่าง: โครงตาม ze() ของเกมต้นฉบับ (readable/game.mjs 34225) */
const v2Sample = () => ({
  version: 2,
  atlas: { seen: [1, 2] },
  activity: { mined: [0, 0, 0, 0, 0, 0], gems: 2, fish: [1, 0, 3], meals: [0, 1, 0, 0], rod: 1 },
  legacy: { promise: 1, chapter: 2, cleared: 3, sold: 40, room: true, festival: 1, ore: 0, mined: 0, blessing: 0, verdict: 0, wedding: false },
  ranch: { pets: [{ kind: 0, name: 'ข้าวตัง', hearts: 30 }], food: [2, 1, 0] },
  visit: [0, 0, 0, 0, 0],
  visitDay: [0, 0, 0, 0, 0],
  fair: 2,
  nurse: 0,
  rowing: false,
  area: 0,
  extra: 1,
  step: 0,
  finished: false,
  name: 'ต้น',
  female: true,
  x: -3.5,
  z: 2.25,
  day: 37,
  time: 615,
  energy: 64,
  cash: 285,
  quest: 2,
  open: true,
  bag: [3, 0, 7],
  plots: [
    { tilled: false, crop: -1, wet: false, growth: 0 },
    { tilled: true, crop: 1, wet: true, growth: 90 },
    { tilled: true, crop: 0, wet: false, growth: 25 },
    { tilled: true, crop: 2, wet: true, growth: 39 },
    ...Array.from({ length: 8 }, () => ({ tilled: true, crop: -1, wet: false, growth: 0 })),
  ],
  event: [true, false, false, false, false],
  love: [45, 0, 100, 12, 60],
  talk: [37, 0, 0, 0, 0],
  gift: [0, 0, 0, 0, 0],
  date: 2,
  spouse: -1,
})

describe('เซฟรุ่น 3 และการย้ายเซฟรุ่น 2 (13.4)', () => {
  it('ย้ายเซฟรุ่น 2: วัน เวลา พลัง เงิน+ชดเชย กระเป๋า แปลง 12 ช่อง หัวใจ ×7', () => {
    const save = migrateV2(v2Sample(), '2026-12-19T00:00:00.000Z')
    expect(save.version).toBe(3)
    const s = save.state
    expect(dateOf(s.clock.dayIndex)).toMatchObject({ year: 1, season: 'summer', day: 7 }) // วันที่ 37 ของเดิม
    expect(formatTime(s.clock.minute)).toBe('10:15')
    expect(s.vitals).toEqual({ energy: 64, energyMax: 100, fatigue: 0 })
    expect(s.money).toBe(285 + MONEY.migrationBonus)
    // กระเป๋านับจำนวนของเดิม → ช่องกระเป๋า (เครื่องมือ 3 ชิ้นติดมา มือว่าง)
    expect(s.inventory.items).toEqual([{ id: 'chili', count: 3 }, { id: 'lemongrass', count: 7 }])
    expect(s.inventory.handItem).toBeNull()
    expect([s.inventory.handTool, ...s.inventory.tools].sort()).toEqual(['can', 'hoe', 'sickle'])
    expect(s.shipping.box).toEqual([])
    expect(s.plots).toHaveLength(12)
    expect(s.plots.map((p) => p.id)).toEqual(Array.from({ length: 12 }, (_, i) => `p${i + 1}`))
    expect(s.plots[0]).toEqual({ id: 'p1', tilled: false, wet: false, crop: null, stage: 0 })
    expect(s.plots[1]).toEqual({ id: 'p2', tilled: true, wet: true, crop: 'eggplant', stage: 3 }) // โตเต็ม 90/90
    expect(s.plots[2]).toEqual({ id: 'p3', tilled: true, wet: false, crop: 'chili', stage: 1 }) // 25/60
    expect(s.plots[3]).toEqual({ id: 'p4', tilled: true, wet: true, crop: 'lemongrass', stage: 2 }) // 39/40
    expect(s.hearts).toEqual({ maprang: 315, busaba: 700, phakin: 84, ploy: 420 })
    expect(s.player).toEqual({ zone: 'z01-farm', x: -3.5, z: 2.25 })
  })
  it('ข้อมูลเดิมที่ยังไม่มีระบบรองรับไม่หาย (เนื้อเรื่อง สัตว์ เหมือง เทศกาล ชื่อ ประตูน้ำ)', () => {
    const save = migrateV2(v2Sample())
    expect(save.v2).toMatchObject({
      name: 'ต้น',
      female: true,
      quest: 2,
      open: true,
      fair: 2,
      extra: 1,
      date: 2,
      legacy: { chapter: 2, sold: 40, room: true },
      ranch: { pets: [{ name: 'ข้าวตัง' }] },
      activity: { gems: 2, rod: 1 },
      event: [true, false, false, false, false],
    })
    for (const k of ['day', 'cash', 'plots', 'bag', 'love']) expect(save.v2).not.toHaveProperty(k)
  })
  it('รุ่น 1: เลื่อนพิกัดตามที่เกมต้นฉบับทำ', () => {
    const v1 = { ...v2Sample(), version: 1, area: 2, x: 10, z: 50 }
    expect(migrateV2(v1).state.player).toMatchObject({ x: -3, z: 50 - (6 + 32) })
  })
  it('โหลดได้ทั้งข้อความ JSON รุ่น 2 และรุ่น 3 และผ่านการตรวจโครง', () => {
    const fromOld = loadAnySave(JSON.stringify(v2Sample()))
    expect(fromOld.migrated).toBe(true)
    const again = loadAnySave(JSON.stringify(fromOld.save))
    expect(again.migrated).toBe(false)
    expect(again.save.state).toEqual(fromOld.save.state)
    expect(validateSave(toSave(fresh())).state.money).toBe(MONEY.start)
  })
  it('ของเกินช่องกระเป๋าตอนย้ายเซฟ: ใส่กล่องส่งของให้ ไม่มีของหาย', () => {
    const save = migrateV2({ ...v2Sample(), bag: [5, 6, 7] })
    expect(save.state.inventory.items).toEqual([{ id: 'chili', count: 5 }, { id: 'eggplant', count: 6 }])
    expect(save.state.inventory.handItem).toEqual({ id: 'lemongrass', count: 7 }) // ล้นช่อง → ขึ้นมือ
    const big = migrateV2({ ...v2Sample(), bag: [150, 150, 150] })
    const total = (id: string) =>
      big.state.inventory.items.reduce((n, st) => n + (st?.id === id ? st.count : 0), 0) +
      (big.state.inventory.handItem?.id === id ? big.state.inventory.handItem.count : 0) +
      big.state.shipping.box.reduce((n, st) => n + (st.id === id ? st.count : 0), 0)
    for (const id of ['chili', 'eggplant', 'lemongrass']) expect(total(id)).toBe(150)
  })
  it('เซฟรุ่น 3 ช่วงเฟส 2 (กระเป๋าแบบนับจำนวน) ยังโหลดได้', () => {
    const early = JSON.parse(JSON.stringify(toSave(fresh())))
    delete early.state.inventory
    delete early.state.shipping
    Object.assign(early.state, { tool: 'can', seed: 'chili', bag: { eggplant: 2 } })
    const s = validateSave(early).state
    expect(s.inventory.items[0]).toEqual({ id: 'eggplant', count: 2 })
    expect(s.shipping.box).toEqual([])
  })
  it('เซฟผิดโครงถูกปฏิเสธด้วยข้อความ ไม่ทำให้เกมพัง', () => {
    expect(() => migrateV2({ version: 2, plots: [] })).toThrow(SaveError)
    expect(() => loadAnySave('{"version":9}')).toThrow(SaveError)
    const bad = JSON.parse(JSON.stringify(toSave(fresh())))
    bad.state.money = -5
    expect(() => validateSave(bad)).toThrow('เงินติดลบ')
    bad.state.money = 10
    bad.state.plots[0].tilled = 'yes'
    expect(() => validateSave(bad)).toThrow(SaveError)
    bad.state.plots = undefined
    expect(() => validateSave(bad)).toThrow(SaveError)
    const bad2 = JSON.parse(JSON.stringify(toSave(fresh())))
    bad2.state.inventory.items[0] = { id: 'chili', count: -1 }
    expect(() => validateSave(bad2)).toThrow(SaveError)
    bad2.state.inventory.items[0] = null
    bad2.state.shipping.box = 'x'
    expect(() => validateSave(bad2)).toThrow('กล่องส่งของ')
  })
})
