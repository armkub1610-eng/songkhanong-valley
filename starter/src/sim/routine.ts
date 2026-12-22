// กิจวัตรชาวบ้านทั้งวัน (CAST_AND_TOWN 3.1) — ฟังก์ชันล้วน
// แผนของวัน = ช่วงเวลาต่อกันของ "อยู่ที่ไหน ท่าไหน" สร้างจาก whereIs (บ้าน/งาน/พักผ่อน) แล้วแทรกจุดแวะและนัดเจอจาก data/routines
// ระหว่างช่วงที่ที่อยู่เปลี่ยน ชาวบ้านเดินจริง WALK.minutes นาทีก่อนถึงเวลาของจุดถัดไป (ไม่วาร์ป)
import { MEETUPS, ROUTINE_STOPS, WALK, type Pose, type SpotRef } from '../data/routines'
import { BUILDING, ROUTINE, VILLAGER, VILLAGERS, ZONES, type VillagerDef, type ZoneKey } from '../data/town'
import type { Weather } from '../data/weather'
import { dateOf } from './clock'
import { buildingOpen, whereIs, type Activity } from './schedule'
import { isStormy, isWet } from './weather'

export interface Segment {
  /** นาทีของวัน [from, to) */
  from: number
  to: number
  activity: Activity
  zone: ZoneKey
  /** อาคารที่อยู่ข้างใน (null = กลางแจ้ง) */
  inside: string | null
  spot: SpotRef
  pose: Pose
  /** คนที่นัดเจอ (ยืนหันหน้าเข้าหากัน) */
  partners?: string[]
}

/** ความละเอียดของการสุ่มตารางพื้นฐาน (นาที) */
const STEP = 15

const spotZone = (spot: SpotRef, fallback: ZoneKey): ZoneKey => {
  const [kind, id] = spot.split(':') as [string, string]
  if (kind === 'hang') return VILLAGER[id] ? BUILDING[VILLAGER[id].home].zone : fallback
  return BUILDING[id]?.zone ?? fallback
}

const sameSpot = (a: Segment, b: Segment) => a.spot === b.spot && a.zone === b.zone && a.pose === b.pose && a.activity === b.activity

const isFair = (s: Segment) => s.spot.startsWith('fair:')

const cache = new Map<string, Segment[]>()

/** แผนทั้งวันของชาวบ้านหนึ่งคน (เรียงตามเวลา ไม่ทับกัน ครอบคลุม 0–1440 ยกเว้นวันที่ไม่อยู่เมือง) — จำผลไว้ต่อคน/วัน/อากาศ */
export function dayPlan(v: VillagerDef, dayIndex: number, weather: Weather): Segment[] {
  const key = `${v.id}|${dayIndex}|${weather}`
  const hit = cache.get(key)
  if (hit) return hit
  if (cache.size > 4000) cache.clear()
  const plan = buildPlan(v, dayIndex, weather)
  cache.set(key, plan)
  return plan
}

function buildPlan(v: VillagerDef, dayIndex: number, weather: Weather): Segment[] {
  const base: Segment[] = []
  for (let m = 0; m < 1440; m += STEP) {
    const w = whereIs(v, dayIndex, m, weather)
    if (w.activity === 'away') continue
    const seg: Segment = {
      from: m,
      to: m + STEP,
      activity: w.activity,
      zone: w.zone,
      inside: w.inside,
      spot: w.inside ? `in:${w.inside}` : w.fair ? `fair:${v.id}` : `hang:${v.id}`,
      pose: w.activity === 'work' ? 'work' : 'stand',
    }
    const last = base[base.length - 1]
    if (last && last.to === seg.from && sameSpot(last, seg)) last.to = seg.to
    else base.push(seg)
  }
  if (!base.length || isStormy(weather)) return base
  const d = dateOf(dayIndex)
  const wet = isWet(weather)
  const extras: Segment[] = []
  const add = (from: number, to: number, spot: SpotRef, pose: Pose, days?: number[], whenOpen?: string, partners?: string[], zone?: ZoneKey) => {
    if (days && !days.includes(d.weekday)) return
    const fromMin = Math.round(from * 60)
    if (whenOpen && !buildingOpen(BUILDING[whenOpen], dayIndex, Math.max(fromMin, (BUILDING[whenOpen].open ?? 0) * 60))) return
    const inside = spot.startsWith('in:') ? spot.slice(3) : null
    if (wet && !inside) return // ฝนตก: ไม่ออกไปจุดกลางแจ้ง
    const home = BUILDING[v.home]
    extras.push({ from: fromMin, to: Math.round(to * 60), activity: 'leisure', zone: zone ?? spotZone(spot, home.zone), inside, spot, pose, partners })
  }
  for (const s of ROUTINE_STOPS[v.id] ?? []) add(s.from, s.to, s.spot, s.pose, s.days, s.whenOpen, undefined, s.zone)
  for (const m of MEETUPS) if (m.with.includes(v.id)) add(m.from, m.to, m.spot, 'chat', m.days, m.whenOpen, m.with.filter((x) => x !== v.id))
  // งานเทศกาล: อยู่จนงานเลิกแล้วค่อยเดินกลับ (รวมเวลาเดินไว้หลังงาน) จุดแวะอื่นไม่ดึงคนออกจากงาน
  for (const [i, s] of base.entries()) if (isFair(s) && base[i + 1]) base[i + 1].from = s.to += WALK.crossZoneMinutes
  const fair = base.find(isFair)
  let plan = base
  for (const e of extras) {
    if (fair && e.from < fair.to && e.to > fair.from) continue
    // แทรกเฉพาะช่วงที่คนนั้นตื่นอยู่และไม่ได้อยู่บ้านตอนกลางคืน
    const covered = plan.filter((s) => s.from < e.to && s.to > e.from)
    if (!covered.length || e.from < ROUTINE.wake * 60 || e.to > ROUTINE.homeBy * 60) continue
    e.activity = covered.find((s) => s.activity === 'work') ? 'work' : 'leisure'
    plan = plan.flatMap((s): Segment[] => {
      if (s.to <= e.from || s.from >= e.to) return [s]
      const out: Segment[] = []
      if (s.from < e.from) out.push({ ...s, to: e.from })
      if (s.to > e.to) out.push({ ...s, from: e.to })
      return out
    })
    plan.push(e)
    plan.sort((a, b) => a.from - b.from)
  }
  // เลิกงานแล้วไปโซนอื่น: ออกเดินตอนร้านปิดพอดี ไม่ทิ้งร้านก่อนเวลาที่ป้ายบอก
  return plan.map((s) => ({ ...s })).map((s, i, all) => {
    const next = all[i + 1]
    if (next && !isFair(next) && s.activity === 'work' && next.activity === 'leisure' && s.zone !== next.zone && next.to - next.from > WALK.crossZoneMinutes) next.from = s.to += WALK.crossZoneMinutes
    return s
  })
}

