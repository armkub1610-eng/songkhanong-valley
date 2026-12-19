// รูปแบบข้อมูลโซน — ใช้ร่วมกันทั้งโซนทดสอบใน starter/ และโซนจริงใน world/zones/*.mjs
// พิกัดเป็นหน่วยโลกบนระนาบ XZ; −Z คือทิศเหนือ (ไกลจากกล้องตั้งต้น)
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
  /** ให้หันหน้าตามผู้เล่น (ชาวบ้าน/สัตว์ที่ยืนอยู่กับที่) */
  facePlayer?: boolean
}

export interface ZoneRect {
  at: [x: number, z: number] // จุดกึ่งกลาง
  size: [w: number, d: number]
}

export interface ZoneBox {
  at: [x: number, y: number, z: number] // จุดกึ่งกลาง
  half: [x: number, y: number, z: number]
  rot?: number
}

export interface ZoneMarker {
  key: string
  label: string
  at: [x: number, z: number]
  height?: number
  /** ระยะที่ป้ายเริ่มแสดง (ค่าตั้งต้น 3.2 ตามเกมต้นฉบับ) */
  range?: number
  /** จุดที่กดใช้ได้: sleep = เข้านอน/สมุดบันทึกข้างเตียง, ship = กล่องส่งของ, shop = ร้านค้า */
  /** gate = ประตูน้ำ (เปิด/ปิด), chest = หีบเครื่องมือ */
  action?: 'sleep' | 'ship' | 'shop' | 'gate' | 'chest'
}

export interface ZonePlot {
  id: string
  at: [x: number, z: number]
  crop?: string
  stage?: number
  tilled?: boolean
  wet?: boolean
  /** เศษซากที่ต้องเก็บก่อนไถ */
  debris?: 'weed' | 'stone' | 'twig'
}

export interface ZoneExit {
  to: string
  edge: Edge
  /** ช่วงตามแนวขอบที่เดินออกได้ */
  span: [from: number, to: number]
}

export interface ZoneData {
  id: string
  name: string
  /** ขอบเขตที่เดินได้ (สี่เหลี่ยมรอบจุด center) */
  size: [w: number, d: number]
  center?: [x: number, z: number]
  spawn: { at: [x: number, z: number]; facing?: number }
  /** ฉากประกอบสำเร็จรูป (id ของตัวสร้างใน render/scenery.ts) — ถ้ากำหนด ตัวสร้างจะวาดพื้นและน้ำเอง */
  scenery?: string
  /** ร่องน้ำ/คลองในโซน (เดินลงไม่ได้; ถ้าไม่มี scenery จะตัดพื้นหญ้าเป็นร่อง) */
  water: ZoneRect[]
  /** พื้นที่ห้ามเดิน (มองไม่เห็น ไม่บังกล้อง) */
  blocks?: ZoneRect[]
  /** กล่องแข็งที่บังทั้งผู้เล่นและกล้อง (เช่น ตัวบ้านใน scenery) */
  solids?: ZoneBox[]
  objects: ZoneObject[]
  markers?: ZoneMarker[]
  plots: ZonePlot[]
  exits: ZoneExit[]
}
