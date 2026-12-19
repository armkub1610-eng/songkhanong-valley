// ตัวละครสไตล์เกมต้นฉบับ สร้างด้วยชุดประกอบ kit — สัดส่วนและชิ้นฐานตามตัวสร้างตัวละครของต้นฉบับ
// (readable/game.mjs 24554–24666: หัวโต 0.91×0.84 ตัวป้อม 0.65×0.70 แขนขาสั้นอวบ ตารีตั้งมีประกาย แก้มชมพู)
// แล้วสวม "ชุดตามอาชีพ" ทับด้วยวิธีเดียวกับที่ต้นฉบับแต่งชาวบ้าน (เพิ่มชิ้นส่วนบนร่างฐาน 24958–25001, 25043–25063)
// คู่จีบ 6 คนและชุดอ้างตาม docs/CAST_AND_TOWN.md หัวข้อ 4: ชุดต้องบอกอาชีพได้จากระยะไกล
import * as THREE from 'three'
import { BALL, BALL_LOW, BALL_MID, POST, bakeDeep, disposeBaked, lambert, part, partsFor, type PartFn } from '../kit'

const SKIN = 0xffb67c
const SHOE = 0x542e29
const EYE = 0x41232b
const CHEEK = 0xf08766
const MOUTH = 0x542e29
const SHORTS = 0x383829
/** ต้นฉบับยืดทั้งตัวตามแกนตั้ง 1.115 เท่า */
const BODY_STRETCH = 1.115
const HEAD_PIVOT = 1.2

export interface CharacterRig {
  root: THREE.Group
  body: PartFn
  head: THREE.Group
  /** วางชิ้นบนหัวด้วยพิกัดเดียวกับตัว (แปลงเป็นพิกัดของกลุ่มหัวให้เอง) */
  onHead: PartFn
  legs: THREE.Group[]
  arms: THREE.Group[]
}

type HairStyle = 'long' | 'bob' | 'tied' | 'pigtails' | 'short'

interface Look {
  name: string
  hair: number
  hairStyle: HairStyle
  shirt: number
  /** จริงเมื่อชุดมีแขนเสื้อยาวคลุมแขนทั้งท่อน (ไม่ต้องสร้างแขนเสื้อสั้นของร่างฐานซ้อน) */
  longSleeves?: boolean
  /** สวมหมวกปีกกว้างคลุมผมด้านบน */
  hatted?: boolean
  /** สีกางเกง (ไม่ใส่ = ขาสั้นสีเข้มแบบต้นฉบับ เห็นขา) */
  trousers?: number
  /** ความสูงโดยรวม (1 = เท่าผู้เล่น) */
  scale: number
  outfit: (rig: CharacterRig, look: Look) => void
}

const ringGeometry = new Map<string, THREE.TorusGeometry>()

/** วงแหวน (แว่น หูฟัง สายคล้องคอ ต่างหู) — ใช้วัสดุจากคลังเดียวกับ kit จึง bake รวมได้ */
function ring(parent: THREE.Object3D, color: number, x: number, y: number, z: number, radius: number, tube: number, tiltX = 0, tiltY = 0): THREE.Mesh {
  const key = radius + "/" + tube
  let geometry = ringGeometry.get(key)
  if (!geometry) ringGeometry.set(key, (geometry = new THREE.TorusGeometry(radius, tube, 4, 10)))
  const mesh = new THREE.Mesh(geometry, lambert(color))
  mesh.position.set(x, y, z)
  mesh.rotation.set(tiltX, tiltY, 0)
  mesh.castShadow = true
  parent.add(mesh)
  return mesh
}

