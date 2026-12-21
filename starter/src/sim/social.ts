// ฉากหัวใจ ฉากคู่แข่ง นัดไปงาน และเครื่องประดับ ที่ลงมือกับสถานะเกมทั้งก้อน — ฝั่งแสดงผลเล่นบทแล้วเรียกตัวนี้ตอนจบ
import { JEWELRY } from '../data/gifts'
import { DATE } from '../data/romance'
import type { Weather } from '../data/weather'
import type { Content } from './content'
import { friendRecipe, maxPoints } from './friendship'
import { addToBag } from './inventory'
import { askOut, dateOffer, findScene, morningDate, sawHeart, sawRival, type Moment, type SceneHit } from './romance'
import type { GameState } from './state'
import { countItem, takeItem } from './tools'

/** เปลี่ยนแต้มของคนหนึ่ง (อยู่ในช่วง 0–เต็มเสมอ) */
export const addPoints = (s: GameState, id: string, delta: number): GameState => ({ ...s, hearts: { ...s.hearts, [id]: Math.min(maxPoints(id), Math.max(0, (s.hearts[id] ?? 0) + delta)) } })
const withRomance = (s: GameState, romance: GameState['life']['romance']): GameState => ({ ...s, life: { ...s.life, romance } })

/** ฉากที่ต้องเกิดตรงนี้ตอนนี้ (เรียกเมื่อผู้เล่นหยุดเดินหรือเข้าอาคาร) */
export const sceneNow = (c: Content, s: GameState, weather: Weather, at: Pick<Moment, 'zone' | 'x' | 'z' | 'doors' | 'inside'>): SceneHit | null =>
  findScene(c, s.life.romance, s.hearts, { ...at, dayIndex: s.clock.dayIndex, minute: s.clock.minute, weather })

/** จบฉาก: จดว่าดูแล้ว และให้แต้มตามตัวเลือก (choice = ลำดับตัวเลือก; ฉากคู่แข่งไม่มี) */
export function finishScene(s: GameState, hit: SceneHit, choice = 0): GameState {
  if (hit.kind === 'rival') return withRomance(s, sawRival(s.life.romance, hit.key, s.clock.dayIndex))
  const delta = hit.event.choices[choice]?.delta ?? 0
  return addPoints(withRomance(s, sawHeart(s.life.romance, hit.id, s.clock.dayIndex)), hit.id, delta)
}

/** ชวนไปงานพรุ่งนี้ — null = ชวนไม่ได้ (ไม่มีงานคู่พรุ่งนี้ หัวใจไม่ถึงเขียว หรือชวนใครไว้แล้ว) */
export const invite = (s: GameState, id: string): GameState | null => (dateOffer(s.life.romance, id, s.hearts[id] ?? 0, s.clock.dayIndex) ? withRomance(s, askOut(s.life.romance, id, s.clock.dayIndex)) : null)
/** ไปงานกับคนที่นัดไว้วันนี้: +30 แล้วล้างนัด (ไม่ได้นัด = ไม่เปลี่ยน) */
export function keepDate(s: GameState): { state: GameState; partner: string | null } {
  const d = s.life.romance.date
  if (d?.day !== s.clock.dayIndex) return { state: s, partner: null }
  return { state: addPoints(withRomance(s, { ...s.life.romance, date: null }), d.id, DATE.points), partner: d.id }
}

export interface SocialNight {
  /** เพื่อนที่สอนสูตรอาหารเช้านี้ */
  recipe: { from: string; recipe: string } | null
  /** คู่จีบที่มาชวนไปงานวันนี้เอง */
  invitedBy: string | null
}
/** เช้าวันใหม่ (s.clock เป็นวันใหม่แล้ว) */
export function socialMorning(s: GameState): { state: GameState; night: SocialNight } {
  const recipe = friendRecipe(s.hearts, s.home.recipes)
  const d = morningDate(s.life.romance, s.hearts, s.clock.dayIndex)
  const next = withRomance(s, d.romance)
  return { state: recipe ? { ...next, home: { ...s.home, recipes: [...s.home.recipes, recipe.recipe] } } : next, night: { recipe, invitedBy: d.invitedBy } }
}

/** ทำเครื่องประดับที่อู่ช่างบูรณ์: แร่ประกายคลอง 1 + ค่าแรง — null = แร่/เงินไม่พอ หรือกระเป๋าเต็ม */
export function craftJewelry(s: GameState): GameState | null {
  if (countItem(s.inventory, JEWELRY.ore) < 1 || s.money < JEWELRY.fee) return null
  const r = addToBag(takeItem(s.inventory, JEWELRY.ore, 1), JEWELRY.id, 1)
  return r.left ? null : { ...s, inventory: r.inv, money: s.money - JEWELRY.fee }
}
