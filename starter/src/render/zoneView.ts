// สร้างฉาก 3D + collider จาก ZoneData (ไม่มีกติกาเกมในไฟล์นี้)
import * as THREE from 'three'
import * as assets from '../assets/registry'
import { contactShadow } from '../art/contactShadow'
import { buildGardenBackdrop, type GardenBackdrop } from '../art/garden/backdrop'
import { grassTexture } from '../art/grass'
import { planksTexture } from '../art/textures'
import type { Physics } from '../physics/physics'
import type { ZoneData, ZoneObject } from '../world/types'

export interface ZoneLabel {
  key: string
  text: string
  position: THREE.Vector3
  range: number
}

export interface ZoneView {
  root: THREE.Group
  objects: Map<string, THREE.Object3D>
  labels: ZoneLabel[]
  /** วัตถุที่มีท่าทาง (สัตว์/คน) ให้ลูปเรียก animate */
  animated: THREE.Object3D[]
  /** ชาวบ้านที่หันหน้าตามผู้เล่น */
  characters: THREE.Object3D[]
  backdrop: GardenBackdrop | null
  dispose(): void
}

const FLOOR_THICKNESS = 1
const WALL_HEIGHT = 3
/** ความสูงป้ายของเกมต้นฉบับ: เหนือหัวคน 2.23 ม. ป้ายจุดสนใจ 1.32 ม. */
const LABEL_HEIGHT = { character: 2.23, sign: 1.32, tallMax: 2.4 }
/** ระยะที่ป้ายปรากฏของเกมต้นฉบับ: คนและจุดสนใจ 3.2 ม. ป้ายสถานที่ (สูง ≥ 1.9) 12 ม. */
const LABEL_RANGE = { near: 3.2, place: 12, placeFromHeight: 1.9 }
/** เงาสัมผัสใต้ตัวคนของเกมต้นฉบับ */
const CHARACTER_SHADOW = { width: 1.72, depth: 1.09, y: 0.032 }

export function buildZone(zone: ZoneData, scene: THREE.Scene, physics: Physics): ZoneView {
  const root = new THREE.Group()
  root.name = `zone:${zone.id}`
  const [w, d] = zone.size

  let backdrop: GardenBackdrop | null = null
  const grass = grassTexture()
  if (zone.backdrop === 'garden') {
    backdrop = buildGardenBackdrop({ grass, planks: planksTexture() })
    root.add(backdrop.root)
  } else if (zone.backdrop) throw new RangeError(`ไม่รู้จักฉากนิ่ง ${zone.backdrop}`)

  // พื้นเดิน: แผ่นเดียวทั้งโซน ผิวบนอยู่ที่ y = 0
  physics.addBox({ x: 0, y: -FLOOR_THICKNESS / 2, z: 0 }, { x: w, y: FLOOR_THICKNESS / 2, z: d }, 0, 'solid')
  for (const c of zone.colliders ?? []) {
    const h = c.height ?? WALL_HEIGHT
    physics.addBox({ x: c.at[0], y: h / 2, z: c.at[1] }, { x: c.size[0] / 2, y: h / 2, z: c.size[1] / 2 }, c.rot ?? 0, c.kind)
  }
  for (const r of zone.water)
    physics.addBox({ x: r.at[0], y: WALL_HEIGHT / 2, z: r.at[1] }, { x: r.size[0] / 2, y: WALL_HEIGHT / 2, z: r.size[1] / 2 }, 0, 'block')

  const objects = new Map<string, THREE.Object3D>()
  const labels: ZoneLabel[] = []
  const animated: THREE.Object3D[] = []
  const characters: THREE.Object3D[] = []

  for (const o of zone.objects) {
    const obj = assets.make(o.category, o.id, o.options)
    obj.position.set(o.at[0], 0, o.at[1])
    obj.rotation.y = ((o.rot ?? 0) * Math.PI) / 180
    root.add(obj)
    objects.set(o.key, obj)
    const size = assets.sizeOf(obj)
    if (o.solid) addCollider(physics, o, obj)
    const isCharacter = o.category === 'characters'
    if (o.id !== 'dog') {
      // หมามีเงาในตัวโมเดลแล้ว
      const blob = isCharacter
        ? contactShadow(CHARACTER_SHADOW.width, CHARACTER_SHADOW.depth)
        : contactShadow(size.width * 1.35, size.depth * 1.35)
      blob.position.set(o.at[0], CHARACTER_SHADOW.y, o.at[1])
      blob.rotation.z = -obj.rotation.y
      root.add(blob)
    }
    if (o.label) {
      const y = isCharacter ? LABEL_HEIGHT.character : Math.min(size.height, LABEL_HEIGHT.tallMax) + 0.35
      labels.push({ key: o.key, text: o.label, position: new THREE.Vector3(o.at[0], y, o.at[1]), range: LABEL_RANGE.near })
    }
    if (o.category === 'animals' || isCharacter) animated.push(obj)
    if (isCharacter) characters.push(obj)
  }
  for (const s of zone.signs ?? []) {
    const y = s.height ?? LABEL_HEIGHT.sign
    labels.push({ key: `sign:${s.key}`, text: s.text, position: new THREE.Vector3(s.at[0], y, s.at[1]), range: y >= LABEL_RANGE.placeFromHeight ? LABEL_RANGE.place : LABEL_RANGE.near })
  }

  scene.add(root)
  return {
    root,
    objects,
    labels,
    animated,
    characters,
    backdrop,
    dispose() {
      for (const obj of objects.values()) assets.dispose(obj)
      backdrop?.dispose()
      grass.dispose()
      root.removeFromParent()
      physics.clear()
    },
  }
}

function addCollider(physics: Physics, o: ZoneObject, obj: THREE.Object3D) {
  const s = assets.sizeOf(obj)
  physics.addBox({ x: o.at[0], y: s.height / 2, z: o.at[1] }, { x: s.width / 2, y: s.height / 2, z: s.depth / 2 }, o.rot ?? 0, 'solid')
}
