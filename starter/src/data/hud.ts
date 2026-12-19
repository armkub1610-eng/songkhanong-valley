// ข้อความและรายการของ HUD (ผังปุ่ม 7 ปุ่มตาม HARVEST_PLAN 3.0)
export const TOOLS = [
  { id: 'hoe', label: 'จอบ', short: 'จอบ', key: '1' },
  { id: 'can', label: 'บัวรดน้ำ', short: 'บัว', key: '2' },
  { id: 'sickle', label: 'เคียว', short: 'เคียว', key: '3' },
  { id: 'axe', label: 'ขวาน', short: 'ขวาน', key: '4' },
  { id: 'hammer', label: 'ค้อน', short: 'ค้อน', key: '5' },
  // เบ็ด: ได้จากแสงในเฟสตกปลา (เฟส 8) — มีในรายการแล้วเพื่อให้สลับ/โชว์/ไอคอนครบ 6 ชิ้น
  { id: 'rod', label: 'เบ็ดตกปลา', short: 'เบ็ด', key: '6' },
] as const
export type ToolId = (typeof TOOLS)[number]['id']

/** ค่าตั้งต้นของแผงสถานะ (สถานะเริ่มเกมของต้นฉบับ) — ระบบเวลา/เงิน/พลังจริงมาในเฟส 2–3 */
export const HUD_DEFAULTS = {
} as const
