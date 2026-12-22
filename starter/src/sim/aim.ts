// เล็งช่องไร่ให้นิ่ง (ผู้เล่นรายงาน 22 ธ.ค. 2026: ขุดจอบกะจังหวะยาก)
// ตัวละครยังเดินอิสระ 360 องศา แต่ช่องเป้าใช้ 4 ทิศ และไม่กระโดดไปช่องข้าง ๆ ตอนอยู่คาบเส้น
import { FIELD_MOVE } from '../data/controls'
import { cellAt, cellCenter } from './field'
import { cardinal } from './tools'

export interface Aim {
  dir: [dx: number, dz: number]
  cell: { col: number; row: number } | null
}
export const createAim = (): Aim => ({ dir: [0, 1], cell: null })

/** ทิศเล็ง: คงทิศเดิมจนกว่าจะหันเลยเส้นแบ่งไปชัดเจน */
function aimDir(prev: [number, number], heading: number): [number, number] {
  const along = Math.sin(heading) * prev[0] + Math.cos(heading) * prev[1]
  return along >= Math.cos(FIELD_MOVE.turnKeep) ? prev : cardinal(heading)
}

/** ช่องเป้าถัดไปจากช่องเดิม ตำแหน่ง และทิศที่หัน */
export function nextAim(prev: Aim, x: number, z: number, heading: number): Aim {
  const dir = aimDir(prev.dir, heading)
  const px = x + dir[0] * FIELD_MOVE.reach
  const pz = z + dir[1] * FIELD_MOVE.reach
  if (prev.cell && dir[0] === prev.dir[0] && dir[1] === prev.dir[1]) {
    const [cx, cz] = cellCenter(prev.cell.col, prev.cell.row)
    const keep = 0.5 + FIELD_MOVE.cellKeep
    if (Math.abs(px - cx) <= keep && Math.abs(pz - cz) <= keep) return { dir, cell: prev.cell }
  }
  return { dir, cell: cellAt(px, pz) ?? cellAt(x, z) }
}

/** เพดานความเร็วในไร่ตอนถือเครื่องมือ: ก้าวแรก ๆ ช้าให้เล็งง่าย เดินยาวต่อเนื่องแล้วค่อยเร็วตามเดิม */
export function fieldSpeed(top: number, travelled: number): number {
  const t = Math.min(1, Math.max(0, (travelled - FIELD_MOVE.slowFor) / FIELD_MOVE.easeOver))
  const cap = FIELD_MOVE.speed + (Math.max(top, FIELD_MOVE.speed) - FIELD_MOVE.speed) * t
  return Math.min(top, cap)
}
