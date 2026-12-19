// ชาวบ้านและบทพูดบรรทัดแรก — ข้อมูลย้ายจากเกมต้นฉบับด้วย scripts/extract-data.mjs (generated/places.json)
// ตาราง 33 คนตาม docs/CAST_AND_TOWN.md (ตารางเวลา ของขวัญ บทพูดเต็ม) จะต่อยอดจากไฟล์นี้ในเฟส 5 และ 9
import places from './generated/places.json'

export interface Villager {
  id: number
  name: string
  role: string
  /** บทพูดบรรทัดแรกของต้นฉบับ */
  line: string
  place: string
}

export const VILLAGERS: Villager[] = places.flatMap((p) =>
  p.people.map((v) => ({ id: v.id, name: v.name, role: v.role, line: v.line, place: p.name })),
)

const byName = new Map(VILLAGERS.map((v) => [v.name, v]))

export function villagerByName(name: string): Villager | undefined {
  return byName.get(name)
}
