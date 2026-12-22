// องุ่น ห้องบ่ม ถัง อายุไวน์ และการให้เป็นของขวัญ
import { afterAll, describe, expect, it } from 'vitest'
import { CROP, UNLOCK_SHIPPED } from '../../src/data/crops'
import { EXTRA_BUILDS } from '../../src/data/home'
import { ITEMS } from '../../src/data/items'
import { SHOP_DISPLAY } from '../../src/data/shops'
import { CHILDREN } from '../../src/data/wine'
import { BARREL_AT, CELLAR_DOOR, cellarProps, PATHS } from '../../src/farm2d/layout'
import { displaySlots } from '../../src/farm2d/scenes/rooms'
import { createRanch } from '../../src/sim/animals'
import { grocerySeeds, canSow } from '../../src/sim/crops'
import { giveGift } from '../../src/sim/friendship'
import { createHome, homeOvernight, nextBuild, readHome, startBuild, type Home } from '../../src/sim/home'
import { createInventory } from '../../src/sim/inventory'
import { loadAnySave, toSave } from '../../src/sim/save'
import { canShip } from '../../src/sim/shipping'
import { createNewGame } from '../../src/sim/state'
import { barrelState, bottleBarrel, fillBarrel, rackList, takeBottle, wineOf } from '../../src/sim/wine'
import { farm2dZone, setCellar } from '../../src/world/farm2dZone'
import { isWalkable } from '../../src/world/geometry'

const cellar = (): Home => ({ ...createHome(), built: ['winecellar'] })
const bag = (id: string, count: number) => ({ ...createInventory(), size: 'large' as const, handItem: null, items: [{ id, count }, null, null, null, null, null, null, null] })

describe('องุ่น', () => {
  it('ค่าตามคำสั่ง ปลูกฤดูใบไม้ร่วง ขายที่ร้านของชำและโชว์บนชั้น', () => {
    expect(CROP.grape).toMatchObject({ seasons: ['autumn'], seedPrice: 600, growDays: 10, regrowDays: 4, sell: 120, source: 'grocery' })
    expect(ITEMS['seed:grape'].crop).toBe('grape')
    expect(canSow('grape', 'autumn').ok).toBe(true)
    expect(canSow('grape', 'summer').ok).toBe(false)
    expect(grocerySeeds('autumn', {}).map((c) => c.id)).toContain('grape')
    expect(SHOP_DISPLAY.grocery).toContain('seed:grape')
    expect(displaySlots('grocery').length).toBeGreaterThanOrEqual(SHOP_DISPLAY.grocery.length)
  })
  it('เซฟเก่าที่ปลดล็อกผักโขมแล้วยังปลดล็อกอยู่ แม้ไม่เคยส่งองุ่น', () => {
    const shipped = Object.fromEntries(['eggplant', 'lemongrass', 'carrot', 'yam'].map((id) => [id, UNLOCK_SHIPPED]))
    expect(grocerySeeds('autumn', shipped).map((c) => c.id)).toContain('spinach')
  })
})

