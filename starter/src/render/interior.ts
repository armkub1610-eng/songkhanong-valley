// ฉากภายในอาคารแบบมาตรฐาน: พื้นไม้ ผนังสามด้าน เคาน์เตอร์ พรมหน้าประตู — รวมเป็น mesh เดียว (draw call เดียว)
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { INTERIOR_LOOK as L } from '../data/visual'
import type { Physics } from '../physics/physics'
import { zoneBounds } from '../world/geometry'
import type { ZoneData } from '../world/types'

const FLOOR_THICKNESS = 0.4

export function buildInterior(zone: ZoneData, root: THREE.Group, physics: Physics): () => void {
  const b = zoneBounds(zone)
  const w = b.x1 - b.x0
  const d = b.z1 - b.z0
  const cx = (b.x0 + b.x1) / 2
  const cz = (b.z0 + b.z1) / 2
  const parts: THREE.BufferGeometry[] = []
  const color = new THREE.Color()
  const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, hex: number) => {
    const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed()
    g.translate(x, y, z)
    color.setHex(hex)
    const n = g.attributes.position.count
    const col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) col.set([color.r, color.g, color.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    parts.push(g)
  }
  const t = L.wallThickness
  const h = L.wallHeight
  box(w + 2 * t, FLOOR_THICKNESS, d + 2 * t, cx, -FLOOR_THICKNESS / 2, cz, L.floor) // พื้น
  box(w + 2 * t, h, t, cx, h / 2, b.z0 - t / 2, L.wall) // ผนังหลัง
  box(t, h, d, b.x0 - t / 2, h / 2, cz, L.wall) // ผนังซ้าย
  box(t, h, d, b.x1 + t / 2, h / 2, cz, L.wall) // ผนังขวา
  box(w + 2 * t, 0.18, t * 1.2, cx, 0.09, b.z0 - t / 2 + 0.03, L.trim) // บัวเชิงผนัง
  const counter = (zone.markers ?? []).find((m) => m.action === 'counter')
  if (counter) {
    const [sx, sy, sz] = L.counterSize
    box(sx, sy, sz, counter.at[0], sy / 2, counter.at[1], L.counter)
    physics.addBox({ x: counter.at[0], y: sy / 2, z: counter.at[1] }, { x: sx / 2, y: sy / 2, z: sz / 2 }, 0, 'solid')
  }
  const exit = (zone.markers ?? []).find((m) => m.action === 'exit')
  if (exit) box(1.6, 0.03, 1, exit.at[0], 0.015, exit.at[1], L.doorMat) // พรมหน้าประตู
  physics.addBox({ x: cx, y: -FLOOR_THICKNESS / 2, z: cz }, { x: w / 2 + t, y: FLOOR_THICKNESS / 2, z: d / 2 + t }, 0, 'solid')

  const geo = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = 'interior'
  mesh.receiveShadow = true
  root.add(mesh)
  return () => {
    geo.dispose()
    mat.dispose()
  }
}
