// ชุดประกอบโมเดลของทรงคนอง — ย้ายมาจาก mesh factory ของเกมต้นฉบับ (readable/game.mjs 24093–24107, 24771)
//
// ทุกชิ้นในเกมประกอบจากรูปทรงพื้นฐาน 3 แบบ ขนาด 1 หน่วย แล้วยืด/ย้าย/หมุนทีละชิ้น:
//   BOX  กล่อง            → ไม้กระดาน เสา ผนัง
//   BALL ทรงกลม 12×9      → หัว ตัว พุ่มไม้ ผล ก้อนหิน (ยืดเป็นทรงรีได้ = ความ "กลมมน" ของเกม)
//   POST ทรงกระบอกสอบ 10 เหลี่ยม (บน 0.36 ล่าง 0.5) → ลำต้น ขา หมวก กระถาง
// วัสดุคือ MeshLambertMaterial สีพื้นล้วน เก็บตามสีใน Map (สีเดียวกันใช้วัสดุเดียวกัน)
// เมื่อประกอบเสร็จให้เรียก bake() รวมชิ้นสีพื้นทั้งกลุ่มเป็น mesh เดียวแบบ vertex colors เพื่อลด draw call
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const BOX = 0
export const BALL = 1
export const POST = 2
/** ทรงกลมหยาบ 6×4 (36 สามเหลี่ยม) สำหรับชิ้นเล็กที่มีจำนวนเยอะ (ผลไม้บนต้น หินขอบบ่อ) */
export const BALL_LOW = 3
/** ทรงกระบอกสอบ 3 เหลี่ยมไม่มีฝา (6 สามเหลี่ยม) สำหรับใบหญ้าเล็กจำนวนมาก */
export const POST_LOW = 4
/** ทรงแปดหน้า (8 สามเหลี่ยม) สำหรับชิ้นจิ๋วจำนวนมหาศาล (กลีบดอกหญ้า กรวด ช่อดอก) */
export const BALL_TINY = 5
/** ใบหญ้าปลายแหลม: กรวย 3 เหลี่ยมไม่มีฐาน (3 สามเหลี่ยม) */
export const BLADE = 6
/** ทรงกลมกลาง 8×5 (64 สามเหลี่ยม) สำหรับแขน ขา ปอยผม ที่ต้องดูมนแต่มีหลายชิ้นต่อตัว */
export const BALL_MID = 7
export type Shape = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7

const GEOMETRY: THREE.BufferGeometry[] = [
  new THREE.BoxGeometry(),
  new THREE.SphereGeometry(0.5, 12, 9),
  new THREE.CylinderGeometry(0.36, 0.5, 1, 10),
  new THREE.SphereGeometry(0.5, 6, 4),
  new THREE.CylinderGeometry(0.36, 0.5, 1, 3, 1, true),
  new THREE.SphereGeometry(0.5, 4, 2),
  new THREE.ConeGeometry(0.5, 1, 3, 1, true),
  new THREE.SphereGeometry(0.5, 8, 5),
]

const lambertBySolidColor = new Map<number, THREE.MeshLambertMaterial>()

/** วัสดุ Lambert สีพื้น (ใช้ร่วมกันทั้งเกม ห้าม dispose รายชิ้น) */
export function lambert(color: number): THREE.MeshLambertMaterial {
  let m = lambertBySolidColor.get(color)
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color })
    lambertBySolidColor.set(color, m)
  }
  return m
}

/** วางชิ้นส่วนหนึ่งชิ้น: สี, ตำแหน่ง (x,y,z), ขนาด (sx,sy,sz), รูปทรง */
export function part(
  parent: THREE.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  shape: Shape = BOX,
): THREE.Mesh {
  const mesh = new THREE.Mesh(GEOMETRY[shape], lambert(color))
  mesh.position.set(x, y, z)
  mesh.scale.set(sx, sy, sz)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

export type PartFn = (
  color: number,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  shape?: Shape,
) => THREE.Mesh

/** ผูก part() กับกลุ่มเดียว จะได้เขียนโมเดลเป็นรายการชิ้นส่วนสั้น ๆ */
export function partsFor(parent: THREE.Object3D): PartFn {
  return (color, x, y, z, sx, sy, sz, shape = BOX) => part(parent, color, x, y, z, sx, sy, sz, shape)
}

function isSolidPart(o: THREE.Object3D): o is THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial> {
  const mesh = o as THREE.Mesh
  if (!mesh.isMesh || Array.isArray(mesh.material)) return false
  const m = mesh.material as THREE.MeshLambertMaterial
  return !!m.color && !m.map && !m.vertexColors && !m.transparent && lambertBySolidColor.get(m.color.getHex()) === m
}

/** แปลงชิ้นส่วนเป็น geometry ในพิกัดของกลุ่ม พร้อมสีต่อจุด */
function toColoredGeometry(mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>): THREE.BufferGeometry {
  mesh.updateMatrix()
  let g = mesh.geometry.clone().applyMatrix4(mesh.matrix)
  if (!g.index) g = indexed(g)
  const { r, g: green, b } = mesh.material.color
  const count = g.attributes.position.count
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) colors.set([r, green, b], i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return g
}

function indexed(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const count = g.attributes.position.count
  g.setIndex(Array.from({ length: count }, (_, i) => i))
  return g
}

const bakedMaterial = new THREE.MeshLambertMaterial({ vertexColors: true })

/** รวมรายการชิ้นส่วนสีพื้นเป็น mesh เดียว (ชิ้นส่วนต้องอยู่ในระบบพิกัดเดียวกัน) */
export function mergeParts(parts: THREE.Mesh[]): THREE.Mesh | null {
  const solid = parts.filter(isSolidPart)
  if (!solid.length) return null
  const geometries = solid.map(toColoredGeometry)
  const merged = mergeGeometries(geometries)
  geometries.forEach((g) => g.dispose())
  if (!merged) return null
  const mesh = new THREE.Mesh(merged, bakedMaterial)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.userData.baked = true
  return mesh
}

/**
 * รวมชิ้นส่วนสีพื้นที่เป็นลูกโดยตรงของกลุ่มให้เหลือ mesh เดียว (ลด draw call)
 * ชิ้นที่มีลาย โปร่งใส หรือเป็นกลุ่มย่อย (แขน ขา หัว ที่ต้องขยับ) จะคงไว้ตามเดิม
 */
export function bake(group: THREE.Object3D): THREE.Mesh | null {
  const solid = group.children.filter(isSolidPart)
  const merged = mergeParts(solid)
  if (!merged) return null
  group.remove(...solid)
  group.add(merged)
  return merged
}

/** bake ทั้งกลุ่มและกลุ่มย่อยทุกชั้น (กลุ่มย่อยยังขยับแยกกันได้) */
export function bakeDeep(root: THREE.Object3D): void {
  for (const child of [...root.children]) if ((child as THREE.Group).isGroup) bakeDeep(child)
  bake(root)
}

/** คืนหน่วยความจำของ geometry ที่ bake แล้วใต้ root (วัสดุใช้ร่วมกัน ไม่ต้องคืน) */
export function disposeBaked(root: THREE.Object3D): void {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (mesh.isMesh && mesh.userData.baked) mesh.geometry.dispose()
  })
}

/** นับสามเหลี่ยมใต้ root (ใช้ตรวจงบมือถือ) */
export function triangleCount(root: THREE.Object3D): number {
  let n = 0
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    const g = mesh.geometry
    n += (g.index ? g.index.count : g.attributes.position.count) / 3
  })
  return n
}
