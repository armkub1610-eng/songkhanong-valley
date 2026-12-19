// ใบไม้ — ย้ายจากเกมต้นฉบับ (readable/game.mjs 23777) ตาม Handoff.pdf หน้า 2
// แผ่นใบแบ่งตามยาว 10 ช่วง แต่ละแถวมี 3 จุด (ขอบซ้าย เส้นกลาง ขอบขวา) ยกเส้นกลางใบให้เป็นสัน
// ไล่สีจากโคน (เข้ม) ไปปลาย (สว่าง) เส้นกลางสว่างกว่า ขอบซ้ายเข้มกว่า → ใบดูอวบมีมิติโดยไม่ใช้ลาย
import * as THREE from 'three'

const SEGMENTS = 10

/**
 * @param halfWidth ครึ่งความกว้างใบช่วงกว้างสุด
 * @param length    ระยะที่ใบยื่นออก (แกน +Z)
 * @param rise      ความสูงที่ปลายใบจะขึ้นถ้าไม่ย้อย
 * @param droop     แรงย้อยของปลายใบ (ยิ่งมากปลายยิ่งตก)
 * @param color     สีใบ
 * @param segments  จำนวนช่วงตามยาว (ต้นฉบับ 10; พืชในไร่แบบ instancing ใช้ 2 = 8 สามเหลี่ยมต่อใบ)
 */
export function leafGeometry(
  halfWidth: number,
  length: number,
  rise: number,
  droop: number,
  color: THREE.ColorRepresentation,
  segments = SEGMENTS,
): THREE.BufferGeometry {
  const positions: number[] = []
  const uvs: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const tint = new THREE.Color()

  for (let row = 0; row <= segments; row++) {
    const t = row / segments
    const width = halfWidth * Math.pow(Math.sin(Math.PI * t), 0.72)
    const z = t * length
    const y = t * rise - t * t * droop
    for (let side = -1; side <= 1; side++) {
      positions.push(width * side, y + (side === 0 ? width * 0.28 : 0), z)
      uvs.push((side + 1) / 2, t)
      const shade = (0.64 + t * 0.51) * (side === 0 ? 1.28 : side < 0 ? 0.82 : 1)
      tint.set(color).multiplyScalar(shade)
      colors.push(tint.r, tint.g, tint.b)
    }
    if (row) {
      const i = row * 3
      indices.push(i - 3, i, i + 1, i - 3, i + 1, i - 2, i - 2, i + 1, i + 2, i - 2, i + 2, i - 1)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

/** วัสดุใบไม้ทั้งเกม: Lambert สองหน้า ใช้สีต่อจุด */
export const leafMaterial = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true })

/** วางใบหนึ่งใบ: หมุนรอบแกน Y ให้ใบแผ่เป็นกอ (ต้นฉบับใช้มุมทอง 2.4 เรเดียนต่อใบ) */
export function leaf(parent: THREE.Object3D, geometry: THREE.BufferGeometry, x: number, y: number, z: number, yaw: number): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, leafMaterial)
  mesh.position.set(x, y, z)
  mesh.rotation.y = yaw
  parent.add(mesh)
  return mesh
}

/** มุมบิดต่อใบของเกมต้นฉบับ (ใกล้มุมทอง ใบจึงไม่ซ้อนทับกัน) */
export const LEAF_TWIST = 2.4

/** รวมใบหลายใบ (ที่จัดท่าแล้ว) เป็น mesh เดียว เพื่อลด draw call ของกอพืช/ทางมะพร้าว */
export function mergeLeaves(leaves: THREE.Mesh[]): THREE.BufferGeometry {
  const positions: number[] = []
  const uvs: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const v = new THREE.Vector3()
  let offset = 0
  for (const mesh of leaves) {
    mesh.updateMatrix()
    const g = mesh.geometry
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix)
      positions.push(v.x, v.y, v.z)
      uvs.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i))
      colors.push(g.attributes.color.getX(i), g.attributes.color.getY(i), g.attributes.color.getZ(i))
    }
    const index = g.index!
    for (let i = 0; i < index.count; i++) indices.push(index.getX(i) + offset)
    offset += pos.count
  }
  const merged = new THREE.BufferGeometry()
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  merged.setIndex(indices)
  merged.computeVertexNormals()
  return merged
}