/** ร่างฐาน: ขา แขน ลำตัว หัว หน้า ผม — ยังไม่ใส่ชุด */
function buildBase(look: Look): CharacterRig {
  const root = new THREE.Group()
  const body = partsFor(root)
  const head = new THREE.Group()
  head.position.y = HEAD_PIVOT
  root.add(head)
  const onHead: PartFn = (color, x, y, z, sx, sy, sz, shape) => part(head, color, x, y - HEAD_PIVOT, z, sx, sy, sz, shape)
  const legs: THREE.Group[] = []
  const arms: THREE.Group[] = []

  for (const side of [-1, 1]) {
    const leg = new THREE.Group()
    leg.position.set(side * 0.145, 0.61, 0)
    root.add(leg)
    legs.push(leg)
    part(leg, look.trousers ?? SKIN, 0, -0.34, 0, look.trousers ? 0.26 : 0.18, 0.44, look.trousers ? 0.27 : 0.18, BALL_MID)
    part(leg, look.trousers ?? SHORTS, 0, -0.16, 0, 0.314, 0.52, 0.335, BALL_MID)
    part(leg, SHOE, 0, -0.52, 0.05, 0.23, 0.15, 0.36, BALL_LOW)

    const arm = new THREE.Group()
    arm.position.set(side * 0.33, 1, 0)
    root.add(arm)
    arms.push(arm)
    if (!look.longSleeves) part(arm, look.shirt, 0, -0.1, 0, 0.22, 0.33, 0.26, BALL_MID)
    part(arm, SKIN, 0, -0.33, 0.02, 0.17, 0.32, 0.19, BALL_MID)
  }

  body(look.shirt, 0, 0.85, 0, 0.65, 0.7, 0.49, look.longSleeves ? BALL_MID : BALL) // ใต้เสื้อคลุม/แจ็กเก็ตใช้ทรงหยาบได้

  onHead(SKIN, 0, 1.43, 0, 0.91, 0.84, 0.82, BALL)
  onHead(look.hair, 0, 1.55, -0.09, 0.99, 0.86, 0.84, look.hatted ? BALL_MID : BALL) // ผมครอบหัว (ใต้หมวกใช้ทรงหยาบได้)
  for (const side of [-1, 1]) {
    onHead(EYE, side * 0.16, 1.437, 0.386, 0.128, 0.177, 0.056, BALL_LOW)
    onHead(0xfff7e8, side * 0.149, 1.473, 0.415, 0.043, 0.048, 0.024, BALL_LOW) // ประกายตา
    onHead(CHEEK, side * 0.25, 1.32, 0.32, 0.1, 0.055, 0.05, BALL_LOW)
    onHead(look.hair, side * 0.179, 1.569, 0.367, 0.139, 0.034, 0.063, BALL_LOW).rotation.z = -side * 0.12 // คิ้ว
    onHead(look.hair, side * 0.29, 1.73, 0.25, 0.36, 0.32, 0.31, BALL_MID) // ปอยผมหน้า
  }
  onHead(MOUTH, 0, 1.25, 0.364, 0.11, 0.035, 0.025, BALL_LOW)

  // ทรงผม
  const h = look.hair
  if (look.hairStyle === 'long') onHead(h, 0, 1.23, -0.46, 0.45, 0.83, 0.45, BALL_MID)
  if (look.hairStyle === 'bob') {
    onHead(h, 0, 1.34, -0.3, 0.86, 0.5, 0.5, BALL_MID)
    for (const side of [-1, 1]) onHead(h, side * 0.42, 1.3, 0.02, 0.24, 0.46, 0.4, BALL_MID)
  }
  if (look.hairStyle === 'tied') {
    onHead(h, 0, 1.62, -0.5, 0.36, 0.34, 0.34, BALL_MID) // มวยผมรวบ
    onHead(0xf4f0e6, 0, 1.56, -0.4, 0.3, 0.12, 0.2, BALL_MID)
  }
  if (look.hairStyle === 'pigtails')
    for (const side of [-1, 1]) {
      onHead(h, side * 0.5, 1.22, -0.1, 0.26, 0.5, 0.26, BALL_MID).rotation.z = side * 0.3
      onHead(0xe5533c, side * 0.47, 1.42, -0.08, 0.16, 0.1, 0.16, BALL_LOW)
    }
  if (look.hairStyle === 'short') onHead(h, 0, 1.42, -0.34, 0.8, 0.5, 0.4, BALL_MID)

  return { root, body, head, onHead, legs, arms }
}

// ---------- ชิ้นแต่งกายที่ใช้ซ้ำ ----------

const boots = (rig: CharacterRig, color: number) =>
  rig.legs.forEach((leg) => {
    part(leg, color, 0, -0.42, 0, 0.27, 0.26, 0.29, POST)
    part(leg, color, 0, -0.52, 0.06, 0.27, 0.17, 0.4, BALL_LOW)
  })
const sleeves = (rig: CharacterRig, color: number, length = 0.5) =>
  rig.arms.forEach((arm) => part(arm, color, 0, -0.05 - length / 2, 0.01, 0.25, length, 0.27, BALL_MID))
