// ข้อความและรายการของ HUD (ผังปุ่ม 7 ปุ่มตาม HARVEST_PLAN 3.0)
export const TOOLS = [
  { id: 'hoe', label: 'จอบ', key: '1' },
  { id: 'can', label: 'บัวรดน้ำ', key: '2' },
  { id: 'sickle', label: 'เคียว', key: '3' },
  { id: 'axe', label: 'ขวาน', key: '4' },
  { id: 'hammer', label: 'ค้อน', key: '5' },
] as const
export type ToolId = (typeof TOOLS)[number]['id']

/** ค่าตั้งต้นของแผงสถานะ (สถานะเริ่มเกมของต้นฉบับ) — ระบบเวลา/เงิน/พลังจริงมาในเฟส 2–3 */
export const HUD_DEFAULTS = {
  mapNotReady: 'แผนที่จะเปิดเมื่อมีหลายโซน (เฟส 5)',
} as const
