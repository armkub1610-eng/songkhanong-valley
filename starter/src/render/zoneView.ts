// สร้างฉาก 3D + collider จาก ZoneData (ไม่มีกติกาเกมในไฟล์นี้)
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as assets from '../assets/registry'
import { VISUAL } from '../data/visual'
import type { Physics } from '../physics/physics'
import { groundCells, zoneBounds } from '../world/geometry'
import type { ZoneData, ZoneObject } from '../world/types'
import { skin } from './actor'
import { createGates, type Gates } from './gates'
import { createPathMap } from './pathMap'
import { buildScenery, type Scenery } from './scenery'
import { contactShadowMaterial, grassTexture } from './textures'
import { createStandIns } from './standIns'
import { createWater } from './water'

export interface ZoneLabel {
  key: string
  text: string
  position: THREE.Vector3
  range?: number
}

export interface ZoneView {
  root: THREE.Group
  objects: Map<string, THREE.Object3D>
  labels: ZoneLabel[]
  /** วัตถุที่มีท่าทาง (สัตว์/คน) ให้ลูปเรียก animate */
  animated: THREE.Object3D[]
  /** วัตถุที่หันหน้าตามผู้เล่น */
  facers: THREE.Object3D[]
  scenery: Scenery
  /** ประตูรั้วที่เปิดปิดเอง */
  gates: Gates
  /** จุดนี้อยู่บนทางเดินไหม */
  onPath(x: number, z: number): boolean
  /** เอาหินที่ทุบแตกออกจากชั้นเหมือง */
  breakRock(x: number, z: number): void
  dispose(): void
}

const GROUND_THICKNESS = 1
const WALL_HEIGHT = 3
/** รัศมีของหินในเหมือง (หินกว้าง 1.2 ม. ห่างกันอย่างน้อย 1.4 ม.) */
const ROCK_RADIUS = 0.72
/** ของประกอบฉากที่ครึ่งความกว้างน้อยกว่านี้ไม่บังกล้อง */
const SOLID_MIN = 1.3
/** ป้ายของสิ่งสูง (บ้าน/ต้นไม้) ลอยไม่เกินระดับนี้ จะได้อยู่ในจอที่กล้องมุมเฉียง */
const LABEL_MAX_HEIGHT = 2.4
const MARKER_RANGE = 3.2
/** ป้ายชื่ออาคารขึ้นเมื่อเข้าใกล้เท่านี้ (วัดจากกลางอาคาร) */
const BUILDING_LABEL_RANGE = 6.5

