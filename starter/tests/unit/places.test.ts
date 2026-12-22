// จุดเกิดฉากเรื่องต้องเดินไปถึงได้จริงในฉากปัจจุบัน (ยอดเนินเคยชี้ตำแหน่งแผนที่เก่า 22 ธ.ค. 2026)
import { describe, expect, it } from 'vitest'
import { SCENE_PLACE } from '../../src/data/romance'
import { isWalkable } from '../../src/world/geometry'
import { getZone } from '../../src/world/zones'

const MARKER: Record<string, string> = { ลานกลางเมือง: 'plaza', ท่าเรือเมือง: 'door:pier', บ่อน้ำอุ่น: 'hotspring', ยอดเนิน: 'summit', ยอดเนินเมเปิล: 'summit', บึงบัวสาย: 'lotus-pond', ทุ่งโคลเวอร์: 'pasture' }
const S = 0.5
function reach(id: string): Set<string> {
  const z = getZone(id)
  const start = z.spawn.at.map((v) => Math.round(v / S) * S)
  const seen = new Set([start.join()])
  const q = [start]
  while (q.length) {
    const [x, y] = q.pop()!
    for (const [a, b] of [[S, 0], [-S, 0], [0, S], [0, -S]]) {
      const n = [x + a, y + b]
      if (seen.has(n.join()) || !isWalkable(z, n[0], n[1])) continue
      seen.add(n.join())
      q.push(n)
    }
  }
  return seen
}
describe('สถานที่ในเนื้อเรื่อง', () => {
  for (const [name, p] of Object.entries(SCENE_PLACE)) {
    if (!('zone' in p) || !p.zone) continue
    it(`${name}: เดินถึง และป้ายอยู่ในระยะ`, () => {
      const near = [...reach(p.zone!)].some((k) => {
        const [x, z] = k.split(',').map(Number)
        return Math.hypot(x - p.at![0], z - p.at![1]) < 1.5
      })
      expect(near).toBe(true)
      const m = MARKER[name] && getZone(p.zone!).markers!.find((k) => k.key === MARKER[name])
      if (m) expect(Math.hypot(m.at[0] - p.at![0], m.at[1] - p.at![1])).toBeLessThan(p.range! - 1)
    })
  }
  it('ขึ้นไปยืนบนศาลายอดเนินได้', () => expect(reach('z05-nipa-forest').has('-23,-10.5')).toBe(true))
})
