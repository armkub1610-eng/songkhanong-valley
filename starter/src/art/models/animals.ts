// สัตว์ (หมวด animals ของ docs/ASSETS.md) — ย้ายจากเกมต้นฉบับ (readable/game.mjs 25582–25715)
// ทุกตัวใช้สูตรเดียวกัน: ลำตัวทรงไข่ + หัวโตเกือบเท่าตัว + ปาก/จมูกสีอ่อน + ตาดำเม็ดเล็ก + ขาทรงกระบอกสั้น
// หมา "ข้าวตัง" มีโครงขา 4 ข้างแบบสองท่อน (ต้นขา+แข้ง) หัวและหางแยกกลุ่มเพื่อขยับ
import * as THREE from 'three'
import { contactShadow } from '../contactShadow'
import { BALL, POST, bake, bakeDeep, disposeBaked, part, partsFor } from '../kit'

const DARK = 0x402330

interface Look {
  name: string
  /** ขนาดในฉากของเกมต้นฉบับ (คูณทั้งตัว) */
  scale: number
  build: () => THREE.Group
  size: [width: number, height: number, depth: number]
}

/** สัตว์สี่ขาร่วมแบบ: horse / cow / sheep และไก่ (สองขา) — พารามิเตอร์ตามต้นฉบับ */
type Kind = 'horse' | 'hen' | 'cow' | 'sheep'
const BODY_COLOR: Record<Kind, number> = { horse: 0xa7502e, hen: 0xfff6d9, cow: 0xfff1de, sheep: 0xfffae0 }

function quadruped(kind: Kind): THREE.Group {
  const root = new THREE.Group()
  const q = partsFor(root)
  const body = BODY_COLOR[kind]
  const headY = kind === 'horse' ? 1.46 : kind === 'hen' ? 0.61 : 1.01

  q(body, 0, 0.61, 0, 0.86, 0.79, 1.27, BALL) // ลำตัว
  if (kind === 'horse') {
    q(body, 0, 1, 0.46, 0.53, 1.02, 0.58, BALL) // คอ
    q(DARK, 0, 1.18, 0.28, 0.32, 1, 0.36, BALL) // แผงคอ
  }
  q(kind === 'sheep' ? 0x8c567c : body, 0, headY, 0.55, 0.76, 0.72, 0.71, BALL) // หัว
  if (kind === 'hen') {
    q(0xffb215, 0, 0.59, 0.94, 0.25, 0.13, 0.24, POST) // จะงอยปาก
    for (let i = -1; i <= 1; i++) q(0xfa3824, 0, 1, 0.57 + i * 0.14, 0.14, 0.24, 0.17, BALL) // หงอน
  } else q(kind === 'cow' ? 0xf59894 : 0xffd2a1, 0, headY - 0.1, 0.847, 0.51, 0.31, 0.35, BALL) // ปาก/จมูก

  for (const side of [-1, 1]) {
    q(DARK, side * 0.158, headY + 0.04, 0.864, 0.082, 0.106, 0.082, BALL) // ตา
    if (kind !== 'hen') {
      q(body, side * 0.29, headY + 0.237, 0.52, 0.216, kind === 'horse' ? 0.49 : 0.32, 0.2, POST).rotation.z = side * -0.42 // หู
      if (kind === 'cow') {
        q(0xf3cb77, side * 0.23, headY + 0.32, 0.65, 0.12, 0.29, 0.12, POST) // เขา
        q(DARK, side * 0.373, 0.69, -0.1, 0.18, 0.49, 0.53, BALL) // ลายวัว
      }
      if (kind === 'sheep') for (let i = -1; i <= 1; i++) q(body, side * 0.31, 0.75, i * 0.35, 0.49, 0.61, 0.51, BALL) // ปุยขน
    }
    for (const leg of kind === 'hen' ? [0] : [-1, 1]) q(kind === 'hen' ? 0xff9724 : body, side * 0.236, 0.235, leg * 0.36, 0.167, 0.5, 0.18, POST)
  }
  if (kind !== 'hen') q(kind === 'horse' ? DARK : body, 0, 0.71, -0.65, 0.18, 0.65, 0.18, BALL).rotation.x = kind === 'horse' ? 0.4 : -0.85 // หาง
  bake(root)
  return root
}

const DOG = { coat: 0xc57433, cream: 0xffe4b3, dark: 0x44215a }

interface DogRig {
  body: THREE.Group
  head: THREE.Group
  tail: THREE.Group
  legs: { thigh: THREE.Group; shin: THREE.Group; side: number; end: number }[]
}

