// ขอแต่งงาน งานแต่ง ชีวิตคู่ และลูก (HARVEST_PLAN 10.5) — ฟังก์ชันล้วน
import { CALENDAR } from '../data/calendar'
import { FRIENDSHIP } from '../data/gifts'
import { CHILD, CHILD_ILL, CHILD_ILL_TEXT, MARRIAGE, PAIR_KEY, SPOUSE_HELP, STORY, type CareKind } from '../data/story'
import { CHILD_NAME_DEFAULT } from '../data/names'
import { VILLAGER, VILLAGERS } from '../data/town'
import { dateOf } from './clock'
import { CANDIDATES, type Content } from './content'
import { addStack } from './festival'
import { closeness } from './friendship'
import { pickCrops, tendAnimals, waterCrops } from './lotus'
import { addPoints, nat, obj, withLife } from './patch'
import { cleanName } from './profile'
import { createRng, hashSeed } from './rng'
import { allHeartsSeen, festivalOn } from './romance'
import type { Offer } from './shop'
import type { GameState } from './state'
import { countItem, takeItem } from './tools'

export interface Child {
  /** วันที่รู้ข่าว */
  news: number
  /** คลอดแล้ว: วันเกิด (null = ยังอยู่ในท้อง) */
  born: number | null
  name: string
  heart: number
  /** วันล่าสุดที่เล่นด้วย */
  played: number
  /** ไม่สบายอยู่: วันที่เริ่ม การดูแลที่ทำแล้ว (วันละอย่างละครั้ง) และตามหมอแล้วหรือยัง */
  ill?: ChildIll | null
  /** เคยไม่สบายแล้ว (เกิดครั้งเดียว) */
  wasIll?: boolean
}
export interface ChildIll {
  day: number
  care: { kind: CareKind; day: number }[]
  doctor: boolean
}
export interface Family {
  engaged: { id: string; day: number } | null
  spouse: string | null
  /** วันแต่งงาน */
  since: number
  /** ความน้อยใจสะสม */
  neglect: number
  child: Child | null
}
export const createFamily = (): Family => ({ engaged: null, spouse: null, since: -1, neglect: 0, child: null })
export function readFamily(raw: unknown): Family {
  const r = obj(raw)
  const out = createFamily()
  const isCandidate = (v: unknown): v is string => CANDIDATES.includes(v as string)
  const e = obj(r.engaged)
  if (isCandidate(r.spouse) && nat(r.since)) {
    out.spouse = r.spouse
    out.since = r.since
    if (nat(r.neglect)) out.neglect = r.neglect
    const c = obj(r.child)
    if (nat(c.news))
      out.child = {
        news: c.news,
        born: nat(c.born) ? c.born : null,
        name: typeof c.name === 'string' ? cleanName(c.name) : '',
        heart: typeof c.heart === 'number' && Number.isFinite(c.heart) ? Math.min(CHILD.heartMax, Math.max(0, c.heart)) : 0,
        played: nat(c.played) ? c.played : -1,
        // เขียนเฉพาะเมื่อมีค่า: เซฟเก่าโหลดแล้วหน้าตาเหมือนเดิมทุกช่อง
        ...(readIll(c.ill) ? { ill: readIll(c.ill) } : {}),
        ...(c.wasIll === true ? { wasIll: true } : {}),
      }
  } else if (isCandidate(e.id) && nat(e.day)) out.engaged = { id: e.id, day: e.day }
  return out
}
const CARE_KINDS = Object.keys(CHILD_ILL_TEXT.care) as CareKind[]
function readIll(raw: unknown): ChildIll | null {
  const r = obj(raw)
  if (!nat(r.day)) return null
  const care = (Array.isArray(r.care) ? r.care : []).map(obj).filter((x) => CARE_KINDS.includes(x.kind as CareKind) && nat(x.day)).map((x) => ({ kind: x.kind as CareKind, day: x.day as number }))
  return { day: r.day, care, doctor: r.doctor === true }
}
const setFamily = (s: GameState, patch: Partial<Family>): GameState => withLife(s, { family: { ...s.life.family, ...patch } })

