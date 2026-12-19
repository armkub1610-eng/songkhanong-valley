// เทศกาล 20 งานต่อปี (HARVEST_PLAN 11) — id ตรงกับ docs/content/festivals.json
import type { Season } from './calendar'

export interface FestivalDef {
  id: string
  season: Season
  day: number
  name: string
}

export const FESTIVALS: FestivalDef[] = [
  { id: 'newyear', season: 'spring', day: 1, name: 'เช้าปีใหม่ริมคลอง' },
  { id: 'tea', season: 'spring', day: 7, name: 'งานน้ำชาใต้ใบบัว' },
  { id: 'flowers', season: 'spring', day: 9, name: 'เทศกาลดอกไม้' },
  { id: 'sweets', season: 'spring', day: 15, name: 'วันขนมแทนใจ' },
  { id: 'rowing', season: 'spring', day: 19, name: 'แข่งเรือพายชิงธง (รอบต้นปี)' },
  { id: 'feast', season: 'spring', day: 23, name: 'ประชันสำรับ' },
  { id: 'opening', season: 'summer', day: 1, name: 'วันเปิดคลอง' },
  { id: 'hen', season: 'summer', day: 8, name: 'ประกวดไก่งาม' },
  { id: 'mud', season: 'summer', day: 13, name: 'ศึกปาโคลน' },
  { id: 'cow', season: 'summer', day: 20, name: 'ประกวดโคนม' },
  { id: 'fireworks', season: 'summer', day: 24, name: 'คืนดอกไม้ไฟ' },
  { id: 'bells', season: 'autumn', day: 4, name: 'คืนเสียงระฆัง' },
  { id: 'harvest', season: 'autumn', day: 10, name: 'งานเก็บเกี่ยว แกงหม้อรวม' },
  { id: 'moon', season: 'autumn', day: 13, name: 'คืนชมจันทร์' },
  { id: 'regatta', season: 'autumn', day: 19, name: 'แข่งเรือพายชิงธง (รอบปลายปี)' },
  { id: 'sheep', season: 'autumn', day: 22, name: 'ประกวดแกะขนฟู' },
  { id: 'dog', season: 'winter', day: 10, name: 'วันหมาสวน' },
  { id: 'thanks', season: 'winter', day: 14, name: 'วันขอบคุณ' },
  { id: 'stars', season: 'winter', day: 24, name: 'คืนโคมดาว' },
  { id: 'farewell', season: 'winter', day: 30, name: 'ส่งท้ายปี' },
]
