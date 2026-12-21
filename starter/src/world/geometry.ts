// คณิตผังโซนล้วน ๆ (ไม่แตะ three.js) — ทดสอบด้วย unit test ได้
import type { ZoneData, ZoneRect } from './types'

export interface Cell {
  x0: number
  x1: number
  z0: number
  z1: number
}

const inside = (r: ZoneRect, x: number, z: number) =>
  Math.abs(x - r.at[0]) < r.size[0] / 2 && Math.abs(z - r.at[1]) < r.size[1] / 2

export function zoneBounds(zone: ZoneData): Cell {
  const [cx, cz] = zone.center ?? [0, 0]
  const [w, d] = zone.size
  return { x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2 }
}

/** แบ่งพื้นโซนเป็นสี่เหลี่ยมย่อยที่ไม่ทับร่องน้ำ */
export function groundCells(zone: ZoneData): Cell[] {
  const b = zoneBounds(zone)
  const xs = new Set([b.x0, b.x1])
  const zs = new Set([b.z0, b.z1])
  for (const r of zone.water) {
    xs.add(Math.max(b.x0, r.at[0] - r.size[0] / 2))
    xs.add(Math.min(b.x1, r.at[0] + r.size[0] / 2))
    zs.add(Math.max(b.z0, r.at[1] - r.size[1] / 2))
    zs.add(Math.min(b.z1, r.at[1] + r.size[1] / 2))
  }
  const sx = [...xs].sort((a, c) => a - c)
  const sz = [...zs].sort((a, c) => a - c)
  const cells: Cell[] = []
  for (let i = 0; i < sx.length - 1; i++)
    for (let j = 0; j < sz.length - 1; j++) {
      const cx = (sx[i] + sx[i + 1]) / 2
      const cz = (sz[j] + sz[j + 1]) / 2
      if (!zone.water.some((r) => inside(r, cx, cz)))
        cells.push({ x0: sx[i], x1: sx[i + 1], z0: sz[j], z1: sz[j + 1] })
    }
  return cells
}

/** ตัดสี่เหลี่ยม hole ออกจากรายการสี่เหลี่ยม (เช่น เปิดช่องสะพานในเขตน้ำ) */
export function cutRects(rects: ZoneRect[], hole: ZoneRect): ZoneRect[] {
  const [hx0, hx1, hz0, hz1] = [hole.at[0] - hole.size[0] / 2, hole.at[0] + hole.size[0] / 2, hole.at[1] - hole.size[1] / 2, hole.at[1] + hole.size[1] / 2]
  return rects.flatMap((r) => {
    const [x0, x1, z0, z1] = [r.at[0] - r.size[0] / 2, r.at[0] + r.size[0] / 2, r.at[1] - r.size[1] / 2, r.at[1] + r.size[1] / 2]
    if (hx0 >= x1 || hx1 <= x0 || hz0 >= z1 || hz1 <= z0) return [r]
    const mz0 = Math.max(z0, hz0), mz1 = Math.min(z1, hz1)
    const out: [number, number, number, number][] = [[x0, z0, x1, mz0], [x0, mz1, x1, z1], [x0, mz0, Math.max(x0, hx0), mz1], [Math.min(x1, hx1), mz0, x1, mz1]]
    return out.filter(([a, b, c, d]) => c - a > 1e-6 && d - b > 1e-6).map(([a, b, c, d]): ZoneRect => ({ at: [(a + c) / 2, (b + d) / 2], size: [c - a, d - b] }))
  })
}

export function isWater(zone: ZoneData, x: number, z: number): boolean {
  return zone.water.some((r) => inside(r, x, z))
}

export function inBounds(zone: ZoneData, x: number, z: number): boolean {
  const b = zoneBounds(zone)
  return x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1
}

/** เดินได้ไหม: อยู่ในขอบเขต ไม่ใช่น้ำ และไม่อยู่ในพื้นที่ห้ามเดิน */
export function isWalkable(zone: ZoneData, x: number, z: number): boolean {
  return inBounds(zone, x, z) && !isWater(zone, x, z) && !(zone.blocks ?? []).some((r) => inside(r, x, z))
}
