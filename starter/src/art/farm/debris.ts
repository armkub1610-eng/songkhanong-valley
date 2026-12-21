// ผังเศษซากวันแรกแบบโปร่ง (LOOK_GATE ข้อ 2: แต่ละชิ้นเห็นแยกกัน ไม่เกิน ~25% ของช่องที่ยังไม่ถาง) — ได้ราว 12%
// ฝั่งระบบใช้แทนการสุ่มแยกช่องใน data/farm.ts ได้: assets.farm.sparseDebris(index)
import type { Debris } from './field'
import { cellColumn, cellRow, FARM } from './layout'

/** สุ่มคงที่ต่อช่อง 0..1 (คละบิตเต็ม: ค่าของ salt ต่างกันไม่สัมพันธ์กัน) */
function mix(column: number, row: number, salt: number): number {
  let h = Math.imul(column + 101, 0x9e3779b1) ^ Math.imul(row + 57, 0x85ebca77) ^ Math.imul(salt + 13, 0xc2b2ae3d)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

/** ช่องนี้มีค่าสุ่มต่ำสุดในรัศมี r ช่อง = ชิ้นงานห่างกันอย่างน้อย r+1 ช่องเสมอ */
function lowest(column: number, row: number, r: number, salt: number): boolean {
  const own = mix(column, row, salt)
  for (let dr = -r; dr <= r; dr++) for (let dc = -r; dc <= r; dc++) if ((dc || dr) && mix(column + dc, row + dr, salt) < own) return false
  return true
}

export function sparseDebris(index: number): Debris | null {
  const column = cellColumn(index)
  const row = cellRow(index)
  if (column < 0 || column >= FARM.columns) return null
  // ชิ้นใหญ่ (ตอไม้ หินใหญ่) ห่างกัน 3 ช่องขึ้นไป
  if (lowest(column, row, 2, 1)) return mix(column, row, 2) < 0.55 ? 'stump' : 'rock'
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if ((dc || dr) && lowest(column + dc, row + dr, 2, 1)) return null
  // ชิ้นเล็กไม่ติดกันและไม่ติดชิ้นใหญ่
  if (!lowest(column, row, 1, 3)) return null
  const kind = mix(column, row, 4)
  return kind < 0.55 ? 'weed' : kind < 0.8 ? 'stone' : 'twig'
}