// ---------- ขอแต่งงาน ----------
/** กุญแจคู่ในร้านของชำ: ขายเมื่อมีคนถึงหัวใจส้ม และยังไม่มีคู่ */
export function pairKeyOffers(shopId: string, hearts: Record<string, number>, f: Family): Offer[] {
  if (shopId !== 'grocery' || f.spouse || f.engaged || !CANDIDATES.some((id) => (hearts[id] ?? 0) >= FRIENDSHIP.heartAt.orange)) return []
  return [{ id: PAIR_KEY.id, name: PAIR_KEY.name, price: PAIR_KEY.price, give: { item: PAIR_KEY.id, count: 1 }, single: true }]
}
export type ProposeError = 'taken' | 'heart' | 'scenes' | 'house' | 'key'
export const PROPOSE_ERROR_TEXT: Record<ProposeError, string> = {
  taken: 'มีคู่อยู่แล้ว',
  heart: 'หัวใจยังไม่เป็นสีแดง',
  scenes: 'ยังดูเรื่องของกันและกันไม่ครบ 4 ฉาก',
  house: 'บ้านยังไม่มีห้องนอนเตียงคู่ (ต่อเติมบ้าน 2)',
  key: `ยังไม่มี${PAIR_KEY.name} (ร้านของชำ)`,
}
export function canPropose(s: GameState, id: string): ProposeError | null {
  const f = s.life.family
  if (f.spouse || f.engaged || !CANDIDATES.includes(id)) return 'taken'
  if ((s.hearts[id] ?? 0) < FRIENDSHIP.heartAt.red) return 'heart'
  if (!allHeartsSeen(s.life.romance, id)) return 'scenes'
  if (!s.home.built.includes('house2')) return 'house'
  return countItem(s.inventory, PAIR_KEY.id) > 0 ? null : 'key'
}
/** ยื่นกุญแจคู่ (ฝั่งแสดงผลเช็กว่าอยู่กันลำพัง): งานแต่งอีก 7 วัน เลื่อนถ้าตรงวันเทศกาล */
export function propose(s: GameState, id: string): { ok: true; state: GameState; day: number } | { ok: false; error: ProposeError } {
  const error = canPropose(s, id)
  if (error) return { ok: false, error }
  let day = s.clock.dayIndex + MARRIAGE.wait
  while (festivalOn(day)) day++
  return { ok: true, day, state: setFamily({ ...s, inventory: takeItem(s.inventory, PAIR_KEY.id, 1) }, { engaged: { id, day } }) }
}