function dog(): THREE.Group {
  const root = new THREE.Group()
  const body = new THREE.Group()
  const head = new THREE.Group()
  const tail = new THREE.Group()
  root.add(body)
  body.add(head, tail)
  const b = partsFor(body)
  const h = partsFor(head)
  b(DOG.coat, 0, 0.46, 0, 0.53, 0.52, 0.93, BALL)
  b(DOG.cream, 0, 0.43, 0.29, 0.43, 0.46, 0.416, BALL) // อก
  b(0xde3923, 0, 0.615, 0.31, 0.5, 0.123, 0.52, POST) // ปลอกคอแดง
  b(0xffd893, 0, 0.563, 0.58, 0.098, 0.108, 0.052, BALL) // กระดิ่ง
  head.position.set(0, 0.78, 0.39)
  h(DOG.coat, 0, 0, 0, 0.644, 0.579, 0.59, BALL)
  h(DOG.cream, 0, -0.063, 0.24, 0.39, 0.264, 0.23, BALL) // ปาก
  h(DOG.dark, 0, -0.019, 0.354, 0.13, 0.09, 0.079, BALL) // จมูก
  for (const side of [-1, 1]) {
    h(DOG.dark, 0.137 * side, 0.047, 0.26, 0.077, 0.094, 0.045, BALL) // ตา
    h(0xffffff, 0.14 * side, 0.068, 0.283, 0.022, 0.022, 0.014, BALL) // ประกายตา
    h(0x7d391c, 0.226 * side, 0.189, -0.008, 0.185, 0.27, 0.18, POST).rotation.z = -side * 0.33 // หู
  }
  tail.position.set(0, 0.48, -0.36)
  part(tail, DOG.coat, 0, 0.12, -0.146, 0.13, 0.16, 0.44, BALL).rotation.x = 0.69
  part(tail, DOG.cream, 0, 0.26, -0.317, 0.135, 0.146, 0.22, BALL).rotation.x = 0.79

  const shadow = contactShadow(1, 1.5)
  shadow.position.y = 0.029
  root.add(shadow)

  const legs: DogRig['legs'] = []
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const thigh = new THREE.Group()
      const shin = new THREE.Group()
      root.add(thigh)
      thigh.position.set(0.164 * side, 0.435, end * 0.285)
      thigh.add(shin)
      shin.position.y = -0.214
      part(thigh, DOG.coat, 0, -0.095, 0, 0.162, 0.296, 0.18, BALL)
      part(shin, DOG.coat, 0, -0.085, 0, 0.119, 0.228, 0.117, BALL)
      part(shin, DOG.cream, 0, -0.173, 0.027, 0.135, 0.108, 0.174, BALL) // อุ้งเท้า
      legs.push({ thigh, shin, side, end })
    }
  bakeDeep(root)
  root.userData.rig = { body, head, tail, legs } satisfies DogRig
  return root
}

const LOOKS: Record<string, Look> = {
  dog: { name: 'ข้าวตัง', scale: 1, build: dog, size: [0.65, 1.2, 1.1] },
  horse: { name: 'ลมใต้', scale: 1.12, build: () => quadruped('horse'), size: [0.9, 1.6, 1.85] },
  hen: { name: 'ไก่', scale: 0.54, build: () => quadruped('hen'), size: [0.86, 1.3, 1.15] },
  chick: { name: 'ลูกเจี๊ยบ', scale: 0.28, build: () => quadruped('hen'), size: [0.86, 1.3, 1.15] },
  cow: { name: 'วัว', scale: 0.94, build: () => quadruped('cow'), size: [0.9, 1.6, 1.45] },
  sheep: { name: 'แกะ', scale: 0.77, build: () => quadruped('sheep'), size: [1.1, 1.6, 1.4] },
}

export const names: Record<string, string> = Object.fromEntries(Object.entries(LOOKS).map(([id, l]) => [id, l.name]))

export function make(id: string): THREE.Group {
  const look = LOOKS[id]
  if (!look) throw new RangeError(`animals/${id}`)
  const root = look.build()
  root.name = `animals/${id}`
  root.scale.setScalar(look.scale)
  const [w, h, d] = look.size
  root.userData = {
    ...root.userData,
    id,
    options: {},
    size: { width: w * look.scale, depth: d * look.scale, height: h * look.scale },
    anchors: {},
  }
  return root
}

/** ท่าเดินของหมาแบบต้นฉบับ: ขาคู่ทแยงก้าวพร้อมกัน ข้อเข่างอด้วย IK สองท่อน */
function animateDog(root: THREE.Object3D, clip: string, t: number): void {
  const rig = root.userData.rig as DogRig
  const moving = clip === 'walk' ? 1 : clip === 'run' ? 1 : 0
  const speed = clip === 'run' ? 1 : clip === 'walk' ? 0.3 : 0
  const phase = t * (clip === 'run' ? 2.6 : 1.6) * Math.PI * 2
  const ms = t * 1000
  rig.body.position.y = moving * 0.033 * Math.sin(phase * 2) + 0.007 * Math.sin(ms * 0.004)
  rig.head.rotation.x = -0.08 + 0.04 * Math.sin(ms * 0.004) + moving * 0.072 * Math.sin(phase * 2)
  rig.tail.rotation.y = (0.41 + 0.28 * moving) * Math.sin(ms * 0.009)
  for (const { thigh, shin, side, end } of rig.legs) {
    const p = phase + (side * end > 0 ? 0 : Math.PI)
    const reach = -Math.cos(p) * (0.125 + speed * 0.124) * moving
    const lift = Math.max(0, Math.sin(p)) * 0.126 * moving
    const swing = Math.atan2(-reach, 0.385 - lift)
    const bend = Math.acos(Math.min(1, Math.hypot(0.385 - lift, reach) / 0.389)) * end
    thigh.rotation.x = swing + bend
    shin.rotation.x = -bend * 2
  }
}

export function animate(root: THREE.Object3D, clip: string, t: number): void {
  if (root.userData.id === 'dog') animateDog(root, clip, t)
  else root.rotation.x = 0.035 * Math.sin(t * 2.5) // สัตว์อื่นโยกตัวเบา ๆ แบบต้นฉบับ
}

export function dispose(root: THREE.Object3D): void {
  disposeBaked(root)
  root.removeFromParent()
}
