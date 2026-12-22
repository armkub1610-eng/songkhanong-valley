import { describe, expect, it } from 'vitest'
import * as assets from '../../src/assets/registry'
import { CAN_CAPACITY, FISH, FISH_SPOTS, FORAGE_OWN, FORAGE_SPOTS, FORAGE_TABLE, MACHINES, ORES, PATTERN, UPGRADE, type LevelTool, type MineId, type Water } from '../../src/data/gather'
import { ITEMS } from '../../src/data/items'
import type { Season } from '../../src/data/calendar'
import { createRanch } from '../../src/sim/animals'
import { cellOf } from '../../src/sim/field'
import { useToolOnPlot } from '../../src/sim/farm'
import { createReel, fishHere, fishItem, logFish, rollCatch, stepReel } from '../../src/sim/fishing'
import { forageLeft, forageOn, takeForage } from '../../src/sim/forage'
import { addTool, createInventory, pickUp, type Inventory } from '../../src/sim/inventory'
import { descend, mineLayout, rockDrop, startFloors } from '../../src/sim/mine'
import { nextMorning } from '../../src/sim/overnight'
import { createPlot } from '../../src/sim/plot'
import { createRng } from '../../src/sim/rng'
import { toSave, validateSave } from '../../src/sim/save'
import { createNewGame, type GameState } from '../../src/sim/state'
import { areaCells, buyMachine, canCapacity, cardinal, createGather, patternOf, practice, process, startUpgrade, type Gather } from '../../src/sim/tools'
import { isWalkable } from '../../src/world/geometry'
import { getZone } from '../../src/world/zones'

;(globalThis as { document?: unknown }).document ??= {}
const WAKE = { vitals: { energy: 100, energyMax: 100, fatigue: 0 }, wakeMinute: 360, fee: 0 } as never
const empty = (): Inventory => ({ ...createInventory(), handItem: null })
const withLevel = (tool: LevelTool, level: number, skill = 0): Gather => ({ ...createGather(), tools: { ...createGather().tools, [tool]: { level, skill } } })

describe('เครื่องมือ 5 ระดับ (5.3)', () => {
  it('อัปเกรดจอบจากเก่าถึงดาวคลอง: ชำนาญ 100% + แร่ + ค่าจ้าง ใช้ 3 วัน', () => {
    let s: GameState = { ...createNewGame([], 'z01-farm', 0, 6, 7), money: 20000 }
    s = { ...s, inventory: { ...s.inventory, handItem: null } }
    for (const [i, u] of UPGRADE.entries()) {
      expect(startUpgrade(s.gather, s.inventory, s.money, 'hoe', s.clock.dayIndex)).toEqual({ ok: false, error: 'skill' })
      for (let n = 0; n < 50; n++) s = { ...s, gather: practice(s.gather, 'hoe') }
      expect(startUpgrade(s.gather, s.inventory, s.money, 'hoe', s.clock.dayIndex)).toEqual({ ok: false, error: 'ore' })
      s = { ...s, inventory: pickUp(s.inventory, u.ore, 1).inv }
      expect(startUpgrade(s.gather, s.inventory, u.fee - 1, 'hoe', s.clock.dayIndex)).toEqual({ ok: false, error: 'money' })
      const r = startUpgrade(s.gather, s.inventory, s.money, 'hoe', s.clock.dayIndex)
      if (!r.ok) throw new Error(r.error)
      expect(s.money - r.money).toBe(u.fee)
      expect([r.inv.handTool, ...r.inv.tools]).not.toContain('hoe')
      expect(r.inv.handItem).toBeNull()
      s = { ...s, gather: r.gather, inventory: r.inv, money: r.money }
      for (let d = 1; d <= 3; d++) {
        const n = nextMorning(s, WAKE, 'sun')
        expect(n.report.tool).toEqual(d === 3 ? { tool: 'hoe', level: i + 2 } : null)
        s = n.state
      }
      expect([s.inventory.handTool, ...s.inventory.tools, ...s.chest]).toContain('hoe')
      expect(s.gather.tools.hoe).toEqual({ level: i + 2, skill: 0 })
    }
    expect(startUpgrade(s.gather, s.inventory, s.money, 'hoe', 0)).toEqual({ ok: false, error: 'max' })
  })
  it('ชาร์จได้ตามตาราง: จำนวนช่องต่อระดับ และทิศที่หัน', () => {
    const id = 'f8-6' // กลางผืนซ้ายบน
    expect(cellOf(id)).not.toBeNull()
    const n = (tool: 'hoe' | 'can' | 'sickle') => PATTERN[tool].map((_, i) => areaCells(id, [0, 1], patternOf(tool, i + 1)).length)
    expect(n('hoe')).toEqual([1, 2, 3, 5, 9])
    expect(n('can')).toEqual([1, 3, 6, 9, 15])
    expect(n('sickle')).toEqual([1, 3, 9, 15, 25])
    expect(areaCells(id, [0, -1], [1, 3])).toEqual(['f8-6', 'f8-5', 'f8-4'])
    expect(areaCells(id, [1, 0], [1, 2])).toEqual(['f8-6', 'f9-6'])
    expect(areaCells('f16-6', [1, 0], [1, 3])).toEqual(['f16-6']) // ไม่ข้ามคูน้ำ
    expect([cardinal(0), cardinal(Math.PI / 2), cardinal(Math.PI)].map((d) => d.map((v) => v + 0))).toEqual([[0, 1], [1, 0], [0, -1]])
  })
  it('ตอไม้และก้อนหินใหญ่: จำนวนครั้งตามระดับ ของเก่าฟันไม่ได้', () => {
    const count = (debris: 'stump' | 'boulder', tool: 'axe' | 'hammer', level: number) => {
      let p = { ...createPlot('a'), debris, debrisHp: debris === 'stump' ? 3 : 4 } as Parameters<typeof useToolOnPlot>[0]
      for (let i = 1; i < 20; i++) {
        const r = useToolOnPlot(p, tool, level)
        if (!r.ok) return 0
        p = r.plot
        if (!p.debris) return i
      }
      return -1
    }
    expect([1, 2, 3, 4, 5].map((l) => count('stump', 'axe', l))).toEqual([0, 6, 3, 2, 1])
    expect([1, 2, 3, 4, 5].map((l) => count('boulder', 'hammer', l))).toEqual([0, 9, 5, 3, 2])
  })
  it('บัวจุตามระดับ', () => {
    expect([1, 2, 3, 4, 5].map((l) => canCapacity(withLevel('can', l)))).toEqual(CAN_CAPACITY.slice(1))
  })
})

