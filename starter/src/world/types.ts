// รูปแบบข้อมูลโซน — ใช้ร่วมกันทั้งโซนทดสอบใน starter/ และโซนจริงใน world/zones/*.mjs
// พิกัดเป็นเมตร พื้นอยู่บน XZ จุดกำเนิดกลางโซน +Z คือทิศใต้ (เข้าหากล้องตั้งต้น)
import type { AssetOptions } from '../assets/registry'

export type Edge = 'north' | 'south' | 'east' | 'west'

export interface ZoneObject {
  /** กุญแจอ้างอิงในโซน (ไม่ซ้ำ) ใช้กับ interaction/ป้าย */
  key: string
  category: string
  id: string
  options?: AssetOptions
  at: [x: number, z: number]
  /** หมุนรอบแกน Y เป็นองศา */
  rot?: number
  /** true = มี collider กันเดินทะลุและกันกล้องทะลุ (ขนาดจาก userData.size) */
  solid?: boolean
  /** ป้ายชื่อไทยที่ลอยเหนือวัตถุ */
  label?: string
}

export interface ZoneRect {
  at: [x: number, z: number] // จุดกึ่งกลาง
  size: [w: number, d: number]
}

export interface ZonePlot {
  id: string
  at: [x: number, z: number]
  crop?: string
  stage?: number
}

export interface ZoneExit {
  to: string
  edge: Edge
  /** ช่วงตามแนวขอบ (เมตร) ที่เดินออกได้ */
  span: [from: number, to: number]
}

/** กล่องกันชนที่กำหนดเอง: solid = กันผู้เล่นและกล้อง, block = กันผู้เล่นอย่างเดียว (น้ำ ขอบโซน) */
export interface ZoneCollider {
  at: [x: number, z: number]
  size: [w: number, d: number]
  height?: number
  rot?: number
  kind: 'solid' | 'block'
}

/** ป้ายลอยที่ไม่ผูกกับวัตถุ (จุดขาย ประตูน้ำ ทางออก) */
export interface ZoneSign {
  key: string
  text: string
  at: [x: number, z: number]
  height?: number
}

export interface ZoneData {
  id: string
  name: string
  size: [w: number, d: number]
  spawn: { at: [x: number, z: number]; facing?: number }
  /** ชื่อฉากนิ่งที่วาดไว้ทั้งผืน (เช่น 'garden') — เมื่อกำหนด จะไม่สร้างพื้นหญ้าอัตโนมัติ และใช้ colliders แทน */
  backdrop?: string
  colliders?: ZoneCollider[]
  signs?: ZoneSign[]
  /** ร่องน้ำ/คลองในโซน (เดินลงไม่ได้) */
  water: ZoneRect[]
  objects: ZoneObject[]
  plots: ZonePlot[]
  exits: ZoneExit[]
}
