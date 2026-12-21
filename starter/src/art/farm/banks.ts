// ขอบหินริมคลองของฟาร์ม (ตามภาพ 2d/maps/E-zone-A): ก้อนหินเรียงตามขอบแผ่นดินด้านที่ติดน้ำ รวมเป็น 1 draw call
import * as THREE from 'three'

type Rect = readonly number[] // [x0, z0, x1, z1]
const TINTS = [0xb8b4ac, 0x8d8a86, 0xb0743e, 0xb8b4ac, 0xe1b885]

export function stoneBanks(land: readonly Rect[]): THREE.InstancedMesh {
  const isLand = (x: number, z: number) => land.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)
  const spots: { x: number; z: number; alongX: boolean }[] = []
  const STEP = 0.62
  for (const [x0, z0, x1, z1] of land) {
    for (let x = x0 + STEP / 2; x < x1; x += STEP) for (const [z, out] of [[z0, -1], [z1, 1]]) if (!isLand(x, z + out * 0.35)) spots.push({ x, z: z + out * 0.1, alongX: true })
    for (let z = z0 + STEP / 2; z < z1; z += STEP) for (const [x, out] of [[x0, -1], [x1, 1]]) if (!isLand(x + out * 0.35, z)) spots.push({ x: x + out * 0.1, z, alongX: false })
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.42, 0.34), new THREE.MeshLambertMaterial(), spots.length)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const up = new THREE.Vector3(0, 1, 0)
  const one = new THREE.Vector3(1, 1, 1)
  const color = new THREE.Color()
  spots.forEach((s, i) => {
    // สูงไม่เท่ากันเล็กน้อย แต่ไม่เกินผิวดิน จึงไม่บังทางเดินและสะพาน
    m.compose(new THREE.Vector3(s.x, -0.21 - ((i * 7) % 3) * 0.015, s.z), q.setFromAxisAngle(up, s.alongX ? 0 : Math.PI / 2), one)
    mesh.setMatrixAt(i, m)
    mesh.setColorAt(i, color.setHex(TINTS[(i * 7 + (i >> 2)) % TINTS.length]))
  })
  mesh.receiveShadow = true
  mesh.name = 'farm:banks'
  return mesh
}
