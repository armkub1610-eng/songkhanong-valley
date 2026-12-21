// ฉากเมืองทรงคนอง (โซน D): พื้น ถนนวงแหวน ลานอิฐ คลอง สะพาน ท่าเรือ ต้นไม้ ไฟสาย ตลาดนัด ของประกอบ และป่าฉากหลัง
// ไม่รวมตัวอาคารที่เดินเข้าได้ (เกมวางเองจาก LOTS ผ่าน assets.make('buildings', …)) — ปั้นตาม art2d/inbox/E-zone-D.png
// งบ: ทั้งฉากนี้ราว 16 draw calls (ไม่นับเงา) ของซ้ำใช้ InstancedMesh
import * as THREE from 'three'
import { Builder, mergeTree } from '../build'
import { BALL_TINY, POST } from '../kit'
import * as buildings from '../models/buildings'
import { C } from '../models/buildings'
import * as props from '../props'
import { Flat, grassLand, hash01, instanced, placed, softHills, tileTexture, triangleCountOf, type Hill, type Placement, type XZ } from '../scenekit'
import { WATER_STYLE, createArtWater, floatingMaterial, shoreMask } from '../water'
import * as L from './layout'

export interface TownScenery {
  /** time วินาที; tide −1..1 */
  update(time: number, tide: number): void
  waterTime(): number
  waterLevel(): number
  dispose(): void
  /** จำนวนสามเหลี่ยมของฉาก (ไม่รวมอาคารใน LOTS) */
  triangles(): number
}

const PAVE = 0xeadfce
const PAVE_WARM = 0xf0d9c2
const BRICK_A = 0xf2d5bd
const BRICK_B = 0xe7c2a6
const ASPHALT = 0xa3a6ad
const CURB = 0xf6efe4
const LINE = 0xfbf8f2
const DIRT = 0xdcbb8a

