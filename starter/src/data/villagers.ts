// ชาวบ้านและบทพูดบรรทัดแรก — ข้อมูลย้ายจากเกมต้นฉบับด้วย scripts/extract-data.mjs (generated/places.json)
// ตาราง 33 คนตาม docs/CAST_AND_TOWN.md (ตารางเวลา ของขวัญ บทพูดเต็ม) จะต่อยอดจากไฟล์นี้ในเฟส 5 และ 9
import places from './generated/places.json'
import { v4Name } from './names'

export interface Villager {
  id: number
  /** ชื่อแสดงรุ่น Honey Hill */
  name: string
  /** ชื่อในเกมต้นฉบับ (กุญแจค้นใน generated/places.json) */
  legacyName: string
  role: string
  /** บทพูดบรรทัดแรกของต้นฉบับ */
  line: string
  place: string
}

export const VILLAGERS: Villager[] = places.flatMap((p) =>
  p.people.map((v) => ({ id: v.id, name: v4Name(v.name), legacyName: v.name, role: v.role, line: v.line, place: p.name })),
)

// ค้นได้ทั้งชื่อใหม่และชื่อเดิม (ป้ายในโซน 3D เดิมและเซฟเก่ายังใช้ชื่อเดิม)
const byName = new Map(VILLAGERS.flatMap((v) => [[v.legacyName, v], [v.name, v]] as const))

export function villagerByName(name: string): Villager | undefined {
  return byName.get(name)
}
