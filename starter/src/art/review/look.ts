// ฉากตรวจ "หน้าตาใหม่" ของฟาร์ม (docs/tasks/look-v3-farm-slice.md) — ?review=look&scene=start|planted|house
// กล้องตาม docs/LOOK_GATE.md ข้อ 1 (ค่าอยู่ที่ LOOK_CAMERA ใน art/pixel.ts) ตัวละคร/สัตว์/พืช/เศษซากเป็นแผ่นภาพจาก sprite sheet
//   fx, fz = จุดยืนของผู้เล่นที่กล้องตาม · view = ด้านสั้นของจอเห็นกี่เมตร · pixel=0 ปิดการทำพิกเซล · yaw = มุมหัน (องศา) · time = ชั่วโมงในเกม · t = เวลาคงที่ของท่า
import * as THREE from 'three'
import * as assets from '../../assets/registry'
import { createEngine } from '../../engine/renderer'
import { buildScenery } from '../../render/scenery'
import { createSky } from '../../render/sky'
import { sparseDebris } from '../farm/debris'
import { createFieldView, type CropStage, type FieldCell } from '../farm/field'
import { cellCenter, cellColumn, cellRow, FARM, FARM_CELL_COUNT, isStarterCell, isTillable } from '../farm/layout'
import { paintedGrass } from '../paint'
import { createPixelPass, LOOK_CAMERA, lookCamera } from '../pixel'
import { createBillboard, directionRow, spriteShadow, type Billboard } from '../sprites'
import { FIELD_CROPS } from '../sprites/sets'

const hash = (n: number) => ((Math.imul(n + 1, 2654435761) >>> 0) % 10000) / 10000
const STAGES: CropStage[] = ['ripe', 'growing', 'ripe', 'young']

function cellFor(scene: string, index: number): FieldCell {
  const column = cellColumn(index)
  const row = cellRow(index)
  const dc = column - FARM.starter.column
  const dr = row - FARM.starter.row
  if (scene === 'planted' && dc >= -4 && dc < 6 && dr >= 0 && dr < 8) {
    // แปลงผัก 4 ผืน ผืนละชนิด เว้นทางเดินเป็นกากบาทตรงที่ผู้เล่นยืน
    if (dc === 1 || dr === 3) return { ground: 'clear' }
    const crop = FIELD_CROPS[(dc > 1 ? 1 : 0) + (dr > 3 ? 2 : 0)]
    const stage = STAGES[Math.abs(dr - 3) - 1] ?? 'seedling'
    return { ground: (dc + dr) % 4 ? 'wet' : 'tilled', crop: { id: crop, stage } }
  }
  if (isStarterCell(column, row)) return { ground: 'clear' }
  return { ground: 'wild', debris: sparseDebris(index) }
}

