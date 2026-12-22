import { describe, expect, it } from 'vitest'
import { ORES } from '../../src/data/gather'
import { GREENHOUSE_STORM, MINE_HIDDEN, RIDE, SMELT } from '../../src/data/workshop'
import { adoptHorse, createRanch, type Ranch } from '../../src/sim/animals'
import { createHome, readHome, type Home } from '../../src/sim/home'
import { addToBag, createInventory } from '../../src/sim/inventory'
import { mineLayout } from '../../src/sim/mine'
import { createNewGame } from '../../src/sim/state'
import { nextMorning } from '../../src/sim/overnight'
import { countItem } from '../../src/sim/tools'
import { canRide, digCells, digFloor, orePrice, repairGreenhouse, rideSpeed, sellOres, smelt, stormGreenhouse } from '../../src/sim/workshop'
import { createPlot } from '../../src/sim/plot'

const bag = (...items: [string, number][]) => items.reduce((inv, [id, n]) => addToBag(inv, id, n).inv, createInventory())

describe('แร่: หินรับซื้อ และช่างบูรณ์หลอมแร่ขยะ', () => {
  it('ขายแร่ทั้งหมดได้ราคาดีกว่ากล่องส่งของ ของอื่นไม่ถูกขาย', () => {
    // กระเป๋าเล็ก 2 ช่อง + เมล็ดในมือ
    const inv = bag(['copper', 3], ['gold', 2])
    const r = sellOres(inv)
    expect(r.sold).toBe(5)
    expect(r.paid).toBe(3 * orePrice('copper') + 2 * orePrice('gold'))
    for (const o of ORES) expect(orePrice(o.id)).toBeGreaterThanOrEqual(o.sell)
    expect(countItem(r.inv, 'copper')).toBe(0)
    expect(r.inv.handItem).toEqual(inv.handItem)
  })
  it('หลอมแร่ขยะ 10 ก้อนเป็นทองแดง 1 ก้อน ต้องมีของและเงินพอ', () => {
    expect(smelt(bag(['scrap', 9]), 1000)).toEqual({ ok: false, error: 'ore' })
    expect(smelt(bag(['scrap', 10]), SMELT.fee - 1)).toEqual({ ok: false, error: 'money' })
    const r = smelt(bag(['scrap', 12]), 1000)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(countItem(r.inv, 'scrap')).toBe(2)
    expect(countItem(r.inv, 'copper')).toBe(1)
    expect(r.money).toBe(1000 - SMELT.fee)
  })
})

describe('ขี่ม้าลมใต้', () => {
  it('ต้องมีม้า โต แข็งแรง อยู่ที่สวน และหัวใจถึง', () => {
    expect(canRide(createRanch())).toEqual({ ok: false, error: 'none' })
    const foal = adoptHorse(createRanch())
    expect(canRide(foal)).toMatchObject({ ok: false, error: 'young' })
    const grown = (patch: Partial<Ranch['animals'][number]>): Ranch => ({ ...foal, animals: foal.animals.map((a) => ({ ...a, age: 400, heart: RIDE.minHeart, ...patch })) })
    expect(canRide(grown({}))).toMatchObject({ ok: true })
    expect(canRide(grown({ sickDays: 1 }))).toMatchObject({ ok: false, error: 'sick' })
    expect(canRide(grown({ awayUntil: 5 }))).toMatchObject({ ok: false, error: 'away' })
    expect(canRide(grown({ heart: RIDE.minHeart - 1 }))).toMatchObject({ ok: false, error: 'heart' })
    expect(rideSpeed(true)).toBe(RIDE.speed)
    expect(rideSpeed(false)).toBe(1)
  })
})

