// ไร่ตาราง 36×28 ของสวนกลาง (HARVEST_PLAN 6.1): ไถได้ทุกช่องที่ไม่ใช่คูน้ำ (884) วันแรกถางไว้ 6×6 ที่เหลือรกแบบสุ่ม (seeded) — ฟังก์ชันล้วน
// ช่องหนึ่งช่องใช้ PlotState ชุดเดียวกับแปลงเดิม กติกาเครื่องมือ/พืชทั้งหมด (sim/farm, sim/crops) จึงใช้ได้ทันที
import { FIELD, LEGACY_PLOTS } from '../data/farm'
import { createPlot, type Debris, type PlotState } from './plot'
import { createRng, hashSeed } from './rng'

const between = (v: number, r: readonly [number, number]) => v >= r[0] && v <= r[1]
const isMoat = (col: number, row: number) => between(col, FIELD.moatCols) || between(row, FIELD.moatRows)

export const cellId = (col: number, row: number): string => `f${col}-${row}`
export const cellIndex = (col: number, row: number): number => row * FIELD.cols + col
export const inField = (col: number, row: number): boolean => Number.isInteger(col) && Number.isInteger(row) && col >= 0 && row >= 0 && col < FIELD.cols && row < FIELD.rows

/** ช่องนี้ไถได้ไหม (อยู่ในตารางและไม่ใช่คูน้ำ) */
export const isTillable = (col: number, row: number): boolean => inField(col, row) && !isMoat(col, row)
/** ช่องนี้เดินได้ไหม (ผืนดินหรือสะพาน) */
export const isFieldWalkable = (col: number, row: number): boolean =>
  isTillable(col, row) || (inField(col, row) && FIELD.bridges.some((b) => between(col, b.cols) && between(row, b.rows)))

/** จำนวนช่องที่ไถได้ */
export const FIELD_SIZE = (() => {
  let n = 0
  for (let r = 0; r < FIELD.rows; r++) for (let c = 0; c < FIELD.cols; c++) if (isTillable(c, r)) n++
  return n
})()

export function cellOf(id: string): { col: number; row: number } | null {
  const m = /^f(\d+)-(\d+)$/.exec(id)
  if (!m) return null
  const col = Number(m[1])
  const row = Number(m[2])
  return isTillable(col, row) ? { col, row } : null
}

/** ผืนที่ช่องนี้อยู่ (0–3): ซ้ายบน ขวาบน ซ้ายล่าง ขวาล่าง — ผืนละ 17×13 */
export const bedOf = (col: number, row: number): number => (col < FIELD.cols / 2 ? 0 : 1) + (row < FIELD.rows / 2 ? 0 : 2)

/** จุดกึ่งกลางช่องในพิกัดโลกของโซน A */
export const cellCenter = (col: number, row: number): [x: number, z: number] => [FIELD.origin.x + (col + 0.5) * FIELD.cell, FIELD.origin.z + (row + 0.5) * FIELD.cell]

/** ช่องที่ไถได้ซึ่งครอบจุดโลก (x, z) — null = นอกไร่หรืออยู่บนคูน้ำ/สะพาน */
export function cellAt(x: number, z: number): { col: number; row: number } | null {
  const col = Math.floor((x - FIELD.origin.x) / FIELD.cell)
  const row = Math.floor((z - FIELD.origin.z) / FIELD.cell)
  return isTillable(col, row) ? { col, row } : null
}

/** ช่องรอบ ๆ (รวมตัวเอง) ในกรอบ (2r+1)×(2r+1) เรียงจากใกล้ไปไกล — ใช้หว่าน 3×3 */
export function cellsAround(id: string, r = 1): string[] {
  const c = cellOf(id)
  if (!c) return []
  const out: { id: string; d: number }[] = []
  for (let dr = -r; dr <= r; dr++)
    for (let dc = -r; dc <= r; dc++) if (isTillable(c.col + dc, c.row + dr)) out.push({ id: cellId(c.col + dc, c.row + dr), d: Math.hypot(dc, dr) })
  return out.sort((a, b) => a.d - b.d).map((x) => x.id)
}

