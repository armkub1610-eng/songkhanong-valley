// ฉากนิ่งของสวนกลาง — ย้ายจากเกมต้นฉบับ (readable/game.mjs 24117–24553)
// ลำดับการเรียก rnd() ต้องเหมือนต้นฉบับทุกบรรทัด ไม่เช่นนั้นต้นไม้/ดอกหญ้าจะไปอยู่คนละที่
// พิกัดเป็นพิกัดโลกของสวนกลาง: ผู้เล่นเริ่มที่ (0, 6) หันไปทาง −Z (ทิศบ้านปู่) คลองใหญ่อยู่ฝั่ง +X
import * as THREE from 'three'
import { contactShadow } from '../contactShadow'
import { BALL, BALL_LOW, BALL_TINY, BLADE, POST, POST_LOW, mergeParts, part, partsFor } from '../kit'
import { leafGeometry, leafMaterial, mergeLeaves, LEAF_TWIST } from '../leaf'
import { lehmer, SCENE_SEED } from '../rng'

const WOOD = 0x99502d
const DARK_WOOD = 0x542e29
const LEAF_GREEN = 0x57ad32
const PALM_GREENS = [0x4db332, 0x7fc928, 0x299445]
const CANOPY_GREENS = [0x5bb72b, 0x82c826, 0x35983b]

export interface GardenTextures {
  grass: THREE.Texture
  /** ลายไม้กระดาน (Poly Haven Brown Planks 03, CC0) */
  planks: THREE.Texture
}

export interface GardenBackdrop {
  root: THREE.Group
  /** บานประตูน้ำ: y = 0.44 ปิด, 1.28 เปิด */
  gateDoor: THREE.Mesh
  dispose(): void
}

export const GATE_DOOR_Y = { closed: 0.44, open: 1.28 }

