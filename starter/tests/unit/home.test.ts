import { describe, expect, it } from 'vitest'
import * as assets from '../../src/assets/registry'
import { BUILDS, COOKWARE, GREENHOUSE_PLOTS, RECIPE, RECIPES, type Cookware } from '../../src/data/home'
import { ITEMS, foodId } from '../../src/data/items'
import { createRanch } from '../../src/sim/animals'
import { sowPlot } from '../../src/sim/farm'
import { canCook, cook, createHome, hasGreenhouse, homeOvernight, houseLevel, ingredientOf, nextBuild, orderCookware, pantry, readCookbook, startBuild, store, type Home } from '../../src/sim/home'
import { createInventory } from '../../src/sim/inventory'
import { nextMorning } from '../../src/sim/overnight'
import { createPlot } from '../../src/sim/plot'
import { toSave, validateSave } from '../../src/sim/save'
import { buyForHome, shopOffers } from '../../src/sim/shop'
import { createNewGame, type GameState } from '../../src/sim/state'
import { isWalkable } from '../../src/world/geometry'
import { getZone } from '../../src/world/zones'

;(globalThis as { document?: unknown }).document ??= {}
const WAKE = { vitals: { energy: 100, energyMax: 100, fatigue: 0 }, wakeMinute: 360, fee: 0 } as never
const ALL_TOOLS = Object.keys(COOKWARE) as Cookware[]
const empty = () => ({ ...createInventory(), handItem: null })
const kitchen = (extra: Partial<Home> = {}): Home => ({ ...createHome(), built: ['coop', 'house1'], cookware: ALL_TOOLS, ...extra })

describe('ต่อเติมกับช่างโต้ง (9.1)', () => {
  it('ทำตามลำดับ อย่างละ 3 วัน ครบ 5 งาน และให้ผลจริง', () => {
    let home: Home = { ...createHome(), wood: 5000 }
    let ranch = createRanch()
    let money = 100000
    let day = 0
    for (const b of BUILDS) {
      expect(nextBuild(home)?.id).toBe(b.id)
      const r = startBuild(home, money, day)
      if (!r.ok) throw new Error(r.error)
      expect(money - r.money).toBe(b.money)
      expect(home.wood - r.home.wood).toBe(b.wood)
      ;({ home, money } = r)
      expect(startBuild(home, money, day)).toEqual({ ok: false, error: 'busy' })
      for (let i = 1; i <= 3; i++) {
        const n = homeOvernight(home, ranch, ++day)
        expect(n.night.finished).toBe(i === 3 ? b.id : null)
        ;({ home, ranch } = n)
      }
    }
    expect(ranch.level).toEqual({ coop: 2, barn: 2 })
    expect(houseLevel(home)).toBe(3)
    expect(hasGreenhouse(home)).toBe(true)
    expect(startBuild(home, money, day)).toEqual({ ok: false, error: 'done' })
  })
  it('เงินหรือไม้ไม่พอสั่งไม่ได้; ซื้อไม้เข้ากองไม้', () => {
    expect(startBuild({ ...createHome(), wood: 300 }, 4999, 0)).toEqual({ ok: false, error: 'money' })
    expect(startBuild({ ...createHome(), wood: 299 }, 5000, 0)).toEqual({ ok: false, error: 'wood' })
    const offer = shopOffers('carpenter', 'spring', empty())[0]
    expect(buyForHome(offer, 3, createHome(), 2000, 0)).toMatchObject({ ok: true, money: 500, home: { wood: 30 } })
  })
})

