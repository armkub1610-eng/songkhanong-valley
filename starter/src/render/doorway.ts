// บานประตูตอนเข้า/ออกอาคาร: ใช้บานแยกชิ้นของฝั่งกราฟิกถ้ามี (object ชื่อ `door:<อาคาร>` จุดหมุนที่บานพับ,
// userData.slide = ระยะเลื่อนเป็นเมตรสำหรับบานเลื่อน) ไม่มีก็สร้างบานชั่วคราวแปะหน้าผนังเฉพาะช่วงที่ใช้
import * as THREE from 'three'
import type { DoorKind } from '../data/transition'

const LEAF = { width: 1.2, height: 2.1, reach: 5, eye: 1.1, angle: 1.45, off: 0.05 }
const COLOR: Record<DoorKind, number> = { wood: 0x9a5f34, slide: 0xc79a5b, glass: 0x9fd3dc }

export interface Doorway {
  /** 0 ปิด … 1 เปิดเข้าด้านใน */
  set(open: number): void
  /** ลูกบิดสั่น: k 0..1 = 2 จังหวะ */
  rattle(k: number): void
  dispose(): void
}

export function createDoorway(root: THREE.Object3D, name: string, x: number, z: number, dx: number, dz: number, kind: DoorKind, skip: THREE.Object3D[] = []): Doorway {
  const real = root.getObjectByName(`door:${name}`)
  if (real) {
    const slide = real.userData.slide as number | undefined
    const base = { x: real.position.x, r: real.rotation.y }
    const set = (open: number) => {
      if (slide) real.position.x = base.x + slide * open
      else real.rotation.y = base.r + LEAF.angle * open
    }
    return { set, rattle: (k) => (real.rotation.y = base.r + shake(k)), dispose: () => { real.position.x = base.x; real.rotation.y = base.r } }
  }
  // หาผนังหน้าผู้เล่นตรงแนวประตู
  const meshes: THREE.Object3D[] = []
  for (const child of root.children) if (!skip.includes(child)) child.traverse((o) => (o as THREE.Mesh).isMesh && o.visible && meshes.push(o))
  const ray = new THREE.Raycaster(new THREE.Vector3(x, LEAF.eye, z), new THREE.Vector3(dx, 0, dz), 0, LEAF.reach)
  const hit = ray.intersectObjects(meshes, false)[0]
  if (!hit) return { set() {}, rattle() {}, dispose() {} }
  const group = new THREE.Group()
  group.position.set(hit.point.x - dx * LEAF.off, 0, hit.point.z - dz * LEAF.off)
  group.rotation.y = Math.atan2(-dx, -dz)
  const geo = new THREE.PlaneGeometry(1, 1)
  const inside = new THREE.MeshBasicMaterial({ color: 0x2a1d16 })
  const wood = new THREE.MeshLambertMaterial({ color: COLOR[kind] })
  const knobMat = new THREE.MeshLambertMaterial({ color: 0xf2c14e })
  const hole = new THREE.Mesh(geo, inside)
  hole.scale.set(LEAF.width, LEAF.height, 1)
  hole.position.y = LEAF.height / 2
  const pivot = new THREE.Group()
  pivot.position.set(-LEAF.width / 2, 0, 0.02)
  const leaf = new THREE.Mesh(geo, wood)
  leaf.scale.set(LEAF.width, LEAF.height, 1)
  leaf.position.set(LEAF.width / 2, LEAF.height / 2, 0)
  const knob = new THREE.Mesh(geo, knobMat)
  knob.scale.set(0.12, 0.12, 1)
  knob.position.set(LEAF.width - 0.18, 1, 0.01)
  pivot.add(leaf, knob)
  group.add(hole, pivot)
  root.add(group)
  return {
    // ผนังชั่วคราวเป็นแผ่นทึบ จึงแสดง "เปิดเข้าด้านใน" ด้วยความกว้างที่เห็นจากด้านหน้า
    set: (open) => (pivot.scale.x = Math.max(0.04, Math.cos(open * LEAF.angle))),
    rattle: (k) => (knob.rotation.z = pivot.rotation.z = shake(k) * 0.4),
    dispose() {
      group.removeFromParent()
      geo.dispose()
      for (const m of [inside, wood, knobMat]) m.dispose()
    },
  }
}

/** สั่น 2 ครั้ง แล้วนิ่ง */
const shake = (k: number) => Math.sin(k * Math.PI * 8) * 0.12 * Math.abs(Math.sin(k * Math.PI * 2))
