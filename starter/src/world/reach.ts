// จุดที่เดินไปถึงได้จริงของโซน (ใช้ตอนโหลดเซฟที่ตำแหน่งมาจากแผนที่รุ่นเก่า)
import { isWalkable } from './geometry'
import type { ZoneData } from './types'

const STEP = 0.5
/** ยืนที่ (x, z) ได้ และเดินต่อไปถึงจุดเกิดของโซนได้ (ไม่ติดหลังรั้ว บนหน้าผา หรือกลางเกาะ) */
export function reachable(zone: ZoneData, x: number, z: number): boolean {
  if (!isWalkable(zone, x, z)) return false
  const [sx, sz] = zone.spawn.at
  const seen = new Set<number>()
  const key = (i: number, j: number) => (i + 2000) * 4000 + (j + 2000)
  const queue: [number, number][] = [[0, 0]]
  seen.add(key(0, 0))
  while (queue.length) {
    const [i, j] = queue.pop()!
    const [ax, az] = [x + i * STEP, z + j * STEP]
    if (Math.hypot(ax - sx, az - sz) < STEP * 1.5) return true
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = key(i + di, j + dj)
      if (seen.has(k) || !isWalkable(zone, x + (i + di) * STEP, z + (j + dj) * STEP)) continue
      seen.add(k)
      queue.push([i + di, j + dj])
    }
  }
  return false
}