export function startLookReview(): void {
  const q = new URLSearchParams(location.search)
  const mode = q.get('scene') ?? 'start'
  const hour = Number(q.get('time') ?? (mode === 'start' ? 7.5 : 10))
  const fixed = q.has('t') ? Number(q.get('t')) : null

  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
  const engine = createEngine(canvas)
  const { scene, renderer } = engine
  const sky = createSky(scene)
  const root = new THREE.Group()
  scene.add(root)

  const actors: { board: Billboard; x: number; z: number; face: [number, number]; clip: string }[] = []
  const actor = (id: string, x: number, z: number, face: [number, number], clip = 'idle') => {
    const scale = mode === 'house' ? LOOK_CAMERA.indoor.actorScale : LOOK_CAMERA.outdoor.actorScale
    const board = createBillboard(id, scale)
    if (!board) return
    board.object.position.set(x, 0, z)
    scene.add(board.object)
    const shadow = spriteShadow(board.meta.span * scale * 0.42, board.meta.span * scale * 0.42)
    shadow.position.set(x, 0.03, z)
    scene.add(shadow)
    actors.push({ board, x, z, face, clip })
  }

  let update = (_t: number) => {}
  const starter = cellCenter(FARM.starter.column + (mode === 'start' ? 0 : 1), FARM.starter.row + (mode === 'start' ? 5 : 3))
  const focus = new THREE.Vector3(Number(q.get('fx') ?? starter.x), 0, Number(q.get('fz') ?? starter.z))
  let view = Number(q.get('view') ?? LOOK_CAMERA.outdoor.view)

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
      const d = 2 + hash(i * 9 + 2) * 6
      flower.position.set(Math.cos(a) * d * 1.6, 0, Math.sin(a) * d)
      flower.scale.multiplyScalar(0.4 + hash(i) * 0.25)
      root.add(flower)
    }
    scene.fog = null
    focus.set(0, 0, 0)
    actor('playerb', 0, 1.4, [1, 0], 'rest')
    actor('dog', -3.8, 2.1, [1, 0.25], 'walk')
    actor('horse', 4.3, -1, [-1, 0.3], 'walk')
    actor('hen', 2.9, 2.5, [-1, 0.2], 'eat')
  } else if (mode === 'house') {
    // ในบ้าน: ห้องตัดผนังหน้า พื้นและผนังลายไม้กระดาน
    const room = assets.make('rooms', q.get('room') ?? 'playerhouse')
    root.add(room)
    scene.fog = null
    // กลางห้อง (ห้องเต็มจอพอดี กล้องไม่ต้องเลื่อน)
    focus.set(Number(q.get('fx') ?? -0.2), 0.9, Number(q.get('fz') ?? -0.2))
    view = Number(q.get('view') ?? LOOK_CAMERA.indoor.view)
    actor('playerb', 0.9, 1.4, [0.6, 1])
    actor('dog', 2.6, 1.3, [1, 0.3], 'idle')
  } else {
    const scenery = buildScenery('legacy-garden', root)
    const field = createFieldView()
    scene.add(field.root)
    for (let index = 0; index < FARM_CELL_COUNT; index++) if (isTillable(cellColumn(index), cellRow(index))) field.set(index, cellFor(mode, index))
    field.update({ x: focus.x, z: focus.z })
    update = (t) => scenery.update(t, 0)
    // โหมดพิกเซลไม่ใช้หมอก (ไล่แสงแบบ 3D)
    scene.fog = null
    const p = focus
    actor('playerb', p.x, p.z, mode === 'planted' ? [-0.4, -1] : [0.5, 1], mode === 'planted' ? 'can' : 'idle')
    actor('dog', p.x - 1.1, p.z + 1.1, [1, 0.4], 'walk')
    actor('hen', p.x + 2.6, p.z + (mode === 'planted' ? 0 : -1.2), [-1, 0.5], 'eat')
    actor('hen', p.x + 3.5, p.z + (mode === 'planted' ? 0.1 : -2), [0.2, 1], 'idle')
    actor('kheng', p.x + 1.6, p.z - (mode === 'planted' ? 0 : 1.8), [-0.6, 1], 'idle')
  }

  const yaw = Number(q.get('yaw') ?? (mode === 'title' ? 0 : LOOK_CAMERA.yaw))
  const camera = new THREE.PerspectiveCamera()
  const pass = createPixelPass(renderer)
  const flat = q.get('pixel') === '0'
  const place = () => {
    pass.resize()
    lookCamera(camera, focus, engine.width / engine.height, view, mode === 'house' || mode === 'title' ? 0 : LOOK_CAMERA.lead, yaw)
  }
  engine.onResize(place)
  place()
  const background = mode === 'house' ? new THREE.Color(0x26230f) : null
  // ในบ้านไม่มีท้องฟ้า: ซ่อนโดม (โดมวาดก่อนทุกอย่าง renderOrder −1)
  if (background) for (const o of scene.children) if (o.renderOrder === -1) o.visible = false
  document.querySelector<HTMLElement>('#hud')?.setAttribute('hidden', '')
  const boot = document.querySelector<HTMLElement>('#boot')
  if (boot) boot.hidden = true

  let frames = 0
  const frame = (ms: number) => {
    const t = fixed ?? ms / 1000
    update(t)
    for (const a of actors) a.board.set(a.clip, directionRow(a.face[0], a.face[1], camera.position.x - a.x, camera.position.z - a.z), a.clip === 'can' ? 0.25 : t)
    sky.update(hour, camera.position)
    if (background) scene.background = background
    sky.sun.position.set(focus.x - 12, 16, focus.z + 6)
    sky.sun.target.position.copy(focus)
    sky.sun.target.updateMatrixWorld()
    if (flat) renderer.render(scene, camera)
    else pass.render(scene, camera)
    if (++frames === 5) document.documentElement.dataset.ready = '1'
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
