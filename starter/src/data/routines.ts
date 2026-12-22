// กิจวัตรชาวบ้าน (CAST_AND_TOWN หัวข้อ 3.1) — ข้อมูลล้วน: จุดแวะเพิ่มเติม นัดเจอประจำสัปดาห์ และทางเดินของแต่ละโซน
// ตารางพื้นฐาน (บ้าน ที่ทำงาน ที่พักผ่อน) มาจาก sim/schedule.whereIs; ตารางนี้แทรกจุดแวะทับช่วงเวลาที่กำหนด
import type { ZoneKey } from './town'

/** ท่าทางที่จุดแวะ */
export type Pose = 'stand' | 'work' | 'sit' | 'sweep' | 'fish' | 'chat' | 'feed' | 'shop' | 'eat'

/**
 * จุดแวะ:
 * - `in:<อาคาร>` อยู่ในอาคาร
 * - `door:<อาคาร>` ยืนหน้าประตูอาคาร
 * - `fair:<ชาวบ้าน>` ช่องยืนของคนนั้นในงานเทศกาล (world/fairStand)
 * - `hang:<ชาวบ้าน>` จุดประจำของคนนั้นในโซน (ฉากโซน hangouts)
 */
export type SpotRef = `fair:${string}` | `in:${string}` | `door:${string}` | `hang:${string}`

export interface RoutineStop {
  /** ชั่วโมงเริ่ม–จบ (ทศนิยมได้ เช่น 15.5 = 15:30) */
  from: number
  to: number
  spot: SpotRef
  pose: Pose
  /** วันในสัปดาห์ที่ใช้ (0 = จันทร์) ไม่ระบุ = ทุกวัน */
  days?: number[]
  /** ใช้เฉพาะวันที่อาคารนี้เปิดทำการ (ไม่ระบุ = ทุกวัน) */
  whenOpen?: string
  /** โซนของจุด hang (ไม่ระบุ = โซนบ้านของคนนั้น) */
  zone?: ZoneKey
}

const MON = 0, TUE = 1, WED = 2, THU = 3, FRI = 4, SUN = 6
const WEEKDAYS = [MON, TUE, WED, THU, FRI]

/** จุดแวะเพิ่มของแต่ละคน (ตัวอย่างใน CAST_AND_TOWN 3.1) */
export const ROUTINE_STOPS: Record<string, RoutineStop[]> = {
  // ป้าเพ็ญ: ซื้อของที่แผงป้าละเมียดตอนเช้า แล้วเข้าครัว · บ่ายสามออกมานั่งพักหน้าร้าน 30 นาที
  pen: [
    { from: 6.5, to: 7.5, spot: 'door:market', pose: 'shop', whenOpen: 'market' },
    { from: 15, to: 15.5, spot: 'door:kitchen', pose: 'sit', whenOpen: 'kitchen' },
  ],
  // แสงคนตกปลา: เช้าท่าเรือ → 11:00 กินข้าวร้านป้าเพ็ญ → 13:00 ซ่อมแหหน้าบ้าน → 17:00 ท่าเรือ
  saeng: [
    { from: 11, to: 13, spot: 'in:kitchen', pose: 'eat', whenOpen: 'kitchen' },
    { from: 13, to: 17, spot: 'door:pier', pose: 'work' },
  ],
  // ยายบัวกวาดลานศาลาบัวตอนเช้า
  yaibua: [{ from: 6, to: 7, spot: 'door:lotus', pose: 'sweep' }],
  // บัวผันให้อาหารม้าก่อนเปิดคอก
  bua: [{ from: 7, to: 8.5, spot: 'hang:bua', pose: 'feed' }],
  // นวลกับป่านแวะแช่บ่อน้ำอุ่นตอนค่ำ (data/spring SOAKERS)
  nuan: [{ from: 19, to: 20, spot: 'hang:nuan', pose: 'stand', zone: 'B' }],
  pan: [{ from: 18, to: 20, spot: 'hang:pan', pose: 'stand', zone: 'B' }],
  // เดชให้อาหารไก่ก่อนเปิดเล้า
  phanadet: [{ from: 7, to: 8.5, spot: 'door:coop', pose: 'feed' }],
}

export interface Meetup {
  /** ชาวบ้านที่นัดกัน (ยืนหันหน้าเข้าหากันและมีฟองคุย) */
  with: string[]
  from: number
  to: number
  spot: SpotRef
  days?: number[]
  whenOpen?: string
}

/** นัดเจอประจำสัปดาห์ของคู่เพื่อน/ครอบครัว */
export const MEETUPS: Meetup[] = [
  // ครูแววดาวกับเปี๊ยกทำวัตรเช้าที่ศาลาวัด
  { with: ['waew', 'piak'], from: 6.5, to: 7.5, spot: 'door:temple', days: [SUN] },
  // ช่างโต้งแวะคุยกับบูรณ์ที่อู่วันพุธบ่าย
  { with: ['tong', 'boon'], from: 14, to: 15, spot: 'door:smith', days: [WED] },
  // จูนกับภาคินกินข้าวกลางวันด้วยกัน
  { with: ['june', 'phakin'], from: 12, to: 13, spot: 'in:kitchen', days: WEEKDAYS, whenOpen: 'kitchen' },
]

export const WALK = {
  /** เวลาเดินระหว่างจุดแวะ (นาทีในเกม) — เดินจบตรงเวลาของจุดถัดไป */
  minutes: 20,
  /** เดินข้ามโซน: ครึ่งแรกในโซนต้นทาง ครึ่งหลังในโซนปลายทาง */
  crossZoneMinutes: 40,
  /** ก้าวออกจากประตูมายืนหน้าอาคารเดียวกัน */
  doorMinutes: 3,
  /** ยืนห่างกันอย่างน้อย (เมตร) */
  gap: 1.5,
  /** จุดเดียวกันยืนได้ไม่เกิน */
  perSpot: 3,
  /** ลานกลางพร้อมกันไม่เกิน (ยกเว้นวันเทศกาล) */
  plaza: 4,
} as const

/** แนวถนนหลักของแต่ละโซน (z ของถนนแนวนอน) — คนเดินลงถนนก่อนแล้วเดินตามถนน ไม่ตัดผ่านอาคาร */
export const WALK_LANES: Record<ZoneKey, number[]> = {
  A: [1],
  B: [4],
  C: [2.4],
  D: [-5.5, 16],
  E: [-2, 9.6],
  F: [3.4],
  G: [2, 15.6],
  H: [15],
}
