// เหมือง 2 แห่ง แห่งละ 30 ชั้น (HARVEST_PLAN 9.3) — ผังหินของชั้นตรงกับโมเดล mines/<id> (มีเทสต์คุม)
import { HITS, MINE, ORES, type MineId } from '../data/gather'
import { createRng, hashSeed } from './rng'

export interface Rock {
  id: string
  x: number
  z: number
  /** แร่ในหิน (null = หินธรรมดา) */
  ore: number | null
}
export interface MineLayout {
  ladder: [x: number, z: number]
  pit: [x: number, z: number]
  rocks: Rock[]
}
// สูตรเดียวกับโมเดล (src/art/models/venues.ts) เพื่อให้หินที่เห็นตรงกับหินที่ทุบได้
const rand = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}
export function mineLayout(level: number, seed: number): MineLayout {
  const depth = Math.min(1, (level - 1) / 29)
  const { cols, rows } = MINE.cells
  const cells: [number, number][] = []
  for (let gx = 0; gx < cols; gx++) for (let gz = 0; gz < rows; gz++) cells.push([-5 + gx * 2, -3.6 + gz * 1.8])
  const order = cells.map((_, i) => i).sort((a, b) => rand(seed * 7 + a) - rand(seed * 7 + b))
  const best = Math.min(4, Math.floor(depth * 4.99))
  return {
    ladder: cells[order[0]],
    pit: cells[order[1]],
    rocks: order.slice(2, 14 + Math.floor(depth * 6)).map((ci) => ({
      id: `r${ci}`,
      x: cells[ci][0] + (rand(ci) - 0.5) * 0.5,
      z: cells[ci][1] + (rand(ci + 5) - 0.5) * 0.4,
      ore: rand(seed * 13 + ci) > 0.55 ? Math.max(0, best - Math.floor(rand(ci + seed) * 2)) : null,
    })),
  }
}

/** seed ของชั้น: วันเดียวกันเข้าครั้งที่เท่ากันได้ผังเดิม เข้าใหม่ได้ผังใหม่ */
export const mineSeed = (weatherSeed: number, day: number, visit: number, mine: MineId, level: number): number => hashSeed('mine', weatherSeed, day, visit, mine, level) % 997
export const rockHits = (hammerLevel: number): number => HITS.rock[hammerLevel]

/** ของที่ได้จากหินก้อนนี้ */
export function rockDrop(mine: MineId, rock: Rock, seed: number): string | null {
  const r = createRng(hashSeed('drop', mine, seed, rock.id))
  const roll = r.next()
  if (rock.ore === null) return roll < MINE.scrapChance ? ORES[0].id : null
  if (mine === 'tide' && roll < MINE.specialChance) return r.next() < 0.5 ? 'flake' : 'shimmer'
  return ORES[rock.ore].id
}
/** ลงหลุม: ปกติลง 1 ชั้น บางครั้งตกหลายชั้น */
export function descend(level: number, seed: number): number {
  const r = createRng(hashSeed('fall', seed, level))
  return Math.min(MINE.floors, level + (r.next() < MINE.fallChance ? 2 + r.int(MINE.fallMax - 1) : 1))
}
/** ชั้นที่เลือกเริ่มได้: 1 และทุก 5 ชั้นที่เคยลงถึง (ไม่เกิน 25) */
export const startFloors = (deepest: number): number[] => [1, ...[5, 10, 15, 20, 25].filter((f) => deepest >= f)]
