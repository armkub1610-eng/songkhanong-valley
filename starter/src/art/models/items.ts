// ของในมือ: ผลผลิตเก็บเกี่ยว (หมวด harvest) และซองเมล็ด (หมวด seeds) ตาม docs/ASSETS.md
// ผลใช้รูปทรงชุดเดียวกับผลบนต้นใน flowers.ts (ทรงหมุนเส้นหน้าตัด/ทรงกลม ผิว Phong) ขยายให้ใหญ่พอถือและชูเหนือหัว
// จุดกำเนิดอยู่กลางฐาน ซองเมล็ดเป็นซองกระดาษสีครีมคาดแถบสีของพืช มีผลจำลองติดหน้าซองให้ดูออกโดยไม่ต้องอ่าน
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BALL_LOW, BALL_TINY, POST, bake, disposeBaked, partsFor, type PartFn } from '../kit'
import { glossy, latheGeometry, PROFILE } from '../produce'
import { shapeOf, type FruitKind } from './flowers'

type Shape = FruitKind | 'chili' | 'eggplant'

const extraShape = new Map<string, THREE.BufferGeometry>()
function geometryOf(kind: Shape): THREE.BufferGeometry {
  if (kind !== 'chili' && kind !== 'eggplant') return shapeOf(kind)
  let g = extraShape.get(kind)
  if (!g) extraShape.set(kind, (g = latheGeometry(PROFILE[kind], 8)))
  return g
}

interface Draw {
  q: PartFn
  fruit(kind: Shape, color: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rotZ?: number, rotX?: number): void
}

const LEAF = 0x4aa83a
const CALYX = 0x3a8423
const TIE = 0xe9cf9c

/** ช่อ/มัด: ก้านหลายเส้นมัดรวม (ตะไคร้ ผักบุ้ง ผักโขม หญ้า) */
function bundle(d: Draw, stalk: number, top: number, count: number, height: number, leafy: boolean) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.4
    const lean = 0.16
    const s = d.q(stalk, Math.sin(a) * 0.05, height / 2, Math.cos(a) * 0.05, 0.07, height, 0.07, POST)
    s.rotation.set(Math.cos(a) * lean, 0, -Math.sin(a) * lean)
    if (leafy) d.q(top, Math.sin(a) * 0.13, height * 0.92, Math.cos(a) * 0.13, 0.2, 0.26, 0.12, BALL_LOW).rotation.y = a
  }
  d.q(TIE, 0, height * 0.32, 0, 0.2, 0.07, 0.2, POST)
}

/** ดอกเดี่ยวมีก้าน: เกสรกลาง + กลีบวงรอบ หันขึ้นเฉียงหน้า */
function stemBloom(d: Draw, petal: number, center: number, radius: number, petals = 8) {
  d.q(0x468828, 0, 0.2, 0, 0.05, 0.4, 0.05, POST)
  d.q(LEAF, 0.09, 0.2, 0, 0.2, 0.06, 0.11, BALL_LOW).rotation.z = 0.5
  d.q(center, 0, 0.44, 0.03, radius, radius * 0.6, radius, BALL_LOW)
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2
    d.q(petal, Math.cos(a) * radius * 0.85, 0.43, 0.03 + Math.sin(a) * radius * 0.85, radius * 0.9, radius * 0.3, radius * 0.5, BALL_TINY).rotation.y = -a
  }
}

interface Produce {
  name: string
  /** สีหลักของผล (ใช้เป็นแถบสีบนซองเมล็ด) */
  color: number
  draw: (d: Draw) => void
}

