// โซน C ทุ่งลมใต้ ตามภาพแบบ art2d/inbox/E-zone-C.png (รอบ blockout): ร้านปศุสัตว์ริมคลอง สะพานไม้ไปเมือง
// โรงวัว+ไซโล+ทุ่งวัว ลานประกวดรั้วขาว+อัฒจันทร์+เสาธง คอกม้า เล้าไก่ ต้นคูน ทางดินวน
//
//   z=−22 ┌│คลอง│ ต้นคูน      ทุ่งวัว ─── โรงวัว  ไซโล          ┐
//         ││    │ ร้านปศุสัตว์              อัฒจันทร์              │
//  D ← ═สะพาน═  ทางดิน   ต้นคูน     ( ลานประกวด )              │
//   z=22  └│    │      คอกม้า+ลานม้า           เล้าไก่+ลานไก่ → E ┘
import type * as THREE from 'three'
import * as props from '../props'
import type { Placement, XZ } from '../scenekit'
import type { Lot } from '../town/layout'
import { Stage, collidersOf, doorsOf, fencePanels, fenceRing, inArea, rectOfArea, type Area, type Decor, type Fixture } from '../zonekit'
import type { ZoneScene } from '../zones'

const SIZE: [number, number] = [64, 44]
const CANAL: Area = [-28, -40, -23, 40]
const BRIDGE: Area = [-28.4, 2, -22.6, 5]
const WATER = [CANAL]

const LOTS: Lot[] = [
  { id: 'ranch', asset: 'ranch', at: [-15, -9], rot: 0 },
  { id: 'barn', asset: 'barn', at: [12, -16], rot: 0 },
  { id: 'stable', asset: 'stable', at: [-7, 9], rot: 0 },
  { id: 'coop', asset: 'coop', at: [20, 13], rot: 0 },
]
const DECOR: Decor[] = [
  { asset: 'silo', x: 22, z: -17, half: [1.5, 1.5] },
  { asset: 'stand', x: 14, z: -5.5, half: [3.2, 1.4] },
]
const ARENA = { x: 14, z: 2, rx: 8, rz: 4.6 }
const FIXTURES: Fixture[] = [
  { x: 5.5, z: -3, half: [0.2, 0.2], build: props.flagPole },
  { x: 22.5, z: -3, half: [0.2, 0.2], build: props.flagPole },
  { x: -1, z: -2, half: [0.9, 0.9], build: props.cassiaTree },
  { x: -9, z: -18, half: [0.9, 0.9], build: props.cassiaTree },
  { x: -25.5, z: 13, y: -0.36, build: props.lotusPads, float: true },
  { x: -25.5, z: -8, y: -0.36, rot: 80, build: props.lotusPads, float: true },
]
// รั้วไม้: ทุ่งวัว ลานม้า ลานไก่ (เว้นช่องประตู)
const FENCES: [XZ, XZ][] = [
  // ทุ่งวัว
  [[-3, -19], [-3, -9]], [[-3, -9], [3, -8]], [[6, -8], [20, -9.5]], [[-3, -19], [5.5, -20.5]],
  // ลานม้า
  [[-12, 12], [-12, 19]], [[-12, 19], [6, 19]], [[6, 19], [6, 11]], [[6, 11], [-2, 11]], [[-12, 12], [-10.5, 11]],
  // ลานไก่
  [[14, 11], [14, 19]], [[14, 19], [27, 19]], [[27, 19], [27, 11]], [[27, 11], [23.5, 11]], [[14, 11], [16.5, 11]],
]
const WHITE_FENCE = fenceRing(ARENA.x, ARENA.z, ARENA.rx, ARENA.rz, 20, 90, 30)
const TREES: [number, number, number][] = [[-19, -17, 1.3], [28, -10, 1.3], [29, 4, 1.2], [-18, 16, 1.3], [9, 21, 1.2], [-30, -14, 1.2], [-30, 14, 1.2], [28.5, -19, 1.3]]
const PALMS: [number, number, number][] = [[-20, -4, 1.1], [-2, -21, 1.2], [29.5, 9, 1.1], [-19.5, 9, 1.1], [10, 9.5, 1]]
const ROCKS: [number, number, number][] = [[-22, 9, 0.8], [-22, -2, 0.8], [-21.5, 18, 1], [30, 20, 1]]
const PATHS: XZ[][] = [
  [[-32, 3.5], [-28.4, 3.5]],
  [[-22.6, 3.5], [-15, 3.5], [-15, -5.4]],
  [[-15, 3.5], [-6, 5], [3, 7.5], [11, 9], [20, 9.2], [30, 8], [32, 8]],
  [[-15, -5.4], [-8, -6], [1.5, -8.2], [4.5, -9]],
  [[3, 7.5], [5, 4], [5.5, 0]],
  [[-6, 5], [-7, 6.5]],
]

