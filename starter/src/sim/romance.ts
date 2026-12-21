// ฉากหัวใจ ฉากคู่แข่ง และการชวนไปงาน (HARVEST_PLAN 10.3–10.4) — ฟังก์ชันล้วน
import { FRIENDSHIP } from '../data/gifts'
import { FESTIVALS, type FestivalDef } from '../data/festivals'
import { DATE, DATE_FESTIVALS, RIVALS, RIVAL_GAP_DAYS, RIVAL_WEDDING_YEAR, SCENE_DOOR_RANGE, SCENE_PLACE, SCENE_TIME } from '../data/romance'
import type { Weather } from '../data/weather'
import { dateOf } from './clock'
import { CANDIDATES, EVENT_LEVELS, type Content, type HeartEvent, type ScriptLine } from './content'
import { isWet } from './weather'

export interface Romance {
  /** ฉากหัวใจที่ดูแล้วของแต่ละคน (จำนวนฉากแรก ๆ เรียงตามระดับ) */
  seen: Record<string, number>
  /** วันล่าสุดที่มีฉาก (วันละไม่เกิน 1 ฉาก) */
  lastDay: number
  /** ฉากคู่แข่งที่เห็นแล้ว + วันล่าสุด */
  rivals: Record<string, { seen: number; day: number }>
  /** นัดไปงาน: คนและวันของงาน */
  date: { id: string; day: number } | null
}

export const createRomance = (): Romance => ({ seen: {}, lastDay: -1, rivals: {}, date: null })

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const int = (v: unknown, max: number): number | null => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max ? v : null)
export function readRomance(raw: unknown): Romance {
  const r = createRomance()
  if (!isObj(raw)) return r
  if (isObj(raw.seen)) for (const id of CANDIDATES) { const n = int(raw.seen[id], 4); if (n) r.seen[id] = n }
  if (typeof raw.lastDay === 'number') r.lastDay = raw.lastDay
  if (isObj(raw.rivals))
    for (const key of Object.keys(RIVALS)) {
      const v = raw.rivals[key]
      if (isObj(v) && int(v.seen, 4) && typeof v.day === 'number') r.rivals[key] = { seen: v.seen as number, day: v.day }
    }
  if (isObj(raw.date) && CANDIDATES.includes(raw.date.id as string) && typeof raw.date.day === 'number') r.date = { id: raw.date.id as string, day: raw.date.day }
  return r
}

export interface Moment {
  dayIndex: number
  minute: number
  weather: Weather
  zone: string
  x: number
  z: number
  /** จุดหน้าประตูอาคารของโซนนี้ */
  doors: Record<string, [number, number]>
  /** อาคารที่อยู่ข้างในตอนนี้ */
  inside: string | null
}

export function timeMatches(time: string, minute: number, weather: Weather): boolean {
  const t = SCENE_TIME[time]
  return !!t && (!t.wet || isWet(weather)) && t.spans.some(([a, b]) => minute >= a && minute < b)
}
export function placeMatches(place: string, m: Pick<Moment, 'zone' | 'x' | 'z' | 'doors' | 'inside'>): boolean {
  const p = SCENE_PLACE[place]
  if (!p) return false
  if ('building' in p) {
    if (m.inside) return m.inside === p.building
    const d = m.doors[p.building]
    return !!d && Math.hypot(m.x - d[0], m.z - d[1]) <= SCENE_DOOR_RANGE
  }
  return m.zone === p.zone && Math.hypot(m.x - p.at[0], m.z - p.at[1]) <= p.range
}

/** ฉากหัวใจถัดไปของคนนี้ (ตามลำดับ ม่วง → ฟ้า → เหลือง → ส้ม) — null = ดูครบหรือไม่มีบท */
export function nextHeartEvent(c: Content, r: Romance, id: string): HeartEvent | null {
  const level = EVENT_LEVELS[r.seen[id] ?? 0]
  return c.hearts[id]?.events.find((e) => e.level === level) ?? null
}
export const heartReady = (points: number, e: HeartEvent): boolean => points >= FRIENDSHIP.heartAt[e.level]

export type SceneHit = { kind: 'heart'; id: string; event: HeartEvent } | { kind: 'rival'; key: string; event: { place: string; script: ScriptLine[] } }

