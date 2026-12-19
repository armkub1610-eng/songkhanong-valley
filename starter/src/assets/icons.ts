// ไอคอนที่เรนเดอร์จากโมเดลจริงของชิ้นงาน (HARVEST_PLAN 3.0: ปุ่มต้องแสดงรูปเครื่องมือ/ของจริง ไม่ใช้สัญลักษณ์เส้น)
// วาดชิ้นงานด้วยกล้อง orthographic มุมเฉียงบนพื้นโปร่งใส แล้วเติม "เงาขอบ" สีเข้มรอบรูป ให้อ่านออกบนพื้นทุกสี
// ใช้ renderer เล็กตัวเดียวร่วมกันทุกไอคอน ผลลัพธ์เป็น data URL (PNG) ที่ผู้เรียกเก็บ cache เอง (registry.icon ทำให้แล้ว)
import * as THREE from 'three'

const ICON = {
  /** วาดใหญ่กว่าขนาดจริงกี่เท่าแล้วย่อลง (ให้ขอบเนียน) */
  supersample: 2,
  /** ความหนาเงาขอบเป็นสัดส่วนของขนาดไอคอน */
  outline: 1 / 24,
  outlineColor: '#17332b',
  /** ขอบสว่างชั้นนอกสุด ให้รูปยังมีขอบบนพื้นสีเข้ม */
  rimColor: '#fff6e0',
  /** ระยะเว้นขอบรอบชิ้นงาน */
  padding: 1.06,
  /** ทิศกล้อง: มองจากหน้าเฉียงบนเล็กน้อย */
  view: [0.25, 0.42, 1] as const,
  /** ท่าตั้งโชว์: หมุนรอบแกนตั้ง และเอียงทแยงสำหรับของมีด้าม */
  yaw: 0.7,
  handledTilt: -0.62,
}

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50)

function stage(pixels: number): { renderer: THREE.WebGLRenderer; scene: THREE.Scene } {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    renderer.setClearColor(0x000000, 0)
    scene = new THREE.Scene()
    const sun = new THREE.DirectionalLight(0xffefd1, 2)
    sun.position.set(-3, 5, 4)
    scene.add(sun, new THREE.HemisphereLight(0xfffaff, 0xffe2ba, 1.75))
  }
  renderer.setPixelRatio(1)
  renderer.setSize(pixels * ICON.supersample, pixels * ICON.supersample, false)
  return { renderer, scene: scene! }
}

export interface IconPose {
  /** ของมีด้าม (จอบ ขวาน เบ็ด): เอียงทแยงแบบไอคอนเครื่องมือ */
  handled?: boolean
  /** มุมหมุนรอบแกนตั้ง (ไม่ใส่ = 0.7) — ใช้หันด้านที่เห็นรูปทรงชัดที่สุดเข้ากล้อง */
  yaw?: number
}

/** เรนเดอร์ชิ้นงานหนึ่งชิ้นเป็นไอคอนสี่เหลี่ยมจัตุรัส คืน data URL (PNG พื้นโปร่งใส) — คืน '' ถ้าไม่มี DOM */
export function renderIcon(object: THREE.Object3D, pixels = 128, pose: IconPose = {}): string {
  if (typeof document === 'undefined') return ''
  const { renderer, scene } = stage(pixels)
  const holder = new THREE.Group()
  const parent = object.parent
  holder.add(object)
  holder.rotation.order = 'ZYX' // หมุนรอบแกนตั้งของชิ้นงานก่อน แล้วค่อยเอียงทแยงในระนาบจอ
  holder.rotation.set(0, pose.yaw ?? ICON.yaw, pose.handled ? ICON.handledTilt : 0)
  scene.add(holder)
  holder.updateMatrixWorld(true)

  const box = new THREE.Box3().setFromObject(holder)
  const center = box.getCenter(new THREE.Vector3())
  camera.position.copy(center).add(new THREE.Vector3(...ICON.view).normalize().multiplyScalar(20))
  camera.lookAt(center)
  camera.updateMatrixWorld(true)
  // ขยายให้ชิ้นงานเต็มกรอบ: วัดขอบเขตของกล่องในระนาบจอ (ไม่ใช้ทรงกลมล้อม ซึ่งหลวมมากกับของยาว)
  let extent = 0
  const corner = new THREE.Vector3()
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(camera.matrixWorldInverse)
    extent = Math.max(extent, Math.abs(corner.x), Math.abs(corner.y))
  }
  const radius = extent * ICON.padding
  camera.left = camera.bottom = -radius
  camera.right = camera.top = radius
  camera.updateProjectionMatrix()
  renderer.render(scene, camera)

  scene.remove(holder)
  holder.remove(object)
  parent?.add(object)

  // ย่อลงและเติมเงาขอบ: วาดเงารูปทรงสีเข้มเลื่อนรอบ 12 ทิศ แล้ววาดรูปจริงทับ
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = pixels
  const ctx = canvas.getContext('2d')!
  const silhouette = document.createElement('canvas')
  silhouette.width = silhouette.height = pixels
  const sctx = silhouette.getContext('2d')!
  const inset = Math.ceil(pixels * ICON.outline)
  const rim = Math.max(1, Math.round(inset * 0.6))
  const margin = inset + rim
  const size = pixels - margin * 2
  const ring = (color: string, radius: number) => {
    sctx.globalCompositeOperation = 'source-over'
    sctx.clearRect(0, 0, pixels, pixels)
    sctx.drawImage(renderer!.domElement, margin, margin, size, size)
    sctx.globalCompositeOperation = 'source-in'
    sctx.fillStyle = color
    sctx.fillRect(0, 0, pixels, pixels)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      ctx.drawImage(silhouette, Math.cos(a) * radius, Math.sin(a) * radius)
    }
  }
  ring(ICON.rimColor, margin) // ขอบสว่างชั้นนอก
  ring(ICON.outlineColor, inset) // เงาขอบเข้ม
  ctx.drawImage(renderer.domElement, margin, margin, size, size)
  return canvas.toDataURL('image/png')
}

/** คืน GPU context ของตัวเรนเดอร์ไอคอน (เรียกเมื่อสร้างไอคอนครบชุดแล้วและอยากคืนหน่วยความจำ) */
export function releaseIconRenderer(): void {
  renderer?.dispose()
  renderer?.forceContextLoss()
  renderer = null
  scene = null
}
