// ลานไร่ของโซน A แบบ InstancedMesh (HARVEST_PLAN 6.1) — งบ: ไร่เต็มทั้งผืน ≤ 25 draw calls และ ≤ 40,000 สามเหลี่ยม
//
// ผืนดิน: แปลงยกร่อง 4 ผืน + สะพานไม้ 4 แห่ง + กกในคูน้ำ รวมเป็น mesh นิ่ง 2 ชิ้น (ผืนหญ้า, ของประกอบ)
// ช่องดิน: InstancedMesh เดียว ย้อมสีต่อช่องตามสถานะ (ไถ/เปียก) — ช่องรกและช่องโล่งเห็นเป็นหญ้าของผืนดิน ไม่ต้องวาด
// เศษซาก: InstancedMesh ต่อชนิด (วัชพืช หิน กิ่งไม้ ตอไม้ ก้อนหินใหญ่)
// พืช: ใกล้ผู้เล่น (≤ NEAR_RADIUS) ใช้รุ่นใกล้ต่อชนิด × {ยังไม่สุก, สุก}; ไกลกว่านั้นทุกชนิดใช้รุ่นหยาบร่วมกัน 2 ชิ้น
//      (กอใบย้อมสีตามชนิด + จุดผลย้อมสีตามชนิด) ระยะโตใช้การย่อ/ขยายต่อ instance แบบเกมต้นฉบับ
import * as THREE from 'three'
import { farmGroundTexture, tilledTexture } from '../paint'
import { billboardGeometry, billboardMaterial, cellRect, sheet, sheetTexture } from '../sprites'
import { grassTexture } from '../grass'
import { BALL_LOW, BALL_TINY, BLADE, BOX, POST_LOW, mergeParts, partsFor } from '../kit'
import { LEAF_TWIST, leafGeometry } from '../leaf'
import { cropShape } from '../models/flowers'
import { cellCenter, cellColumn, cellRow, FARM, FARM_BOUNDS, FARM_BRIDGES, FARM_CELL_COUNT, FARM_PLOTS, isTillable, plotBounds } from './layout'

export type Ground = 'wild' | 'clear' | 'tilled' | 'wet'
export type Debris = 'weed' | 'stone' | 'twig' | 'stump' | 'rock'
export type CropStage = 'seedling' | 'young' | 'growing' | 'ripe' | 'regrowth' | 'spent'

export interface FieldCell {
  ground: Ground
  debris?: Debris | null
  crop?: { id: string; stage: CropStage } | null
}

export interface FieldStats {
  drawCalls: number
  triangles: number
  instances: number
  nearPlants: number
  farPlants: number
}

export interface FieldView {
  root: THREE.Group
  /** ตั้งสถานะของช่อง (index = row × 36 + column) แล้วเรียก update() เมื่อแก้ครบ */
  set(index: number, cell: FieldCell): void
  get(index: number): FieldCell
  /** จัด instance ใหม่ตามสถานะล่าสุด; focus = ตำแหน่งผู้เล่น ใช้เลือกรุ่นใกล้/ไกลของพืช */
  update(focus?: { x: number; z: number }): void
  stats(): FieldStats
  dispose(): void
}

/** ระยะที่พืชใช้รุ่นใกล้ (เมตร) — แผนเขียน 25 ม. แต่ที่ 25 ม. เกือบทั้งไร่จะเป็นรุ่นใกล้และเกินเพดาน 40,000 สามเหลี่ยม จึงใช้ 8 ม. */
export const NEAR_RADIUS = 8
/** เพดาน draw call ของพืชรุ่นใกล้: ดิน 1 + เศษซาก 5 + รุ่นไกล 2 + รุ่นใกล้ 16 = 24 (งบ 25) */
export const MAX_NEAR_BATCHES = 16
const STAGE_SCALE: Record<CropStage, number> = { seedling: 0.22, young: 0.5, growing: 0.76, ripe: 1, regrowth: 1, spent: 0.82 }
const SOIL_TINT = { tilled: 0xffffff, wet: 0xa8947e }
const WILTED = new THREE.Color(0xc2a04a)

