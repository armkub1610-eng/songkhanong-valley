// ที่ยืนของชาวบ้านในงานเทศกาล: ช่องรอบจุดร่วมงาน เว้นทางเดิน ประตู ป้าย ทางออก แปลงผัก และของในฉาก
import { WALK_LANES } from '../data/routines'
import { FIELD } from '../data/farm'
import { FESTIVAL_SPOT } from '../data/festivalRules'
import { VILLAGERS } from '../data/town'
import { FAIR_AT, fairBlocks } from '../farm2d/scenes/festival'
import { cellAt } from '../sim/field'
import { isWalkable } from './geometry'
import { exitLine, zoneKeyOf } from './travel'
import type { ZoneData } from './types'

type P = [number, number]
/** ระยะห่างระหว่างช่องยืน (เมตร) — ต้องกว้างกว่า WALK.gap ไม่งั้นถูกดันออกจากช่อง */
const STEP = 1.7
/** ครึ่งความกว้างของทางเดินที่เว้นไว้ */
const AISLE = 1.1
const cache = new Map<string, Map<string, P>>()

/** ช่องยืนประจำตัวของทุกคน เรียงจากใกล้จุดร่วมงานออกไป (ผังเดิมเสมอ) */
export function fairStands(zone: ZoneData): Map<string, P> {
  const hit = cache.get(zone.id)
  if (hit) return hit
  const out = new Map<string, P>()
  const key = zoneKeyOf(zone.id)
  if (!key) return out
  const [cx, cz] = FESTIVAL_SPOT[key]
  const dressed: ZoneData = { ...zone, blocks: [...(zone.blocks ?? []), ...fairBlocks(key)] }
  const [ax, az] = FAIR_AT[key]
  const lanes = WALK_LANES[key]
  const lane = lanes.reduce((best, l) => (Math.abs(l - cz) < Math.abs(best - cz) ? l : best))
  /** ทางเดินแนวตั้ง: จากจุดร่วมงานลงถนน และจากประตู/ทางออกเหนือใต้ถึงถนน */
  const columns: [x: number, z0: number, z1: number][] = [[cx, cz, lane]]
  for (const m of zone.markers ?? []) if (m.key.startsWith('door:') || m.key === 'home') columns.push([m.at[0], m.at[1], lanes.reduce((b, l) => (Math.abs(l - m.at[1]) < Math.abs(b - m.at[1]) ? l : b))])
  const mouths: P[] = []
  for (const e of zone.exits) {
    const at = exitLine(zone, e), mid = (e.span[0] + e.span[1]) / 2
    const side = e.edge === 'west' || e.edge === 'east'
    mouths.push(side ? [at, mid] : [mid, at])
    if (!side) columns.push([mid, at, lane])
  }
  /** ของชิ้นใหญ่ที่บังคนยืนข้างหลัง (อาคาร ต้นไม้ใหญ่) */
  const hidden = (x: number, z: number) => (zone.blocks ?? []).some((b) => Math.min(...b.size) >= 0.8 && Math.abs(x - b.at[0]) < b.size[0] / 2 + 0.4 && b.at[1] > z && b.at[1] - b.size[1] / 2 - z < 3)
  const free = (x: number, z: number) =>
    !hidden(x, z) &&
    [-0.5, 0, 0.5].every((dx) => [-0.5, 0, 0.5].every((dz) => isWalkable(dressed, x + dx, z + dz))) &&
    Math.hypot(x - cx, z - cz) >= 1.6 &&
    lanes.every((l) => Math.abs(z - l) >= AISLE) &&
    columns.every(([a, z0, z1]) => Math.abs(x - a) >= AISLE || z < Math.min(z0, z1) - 0.5 || z > Math.max(z0, z1) + 0.5) &&
    mouths.every(([a, b]) => Math.hypot(x - a, z - b) >= 3) &&
    (zone.markers ?? []).every((m) => !m.action || Math.hypot(x - m.at[0], z - m.at[1]) >= 1.6) &&
    !(Math.abs(x - ax) < 3.2 && z > az - 1.8 && z < az + 1.9) && // เวทีและหลังเวที
    (!zone.field || [-0.6, 0.6].every((dx) => [-0.6, 0.6].every((dz) => !cellAt(x + dx, z + dz)))) && // ไร่ของผู้เล่น
    zone.plots.every((p) => Math.abs(x - p.at[0]) >= 1 || Math.abs(z - p.at[1]) >= 1)
  const cells: P[] = []
  for (let j = -8; j <= 8; j++)
    for (let i = -12; i <= 12; i++) {
      const x = cx + (i + (j % 2 ? 0.5 : 0)) * STEP, z = cz + j * STEP
      if (free(x, z)) cells.push([x, z])
    }
  // ฟาร์ม: ลานหน้าบ้านแคบ เพิ่มแถวริมไร่ และเรียงตามแนวถนนก่อนขึ้นไปลานหลังบ้าน (มองไม่เห็นจากงาน)
  if (zone.field) for (let i = -12; i <= 12; i++) if (free(cx + i * STEP, FIELD.origin.z - 0.65)) cells.push([cx + i * STEP, FIELD.origin.z - 0.65])
  const far = ([x, z]: P) => Math.hypot(x - cx, (z - cz) * (zone.field ? 2.5 : 1.4))
  cells.sort((a, b) => far(a) - far(b) || a[0] - b[0])
  VILLAGERS.forEach((v, i) => cells[i] && out.set(v.id, cells[i]))
  cache.set(zone.id, out)
  return out
}
