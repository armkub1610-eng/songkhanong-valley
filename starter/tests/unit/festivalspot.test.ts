// จุดร่วมงานเทศกาลต้องยืนได้จริงในทุกโซน และไม่ทับประตู ทางออก หรือจุดกดใช้อื่น
import { describe, expect, it } from 'vitest'
import { ZONES, type ZoneKey } from '../../src/data/town'
import { FESTIVAL_SPOT } from '../../src/systems/festival'
import { isWalkable } from '../../src/world/geometry'
import { getZone } from '../../src/world/zones'

describe('จุดร่วมงานเทศกาล', () => {
  for (const key of Object.keys(FESTIVAL_SPOT) as ZoneKey[])
    it(`โซน ${key}`, () => {
      const zone = getZone(ZONES[key].id)
      const [x, z] = FESTIVAL_SPOT[key]
      // ที่ว่างรอบจุดอย่างน้อย 1 เมตร (ต้นไม้ที่ย้ายมาใหม่ต้องไม่ขึ้นทับ)
      for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) expect(isWalkable(zone, x + dx, z + dz), `${dx},${dz}`).toBe(true)
      for (const m of zone.markers ?? []) if (m.action) expect(Math.hypot(m.at[0] - x, m.at[1] - z), m.key).toBeGreaterThan(1.5)
    })
})
