// ข้อมูลพืชและเครื่องมือของแปลง (ชุดต้นฉบับ 3 ชนิด — ตารางเต็ม HARVEST_PLAN 6.3 มาในเฟส 4)
import type { ToolId } from './hud'
import { CROPS } from './crops'

export const SEED_CROPS = ['chili', 'eggplant', 'lemongrass'] as const
export type CropId = (typeof SEED_CROPS)[number]
/** ชื่อพืช (อ่านจากบัญชีของ) */
export const CROP_NAME: Record<string, string> = Object.fromEntries(CROPS.map((c) => [c.id, c.name]))
export const RIPE_STAGE = 3
export const TOOL_NAME: Record<ToolId, string> = { hoe: 'จอบ', can: 'บัวรดน้ำ', sickle: 'เคียว', axe: 'ขวาน', hammer: 'ค้อน' , rod: 'เบ็ดตกปลา' }