export type RoutineState =
  | { kind: 'away' }
  | { kind: 'stay'; seg: Segment }
  /** กำลังเดินจาก from ไป to: t = 0..1 */
  | { kind: 'walk'; from: Segment; to: Segment; t: number; zone: ZoneKey }

const placeOf = (s: Segment) => (s.spot.startsWith('hang:') ? s.spot : s.spot.slice(s.spot.indexOf(':') + 1))
/** เวลาเดินระหว่างสองจุด: ก้าวเข้า/ออกประตูอาคารเดียวกันแป๊บเดียว ข้ามโซนนานกว่า */
const walkMinutes = (a: Segment, b: Segment) =>
  placeOf(a) === placeOf(b) ? WALK.doorMinutes : a.zone === b.zone ? WALK.minutes : WALK.crossZoneMinutes

/** สถานะ ณ นาทีนี้: อยู่ที่จุด หรือกำลังเดินไปจุดถัดไป */
export function routineAt(v: VillagerDef, dayIndex: number, minute: number, weather: Weather, plan = dayPlan(v, dayIndex, weather)): RoutineState {
  const m = Math.min(Math.max(minute, 0), 1439)
  const i = plan.findIndex((s) => m >= s.from && m < s.to)
  if (i < 0) return { kind: 'away' }
  const seg = plan[i]
  const next = plan[i + 1]
  // เดินออกก่อนถึงเวลาของจุดถัดไป (ถ้าที่อยู่เปลี่ยน)
  if (next && next.from === seg.to && (next.spot !== seg.spot || next.zone !== seg.zone)) {
    // เดินไม่เกินครึ่งหนึ่งของเวลาที่จุดเดิม (จุดแวะสั้น ๆ ยังได้อยู่จริง)
    const span = Math.max(1, Math.min(walkMinutes(seg, next), Math.floor((seg.to - seg.from) / 2)))
    const start = seg.to - span
    if (m >= start) {
      const t = (m - start) / span
      const zone = seg.zone === next.zone || t < 0.5 ? seg.zone : next.zone
      return { kind: 'walk', from: seg, to: next, t, zone }
    }
  }
  return { kind: 'stay', seg }
}

/** อยู่กลางแจ้งในโซนนี้ไหม (ยืนที่จุดกลางแจ้ง หรือกำลังเดิน) */
export function outdoorsIn(st: RoutineState, zone: ZoneKey): boolean {
  if (st.kind === 'stay') return st.seg.inside === null && st.seg.zone === zone
  if (st.kind === 'walk') return st.zone === zone
  return false
}

/** ชาวบ้านที่อยู่กลางแจ้งในโซนนี้ (รวมคนที่กำลังเดินผ่าน) */
export function presentOutside(zone: ZoneKey, dayIndex: number, minute: number, weather: Weather): VillagerDef[] {
  return VILLAGERS.filter((v) => outdoorsIn(routineAt(v, dayIndex, minute, weather), zone))
}

/** ชาวบ้านที่อยู่ในอาคารนี้ */
export function presentInside(buildingId: string, dayIndex: number, minute: number, weather: Weather): VillagerDef[] {
  return VILLAGERS.filter((v) => {
    const st = routineAt(v, dayIndex, minute, weather)
    return st.kind === 'stay' && st.seg.inside === buildingId
  })
}

const pad = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** รายการจุดแวะของวัน เป็นข้อความสั้นสำหรับสมุดชาวบ้าน (เวลา · สถานที่) — ชื่อสถานที่มาจากข้อมูลอาคาร/ที่พักผ่อน */
export function planSummary(v: VillagerDef, dayIndex: number, weather: Weather): string[] {
  return dayPlan(v, dayIndex, weather)
    .filter((s) => !(s.activity === 'home' && (s.from === 0 || s.to === 1440)))
    .map((s) => {
      const [kind, id] = s.spot.split(':')
      const place = kind === 'fair' ? ZONES[s.zone].name : kind === 'hang' ? (s.activity === 'leisure' && id === v.id ? v.leisure.place : BUILDING[v.home].name) : BUILDING[id]?.name ?? id
      return `${pad(s.from)}–${pad(s.to)} ${kind === 'door' ? `หน้า${place}` : place}`
    })
}