describe('เหมือง (9.3)', () => {
  it('ผังหินตรงกับโมเดลทุกชั้นที่ลอง (ตำแหน่งบันได หลุม และหินทุกก้อน)', () => {
    for (const id of ['yard', 'tide'] as MineId[])
      for (const [level, seed] of [[1, 3], [7, 120], [15, 500], [30, 996]]) {
        const art = assets.make('mines', id, { level, seed })
        const m = mineLayout(level, seed)
        const solids = art.userData.solids as { at: [number, number] }[]
        const near = (x: number, z: number) => solids.some((s) => Math.hypot(s.at[0] - x, s.at[1] - z) < 1e-6)
        expect(near(...m.ladder)).toBe(true)
        for (const r of m.rocks) expect(near(r.x, r.z), `${id} ${level} ${r.id}`).toBe(true)
        expect(solids).toHaveLength(m.rocks.length + 1)
        expect([art.userData.anchors.pit[0], art.userData.anchors.pit[2]]).toEqual(m.pit)
        const zone = getZone(`mine:${id}:${level}:${seed}`)
        expect(isWalkable(zone, ...zone.spawn.at)).toBe(true)
      }
  })
  it('ยิ่งลึกแร่ยิ่งดี; เหมืองน้ำลดมีแร่พิเศษ; ลงได้ไม่เกินชั้น 30', () => {
    const drops = (mine: MineId, level: number) => {
      const out: Record<string, number> = {}
      for (let seed = 0; seed < 60; seed++) for (const r of mineLayout(level, seed).rocks) { const d = rockDrop(mine, r, seed); if (d) out[d] = (out[d] ?? 0) + 1 }
      return out
    }
    expect(drops('yard', 1).canalstar).toBeUndefined()
    expect(drops('yard', 8).copper).toBeGreaterThan(0)
    expect(drops('yard', 30).canalstar).toBeGreaterThan(0)
    expect(drops('yard', 30).flake).toBeUndefined()
    const tide = drops('tide', 10)
    expect(tide.flake).toBeGreaterThan(0)
    expect(tide.shimmer).toBeGreaterThan(0)
    let falls = 0
    for (let s = 0; s < 300; s++) { const to = descend(4, s); expect(to).toBeGreaterThan(4); expect(to).toBeLessThanOrEqual(7); if (to > 5) falls++ }
    expect(falls).toBeGreaterThan(0)
    expect(descend(29, 1)).toBe(30)
    expect(startFloors(0)).toEqual([1])
    expect(startFloors(12)).toEqual([1, 5, 10])
    expect(startFloors(30)).toEqual([1, 5, 10, 15, 20, 25])
  })
})

