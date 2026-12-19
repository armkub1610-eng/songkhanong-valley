// หน้าตรวจลานไร่ — เปิดด้วย ?review=farm&fill=start|full|mixed&view=top|player
// วางฉากสวนกลางจริง (รวมผืนดินของไร่) แล้วเติมสถานะช่องตามแบบทดสอบ เพื่อถ่ายภาพมุมสูงและวัดงบ
//   start = วันแรก: รกทั้งลาน มีเศษซาก ผืน 6×6 ข้างบ้านถางแล้ว
//   full  = ปลูกเต็มทุกช่อง รดแล้ว สุกทั้งหมด พืช 6 ชนิด (กรณีหนักสุดของงบ)
//   mixed = ไถบางส่วน หลายระยะโต มีเหี่ยว
import * as THREE from 'three'
import * as assets from '../../assets/registry'
import { VISUAL } from '../../data/visual'
import { createEngine } from '../../engine/renderer'
import { buildScenery } from '../../render/scenery'
import { createSky } from '../../render/sky'
import { createFieldView, type CropStage, type Debris, type FieldCell } from '../farm/field'
import { cellCenter, cellColumn, cellRow, FARM, FARM_BOUNDS, FARM_CELL_COUNT, isStarterCell, isTillable, plotOf, TILLABLE_COUNT } from '../farm/layout'

declare global {
  interface Window {
    __farm?: { ready: boolean; field: ReturnType<ReturnType<typeof createFieldView>['stats']>; scene: { calls: number; triangles: number }; tillable: number }
  }
}

const hash = (n: number) => ((Math.imul(n + 1, 2654435761) >>> 0) % 10000) / 10000
const FULL_CROPS = ['chili', 'tomato', 'corn', 'eggplant', 'cabbage', 'sunflower']
const STAGES: CropStage[] = ['seedling', 'young', 'growing', 'ripe', 'regrowth', 'spent']

function cellFor(fill: string, index: number): FieldCell {
  const column = cellColumn(index)
  const row = cellRow(index)
  const h = hash(index * 3 + 1)
  if (fill === 'full') return { ground: 'wet', crop: { id: FULL_CROPS[(Math.floor(column / 3) + Math.floor(row / 4)) % FULL_CROPS.length], stage: 'ripe' } }
  if (fill === 'mixed') {
    const plot = plotOf(column, row)
    if (plot === 'NE') return { ground: h < 0.5 ? 'wet' : 'tilled', crop: h < 0.85 ? { id: FULL_CROPS[row % FULL_CROPS.length], stage: STAGES[(column + row) % STAGES.length] } : null }
    if (plot === 'NW') return h < 0.6 ? { ground: 'tilled' } : { ground: 'clear' }
  }
  if (isStarterCell(column, row)) return { ground: 'clear' }
  const debris: Debris | null = h < 0.45 ? 'weed' : h < 0.55 ? 'stone' : h < 0.63 ? 'twig' : h < 0.66 ? 'stump' : h < 0.68 ? 'rock' : null
  return { ground: 'wild', debris }
}

export function startFarmReview(): void {
  const q = new URLSearchParams(location.search)
  const fill = q.get('fill') ?? 'start'
  const viewMode = q.get('view') ?? 'top'
  const hour = Number(q.get('time') ?? 10)

  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
  const engine = createEngine(canvas)
  const { scene, camera, renderer } = engine
  const sky = createSky(scene)
  const root = new THREE.Group()
  scene.add(root)
  const scenery = buildScenery('legacy-garden', root)

  const field = createFieldView()
  scene.add(field.root)
  for (let index = 0; index < FARM_CELL_COUNT; index++) if (isTillable(cellColumn(index), cellRow(index))) field.set(index, cellFor(fill, index))

  const starter = cellCenter(FARM.starter.column + 3, FARM.starter.row + 3)
  const focus = { x: Number(q.get('fx') ?? starter.x), z: Number(q.get('fz') ?? starter.z) }
  field.update(focus)

  const player = assets.make('characters', 'playera')
  player.position.set(focus.x, 0, focus.z)
  player.rotation.y = Math.PI
  scene.add(player)

  const center = new THREE.Vector3((FARM_BOUNDS.minX + FARM_BOUNDS.maxX) / 2, 0, (FARM_BOUNDS.minZ + FARM_BOUNDS.maxZ) / 2)
  const place = () => {
    if (viewMode === 'player') {
      // กล้องเกม: หลังผู้เล่น มุมเงย atan(pitchSlope) ระยะซูมปกติ
      const pitch = Math.atan(VISUAL.camera.pitchSlope)
      const target = new THREE.Vector3(focus.x, 1.97, focus.z)
      camera.position.copy(target).add(new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch)).multiplyScalar(VISUAL.camera.zoom))
      camera.lookAt(target)
    } else {
      // มุมสูง: ให้เห็นทั้งลาน 36×28 ในจอ
      const halfV = Math.tan(THREE.MathUtils.degToRad(VISUAL.camera.fov / 2))
      const aspect = engine.width / engine.height
      const distance = Math.max(34 / (2 * halfV), 42 / (2 * halfV * aspect)) * 1.02
      camera.position.set(center.x, distance * 0.93, center.z + distance * 0.37)
      camera.lookAt(center)
    }
    camera.updateMatrixWorld()
  }

  document.querySelector<HTMLElement>('#hud')?.setAttribute('hidden', '')
  const boot = document.querySelector<HTMLElement>('#boot')
  if (boot) boot.hidden = true
  const banner = document.createElement('div')
  banner.className = 'world-label'
  banner.style.transform = 'translate(8px, 8px)'
  document.querySelector<HTMLElement>('#labels')!.append(banner)

  const fog = scene.fog as THREE.Fog | null
  if (fog && viewMode !== 'player') fog.far = 400 // มุมสูงอยู่ไกลกว่าระยะหมอกของเกม

  let frames = 0
  const frame = (ms: number) => {
    place()
    scenery.update(ms / 1000, 0)
    sky.update(hour, camera.position)
    sky.sun.position.set(center.x - 12, 14, center.z + 9)
    sky.sun.target.position.copy(center)
    sky.sun.target.updateMatrixWorld()
    renderer.render(scene, camera)
    if (++frames === 3) {
      const s = field.stats()
      banner.textContent = `ลานไร่ · ${fill} · ไร่: ${s.drawCalls} draw / ${s.triangles.toLocaleString()} สามเหลี่ยม (งบ 25 / 40,000) · ทั้งฉาก: ${renderer.info.render.calls} draw / ${renderer.info.render.triangles.toLocaleString()}`
      window.__farm = { ready: true, field: s, scene: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }, tillable: TILLABLE_COUNT }
      document.documentElement.dataset.ready = '1'
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
