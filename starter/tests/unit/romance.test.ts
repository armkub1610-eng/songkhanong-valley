import { describe, expect, it } from 'vitest'
import { CONTENT } from '../../src/data/content'
import { FRIEND_RECIPE, GIFT_ALIAS, GIFT_PREFS } from '../../src/data/gifts'
import { RECIPE } from '../../src/data/home'
import { ITEMS } from '../../src/data/items'
import { RIVALS, SCENE_PLACE, SCENE_TIME } from '../../src/data/romance'
import { BUILDING, VILLAGER } from '../../src/data/town'
import { dayIndexOf } from '../../src/sim/clock'
import { CANDIDATES, EVENT_LEVELS, type Content } from '../../src/sim/content'
import { friendPrices, giftLevel, giveGift, heartColor } from '../../src/sim/friendship'
import { createInventory } from '../../src/sim/inventory'
import { nextMorning } from '../../src/sim/overnight'
import { allHeartsSeen, findScene, morningDate, nextHeartEvent, rivalCouples, sawRival, type Moment } from '../../src/sim/romance'
import { toSave, validateSave } from '../../src/sim/save'
import { craftJewelry, finishScene, invite, keepDate, sceneNow } from '../../src/sim/social'
import { createNewGame, type GameState } from '../../src/sim/state'

const WAKE = { vitals: { energy: 100, energyMax: 100, fatigue: 0 }, wakeMinute: 360, fee: 0 }
const game = (hearts: Record<string, number> = {}, day = 1): GameState => ({ ...createNewGame([], 'z01-farm', 0, 6, 7), hearts, clock: { dayIndex: day, minute: 400 } })
/** ยืนตรงจุดและเวลาของฉากนี้พอดี */
function at(place: string, time: string): Omit<Moment, 'dayIndex'> {
  const p = SCENE_PLACE[place]
  const t = SCENE_TIME[time]
  const spot = 'building' in p ? { zone: 'x', x: 0, z: 0, inside: p.building } : { zone: p.zone, x: p.at[0], z: p.at[1], inside: null }
  return { ...spot, doors: {}, minute: t.spans[0][0], weather: t.wet ? 'rain' : 'sun' }
}

describe('ของขวัญตรงกับของจริงในเกม', () => {
  it('ชื่อในตารางความชอบมีของจริงรองรับ ยกเว้นของที่ยังไม่มีในเกม (จดไว้)', () => {
    const real = (n: string) => !!ITEMS[n] || (GIFT_ALIAS[n] ?? []).some((a) => (a.startsWith('kind:') || a.startsWith('*') ? true : !!ITEMS[a]))
    const missing = new Set(Object.values(GIFT_PREFS).flatMap((p) => [...p.loved, ...p.liked, ...p.disliked, ...p.hated]).filter((n) => !real(n)))
    expect([...missing].sort()).toEqual(['bait', 'cassia-flower', 'fertilizer', 'fodder', 'meal:lemongrass', 'nipa-soda', 'papaya-salad', 'poison-mushroom', 'rice-in-banana-leaf', 'trash', 'vegetable-juice', 'weed'])
    for (const list of Object.values(GIFT_ALIAS)) for (const a of list) if (!a.startsWith('kind:') && !a.startsWith('*')) expect(ITEMS[a], a).toBeTruthy()
  })
  it('ของโปรดที่เคยให้แล้วได้แค่เฉย ๆ ตอนนี้นับถูก', () => {
    expect(giftLevel('rin', 'milk-gold')).toBe('loved')
    expect(giftLevel('rin', 'fish:carp-l')).toBe('loved')
    expect(giftLevel('rin', 'fish:carp')).toBe('neutral')
    expect(giftLevel('bua', 'milk-good')).toBe('loved')
    expect(giftLevel('maprang', 'flake')).toBe('loved')
    expect(giftLevel('ing', 'food:springegg')).toBe('loved')
    expect(giftLevel('ploy', 'fish:tilapia-m')).toBe('disliked')
    expect(giftLevel('june', 'jewelry')).toBe('loved')
    expect(giftLevel('chan', 'food:burnt')).toBe('hated')
  })
  it('ห่อของขวัญ ×1.5 เฉพาะผลบวก', () => {
    const f = { points: { ploy: 100 }, gifted: {} }
    expect(giveGift(f, 'ploy', 'mushroom', 5, true).delta).toBe(30)
    expect(giveGift(f, 'ploy', 'chili', 5, true).delta).toBe(-6)
  })
  it('เพื่อนสนิทลดราคา และสอนสูตรตอนเช้าคืนละคน', () => {
    expect(friendPrices([{ price: 100 }], 'grocery', { chan: 70 })[0].price).toBe(90)
    expect(friendPrices([{ price: 100 }], 'grocery', { chan: 69 })[0].price).toBe(100)
    for (const [id, r] of Object.entries(FRIEND_RECIPE)) expect(!!VILLAGER[id] && !!RECIPE[r], `${id}/${r}`).toBe(true)
    let g = game({ pen: 50, chan: 50 })
    const first = nextMorning(g, WAKE)
    expect(first.report.social.recipe).toEqual({ from: 'pen', recipe: 'curry' })
    g = nextMorning(first.state, WAKE).state
    expect(g.home.recipes).toEqual(expect.arrayContaining(['curry', 'stirfry']))
    expect(nextMorning(g, WAKE).report.social.recipe).toBeNull()
  })
  it('เครื่องประดับต้องมีแร่และเงิน', () => {
    const g = { ...game(), money: 2000, inventory: { ...createInventory(), handItem: { id: 'shimmer', count: 1 } } }
    expect(craftJewelry(g)).toMatchObject({ money: 500 })
    expect(craftJewelry({ ...g, money: 10 })).toBeNull()
    expect(craftJewelry({ ...g, inventory: createInventory() })).toBeNull()
  })
})

