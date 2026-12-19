import * as THREE from 'three'
import * as assets from '../assets/registry'
import { VISUAL } from '../data/visual'
import { plotVisualKey, soilKind, type PlotState } from '../sim/plot'
import { soilTexture } from './textures'

export const CROP_STAGES = ['seedling', 'young', 'growing', 'ripe'] as const

export interface PlotView {
  id: string
  group: THREE.Group
  position: THREE.Vector3
  /** สร้างใหม่เฉพาะเมื่อ ชนิด/ระยะ/ความชื้น/สถานะพรวน เปลี่ยน — คืน true ถ้าสร้างใหม่ */
  sync(state: PlotState): boolean
  rebuilds: number
  sway(time: number): void
}

let sharedSoil: THREE.Texture | null = null
const soilGeo = new THREE.BoxGeometry(0.96, 0.14, 0.96)

export function createPlotView(id: string, x: number, z: number, index: number, parent: THREE.Object3D): PlotView {
  sharedSoil ??= soilTexture()
  const group = new THREE.Group()
  group.position.set(x, 0, z)
  const mat = new THREE.MeshLambertMaterial({ map: sharedSoil, color: VISUAL.soil.dry })
  const soil = new THREE.Mesh(soilGeo, mat)
  soil.position.y = 0.045
  soil.receiveShadow = true
  soil.userData.plotId = id
  group.add(soil)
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
      mat.color.setHex(VISUAL.soil[soilKind(state)])
      if (plant) {
        assets.dispose(plant)
        plant = null
      }
      if (state.crop) {
        const stage = CROP_STAGES[Math.min(CROP_STAGES.length - 1, Math.max(0, state.stage))]
        plant = assets.make('flowers', state.crop, { stage })
        plant.position.y = 0.11
        group.add(plant)
      }
      return true
    },
    sway(time) {
      // ต้นพืชโยกตามเวลาแบบเหลื่อมกันแต่ละแปลง
      if (plant) plant.rotation.y = Math.sin(time * 0.9 + index * 1.7) * 0.12
    },
  }
  return view
}
