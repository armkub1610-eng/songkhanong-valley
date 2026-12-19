import * as THREE from 'three'
import * as assets from '../assets/registry'
import { VISUAL } from '../data/visual'
import { plotVisualKey, soilKind, visualStage, type PlotState } from '../sim/plot'
import { contactShadow } from './legacy/kit'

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

let soilMap: THREE.Texture | null = null
const P = VISUAL.plot
const tileGeo = new THREE.BoxGeometry(P.tile[0], P.tile[1], P.tile[2])

/** พื้นผิวดิน CC0 (Poly Haven Brown Mud 03) ย้อมสีตามสถานะ แห้ง/พรวน/เปียก */
function soilTexture(): THREE.Texture {
  if (!soilMap) {
    soilMap = new THREE.TextureLoader().load(new URL('./legacy/textures/soil.jpg', import.meta.url).href)
    soilMap.colorSpace = THREE.SRGBColorSpace
  }
  return soilMap
}

export function createPlotView(id: string, x: number, z: number, index: number, parent: THREE.Object3D): PlotView {
  const group = new THREE.Group()
  group.position.set(x, 0, z)
  const mat = new THREE.MeshLambertMaterial({ map: soilTexture(), color: VISUAL.soil.dry })
  const tile = new THREE.Mesh(tileGeo, mat)
  tile.position.y = P.tileY
  tile.castShadow = tile.receiveShadow = true
  tile.userData.plotId = id
  group.add(tile)
  const shadow = contactShadow(P.shadow[0], P.shadow[1])
  shadow.position.y = P.shadowY
  group.add(shadow)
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
      shadow.visible = !!state.crop
      if (state.crop) {
        plant = assets.make('flowers', state.crop, { stage: visualStage(state), variant: index })
        plant.position.y = P.plantY
        group.add(plant)
      } else if (state.debris) {
        // เศษซากบนช่องที่ยังรก (ชิ้นงานหมวด nature: weed / rock / twig)
        plant = assets.make('nature', state.debris === 'stone' ? 'rock' : state.debris)
        plant.position.y = P.plantY
        group.add(plant)
      }
      return true
    },
    sway(time) {
      // ต้นพืชโยกตามเวลาแบบเหลื่อมกันแต่ละแปลง
      if (plant) plant.rotation.y = Math.sin(time * 0.9 + index * 1.7) * 0.05
    },
  }
  return view
}
