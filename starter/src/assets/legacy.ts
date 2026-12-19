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
      rig.arms[i].rotation.y = 0
      rig.arms[i].rotation.z = side * (-0.16 - 0.034 * Math.sin(t * 3))
    })
    poseTool(root, rig, clip, t)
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

/** เวลาที่ของเด้งขึ้นเหนือหัวในท่าชูโชว์ (วินาที) — จังหวะค้างและหายเป็นของฝั่งระบบเกม */
export const SHOW_RISE_SECONDS = 0.15

/** ความยาวท่ารับของขวัญและฟองอารมณ์ (วินาที) ตาม CAST_AND_TOWN 5.1 */
export const GIFT_POSE_SECONDS = 1.2

/** ท่ารับของขวัญ 5 ระดับ → ชื่อท่า (ระดับเฉย ๆ ไม่มีท่า) */
export const GIFT_CLIPS = { love: 'giftLove', like: 'giftLike', neutral: 'idle', dislike: 'giftDislike', hate: 'giftHate' } as const

/** ระยะเวลาหนึ่งจังหวะใช้เครื่องมือของเกมต้นฉบับ (วินาที) */
export const TOOL_SWING_SECONDS = 0.58

/**
 * ท่าใช้เครื่องมือและถือของ — สูตรจากลูปของเกมต้นฉบับ (readable/game.mjs 36436–36459) แล้วต่อยอดให้ครบชุด
 * t = วินาทีนับจากเริ่มท่า; ท่าที่เป็นจังหวะเดียว (hoe can sickle axe hammer hold) จบที่ TOOL_SWING_SECONDS
 *   hoe ไถ: ยกสองมือแล้วสับลง · can รดน้ำ: ยื่นแขนเอียงบัว · sickle เกี่ยว: กวาดแขนในแนวราบ
 *   axe ฟัน: เงื้อสูงกว่าจอบ · hammer ทุบ: เงื้อเหนือหัวแล้วทุบ · hold หว่าน/ยื่นของ: ยื่นมือก้มตัว
 *   fish ตกปลา: เหวี่ยงคันเบ็ดแล้วถือค้าง · carry ชูของเหนือหัว (ค้าง) · show ชูโชว์ของชิ้นใหม่ (ของเด้งขึ้น 150 ms แล้วเหมือน carry)
 *   carry/show ไม่แตะขา: เรียก animate ด้วย 'walk' ก่อนแล้วเรียกซ้ำด้วย 'show' ไม่ได้ (ท่อนบนจะถูกรีเซ็ต) — ใช้ poseUpperBody() แทน
 */