/** มีฉากที่ต้องเกิดตรงนี้ตอนนี้ไหม: ฉากหัวใจก่อน แล้วจึงฉากคู่แข่ง */
export function findScene(c: Content, r: Romance, points: Record<string, number>, m: Moment): SceneHit | null {
  if (r.lastDay === m.dayIndex) return null
  const here = (e: { place: string; time: string }) => timeMatches(e.time, m.minute, m.weather) && placeMatches(e.place, m)
  // คนที่แต้มมากกว่าได้ก่อน
  for (const id of [...CANDIDATES].sort((a, b) => (points[b] ?? 0) - (points[a] ?? 0))) {
    const e = nextHeartEvent(c, r, id)
    if (e && heartReady(points[id] ?? 0, e) && here(e)) return { kind: 'heart', id, event: e }
  }
  for (const [key, [id]] of Object.entries(RIVALS)) {
    const s = r.rivals[key] ?? { seen: 0, day: -RIVAL_GAP_DAYS }
    const e = c.rivals[key]?.events[s.seen]
    // ผู้เล่นสนิทกับฝ่ายคู่จีบถึงเขียว ฉากคู่แข่งถัดไปไม่เกิด
    if (e && (points[id] ?? 0) < FRIENDSHIP.heartAt.green && m.dayIndex - s.day >= RIVAL_GAP_DAYS && here(e)) return { kind: 'rival', key, event: e }
  }
  return null
}

export function sawHeart(r: Romance, id: string, dayIndex: number): Romance {
  return { ...r, lastDay: dayIndex, seen: { ...r.seen, [id]: Math.min(EVENT_LEVELS.length, (r.seen[id] ?? 0) + 1) } }
}
export function sawRival(r: Romance, key: string, dayIndex: number): Romance {
  return { ...r, lastDay: dayIndex, rivals: { ...r.rivals, [key]: { seen: (r.rivals[key]?.seen ?? 0) + 1, day: dayIndex } } }
}
/** ดูฉากหัวใจครบ 4 แล้ว (เงื่อนไขขอแต่งงาน) */
export const allHeartsSeen = (r: Romance, id: string): boolean => (r.seen[id] ?? 0) >= EVENT_LEVELS.length
/** คู่แข่งที่แต่งงานกันแล้ว: เห็นฉากครบ 4 ตั้งแต่ปี 4 และผู้เล่นไม่ได้แต่งกับฝ่ายใด */
export function rivalCouples(r: Romance, dayIndex: number, spouse: string | null): string[] {
  if (dateOf(dayIndex).year < RIVAL_WEDDING_YEAR) return []
  return Object.keys(RIVALS).filter((k) => (r.rivals[k]?.seen ?? 0) >= 4 && !RIVALS[k].includes(spouse ?? ''))
}

export function festivalOn(dayIndex: number): FestivalDef | null {
  const d = dateOf(dayIndex)
  return FESTIVALS.find((f) => f.season === d.season && f.day === d.day) ?? null
}
/** ชวนคนนี้ไปงานพรุ่งนี้ได้ไหม → งานนั้น */
export function dateOffer(r: Romance, id: string, points: number, dayIndex: number): FestivalDef | null {
  const f = festivalOn(dayIndex + 1)
  if (!f || !DATE_FESTIVALS.includes(f.id) || !CANDIDATES.includes(id)) return null
  if (r.date?.day === dayIndex + 1 || points < FRIENDSHIP.heartAt[DATE.minHeart]) return null
  return f
}
export const askOut = (r: Romance, id: string, dayIndex: number): Romance => ({ ...r, date: { id, day: dayIndex + 1 } })
/** เช้าวันงาน: ยังไม่ได้นัดใคร คนที่หัวใจสูงสุด (ถึงเกณฑ์) มาชวนเอง; นัดเก่าหมดอายุถูกล้าง */
export function morningDate(r: Romance, points: Record<string, number>, dayIndex: number): { romance: Romance; invitedBy: string | null } {
  if (r.date?.day === dayIndex) return { romance: r, invitedBy: null }
  const f = festivalOn(dayIndex)
  const clean = r.date && r.date.day < dayIndex ? { ...r, date: null } : r
  if (!f || !DATE_FESTIVALS.includes(f.id)) return { romance: clean, invitedBy: null }
  const top = CANDIDATES.filter((id) => (points[id] ?? 0) >= FRIENDSHIP.heartAt[DATE.minHeart]).sort((a, b) => points[b] - points[a])[0]
  return top ? { romance: { ...clean, date: { id: top, day: dayIndex } }, invitedBy: top } : { romance: clean, invitedBy: null }
}
