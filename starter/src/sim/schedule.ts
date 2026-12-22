// ตารางประจำวันของชาวบ้าน (CAST_AND_TOWN หัวข้อ 3): 3–4 จุดต่อวัน = บ้าน / ที่ทำงาน / ที่พักผ่อน
// ตามวันในสัปดาห์และอากาศ: วันฝนอยู่ในอาคาร, วันหยุดร้านออกไปที่ประจำของตัวเอง, ค่ำกลับบ้าน
import { WEEKDAY_FULL } from '../data/calendar'
import { FESTIVAL_RULE } from '../data/festivalRules'
import { BUILDING, ROUTINE, VILLAGER, ZONES, type BuildingDef, type VillagerDef, type ZoneKey } from '../data/town'
import type { Weather } from '../data/weather'
import { dateOf, festivalClosed } from './clock'
import { festivalOn } from './romance'
import { presentInside, presentOutside } from './routine'
import { isStormy, isWet } from './weather'

export type Activity = 'home' | 'work' | 'leisure' | 'away'

export interface Whereabouts {
  /** กำลังอยู่ในงานเทศกาล */
  fair?: boolean
  activity: Activity
  zone: ZoneKey
  /** อาคารที่อยู่ข้างใน (null = อยู่กลางแจ้ง) */
  inside: string | null
  /** คำอธิบายสถานที่ (สำหรับแผนที่/สมุดชาวบ้าน) */
  place: string
}

/** อาคารเปิดให้เข้าไหม ณ เวลานี้ (ร้าน/ที่สาธารณะตามเวลาเปิด; วันเทศกาลร้านปิด) */
export function buildingOpen(b: BuildingDef, dayIndex: number, minute: number): boolean {
  const d = dateOf(dayIndex)
  if (b.onlySeason && d.season !== b.onlySeason) return false
  if (b.open === undefined || b.close === undefined) return true
  if (b.closedDays.includes(d.weekday)) return false
  if (b.kind === 'shop' && festivalClosed(dayIndex)) return false
  return minute >= b.open * 60 && minute < b.close * 60
}

/** วันนี้เป็นวันทำงานของอาคารนี้ไหม (ไม่ดูเวลา) */
function workDay(b: BuildingDef, dayIndex: number): boolean {
  const d = dateOf(dayIndex)
  if (b.onlySeason && d.season !== b.onlySeason) return false
  return !b.closedDays.includes(d.weekday) && !(b.kind === 'shop' && festivalClosed(dayIndex))
}

/** คนนี้ไปงานเทศกาลของวันนี้ไหม: ทุกคนที่อยู่เมืองฤดูนี้ ยกเว้นคนที่ร้านเปิดทับเวลางาน (วันแรกของเกมร้านไม่ปิด) */
export function attends(v: VillagerDef, dayIndex: number): boolean {
  const f = festivalOn(dayIndex)
  if (!f) return false
  const home = BUILDING[v.home]
  if (home.onlySeason && dateOf(dayIndex).season !== home.onlySeason) return false
  const [from, to] = FESTIVAL_RULE[f.id].hours
  return !(home.kind === 'shop' && workDay(home, dayIndex) && (home.open ?? 0) < to && (home.close ?? 24) > from)
}

export function whereIs(v: VillagerDef, dayIndex: number, minute: number, weather: Weather): Whereabouts {
  const home = BUILDING[v.home]
  const hour = (minute % 1440) / 60
  const atHome: Whereabouts = { activity: 'home', zone: home.zone, inside: home.id, place: home.name }
  // ร้านที่เปิดเฉพาะฤดู: นอกฤดูเจ้าของไม่อยู่เมือง
  if (home.onlySeason && dateOf(dayIndex).season !== home.onlySeason) return { activity: 'away', zone: home.zone, inside: null, place: 'ไม่อยู่ในเมืองฤดูนี้' }
  // วันเทศกาล: อยู่ที่งานตลอดเวลางาน (อากาศวันงานเป็นแดดเสมอ)
  const f = isStormy(weather) || isWet(weather) || !attends(v, dayIndex) ? null : FESTIVAL_RULE[festivalOn(dayIndex)!.id]
  if (f && hour >= f.hours[0] && hour < f.hours[1] && minute < 1440) return { activity: 'leisure', zone: f.zone, inside: null, place: ZONES[f.zone].name, fair: true }
  // กลางคืนและพายุ: อยู่บ้าน
  if (minute >= 1440 || hour < ROUTINE.wake || hour >= ROUTINE.homeBy || isStormy(weather)) return atHome
  const from = v.hours?.[0] ?? home.open ?? ROUTINE.workFrom
  const to = v.hours?.[1] ?? home.close ?? ROUTINE.workTo
  if (workDay(home, dayIndex) && hour >= from && hour < to)
    return { activity: 'work', zone: home.zone, inside: v.worksOutside ? null : home.id, place: home.name }
  // นอกเวลางาน/วันหยุด: วันฝนอยู่ในอาคาร ไม่งั้นไปที่ประจำ
  if (isWet(weather)) return atHome
  // ก่อนเวลางานของวันทำงาน: เตรียมตัวอยู่บ้าน
  if (workDay(home, dayIndex) && hour < from) return atHome
  return { activity: 'leisure', zone: v.leisure.zone, inside: null, place: v.leisure.place }
}