function poseTool(root: THREE.Object3D, rig: CharacterRig, clip: string, t: number): void {
  rig.head.rotation.z = 0 // ท่ารับของขวัญเอียงหัว: คืนค่าทุกเฟรมเพื่อไม่ให้ค้างหลังจบท่า
  const u = Math.min(1, Math.max(0, t / TOOL_SWING_SECONDS)) // 0 → 1 ตลอดจังหวะ
  const beat = Math.sin(Math.PI * u) // ขึ้นแล้วลง
  const windUp = (power: number) => Math.sin(Math.PI * Math.pow(1 - u, power)) // เงื้อค้างแล้วฟาดเร็วตอนท้าย
  const both = (x: number, y = 0) => {
    for (const arm of rig.arms) {
      arm.rotation.x = x
      arm.rotation.y = y
    }
  }
  // บัวรดน้ำในมือเอียงเทตามจังหวะรด (ต้นฉบับ: 0.16 − 1.1 × จังหวะ) และกลับตั้งตรงเมื่อไม่ได้รด
  for (const held of rig.arms[0].children) {
    const asset = held.userData.asset as { category: string; id: string } | undefined
    if (asset?.category === 'tools' && asset.id === 'can') held.rotation.z = 0.16 - (clip === 'can' ? beat * 1.1 : 0)
  }
  // ชูโชว์ของชิ้นใหม่เหนือหัว (HARVEST_PLAN 3.0): ของเด้งขึ้นใน 150 ms แล้วค้าง ท่าแขนเหมือน carry เดินต่อได้
  if (clip === 'show')
    for (const child of root.children)
      if (child.userData.carried) {
        const rise = Math.min(1, t / SHOW_RISE_SECONDS)
        const pop = 1 + 0.7 * Math.sin(Math.PI * rise) * (1 - rise) // เด้งเกินนิดแล้วนิ่ง
        child.scale.setScalar(Math.max(0.001, rise * pop))
        child.rotation.y = (child.userData.carriedYaw ?? 0) + (1 - rise) * -1.2
      }
  switch (clip) {
    case 'hoe':
      both(-windUp(3.3) * 2.1)
      root.rotation.x += beat * 0.27
      break
    case 'axe':
      both(-windUp(2.6) * 2.4, 0.25 * beat)
      root.rotation.x += beat * 0.33
      break
    case 'hammer':
      both(-windUp(3.6) * 2.75)
      root.rotation.x += beat * 0.4
      break
    case 'can':
      both(-beat * 1.24)
      root.rotation.x += beat * 0.27
      break
    case 'sickle':
      both(-beat * 1.24, (0.5 - u) * 2.5)
      root.rotation.x += beat * 0.27
      break
    case 'hold':
      both(-beat * 0.58)
      root.rotation.x += beat * 0.56
      break
    case 'fish': {
      // 0.6 วินาทีแรกเหวี่ยงจากหลังไปหน้า แล้วถือคันค้างโยกเบา ๆ
      const cast = Math.min(1, t / 0.6)
      const eased = cast * cast * (3 - 2 * cast)
      // จบที่ −0.45: คันเบ็ดเอนไปข้างหน้าราว 40° สายห้อยลงหน้าตัว
      both(-2.7 + eased * 2.25 + (cast >= 1 ? 0.05 * Math.sin(t * 2.2) : 0))
      root.rotation.x += cast >= 1 ? -0.06 : (1 - eased) * -0.18
      break
    }
    // ---- ท่ารับของขวัญ (CAST_AND_TOWN 5.1) — วนต่อเนื่องได้ ฝั่งระบบเล่นราว GIFT_POSE_SECONDS แล้วกลับ idle ----
    case 'giftLove': {
      // ชอบมาก: ประสานมือหน้าอก โยกตัว เอียงหัวตามจังหวะ
      const ease = Math.min(1, t / 0.18)
      const sway = Math.sin(t * 5.2)
      rig.arms.forEach((arm, i) => {
        arm.rotation.x = -1.18 * ease
        arm.rotation.z = (i === 0 ? 1 : -1) * (0.7 * ease + 0.04 * sway)
      })
      root.rotation.z += 0.085 * sway * ease
      root.position.y += 0.03 * Math.abs(Math.sin(t * 5.2)) * ease
      rig.head.rotation.z = -0.13 * sway * ease
      break
    }
    case 'giftLike': {
      // ชอบ: พยักหน้าสองที
      const nod = t < 0.9 ? Math.max(0, Math.sin((t / 0.45) * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5) : 0
      rig.head.rotation.x = 0.34 * nod
      root.rotation.x += 0.05 * nod
      break
    }
    case 'giftDislike': {
      // ไม่ชอบ: ก้มหน้า ไหล่ตก
      const ease = Math.min(1, t / 0.3)
      const down = ease * ease * (3 - 2 * ease)
      rig.head.rotation.x = 0.46 * down
      rig.head.rotation.y = 0
      root.rotation.x += 0.07 * down
      rig.arms.forEach((arm, i) => {
        arm.rotation.x = 0.06 * down
        arm.rotation.z = (i === 0 ? 1 : -1) * -0.06
      })
      break
    }
    case 'giftHate': {
      // เกลียด: กอดอก หันหน้าหนี กระทืบเท้าเบา ๆ
      const ease = Math.min(1, t / 0.16)
      const stomp = Math.max(0, Math.sin(t * 9.5))
      rig.arms.forEach((arm, i) => {
        // แขนเกือบขนานพื้นพาดหน้าอก ไขว้กันเลยกึ่งกลางตัว (แขนสั้น: ต้องยกสูงพอให้พ้นลำตัว)
        arm.rotation.x = (i === 0 ? -1.28 : -1.1) * ease
        arm.rotation.z = (i === 0 ? 1 : -1) * 0.92 * ease
      })
      rig.head.rotation.y = 0.42 * ease
      rig.head.rotation.x = -0.08 * ease
      rig.legs[0].rotation.x = -0.5 * stomp * ease
      root.position.y += 0.018 * (1 - stomp) * ease
      break
    }
    case 'show':
    case 'carry':
      rig.arms.forEach((arm, i) => {
        // แขนสั้นกว่าหัว: กางออกข้างให้เห็นมือประคองของข้างหัว
        arm.rotation.x = -2.7
        arm.rotation.z = (i === 0 ? -1 : 1) * 0.85
      })
      break
  }
}

/**
 * ทับเฉพาะท่อนบน (แขนและของในมือ) ด้วยท่า carry/show หลังจากเล่นท่าเดิน/วิ่งแล้ว — ให้ตัวละครเดินต่อได้ระหว่างชูโชว์
 * เรียกหลัง animate(ตัวละคร, 'walk' | 'run' | 'idle', เวลา) ในเฟรมเดียวกัน; t = วินาทีนับจากเริ่มชู
 */
export function poseUpperBodyLegacy(root: THREE.Object3D, clip: 'carry' | 'show', t: number): boolean {
  const rig = root.userData.legacyRig as CharacterRig | undefined
  if (root.userData.kind !== 'character' || !rig) return false
  poseTool(root, rig, clip, t)
  return true
}

/** ให้ตัวละครแบบต้นฉบับถือของ (ตำแหน่งบัวรดน้ำตามต้นฉบับ) — คืน false ถ้าไม่ใช่ร่างแบบต้นฉบับ */
export function holdLegacy(character: THREE.Object3D, item: THREE.Object3D): boolean {
  const rig = character.userData.legacyRig as CharacterRig | undefined
  if (character.userData.kind !== 'character' || !rig) return false
  rig.arms[0].add(item)
  const asset = item.userData.asset as { category: string; id: string } | undefined
  const handled = (asset?.category === 'tools' && asset.id !== 'can') || (asset?.category === 'gear' && asset.id === 'rod')
  if (handled) {
    // เครื่องมือมีด้าม (จุดกำเนิดที่จุดจับ ด้ามชี้ +Y): จับที่มือ ให้ด้ามชี้ไปข้างหน้าเฉียงขึ้น คมหันลง
    item.position.set(-0.02, -0.5, 0.08)
    item.rotation.set(1.25, 0, 0)
  } else {
    // บัวรดน้ำและของทั่วไป: แขวนที่มือ ตำแหน่งเดียวกับต้นฉบับ
    item.position.set(-0.12, -0.58, 0.035)
    item.rotation.set(0, 0, 0.16)
  }
  return true
}

/** ชูของเหนือหัว (ของในมือที่ยกอยู่ ตาม HARVEST_PLAN 5.1) — คืน false ถ้าไม่ใช่ร่างแบบต้นฉบับ; ใช้คู่กับท่า 'carry' */
export function carryLegacy(character: THREE.Object3D, item: THREE.Object3D): boolean {
  if (character.userData.kind !== 'character' || !character.userData.legacyRig) return false
  // วางของให้แตะยอดหัว/หมวกพอดี (ตัวละครหัวโตแขนสั้น ยกของสูงกว่านี้จะดูลอย)
  character.updateWorldMatrix(true, true)
  const top = new THREE.Box3().setFromObject(character).max.y - character.getWorldPosition(new THREE.Vector3()).y
  // ของที่จุดกำเนิดไม่ได้อยู่ที่ฐาน (เครื่องมือ จุดกำเนิดที่จุดจับ) ให้ยกขึ้นจนก้นของแตะยอดหัว
  item.position.set(0, 0, 0)
  item.rotation.set(0, 0, 0)
  item.updateWorldMatrix(false, true)
  const drop = Math.max(0, -new THREE.Box3().setFromObject(item).min.y)
  character.add(item)
  item.position.set(0, top / character.scale.y + 0.01 + drop, 0.05)
  // ของมีด้าม: หันด้านข้างของใบ/คมเข้าหากล้อง (กล้องเกมอยู่หน้าหรือหลังตัวละคร) ให้เห็นรูปทรงเต็ม ไม่ใช่สันบาง
  const asset = item.userData.asset as { category: string; id: string } | undefined
  const handled = (asset?.category === 'tools' && asset.id !== 'can') || (asset?.category === 'gear' && asset.id === 'rod')
  item.userData.carriedYaw = handled ? Math.PI / 2 : 0
  item.rotation.y = item.userData.carriedYaw
  item.userData.carried = true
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
