// ชุดเครื่องมือวาดภาพที่ย้ายมาจากเกมต้นฉบับ (readable/game.mjs 23758–23868, 24097–24112)
// ค่าตัวเลขคงตามต้นฉบับทุกตัวเพื่อให้ภาพเท่ากัน
import * as THREE from 'three'
import { mergeGeometries as merge } from 'three/addons/utils/BufferGeometryUtils.js'

export const WOOD_LIGHT = 10047533
export const WOOD_DARK = 5516841
export const LEAF_GREEN = 5745970

export const mergeGeometries = merge

/** ตัวสุ่ม LCG แบบเดียวกับต้นฉบับ (ลำดับการเรียกมีผลต่อผังฉาก) */
export function createLcg(seed: number): () => number {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

/** พื้นหญ้า: Canvas 512×512 วงรี 6,400 รูป seed 2805 ซ้ำ 5×6 */
export function grassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const rand = createLcg(2805)
  ctx.fillStyle = '#9ecf47'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 6400; i++) {
    const x = rand() * 512
    const y = rand() * 512
    const r = rand() * (i < 300 ? 68 : 5)
    ctx.fillStyle = rand() < 0.5 ? '#407e181f' : '#ffe56d29'
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * (0.2 + rand() * 0.6), rand(), 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(5, 6)
  return tex
}

/** ใบไม้: แบ่งยาว 10 ช่วง แถวละ 3 จุด ยกเส้นกลางใบ มี position/uv/color/index */
/** จริงขณะสร้างฉากนิ่ง: ใบสั้นกว่า 1 หน่วยใช้ 5 ช่วงแทน 10 (กอใบเตี้ยริมร่องน้ำ มองไม่ออกที่ระยะกล้องเกม) */
let sceneLeafLod = false
const LEAF_SEGMENTS = { full: 10, small: 5, smallBelow: 1 }

export function leafGeometry(width: number, length: number, rise: number, droop: number, color: number): THREE.BufferGeometry {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const col: number[] = []
  const segments = sceneLeafLod && length < LEAF_SEGMENTS.smallBelow ? LEAF_SEGMENTS.small : LEAF_SEGMENTS.full
  for (let o = 0; o <= segments; o++) {
    const a = o / segments
    const w = width * Math.pow(Math.sin(Math.PI * a), 0.72)
    const z = a * length
    const y = a * rise - a * a * droop
    for (let c = -1; c <= 1; c++) {
      pos.push(w * c, y + (c === 0 ? w * 0.28 : 0), z)
      uv.push((c + 1) / 2, a)
      const k = new THREE.Color(color).multiplyScalar((0.64 + a * 0.51) * (c === 0 ? 1.28 : c < 0 ? 0.82 : 1))
      col.push(k.r, k.g, k.b)
    }
    if (o) {
      const c = o * 3
      idx.push(c - 3, c, c + 1, c - 3, c + 1, c - 2, c - 2, c + 1, c + 2, c - 2, c + 2, c - 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export const leafMaterial = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true })

/** ใบพืชในแปลง: พริก มะเขือ ตะไคร้ */
export const cropLeaves = [
  leafGeometry(0.119, 0.46, 0.47, 0.55, 5617714),
  leafGeometry(0.199, 0.53, 0.47, 0.59, 3642433),
  leafGeometry(0.043, 0.41, 1.45, 0.65, 9751593),
]

const v2 = (x: number, y: number) => new THREE.Vector2(x, y)
/** ผลผลิตจาก LatheGeometry: พริก และมะเขือ */
export const cropFruits = [
  new THREE.LatheGeometry([v2(0.005, -0.29), v2(0.042, -0.19), v2(0.076, -0.04), v2(0.086, 0.09), v2(0.068, 0.15), v2(0.01, 0.17)], 7),
  new THREE.LatheGeometry([v2(0.001, -0.28), v2(0.11, -0.25), v2(0.16, -0.17), v2(0.16, -0.03), v2(0.11, 0.09), v2(0.085, 0.19), v2(0.005, 0.22)], 10),
]
export const cropFruitMaterials = [16066058, 7479727].map(
  (color) => new THREE.MeshPhongMaterial({ color, shininess: 22, specular: 8934758 }),
)

let shadowTexture: THREE.CanvasTexture | null = null
/** เงาสัมผัส: radial gradient 64×64 บนแผ่นโปร่งใส ปิด depthWrite */
export function contactShadow(width: number, depth: number): THREE.Mesh {
  if (!shadowTexture) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')!
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, '#2a1306a8')
    grad.addColorStop(1, '#27150300')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 64, 64)
    shadowTexture = new THREE.CanvasTexture(canvas)
  }
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }),
  )
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

