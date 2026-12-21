// ระบบที่เพิ่มหลังเฟส 8 รวมไว้ช่องเดียวของสถานะเกม (state.life) — เซฟก่อนหน้านี้ไม่มีช่องนี้ ได้ค่าเริ่มต้น
import { ITEMS } from '../data/items'
import { createFestivalLog, readFestivalLog, type FestivalLog } from './festival'
import { addToBag, type Inventory, type Stack } from './inventory'
import { createRomance, readRomance, type Romance } from './romance'
import { createSpring, readSpring, type Spring } from './spring'

export interface Life {
  romance: Romance
  spring: Spring
  festival: FestivalLog
  /** ของที่วางรอหน้าประตูบ้าน (รางวัล ของฝาก) */
  porch: Stack[]
}
export const createLife = (): Life => ({ romance: createRomance(), spring: createSpring(), festival: createFestivalLog(), porch: [] })
export function readLife(raw: unknown): Life {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const porch = (Array.isArray(r.porch) ? r.porch : []).filter((s): s is Stack => !!s && typeof s === 'object' && !!ITEMS[(s as Stack).id] && Number.isInteger((s as Stack).count) && (s as Stack).count > 0)
  return { romance: readRomance(r.romance), spring: readSpring(r.spring), festival: readFestivalLog(r.festival), porch }
}

/** หยิบของหน้าประตูเข้ากระเป๋าเท่าที่ใส่ได้ ที่เหลือยังวางอยู่ */
export function takePorch(porch: Stack[], inv: Inventory): { porch: Stack[]; inv: Inventory; taken: number } {
  let bag = inv
  let taken = 0
  const left: Stack[] = []
  for (const s of porch) {
    const r = addToBag(bag, s.id, s.count)
    bag = r.inv
    taken += s.count - r.left
    if (r.left) left.push({ id: s.id, count: r.left })
  }
  return { porch: left, inv: bag, taken }
}
