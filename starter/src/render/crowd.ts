// ชาวบ้านที่ยืนอยู่ในฉากตามตารางประจำวัน: เพิ่ม/ลบตัวละครเมื่อรายชื่อเปลี่ยน (ชิ้นงานขอผ่าน registry)
import * as THREE from 'three'
import * as assets from '../assets/registry'
import { TRAVEL } from '../data/controls'
import { animate, skin } from './actor'

export interface CrowdMember {
  id: string
  name: string
  obj: THREE.Object3D
  height: number
  /** ทิศที่ยืนหันเมื่อไม่มีผู้เล่นใกล้ (เรเดียน) */
  rest: number
}

export interface Crowd {
  members: CrowdMember[]
  /** ปรับรายชื่อและตำแหน่งให้ตรงกับ list — คืน id ที่เพิ่มเข้า/ออกไป */
  sync(list: { id: string; name: string; x: number; z: number; /** มุมหันตอนว่าง (ในร้านหันหน้าออกหาลูกค้า) */ rest?: number }[]): { added: CrowdMember[]; removed: string[] }
  /** หันหน้าหาผู้เล่นและเล่นท่ายืน */
  update(time: number, px: number, pz: number): void
  clear(): string[]
}

export function createCrowd(parent: () => THREE.Object3D): Crowd {
  const members: CrowdMember[] = []
  const remove = (m: CrowdMember) => {
    m.obj.removeFromParent()
    assets.dispose(m.obj)
  }
  return {
    members,
    sync(list) {
      const want = new Map(list.map((l) => [l.id, l]))
      const removed: string[] = []
      for (let i = members.length - 1; i >= 0; i--) {
        if (want.has(members[i].id)) continue
        removed.push(members[i].id)
        remove(members[i])
        members.splice(i, 1)
      }
      const added: CrowdMember[] = []
      for (const l of list) {
        let m = members.find((x) => x.id === l.id)
        if (!m) {
          const obj = assets.make('characters', l.id)
          obj.userData.baseY = 0
          skin(obj, l.id)
          parent().add(obj)
          const rest = l.rest ?? ([...l.id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 628) / 100
          obj.rotation.y = rest
          m = { id: l.id, name: l.name, obj, height: assets.sizeOf(obj).height, rest }
          members.push(m)
          added.push(m)
        }
        m.obj.position.set(l.x, 0, l.z)
      }
      return { added, removed }
    },
    update(time, px, pz) {
      for (let i = 0; i < members.length; i++) {
        const o = members[i].obj
        // คนที่อยู่ไกลเกินระยะมองไม่วาด (ลด draw call ในลานเมือง)
        o.visible = Math.hypot(px - o.position.x, pz - o.position.z) < TRAVEL.crowdVisible
        if (!o.visible) continue
        o.position.y = 0
        // หันหาผู้เล่นเมื่ออยู่ใกล้ ไม่งั้นหันทิศประจำของตัวเอง
        const near = Math.hypot(px - o.position.x, pz - o.position.z) < TRAVEL.crowdNotice
        const want = near ? Math.atan2(px - o.position.x, pz - o.position.z) : members[i].rest
        const d = want - o.rotation.y
        o.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * 0.12
        animate(o, 'idle', time + i * 1.7)
      }
    },
    clear() {
      const ids = members.map((m) => m.id)
      for (const m of members) remove(m)
      members.length = 0
      return ids
    },
  }
}
