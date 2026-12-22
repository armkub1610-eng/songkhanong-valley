import { describe, expect, it } from 'vitest'
import { FIELD_MOVE } from '../../src/data/controls'
import { PLAYER } from '../../src/data/player'
import { createAim, fieldSpeed, nextAim } from '../../src/sim/aim'
import { cellCenter } from '../../src/sim/field'
import { pickable, plotNeed } from '../../src/sim/farm'
import { createPlot, type PlotState } from '../../src/sim/plot'
import { RIPE } from '../../src/sim/crops'

const deg = (d: number) => (d * Math.PI) / 180
const [x, z] = cellCenter(31, 3)

describe('เล็งช่องไร่ (ผู้เล่นบอกขุดยาก 22 ธ.ค.)', () => {
  it('จอยเอียงไปมารอบทิศตรง ช่องเป้าไม่เปลี่ยน', () => {
    let a = nextAim(createAim(), x, z, deg(-90))
    const first = a.cell
    expect(first).toEqual({ col: 30, row: 3 })
    for (const wobble of [-20, 15, -40, 50, -10]) {
      a = nextAim(a, x, z, deg(-90 + wobble))
      expect(a.cell).toEqual(first)
    }
  })
  it('หันไปอีกทิศจริง ๆ ช่องเป้าเปลี่ยนทันที', () => {
    const a = nextAim(createAim(), x, z, deg(-90))
    expect(nextAim(a, x, z, deg(0)).cell).toEqual({ col: 31, row: 4 })
    expect(nextAim(a, x, z, deg(180)).cell).toEqual({ col: 31, row: 2 })
  })
  it('ยืนคาบเส้นระหว่างแถว ขยับนิดเดียวเป้าไม่กระโดด แต่ล้ำเกินที่กำหนดแล้วเปลี่ยน', () => {
    let a = nextAim(createAim(), x, z + 0.45, deg(-90))
    a = nextAim(a, x, z + 0.55, deg(-90))
    expect(a.cell).toEqual({ col: 30, row: 3 })
    expect(nextAim(a, x, z + 0.5 + FIELD_MOVE.cellKeep + 0.05, deg(-90)).cell).toEqual({ col: 30, row: 4 })
  })
  it('ก้าวแรกช้าลง เดินยาวแล้วเร็วเท่าเดิม โยกเบายังช้ากว่าได้', () => {
    expect(fieldSpeed(PLAYER.runSpeed, 0)).toBe(FIELD_MOVE.speed)
    expect(fieldSpeed(PLAYER.runSpeed, 10)).toBe(PLAYER.runSpeed)
    expect(fieldSpeed(1, 0)).toBe(1)
  })
  it('ปล่อยจอยแล้วไถลไม่เกิน 1 ใน 8 ช่อง', () => {
    expect(FIELD_MOVE.speed * FIELD_MOVE.stopTime).toBeLessThan(0.125)
  })
})

describe('เก็บผลด้วยมือเปล่า', () => {
  const base = { ...createPlot('f31-3'), tilled: true }
  it('พืชสุกเก็บมือได้ ต้นเหี่ยวและเศษซากไม่ได้', () => {
    const ripe = { ...base, crop: 'radish', stage: RIPE } as PlotState
    expect(plotNeed(ripe)).toBe('sickle')
    expect(pickable(ripe)).toBe(true)
    expect(pickable(base)).toBe(false)
    expect(pickable({ ...ripe, withered: true })).toBe(false)
    expect(pickable({ ...ripe, debris: 'weed' })).toBe(false)
  })
})
