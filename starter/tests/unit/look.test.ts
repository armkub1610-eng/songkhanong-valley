import { describe, expect, it } from 'vitest'
import { paletteLut, pixelGrid } from '../../src/engine/pixelView'
import { ViewCamera } from '../../src/engine/viewCamera'
import { cellOfClip, directionOf, type SpriteMeta } from '../../src/render/actor'
import { cleanFarm, cleanName, readProfile } from '../../src/sim/profile'
import { createNewGame } from '../../src/sim/state'
import { toSave, validateSave } from '../../src/sim/save'
import { completion } from '../../src/sim/summary'

describe('ชื่อผู้เล่น/สวน', () => {
  it('ตัดที่ 8 ตัวอักษร และไม่ซ้ำคำว่าสวน', () => {
    expect(cleanName('  ก้องเกียรติศักดิ์ ')).toBe('ก้องเกียรติ')
    expect(cleanFarm('สวนลมโชย')).toBe('ลมโชย')
  })
  it('เซฟเก่าไม่มีชื่อยังโหลดได้ เซฟใหม่จำชื่อ', () => {
    const s = createNewGame([], 'z01-farm', 0, 0, 1)
    expect(validateSave(toSave(s)).state.profile).toBeUndefined()
    const profile = { player: 'ภูผา', farm: 'ลมโชย', dog: 'โกโก้', birthday: { season: 'winter' as const, day: 9 } }
    expect(validateSave(JSON.parse(JSON.stringify(toSave({ ...s, profile })))).state.profile).toEqual(profile)
    expect(readProfile({ player: 'ภูผา' })).toBeUndefined()
  })
  it('ความสมบูรณ์อยู่ใน 0–100', () => {
    const c = completion(createNewGame([], 'z01-farm', 0, 0, 1))
    expect(c).toBeGreaterThanOrEqual(0)
    expect(c).toBeLessThan(20)
  })
})
describe('sprite 8 ทิศ', () => {
  it('เลือกแถวทิศจากมุมกล้อง (2 = ซ้ายจอ, 6 = ขวาจอ) และเฟรมจากเวลา', () => {
    const yaw = Math.PI / 4
    expect(directionOf(yaw, yaw)).toBe(0)
    expect(directionOf(yaw + Math.PI / 2, yaw)).toBe(6)
    expect(directionOf(yaw - Math.PI / 2, yaw)).toBe(2)
    const m: SpriteMeta = { cols: 9, rows: 8, span: 1, feet: 0, clips: { idle: { col: 0, frames: 2, fps: 1, loop: true }, walk: { col: 2, frames: 4, fps: 8, loop: true }, hoe: { col: 6, frames: 3, fps: 6, loop: false } } }
    expect(cellOfClip(m, 'walk', 0.65, 2)).toEqual([3, 2])
    expect(cellOfClip(m, 'hoe', 9, 1)).toEqual([8, 1])
    expect(cellOfClip(m, 'ไม่มี', 0, 3)).toEqual([0, 3])
  })
})
describe('ภาพพิกเซล', () => {
  it('ภาพเล็กสูง 240–300 px และเม็ดเป็นจำนวนเต็มบนมือถือ', () => {
    const g = pixelGrid(844, 390, 3, 270)
    expect(g.block).toBe(4)
    expect(g.h).toBe(293)
    expect(pixelGrid(390, 844, 3, 270).w).toBe(293)
    expect(pixelGrid(844, 390, 1, 270).block).toBe(2)
  })
  it('ทุกสีถูกปัดเข้าพาเลต', () => {
    const lut = paletteLut([0x000000, 0xff0000, 0xffffff], 4)
    expect([...lut.slice(0, 3)]).toEqual([0, 0, 0])
    expect([...lut.slice(12, 15)]).toEqual([255, 0, 0])
    expect([...lut.slice(-4, -1)]).toEqual([255, 255, 255])
  })
  it('กล้องออร์โธ: ของไกลใกล้ขนาดเท่ากัน', () => {
    const c = new ViewCamera(45, 2, 0.1, 100)
    c.setSpan(10)
    const at = (z: number) => c.position.clone().set(5, 0, z).applyMatrix4(c.projectionMatrix).x
    expect(at(-5)).toBeCloseTo(0.5)
    expect(at(-50)).toBeCloseTo(0.5)
  })
})
