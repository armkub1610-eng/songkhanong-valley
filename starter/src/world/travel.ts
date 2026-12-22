// การเดินทางระหว่างโซน (ฟังก์ชันล้วน): เดินชนขอบตรงช่องทางออก → ไปโผล่ที่ช่องทางกลับของโซนปลายทาง
import { TRAVEL } from '../data/controls'
import { BUILDING, VILLAGERS, ZONES, type ZoneKey } from '../data/town'
import { zoneBounds } from './geometry'
import type { ZoneData, ZoneExit } from './types'

/** เลยแนวทางออกไปได้ลึกเท่านี้แล้วยังนับว่าอยู่ที่ทางออก */
const EXIT_DEPTH = 1.5

/** แนวของช่องทางออก: ค่าที่ระบุไว้ (line) หรือขอบโซน */
export function exitLine(zone: ZoneData, e: ZoneExit): number {
  if (e.line !== undefined) return e.line
  const b = zoneBounds(zone)
  return e.edge === 'west' ? b.x0 : e.edge === 'east' ? b.x1 : e.edge === 'north' ? b.z0 : b.z1
}

/** ทางออกที่ผู้เล่นกำลังเดินออก (ต้องอยู่ชิดขอบในช่วง span และกำลังเดินออกนอกโซน) */
export function exitAt(zone: ZoneData, x: number, z: number, vx: number, vz: number): ZoneExit | null {
  const m = TRAVEL.edgeMargin
  for (const e of zone.exits) {
    const along = e.edge === 'west' || e.edge === 'east' ? z : x
    if (along < e.span[0] || along > e.span[1]) continue
    const at = exitLine(zone, e)
    const across = e.edge === 'west' || e.edge === 'east' ? x : z
    if (Math.abs(across - at) > m + EXIT_DEPTH) continue // ทางออกที่อยู่กลางโซน: ต้องอยู่ใกล้แนวนั้นจริง
    if (e.edge === 'west' && x <= at + m && vx < -TRAVEL.minSpeed) return e
    if (e.edge === 'east' && x >= at - m && vx > TRAVEL.minSpeed) return e
    if (e.edge === 'north' && z <= at + m && vz < -TRAVEL.minSpeed) return e
    if (e.edge === 'south' && z >= at - m && vz > TRAVEL.minSpeed) return e
  }
  return null
}

export interface Arrival {
  x: number
  z: number
  /** หันหน้า (องศา: 0 = +Z) */
  facing: number
}

/** จุดโผล่ในโซนปลายทางเมื่อมาจากโซน fromId: กลางช่องทางกลับ ขยับเข้ามาในโซน; ไม่มีทางกลับ → จุดเกิดของโซน */
export function arrivalPoint(dest: ZoneData, fromId: string): Arrival {
  const back = dest.exits.find((e) => e.to === fromId)
  if (!back) return { x: dest.spawn.at[0], z: dest.spawn.at[1], facing: dest.spawn.facing ?? 0 }
  const at = exitLine(dest, back)
  const mid = (back.span[0] + back.span[1]) / 2
  const inset = TRAVEL.arriveInset
  if (back.edge === 'west') return { x: at + inset, z: mid, facing: 90 }
  if (back.edge === 'east') return { x: at - inset, z: mid, facing: -90 }
  if (back.edge === 'north') return { x: mid, z: at + inset, facing: 0 }
  return { x: mid, z: at - inset, facing: 180 }
}

/** โซน A–E ของรหัสโซน (null = โซนทดสอบอื่นหรือฉากภายใน) */
export function zoneKeyOf(zoneId: string): ZoneKey | null {
  for (const k of Object.keys(ZONES) as ZoneKey[]) if (ZONES[k].id === zoneId) return k
  return null
}

/** จุดยืนของชาวบ้านในโซน: จุดประจำ (hangouts) หรือช่องประจำตัวบนเกลียวรอบจุดรวมพล — ตำแหน่งของแต่ละคนคงที่ ไม่ขยับเมื่อคนอื่นมาหรือไป */
export function standPoints(zone: ZoneData, ids: string[]): Map<string, [number, number]> {
  const out = new Map<string, [number, number]>()
  const plaza = zone.plaza ?? zone.spawn.at
  const [sx, sz] = zone.plazaSpread ?? [1, 1]
  const key = zoneKeyOf(zone.id)
  // ช่องประจำตัว: ลำดับในรายชื่อชาวบ้านที่มาโซนนี้ได้ (บ้านหรือที่พักผ่อนอยู่โซนนี้) และไม่มีจุดประจำ
  const regulars = VILLAGERS.filter((v) => !zone.hangouts?.[v.id] && (key === null || v.leisure.zone === key || BUILDING[v.home].zone === key)).map((v) => v.id)
  let extra = regulars.length
  for (const id of ids) {
    const fixed = zone.hangouts?.[id]
    if (fixed) {
      out.set(id, fixed)
      continue
    }
    const rank = regulars.indexOf(id)
    const n = rank >= 0 ? rank : extra++
    // เกลียวมุมทอง: ระยะห่างกันสม่ำเสมอ ไม่ทับกัน
    const a = n * 2.39996
    const r = TRAVEL.crowdRadius + TRAVEL.crowdStep * Math.sqrt(n)
    out.set(id, [plaza[0] + Math.sin(a) * r * sx, plaza[1] + Math.cos(a) * r * sz])
  }
  return out
}

export const EDGE_ARROW: Record<ZoneExit['edge'], string> = { west: '←', east: '→', north: '↑', south: '↓' }
/** ทางไปโซนหนึ่งจากโซนที่อยู่: ออกทางไหน ถึงโซนไหน ตามลำดับ (ทางที่ผ่านโซนน้อยที่สุด, [] = อยู่ที่นั่นแล้ว, null = ไปไม่ถึง) */
export function routeTo(from: string, to: string, zoneOf: (id: string) => ZoneData): { edge: ZoneExit['edge']; to: string }[] | null {
  const seen = new Set([from])
  let front: { id: string; path: { edge: ZoneExit['edge']; to: string }[] }[] = [{ id: from, path: [] }]
  while (front.length) {
    const next: typeof front = []
    for (const { id, path } of front) {
      if (id === to) return path
      for (const e of zoneOf(id).exits)
        if (!seen.has(e.to)) {
          seen.add(e.to)
          next.push({ id: e.to, path: [...path, { edge: e.edge, to: e.to }] })
        }
    }
    front = next
  }
  return null
}
