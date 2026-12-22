// เทศกาล 20 งานและมินิเกม (HARVEST_PLAN 11) — ฟังก์ชันล้วน; ฝั่งแสดงผลเล่นมินิเกมแล้วส่งสิ่งที่ผู้เล่นกดเข้ามา ผลคิดที่นี่
import { BOATS, COOKOFF, DOG_HEART, FESTIVAL_POINTS, FESTIVAL_RULE, MUD, PRIZE, RACE_COINS, RHYTHM, RHYTHM_WINDOW, SHOW, STEW, THANKS, YOUNG, type FestivalRule, type Prize, type RhythmRule } from '../data/festivalRules'
import { FESTIVALS, type FestivalDef } from '../data/festivals'
import { GIFT_ALIAS } from '../data/gifts'
import { RECIPE } from '../data/home'
import { ITEMS } from '../data/items'
import { BUILDING, VILLAGER, VILLAGERS, ZONES } from '../data/town'
import { isAdult, isAway, winContest, type Animal } from './animals'
import { dateOf } from './clock'
import type { Content } from './content'
import { closeness } from './friendship'
import { consumeHand, type Stack } from './inventory'
import { giveSeed } from './lotus'
import { addPoints, isCandidate, nat, obj as o, withLife } from './patch'
import { createRng, hashSeed } from './rng'
import { festivalOn } from './romance'
import { keepDate } from './social'
import type { GameState } from './state'

export interface FestivalLog {
  /** ปีที่เคยไปร่วมแต่ละงาน */
  attended: Record<string, number[]>
  /** จำนวนครั้งที่ชนะ */
  wins: Record<string, number>
  /** คนที่ทักแล้วในงานวันนี้ และลงแข่ง/ทายผลไปหรือยัง */
  today: { day: number; greeted: string[]; played: boolean; bet: boolean }
  /** เหรียญงานแข่งเรือ */
  coins: number
}
const blank = (day = -1): FestivalLog['today'] => ({ day, greeted: [], played: false, bet: false })
export const createFestivalLog = (): FestivalLog => ({ attended: {}, wins: {}, today: blank(), coins: 0 })
export function readFestivalLog(raw: unknown): FestivalLog {
  const out = createFestivalLog()
  const r = o(raw)
  for (const f of FESTIVALS) {
    const years = o(r.attended)[f.id]
    if (Array.isArray(years)) out.attended[f.id] = [...new Set(years.filter(nat))]
    const w = o(r.wins)[f.id]
    if (nat(w) && w > 0) out.wins[f.id] = w
  }
  const t = o(r.today)
  if (nat(t.day)) out.today = { day: t.day, greeted: Array.isArray(t.greeted) ? t.greeted.filter((x): x is string => typeof x === 'string') : [], played: t.played === true, bet: t.bet === true }
  if (nat(r.coins)) out.coins = r.coins
  return out
}

const withLog = (s: GameState, patch: Partial<FestivalLog>): GameState => withLife(s, { festival: { ...s.life.festival, ...patch } })
const todayLog = (s: GameState) => (s.life.festival.today.day === s.clock.dayIndex ? s.life.festival.today : blank(s.clock.dayIndex))
const rng = (s: GameState, ...what: (string | number)[]) => createRng(hashSeed('festival', s.weatherSeed, s.clock.dayIndex, ...what))
/** บวกแต้มให้หลายคน (คู่จีบใช้สเกล 0–700 จึงได้คนละค่า) */
const addMany = (s: GameState, ids: string[], points: number, candidate: number): GameState => ids.reduce((g, id) => addPoints(g, id, isCandidate(id) ? candidate : points), s)

