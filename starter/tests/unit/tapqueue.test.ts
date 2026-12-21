import { expect, it } from 'vitest'
import { createSequence, createTapQueue } from '../../src/engine/sequence'

it('แตะระหว่างลำดับเดิน: จำไว้ ทำครั้งเดียวทันทีที่จบ ใช้การแตะล่าสุด; ว่างอยู่ = ทำทันที', () => {
  const seq = createSequence()
  const taps = createTapQueue(() => seq.busy())
  const log: string[] = []
  taps.run(() => log.push('ว่าง'))
  expect(log).toEqual(['ว่าง'])
  seq.play([{ seconds: 0.1 }])
  taps.run(() => log.push('แผนที่'))
  taps.run(() => log.push('กระเป๋า'))
  taps.flush()
  expect(log).toEqual(['ว่าง'])
  for (let i = 0; i < 4; i++) { seq.update(0.05); taps.flush() }
  expect(log).toEqual(['ว่าง', 'กระเป๋า'])
})