/** 8 ช่องรอบช่องกลาง ใช้หว่านเมล็ด: เว้นช่องกลางไว้ให้ยืนรดน้ำและเก็บผล (เจ้าของเกมสั่ง 22 ธ.ค. 2026 11:20) */
export const ringAround = (id: string): string[] => cellsAround(id).filter((x) => x !== id)

/** พื้นที่คูน้ำที่เดินไม่ได้ (เว้นสะพาน) เป็นสี่เหลี่ยมในพิกัดโลก — ใช้ตั้งกำแพงกันเดินของโซน A */
export function moatRects(): { at: [number, number]; size: [number, number] }[] {
  const { x, z } = FIELD.origin
  const out: { at: [number, number]; size: [number, number] }[] = []
  const add = (c0: number, c1: number, r0: number, r1: number) => {
    if (c1 > c0 && r1 > r0) out.push({ at: [x + (c0 + c1) / 2, z + (r0 + r1) / 2], size: [c1 - c0, r1 - r0] })
  }
  const [mc0, mc1] = [FIELD.moatCols[0], FIELD.moatCols[1] + 1]
  const [mr0, mr1] = [FIELD.moatRows[0], FIELD.moatRows[1] + 1]
  const vertical = FIELD.bridges.filter((b) => b.cols[0] === mc0).sort((a, b) => a.rows[0] - b.rows[0])
  let from = 0
  for (const b of vertical) {
    add(mc0, mc1, from, b.rows[0])
    from = b.rows[1] + 1
  }
  add(mc0, mc1, from, FIELD.rows)
  const horizontal = FIELD.bridges.filter((b) => b.rows[0] === mr0).sort((a, b) => a.cols[0] - b.cols[0])
  from = 0
  for (const b of horizontal) {
    add(from, b.cols[0], mr0, mr1)
    from = b.cols[1] + 1
  }
  add(from, FIELD.cols, mr0, mr1)
  return out
}

export const isCleared = (col: number, row: number): boolean => {
  const c = FIELD.cleared
  return col >= c.col && col < c.col + c.cols && row >= c.row && row < c.row + c.rows
}

/** เศษซากของช่องตอนเริ่มเกม (สุ่มแบบ seeded ต่อช่อง: seed เดิมได้ไร่หน้าตาเดิมเสมอ) */
export function initialDebris(seed: number, col: number, row: number): Debris | null {
  if (isCleared(col, row)) return null
  // มีเศษซากเฉพาะช่องที่ได้เลขต่ำสุดเทียบกับ 4 ช่องติดกัน: ได้ 1 ใน 5 ของช่อง และไม่มีสองชิ้นติดกัน
  const roll = (c: number, r: number) => createRng(hashSeed('debris-at', seed, c, r)).next()
  const mine = roll(col, row)
  if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([c, r]) => roll(col + c, row + r) <= mine)) return null
  const kinds = Object.entries(FIELD.debris) as [Debris, number][]
  const r = createRng(hashSeed('field', seed, col, row)).next() * kinds.reduce((sum, [, p]) => sum + p, 0)
  let acc = 0
  for (const [kind, p] of kinds) {
    acc += p
    if (r < acc) return kind
  }
  return null
}

function wildCell(seed: number, col: number, row: number): PlotState {
  const p = createPlot(cellId(col, row))
  const debris = initialDebris(seed, col, row)
  if (!debris) return { ...p, debris: null }
  const hp = debris === 'stump' ? FIELD.hits.stump : debris === 'boulder' ? FIELD.hits.boulder : undefined
  return hp ? { ...p, debris, debrisHp: hp } : { ...p, debris }
}

/** ไร่วันแรก: ช่องที่ไถได้ 884 ช่อง เรียงตามแถว */
export function createField(seed: number): PlotState[] {
  const out: PlotState[] = []
  for (let row = 0; row < FIELD.rows; row++) for (let col = 0; col < FIELD.cols; col++) if (isTillable(col, row)) out.push(wildCell(seed, col, row))
  return out
}

/**
 * ตำแหน่งตารางของแปลงเดิม: รักษาการเรียงเดิม (ระยะห่างเดิม 1.55 × 1.52 ม. ต่อช่อง) แล้ววางในผืนที่ถางไว้
 * legacy = รายการ id + ตำแหน่งในโลกเดิมของแปลง (จากข้อมูลโซนสวนกลางรุ่นแปลงตายตัว)
 */
