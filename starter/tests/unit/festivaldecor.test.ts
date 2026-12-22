// ของตกแต่งวันงานเทศกาล: ขึ้นถูกวันถูกโซน เสาไม่ทับของเดิม ไม่ขวางจุดร่วมงาน ทางออก หรือที่ยืนของชาวบ้าน
import { describe, expect, it } from 'vitest'
import { FESTIVALS } from '../../src/data/festivals'
import { FESTIVAL_RULE } from '../../src/data/festivalRules'
import { ZONES, type ZoneKey } from '../../src/data/town'
import { sceneOf } from '../../src/farm2d/scenes'
import { fairBlocks } from '../../src/farm2d/scenes/festival'
import atlas from '../../src/farm2d/assets/atlas.json'
import { festivalCrowd } from '../../src/sim/festival'
import { FESTIVAL_SPOT } from '../../src/systems/festival'
import { dressZone } from '../../src/world/fair'
import { isWalkable } from '../../src/world/geometry'
import { standPoints } from '../../src/world/travel'
import { getZone } from '../../src/world/zones'

const SEASONS = ['spring', 'summer', 'autumn', 'winter']
const dayOf = (f: (typeof FESTIVALS)[number]) => SEASONS.indexOf(f.season) * 30 + f.day - 1
const plainDay = 1 // ใบไม้ผลิวันที่ 2 ไม่มีงาน

describe('ของตกแต่งงานเทศกาล', () => {
  it('มีภาพครบ 4 ฤดู', () => {
    for (const n of ['flags', 'post', 'stage']) for (let s = 0; s < 4; s++) expect(atlas.frames).toHaveProperty([`fest-${n}@${s}`])
  })
  it('ขึ้นเฉพาะโซนที่จัดงาน และเก็บกลับเหมือนเดิม', () => {
    for (const f of FESTIVALS)
      for (const key of Object.keys(ZONES) as ZoneKey[]) {
        const zone = getZone(ZONES[key].id)
        const [blocks, scene] = [zone.blocks!.length, sceneOf(zone.id)]
        const here = FESTIVAL_RULE[f.id].zone === key
        expect(dressZone(zone, dayOf(f)), `${f.id} ${key}`).toBe(here)
        expect(sceneOf(zone.id)!.props.some((p) => p.sprite === 'fest-stage')).toBe(here)
        expect(dressZone(zone, dayOf(f))).toBe(false)
        dressZone(zone, plainDay)
        expect(zone.blocks!.length).toBe(blocks)
        expect(sceneOf(zone.id)).toBe(scene)
      }
  })
  for (const f of FESTIVALS)
    it(`${f.name}: เดินได้รอบงาน`, () => {
      const key = FESTIVAL_RULE[f.id].zone
      const zone = getZone(ZONES[key].id)
      const posts = fairBlocks(key)
      for (const b of posts) for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0, 0.5]) expect(isWalkable(zone, b.at[0] + u * b.size[0], b.at[1] + v * b.size[1]), 'เสาทับของเดิม').toBe(true)
      dressZone(zone, dayOf(f))
      const [x, z] = FESTIVAL_SPOT[key]
      for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) expect(isWalkable(zone, x + dx, z + dz)).toBe(true)
      for (const [id, at] of standPoints(zone, festivalCrowd(dayOf(f)))) for (const b of posts) expect(Math.max(Math.abs(at[0] - b.at[0]) - b.size[0] / 2, Math.abs(at[1] - b.at[1]) - b.size[1] / 2), id).toBeGreaterThan(0.1)
      for (const m of zone.markers ?? []) if (m.action) for (const b of posts) expect(Math.hypot(m.at[0] - b.at[0], m.at[1] - b.at[1]), m.key).toBeGreaterThan(0.8)
      dressZone(zone, plainDay)
    })
})
