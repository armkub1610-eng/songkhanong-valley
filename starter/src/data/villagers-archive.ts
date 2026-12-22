// คลังชาวบ้านเดิม 17 คนที่ไม่วางในแผนที่รุ่นนี้ (CAST_AND_TOWN หัวข้อ 3) — ข้อมูลและบทพูดไม่หาย ใช้เฉพาะฉากเนื้อเรื่องที่ต้องการ
import { ARCHIVED_NAMES } from './town'
import { VILLAGERS as ORIGINAL, type Villager } from './villagers'

export const ARCHIVED_VILLAGERS: Villager[] = ORIGINAL.filter((v) => (ARCHIVED_NAMES as readonly string[]).includes(v.legacyName))
