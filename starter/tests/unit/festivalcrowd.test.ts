// คนในงานเทศกาลทั้ง 20 งาน: คนที่ควรมายืนที่งานจริงตลอดเวลางาน และไม่ขวางทางหรือประตู
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FESTIVALS } from '../../src/data/festivals'
import { FESTIVAL_RULE, FESTIVAL_SPOT } from '../../src/data/festivalRules'
import { BUILDING, VILLAGER, VILLAGERS, ZONES, type ZoneKey } from '../../src/data/town'
import { fairBlocks } from '../../src/farm2d/scenes/festival'
import { festivalCrowd } from '../../src/sim/festival'
import { cellAt } from '../../src/sim/field'
import { routineAt } from '../../src/sim/routine'
import { buildingOpen, villagersInside, villagersOutside } from '../../src/sim/schedule'
import { isWalkable } from '../../src/world/geometry'
import { routePoints } from '../../src/world/routes'
import { arrivalPoint } from '../../src/world/travel'
import type { ZoneData } from '../../src/world/types'
import { getZone } from '../../src/world/zones'

const SEASONS = ['spring', 'summer', 'autumn', 'winter']
const dayOf = (f: (typeof FESTIVALS)[number], year = 1) => (year - 1) * 120 + SEASONS.indexOf(f.season) * 30 + f.day - 1
/** ทุกนาทีที่ 0 และ 30 ในเวลางาน รวมนาทีสุดท้าย */
const minutesOf = ([from, to]: [number, number]) => [...Array.from({ length: (to - from) * 2 }, (_, i) => from * 60 + i * 30), to * 60 - 1]
/** เดินจากจุดหนึ่งไปถึงจุดไหนได้บ้าง เมื่อทุกคนในงานเป็นของแข็ง (รัศมีคนยืน 0.35 + คนเดิน 0.3) */
function walkFrom(zone: ZoneData, people: [number, number][], from: [number, number]) {
  const STEP = 0.25
  const key = (i: number, j: number) => `${i},${j}`
  const ok = (x: number, z: number) => isWalkable(zone, x, z) && people.every(([a, b]) => Math.hypot(a - x, b - z) > 0.65)
  const seen = new Set([key(0, 0)])
  const queue: [number, number][] = [[0, 0]]
  while (queue.length) {
    const [i, j] = queue.pop()!
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = key(i + di, j + dj)
      if (seen.has(k) || !ok(from[0] + (i + di) * STEP, from[1] + (j + dj) * STEP)) continue
      seen.add(k)
      queue.push([i + di, j + dj])
    }
  }
  return (x: number, z: number, r = 0.5) => {
    const n = Math.ceil(r / STEP), [ci, cj] = [Math.round((x - from[0]) / STEP), Math.round((z - from[1]) / STEP)]
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (seen.has(key(ci + i, cj + j))) return true
    return false
  }
}

