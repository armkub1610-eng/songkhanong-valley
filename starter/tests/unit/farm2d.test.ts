// ฟาร์ม 2D (remodel-2d-farm): ผังต้องเดินได้จริง ไม่มีใครยืนในน้ำหรือในอาคาร และช่องภาพครบ
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { TOOL_USE } from '../../src/data/controls'
import { FIELD } from '../../src/data/farm'
import { VILLAGERS } from '../../src/data/town'
import { BRIDGES, PROPS } from '../../src/farm2d/layout'
import { cellOfPlot, reachable } from './farm2dWalk'
import { farm2dZone as zone } from '../../src/world/farm2dZone'
import { standPoints } from '../../src/world/travel'
import { getZone, useFlatFarm } from '../../src/world/zones'

const atlas = JSON.parse(readFileSync(new URL('../../src/farm2d/assets/atlas.json', import.meta.url), 'utf8')) as { frames: Record<string, unknown> }
const solid = [...zone.water, ...(zone.blocks ?? [])]
const inside = (x: number, z: number, pad = 0) => solid.some((r) => Math.abs(x - r.at[0]) < r.size[0] / 2 + pad && Math.abs(z - r.at[1]) < r.size[1] / 2 + pad)
const walk = reachable(zone)

describe('ผังฟาร์ม 2D', () => {
  it('ชาวบ้านทุกคนยืนบนพื้นว่างที่เดินไปหาได้', () => {
    const bad = [...standPoints(zone, VILLAGERS.map((v) => v.id))].filter(([, [x, z]]) => inside(x, z) || !walk.near(x, z, 1.2))
    expect(bad).toEqual([])
  })
  it('เดินจากหน้าบ้านถึงทุกจุดใช้งาน ทางออก และแปลงทั้งสี่ฝั่ง', () => {
    const far = (zone.markers ?? []).filter((m) => !walk.near(m.at[0], m.at[1], 1.4)).map((m) => m.key)
    expect(far).toEqual([])
    for (const b of BRIDGES) expect(walk.near((b.deck.x0 + b.deck.x1) / 2, (b.deck.z0 + b.deck.z1) / 2, 0.8), b.key).toBe(true)
    for (const [c, r] of [[0, 0], [FIELD.cols - 1, 0], [0, FIELD.rows - 1], [FIELD.cols - 1, FIELD.rows - 1]]) expect(walk.near(...cellOfPlot(c, r), 0.8), `${c}-${r}`).toBe(true)
  })
  it('จุดเริ่มไม่อยู่ในของแข็ง', () => expect(inside(...zone.spawn.at, 0.25)).toBe(false))
  it('ของทุกชิ้นในผังมีภาพใน atlas หรือวาดด้วยโค้ด', () => {
    const code = ['chest', 'tap', 'house']
    const has = (s: string) => [s, `${s}.top`, `${s}@0`, `${s}@0.top`].some((n) => n in atlas.frames)
    const miss = PROPS.map((p) => p.sprite).filter((s) => !has(s) && !code.includes(s))
    expect([...new Set(miss)]).toEqual([])
    for (const s of ['koon', 'apple', 'pine', 'willow', 'birch', 'blossom', 'bush-flower', 'bush-green', 'wild', 'lotus']) for (const k of [0, 1, 2, 3]) expect(`${s}@${k}` in atlas.frames || `${s}@${k}.top` in atlas.frames, `${s} ฤดู ${k}`).toBe(true)
    for (const n of [1, 2, 3]) expect(`house-${n}` in atlas.frames).toBe(true)
  })
  it('แผ่นภาพผู้เล่นครบสามขนาดเป้และครบท่าที่เกมใช้', () => {
    for (const id of ['player', 'player-medium', 'player-large']) {
      const base = new URL(`../../src/farm2d/assets/actors/${id}`, import.meta.url)
      expect(existsSync(new URL(base.href + '.webp'))).toBe(true)
      const m = JSON.parse(readFileSync(new URL(base.href + '.json'), 'utf8')) as { rows: number; clips: Record<string, unknown> }
      expect(m.rows % 8).toBe(0)
      for (const c of ['idle', 'walk', 'run', 'hoe', 'can', 'harvest', 'axe', 'hammer', 'sickle', 'fish', 'carry', 'charge-hoe', 'charge-can', 'charge-sickle', 'gift', 'pet', 'sleep', 'tired']) expect(c in m.clips, `${id} ${c}`).toBe(true)
    }
  })
  it('ท่าเหวี่ยงทุกเครื่องมือ: ภาพกระทบช่องเริ่มตรงเวลาที่ผลเกิด และจบใน 0.58 วินาที', () => {
    for (const size of ['player', 'player-medium', 'player-large']) {
      const m = JSON.parse(readFileSync(new URL(`../../src/farm2d/assets/actors/${size}.json`, import.meta.url), 'utf8'))
      expect(m.cols * m.cell).toBeLessThanOrEqual(4096)
      expect(m.rows * m.cell).toBeLessThanOrEqual(4096)
      for (const c of ['hoe', 'can', 'axe', 'hammer', 'sickle']) {
        const { at, frames } = m.clips[c]
        expect(at).toHaveLength(frames)
        expect(at[4]).toBeCloseTo(TOOL_USE.duration - TOOL_USE.applyAt, 5)
        expect(at.at(-1)).toBeLessThan(TOOL_USE.duration)
      }
    }
  })
  it('ฉาก 3D เดิมยังเรียกได้ (?render=3d)', () => {
    useFlatFarm(false)
    expect(getZone('z01-farm').flat).toBeUndefined()
    useFlatFarm(true)
    expect(getZone('z01-farm').flat).toBe(true)
  })
})
