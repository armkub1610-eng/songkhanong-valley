// พืชในแปลง (หมวด flowers ของ docs/ASSETS.md) — เริ่มจากสามชนิดของเกมต้นฉบับ (readable/game.mjs 23823–23853, 34480–34515)
// หนึ่งแปลงมีสองกอ แต่ละกอ = ก้าน + ใบ 14–19 ใบบิดวนขึ้นไป (ใบจาก leaf.ts) ผลสุกห้อยกอละ 3 ผล (Lathe + Phong)
// ระยะโตใช้การย่อ/ขยายทั้งกอ: ต้นกล้า 0.22 → โต 1 0.5 → โต 2 0.76 → สุก 1
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BALL_LOW, bake, disposeBaked, part } from '../kit'
import { LEAF_TWIST, leafGeometry, leafMaterial, mergeLeaves } from '../leaf'
import { glossy, latheGeometry, PROFILE, PRODUCE_COLOR } from '../produce'

export const STAGES = ['seedling', 'young', 'growing', 'ripe'] as const
export type Stage = (typeof STAGES)[number]
const STAGE_SCALE: Record<Stage, number> = { seedling: 0.22, young: 0.5, growing: 0.76, ripe: 1 }

interface CropLook {
  name: string
  leaf: THREE.BufferGeometry
  leafCount: number
  /** ใบเริ่มที่ความสูงนี้แล้วไล่ขึ้นใบละ 0.06 (0 = แตกจากโคนทุกใบ เช่น ตะไคร้) */
  leafBase: number
  leafStep: number
  fruit?: { geometry: THREE.BufferGeometry; color: number }
}

const LOOKS: Record<string, CropLook> = {
  chili: {
    name: 'พริก',
    leaf: leafGeometry(0.119, 0.46, 0.47, 0.55, 0x55b832),
    leafCount: 14,
    leafBase: 0.23,
    leafStep: 0.06,
    fruit: { geometry: latheGeometry(PROFILE.chili, 10), color: PRODUCE_COLOR.chili },
  },
  eggplant: {
    name: 'มะเขือม่วง',
    leaf: leafGeometry(0.199, 0.53, 0.47, 0.59, 0x379441),
    leafCount: 14,
    leafBase: 0.23,
    leafStep: 0.06,
    fruit: { geometry: latheGeometry(PROFILE.eggplant, 14), color: PRODUCE_COLOR.eggplant },
  },
  lemongrass: {
    name: 'ตะไคร้',
    leaf: leafGeometry(0.043, 0.41, 1.45, 0.65, 0x94cc29),
    leafCount: 19,
    leafBase: 0,
    leafStep: 0,
  },
}

/** พริก มะเขือม่วง ตะไคร้ มีตัวแทนต้นฉบับของเกมอยู่แล้ว (render/legacy/cropPlant.ts) จึงไม่ลงทะเบียนซ้ำ — โมดูลนี้ไว้สำหรับพืชที่เหลือ */
const SERVED_BY_GAME = new Set(['chili', 'eggplant', 'lemongrass'])

export const names: Record<string, string> = Object.fromEntries(
  Object.entries(LOOKS)
    .filter(([id]) => !SERVED_BY_GAME.has(id))
    .map(([id, l]) => [id, l.name]),
)

export function options(_id: string) {
  return { stage: [...STAGES] }
}

const STEM_COLOR = 0x468828
const CLUMP_OFFSET = 0.29

/** @param options.stage ระยะโต, options.seed เลขแปลง (ทำให้แต่ละแปลงบิดใบไม่เหมือนกัน) */
export function make(id: string, options: Record<string, string | number | boolean> = {}): THREE.Group {
  const look = LOOKS[id]
  const stage = (options.stage ?? 'ripe') as Stage
  if (!look || !(stage in STAGE_SCALE)) throw new RangeError(`flowers/${id} stage=${stage}`)
  const seed = Number(options.seed ?? options.variant ?? 0)

  const root = new THREE.Group()
  root.name = `flowers/${id}`
  const leaves: THREE.Mesh[] = []
  const fruits: THREE.BufferGeometry[] = []
  const fruitMesh = new THREE.Object3D()

  for (const side of [-1, 1]) {
    const x = side * CLUMP_OFFSET
    part(root, STEM_COLOR, x, 0.4, 0, 0.06, 0.85, 0.06)
    for (let i = 0; i < look.leafCount; i++) {
      const leaf = new THREE.Mesh(look.leaf, leafMaterial)
      leaf.rotation.y = i * LEAF_TWIST + seed
      leaf.position.set(x, look.leafBase + i * look.leafStep, 0)
      leaf.scale.setScalar(0.68 + Math.sin(i * 12 + seed) * 0.18 + i * 0.024)
      leaves.push(leaf)
    }
    if (stage === 'ripe' && look.fruit)
      for (const k of [-1, 0, 1]) {
        fruitMesh.position.set(x + k * 0.21, 0.52 + Math.sin(seed + k) * 0.11, 0.28 - Math.abs(k) * 0.1)
        fruitMesh.rotation.set(0, 0, k * 0.35 + 0.14)
        fruitMesh.updateMatrix()
        fruits.push(look.fruit.geometry.clone().applyMatrix4(fruitMesh.matrix))
        // ขั้วผล
        part(root, PRODUCE_COLOR.calyx, fruitMesh.position.x - k * 0.04, fruitMesh.position.y + 0.173, fruitMesh.position.z, 0.19, 0.116, 0.18, BALL_LOW)
      }
  }
  bake(root)

  const foliage = new THREE.Mesh(mergeLeaves(leaves), leafMaterial)
  foliage.castShadow = true
  foliage.userData.baked = true
  root.add(foliage)

  if (fruits.length && look.fruit) {
    const merged = mergeGeometries(fruits)
    fruits.forEach((g) => g.dispose())
    const mesh = new THREE.Mesh(merged, glossy(look.fruit.color))
    mesh.castShadow = true
    mesh.userData.baked = true
    root.add(mesh)
  }

  root.scale.setScalar(STAGE_SCALE[stage])
  root.userData = {
    id,
    options: { stage },
    size: { width: 1.2 * STAGE_SCALE[stage], depth: 1.0 * STAGE_SCALE[stage], height: 1.15 * STAGE_SCALE[stage] },
    anchors: { harvest: [0, 0.52, 0.28] },
  }
  return root
}

export function dispose(root: THREE.Object3D): void {
  disposeBaked(root)
  root.removeFromParent()
}
