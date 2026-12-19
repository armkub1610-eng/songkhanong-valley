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

/** แบ่งพื้นโซนเป็นสี่เหลี่ยมย่อยที่ไม่ทับร่องน้ำ */
export function groundCells(zone: ZoneData): Cell[] {
  const [w, d] = zone.size
  const xs = new Set([-w / 2, w / 2])
  const zs = new Set([-d / 2, d / 2])
  for (const r of zone.water) {
    xs.add(Math.max(-w / 2, r.at[0] - r.size[0] / 2))
    xs.add(Math.min(w / 2, r.at[0] + r.size[0] / 2))
    zs.add(Math.max(-d / 2, r.at[1] - r.size[1] / 2))
    zs.add(Math.min(d / 2, r.at[1] + r.size[1] / 2))
  }
  const sx = [...xs].sort((a, b) => a - b)
  const sz = [...zs].sort((a, b) => a - b)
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

export function isWater(zone: ZoneData, x: number, z: number): boolean {
  return zone.water.some((r) => inside(r, x, z))
}

export function inBounds(zone: ZoneData, x: number, z: number): boolean {
  return Math.abs(x) <= zone.size[0] / 2 && Math.abs(z) <= zone.size[1] / 2
}

/** จริงเมื่อจุดอยู่ในกล่องกันชนของโซน (เดินเข้าไม่ได้) */
export function isBlocked(zone: ZoneData, x: number, z: number): boolean {
  return (zone.colliders ?? []).some((c) => inside(c, x, z))
}
