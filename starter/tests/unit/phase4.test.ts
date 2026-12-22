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
import { loadAnySave, migrateV2, toSave } from '../../src/sim/save'
import { shopOffers } from '../../src/sim/shop'
import { createInventory } from '../../src/sim/inventory'
import { createNewGame } from '../../src/sim/state'
import { weatherOn } from '../../src/sim/weather'

const night = (p: PlotState, season: Season, opts: { rained?: boolean; next?: Season } = {}) =>
  growOvernight(p, { rained: opts.rained ?? false, nextSeason: opts.next ?? season, seasonChanged: (opts.next ?? season) !== season })
const tilled = (id = 'a') => useToolOnPlot(createPlot(id), 'hoe').plot
/** รดน้ำทุกวันจนผ่านไป n คืน */
function grow(p: PlotState, season: Season, nights: number): PlotState {
  for (let i = 0; i < nights; i++) {
    if (plotNeed(p) === 'can') p = useToolOnPlot(p, 'can').plot
    p = night(p, season).plot
  }
  return p
}

describe('ตารางพืช (6.3)', () => {
  it('ครบ 18 พืช (รวมองุ่น) + ดอกไม้ 6 ชนิด ค่าตามตาราง', () => {
    expect(CROPS.filter((c) => c.kind !== 'flower')).toHaveLength(18)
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
    expect(canSow('radish', 'summer')).toEqual({ ok: false, reason: 'หัวแรดิชไม่ใช่พืชของฤดูนี้' })
    expect(canSow('fodder', 'autumn').ok).toBe(true)
    for (const c of CROPS) expect(canSow(c.id, 'winter').ok).toBe(false)
    expect(canSow('radish', 'winter').reason).toBe('ฤดูหนาวปลูกกลางแจ้งไม่ได้ ต้องใช้เรือนกระจก')
    expect(canSow('kumquat', 'spring').reason).toBe('เลมอนปลูกได้เฉพาะในเรือนกระจก')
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

describe('ตัดระบบน้ำเค็มออก (21 ธ.ค. 2026)', () => {
  it('พืชทุกชนิดโตวันละ 1 เมื่อรดน้ำหรือฝนตก ไม่รดก็ไม่โตและไม่เฉา', () => {
    for (const c of CROPS) {
      const p = { ...createPlot('a'), tilled: true, crop: c.id, growth: 0 }
      const season = c.seasons[0]
      expect(night({ ...p, wet: true }, season), c.id).toMatchObject({ grew: true, wilted: null, plot: { growth: 1, wet: false } })
      expect(night(p, season, { rained: true }).grew, c.id).toBe(true)
      let dry: PlotState = p
      for (let i = 0; i < 5; i++) dry = night(dry, season).plot
      expect(dry.growth, c.id).toBe(0)
      expect(dry.withered, c.id).toBeUndefined()
    }
  })
  it('เซฟรุ่น 3 ที่มีค่าความเค็มและประตูเปิด/ปิด: โหลดได้ ทิ้งฟิลด์เก่า ที่เหลืออยู่ครบ', () => {
    const plots = [{ ...createPlot('p1', 'radish', 1, true), wet: true, growth: 2 }, createPlot('p2')]
    const old = JSON.parse(JSON.stringify(toSave(createNewGame(plots, 'z01-farm', 0, 6, 7))))
    Object.assign(old.state.plots[0], { wetSalt: 35, saltDays: 2 })
    old.state.gate = { open: true, flushed: true, repaired: 3 }
    const { save, migrated } = loadAnySave(old)
    expect(migrated).toBe(false)
    expect(save.state.gate).toEqual({ repaired: 3 })
    expect(save.state.plots[0]).toEqual(JSON.parse(JSON.stringify(plots[0])))
    expect(JSON.stringify(save)).not.toMatch(/salt|flushed/i)
    // พืชที่เคยรดน้ำเค็มไว้โตต่อได้ทันที
    expect(nextMorning(save.state, sleep(save.state.vitals, 1300, 360), 'sun').state.plots[0].growth).toBe(3)
    // ไม่มีประตูน้ำ หรือค่าเสีย = เริ่มที่ 0; เกิน 5 = 5
    for (const [gate, n] of [[undefined, 0], [{ open: false }, 0], [{ repaired: 'x' }, 0], [{ repaired: 9 }, 5]] as const)
      expect(loadAnySave({ ...old, state: { ...old.state, gate } }).save.state.gate).toEqual({ repaired: n })
  })
  it('ย้ายเซฟรุ่น 2: เก็บแค่จำนวนประตูที่ซ่อมตามเนื้อเรื่องเดิม', () => {
    const base = { version: 2, plots: Array.from({ length: 12 }, () => ({ tilled: false, crop: -1, wet: false, growth: 0 })) }
    expect(migrateV2({ ...base, open: true, quest: 2, extra: 2 }).state.gate).toEqual({ repaired: 2 })
    expect(migrateV2({ ...base, open: false, quest: 0 }).state.gate).toEqual({ repaired: 0 })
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
    expect(shopOffers('grocery', 'spring', createInventory(), done).some((o) => o.id === 'seed:strawberry')).toBe(true)
    expect(grocerySeeds('summer', { chili: 60, tomato: 60, corn: 60, watermelon: 60 }).map((c) => c.id)).toContain('pumpkin')
    expect(grocerySeeds('winter', done)).toEqual([])
  })
})
