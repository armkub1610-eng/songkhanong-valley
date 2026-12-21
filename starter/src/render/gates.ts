// ประตูรั้วคอก: บานไม้เปิดเองเมื่อผู้เล่นเข้าใกล้ ปิดเองเมื่อเดินผ่าน (CAST_AND_TOWN 2.1) และแผ่นสะพานไม้ที่ฝั่งเกมเพิ่ม
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ZoneData } from '../world/types'

const GATE = { near: 2.4, openAngle: 1.75, speed: 6, height: 1.05, wood: 0xb5743c, plank: 0xc98a4c, doubleFrom: 2.4 }

export interface Gates {
  update(dt: number, x: number, z: number): void
  dispose(): void
}

export function createGates(zone: ZoneData, root: THREE.Object3D): Gates {
  const mat = new THREE.MeshLambertMaterial({ color: GATE.wood })
  const geos: THREE.BufferGeometry[] = []
  const leaves: { pivot: THREE.Group; closed: number; dir: number; open: number; cx: number; cz: number; reach: number }[] = []
  const leaf = (len: number) => {
    const box = (w: number, h: number, d: number, x: number, y: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, 0)
    const parts = [box(0.1, GATE.height, 0.1, 0.05, GATE.height / 2), box(0.1, GATE.height, 0.1, len - 0.05, GATE.height / 2), ...[0.3, 0.6, 0.9].map((y) => box(len, 0.1, 0.06, len / 2, y))]
    const g = mergeGeometries(parts)!
    parts.forEach((p) => p.dispose())
    geos.push(g)
    return g
  }
  for (const g of zone.gates ?? []) {
    const len = Math.hypot(g.to[0] - g.from[0], g.to[1] - g.from[1])
    const double = len > GATE.doubleFrom
    const geo = leaf((double ? len / 2 : len) - 0.06)
    for (const [a, b, dir] of double ? ([[g.from, g.to, 1], [g.to, g.from, -1]] as const) : ([[g.from, g.to, 1]] as const)) {
      const pivot = new THREE.Group()
      const mesh = new THREE.Mesh(geo, mat)
      mesh.castShadow = true
      pivot.add(mesh)
      pivot.position.set(a[0], 0, a[1])
      const closed = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
      pivot.rotation.y = closed
      root.add(pivot)
      leaves.push({ pivot, closed, dir, open: 0, cx: (g.from[0] + g.to[0]) / 2, cz: (g.from[1] + g.to[1]) / 2, reach: GATE.near + len / 2 })
    }
  }
  const plank = new THREE.MeshLambertMaterial({ color: GATE.plank })
  for (const b of zone.bridges ?? []) {
    const along = b.size[0] >= b.size[1]
    const [w, d] = b.size
    const parts = [new THREE.BoxGeometry(w + 0.6, 0.3, d).translate(b.at[0], -0.13, b.at[1])]
    for (const s of [-1, 1]) {
      const [rx, rz] = along ? [b.at[0], b.at[1] + (s * d) / 2] : [b.at[0] + (s * w) / 2, b.at[1]]
      parts.push(new THREE.BoxGeometry(along ? w : 0.12, 0.1, along ? 0.12 : d).translate(rx, 0.65, rz))
      for (const t of [-0.5, 0, 0.5]) parts.push(new THREE.BoxGeometry(0.2, 1.7, 0.2).translate(rx + (along ? t * w : 0), -0.1, rz + (along ? 0 : t * d)))
    }
    const g = mergeGeometries(parts)!
    parts.forEach((p) => p.dispose())
    geos.push(g)
    const mesh = new THREE.Mesh(g, plank)
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
  }
  return {
    update(dt, x, z) {
      const k = 1 - Math.exp(-dt * GATE.speed)
      for (const l of leaves) {
        const want = Math.hypot(x - l.cx, z - l.cz) < l.reach ? 1 : 0
        l.open += (want - l.open) * k
        l.pivot.rotation.y = l.closed + l.dir * l.open * GATE.openAngle
      }
    },
    dispose() {
      geos.forEach((g) => g.dispose())
      mat.dispose()
      plank.dispose()
    },
  }
}
