import { describe, expect, it } from 'vitest'
import { ZONES } from '../../src/data/town'
import { CAN_CAPACITY } from '../../src/data/gather'
import { TRANSITION as T, ZONE_BANNER } from '../../src/data/transition'
import { createSequence } from '../../src/engine/sequence'
import { canCapacity, createGather, refill } from '../../src/sim/tools'

describe('บัวรดน้ำและลำดับเปลี่ยนฉาก', () => {
  it('ความจุตามระดับ 20/30/40/55/70 เติมแล้วเต็ม', () => {
    expect(CAN_CAPACITY.slice(1)).toEqual([20, 30, 40, 55, 70])
    for (const level of [1, 2, 3, 4, 5]) {
      const g = { ...createGather(), water: 0 }
      g.tools = { ...g.tools, can: { level, skill: 0 } }
      expect(refill(g).water).toBe(canCapacity(g))
    }
  })
  it('เปลี่ยนโซนใช้เวลารวมไม่เกิน 1.2 วินาที และทุกโซนมีป้ายชื่อ', () => {
    expect(T.walkOut + T.close + T.settle + T.open).toBeLessThanOrEqual(1.2)
    expect(Object.keys(ZONE_BANNER).sort()).toEqual(Object.keys(ZONES).sort())
  })
  it('ลำดับ: เรียก start/tick/end ครบตามลำดับ และเฟรมกระตุกไม่ทำให้ข้ามขั้น', () => {
    const log: string[] = []
    const s = createSequence()
    const step = (n: string, seconds: number) => ({ seconds, start: () => log.push(`${n}<`), tick: (k: number) => k === 1 && log.push(`${n}=1`), end: () => log.push(`${n}>`) })
    s.play([step('a', 0.1), step('b', 0), step('c', 0.1)])
    expect(s.busy()).toBe(true)
    s.update(3)
    expect(log).toEqual(['a<'])
    for (let i = 0; i < 4; i++) s.update(0.05)
    expect(log).toEqual(['a<', 'a=1', 'a>', 'b<', 'b=1', 'b>', 'c<', 'c=1', 'c>'])
    expect(s.busy()).toBe(false)
  })
})
