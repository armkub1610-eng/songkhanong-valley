// ตำแหน่งชาวบ้านในโซนตามกิจวัตร (sim/routine): ยืนที่จุดแวะ หรือเดินตามถนนระหว่างจุด — ฟังก์ชันล้วน
import { WALK, WALK_LANES, type SpotRef } from '../data/routines'
import { VILLAGER, ZONES, type ZoneKey } from '../data/town'
import type { Weather } from '../data/weather'
import { routineAt, type RoutineState, type Segment } from '../sim/routine'
import { fairStands } from './fairStand'
import { arrivalPoint, exitLine, routeTo, standPoints, zoneKeyOf } from './travel'
import type { ZoneData } from './types'
import { getZone } from './zones'

type P = [number, number]

/** หน้าประตูอาคาร (ก้าวออกมาจากประตู 1 ม.) */
export function doorPoint(zone: ZoneData, building: string): P | null {
  const m = zone.markers?.find((k) => k.key === `door:${building}`)
  if (m) return [m.at[0], m.at[1] + 1]
  const o = zone.objects.find((x) => x.building === building && x.door)
  return o?.door ? [o.door[0], o.door[1] + 1] : null
}

/** จุดยืนของจุดแวะ (คนนั้นคนเดียว) — null = อยู่ในอาคาร/ไม่อยู่โซนนี้ */
function spotPoint(zone: ZoneData, spot: SpotRef, id: string, partners: string[] = []): P | null {
  const [kind, ref] = spot.split(':') as [string, string]
  if (kind === 'in') return doorPoint(zone, ref) // ใช้เป็นจุดเริ่ม/จบของการเดิน
  if (kind === 'door') {
    const at = doorPoint(zone, ref)
    if (!at) return null
    // คนนัดกัน: ยืนเรียงข้างกันหน้าประตู ห่างกัน WALK.gap
    const group = [id, ...partners].sort()
    const k = group.indexOf(id) - (group.length - 1) / 2
    return [at[0] + k * WALK.gap * 1.1, at[1] + 0.6]
  }
  const who = VILLAGER[ref] ? ref : id
  if (kind === 'fair') return fairStands(zone).get(who) ?? null
  return standPoints(zone, [who]).get(who) ?? null
}

const hops = new Map<string, string>()
/** โซนถัดไปบนทางจากโซนหนึ่งไปอีกโซน (ทางที่ผ่านโซนน้อยที่สุด) */
function nextHop(from: string, to: string): string {
  const key = `${from}>${to}`
  if (!hops.has(key)) hops.set(key, routeTo(from, to, getZone)?.[0]?.to ?? to)
  return hops.get(key)!
}

/** จุดออกจากโซนไปทางโซนปลายทาง (ไม่ติดกัน = ทางออกของโซนถัดไปบนทาง) */
export function exitPoint(zone: ZoneData, to: ZoneKey): P {
  const next = zone.exits.some((x) => x.to === ZONES[to].id) ? ZONES[to].id : nextHop(zone.id, ZONES[to].id)
  const e = zone.exits.find((x) => x.to === next) ?? zone.exits[0]
  if (!e) return zone.spawn.at
  const at = exitLine(zone, e)
  const mid = (e.span[0] + e.span[1]) / 2
  return e.edge === 'west' || e.edge === 'east' ? [at, mid] : [mid, at]
}

/** ทางเดิน: ลงถนนเส้นที่ใกล้ที่สุด เดินตามถนน แล้วเดินขึ้นไปที่หมาย */
export function lanePath(key: ZoneKey | null, a: P, b: P): P[] {
  const lanes = key ? WALK_LANES[key] : []
  if (!lanes.length) return [a, b]
  const lane = lanes.reduce((best, l) => (Math.abs(a[1] - l) + Math.abs(b[1] - l) < Math.abs(a[1] - best) + Math.abs(b[1] - best) ? l : best))
  return [a, [a[0], lane], [b[0], lane], b]
}

