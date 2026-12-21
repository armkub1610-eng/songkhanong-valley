// เนื้อเรื่องหลัก: คำสัญญา ประตูน้ำ 5 บาน เบาะแสของปู่ สมุดสีแดง การประเมิน 3 ปี บทส่งท้าย (HARVEST_PLAN 12.5) — ฟังก์ชันล้วน
import { CALENDAR } from '../data/calendar'
import { BOOK, CLUE_PLAN, EVALUATION, GATE_PLAN, STORY, type GateStory } from '../data/story'
import { VILLAGER, VILLAGERS } from '../data/town'
import { dayIndexOf } from './clock'
import type { Content } from './content'
import { closeness } from './friendship'
import { addPoints, nat, obj, withLife } from './patch'
import { GATES, type GameState } from './state'

export type Category = 'farm' | 'community' | 'water' | 'family'
export const CATEGORY_NAME: Record<Category, string> = { farm: 'สวน', community: 'ชุมชน', water: 'สายน้ำ', family: 'ครอบครัว' }
export interface Verdict {
  day: number
  /** หมวดละ 0–25 */
  scores: Record<Category, number>
  pass: boolean
}
export interface Story {
  /** คำสัญญาในบทนำ (0 = ยังไม่ได้เลือก) */
  promise: 0 | 1 | 2
  /** ขั้นของประตูบานที่กำลังทำ: 0 = ยังไม่คุย, 1 = คุยแล้ว ต้องไปดูจุด, 2 = ดูแล้ว รอเลือกวิธี */
  step: 0 | 1 | 2
  clues: number
  /** สมุดสีแดงอ่านแล้วกี่ตอน */
  book: number
  verdict: Verdict | null
  /** ดูบทส่งท้ายแล้ว */
  finished: boolean
}
export const createStory = (): Story => ({ promise: 0, step: 0, clues: 0, book: 0, verdict: null, finished: false })
const CATEGORIES = Object.keys(CATEGORY_NAME) as Category[]
export function readStory(raw: unknown): Story {
  const r = obj(raw)
  const upTo = (v: unknown, max: number) => (nat(v) ? Math.min(max, v) : 0)
  const v = obj(r.verdict)
  const scores = obj(v.scores)
  const ok = nat(v.day) && typeof v.pass === 'boolean' && CATEGORIES.every((c) => typeof scores[c] === 'number')
  return {
    promise: upTo(r.promise, 2) as Story['promise'],
    step: upTo(r.step, 2) as Story['step'],
    clues: upTo(r.clues, CLUE_PLAN.length),
    book: upTo(r.book, STORY.book.length),
    verdict: ok ? { day: v.day as number, pass: v.pass as boolean, scores: Object.fromEntries(CATEGORIES.map((c) => [c, scores[c] as number])) as Verdict['scores'] } : null,
    finished: r.finished === true,
  }
}
/** เซฟเกมต้นฉบับ: legacy.promise / legacy.chapter → เนื้อเรื่องรุ่นนี้ */
export const storyFromV2 = (legacy: unknown): Story => readStory({ promise: obj(legacy).promise, book: obj(legacy).chapter })

const setStory = (s: GameState, patch: Partial<Story>): GameState => withLife(s, { story: { ...s.life.story, ...patch } })

// ---------- บทนำและสมุดสีแดง ----------
export const makePromise = (s: GameState, which: 1 | 2): GameState => (s.life.story.promise ? s : setStory(s, { promise: which }))
/** ตอนถัดไปของสมุดสีแดงอ่านได้หรือยัง (ที่ห้องสมุด กับพลอย) */
export function bookReady(s: GameState): boolean {
  const n = s.life.story.book
  if (n >= STORY.book.length) return false
  return n === 0 || (n === 1 ? Object.keys(s.shipping.shipped).length > 0 : s.gate.repaired >= 1 && (s.hearts.ploy ?? 0) >= BOOK.ployAt)
}
export function readBook(s: GameState): { state: GameState; text: string } | null {
  if (!bookReady(s)) return null
  const { book, promise } = s.life.story
  const text = STORY.book[book].replace('{promise}', STORY.promises[promise === 1 ? 0 : 1])
  return { text, state: addPoints(setStory(s, { book: book + 1 }), 'ploy', BOOK.points) }
}

// ---------- เบาะแสของปู่ ----------
/** เบาะแสถัดไปได้จากใคร (undefined = ยังไม่ถึงเวลาหรือครบแล้ว, null = หลังกรอบรูปในบ้าน) */
export function nextClue(s: GameState): string | null | undefined {
  const c = CLUE_PLAN[s.life.story.clues]
  return c && s.clock.dayIndex >= c.fromDay ? c.who : undefined
}
/** คุยกับคนนี้ (หรือค้นบ้าน = null) แล้วได้เบาะแสไหม */
export function takeClue(s: GameState, who: string | null): { state: GameState; text: string } | null {
  if (nextClue(s) !== who) return null
  const n = s.life.story.clues
  return { text: STORY.clues[n], state: setStory(s, { clues: n + 1 }) }
}