const PRODUCE: Record<string, Produce> = {
  chili: { name: 'พริก', color: 0xf5260a, draw: (d) => { d.fruit('chili', 0xf5260a, 0, 0.3, 0, 1.7, 1.7, 1.7, 0.25); d.q(CALYX, 0.07, 0.6, 0, 0.16, 0.12, 0.16, BALL_LOW) } },
  eggplant: { name: 'มะเขือม่วง', color: 0x7221af, draw: (d) => { d.fruit('eggplant', 0x7221af, 0, 0.34, 0, 1.25, 1.25, 1.25, 0.2); d.q(CALYX, 0.05, 0.62, 0, 0.22, 0.13, 0.22, BALL_LOW) } },
  lemongrass: { name: 'ตะไคร้', color: 0x94cc29, draw: (d) => { bundle(d, 0xe6efb8, 0x94cc29, 5, 0.62, true) } },
  radish: { name: 'หัวไชเท้า', color: 0xfaf6ea, draw: (d) => { d.fruit('radish', 0xfaf6ea, 0, 0.3, 0, 1.6, 1.4, 1.6); for (let i = 0; i < 3; i++) d.q(0x5fbf3c, Math.sin(i * 2.1) * 0.07, 0.6, Math.cos(i * 2.1) * 0.07, 0.12, 0.3, 0.1, BALL_LOW).rotation.z = Math.sin(i * 2.1) * 0.5 } },
  morningglory: { name: 'ผักบุ้ง', color: 0x4cae3a, draw: (d) => { bundle(d, 0x8fd06a, 0x4cae3a, 6, 0.6, true) } },
  cucumber: { name: 'แตงกวา', color: 0x4f9e2f, draw: (d) => { d.fruit('cucumber', 0x4f9e2f, 0, 0.13, 0, 1.7, 1.8, 1.7, 1.45) } },
  cabbage: { name: 'กะหล่ำปลี', color: 0xc2e596, draw: (d) => { d.fruit('ball', 0xc2e596, 0, 0.24, 0, 0.5, 0.46, 0.5); for (let i = 0; i < 4; i++) d.q(0x6fbf5e, Math.sin(i * 1.57) * 0.2, 0.16, Math.cos(i * 1.57) * 0.2, 0.3, 0.3, 0.12, BALL_LOW).rotation.y = i * 1.57 } },
  strawberry: { name: 'สตรอว์เบอร์รี', color: 0xe8263a, draw: (d) => { d.fruit('strawberry', 0xe8263a, 0, 0.26, 0, 2.6, 2.6, 2.6, Math.PI); d.q(CALYX, 0, 0.53, 0, 0.26, 0.08, 0.26, BALL_LOW) } },
  tomato: { name: 'มะเขือเทศ', color: 0xf03a22, draw: (d) => { d.fruit('ball', 0xf03a22, 0, 0.18, 0, 0.4, 0.36, 0.4); d.q(CALYX, 0, 0.36, 0, 0.2, 0.07, 0.2, BALL_LOW) } },
  corn: { name: 'ข้าวโพด', color: 0xf7c93c, draw: (d) => { d.fruit('cob', 0xf7c93c, 0, 0.36, 0, 1.7, 1.6, 1.7); for (const side of [-1, 1]) d.q(0x9fd45a, side * 0.1, 0.22, 0, 0.16, 0.44, 0.22, BALL_LOW).rotation.z = -side * 0.3 } },
  watermelon: { name: 'แตงโม', color: 0x2f7d3a, draw: (d) => { d.fruit('ball', 0x2f7d3a, 0, 0.25, 0, 0.6, 0.5, 0.52); for (const a of [-0.7, 0, 0.7]) d.fruit('ball', 0x86cc62, a * 0.19, 0.25, 0, 0.09, 0.51, 0.53) } },
  pumpkin: { name: 'ฟักทอง', color: 0xf08a1e, draw: (d) => { for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; d.fruit('ball', i % 2 ? 0xf08a1e : 0xf59a2c, Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.12, 0.34, 0.4, 0.34) } d.q(0x6a8f2e, 0, 0.43, 0, 0.09, 0.14, 0.09, POST) } },
  carrot: { name: 'แครอท', color: 0xf47b20, draw: (d) => { d.fruit('carrot', 0xf47b20, 0, 0.36, 0, 1.8, 1.8, 1.8); for (let i = 0; i < 3; i++) d.q(0x58b83a, Math.sin(i * 2.1) * 0.06, 0.66, Math.cos(i * 2.1) * 0.06, 0.08, 0.26, 0.08, BALL_LOW).rotation.z = Math.sin(i * 2.1) * 0.5 } },
  yam: { name: 'มันเทศ', color: 0xa8506e, draw: (d) => { d.fruit('tuber', 0xa8506e, 0, 0.16, 0, 1.7, 1.7, 1.7, 1.45) } },
  spinach: { name: 'ผักโขม', color: 0x2f8f3c, draw: (d) => { bundle(d, 0x7fbf6a, 0x2f8f3c, 6, 0.5, true) } },
  fodder: { name: 'หญ้าเลี้ยงสัตว์', color: 0xd9c45a, draw: (d) => { bundle(d, 0xd9c45a, 0xd9c45a, 9, 0.55, false); d.q(0xc9a84a, 0, 0.28, 0, 0.34, 0.5, 0.34, BALL_LOW) } },
  kumquat: { name: 'ส้มจี๊ด', color: 0xf79a1c, draw: (d) => { for (let i = 0; i < 3; i++) d.fruit('ball', 0xf79a1c, Math.sin(i * 2.1) * 0.11, 0.13 + (i === 0 ? 0.14 : 0), Math.cos(i * 2.1) * 0.11, 0.24, 0.23, 0.24); d.q(LEAF, 0, 0.36, 0, 0.22, 0.05, 0.12, BALL_LOW) } },
  marigold: { name: 'ดาวเรือง', color: 0xf79a1c, draw: (d) => { d.q(0x468828, 0, 0.2, 0, 0.05, 0.4, 0.05, POST); d.q(0xf79a1c, 0, 0.46, 0, 0.34, 0.24, 0.34, BALL_LOW); d.q(0xffc233, 0, 0.54, 0, 0.2, 0.14, 0.2, BALL_LOW) } },
  zinnia: { name: 'บานชื่น', color: 0xf0559a, draw: (d) => stemBloom(d, 0xf0559a, 0xffd23c, 0.16) },
  sunflower: { name: 'ทานตะวัน', color: 0xffc81e, draw: (d) => stemBloom(d, 0xffc81e, 0x6a3f1c, 0.24, 12) },
  butterflypea: { name: 'อัญชัน', color: 0x3b48c9, draw: (d) => stemBloom(d, 0x3b48c9, 0xf3f0c8, 0.14, 5) },
  ixora: { name: 'เข็มแดง', color: 0xe3262e, draw: (d) => { d.q(0x468828, 0, 0.2, 0, 0.05, 0.4, 0.05, POST); d.q(0xe3262e, 0, 0.45, 0, 0.36, 0.2, 0.36, BALL_LOW); for (let p = 0; p < 5; p++) d.q(0xff5a4a, Math.sin(p * 1.257) * 0.1, 0.53, Math.cos(p * 1.257) * 0.1, 0.09, 0.07, 0.09, BALL_TINY) } },
}

