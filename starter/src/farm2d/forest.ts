// แนวป่ารอบโซน และกฎ "ต้นไม้สูงห้ามบัง": ทางออก จุดโผล่ ประตู และป้ายทุกจุดต้องมองเห็นตัวผู้เล่นเต็มตัว
import type { ZoneData } from '../world/types'
import { arrivalPoint, exitLine, zoneKeyOf } from '../world/travel'
import type { Prop } from './layout'
import { Land, type At, type Scene } from './scene'
import { FAIR_AT } from './scenes/festival'

/** พุ่มใบของต้นไม้ [ครึ่งกว้าง, สูง] (ม.) วัดจากภาพใน atlas */
export const CROWN: Record<string, [number, number]> = {
  apple: [2.6, 4.5], pine: [2, 5.6], willow: [2.8, 4.7], birch: [1.95, 5.4], blossom: [3.05, 5.5], maple: [2.6, 5.4], palm: [2.4, 5.2], koon: [5.6, 10.4], gold: [5.6, 10.4],
}
/** ของแต่งที่เปลี่ยนตามฤดูเพิ่มจาก SEASONAL (null = เก็บเข้าบ้าน) · พุ่มที่ชนได้ต้องเห็นเสมอ หน้าหนาวจึงเหลือพุ่มหิมะ ไม่หายไป */
export const SCENE_SEASONS: Record<string, (string | null)[]> = {
  'bush-yellow': ['bush-yellow', 'bush-yellow', 'bush-yellow', 'bush-green'],
  'bush-gold': ['bush-gold', 'bush-gold', 'bush-gold', 'bush-green'],
  towel: ['towel', 'towel', null, null],
  mushrooms: ['mushrooms', 'mushrooms', 'mushrooms', null],
}
/** ต้นไม้ที่ยืนหน้าจุดนี้แล้วพุ่มใบทับตัวคน (กว้าง 0.9 สูง 2 ม.) */
export const hides = (sprite: string, [tx, tz]: readonly [number, number], [x, z]: At): boolean => {
  const c = CROWN[sprite]
  return !!c && tz > z && tz - c[1] < z && Math.abs(tx - x) < c[0] + 0.3
}
/** จุดที่ห้ามบัง: ช่องทางออกตั้งแต่ปลายสะพานถึงจุดโผล่ จุดเริ่มของโซน และจุดยืนหน้าป้าย/ประตู */
export function clearSpots(zone: ZoneData): At[] {
  const out: At[] = [zone.spawn.at]
  for (const e of zone.exits) {
    const p = arrivalPoint(zone, e.to), line = exitLine(zone, e), side = e.edge === 'west' || e.edge === 'east'
    for (const k of [-1, -0.5, 0, 0.35, 0.7, 1, 1.4]) out.push(side ? [line + (p.x - line) * k, p.z] : [p.x, line + (p.z - line) * k])
  }
  for (const m of zone.markers ?? []) if (!m.key.startsWith('to-')) out.push([m.at[0], m.at[1] + 0.4])
  // หน้าเวทีวันงาน
  const key = zoneKeyOf(zone.id)
  if (key) { const [x, z] = FAIR_AT[key]; for (const u of [-2, 0, 2]) out.push([x + u, z + 2.2]) }
  return out
}
/** ต้นไม้ของแนวป่า (rng ต้องเป็นตัวตั้งต้นจาก seed ของฉาก): ต้นที่จะบังจุดห้ามบังกลายเป็นพุ่มเตี้ย */
export function forestProps(scene: Scene, rng: () => number, clear: At[]): Prop[] {
  const out: Prop[] = [], b = scene.bounds, forest = scene.forest
  // ศาลาป้ายรถเมล์กว้าง 4 ม.: เปิดโล่งทั้งหลัง
  const wide = scene.props.filter((p) => p.sprite === 'busstop').flatMap((p): At[] => [-2, 0, 2].map((u) => [p.at[0] + u, p.at[1]]))
  for (let z = b.z0 + 1; z < b.z1 + 1.5; z += 2.1)
    for (let x = b.x0; x < b.x1 + 1; x += 2.6) {
      const [px, pz] = [x + rng() * 1.7 - 0.8, z + rng() * 1.3 - 0.6]
      const d = scene.woods(px, pz)
      const pick = Math.floor(rng() * forest.length)
      if (d < 0) {
        // ชายป่า: ดอกไม้เตี้ยเป็นระยะ
        if (d > -2.6 && scene.path(px, pz) > 0.15 && scene.depth(px, pz) > 0.5 && scene.land(px, pz) === Land.grass && rng() < 0.6) out.push({ sprite: rng() < 0.5 ? 'bush-flower' : 'wild', at: [px, pz], sway: 0.6, shadow: 'round' })
        continue
      }
      const sprite = [...clear, ...wide].some((c) => hides(forest[pick], [px, pz], c)) ? 'bush-green' : forest[pick]
      out.push({ sprite, at: [px, pz], sway: 1, shadow: sprite.startsWith('bush') || sprite.startsWith('rock') ? 'round' : 'tree', foot: [0.5, 0.4] })
    }
  return out
}
