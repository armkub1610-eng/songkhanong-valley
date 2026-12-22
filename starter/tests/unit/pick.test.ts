// เก็บผักด้วยมือเปล่า (เทียบเกมต้นแบบ 22 ธ.ค. 2026)
import { expect, it } from 'vitest'
import { pickable, plotNeed } from '../../src/sim/farm'
import { createPlot, type PlotState } from '../../src/sim/plot'
import { RIPE } from '../../src/sim/crops'
import { ringAround } from '../../src/sim/field'

it('พืชสุกเก็บมือได้ ต้นเหี่ยว เศษซาก และหญ้าเลี้ยงสัตว์ไม่ได้', () => {
  const ripe: PlotState = createPlot('f31-3', 'radish', RIPE)
  expect(plotNeed(ripe)).toBe('sickle')
  expect(pickable(ripe)).toBe(true)
  expect(pickable(createPlot('f31-3', 'radish', RIPE - 1))).toBe(false)
  expect(pickable({ ...ripe, withered: true })).toBe(false)
  expect(pickable({ ...ripe, debris: 'weed' })).toBe(false)
  expect(pickable({ ...ripe, crop: 'fodder' })).toBe(false)
})

it('หว่านรอบตัว 8 ช่อง เว้นช่องกลาง', () => {
  const ring = ringAround('f31-3')
  expect(ring).toHaveLength(8)
  expect(ring).not.toContain('f31-3')
  expect([...ring].sort()).toEqual(['f30-2', 'f30-3', 'f30-4', 'f31-2', 'f31-4', 'f32-2', 'f32-3', 'f32-4'])
})
