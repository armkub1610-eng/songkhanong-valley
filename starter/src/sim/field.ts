// ไร่ตาราง 36×28 ของสวนกลาง (HARVEST_PLAN 6.1): ไถได้ทุกช่อง วันแรกถางไว้ 6×6 ที่เหลือรกแบบสุ่ม (seeded) — ฟังก์ชันล้วน
// ช่องหนึ่งช่องใช้ PlotState ชุดเดียวกับแปลงเดิม กติกาเครื่องมือ/พืช/น้ำเค็มทั้งหมด (sim/farm, sim/crops) จึงใช้ได้ทันที
import { FIELD } from '../data/farm'
import { createPlot, type Debris, type PlotState } from './plot'
import { createRng, hashSeed } from './rng'

export const FIELD_SIZE = FIELD.cols * FIELD.rows

export const cellId = (col: number, row: number): string => `f${col}-${row}`
export const cellIndex = (col: number, row: number): number => row * FIELD.cols + col
export const inField = (col: number, row: number): boolean => Number.isInteger(col) && Number.isInteger(row) && col >= 0 && row >= 0 && col < FIELD.cols && row < FIELD.rows

export function cellOf(id: string): { col: number; row: number } | null {
  const m = /^f(\d+)-(\d+)$/.exec(id)
  if (!m) return null
  const col = Number(m[1])
  const row = Number(m[2])
  return inField(col, row) ? { col, row } : null
}

/** ผืนที่ช่องนี้อยู่ (0–3): ซ้ายบน ขวาบน ซ้ายล่าง ขวาล่าง — ผืนละ 18×14 */
export const bedOf = (col: number, row: number): number => (col < FIELD.cols / 2 ? 0 : 1) + (row < FIELD.rows / 2 ? 0 : 2)

/** ตำแหน่งกลางช่องเทียบกับมุมบนซ้ายของไร่ (เมตร) รวมคูน้ำที่คั่นกลางทั้งสองแกน — ฉากจริงบวกจุดตั้งของไร่ในโซน */
export function cellOffset(col: number, row: number): [x: number, z: number] {
  const gapX = col >= FIELD.cols / 2 ? FIELD.channel : 0
  const gapZ = row >= FIELD.rows / 2 ? FIELD.channel : 0
  return [(col + 0.5) * FIELD.cell + gapX, (row + 0.5) * FIELD.cell + gapZ]
}

/** ช่องที่จุดนี้อยู่ (เมตรจากมุมบนซ้ายของไร่) — null = นอกไร่หรืออยู่ในคูน้ำ */
export function cellAt(x: number, z: number): { col: number; row: number } | null {
  const axis = (v: number, n: number): number | null => {
    const half = (n / 2) * FIELD.cell
    if (v < 0) return null
    if (v < half) return Math.floor(v / FIELD.cell)
    if (v < half + FIELD.channel) return null // คูน้ำ
    const i = Math.floor((v - FIELD.channel) / FIELD.cell)
    return i < n ? i : null
  }
  const col = axis(x, FIELD.cols)
  const row = axis(z, FIELD.rows)
  return col === null || row === null ? null : { col, row }
}

export const isCleared = (col: number, row: number): boolean => {
  const c = FIELD.cleared
  return col >= c.col && col < c.col + c.cols && row >= c.row && row < c.row + c.rows
}

/** เศษซากของช่องตอนเริ่มเกม (สุ่มแบบ seeded ต่อช่อง: seed เดิมได้ไร่หน้าตาเดิมเสมอ) */
export function initialDebris(seed: number, col: number, row: number): Debris | null {
  if (isCleared(col, row)) return null
  const r = createRng(hashSeed('field', seed, col, row)).next()
  let acc = 0
  for (const [kind, p] of Object.entries(FIELD.debris) as [Debris, number][]) {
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

/** ไร่วันแรก: 1,008 ช่อง เรียงตามแถว (index = row × 36 + col) */
export function createField(seed: number): PlotState[] {
  const out: PlotState[] = []
  for (let row = 0; row < FIELD.rows; row++) for (let col = 0; col < FIELD.cols; col++) out.push(wildCell(seed, col, row))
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
 * (พืช ระยะโต ความเปียก ความเค็ม เศษซาก อยู่ครบ) — แปลงเดิมที่หาตำแหน่งไม่ได้จะถูกรายงานใน lost ไม่ทิ้งเงียบ ๆ
 */
export function migratePlotsToField(
  old: PlotState[],
  legacy: { id: string; at: [number, number] }[],
  seed: number,
): { field: PlotState[]; moved: Record<string, string>; lost: string[] } {
  const field = createField(seed)
  const cells = legacyCells(legacy)
  const moved: Record<string, string> = {}
  const lost: string[] = []
  const taken = new Set<string>()
  for (const p of old) {
    if (cellOf(p.id)) {
      // เป็นช่องตารางอยู่แล้ว (เซฟรุ่นใหม่): ใส่กลับที่เดิม
      const c = cellOf(p.id)!
      field[cellIndex(c.col, c.row)] = { ...p }
      continue
    }
    const c = cells.get(p.id)
    const id = c && inField(c.col, c.row) ? cellId(c.col, c.row) : null
    if (!c || !id || taken.has(id)) {
      lost.push(p.id)
      continue
    }
    taken.add(id)
    moved[p.id] = id
    field[cellIndex(c.col, c.row)] = { ...p, id }
  }
  return { field, moved, lost }
}

/** บีบไร่สำหรับเซฟ: เก็บเฉพาะช่องที่ต่างจากสภาพวันแรกของ seed เดียวกัน */
export function packField(field: PlotState[], seed: number): PlotState[] {
  const fresh = createField(seed)
  return field.filter((p, i) => JSON.stringify(p) !== JSON.stringify(fresh[i]))
}

/** คืนไร่เต็มจากเซฟที่บีบไว้ */
export function unpackField(packed: PlotState[], seed: number): PlotState[] {
  const field = createField(seed)
  for (const p of packed) {
    const c = cellOf(p.id)
    if (c) field[cellIndex(c.col, c.row)] = { ...p }
  }
  return field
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