function build(root: THREE.Group) {
  const s = new Stage(root)
  s.land(WATER)
  for (const p of PATHS) s.path(p)
  s.patch(20.5, 15, 6, 3.6, 0xdcbb8a) // ลานดินเล้าไก่
  s.patch(-15, -5.6, 4.5, 1.6, 0xe2c48e)
  s.patch(ARENA.x, ARENA.z, ARENA.rx - 0.4, ARENA.rz - 0.4, 0x9fd65a)
  for (const f of FIXTURES) s.place(f)
  for (const d of DECOR) s.decor(d)
  s.bridge(BRIDGE, true)
  const at = (list: [number, number, number][]): Placement[] => list.map(([x, z, scale], i) => ({ x, z, scale, rot: i * 67 }))
  s.many('trees', (t) => props.streetTree(t, false), at(TREES))
  s.many('palms-in', props.palm, at(PALMS))
  s.many('boulders', props.boulder, at(ROCKS))
  s.many('fence', (b) => props.fencePanel(b), fencePanels(FENCES))
  s.many('fence-white', (b) => props.fencePanel(b, 0xf5f2ec), fencePanels(WHITE_FENCE))
  s.backdrop(SIZE, (x, z) => WATER.some((w) => inArea(x, z, w, 1.5)))
  return s.finish()
}

export const RANCH: ZoneScene = {
  id: 'z07-ranch',
  name: 'ทุ่งลมใต้',
  size: SIZE,
  spawn: [-20, 3.5],
  lots: LOTS,
  doors: doorsOf(LOTS, 3.6),
  water: [rectOfArea([-28, -22, -23, BRIDGE[1] - 0.2]), rectOfArea([-28, BRIDGE[3] + 0.2, -23, 22])],
  colliders: collidersOf({
    posts: [...TREES.map(([x, z, k]) => [x, z, 0.6 * k] as const), ...PALMS.map(([x, z]) => [x, z, 0.4] as const), ...ROCKS.map(([x, z, k]) => [x, z, 1.0 * k] as const)],
    fixtures: FIXTURES,
    decor: DECOR,
    fences: [...FENCES, ...WHITE_FENCE],
  }),
  ground: { at: [0, -0.5, 0], half: [33, 0.5, 23] },
  exits: [
    { to: 'z02-riverside', edge: 'west', span: [2, 5] },
    { to: 'z08-mudflat', edge: 'east', span: [6.5, 9.5] },
  ],
  markers: [
    { key: 'to-town', label: 'ไปเมืองทรงคนอง', at: [-30.5, 3.5], range: 4 },
    { key: 'to-beach', label: 'ไปหาดเลน', at: [30.5, 8], range: 4 },
    { key: 'arena', label: 'ลานประกวดสัตว์', at: [ARENA.x, ARENA.z + ARENA.rz + 1], range: 5 },
    { key: 'pasture', label: 'ทุ่งวัว', at: [4.5, -9], range: 4 },
  ],
  hangouts: { buaphan: [-7, 12.5], det: [20, 16.5] },
  plaza: [3, 7.5],
  build,
  conceptCamera: { at: [0, 22, 44], look: [0, 1, -3] },
}
