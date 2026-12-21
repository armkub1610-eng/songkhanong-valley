// สัตว์ของผู้เล่นในคอกริมสวน: วางเป็นแถวในคอก ขยับเล็กน้อย ป้ายบอกชื่อและสิ่งที่ต้องทำ (ชิ้นงานขอผ่าน registry)
import * as THREE from 'three'
import * as assets from '../assets/registry'
import { PEN, SPECIES } from '../data/animals'
import { animate, skin } from './actor'
import { animalNeed, isAdult, isAway, type Animal } from '../sim/animals'

export interface HerdMember {
  id: string
  /** id ของชิ้นงานในหมวด animals */
  asset: string
  obj: THREE.Object3D
  height: number
  rest: number
}

export interface Herd {
  members: HerdMember[]
  /** ให้สัตว์ในฉากตรงกับข้อมูล (เรียกเมื่อสถานะสัตว์เปลี่ยนหรือเปลี่ยนโซน) */
  sync(animals: Animal[]): void
  update(time: number, px: number, pz: number): void
  clear(): void
}

/** ตัวที่วาดในคอก: ตัวที่ต้องดูแลมาก่อน ไม่เกิน PEN.shown ตัว (ที่เหลือดูได้ในสมุดคอก) */
export function shownAnimals(animals: Animal[]): Animal[] {
  const rank = (a: Animal) => ({ sick: 0, collect: 1, feed: 2, pet: 3, none: 4 })[animalNeed(a)]
  const here = animals.filter((a) => !isAway(a))
  if (here.length <= PEN.shown) return here
  const keep = new Set([...here].sort((a, b) => rank(a) - rank(b)).slice(0, PEN.shown))
  return here.filter((a) => keep.has(a))
}

type PenLayout = { origin: readonly [number, number]; gap: readonly [number, number] }
export function penSlot(i: number, pen: PenLayout = PEN): [x: number, z: number] {
  const col = i % PEN.cols
  const row = Math.floor(i / PEN.cols)
  return [pen.origin[0] + (col + (row % 2) * 0.5) * pen.gap[0], pen.origin[1] + row * pen.gap[1]]
}

export function createHerd(parent: () => THREE.Object3D, pen: () => PenLayout | undefined = () => undefined): Herd {
  const members: HerdMember[] = []
  const remove = (m: HerdMember) => {
    m.obj.removeFromParent()
    assets.dispose(m.obj)
  }
  return {
    members,
    sync(animals) {
      const list = shownAnimals(animals)
      const assetOf = (a: Animal) => SPECIES[a.kind].asset[isAdult(a) ? 'adult' : 'baby']
      for (let i = members.length - 1; i >= 0; i--) {
        const a = list.find((x) => x.id === members[i].id)
        if (a && assetOf(a) === members[i].asset) continue
        remove(members[i])
        members.splice(i, 1)
      }
      list.forEach((a, i) => {
        let m = members.find((x) => x.id === a.id)
        if (!m) {
          const obj = assets.make('animals', assetOf(a))
          skin(obj, assetOf(a))
          parent().add(obj)
          m = { id: a.id, asset: assetOf(a), obj, height: assets.sizeOf(obj).height, rest: ((Number(a.id.slice(1)) * 2.4) % 6.28) - 3.14 }
          obj.rotation.y = m.rest
          members.push(m)
        }
        const [x, z] = penSlot(i, pen())
        m.obj.position.set(x, 0, z)
      })
    },
    update(time, px, pz) {
      members.forEach((m, i) => {
        const o = m.obj
        const near = Math.hypot(px - o.position.x, pz - o.position.z) < PEN.notice
        const want = near ? Math.atan2(px - o.position.x, pz - o.position.z) : m.rest + Math.sin(time * 0.35 + i * 2.1) * 0.6
        const d = want - o.rotation.y
        o.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * 0.06
        o.position.y = 0
        animate(o, 'idle', time + i * 1.3)
      })
    },
    clear() {
      for (const m of members) remove(m)
      members.length = 0
    },
  }
}