/** ประกาศงานของพรุ่งนี้ (null = พรุ่งนี้ไม่มีงาน หรือยังไม่มีบท) */
export function announcement(c: Content, dayIndex: number): { festival: FestivalDef; text: string | null } | null {
  const f = festivalOn(dayIndex + 1)
  return f && { festival: f, text: c.festivals?.[f.id]?.announce ?? null }
}
/** สถานที่และเวลาของงาน — ทุกหน้าที่บอกว่างานอยู่ไหน กี่โมง อ่านจาก FESTIVAL_RULE ที่นี่ที่เดียว */
export function festivalWhere(id: string): string {
  const rule = FESTIVAL_RULE[id]
  return `ที่${ZONES[rule.zone].name} · ${rule.hours.map((h) => `${String(h % 24).padStart(2, '0')}:00`).join('–')}`
}
/** งานที่จะมาถึง (นับวันนี้ด้วย) */
export function comingFestivals(dayIndex: number, count: number): { festival: FestivalDef; dayIndex: number }[] {
  const out: { festival: FestivalDef; dayIndex: number }[] = []
  for (let d = dayIndex; out.length < count && d < dayIndex + 240; d++) {
    const festival = festivalOn(d)
    if (festival) out.push({ festival, dayIndex: d })
  }
  return out
}
export type FestivalNow = { festival: FestivalDef; rule: FestivalRule; phase: 'before' | 'open' | 'over'; /** ลงแข่งได้ (ปีแรกบางงานได้แค่ดู) */ canEnter: boolean }
export function festivalNow(dayIndex: number, minute: number): FestivalNow | null {
  const festival = festivalOn(dayIndex)
  if (!festival) return null
  const rule = FESTIVAL_RULE[festival.id]
  const phase = minute < rule.hours[0] * 60 ? 'before' : minute < rule.hours[1] * 60 ? 'open' : 'over'
  return { festival, rule, phase, canEnter: phase === 'open' && dateOf(dayIndex).year >= (rule.fromYear ?? 1) }
}
/** ชาวบ้านที่มาร่วมงาน (ฝั่งแสดงผลเลือกวางเท่าที่งบไหว): ทุกคนที่อยู่เมืองฤดูนี้ */
export function festivalCrowd(dayIndex: number): string[] {
  if (!festivalOn(dayIndex)) return []
  const season = dateOf(dayIndex).season
  return VILLAGERS.filter((v) => (BUILDING[v.home].onlySeason ?? season) === season).map((v) => v.id)
}

/** ก้าวเข้างาน: จดว่าร่วมงานปีนี้ และถ้านัดใครไว้ได้ +30 */
export function attend(s: GameState): { state: GameState; partner: string | null } | null {
  const now = festivalNow(s.clock.dayIndex, s.clock.minute)
  if (now?.phase !== 'open') return null
  const { year } = dateOf(s.clock.dayIndex)
  const years = s.life.festival.attended[now.festival.id] ?? []
  const next = years.includes(year) ? s : withLog(s, { attended: { ...s.life.festival.attended, [now.festival.id]: [...years, year] }, today: todayLog(s) })
  return now.rule.play === 'date' ? keepDate(next) : { state: next, partner: null }
}
/** ทักคนในงาน: ครั้งแรกของงานได้มิตรภาพเพิ่ม */
export function greet(s: GameState, id: string): GameState {
  const t = todayLog(s)
  if (festivalNow(s.clock.dayIndex, s.clock.minute)?.phase !== 'open' || t.greeted.includes(id) || !VILLAGER[id]) return s
  return addMany(withLog(s, { today: { ...t, greeted: [...t.greeted, id] } }), [id], FESTIVAL_POINTS.greet, FESTIVAL_POINTS.greetCandidate)
}

