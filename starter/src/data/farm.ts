// ข้อมูลพืชและเครื่องมือของแปลง (ชุดต้นฉบับ 3 ชนิด — ตารางเต็ม HARVEST_PLAN 6.3 มาในเฟส 4)
import type { ToolId } from './hud'

export const SEED_CROPS = ['chili', 'eggplant', 'lemongrass'] as const
export type CropId = (typeof SEED_CROPS)[number]
export const CROP_NAME: Record<string, string> = { chili: 'พริก', eggplant: 'มะเขือม่วง', lemongrass: 'ตะไคร้' }
export const RIPE_STAGE = 3
export const TOOL_NAME: Record<ToolId, string> = { hoe: 'จอบ', seed: 'เมล็ด', can: 'บัวรดน้ำ', sickle: 'เคียว' }