/** เสื้อคลุมยาวถึง hemY (เสื้อกาวน์ คาร์ดิแกน) เปิดอกเห็นเสื้อตัวใน */
function coat(rig: CharacterRig, color: number, hemY: number, inner: number) {
  rig.body(color, 0, 0.86, -0.015, 0.71, 0.73, 0.52, BALL)
  rig.body(color, 0, (0.7 + hemY) / 2, -0.01, 0.8, 0.7 - hemY + 0.12, 0.62, POST)
  rig.body(inner, 0, 0.92, 0.215, 0.19, 0.42, 0.1, BALL_MID) // สาบเปิดอกเห็นเสื้อตัวใน
}

// ---------- ชุดทำงานของคู่จีบ 6 คน ----------

/** พลอย บรรณารักษ์: แว่นกลม คาร์ดิแกน กระโปรงยาว ถือสมุดแดง */
function librarian(rig: CharacterRig) {
  for (const side of [-1, 1]) ring(rig.head, 0x312639, side * 0.159, 0.236, 0.425, 0.135, 0.016)
  rig.onHead(0x312639, 0, 1.437, 0.43, 0.06, 0.02, 0.02)
  coat(rig, 0xe9cf9c, 0.62, 0xfaf3e3)
  sleeves(rig, 0xe9cf9c)
  rig.body(0x7a4b6e, 0, 0.36, 0, 0.98, 0.62, 0.86, POST) // กระโปรงยาวสีม่วงเปลือกมังคุด
  rig.body(0x693f5f, 0, 0.07, 0, 0.99, 0.05, 0.87, POST)
  part(rig.arms[1], 0xc8322b, 0.05, -0.46, 0.15, 0.07, 0.34, 0.26) // สมุดเล่มแดง
  part(rig.arms[1], 0xfff3d6, 0.05, -0.46, 0.16, 0.05, 0.3, 0.24)
}

/** อิง พยาบาล: ชุดฟ้าอ่อน ผ้ากันเปื้อนขาว หมวกพยาบาลกากบาทแดง กระเป๋ายา */
function nurse(rig: CharacterRig) {
  rig.body(0xa9d8f0, 0, 0.5, 0, 0.9, 0.42, 0.76, POST) // กระโปรงชุดพยาบาล
  rig.body(0xffffff, 0, 0.7, 0.19, 0.5, 0.66, 0.2, BALL_MID) // ผ้ากันเปื้อน
  for (const side of [-1, 1]) rig.body(0xffffff, side * 0.15, 1.04, 0.19, 0.07, 0.22, 0.05)
  sleeves(rig, 0xa9d8f0, 0.3)
  rig.onHead(0xffffff, 0, 1.92, 0, 0.8, 0.26, 0.75, POST) // หมวกพยาบาล (ทรงเดียวกับต้นฉบับ)
  rig.onHead(0xe5473d, 0, 1.93, 0.392, 0.21, 0.07, 0.03)
  rig.onHead(0xe5473d, 0, 1.93, 0.392, 0.07, 0.21, 0.03)
  part(rig.arms[0], 0xf7f2e8, -0.02, -0.56, 0.04, 0.34, 0.24, 0.2) // กระเป๋ายา
  part(rig.arms[0], 0xe5473d, -0.02, -0.56, 0.145, 0.12, 0.04, 0.02)
  part(rig.arms[0], 0xe5473d, -0.02, -0.56, 0.145, 0.04, 0.12, 0.02)
  rig.legs.forEach((leg) => part(leg, 0xffffff, 0, -0.52, 0.05, 0.24, 0.16, 0.37, BALL_MID))
}

/** หมอริน: เสื้อกาวน์ขาวยาว หูฟังแพทย์คล้องคอ ผมรวบ รองเท้าผ้าใบ */
function doctor(rig: CharacterRig) {
  coat(rig, 0xfbfbf6, 0.34, 0x4b8f9c)
  sleeves(rig, 0xfbfbf6)
  ring(rig.root, 0x5d6b7c, 0, 1.04, 0.08, 0.26, 0.035, Math.PI / 2 - 0.45) // สายหูฟังแพทย์
  rig.body(0xb9c4cc, 0.12, 0.8, 0.29, 0.11, 0.11, 0.05, BALL_MID)
  rig.body(0xfbfbf6, -0.2, 0.62, 0.3, 0.16, 0.14, 0.03) // กระเป๋าเสื้อ
  rig.body(0x4b8f9c, -0.2, 0.7, 0.31, 0.03, 0.1, 0.02) // ปากกา
  rig.legs.forEach((leg) => {
    part(leg, 0xffffff, 0, -0.52, 0.05, 0.25, 0.17, 0.38, BALL_MID)
    part(leg, 0x4b8f9c, 0, -0.5, 0.12, 0.2, 0.05, 0.16, BALL_MID)
  })
}