// ---------- มินิเกมจังหวะ ----------
export interface Beat {
  time: number
  key: number
}
export type RhythmGame = keyof typeof RHYTHM
export function beatChart(game: RhythmGame, seed: number): Beat[] {
  const r = RHYTHM[game]
  const roll = createRng(hashSeed('beats', game, seed))
  // เริ่มวินาทีที่ 2 ให้เตรียมตัว; พายสลับซ้ายขวา, ว่ายหายใจทุก 4 จังหวะ, ขลุ่ยสุ่มโน้ต
  return Array.from({ length: r.beats }, (_, i) => ({ time: 2 + i * r.gap, key: game === 'race' ? i % 2 : game === 'swim' ? (i % 4 === 3 ? 1 : 0) : roll.int(r.keys) }))
}
/** ความแม่น 0–1: จับคู่แต่ละจังหวะกับการกดปุ่มเดียวกันที่ใกล้สุดและยังไม่ถูกใช้ */
export function judge(chart: Beat[], taps: Beat[]): number {
  const left = [...taps]
  let score = 0
  for (const b of chart) {
    let best = -1
    left.forEach((t, i) => {
      if (t.key === b.key && Math.abs(t.time - b.time) <= RHYTHM_WINDOW.good && (best < 0 || Math.abs(t.time - b.time) < Math.abs(left[best].time - b.time))) best = i
    })
    if (best < 0) continue
    score += Math.abs(left[best].time - b.time) <= RHYTHM_WINDOW.perfect ? 1 : RHYTHM_WINDOW.goodScore
    left.splice(best, 1)
  }
  return Math.max(0, Math.min(1, (score - left.length * RHYTHM_WINDOW.extra) / chart.length))
}
export const chartToday = (s: GameState, game: RhythmGame): Beat[] => beatChart(game, hashSeed(s.weatherSeed, s.clock.dayIndex))

// ---------- ศึกปาโคลน ----------
export interface MudMatch {
  time: number
  lane: number
  reload: number
  hits: number
  taken: number
  /** ก้อนโคลนที่กำลังลอย: เลนและเวลาที่ตก; ของเรา = คู่แข่งที่ยืนเลนนั้นโดน */
  balls: { lane: number; lands: number; mine: boolean }[]
  /** เลนที่คู่แข่งยืนอยู่ และครั้งที่เท่าไรแล้ว */
  target: number
  round: number
}
export const createMud = (): MudMatch => ({ time: 0, lane: 2, reload: 0, hits: 0, taken: 0, balls: [], target: 2, round: 0 })
/** เดินหนึ่งก้าว: move ย้ายเลน (−1/0/1 ต่อการกดหนึ่งครั้ง), shoot ปาไปเลนตัวเอง */
export function stepMud(m: MudMatch, input: { move: number; shoot: boolean }, dt: number, seed: number): { match: MudMatch; over: boolean } {
  if (m.time >= MUD.seconds) return { match: m, over: true }
  const n: MudMatch = { ...m, time: m.time + dt, reload: Math.max(0, m.reload - dt), lane: Math.min(MUD.lanes - 1, Math.max(0, m.lane + Math.sign(input.move))), balls: [...m.balls] }
  if (input.shoot && n.reload === 0) {
    n.balls.push({ lane: n.lane, lands: n.time + MUD.flight, mine: true })
    n.reload = MUD.reload
  }
  while (n.time >= (n.round + 1) * MUD.throwEvery) {
    n.round++
    const r = createRng(hashSeed('mud', seed, n.round))
    n.target = r.int(MUD.lanes)
    // ส่วนใหญ่เล็งเลนที่ผู้เล่นยืนอยู่
    n.balls.push({ lane: r.next() < 0.7 ? n.lane : r.int(MUD.lanes), lands: n.round * MUD.throwEvery + MUD.flight, mine: false })
  }
  for (const b of n.balls) if (b.lands <= n.time) b.mine ? (n.hits += b.lane === n.target ? 1 : 0) : (n.taken += b.lane === n.lane ? 1 : 0)
  n.balls = n.balls.filter((b) => b.lands > n.time)
  return { match: n, over: n.time >= MUD.seconds }
}

// ---------- ลงแข่ง ----------
export type Entry =
  | { play: 'circle'; with: 'young' | 'elders' }
  | { play: 'race' | 'swim' | 'flute' | 'fetch'; taps: Beat[] }
  | { play: 'mud'; match: Pick<MudMatch, 'hits' | 'taken'> }
  | { play: 'animal'; id: string }
  /** ส่งของในมือ */
  | { play: 'dish' | 'stew' }

