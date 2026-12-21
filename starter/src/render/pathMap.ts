// แผนที่ทางเดินของโซน: อ่านจาก mesh พื้นทาง (ถนน ทางเท้า ทางดิน) ของฉากฝั่งกราฟิก แล้วจดลงตารางช่องละครึ่งเมตร
// ใช้บอกว่า "เท้าอยู่บนทางไหม" (เดินเร็วขึ้น 10% ตาม CAST_AND_TOWN 2.1) — ไม่ต้องคัดลอกผังถนนมาไว้ฝั่งเกม
import type * as THREE from 'three'
import { zoneBounds } from '../world/geometry'
import type { ZoneData } from '../world/types'

const CELL = 0.5
/** mesh พื้นทางในฉาก → ความสูงขั้นต่ำของแผ่นที่นับเป็นทาง (ต่ำกว่านี้คือผืนทราย/ลานหญ้า) */
const PATH_MESH: Record<string, number> = { paved: -1, road: -1, ground: 0.0195 }

export function createPathMap(zone: ZoneData, root: THREE.Object3D): (x: number, z: number) => boolean {
  const b = zoneBounds(zone)
  const nx = Math.ceil((b.x1 - b.x0) / CELL)
  const nz = Math.ceil((b.z1 - b.z0) / CELL)
  const grid = new Uint8Array(nx * nz)
  const mark = (x0: number, x1: number, z0: number, z1: number, test: (x: number, z: number) => boolean) => {
    const i1 = Math.min(nx - 1, Math.floor((x1 - b.x0) / CELL))
    const j1 = Math.min(nz - 1, Math.floor((z1 - b.z0) / CELL))
    for (let j = Math.max(0, Math.floor((z0 - b.z0) / CELL)); j <= j1; j++)
      for (let i = Math.max(0, Math.floor((x0 - b.x0) / CELL)); i <= i1; i++)
        if (!grid[j * nx + i] && test(b.x0 + (i + 0.5) * CELL, b.z0 + (j + 0.5) * CELL)) grid[j * nx + i] = 1
  }
  for (const p of zone.paths ?? []) mark(p.at[0] - p.size[0] / 2, p.at[0] + p.size[0] / 2 - 1e-6, p.at[1] - p.size[1] / 2, p.at[1] + p.size[1] / 2 - 1e-6, () => true)
  if (zone.scene)
    root.traverse((o) => {
      const min = PATH_MESH[o.name]
      const g = (o as THREE.Mesh).geometry
      if (min === undefined || !g?.index) return
      const pos = g.attributes.position
      const col = g.attributes.color
      const idx = g.index
      for (let t = 0; t < idx.count; t += 3) {
        const [p, q, r] = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)]
        if (pos.getY(p) < min || (col && col.getY(p) > col.getX(p))) continue // ผืนหญ้า/แอ่งน้ำ
        const [ax, az, bx, bz, cx, cz] = [pos.getX(p), pos.getZ(p), pos.getX(q), pos.getZ(q), pos.getX(r), pos.getZ(r)]
        const s = (x: number, z: number, x0: number, z0: number, x1: number, z1: number) => (x1 - x0) * (z - z0) - (z1 - z0) * (x - x0)
        mark(Math.min(ax, bx, cx), Math.max(ax, bx, cx), Math.min(az, bz, cz), Math.max(az, bz, cz), (x, z) => {
          const [u, v, w] = [s(x, z, ax, az, bx, bz), s(x, z, bx, bz, cx, cz), s(x, z, cx, cz, ax, az)]
          return (u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0)
        })
      }
    })
  return (x, z) => {
    const i = Math.floor((x - b.x0) / CELL)
    const j = Math.floor((z - b.z0) / CELL)
    return i >= 0 && j >= 0 && i < nx && j < nz && grid[j * nx + i] === 1
  }
}