/** จุดบนเส้นหักที่ระยะ t (0..1) ของความยาวทั้งหมด */
export function alongPath(path: P[], t: number): P {
  const lens = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]))
  const total = lens.reduce((s, l) => s + l, 0)
  if (total === 0) return path[0]
  let d = Math.min(Math.max(t, 0), 1) * total
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const f = lens[i] ? Math.min(d / lens[i], 1) : 0
      return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f]
    }
    d -= lens[i]
  }
  return path[path.length - 1]
}

const endPoint = (zone: ZoneData, seg: Segment, id: string): P | null => spotPoint(zone, seg.spot, id, seg.partners)

/** ตำแหน่งของคนหนึ่งในโซนนี้จากสถานะกิจวัตร (null = ไม่ได้อยู่กลางแจ้งในโซนนี้) */
export function routePoint(zone: ZoneData, id: string, st: RoutineState): P | null {
  const key = zoneKeyOf(zone.id)
  if (st.kind === 'away' || !key) return null
  if (st.kind === 'stay') return st.seg.inside === null && st.seg.zone === key ? endPoint(zone, st.seg, id) : null
  if (st.zone !== key) return null
  const { from, to } = st
  if (from.zone === to.zone) {
    const a = endPoint(zone, from, id)
    const b = endPoint(zone, to, id)
    if (!a || !b) return a ?? b
    return alongPath(lanePath(key, a, b), st.t)
  }
  // ข้ามโซน: ครึ่งแรกเดินไปทางออก ครึ่งหลังโผล่จากทางเข้าแล้วเดินไปที่หมาย
  if (key === from.zone) {
    const a = endPoint(zone, from, id) ?? zone.spawn.at
    return alongPath(lanePath(key, a, exitPoint(zone, to.zone)), st.t * 2)
  }
  const arrive = arrivalPoint(zone, nextHop(zone.id, ZONES[from.zone].id))
  const b = endPoint(zone, to, id) ?? zone.spawn.at
  return alongPath(lanePath(key, [arrive.x, arrive.z], b), st.t * 2 - 1)
}

/** ดันคนที่ยืนชิดกันเกินไปให้ห่างกันอย่างน้อย WALK.gap (คนที่กำลังเดินไม่ถูกดัน) */
export function spreadOut(points: Map<string, P>, fixed: Set<string> = new Set()): Map<string, P> {
  const ids = [...points.keys()].sort()
  const out = new Map(ids.map((id) => [id, [...points.get(id)!] as P]))
  for (let pass = 0; pass < 4; pass++)
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++) {
        const a = out.get(ids[i])!
        const b = out.get(ids[j])!
        const dx = b[0] - a[0], dz = b[1] - a[1]
        const d = Math.hypot(dx, dz)
        if (d >= WALK.gap) continue
        const push = (WALK.gap - d) / 2 + 0.01
        const [ux, uz] = d > 1e-6 ? [dx / d, dz / d] : [1, 0]
        if (!fixed.has(ids[i])) (a[0] -= ux * push), (a[1] -= uz * push)
        if (!fixed.has(ids[j])) (b[0] += ux * push), (b[1] += uz * push)
      }
  return out
}

/** ตำแหน่งของชาวบ้านทุกคนในรายชื่อ ณ เวลานี้ (ฉากภายในอาคาร/คนที่หาจุดไม่ได้ = จุดยืนเดิมของโซน) */
export function routePoints(zone: ZoneData, ids: string[], dayIndex: number, minute: number, weather: Weather): Map<string, P> {
  const fallback = standPoints(zone, ids)
  if (zone.indoor) return fallback
  const at = new Map<string, P>()
  const walking = new Set<string>()
  for (const id of ids) {
    const v = VILLAGER[id]
    const st = v ? routineAt(v, dayIndex, minute, weather) : ({ kind: 'away' } as const)
    if (st.kind === 'walk') walking.add(id)
    at.set(id, (v && routePoint(zone, id, st)) ?? fallback.get(id)!)
  }
  return spreadOut(at, walking)
}