export interface Standing {
  id: string
  score: number
}
export interface Outcome {
  /** อันดับของผู้เล่น (null = งานที่ไม่มีอันดับ) */
  rank: number | null
  score: number
  /** ตารางคะแนนทุกคน ('player' = เรา) เรียงมากไปน้อย */
  board: Standing[]
  prize: Prize | null
  /** รสแกงหม้อรวม */
  taste?: 'great' | 'good' | 'bad'
}
export type EntryError = 'closed' | 'watch' | 'played' | 'wrong' | 'item' | 'animal' | 'dog'
export const ENTRY_ERROR_TEXT: Record<EntryError, string> = {
  closed: 'งานยังไม่เริ่มหรือเลิกแล้ว',
  watch: 'ปีแรกขอดูเขาแข่งก่อน ปีหน้าค่อยลง',
  played: 'ลงไปแล้ว ปีหน้ามาใหม่',
  wrong: 'งานนี้ไม่มีรายการนี้',
  item: 'ของในมือใช้กับงานนี้ไม่ได้',
  animal: 'ตัวนี้ยังส่งประกวดไม่ได้',
  dog: 'หมายังไม่คุ้นมือพอ เล่นบอลด้วยกันบ่อย ๆ ก่อน',
}
const rank = (board: Standing[]): number => board.findIndex((b) => b.id === 'player') + 1
const sorted = (player: number, rivals: Standing[]): Standing[] => [...rivals, { id: 'player', score: player }].sort((a, b) => b.score - a.score || (a.id === 'player' ? -1 : 1))
const rhythmRivals = (s: GameState, r: RhythmRule): Standing[] => r.rivals.map((id) => ({ id, score: r.strength[0] + rng(s, 'rival', id).next() * (r.strength[1] - r.strength[0]) }))

export const canShow = (a: Animal | undefined, kind: string | undefined): a is Animal => !!a && a.kind === kind && isAdult(a) && a.sickDays === 0 && a.pregnant === null && !isAway(a) && (a.kind !== 'sheep' || a.ready)
export function showScore(a: Animal, luck: number): number {
  return a.heart * SHOW.perHeart + (a.champion ? SHOW.champion : 0) + luck * SHOW.luck
}

