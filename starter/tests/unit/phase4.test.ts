import { describe, expect, it } from 'vitest'
import { SEASONS, type Season } from '../../src/data/calendar'
import { CROP, CROPS, FARM_RULES, UNLOCK_SHIPPED } from '../../src/data/crops'
import { ITEMS, seedId } from '../../src/data/items'
import { dayIndexOf } from '../../src/sim/clock'
import { canSow, grocerySeeds, growOvernight, growthOf, stageFor } from '../../src/sim/crops'
import { sleep } from '../../src/sim/energy'
import { plotNeed, sowPlot, useToolOnPlot } from '../../src/sim/farm'
import { nextMorning } from '../../src/sim/overnight'
import { createPlot, visualStage, type PlotState } from '../../src/sim/plot'
import { createGate, SALINITY, salinity, toggleGate } from '../../src/sim/salinity'
import { migrateV2 } from '../../src/sim/save'
import { groceryOffers } from '../../src/sim/shop'
import { createInventory } from '../../src/sim/inventory'
import { createNewGame } from '../../src/sim/state'
import { weatherOn } from '../../src/sim/weather'

const night = (p: PlotState, season: Season, opts: { rained?: boolean; next?: Season } = {}) =>
  growOvernight(p, { rained: opts.rained ?? false, nextSeason: opts.next ?? season, seasonChanged: (opts.next ?? season) !== season })
const tilled = (id = 'a') => useToolOnPlot(createPlot(id), 'hoe').plot
/** รดน้ำจืดทุกวันจนผ่านไป n คืน */
function grow(p: PlotState, season: Season, nights: number, salt = 0): PlotState {
  for (let i = 0; i < nights; i++) {
    if (plotNeed(p) === 'can') p = useToolOnPlot(p, 'can', salt).plot
    p = night(p, season).plot
  }
  return p
}

describe('ตารางพืช (6.3)', () => {
  it('ครบ 17 พืช + ดอกไม้ 6 ชนิด ค่าตามตาราง', () => {
    expect(CROPS.filter((c) => c.kind !== 'flower')).toHaveLength(17)
    expect(CROPS.filter((c) => c.kind === 'flower').map((c) => c.id).sort()).toEqual(['butterflypea', 'ixora', 'jasmine', 'marigold', 'sunflower', 'zinnia'])
    expect(CROP.radish).toMatchObject({ seedPrice: 100, growDays: 4, sell: 55, source: 'grocery' })
    expect(CROP.radish.regrowDays).toBeUndefined()
    expect(CROP.watermelon).toMatchObject({ seedPrice: 900, growDays: 18, regrowDays: 6, sell: 480, source: 'boat' })
    expect(CROP.fodder).toMatchObject({ growDays: 10, regrowDays: 7, kind: 'fodder' })
    expect(CROP.fodder.seasons).toEqual(['spring', 'summer', 'autumn'])
    expect(CROP.kumquat.greenhouseOnly).toBe(true)
    expect(CROP.jasmine.seasons).toEqual(['spring', 'summer']) // มะลิเก็บซ้ำได้ถึงสิ้นฤดูร้อน
    for (const c of CROPS) {
      expect(c.growDays).toBeGreaterThan(0)
      if (c.regrowDays) expect(c.regrowDays).toBeLessThan(c.growDays)
      expect(ITEMS[seedId(c.id)]?.crop).toBe(c.id)
      if (c.kind === 'flower') expect(c.sell).toBeUndefined() // ดอกไม้ไม่รับซื้อ
    }
  })
})

