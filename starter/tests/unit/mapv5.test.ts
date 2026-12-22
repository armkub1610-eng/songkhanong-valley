// ตัวตรวจแผนที่ v5 (docs/GAME_V5.md, docs/map-v5.json): เริ่มทำงานเองเมื่อมีโซน z03-plaza
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { FESTIVAL_RULE } from '../../src/data/festivalRules'
import { SCENE_PLACE } from '../../src/data/romance'
import { GATE_PLAN } from '../../src/data/story'
import { BUILDING, ZONES } from '../../src/data/town'
import { sceneOf } from '../../src/farm2d/scenes'
import { getZone } from '../../src/world/zones'

interface Spec { zones: Record<string, { id: string; name: string; exits: Record<string, string>; buildings: string[] }>; townLoop: { west: number; east: number; north: number; south: number }; townNorthRow: string[]; townSouthRow: string[]; festivals: Record<string, string>; hours: Record<string, [number, number, string[]]>; places: Record<string, string>; gates: string[] }
const spec = JSON.parse(readFileSync(path.resolve(__dirname, '../../../docs/map-v5.json'), 'utf8')) as Spec
const zones = Object.entries(spec.zones)
const OPPOSITE: Record<string, string> = { north: 'south', south: 'north', east: 'west', west: 'east' }
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const doorOf = (id: string, b: string) => getZone(id).markers?.find((m) => m.key === `door:${b}`)

it('ข้อมูลกลางไม่ขัดกันเอง: ทุกทางมีทางกลับฝั่งตรงข้าม', () => {
  for (const [key, z] of zones) for (const [edge, to] of Object.entries(z.exits)) expect(spec.zones[to].exits[OPPOSITE[edge]], `${key} ${edge} ${to}`).toBe(key)
  const all = zones.flatMap(([, z]) => z.buildings)
  expect(new Set(all).size).toBe(all.length)
  expect(Object.keys(BUILDING).filter((b) => !all.includes(b))).toEqual([])
  expect(Object.keys(spec.festivals).sort()).toEqual(Object.keys(FESTIVAL_RULE).sort())
})

describe.skipIf(!sceneOf('z03-plaza'))('แผนที่ v5', () => {
  it('ทางออกของทุกโซนตรงสเปก ทั้งจำนวน ฝั่ง และปลายทาง', () => {
    for (const [key, z] of zones) expect(getZone(z.id).exits.map((e) => `${e.edge}>${e.to}`).sort(), key).toEqual(Object.entries(z.exits).map(([edge, to]) => `${edge}>${spec.zones[to].id}`).sort())
  })
  it('อาคารอยู่ถูกโซน มีประตูในฉากเดียว และข้อมูลตรงกัน', () => {
    for (const [key, z] of zones) {
      expect((ZONES as Record<string, { id: string; name: string }>)[key]).toEqual({ id: z.id, name: z.name })
      for (const b of z.buildings) {
        expect(BUILDING[b].zone, b).toBe(key)
        for (const [k, other] of zones) expect(!!doorOf(other.id, b), `ประตู ${b} ใน ${k}`).toBe(k === key)
      }
    }
  })
  it('เมืองเรียงร้านตามสเปก และถนนวนเดินได้ครบรอบ', () => {
    const id = spec.zones.D.id, xs = (row: string[]) => row.map((b) => doorOf(id, b)!.at[0])
    for (const row of [spec.townNorthRow, spec.townSouthRow]) expect(xs(row)).toEqual([...xs(row)].sort((a, b) => a - b))
    const s = sceneOf(id)!, { west, east, north, south } = spec.townLoop, off: string[] = []
    for (let x = west; x <= east; x++) for (const z of [north, south]) if (s.path(x, z) > 0) off.push(`${x},${z}`)
    for (let z = north; z <= south; z++) for (const x of [west, east]) if (s.path(x, z) > 0) off.push(`${x},${z}`)
    expect(off).toEqual([])
  })
  it('เทศกาล ฉากหัวใจ และประตูน้ำอยู่ถูกโซน', () => {
    for (const [id, zone] of Object.entries(spec.festivals)) expect(FESTIVAL_RULE[id].zone, id).toBe(zone)
    for (const [place, zone] of Object.entries(spec.places)) {
      const at = SCENE_PLACE[place]
      expect('building' in at ? BUILDING[at.building].zone : at.zone, place).toBe('building' in at ? zone : spec.zones[zone].id)
    }
    expect(GATE_PLAN.map((g) => g.zone)).toEqual(spec.gates.map((k) => spec.zones[k].id))
  })
  it('เวลาเปิดปิดร้านตรงสเปก', () => {
    for (const [b, [open, close, closed]] of Object.entries(spec.hours)) expect([BUILDING[b].open, BUILDING[b].close, BUILDING[b].closedDays.map((d) => DAYS[d])], b).toEqual([open, close, closed])
  })
})
