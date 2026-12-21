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
 * ไร่ตารางของสวนกลาง (HARVEST_PLAN 6.1): ลาน 36×28 ช่อง ช่องละ 1 ม. แบ่งเป็นร่องสวน 4 ผืน ผืนละ 17×13 (ไถได้ 884 ช่อง)
 * คูน้ำกว้าง 2 ช่องอยู่ในตาราง ข้ามด้วยสะพาน 4 แห่ง — ตัวเลขตรงกับผังของฝั่งกราฟิก (assets.farm.layout) มีเทสต์คุมใน field.test.ts
 */
export const FIELD = {
  cols: 36,
  rows: 28,
  cell: 1,
  /** มุมตะวันตกเฉียงเหนือของลานในโซน A (พิกัดโลก) */
  origin: { x: -37, z: 3 },
  /** คอลัมน์/แถวที่เป็นคูน้ำ: ไถไม่ได้ เดินไม่ได้ ยกเว้นบนสะพาน */
  moatCols: [17, 18],
  moatRows: [13, 14],
  /** สะพานไม้: ช่วงคอลัมน์/แถว (รวมปลาย) ที่เดินข้ามคูได้ */
  bridges: [
    { cols: [17, 18], rows: [5, 6] },
    { cols: [17, 18], rows: [20, 21] },
    { cols: [8, 9], rows: [13, 14] },
    { cols: [26, 27], rows: [13, 14] },
  ],
  /** ผืนเล็กที่ถางไว้แล้วตั้งแต่วันแรก: มุมตะวันออกเฉียงเหนือ ติดสนามหน้าบ้าน */
  cleared: { col: 30, row: 0, cols: 6, rows: 6 },
  /** สัดส่วนเศษซากแต่ละชนิดต่อช่องที่ยังรก รวม 20% (LOOK_GATE ข้อ 2: ไม่เกิน 25% วางห่างกัน) — ผลรวมต้องเป็น 0.2 ดู initialDebris */
  debris: { weed: 0.085, stone: 0.04, twig: 0.035, stump: 0.025, boulder: 0.015 },
  /** จำนวนครั้งที่ต้องฟัน/ทุบ */
  hits: { stump: 3, boulder: 4 },
  /** ไม้ที่ได้จากตอไม้ */
  stumpWood: 3,
  /** แปลงเดิม 12 ช่อง (3 คอลัมน์ × 4 แถว) และช่องรกเดิม 6 ช่อง วางในผืนที่ถางไว้ เริ่มที่ช่องนี้ */
  legacyAt: { col: 31, row: 0 },
} as const

/** ตำแหน่งแปลงตายตัว 18 ช่องของเกมรุ่นก่อน (p1–p18) — ใช้ย้ายเซฟเก่าเข้าไร่ตารางเท่านั้น */
export const LEGACY_PLOTS: { id: string; at: [number, number] }[] = [
  ...Array.from({ length: 12 }, (_, i) => ({ id: `p${i + 1}`, at: [-2 - (i % 3) * 1.55, 5.8 - Math.floor(i / 3) * 1.52] as [number, number] })),
  { id: 'p13', at: [-6.65, 5.8] },
  { id: 'p14', at: [-6.65, 4.28] },
  { id: 'p15', at: [-6.65, 2.76] },
  { id: 'p16', at: [-6.65, 7.32] },
  { id: 'p17', at: [-2, -0.28] },
  { id: 'p18', at: [-3.55, -0.28] },
]
