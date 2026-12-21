// ฉากตรวจ "หน้าตาใหม่" ของฟาร์ม (docs/tasks/look-v3-farm-slice.md) — ?review=look&scene=start|planted|house
// กล้องล็อกมุมเฉียงจากบนตาม ART_DIRECTION_V2 ข้อ 1 (ก้ม 55° หัน 45° FOV 32) ตัวละคร/สัตว์/พืช/เศษซากเป็นแผ่นภาพจาก sprite sheet
//   fx, fz = จุดที่กล้องมอง · zoom = ระยะกล้อง · yaw = มุมหัน (องศา) · time = ชั่วโมงในเกม · t = เวลาคงที่ของท่า
import * as THREE from 'three'
import * as assets from '../../assets/registry'
import { createEngine } from '../../engine/renderer'
import { buildScenery } from '../../render/scenery'
import { createSky } from '../../render/sky'
import { contactShadow } from '../contactShadow'
import { createFieldView, type CropStage, type Debris, type FieldCell } from '../farm/field'
import { cellCenter, cellColumn, cellRow, FARM, FARM_CELL_COUNT, isStarterCell, isTillable } from '../farm/layout'
import { paintedGrass, plankTexture } from '../paint'
import { createBillboard, directionRow, type Billboard } from '../sprites'
import { FIELD_CROPS } from '../sprites/sets'

const hash = (n: number) => ((Math.imul(n + 1, 2654435761) >>> 0) % 10000) / 10000
const STAGES: CropStage[] = ['seedling', 'young', 'growing', 'ripe', 'ripe', 'growing']

function cellFor(scene: string, index: number): FieldCell {
  const column = cellColumn(index)
  const row = cellRow(index)
  const h = hash(index * 3 + 1)
  const dc = column - FARM.starter.column
  const dr = row - FARM.starter.row
  if (scene === 'planted' && dc >= -2 && dc < 10 && dr >= -1 && dr < 8) {
    // ผืนที่ถางแล้ว: แถวพืช 4 ชนิดไล่ระยะโต รดน้ำแล้วครึ่งหนึ่ง เว้นทางเดิน
    if (dc % 5 === 4 || dr === 3) return { ground: 'clear' }
    const crop = FIELD_CROPS[Math.floor((dc + 2) / 5 + (dr > 3 ? 2 : 0)) % FIELD_CROPS.length]
    const stage = STAGES[(dr + Math.floor((dc + 2) / 5) * 2) % STAGES.length]
    if (dr === 7 && dc > 5) return { ground: 'tilled' }
    return { ground: (dc + dr) % 3 ? 'wet' : 'tilled', crop: { id: crop, stage } }
  }
  if (isStarterCell(column, row)) return { ground: 'clear' }
  const debris: Debris | null = h < 0.4 ? 'weed' : h < 0.52 ? 'stone' : h < 0.6 ? 'twig' : h < 0.65 ? 'stump' : h < 0.69 ? 'rock' : null
  return { ground: 'wild', debris }
}

