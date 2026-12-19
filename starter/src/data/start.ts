// ค่าตั้งต้นของเซฟใหม่ — ตัวเลขสมดุลอยู่ที่นี่ที่เดียว
// เงินเริ่ม 500 ฿ และพลัง 100 ตาม HARVEST_PLAN 4.3, 4.5; ความเค็มตั้งต้น 35‰ ตามเกมต้นฉบับ (ประตูน้ำยังไม่ซ่อม)
export const START = {
  cash: 500,
  energy: 100,
  maxEnergy: 100,
  year: 1,
  season: 0,
  day: 1,
  hour: 7,
  salinity: 35,
  hint: 'ไปคุยกับลุงเข่ง',
}

export const SEASON_NAMES = ['ใบไม้ผลิ', 'ร้อน', 'ใบไม้ร่วง', 'หนาว'] as const

export function formatDate(year: number, season: number, day: number): string {
  return `ปี ${year} · ${SEASON_NAMES[season]} ${day}`
}
