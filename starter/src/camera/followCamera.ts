import * as THREE from 'three'
import { VISUAL } from '../data/visual'
import type { Physics } from '../physics/physics'

const C = VISUAL.camera
const PITCH_MIN = 0.22
const PITCH_MAX = 1.38
const TARGET_HEIGHT = 1.1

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
  let first = true

  const cam: FollowCamera = {
    yaw: C.yaw,
    pitch: C.pitch,
    zoom: C.zoom,
    distance: C.zoom,
    occluded: false,
    rotate(dYaw, dPitch) {
      cam.yaw += dYaw
      cam.pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, cam.pitch + dPitch))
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
      focus.set(target.x, target.y + TARGET_HEIGHT, target.z)
      first = false
    },
    update(dt, target, physics) {
      const ty = target.y + TARGET_HEIGHT
      if (first) cam.snap(target)
      else {
        const k = 1 - Math.exp(-dt / 0.12) // ตามตัวละครแบบหน่วงนุ่ม
        focus.x += (target.x - focus.x) * k
        focus.y += (ty - focus.y) * k
        focus.z += (target.z - focus.z) * k
      }
      const cp = Math.cos(cam.pitch)
      dir.set(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp)
      const free = physics.cameraDistance(focus, dir, cam.zoom)
      cam.occluded = free < cam.zoom - 1e-3
      const want = cam.occluded ? Math.max(0.6, free - C.pullIn) : cam.zoom
      // ร่นเข้าทันทีเมื่อชน (กันทะลุ) แต่ถอยออกแบบนุ่ม
      smoothDist = want < smoothDist ? want : smoothDist + (want - smoothDist) * (1 - Math.exp(-dt / 0.18))
      cam.distance = smoothDist
      camera.position.copy(focus).addScaledVector(dir, smoothDist)
      camera.lookAt(focus)
    },
  }
  return cam
}
