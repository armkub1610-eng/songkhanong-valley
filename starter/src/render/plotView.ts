// แปลงผักหนึ่งแปลง — รูปแบบเดียวกับเกมต้นฉบับ (readable/game.mjs 34449–34517, 36644)
// แผ่นดินลายภาพถ่ายย้อมสีตามสถานะ + เงาสัมผัส + ต้นพืชจาก registry สร้างใหม่เฉพาะเมื่อสถานะเปลี่ยน
import * as THREE from 'three'
import * as assets from '../assets/registry'
import { contactShadow } from '../art/contactShadow'
import { SOIL_TINT, soilTexture } from '../art/textures'
import { plotVisualKey, soilKind, type PlotState } from '../sim/plot'

export const CROP_STAGES = ['seedling', 'young', 'growing', 'ripe'] as const

/** ขนาดแปลงของเกมต้นฉบับ */
const TILE = { width: 1.44, height: 0.16, depth: 1.42, y: 0.04, plantY: 0.12, shadow: [1.62, 1.4] as const, shadowY: 0.135 }
/** การโยกของต้นพืชตามลม (เรเดียน, รอบต่อวินาที) */
const SWAY = { roll: 0.036, rollSpeed: 2, rollPhase: 0.7, pitch: 0.028, pitchSpeed: 2.7 }

export interface PlotView {
  id: string
  group: THREE.Group
  position: THREE.Vector3
  /** สร้างใหม่เฉพาะเมื่อ ชนิด/ระยะ/ความชื้น/สถานะพรวน เปลี่ยน — คืน true ถ้าสร้างใหม่ */
  sync(state: PlotState): boolean
  rebuilds: number
  sway(time: number): void
}

const tileGeometry = new THREE.BoxGeometry(TILE.width, TILE.height, TILE.depth)

export function createPlotView(id: string, x: number, z: number, index: number, parent: THREE.Object3D): PlotView {
  const group = new THREE.Group()
  group.position.set(x, 0, z)
  const material = new THREE.MeshLambertMaterial({ map: soilTexture(), color: SOIL_TINT.dry })
  const tile = new THREE.Mesh(tileGeometry, material)
  tile.position.y = TILE.y
  tile.castShadow = tile.receiveShadow = true
  tile.userData.plotId = id
  group.add(tile)
  const shadow = contactShadow(TILE.shadow[0], TILE.shadow[1])
  shadow.position.y = TILE.shadowY
  group.add(shadow)
  const plantHolder = new THREE.Group()
  plantHolder.position.y = TILE.plantY
  group.add(plantHolder)
  parent.add(group)

  let key = ''
  let plant: THREE.Object3D | null = null

  const view: PlotView = {
    id,
    group,
    position: group.position,
    rebuilds: 0,
    sync(state) {
      const k = plotVisualKey(state)
      if (k === key) return false
      key = k
      view.rebuilds++
      material.color.setHex(SOIL_TINT[soilKind(state)])
      if (plant) {
        assets.dispose(plant)
        plant = null
      }
      if (state.crop) {
        const stage = CROP_STAGES[Math.min(CROP_STAGES.length - 1, Math.max(0, state.stage))]
        plant = assets.make('flowers', state.crop, { stage, seed: index })
        plantHolder.add(plant)
      }
      return true
    },
    sway(time) {
      plantHolder.rotation.z = Math.sin(time * SWAY.rollSpeed + index * SWAY.rollPhase) * SWAY.roll
      plantHolder.rotation.x = SWAY.pitch * Math.cos(time * SWAY.pitchSpeed + index)
    },
  }
  return view
}