describe('วงจรพืชทุกชนิด (6.2)', () => {
  for (const def of CROPS.filter((c) => !c.greenhouseOnly)) {
    it(`${def.name}: หว่าน → รด ${def.growDays} วัน → สุก → เก็บ${def.regrowDays ? ` → เก็บซ้ำทุก ${def.regrowDays} วัน` : ' → ดินโล่ง'}`, () => {
      const season = def.seasons[0]
      const sown = sowPlot(tilled(), def.id, season)
      expect(sown.ok).toBe(true)
      let p = sown.plot
      expect(visualStage(p)).toBe('seedling')
      // ยังไม่สุกก่อนครบวัน
      p = grow(p, season, def.growDays - 1)
      expect(p.stage).toBeLessThan(3)
      expect(plotNeed(p)).toBe('can')
      p = grow(p, season, 1)
      expect(p).toMatchObject({ stage: 3, growth: def.growDays })
      expect(visualStage(p)).toBe('ripe')
      expect(plotNeed(p)).toBe('sickle')
      // ไม่รดก็ไม่โตเกิน และไม่ถอยหลัง
      expect(night(p, season).plot.growth).toBe(def.growDays)
      const h = useToolOnPlot(p, 'sickle')
      expect(h.ok).toBe(true)
      if (def.kind === 'fodder') {
        expect(h.hay).toBe(FARM_RULES.hayPerCut)
        expect(h.item).toBeUndefined()
      } else expect(h.item).toBe(def.id)
      if (def.regrowDays) {
        expect(h.plot.crop).toBe(def.id)
        expect(h.plot.stage).toBeLessThan(3)
        expect(visualStage(h.plot)).toBe('regrowth')
        const again = grow(h.plot, season, def.regrowDays - 1)
        expect(again.stage).toBeLessThan(3)
        expect(grow(again, season, 1).stage).toBe(3) // ออกผลรอบใหม่ครบตามวัน
      } else expect(h.plot).toEqual({ id: 'a', tilled: false, wet: false, crop: null, stage: 0 })
    })
  }
  it('ระยะที่ตาเห็นไล่จากต้นกล้าถึงสุกตามสัดส่วนวันโต', () => {
    const def = CROP.corn // 13 วัน
    expect([0, 4, 5, 8, 9, 12, 13].map((g) => stageFor(def, g))).toEqual([0, 0, 1, 1, 2, 2, 3])
    expect(growthOf({ ...createPlot('x', 'corn', 3) })).toBe(13) // เซฟเก่าที่มีแต่ระยะ
  })
})

describe('ฤดูกาล (6.2)', () => {
  it('หว่านได้เฉพาะพืชของฤดูนั้น ฤดูหนาวปลูกกลางแจ้งไม่ได้ ส้มจี๊ดต้องเรือนกระจก', () => {
    expect(canSow('radish', 'spring').ok).toBe(true)
    expect(canSow('radish', 'summer')).toEqual({ ok: false, reason: 'หัวไชเท้าไม่ใช่พืชของฤดูนี้' })
    expect(canSow('fodder', 'autumn').ok).toBe(true)
    for (const c of CROPS) expect(canSow(c.id, 'winter').ok).toBe(false)
    expect(canSow('radish', 'winter').reason).toBe('ฤดูหนาวปลูกกลางแจ้งไม่ได้ ต้องใช้เรือนกระจก')
    expect(canSow('kumquat', 'spring').reason).toBe('ส้มจี๊ดปลูกได้เฉพาะในเรือนกระจก')
    expect(sowPlot(tilled(), 'chili', 'spring')).toMatchObject({ ok: false, message: 'พริกไม่ใช่พืชของฤดูนี้' })
  })
  it('เปลี่ยนฤดู: พืชนอกฤดูเหี่ยวทันที ต้องตัดทิ้งด้วยเคียว; พืชข้ามฤดูอยู่ต่อ', () => {
    for (const def of CROPS.filter((c) => !c.greenhouseOnly)) {
      const last = def.seasons[def.seasons.length - 1]
      const next = SEASONS[(SEASONS.indexOf(last) + 1) % 4]
      const p = grow(sowPlot(tilled(), def.id, last).plot, last, 2)
      const mid = night(p, last) // คืนธรรมดา ไม่เหี่ยว
      expect(mid.wilted).toBeNull()
      const r = night(p, last, { next })
      expect(r.wilted).toBe('season')
      expect(visualStage(r.plot)).toBe('spent')
      expect(plotNeed(r.plot)).toBe('sickle')
      const cut = useToolOnPlot(r.plot, 'sickle')
      expect(cut.item).toBeUndefined() // ตัดทิ้ง ไม่ได้ผลผลิต
      expect(cut.plot.crop).toBeNull()
    }
    // หญ้าเลี้ยงสัตว์และมะลิ: ข้ามฤดูที่ยังอยู่ในช่วงของตัวเองได้
    expect(night(sowPlot(tilled(), 'fodder', 'spring').plot, 'spring', { next: 'summer' }).wilted).toBeNull()
    expect(night(sowPlot(tilled(), 'jasmine', 'spring').plot, 'spring', { next: 'summer' }).wilted).toBeNull()
    expect(night(sowPlot(tilled(), 'jasmine', 'summer').plot, 'summer', { next: 'autumn' }).wilted).toBe('season')
  })
  it('ข้ามคืนจากวันสุดท้ายของฤดู: รายงานช่องที่เหี่ยว', () => {
    const plots = [sowPlot(tilled('p1'), 'radish', 'spring').plot, sowPlot(tilled('p2'), 'jasmine', 'spring').plot]
    const s0 = { ...createNewGame(plots, 'z01-farm', 0, 6, 3), clock: { dayIndex: dayIndexOf(1, 0, 30), minute: 1300 } }
    const { state, report } = nextMorning(s0, sleep(s0.vitals, 1300, 360))
    expect(report.wilted).toEqual(['p1'])
    expect(state.plots[0].withered).toBe(true)
    expect(state.plots[1].withered).toBeUndefined()
  })
})

