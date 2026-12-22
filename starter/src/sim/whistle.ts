// นกหวีด: เรียกหมา (และม้า เมื่อมีม้าแล้ว) ให้วิ่งมาหาผู้เล่น ใช้ได้เฉพาะนอกบ้าน — ฟังก์ชันล้วน ไม่แตะจอ
import type { Ranch } from './animals'

export const WHISTLE = {
  /** กดซ้ำได้อีกหลังเวลานี้ (วินาที) กันเสียงรัว */
  cooldown: 1.5,
  /** หยุดห่างผู้เล่นเท่านี้ (เมตร) */
  stop: { dog: 0.9, horse: 1.6 },
  /** ความเร็ววิ่งมาหา (เมตร/วินาที) */
  speed: { dog: 3.4, horse: 3.8 },
  /** สัตว์ที่ไม่อยู่ในโซนนี้โผล่จากระยะเท่านี้หลังผู้เล่น */
  enterFrom: 7,
  /** ห่างเกินนี้ให้วิ่งตาม ใกล้กว่านี้ยืนรอ (กันขยับกระตุก) */
  slack: 0.5,
} as const

export type Companion = 'dog' | 'horse'

/** มีม้าของเราแล้วหรือยัง (ซื้อหรือรับเลี้ยงแล้ว) */
export const ownsHorse = (r: Ranch): boolean => r.animals.some((a) => a.kind === 'horse')

/** ปุ่มนกหวีดขึ้นเฉพาะนอกบ้าน */
export const whistleShown = (indoor: boolean): boolean => !indoor

/** ใครวิ่งมาเมื่อเป่านกหวีด (ในบ้าน = ไม่มีใคร) */
export function whoComes(indoor: boolean, ranch: Ranch): Companion[] {
  if (indoor) return []
  return ownsHorse(ranch) ? ['dog', 'horse'] : ['dog']
}

/** ข้อความแจ้งหลังเป่า */
export function whistleText(who: Companion[], dog: string, horse: string): string {
  if (!who.length) return 'ในบ้านเป่านกหวีดไม่ได้'
  return who.includes('horse') ? `เป่านกหวีด · ${dog}กับ${horse}วิ่งมาแล้ว` : `เป่านกหวีด · ${dog}วิ่งมาแล้ว`
}

export interface Follower {
  x: number
  z: number
  heading: number
  moving: boolean
}

/** จุดโผล่ของสัตว์ที่ไม่อยู่ในโซน: หลังผู้เล่น เยื้องไปข้างตามลำดับ */
export function enterPoint(px: number, pz: number, heading: number, index: number): Follower {
  const a = heading + Math.PI + (index ? 0.5 : -0.5)
  const x = px + Math.sin(a) * WHISTLE.enterFrom
  const z = pz + Math.cos(a) * WHISTLE.enterFrom
  return { x, z, heading: Math.atan2(px - x, pz - z), moving: true }
}

/** ก้าวต่อหนึ่งเฟรม: วิ่งเข้าหาผู้เล่นจนเหลือระยะ stop แล้วยืนหันหน้ามาหา */
export function followStep(f: Follower, px: number, pz: number, dt: number, who: Companion): Follower {
  const dx = px - f.x
  const dz = pz - f.z
  const d = Math.hypot(dx, dz)
  const stop = WHISTLE.stop[who]
  const heading = d > 1e-4 ? Math.atan2(dx, dz) : f.heading
  // ถึงแล้ว (เผื่อเศษทศนิยม ไม่งั้นค้างอยู่ห่างจุดหยุดนิดเดียวแต่ยังนับว่าวิ่ง)
  if (d <= stop + 1e-3 || (!f.moving && d <= stop + WHISTLE.slack)) return { x: f.x, z: f.z, heading, moving: false }
  const step = Math.min(d - stop, WHISTLE.speed[who] * Math.max(0, dt))
  return { x: f.x + (dx / d) * step, z: f.z + (dz / d) * step, heading, moving: d - step > stop + 1e-3 }
}