const unitBox = new THREE.BoxGeometry()
const unitSphere = new THREE.SphereGeometry(0.5, 12, 9)
const unitCylinder = new THREE.CylinderGeometry(0.36, 0.5, 1, 10)
const fullShapes = [unitBox, unitSphere, unitCylinder]
const lambertByColor = new Map<number, THREE.MeshLambertMaterial>()
// รุ่นสามเหลี่ยมน้อยของฉากนิ่ง — เลือกตามขนาดชิ้น ยิ่งเล็กยิ่งหยาบ มองไม่ออกที่ระยะกล้องเกม (งบมือถือ ≤ 150,000 สามเหลี่ยมต่อโซน)
// ฉากใกล้ (สวนที่เดินได้):
//   ทรงกลม: ≤ 0.22 หรือใบเรียวยาว ทรงแปดหน้า (8) · ≤ 0.7 และเมฆไกล 6×4 (36) · ≤ 0.9 8×5 (64) · พุ่มใหญ่ 8×6 (80)
//   ทรงกระบอก: หนา ≤ 0.12 → เตี้ย ≤ 0.3 เป็นกรวยสามเหลี่ยม (3) ไม่งั้นสามเหลี่ยมไม่มีฝา (6) · ≤ 0.3 ห้าเหลี่ยม (20) · ใหญ่กว่านั้น 10 เหลี่ยม (40)
// ฉากไกล (หมู่บ้านและฝั่งคลองที่เห็นเป็นฉากหลัง อยู่ในหมอก 14–84): ไม่วาดชิ้นที่เล็กกว่า 0.3, ทรงกลม ≤ 0.6 ทรงแปดหน้า ที่เหลือ 6×4, ทรงกระบอกหนา ≤ 0.6 สามเหลี่ยมไม่มีฝา ที่เหลือห้าเหลี่ยม
const SPHERE_LOD = [
  new THREE.SphereGeometry(0.5, 4, 2), // 8
  new THREE.SphereGeometry(0.5, 6, 4), // 36
  new THREE.SphereGeometry(0.5, 8, 5), // 64
  new THREE.SphereGeometry(0.5, 8, 6), // 80
]
const CYLINDER_LOD = [
  new THREE.ConeGeometry(0.5, 1, 3, 1, true), // 3
  new THREE.CylinderGeometry(0.36, 0.5, 1, 3, 1, true), // 6
  new THREE.CylinderGeometry(0.36, 0.5, 1, 5), // 20
]
/** เกณฑ์ขนาด (หน่วยโลก) ของแต่ละระดับ */
const LOD_SIZE = {
  tiny: 0.22,
  small: 0.7,
  medium: 0.9,
  /** ทรงกลมเรียวยาว (ใบกล้วยห้อย): ด้านแคบไม่เกินค่านี้ */
  slender: 0.6,
  /** ทรงกลมยักษ์ที่อยู่ไกลเสมอ (เมฆ) */
  huge: 4,
  thinPost: 0.12,
  shortPost: 0.3,
  /** ชิ้นเล็กที่อยู่สูงกว่านี้ถือว่าอยู่บนต้นไม้ */
  canopyHeight: 2,
  farSkip: 0.3,
  /** ฉากไกล: ทรงกระบอกหนาไม่เกินค่านี้ (ลำต้น เสา กระถาง) ใช้สามเหลี่ยมไม่มีฝา */
  farPost: 0.6,
  farTiny: 0.6,
}
const LOD_NONE = 0
const LOD_NEAR = 1
const LOD_FAR = 2
/** ตัวละครและสัตว์: ลดเฉพาะชิ้นจิ๋ว (ตา แก้ม ปาก ประกายตา นิ้ว) รูปทรงหลักคงความละเอียดเดิม */
const LOD_CHARACTER = 3
let lodMode = LOD_NONE

