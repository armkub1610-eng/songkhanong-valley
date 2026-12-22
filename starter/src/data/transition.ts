// จังหวะเปลี่ยนโซนและเข้าออกอาคาร (HARVEST_PLAN "บัวรดน้ำ การเปลี่ยนโซน และการเข้าบ้าน" 2–4) — วินาที
import type { BuildingKind, ZoneKey } from './town'

export const TRANSITION = {
  /** เดินต่อเข้าขอบ → วงหุบ → โหลด → วงขยาย (เดินต่อพร้อมกัน) รวม ≤ 1.2 */
  walkOut: 0.3,
  close: 0.35,
  /** ค้างจอปิดหลังโหลด 1–2 เฟรม ให้ฉากใหม่วาดเสร็จก่อน */
  settle: 0.05,
  open: 0.35,
  /** ประตู: หันเข้า → บานเปิด → ก้าว 2 ก้าว → จางดำ → ภายใน บานปิดตามหลัง */
  turn: 0.1,
  doorOpen: 0.25,
  step: 0.35,
  dark: 0.2,
  doorClose: 0.2,
  /** ประตูล็อก: ลูกบิดสั่น 2 ครั้ง */
  rattle: 0.4,
  /** โหมดลดการเคลื่อนไหว: จางธรรมดา */
  plain: 0.2,
  /** ป้ายชื่อโซนค้างบนจอ */
  bannerHold: 1.5,
} as const

export const REFILL_SECONDS = 0.6

/** เดินชนประตู: อยู่ใกล้จุดหน้าประตู หันเข้า และเดินไม่ไปต่อ นานเท่านี้ */
export const BUMP = { range: 1.5, facing: 0.7, slowed: 0.35, seconds: 0.12 } as const

export const ZONE_BANNER: Record<ZoneKey, string> = { A: 'สวนของเรา', B: 'ธารน้ำพุร้อน', C: 'ทุ่งโคลเวอร์', D: 'ตัวเมืองฮันนี่ฮิลล์', E: 'หาดเปลือกหอย', F: 'ลานเทศกาล', G: 'ป่าเมเปิล', H: 'ยอดเนินเมเปิล' }

/** ชนิดบานประตู: ร้าน = กระจก + กระดิ่ง, ที่สาธารณะ = บานเลื่อน, บ้าน = ไม้ */
export type DoorKind = 'wood' | 'slide' | 'glass'
export const DOOR_KIND: Record<BuildingKind, DoorKind> = { shop: 'glass', public: 'slide', home: 'wood' }
