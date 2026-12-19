// ข้อความและรายการปุ่มของ HUD (จัดวางตามเกมต้นฉบับ)
export const TOOLS = [
  { id: 'hoe', label: 'จอบ', key: '1' },
  { id: 'seed', label: 'เมล็ด', key: '2' },
  { id: 'can', label: 'บัวรดน้ำ', key: '3' },
  { id: 'sickle', label: 'เคียว', key: '4' },
] as const
export type ToolId = (typeof TOOLS)[number]['id']

export const MENU = [
  { id: 'legacy', label: 'สมุดปู่', key: 'L' },
  { id: 'pets', label: 'สัตว์', key: 'P' },
  { id: 'map', label: 'แผนที่', key: 'M' },
  { id: 'journal', label: 'เรื่องราว', key: 'J' },
  { id: 'villagers', label: 'ชาวบ้าน', key: '' },
  { id: 'menu', label: 'เมนู', key: '' },
] as const

/** ค่าตั้งต้นของแผงสถานะ (สถานะเริ่มเกมของต้นฉบับ) — ระบบเวลา/เงิน/พลังจริงมาในเฟส 2–3 */
export const HUD_DEFAULTS = {
  money: 0,
  date: 'ปี 1 · ใบไม้ผลิ 1',
  /** ความเค็มเริ่มเกมของต้นฉบับ (ประตูน้ำยังปิด) — ระบบน้ำเค็มจริงมาในเฟส 4 */
  salinity: 35,
  energy: 100,
  energyMax: 100,
  hint: 'ไปคุยกับลุงเข่ง',
  seed: 'พริก',
  notReady: 'ระบบนี้จะเปิดในเฟสถัดไป',
} as const
