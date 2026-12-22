import { describe, expect, it } from 'vitest'
import { CONTENT } from '../../src/data/content'
import { EVENTS, RADIO_GOODS } from '../../src/data/daily'
import { ITEMS } from '../../src/data/items'
import { GOLDEN_SEEDS, SPIRITS } from '../../src/data/lotus'
import { VILLAGER } from '../../src/data/town'
import { dateOf, dayIndexOf } from '../../src/sim/clock'
import type { Content } from '../../src/sim/content'
import { answerEvent, applyEffect, dailyMorning, fulfil, learnFromRadio, letterDue, listen, openMail, orderRadio, radioShop, readMail, unread } from '../../src/sim/daily'
import { chartToday, enter } from '../../src/sim/festival'
import { createField } from '../../src/sim/field'
import { createInventory } from '../../src/sim/inventory'
import { giftSpirit, giveSeed, hire, offer, searchCaveMouth, seedLuck, tradeCoins, treeBloom, workload } from '../../src/sim/lotus'
import { nextMorning } from '../../src/sim/overnight'
import { toSave, validateSave } from '../../src/sim/save'
import { createNewGame, type GameState } from '../../src/sim/state'
import { weatherOn } from '../../src/sim/weather'

const WAKE = (g: GameState) => ({ vitals: g.vitals, wakeMinute: 360, fee: 0 })
const game = (day = 1, plots = createField(7)): GameState => ({ ...createNewGame(plots, 'z01-farm', 0, 6, 7), clock: { dayIndex: day, minute: 400 } })
const hold = (g: GameState, id: string, count = 1): GameState => ({ ...g, inventory: { ...createInventory(), handItem: { id, count } } })
/** ให้ของเดียวกันแก่ภูตหลายวันจนสนิท */
const befriend = (g: GameState, id: string): GameState => ({ ...g, life: { ...g.life, lotus: { ...g.life.lotus, spirits: { ...g.life.lotus.spirits, [id]: { ...g.life.lotus.spirits[id], points: 60 } } } } })
const planted = (crop: string, n: number, stage = 1, wet = false) => createField(7).map((p, i) => (i < n ? { ...p, debris: null, tilled: true, crop, stage, growth: stage === 3 ? 99 : 1, wet } : p))
const dryDay = Array.from({ length: 60 }, (_, i) => i + 1).find((d) => weatherOn(7, d) === 'sun' && weatherOn(7, d + 1) === 'sun' && d < 25)!

