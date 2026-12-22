import { describe, expect, it } from 'vitest'
import * as assets from '../../src/assets/registry'
import { BUILDINGS, VILLAGER } from '../../src/data/town'
import { routineAt } from '../../src/sim/routine'
import { routePoints } from '../../src/world/routes'
import { PLAYER } from '../../src/data/player'
import { isWalkable, zoneBounds } from '../../src/world/geometry'
import { villagersOutside } from '../../src/sim/schedule'
import { arrivalPoint, exitLine, zoneKeyOf } from '../../src/world/travel'
import type { ZoneData } from '../../src/world/types'
import { getZone } from '../../src/world/zones'

// CAST_AND_TOWN 2.1: ทุกที่ที่ต้องไปถึงต้องเดินถึงได้จากทุกทางเข้า และไม่มีเกาะที่เดินเข้าไปแล้วติด
;(globalThis as { document?: unknown }).document ??= {} // ให้ registry คืนโมเดลจริง (ขนาดอาคาร/เฟอร์นิเจอร์จริง) แทนกล่องชั่วคราว
const STEP = 0.25
const ROOMS = BUILDINGS.map((b) => `in:${b.id}`)
const IDS = ['z01-farm', 'z05-nipa-forest', 'z07-ranch', 'z02-riverside', 'z08-mudflat', 'z03-plaza', 'z04-forest', 'z06-mountain']

function grid(zone: ZoneData) {
  const b = zoneBounds(zone)
  const r = PLAYER.radius
  const boxes = (zone.solids ?? []).map((s) => ({ x: s.at[0], z: s.at[2], hx: s.half[0], hz: s.half[2], rot: s.rot ?? 0 }))
  for (const o of zone.objects)
    if (o.solid) {
      const s = assets.sizeOf(assets.make(o.category, o.id, o.options))
      boxes.push({ x: o.at[0], z: o.at[1], hx: s.width / 2, hz: s.depth / 2, rot: o.rot ?? 0 })
    }
  if (zone.room) for (const q of assets.make('rooms', zone.room).userData.solids) boxes.push({ x: q.at[0], z: q.at[1], hx: q.half[0], hz: q.half[1], rot: q.rot })
  const free = (x: number, z: number) => {
    for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (!isWalkable(zone, x + dx, z + dz)) return false
    return boxes.every((q) => {
      const a = (q.rot * Math.PI) / 180
      const lx = (x - q.x) * Math.cos(a) - (z - q.z) * Math.sin(a)
      const lz = (x - q.x) * Math.sin(a) + (z - q.z) * Math.cos(a)
      return Math.hypot(Math.max(0, Math.abs(lx) - q.hx), Math.max(0, Math.abs(lz) - q.hz)) >= r
    })
  }
  const nx = Math.round((b.x1 - b.x0) / STEP)
  const nz = Math.round((b.z1 - b.z0) / STEP)
  const ok = new Uint8Array((nx + 1) * (nz + 1))
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) ok[j * (nx + 1) + i] = free(b.x0 + i * STEP, b.z0 + j * STEP) ? 1 : 0
  const seen = new Uint8Array(ok.length)
  const cell = (x: number, z: number) => Math.round((z - b.z0) / STEP) * (nx + 1) + Math.round((x - b.x0) / STEP)
  const near = (x: number, z: number, d: number) => {
    const out: number[] = []
    for (let dz = -d; dz <= d; dz += STEP) for (let dx = -d; dx <= d; dx += STEP) if (Math.hypot(dx, dz) <= d && x + dx >= b.x0 && x + dx <= b.x1 && z + dz >= b.z0 && z + dz <= b.z1) out.push(cell(x + dx, z + dz))
    return out
  }
  const fill = (x: number, z: number) => {
    const stack = near(x, z, 0.5).filter((c) => ok[c] && !seen[c])
    stack.forEach((c) => (seen[c] = 1))
    while (stack.length) {
      const c = stack.pop()!
      const i = c % (nx + 1)
      const j = (c - i) / (nx + 1)
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = i + di, l = j + dj
        if (k < 0 || l < 0 || k > nx || l > nz) continue
        const n = l * (nx + 1) + k
        if (ok[n] && !seen[n]) (seen[n] = 1), stack.push(n)
      }
    }
  }
  return { fill, reached: (x: number, z: number, d = 0.4) => near(x, z, d).some((c) => seen[c]), ok, seen, nx, nz, b }
}