describe('ครัวและสูตรอาหาร (9.2)', () => {
  it('มีอย่างน้อย 40 สูตร ไม่ซ้ำวัตถุดิบกัน ทุกวัตถุดิบมีจริง และทุกจานมีโมเดล', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(40)
    expect(new Set(RECIPES.map((r) => [...r.needs].sort().join('+'))).size).toBe(RECIPES.length)
    for (const r of RECIPES) {
      for (const n of r.needs) if (n !== 'fish') expect(ingredientOf(n), `${r.id}: ${n}`).toBe(n)
      expect(assets.isPlaceholder(assets.make('food', r.id)), r.id).toBe(false)
      const cost = r.needs.reduce((s, n) => s + (ITEMS[n]?.sell ?? 0), 0)
      expect(r.sell, `${r.id} ขายได้ไม่ต่ำกว่าวัตถุดิบ`).toBeGreaterThanOrEqual(cost)
      expect(ITEMS[foodId(r.id)].sell).toBe(r.sell)
    }
  })
  it('ทำได้ครบทุกสูตรเมื่อมีอุปกรณ์และวัตถุดิบ (เฟส 7: ≥ 40 สูตร)', () => {
    let done = 0
    for (const r of RECIPES.filter((x) => !x.needs.includes('fish'))) {
      let h = kitchen()
      for (const n of r.needs) h = store(h, { id: n, count: 1 })
      expect(canCook(h, empty(), r)).toBe(true)
      const c = cook(h, empty(), r.needs)
      expect(c).toMatchObject({ ok: true, dish: r.id })
      if (c.ok) expect(c.home.storage).toEqual([])
      done++
    }
    expect(done + RECIPES.filter((x) => x.needs.includes('fish')).length).toBe(RECIPES.length)
  })
  it('ใช้เกรดต่ำก่อน หยิบจากตู้ กระเป๋า และมือได้ และจำนวนพอดี', () => {
    const h = store(store(kitchen(), { id: 'milk-gold', count: 1 }), { id: 'milk', count: 2 })
    const c = cook(h, empty(), ['milk'])
    if (!c.ok) throw new Error('ต้องทำได้')
    expect(c.home.storage).toEqual([{ id: 'milk-gold', count: 1 }, { id: 'milk', count: 1 }])
    const inv = { ...empty(), items: [{ id: 'egg', count: 2 }, null], handItem: { id: 'chili', count: 1 } }
    const o = cook(kitchen(), inv, ['egg', 'chili'])
    expect(o).toMatchObject({ ok: true, dish: 'omelet', inv: { items: [{ id: 'egg', count: 1 }, null], handItem: null } })
    expect(pantry(kitchen(), inv)).toEqual({ egg: 2, chili: 1 })
  })
  it('ค้นพบสูตรใหม่จากการทดลอง ไม่ตรงสูตรได้อาหารพัง ขาดอุปกรณ์ไม่เสียของ ไม่มีครัวทำไม่ได้', () => {
    const h = store(store(kitchen(), { id: 'strawberry', count: 2 }), { id: 'corn', count: 1 })
    expect(h.recipes).not.toContain('jam')
    const jam = cook(h, empty(), ['strawberry'])
    expect(jam).toMatchObject({ ok: true, dish: 'jam', learned: true })
    if (jam.ok) expect(jam.home.recipes).toContain('jam')
    expect(cook(h, empty(), ['strawberry', 'corn'])).toMatchObject({ ok: true, dish: 'burnt', learned: false })
    expect(cook({ ...h, cookware: [] }, empty(), ['strawberry'])).toEqual({ ok: false, error: 'tools', tools: ['pot'] })
    expect(cook({ ...h, built: [] }, empty(), ['strawberry'])).toEqual({ ok: false, error: 'kitchen' })
    expect(cook(h, empty(), ['strawberry', 'egg'])).toEqual({ ok: false, error: 'ingredients' })
  })
  it('อุปกรณ์สั่งที่ร้านของชำได้หลังมีครัว มาส่งใน 3 วัน และสั่งซ้ำไม่ได้', () => {
    const ids = (h: Home) => shopOffers('grocery', 'spring', empty(), {}, undefined, h).map((o) => o.id).filter((x) => x.startsWith('cookware:'))
    expect(ids(createHome())).toEqual([])
    const h = orderCookware(kitchen({ cookware: [] }), 'pan', 5)
    expect(ids(h)).toHaveLength(6)
    expect(homeOvernight(h, createRanch(), 7).home.cookware).toEqual([])
    expect(homeOvernight(h, createRanch(), 8)).toMatchObject({ home: { cookware: ['pan'], orders: [] }, night: { delivered: ['pan'] } })
  })
  it('ตำราห้องสมุดได้สัปดาห์ละสูตร', () => {
    const a = readCookbook(createHome(), 3)!
    expect(RECIPE[a.recipe.id]).toBeDefined()
    expect(readCookbook(a.home, 6)).toBeNull()
    expect(readCookbook(a.home, 7)!.recipe.id).not.toBe(a.recipe.id)
  })
})

describe('เรือนกระจกและเซฟ', () => {
  it('ปลูกได้ทุกฤดู ไม่เหี่ยวตอนเปลี่ยนฤดู ไม่โดนพายุ ไม่เปียกเพราะฝน', () => {
    const plot = { ...createPlot('gh1'), tilled: true }
    expect(sowPlot(plot, 'kumquat', 'winter').ok).toBe(true)
    expect(sowPlot({ ...plot, id: 'p1' }, 'kumquat', 'winter').ok).toBe(false)
    const planted = { ...sowPlot(plot, 'radish', 'spring').plot, wet: true }
    let s: GameState = { ...createNewGame([planted], 'z01-farm', 0, 6, 7) }
    s = { ...s, clock: { ...s.clock, dayIndex: 29 } } // คืนสุดท้ายของฤดูใบไม้ผลิ
    s = nextMorning(s, WAKE, 'storm').state
    expect(s.plots[0]).toMatchObject({ crop: 'radish', growth: 1, wet: false })
    expect(s.plots[0].withered).toBeFalsy()
  })
  it('ทุกแปลงและจุดใช้งานในบ้านอยู่ในพื้นที่ห้อง', () => {
    const gh = getZone('in:greenhouse')
    expect(gh.plots).toHaveLength(GREENHOUSE_PLOTS.length)
    for (const z of ['in:greenhouse', 'in:home1', 'in:home2', 'in:home3'].map(getZone))
      for (const p of [...z.plots, ...(z.markers ?? [])]) expect(isWalkable(z, p.at[0], p.at[1]), `${z.id} ${JSON.stringify(p)}`).toBe(true)
  })
  it('เซฟเก็บบ้านครบ เซฟเก่าได้บ้านเริ่มต้น และไม้ในกระเป๋าเดิมย้ายไปกองไม้', () => {
    const base = createNewGame([], 'z01-farm', 0, 6, 7)
    const s: GameState = { ...base, home: store(kitchen({ wood: 12, job: { id: 'barn', done: 9 } }), { id: 'egg', count: 3 }) }
    expect(validateSave(JSON.parse(JSON.stringify(toSave(s)))).state.home).toEqual(s.home)
    const old = JSON.parse(JSON.stringify(toSave(base)))
    delete old.state.home
    old.state.inventory.items[0] = { id: 'wood', count: 40 }
    const loaded = validateSave(old).state
    expect(loaded.home).toEqual({ ...createHome(), wood: 40 })
    expect(loaded.inventory.items[0]).toBeNull()
  })
})
