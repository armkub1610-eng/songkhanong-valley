// ภูตบัว 7 ตน (หมวด animals ของ docs/ASSETS.md: rain leaf stem pod pollen mist root) — HARVEST_PLAN 12.1
// ต่อยอดจาก "หยดฝน" ของเกมต้นฉบับ (readable/game.mjs 25043–25062: ร่างคนย่อ 0.51 มีปีกใบบัวสองข้าง ลอยสูง 0.93 โยกขึ้นลง)
// ทุกตนใช้ร่างเดียวกัน: หัวโตกลม ตัวหยดน้ำ แขนขาจิ๋ว ปีกใบบัว แล้วต่างกันที่สี เครื่องหัว และของประจำตัว
// ให้แยกออกจากกันได้จากเงาและสีเมื่อมองจากด้านหลังที่ระยะกล้องเกม
import * as THREE from 'three'
import { BALL, BALL_LOW, BALL_MID, BALL_TINY, POST, bakeDeep, disposeBaked, part, partsFor, type PartFn } from '../kit'

const EYE = 0x41232b
const CHEEK = 0xf79ab0

interface Spirit {
  name: string
  skin: number
  body: number
  wing: number
  /** เครื่องหัวและของประจำตัว (พิกัดก่อนย่อ: หัวอยู่ที่ y ≈ 1.0 รัศมี 0.42) */
  crown: (q: PartFn) => void
}

const SPIRITS: Record<string, Spirit> = {
  rain: {
    name: 'หยดฝน', skin: 0xd6f1ff, body: 0x4aa8e8, wing: 0x8add5f,
    crown(q) {
      q(0x4aa8e8, 0, 1.42, 0, 0.5, 0.5, 0.5, BALL_MID) // หมวกหยดน้ำ
      q(0x4aa8e8, 0, 1.74, 0, 0.2, 0.36, 0.2, POST)
      q(0xbfe8ff, 0.1, 1.5, 0.2, 0.12, 0.16, 0.06, BALL_TINY) // ประกายน้ำ
    },
  },
  leaf: {
    name: 'ใบอ่อน', skin: 0xf3ffd8, body: 0x9bd64a, wing: 0xc4ec7a,
    crown(q) {
      q(0x9bd64a, 0, 1.4, -0.02, 0.98, 0.1, 0.9, BALL_MID) // ใบบัวอ่อนคลุมหัว
      q(0x7fbf3a, 0, 1.46, -0.02, 0.5, 0.08, 0.46, BALL_LOW)
      q(0x7fbf3a, 0, 1.52, 0, 0.06, 0.2, 0.06, POST)
    },
  },
  stem: {
    name: 'สายบัว', skin: 0xe9ffe6, body: 0x4f9d55, wing: 0x8fd08a,
    crown(q) {
      // สายบัวม้วนเป็นวงบนหัว
      for (let i = 0; i < 7; i++) {
        const a = i * 0.75
        q(0x4f9d55, Math.sin(a) * 0.16, 1.42 + i * 0.07, Math.cos(a) * 0.16, 0.13, 0.13, 0.13, BALL_LOW)
      }
      q(0xf6b7d0, Math.sin(4.5) * 0.16, 1.98, Math.cos(4.5) * 0.16, 0.16, 0.2, 0.16, BALL_LOW) // ดอกตูมปลายสาย
    },
  },
  pod: {
    name: 'ฝักบัว', skin: 0xfff3d6, body: 0x7aa04a, wing: 0xa7c46a,
    crown(q) {
      q(0x7aa04a, 0, 1.5, 0, 0.9, 0.34, 0.9, POST).rotation.x = Math.PI // ฝักบัวหงาย ปากบาน
      for (let i = 0; i < 6; i++) q(0xd9c27a, Math.sin(i * 1.047) * 0.22, 1.68, Math.cos(i * 1.047) * 0.22, 0.14, 0.08, 0.14, BALL_TINY) // เม็ดบัว
      q(0xd9c27a, 0, 1.68, 0, 0.14, 0.08, 0.14, BALL_TINY)
    },
  },
  pollen: {
    name: 'เกสร', skin: 0xfff6c4, body: 0xf2b824, wing: 0xffe27a,
    crown(q) {
      // พู่เกสรฟูรอบหัว
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2
        q(i % 2 ? 0xffd23c : 0xf2a81c, Math.sin(a) * 0.36, 1.36 + 0.06 * Math.sin(i * 2), Math.cos(a) * 0.36, 0.24, 0.24, 0.24, BALL_LOW)
      }
      q(0xffe27a, 0, 1.5, 0, 0.3, 0.26, 0.3, BALL_LOW)
    },
  },
  mist: {
    name: 'หมอกเช้า', skin: 0xf4f1ff, body: 0xb9b6e0, wing: 0xe3e0f6,
    crown(q) {
      // ก้อนหมอกลอยเหนือหัวและพันรอบตัว
      for (const [x, y, z, s] of [[-0.24, 1.46, 0, 0.42], [0.2, 1.5, 0.04, 0.5], [0, 1.6, -0.1, 0.4], [-0.34, 0.5, 0.1, 0.34], [0.36, 0.44, -0.05, 0.3]] as const)
        q(0xffffff, x, y, z, s, s * 0.7, s * 0.9, BALL_LOW)
    },
  },
  root: {
    name: 'รากแก้ว', skin: 0xffe9cf, body: 0x9a6a3c, wing: 0xc79a5b,
    crown(q) {
      q(0x9a6a3c, 0, 1.44, 0, 0.6, 0.3, 0.6, BALL_MID) // หมวกหัวราก
      for (let i = 0; i < 4; i++) q(0x7a5230, Math.sin(i * 1.6) * 0.14, 1.66 + (i % 2) * 0.08, Math.cos(i * 1.6) * 0.14, 0.07, 0.3, 0.07, POST).rotation.z = Math.sin(i * 1.6) * 0.5 // รากฝอยชี้ขึ้น
      for (const side of [-1, 1]) q(0xf3e3c7, side * 0.12, 0.8, 0.36, 0.12, 0.26, 0.1, BALL_LOW).rotation.z = side * 0.35 // หนวดรากสีครีม
    },
  },
}