function buildProduce(root: THREE.Group, produce: Produce, scale = 1, offset: [number, number, number] = [0, 0, 0]) {
  const holder = new THREE.Group()
  holder.position.set(...offset)
  holder.scale.setScalar(scale)
  root.add(holder)
  const fruitByColor = new Map<number, THREE.BufferGeometry[]>()
  const scratch = new THREE.Object3D()
  produce.draw({
    q: partsFor(holder),
    fruit(kind, color, x, y, z, sx, sy, sz, rotZ = 0, rotX = 0) {
      scratch.position.set(x, y, z)
      scratch.rotation.set(rotX, 0, rotZ)
      scratch.scale.set(sx, sy, sz)
      scratch.updateMatrix()
      const list = fruitByColor.get(color) ?? []
      list.push(geometryOf(kind).clone().applyMatrix4(scratch.matrix))
      fruitByColor.set(color, list)
    },
  })
  bake(holder)
  for (const [color, list] of fruitByColor) {
    const merged = mergeGeometries(list)
    list.forEach((g) => g.dispose())
    const mesh = new THREE.Mesh(merged, glossy(color))
    mesh.castShadow = true
    mesh.userData.baked = true
    holder.add(mesh)
  }
}

function dispose(root: THREE.Object3D): void {
  disposeBaked(root)
  root.removeFromParent()
}

/** หมวด harvest: ผลผลิตหนึ่งชิ้นสำหรับถือ ชู วางในกล่องส่งของ */
export const harvest = {
  names: Object.fromEntries(Object.entries(PRODUCE).map(([id, p]) => [id, p.name])) as Record<string, string>,
  make(id: string): THREE.Group {
    const produce = PRODUCE[id]
    if (!produce) throw new RangeError(`harvest/${id}`)
    const root = new THREE.Group()
    root.name = `harvest/${id}`
    buildProduce(root, produce)
    root.userData = { id, options: {}, size: { width: 0.5, depth: 0.5, height: 0.7 }, anchors: { grip: [0, 0.2, 0] } }
    return root
  },
  dispose,
}

const SEED_PREFIX = 'seed'

/** หมวด seeds: ซองเมล็ด id = seed<ชื่อพืช> */
export const seeds = {
  names: Object.fromEntries(Object.entries(PRODUCE).map(([id, p]) => [SEED_PREFIX + id, `ซอง${p.name}`])) as Record<string, string>,
  make(id: string): THREE.Group {
    const produce = PRODUCE[id.slice(SEED_PREFIX.length)]
    if (!id.startsWith(SEED_PREFIX) || !produce) throw new RangeError(`seeds/${id}`)
    const root = new THREE.Group()
    root.name = `seeds/${id}`
    const q = partsFor(root)
    q(0xf6ead2, 0, 0.24, 0, 0.36, 0.46, 0.08) // ซองกระดาษ
    q(0xe9d9b4, 0, 0.5, 0, 0.36, 0.07, 0.1) // ปากซองพับ
    q(produce.color, 0, 0.09, 0.005, 0.37, 0.12, 0.085) // แถบสีของพืช
    q(0xffffff, 0, 0.27, 0.035, 0.28, 0.28, 0.02) // ป้ายหน้าซอง
    bake(root)
    buildProduce(root, produce, 0.42, [0, 0.15, 0.07])
    root.userData = { id, options: {}, size: { width: 0.36, depth: 0.2, height: 0.54 }, anchors: { grip: [0, 0.1, 0] } }
    return root
  },
  dispose,
}
