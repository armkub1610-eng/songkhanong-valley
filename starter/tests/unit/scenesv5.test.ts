// ข้อบังคับของฉากแผนที่ v5 (docs/GAME_V5.md ข้อ 2): ทางกว้างอย่างน้อย 2 ช่องไม่มีของขวาง ลานโล่งพอจัดงาน เดินจากทางเข้าทุกทางถึงทุกทางออกได้บนถนน
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { clearSpots, hides } from '../../src/farm2d/forest'
import { sceneOf } from '../../src/farm2d/scenes'
import { SUMMIT_OPEN } from '../../src/farm2d/scenes/mountain'
import { PLAZA_OPEN } from '../../src/farm2d/scenes/plaza'
import { isWalkable, zoneBounds } from '../../src/world/geometry'
import { arrivalPoint, exitLine } from '../../src/world/travel'
import { getZone } from '../../src/world/zones'

const spec = JSON.parse(readFileSync(path.resolve(__dirname, '../../../docs/map-v5.json'), 'utf8')) as { zones: Record<string, { id: string; name: string }> }
const zones = Object.values(spec.zones)
const S = 0.25
describe('แผนที่ v5: ทางเดิน', () => {
  for (const { id, name } of zones)
    it(`${name}: คนตัวกว้าง 2 ช่องเดินจากทางเข้าหนึ่งถึงทุกทางออกและทุกประตู`, () => {
      const zone = getZone(id), b = zoneBounds(zone), scene = sceneOf(id)!
      expect(zone.name).toBe(name)
      // ตารางช่อง 0.25 ม. ที่ชนได้ แล้วขยายออก 0.85 ม. (ช่องกว้างราว 2 ม. เผื่อขนาดช่องตาราง)
      const W = Math.round((b.x1 - b.x0) / S), H = Math.round((b.z1 - b.z0) / S), shut = new Uint8Array(W * H)
      const R = 0.85
      for (const r of [...zone.water, ...(zone.blocks ?? [])]) {
        const [x0, x1, z0, z1] = [r.at[0] - r.size[0] / 2 - R, r.at[0] + r.size[0] / 2 + R, r.at[1] - r.size[1] / 2, r.at[1] + r.size[1] / 2]
        const fill = (ax: number, bx: number, az: number, bz: number) => { for (let z = Math.max(0, Math.ceil((az - b.z0) / S - 0.5)); z < H && b.z0 + (z + 0.5) * S < bz; z++) for (let x = Math.max(0, Math.ceil((ax - b.x0) / S - 0.5)); x < W && b.x0 + (x + 0.5) * S < bx; x++) shut[z * W + x] = 1 }
        fill(x0, x1, z0, z1); fill(x0 + R, x1 - R, z0 - R, z1 + R)
      }
      const cell = (x: number, z: number): number => { const [i, j] = [Math.floor((x - b.x0) / S), Math.floor((z - b.z0) / S)]; return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i }
      const a = arrivalPoint(zone, zone.exits[0].to)
      const seen = new Uint8Array(W * H), q: number[] = []
      const visit = (k: number) => { if (k >= 0 && !shut[k] && !seen[k]) { seen[k] = 1; q.push(k) } }
      for (let u = -1; u <= 1; u += S) for (let v = -1; v <= 1; v += S) visit(cell(a.x + u, a.z + v))
      while (q.length) { const k = q.pop()!, i = k % W; if (i) visit(k - 1); if (i < W - 1) visit(k + 1); if (k >= W) visit(k - W); if (k < W * (H - 1)) visit(k + W) }
      const near = (x: number, z: number, d: number) => { for (let u = -d; u <= d; u += S) for (let v = -d; v <= d; v += S) if (Math.hypot(u, v) <= d && seen[cell(x + u, z + v)]) return true; return false }
      const bad: string[] = []
      for (const e of zone.exits) {
        const line = exitLine(zone, e), mid = (e.span[0] + e.span[1]) / 2, ns = e.edge === 'north' || e.edge === 'south'
        if (!near(...((ns ? [mid, line] : [line, mid]) as [number, number]), 1.6)) bad.push(`ทางออก ${e.to}`)
        if (e.span[1] - e.span[0] < 2) bad.push(`ช่องออก ${e.to} แคบกว่า 2 ช่อง`)
        const p = arrivalPoint(zone, e.to)
        if (scene.path(p.x, p.z) > 0.3) bad.push(`จุดโผล่จาก ${e.to} ไม่อยู่บนทาง`)
      }
      for (const m of zone.markers ?? []) if (m.key.startsWith('door:') && !near(...m.at, 2.2)) bad.push(m.key)
      expect(bad).toEqual([])
    })
})
it('ต้นไม้สูงไม่บังทางออก จุดโผล่ ประตู และป้ายของทุกโซน', () => {
  const bad = zones.flatMap(({ id, name }) => { const s = sceneOf(id)!, spots = clearSpots(getZone(id)); return s.props.flatMap((p) => spots.filter((c) => hides(p.sprite, p.at, c)).map((c) => `${name}: ${p.sprite} ${p.at} บัง ${c.map((v) => v.toFixed(1))}`)) })
  expect(bad).toEqual([])
})
it('ลานเทศกาลโล่งอย่างน้อย 24×14 และลานบนยอดเขาโล่ง', () => {
  expect(PLAZA_OPEN.x1 - PLAZA_OPEN.x0).toBeGreaterThanOrEqual(24)
  expect(PLAZA_OPEN.z1 - PLAZA_OPEN.z0).toBeGreaterThanOrEqual(14)
  for (const [id, o] of [['z03-plaza', PLAZA_OPEN], ['z06-mountain', SUMMIT_OPEN]] as const) for (let x = o.x0; x <= o.x1; x += 0.5) for (let z = o.z0; z <= o.z1; z += 0.5) expect(isWalkable(getZone(id), x, z), `${id} ${x},${z}`).toBe(true)
})
it('ป้ายทางออกทุกทางบอกชื่อโซนปลายทางและลูกศร', () => {
  const ARROW = { west: '←', east: '→', north: '↑', south: '↓' } as const
  for (const { id, name } of zones) for (const e of getZone(id).exits) {
    const line = exitLine(getZone(id), e), mid = (e.span[0] + e.span[1]) / 2, ns = e.edge === 'north' || e.edge === 'south'
    const to = zones.find((z) => z.id === e.to)!.name
    const sign = getZone(id).markers!.find((m) => m.label.startsWith(ARROW[e.edge]) && m.label.includes(to) && Math.hypot(m.at[0] - (ns ? mid : line), m.at[1] - (ns ? line : mid)) < 5)
    expect(sign?.label, `${name} ${e.edge}`).toBeTruthy()
  }
})
