// ทะเบียนโมดูลชิ้นงานที่สร้างใน starter/src/art/ — กุญแจคือ "หมวด" ตาม docs/ASSETS.md
// หมวดที่ยังไม่มีในนี้ registry จะคืนกล่องชั่วคราวและจดไว้ในรายการที่ขาด
import type * as THREE from 'three'
import * as animals from './animals'
import * as buildings from './buildings'
import * as characters from './characters'
import * as flowers from './flowers'
import { harvest, seeds } from './items'
import * as nature from './nature'
import * as rooms from './rooms'
import * as tools from './tools'

export interface ArtModule {
  names: Record<string, string>
  options?: (id: string) => Record<string, unknown[]>
  make: (id: string, options?: Record<string, string | number | boolean>) => THREE.Group
  dispose?: (root: THREE.Object3D) => void
  animate?: (root: THREE.Object3D, clip: string, t: number) => void
}

export const artModules: Record<string, ArtModule> = {
  animals,
  buildings,
  characters,
  flowers,
  gear: tools.gear,
  harvest,
  nature,
  rooms,
  seeds,
  tools,
}
