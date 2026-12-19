// ข้อความและรายการของ HUD (ผังปุ่ม 7 ปุ่มตาม HARVEST_PLAN 3.0)
export const TOOLS = [
  { id: 'hoe', label: 'จอบ', key: '1' },
  { id: 'seed', label: 'เมล็ด', key: '2' },
  { id: 'can', label: 'บัวรดน้ำ', key: '3' },
  { id: 'sickle', label: 'เคียว', key: '4' },
] as const
export type ToolId = (typeof TOOLS)[number]['id']

/** ค่าตั้งต้นของแผงสถานะ (สถานะเริ่มเกมของต้นฉบับ) — ระบบเวลา/เงิน/พลังจริงมาในเฟส 2–3 */
export const HUD_DEFAULTS = {
  /** ความเค็มเริ่มเกมของต้นฉบับ (ประตูน้ำยังปิด) — ระบบน้ำเค็มจริงมาในเฟส 4 */
  salinity: 35,
  mapNotReady: 'แผนที่จะเปิดเมื่อมีหลายโซน (เฟส 5)',
} as const