/** จูน นักจัดรายการวิทยุ: แจ็กเก็ตสั้นสีสด หูฟังใหญ่คล้องคอ ต่างหูห่วง กางเกงขายาว รองเท้าบูต */
function radioHost(rig: CharacterRig) {
  rig.body(0xff4f8b, 0, 0.95, -0.01, 0.75, 0.58, 0.58, BALL) // แจ็กเก็ตสั้น (เห็นเสื้อตัวในช่วงเอว)
  rig.body(0xffd447, 0, 0.72, 0, 0.67, 0.06, 0.51, POST)
  rig.body(0x20232b, 0, 0.9, 0.24, 0.06, 0.4, 0.05) // ซิป
  sleeves(rig, 0xff4f8b)
  rig.arms.forEach((arm) => part(arm, 0xffd447, 0, -0.3, 0.01, 0.26, 0.06, 0.28, POST))
  ring(rig.root, 0x20232b, 0, 1.13, 0, 0.3, 0.045, Math.PI / 2) // หูฟังคล้องคอ
  for (const side of [-1, 1]) {
    rig.body(0x20232b, side * 0.3, 1.1, 0.1, 0.22, 0.26, 0.16, BALL_LOW)
    rig.body(0x36d6c3, side * 0.3, 1.1, 0.17, 0.13, 0.15, 0.05, BALL_LOW)
    ring(rig.head, 0xffd447, side * 0.47, 0.06, 0.02, 0.07, 0.015, 0, Math.PI / 2) // ต่างหูห่วง
  }
  boots(rig, 0x1f1a24)
}

/** บัวผัน คนเลี้ยงม้า: หมวกฟาง เสื้อลายสก๊อตพับแขน เอี๊ยมยีนส์ รองเท้าบูตยาง ผ้าพันคอ */
function rancher(rig: CharacterRig) {
  rig.onHead(0xffc245, 0, 1.83, 0, 1.48, 0.11, 1.42, POST) // ปีกหมวกฟาง (ขนาดเดียวกับหมวกผู้เล่นต้นฉบับ)
  rig.onHead(0xffbe44, 0, 1.98, 0, 0.94, 0.43, 0.93, BALL_MID)
  rig.onHead(0x8a5a2b, 0, 1.93, 0, 0.92, 0.114, 0.91, POST)
  for (const y of [0.98, 0.84]) rig.body(0x7c1f24, 0, y, 0, 0.67, 0.035, 0.51, POST) // ลายสก๊อตแนวนอน
  for (const x of [-0.2, 0.2]) rig.body(0x7c1f24, x, 0.9, 0.2, 0.035, 0.4, 0.06)
  rig.arms.forEach((arm) => part(arm, 0xf4e9d4, 0, -0.24, 0.01, 0.26, 0.07, 0.28, POST)) // แขนเสื้อพับ
  rig.body(0x3f6fb5, 0, 0.66, 0, 0.69, 0.26, 0.53, POST) // เอวเอี๊ยม
  rig.body(0x3f6fb5, 0, 0.87, 0.23, 0.38, 0.36, 0.07) // บิบหน้าอก
  rig.body(0xf2c14e, 0, 0.9, 0.27, 0.16, 0.12, 0.02) // กระเป๋าบิบ
  for (const side of [-1, 1]) {
    rig.body(0x3f6fb5, side * 0.16, 1.05, 0.17, 0.07, 0.2, 0.06).rotation.x = 0.35
    rig.body(0xf2c14e, side * 0.16, 0.99, 0.265, 0.05, 0.05, 0.02, BALL_MID) // กระดุมเอี๊ยม
  }
  rig.body(0xffd447, 0, 1.1, 0.02, 0.5, 0.1, 0.44, POST) // ผ้าพันคอ
  rig.body(0xffd447, 0.14, 1.0, 0.24, 0.12, 0.2, 0.05).rotation.z = -0.35
  boots(rig, 0x2f6b4a) // บูตยางเขียว
}

