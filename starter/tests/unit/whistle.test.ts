// นกหวีด: เรียกหมาเสมอ เรียกม้าเมื่อมีม้าแล้ว ในบ้านใช้ไม่ได้ วิ่งมาหยุดข้างผู้เล่น
import { describe, expect, it } from 'vitest'
import { adoptHorse, createRanch } from '../../src/sim/animals'
import { enterPoint, followStep, ownsHorse, whistleShown, whistleText, whoComes, WHISTLE } from '../../src/sim/whistle'

describe('นกหวีด', () => {
  it('ปุ่มขึ้นเฉพาะนอกบ้าน', () => {
    expect(whistleShown(false)).toBe(true)
    expect(whistleShown(true)).toBe(false)
  })
  it('ยังไม่มีม้า = เรียกหมาตัวเดียว · มีม้าแล้ว = ทั้งคู่ · ในบ้าน = ไม่มีใคร', () => {
    const r = createRanch()
    expect(ownsHorse(r)).toBe(false)
    expect(whoComes(false, r)).toEqual(['dog'])
    const h = adoptHorse(r)
    expect(ownsHorse(h)).toBe(true)
    expect(whoComes(false, h)).toEqual(['dog', 'horse'])
    expect(whoComes(true, h)).toEqual([])
  })
  it('ข้อความแจ้งใช้ชื่อจริงของหมาและม้า', () => {
    expect(whistleText(['dog'], 'บิสกิต', 'วินดี้')).toBe('เป่านกหวีด · บิสกิตวิ่งมาแล้ว')
    expect(whistleText(['dog', 'horse'], 'บิสกิต', 'วินดี้')).toContain('บิสกิตกับวินดี้')
    expect(whistleText([], 'บิสกิต', 'วินดี้')).toContain('ในบ้าน')
  })
  it('วิ่งเข้าหาจนเหลือระยะหยุด แล้วยืนนิ่ง ไม่ทับผู้เล่น', () => {
    for (const who of ['dog', 'horse'] as const) {
      let f = enterPoint(0, 0, 0, who === 'dog' ? 0 : 1)
      expect(Math.hypot(f.x, f.z)).toBeCloseTo(WHISTLE.enterFrom, 5)
      for (let i = 0; i < 400; i++) f = followStep(f, 0, 0, 1 / 60, who)
      expect(f.moving).toBe(false)
      expect(Math.hypot(f.x, f.z)).toBeCloseTo(WHISTLE.stop[who], 3)
      // ผู้เล่นขยับนิดเดียว: ยืนรอ ไม่กระตุก · เดินหนี: วิ่งตาม
      expect(followStep(f, 0.2, 0, 1 / 60, who).moving).toBe(false)
      expect(followStep(f, 3, 3, 1 / 60, who).moving).toBe(true)
    }
  })
  it('ก้าวต่อเฟรมไม่เกินความเร็ว และไม่เลยจุดหยุด', () => {
    const f = { x: 5, z: 0, heading: 0, moving: true }
    const n = followStep(f, 0, 0, 0.1, 'dog')
    expect(5 - n.x).toBeCloseTo(WHISTLE.speed.dog * 0.1, 5)
    const big = followStep(f, 0, 0, 10, 'dog')
    expect(big.x).toBeCloseTo(WHISTLE.stop.dog, 5)
  })
})

describe('นกหวีด: เศษทศนิยม', () => {
  it('ถึงจุดหยุดแล้วต้องเลิกวิ่งทันที ไม่ค้างสถานะวิ่ง', () => {
    // ระยะไม่ลงตัว: ก้าวสุดท้ายหยุดพอดีจุดหยุด
    let f = { x: 3.3333333333, z: 1.7777777777, heading: 0, moving: true }
    for (let i = 0; i < 200 && f.moving; i++) f = followStep(f, -0.123456789, 0.987654321, 1 / 60, 'dog')
    expect(f.moving).toBe(false)
  })
})
