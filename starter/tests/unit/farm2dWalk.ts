// ตารางเดินได้ของโซน (ช่อง 0.25 ม. รัศมีตัวผู้เล่น 0.3) แล้วไหลจากจุดเริ่ม
import { FIELD } from '../../src/data/farm'
import type { ZoneData } from '../../src/world/types'

export const cellOfPlot = (c: number, r: number): [number, number] => [FIELD.origin.x + c + 0.5, FIELD.origin.z + r + 0.5]
export function reachable(zone: ZoneData): { near(x: number, z: number, d: number): boolean } {
  const S = 0.25
  const R = 0.3
  const [cx, cz] = zone.center ?? [0, 0]
  const x0 = cx - zone.size[0] / 2
  const z0 = cz - zone.size[1] / 2
  const W = Math.round(zone.size[0] / S)
  const H = Math.round(zone.size[1] / S)
  const rects = [...zone.water, ...(zone.blocks ?? [])]
  const shut = (i: number, j: number) => {
    const x = x0 + (i + 0.5) * S
    const z = z0 + (j + 0.5) * S
    return rects.some((r) => Math.abs(x - r.at[0]) < r.size[0] / 2 + R && Math.abs(z - r.at[1]) < r.size[1] / 2 + R)
  }
  const seen = new Uint8Array(W * H)
  const start = Math.floor((zone.spawn.at[1] - z0) / S) * W + Math.floor((zone.spawn.at[0] - x0) / S)
  const queue = [start]
  seen[start] = 1
  while (queue.length) {
    const k = queue.pop()!
    const i = k % W
    const j = (k - i) / W
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (a < 0 || b < 0 || a >= W || b >= H || seen[b * W + a] || shut(a, b)) continue
      seen[b * W + a] = 1
      queue.push(b * W + a)
    }
  }
  return {
    near(x, z, d) {
      for (let j = Math.floor((z - d - z0) / S); j <= (z + d - z0) / S; j++)
        for (let i = Math.floor((x - d - x0) / S); i <= (x + d - x0) / S; i++) {
          if (i < 0 || j < 0 || i >= W || j >= H || !seen[j * W + i]) continue
          if (Math.hypot(x0 + (i + 0.5) * S - x, z0 + (j + 0.5) * S - z) <= d) return true
        }
      return false
    },
  }
}
