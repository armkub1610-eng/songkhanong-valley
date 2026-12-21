// ทะเบียนฉากโซนจริงของฝั่งงานภาพ (A–E ตาม docs/CAST_AND_TOWN.md หัวข้อ 2) — ฝั่งระบบเกมเรียกผ่าน assets.zones
// แต่ละโซนมี: ผัง (อาคาร ประตู น้ำ collider ทางออก จุดยืน) + ตัวสร้างฉาก 3D ที่คืน update/waterLevel/dispose แบบเดียวกับ render/scenery.ts
import type * as THREE from 'three'
import * as town from './town/layout'
import { buildTownScenery } from './town/scene'
import { HILLS } from './wild/hills'
import { MUDFLAT } from './wild/mudflat'
import { RANCH } from './wild/ranch'

export interface ZoneScenery {
  update(time: number, tide: number): void
  waterTime(): number
  waterLevel(): number
  dispose(): void
  triangles(): number
  /** ชิ้นแยกที่ฝั่งระบบขยับเอง เช่น 'hotspring-gate' (rotation.y: 0 = ปิด, userData.open = เปิด) */
  parts?: Record<string, THREE.Object3D>
}

export interface ZoneScene {
  /** id โซนตาม data/town.ts (ZONES[key].id) */
  id: string
  name: string
  size: [number, number]
  spawn: [number, number]
  lots: town.Lot[]
  /** จุดหน้าประตูของอาคาร (id อาคาร → ตำแหน่ง) */
  doors: Record<string, [number, number]>
  water: town.Rect[]
  colliders: town.Box[]
  ground: town.Box
  exits: { to: string; edge: 'north' | 'south' | 'east' | 'west'; span: [number, number] }[]
  markers: { key: string; label: string; at: [number, number]; range: number }[]
  hangouts: Record<string, [number, number]>
  plaza: [number, number]
  /** บ่อน้ำอุ่นของโซน (มีเฉพาะโซน B): ตำแหน่ง ประตู จุดยืน ที่นั่งแช่ */
  hotspring?: typeof import('./wild/hills').HOTSPRING
  build(root: THREE.Group): ZoneScenery
  /** กล้องมุมเดียวกับภาพแบบ (ใช้ถ่ายภาพเทียบ) */
  conceptCamera: { at: [number, number, number]; look: [number, number, number] }
}

export const ZONE_SCENES: Record<string, ZoneScene> = {
  B: HILLS,
  C: RANCH,
  E: MUDFLAT,
  D: {
    id: town.TOWN.id,
    name: 'เมืองทรงคนอง',
    size: town.TOWN.size,
    spawn: town.TOWN.spawn.at,
    lots: town.LOTS,
    doors: Object.fromEntries(town.LOTS.map((lot) => [lot.id, town.doorOf(lot)])),
    water: town.WATER,
    colliders: town.COLLIDERS,
    ground: town.GROUND,
    exits: town.EXITS,
    markers: town.MARKERS,
    hangouts: town.HANGOUTS,
    plaza: [0, 4.2],
    build: buildTownScenery,
    conceptCamera: { at: [0, 21, 46], look: [0, 1.5, -4] },
  },
}
