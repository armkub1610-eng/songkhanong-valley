import { describe, expect, it } from 'vitest'
import { parseDebugParams, parseTime } from '../../src/debug'
import { daylight, formatClock, hemiIntensity, sunIntensity, tide } from '../../src/sim/daylight'
import { createPlot, plotVisualKey, soilKind, toggleTilled, toggleWet } from '../../src/sim/plot'
import { createRng, hashSeed } from '../../src/sim/rng'
import { groundCells, inBounds, isWalkable, isWater, zoneBounds } from '../../src/world/geometry'
import ridge from '../../src/world/testZones/demo-ridge'
import farm from '../../src/world/testZones/z01-farm'

describe('daylight (สูตรเกมต้นฉบับ)', () => {
  it('กลางคืนเหลือแสงขั้นต่ำ กลางวันเต็ม', () => {
    expect(daylight(0)).toBe(0.1)
    expect(daylight(3)).toBe(0.1)
    expect(daylight(12)).toBe(1)
    expect(daylight(22)).toBe(0.1)
    expect(daylight(7)).toBeCloseTo(0.25 + 2 * Math.sin(Math.PI / 12), 6)
  })
  it('ไล่ระดับต่อเนื่องช่วงเช้าและเย็น', () => {
    let last = 0
    for (let h = 5; h <= 8; h += 0.25) {
      const d = daylight(h)
      expect(d).toBeGreaterThanOrEqual(last)
      last = d
    }
    expect(daylight(17.75)).toBeGreaterThan(0.1)
    expect(daylight(17.75)).toBeLessThan(1)
  })
  it('ความเข้มแสงอาทิตย์และแสงฟ้า', () => {
    expect(sunIntensity(1)).toBe(2.25)
    expect(hemiIntensity(1)).toBeCloseTo(2.06, 6)
    expect(hemiIntensity(0.1)).toBeCloseTo(0.728, 6)
  })
  it('น้ำขึ้นลงและนาฬิกา', () => {
    expect(tide(11)).toBeCloseTo(1, 6)
    expect(tide(7)).toBeLessThan(0) // 07:00 น้ำต่ำ (ตรงกับ HUD ต้นฉบับ)
    expect(tide(9)).toBeGreaterThan(0)
    expect(formatClock(9.5)).toBe('09:30')
    expect(formatClock(24)).toBe('00:00')
  })
})

describe('plot', () => {
  it('สลับดินแห้ง/เปียก และเปลี่ยนกุญแจภาพ', () => {
    const p = createPlot('a', 'chili', 2)
    const w = toggleWet(p)
    expect(w.wet).toBe(true)
    expect(soilKind(w)).toBe('wet')
    expect(plotVisualKey(w)).not.toBe(plotVisualKey(p))
    expect(toggleWet(w)).toEqual(p)
  })
  it('พรวนได้เฉพาะแปลงว่าง และกลบดินแล้วแห้ง', () => {
    const empty = createPlot('b')
    expect(empty.tilled).toBe(false)
    const tilled = toggleTilled(empty)
    expect(soilKind(tilled)).toBe('tilled')
    expect(toggleTilled(toggleWet(tilled)).wet).toBe(false)
    const planted = createPlot('c', 'chili', 0)
    expect(toggleTilled(planted)).toBe(planted)
  })
})

describe('rng', () => {
  it('seed เดียวกันให้ลำดับเดียวกัน', () => {
    const a = createRng(7)
    const b = createRng(7)
    const seq = Array.from({ length: 5 }, () => a.next())
    expect(Array.from({ length: 5 }, () => b.next())).toEqual(seq)
    expect(seq.every((v) => v >= 0 && v < 1)).toBe(true)
    expect(hashSeed('a', 1)).toBe(hashSeed('a', 1))
    expect(hashSeed('a', 1)).not.toBe(hashSeed('a', 2))
  })
})