/** มะปราง นักวิจัยดิน: เสื้อกาวน์สั้นทับเสื้อยืด กางเกงคาร์โก้ รองเท้าบูต ขวดตัวอย่างดินที่เอว */
function soilScientist(rig: CharacterRig) {
  coat(rig, 0xf6f4ea, 0.58, 0xf4a078)
  sleeves(rig, 0xf6f4ea, 0.36)
  rig.body(0x6f4a2a, 0, 0.6, 0, 0.74, 0.07, 0.58, POST) // เข็มขัดเครื่องมือ
  for (const [x, soil] of [[0.24, 0x7a4a2b], [0.34, 0xb5793f]] as const) {
    rig.body(0xd7f0ee, x, 0.52, 0.24, 0.09, 0.2, 0.09, POST) // ขวดตัวอย่างดิน
    rig.body(soil, x, 0.48, 0.24, 0.075, 0.1, 0.075, POST)
    rig.body(0xc79a5b, x, 0.63, 0.24, 0.07, 0.05, 0.07, POST)
  }
  rig.legs.forEach((leg, i) => part(leg, 0x7a7a50, (i ? 1 : -1) * 0.13, -0.24, 0, 0.1, 0.18, 0.2)) // กระเป๋าคาร์โก้
  boots(rig, 0x5b4636)
}

/** ผู้เล่นของต้นฉบับ: หมวกสานปีกกว้างผูกโบว์ส้ม เสื้อเขียวน้ำทะเล เข็มขัดกระเป๋าเครื่องมือ (มือเปล่า) */
function farmer(rig: CharacterRig, look: Look) {
  rig.onHead(0xffc245, 0, 1.83, 0, 1.48, 0.11, 1.42, POST)
  rig.onHead(0xffbe44, 0, 1.98, 0, 0.94, 0.43, 0.93, BALL_MID)
  rig.onHead(0xf76722, 0, 1.93, 0, 0.92, 0.114, 0.91, POST)
  for (let i = 1; i < 2; i++) rig.onHead(0xffd575, 0, 1.828 + i * 0.017, 0, 1.42 - i * 0.095, 0.021, 1.4 - i * 0.095, POST) // ลายสานปีกหมวก
  for (const side of [-1, 1]) {
    rig.onHead(0xfb6323, 0.127 * side, 1.92, -0.49, 0.32, 0.216, 0.14, BALL_MID).rotation.z = side * 1.21 // โบว์
    rig.onHead(0xf7621b, side * 0.091, 1.77, -0.716, 0.083, 0.29, 0.045).rotation.z = side * 0.4
    rig.body(0x193e24, side * 0.15, 0.51, -0.12, 0.24, 0.21, 0.14, BALL_MID)
    rig.body(0x389d96, side * 0.329, 0.894, 0, 0.223, 0.086, 0.26, POST) // ขลิบแขนเสื้อ
  }
  rig.body(0x99502d, 0, 0.62, 0, 0.64, 0.1, 0.51, POST) // เข็มขัด
  rig.body(0xba6a30, 0.26, 0.57, -0.13, 0.25, 0.24, 0.22) // กระเป๋าเครื่องมือ
  rig.body(0xa85826, 0.28, 0.59, -0.205, 0.27, 0.26, 0.13)
  rig.body(0xe08a3c, 0.28, 0.65, -0.281, 0.28, 0.1, 0.044)
  rig.body(0xf3c792, 0, 0.623, -0.26, 0.11, 0.077, 0.03)
  if (look.hairStyle === 'tied') {
    rig.onHead(0xf76a17, 0, 1.39, -0.51, 0.4, 0.08, 0.34, BALL_LOW) // ที่รัดผม
    for (let i = 0; i < 3; i++) rig.onHead(look.hair, (i - 1) * 0.105, 1.15, -0.55, 0.19, 0.48, 0.24, BALL_MID).rotation.z = (i - 1) * 0.18 // หางม้า
  }
}