/** สีใบและสีผลของพืชที่ตัวแทนต้นฉบับของเกมวาดให้ (ไม่มีใน flowers.ts) และสีผลของพืชทุกชนิดสำหรับรุ่นหยาบ */
const LEGACY_SHAPE: Record<string, { leaf: readonly [number, number, number, number, number]; leafBase: number; leafStep: number; leafCount: number; height: number }> = {
  chili: { leaf: [0.119, 0.46, 0.47, 0.55, 0x55b832], leafBase: 0.23, leafStep: 0.06, leafCount: 14, height: 1.15 },
  eggplant: { leaf: [0.199, 0.53, 0.47, 0.59, 0x379441], leafBase: 0.23, leafStep: 0.06, leafCount: 14, height: 1.15 },
  lemongrass: { leaf: [0.043, 0.41, 1.45, 0.65, 0x94cc29], leafBase: 0, leafStep: 0, leafCount: 19, height: 1.1 },
}
const FRUIT_COLOR: Record<string, number> = {
  chili: 0xf5260a, eggplant: 0x7221af, radish: 0xfaf6ea, cucumber: 0x4f9e2f, cabbage: 0xc2e596, strawberry: 0xe8263a, tomato: 0xf03a22, corn: 0xf7c93c,
  watermelon: 0x2f7d3a, pumpkin: 0xf08a1e, carrot: 0xf47b20, yam: 0xa8506e, kumquat: 0xf79a1c, marigold: 0xf79a1c, zinnia: 0xf0559a, sunflower: 0xffc81e,
  butterflypea: 0x3b48c9, ixora: 0xe3262e, jasmine: 0xffffff, cassiaflower: 0xffcf30,
}
/** ผลที่วางบนพื้นเป็นลูกใหญ่ลูกเดียว */
const GROUND_FRUIT = new Set(['watermelon', 'pumpkin', 'cabbage'])

const shapeOfCrop = (id: string) => LEGACY_SHAPE[id] ?? cropShape(id)

// ---------- รูปทรงร่วม ----------

const cropMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
const octahedron = new THREE.SphereGeometry(0.5, 4, 2)
const lowBall = new THREE.SphereGeometry(0.5, 6, 4)

/** รวมชิ้นส่วนเป็น geometry เดียวที่มีแค่ position / normal / color */
function mergeColored(pieces: { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4; color?: number }[]): THREE.BufferGeometry {
  const positions: number[] = []
  const normals: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const v = new THREE.Vector3()
  const n = new THREE.Vector3()
  const tint = new THREE.Color()
  const normalMatrix = new THREE.Matrix3()
  let offset = 0
  for (const { geometry, matrix, color } of pieces) {
    const pos = geometry.attributes.position
    const nor = geometry.attributes.normal
    const col = geometry.attributes.color
    normalMatrix.getNormalMatrix(matrix)
    if (color !== undefined) tint.set(color)
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(matrix)
      n.fromBufferAttribute(nor, i).applyMatrix3(normalMatrix).normalize()
      positions.push(v.x, v.y, v.z)
      normals.push(n.x, n.y, n.z)
      if (color !== undefined) colors.push(tint.r, tint.g, tint.b)
      else colors.push(col.getX(i), col.getY(i), col.getZ(i))
    }
    const index = geometry.index
    if (index) for (let i = 0; i < index.count; i++) indices.push(index.getX(i) + offset)
    else for (let i = 0; i < pos.count; i++) indices.push(i + offset)
    offset += pos.count
  }
  const merged = new THREE.BufferGeometry()
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  merged.setIndex(indices)
  return merged
}

