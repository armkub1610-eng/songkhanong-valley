import { describe, expect, it } from 'vitest'
import { allScenes } from '../../src/farm2d/scenes'
import { hasMapArt, mapColor, toMap, MINIMAP } from '../../src/ui/minimap'

describe('แผนที่ย่อ', () => {
  it('ตำแหน่งในโลกตรงกับบนแผนที่ และไม่หลุดกรอบ', () => {
    for (const s of allScenes()) {
      const b = s.bounds, w = (b.x1 - b.x0) * MINIMAP.px, h = (b.z1 - b.z0) * MINIMAP.px
      expect(toMap(b, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)).toEqual([w / 2, h / 2])
      expect(toMap(b, b.x0 - 50, b.z1 + 50, 6)).toEqual([6, h - 6])
    }
  })
  it('ทุกโซนเห็นทาง น้ำ และหญ้าแยกสีกัน', () => {
    for (const s of allScenes()) {
      const seen = new Set<string>()
      for (let x = s.bounds.x0 + 0.5; x < s.bounds.x1; x++) for (let z = s.bounds.z0 + 0.5; z < s.bounds.z1; z++) seen.add(mapColor(s, x, z, 0))
      expect(seen.size, s.id).toBeGreaterThanOrEqual(3)
    }
  })
  it('มีภาพฉากจริงครบทุกโซน ทุกฤดู', () => {
    for (const s of allScenes()) for (const season of [0, 1, 2, 3]) expect(hasMapArt(s.id, season), `${s.id} ${season}`).toBe(true)
  })
})