// ---------- ประตูน้ำ ----------
export const gateOpensOn = (i: number): number => dayIndexOf(...GATE_PLAN[i].from)
/** ประตูที่ทำได้ตอนนี้ (null = ครบแล้วหรือยังไม่ถึงเวลา) */
export function currentGate(s: GameState): { index: number; story: GateStory; zone: string; who: string } | null {
  const i = s.gate.repaired
  if (i >= GATES || s.clock.dayIndex < gateOpensOn(i)) return null
  return { index: i, story: STORY.gates[i], zone: GATE_PLAN[i].zone, who: GATE_PLAN[i].who }
}
/** คุยกับคนเปิดเรื่องของประตูบานนี้ */
export function talkGate(s: GameState, who: string): { state: GameState; text: string | null } | null {
  const g = currentGate(s)
  if (!g || g.who !== who || s.life.story.step !== 0) return null
  return { state: setStory(s, { step: 1 }), text: g.story.before }
}
/** ตรวจจุด (เสา กล่อง หีบ โต๊ะเขียนแบบ) → ข้อความและวิธีให้เลือก */
export function inspectGate(s: GameState): { state: GameState; text: string | null; choices: [string, string] | null } | null {
  const g = currentGate(s)
  if (!g || s.life.story.step === 0) return null
  return { state: setStory(s, { step: 2 }), text: g.story.inspect, choices: g.story.choices }
}
/** ซ่อม: บานแรกใช้ไม้, บานอื่นเลือกวิธีให้ถูก (ผิด = ลองใหม่ได้ ไม่เสียอะไร) */
export function repairGate(s: GameState, choice: 0 | 1 = 0): { state: GameState; done: boolean; text: string | null; note: string | null } | null {
  const g = currentGate(s)
  if (!g || s.life.story.step !== 2) return null
  const wood = GATE_PLAN[g.index].wood ?? 0
  if (s.home.wood < wood || (g.story.choices && choice !== g.story.answer)) return { state: s, done: false, text: null, note: null }
  const next = setStory({ ...s, home: { ...s.home, wood: s.home.wood - wood }, gate: { repaired: s.gate.repaired + 1 } }, { step: 0 })
  return { state: next, done: true, text: g.story.after, note: g.story.note }
}

// ---------- ประเมิน ----------
/** วันประเมิน = เช้าวันแรกหลังครบ 3 ปี */
export const EVALUATION_DAY = EVALUATION.years * CALENDAR.daysPerSeason * CALENDAR.seasonsPerYear
export function scoreFarm(s: GameState): Verdict['scores'] {
  const part = (n: number, full: number, points: number) => Math.min(1, n / full) * points
  const { farm, community, family } = EVALUATION
  const total = Object.values(s.shipping.shipped).reduce((a, b) => a + b, 0)
  const friends = VILLAGERS.filter((v) => closeness(s.hearts, v.id) >= community.friendAt).length
  const joined = Object.values(s.life.festival.attended).reduce((n, years) => n + years.length, 0)
  const f = s.life.family
  return {
    farm: Math.round(part(total, farm.shipped, farm.points[0]) + part(s.ranch.animals.length, farm.animals, farm.points[1]) + part(s.home.built.length, farm.builds, farm.points[2])),
    community: Math.round(part(friends, community.friends, community.points[0]) + part(joined, community.festivals, community.points[1])),
    water: s.gate.repaired * EVALUATION.water,
    family: (f.spouse ? family.spouse : 0) + (f.child?.born ? family.child : 0) + (s.home.built.includes('house2') ? family.house : 0),
  }
}
export const totalScore = (v: Pick<Verdict, 'scores'>): number => CATEGORIES.reduce((n, c) => n + v.scores[c], 0)
/** ถึงวันประเมินแล้วตัดสินครั้งเดียว */
export function evaluateIfDue(s: GameState): { state: GameState; verdict: Verdict | null } {
  if (s.life.story.verdict || s.clock.dayIndex < EVALUATION_DAY) return { state: s, verdict: null }
  const scores = scoreFarm(s)
  const verdict: Verdict = { day: s.clock.dayIndex, scores, pass: totalScore({ scores }) >= EVALUATION.pass }
  return { state: setStory(s, { verdict }), verdict }
}
/** บทในฉากประเมิน: ชาวบ้านพูดถึงเราทีละคน คนที่สนิทกว่าพูดก่อน (ไม่มีบท = ข้ามคนนั้น) */
export function verdictScene(c: Content, s: GameState): { title: string; text: string; voices: { id: string; text: string }[] } | null {
  const v = s.life.story.verdict
  if (!v) return null
  const key = v.pass ? 'pass' : 'fail'
  const voices = VILLAGERS.map((x) => x.id)
    .sort((a, b) => closeness(s.hearts, b) - closeness(s.hearts, a))
    .flatMap((id) => {
      const text = c.endings?.evaluation[id]?.[key]
      return text ? [{ id, text }] : []
    })
  return { ...STORY.verdict[key], voices }
}
/** บทส่งท้าย: ต้องผ่านประเมินและซ่อมประตูครบ — แบบที่ 3 เมื่อมีคู่, 2 เมื่อมีเพื่อนสนิท 2 คนขึ้นไป, ไม่งั้นแบบที่ 1 */
export function epilogue(c: Content, s: GameState): { state: GameState; index: 0 | 1 | 2; title: string; text: string } | null {
  if (!s.life.story.verdict?.pass || s.gate.repaired < GATES) return null
  const spouse = s.life.family.spouse
  const friends = VILLAGERS.filter((v) => closeness(s.hearts, v.id) >= 0.3).length
  const index = spouse ? 2 : friends >= 2 ? 1 : 0
  const own = spouse ? (c.endings?.spouse[spouse] ?? STORY.epilogueSpouse[spouse] ?? VILLAGER[spouse].name) : ''
  const e = STORY.epilogues[index]
  return { state: setStory(s, { finished: true }), index, title: e.title, text: e.text.replace('{spouse}', () => own) }
}
