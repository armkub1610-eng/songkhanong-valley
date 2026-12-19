import { describe, expect, it } from 'vitest'
import { parseDebugParams, parseTime } from '../../src/debug'
import { daylight, formatClock, isNight } from '../../src/sim/daylight'
import { createPlot, plotVisualKey, soilKind, toggleTilled, toggleWet } from '../../src/sim/plot'
import { createRng, hashSeed } from '../../src/sim/rng'
import { isHighTide, tide } from '../../src/sim/tide'
import { inBounds, isBlocked } from '../../src/world/geometry'
import farm from '../../src/world/zones/z01-farm'

describe('daylight (สูตรเกมต้นฉบับ)', () => {
  it('กลางวันเต็ม 1 กลางคืนต่ำสุด 0.1', () => {
    expect(daylight(12)).toBe(1)
    expect(daylight(9)).toBe(1)
    expect(daylight(0)).toBe(0.1)
    expect(daylight(3)).toBe(0.1)
    expect(daylight(22)).toBe(0.1)
    expect(isNight(22)).toBe(true)
    expect(isNight(12)).toBe(false)
  })
  it('ตรงกับ clamp(sin((นาที−360)π/720)·2+0.25, 0.1, 1) ของต้นฉบับ', () => {
    for (const minutes of [0, 300, 360, 380, 420, 480, 720, 1060, 1080, 1100, 1300]) {
      const want = Math.max(0.1, Math.min(1, Math.sin(((minutes - 360) * Math.PI) / 720) * 2 + 0.25))
      expect(daylight(minutes / 60)).toBeCloseTo(want, 10)
    }
    expect(daylight(6)).toBeCloseTo(0.25, 10)
    expect(daylight(17.5)).toBeGreaterThan(0.1)
    expect(daylight(17.5)).toBeLessThan(1)
  })
  it('ไล่ระดับต่อเนื่องช่วงเช้า', () => {
    let last = 0
    for (let h = 5; h <= 8; h += 0.25) {
      const d = daylight(h)
      expect(d).toBeGreaterThanOrEqual(last)
      last = d
    }
  })
  it('นาฬิกา', () => {
    expect(formatClock(9.5)).toBe('09:30')
    expect(formatClock(24)).toBe('00:00')
  })
})

describe('tide (สูตรเกมต้นฉบับ)', () => {
  it('ตรงกับ sin((นาที−480)π/360): 07:00 น้ำต่ำ 08:20 น้ำสูง', () => {
    for (const minutes of [0, 420, 480, 500, 660, 840, 1020, 1380])
      expect(tide(minutes / 60)).toBeCloseTo(Math.sin(((minutes - 480) * Math.PI) / 360), 10)
    expect(isHighTide(7)).toBe(false)
    expect(isHighTide(8 + 20 / 60)).toBe(true)
    expect(tide(11)).toBeCloseTo(1, 10)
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

describe('โซนสวนกลาง (ผังเกมต้นฉบับ)', () => {
  it('ผู้เล่นเกิดที่ (0, 6) และมีแปลง 12 แปลงตามตำแหน่งต้นฉบับ', () => {
    expect(farm.spawn.at).toEqual([0, 6])
    expect(farm.plots).toHaveLength(12)
    farm.plots.forEach((p, i) => {
      expect(p.at[0]).toBeCloseTo(-2 - (i % 3) * 1.55, 10)
      expect(p.at[1]).toBeCloseTo(5.8 - Math.floor(i / 3) * 1.52, 10)
    })
  })
  it('ชาวบ้านสามคนของสวนอยู่ตำแหน่งเดิม', () => {
    const at = Object.fromEntries(farm.objects.map((o) => [o.key, o.at]))
    expect(at.maprang).toEqual([-6, 0])
    expect(at.natee).toEqual([1.85, 0.4])
    expect(at.kheng).toEqual([4.3, -4])
  })
  it('จุดเกิด แปลง และชาวบ้านอยู่ในพื้นที่เดินได้', () => {
    const [sx, sz] = farm.spawn.at
    expect(isBlocked(farm, sx, sz)).toBe(false)
    for (const p of farm.plots) {
      expect(isBlocked(farm, p.at[0], p.at[1])).toBe(false)
      expect(inBounds(farm, p.at[0], p.at[1])).toBe(true)
    }
    for (const o of farm.objects) expect(isBlocked(farm, o.at[0], o.at[1])).toBe(false)
    expect(new Set(farm.objects.map((o) => o.key)).size).toBe(farm.objects.length)
  })
  it('คลอง ใต้ถุนบ้าน และนอกสวนเดินเข้าไม่ได้ (เหมือนเงื่อนไข St ของต้นฉบับ)', () => {
    expect(isBlocked(farm, 3, 5)).toBe(true) // คลองข้างท่าน้ำ
    expect(isBlocked(farm, 1, -9)).toBe(true) // ใต้ถุนบ้านปู่
    expect(isBlocked(farm, -9.5, 0)).toBe(true) // ดงมะพร้าว
    expect(isBlocked(farm, 0, 11.5)).toBe(true) // ปลายสวน
    expect(isBlocked(farm, 4.5, -5)).toBe(false) // ทางเดินไม้หน้าบ้าน
    expect(isBlocked(farm, -5, -10)).toBe(false) // ทางไปห้องสมุด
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
