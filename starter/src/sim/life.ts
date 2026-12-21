// ระบบที่เพิ่มหลังเฟส 8 รวมไว้ช่องเดียวของสถานะเกม (state.life) — เซฟก่อนหน้านี้ไม่มีช่องนี้ ได้ค่าเริ่มต้น
import { createRomance, readRomance, type Romance } from './romance'
import { createSpring, readSpring, type Spring } from './spring'

export interface Life {
  romance: Romance
  spring: Spring
}
export const createLife = (): Life => ({ romance: createRomance(), spring: createSpring() })
export function readLife(raw: unknown): Life {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  return { romance: readRomance(r.romance), spring: readSpring(r.spring) }
}