export function buildZone(zone: ZoneData, scene: THREE.Scene, physics: Physics): ZoneView {
  const root = new THREE.Group()
  root.name = `zone:${zone.id}`
  const b = zoneBounds(zone)
  const w = b.x1 - b.x0
  const d = b.z1 - b.z0
  const cx = (b.x0 + b.x1) / 2
  const cz = (b.z0 + b.z1) / 2
  const disposers: (() => void)[] = []
  let scenery: Scenery
  let breakRock = (_x: number, _z: number): void => {}

  if (zone.indoor && !zone.flat) {
    // ฉากภายในอาคาร: ห้องจริงจาก registry (รวมเคาน์เตอร์และเฟอร์นิเจอร์) ไม่มีน้ำ
    const room = zone.mine ? assets.make('mines', zone.mine.id, { level: zone.mine.level, seed: zone.mine.seed }) : assets.make('rooms', zone.room ?? 'housea')
    if (zone.look) cutWall(room, w / 2)
    root.add(room)
    disposers.push(() => assets.dispose(room))
    physics.addBox({ x: cx, y: -0.2, z: cz }, { x: w / 2 + 0.5, y: 0.2, z: d / 2 + 0.5 }, 0, 'solid')
    const boxes = ((room.userData.solids ?? []) as { at: [number, number]; half: [number, number]; rot: number }[]).map((s) => ({
      at: s.at,
      remove: physics.addBox({ x: s.at[0], y: 0.6, z: s.at[1] }, { x: s.half[0], y: 0.6, z: s.half[1] }, s.rot, 'block'),
    }))
    // หินรวมอยู่ใน mesh เดียวของชั้น: ทุบแล้วจมจุดยอดในวงของก้อนนั้นลงใต้พื้น และถอด collider
    breakRock = (x, z) => {
      boxes.find((s) => Math.hypot(s.at[0] - x, s.at[1] - z) < 0.05)?.remove()
      room.traverse((o) => {
        const pos = (o as THREE.Mesh).geometry?.attributes.position
        if (!pos) return
        for (let i = 0; i < pos.count; i++) if (pos.getY(i) > -0.15 && Math.hypot(pos.getX(i) - x, pos.getZ(i) - z) < ROCK_RADIUS && !(Math.abs(pos.getY(i)) < 0.03 && zone.mine?.id === 'tide')) pos.setY(i, -3)
        pos.needsUpdate = true
      })
    }
    scenery = { update() {}, waterTime: () => 0, waterLevel: () => -1, dispose() {} }
  } else if (zone.flat) {
    // ฉาก 2D: ภาพทั้งหมดอยู่ใน farm2d/view ที่นี่มีแค่พื้นให้ยืนกับตัวชน
    physics.addBox({ x: cx, y: -0.5, z: cz }, { x: w / 2 + 1, y: 0.5, z: d / 2 + 1 }, 0, 'solid')
    scenery = { update() {}, waterTime: () => 0, waterLevel: () => -1, dispose() {} }
  } else if (zone.scene) {
    // ฉากโซนจริง: พื้น น้ำ สะพาน ของประกอบ จากฝั่งกราฟิก
    const art = assets.zones[zone.scene]
    const stage = new THREE.Group()
    root.add(stage)
    scenery = art.build(stage)
    disposers.push(() => scenery.dispose())
    const g = art.ground
    physics.addBox({ x: g.at[0], y: g.at[1], z: g.at[2] }, { x: g.half[0], y: g.half[1], z: g.half[2] }, 0, 'solid')
  } else if (zone.scenery) {
    scenery = buildScenery(zone.scenery, root)
    disposers.push(() => scenery.dispose())
  } else {
    // พื้นหญ้า: กล่องย่อยรอบร่องน้ำ รวมเป็น mesh เดียว
    const rep = VISUAL.grassTexture.repeat
    const parts: THREE.BufferGeometry[] = []
    for (const c of groundCells(zone)) {
      const cw = c.x1 - c.x0
      const cd = c.z1 - c.z0
      const g = new THREE.BoxGeometry(cw, GROUND_THICKNESS, cd)
      g.translate((c.x0 + c.x1) / 2, -GROUND_THICKNESS / 2, (c.z0 + c.z1) / 2)
      const pos = g.attributes.position
      const uv = g.attributes.uv
      for (let i = 0; i < pos.count; i++)
        uv.setXY(i, (pos.getX(i) / w) * rep[0] + pos.getY(i) * 0.3, (pos.getZ(i) / d) * rep[1] + pos.getY(i) * 0.3)
      parts.push(g)
      physics.addBox(
        { x: (c.x0 + c.x1) / 2, y: -GROUND_THICKNESS / 2, z: (c.z0 + c.z1) / 2 },
        { x: cw / 2, y: GROUND_THICKNESS / 2, z: cd / 2 },
        0,
        'solid',
      )
    }
    const grass = grassTexture()
    const ground = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ map: grass }))
    ground.receiveShadow = true
    ground.name = 'ground'
    root.add(ground)
    parts.forEach((g) => g.dispose())
    // ก้นคลอง (กันมองทะลุใต้ผิวน้ำ)
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(w + 60, d + 60), new THREE.MeshLambertMaterial({ color: 0x2c6f78 }))
    bed.rotation.x = -Math.PI / 2
    bed.position.set(cx, -GROUND_THICKNESS + 0.02, cz)
    root.add(bed)
    const water = createWater(root, Math.max(w, d) + 200)
    water.mesh.position.x = cx
    water.mesh.position.z = cz
    scenery = {
      update: water.update,
      waterTime: water.time,
      waterLevel: () => water.mesh.position.y,
      dispose() {},
    }
    disposers.push(() => {
      ground.geometry.dispose()
      ;(ground.material as THREE.Material).dispose()
      grass.dispose()
    })
  }

  // กันเดินลงน้ำ เข้าพื้นที่ห้ามเดิน และออกนอกโซน
  for (const r of [...zone.water, ...(zone.blocks ?? [])])
    physics.addBox(
      { x: r.at[0], y: WALL_HEIGHT / 2 - 0.5, z: r.at[1] },
      { x: r.size[0] / 2, y: WALL_HEIGHT / 2, z: r.size[1] / 2 },
      0,
      'block',
    )
  const t = 0.5
  const walls: [number, number, number, number][] = [
    [cx, b.z0 - t, w / 2 + 1, t],
    [cx, b.z1 + t, w / 2 + 1, t],
    [b.x0 - t, cz, t, d / 2 + 1],
    [b.x1 + t, cz, t, d / 2 + 1],
  ]
  for (const [x, z, hx, hz] of walls)
    physics.addBox({ x, y: WALL_HEIGHT / 2, z }, { x: hx, y: WALL_HEIGHT / 2, z: hz }, 0, 'block')
  for (const s of zone.solids ?? [])
    physics.addBox(
      { x: s.at[0], y: s.at[1], z: s.at[2] },
      { x: s.half[0], y: s.half[1], z: s.half[2] },
      s.rot ?? 0,
      // ของผอมหรือเตี้ย (เสา ต้นไม้ รั้ว ม้านั่ง) กันเดินแต่ไม่ดึงกล้องเข้ามา
      Math.min(s.half[0], s.half[2]) >= SOLID_MIN && s.half[1] >= 1 || !zone.scene ? 'solid' : 'block',
    )

  const shadowMat = contactShadowMaterial()
  const shadowGeo = new THREE.PlaneGeometry(1, 1)
  const objects = new Map<string, THREE.Object3D>()
  const labels: ZoneLabel[] = []
  const animated: THREE.Object3D[] = []
  const facers: THREE.Object3D[] = []

  for (const o of zone.objects) {
    const obj = assets.make(o.category, o.id, o.options)
    obj.position.set(o.at[0], 0, o.at[1])
    obj.rotation.y = ((o.rot ?? 0) * Math.PI) / 180
    obj.userData.baseY = 0
    if (o.category === 'animals' || o.category === 'characters') skin(obj, o.id)
    root.add(obj)
    objects.set(o.key, obj)
    const size = assets.sizeOf(obj)
    if (o.solid) addCollider(physics, o, obj)
    // เงาสัมผัสใต้วัตถุ (ตัวแทนแบบต้นฉบับมีเงาสัมผัสในตัวแล้ว)
    if (!assets.isLegacy(obj) || obj.userData.kind === 'livestock') {
      const blob = new THREE.Mesh(shadowGeo, shadowMat)
      blob.rotation.x = -Math.PI / 2
      blob.rotation.z = -obj.rotation.y
      blob.scale.set(size.width * 1.35, size.depth * 1.35, 1)
      blob.position.set(o.at[0], 0.015, o.at[1])
      blob.renderOrder = 1
      root.add(blob)
    }
    if (o.label)
      labels.push({
        key: o.key,
        text: o.label,
        position: new THREE.Vector3(o.at[0], Math.min(size.height, LABEL_MAX_HEIGHT) + 0.35, o.at[1]),
        range: zone.scenery ? MARKER_RANGE : zone.scene ? BUILDING_LABEL_RANGE : undefined,
      })
    if (o.category === 'animals' || o.category === 'characters') animated.push(obj)
    if (o.facePlayer) facers.push(obj)
  }
  for (const m of zone.markers ?? [])
    labels.push({
      key: m.key,
      text: m.label,
      position: new THREE.Vector3(m.at[0], m.height ?? 1.32, m.at[1]),
      range: m.range ?? MARKER_RANGE,
    })

  const gates = createGates(zone, root)
  disposers.push(() => gates.dispose())
  const standIns = createStandIns(zone, root)
  disposers.push(() => standIns.dispose())
  const onPath = createPathMap(zone, root)

  scene.add(root)
  return {
    root,
    objects,
    labels,
    animated,
    facers,
    scenery,
    gates,
    onPath,
    breakRock: (x, z) => breakRock(x, z),
    dispose() {
      for (const obj of objects.values()) assets.dispose(obj)
      for (const fn of disposers) fn()
      shadowGeo.dispose()
      shadowMat.map?.dispose()
      shadowMat.dispose()
      root.removeFromParent()
      physics.clear()
    },
  }
}