// ---------- ชีวิตคู่ ----------
export type Mood = 'happy' | 'lonely' | 'sulk'
export const spouseMood = (f: Family): Mood => (f.neglect >= MARRIAGE.sulkAt ? 'sulk' : f.neglect >= MARRIAGE.neglectAt ? 'lonely' : 'happy')
/** บทของคู่วันนี้: วันเกิดเขา → บทวันเกิด, วันอื่นหมุนบทหลังแต่ง (ไม่มีบท = null) */
export function spouseLine(c: Content, s: GameState): string | null {
  const id = s.life.family.spouse
  const lines = id ? (c.romance[id]?.married ?? []) : []
  return lines.length ? lines[(s.clock.dayIndex - s.life.family.since) % lines.length] : null
}
const DAYS_PER_YEAR = CALENDAR.daysPerSeason * CALENDAR.seasonsPerYear
export type ChildStage = 'expecting' | 'baby' | 'crawl' | 'walk'
export function childStage(c: Child, dayIndex: number): ChildStage {
  if (c.born === null) return 'expecting'
  const age = dayIndex - c.born
  return age < CHILD.crawl ? 'baby' : age < CHILD.walk ? 'crawl' : 'walk'
}
/** ชื่อที่แสดง: ยังไม่ได้ตั้ง = ชื่อตั้งต้น (เซฟเก่าที่ช่องชื่อว่างก็ใช้ได้ ไม่แก้ค่าในเซฟ) */
export const childName = (c: Child | null): string => c?.name || CHILD_NAME_DEFAULT
export const nameChild = (s: GameState, name: string): GameState => {
  const c = s.life.family.child
  const clean = cleanName(name)
  return c?.born != null && clean ? setFamily(s, { child: { ...c, name: clean } }) : s
}
// ---------- ลูกไม่สบาย: ดูแลเองหรือตามหมอ จบดีเสมอ ----------
export const childIll = (s: GameState): ChildIll | null => s.life.family.child?.ill ?? null
/** ดูแลอย่างนี้วันนี้ได้ไหม (อย่างละครั้งต่อวัน) */
export const canCare = (s: GameState, kind: CareKind): boolean => {
  const ill = childIll(s)
  return !!ill && !ill.doctor && !ill.care.some((c) => c.kind === kind && c.day === s.clock.dayIndex)
}
export function careForChild(s: GameState, kind: CareKind): GameState | null {
  const c = s.life.family.child
  if (!c?.ill || !canCare(s, kind)) return null
  return setFamily(s, { child: { ...c, ill: { ...c.ill, care: [...c.ill.care, { kind, day: s.clock.dayIndex }] } } })
}
/** หมอประจำเมือง (ถ้าคู่ของเราเป็นหมอ = ตรวจเองฟรี) */
export const DOCTOR = 'rin'
export const doctorFee = (s: GameState): number => (s.life.family.spouse === DOCTOR ? 0 : CHILD_ILL.doctorFee)
export function callDoctor(s: GameState): { ok: true; state: GameState } | { ok: false; error: 'money' | 'none' } {
  const c = s.life.family.child
  if (!c?.ill || c.ill.doctor) return { ok: false, error: 'none' }
  const fee = doctorFee(s)
  if (s.money < fee) return { ok: false, error: 'money' }
  return { ok: true, state: setFamily({ ...s, money: s.money - fee }, { child: { ...c, ill: { ...c.ill, doctor: true } } }) }
}
/** แทนชื่อในบทลูกไม่สบาย */
export function illText(s: GameState, text: string): string {
  const f = s.life.family
  return text
    .split('{child}').join(childName(f.child))
    .split('{spouse}').join(f.spouse ? VILLAGER[f.spouse].name : '')
    .split('{doctor}').join(VILLAGER[DOCTOR].name)
    .split('{fee}').join(String(CHILD_ILL.doctorFee))
}

/** เล่นกับลูกวันละครั้ง */
export function playWithChild(s: GameState): GameState | null {
  const c = s.life.family.child
  if (!c || c.born === null || c.played === s.clock.dayIndex) return null
  return setFamily(s, { child: { ...c, played: s.clock.dayIndex, heart: Math.min(CHILD.heartMax, c.heart + CHILD.heartPerPlay) } })
}

export interface FamilyNight {
  /** วันนี้คืองานแต่ง: คู่ แขก และบท */
  wedding: { id: string; guests: string[]; title: string; text: string } | null
  breakfast: string | null
  /** งานที่คู่ช่วยเมื่อเช้า */
  helped: number
  /** วันครบรอบ (ปีที่เท่าไร) / วันเกิดผู้เล่น */
  anniversary: number
  playerBirthday: boolean
  /** เพิ่งเริ่มงอนเช้านี้ */
  sulking: boolean
  /** ข่าวลูก: รู้ข่าว / คลอด / คลาน / เดินได้ / ไม่สบาย / หายแล้ว */
  child: 'news' | 'born' | 'crawl' | 'walk' | 'ill' | 'well' | null
  /** หายเพราะอะไร (เมื่อ child = 'well') */
  well: 'care' | 'doctor' | 'time' | null
}
/**
 * เช้าวันใหม่ (s.clock เป็นวันใหม่แล้ว)
 * before = สถานะก่อนนอน ใช้ดูว่าเมื่อวานได้คุยหรือกลับดึกไหม
 */
