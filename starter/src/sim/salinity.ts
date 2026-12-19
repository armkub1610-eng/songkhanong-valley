// ระบบน้ำเค็ม–น้ำจืด (เอกลักษณ์ของเกม — ต้นฉบับ readable/game.mjs 34263–34271, HARVEST_PLAN 4.2 / 6.2)
// ความเค็มของน้ำในร่องสวน (‰) ขึ้นกับประตูน้ำ น้ำขึ้นลง ฝน และหน้าแล้ง — พืชโตเฉพาะเมื่อน้ำที่รดไม่เค็มเกินเกณฑ์ของพืช
import { CALENDAR } from '../data/calendar'
import type { Weather } from '../data/weather'
import { dateOf } from './clock'
import { tide } from './daylight'
import { isWet } from './weather'

export const SALINITY = {
  /** ประตูปิดและยังไม่เคยไล่น้ำเค็ม: น้ำเค็มขังในร่องสวน */
  stagnant: 35,
  /** ประตูปิดหลังไล่น้ำเค็มแล้ว: กักน้ำจืดไว้ */
  held: 5,
  /** ประตูเปิด: ค่ากลาง ± ตามน้ำขึ้นลง */
  openBase: 10,
  openTide: 8,
  /** ประตูที่ซ่อมแล้วแต่ละบานลดความเค็มตอนเปิด */
  perRepairedGate: 2,
  /** ฝนเจือจาง */
  rainFactor: 0.6,
  /** หน้าแล้ง (ปลายฤดูร้อน ตั้งแต่วันที่ 20): เค็มขึ้น */
  drySeasonFromDay: 20,
  drySeasonBonus: 10,
  min: 1,
} as const

export interface WaterGate {
  open: boolean
  /** เคยเปิดไล่น้ำเค็มออกแล้ว (ปิดประตูหลังจากนี้จะกักน้ำจืด) */
  flushed: boolean
  /** จำนวนประตูน้ำที่ซ่อมแล้ว (เนื้อเรื่อง 5 บาน) */
  repaired: number
}

export const createGate = (): WaterGate => ({ open: false, flushed: false, repaired: 0 })

export function toggleGate(g: WaterGate): WaterGate {
  return g.open ? { ...g, open: false } : { ...g, open: true, flushed: true }
}

/** ความเค็มของน้ำในร่องสวนตอนนี้ (‰ จำนวนเต็ม) */
export function salinity(gate: WaterGate, dayIndex: number, minute: number, weather: Weather): number {
  const hour = (minute % CALENDAR.midnight) / 60
  let s = gate.open
    ? SALINITY.openBase + SALINITY.openTide * tide(hour) - SALINITY.perRepairedGate * gate.repaired
    : gate.flushed
      ? SALINITY.held
      : SALINITY.stagnant
  const d = dateOf(dayIndex)
  if (d.season === 'summer' && d.day >= SALINITY.drySeasonFromDay) s += SALINITY.drySeasonBonus
  if (isWet(weather)) s *= SALINITY.rainFactor
  return Math.max(SALINITY.min, Math.round(s))
}