function sceneShape(shape: number, y: number, sx: number, sy: number, sz: number): THREE.BufferGeometry {
  const largest = Math.max(sx, sy, sz)
  if (lodMode === LOD_CHARACTER) return shape === 1 && largest <= LOD_SIZE.tiny ? SPHERE_LOD[1] : fullShapes[shape]
  if (lodMode === LOD_FAR) {
    if (shape === 1) return largest <= LOD_SIZE.farTiny ? SPHERE_LOD[0] : SPHERE_LOD[1]
    if (shape === 2) return Math.max(sx, sz) <= LOD_SIZE.farPost ? CYLINDER_LOD[1] : CYLINDER_LOD[2]
    return fullShapes[shape]
  }
  if (shape === 1) {
    if (largest <= LOD_SIZE.tiny) return SPHERE_LOD[0]
    if (largest <= LOD_SIZE.small && y >= LOD_SIZE.canopyHeight) return SPHERE_LOD[0] // ผลและช่อดอกบนต้นไม้ อยู่สูงไกลกล้อง
    if (Math.min(sx, sz) <= LOD_SIZE.slender && largest > LOD_SIZE.medium) return SPHERE_LOD[0] // ใบห้อยเรียวยาว: ทรงแปดหน้ายืดเป็นรูปใบ
    if (largest <= LOD_SIZE.small || largest >= LOD_SIZE.huge) return SPHERE_LOD[1]
    if (largest <= LOD_SIZE.medium) return SPHERE_LOD[2]
    return SPHERE_LOD[2] // พุ่มไม้ใหญ่ ซ้อนกันหลายลูกจึงไม่เห็นเหลี่ยม
  }
  if (shape === 2) {
    if (Math.max(sx, sz) <= LOD_SIZE.thinPost) return sy <= LOD_SIZE.shortPost ? CYLINDER_LOD[0] : CYLINDER_LOD[1]
    if (largest <= LOD_SIZE.shortPost) return CYLINDER_LOD[2]
  }
  return fullShapes[shape]
}
function withLod<T>(mode: number, build: () => T): T {
  const previous = lodMode
  lodMode = mode
  sceneLeafLod = mode === LOD_NEAR || mode === LOD_FAR
  try {
    return build()
  } finally {
    lodMode = previous
    sceneLeafLod = previous === LOD_NEAR || previous === LOD_FAR
  }
}

/** สร้างฉากนิ่งโดยให้ชิ้นเล็กใช้รูปทรงสามเหลี่ยมน้อยตามขนาด (ไม่ใช้กับตัวละคร/สัตว์ที่ขยับใกล้กล้อง) */
export function withSmallPartLod<T>(build: () => T): T {
  return withLod(LOD_NEAR, build)
}

/** สร้างตัวละคร/สัตว์: ชิ้นจิ๋วบนหน้าใช้ทรงกลม 6×4 แทน 12×9 (มองไม่ออกที่ระยะกล้องเกม) */
export function withCharacterLod<T>(build: () => T): T {
  return withLod(LOD_CHARACTER, build)
}

/** สร้างฉากหลังไกล: หยาบกว่าฉากใกล้ และไม่วาดชิ้นจิ๋วที่มองไม่เห็นจากพื้นที่เล่น */
export function withFarLod<T>(build: () => T): T {
  return withLod(LOD_FAR, build)
}
/** พื้นที่ที่ต้องโล่ง (ลานไร่): ชิ้นประดับของฉากที่ตกในกรอบนี้จะไม่ถูกใส่ลงฉาก */
export interface SceneClearing {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  /** ชิ้นที่อยู่สูงกว่านี้ (ต้นไม้ พุ่มใบ) ใช้กรอบที่ขยายออก treeMargin เพื่อไม่ให้เหลือพุ่มลอยครึ่งต้น */
  treeFromY: number
  treeMargin: number
  /** ชิ้นใหญ่กว่านี้ (พื้นดิน ผืนน้ำ) ไม่ถูกเคลียร์ */
  keepLargerThan: number
}
let clearing: SceneClearing | null = null

/** ตั้ง/ยกเลิกพื้นที่เคลียร์ระหว่างสร้างฉาก (ใช้ใน gardenScene.generated.ts) */
export function setSceneClearing(area: SceneClearing | null): void {
  clearing = area
}