describe('ฉากหัวใจจากบทจริง', () => {
  // ฉากคู่แข่งมีที่และเวลาซ้อนกับฉากหัวใจได้ (เกิดตอนแต้มยังน้อย) จึงตรวจฉากหัวใจแยก
  const HEARTS_ONLY: Content = { ...CONTENT, rivals: {} }
  it('ฉากคู่แข่งจากบทจริง: ครบ 6 คู่ คู่ละ 4 ฉาก สถานที่และเวลาที่เกมรู้จัก', () => {
    expect(Object.keys(CONTENT.rivals).sort()).toEqual(Object.keys(RIVALS).sort())
    for (const [key, f] of Object.entries(CONTENT.rivals)) {
      expect(f.events, key).toHaveLength(4)
      for (const e of f.events) {
        expect(SCENE_PLACE[e.place], `${key}/${e.place}`).toBeTruthy()
        expect(SCENE_TIME[e.time], `${key}/${e.time}`).toBeTruthy()
      }
    }
  })
  it('ทุกฉากของทั้ง 6 คนมีสถานที่และเวลาที่เกมรู้จัก', () => {
    for (const id of CANDIDATES) for (const e of CONTENT.hearts[id].events) {
      expect(SCENE_PLACE[e.place], `${id}/${e.place}`).toBeTruthy()
      expect(SCENE_TIME[e.time], `${id}/${e.time}`).toBeTruthy()
    }
    for (const p of Object.values(SCENE_PLACE)) if ('building' in p) expect(BUILDING[p.building]).toBeTruthy()
  })
  it('ดูครบ 1 คนตั้งแต่ดำถึงแดงได้ทั้ง 6 คน: ฉากเกิดตามลำดับ วันละฉาก แต้มไม่ถึงไม่เกิด', () => {
    for (const id of CANDIDATES) {
      let g = game({}, 10)
      expect(heartColor(g.hearts[id] ?? 0)).toBe('black')
      EVENT_LEVELS.forEach((level, i) => {
        const e = nextHeartEvent(CONTENT, g.life.romance, id)!
        expect(e.level).toBe(level)
        const m = at(e.place, e.time)
        const need = [1, 140, 420, 560][i]
        g = { ...g, clock: { dayIndex: 10 + i, minute: m.minute }, hearts: { [id]: need - 1 } }
        expect(sceneNow(HEARTS_ONLY, g, m.weather, m)).toBeNull()
        g.hearts[id] = need
        const hit = sceneNow(HEARTS_ONLY, g, m.weather, m)!
        expect(hit).toMatchObject({ kind: 'heart', id })
        g = finishScene(g, hit, i % 2)
        expect(g.hearts[id]).toBe(Math.max(0, need + (i % 2 ? -10 : 30)))
        expect(sceneNow(HEARTS_ONLY, { ...g, hearts: { [id]: 700 } }, m.weather, m)).toBeNull() // วันละฉาก
      })
      expect(allHeartsSeen(g.life.romance, id)).toBe(true)
      expect(nextHeartEvent(CONTENT, g.life.romance, id)).toBeNull()
      expect(validateSave(JSON.parse(JSON.stringify(toSave(g)))).state.life.romance.seen).toEqual({ [id]: 4 })
    }
  })
  it('ผิดที่ ผิดเวลา หรือผิดอากาศ ฉากไม่เกิด', () => {
    const e = CONTENT.hearts.bua.events.find((x) => x.level === 'yellow')! // เล้าเดช วันฝน
    const m = at(e.place, e.time)
    const g = { ...game({ bua: 500 }, 3), clock: { dayIndex: 3, minute: m.minute } }
    g.life.romance = { ...g.life.romance, seen: { bua: 2 } }
    expect(sceneNow(HEARTS_ONLY, g, 'rain', m)).not.toBeNull()
    expect(sceneNow(HEARTS_ONLY, g, 'sun', m)).toBeNull()
    expect(sceneNow(HEARTS_ONLY, g, 'rain', { ...m, inside: 'clinic' })).toBeNull()
    expect(sceneNow(HEARTS_ONLY, { ...g, clock: { dayIndex: 3, minute: 370 } }, 'rain', m)).toBeNull()
  })
})