export function buildTownScenery(root: THREE.Group): TownScenery {
  const T = L.TOWN
  const P = T.plaza
  const cn = T.canal
  const disposables: { dispose(): void }[] = []
  const vertexLambert = new THREE.MeshLambertMaterial({ vertexColors: true })
  const tiles = tileTexture()
  const pavedMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, map: tiles })
  const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true })
  disposables.push(vertexLambert, tiles, pavedMaterial, glowMaterial)

  // ---------- ผืนดินและน้ำ ----------
  const landRects: [number, number, number, number][] = [
    [-140, -140, 140, cn.eastFromZ],
    [-140, cn.eastFromZ, cn.eastX, cn.southZ],
    [-140, cn.farSouthZ, 140, 140],
    [cn.farEastX, cn.eastFromZ, 140, cn.farSouthZ],
  ]
  const land = grassLand(landRects)
  root.add(land)
  disposables.push(land.geometry, land.material as THREE.Material, (land.material as THREE.MeshLambertMaterial).map!)
  // คลองไหลไปทางตะวันออก: ฟองตามตลิ่ง รอบเรือและเสาท่า
  const onLand = (x: number, z: number) => landRects.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)
  const water = createArtWater(root, 220, WATER_STYLE.canal, shoreMask(onLand, [-72, -60, 72, 60], 512, [[27.3, 19.3, 1.4], [-11, 20, 0.9], [10.5, 21, 0.9]]))
  disposables.push(water)
  const floating = new THREE.Group()

  // ---------- พื้นปู ถนน ลาน ----------
  const paved = new Flat()
  const plain = new Flat()
  const ring = (grow: number) => (deg: number): XZ => L.ringPoint(grow, deg)
  const scaled = (s: number) => (deg: number): XZ => {
    const t = (deg * Math.PI) / 180
    return [P.x + P.a * s * Math.cos(t), P.z + P.b * s * Math.sin(t)]
  }
  const rw = T.roadWidth
  paved.rect(T.paved.x0, T.paved.z0, T.paved.x1, T.paved.z1, 0.012, PAVE)
  paved.rect(T.paved.x1, -14.8, 34.6, -11.2, 0.012, PAVE) // ทางไปหาดเลน
  paved.rect(T.paved.x1, 9.2, cn.eastX, 12.8, 0.012, PAVE) // ทางไปสะพานไม้
  paved.rect(-3.6, 8, 3.6, cn.southZ, 0.016, PAVE_WARM) // ทางเดินจากลานไปสะพานหิน
  // ทางเท้ารอบวงแหวน (โทนอุ่นกว่าพื้นรอบ) และขอบคันหิน
  paved.band(ring(rw), ring(rw + T.sidewalkWidth), 0.018, (i) => (i % 2 ? PAVE_WARM : 0xf4e2cf))
  paved.band(ring(rw - 0.02), ring(rw + 0.3), 0.036, () => CURB)
  paved.band(ring(-0.3), ring(0.02), 0.036, () => CURB)
  // ลานอิฐวงซ้อน
  const bands = [0, 0.2, 0.36, 0.52, 0.68, 0.84, 0.98]
  for (let k = 0; k < bands.length - 1; k++)
    paved.band(scaled(bands[k]), scaled(bands[k + 1]), 0.024, (i) => ((i + k) % 2 ? BRICK_A : BRICK_B), k === 0 ? 24 : 72)
  paved.band(scaled(0.98), ring(-0.3), 0.024, () => 0xd9b193)
  // ถนนวงแหวน + เส้นประ
  plain.band(ring(0), ring(rw), 0.03, () => ASPHALT)
  plain.band(ring(rw / 2 - 0.09), ring(rw / 2 + 0.09), 0.034, (i) => (i % 3 === 0 ? LINE : null), 90)
  // ถนนแยกไปหาดเลน (ทิศตะวันออกเฉียงเหนือ)
  const spurFrom = L.ringPoint(rw * 0.5, -38)
  const spurBend: XZ = [27.5, -13]
  const spurEnd: XZ = [36, -13]
  plain.strip(spurFrom, spurBend, rw, 0.027, ASPHALT)
  plain.strip([spurBend[0] - 0.8, spurBend[1]], spurEnd, rw, 0.027, ASPHALT)
  plain.dashes(spurFrom, spurBend, 0.18, 0.031, LINE)
  // ลานดินหน้าบ้านยายเนียม
  plain.rect(-24.8, 10.2, -15.2, 13.2, 0.02, DIRT)
  const pavedMesh = paved.build(pavedMaterial, 'paved')
  const plainMesh = plain.build(vertexLambert, 'road')
  root.add(pavedMesh, plainMesh)
  disposables.push(pavedMesh.geometry, plainMesh.geometry)

  // ---------- ของประกอบชิ้นเดียว (รวมเป็น mesh เดียว) ----------
  const fixed = new THREE.Group()
  const glow = new THREE.Group()
  const g = new Builder(glow)
  const b = new Builder(fixed)

  placed(fixed, L.BIG_TREE.at[0], L.BIG_TREE.at[1], 0, (t) => props.bigTree(t, L.BIG_TREE.planterRadius))
  placed(fixed, L.CASSIA.at[0], L.CASSIA.at[1], 0, props.cassiaTree)
  const goodsSets = [
    [0xffd43b, 0xffa73c, 0x8fd04a],
    [0xe5483b, 0xf2622e, 0xffd43b],
    [0xf58ab8, 0xffffff, 0xff7d7d],
    [0x8fd04a, 0xe5483b, 0xffd43b],
  ]
  L.TENTS.forEach((t, i) => placed(fixed, t.at[0], t.at[1], t.rot, (tb) => props.marketTent(tb, t.color, goodsSets[i % goodsSets.length])))
  placed(fixed, L.BUS_STOP.at[0], L.BUS_STOP.at[1], L.BUS_STOP.rot, props.busStop)
  ;[0x2f8fd8, 0xe5483b, 0x3fae6a].forEach((c, i) => placed(fixed, L.BIKES.at[0] - 0.7 + i * 0.7, L.BIKES.at[1], 90 + (i - 1) * 8, (bb) => props.bike(bb, c)))
  ;[0xe5483b, 0xf5f2ec, 0x7d8894].forEach((c, i) => placed(fixed, L.SCOOTERS.at[0], L.SCOOTERS.at[1] - 0.8 + i * 0.8, 70, (sb) => props.scooter(sb, c)))
  L.SEED_TABLES.forEach(([x, z], i) => placed(fixed, x, z, 0, (sb) => props.seedTable(sb, i ? [0xe9dfc4, 0x3a3d42] : [0x9a2f2f, 0xffc93c])))

  // สะพานหินไปสวนกลาง
  const f = L.BRIDGES.farm
  const fz = (f.z0 + f.z1) / 2
  const fl = f.z1 - f.z0
  b.box(0xe6d8c2, 0, -0.5, fz, f.x1 - f.x0 + 0.6, 0.515, fl)
  for (const s of [-1, 1]) {
    b.box(C.cream, s * (f.x1 + 0.15), 0, fz, 0.3, 0.55, fl)
    b.box(C.stone, s * (f.x1 + 0.15), 0.55, fz, 0.4, 0.08, fl)
    for (const z of [f.z0 + 0.2, f.z1 - 0.2]) {
      b.rb(C.cream, s * (f.x1 + 0.15), 0, z, 0.62, 1.3, 0.62, 0.1)
      b.box(C.stone, s * (f.x1 + 0.15), 1.3, z, 0.78, 0.14, 0.78)
    }
  }
  for (const z of [fz - 2, fz + 2]) b.box(C.stone, 0, -1.4, z, f.x1 - f.x0, 1.0, 0.9)
  // สะพานไม้ไปทุ่งลมใต้
  const r = L.BRIDGES.ranch
  const rx = (r.x0 + r.x1) / 2
  const rz = (r.z0 + r.z1) / 2
  b.box(0xc98a4c, rx, -0.3, rz, r.x1 - r.x0 + 1.5, 0.315, r.z1 - r.z0)
  for (const s of [-1, 1]) {
    const z = rz + s * ((r.z1 - r.z0) / 2 + 0.1)
    b.box(0xb5743c, rx, 0.55, z, r.x1 - r.x0 + 0.6, 0.1, 0.1)
    b.box(0xb5743c, rx, 0.3, z, r.x1 - r.x0 + 0.6, 0.08, 0.08)
    for (const x of [r.x0 - 0.2, rx, r.x1 + 0.2]) {
      b.box(0xb5743c, x, -0.6, z, 0.22, 1.5, 0.22)
      b.box(C.cream, x, 0.9, z, 0.3, 0.12, 0.3)
    }
  }
  // ท่าเรือไม้ + เรือหางยาว
  const j = L.BRIDGES.jetty
  const jx = (j.x0 + j.x1) / 2
  b.box(0xc98a4c, jx, -0.3, (j.z0 + j.z1) / 2, j.x1 - j.x0, 0.315, j.z1 - j.z0)
  for (const x of [j.x0, j.x1]) for (const z of [17.2, 19.2, 21.1]) {
    b.box(0x8a5a34, x, -1.0, z, 0.26, 1.5, 0.26, POST)
    b.box(C.cream, x, 0.5, z, 0.28, 0.1, 0.28, POST)
  }
  placed(fixed, 27.3, 19.3, 12, props.longtailBoat, -0.42)
  placed(floating, -11, 20, 0, props.lotusPads, -0.36)
  placed(floating, 10.5, 21, 40, props.lotusPads, -0.36)
  placed(floating, 32.6, 14.6, 80, props.lotusPads, -0.36)
  const floatMaterial = floatingMaterial(water.uTime)
  const floatMesh = new THREE.Mesh(mergeTree(floating), floatMaterial)
  floatMesh.name = 'floating'
  root.add(floatMesh)
  disposables.push(floatMesh.geometry, floatMaterial)
  // ขอบตลิ่งหิน
  const wall = (x0: number, z0: number, x1: number, z1: number) => b.box(0xd4c8b8, (x0 + x1) / 2, -1.0, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.4, 1.04, Math.abs(z1 - z0) + 0.4)
  wall(-140, cn.southZ, cn.eastX, cn.southZ)
  wall(cn.eastX, cn.eastFromZ, cn.eastX, cn.southZ)
  wall(cn.eastX, cn.eastFromZ, cn.farEastX, cn.eastFromZ)
  // เนินเขาฉากหลัง (ไกลนอกเขตเดิน)
  const hills: Hill[] = [[-70, -78, 60, 26, 0x4f9f58], [-22, -92, 70, 30, 0x5fae8a], [30, -84, 64, 24, 0x4f9f58], [82, -80, 58, 28, 0x5fae8a], [-96, -30, 50, 22, 0x5aa860], [100, -24, 52, 22, 0x5aa860], [-98, 34, 48, 18, 0x4f9f58], [100, 40, 50, 18, 0x4f9f58]]
  const hillMesh = softHills(hills)
  root.add(hillMesh)
  disposables.push(hillMesh.geometry, hillMesh.material as THREE.Material)
  // เสาไฟสาย สายไฟ และหลอดไฟประดับ
  const poleTop = 3.5
  const bulbColors = [0xffe08a, 0xffb347, 0xfff3c4, 0xff9ec4]
  const wire = (a: THREE.Vector3, c: THREE.Vector3, sag: number, n: number) => {
    let prev = a
    for (let i = 1; i <= n; i++) {
      const t = i / n
      const p = new THREE.Vector3().lerpVectors(a, c, t)
      p.y -= Math.sin(t * Math.PI) * sag
      b.beam(0x4a4f57, prev.x, prev.y, prev.z, p.x, p.y, p.z, 0.035)
      if (i < n) g.q(bulbColors[i % bulbColors.length], p.x, p.y - 0.1, p.z, 0.2, 0.24, 0.2, BALL_TINY)
      prev = p
    }
  }
  const tops = L.STRING_POLES.map(([x, z]) => {
    b.box(0x8a5a34, x, 0, z, 0.14, poleTop, 0.14)
    b.box(0x5b6470, x, 0, z, 0.3, 0.2, 0.3, POST)
    return new THREE.Vector3(x, poleTop - 0.05, z)
  })
  const crown = new THREE.Vector3(L.BIG_TREE.at[0], props.BIG_TREE_TOP, L.BIG_TREE.at[1])
  tops.forEach((p, i) => {
    wire(p, tops[(i + 1) % tops.length], 0.7, 8)
    const inner = new THREE.Vector3().lerpVectors(p, crown, 0.72)
    inner.y = crown.y
    wire(p, inner, 0.5, 6)
  })
  // หัวไฟถนน (ส่วนเรืองแสง)
  for (const l of L.LAMPS) {
    const a = (l.rot * Math.PI) / 180
    g.q(0xfff0c2, l.at[0] + Math.sin(a) * props.LAMP_HEAD.out, props.LAMP_HEAD.y, l.at[1] + Math.cos(a) * props.LAMP_HEAD.out, 0.36, 0.08, 0.5).rotation.y = a
  }

  const fixedMesh = new THREE.Mesh(mergeTree(fixed), vertexLambert)
  fixedMesh.castShadow = fixedMesh.receiveShadow = true
  fixedMesh.name = 'town-props'
  const glowMesh = new THREE.Mesh(mergeTree(glow), glowMaterial)
  glowMesh.name = 'town-glow'
  root.add(fixedMesh, glowMesh)
  disposables.push(fixedMesh.geometry, glowMesh.geometry)

  // ---------- ของซ้ำ (InstancedMesh) ----------
  const add = (mesh: THREE.InstancedMesh) => {
    root.add(mesh)
    disposables.push(mesh.geometry, mesh)
    return mesh
  }
  add(instanced('street-trees', (t) => props.streetTree(t), L.STREET_TREES.map(([x, z, scale], i) => ({ x, z, scale, rot: i * 70 })), vertexLambert))
  add(instanced('lamps', props.lampPost, L.LAMPS.map((l) => ({ x: l.at[0], z: l.at[1], rot: l.rot })), vertexLambert))
  add(instanced('benches', props.bench, L.BENCHES.map((p) => ({ x: p.at[0], z: p.at[1], rot: p.rot })), vertexLambert))
  add(instanced('planters', props.longPlanter, L.PLANTERS.map(([x, z, w, rot]) => ({ x, z, rot, stretch: w / 2.4 })), vertexLambert))

  // หินและพุ่มดอกไม้ริมตลิ่ง (เว้นหน้าสะพาน ท่าเรือ และเรือนยกพื้น)
  const rocks: Placement[] = []
  const bushes: Placement[] = []
  const blocked = (x: number) => Math.abs(x) < 4.2 || (x > -24.5 && x < -15.5) || (x > 14.5 && x < 26)
  for (let i = 0; i < 46; i++) {
    const x = -33 + i * 1.4 + hash01(i) * 0.6
    if (x > cn.eastX - 1 || blocked(x)) continue
    if (i % 3 !== 1) rocks.push({ x, z: cn.southZ + 0.55 + hash01(i * 7) * 0.3, y: -0.45, rot: hash01(i * 3) * 360, scale: 0.8 + hash01(i * 5) * 0.5 })
    if (i % 2) bushes.push({ x: x + 0.5, z: cn.southZ - 0.75, rot: i * 50, scale: 0.8 + hash01(i * 11) * 0.3, tint: [0xffffff, 0xffe680, 0xffb3d2][i % 3] })
  }
  for (let i = 0; i < 5; i++) rocks.push({ x: cn.eastX + 0.6, z: 13.2 + i * 0.6 + (i > 0 ? 0 : -4.6), y: -0.45, rot: i * 80, scale: 0.9 })
  // พุ่มดอกไม้รอบโคนอาคารและมุมลาน
  const spots: XZ[] = [[-25, -15.8], [-16.5, -15.9], [-12.6, -15.9], [-1.4, -15.9], [4.4, -15.9], [8.6, -15.9], [14.6, -15.9], [19.4, -15.7], [26.4, -15.6], [-26.2, -12.9], [-26.3, 0.2], [-26.3, 9.4], [26.3, -10.6], [26.3, -2.2], [26.2, 7], [-27.4, 12], [27.5, 13.6], [14.2, 12.6], [-13, 14.6]]
  spots.forEach(([x, z], i) => bushes.push({ x, z, rot: i * 40, scale: 0.9 + (i % 3) * 0.12, tint: [0xffb3d2, 0xffffff, 0xffe680][i % 3] }))
  add(instanced('bank-rocks', props.bankRock, rocks, vertexLambert, false))
  add(instanced('flower-bushes', props.flowerBush, bushes, vertexLambert, false))

  // ป่าฉากหลังรอบเมือง (นอกเขตเดิน) + ต้นมะพร้าว
  const forest: Placement[] = []
  const palms: Placement[] = []
  const tree = (x: number, z: number, i: number) => {
    if (i % 6 === 5) palms.push({ x, z, rot: i * 47, scale: 1.1 + hash01(i) * 0.4 })
    else forest.push({ x, z, y: -0.1, rot: i * 61, scale: 1.5 + hash01(i * 3) * 0.9, tint: [0xffffff, 0xd9f0c8, 0xeaffd0, 0xc8e6b4][i % 4] })
  }
  let n = 0
  for (let x = -48; x <= 48; x += 4.1) {
    tree(x + hash01(n) * 1.5, -26.5 - (n % 3) * 2.6, n++)
    tree(x + 2 + hash01(n) * 1.5, -33 - (n % 2) * 3, n++)
    if (Math.abs(x) > 5.5) tree(x + hash01(n) * 1.5, 27 + (n % 3) * 2.6, n++)
  }
  for (let z = -24; z <= 24; z += 4.3) {
    tree(-37.5 - (n % 3) * 2.6, z + hash01(n) * 1.5, n++)
    if (z < -15.5 || (z > -9.5 && z < 6) || z > 14.5) tree(38 + (n % 3) * 2.6, z + hash01(n) * 1.5, n++)
  }
  for (const [x, z] of [[-33, -14.2], [-32.6, 9.6], [-31.5, 13.5], [33, -9.6], [32.8, 6.6], [33.2, -16.4]] as const) tree(x, z, n++ * 6 + 5)
  add(instanced('forest', (t) => props.streetTree(t, false, null), forest, vertexLambert, false))
  add(instanced('palms', props.palm, palms, vertexLambert, false))

  // ของตกแต่งขนาดอาคาร (เจดีย์ ศาลาคาเฟ่)
  for (const d of L.DECOR) {
    const obj = buildings.make(d.asset)
    obj.position.set(d.at[0], 0, d.at[1])
    obj.rotation.y = (d.rot * Math.PI) / 180
    root.add(obj)
    disposables.push({ dispose: () => buildings.dispose(obj) })
  }

  const count = triangleCountOf(root)
  return {
    update: water.update,
    waterTime: water.time,
    waterLevel: () => water.mesh.position.y,
    triangles: () => count,
    dispose() {
      for (const d of disposables) d.dispose()
      root.clear()
    },
  }
}
