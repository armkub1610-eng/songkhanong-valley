// ตัวแทนชิ้นงานสไตล์เกมต้นฉบับ (ย้ายจาก readable/game.mjs) — ใช้ผ่าน registry เท่านั้น
// ชิ้นไหนใช้ตัวแทนนี้กำหนดใน data/assets.ts (LEGACY_STANDIN) เมื่อ models/ เข้าสไตล์แล้วให้ลบออกจากตารางนั้น
import * as THREE from 'three'
import {
  buildBaseCharacter,
  buildDogRig,
  buildLivestock,
  buildVillagerCharacter,
  type CharacterRig,
  type DogRig,
} from '../render/legacy/rigs'
import { buildCropPlant, buildWateringCan, LEGACY_CROPS } from '../render/legacy/cropPlant'
import { withCharacterLod } from '../render/legacy/kit'

const BASE_VARIANT: Record<string, number> = { playera: 0, playerb: 1, maprang: 2, natee: 3, kheng: 4 }
const LIVESTOCK: Record<string, { kind: number; scale: number }> = {
  horse: { kind: 1, scale: 1.12 },
  foal: { kind: 1, scale: 0.7 },
  hen: { kind: 2, scale: 0.54 },
  chick: { kind: 2, scale: 0.28 },
  cow: { kind: 3, scale: 0.94 },
  calf: { kind: 3, scale: 0.6 },
  sheep: { kind: 4, scale: 0.77 },
  lamb: { kind: 4, scale: 0.5 },
}
const STAGES = ['seedling', 'young', 'growing', 'ripe']

export const legacyAvailable = () => typeof document !== 'undefined'

function measure(root: THREE.Object3D) {
  const s = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3())
  return { width: s.x, depth: s.z, height: s.y }
}

/** คืน null ถ้าตัวแทนแบบต้นฉบับไม่มีชิ้นนี้ */
export function makeLegacy(category: string, id: string, options: Record<string, unknown>, villagerIndex: number): THREE.Group | null {
  // ตัวละครและสัตว์สร้างด้วยระดับรายละเอียด "ตัวละคร" (ชิ้นจิ๋วบนหน้าใช้ทรงหยาบ) เพื่องบสามเหลี่ยมของฉาก
  return category === 'characters' || category === 'animals'
    ? withCharacterLod(() => makeLegacyFull(category, id, options, villagerIndex))
    : makeLegacyFull(category, id, options, villagerIndex)
}

function makeLegacyFull(category: string, id: string, options: Record<string, unknown>, villagerIndex: number): THREE.Group | null {
  if (!legacyAvailable()) return null
  let root: THREE.Group | null = null
  const data: Record<string, unknown> = {}
  if (category === 'characters') {
    const rig = id in BASE_VARIANT ? buildBaseCharacter(BASE_VARIANT[id]) : buildVillagerCharacter(villagerIndex % 48)
    root = rig.g
    root.rotation.order = 'YXZ'
    data.legacyRig = rig
    data.kind = 'character'
  } else if (category === 'animals' && id === 'dog') {
    const rig = buildDogRig()
    root = rig.g
    data.legacyRig = rig
    data.kind = 'dog'
  } else if (category === 'animals' && id in LIVESTOCK) {
    root = buildLivestock(LIVESTOCK[id].kind)
    root.scale.setScalar(LIVESTOCK[id].scale)
    data.kind = 'livestock'
  } else if (category === 'flowers' && (LEGACY_CROPS as readonly string[]).includes(id)) {
    const stage = Math.max(0, STAGES.indexOf(String(options.stage ?? 'ripe')))
    root = buildCropPlant((LEGACY_CROPS as readonly string[]).indexOf(id), stage, Number(options.variant ?? 0))
    data.kind = 'crop'
  } else if (category === 'tools' && id === 'can') {
    root = buildWateringCan()
    data.kind = 'tool'
  }
  if (!root) return null
  root.removeFromParent()
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !((o as THREE.Mesh).material as THREE.Material).transparent) o.castShadow = true
  })
  root.userData = { ...root.userData, id, options, size: measure(root), anchors: {}, legacy: true, ...data }
  return root
}

/** ท่าทางแบบต้นฉบับ (frame loop บรรทัด 36440–36465) */
export function animateLegacy(root: THREE.Object3D, clip: string, t: number): void {
  const kind = root.userData.kind
  if (kind === 'character') {
    const rig = root.userData.legacyRig as CharacterRig
    const run = clip === 'run'
    const moving = run || clip === 'walk' ? 1 : 0
    const c = Math.sin(t * (run ? 13 : 8))
    root.position.y += Math.abs(c) * moving * (run ? 0.117 : 0.074)
    root.rotation.x = (run ? 0.16 : 0.058) * moving
    root.rotation.z = 0.034 * c * moving
    rig.head.position.y = 1.2 + 0.013 * Math.sin(t * 3.5)
    rig.head.rotation.y = 0.072 * Math.sin(t * 1.9)
    rig.head.rotation.x = 0.035 * Math.sin(t * 3)
    rig.legs.forEach((leg, i) => {
      const side = i === 0 ? 1 : -1
      leg.rotation.x = c * moving * side * (run ? 0.94 : 0.6)
      rig.arms[i].rotation.x = -0.73 * leg.rotation.x - 0.096
      rig.arms[i].rotation.z = side * (-0.16 - 0.034 * Math.sin(t * 3))
    })
  } else if (kind === 'dog') {
    const rig = root.userData.legacyRig as DogRig
    const k = clip === 'walk' || clip === 'run' ? 1 : 0
    const w = t * (clip === 'run' ? 14 : 9)
    rig.body.position.y = k * 0.033 * Math.sin(w * 2) + 0.007 * Math.sin(t * 4)
    rig.head.rotation.x = -0.08 + 0.04 * Math.sin(t * 4) + k * 0.072 * Math.sin(w * 2)
    rig.tail.rotation.y = (0.41 + 0.28 * k) * Math.sin(t * 9)
    for (const { thigh, shin, a, j } of rig.legs) {
      const y = w + (a * j > 0 ? 0 : Math.PI)
      const fwd = -Math.cos(y) * 0.2 * k
      const lift = Math.max(0, Math.sin(y)) * 0.126 * k
      const swing = Math.atan2(-fwd, 0.385 - lift)
      const bend = Math.acos(Math.min(1, Math.hypot(0.385 - lift, fwd) / 0.389)) * j
      thigh.rotation.x = swing + bend
      shin.rotation.x = -bend * 2
    }
  } else if (kind === 'livestock') {
    root.rotation.x = 0.035 * Math.sin(t * 2.5)
  }
}

/** ให้ตัวละครแบบต้นฉบับถือของ (ตำแหน่งบัวรดน้ำตามต้นฉบับ) — คืน false ถ้าไม่ใช่ร่างแบบต้นฉบับ */
export function holdLegacy(character: THREE.Object3D, item: THREE.Object3D): boolean {
  const rig = character.userData.legacyRig as CharacterRig | undefined
  if (character.userData.kind !== 'character' || !rig) return false
  rig.arms[0].add(item)
  item.position.set(-0.12, -0.58, 0.035)
  item.rotation.z = 0.16
  return true
}

export function disposeLegacy(root: THREE.Object3D): void {
  // เรขาคณิต/วัสดุของชุดต้นฉบับใช้ร่วมกัน (unit geometry + วัสดุตามสี) จึงคืนเฉพาะ mesh ที่ bakeGroup รวมไว้
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh && m.userData.baked) m.geometry.dispose()
  })
  root.removeFromParent()
}
