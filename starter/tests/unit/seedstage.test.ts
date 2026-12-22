import { expect, it } from 'vitest'
import { CROPS } from '../../src/data/crops'
import { isSeed, stageFor } from '../../src/sim/crops'
import { createPlot } from '../../src/sim/plot'

it('พืชทุกชนิดเริ่มจากเมล็ด แล้วงอกก่อนถึงระยะที่สอง', () => {
  for (const c of CROPS) {
    const at = (growth: number) => ({ ...createPlot('f0-0', c.id), growth, stage: stageFor(c, growth) })
    expect(isSeed(at(0)), c.id).toBe(true)
    let first = 1
    while (stageFor(c, first) === 0) first++
    expect(isSeed(at(first)), c.id).toBe(false)
    if (first > 1) expect(isSeed(at(first - 1)), `${c.id} ต้องเห็นต้นอ่อน`).toBe(false)
    expect(isSeed({ ...at(0), regrown: true })).toBe(false)
  }
})
