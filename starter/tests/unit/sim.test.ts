import { describe, expect, it } from 'vitest'
import { parseDebugParams, parseTime } from '../../src/debug'
import { daylight, formatClock, sunArc, warmth } from '../../src/sim/daylight'
import { createPlot, plotVisualKey, soilKind, toggleTilled, toggleWet } from '../../src/sim/plot'
import { createRng, hashSeed } from '../../src/sim/rng'
import { groundCells, inBounds, isWater } from '../../src/world/geometry'
import farm from '../../src/world/testZones/z01-farm'

describe('daylight', () => {
  it('มืดตอนกลางคืน สว่างเต็มตอนกลางวัน', () => {
    expect(daylight(0)).toBe(0)
    expect(daylight(3)).toBe(0)
    expect(daylight(12)).toBe(1)
    expect(daylight(22)).toBe(0)
  })
  it('ไล่ระดับต่อเนื่องช่วงเช้าและเย็น', () => {
    let last = 0
    for (let h = 5; h <= 7.5; h += 0.25) {
      const d = daylight(h)
      expect(d).toBeGreaterThanOrEqual(last)
      last = d
    }
    expect(daylight(18.5)).toBeGreaterThan(0)
    expect(daylight(18.5)).toBeLessThan(1)
  })
  it('แสงอุ่นเฉพาะช่วงรอยต่อ', () => {
    expect(warmth(12)).toBe(0)
    expect(warmth(0)).toBe(0)
    expect(warmth(6)).toBeGreaterThan(0.5)
  })
  it('มุมดวงอาทิตย์และนาฬิกา', () => {
    expect(sunArc(6)).toBe(0)
    expect(sunArc(18.5)).toBe(1)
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
    const cells = groundCells(farm)
    const area = cells.reduce((s, c) => s + (c.x1 - c.x0) * (c.z1 - c.z0), 0)
    // คลองหลัก 4×28 + ร่องน้ำ 20×1 ซ้อนกัน 4×1 (x 8..8 ถึง 12) → หักส่วนซ้อน
    const overlap = Math.max(0, Math.min(8, 12) - Math.max(-12, 8)) * 1
    const waterArea = 4 * 28 + 20 * 1 - overlap
    expect(area).toBeCloseTo(farm.size[0] * farm.size[1] - waterArea, 5)
    for (const c of cells) expect(isWater(farm, (c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2)).toBe(false)
  })
  it('จุดเกิดและวัตถุทั้งหมดอยู่บนบกในโซน', () => {
    expect(isWater(farm, ...farm.spawn.at)).toBe(false)
    for (const p of farm.plots) {
      expect(isWater(farm, ...p.at)).toBe(false)
      expect(inBounds(farm, ...p.at)).toBe(true)
    }
    for (const o of farm.objects) expect(inBounds(farm, ...o.at)).toBe(true)
    expect(new Set(farm.objects.map((o) => o.key)).size).toBe(farm.objects.length)
  })
})

describe('debug params', () => {
  it('อ่านเวลา คุณภาพ โซน', () => {
    expect(parseTime('09:30')).toBe(9.5)
    expect(parseTime('21')).toBe(21)
    expect(parseTime('99')).toBeUndefined()
    expect(parseDebugParams('?time=18:15&quality=low&zone=z01-farm', true)).toEqual({
      hour: 18.25,
      quality: 'low',
      zone: 'z01-farm',
    })
  })
  it('ปิดใน production', () => {
    expect(parseDebugParams('?time=3', false)).toEqual({})
  })
})
