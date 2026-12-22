// ข้อมูลที่ผูกกับแผนที่ 8 โซน (docs/GAME_V5.md ข้อ 5): จุดตกปลา ฉากหัวใจ งานเทศกาล และตำแหน่งในเซฟเก่า
import { describe, expect, it } from 'vitest'
import { FISH_SPOTS, STUMP } from '../../src/data/gather'
import { SCENE_PLACE } from '../../src/data/romance'
import { ZONES, type ZoneKey } from '../../src/data/town'
import { createNewGame } from '../../src/sim/state'
import { toSave, validateSave } from '../../src/sim/save'
import { FESTIVAL_SPOT } from '../../src/systems/festival'
import { reachable } from '../../src/world/reach'
import { getZone } from '../../src/world/zones'

describe('ข้อมูลตามแผนที่ v5', () => {
  it('จุดตกปลาในฉากกับในข้อมูลตรงกันทุกจุด', () => {
    const inScene = Object.values(ZONES).flatMap((z) => (getZone(z.id).markers ?? []).filter((m) => m.action === 'fish').map((m) => `${z.id}:${m.key}`))
    expect(Object.keys(FISH_SPOTS).filter((k) => !k.startsWith('in:')).sort()).toEqual(inScene.sort())
  })
  it('จุดฉากหัวใจและจุดร่วมงานเทศกาลเดินไปถึงได้', () => {
    const bad: string[] = []
    for (const [name, p] of Object.entries(SCENE_PLACE)) if ('at' in p && p.at && !p.zone.startsWith('in:') && !reachable(getZone(p.zone), p.at[0], p.at[1])) bad.push(name)
    for (const [k, at] of Object.entries(FESTIVAL_SPOT)) if (!reachable(getZone(ZONES[k as ZoneKey].id), at[0], at[1])) bad.push(`เทศกาล ${k}`)
    expect(bad).toEqual([])
  })
  it('ป่าเมเปิลมีท่อนไม้ให้ผ่า', () => {
    expect(getZone(STUMP.zone).markers!.filter((m) => m.key.startsWith('stump:')).length).toBeGreaterThan(0)
  })
  it('reachable: จุดเกิดของทุกโซนถึง นอกแผนที่ไม่ถึง', () => {
    for (const z of Object.values(ZONES)) {
      const zone = getZone(z.id)
      expect(reachable(zone, ...zone.spawn.at), z.id).toBe(true)
      expect(reachable(zone, 500, 500), z.id).toBe(false)
    }
  })
  it('ของบนพื้นอยู่ในเซฟ รายการเสียถูกทิ้งโดยเซฟยังเปิดได้', () => {
    const g = createNewGame([], 'z01-farm', -1, 2, 77)
    const ok = { zone: ZONES.A.id, id: 'radish', count: 3, x: 1, z: 2 }
    const load = (s: unknown) => validateSave(JSON.parse(JSON.stringify(toSave(s as typeof g)))).state.ground
    expect(load({ ...g, ground: [ok, { zone: 5 }, { ...ok, count: -1 }] })).toEqual([ok])
    expect(load(g)).toBeUndefined()
  })
})