/** ชาวบ้านที่อยู่กลางแจ้งในโซนนี้ตอนนี้ */
export function villagersOutside(zone: ZoneKey, dayIndex: number, minute: number, weather: Weather): VillagerDef[] {
  return presentOutside(zone, dayIndex, minute, weather) // กิจวัตรเต็ม: รวมจุดแวะ นัดเจอ และคนที่กำลังเดินผ่าน
}

/** ชาวบ้านที่อยู่ในอาคารนี้ตอนนี้ */
export function villagersInside(buildingId: string, dayIndex: number, minute: number, weather: Weather): VillagerDef[] {
  return presentInside(buildingId, dayIndex, minute, weather)
}

export type EntryCheck = { ok: true } | { ok: false; reason: string }

/** กติกาเข้าอาคาร: ร้าน/ที่สาธารณะตามเวลาเปิด (ป้ายบอกเวลา), บ้านคน 08–20 ถ้าเจ้าของอยู่ */
export function canEnter(b: BuildingDef, dayIndex: number, minute: number, weather: Weather): EntryCheck {
  const hour = (minute % 1440) / 60
  if (b.always) return { ok: true }
  if (b.kind === 'home') {
    const owner = VILLAGER[b.residents[0]]
    const w = owner && whereIs(owner, dayIndex, minute, weather)
    // เจ้าของอยู่ในบ้าน หรือทำงานกลางแจ้งอยู่หน้าบ้านตัวเอง
    const ownerHome = !!w && (w.inside === b.id || (w.activity === 'work' && w.zone === b.zone))
    if (hour < ROUTINE.visitFrom || hour >= ROUTINE.visitTo) return { ok: false, reason: `${b.name} · มาเยี่ยมได้ 08:00–20:00` }
    if (!ownerHome) return { ok: false, reason: `${owner?.name ?? 'เจ้าของบ้าน'}ไม่อยู่บ้าน` }
    return { ok: true }
  }
  if (!buildingOpen(b, dayIndex, minute)) return { ok: false, reason: closedReason(b, dayIndex, minute) }
  return { ok: true }
}

/** ทำไมเข้าไม่ได้ตอนนี้: วันเทศกาล/วันหยุดบอกตรง ๆ และบอกว่าเปิดอีกทีเมื่อไร นอกเวลาบอกป้ายเวลาเปิด */
export function closedReason(b: BuildingDef, dayIndex: number, minute: number): string {
  const d = dateOf(dayIndex)
  if (b.open === undefined || b.close === undefined || (b.onlySeason && d.season !== b.onlySeason)) return buildingSign(b)
  const at = (h: number) => `${String(h).padStart(2, '0')}:00`
  const why = b.kind === 'shop' && festivalClosed(dayIndex) ? 'เพราะมีเทศกาล' : b.closedDays.includes(d.weekday) ? 'เป็นวันหยุดร้าน' : ''
  if (!why && minute < b.close * 60) return buildingSign(b)
  for (let n = 1; n <= 7; n++) {
    if (!buildingOpen(b, dayIndex + n, b.open * 60)) continue
    const when = n === 1 ? 'พรุ่งนี้' : `วัน${WEEKDAY_FULL[dateOf(dayIndex + n).weekday]}`
    return `${b.name} ${why ? `วันนี้ปิด ${why}` : 'ปิดแล้ว'} · เปิด${when} ${at(b.open)}`
  }
  return buildingSign(b)
}

const DAY = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา']
/** ข้อความป้ายหน้าประตู: เวลาเปิดและวันหยุด */
export function buildingSign(b: BuildingDef): string {
  const pad = (h: number) => `${String(h).padStart(2, '0')}:00`
  // บ้านคนไม่ได้เปิดตลอด: บอกเวลาเยี่ยมให้ตรงกับ canEnter
  if (b.kind === 'home' && !b.always) return `${b.name} · เยี่ยมได้ ${pad(ROUTINE.visitFrom)}–${pad(ROUTINE.visitTo)} เมื่อเจ้าของอยู่`
  if (b.open === undefined || b.close === undefined) return `${b.name} · เปิดตลอด`
  const closed = b.closedDays.length ? ` · หยุด ${b.closedDays.map((d) => DAY[d]).join(', ')}` : ''
  const season = b.onlySeason ? ' · เฉพาะฤดูร้อน' : ''
  return `${b.name} เปิด ${pad(b.open)}–${pad(b.close)}${closed}${season}`
}
