import { describe, expect, it } from 'vitest'
import { CONTENT } from '../../src/data/content'
import { BOATS, FESTIVAL_RULE, PRIZE, RHYTHM, THANKS, YOUNG } from '../../src/data/festivalRules'
import { FESTIVALS } from '../../src/data/festivals'
import { ITEMS } from '../../src/data/items'
import { VILLAGER, VILLAGERS } from '../../src/data/town'
import type { AnimalKind } from '../../src/data/animals'
import type { Animal } from '../../src/sim/animals'
import { dateOf, dayIndexOf } from '../../src/sim/clock'
import { announcement, attend, beatChart, betBoat, buyCoins, chartToday, createMud, enter, festivalCrowd, festivalNow, giveSweet, greet, judge, stepMud, yearSummary, type Entry, type MudMatch } from '../../src/sim/festival'
import { createInventory } from '../../src/sim/inventory'
import { takePorch } from '../../src/sim/life'
import { nextMorning } from '../../src/sim/overnight'
import { festivalOn } from '../../src/sim/romance'
import { toSave, validateSave } from '../../src/sim/save'
import { createNewGame, type GameState } from '../../src/sim/state'

const WAKE = { vitals: { energy: 100, energyMax: 100, fatigue: 0 }, wakeMinute: 360, fee: 0 }
const createAnimal = (kind: AnimalKind, patch: Partial<Animal> = {}): Animal => ({ id: 'a1', kind, name: 'ตัวทดสอบ', age: 99, heart: 5, fed: true, petted: false, brushed: false, outside: false, hungryDays: 0, sickDays: 0, awayUntil: null, productDays: 0, ready: true, pregnant: null, champion: false, ...patch })
const SEASONS = ['spring', 'summer', 'autumn', 'winter']
const dayOf = (id: string, year: number) => {
  const f = FESTIVALS.find((x) => x.id === id)!
  return dayIndexOf(year, SEASONS.indexOf(f.season), f.day)
}
/** กำลังอยู่กลางงานนี้ */
const at = (id: string, year = 2, patch: Partial<GameState> = {}): GameState => ({ ...createNewGame([], 'z01-farm', 0, 6, 7), clock: { dayIndex: dayOf(id, year), minute: FESTIVAL_RULE[id].hours[0] * 60 + 30 }, ...patch })
const holding = (id: string, count = 1) => ({ inventory: { ...createInventory(), handItem: { id, count } } })

describe('ปฏิทินงาน 20 งาน', () => {
  it('ทุกงานมีกติกา มีบทประกาศวันก่อนหน้า และเปิดแล้วจบในวันเดียว', () => {
    expect(Object.keys(FESTIVAL_RULE).sort()).toEqual(FESTIVALS.map((f) => f.id).sort())
    for (const f of FESTIVALS) {
      const day = dayOf(f.id, 1)
      expect(festivalOn(day)?.id).toBe(f.id)
      expect(announcement(CONTENT, day - 1), f.id).toMatchObject({ festival: { id: f.id }, text: expect.any(String) })
      const [from, to] = FESTIVAL_RULE[f.id].hours
      expect([from * 60 - 1, from * 60, to * 60 - 1, to * 60].map((m) => festivalNow(day, m)?.phase)).toEqual(['before', 'open', 'open', 'over'])
      expect(festivalCrowd(day).length).toBeGreaterThan(day === 0 ? 19 : 20) // วันแรกของเกมร้านเปิด คนเฝ้าร้านไม่มา
    }
    expect(announcement(CONTENT, dayOf('tea', 1))).toBeNull()
    expect(festivalNow(dayOf('tea', 1) + 1, 800)).toBeNull()
  })
  it('รหัสคนและของรางวัลมีจริง', () => {
    for (const id of [...YOUNG, ...Object.values(RHYTHM).flatMap((r) => r.rivals)]) expect(VILLAGER[id], id).toBeTruthy()
    for (const p of Object.values(PRIZE).flat()) if (p.item) expect(ITEMS[p.item], p.item).toBeTruthy()
    for (const f of THANKS.foods) expect(ITEMS[f], f).toBeTruthy()
  })
  it('เล่นทั้งปีข้ามคืนจริง: ร่วมได้ครบ 20 งาน เซฟแล้วยังครบ', () => {
    let g = createNewGame([], 'z01-farm', 0, 6, 7)
    const seen: string[] = []
    for (let i = 0; i < 120; i++) {
      const f = festivalOn(g.clock.dayIndex)
      if (f) {
        g = { ...g, clock: { ...g.clock, minute: FESTIVAL_RULE[f.id].hours[0] * 60 } }
        g = attend(g)!.state
        seen.push(f.id)
      }
      g = nextMorning(g, WAKE).state
    }
    expect(dateOf(g.clock.dayIndex).year).toBe(2)
    expect(seen).toEqual(FESTIVALS.map((f) => f.id))
    const back = validateSave(JSON.parse(JSON.stringify(toSave(g)))).state
    expect(back.life).toEqual(g.life)
    expect(yearSummary({ ...back, clock: { dayIndex: 119, minute: 1000 } }).festivals).toHaveLength(20)
  })
})

