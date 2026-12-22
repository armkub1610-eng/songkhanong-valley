// รูปแบบข้อมูลโซน — ใช้ร่วมกันทั้งโซนทดสอบใน starter/ และโซนจริงใน world/zones/*.mjs
// พิกัดเป็นหน่วยโลกบนระนาบ XZ; −Z คือทิศเหนือ (ไกลจากกล้องตั้งต้น)
import type { AssetOptions } from '../assets/registry'
import type { MineId } from '../data/gather'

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
  /** อาคารที่เดินเข้าได้ (id ใน data/town.ts) — ประตูอยู่ที่ door */
  building?: string
  /** ตำแหน่งหน้าประตู (จุดกดใช้เพื่อเข้าอาคาร) */
  door?: [x: number, z: number]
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

/** ประตูรั้วคอก: เปิดเองเมื่อผู้เล่นเข้าใกล้ ปิดเองเมื่อเดินผ่าน (ไม่กันผู้เล่น) */
export interface ZoneGate {
  key: string
  from: [x: number, z: number]
  to: [x: number, z: number]
}

export interface ZoneMarker {
  key: string
  label: string
  at: [x: number, z: number]
  height?: number
  /** ระยะที่ป้ายเริ่มแสดง (ค่าตั้งต้น 3.2 ตามเกมต้นฉบับ) */
  range?: number
  /** จุดที่กดใช้ได้: sleep = เข้านอน/สมุดบันทึกข้างเตียง, ship = กล่องส่งของ, shop = ร้านค้า */
  /** gate = ประตูน้ำ (ดูสถานะการซ่อม), chest = หีบเครื่องมือ, exit = ประตูออกจากอาคาร, counter = เคาน์เตอร์ในอาคาร */
  action?: 'clue' | 'chop' | 'notice' | 'view' | 'sleep' | 'ship' | 'shop' | 'gate' | 'chest' | 'exit' | 'counter' | 'enter' | 'ranch' | 'cook' | 'storage' | 'fish' | 'soak' | 'tideMine' | 'mineUp' | 'mineDown' | 'tap' | 'radio' | 'mailbox' | 'festival' | 'cellar' | 'barrel'
  /** อาคารที่เข้า (เมื่อ action = 'enter') */
  building?: string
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
  /** แนวของช่องทางออก (x ของ west/east, z ของ north/south) เมื่อไม่ได้อยู่ที่ขอบโซนพอดี */
  line?: number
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
  /** ฉากโซนจริงของฝั่งกราฟิก (กุญแจใน assets.zones) — ตัวสร้างวาดพื้น น้ำ สะพาน และของประกอบเอง */
  scene?: string
  /** ประตูรั้วที่เปิดปิดเอง */
  gates?: ZoneGate[]
  /** สะพานไม้ที่ฝั่งเกมเพิ่มเอง (วาดแผ่นไม้ และตัดเขตน้ำใต้สะพานออกแล้วใน water) */
  /** หน้าตาแบบใหม่: กล้องล็อกมุมเฉียง + sprite (data/look) */
  look?: 'v3'
  /** โซนที่วาดด้วยตัววาด 2D (farm2d/view) — ฉาก 3D สร้างเฉพาะตัวชนกับข้อมูลตำแหน่ง */
  flat?: boolean
  /** จุดเก็บของป่าของฉาก 2D (ลำดับตรงกับ data/gather FORAGE_SPOTS) */
  forage?: [x: number, z: number][]
  /** ผิวน้ำของบ่อน้ำอุ่นที่ตัวละครลงไปแช่ (ฉาก 2D) */
  soakAt?: [x: number, z: number]
  /** ตำแหน่งแถวสัตว์ในคอก (ค่าตั้งต้น data/animals PEN) */
  pen?: { origin: readonly [x: number, z: number]; gap: readonly [x: number, z: number] }
  bridges?: ZoneRect[]
  /** ทางเดินที่เดินเร็วขึ้น สำหรับฉากที่ไม่มี mesh ทางเดินให้อ่าน */
  paths?: ZoneRect[]
  /** ร่องน้ำ/คลองในโซน (เดินลงไม่ได้; ถ้าไม่มี scenery จะตัดพื้นหญ้าเป็นร่อง) */
  water: ZoneRect[]
  /** พื้นที่ห้ามเดิน (มองไม่เห็น ไม่บังกล้อง) */
  blocks?: ZoneRect[]
  /** กล่องแข็งที่บังทั้งผู้เล่นและกล้อง (เช่น ตัวบ้านใน scenery) */
  solids?: ZoneBox[]
  objects: ZoneObject[]
  markers?: ZoneMarker[]
  /** ฉากภายในอาคาร: เวลาในเกมหยุดเดิน */
  indoor?: boolean
  /** id อาคาร (สำหรับฉากภายใน) */
  building?: string
  /** ชั้นเหมือง (หมวด mines ใน registry) */
  mine?: { id: MineId; level: number; seed: number }
  /** ห้องจริงของฉากภายใน (หมวด rooms ใน registry) */
  room?: string
  /** จุดยืนประจำของชาวบ้านในโซนนี้ (id ชาวบ้าน → ตำแหน่ง) — คนที่ไม่มีจุดจะกระจายรอบจุดรวมพล */
  hangouts?: Record<string, [x: number, z: number]>
  /** จุดรวมพลกลางโซน (ลานกลางเมือง ฯลฯ) */
  plaza?: [x: number, z: number]
  /** ยืด/หดวงยืนรอบจุดรวมพลตามแกน x และ z */
  plazaSpread?: [sx: number, sz: number]
  plots: ZonePlot[]
  /** โซนนี้มีไร่ตาราง (data/farm.ts FIELD) */
  field?: boolean
  exits: ZoneExit[]
}