describe('ระบบน้ำเค็ม (เอกลักษณ์ของเกม)', () => {
  const day = dayIndexOf(1, 0, 5)
  it('ประตูปิดตอนเริ่ม = น้ำเค็มขัง 35‰; เปิดแล้วตามน้ำขึ้นลง; ปิดหลังไล่น้ำ = กักน้ำจืด 5‰', () => {
    const closed = createGate()
    expect(salinity(closed, day, 600, 'sun')).toBe(SALINITY.stagnant)
    const open = toggleGate(closed)
    expect(open).toMatchObject({ open: true, flushed: true })
    expect(salinity(open, day, 11 * 60, 'sun')).toBe(18) // น้ำขึ้นสูงสุด: 10 + 8
    expect(salinity(open, day, 17 * 60, 'sun')).toBe(2) // น้ำลงต่ำสุด (วันละสองรอบ: 05:00 และ 17:00): 10 − 8
    expect(salinity(toggleGate(open), day, 11 * 60, 'sun')).toBe(SALINITY.held)
  })
  it('ฝนเจือจาง หน้าแล้งปลายฤดูร้อนเค็มขึ้น ประตูที่ซ่อมแล้วช่วยลด', () => {
    const open = toggleGate(createGate())
    expect(salinity(open, day, 11 * 60, 'rain')).toBe(11) // 18 × 0.6
    const dry = dayIndexOf(1, 1, 22)
    expect(salinity(open, dry, 11 * 60, 'sun')).toBe(28)
    expect(salinity({ ...open, repaired: 3 }, day, 11 * 60, 'sun')).toBe(12)
    expect(salinity({ ...open, repaired: 5 }, day, 17 * 60, 'sun')).toBe(SALINITY.min)
  })
  it('รดด้วยน้ำเค็มเกินเกณฑ์ของพืช: วันนั้นไม่โต; ติดกัน 3 วันพืชเฉา; น้ำจืดกลับมาโตและล้างตัวนับ', () => {
    const def = CROP.radish // ทนได้ 20‰
    let p = sowPlot(tilled(), 'radish', 'spring').plot
    p = useToolOnPlot(p, 'can', def.saltLimit).plot // เท่าเกณฑ์ = ยังโต
    p = night(p, 'spring').plot
    expect(p.growth).toBe(1)
    p = useToolOnPlot(p, 'can', 35).plot
    let r = night(p, 'spring')
    expect(r.grew).toBe(false)
    expect(r.plot).toMatchObject({ growth: 1, saltDays: 1 })
    p = useToolOnPlot(r.plot, 'can', 35).plot
    p = night(p, 'spring').plot
    expect(p.saltDays).toBe(2)
    const fresh = night(useToolOnPlot(p, 'can', 5).plot, 'spring')
    expect(fresh.plot).toMatchObject({ growth: 2, saltDays: 0 })
    r = night(useToolOnPlot(p, 'can', 35).plot, 'spring') // วันที่ 3 ติดกัน
    expect(r.wilted).toBe('salt')
    expect(r.plot.withered).toBe(true)
  })
  it('ฝนเป็นน้ำจืดเสมอ และพืชทนเค็มรับน้ำเค็มกว่าได้', () => {
    let p = useToolOnPlot(sowPlot(tilled(), 'radish', 'spring').plot, 'can', 35).plot
    expect(night(p, 'spring', { rained: true }).plot.growth).toBe(1)
    p = useToolOnPlot(sowPlot(tilled(), 'morningglory', 'spring').plot, 'can', 28).plot // ผักบุ้งทนได้ 30
    expect(night(p, 'spring').grew).toBe(true)
    p = useToolOnPlot(sowPlot(tilled(), 'cabbage', 'spring').plot, 'can', 15).plot // กะหล่ำปลีทนได้ 12
    expect(night(p, 'spring').grew).toBe(false)
  })
  it('ย้ายเซฟเดิม: สถานะประตูน้ำตามเนื้อเรื่องเดิม', () => {
    const base = { version: 2, plots: Array.from({ length: 12 }, () => ({ tilled: false, crop: -1, wet: false, growth: 0 })) }
    expect(migrateV2({ ...base, open: true, quest: 2, extra: 2 }).state.gate).toEqual({ open: true, flushed: true, repaired: 2 })
    expect(migrateV2({ ...base, open: false, quest: 0 }).state.gate).toEqual({ open: false, flushed: false, repaired: 0 })
    expect(migrateV2({ ...base, open: false, quest: 2 }).state.gate.flushed).toBe(true)
  })
})