const LOOKS: Record<string, Look> = {
  playera: { name: 'ผู้เล่นหนึ่ง', hatted: true, hair: 0x45282a, hairStyle: 'tied', shirt: 0x168e90, scale: 1, outfit: farmer },
  playerb: { name: 'ผู้เล่นสอง', hatted: true, hair: 0x45282a, hairStyle: 'short', shirt: 0x168e90, scale: 1, outfit: farmer },
  ploy: { name: 'พลอย', longSleeves: true, hair: 0x5b3a2e, hairStyle: 'long', shirt: 0xfaf3e3, scale: 0.96, outfit: librarian },
  ing: { name: 'อิง', hair: 0x2b2330, hairStyle: 'bob', shirt: 0xa9d8f0, scale: 0.94, outfit: nurse },
  rin: { name: 'หมอริน', longSleeves: true, hair: 0x3a2a3c, hairStyle: 'tied', shirt: 0x4b8f9c, trousers: 0x2f3f52, scale: 1.02, outfit: doctor },
  june: { name: 'จูน', longSleeves: true, hair: 0xb6453c, hairStyle: 'short', shirt: 0xffd447, trousers: 0x2a2d4a, scale: 0.98, outfit: radioHost },
  bua: { name: 'บัวผัน', hatted: true, hair: 0x8a5632, hairStyle: 'pigtails', shirt: 0xd9433f, trousers: 0x3f6fb5, scale: 0.97, outfit: rancher },
  maprang: { name: 'มะปราง', longSleeves: true, hair: 0x45282a, hairStyle: 'long', shirt: 0xf4a078, trousers: 0x8a8a5c, scale: 0.95, outfit: soilScientist },
}

export const names: Record<string, string> = Object.fromEntries(Object.entries(LOOKS).map(([id, l]) => [id, l.name]))

const OUTFITS = ['work'] as const

export function options(_id: string) {
  return { outfit: [...OUTFITS] }
}

export function make(id: string, options: Record<string, string | number | boolean> = {}): THREE.Group {
  const look = LOOKS[id]
  const outfit = String(options.outfit ?? 'work')
  if (!look || !(OUTFITS as readonly string[]).includes(outfit)) throw new RangeError(`characters/${id} outfit=${outfit}`)
  const rig = buildBase(look)
  look.outfit(rig, look)
  bakeDeep(rig.root)
  rig.root.name = `characters/${id}`
  rig.root.rotation.order = 'YXZ'
  rig.root.scale.set(look.scale, look.scale * BODY_STRETCH, look.scale)
  const hat = !!look.hatted
  rig.root.userData = {
    id,
    options: { outfit },
    rig,
    // สัญญาโครงร่างเดียวกับตัวแทนต้นฉบับของเกม (assets/legacy.ts): เกมจึงเล่นท่าและให้ถือของได้เหมือนเดิม
    legacy: true,
    kind: 'character',
    legacyRig: { g: rig.root, legs: rig.legs, arms: rig.arms, head: rig.head },
    size: { width: (hat ? 1.48 : 1.0) * look.scale, depth: (hat ? 1.42 : 0.9) * look.scale, height: (hat ? 2.2 : 1.98) * look.scale * BODY_STRETCH },
    // มือขวา (แขนซ้ายของภาพ) สำหรับถือของ — พิกัดในกลุ่มแขน
    anchors: { hand: [-0.33, 0.42, 0.04], hold: [0, 2.45, 0] },
  }
  return rig.root
}

/** ท่าทางตามลูปของเกมต้นฉบับ (readable/game.mjs 36434–36455): เดิน 8 วิ่ง 13 เรเดียนต่อวินาที */
export function animate(root: THREE.Object3D, clip: string, t: number): void {
  const rig = root.userData.rig as CharacterRig | undefined
  if (!rig) return
  const run = clip === 'run'
  const moving = run || clip === 'walk' ? 1 : 0
  const swing = Math.sin(t * (run ? 13 : 8))
  root.position.y += Math.abs(swing) * moving * (run ? 0.117 : 0.074)
  root.rotation.x = (run ? 0.16 : 0.058) * moving
  root.rotation.z = 0.034 * swing * moving
  rig.head.position.y = HEAD_PIVOT + 0.013 * Math.sin(t * 3.5)
  rig.head.rotation.y = 0.072 * Math.sin(t * 1.9)
  rig.head.rotation.x = 0.035 * Math.sin(t * 3)
  rig.legs.forEach((leg, i) => {
    const side = i === 0 ? 1 : -1
    leg.rotation.x = swing * moving * side * (run ? 0.94 : 0.6)
    rig.arms[i].rotation.x = clip === 'wave' && i === 1 ? -2.4 + 0.35 * Math.sin(t * 9) : -0.73 * leg.rotation.x - 0.096
    rig.arms[i].rotation.z = side * (-0.16 - 0.034 * Math.sin(t * 3))
  })
}

export function dispose(root: THREE.Object3D): void {
  disposeBaked(root)
  root.removeFromParent()
}