/** ตัดผนังด้านที่กล้องล็อกมองผ่าน (ด้าน +x; ด้าน +z ห้องไม่มีผนังอยู่แล้ว) ให้เห็นทั้งห้อง */
function cutWall(room: THREE.Object3D, wallX: number) {
  room.traverse((o) => {
    const g = (o as THREE.Mesh).geometry
    if (!g) return
    const pos = g.attributes.position
    const index = g.index ? [...g.index.array] : [...Array(pos.count).keys()]
    const keep: number[] = []
    for (let i = 0; i < index.length; i += 3) {
      const tri = index.slice(i, i + 3)
      if (tri.every((v) => pos.getX(v) >= wallX - 0.1) && tri.some((v) => pos.getY(v) > 0.05)) continue
      keep.push(...tri)
    }
    g.setIndex(keep)
  })
}

function addCollider(physics: Physics, o: ZoneObject, obj: THREE.Object3D) {
  const s = assets.sizeOf(obj)
  // ของจริงหมวดธรรมชาติชนแค่ลำต้น; กล่องชั่วคราวชนเต็มกล่อง
  const trunk = o.category === 'nature' && !assets.isPlaceholder(obj) && s.height > 1.5
  const hx = trunk ? Math.min(0.45, s.width / 2) : s.width / 2
  const hz = trunk ? Math.min(0.45, s.depth / 2) : s.depth / 2
  physics.addBox({ x: o.at[0], y: s.height / 2, z: o.at[1] }, { x: hx, y: s.height / 2, z: hz }, o.rot ?? 0, 'solid')
}
