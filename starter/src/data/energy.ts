// พลัง ความล้า การนอน (HARVEST_PLAN 4.3–4.5) — ค่าตั้งต้น ปรับด้วย balance-sim ภายหลัง
import type { ToolId } from './hud'

export const ENERGY = {
  startMax: 100,
  perGoldenSeed: 10,
  hardMax: 200,
  fatigueMax: 100,
  /** ไอคอนเตือนความล้าบน HUD: เริ่มล้า · ล้ามาก · ใกล้หมดสติ (ถึง fatigueMax = หมดสติ) */
  fatigueWarn: [1, 40, 75],
  toolCost: { hoe: 2, can: 2, sickle: 2, axe: 3, hammer: 3, rod: 2 } as Record<ToolId, number>,
  /** หว่านเมล็ด 1 ช่อง */
  sowCost: 1,
  /** พลังหมดแล้วยังฝืนทำ: ความล้าเพิ่มต่อครั้ง */
  exhaustedFatigue: 2,
  /** หลังเที่ยงคืน: ความล้าเพิ่มทุกชั่วโมง */
  lateHourFatigue: 8,
  /** สัญญาณจากตัวละคร: ปาดเหงื่อ ≤ 50%, หอบ ≤ 25%, ทรุดเข่า 0 */
  sweatAt: 0.5,
  pantAt: 0.25,
} as const

export const SLEEP = {
  /** นอนก่อนตี 2: ตื่น 06:00 พลังเต็ม ความล้าหมด */
  lateBedMinute: 26 * 60,
  /** นอนหลังตี 2: ตื่นสาย พลังไม่เต็ม ความล้าเหลือบางส่วน */
  lateWakeMinute: 9 * 60,
  lateEnergyRatio: 0.7,
  lateFatigueKeep: 0.3,
  /** หมดสติ (ความล้า 100 หรือถึง 05:00): ตื่นที่คลินิก 10:00 วันถัดไป เสียค่ารักษา พลังครึ่งเดียว */
  collapseWakeMinute: 10 * 60,
  collapseFee: 150,
  collapseEnergyRatio: 0.5,
} as const

export const MONEY = {
  /** เงินเริ่มเกมใหม่ (HARVEST_PLAN 4.5) */
  start: 500,
  /** เงินชดเชยราคาใหม่เมื่อย้ายเซฟ v2 (HARVEST_PLAN 13.4) */
  migrationBonus: 500,
} as const