describe('ร่วมงาน', () => {
  it('ทักคนได้แต้มครั้งแรกครั้งเดียว และเฉพาะตอนงานเปิด', () => {
    const g = greet(greet(greet(at('tea'), 'kheng'), 'kheng'), 'ploy')
    expect(g.hearts).toMatchObject({ kheng: 2, ploy: 8 })
    expect(greet({ ...at('tea'), clock: { dayIndex: dayOf('tea', 2), minute: 400 } }, 'kheng').hearts.kheng ?? 0).toBe(0)
  })
  it('งานคู่: ไปกับคนที่นัดได้ +30', () => {
    const g = at('fireworks', 1, { hearts: { june: 300 } })
    g.life.romance = { ...g.life.romance, date: { id: 'june', day: g.clock.dayIndex } }
    expect(attend(g)).toMatchObject({ partner: 'june', state: { hearts: { june: 330 } } })
  })
  it('วันขนมแทนใจ: คนละชิ้น เฉพาะขนม', () => {
    const g = giveSweet(at('sweets', 1, holding('food:cake', 3)), 'ploy')!
    expect(g.hearts.ploy).toBe(16)
    expect(g.inventory.handItem?.count).toBe(2)
    expect(giveSweet(g, 'ploy')).toBeNull()
    expect(giveSweet(g, 'kheng')?.hearts.kheng).toBe(3)
    expect(giveSweet(at('sweets', 1, holding('tomato')), 'ploy')).toBeNull()
    expect(giveSweet(at('tea', 1, holding('food:cake')), 'ploy')).toBeNull()
  })
  it('วันขอบคุณ: เพื่อนสนิทเอาขนมมาแขวนหน้าประตูตอนเช้า หยิบเข้ากระเป๋าได้', () => {
    const g = { ...at('thanks', 1), hearts: { kheng: 60, ploy: 400, chan: 49 } }
    const r = nextMorning({ ...g, clock: { dayIndex: g.clock.dayIndex - 1, minute: 1200 } }, WAKE)
    expect(r.report.thanks.sort()).toEqual(['kheng', 'ploy'])
    const got = takePorch(r.state.life.porch, createInventory())
    expect(got).toMatchObject({ porch: [], taken: 2 })
    expect(nextMorning(r.state, WAKE).report.thanks).toEqual([])
  })
})

