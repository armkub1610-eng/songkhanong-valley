import { describe, expect, it } from 'vitest'
import { directionOf, frameOf, type SpriteSheet } from '../../src/render/actor'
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
  it('เลือกทิศจากมุมกล้องและเฟรมจากเวลา', () => {
    const yaw = Math.PI / 4
    expect(directionOf(yaw, yaw)).toBe(0)
    expect(directionOf(yaw + Math.PI / 2, yaw)).toBe(2)
    expect(directionOf(yaw - Math.PI / 2, yaw)).toBe(6)
    const s: SpriteSheet = { url: '', cols: 8, rows: 5, width: 1, height: 1, dirs: 8, clips: { idle: { from: 0, frames: 1, fps: 1 }, walk: { from: 8, frames: 4, fps: 8 } } }
    expect(frameOf(s, 'walk', 0.13, 2)).toBe(8 + 8 + 1)
    expect(frameOf(s, 'ไม่มี', 0, 3)).toBe(3)
  })
})
