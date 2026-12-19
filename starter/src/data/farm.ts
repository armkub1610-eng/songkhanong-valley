// ข้อมูลพืชและเครื่องมือของแปลง (ชุดต้นฉบับ 3 ชนิด — ตารางเต็ม HARVEST_PLAN 6.3 มาในเฟส 4)
import type { ToolId } from './hud'
import { CROPS } from './crops'

export const SEED_CROPS = ['chili', 'eggplant', 'lemongrass'] as const
export type CropId = (typeof SEED_CROPS)[number]
/** ชื่อพืช (อ่านจากบัญชีของ) */
export const CROP_NAME: Record<string, string> = Object.fromEntries(CROPS.map((c) => [c.id, c.name]))
export const RIPE_STAGE = 3
export const TOOL_NAME: Record<ToolId, string> = { hoe: 'จอบ', can: 'บัวรดน้ำ', sickle: 'เคียว', axe: 'ขวาน', hammer: 'ค้อน' , rod: 'เบ็ดตกปลา' }

/**
 * ไร่ตารางของสวนกลาง (HARVEST_PLAN 6.1 ฉบับ 19 ธ.ค. 2026): 36×28 ช่อง ช่องละ 1 ม. ไถได้ทุกช่อง
 * แบ่งเป็นร่องสวนยกร่อง 4 ผืน (ผืนละ 18×14) มีคูน้ำคั่นกลางทั้งสองแกน — ตำแหน่งในโลกจริงรอพื้นที่จากฝั่งกราฟิก
 */
export const FIELD = {
  cols: 36,
  rows: 28,
  cell: 1,
  /** ความกว้างคูน้ำที่คั่นระหว่างผืน (ม.) */
  channel: 2,
  /** ผืนเล็กที่ถางไว้แล้วตั้งแต่วันแรก (ข้างบ้าน): มุมบนซ้ายของตาราง */
  cleared: { col: 0, row: 0, cols: 6, rows: 6 },
  /** โอกาสมีเศษซากแต่ละชนิดในช่องที่ยังรก (ที่เหลือ = โล่ง) */
  debris: { weed: 0.34, stone: 0.12, twig: 0.12, stump: 0.04, boulder: 0.02 },
  /** จำนวนครั้งที่ต้องฟัน/ทุบ */
  hits: { stump: 3, boulder: 4 },
  /** ไม้ที่ได้จากตอไม้ */
  stumpWood: 3,
  /** แปลงเดิม 12 ช่อง (3 คอลัมน์ × 4 แถว) และช่องรกเดิม 6 ช่อง วางในผืนที่ถางไว้ เริ่มที่ช่องนี้ */
  legacyAt: { col: 1, row: 0 },
} as const
