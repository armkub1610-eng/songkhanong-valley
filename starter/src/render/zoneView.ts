// สร้างฉาก 3D + collider จาก ZoneData (ไม่มีกติกาเกมในไฟล์นี้)
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as assets from '../assets/registry'
import { VISUAL } from '../data/visual'
import type { Physics } from '../physics/physics'
import { groundCells } from '../world/geometry'
import type { ZoneData, ZoneObject } from '../world/types'
import { contactShadowMaterial, grassTexture } from './textures'

export interface ZoneLabel {
  key: string
  text: string
  position: THREE.Vector3
}

export interface ZoneView {
  root: THREE.Group
  objects: Map<string, THREE.Object3D>
  labels: ZoneLabel[]
  /** วัตถุที่มีท่าทาง (สัตว์/คน) ให้ลูปเรียก animate */
  animated: THREE.Object3D[]
  dispose(): void
}

const GROUND_THICKNESS = 1
const WALL_HEIGHT = 3
/** ป้ายของสิ่งสูง (บ้าน/ต้นไม้) ลอยไม่เกินระดับนี้ จะได้อยู่ในจอที่กล้องมุมเฉียง */
const LABEL_MAX_HEIGHT = 2.4

export function buildZone(zone: ZoneData, scene: THREE.Scene, physics: Physics): ZoneView {
  const root = new THREE.Group()
  root.name = `zone:${zone.id}`
  const [w, d] = zone.size
  const rep = VISUAL.grassTexture.repeat

  // พื้นหญ้า: กล่องย่อยรอบร่องน้ำ รวมเป็น mesh เดียว
  const parts: THREE.BufferGeometry[] = []
  for (const c of groundCells(zone)) {
    const cw = c.x1 - c.x0
    const cd = c.z1 - c.z0
    const g = new THREE.BoxGeometry(cw, GROUND_THICKNESS, cd)
    g.translate((c.x0 + c.x1) / 2, -GROUND_THICKNESS / 2, (c.z0 + c.z1) / 2)
    const pos = g.attributes.position
    const uv = g.attributes.uv
    for (let i = 0; i < pos.count; i++)
      uv.setXY(i, (pos.getX(i) / w) * rep[0] + pos.getY(i) * 0.3, (pos.getZ(i) / d) * rep[1] + pos.getY(i) * 0.3)
    parts.push(g)
    physics.addBox(
      { x: (c.x0 + c.x1) / 2, y: -GROUND_THICKNESS / 2, z: (c.z0 + c.z1) / 2 },
      { x: cw / 2, y: GROUND_THICKNESS / 2, z: cd / 2 },
      0,
      'solid',
    )
  }
  const grass = grassTexture()
  const ground = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ map: grass }))
  ground.receiveShadow = true
  ground.name = 'ground'
  root.add(ground)
  parts.forEach((g) => g.dispose())

  // ก้นคลอง (กันมองทะลุใต้ผิวน้ำ)
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 60, d + 60),
    new THREE.MeshLambertMaterial({ color: 0x2c6f78 }),
  )
  bed.rotation.x = -Math.PI / 2
  bed.position.y = -GROUND_THICKNESS + 0.02
  root.add(bed)

  // กันเดินลงน้ำและออกนอกโซน
  for (const r of zone.water)
    physics.addBox(
      { x: r.at[0], y: WALL_HEIGHT / 2 - 0.5, z: r.at[1] },
      { x: r.size[0] / 2, y: WALL_HEIGHT / 2, z: r.size[1] / 2 },
      0,
      'block',
    )
  const t = 0.5
  const walls: [number, number, number, number][] = [
    [0, -d / 2 - t, w / 2 + 1, t],
    [0, d / 2 + t, w / 2 + 1, t],
    [-w / 2 - t, 0, t, d / 2 + 1],
    [w / 2 + t, 0, t, d / 2 + 1],
  ]
  for (const [x, z, hx, hz] of walls)
    physics.addBox({ x, y: WALL_HEIGHT / 2, z }, { x: hx, y: WALL_HEIGHT / 2, z: hz }, 0, 'block')

  const shadowMat = contactShadowMaterial()
  const shadowGeo = new THREE.PlaneGeometry(1, 1)
  const objects = new Map<string, THREE.Object3D>()
  const labels: ZoneLabel[] = []
  const animated: THREE.Object3D[] = []

  for (const o of zone.objects) {
    const obj = assets.make(o.category, o.id, o.options)
    obj.position.set(o.at[0], 0, o.at[1])
    obj.rotation.y = ((o.rot ?? 0) * Math.PI) / 180
    root.add(obj)
    objects.set(o.key, obj)
    const size = assets.sizeOf(obj)
    if (o.solid) addCollider(physics, o, obj)
    // เงาสัมผัสใต้วัตถุ (ช่วยตอนปิดเงาระดับต่ำ)
    const blob = new THREE.Mesh(shadowGeo, shadowMat)
    blob.rotation.x = -Math.PI / 2
    blob.rotation.z = -obj.rotation.y
    blob.scale.set(size.width * 1.35, size.depth * 1.35, 1)
    blob.position.set(o.at[0], 0.015, o.at[1])
    blob.renderOrder = 1
    root.add(blob)
    if (o.label)
      labels.push({ key: o.key, text: o.label, position: new THREE.Vector3(o.at[0], Math.min(size.height, LABEL_MAX_HEIGHT) + 0.35, o.at[1]) })
    if (o.category === 'animals' || o.category === 'characters') animated.push(obj)
  }

  scene.add(root)
  return {
    root,
    objects,
    labels,
    animated,
    dispose() {
      for (const obj of objects.values()) assets.dispose(obj)
      ground.geometry.dispose()
      ;(ground.material as THREE.Material).dispose()
      grass.dispose()
      shadowGeo.dispose()
      shadowMat.map?.dispose()
      shadowMat.dispose()
      root.removeFromParent()
      physics.clear()
    },
  }
}

function addCollider(physics: Physics, o: ZoneObject, obj: THREE.Object3D) {
  const s = assets.sizeOf(obj)
  // ของจริงหมวดธรรมชาติชนแค่ลำต้น; กล่องชั่วคราวชนเต็มกล่อง
  const trunk = o.category === 'nature' && !assets.isPlaceholder(obj) && s.height > 1.5
  const hx = trunk ? Math.min(0.45, s.width / 2) : s.width / 2
  const hz = trunk ? Math.min(0.45, s.depth / 2) : s.depth / 2
  physics.addBox({ x: o.at[0], y: s.height / 2, z: o.at[1] }, { x: hx, y: s.height / 2, z: hz }, o.rot ?? 0, 'solid')
}