interface SpiritRig {
  body: THREE.Group
  wings: THREE.Group[]
  arms: THREE.Group[]
}

/** ขนาดตัวภูตเทียบคน (ต้นฉบับ 0.51) และความสูงที่ลอย */
const SPIRIT_SCALE = 0.51
const HOVER = { height: 0.93, bob: 0.15, bobSpeed: 4, flap: 0.5, flapSpeed: 11 }

function buildSpirit(spirit: Spirit): THREE.Group {
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  const q = partsFor(body)
  q(spirit.body, 0, 0.42, 0, 0.56, 0.6, 0.5, BALL) // ตัวทรงหยดน้ำ
  q(spirit.body, 0, 0.14, 0, 0.3, 0.3, 0.28, BALL_LOW) // ปลายหางหยดน้ำแทนขา
  q(spirit.skin, 0, 1.0, 0, 0.84, 0.8, 0.78, BALL) // หัว
  for (const side of [-1, 1]) {
    q(EYE, side * 0.16, 1.0, 0.36, 0.13, 0.18, 0.06, BALL_LOW)
    q(0xffffff, side * 0.15, 1.04, 0.39, 0.045, 0.05, 0.025, BALL_TINY)
    q(CHEEK, side * 0.27, 0.9, 0.3, 0.11, 0.06, 0.05, BALL_TINY)
  }
  q(0x7a3b3b, 0, 0.86, 0.38, 0.08, 0.035, 0.03, BALL_TINY) // ปาก
  spirit.crown(q)

  const wings: THREE.Group[] = []
  const arms: THREE.Group[] = []
  for (const side of [-1, 1]) {
    const wing = new THREE.Group()
    wing.position.set(side * 0.2, 0.56, -0.2)
    body.add(wing)
    part(wing, spirit.wing, side * 0.22, 0.08, -0.04, 0.47, 0.92, 0.27, BALL_MID).rotation.z = -side * 0.54 // ปีกใบบัว (ขนาดเดียวกับต้นฉบับ)
    wings.push(wing)
    const arm = new THREE.Group()
    arm.position.set(side * 0.27, 0.56, 0.06)
    body.add(arm)
    part(arm, spirit.skin, 0, -0.12, 0, 0.14, 0.26, 0.14, BALL_LOW)
    arms.push(arm)
  }
  bakeDeep(root)
  root.userData.rig = { body, wings, arms } satisfies SpiritRig
  return root
}

export const names: Record<string, string> = Object.fromEntries(Object.entries(SPIRITS).map(([id, s]) => [id, s.name]))

export function make(id: string): THREE.Group {
  const spirit = SPIRITS[id]
  if (!spirit) throw new RangeError(`animals/${id}`)
  const root = buildSpirit(spirit)
  root.name = `animals/${id}`
  root.scale.setScalar(SPIRIT_SCALE)
  ;(root.userData.rig as SpiritRig).body.position.y = HOVER.height / SPIRIT_SCALE
  root.userData = {
    ...root.userData,
    id,
    options: {},
    size: { width: 1.3 * SPIRIT_SCALE, depth: 0.9 * SPIRIT_SCALE, height: HOVER.height + 2.1 * SPIRIT_SCALE },
    anchors: { head: [0, HOVER.height + 1.0 * SPIRIT_SCALE, 0] },
  }
  return root
}

/** ลอยโยกขึ้นลงและกระพือปีก; clip 'work' (ช่วยงานในสวน) กระพือเร็วขึ้นและแกว่งแขน */
export function animate(root: THREE.Object3D, clip: string, t: number): void {
  const rig = root.userData.rig as SpiritRig | undefined
  if (!rig) return
  const busy = clip === 'work' || clip === 'walk' ? 1 : 0
  rig.body.position.y = (HOVER.height + HOVER.bob * Math.sin(t * HOVER.bobSpeed)) / SPIRIT_SCALE
  rig.body.rotation.z = 0.05 * Math.sin(t * 2)
  rig.body.rotation.x = busy * 0.18
  rig.wings.forEach((wing, i) => {
    wing.rotation.y = (i === 0 ? 1 : -1) * HOVER.flap * Math.sin(t * HOVER.flapSpeed * (1 + busy * 0.6))
  })
  rig.arms.forEach((arm, i) => {
    arm.rotation.x = busy ? -1.1 + 0.5 * Math.sin(t * 9 + i * Math.PI) : 0.1 * Math.sin(t * 3 + i)
  })
}

export function dispose(root: THREE.Object3D): void {
  disposeBaked(root)
  root.removeFromParent()
}
