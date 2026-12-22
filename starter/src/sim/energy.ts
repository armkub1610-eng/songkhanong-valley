// พลังและความล้า (HARVEST_PLAN 4.3) — ฟังก์ชันล้วน
import { ENERGY, SLEEP } from '../data/energy'
import type { ToolId } from '../data/hud'

export interface Vitals {
  energy: number
  energyMax: number
  fatigue: number
}

export const createVitals = (goldenSeeds = 0): Vitals => {
  const energyMax = Math.min(ENERGY.hardMax, ENERGY.startMax + goldenSeeds * ENERGY.perGoldenSeed)
  return { energy: energyMax, energyMax, fatigue: 0 }
}

export interface Spend {
  vitals: Vitals
  /** ความล้าถึง 100 → หมดสติ */
  collapsed: boolean
  /** ฝืนทำทั้งที่พลังหมด */
  strained: boolean
}

/** ใช้เครื่องมือหนึ่งครั้ง: หักพลังตามเครื่องมือ × ตัวคูณอากาศ; พลังหมดแล้วฝืน → ความล้าเพิ่ม */
export function spendForTool(v: Vitals, tool: ToolId | 'sow', weatherMultiplier = 1): Spend {
  const cost = (tool === 'sow' ? ENERGY.sowCost : ENERGY.toolCost[tool]) * weatherMultiplier
  if (v.energy >= cost) return { vitals: { ...v, energy: v.energy - cost }, collapsed: false, strained: false }
  return addFatigue({ ...v, energy: 0 }, ENERGY.exhaustedFatigue, true)
}

/** งานที่ไม่ใช่เครื่องมือในมือ (รีดนม ตัดขน แปรง): ใช้พลังตามจำนวน พลังหมดแล้วล้าแทน */
export function addEffort(v: Vitals, cost: number): Spend {
  if (v.energy >= cost) return { vitals: { ...v, energy: v.energy - cost }, collapsed: false, strained: false }
  return addFatigue({ ...v, energy: 0 }, ENERGY.exhaustedFatigue, true)
}

export function addFatigue(v: Vitals, amount: number, strained = false): Spend {
  const fatigue = Math.min(ENERGY.fatigueMax, v.fatigue + amount)
  return { vitals: { ...v, fatigue }, collapsed: fatigue >= ENERGY.fatigueMax, strained }
}

/** ระดับเตือนความล้า: 0 = ไม่ล้า (ไม่แสดงไอคอน) … 3 = ใกล้หมดสติ */
export const fatigueLevel = (v: Vitals): 0 | 1 | 2 | 3 => ENERGY.fatigueWarn.filter((n) => v.fatigue >= n).length as 0 | 1 | 2 | 3

export type Condition = 'fine' | 'sweat' | 'pant' | 'spent'
/** สัญญาณจากตัวละคร: ปาดเหงื่อ ≤ 50%, หอบ ≤ 25%, ทรุดเข่าเมื่อพลัง 0 */
export function condition(v: Vitals): Condition {
  const r = v.energy / v.energyMax
  return v.energy <= 0 ? 'spent' : r <= ENERGY.pantAt ? 'pant' : r <= ENERGY.sweatAt ? 'sweat' : 'fine'
}

export interface Wake {
  vitals: Vitals
  wakeMinute: number
  fee: number
}

/** นอนเอง: ก่อนตี 2 ตื่น 06:00 เต็ม; หลังตี 2 ตื่นสาย พลังไม่เต็ม */
export function sleep(v: Vitals, bedMinute: number, wakeMinute: number): Wake {
  if (bedMinute < SLEEP.lateBedMinute) return { vitals: { ...v, energy: v.energyMax, fatigue: 0 }, wakeMinute, fee: 0 }
  return {
    vitals: { ...v, energy: Math.round(v.energyMax * SLEEP.lateEnergyRatio), fatigue: Math.round(v.fatigue * SLEEP.lateFatigueKeep) },
    wakeMinute: SLEEP.lateWakeMinute,
    fee: 0,
  }
}

/** หมดสติ: ตื่นที่คลินิก 10:00 วันถัดไป เสียค่ารักษา (ไม่เกินเงินที่มี) */
export function collapse(v: Vitals, money: number): Wake {
  return {
    vitals: { ...v, energy: Math.round(v.energyMax * SLEEP.collapseEnergyRatio), fatigue: 0 },
    wakeMinute: SLEEP.collapseWakeMinute,
    fee: Math.min(money, SLEEP.collapseFee),
  }
}
