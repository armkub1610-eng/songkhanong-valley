// ตัวช่วยเล็กที่ใช้ร่วมกันของระบบใน state.life
import { VILLAGER } from '../data/town'
import { maxPoints } from './friendship'
import type { Life } from './life'
import type { GameState } from './state'

export const withLife = (s: GameState, patch: Partial<Life>): GameState => ({ ...s, life: { ...s.life, ...patch } })
/** เปลี่ยนแต้มของคนหนึ่ง (อยู่ในช่วง 0–เต็มเสมอ) */
export const addPoints = (s: GameState, id: string, delta: number): GameState => ({ ...s, hearts: { ...s.hearts, [id]: Math.min(maxPoints(id), Math.max(0, (s.hearts[id] ?? 0) + delta)) } })
export const isCandidate = (id: string): boolean => !!VILLAGER[id]?.candidate

// ---------- อ่านเซฟ ----------
export const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
export const nat = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0
export const strings = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : [])
export const records = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'object' && x !== null) : [])
