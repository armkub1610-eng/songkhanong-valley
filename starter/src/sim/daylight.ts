// แสงและน้ำขึ้นลงตามเวลา — ฟังก์ชันล้วน ไม่แตะ three.js (สูตรตามเกมต้นฉบับ readable/game.mjs 34263, 36633)
import { LIGHT } from '../data/light'

const wrap = (hour: number) => ((hour % 24) + 24) % 24

/** ความสว่างกลางวัน `LIGHT.minDay`..1; hour เป็นชั่วโมง 0–24 (ทศนิยมได้) — เต็มช่วง ~07:30–16:30 */
export function daylight(hour: number): number {
  const h = wrap(hour)
  return Math.max(LIGHT.minDay, Math.min(1, Math.sin(((h - LIGHT.sunrise) * Math.PI) / 12) * 2 + 0.25))
}

/** น้ำขึ้นลง −1..1 (สูงสุดราว 11:00 ต่ำสุดราว 23:00) */
export function tide(hour: number): number {
  return Math.sin(((wrap(hour) - LIGHT.tideZero) * Math.PI) / 6)
}

export const sunIntensity = (day: number) => day * LIGHT.sunMax
export const hemiIntensity = (day: number) => LIGHT.hemiBase + day * LIGHT.hemiRange

export function formatClock(hour: number): string {
  const h = wrap(hour)
  const hh = Math.floor(h)
  const mm = Math.floor((h - hh) * 60)
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}
