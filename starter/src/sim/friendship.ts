// มิตรภาพและการให้ของขวัญ (CAST_AND_TOWN 5.1, HARVEST_PLAN 10.1, 10.3) — ฟังก์ชันล้วน
import { FRIEND_PERK, FRIEND_RECIPE, FRIENDSHIP, GIFT_ALIAS, GIFT_PREFS, GIFT_WRAP, GIFT_REACTION, GIFT_REPEAT, HATED_EXEMPT, UNIVERSAL_HATED, type Bubble, type Face, type GiftLevel } from '../data/gifts'
import { baseItem, ITEMS } from '../data/items'
import { CHILDREN } from '../data/wine'
import { BUILDING, VILLAGER } from '../data/town'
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

/** สีหัวใจที่แสดงบนจอ: เฉพาะคู่จีบ (CAST_AND_TOWN อัปเดต 21 ธ.ค. 17:38) — คนอื่นไม่มีหัวใจ แต้มยังเก็บไว้เบื้องหลัง */
export const heartOf = (points: Record<string, number>, id: string): HeartColor | undefined => (VILLAGER[id]?.candidate ? heartColor(points[id] ?? 0) : undefined)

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
  // ชื่อในตาราง = id ตรงตัว (เกรดใดก็ได้ถ้าเขียนไม่ระบุเกรด) หรือกลุ่มของใน GIFT_ALIAS
  const isIn = (names: string[]) => names.some((n) => n === itemId || n === baseItem(itemId) || (GIFT_ALIAS[n] ?? []).some((a) => (a.startsWith('kind:') ? kind === a.slice(5) : a.startsWith('*') ? kind === 'fish' && itemId.endsWith(a.slice(1)) : a === itemId)))
  if (prefs) {
    if (isIn(prefs.loved)) return 'loved'
    if (isIn(prefs.hated)) return 'hated'
  }
  if (isIn(UNIVERSAL_HATED)) return HATED_EXEMPT.includes(id) ? 'neutral' : 'hated'
  if (prefs) {
    if (isIn(prefs.liked)) return 'liked'
    if (isIn(prefs.disliked)) return 'disliked'
    if (kind === 'crop' || kind === 'flower') {
      if (prefs.likedKinds?.includes(kind)) return 'liked'
      if (prefs.dislikedKinds?.includes(kind)) return 'disliked'
    }
  }
  return 'neutral'
}

/** ให้ของชิ้นนี้กับคนนี้ได้ไหม: ไวน์ให้ได้เฉพาะผู้ใหญ่ */
export const canGive = (id: string, itemId: string): boolean => !(ITEMS[itemId]?.kind === 'wine' && CHILDREN.includes(id))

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

export function giveGift(f: Friendship, id: string, itemId: string, dayIndex: number, wrapped = false): GiftResult {
  if (f.gifted[id] === dayIndex || !canGive(id, itemId))
    return { friendship: f, level: null, delta: 0, face: GIFT_REPEAT.face, bubble: GIFT_REPEAT.bubble, pose: null, birthday: false, taken: false }
  const level = giftLevel(id, itemId)
  const birthday = isBirthday(id, dayIndex)
  let delta = FRIENDSHIP.gift[level]
  if (birthday && delta > 0) delta *= FRIENDSHIP.birthdayMultiplier
  if (wrapped && delta > 0) delta = Math.round(delta * GIFT_WRAP.multiplier)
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

/** สนิทแค่ไหน 0–1 (คู่จีบเต็มที่ 700 คนอื่นเต็มที่ 100) */
export const closeness = (points: Record<string, number>, id: string): number => (points[id] ?? 0) / maxPoints(id)
/** ลดราคาในร้านของเพื่อนสนิท (คนใดคนหนึ่งในร้าน) */
export function friendPrices<T extends { price: number }>(offers: T[], shopId: string, points: Record<string, number>): T[] {
  const friend = BUILDING[shopId]?.residents.some((id) => closeness(points, id) >= FRIEND_PERK.discountAt)
  return friend ? offers.map((o) => ({ ...o, price: Math.round(o.price * (1 - FRIEND_PERK.discount)) })) : offers
}
/** เพื่อนที่สนิทพอจะสอนสูตรซึ่งผู้เล่นยังไม่รู้ (คืนละ 1 คน) */
export function friendRecipe(points: Record<string, number>, known: string[]): { from: string; recipe: string } | null {
  const id = Object.keys(FRIEND_RECIPE).find((v) => closeness(points, v) >= FRIEND_PERK.recipeAt && !known.includes(FRIEND_RECIPE[v]))
  return id ? { from: id, recipe: FRIEND_RECIPE[id] } : null
}
