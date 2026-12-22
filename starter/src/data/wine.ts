// องุ่นและไวน์ (คำสั่งเจ้าของเกม 22 ธ.ค. 2026): ถังโอ๊กหน้าห้องบ่ม องุ่น 5 = 1 ขวดใน 7 วัน ขวดที่เก็บในห้องบ่มแก่ขึ้นตามวัน
import { CALENDAR } from './calendar'

export const WINE = {
  grapes: 5,
  days: 7,
  /** จำนวนถังหน้าห้องบ่ม (ตั้งเอง) */
  barrels: 3,
} as const
export interface WineGrade {
  id: string
  name: string
  sell: number
  /** บ่มในห้องอย่างน้อยกี่วัน */
  from: number
}
const SEASON = CALENDAR.daysPerSeason
export const WINE_GRADES: WineGrade[] = [
  { id: 'wine', name: 'ไวน์องุ่น', sell: 900, from: 0 },
  { id: 'wine-aged', name: 'ไวน์บ่ม 1 ฤดู', sell: 1400, from: SEASON },
  { id: 'wine-vintage', name: 'ไวน์บ่ม 1 ปี', sell: 2200, from: SEASON * 4 },
]
/** เด็กในหมู่บ้าน: ห้ามให้ไวน์ */
export const CHILDREN: readonly string[] = ['nueng']
