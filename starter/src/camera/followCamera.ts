// กล้องตามตัวแบบเกมต้นฉบับ (readable/game.mjs 36519–36540): ใกล้ตัวละคร มุมก้มต่ำ เห็นฉากหลังเป็นชั้น
import * as THREE from 'three'
import { VISUAL } from '../data/visual'
import type { Physics } from '../physics/physics'

const C = VISUAL.camera
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const smoothstep = (x: number, a: number, b: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

export interface FollowCamera {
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

export function createFollowCamera(camera: THREE.PerspectiveCamera): FollowCamera {
  const focus = new THREE.Vector3()
  const dir = new THREE.Vector3()
  let smoothZoom: number = C.zoom

  const cam: FollowCamera = {
    yaw: C.yaw,
    tilt: 0,
    zoom: C.zoom,
    pitch: Math.atan(C.pitchSlope),
    distance: C.zoom,
    occluded: false,
    rotate(dYaw, dTilt) {
      cam.yaw += dYaw
      cam.tilt = clamp(cam.tilt + dTilt, C.tilt[0], C.tilt[1])
    },
    zoomBy(factor) {
      cam.zoom = clamp(cam.zoom * factor, C.zoomMin, C.zoomMax)
    },
    zoomPercent: () => Math.round((C.zoom * 100) / cam.zoom),
    reset() {
      cam.yaw = C.yaw
      cam.tilt = 0
      cam.zoom = C.zoom
    },
    update(dt, target, physics) {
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
