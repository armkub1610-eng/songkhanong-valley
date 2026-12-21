import { describe, expect, it } from 'vitest'
import { paletteLut, pixelGrid } from '../../src/engine/pixelView'
import * as THREE from 'three'
import { createFollowCamera } from '../../src/camera/followCamera'
import { LOOK_V3 } from '../../src/data/look'
import type { Physics } from '../../src/physics/physics'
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
  it('ลดความอิ่มสีโดยความสว่างเท่าเดิม', () => {
    const [r, g, b] = paletteLut([0xff0000], 2, 0.5)
    expect(r - g).toBeCloseTo(128, -1)
    expect(r * 0.299 + g * 0.587 + b * 0.114).toBeCloseTo(76, -1)
  })
})
describe('กล้องตามด่านตรวจ LOOK_GATE ข้อ 1', () => {
  const L = LOOK_V3.camera
  it.each([['ฟาร์ม', L.outdoor, L.lead], ['ในบ้าน', L.indoor, 0]] as const)('%s: ก้ม 40–48° FOV 25–32° ผู้เล่น 15–18%% ของจอ', (_n, levels, lead) => {
    for (const i of [0, 1] as const) {
      const c = new THREE.PerspectiveCamera(48, 844 / 390, 0.08, 150)
      const f = createFollowCamera(c, () => 260)
      const b = { x0: -50, x1: 50, z0: -50, z1: 50 }
      f.setLock({ levels, bounds: [b, b], start: i, lead })
      f.update(0.016, new THREE.Vector3(), {} as Physics)
      c.updateMatrixWorld()
      const down = -c.getWorldDirection(new THREE.Vector3()).y
      const deg = THREE.MathUtils.radToDeg(Math.asin(down))
      expect(deg).toBeGreaterThanOrEqual(40)
      expect(deg).toBeLessThanOrEqual(48)
      expect(c.fov).toBeGreaterThanOrEqual(25)
      expect(c.fov).toBeLessThanOrEqual(32)
      // แผ่นภาพผู้เล่นขนานจอ สูง 51 px ที่ 22 px/ม.
      const feet = new THREE.Vector3().applyMatrix4(c.matrixWorldInverse)
      const head = feet.clone().setY(feet.y + 51 / 22)
      const [y0, y1] = [feet, head].map((v) => v.applyMatrix4(c.projectionMatrix).y)
      expect((y1 - y0) / 2).toBeGreaterThanOrEqual(0.15)
      expect((y1 - y0) / 2).toBeLessThanOrEqual(0.18)
      if (lead) expect((y0 + y1) / 2).toBeLessThan(0)
    }
  })
})