const scratch = new THREE.Object3D()
function placed(x: number, y: number, z: number, sx: number, sy: number, sz: number, rotY = 0, rotZ = 0): THREE.Matrix4 {
  scratch.position.set(x, y, z)
  scratch.rotation.set(0, rotY, rotZ)
  scratch.scale.set(sx, sy, sz)
  scratch.updateMatrix()
  return scratch.matrix.clone()
}

/** รุ่นใกล้ของพืชหนึ่งชนิด: 6 ใบ (ใบละ 12 สามเหลี่ยม) + ผล 3 ลูกทรงแปดหน้า (หรือลูกใหญ่ลูกเดียวบนพื้น) ≈ 96 สามเหลี่ยม */
function nearGeometry(id: string, ripe: boolean): THREE.BufferGeometry {
  const shape = shapeOfCrop(id)!
  const [halfWidth, length, rise, droop, color] = shape.leaf
  const leaf = leafGeometry(halfWidth * 1.5, length * 1.15, rise, droop, color, 3) // 3 ช่วง = 12 สามเหลี่ยมต่อใบ (2 ช่วงเห็นเป็นเหลี่ยมเมื่ออยู่ใกล้กล้อง)
  const pieces: { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4; color?: number }[] = []
  const leaves = 6
  for (let i = 0; i < leaves; i++) {
    const y = shape.leafBase + ((shape.leafStep * shape.leafCount) / leaves) * i
    pieces.push({ geometry: leaf, matrix: placed(0, y, 0, 1, 1, 1, i * LEAF_TWIST) })
  }
  const fruit = FRUIT_COLOR[id]
  if (ripe && fruit !== undefined) {
    if (GROUND_FRUIT.has(id)) pieces.push({ geometry: lowBall, matrix: placed(0.05, 0.24, 0.16, 0.56, 0.46, 0.5), color: fruit })
    else {
      const top = Math.min(shape.height * 0.62, 0.95)
      for (const k of [-1, 0, 1]) pieces.push({ geometry: octahedron, matrix: placed(k * 0.2, top * (0.8 + 0.12 * k * k), 0.2 - Math.abs(k) * 0.08, 0.2, 0.3, 0.2, 0, k * 0.35), color: fruit })
    }
  }
  const merged = mergeColored(pieces)
  leaf.dispose()
  return merged
}

/** รุ่นไกลใช้ร่วมทุกชนิด: กอใบ 3 ใบสีขาว (ย้อมสีต่อ instance) และจุดผลทรงแปดหน้า (ย้อมสีต่อ instance) */
function farLeafGeometry(): THREE.BufferGeometry {
  const leaf = leafGeometry(0.2, 0.52, 0.5, 0.55, 0xffffff, 2)
  const merged = mergeColored([0, 1, 2].map((i) => ({ geometry: leaf, matrix: placed(0, 0.12 + i * 0.16, 0, 1, 1, 1, i * LEAF_TWIST) })))
  leaf.dispose()
  return merged
}
const farFruitGeometry = () => mergeColored([{ geometry: octahedron, matrix: placed(0, 0.5, 0.12, 0.34, 0.34, 0.34), color: 0xffffff }])

/** เศษซากของวันแรก: สร้างจากชุดประกอบแล้วรวมเป็น geometry เดียวต่อชนิด */
function debrisGeometry(kind: Debris): THREE.BufferGeometry {
  const group = new THREE.Group()
  const q = partsFor(group)
  if (kind === 'weed') for (const k of [-1, 0, 1]) q([0x6fbe3a, 0x4f9e2f, 0x8fd04a][k + 1], k * 0.09, 0.14, k * 0.04, 0.09, 0.3, 0.09, BLADE).rotation.z = -k * 0.45
  if (kind === 'stone') q(0x9ba3a8, 0, 0.07, 0, 0.34, 0.18, 0.28, BALL_TINY)
  if (kind === 'twig') {
    q(0x8a5a34, 0, 0.05, 0, 0.7, 0.08, 0.09, BOX).rotation.y = 0.5
    q(0x7a4e2c, 0.16, 0.07, -0.1, 0.3, 0.06, 0.07, BOX).rotation.y = -0.7
  }
  if (kind === 'stump') {
    q(0x8a5a34, 0, 0.16, 0, 0.62, 0.34, 0.6, BALL_LOW)
    q(0xd9b27a, 0, 0.31, 0, 0.44, 0.06, 0.42, BALL_TINY)
  }
  if (kind === 'rock') {
    q(0x8f989e, 0, 0.22, 0, 0.8, 0.5, 0.7, BALL_LOW)
    q(0xaab2b7, 0.12, 0.36, 0.08, 0.36, 0.24, 0.3, BALL_TINY)
  }
  const mesh = mergeParts(group.children as THREE.Mesh[])!
  const geometry = mesh.geometry
  geometry.deleteAttribute('uv')
  return geometry
}