export function enter(s: GameState, e: Entry): { ok: true; state: GameState; outcome: Outcome } | { ok: false; error: EntryError } {
  const now = festivalNow(s.clock.dayIndex, s.clock.minute)
  if (now?.phase !== 'open') return { ok: false, error: 'closed' }
  if (now.rule.play !== e.play) return { ok: false, error: 'wrong' }
  if (!now.canEnter) return { ok: false, error: 'watch' }
  if (todayLog(s).played) return { ok: false, error: 'played' }
  const { id } = now.festival
  const base = attend(s)!.state
  let g = withLog(base, { today: { ...todayLog(base), played: true } })
  const plain = (score: number, extra: Partial<Outcome> = {}) => ({ ok: true as const, state: g, outcome: { rank: null, score, board: [], prize: null, ...extra } })
  const contest = (board: Standing[], score: number) => {
    const place = rank(board)
    const prize = PRIZE[id]?.[place - 1] ?? null
    if (prize) g = givePrize(g, prize)
    if (place === 1) g = withLog(g, { wins: { ...g.life.festival.wins, [id]: (g.life.festival.wins[id] ?? 0) + 1 } })
    // ชนะว่ายข้ามคลองครั้งแรก = เมล็ดคูนทอง
    if (place === 1 && id === 'opening') g = giveSeed(g, 'opening') ?? g
    return { ok: true as const, state: g, outcome: { rank: place, score, board, prize } }
  }
  const hand = s.inventory.handItem
  switch (e.play) {
    case 'circle': {
      const crowd = festivalCrowd(s.clock.dayIndex).filter((v) => YOUNG.includes(v) === (e.with === 'young'))
      g = addMany(g, crowd, FESTIVAL_POINTS.greet, FESTIVAL_POINTS.greetCandidate)
      return plain(crowd.length)
    }
    case 'flute': {
      const score = judge(chartToday(s, 'flute'), e.taps)
      // วงร่วม: เล่นดีเท่าไร คนในวงชอบเท่านั้น
      g = addMany(g, ['waew', 'piak', 'phakin', 'busaba', 'june'], Math.round(score * 6), Math.round(score * 24))
      return plain(score)
    }
    case 'race':
    case 'swim':
    case 'fetch': {
      if (e.play === 'fetch' && s.ranch.dog.heart < DOG_HEART) return { ok: false, error: 'dog' }
      const accuracy = judge(chartToday(s, e.play), e.taps)
      const score = e.play === 'fetch' ? accuracy * 0.6 + (s.ranch.dog.heart / 10) * 0.4 : accuracy
      return contest(sorted(score, rhythmRivals(s, RHYTHM[e.play])), score)
    }
    case 'mud': {
      const score = e.match.hits * 2 - e.match.taken
      const [lo, hi] = MUD.teams
      return contest(sorted(score, ['jet', 'bua'].map((c) => ({ id: c, score: lo + rng(s, 'team', c).int(hi - lo + 1) }))), score)
    }
    case 'animal': {
      const a = s.ranch.animals.find((x) => x.id === e.id)
      if (!canShow(a, now.rule.animal)) return { ok: false, error: 'animal' }
      const top = Math.min(SHOW.rivalMax, SHOW.rivalFrom + SHOW.rivalSpread + (dateOf(s.clock.dayIndex).year - 1) * SHOW.perYear)
      const rivals = Array.from({ length: SHOW.rivals }, (_, i) => ({ id: ['bua', 'phanadet', 'taphan'][i], score: top - rng(s, 'show', i).next() * SHOW.rivalSpread }))
      const score = showScore(a, rng(s, 'luck', a.id).next())
      const board = sorted(score, rivals)
      if (rank(board) === 1) g = { ...g, ranch: winContest(g.ranch, a.id) }
      return contest(board, score)
    }
    case 'dish': {
      const recipe = hand && RECIPE[hand.id.slice('food:'.length)]
      if (!hand || !hand.id.startsWith('food:') || !recipe) return { ok: false, error: 'item' }
      const score = Math.min(1, recipe.sell / COOKOFF.priceFor60) * 60 + recipe.needs.length * COOKOFF.perNeed + rng(s, 'judge').next() * COOKOFF.luck
      g = { ...g, inventory: consumeHand(g.inventory) }
      return contest(sorted(score, COOKOFF.rivals.map((r) => ({ id: r, score: COOKOFF.rivalFrom + rng(s, 'cook', r).next() * COOKOFF.rivalSpread }))), score)
    }
    case 'stew': {
      if (!hand || !ITEMS[hand.id]) return { ok: false, error: 'item' }
      const [lo, hi] = STEW.villagers
      const score = (hand.id === 'food:burnt' ? -8 : (STEW.kinds[ITEMS[hand.id].kind] ?? 0)) + lo + rng(s, 'pot').int(hi - lo + 1)
      const taste = score >= STEW.great ? 'great' : score >= STEW.good ? 'good' : 'bad'
      const k = taste === 'great' ? 1 : taste === 'good' ? 0.5 : -1
      g = addMany({ ...g, inventory: consumeHand(g.inventory) }, festivalCrowd(s.clock.dayIndex), FESTIVAL_POINTS.stew * k, FESTIVAL_POINTS.stewCandidate * k)
      return plain(score, { taste })
    }
  }
}

function givePrize(s: GameState, p: Prize): GameState {
  const g = p.item ? withLife(s, { porch: addStack(s.life.porch, p.item, 1) }) : s
  return withLog({ ...g, money: g.money + (p.money ?? 0) }, { coins: g.life.festival.coins + (p.coins ?? 0) })
}
/** กองของหน้าประตูบ้าน (ของรางวัล ของฝาก ของขวัญ) ไม่มีวันหาย รอผู้เล่นหยิบ */
export function addStack(list: Stack[], id: string, count: number): Stack[] {
  return list.some((x) => x.id === id) ? list.map((x) => (x.id === id ? { ...x, count: x.count + count } : x)) : [...list, { id, count }]
}

