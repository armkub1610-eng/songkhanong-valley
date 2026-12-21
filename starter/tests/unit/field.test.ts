// ไร่ตาราง 36×28 (HARVEST_PLAN 6.1): ตรรกะ + ตรงกับผังของฝั่งกราฟิกและโซน A
import { describe, expect, it } from 'vitest'
import * as assets from '../../src/assets/registry'
import { FIELD, LEGACY_PLOTS } from '../../src/data/farm'
import { growOvernight } from '../../src/sim/crops'
import { plotNeed, sowPlot, useToolOnPlot } from '../../src/sim/farm'
import { bedOf, cellAt, cellCenter, cellId, cellIndex, cellOf, cellsAround, createField, FIELD_SIZE, fieldStats, initialDebris, isCleared, isFieldWalkable, isTillable, legacyCells, migratePlotsToField, packField, unpackField } from '../../src/sim/field'
import { createPlot, type PlotState } from '../../src/sim/plot'
import { isWalkable } from '../../src/world/geometry'
import { getZone } from '../../src/world/zones'

const SEED = 20261219
const at = (field: PlotState[], c: number, r: number) => field.find((p) => p.id === cellId(c, r))!

describe('ไร่ตาราง 36×28', () => {
  it('ผังตรงกับ assets.farm.layout ของฝั่งกราฟิกทุกช่อง และเดินได้ตรงกันในโซน A', () => {
    const L = assets.farm.layout
    const zone = getZone('z01-farm')
    for (let r = 0; r < FIELD.rows; r++)
      for (let c = 0; c < FIELD.cols; c++) {
        expect(isTillable(c, r), cellId(c, r)).toBe(L.isTillable(c, r))
        expect(isFieldWalkable(c, r), cellId(c, r)).toBe(L.isWalkable(c, r))
        expect(isCleared(c, r)).toBe(L.isStarterCell(c, r))
        expect(cellIndex(c, r)).toBe(L.cellIndex(c, r))
        const [x, z] = cellCenter(c, r)
        expect({ x, z }).toEqual(L.cellCenter(c, r))
        expect(isWalkable(zone, x, z), `เดิน ${cellId(c, r)}`).toBe(L.isWalkable(c, r))
      }
    expect(FIELD_SIZE).toBe(L.TILLABLE_COUNT)
  })
  it('ไถได้ 884 ช่อง แบ่ง 4 ผืน ผืนละ 17×13', () => {
    const field = createField(SEED)
    expect(FIELD_SIZE).toBe(884)
    expect(field).toHaveLength(884)
    expect(new Set(field.map((p) => p.id)).size).toBe(884)
    expect(at(field, 35, 27).id).toBe('f35-27')
    const beds = [0, 0, 0, 0]
    for (let r = 0; r < FIELD.rows; r++) for (let c = 0; c < FIELD.cols; c++) if (isTillable(c, r)) beds[bedOf(c, r)]++
    expect(beds).toEqual([221, 221, 221, 221])
    expect(cellOf('f12-7')).toEqual({ col: 12, row: 7 })
    expect(cellOf('f36-0')).toBeNull()
    expect(cellOf('f17-3')).toBeNull() // คูน้ำ
    expect(cellsAround('f20-0')).toEqual(['f20-0', 'f19-0', 'f21-0', 'f20-1', 'f19-1', 'f21-1']) // ขอบไร่
    expect(cellOf('p3')).toBeNull()
  })
  it('วันแรก: ผืน 6×6 ข้างบ้านถางไว้แล้ว ที่เหลือรกด้วยวัชพืช หิน กิ่งไม้ ตอไม้ ก้อนหินใหญ่', () => {
    const field = createField(SEED)
    for (let r = 0; r < FIELD.rows; r++)
      for (let c = 0; c < FIELD.cols; c++) if (isCleared(c, r)) expect(at(field, c, r)).toEqual({ ...createPlot(cellId(c, r)), debris: null })
    const s = fieldStats(field)
    expect(s.clear).toBeGreaterThanOrEqual(36)
    expect(s.tilled + s.wet + s.planted).toBe(0)
    const wildCells = 884 - 36
    // สัดส่วนใกล้เคียงค่าที่ตั้งไว้ (±3 จุด)
    for (const [kind, p] of Object.entries(FIELD.debris)) expect(Math.abs((s.debris[kind] ?? 0) / wildCells - p), kind).toBeLessThan(0.03)
    expect(Object.values(s.debris).reduce((a, b) => a + b, 0) / wildCells).toBeLessThan(0.25)
    // ไม่มีเศษซากสองชิ้นในช่องติดกัน
    for (let r = 0; r < FIELD.rows; r++) for (let c = 1; c < FIELD.cols; c++) expect(!!initialDebris(SEED, c, r) && !!initialDebris(SEED, c - 1, r)).toBe(false)
    expect(Object.keys(s.debris).sort()).toEqual(['boulder', 'stone', 'stump', 'twig', 'weed'])
    expect(field.filter((p) => p.debris === 'stump').every((p) => p.debrisHp === FIELD.hits.stump)).toBe(true)
  })
  it('สุ่มแบบ seeded: seed เดิมได้ไร่เดิม seed ต่างได้ไร่ต่าง และแต่ละช่องไม่ขึ้นกับช่องอื่น', () => {
    expect(createField(SEED)).toEqual(createField(SEED))
    expect(createField(SEED)).not.toEqual(createField(SEED + 1))
    expect(initialDebris(SEED, 20, 20)).toBe(at(createField(SEED), 20, 20).debris)
  })
  it('ตำแหน่งช่องในโลก: ช่องละ 1 ม. แปลงกลับได้ คูน้ำและนอกไร่ไม่มีช่อง', () => {
    for (const [c, r] of [[0, 0], [16, 12], [19, 15], [35, 27], [5, 20]] as const) expect(cellAt(...cellCenter(c, r))).toEqual({ col: c, row: r })
    expect(cellAt(...cellCenter(17, 3))).toBeNull()
    expect(cellAt(...cellCenter(3, 14))).toBeNull()
    expect(cellAt(0, 6)).toBeNull() // จุดเกิดหน้าบ้าน
  })
  it('ทุกช่องใช้กติกาไร่เดิมได้: เก็บเศษซาก → ไถ → หว่าน → รด → โต', () => {
    const field = createField(SEED)
    let p = field.find((x) => x.debris === 'weed')!
    expect(plotNeed(p)).toBe('sickle')
    p = useToolOnPlot(p, 'sickle').plot
    expect(p.debris).toBeNull()
    p = useToolOnPlot(p, 'hoe').plot
    p = sowPlot(p, 'radish', 'spring').plot
    p = useToolOnPlot(p, 'can').plot
    expect(p).toMatchObject({ tilled: true, wet: true, crop: 'radish' })
    const next = growOvernight(p, { season: 'spring', seasonChanged: false, rain: false } as never)
    expect(next.plot.crop).toBe('radish')
  })
  it('ตอไม้ต้องฟัน 3 ครั้งแล้วได้ไม้ 3 ท่อน; ก้อนหินใหญ่ต้องทุบ 4 ครั้ง', () => {
    const field = createField(SEED)
    let stump = field.find((x) => x.debris === 'stump')!
    expect(plotNeed(stump)).toBe('axe')
    let r = useToolOnPlot(stump, 'axe')
    expect(r).toMatchObject({ ok: true, message: 'ตอไม้ยังไม่แตก (อีก 2 ครั้ง)' })
    expect(r.item).toBeUndefined()
    r = useToolOnPlot(r.plot, 'axe')
    r = useToolOnPlot(r.plot, 'axe')
    expect(r).toMatchObject({ item: 'wood', itemCount: 3, message: 'เก็บตอไม้แล้ว' })
    expect(r.plot.debris).toBeNull()
    expect(r.plot.debrisHp).toBeUndefined()
    let boulder = field.find((x) => x.debris === 'boulder')!
    for (let i = 0; i < 3; i++) boulder = useToolOnPlot(boulder, 'hammer').plot
    expect(boulder.debris).toBe('boulder')
    expect(useToolOnPlot(boulder, 'hammer').plot.debris).toBeNull()
    expect(useToolOnPlot(stump, 'hammer').ok).toBe(false) // เครื่องมือผิด
  })
})