describe('คนในงานเทศกาล', () => {
  it('มีครบ 20 งาน', () => expect(FESTIVALS).toHaveLength(20))
  for (const f of FESTIVALS)
    for (const year of f.id === 'newyear' ? [1, 2] : [1])
      it(`${f.name} ปี ${year}: คนที่ควรมายืนที่งานครบตลอดเวลางาน`, () => {
        const { zone: key, hours } = FESTIVAL_RULE[f.id]
        const day = dayOf(f, year)
        const zone = getZone(ZONES[key].id)
        const season = VILLAGERS.filter((v) => (BUILDING[v.home].onlySeason ?? f.season) === f.season).map((v) => v.id)
        const crowd = festivalCrowd(day)
        // วันแรกของเกมร้านเปิด: คนเฝ้าร้านไม่มา · งานอื่นทุกคนที่อยู่เมืองฤดูนี้มา
        const onDuty = day === 0 ? season.filter((id) => BUILDING[VILLAGER[id].home].kind === 'shop' && !BUILDING[VILLAGER[id].home].closedDays.includes(0)) : []
        expect([...crowd].sort()).toEqual(season.filter((id) => !onDuty.includes(id)).sort())
        expect(crowd.length).toBeGreaterThanOrEqual(20)
        const [cx, cz] = FESTIVAL_SPOT[key]
        for (const m of minutesOf(hours)) {
          const here = villagersOutside(key, day, m, 'sun').map((v) => v.id)
          expect(crowd.filter((id) => !here.includes(id)), `${m / 60} น. ขาดใคร`).toEqual([])
          for (const id of crowd) expect(routineAt(VILLAGER[id], day, m, 'sun'), `${id} ${m / 60}`).toMatchObject({ kind: 'stay', seg: { spot: `fair:${id}` } })
          for (const [id, [x, z]] of routePoints(zone, crowd, day, m, 'sun')) expect(Math.hypot(x - cx, z - cz), `${id} ไกลจากงาน`).toBeLessThan(key === 'A' ? 19 : 12) // ฟาร์มยืนเรียงตามลานหน้าบ้าน ไม่เหยียบไร่
        }
      })
  it('วันแรกของเกม: ร้านที่เปิดทุกร้านยังมีคนเฝ้า', () => {
    for (const h of [9, 10.5, 11.5, 13.5])
      for (const b of Object.values(BUILDING)) if (b.kind === 'shop' && buildingOpen(b, 0, h * 60)) expect(villagersInside(b.id, 0, h * 60, 'sun').length, `${b.id} ${h}`).toBeGreaterThan(0)
  })
  for (const key of [...new Set(FESTIVALS.map((f) => FESTIVAL_RULE[f.id].zone))] as ZoneKey[])
    it(`${ZONES[key].name}: คนเต็มงานไม่ขวางทางเดิน ประตู ป้าย หรือทางออก`, () => {
      const base = getZone(ZONES[key].id)
      const zone: ZoneData = { ...base, blocks: [...(base.blocks ?? []), ...fairBlocks(key)] }
      const f = FESTIVALS.find((x) => FESTIVAL_RULE[x.id].zone === key && x.season === 'summer') ?? FESTIVALS.find((x) => FESTIVAL_RULE[x.id].zone === key)!
      const day = dayOf(f, 2)
      const pts = [...routePoints(base, VILLAGERS.filter((v) => festivalCrowd(day).includes(v.id)).map((v) => v.id), day, FESTIVAL_RULE[f.id].hours[0] * 60 + 30, 'sun')]
      const people = pts.map(([, p]) => p)
      pts.forEach(([id, p], i) => {
        expect(isWalkable(zone, ...p), `${id} ยืนทับของ`).toBe(true)
        for (const q of people.slice(i + 1)) expect(Math.hypot(p[0] - q[0], p[1] - q[1]), id).toBeGreaterThanOrEqual(1.5)
        for (const m of zone.markers ?? []) if (m.action) expect(Math.hypot(p[0] - m.at[0], p[1] - m.at[1]), `${id} ทับ ${m.key}`).toBeGreaterThan(1.4)
        if (zone.field) expect(cellAt(...p), `${id} เหยียบไร่`).toBeNull()
        for (const plot of zone.plots) expect(Math.hypot(p[0] - plot.at[0], p[1] - plot.at[1]), `${id} ทับแปลง`).toBeGreaterThan(0.9)
      })
      const starts = zone.exits.map((e) => arrivalPoint(zone, e.to))
      const empty = walkFrom(zone, [], [starts[0].x, starts[0].z])
      const full = walkFrom(zone, people, [starts[0].x, starts[0].z])
      const goals: [string, number, number][] = [...starts.map((s, i): [string, number, number] => [zone.exits[i].to, s.x, s.z]), ['จุดร่วมงาน', ...FESTIVAL_SPOT[key]], ...(zone.markers ?? []).filter((m) => m.action).map((m): [string, number, number] => [m.key, m.at[0], m.at[1] + 0.8])]
      for (const [name, x, z] of goals) if (empty(x, z)) expect(full(x, z), `ไปไม่ถึง ${name}`).toBe(true)
    })
})

describe('ชื่องานและคำบอกสถานที่ตรงกับโซนใน map-v5.json', () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../docs/${f}`, import.meta.url), 'utf8'))
  const zones: Record<string, string> = read('map-v5.json').festivals
  const texts: Record<string, { announce: string }> = read('content/festivals.json')
  const letters: { trigger: { festival?: string }; text: string }[] = read('content/letters.json')
  /** คำในข้อความ → โซนที่หมายถึง */
  const WORDS: [RegExp, string][] = [
    [/ลานเทศกาล|ที่ลาน/, 'F'],
    [/ลำธาร|น้ำพุร้อน/, 'B'],
    [/ริมบึง|เนิน/, 'H'],
    [/หาด/, 'E'],
    [/ทุ่ง/, 'C'],
    [/โบสถ์/, 'D'],
    [/หน้าบ้านคนที่/, 'A'],
  ]
  for (const f of FESTIVALS)
    it(f.name, () => {
      expect(FESTIVAL_RULE[f.id].zone).toBe(zones[f.id])
      const all = [f.name, texts[f.id].announce, ...letters.filter((l) => l.trigger.festival === f.id).map((l) => l.text)]
      for (const text of all) for (const [word, zone] of WORDS) if (word.test(text)) expect(zone, text).toBe(zones[f.id])
    })
})