describe('ภูตบัว', () => {
  it('ของโปรดมีจริง ให้ของวันละชิ้น วันเกิดได้ 3 เท่า', () => {
    for (const s of SPIRITS) for (const id of s.loved) expect(ITEMS[id], id).toBeTruthy()
    const g = hold(game(), 'cucumber', 3)
    const r = giftSpirit(g, 'rain')!
    expect(r.delta).toBe(8)
    expect(giftSpirit(r.state, 'rain')).toBeNull()
    expect(giftSpirit(r.state, 'leaf')?.delta).toBe(3)
    expect(giftSpirit({ ...g, clock: { dayIndex: dayIndexOf(1, 1, 3), minute: 400 } }, 'rain')?.delta).toBe(24)
    expect(giftSpirit(hold(game(), 'food:burnt'), 'rain')?.delta).toBe(-5)
  })
  it('จ้างได้เมื่อสนิท พร้อมกัน 3 ตน ครั้งละ 1/3/7 วัน', () => {
    let g = game()
    expect(hire(g, 'rain', 'water', 3)).toEqual({ ok: false, error: 'shy' })
    for (const s of SPIRITS) g = befriend(g, s.id)
    expect(hire(g, 'rain', 'water', 2)).toEqual({ ok: false, error: 'days' })
    for (const id of ['rain', 'leaf', 'stem']) {
      const r = hire(g, id, 'water', 1)
      if (!r.ok) throw new Error(r.error)
      g = r.state
    }
    expect(hire(g, 'rain', 'water', 1)).toEqual({ ok: false, error: 'busy' })
    expect(hire(g, 'pod', 'water', 1)).toEqual({ ok: false, error: 'full' })
    const after = nextMorning(g, WAKE(g))
    expect(after.report.spirits.left).toEqual(['rain', 'leaf', 'stem'])
    expect(hire(after.state, 'pod', 'water', 1).ok).toBe(true)
  })
  it('จ้างรดน้ำ 3 วัน: พืชโตเองโดยผู้เล่นไม่ต้องรด แล้วหยุดเมื่อครบกำหนด', () => {
    let g = befriend(game(dryDay, planted('radish', 10, 1, true)), 'rain')
    const r = hire(g, 'rain', 'water', 1)
    if (!r.ok) throw new Error(r.error)
    const m = nextMorning(r.state, WAKE(g))
    expect(m.report.weather).toBe('sun')
    expect(m.report.spirits.watered).toBe(10)
    expect(m.state.plots.filter((p) => p.crop && p.wet)).toHaveLength(10)
    g = nextMorning(m.state, WAKE(g)).state
    expect(g.plots.filter((p) => p.crop).every((p) => (p.growth ?? 0) >= 3)).toBe(true)
    expect(nextMorning(g, WAKE(g)).report.spirits.watered).toBe(0)
  })
  it('เก็บผลใส่กล่องส่งของ ไม่แตะดอกไม้; ฝีมือและงานถนัดทำได้มากขึ้น', () => {
    const plots = planted('radish', 5, 3).map((p, i) => (i === 4 ? { ...p, crop: 'marigold' } : p))
    const g = befriend(game(dryDay, plots), 'leaf')
    const r = hire(g, 'leaf', 'harvest', 3)
    if (!r.ok) throw new Error(r.error)
    const m = nextMorning(r.state, WAKE(g))
    expect(m.report.spirits.picked).toBe(4)
    expect(m.state.shipping.box).toEqual([{ id: 'radish', count: 4 }])
    expect(m.state.plots.filter((p) => p.crop === 'marigold')).toHaveLength(1)
    const base = game().life.lotus.spirits.leaf
    expect(workload('leaf', base, 'harvest')).toBeGreaterThan(workload('leaf', base, 'water'))
    expect(workload('rain', { ...base, skill: { ...base.skill, water: 10 } }, 'water')).toBeGreaterThan(workload('rain', base, 'water'))
  })
  it('ดูแลสัตว์: ใช้อาหารที่มีจริง ไม่เสกขึ้นมา', () => {
    const g = befriend(game(dryDay), 'pod')
    const a = { kind: 'hen' as const, name: 'ก', age: 99, heart: 5, fed: true, petted: false, brushed: false, outside: false, hungryDays: 0, sickDays: 0, awayUntil: null, productDays: 0, ready: false, pregnant: null, champion: false }
    g.ranch.animals = [{ ...a, id: 'a1' }, { ...a, id: 'a2' }]
    g.ranch.supplies.chickenfeed = 1
    const r = hire(g, 'pod', 'animals', 1)
    if (!r.ok) throw new Error(r.error)
    const m = nextMorning(r.state, WAKE(g))
    expect(m.state.ranch.animals.map((x) => [x.fed, x.petted])).toEqual([[true, true], [false, true]])
    expect(m.state.ranch.supplies.chickenfeed).toBe(0)
  })
})