describe('ตกปลา (9.4)', () => {
  const seasons: Season[] = ['spring', 'summer', 'autumn', 'winter']
  it('24 ชนิด ตำนาน 6 ทุกชนิดมีโมเดล จับได้จริงสักเงื่อนไข และทุกจุดมีปลาเสมอ', () => {
    expect(FISH).toHaveLength(24)
    expect(FISH.filter((f) => f.legend)).toHaveLength(6)
    const seen = new Set<string>()
    for (const water of new Set(Object.values(FISH_SPOTS)) as Set<Water>)
      for (const season of seasons)
        for (const minute of [600, 1300])
          for (const weather of ['sun', 'rain', 'fog'] as const) {
            const list = fishHere({ water, season, minute, weather })
            expect(list.filter((f) => !f.legend).length, `${water} ${season}`).toBeGreaterThanOrEqual(2)
            list.forEach((f) => seen.add(f.id))
          }
    expect(seen.size).toBe(24)
    for (const f of FISH) {
      expect(assets.isPlaceholder(assets.make('fish', f.id)), f.id).toBe(false)
      for (const s of [0, 1, 2]) expect(ITEMS[fishItem(f.id, s)].sell).toBeGreaterThan(0)
    }
    for (const key of Object.keys(FISH_SPOTS)) {
      const [zone, marker] = key.split(':')
      expect(getZone(zone).markers!.find((m) => m.key === marker)?.action, key).toBe('fish')
    }
  })
  it('มินิเกม: สาวเป็นจังหวะจับได้ ดึงค้างสายขาด ไม่ดึงเลยหมดเวลา และเบ็ดดีเร็วกว่า', () => {
    const play = (pull: (t: number) => boolean, rod = 1) => {
      let r = createReel()
      for (;;) {
        const s = stepReel(r, pull(r.tension), 1 / 60, rod)
        r = s.reel
        if (s.done) return { done: s.done, time: r.time }
      }
    }
    const good = play((t) => t < 55)
    expect(good.done).toBe(1)
    expect(play(() => true).done).toBe(-1)
    expect(play(() => false).done).toBe(-1)
    expect(play((t) => t < 55, 3).time).toBeLessThan(good.time)
  })
  it('สุ่มแบบ seed และสมุดปลาจำขนาดใหญ่สุด', () => {
    const w = { water: 'canal' as Water, season: 'spring' as Season, minute: 600, weather: 'sun' as const }
    expect(rollCatch(w, createRng(5))).toEqual(rollCatch(w, createRng(5)))
    const a = logFish(createGather(), 'tilapia', 2)
    expect(a.isNew).toBe(true)
    expect(logFish(a.gather, 'tilapia', 0)).toMatchObject({ isNew: false, gather: { fish: { tilapia: { count: 2, best: 2 } } } })
  })
})