describe('ย้ายเซฟรุ่นแปลงตายตัวเข้าไร่ตาราง', () => {
  const legacy = LEGACY_PLOTS
  it('แปลงเดิม 12 ช่อง + ช่องรก 6 ช่อง ได้ตำแหน่งตารางไม่ซ้ำกัน อยู่ในผืนที่ถางไว้ และรักษาการเรียงเดิม', () => {
    const cells = legacyCells(legacy)
    expect(cells.size).toBe(18)
    const ids = [...cells.values()].map((c) => cellId(c.col, c.row))
    expect(new Set(ids).size).toBe(18)
    for (const c of cells.values()) expect(isCleared(c.col, c.row), cellId(c.col, c.row)).toBe(true)
    // แปลงเดิมเรียง 3 คอลัมน์ × 4 แถว: p1 p2 p3 อยู่แถวเดียวกัน คอลัมน์ติดกัน; p4 อยู่ใต้/เหนือ p1 หนึ่งแถว
    const at = (id: string) => cells.get(id)!
    expect(at('p1').row).toBe(at('p2').row)
    expect(Math.abs(at('p1').col - at('p2').col)).toBe(1)
    expect(Math.abs(at('p2').col - at('p3').col)).toBe(1)
    expect(at('p4').col).toBe(at('p1').col)
    expect(Math.abs(at('p4').row - at('p1').row)).toBe(1)
  })
  it('สถานะของแปลงเดิม (พืช ระยะโต เปียก เศษซาก) ไปอยู่ช่องตารางตำแหน่งเดียวกันครบ ไม่มีอะไรหาย', () => {
    const old: PlotState[] = legacy.map((p, i) => ({
      ...createPlot(p.id, i > 0 && i < 12 ? 'chili' : null, i > 0 && i < 12 ? 3 : 0, i > 0 && i < 12, i % 2 === 0),
      debris: i >= 12 ? 'weed' : null,
      ...(i === 4 ? { growth: 2, regrown: true } : {}),
    }))
    const { field, moved, lost } = migratePlotsToField(old, legacy, SEED)
    expect(lost).toEqual([])
    expect(Object.keys(moved)).toHaveLength(18)
    expect(field).toHaveLength(884)
    for (const p of old) {
      const c = cellOf(moved[p.id])!
      expect(at(field, c.col, c.row)).toEqual({ ...p, id: moved[p.id] })
    }
    // ช่องอื่นเป็นไร่วันแรกของ seed เดียวกัน
    const fresh = createField(SEED)
    const movedIds = new Set(Object.values(moved))
    for (let i = 0; i < 884; i++) if (!movedIds.has(fresh[i].id)) expect(field[i]).toEqual(fresh[i])
    expect(fieldStats(field).planted).toBe(old.filter((p) => p.crop).length)
  })
  it('แปลงที่หาตำแหน่งไม่ได้ถูกรายงาน ไม่ทิ้งเงียบ ๆ; ช่องตารางในเซฟรุ่นใหม่กลับที่เดิม', () => {
    const r = migratePlotsToField([createPlot('p99', 'radish', 2), { ...createPlot('f20-20', 'chili', 1), growth: 3 }], legacy, SEED)
    expect(r.lost).toEqual(['p99'])
    expect(at(r.field, 20, 20)).toMatchObject({ id: 'f20-20', crop: 'chili', growth: 3 })
  })
  it('เซฟไร่แบบบีบ: เก็บเฉพาะช่องที่เปลี่ยนจากวันแรก แล้วคืนได้เท่าเดิม', () => {
    const field = createField(SEED)
    expect(packField(field, SEED)).toEqual([])
    const i = field.findIndex((p) => p.id === 'f31-2')
    field[i] = sowPlot(useToolOnPlot(field[i], 'hoe').plot, 'radish', 'spring').plot
    const wild = field.findIndex((p) => p.debris === 'weed')
    field[wild] = useToolOnPlot(field[wild], 'sickle').plot
    const packed = packField(field, SEED)
    expect(packed).toHaveLength(2)
    expect(unpackField(JSON.parse(JSON.stringify(packed)), SEED)).toEqual(field)
  })
})
