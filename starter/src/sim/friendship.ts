// มิตรภาพและการให้ของขวัญ (CAST_AND_TOWN 5.1, HARVEST_PLAN 10.1, 10.3) — ฟังก์ชันล้วน
import { FRIENDSHIP, GIFT_PREFS, GIFT_REACTION, GIFT_REPEAT, HATED_EXEMPT, UNIVERSAL_HATED, type Bubble, type Face, type GiftLevel } from '../data/gifts'
import { ITEMS } from '../data/items'
import { VILLAGER } from '../data/town'
import { dateOf } from './clock'
import type { HeartColor } from './content'

export interface Friendship {
  /** แต้มต่อคน (คู่จีบ 0–700, คนอื่น 0–100) */
  points: Record<string, number>
  /** วันล่าสุดที่ให้ของแต่ละคน */
  gifted: Record<string, number>
}

export const maxPoints = (id: string): number => (VILLAGER[id]?.candidate ? FRIENDSHIP.maxCandidate : FRIENDSHIP.max)
const clamp = (id: string, v: number) => Math.min(maxPoints(id), Math.max(0, v))

export function heartColor(points: number): HeartColor {
  const order: HeartColor[] = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'black']
  return order.find((c) => points >= FRIENDSHIP.heartAt[c])!
}

export function isBirthday(id: string, dayIndex: number): boolean {
  const b = GIFT_PREFS[id]?.birthday
  if (!b) return false
  const d = dateOf(dayIndex)
  return d.season === b.season && d.day === b.day
}

/** ระดับความชอบของของชิ้นนี้สำหรับคนนี้ */
export function giftLevel(id: string, itemId: string): GiftLevel {
  const prefs = GIFT_PREFS[id]
  const kind = ITEMS[itemId]?.kind
  if (prefs) {
    if (prefs.loved.includes(itemId)) return 'loved'
    if (prefs.hated.includes(itemId)) return 'hated'
  }
  if (UNIVERSAL_HATED.includes(itemId)) return HATED_EXEMPT.includes(id) ? 'neutral' : 'hated'
  if (prefs) {
    if (prefs.liked.includes(itemId)) return 'liked'
    if (prefs.disliked.includes(itemId)) return 'disliked'
    if (kind === 'crop' || kind === 'flower') {
      if (prefs.likedKinds?.includes(kind)) return 'liked'
      if (prefs.dislikedKinds?.includes(kind)) return 'disliked'
    }
  }
  return 'neutral'
}

export interface GiftResult {
  friendship: Friendship
  /** null = ให้ซ้ำวันเดียวกัน (ของไม่ถูกรับ) */
  level: GiftLevel | null
  delta: number
  face: Face
  bubble: Bubble
  pose: string | null
  birthday: boolean
  /** ของถูกรับไปหรือไม่ */
  taken: boolean
}

export function giveGift(f: Friendship, id: string, itemId: string, dayIndex: number): GiftResult {
  if (f.gifted[id] === dayIndex)
    return { friendship: f, level: null, delta: 0, face: GIFT_REPEAT.face, bubble: GIFT_REPEAT.bubble, pose: null, birthday: false, taken: false }
  const level = giftLevel(id, itemId)
  const birthday = isBirthday(id, dayIndex)
  let delta = FRIENDSHIP.gift[level]
  if (birthday && delta > 0) delta *= FRIENDSHIP.birthdayMultiplier
  const r = GIFT_REACTION[level]
  // วันเกิด: ระดับชอบขึ้นไปใช้สีหน้าเขิน + หัวใจเสมอ
  const warm = birthday && (level === 'loved' || level === 'liked')
  const before = f.points[id] ?? 0
  const after = clamp(id, before + delta)
  return {
    friendship: { points: { ...f.points, [id]: after }, gifted: { ...f.gifted, [id]: dayIndex } },
    level,
    delta: after - before,
    face: warm ? 'shy' : r.face,
    bubble: warm ? 'heart' : r.bubble,
    pose: r.pose,
    birthday,
    taken: true,
  }
}

/** คุยครั้งแรกของวัน: +1 (คู่จีบ +2) */
export function talkBonus(f: Friendship, id: string, firstToday: boolean): Friendship {
  if (!firstToday || !VILLAGER[id]) return f
  const add = VILLAGER[id].candidate ? FRIENDSHIP.talkCandidate : FRIENDSHIP.talk
  return { ...f, points: { ...f.points, [id]: clamp(id, (f.points[id] ?? 0) + add) } }
}