describe('ของป่า เครื่องแปรรูป และเซฟ', () => {
  it('จุดเก็บเดินถึงได้ ของมีจริง เก็บแล้วหายจนถึงเช้า', () => {
    expect(FORAGE_SPOTS['z05-nipa-forest'].length).toBeGreaterThanOrEqual(12)
    for (const [zone, spots] of Object.entries(FORAGE_SPOTS)) for (const at of getZone(zone).forage ?? spots) expect(isWalkable(getZone(zone), ...at), `${zone} ${at}`).toBe(true)
    for (const [zone, spots] of Object.entries(FORAGE_SPOTS)) expect(getZone(zone).forage?.length ?? spots.length, zone).toBe(spots.length)
    for (const t of Object.values(FORAGE_TABLE)) for (const id of Object.values(t).flat()) expect(ITEMS[id]?.kind).toBe('forage')
    for (const own of Object.values(FORAGE_OWN)) for (const o of Object.values(own)) for (const id of Object.values(o.kinds).flat()) expect(['forage', 'flower']).toContain(ITEMS[id]?.kind)
    const zone = 'z05-nipa-forest'
    // รอบบ่อน้ำอุ่นมีของครบ 3 จุดทุกเช้า ทุกฤดู ทุกอากาศ · ดอกไม้ป่ามีทุกวันที่ทุ่งสัตว์ ยกเว้นหน้าหนาว
    for (let day = 0; day < 120; day++) for (const w of ['sun', 'rain'] as const) {
      const at = forageOn(zone, day, 7, w).map((f) => Number(f.key.split(':')[1]))
      expect(at).toEqual(expect.arrayContaining([0, 1, 2]))
      const flowers = forageOn('z07-ranch', day, 7, w).filter((f) => ITEMS[f.item].kind === 'flower').length
      if (day < 90) expect(flowers).toBeGreaterThanOrEqual(2)
      else expect(flowers).toBe(0)
    }
    const today = forageOn('z04-forest', 2, 7, 'sun')
    expect(today.length).toBeGreaterThan(4)
    const g = takeForage(createGather(), 2, today[0].key)
    expect(forageLeft(g, 'z04-forest', 2, 7, 'sun')).toHaveLength(today.length - 1)
    expect(forageLeft(g, zone, 3, 7, 'sun')).toEqual(forageOn(zone, 3, 7, 'sun'))
    expect(forageOn('z02-riverside', 2, 7, 'sun')).toEqual([])
    // แผนที่เปลี่ยน แต่จำนวนจุดที่มีของบนเนินรวม 3 โซนเท่าเดิม: ทุกวัน 3 · ดอกไม้ 4 · ตามฤดู 16
    const count = (f: (z: string, i: number) => boolean) => ['z05-nipa-forest', 'z04-forest', 'z06-mountain'].flatMap((z) => FORAGE_SPOTS[z].filter((_, i) => f(z, i))).length
    expect([count((z, i) => !!FORAGE_OWN[z]?.[i]?.sure), count((z, i) => !FORAGE_OWN[z]?.[i])]).toEqual([3, 16])
    expect(count((z, i) => !!FORAGE_OWN[z]?.[i] && !FORAGE_OWN[z][i].sure && FORAGE_OWN[z][i].kinds.spring.length > 0)).toBe(4)
  })
  it('เครื่องแปรรูป: ต้องขยายคอก มีแร่เกล็ดน้ำและเงิน แปรรูปคงเกรดเดิม', () => {
    const inv = pickUp(empty(), 'flake', 1).inv
    const ranch = createRanch()
    expect(buyMachine(createGather(), inv, ranch, 20000, 'cheese')).toEqual({ ok: false, error: 'house' })
    const big = { ...ranch, level: { coop: 2, barn: 2 } }
    expect(buyMachine(createGather(), empty(), big, 20000, 'cheese')).toEqual({ ok: false, error: 'ore' })
    expect(buyMachine(createGather(), inv, big, 20000, 'cheese')).toMatchObject({ ok: true, money: 2000, gather: { machines: ['cheese'] } })
    const milk = { ...empty(), handItem: { id: 'milk-gold', count: 2 }, items: [{ id: 'milk', count: 1 }, { id: 'egg', count: 4 }] }
    expect(process(milk, 'cheese')).toMatchObject({ made: 3, inv: { handItem: { id: 'cheese-gold', count: 2 }, items: [{ id: 'cheese', count: 1 }, { id: 'egg', count: 4 }] } })
    for (const [m, d] of Object.entries(MACHINES)) for (const id of Object.keys(ITEMS).filter((x) => ITEMS[x].kind === 'product' && x.split('-')[0] === d.from)) expect(ITEMS[id.replace(d.from, m)], id).toBeDefined()
    for (const o of ORES) expect(assets.isPlaceholder(assets.make('ore', o.id)), o.id).toBe(false)
  })
  it('เซฟเก็บครบ และเซฟเก่าที่ไม่มีส่วนนี้ได้ค่าเริ่มต้น', () => {
    const base = createNewGame([], 'z01-farm', 0, 6, 7)
    const gather: Gather = { ...withLevel('axe', 3, 44), water: 9, job: { tool: 'can', done: 5 }, machines: ['mayo'], mine: { yard: 12, tide: 5 }, fish: { eel: { count: 2, best: 1 } }, forage: { day: 4, taken: ['z:1'] } }
    const s: GameState = { ...base, gather, inventory: addTool(base.inventory, 'rod').inv }
    expect(validateSave(JSON.parse(JSON.stringify(toSave(s)))).state.gather).toEqual(gather)
    const old = JSON.parse(JSON.stringify(toSave(base)))
    delete old.state.gather
    expect(validateSave(old).state.gather).toEqual(createGather())
  })
})
