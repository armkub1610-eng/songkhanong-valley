// กล้องตามตัวแบบเกมต้นฉบับ (readable/game.mjs 36519–36540): ใกล้ตัวละคร มุมก้มต่ำ เห็นฉากหลังเป็นชั้น
import * as THREE from 'three'
import { LOOK_V3 } from '../data/look'
import { VISUAL } from '../data/visual'
import type { Physics } from '../physics/physics'

const C = VISUAL.camera
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const smoothstep = (x: number, a: number, b: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** กล้องล็อกมุมเฉียงจากบน (ART_DIRECTION_V2 ข้อ 1) */
export interface CameraLock {
  /** ความสูงของภาพตรงจุดที่มอง (เมตร) 2 ระดับ [ใกล้, ไกล] */
  levels: readonly [number, number]
  /** ขอบเขตของจุดที่มอง ต่อระดับซูม */
  bounds: readonly [Bounds, Bounds]
  /** ระดับซูมตอนเข้า (ในห้องเริ่มที่ไกล = เห็นทั้งห้อง) */
  start?: 0 | 1
  /** เลื่อนจุดที่มองขึ้นไปทางบนจอ (เมตร) */
  lead: number
}
interface Bounds {
  x0: number
  x1: number
  z0: number
  z1: number
}

export interface FollowCamera {
  /** ล็อก/ปลดล็อก (null = กล้องตามหลังแบบเดิม) */
  setLock(lock: CameraLock | null): void
  locked(): boolean
  /** กำลังคุย: ยกภาพขึ้นให้พ้นกล่องบทพูด */
  talking: boolean
  yaw: number
  /** มุมก้มที่ผู้เล่นปรับเพิ่มจากมุมฐาน (ช่วง C.tilt) */
  tilt: number
  zoom: number
  /** มุมก้มจริง (เรเดียน) และระยะจริงหลังหลบสิ่งกีดขวาง */
  pitch: number
  distance: number
  occluded: boolean
  rotate(dYaw: number, dTilt: number): void
  zoomBy(factor: number): void
  zoomPercent(): number
  reset(): void
  update(dt: number, target: THREE.Vector3, physics: Physics): void
}

export function createFollowCamera(camera: THREE.PerspectiveCamera, lines: () => number): FollowCamera {
  const focus = new THREE.Vector3()
  const dir = new THREE.Vector3()
  let smoothZoom: number = C.zoom
  let lock: CameraLock | null = null
  let level: 0 | 1 = 0
  /** ระดับซูมกลางแจ้งที่ผู้เล่นเลือกไว้ (กลับจากในห้องแล้วยังอยู่) */
  let kept: 0 | 1 = 0
  let fresh = true
  const aim = new THREE.Vector3()
  const at = new THREE.Vector3()
  const L = LOOK_V3.camera
  const right = new THREE.Vector3()
  const up = new THREE.Vector3()
  const inside = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : clamp(v, a, b))

  const cam: FollowCamera = {
    yaw: C.yaw,
    tilt: 0,
    zoom: C.zoom,
    pitch: Math.atan(C.pitchSlope),
    distance: C.zoom,
    occluded: false,
    talking: false,
    setLock(next) {
      if (!!lock !== !!next && !next) cam.zoom = smoothZoom = C.zoom
      if (lock && lock.start === undefined) kept = level
      lock = next
      fresh = true
      level = next?.start ?? kept
      camera.fov = next ? L.fov : C.fov
      camera.updateProjectionMatrix()
      if (next) {
        cam.yaw = L.yaw
        cam.tilt = 0
        smoothZoom = next.levels[level]
      }
    },
    locked: () => !!lock,
    rotate(dYaw, dTilt) {
      if (lock) return
      cam.yaw += dYaw
      cam.tilt = clamp(cam.tilt + dTilt, C.tilt[0], C.tilt[1])
    },
    zoomBy(factor) {
      if (lock) {
        if (Math.abs(factor - 1) > 0.004) level = factor > 1 ? 1 : 0
        return
      }
      cam.zoom = clamp(cam.zoom * factor, C.zoomMin, C.zoomMax)
    },
    zoomPercent: () => Math.round((C.zoom * 100) / cam.zoom),
    reset() {
      if (lock) {
        level = 0
        return
      }
      cam.yaw = C.yaw
      cam.tilt = 0
      cam.zoom = C.zoom
    },
    update(dt, target, physics) {
      if (lock) {
        const b = lock.bounds[level]
        const lead = cam.talking && lock.lead ? L.talkLead : lock.lead
        aim.set(inside(target.x - Math.sin(L.yaw) * lead, b.x0, b.x1), L.focusY, inside(target.z - Math.cos(L.yaw) * lead, b.z0, b.z1))
        if (fresh) focus.copy(aim)
        else focus.lerp(aim, 1 - Math.exp(-dt * L.follow))
        fresh = false
        cam.yaw = L.yaw
        cam.pitch = L.pitch
        // เปลี่ยนระดับซูมทันที: ค่อย ๆ ซูมแล้วเม็ดพิกเซลไหล
        cam.zoom = smoothZoom = lock.levels[level]
        const tall = camera.aspect >= 1 ? smoothZoom : (smoothZoom * L.portrait) / camera.aspect
        cam.distance = tall / 2 / Math.tan((L.fov * Math.PI) / 360)
        cam.occluded = false
        dir.set(Math.sin(L.yaw) * Math.cos(L.pitch), Math.sin(L.pitch), Math.cos(L.yaw) * Math.cos(L.pitch))
        // ขยับกล้องทีละ 1 เม็ดพิกเซล (วัดที่จุดที่มอง) ลายพื้นจึงไม่ระยิบเวลาเดิน
        const texel = tall / Math.max(1, lines())
        right.set(Math.cos(L.yaw), 0, -Math.sin(L.yaw))
        up.crossVectors(dir, right)
        const snap = (axis: THREE.Vector3) => {
          const s = at.dot(axis)
          at.addScaledVector(axis, Math.round(s / texel) * texel - s)
        }
        at.copy(focus)
        snap(right)
        snap(up)
        camera.position.copy(at).addScaledVector(dir, cam.distance)
        camera.lookAt(at)
        return
      }
      smoothZoom += (cam.zoom - smoothZoom) * (1 - Math.exp(-dt * C.zoomResponse))
      const near = smoothstep(smoothZoom, C.zoomMin, C.zoom)
      cam.pitch = clamp(
        Math.atan(C.pitchSlope) + cam.tilt + C.farTilt.perUnit * Math.max(0, smoothZoom - C.farTilt.from),
        C.pitchClamp[0],
        C.pitchClamp[1],
      )
      focus.set(target.x, target.y + C.focusHeight.base + near * C.focusHeight.extra, target.z)
      dir.set(Math.sin(cam.yaw), Math.tan(cam.pitch), Math.cos(cam.yaw)).normalize()
      const free = physics.cameraDistance(focus, dir, smoothZoom)
      cam.occluded = free < smoothZoom - 1e-3
      cam.distance = cam.occluded ? Math.max(C.minDistance, free - C.pullIn) : smoothZoom
      camera.position.copy(focus).addScaledVector(dir, cam.distance)
      camera.lookAt(focus)
    },
  }
  return cam
}
