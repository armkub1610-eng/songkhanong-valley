// ทางเชื่อมตรงกับทิศบนแผนที่ (เจ้าของเกมบอกเดินแล้วงง 22 ธ.ค. 2026)
import { describe, expect, it } from 'vitest'
import { ZONES, type ZoneKey } from '../../src/data/town'
import { MAP_AREA } from '../../src/ui/map'
import { getZone } from '../../src/world/zones'
import { routeTo } from '../../src/world/travel'

const mid = (k: ZoneKey) => [(MAP_AREA[k][0] + MAP_AREA[k][2]) / 2, (MAP_AREA[k][1] + MAP_AREA[k][3]) / 2]
const KEYS = Object.keys(ZONES) as ZoneKey[]
const keyOf = (id: string) => KEYS.find((k) => ZONES[k].id === id)!

describe('ทางเชื่อม 8 โซน', () => {
  it('ฟาร์มออกได้ 3 ทาง: เมือง ธารน้ำพุร้อน ทุ่งโคลเวอร์', () => {
    for (const k of ['B', 'C', 'D'] as const) expect(routeTo(ZONES.A.id, ZONES[k].id, getZone), k).toHaveLength(1)
    expect(Object.fromEntries(getZone(ZONES.A.id).exits.map((e) => [e.edge, keyOf(e.to)]))).toEqual({ west: 'D', east: 'B', south: 'C' })
  })
  it('ออกทางไหน แผนที่ก็อยู่ทางนั้น และทุกโซนถึงกันไม่เกิน 5 ทอด (หาด → ยอดเนิน)', () => {
    for (const k of KEYS) {
      for (const e of getZone(ZONES[k].id).exits) {
        const [ax, ay] = mid(k)
        const [bx, by] = mid(keyOf(e.to))
        const d = e.edge === 'west' ? ax - bx : e.edge === 'east' ? bx - ax : e.edge === 'north' ? ay - by : by - ay
        expect(d, `${k} ${e.edge} → ${e.to}`).toBeGreaterThan(0)
      }
      for (const j of KEYS) expect(routeTo(ZONES[k].id, ZONES[j].id, getZone)!.length).toBeLessThanOrEqual(5)
    }
  })
})