describe('จังหวะ', () => {
  it('ตรงทุกจังหวะ = 1, ไม่กด = 0, รัวปุ่มไม่คุ้ม', () => {
    const c = beatChart('race', 5)
    expect(judge(c, c)).toBe(1)
    expect(judge(c, c.map((b) => ({ ...b, time: b.time + 0.15 })))).toBeCloseTo(0.6)
    expect(judge(c, [])).toBe(0)
    expect(judge(c, c.map((b) => ({ ...b, key: 1 - b.key })))).toBe(0)
    expect(judge(c, Array.from({ length: 400 }, (_, i) => ({ time: i * 0.06, key: i % 2 })))).toBe(0)
  })
  it('พายเป๊ะชนะทุกครั้ง ได้เงินกับเหรียญ; ไม่พายได้ที่โหล่; ปีแรกดูอย่างเดียว ลงได้ครั้งเดียว', () => {
    const g = at('rowing')
    const win = enter(g, { play: 'race', taps: chartToday(g, 'race') })
    if (!win.ok) throw new Error(win.error)
    expect(win.outcome).toMatchObject({ rank: 1, score: 1 })
    expect(win.state.money - g.money).toBe(3000)
    expect(win.state.life.festival).toMatchObject({ coins: 300, wins: { rowing: 1 }, attended: { rowing: [2] } })
    expect(enter(win.state, { play: 'race', taps: [] })).toEqual({ ok: false, error: 'played' })
    expect(enter(g, { play: 'race', taps: [] })).toMatchObject({ outcome: { rank: 6, prize: null } })
    expect(enter(at('rowing', 1), { play: 'race', taps: [] })).toEqual({ ok: false, error: 'watch' })
    expect(enter(g, { play: 'stew' })).toEqual({ ok: false, error: 'wrong' })
    expect(enter({ ...g, clock: { ...g.clock, minute: 1300 } }, { play: 'race', taps: [] })).toEqual({ ok: false, error: 'closed' })
  })
  it('หมาคาบจานต้องสนิทก่อน และความสนิทช่วยคะแนน', () => {
    const g = at('dog', 1)
    const taps = chartToday(g, 'fetch')
    g.ranch.dog.heart = 0
    expect(enter(g, { play: 'fetch', taps })).toEqual({ ok: false, error: 'dog' })
    g.ranch.dog.heart = 10
    const r = enter(g, { play: 'fetch', taps })
    expect(r).toMatchObject({ ok: true, outcome: { rank: 1 } })
    if (r.ok) expect(r.state.life.porch).toEqual([{ id: 'jewelry', count: 1 }])
  })
  it('วงขลุ่ยไม่มีอันดับ แต่คนในวงชอบ', () => {
    const g = at('bells', 1)
    const r = enter(g, { play: 'flute', taps: chartToday(g, 'flute') })
    expect(r).toMatchObject({ outcome: { rank: null }, state: { hearts: { waew: 6, june: 24 } } })
  })
})

describe('ศึกปาโคลน', () => {
  const play = (input: (m: MudMatch) => { move: number; shoot: boolean }) => {
    let m = createMud()
    for (let i = 0; i < 3000; i++) {
      const r = stepMud(m, input(m), 1 / 60, 3)
      m = r.match
      if (r.over) return m
    }
    throw new Error('ไม่จบ')
  }
  it('แมตช์จบเองเสมอ ยืนเฉยโดนปา คนที่หลบและตามเป้าได้คะแนนดีกว่า', () => {
    const idle = play(() => ({ move: 0, shoot: false }))
    expect(idle.hits).toBe(0)
    expect(idle.taken).toBeGreaterThan(20)
    const good = play((m) => {
      const danger = m.balls.some((b) => !b.mine && b.lane === m.lane && b.lands - m.time < 0.1)
      return { move: danger ? (m.lane === 4 ? -1 : 1) : Math.sign(m.target - m.lane), shoot: m.lane === m.target }
    })
    expect(good.hits * 2 - good.taken).toBeGreaterThan(16)
    expect(enter(at('mud'), { play: 'mud', match: good })).toMatchObject({ outcome: { rank: 1 } })
    expect(enter(at('mud'), { play: 'mud', match: idle })).toMatchObject({ outcome: { rank: 3 } })
  })
})

