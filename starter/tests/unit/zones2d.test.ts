// ทุกโซนที่มีฉาก 2D: เดินถึงทุกประตู ทางออก และชาวบ้านทุกคน ทางออกโยงกันสองทาง ภาพครบ
import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BUILDINGS, VILLAGERS } from '../../src/data/town'
import { allScenes } from '../../src/farm2d/scenes'
import { roomScenes } from '../../src/farm2d/scenes/rooms'
import { arrivalPoint, exitLine, standPoints } from '../../src/world/travel'
import { getZone } from '../../src/world/zones'
import { reachable } from './farm2dWalk'

const dir = new URL('../../src/farm2d/assets/', import.meta.url)
const frames = Object.assign({}, ...readdirSync(dir).filter((f) => /^atlas.*\.json$/.test(f)).map((f) => (JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as { frames: object }).frames)) as Record<string, unknown>

for (const scene of [...allScenes(), ...roomScenes()])
  describe(`ฉาก 2D ${scene.id}`, () => {
    const zone = getZone(scene.id)
    const walk = reachable(zone)
    const solid = [...zone.water, ...(zone.blocks ?? [])]
    const inside = (x: number, z: number, pad = 0) => solid.some((r) => Math.abs(x - r.at[0]) < r.size[0] / 2 + pad && Math.abs(z - r.at[1]) < r.size[1] / 2 + pad)
    it('เป็นฉากแบน จุดเริ่มว่าง', () => {
      expect(zone.flat).toBe(true)
      expect(inside(...zone.spawn.at, 0.25)).toBe(false)
    })
    it('เดินถึงทุกจุดใช้งาน', () => {
      expect((zone.markers ?? []).filter((m) => !walk.near(m.at[0], m.at[1], 1.4)).map((m) => m.key)).toEqual([])
    })
    it('ชาวบ้านทุกคนยืนบนพื้นว่างที่เดินไปหาได้', () => {
      expect([...standPoints(zone, zone.building ? BUILDINGS.find((b) => b.id === zone.building)?.residents ?? [] : VILLAGERS.map((v) => v.id))].filter(([, [x, z]]) => inside(x, z) || !walk.near(x, z, 1.2))).toEqual([])
    })
    it('ทุกทางออกเดินถึง มีทางกลับ และจุดโผล่ไม่ติดของ', () => {
      for (const e of zone.exits) {
        const line = exitLine(zone, e)
        const mid = (e.span[0] + e.span[1]) / 2
        const at: [number, number] = e.edge === 'north' || e.edge === 'south' ? [mid, line] : [line, mid]
        expect(walk.near(...at, 1.3), `ออกไป ${e.to}`).toBe(true)
        expect(getZone(e.to).exits.some((b) => b.to === zone.id), `กลับจาก ${e.to}`).toBe(true)
        const { x, z } = arrivalPoint(zone, e.to)
        expect(inside(x, z, 0.25), `โผล่จาก ${e.to}`).toBe(false)
        expect(walk.near(x, z, 0.6), `เดินต่อจาก ${e.to}`).toBe(true)
      }
    })
    it('ของทุกชิ้นมีภาพ', () => {
      const has = (s: string) => [s, `${s}.top`, `${s}@0`, `${s}@0.top`].some((n) => n in frames)
      expect([...new Set([...scene.props.map((p) => p.sprite), ...scene.forest])].filter((s) => !has(s) && !['chest', 'tap', 'house', 'shop-shelf-3', 'shop-shelf-5'].includes(s))).toEqual([])
    })
  
  it('อาคารทุกหลังมีภาพหน้าหนาว ขนาดและจุดยึดเท่าภาพเดิม (ประตู แสงหน้าต่าง กรอบชนใช้ค่าเดิม)', () => {
    const all = frames as Record<string, { w: number; h: number; ax: number; ay: number }>
    const buildings = Object.keys(all).filter((n) => /^(house-\d|b-[a-z0-9]+|barn|coop|gatehut|doghouse|busstop)$/.test(n) && n !== 'b-icecave') // ถ้ำน้ำแข็งมีหิมะในภาพเดิม
    expect(buildings.length).toBeGreaterThan(25)
    for (const n of buildings) expect(all[`${n}@w`] ?? all[`${n}@3@w`], n).toMatchObject({ w: all[n].w, h: all[n].h, ax: all[n].ax, ay: all[n].ay })
  })
})