describe('ห้องบ่มไวน์', () => {
  it('ช่างไม้สร้าง 12,000 + ไม้ 150 เมื่อไรก็ได้ ไม่กระทบลำดับต่อเติม', () => {
    const [def] = EXTRA_BUILDS
    expect(def).toMatchObject({ id: 'winecellar', money: 12000, wood: 150 })
    const h = { ...createHome(), wood: 150 }
    expect(startBuild(h, 11999, 0, def)).toEqual({ ok: false, error: 'money' })
    expect(startBuild({ ...h, wood: 149 }, 12000, 0, def)).toEqual({ ok: false, error: 'wood' })
    const r = startBuild(h, 12000, 0, def)
    if (!r.ok) throw new Error(r.error)
    expect([r.money, r.home.wood]).toEqual([0, 0])
    const done = homeOvernight(r.home, createRanch(), 3).home
    expect(done.built).toEqual(['winecellar'])
    expect(nextBuild(done)?.id).toBe('coop')
    expect(startBuild({ ...done, wood: 999 }, 99999, 4, def)).toEqual({ ok: false, error: 'done' })
  })
  it('องุ่น 5 ได้ 1 ขวดใน 7 วัน ราคาขึ้นหลัง 1 ฤดู และ 1 ปี', () => {
    expect(fillBarrel(createHome(), bag('grape', 9), 0, 10)).toBeNull()
    expect(fillBarrel(cellar(), bag('grape', 4), 0, 10)).toBeNull()
    const f = fillBarrel(cellar(), bag('grape', 7), 0, 10)!
    expect(f.inv.items[0]).toEqual({ id: 'grape', count: 2 })
    expect(fillBarrel(f.home, bag('grape', 9), 0, 11)).toBeNull()
    expect(barrelState(f.home, 0, 16)).toEqual({ state: 'aging', left: 1 })
    expect(bottleBarrel(f.home, 0, 16)).toBeNull()
    expect(barrelState(f.home, 0, 17).state).toBe('ready')
    const h = bottleBarrel(f.home, 0, 20)!
    expect(wineOf(h)).toEqual({ barrels: [null, null, null], rack: [17] })
    const sell = (today: number) => rackList(h, today)[0].grade.sell
    expect([sell(20), sell(46), sell(47), sell(136), sell(137)]).toEqual([900, 900, 1400, 1400, 2200])
    const t = takeBottle(h, bag('radish', 1), 'wine-aged', 50)!
    expect(t.inv.items[1]).toEqual({ id: 'wine-aged', count: 1 })
    expect(wineOf(t.home).rack).toEqual([])
    expect(takeBottle(h, bag('radish', 1), 'wine', 50)).toBeNull()
    for (const id of ['wine', 'wine-aged', 'wine-vintage']) expect(canShip(id)).toBe(true)
  })
  it('ให้ไวน์ได้เฉพาะผู้ใหญ่', () => {
    const f = { points: {}, gifted: {} }
    for (const id of CHILDREN) expect(giveGift(f, id, 'wine-aged', 5)).toMatchObject({ taken: false, level: null, delta: 0 })
    expect(giveGift(f, 'boon', 'wine', 5).taken).toBe(true)
  })
  it('เซฟเก่าไม่มีไวน์โหลดได้ เซฟใหม่เก็บถังและชั้นครบ ค่าผิดรูปถูกทิ้ง', () => {
    const g = createNewGame([], 'z01-farm', 0, 0, 1)
    const old = JSON.parse(JSON.stringify(toSave(g)))
    expect(loadAnySave(old).save.state.home.wine).toBeUndefined()
    g.home = { ...cellar(), wine: { barrels: [3, null, 5], rack: [1, 2] } }
    const back = loadAnySave(JSON.parse(JSON.stringify(toSave(g)))).save.state.home
    expect([back.built, back.wine]).toEqual([['winecellar'], g.home.wine])
    expect(readHome({ wine: { barrels: ['x', -1], rack: 'no' } }).wine).toEqual({ barrels: [null, null, null], rack: [] })
  })
})

describe('ที่ตั้งในฟาร์ม', () => {
  afterAll(() => setCellar(null))
  it('ไม่ขวางทางเดิน สะพาน หรือจุดกดใช้ และเดินถึงประตูกับถังได้', () => {
    const before = farm2dZone.markers!
    setCellar(['empty', 'aging', 'ready'])
    for (const p of PATHS)
      for (let i = 1; i < p.points.length; i++)
        for (let k = 0; k <= 10; k++) {
          const [[ax, az], [bx, bz]] = [p.points[i - 1], p.points[i]]
          const [x, z] = [ax + ((bx - ax) * k) / 10, az + ((bz - az) * k) / 10]
          const own = cellarProps(['empty', 'empty', 'empty']).slice(-4)
          for (const o of own) {
            const b = o.solid ?? { x0: o.at[0] - o.foot![0], x1: o.at[0] + o.foot![0], z0: o.at[1] - o.foot![1], z1: o.at[1] }
            expect(x > b.x0 - 0.6 && x < b.x1 + 0.6 && z > b.z0 - 0.3 && z < b.z1 + 0.3, `${o.sprite} ทับทาง ${x},${z}`).toBe(false)
          }
        }
    for (const m of farm2dZone.markers!.filter((m) => m.action)) expect(isWalkable(farm2dZone, m.at[0], m.at[1]), m.key).toBe(true)
    // เดินจากทางลงหาดถึงประตูห้องบ่ม
    for (let k = 0; k <= 20; k++) expect(isWalkable(farm2dZone, 1.2 + ((CELLAR_DOOR[0] - 1.2) * k) / 20, 29.2)).toBe(true)
    expect(BARREL_AT).toHaveLength(3)
    setCellar(null)
    expect(farm2dZone.markers).toBe(before)
  })
})