export function startLookReview(): void {
  const q = new URLSearchParams(location.search)
  const mode = q.get('scene') ?? 'start'
  const hour = Number(q.get('time') ?? (mode === 'start' ? 7.5 : 10))
  const fixed = q.has('t') ? Number(q.get('t')) : null

  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
  const engine = createEngine(canvas)
  const { scene, camera, renderer } = engine
  const sky = createSky(scene)
  const root = new THREE.Group()
  scene.add(root)

  const actors: { board: Billboard; x: number; z: number; face: [number, number]; clip: string }[] = []
  const actor = (id: string, x: number, z: number, face: [number, number], clip = 'idle') => {
    const board = createBillboard(id)
    if (!board) return
    board.object.position.set(x, 0, z)
    scene.add(board.object)
    const shadow = contactShadow(board.meta.span * 0.34, board.meta.span * 0.2)
    shadow.position.set(x, 0.03, z)
    scene.add(shadow)
    actors.push({ board, x, z, face, clip })
  }

  let update = (_t: number) => {}
  const starter = cellCenter(FARM.starter.column + 3, FARM.starter.row + 3)
  const focus = new THREE.Vector3(Number(q.get('fx') ?? starter.x), 0, Number(q.get('fz') ?? starter.z))
  let zoom = Number(q.get('zoom') ?? 30)

  if (mode === 'title') {
    // ฉากหลังหน้าเริ่มเกม (ART_DIRECTION_V2 ข้อ 5.1): ทุ่งหญ้าลาย ดอกไม้ประปราย ผู้เล่นนอนพักใต้ป้าย หมากับม้าเดินเล่นมุมจอ
    const grass = paintedGrass()
    grass.repeat.set(30, 30)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshLambertMaterial({ map: grass }))
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    root.add(ground)
    const kinds = ['marigold', 'zinnia', 'jasmine']
    for (let i = 0; i < 46; i++) {
      const flower = assets.make('flowers', kinds[i % 3], { stage: 'ripe', seed: i })
      const a = hash(i * 5) * Math.PI * 2
      const d = 3.5 + hash(i * 9 + 2) * 11
      flower.position.set(Math.cos(a) * d * 1.6, 0, Math.sin(a) * d)
      flower.scale.multiplyScalar(0.7 + hash(i) * 0.5)
      root.add(flower)
    }
    scene.fog = null
    focus.set(0, 0, 0)
    zoom = Number(q.get('zoom') ?? 21)
    actor('playerb', 0, 2.4, [1, 0], 'rest')
    actor('dog', -7.5, 4.2, [1, 0.25], 'walk')
    actor('horse', 8.2, -2.2, [-1, 0.3], 'walk')
    actor('hen', 5.5, 5, [-1, 0.2], 'eat')
  } else if (mode === 'house') {
    // ในบ้าน: ห้องตัดผนังหน้า พื้นและผนังลายไม้กระดาน
    const room = assets.make('rooms', q.get('room') ?? 'grandpa')
    root.add(room)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshLambertMaterial({ map: plankTexture('#d9a362') }))
    ;(floor.material as THREE.MeshLambertMaterial).map!.repeat.set(5, 4)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = 0.012
    floor.receiveShadow = true
    root.add(floor)
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.5), new THREE.MeshLambertMaterial({ map: plankTexture('#e8c48e') }))
    ;(wall.material as THREE.MeshLambertMaterial).map!.repeat.set(5, 1)
    wall.position.set(0, 0.75, -3.99)
    root.add(wall)
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.5), wall.material)
      side.rotation.y = (-s * Math.PI) / 2
      side.position.set(s * 4.99, 0.75, 0)
      root.add(side)
    }
    scene.background = new THREE.Color(0x2b2030)
    scene.fog = null
    focus.set(Number(q.get('fx') ?? 0), 0.6, Number(q.get('fz') ?? -0.3))
    zoom = Number(q.get('zoom') ?? 19)
    actor('playerb', 0.6, 1.2, [-0.4, 1])
    actor('dog', -1.2, 1.9, [1, 0.3], 'sleep')
  } else {
    const scenery = buildScenery('legacy-garden', root)
    const field = createFieldView()
    scene.add(field.root)
    for (let index = 0; index < FARM_CELL_COUNT; index++) if (isTillable(cellColumn(index), cellRow(index))) field.set(index, cellFor(mode, index))
    field.update({ x: focus.x, z: focus.z })
    update = (t) => scenery.update(t, 0)
    const fog = scene.fog as THREE.Fog | null
    if (fog) fog.far = 400
    const p = cellCenter(FARM.starter.column + 4, FARM.starter.row + 3)
    actor('playerb', p.x, p.z, mode === 'planted' ? [1, 0.2] : [0.3, 1], mode === 'planted' ? 'can' : 'idle')
    actor('dog', p.x - 1.6, p.z + 1.1, [1, 0.4], 'walk')
    actor('hen', p.x + 2.6, p.z + 1.7, [-1, 0.5], 'eat')
    actor('hen', p.x + 3.5, p.z + 0.6, [0.2, 1], 'idle')
    actor('kheng', p.x + 1.8, p.z - 2.2, [-0.6, 1], 'idle')
  }

  // กล้องล็อก: ก้ม 55° จากแนวนอน หัน 45° มุมมองแคบเกือบเป็นภาพแบน
  const yaw = THREE.MathUtils.degToRad(Number(q.get('yaw') ?? (mode === 'house' || mode === 'title' ? 0 : 45)))
  const pitch = THREE.MathUtils.degToRad(Number(q.get('pitch') ?? 55))
  camera.fov = 32
  camera.updateProjectionMatrix()
  camera.position.set(focus.x + Math.sin(yaw) * Math.cos(pitch) * zoom, focus.y + Math.sin(pitch) * zoom, focus.z + Math.cos(yaw) * Math.cos(pitch) * zoom)
  camera.lookAt(focus)
  camera.updateMatrixWorld()

  document.querySelector<HTMLElement>('#hud')?.setAttribute('hidden', '')
  const boot = document.querySelector<HTMLElement>('#boot')
  if (boot) boot.hidden = true

  let frames = 0
  const frame = (ms: number) => {
    const t = fixed ?? ms / 1000
    update(t)
    for (const a of actors) a.board.set(a.clip, directionRow(a.face[0], a.face[1], camera.position.x - a.x, camera.position.z - a.z), a.clip === 'can' ? 0.25 : t)
    sky.update(hour, camera.position)
    sky.sun.position.set(focus.x - 12, 16, focus.z + 6)
    sky.sun.target.position.copy(focus)
    sky.sun.target.updateMatrixWorld()
    renderer.render(scene, camera)
    if (++frames === 5) document.documentElement.dataset.ready = '1'
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