describe('เรือนกระจกพังเพราะพายุ', () => {
  const withGreenhouse: Home = { ...createHome(), built: ['coop', 'house1', 'barn', 'house2', 'greenhouse'], wood: 500 }
  it('พังประมาณ 20% ของวันพายุ ไม่มีเรือนกระจกไม่พัง ซ่อมแล้วกลับมาใช้ได้', () => {
    let broke = 0
    for (let d = 0; d < 1000; d++) if (stormGreenhouse(withGreenhouse, 42, d).broke) broke++
    expect(broke / 1000).toBeGreaterThan(GREENHOUSE_STORM.breakChance - 0.05)
    expect(broke / 1000).toBeLessThan(GREENHOUSE_STORM.breakChance + 0.05)
    expect(stormGreenhouse(createHome(), 42, 0).broke).toBe(false)
    const broken: Home = { ...withGreenhouse, greenhouseBroken: true }
    expect(repairGreenhouse(withGreenhouse, 99999)).toEqual({ ok: false, error: 'whole' })
    expect(repairGreenhouse(broken, 10)).toEqual({ ok: false, error: 'money' })
    const fixed = repairGreenhouse(broken, 10000)
    expect(fixed).toMatchObject({ ok: true, money: 10000 - GREENHOUSE_STORM.repairMoney, home: { greenhouseBroken: false, wood: 500 - GREENHOUSE_STORM.repairWood } })
    // เซฟเก่าไม่มีช่องนี้ อ่านแล้วไม่พัง · เซฟที่พังอยู่อ่านกลับมาพังเหมือนเดิม
    expect(readHome({ ...withGreenhouse }).greenhouseBroken).toBeUndefined()
    expect(readHome(JSON.parse(JSON.stringify(broken))).greenhouseBroken).toBe(true)
  })
  it('คืนพายุ: เรือนกระจกพังได้ และพืชในเรือนที่พังไม่โต', () => {
    const gh = createPlot('gh1', 'tomato', 0, true, true)
    const base = createNewGame([gh], 'z01-farm', 0, 0, 7)
    let found = false
    for (let d = 0; d < 200 && !found; d++) {
      const s = { ...base, home: withGreenhouse, clock: { ...base.clock, dayIndex: d } }
      const r = nextMorning(s, { vitals: s.vitals, wakeMinute: 360, fee: 0 }, 'storm')
      if (r.report.greenhouseBroke) {
        found = true
        expect(r.state.home.greenhouseBroken).toBe(true)
      }
    }
    expect(found).toBe(true)
    const broken = { ...base, home: { ...withGreenhouse, greenhouseBroken: true } }
    const r = nextMorning(broken, { vitals: broken.vitals, wakeMinute: 360, fee: 0 }, 'sun')
    expect(r.state.plots[0].stage).toBe(gh.stage)
  })
})

describe('ของซ่อนในพื้นเหมือง', () => {
  it('ขุดได้เฉพาะช่องว่าง ผลเดิมทุกครั้ง ของตามความลึก', () => {
    const layout = mineLayout(10, 123)
    const cells = digCells(layout)
    expect(cells.length).toBeGreaterThan(0)
    for (const c of cells) {
      expect(layout.rocks.some((r) => Math.hypot(r.x - c[0], r.z - c[1]) < 0.4)).toBe(false)
      expect(digFloor('yard', 10, 123, c)).toBe(digFloor('yard', 10, 123, c))
    }
    const found = new Map<string, number>()
    let tries = 0
    for (let seed = 0; seed < 400; seed++)
      for (const c of digCells(mineLayout(3, seed))) {
        tries++
        const it = digFloor('yard', 3, seed, c)
        if (it) found.set(it, (found.get(it) ?? 0) + 1)
      }
    const hits = [...found.values()].reduce((a, b) => a + b, 0)
    expect(hits / tries).toBeGreaterThan(MINE_HIDDEN.chance - 0.05)
    expect(hits / tries).toBeLessThan(MINE_HIDDEN.chance + 0.05)
    // ชั้นตื้นไม่เจอของชั้นลึก
    expect(found.has('gold')).toBe(false)
    expect(found.has('canalstar')).toBe(false)
  })
})