// ---------- ผืนดิน สะพาน กก ----------

/** แปลงยกร่อง 4 ผืน สะพานไม้ 4 แห่ง และกก/ใบบัวในคูน้ำ (นิ่ง รวมเหลือ 2 mesh) — น้ำในคูคือผิวคลองของฉากที่มีอยู่แล้ว */
export function buildFieldLand(): THREE.Group {
  const root = new THREE.Group()
  root.name = 'farm-land'
  const slabs = FARM_PLOTS.map((plot) => {
    const b = plotBounds(plot)
    const g = new THREE.BoxGeometry(b.maxX - b.minX, 1, b.maxZ - b.minZ)
    g.translate((b.minX + b.maxX) / 2, FARM.surfaceY - 0.5, (b.minZ + b.maxZ) / 2)
    return { geometry: g, matrix: new THREE.Matrix4() }
  })
  // พื้นไร่ลายวาดมือ (ART_DIRECTION_V2 ข้อ 2): ดินเหลืองเต็มแปลง ขอบหญ้าโค้ง — ถ้าไม่มี DOM (เทสต์) ใช้ลายหญ้าเดิม
  const painted = typeof document !== 'undefined' ? farmGroundTexture(FARM_BOUNDS, FARM_PLOTS.map(plotBounds)) : null
  const texture = painted?.texture ?? grassTexture()
  if (!painted) texture.repeat.set(4, 3)
  const landGeometry = new THREE.BoxGeometry()
  // รวม 4 กล่องโดยเก็บ uv ไว้ (ใช้ลายหญ้า)
  const merged = new THREE.BufferGeometry()
  const pos: number[] = []
  const nor: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  let offset = 0
  for (const { geometry } of slabs) {
    pos.push(...(geometry.attributes.position.array as Float32Array))
    nor.push(...(geometry.attributes.normal.array as Float32Array))
    uv.push(...(geometry.attributes.uv.array as Float32Array))
    for (const i of geometry.index!.array) idx.push(i + offset)
    offset += geometry.attributes.position.count
    geometry.dispose()
  }
  landGeometry.dispose()
  merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  if (painted) for (let i = 0; i < pos.length / 3; i++) [uv[i * 2], uv[i * 2 + 1]] = painted.uv(pos[i * 3], pos[i * 3 + 2])
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  merged.setIndex(idx)
  const land = new THREE.Mesh(merged, new THREE.MeshLambertMaterial({ map: texture }))
  land.name = 'farm-plots'
  land.receiveShadow = true
  root.add(land)

  const props = new THREE.Group()
  const q = partsFor(props)
  for (const bridge of FARM_BRIDGES) {
    const a = cellCenter(bridge.columns[0], bridge.rows[0])
    const b = cellCenter(bridge.columns[1], bridge.rows[1])
    const cx = (a.x + b.x) / 2
    const cz = (a.z + b.z) / 2
    const alongX = bridge.columns[0] === FARM.moatColumns[0] // สะพานข้ามคูแนวเหนือ–ใต้ วางกระดานตามแกน X
    for (let i = 0; i < 7; i++) {
      const t = -1.2 + i * 0.4
      if (alongX) q(i % 2 ? 0xc57a42 : 0xb26a38, cx + t, 0.03, cz, 0.37, 0.12, 2)
      else q(i % 2 ? 0xc57a42 : 0xb26a38, cx, 0.03, cz + t, 2, 0.12, 0.37)
    }
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        if (alongX) q(0x854129, cx + end * 1.25, 0.36, cz + side * 0.95, 0.13, 0.78, 0.13)
        else q(0x854129, cx + side * 0.95, 0.36, cz + end * 1.25, 0.13, 0.78, 0.13)
      }
    for (const side of [-1, 1]) {
      if (alongX) q(0x99502d, cx, 0.66, cz + side * 0.95, 2.6, 0.09, 0.1)
      else q(0x99502d, cx + side * 0.95, 0.66, cz, 0.1, 0.09, 2.6)
    }
  }
  // กกและใบบัวในคูน้ำ (ตำแหน่งกำหนดตายตัวจากสูตร ไม่สุ่ม)
  const moatX = FARM.originX + (FARM.moatColumns[0] + 1) * FARM.cell
  const moatZ = FARM.originZ + (FARM.moatRows[0] + 1) * FARM.cell
  for (let i = 0; i < 44; i++) {
    const along = (i * 7.3) % 27
    const side = i % 2 ? 0.82 : -0.82
    const onX = i % 4 < 2
    const x = onX ? moatX + side : FARM.originX + 0.6 + ((i * 11.7) % 35)
    const z = onX ? FARM.originZ + 0.5 + along : moatZ + side
    for (let k = 0; k < 3; k++) q(k % 2 ? 0x78c534 : 0xb5df76, x + k * 0.05, 0.02, z, 0.07, 0.5 + (i % 3) * 0.1, 0.085, POST_LOW).rotation.z = (k - 1) * 0.35
    if (i % 3 === 0) q(0x59b942, onX ? moatX + side * 0.2 : x, -0.26, onX ? z : moatZ + side * 0.2, 0.5, 0.06, 0.46, BALL_TINY)
  }
  const merge = mergeParts(props.children as THREE.Mesh[])
  if (merge) {
    merge.name = 'farm-props'
    root.add(merge)
  }
  return root
}

