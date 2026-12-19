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
export function leafGeometry(width: number, length: number, rise: number, droop: number, color: number): THREE.BufferGeometry {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const col: number[] = []
  for (let o = 0; o <= 10; o++) {
    const a = o / 10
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
  new THREE.LatheGeometry([v2(0.005, -0.29), v2(0.042, -0.19), v2(0.076, -0.04), v2(0.086, 0.09), v2(0.068, 0.15), v2(0.01, 0.17)], 10),
  new THREE.LatheGeometry([v2(0.001, -0.28), v2(0.11, -0.25), v2(0.16, -0.17), v2(0.16, -0.03), v2(0.11, 0.09), v2(0.085, 0.19), v2(0.005, 0.22)], 14),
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
// รุ่นสามเหลี่ยมน้อยสำหรับชิ้นจิ๋วของฉาก (กอหญ้า ดอกไม้ กรวด) — มองไม่ออกที่ระยะกล้องปกติ แต่ลดสามเหลี่ยมได้ราวครึ่ง
const smallShapes = [unitBox, new THREE.SphereGeometry(0.5, 6, 4), new THREE.CylinderGeometry(0.36, 0.5, 1, 5)]
const SMALL_PART = 0.3
let lodSmallParts = false

/** สร้างฉากโดยให้ชิ้นที่เล็กไม่เกิน 0.3 หน่วยใช้รูปทรงสามเหลี่ยมน้อย (ไม่ใช้กับตัวละคร/สัตว์) */
export function withSmallPartLod<T>(build: () => T): T {
  lodSmallParts = true
  try {
    return build()
  } finally {
    lodSmallParts = false
  }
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
  const small = lodSmallParts && Math.max(sx, sy, sz) <= SMALL_PART
  const mesh = new THREE.Mesh((small ? smallShapes : fullShapes)[shape], mat)
  mesh.position.set(x, y, z)
  mesh.scale.set(sx, sy, sz)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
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