describe('เมล็ดคูนทอง 10 + 1', () => {
  it('เก็บได้ครบทุกทาง พลังสูงสุดขึ้นถึง 200 ซ้ำไม่ได้ เซฟแล้วยังอยู่', () => {
    let g: GameState = { ...game(), money: 6000 }
    const take = (next: GameState | null) => {
      expect(next).not.toBeNull()
      g = next!
    }
    // 1, 2, 6, 8: ทำงานไปเรื่อย ๆ แล้วเจอ
    for (const [where, floor] of [['farm', 0], ['yard', 12], ['tide', 12], ['mouth', 0]] as const) {
      const found = Array.from({ length: 2000 }, (_, i) => i).find((i) => seedLuck(g, where, i, floor))
      expect(found, where).toBeDefined()
      take(seedLuck(g, where, found!, floor))
      expect(seedLuck(g, where, found!, floor)).toBeNull()
    }
    expect(Array.from({ length: 2000 }, (_, i) => i).some((i) => seedLuck(game(), 'yard', i, 5))).toBe(false)
    // 3 ถวาย 5 ครั้ง และเต่าเฒ่า 10 วันติด
    for (let i = 0; i < 10; i++) {
      const r = offer(hold({ ...g, clock: { dayIndex: 10 + i, minute: 400 } }, 'morningglory'))!
      expect([r.seed, r.turtle]).toEqual([i === 4, i === 9])
      g = r.state
    }
    // 4 ชนะว่ายข้ามคลอง
    g = { ...g, clock: { dayIndex: dayIndexOf(2, 1, 1), minute: 700 } }
    const swim = enter(g, { play: 'swim', taps: chartToday(g, 'swim') })
    if (!swim.ok) throw new Error(swim.error)
    g = swim.state
    // 5 หลังปากเหมืองน้ำลด: เฉพาะหน้าหนาว
    expect(searchCaveMouth(g)).toBeNull()
    take(searchCaveMouth({ ...g, clock: { dayIndex: dayIndexOf(2, 3, 5), minute: 400 } }))
    // 7 วิทยุวันเสาร์
    const sat = Array.from({ length: 30 }, (_, i) => dayIndexOf(3, 0, 1) + i).find((d) => dateOf(d).weekday === 5)!
    take(orderRadio({ ...g, clock: { dayIndex: sat, minute: 400 } }, 'golden-seed'))
    // 9 ดอกไม้ 80 ต้น
    g = { ...g, plots: planted('marigold', 80, 1, true) }
    expect(nextMorning({ ...g, plots: planted('marigold', 79, 1, true) }, WAKE(g)).report.spirits.flowers).toBe(false)
    const m = nextMorning(g, WAKE(g))
    expect(m.report.spirits.flowers).toBe(true)
    g = m.state
    // 10 เหรียญ 1,000
    expect(tradeCoins(g)).toBeNull()
    g = { ...g, life: { ...g.life, festival: { ...g.life.festival, coins: 1200 } } }
    take(tradeCoins(g))
    expect(g.life.festival.coins).toBe(200)

    expect([...g.life.lotus.seeds].sort()).toEqual(GOLDEN_SEEDS.map((s) => s.id).sort())
    expect(treeBloom(g.life.lotus)).toBe(1)
    expect(g.vitals.energyMax).toBe(200)
    expect(giveSeed(g, 'farm')).toBeNull()
    expect(validateSave(JSON.parse(JSON.stringify(toSave(g)))).state.life).toEqual(g.life)
  })
  it('ถวายวันละครั้ง ขาดวันหนึ่งเต่านับใหม่ ของไม่เหมาะถวายไม่ได้', () => {
    const r = offer(hold(game(), 'morningglory'))!
    expect(offer(hold(r.state, 'morningglory'))).toBeNull()
    const later = offer(hold({ ...r.state, clock: { dayIndex: 3, minute: 400 } }, 'morningglory'))!
    expect(later.state.life.lotus.offered.turtle).toBe(1)
    for (const id of ['copper', 'food:burnt', 'seed:radish']) expect(offer(hold(game(), id)), id).toBeNull()
    const tired = { ...game(), vitals: { energy: 20, energyMax: 100, fatigue: 50 } }
    expect(offer(hold(tired, 'tomato'))?.state.vitals.fatigue).toBe(25)
    expect(offer(hold(tired, 'food:cake'))?.state.vitals.energy).toBe(50)
    expect(offer(hold(tired, 'jasmine'))?.state.life.lotus.spirits.mist.points).toBe(2)
  })
})

describe('วิทยุ', () => {
  it('พยากรณ์ตรงกับอากาศวันพรุ่งนี้จริง ข่าวบอกงานใกล้ถึง พายุไม่มีสัญญาณ', () => {
    for (let d = 0; d < 120; d++) expect(listen(CONTENT, game(d, []), 'forecast', 'sun')).toMatchObject({ weather: weatherOn(7, d + 1) })
    expect(listen(CONTENT, game(5, []), 'news', 'sun')).toMatchObject({ festival: { id: 'tea', inDays: 1 } })
    expect(listen(CONTENT, game(5, []), 'news', 'storm')).toEqual({ channel: 'static' })
    // ละครวิทยุ 12 ตอนจาก docs/content/radio.json: สัปดาห์ที่ 12 = ตอนสุดท้าย
    expect(listen(CONTENT, game(80, []), 'drama', 'sun')).toMatchObject({ episode: 11, text: CONTENT.radio!.drama[11] })
    expect(CONTENT.radio!.drama).toHaveLength(12)
  })
  it('สอนสูตรวันที่ 14 และ 28 เรียนได้ครั้งเดียว', () => {
    const g = game(13, [])
    expect(listen(CONTENT, g, 'lesson', 'sun')).toMatchObject({ recipe: expect.any(String) })
    const r = learnFromRadio(g)!
    expect(r.home.recipes).toHaveLength(g.home.recipes.length + 1)
    expect(learnFromRadio(r)).toBeNull()
    expect(learnFromRadio(game(14, []))).toBeNull()
  })
  it('ช้อปวันเสาร์: จ่ายเงินแล้วของมาวางหน้าประตูเช้าวันถัดไป', () => {
    for (const x of RADIO_GOODS) expect(ITEMS[x.id], x.id).toBeTruthy()
    expect(radioShop(game(4, []))).toEqual([])
    const g = { ...game(5, []), money: 3000 }
    const [seed, good] = radioShop(g)
    expect(seed.id).toBe('golden-seed')
    expect(orderRadio(g, 'golden-seed')).toBeNull()
    const paid = orderRadio(g, good.id)!
    expect(paid.money).toBe(3000 - good.price)
    expect(nextMorning(paid, WAKE(g)).state.life.porch).toEqual(expect.arrayContaining([{ id: good.id, count: good.count }]))
  })
})