// ---------- ช่องดิน เศษซาก พืช ----------

interface Batch {
  mesh: THREE.InstancedMesh
  count: number
  triangles: number
}

const triangleCount = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3
const hash = (index: number) => ((Math.imul(index + 1, 2654435761) >>> 0) % 10000) / 10000

/** ลำดับช่องของเศษซากใน sprite sheet 'field' (art/sprites/sets.ts) */
const DEBRIS_COLUMN: Record<Debris, number> = { weed: 0, stone: 1, twig: 2, stump: 3, rock: 4 }
const STAGE_COLUMN: Record<CropStage, number> = { seedling: 0, young: 1, growing: 2, ripe: 3, regrowth: 4, spent: 5 }

/**
 * sprites (ค่าตั้งต้น true): พืชและเศษซากที่มีใน sprite sheet 'field' วาดเป็นแผ่นภาพหันเข้ากล้อง 1 draw call ทั้งไร่
 * (ART_DIRECTION_V2 ข้อ 3.5) ชนิดที่ยังไม่มี sprite ใช้โมเดล 3D เดิม · false = โมเดล 3D ทั้งหมดแบบเดิม
 */
export function createFieldView(options: { sprites?: boolean } = {}): FieldView {
  const root = new THREE.Group()
  root.name = 'farm-field'
  const fieldSheet = options.sprites === false ? undefined : sheet('field')
  const spriteMap = fieldSheet ? sheetTexture('field') : undefined
  const SPRITE_CAPACITY = FARM_CELL_COUNT * 2
  const spriteRects = new THREE.InstancedBufferAttribute(new Float32Array(SPRITE_CAPACITY * 4), 4)
  let spriteBatch: Batch | null = null
  const cells: FieldCell[] = Array.from({ length: FARM_CELL_COUNT }, () => ({ ground: 'wild' }))
  const batches = new Map<string, Batch>()
  const matrix = new THREE.Object3D()
  const color = new THREE.Color()
  const nearKeys = new Set<string>()
  const stats: FieldStats = { drawCalls: 0, triangles: 0, instances: 0, nearPlants: 0, farPlants: 0 }

  // ช่องไถ: สี่เหลี่ยมมุมมนเข้มขอบนุ่ม มองเห็นตารางชัด (ช่องรดน้ำแล้วย้อมเข้มขึ้น)
  const soilTexture = tilledTexture()
  const soilGeometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const soilMaterial = new THREE.MeshLambertMaterial({ map: soilTexture, transparent: true, depthWrite: false })
  if (fieldSheet && spriteMap) {
    const geometry = billboardGeometry(fieldSheet.meta.feet)
    geometry.setAttribute('aRect', spriteRects)
    const mesh = new THREE.InstancedMesh(geometry, billboardMaterial(spriteMap, fieldSheet.meta.span), SPRITE_CAPACITY)
    mesh.name = 'farm:sprites'
    mesh.frustumCulled = false
    mesh.count = 0
    root.add(mesh)
    spriteBatch = { mesh, count: 0, triangles: 2 }
    batches.set('sprites', spriteBatch)
  }
  /** วางแผ่นภาพ 1 ชิ้น (ตำแหน่ง/ขนาดอยู่ใน matrix แล้ว) */
  const pushSprite = (clip: string, column: number): boolean => {
    const c = fieldSheet?.meta.clips[clip]
    if (!c || !spriteBatch || !fieldSheet) return false
    spriteRects.set(cellRect(fieldSheet.meta, c.col + Math.min(column, c.frames - 1), c.row ?? 0), spriteBatch.count * 4)
    matrix.rotation.set(0, 0, 0)
    push(spriteBatch)
    return true
  }
  const farLeaf = farLeafGeometry()
  const farFruit = farFruitGeometry()
  const owned: THREE.BufferGeometry[] = [soilGeometry, farLeaf, farFruit]

  /** ขอ batch ตามกุญแจ สร้างครั้งแรกด้วยความจุเท่าจำนวนช่องที่ไถได้ */
  function batch(key: string, geometry: () => THREE.BufferGeometry, material: THREE.Material, shadow: boolean): Batch {
    let b = batches.get(key)
    if (!b) {
      const g = geometry()
      if (!owned.includes(g)) owned.push(g)
      const mesh = new THREE.InstancedMesh(g, material, FARM_CELL_COUNT)
      mesh.name = `farm:${key}`
      mesh.castShadow = shadow
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      mesh.count = 0
      root.add(mesh)
      b = { mesh, count: 0, triangles: triangleCount(g) }
      batches.set(key, b)
    }
    return b
  }
  function push(b: Batch, tint?: THREE.Color) {
    matrix.updateMatrix()
    b.mesh.setMatrixAt(b.count, matrix.matrix)
    if (tint) b.mesh.setColorAt(b.count, tint)
    b.count++
  }

  const view: FieldView = {
    root,
    set(index, cell) {
      cells[index] = cell
    },
    get: (index) => cells[index],
    update(focus) {
      for (const b of batches.values()) b.count = 0
      stats.nearPlants = stats.farPlants = 0
      nearKeys.clear()
      for (let index = 0; index < FARM_CELL_COUNT; index++) {
        const column = cellColumn(index)
        const row = cellRow(index)
        if (!isTillable(column, row)) continue
        const cell = cells[index]
        const { x, z } = cellCenter(column, row)
        const h = hash(index)
        matrix.rotation.set(0, 0, 0)
        matrix.scale.setScalar(1)

        if (cell.ground === 'tilled' || cell.ground === 'wet') {
          matrix.position.set(x, FARM.surfaceY + 0.012, z)
          push(batch('soil', () => soilGeometry, soilMaterial, false), color.set(SOIL_TINT[cell.ground]))
        }
        if (cell.debris) {
          matrix.position.set(x + (h - 0.5) * 0.3, FARM.surfaceY, z + (hash(index + 7) - 0.5) * 0.3)
          matrix.rotation.y = h * Math.PI * 2
          if (!spriteBatch) matrix.scale.setScalar(0.85 + h * 0.4) // แผ่นภาพพิกเซลไม่ย่อขยาย (เม็ดพิกเซลเท่ากันทุกชิ้น)
          const kind = cell.debris
          if (!pushSprite('debris', DEBRIS_COLUMN[kind])) push(batch(`debris:${kind}`, () => debrisGeometry(kind), cropMaterial, kind === 'stump' || kind === 'rock'))
        }
        matrix.scale.setScalar(1)
        matrix.position.set(x, FARM.surfaceY + 0.01, z)
        if (cell.crop && pushSprite(`crop:${cell.crop.id}`, STAGE_COLUMN[cell.crop.stage])) {
          stats.farPlants++
        } else if (cell.crop && shapeOfCrop(cell.crop.id)) {
          const { id, stage } = cell.crop
          const shape = shapeOfCrop(id)!
          const scale = STAGE_SCALE[stage]
          const ripe = stage === 'ripe'
          const wilted = stage === 'spent'
          matrix.position.set(x, FARM.surfaceY + 0.01, z)
          matrix.rotation.y = h * Math.PI * 2
          // รุ่นใกล้ใช้ 1 draw call ต่อ (ชนิด × สุก/ไม่สุก): เกิน MAX_NEAR_BATCHES แล้วชนิดที่เหลือใช้รุ่นไกล เพื่อไม่ให้ทั้งไร่เกิน 25 draw calls
          const key = `near:${id}:${ripe ? 'ripe' : 'green'}`
          const near = (!focus || Math.hypot(x - focus.x, z - focus.z) <= NEAR_RADIUS) && (nearKeys.has(key) || nearKeys.size < MAX_NEAR_BATCHES)
          if (near) {
            nearKeys.add(key)
            matrix.scale.setScalar(scale)
            push(batch(key, () => nearGeometry(id, ripe), cropMaterial, true), wilted ? WILTED : color.set(0xffffff))
            stats.nearPlants++
          } else {
            // รุ่นไกล: ยืดสูงตามชนิด ย้อมสีใบตามชนิด
            matrix.scale.set(scale, scale * Math.max(0.7, shape.height / 0.95), scale)
            push(batch('far:leaf', () => farLeaf, cropMaterial, false), wilted ? WILTED : color.set(shape.leaf[4]))
            if (ripe && FRUIT_COLOR[id] !== undefined) push(batch('far:fruit', () => farFruit, cropMaterial, false), color.set(FRUIT_COLOR[id]))
            stats.farPlants++
          }
        }
      }
      stats.drawCalls = 0
      stats.triangles = 0
      stats.instances = 0
      for (const b of batches.values()) {
        b.mesh.count = b.count
        b.mesh.visible = b.count > 0
        b.mesh.instanceMatrix.needsUpdate = true
        if (b.mesh.instanceColor) b.mesh.instanceColor.needsUpdate = true
        if (b === spriteBatch) spriteRects.needsUpdate = true
        if (b.count) {
          stats.drawCalls++
          stats.triangles += b.count * b.triangles
          stats.instances += b.count
        }
      }
    },
    stats: () => ({ ...stats }),
    dispose() {
      for (const b of batches.values()) b.mesh.dispose()
      for (const g of owned) g.dispose()
      soilMaterial.dispose()
      soilTexture.dispose()
      root.removeFromParent()
    },
  }
  return view
}