export function familyMorning(s: GameState, before: GameState): { state: GameState; night: FamilyNight } {
  const day = s.clock.dayIndex
  const night: FamilyNight = { wedding: null, breakfast: null, helped: 0, anniversary: 0, playerBirthday: false, sulking: false, child: null, well: null }
  let g = s
  const p = s.profile?.birthday
  const d = dateOf(day)
  night.playerBirthday = !!p && p.season === d.season && p.day === d.day

  const { engaged } = s.life.family
  if (engaged && day >= engaged.day) {
    const id = engaged.id
    const guests = VILLAGERS.filter((v) => v.id !== id && closeness(s.hearts, v.id) >= MARRIAGE.guestAt).map((v) => v.id)
    night.wedding = { id, guests, title: STORY.wedding.title, text: STORY.wedding.text.replace('{spouse}', () => VILLAGER[id].name) }
    return { state: setFamily(g, { engaged: null, spouse: id, since: day, neglect: 0 }), night }
  }
  const id = s.life.family.spouse
  if (!id) return { state: g, night }

  // เมื่อวานได้คุยหรือให้ของ = น้อยใจลดลง; ไม่คุย / กลับดึก = เพิ่ม
  const yesterday = before.clock.dayIndex
  const f = g.life.family
  const spoke = before.talk?.[id]?.day === yesterday || before.gifted?.[id] === yesterday
  const late = before.clock.minute >= CALENDAR.midnight
  const wasSulking = spouseMood(f) === 'sulk'
  const neglect = Math.max(0, f.neglect + (spoke ? -MARRIAGE.mend : 1) + (late ? 1 : 0))
  g = setFamily(g, { neglect })
  const mood = spouseMood(g.life.family)
  if (neglect >= MARRIAGE.neglectAt && !spoke) g = addPoints(g, id, -MARRIAGE.neglectLoss)
  night.sulking = mood === 'sulk' && !wasSulking

  const married = day - f.since
  if (married > 0 && married % DAYS_PER_YEAR === 0) night.anniversary = married / DAYS_PER_YEAR
  if (mood !== 'sulk') {
    const r = createRng(hashSeed('spouse', s.weatherSeed, day))
    if (r.int(MARRIAGE.breakfastEvery) === 0 || night.playerBirthday || night.anniversary) {
      night.breakfast = MARRIAGE.breakfasts[r.int(MARRIAGE.breakfasts.length)]
      g = withLife(g, { porch: addStack(g.life.porch, night.breakfast, 1) })
    }
    const help = SPOUSE_HELP[id]
    if (help.task === 'water') {
      const h = waterCrops(g, help.count)
      g = h.state
      night.helped = h.watered
    } else if (help.task === 'harvest') {
      const h = pickCrops(g, help.count)
      g = h.state
      night.helped = h.picked
    } else {
      const h = tendAnimals(g, help.count)
      g = h.state
      night.helped = h.tended
    }
  }

  // ลูก
  const c = f.child
  if (!c) {
    if (married >= CHILD.news && mood === 'happy') {
      g = setFamily(g, { child: { news: day, born: null, name: '', heart: 0, played: -1 } })
      night.child = 'news'
    }
  } else if (c.born === null) {
    if (day - c.news >= CHILD.birth) {
      g = setFamily(g, { child: { ...c, born: day } })
      night.child = 'born'
    }
  } else if (c.ill) {
    // หายเมื่อหมอมาแล้ว ดูแลครบ หรือครบวัน (หมอแวะมาเอง) — ไม่มีทางแย่ลง
    const ill = c.ill
    const kinds = new Set(ill.care.map((x) => x.kind)).size
    const by = ill.doctor ? 'doctor' : kinds >= CHILD_ILL.care ? 'care' : day - ill.day >= CHILD_ILL.days ? 'time' : null
    if (by) {
      const heart = Math.min(CHILD.heartMax, c.heart + CHILD_ILL.heart[by])
      g = setFamily(g, { child: { ...c, ill: null, wasIll: true, heart } })
      if (by === 'care') g = addPoints(g, id, MARRIAGE.mend * 10)
      night.child = 'well'
      night.well = by
    }
  } else if (!c.wasIll && day - c.born >= CHILD_ILL.at && !festivalOn(day)) {
    g = setFamily(g, { child: { ...c, ill: { day, care: [], doctor: false } } })
    night.child = 'ill'
  } else if (day - c.born === CHILD.crawl) night.child = 'crawl'
  else if (day - c.born === CHILD.walk) night.child = 'walk'
  return { state: g, night }
}