describe('ตู้จดหมาย', () => {
  const letters = [
    { id: 'a', from: 'kheng', trigger: { gates: 1 }, text: '-' },
    { id: 'b', from: 'ploy', trigger: { friend: { ploy: 0.5 }, season: 'spring' }, text: '-' },
    { id: 'c', from: 'x', trigger: {}, text: '-' },
    { id: 'd', from: 'x', trigger: { typo: 1 }, text: '-' },
  ]
  it('ส่งเมื่อเงื่อนไขครบ ครั้งเดียว ไม่รู้จักเงื่อนไข = ไม่ส่ง', () => {
    const g = { ...game(2, []), hearts: { ploy: 400 } }
    expect(letters.map((l) => letterDue(g, l))).toEqual([false, true, false, false])
    g.gate = { repaired: 1 }
    const r = dailyMorning(g, letters, 'sun')
    expect(r.night.mail).toEqual(['letter:a', 'letter:b'])
    expect(dailyMorning(r.state, letters, 'sun').night.mail).toEqual([])
    const c: Content = { ...CONTENT, letters }
    expect(openMail(c, r.state.life.daily.mail[0])).toEqual({ from: 'kheng', title: 'จดหมายจากลุงวอลเตอร์', text: '-' })
    expect(unread(readMail(r.state, 'letter:a', 2))).toBe(1)
  })
  it('คำเชิญมาวันก่อนงาน พร้อมบทประกาศจริง', () => {
    const r = nextMorning(game(4, []), WAKE(game()))
    expect(r.report.daily.mail).toEqual(['festival:tea'])
    expect(openMail(CONTENT, r.state.life.daily.mail[0]).text).toBe(CONTENT.festivals!.tea.announce)
  })
})

describe('เหตุการณ์สุ่ม', () => {
  it('มีอย่างน้อย 30 เรื่อง คนและของมีจริง', () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(30)
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length)
    for (const e of EVENTS) {
      if (e.who) expect(VILLAGER[e.who], e.id).toBeTruthy()
      for (const f of [e.yes, e.no]) if (f?.item) expect(ITEMS[f.item.id], e.id).toBeTruthy()
      if (e.kind !== 'request') expect(e.yes, e.id).toBeTruthy()
    }
  })
  it('เล่น 3 ปี: เกิดหลากหลาย ไม่ซ้ำใน 28 วัน ไม่ทับวันงาน เงินไม่ติดลบ', () => {
    let g: GameState = { ...game(0, []), inventory: { ...createInventory(), items: [{ id: 'tomato', count: 99 }, { id: 'marigold', count: 99 }] } }
    g.ranch.dog.heart = 5
    const seen: Record<string, number> = {}
    let total = 0
    for (let i = 0; i < 360; i++) {
      const r = nextMorning(g, WAKE(g))
      const id = r.report.daily.event
      g = r.state
      if (id) {
        total++
        if (seen[id] !== undefined) expect(g.clock.dayIndex - seen[id]).toBeGreaterThanOrEqual(28)
        seen[id] = g.clock.dayIndex
        if (g.life.daily.event) g = answerEvent(g, i % 3 !== 0) ?? g
      }
      expect(g.money).toBeGreaterThanOrEqual(0)
    }
    expect(total).toBeGreaterThan(60)
    expect(Object.keys(seen).length).toBeGreaterThan(22)
  })
  it('คำขอผลผลิต: จ่ายมากกว่าราคาขาย หมดเวลาแล้วหายไป', () => {
    const base = game(12, [])
    const q = { id: 'req-pen', item: 'radish', count: 4, pay: 352, due: 14 }
    const g = { ...base, life: { ...base.life, daily: { ...base.life.daily, requests: [q] } } }
    expect(fulfil(hold(g, 'radish', 3), 'req-pen')).toBeNull()
    const done = fulfil(hold(g, 'radish', 5), 'req-pen')!
    expect(done.money - g.money).toBe(352)
    expect(done.hearts.pen).toBe(6)
    expect(done.inventory.handItem?.count).toBe(1)
    const late = dailyMorning({ ...g, clock: { dayIndex: 15, minute: 360 } }, [], 'sun')
    expect(late.night.missed).toEqual(['req-pen'])
  })
  it('จ่ายไม่ไหวตอบรับไม่ได้ ผลเสียไม่ทำให้ติดลบ', () => {
    const base = game(12, [])
    const g = { ...base, money: 100, life: { ...base.life, daily: { ...base.life.daily, event: { id: 'boat-visit', day: 12 } } } }
    expect(answerEvent(g, true)).toBeNull()
    expect(answerEvent(g, false)?.life.daily.event).toBeNull()
    expect(applyEffect(g, { money: -500, energy: -500 }).money).toBe(0)
  })
})
