// ผังลานไร่ของโซน A (HARVEST_PLAN 6.1) — ข้อมูลล้วน ไม่แตะ three.js ฝั่งระบบเกมอ่านผ่าน assets.farmLayout()
//
// ลาน 36×28 ช่อง (ช่องละ 1 ม.) อยู่ทางตะวันตกเฉียงใต้ของบ้านปู่ เริ่มห่างบันไดบ้านราว 6 ม.
// แบ่งเป็นสวนยกร่อง 4 ผืน ผืนละ 17×13 ช่อง คั่นด้วยคูน้ำกว้าง 2 ช่อง (แนวเหนือ–ใต้ 1 เส้น ตะวันออก–ตะวันตก 1 เส้น)
// รอบนอกเป็นน้ำคลอง ผืนตะวันออกเฉียงเหนือ (NE) ติดกับสนามหญ้าหน้าบ้าน อีกสามผืนข้ามไปด้วยสะพานไม้ 4 แห่ง
//
//        x = −37            −20  −18             −1
//  z = 3  ┌────────────────┐ ░░ ┌────────────────┐   ← ติดสนามหน้าบ้าน
//         │      NW        │ ░░ │      NE        │
//     16  └────────────────┘ ░░ └────────────────┘
//         ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   คูน้ำ (z 16–18)
//     18  ┌────────────────┐ ░░ ┌────────────────┐
//         │      SW        │ ░░ │      SE        │
//     31  └────────────────┘ ░░ └────────────────┘

export const FARM = {
  /** มุมตะวันตกเฉียงเหนือของลาน (พิกัดโลก) */
  originX: -37,
  originZ: 3,
  columns: 36,
  rows: 28,
  cell: 1,
  /** คอลัมน์/แถวที่เป็นคูน้ำ (ไถไม่ได้ เดินไม่ได้ ยกเว้นบนสะพาน) */
  moatColumns: [17, 18] as const,
  moatRows: [13, 14] as const,
  /** ผิวดินของแปลงอยู่ที่ความสูงนี้ (สูงกว่าสนามหญ้าของสวน 2 ซม. = ยกร่อง และไม่ซ้อนผิวกับสนามเดิม) */
  surfaceY: 0,
  /** ผืนเล็กที่ถางไว้แล้วในวันแรก: 6×6 ช่องมุมตะวันออกเฉียงเหนือของผืน NE (ใกล้บ้านที่สุด) */
  starter: { column: 30, row: 0, columns: 6, rows: 6 },
} as const

export interface FarmPlot {
  id: 'NW' | 'NE' | 'SW' | 'SE'
  /** ช่วงคอลัมน์และแถว (รวมปลายทั้งสอง) */
  columns: readonly [number, number]
  rows: readonly [number, number]
}

export const FARM_PLOTS: readonly FarmPlot[] = [
  { id: 'NW', columns: [0, 16], rows: [0, 12] },
  { id: 'NE', columns: [19, 35], rows: [0, 12] },
  { id: 'SW', columns: [0, 16], rows: [15, 27] },
  { id: 'SE', columns: [19, 35], rows: [15, 27] },
]

/** สะพานไม้ข้ามคูน้ำ: ช่องคูน้ำที่เดินผ่านได้ (กว้าง 2 ช่อง) */
export const FARM_BRIDGES: readonly { columns: readonly [number, number]; rows: readonly [number, number] }[] = [
  { columns: [17, 18], rows: [5, 6] }, // NW ↔ NE
  { columns: [17, 18], rows: [20, 21] }, // SW ↔ SE
  { columns: [8, 9], rows: [13, 14] }, // NW ↔ SW
  { columns: [26, 27], rows: [13, 14] }, // NE ↔ SE
]

export const FARM_CELL_COUNT = FARM.columns * FARM.rows

const inRange = (v: number, [a, b]: readonly [number, number]) => v >= a && v <= b

/** ช่องนี้ไถได้ไหม (อยู่ในผืนใดผืนหนึ่ง ไม่ใช่คูน้ำ) */
export function isTillable(column: number, row: number): boolean {
  return FARM_PLOTS.some((p) => inRange(column, p.columns) && inRange(row, p.rows))
}

/** ช่องนี้เดินได้ไหม (ผืนดินหรือสะพาน) */
export function isWalkable(column: number, row: number): boolean {
  return isTillable(column, row) || FARM_BRIDGES.some((b) => inRange(column, b.columns) && inRange(row, b.rows))
}

export function plotOf(column: number, row: number): FarmPlot['id'] | null {
  return FARM_PLOTS.find((p) => inRange(column, p.columns) && inRange(row, p.rows))?.id ?? null
}

export const cellIndex = (column: number, row: number) => row * FARM.columns + column
export const cellColumn = (index: number) => index % FARM.columns
export const cellRow = (index: number) => Math.floor(index / FARM.columns)

/** จุดกึ่งกลางช่องในพิกัดโลก */
export function cellCenter(column: number, row: number): { x: number; z: number } {
  return { x: FARM.originX + (column + 0.5) * FARM.cell, z: FARM.originZ + (row + 0.5) * FARM.cell }
}

/** ช่องที่ครอบจุดโลก (x, z) — null ถ้าอยู่นอกลาน */
export function cellAt(x: number, z: number): { column: number; row: number } | null {
  const column = Math.floor((x - FARM.originX) / FARM.cell)
  const row = Math.floor((z - FARM.originZ) / FARM.cell)
  return column >= 0 && column < FARM.columns && row >= 0 && row < FARM.rows ? { column, row } : null
}

export function isStarterCell(column: number, row: number): boolean {
  const s = FARM.starter
  return column >= s.column && column < s.column + s.columns && row >= s.row && row < s.row + s.rows
}

/** จำนวนช่องที่ไถได้ทั้งหมด (4 ผืน × 17 × 13 = 884) */
export const TILLABLE_COUNT = FARM_PLOTS.reduce((n, p) => n + (p.columns[1] - p.columns[0] + 1) * (p.rows[1] - p.rows[0] + 1), 0)

/** ขอบเขตโลกของลานทั้งหมด (ใช้ตั้งขอบเดินของโซนและเคลียร์ของประดับ) */
export const FARM_BOUNDS = {
  minX: FARM.originX,
  maxX: FARM.originX + FARM.columns * FARM.cell,
  minZ: FARM.originZ,
  maxZ: FARM.originZ + FARM.rows * FARM.cell,
}

/** ขอบเขตโลกของแต่ละผืน */
export function plotBounds(plot: FarmPlot): { minX: number; maxX: number; minZ: number; maxZ: number } {
  return {
    minX: FARM.originX + plot.columns[0] * FARM.cell,
    maxX: FARM.originX + (plot.columns[1] + 1) * FARM.cell,
    minZ: FARM.originZ + plot.rows[0] * FARM.cell,
    maxZ: FARM.originZ + (plot.rows[1] + 1) * FARM.cell,
  }
}
