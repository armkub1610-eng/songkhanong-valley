// ทะเบียนโมดูลชิ้นงานที่สร้างใน starter/src/art/ — กุญแจคือ "หมวด" ตาม docs/ASSETS.md
// หมวดที่ยังไม่มีในนี้ registry จะคืนกล่องชั่วคราวและจดไว้ในรายการที่ขาด
import type * as THREE from 'three'
import * as animals from './animals'
import * as buildings from './buildings'
import * as characters from './characters'
import { farm, fish } from './creatures'
import * as flowers from './flowers'
import { harvest, seeds } from './items'
import * as nature from './nature'
import * as rooms from './rooms'
import * as things from './things'
import * as tools from './tools'
import { flowersExtra, natureExtra } from './trees'
import { festivals, mines } from './venues'

export interface ArtModule {
  names: Record<string, string>
  options?: (id: string) => Record<string, unknown[]>
  make: (id: string, options?: Record<string, string | number | boolean>) => THREE.Group
  dispose?: (root: THREE.Object3D) => void
  animate?: (root: THREE.Object3D, clip: string, t: number) => void
}

/** หมวด gear = เบ็ดตกปลา (ชุดเครื่องมือ มีระดับ) + ของใช้เลี้ยงสัตว์ (things) */
const gear: ArtModule = {
  names: { ...things.gearExtra.names, ...tools.gear.names },
  options: (id) => (id in tools.gear.names ? tools.gear.options(id) : {}),
  make: (id, o) => (id in tools.gear.names ? tools.gear.make(id, o) : things.gearExtra.make(id, o)),
  dispose: (root) => (root.name.startsWith('tools/') ? tools.gear.dispose(root) : things.gearExtra.dispose(root)),
}

/** รวมโมดูลเดิมกับชิ้นเพิ่มจาก trees.ts (ต้นไม้ตามฤดู ดอกไม้ที่เหลือ) โดยชิ้นเดิมชนะถ้า id ซ้ำ */
function withExtra(base: ArtModule, extra: typeof natureExtra): ArtModule {
  const mine = (id: string) => !(id in base.names) && extra.has(id)
  return {
    ...base,
    names: { ...extra.names, ...base.names },
    options: (id) => (mine(id) ? extra.options(id) : (base.options?.(id) ?? {})),
    make: (id, o) => (mine(id) ? extra.make(id, o) : base.make(id, o)),
    dispose: (root) => (root.userData.merged ? extra.dispose(root) : base.dispose?.(root)),
  }
}

/** หมวด animals = ภูตสวน (animals.ts) + สัตว์เลี้ยง/ปลาในบ่อ/เต่าแบบจิบิ (creatures.ts) */
const allAnimals: ArtModule = {
  names: { ...farm.names, ...animals.names },
  options: (id) => farm.options(id),
  make: (id, o) => (id in animals.names ? animals.make(id) : farm.make(id, o)),
  animate: (root, clip, t) => (root.userData.creature ? farm.animate(root, clip, t) : animals.animate(root, clip, t)),
  dispose: (root) => (root.userData.creature ? farm.dispose(root) : animals.dispose(root)),
}

export const artModules: Record<string, ArtModule> = {
  animals: allAnimals,
  buildings,
  characters,
  flowers: withExtra(flowers, flowersExtra),
  cookware: things.cookware,
  festivals,
  fish,
  food: things.food,
  forage: things.forage,
  furniture: things.furniture,
  gear,
  harvest,
  mines,
  nature: withExtra(nature, natureExtra),
  ore: things.ore,
  products: things.products,
  rooms,
  seeds,
  supplies: things.supplies,
  tools,
}
