// เงาสัมผัส — ย้ายจากเกมต้นฉบับ (readable/game.mjs 23854) ตาม Handoff.pdf หน้า 2
// แผ่นโปร่งใสวางราบบนพื้น ลาย radial gradient 64×64 สีน้ำตาลเข้ม ปิด depthWrite
// ใช้ใต้ตัวละคร แปลงผัก บ้าน เพื่อให้ของ "ติดพื้น" แม้ปิดเงาจริงในคุณภาพระดับต่ำ
import * as THREE from 'three'

const SIZE = 64
let sharedMaterial: THREE.MeshBasicMaterial | null = null

function material(): THREE.MeshBasicMaterial {
  if (sharedMaterial) return sharedMaterial
  if (typeof document === 'undefined') {
    // ไม่มี canvas (รัน unit test ใน node): ใช้แผ่นสีเรียบแทนลายไล่ระดับ
    sharedMaterial = new THREE.MeshBasicMaterial({ color: 0x2a1306, transparent: true, opacity: 0.3, depthWrite: false })
    return sharedMaterial
  }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2)
  gradient.addColorStop(0, '#2a1306a8')
  gradient.addColorStop(1, '#27150300')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, SIZE, SIZE)
  sharedMaterial = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false })
  return sharedMaterial
}

const geometryBySize = new Map<string, THREE.PlaneGeometry>()

/** แผ่นเงาขนาด width × depth เมตร (วางที่ y ≈ 0.001–0.135 เหนือพื้นของสิ่งนั้น) */
export function contactShadow(width: number, depth: number): THREE.Mesh {
  const key = `${width}x${depth}`
  let geometry = geometryBySize.get(key)
  if (!geometry) {
    geometry = new THREE.PlaneGeometry(width, depth)
    geometryBySize.set(key, geometry)
  }
  const mesh = new THREE.Mesh(geometry, material())
  mesh.rotation.x = -Math.PI / 2
  mesh.userData.contactShadow = true
  return mesh
}