describe('ประกวด', () => {
  it.each([['hen', 'hen'], ['cow', 'cow'], ['sheep', 'sheep']] as const)('%s: ตัวหัวใจเต็มชนะและเป็นแชมป์ ตัวไม่สนิทแพ้', (fest, kind) => {
    for (const [heart, wins] of [[10, true], [0, false]] as const) {
      const g = at(fest, 1)
      g.ranch.animals = [createAnimal(kind, { heart, ready: true })]
      const r = enter(g, { play: 'animal', id: g.ranch.animals[0].id })
      if (!r.ok) throw new Error(r.error)
      expect(r.outcome.rank === 1).toBe(wins)
      expect(r.state.ranch.animals[0].champion).toBe(wins)
    }
    const g = at(fest, 1)
    g.ranch.animals = [createAnimal(kind, { sickDays: 1 })]
    expect(enter(g, { play: 'animal', id: g.ranch.animals[0].id })).toEqual({ ok: false, error: 'animal' })
  })
  it('ประชันสำรับ: ต้องเป็นอาหารจริง ใช้จานนั้นไป จานดีได้คะแนนมากกว่า', () => {
    const score = (id: string) => {
      const r = enter(at('feast', 1, holding(id)), { play: 'dish' })
      return r.ok ? r.outcome.score : r.error
    }
    expect(score('tomato')).toBe('item')
    expect(score('food:burnt')).toBe('item')
    expect(score('food:cake')).toBeGreaterThan(score('food:grill') as number)
    const r = enter(at('feast', 1, holding('food:cake')), { play: 'dish' })
    expect(r.ok && r.state.inventory.handItem).toBeNull()
  })
  it('แกงหม้อรวม: ผักอร่อยกว่าแร่ และแร่ทำเสียแต้มทั้งเมือง', () => {
    const cook = (id: string) => enter(at('harvest', 1, { ...holding(id), hearts: { kheng: 50 } }), { play: 'stew' })
    const good = cook('tomato')
    const bad = cook('flake')
    if (!good.ok || !bad.ok) throw new Error('ลงไม่ได้')
    expect(good.outcome.taste).not.toBe('bad')
    expect(bad.outcome.taste).toBe('bad')
    expect(good.state.hearts.kheng).toBeGreaterThan(50)
    expect(bad.state.hearts.kheng).toBeLessThan(50)
  })
  it('ตีระฆังปีใหม่: ได้แต้มกับวงที่เลือก', () => {
    const e: Entry = { play: 'circle', with: 'elders' }
    const r = enter(at('newyear', 1), e)
    if (!r.ok) throw new Error(r.error)
    expect(r.state.hearts).toMatchObject({ kheng: 2 })
    expect(r.state.hearts.ploy ?? 0).toBe(0)
  })
})

describe('เหรียญทายเรือ', () => {
  it('ซื้อได้เฉพาะวันงาน ทายงานละครั้ง จ่ายตามอัตรา', () => {
    expect(buyCoins(at('tea', 1, { money: 9999 }), 10)).toBeNull()
    const g = buyCoins(at('rowing', 1, { money: 500 }), 50)!
    expect(g).toMatchObject({ money: 0, life: { festival: { coins: 50 } } })
    expect(buyCoins(g, 1)).toBeNull()
    expect(betBoat(g, 'kingfisher', 51)).toBeNull()
    const results = BOATS.map((b) => ({ b, r: betBoat(g, b.id, 50)! }))
    expect(new Set(results.map((x) => x.r.winner)).size).toBe(1)
    for (const { b, r } of results) expect(r.state.life.festival.coins).toBe(r.winner === b.id ? 50 * b.pays : 0)
    expect(betBoat(results.find((x) => x.r.won > 0)!.r.state, 'nipa', 1)).toBeNull()
    expect(BOATS.reduce((n, b) => n + b.chance, 0)).toBeCloseTo(1)
  })
  it('คนในเมืองครบทุกคนมีบทในงานหรือไม่ก็อยู่นอกเมืองตามฤดู', () => {
    expect(festivalCrowd(dayOf('fireworks', 1)).length).toBe(VILLAGERS.length)
  })
})