// ---------- วันขนมแทนใจ ----------
export const isSweet = (itemId: string): boolean => GIFT_ALIAS.sweets.includes(itemId) || itemId === 'food:biscuit' || itemId === 'food:nipa'
/** แจกขนมในมือวันขนมแทนใจ: คนละชิ้น ได้มิตรภาพพิเศษ (แยกจากของขวัญประจำวัน) — null = ไม่ใช่วันนี้/ไม่ใช่ขนม/ให้คนนี้แล้ว */
export function giveSweet(s: GameState, id: string): GameState | null {
  const now = festivalNow(s.clock.dayIndex, s.clock.minute)
  const t = todayLog(s)
  const key = `sweet:${id}`
  const hand = s.inventory.handItem
  if (now?.rule.play !== 'sweets' || now.phase !== 'open' || !hand || !isSweet(hand.id) || !VILLAGER[id] || t.greeted.includes(key)) return null
  const g = attend(s)!.state
  return addMany(withLog({ ...g, inventory: consumeHand(g.inventory) }, { today: { ...todayLog(g), greeted: [...t.greeted, key] } }), [id], FESTIVAL_POINTS.sweets, FESTIVAL_POINTS.sweetsCandidate)
}

// ---------- เหรียญและการทายเรือ ----------
export function buyCoins(s: GameState, n: number): GameState | null {
  const count = Math.floor(n)
  const cost = count * RACE_COINS.price
  if (count < 1 || count > RACE_COINS.maxBuy || s.money < cost || festivalNow(s.clock.dayIndex, s.clock.minute)?.rule.play !== 'race') return null
  return withLog({ ...s, money: s.money - cost }, { coins: s.life.festival.coins + count })
}
/** ทายเรือที่ชนะ งานละครั้ง */
export function betBoat(s: GameState, boat: string, coins: number): { state: GameState; winner: string; won: number } | null {
  const now = festivalNow(s.clock.dayIndex, s.clock.minute)
  const t = todayLog(s)
  const n = Math.floor(coins)
  if (now?.phase !== 'open' || now.rule.play !== 'race' || t.bet || n < 1 || n > RACE_COINS.maxBet || n > s.life.festival.coins || !BOATS.some((b) => b.id === boat)) return null
  let roll = rng(s, 'boat').next()
  const winner = BOATS.find((b) => (roll -= b.chance) < 0) ?? BOATS[0]
  const won = winner.id === boat ? n * winner.pays : 0
  const g = attend(s)!.state
  return { winner: winner.id, won, state: withLog(g, { coins: g.life.festival.coins - n + won, today: { ...todayLog(g), bet: true } }) }
}

// ---------- เช้าวันงาน ----------
/** วันขอบคุณ: เพื่อนสนิทเอาขนมมาแขวนหน้าประตู — คืนรายชื่อคนที่เอามา */
export function festivalMorning(s: GameState): { state: GameState; thanks: string[] } {
  if (festivalOn(s.clock.dayIndex)?.id !== 'thanks') return { state: s, thanks: [] }
  const friends = VILLAGERS.map((v) => v.id)
    .filter((id) => closeness(s.hearts, id) >= THANKS.at)
    .sort((a, b) => closeness(s.hearts, b) - closeness(s.hearts, a))
    .slice(0, THANKS.max)
  const porch = friends.reduce((p, _, i) => addStack(p, THANKS.foods[i % THANKS.foods.length], 1), s.life.porch)
  return { thanks: friends, state: withLife(s, { porch }) }
}

/** สรุปปีบนยอดเนิน (ส่งท้ายปี) */
export function yearSummary(s: GameState) {
  const { year } = dateOf(s.clock.dayIndex)
  return {
    year,
    shippedKinds: Object.keys(s.shipping.shipped).length,
    shippedTotal: Object.values(s.shipping.shipped).reduce((a, b) => a + b, 0),
    animals: s.ranch.animals.length,
    friends: VILLAGERS.filter((v) => closeness(s.hearts, v.id) >= 0.5).map((v) => v.id),
    festivals: FESTIVALS.filter((f) => s.life.festival.attended[f.id]?.includes(year)).map((f) => f.id),
    gates: s.gate.repaired,
    money: s.money,
  }
}