describe('zone geometry', () => {
  it('พื้นไม่ทับร่องน้ำและพื้นที่รวมถูกต้อง', () => {
    const cells = groundCells(ridge)
    const area = cells.reduce((sum, cell) => sum + (cell.x1 - cell.x0) * (cell.z1 - cell.z0), 0)
    const waterArea = 4 * 28 + 20 * 1 // คลองหลัก + ร่องน้ำ (ไม่ซ้อนกัน)
    expect(area).toBeCloseTo(ridge.size[0] * ridge.size[1] - waterArea, 5)
    for (const cell of cells) expect(isWater(ridge, (cell.x0 + cell.x1) / 2, (cell.z0 + cell.z1) / 2)).toBe(false)
  })
  it('ฉากทดลอง: จุดเกิดและวัตถุทั้งหมดอยู่บนบกในโซน', () => {
    expect(isWalkable(ridge, ...ridge.spawn.at)).toBe(true)
    for (const p of ridge.plots) expect(isWalkable(ridge, ...p.at)).toBe(true)
    for (const o of ridge.objects) expect(inBounds(ridge, ...o.at)).toBe(true)
    expect(new Set(ridge.objects.map((o) => o.key)).size).toBe(ridge.objects.length)
  })
  it('สวนกลาง: ขอบเขตและทางเดินตรงกับเกมต้นฉบับ', () => {
    const b = zoneBounds(farm)
    expect([b.x0, b.x1, b.z0, b.z1].map((v) => +v.toFixed(6))).toEqual([-9, 4.95, -12, 11])
    expect(isWalkable(farm, 0, 6)).toBe(true) // จุดเกิด
    expect(isWalkable(farm, 2.0, 5)).toBe(true) // ริมตลิ่ง
    expect(isWalkable(farm, 2.2, 5)).toBe(false) // ลงคลองไม่ได้ (x > 2.1 เมื่อ z > −3.48)
    expect(isWalkable(farm, 4.5, -5)).toBe(true) // ลานหน้าบ้านถึงประตูน้ำ
    expect(isWalkable(farm, 0, -9)).toBe(false) // ใต้ถุนบ้านปู่
    expect(isWalkable(farm, -5, -11)).toBe(true) // ทางเดินขึ้นเหนือไปถนนริมน้ำ
    expect(isWalkable(farm, -9.5, 0)).toBe(false) // นอกขอบตะวันตก
  })
  it('สวนกลาง: ทางออกตาม CAST_AND_TOWN (ซ้าย→เนินไผ่ บน→เมือง ขวา→ทุ่งลมใต้)', () => {
    const to = Object.fromEntries(farm.exits.map((e) => [e.edge, e.to]))
    expect(to).toEqual({ west: 'z05-nipa-forest', north: 'z02-riverside', east: 'z07-ranch' })
    const b = zoneBounds(farm)
    for (const e of farm.exits) {
      const mid = (e.span[0] + e.span[1]) / 2
      const [x, z] =
        e.edge === 'west' ? [b.x0 + 0.2, mid] : e.edge === 'east' ? [b.x1 - 0.2, mid] : e.edge === 'north' ? [mid, b.z0 + 0.2] : [mid, b.z1 - 0.2]
      expect(isWalkable(farm, x, z), `${e.edge} → ${e.to}`).toBe(true) // เดินไปถึงทางออกได้จริง
    }
  })
  it('สวนกลาง: แปลง 12 ช่องตามผังเดิม', () => {
    expect(farm.plots).toHaveLength(12)
    expect(farm.plots[0]).toEqual({ id: 'p1', at: [-2, 5.8] })
    expect(farm.plots[4].at[0]).toBeCloseTo(-3.55, 6)
    expect(farm.plots[4].at[1]).toBeCloseTo(4.28, 6)
    expect(farm.plots.slice(1).every((p) => p.tilled && p.wet && p.stage === 3)).toBe(true)
    expect(farm.plots.map((p) => p.crop)).toEqual([
      undefined, 'eggplant', 'eggplant', 'chili', 'chili', 'chili', 'eggplant', 'eggplant', 'eggplant', 'lemongrass', 'lemongrass', 'lemongrass',
    ])
    for (const p of farm.plots) expect(isWalkable(farm, ...p.at)).toBe(true)
    for (const o of farm.objects) expect(inBounds(farm, ...o.at)).toBe(true)
    expect(new Set(farm.objects.map((o) => o.key)).size).toBe(farm.objects.length)
  })
})

describe('debug params', () => {
  it('อ่านเวลา คุณภาพ โซน', () => {
    expect(parseTime('09:30')).toBe(9.5)
    expect(parseTime('21')).toBe(21)
    expect(parseTime('99')).toBeUndefined()
    expect(parseDebugParams('?time=18:15&quality=low&zone=z01-farm&debug=1', true)).toEqual({
      hour: 18.25,
      quality: 'low',
      zone: 'z01-farm',
      debug: true,
    })
  })
  it('ปิดใน production', () => {
    expect(parseDebugParams('?time=3', false)).toEqual({})
  })
})