/** จุด (x, y, z) อยู่ในพื้นที่ที่ต้องโล่งไหม */
export function isCleared(x: number, y: number, z: number): boolean {
  if (!clearing) return false
  const m = y >= clearing.treeFromY ? clearing.treeMargin : 0
  return x > clearing.minX - m && x < clearing.maxX + m && z > clearing.minZ - m && z < clearing.maxZ + m
}

/** โรงงาน mesh ของต้นฉบับ: กล่อง/ทรงกลม/ทรงกระบอกหน่วยเดียว ปรับตำแหน่งและสเกลทีละชิ้น วัสดุ Lambert เก็บตามสี */
export function part(
  parent: THREE.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  shape = 0,
): THREE.Mesh {
  let mat = lambertByColor.get(color)
  if (!mat) lambertByColor.set(color, (mat = new THREE.MeshLambertMaterial({ color })))
  const mesh = new THREE.Mesh(lodMode === LOD_NONE ? fullShapes[shape] : sceneShape(shape, y, sx, sy, sz), mat)
  mesh.position.set(x, y, z)
  mesh.scale.set(sx, sy, sz)
  mesh.castShadow = mesh.receiveShadow = true
  // ฉากไกล: ชิ้นจิ๋วสร้างไว้ให้โค้ดเรียกต่อได้ แต่ไม่ใส่ในฉาก
  // ชิ้นยาว (ร่องน้ำ รั้ว) ดูทั้งแนวของชิ้น ไม่ใช่แค่จุดกลาง: ถ้าพาดเข้าพื้นที่เคลียร์ก็ไม่ใส่
  const long = Math.max(sx, sz) > 4
  const cleared =
    clearing !== null &&
    Math.max(sx, sz) <= clearing.keepLargerThan &&
    (long
      ? x + sx / 2 > clearing.minX && x - sx / 2 < clearing.maxX && z + sz / 2 > clearing.minZ && z - sz / 2 < clearing.maxZ
      : isCleared(x, y, z))
  if (!cleared && (lodMode !== LOD_FAR || Math.max(sx, sy, sz) > LOD_SIZE.farSkip)) parent.add(mesh)
  return mesh
}

/** รวม mesh สีพื้นของกลุ่มให้เป็น mesh เดียวแบบ vertex colors (ลด draw call) — ต้นฉบับบรรทัด 24771 */
export function bakeGroup(group: THREE.Object3D): void {
  const plain = group.children.filter((c): c is THREE.Mesh => {
    const m = (c as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined
    return (c as THREE.Mesh).isMesh && !!m && !!m.color && !m.map && !m.vertexColors && !m.transparent
  })
  if (!plain.length) return
  const merged = merge(
    plain.map((m) => {
      m.updateMatrix()
      const g = m.geometry.clone().applyMatrix4(m.matrix)
      const c: number[] = []
      const rgb = (m.material as THREE.MeshLambertMaterial).color.toArray()
      for (let i = 0; i < g.attributes.position.count; i++) c.push(...rgb)
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
      return g
    }),
  )
  if (!merged) return
  const mesh = new THREE.Mesh(merged, vertexColorLambert)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.userData.baked = true
  group.remove(...plain)
  group.add(mesh)
}
export const vertexColorLambert = new THREE.MeshLambertMaterial({ vertexColors: true })

/** รวม mesh ลูกที่ใช้วัสดุเดียวกันให้เป็น mesh เดียว (ลด draw call) — คืน mesh ที่รวมแล้ว หรือ null ถ้าไม่มี */
export function mergeByMaterial(group: THREE.Object3D, material: THREE.Material, castShadow: boolean): THREE.Mesh | null {
  const list = group.children.filter((c): c is THREE.Mesh => (c as THREE.Mesh).isMesh && (c as THREE.Mesh).material === material)
  if (list.length < 2) return null
  const merged = merge(
    list.map((m) => {
      m.updateMatrix()
      return m.geometry.clone().applyMatrix4(m.matrix)
    }),
  )
  if (!merged) return null
  const mesh = new THREE.Mesh(merged, material)
  mesh.castShadow = castShadow
  mesh.receiveShadow = true
  mesh.userData.baked = true
  group.remove(...list)
  group.add(mesh)
  return mesh
}