describe('เดินได้ทั่วโซน (CAST_AND_TOWN 2.1)', () => {
  for (const id of [...IDS, ...ROOMS])
    it(`${id}: จากจุดเกิดเดินถึงประตูทุกหลัง ป้าย ทางออก และจุดโผล่ทุกจุด`, () => {
      const zone = getZone(id)
      const g = grid(zone)
      g.fill(...zone.spawn.at)
      const bad: string[] = []
      for (const o of zone.objects) if (o.door && !g.reached(...o.door, 0.8)) bad.push(`ประตู ${o.building}`)
      for (const m of zone.markers ?? []) if (!g.reached(...m.at, 1.6)) bad.push(`ป้าย ${m.key}`)
      for (const e of zone.exits) {
        const at = exitLine(zone, e), mid = (e.span[0] + e.span[1]) / 2
        const p: [number, number] = e.edge === 'west' ? [at + 0.45, mid] : e.edge === 'east' ? [at - 0.45, mid] : e.edge === 'north' ? [mid, at + 0.45] : [mid, at - 0.45]
        if (!g.reached(...p, 1)) bad.push(`ทางออก ${e.to}`)
        const a = arrivalPoint(zone, e.to)
        if (!g.reached(a.x, a.z, 0.3)) bad.push(`จุดโผล่จาก ${e.to}`)
      }
      for (const [who, at] of Object.entries(zone.hangouts ?? {})) if (!g.reached(...at, 0.3)) bad.push(`จุดยืน ${who}`)
      if (process.env.WALKMAP) {
        const rows: string[] = []
        for (let j = 0; j <= g.nz; j += 4) { let s = ''; for (let i = 0; i <= g.nx; i += 2) { const c = j * (g.nx + 1) + i; s += g.seen[c] ? '.' : g.ok[c] ? 'o' : '#' } rows.push(s) }
        console.log(id + '\n' + rows.join('\n'))
      }
      expect(bad).toEqual([])
    })
})

describe('ชาวบ้านไม่กระจุก (งาน 21 ธ.ค. ข้อ 4)', () => {
  it('ทุกชั่วโมงของสองสัปดาห์: จุดละไม่เกิน 3 คน ลานกลางเมืองไม่เกิน 4 คน และทุกคนยืนที่จุดประจำของตัวเอง', () => {
    for (const id of IDS) {
      const zone = getZone(id)
      const key = zoneKeyOf(id)!
      for (let day = 0; day < 14; day++)
        for (let h = 6; h < 24; h++) {
          // คนที่ยืนอยู่ (ไม่นับคนกำลังเดินผ่าน): จุดประจำต้องมีในฉาก ส่วนจุดแวะหน้าประตูมาจาก data/routines
          const who = villagersOutside(key, day, h * 60, 'sun')
            .filter((v) => {
              const st = routineAt(v, day, h * 60, 'sun')
              return st.kind === 'stay' && !st.seg.spot.startsWith('fair:') // คนในงานเทศกาลตรวจแยกใน festivalcrowd.test
            })
            .map((v) => v.id)
          const missing = who.filter((v) => {
            const st = routineAt(VILLAGER[v], day, h * 60, 'sun')
            return st.kind === 'stay' && st.seg.spot === `hang:${v}` && !zone.hangouts?.[v]
          })
          expect(missing, `${id} ไม่มีจุดประจำ`).toEqual([])
          const pts = [...routePoints(zone, who, day, h * 60, 'sun')]
          for (const [a, p] of pts) {
            const near = pts.filter(([, q]) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 3.5).map(([b]) => b)
            expect(near.length, `${id} วัน ${day} ${h}:00 รอบ ${a}: ${near}`).toBeLessThanOrEqual(3)
          }
          if (key === 'F') {
            const plaza = pts.filter(([, [x, z]]) => (x / 14) ** 2 + ((z - 6) / 7.5) ** 2 < 1)
            expect(plaza.length, `ลานกลางวัน ${day} ${h}:00`).toBeLessThanOrEqual(4)
          }
        }
    }
  })
})
