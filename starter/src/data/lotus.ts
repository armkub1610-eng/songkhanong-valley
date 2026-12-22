// ภูตบัว 7 ตน ศาลาบัว เต่าเฒ่า และเมล็ดคูนทอง (HARVEST_PLAN 12.1–12.2) — ตัวเลข ของโปรด วันเกิด "ตั้งเอง"
import type { Season } from './calendar'

export type SpiritTask = 'water' | 'harvest' | 'animals'
export const TASK_NAME: Record<SpiritTask, string> = { water: 'รดน้ำ', harvest: 'เก็บผล', animals: 'ดูแลสัตว์' }
export interface SpiritDef {
  /** id ตรงกับชิ้นงานหมวด animals ใน registry */
  id: string
  name: string
  birthday: { season: Season; day: number }
  loved: string[]
  /** งานที่ถนัด: ทำได้มากกว่าปกติ */
  good: SpiritTask
}
const s = (id: string, name: string, season: Season, day: number, loved: string, good: SpiritTask): SpiritDef => ({ id, name, birthday: { season, day }, loved: loved.split(' '), good })
export const SPIRITS: SpiritDef[] = [
  s('rain', 'ดิว', 'summer', 3, 'cucumber watermelon', 'water'),
  s('leaf', 'ใบอ่อน', 'spring', 11, 'morningglory cabbage', 'harvest'),
  s('stem', 'สายบัว', 'autumn', 16, 'lemongrass spinach', 'water'),
  s('pod', 'ฝักบัว', 'summer', 27, 'corn egg', 'animals'),
  s('pollen', 'เกสร', 'spring', 26, 'marigold honey', 'harvest'),
  s('mist', 'หมอกเช้า', 'winter', 7, 'mushroom milk', 'animals'),
  s('root', 'รากแก้ว', 'autumn', 28, 'yam carrot', 'water'),
]
export const SPIRIT_RULES = {
  max: 100,
  loved: 8,
  /** ของที่ปลูก เก็บ หรือทำเอง */
  liked: 3,
  other: 1,
  hated: -5,
  birthday: 3,
  /** สนิทเท่านี้จึงยอมมาช่วยงาน */
  hireAt: 30,
  atOnce: 3,
  days: [1, 3, 7],
  /** งานต่อตนต่อวัน: พื้นฐาน + ฝีมือ × เพิ่ม (งานถนัด ×1.5) */
  cells: 18,
  cellsPerSkill: 4,
  animals: 4,
  animalsPerSkill: 1,
  skillMax: 10,
} as const

/** ถวายของที่ศาลาบัว วันละครั้ง ผลตามชนิดของที่ถวาย */
export const OFFERING = { energy: 30, fatigue: 25, spirits: 2, seedAt: 5, turtleItem: 'morningglory', turtleDays: 10 } as const

/** เมล็ดคูนทอง 10 + สีคราม 1 */
export const GOLDEN_SEEDS = [
  { id: 'farm', name: 'ไถเจอในสวนตัวเอง' },
  { id: 'yard', name: 'ขุดเจอในเหมืองท้ายอู่' },
  { id: 'offering', name: 'ถวายผลผลิตครบ 5 ครั้งที่ศาลาริมบึง' },
  { id: 'opening', name: 'ชนะว่ายข้ามคลอง' },
  { id: 'cavemouth', name: 'ซ่อนอยู่หลังปากเหมืองน้ำลด' },
  { id: 'tide', name: 'ขุดเจอในเหมืองน้ำลด' },
  { id: 'radio', name: 'สั่งทางวิทยุ' },
  { id: 'mouth', name: 'ตกได้ที่ปากคลอง' },
  { id: 'flowers', name: 'ปลูกดอกไม้ 80 ต้นให้เกรซมาเก็บ' },
  { id: 'coins', name: 'แลกเหรียญงานแข่งเรือ' },
  { id: 'indigo', name: 'จากเต่าเฒ่า (สีคราม)' },
] as const
export type GoldenSeed = (typeof GOLDEN_SEEDS)[number]['id']
/** โอกาสเจอต่อครั้ง และชั้นเหมืองที่เริ่มเจอ */
export const SEED_LUCK = { farm: 1 / 120, yard: 1 / 60, tide: 1 / 60, mouth: 1 / 25, mineFrom: 10 } as const
export const SEED_COST = { radio: 5000, coins: 1000, flowers: 80 } as const
