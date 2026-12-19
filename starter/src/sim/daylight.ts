// แสงตามเวลา — ฟังก์ชันล้วน ไม่แตะ three.js
// สูตรเดียวกับเกมต้นฉบับ (readable/game.mjs 36633): เส้นโค้ง sin ที่ขึ้นตอน 06:00 สูงสุด 12:00 ลง 18:00
// แล้วขยาย ×2 +0.25 และจำกัดช่วง 0.1–1 → กลางวันสว่างเต็มนาน เช้า/เย็นไล่สั้น ๆ กลางคืนยังเห็นฉากราง ๆ

export const DAYLIGHT = { sunrise: 6, dayLength: 12, gain: 2, lift: 0.25, min: 0.1, max: 1 }

const wrapHour = (hour: number) => ((hour % 24) + 24) % 24

/** 0.1 = กลางคืน, 1 = กลางวันเต็ม; hour เป็นชั่วโมง 0–24 (ทศนิยมได้) */
export function daylight(hour: number): number {
  const D = DAYLIGHT
  const curve = Math.sin(((wrapHour(hour) - D.sunrise) * Math.PI) / D.dayLength)
  return Math.max(D.min, Math.min(D.max, curve * D.gain + D.lift))
}

/** จริงเมื่อเป็นช่วงมืด (ใช้เปิดโคมไฟ/หิ่งห้อย) */
export function isNight(hour: number): boolean {
  return daylight(hour) <= DAYLIGHT.min
}

export function formatClock(hour: number): string {
  const h = wrapHour(hour)
  const hh = Math.floor(h)
  const mm = Math.floor((h - hh) * 60)
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}
