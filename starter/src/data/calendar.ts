// เวลาและปฏิทิน (HARVEST_PLAN 4.1) — ตัวเลขสมดุลของเวลาอยู่ที่นี่ที่เดียว
export const CALENDAR = {
  /** 1 นาทีในเกม = 0.7 วินาทีจริง (06:00–24:00 ≈ 12.6 นาที) */
  realSecondsPerMinute: 0.7,
  /** ?fast=1: เร่งเวลา (1 วันในเกม ≈ 14 วินาทีจริง) */
  fastMultiplier: 60,
  wakeMinute: 6 * 60,
  midnight: 24 * 60,
  /** 05:00 ของเช้าถัดไป (นับต่อจากเที่ยงคืนเป็น 29:00) — ล้มหลับทันที */
  collapseMinute: 29 * 60,
  daysPerSeason: 30,
  seasonsPerYear: 4,
  daysPerWeek: 7,
} as const

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const
export type Season = (typeof SEASONS)[number]
export const SEASON_NAME: Record<Season, string> = { spring: 'ใบไม้ผลิ', summer: 'ร้อน', autumn: 'ใบไม้ร่วง', winter: 'หนาว' }
/** วันแรกของเกม (ปี 1 ใบไม้ผลิ 1) เป็นวันจันทร์ */
export const WEEKDAY_NAME = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'] as const

export const WEEKDAY_FULL = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสฯ', 'ศุกร์', 'เสาร์', 'อาทิตย์'] as const

/** วันเทศกาล (HARVEST_PLAN 11): อากาศบังคับแดด — รายละเอียดงานอยู่เฟส 10 */
export const FESTIVAL_DAYS: Record<Season, number[]> = {
  spring: [1, 7, 9, 15, 19, 23],
  summer: [1, 8, 13, 20, 24],
  autumn: [4, 10, 13, 19, 22],
  winter: [10, 14, 24, 30],
}
