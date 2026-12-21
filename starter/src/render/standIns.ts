// ของตัวแทนที่ฝั่งกราฟิกยังไม่ได้ส่ง: วางเฉพาะเมื่อฉากไม่มี object ชื่อนั้น (ฝั่งกราฟิกตั้งชื่อ object แล้วของตัวแทนหายเอง)
//  - ก๊อกน้ำหน้าบ้าน: object ชื่อ `tap`
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ZoneData } from '../world/types'

export interface StandIns {
  dispose(): void
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)

export function createStandIns(zone: ZoneData, root: THREE.Object3D): StandIns {
  const geos: THREE.BufferGeometry[] = []
  const mats: THREE.Material[] = []
  const add = (parts: THREE.BufferGeometry[], color: number, x: number, z: number) => {
    const g = mergeGeometries(parts)!
    parts.forEach((p) => p.dispose())
    const m = new THREE.MeshLambertMaterial({ color })
    geos.push(g)
    mats.push(m)
    const mesh = new THREE.Mesh(g, m)
    mesh.position.set(x, 0, z)
    mesh.castShadow = true
    root.add(mesh)
  }
  const tap = zone.markers?.find((m) => m.action === 'tap')
  if (tap && !root.getObjectByName('tap')) {
    const [x, z] = tap.at
    add([box(0.12, 0.95, 0.12, 0, 0.475, 0), box(0.1, 0.1, 0.34, 0, 0.88, 0.17), box(0.1, 0.16, 0.1, 0, 0.8, 0.32), box(0.26, 0.06, 0.06, 0, 1, 0.08)], 0x8f9aa3, x, z - 0.42)
  }
  return {
    dispose() {
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
    },
  }
}