describe('คู่แข่งหัวใจ', () => {
  const line = { speaker: 'ploy', text: '-', face: 'normal' as const }
  const fake: Content = { ...CONTENT, rivals: { 'ploy-it': { id: 'ploy-it', events: [0, 1, 2, 3].map(() => ({ level: 'purple' as const, place: 'ห้องสมุด', time: 'เช้า', script: [line] })) } } }
  const m = at('ห้องสมุด', 'เช้า')
  it('เห็นครบ 4 ฉากเว้น 14 วัน แล้วแต่งงานกันปี 4 ถ้าผู้เล่นไม่ได้แต่งกับฝ่ายใด', () => {
    let r = game().life.romance
    for (let i = 0; i < 4; i++) {
      const day = 20 + i * 14
      expect(findScene(fake, r, {}, { ...m, dayIndex: day })).toMatchObject({ kind: 'rival', key: 'ploy-it' })
      r = sawRival(r, 'ploy-it', day)
      expect(findScene(fake, r, {}, { ...m, dayIndex: day + 13 })).toBeNull()
    }
    expect(rivalCouples(r, dayIndexOf(3, 3, 30), null)).toEqual([])
    expect(rivalCouples(r, dayIndexOf(4, 0, 1), null)).toEqual(['ploy-it'])
    expect(rivalCouples(r, dayIndexOf(4, 0, 1), 'ploy')).toEqual([])
  })
  it('ผู้เล่นหัวใจถึงเขียวกับฝ่ายคู่จีบ ฉากคู่แข่งไม่เกิด', () => {
    const r = { ...game().life.romance, seen: { ploy: 4 } }
    expect(findScene(fake, r, { ploy: 279 }, { ...m, dayIndex: 30 })).not.toBeNull()
    expect(findScene(fake, r, { ploy: 280 }, { ...m, dayIndex: 30 })).toBeNull()
    for (const pair of Object.values(RIVALS)) for (const id of pair) expect(VILLAGER[id], id).toBeTruthy()
  })
})

describe('ชวนไปงาน', () => {
  const eve = dayIndexOf(1, 1, 23) // ก่อนคืนดอกไม้ไฟ
  it('ชวนล่วงหน้า 1 วัน ได้ +30 เมื่อไปงาน', () => {
    expect(invite(game({ june: 279 }, eve), 'june')).toBeNull()
    expect(invite(game({ june: 300 }, eve - 1), 'june')).toBeNull()
    const g = invite(game({ june: 300 }, eve), 'june')!
    expect(invite(g, 'ploy')).toBeNull()
    const day = nextMorning(g, WAKE)
    expect(day.report.social.invitedBy).toBeNull()
    expect(keepDate(day.state)).toMatchObject({ partner: 'june', state: { hearts: { june: 330 } } })
    expect(keepDate(keepDate(day.state).state).partner).toBeNull()
  })
  it('ไม่ชวนใคร: คนหัวใจสูงสุดมาชวนเอง; ไม่มีใครถึงเขียวก็ไม่มีใครมา; ผิดนัดแล้วนัดหาย', () => {
    const r = nextMorning(game({ june: 300, ing: 350 }, eve), WAKE)
    expect(r.report.social.invitedBy).toBe('ing')
    expect(nextMorning(r.state, WAKE).state.life.romance.date).toBeNull()
    expect(morningDate(game().life.romance, { june: 200 }, eve + 1).invitedBy).toBeNull()
  })
})
