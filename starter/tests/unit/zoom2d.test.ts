import { describe, expect, it } from 'vitest'
import { LOOK2D } from '../../src/data/look2d'
import { baseScale, createWheelStep, nearestLevel, renderScale, zoomScales } from '../../src/farm2d/view/zoom'

const V = LOOK2D.view
// ไร่ 36×28 ช่อง + ขอบ ≈ 1700×1200 px ภาพ; ห้องเล็ก ≈ 10×8 ม.
const FARM = [1700, 1200] as const

describe('ซูม 3 ระดับของฉาก 2D', () => {
  it('ตัวคูณทุกระดับเป็นจำนวนเต็ม ไกล < ปกติ < ใกล้ บนจอเป้าหมาย', () => {
    for (const [w, h, dpr] of [[960, 393, 2.625], [844, 390, 3], [1280, 720, 1], [1920, 1080, 1], [390, 844, 3]]) {
      const s = zoomScales(w * dpr, h * dpr, ...FARM, V)
      expect(s.every(Number.isInteger)).toBe(true)
      expect(s[1]).toBe(baseScale(w * dpr, h * dpr, V))
      expect(s[0]).toBeLessThan(s[1])
      expect(s[2]).toBe(s[1] + 1)
    }
  })
  it('ระดับไกลไม่เห็นเลยขอบแผนที่: ห้องเล็กกว่าจอ → ไกลเท่าปกติ; จอเล็กตัวคูณ 1 → ไกลเท่าปกติ', () => {
    const [far] = zoomScales(2520, 1032, ...FARM, V)
    expect(Math.ceil(2520 / far)).toBeLessThanOrEqual(FARM[0])
    expect(Math.ceil(1032 / far)).toBeLessThanOrEqual(FARM[1])
    const room = zoomScales(2520, 1032, 10 * 32, 8 * 32, V)
    expect(room[0]).toBe(room[1])
    const tiny = zoomScales(640, 360, ...FARM, V)
    expect(tiny).toEqual([1, 1, 2])
  })
  it('บีบนิ้วแล้วดีดเข้าระดับที่ใกล้ที่สุด', () => {
    const s: [number, number, number] = [3, 4, 5]
    expect(nearestLevel(s, 4.3)).toBe(0)
    expect(nearestLevel(s, 4.7)).toBe(1)
    expect(nearestLevel(s, 3.3)).toBe(-1)
    expect(nearestLevel(s, 9)).toBe(1)
    expect(nearestLevel([4, 4, 5], 3)).toBe(0) // ไกลเท่าปกติ: เลือกปกติ
  })
  it('ระหว่างเลื่อนวาดที่ระดับไม่เกินที่เห็น: ภาพขยายด้วย CSS คลุมจอเสมอ', () => {
    const s: [number, number, number] = [3, 4, 5]
    expect(renderScale(s, 4.9)).toBe(4)
    expect(renderScale(s, 5)).toBe(5)
    expect(renderScale(s, 3.99)).toBe(3)
    expect(renderScale(s, 2)).toBe(3)
  })
  it('ล้อเมาส์: หนึ่งขีดเปลี่ยนหนึ่งระดับ ทัชแพดสะสมจนครบขั้น แล้วพักก่อนขั้นถัดไป', () => {
    const step = createWheelStep()
    expect(step(Math.log(Math.exp(0.15)), 0)).toBe(1)
    expect(step(0.15, 50)).toBe(0) // ยังพัก
    expect(step(-0.05, 400)).toBe(0)
    expect(step(-0.05, 410)).toBe(0)
    expect(step(-0.05, 420)).toBe(-1)
  })
})
