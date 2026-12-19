import * as THREE from 'three'
import { VISUAL } from '../data/visual'
import type { Physics } from '../physics/physics'

const C = VISUAL.camera
const PITCH_MIN = 0.08
const PITCH_MAX = 1.38
// กล้องของเกมต้นฉบับ (readable/game.mjs 36524–36543): เป้าสูงขึ้นเมื่อซูมออก มุมเงยเพิ่มเมื่อซูมเกิน 8 ม.
const smoothstep = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const targetHeight = (zoom: number) => C.targetBase + C.targetRise * smoothstep(zoom, C.zoomMin, C.zoom)

export interface FollowCamera {
  yaw: number
  pitch: number
  zoom: number
  /** ระยะจริงหลังหลบสิ่งกีดขวาง */
  distance: number
  occluded: boolean
  rotate(dYaw: number, dPitch: number): void
  zoomBy(factor: number): void
  reset(): void
  snap(target: THREE.Vector3): void
  update(dt: number, target: THREE.Vector3, physics: Physics): void
}

export function createFollowCamera(camera: THREE.PerspectiveCamera): FollowCamera {
  const focus = new THREE.Vector3()
  const dir = new THREE.Vector3()
  let smoothDist: number = C.zoom
  let smoothZoom: number = C.zoom
  let first = true

  const cam: FollowCamera = {
    yaw: C.yaw,
    pitch: C.pitch,
    zoom: C.zoom,
    distance: C.zoom,
    occluded: false,
    rotate(dYaw, dPitch) {
      cam.yaw += dYaw
      cam.pitch = Math.min(C.pitch + C.pitchUp, Math.max(C.pitch - C.pitchDown, cam.pitch + dPitch))
    },
    zoomBy(factor) {
      cam.zoom = Math.min(C.zoomMax, Math.max(C.zoomMin, cam.zoom * factor))
    },
    reset() {
      cam.yaw = C.yaw
      cam.pitch = C.pitch
      cam.zoom = C.zoom
    },
    snap(target) {
      focus.set(target.x, target.y + targetHeight(cam.zoom), target.z)
      smoothZoom = cam.zoom
      first = false
    },
    update(dt, target, physics) {
      smoothZoom += (cam.zoom - smoothZoom) * (1 - Math.exp(-dt * C.zoomEase))
      const ty = target.y + targetHeight(smoothZoom)
      if (first) cam.snap(target)
      else {
        const k = 1 - Math.exp(-dt / 0.12) // ตามตัวละครแบบหน่วงนุ่ม
        focus.x += (target.x - focus.x) * k
        focus.y += (ty - focus.y) * k
        focus.z += (target.z - focus.z) * k
      }
      const pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, cam.pitch + C.pitchPerZoom * Math.max(0, smoothZoom - C.pitchZoomFrom)))
      const cp = Math.cos(pitch)
      dir.set(Math.sin(cam.yaw) * cp, Math.sin(pitch), Math.cos(cam.yaw) * cp)
      const free = physics.cameraDistance(focus, dir, smoothZoom)
      cam.occluded = free < smoothZoom - 1e-3
      const want = cam.occluded ? Math.max(1, free - C.pullIn) : smoothZoom
      // ร่นเข้าทันทีเมื่อชน (กันทะลุ) แต่ถอยออกแบบนุ่ม
      smoothDist = want < smoothDist ? want : smoothDist + (want - smoothDist) * (1 - Math.exp(-dt / 0.18))
      cam.distance = smoothDist
      camera.position.copy(focus).addScaledVector(dir, smoothDist)
      camera.lookAt(focus)
    },
  }
  return cam
}