export function legacyCells(legacy: { id: string; at: [number, number] }[], step: [number, number] = [1.55, 1.52]): Map<string, { col: number; row: number }> {
  const out = new Map<string, { col: number; row: number }>()
  if (!legacy.length) return out
  const minX = Math.min(...legacy.map((p) => p.at[0]))
  const minZ = Math.min(...legacy.map((p) => p.at[1]))
  for (const p of legacy)
    out.set(p.id, {
      col: FIELD.legacyAt.col + Math.round((p.at[0] - minX) / step[0]),
      row: FIELD.legacyAt.row + Math.round((p.at[1] - minZ) / step[1]),
    })
  return out
}

/**
 * ย้ายเซฟรุ่นแปลงตายตัว (12–18 ช่อง) เข้าไร่ตาราง: สร้างไร่ใหม่จาก seed แล้ววางสถานะของแปลงเดิมลงช่องตำแหน่งเดียวกัน
 * (พืช ระยะโต ความเปียก เศษซาก อยู่ครบ) — แปลงเดิมที่หาตำแหน่งไม่ได้จะถูกรายงานใน lost ไม่ทิ้งเงียบ ๆ
 */
export function migratePlotsToField(
  old: PlotState[],
  legacy: { id: string; at: [number, number] }[],
  seed: number,
): { field: PlotState[]; moved: Record<string, string>; lost: string[] } {
  const field = createField(seed)
  const slot = new Map(field.map((p, i) => [p.id, i]))
  const cells = legacyCells(legacy)
  const moved: Record<string, string> = {}
  const lost: string[] = []
  const taken = new Set<string>()
  for (const p of old) {
    if (cellOf(p.id)) {
      // เป็นช่องตารางอยู่แล้ว (เซฟรุ่นใหม่): ใส่กลับที่เดิม
      field[slot.get(p.id)!] = { ...p }
      continue
    }
    const c = cells.get(p.id)
    const id = c && isTillable(c.col, c.row) ? cellId(c.col, c.row) : null
    if (!c || !id || taken.has(id)) {
      lost.push(p.id)
      continue
    }
    taken.add(id)
    moved[p.id] = id
    field[slot.get(id)!] = { ...p, id }
  }
  return { field, moved, lost }
}

/** บีบไร่สำหรับเซฟ: เก็บเฉพาะช่องที่ต่างจากสภาพวันแรกของ seed เดียวกัน */
export function packField(field: PlotState[], seed: number): PlotState[] {
  const fresh = new Map(createField(seed).map((p) => [p.id, JSON.stringify(p)]))
  return field.filter((p) => JSON.stringify(p) !== fresh.get(p.id))
}

/** ไร่จากแปลงในเซฟ (ตอนโหลดเกม): ช่องตารางที่บีบไว้ + แปลงเดิม p1–p18 ของเซฟรุ่นก่อนย้ายเข้าช่องตาราง ส่วนแปลงอื่น (เรือนกระจก) ไม่เกี่ยว */
export function fieldFromSave(plots: PlotState[], seed: number): { field: PlotState[]; moved: Record<string, string>; lost: string[] } {
  return migratePlotsToField(plots.filter((p) => cellOf(p.id) || LEGACY_PLOTS.some((l) => l.id === p.id)), LEGACY_PLOTS, seed)
}

/** คืนไร่เต็มจากเซฟที่บีบไว้ */
export function unpackField(packed: PlotState[], seed: number): PlotState[] {
  return migratePlotsToField(packed, [], seed).field
}

/** นับสภาพไร่ (ใช้ตรวจงบวาด: InstancedMesh แยกตามสถานะดิน และพืชแยกตามชนิด×ระยะ) */
export function fieldStats(field: PlotState[]): { wild: number; clear: number; tilled: number; wet: number; planted: number; debris: Record<string, number> } {
  const s = { wild: 0, clear: 0, tilled: 0, wet: 0, planted: 0, debris: {} as Record<string, number> }
  for (const p of field) {
    if (p.debris) {
      s.wild++
      s.debris[p.debris] = (s.debris[p.debris] ?? 0) + 1
    } else if (p.wet) s.wet++
    else if (p.tilled) s.tilled++
    else s.clear++
    if (p.crop) s.planted++
  }
  return s
}