describe('พายุและการปลดล็อกเมล็ด', () => {
  it('พายุทำลายพืชบางส่วน (ไม่เกินราว 10%) ช่องที่โดนกลับเป็นดินโล่ง', () => {
    const day = dayIndexOf(1, 1, 6)
    let seed = 1
    while (weatherOn(seed, day) !== 'storm') seed++
    const plots = Array.from({ length: 300 }, (_, i) => sowPlot(tilled(`q${i}`), 'chili', 'summer').plot)
    const s0 = { ...createNewGame(plots, 'z01-farm', 0, 6, seed), clock: { dayIndex: day, minute: 1300 } }
    const { state, report } = nextMorning(s0, sleep(s0.vitals, 1300, 360))
    expect(report.damaged.length).toBeGreaterThan(10)
    expect(report.damaged.length).toBeLessThan(50)
    for (const id of report.damaged) expect(state.plots.find((p) => p.id === id)).toMatchObject({ crop: null, tilled: false })
    expect(state.plots.filter((p) => p.crop).every((p) => p.growth === 1)).toBe(true) // ที่เหลือโตเพราะฝนพายุรดให้
  })
  it('ร้านของชำ: พืชปลดล็อกโผล่เมื่อส่งพืชอีก 4 ชนิดของฤดูครบชนิดละ 60', () => {
    expect(grocerySeeds('spring', {}).map((c) => c.id)).toEqual(['radish', 'morningglory', 'cucumber'])
    const almost = { radish: 60, morningglory: 60, cucumber: 60, cabbage: 59 }
    expect(grocerySeeds('spring', almost).some((c) => c.id === 'strawberry')).toBe(false)
    const done = { ...almost, cabbage: UNLOCK_SHIPPED }
    expect(grocerySeeds('spring', done).map((c) => c.id)).toEqual(['radish', 'morningglory', 'cucumber', 'strawberry'])
    expect(groceryOffers('spring', createInventory(), done).some((o) => o.id === 'seed:strawberry')).toBe(true)
    expect(grocerySeeds('summer', { chili: 60, tomato: 60, corn: 60, watermelon: 60 }).map((c) => c.id)).toContain('pumpkin')
    expect(grocerySeeds('winter', done)).toEqual([])
  })
})