export function buildGardenBackdrop(textures: GardenTextures): GardenBackdrop {
  const root = new THREE.Group()
  root.name = 'garden-backdrop'
  const rnd = lehmer(SCENE_SEED)

  /** ชิ้นนิ่งทั้งหมดที่จะรวมเป็น mesh เดียวตอนท้าย */
  const statics = new THREE.Group()
  const q = partsFor(statics)
  /** ใบไม้ทั้งหมด (ทางมะพร้าว กล้วย กอหญ้าริมตลิ่ง) รวมเป็น mesh เดียวตอนท้าย */
  const leaves: THREE.Mesh[] = []
  const addLeaf = (geometry: THREE.BufferGeometry, x: number, y: number, z: number, yaw: number, pitch = 0) => {
    const mesh = new THREE.Mesh(geometry, leafMaterial)
    mesh.position.set(x, y, z)
    mesh.rotation.y = yaw
    mesh.rotation.x = pitch
    leaves.push(mesh)
  }

  // ---- พื้นหญ้า: ผืนหลักกับแถบข้างบ้าน ใช้ลายหญ้าเดียวกัน ----
  const grassMaterial = new THREE.MeshLambertMaterial({ map: textures.grass })
  const ground = part(root, 0x9ad949, -7.35, -0.52, 1, 19.3, 1, 26)
  ground.material = grassMaterial
  ground.name = 'ground'
  const groundByHouse = part(root, LEAF_GREEN, 3.65, -0.53, -7.7, 2.7, 1, 8.6)
  groundByHouse.material = grassMaterial

  const plankMaterial = new THREE.MeshLambertMaterial({ map: textures.planks, color: 0xffce91 })
  const planked: THREE.Mesh[] = []
  const plankBox = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const mesh = q(WOOD, x, y, z, sx, sy, sz)
    planked.push(mesh)
    return mesh
  }

  // ---- ฝั่งตรงข้ามคลอง ----
  q(0x83c64b, 21, -0.56, 1, 9, 1, 28)

  // ---- ระลอกแสงบนผิวน้ำไกล ๆ และฉากหลังสุดขอบฟ้า ----
  for (let i = 0; i < 75; i++) q(0x94d9d3, rnd() * 60 - 50, -0.21, -14 - rnd() * 28, rnd() * 3, 0.02, 0.16)
  for (let i = 0; i < 42; i++) {
    const height = 2 + rnd() * 10
    q(0x5582af, rnd() * 90 - 45, height / 2 - 1, -93 - rnd() * 8, 2, height, 3)
  }
  for (const x of [-20, -13, 3]) {
    q(0xce6036, x, 4, -109, 0.5, 8, 0.5)
    q(0xce6036, x + 2, 8, -109, 8, 0.4, 0.45)
    q(0xce6036, x + 1, 9, -109, 5, 0.3, 0.3).rotation.z = -0.48
  }
  for (let i = 0; i < 16; i++) {
    const x = rnd() * 100 - 50
    for (let k = 0; k < 4; k++) q(0xffffff, x + k * 2, 6 + rnd() * 3, -109, 6, 3, 4, BALL_LOW)
  }

  // ---- ต้นมะพร้าว: ลำต้นสอบ ทางใบ 10 ใบ ลูกมะพร้าว 3 ลูก ----
  const palm = (x: number, z: number, height: number) => {
    q(0xa56b3d, x, height / 2, z, 0.48, height, 0.48, POST)
    for (let i = 0; i < 10; i++) {
      const lift = rnd() * 1.9 - 0.3
      addLeaf(leafGeometry(0.46, 3.55, 2.8 + lift, 3.7, PALM_GREENS[i % 3]), x, height, z, i * LEAF_TWIST)
    }
    for (let i = -1; i <= 1; i++) q(0xb2cf30, x + i * 0.36, height - 0.4, z + 0.26, 0.53, 0.67, 0.51, BALL_LOW)
  }
  for (let i = 0; i < 23; i++) {
    const x = i % 2 ? -11 - rnd() * 4 : 20 + rnd() * 6
    const z = (i % 2 ? -6 : 1) + rnd() * 4
    palm(x, z, 3 + rnd() * 5)
  }
  palm(-10, -10, 6)
  palm(-9, -11, 6.45)

  // ---- ดงกล้วย/ใบห้อยสองฝั่ง ----
  for (let i = 0; i < 280; i++) {
    const x = i % 2 ? 18 + rnd() * 3 : -11 - rnd() * 3
    const blade = q(i % 3 ? LEAF_GREEN : 0xa1cb2c, x, 1, (i % 3 ? 4 : -12) + rnd() * 7, 0.52, 2 + rnd() * 2, 0.38, BALL_LOW)
    blade.rotation.z = rnd() * 1.7 - 0.85
  }

  // ---- ต้นกล้าและตุ่มดอกเล็ก ๆ บนสนาม (เว้นบ่อ ทางเดิน แปลงผัก) ----
  for (let i = 0; i < 520; i++) {
    const x = rnd() * 15 - 10
    const z = rnd() * 21 - 11
    if (Math.hypot(x - 0.6, z - 9.65) < 1.55 || (x > 2.25 && z > -3.5) || (x > -7 && x < -1 && z > -2 && z < 7)) continue
    q(i % 5 ? 0x70b532 : 0xc0e74d, x, 0.07, z, 0.1, 0.24, 0.1, POST_LOW).rotation.z = 0.4
    if (i % 6 === 0) q(i % 4 ? 0xffcb32 : 0xfffbea, x, 0.19, z, 0.18, 0.14, 0.18, BALL_TINY)
  }

  // ---- ไม้ผลพุ่มกลม (มะม่วง): พุ่ม = ทรงกลม 24 ลูกวนรอบยอด ผลห้อยใต้พุ่มลูกละ 3 ผล ----
  for (const [x, z, height] of [
    [-8, -4, 4],
    [-12, 5, 5],
    [-14, -9, 4],
    [20, -4, 5],
  ]) {
    q(WOOD, x, height / 2, z, 0.56, height, 0.55, POST)
    for (let i = 0; i < 24; i++) {
      const angle = i * LEAF_TWIST
      const radius = rnd() * 2.4
      const px = x + Math.sin(angle) * radius
      const pz = z + Math.cos(angle) * radius
      const py = height + rnd() * 1.2 - radius * 0.3
      q(CANOPY_GREENS[i % 3], px, py, pz, 2.6, 2.2, 2.5, BALL)
      for (let k = 0; k < 3; k++) q(0xffc82a, px + rnd() - 0.5, py - 1, pz + 0.7, 0.26, 0.46, 0.25, BALL_LOW)
    }
  }

  // ---- บ้านปู่: สร้างตรง ๆ รอบจุด (−0.5, −8) แล้วหมุน 0.41 เรเดียนไปวางที่ (2.05, −10.35) ----
  const houseStart = statics.children.length
  for (const x of [-4.5, -2, 1, 3.5]) for (const z of [-10, -5.6]) q(DARK_WOOD, x, 1.9, z, 0.22, 3.8, 0.22) // เสาเรือน
  q(WOOD, -0.5, 1, -8, 8.6, 0.32, 5.5) // พื้นเรือนยกสูง
  for (let i = 0; i < 13; i++) q(i % 2 ? 0xbc7841 : 0xab6339, -0.5, 1.26 + i * 0.2, -8.75, 8, 0.195, 3.2) // ฝาไม้ซ้อนเกล็ด
  for (const x of [-3, 2]) {
    q(DARK_WOOD, x, 2.6, -7.1, 1.45, 1.52, 0.1) // กรอบหน้าต่าง
    for (const side of [-1, 1]) q(0x169789, x + side * 0.96, 2.6, -7, 0.5, 1.52, 0.18).rotation.y = side * 0.4 // บานเกล็ดเขียว
  }
  q(DARK_WOOD, -0.5, 2.31, -7, 1.5, 2.4, 0.18) // ประตู
  for (const side of [-1, 1])
    for (let i = 0; i < 32; i++)
      q(i % 2 ? 0xcd4928 : 0xe66731, -5.15 + i * 0.3, 4.48, -8 + side * 1.69, 0.31, 0.21, 3.99).rotation.x = side * 0.41 // กระเบื้องหลังคา
  for (let i = 0; i < 6; i++) q(WOOD, -0.5, 0.091 + i * 0.18, -3.2 - i * 0.36, 2, 0.18, 0.45) // บันได
  for (const x of [-4, 2, 3]) {
    q(0xb86638, x, 1.5, -5.7, 0.68, 0.8, 0.68, POST) // กระถาง
    q(LEAF_GREEN, x, 2, -5.7, 0.98, 0.8, 0.85, BALL)
    q(0xff6082, x, 2.4, -5.7, 0.55, 0.46, 0.53, BALL)
  }
  for (const x of [-4.2, -3.3, -2.4, -1.6, 0.65, 1.6, 2.5, 3.4]) {
    q(WOOD, x, 1.64, -5.5, 0.085, 1, 0.09) // ลูกกรงระเบียง
    q(0x81402c, x, 2.13, -5.5, 1, 0.12, 0.14)
  }
  for (let i = 0; i < 11; i++) q(0x8e4c27, -0.5, 3.86 + i * 0.13, -8, 8.5 - i * 0.73, 0.13, 0.3)
  for (let i = 0; i < 18; i++) q(0x713c23, -4.3 + i * 0.46, 3.56, -4.69, 0.12, 0.16, 0.52)
  plankBox(-0.5, 2.53, -8.74, 8.04, 2.67, 3.34) // ตัวเรือนลายไม้
  for (const x of [-4.58, 3.58]) {
    for (let i = 0; i < 13; i++) q(0x984519, x, 3.8 + i * 0.116, -8, 0.15, 0.13, 6.5 - i * 0.5) // หน้าจั่ว
    for (const side of [-1, 1]) q(0xffcd88, x, 4.46, -8 + side * 1.69, 0.19, 0.19, 4.05).rotation.x = side * 0.41 // ปั้นลม
    q(0xffce91, x, 3.66, -8, 0.2, 0.16, 7.3)
    for (const z of [-8.1, -9.7]) {
      q(0x6a321c, x, 2.56, z, 0.15, 1.56, 1.35)
      q(0x233e43, x - 0.09, 2.56, z, 0.06, 1.22, 1.12)
      for (const k of [-1, 0, 1]) q(0xf4c088, x - 0.16, 2.56, z + k * 0.56, 0.09, 1.32, 0.055)
    }
  }
  for (const x of [-3, 2]) {
    q(0x22363b, x, 2.6, -7, 1.4, 1.45, 0.15) // กระจกหน้าต่าง
    for (const k of [-1, 0, 1]) q(0xffdc9a, x + k * 0.68, 2.6, -6.88, 0.068, 1.55, 0.1)
    for (const k of [-1, 1]) q(0xf6c991, x, 2.6 + k * 0.72, -6.88, 1.65, 0.08, 0.12)
    for (let i = 0; i < 8; i++) for (const side of [-1, 1]) q(0x39ac94, x + side * 0.99, 2.04 + i * 0.16, -6.86, 0.42, 0.05, 0.1)
  }
  for (let i = 0; i < 23; i++) q(0x673524, -4.8 + i * 0.397, 3.62, -4.58, 0.08, 0.22, 0.44) // เชิงชาย
  q(0xffd095, -0.5, 3.68, -4.44, 9.55, 0.11, 0.13)
  q(0x773829, -0.5, 5.32, -8, 9.9, 0.26, 0.27) // สันหลังคา
  for (const side of [-1, 1]) {
    q(0x763525, -0.5 + side * 0.91, 2.35, -6.82, 0.15, 2.35, 0.12)
    q(0xeead54, -0.5 + side * 0.88, 2.98, -5.5, 0.26, 0.4, 0.26, POST) // โคมหน้าบ้าน
  }
  for (let i = 0; i < 6; i++) q(0xe6a35b, -0.5, 0.185 + i * 0.18, -2.99 - i * 0.36, 2.12, 0.055, 0.1)
  const pivot = new THREE.Vector3(-0.5, 0, -8)
  const moveTo = new THREE.Vector3(2.05, 0, -10.35)
  const up = new THREE.Vector3(0, 1, 0)
  for (const piece of statics.children.slice(houseStart)) {
    piece.position.sub(pivot).applyAxisAngle(up, 0.41).add(moveTo)
    piece.rotation.order = 'YXZ'
    piece.rotation.y += 0.41
  }
  const houseShadow = contactShadow(12, 8)
  houseShadow.position.set(2, 0.001, -9)
  root.add(houseShadow)

  // ---- ทางเดินไม้หน้าบ้าน ----
  for (let i = 0; i < 13; i++) {
    const x = 1.95 + i * 0.65
    const z = -4.1 + Math.sin(i * 0.35) * 0.6
    q(0xc6bca4, x, 0.35, z, 0.69, 0.22, 1.1)
    if (i % 3 === 0) q(0xb6b29d, x, 0.14, z, 0.19, 1.6, 0.22)
  }
  // ---- ท่าน้ำและเรือ ----
  for (let i = 0; i < 6; i++) q(WOOD, 2.3 + i * 0.27, 0.04, 0.4, 0.26, 0.18, 1.82)
  for (const z of [-0.5, 1.3]) q(DARK_WOOD, 3.63, 0.28, z, 0.13, 1.4, 0.13)
  for (const side of [-1, 1])
    for (let i = -5; i <= 5; i++) {
      const half = 0.59 - 0.015 * i * i
      q(0xa25425, 4.43 + side * half, 0.032 + i * i * 0.006, 1.2 + i * 0.38, 0.105, 0.46, 0.43).rotation.y = -side * i * 0.074
      q(0xe89b54, 4.43 + side * half, 0.27 + i * i * 0.006, 1.2 + i * 0.38, 0.128, 0.064, 0.43).rotation.y = -side * i * 0.074
      if (side === 1) q(0x673421, 4.43, -0.125, 1.2 + i * 0.38, half * 2, 0.12, 0.4)
    }
  for (const z of [-0.32, 0.48, 1.8, 2.72]) q(0xe3a55a, 4.43, 0.106, z, 0.94, 0.1, 0.32)
  q(0xedab60, 4.5, 0.38, 1.5, 0.09, 0.07, 2.5).rotation.y = 0.39 // ไม้พาย
  q(0xd6853a, 4.99, 0.38, 2.65, 0.29, 0.08, 0.69, BALL).rotation.y = 0.39
  // ---- กอกกริมตลิ่ง ----
  for (let i = 0; i < 54; i++) {
    const z = rnd() * 12 - 3
    const x = 2.23 + rnd() * 0.19
    q(0x84b43b, x, -0.075, z, 0.4, 0.24, 0.36, BALL_LOW)
    for (let k = 0; k < 4; k++) q(k % 2 ? 0x78c534 : 0xb5df36, x, 0.095, z, 0.07, 0.45, 0.087, POST_LOW).rotation.z = rnd() * 2 - 1
  }
  // ---- ประตูน้ำ: เสาคู่ คานบน พวงมาลัย ----
  for (const x of [5, 10]) q(DARK_WOOD, x, 1, -3, 0.4, 3, 0.42)
  q(WOOD, 7.5, 2, -3, 5.4, 0.27, 0.4)
  q(DARK_WOOD, 7.5, 1.8, -3, 0.12, 2.2, 0.12)
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6
    q(0xff6921, 7.5 + 0.53 * Math.cos(angle), 2.65, -3 + 0.53 * Math.sin(angle), 0.14, 0.14, 0.33).rotation.y = -angle
  }
  const gateDoor = part(root, WOOD, 7.5, GATE_DOOR_Y.closed, -3, 5, 1.8, 0.28)
  gateDoor.material = plankMaterial
  gateDoor.name = 'gate-door'
  // ---- แผงขายผลผลิต ----
  for (const side of [-1, 1]) {
    q(0x723716, 1.4 + 0.65 * side, 0.47, -4, 0.12, 0.92, 0.12)
    q(0x703419, 1.4, 0.45, -4 + side * 0.03, 1.39, 0.093, 0.07).rotation.z = side * 0.52
  }
  for (const k of [-1, 0, 1]) q(0xcf8c46, 1.4, 0.46, -4.5 + k * 0.01, 1.45, 0.3, 0.96)
  for (const x of [-7.9, -7.5]) q(0x42b7b3, x, 0, 2, 0.41, 0.05, 16) // ร่องน้ำฝั่งซ้าย
  // ---- เป็ด 3 ตัวในคลอง ----
  for (const [x, z] of [
    [5.9, 1.8],
    [6.8, 1.1],
    [5.68, 3.12],
  ]) {
    q(0xfff5d2, x, -0.08, z, 0.56, 0.46, 0.8, BALL)
    q(0xfffbe5, x, 0.23, z + 0.22, 0.45, 0.46, 0.45, BALL)
    q(0xff912a, x, 0.17, z + 0.47, 0.24, 0.095, 0.24, BALL)
    for (const side of [-1, 1]) q(0x2f192a, x + side * 0.144, 0.26, z + 0.37, 0.065, 0.07, 0.064, BALL_LOW)
  }
  for (let i = 0; i < 115; i++) q(0x83e0df, 2.45 + rnd() * 7.4, -0.23, rnd() * 21 - 12, 0.14 + rnd() * 0.7, 0.015, 0.045)

  // ---- กอหญ้า 2,200 กอ กับดอกหญ้า 5 กลีบทุกกอที่ 12 ----
  for (let i = 0; i < 2200; i++) {
    const x = rnd() * 15 - 10
    const z = rnd() * 23 - 11
    if (
      Math.hypot(x - 0.6, z - 9.65) < 1.55 ||
      (x > 2.25 && z > -3.5) ||
      (x > -6 && x < -0.99 && z > -0.1 && z < 6.6) ||
      (Math.abs(x - 1.6) < 1.35 && z < 7)
    )
      continue
    const height = 0.08 + rnd() * 0.12
    for (let k = -1; k < 2; k++)
      q([0x83c139, 0x6ab936, 0xb9df45][i % 3], x + k * 0.06, height * 0.5, z, 0.06, height, 0.06, BLADE).rotation.z = -k * 0.5
    if (i % 12 === 0) {
      for (let k = 0; k < 5; k++)
        q(i % 24 ? 0xfffbea : 0xffc420, x + Math.sin(k * 1.257) * 0.085, 0.24, z + Math.cos(k * 1.257) * 0.085, 0.123, 0.076, 0.12, BALL_TINY)
      q(0xffae18, x, 0.284, z, 0.087, 0.08, 0.087, BALL_TINY)
    }
  }

  // ---- ตึกและเสาไฟไกล ๆ ----
  for (let i = 0; i < 22; i++) {
    const x = -24 + rnd() * 27
    const height = 2 + rnd() * 6
    q(0x7597ac, x, height / 2, -106, 1.3, height, 2)
    for (let k = 1; k < height; k++) q(0xb2d0dd, x, k, -105, 1.13, 0.13, 0.04)
  }
  for (const x of [-14, -10, -6]) {
    for (const side of [-1, 1]) q(0x99565a, x + side * 0.7, 2.2, -105, 0.12, 4.7, 0.12).rotation.z = side * 0.18
    q(0xb6584c, x + 1, 4, -105, 5, 0.17, 0.18)
    q(0xb35842, x + 0.7, 4.62, -105, 3.4, 0.105, 0.11).rotation.z = -0.39
  }

  // ---- ช่อดอกคูนห้อยเหนือทางเข้าสวน ----
  for (let i = 0; i < 95; i++) {
    const x = -8 + rnd() * 4
    const z = -5 + rnd() * 3
    const y = 3.7 + rnd() * 1.5
    q(0x68bd29, x, y, z, 0.63, 0.42, 0.56, BALL_LOW)
    for (let k = 0; k < 4; k++) q(k % 2 ? 0xffdf16 : 0xffbf14, x + 0.06 * Math.sin(k), y - k * 0.116, z + 0.23, 0.21 - k * 0.027, 0.17, 0.18, BALL_TINY)
  }
  // ---- ใบบัวและดอกบัวในคลอง ----
  for (let i = 0; i < 30; i++) {
    const x = 6.4 + rnd() * 3
    const z = -2 + rnd() * 8
    q(0x59b942, x, -0.155, z, 0.54, 0.09, 0.49, BALL_LOW)
    if (i % 4 === 0) q(0xc080ea, x, -0.029, z, 0.18, 0.29, 0.18, BALL_LOW)
  }
  // ---- ต้นกล้วยข้างบ้าน ----
  for (let i = 0; i < 16; i++) addLeaf(leafGeometry(0.31, 1.5, 2.3, 2.5, i % 2 ? 0x8ada25 : 0x399e20), 5.55, 2.8, -5.8, i * LEAF_TWIST, i * 0.043)
  q(0x86a03a, 5.55, 1.4, -5.8, 0.28, 2.8, 0.29, POST)
  for (let i = 0; i < 11; i++) q(0xffd826, 5.38 + Math.sin(i) * 0.24, 2.17 + i * 0.041, -5.53, 0.13, 0.36, 0.16, BALL_LOW).rotation.z = 0.42

  // ---- โครงประตูน้ำ ----
  for (const y of [0.27, 1.12]) {
    q(0x593827, 7.5, y, -2.79, 5.3, 0.14, 0.15)
    for (const x of [5.25, 6.9, 8.3, 9.8]) q(0xc88f59, x, y, -2.68, 0.12, 0.12, 0.11, BALL_LOW)
  }
  for (const x of [5, 10]) for (const y of [0.15, 1.87]) q(0x414751, x, y, -3, 0.48, 0.23, 0.51)

  // ---- ร่องน้ำข้างแปลงผัก ขอบพุ่มเตี้ยสองข้าง ----
  q(0x52bdd1, -0.991, -0.005, 3.55, 0.524, 0.044, 6.9)
  for (const side of [-1, 1])
    for (let i = 0; i < 42; i++) {
      const x = -0.99 + 0.302 * side
      const z = 0.15 + i * 0.165
      q(i % 3 ? 0x92bb31 : 0x85ad3e, x, 0.035, z, 0.111, 0.101, 0.205, BALL_TINY)
      if (i % 3 === 0) q(0xb3eeea, -1 + rnd() * 0.2, 0.025, z, 0.14, 0.012, 0.035)
    }
  // ---- ทางเดินกรวดโค้งจากท่าน้ำไปบ้าน ----
  for (let i = 0; i < 190; i++) {
    const z = rnd() * 9 - 3
    const x = 0.43 + 0.38 * Math.sin(z * 0.83) + rnd() * 0.77
    q(i % 4 === 0 ? 0xdbc678 : 0xc4c865, x, -0.008, z, 0.05 + rnd() * 0.51, 0.024, 0.068 + rnd() * 0.22, BALL_TINY)
  }
  // ---- กอใบเตี้ยริมร่องน้ำฝั่งซ้าย ----
  for (let i = 0; i < 140; i++) {
    const z = rnd() * 13 - 7
    const x = -6 - rnd() * 2
    addLeaf(leafGeometry(0.12, 0.38, 0.74, 0.45, i % 2 ? 0x65bc3b : 0x82bc20), x, 0, z, rnd() * 6)
  }

  // ---- ท่าตกปลาและป้าย (readable/game.mjs 25304–25308) ----
  for (let i = 0; i < 6; i++) q(0x965231, 2.62, 0.07, 5.75 + i * 0.37, 2.55, 0.21, 0.35)
  for (const z of [5.68, 7.7]) q(0x843f21, 3.81, 0.12, z, 0.19, 1.4, 0.19)
  q(0x843f21, 1.85, 0.76, 6.6, 0.08, 1.52, 0.08)
  q(0xe68728, 1.85, 1.42, 6.6, 0.63, 0.38, 0.1)

  // ---- ชั้นหนังสือห้องสมุดกลางแจ้งของพลอย (25414–25428) ----
  for (const x of [-9.45, -6.61]) q(0x84512b, x, 1.4, -10.7, 0.13, 3, 0.14)
  for (const side of [-1, 1]) q(0x407675, -8, 3, -10.7 + side * 0.82, 3.62, 0.19, 1.82).rotation.x = 0.4 * side
  for (const y of [0.25, 0.87, 1.49, 2.11]) q(0x814725, -8, y, -11.24, 3, 0.11, 0.53)
  for (let i = 0; i < 39; i++)
    q([0xc63142, 0xffca49, 0x236f91, 0x3b9470][i % 4], -9.24 + (i % 13) * 0.2, 0.55 + Math.floor(i / 13) * 0.62, -11.24, 0.17, 0.43 + 0.12 * Math.sin(i), 0.36)

  // ---- คอกสัตว์ รั้ว และบ่อปลา (25720–25744) ----
  for (const x of [-9.6, -7, -4, -1]) {
    q(0x854022, x, 0.49, 11.7, 0.21, 1.15, 0.21)
    if (x !== -1) for (const y of [0.36, 0.83]) q(0xcf8244, x + 1.43, y, 11.7, 2.96, 0.13, 0.11)
  }
  q(0xb34f2f, -11.44, 1.16, 8, 3.28, 2.35, 5) // โรงเรือนคอกสัตว์
  for (const side of [-1, 1]) {
    q(0x26645e, -11.44 + side * 0.98, 2.68, 8, 2.33, 0.17, 5.68).rotation.z = -side * 0.39 // หลังคาเขียว
    q(0xffd396, -9.76, 1.15, 8 + side * 1.04, 0.17, 2.28, 0.14)
  }
  q(0x49252b, -9.78, 0.98, 8, 0.16, 1.96, 1.96)
  q(0xffd396, -9.72, 2.08, 8, 0.14, 0.18, 4.99)
  for (let i = 0; i < 4; i++) q(0xe9af38, -9.34, 0.32, 9.8 + 0.44 * i, 0.74, 0.66, 0.41, POST) // กองฟาง
  q(0x44a9c0, 0.6, 0.016, 9.65, 2.95, 0.084, 2.56, BALL) // ผิวน้ำบ่อปลา
  for (let i = 0; i < 24; i++) q(0x898577, 0.6 + 1.47 * Math.sin(i * 0.262), 0.04, 9.65 + 1.25 * Math.cos(i * 0.262), 0.45, 0.24, 0.41, BALL_LOW) // หินขอบบ่อ

  // ---- สะพานสวนไปทางเลียบคลอง (25138–25155 เฉพาะช่วงที่ติดสวน) ----
  for (let x = -22.9; x < -8; x += 0.39) q(Math.round(x * 10) % 3 ? 0xc57c42 : 0xb26939, x, 0.055, 1, 0.371, 0.15, 2.62)
  for (const side of [-1, 1]) {
    q(0x824225, -15.5, 0.68, 1 + side * 1.32, 15, 0.1, 0.11)
    for (let x = -22.65; x < -8; x += 1.9) {
      q(0x854526, x, 0.38, 1 + side * 1.32, 0.15, 1.38, 0.15)
      q(0xffce5a, x, 1.1, 1 + side * 1.32, 0.21, 0.23, 0.21, BALL_LOW)
    }
  }

  // ---- รวมชิ้นนิ่ง: ชิ้นลายไม้แยกออก ที่เหลือรวมเป็น mesh เดียว ----
  for (const mesh of planked) {
    mesh.material = plankMaterial
    statics.remove(mesh)
    root.add(mesh)
  }
  const merged = mergeParts(statics.children as THREE.Mesh[])
  if (merged) {
    merged.name = 'garden-static'
    root.add(merged)
  }
  const foliageGeometry = mergeLeaves(leaves)
  for (const l of leaves) l.geometry.dispose()
  const foliage = new THREE.Mesh(foliageGeometry, leafMaterial)
  foliage.name = 'garden-foliage'
  root.add(foliage)

  return {
    root,
    gateDoor,
    dispose() {
      merged?.geometry.dispose()
      foliageGeometry.dispose()
      grassMaterial.dispose()
      plankMaterial.dispose()
      root.removeFromParent()
    },
  }
}
