// โซน B เนินไผ่ ตามภาพแบบ art2d/inbox/E-zone-B.png (รอบ blockout): ศาลายอดเนิน น้ำตก บ่อน้ำอุ่น ปากเหมือง ถ้ำน้ำแข็ง
// ป่าไผ่ สระบัว+ศาลาบัว ศาลพระภูมิ บ้านช่างไม้ แม่น้ำฝั่งตะวันออก สะพานไม้ไปสวนกลาง
//
//   z=−23 ┌ ศาลายอดเนิน            น้ำตก ══╗            │แม่│
//         │ ป่าไผ่   ปากเหมือง    บ่อน้ำอุ่น  ╚═ แอ่งน้ำ ══│น้ำ│
//         │ ถ้ำน้ำแข็ง        ทางดิน ────────────── สะพาน ═══ → A
//   z=23  └ สระบัว [ศาลาบัว]─ท่า  ศาล   บ้านช่างไม้      │  │
import type * as THREE from 'three'
import * as props from '../props'
import { hash01, type Placement, type XZ } from '../scenekit'
import type { Lot } from '../town/layout'
import { Stage, collidersOf, doorsOf, inArea, rectOfArea, type Area, type Decor, type Fixture } from '../zonekit'
import type { ZoneScene } from '../zones'

const SIZE: [number, number] = [60, 46]
const RIVER: Area = [22, -40, 27, 40]
const POOL: Area = [5, -13.5, 22, -9.5]
const POND: Area = [-40, 13, -6, 40]
const BRIDGE: Area = [21.6, 2, 27.4, 5]
const PIER: Area = [-12, 15.5, -5.6, 17.5]
const WATER = [RIVER, POOL, POND]

const LOTS: Lot[] = [
  { id: 'carpenter', asset: 'carpenter', at: [9, 11], rot: 0 },
  { id: 'mine', asset: 'mine', at: [-15, -5], rot: 0 },
  { id: 'lotus', asset: 'lotus', at: [-14, 16.5], rot: 90 },
]
const DECOR: Decor[] = [
  { asset: 'gazebo', x: -13, z: -18.5, half: [1.6, 1.6] },
  { asset: 'icecave', x: -24, z: 8.5, half: [2.1, 1.5] },
]
const FIXTURES: Fixture[] = [
  { x: 12, z: -17, half: [6.4, 3.4], build: props.waterfall },
  { x: 2, z: -3.5, half: [2.9, 2.9], build: props.hotSpring },
  { x: -3.5, z: 15.5, half: [0.7, 0.7], build: props.shrine },
  { x: -18, z: 19, y: -0.36, build: props.lotusPads },
  { x: -24, z: 16, y: -0.36, rot: 60, build: props.lotusPads },
  { x: -10, z: 21, y: -0.36, rot: 130, build: props.lotusPads },
  { x: 24.5, z: 14, y: -0.36, build: props.lotusPads },
]
// ต้นไม้ใหญ่ ก้อนหิน กอไผ่: [x, z, ขนาด]
const TREES: [number, number, number][] = [[-4, -15, 1.5], [4, -11.5, 1.3], [-6, -6, 1.4], [16, -4, 1.5], [14, 1, 1.2], [-2, 8, 1.3], [16, 17, 1.4], [0, 19, 1.3], [-20, -19, 1.5], [-7, -20, 1.4], [28.5, -10, 1.3], [28.5, 12, 1.3]]
const PALMS: [number, number, number][] = [[1, -18, 1.2], [19, -6, 1.1], [18, 7.5, 1.1], [-9, 10.5, 1.1], [3, 20.5, 1.2], [20, 20, 1.2]]
const ROCKS: [number, number, number][] = [[6, -7.5, 1], [19, -15, 1.3], [3.5, -15, 1.2], [-20, 11, 0.9], [-4, 21.5, 1.1], [12, 20.5, 1], [-27, 3, 1.2], [20.5, -1, 0.8]]
const BAMBOO: [number, number, number][] = (() => {
  const out: [number, number, number][] = []
  for (let i = 0; i < 26; i++) out.push([-28.5 + (i % 4) * 2.3 + hash01(i) * 0.8, -15 + Math.floor(i / 4) * 2.9 + hash01(i * 7) * 0.9, 0.9 + hash01(i * 3) * 0.4])
  return out
})()
const PATHS: XZ[][] = [
  [[21.6, 3.5], [14, 4], [5, 4.5], [-5, 2.5], [-15, -1]],
  [[5, 4.5], [3.5, 0.5]],
  [[-5, 2.5], [-8, -7], [-11, -13], [-13, -16]],
  [[5, 4.5], [0, 10], [-5.6, 16.5]],
  [[0, 10], [9, 14.6], [16, 9], [21.6, 3.5]],
  [[-5, 2.5], [-16, 8], [-22, 11]],
  [[27.4, 3.5], [30, 3.5]],
]

function build(root: THREE.Group) {
  const s = new Stage(root)
  s.land(WATER)
  for (const p of PATHS) s.path(p)
  s.patch(-15, -1.5, 4, 2.6, 0xcdb89a)
  s.patch(-13, -18.5, 4.5, 3.6, 0x9fd65a) // ยอดเนิน
  s.patch(9, 14.2, 5.5, 2, 0xe2c48e)
  for (const f of FIXTURES) s.place(f)
  for (const d of DECOR) s.decor(d)
  s.bridge(BRIDGE, true)
  s.bridge(PIER, true)
  const at = (list: [number, number, number][], y = 0): Placement[] => list.map(([x, z, scale], i) => ({ x, z, y, scale, rot: i * 67 }))
  s.many('trees', (t) => props.streetTree(t, false), at(TREES))
  s.many('palms-in', props.palm, at(PALMS))
  s.many('boulders', props.boulder, at(ROCKS))
  s.many('bamboo', props.bamboo, at(BAMBOO))
  s.backdrop(SIZE, (x, z) => WATER.some((w) => inArea(x, z, w, 1.5)))
  return s.finish()
}

export const HILLS: ZoneScene = {
  id: 'z05-nipa-forest',
  name: 'เนินไผ่',
  size: SIZE,
  spawn: [19, 3.5],
  lots: LOTS,
  doors: doorsOf(LOTS),
  water: [
    rectOfArea([22, -23, 27, BRIDGE[1] - 0.2]),
    rectOfArea([22, BRIDGE[3] + 0.2, 27, 23]),
    rectOfArea(POOL),
    rectOfArea([-30, 13, -6, PIER[1] - 0.2]),
    rectOfArea([-30, PIER[3] + 0.2, -6, 23]),
    rectOfArea([-30, PIER[1] - 0.2, -16.2, PIER[3] + 0.2]),
  ],
  colliders: collidersOf({
    posts: [...TREES.map(([x, z, k]) => [x, z, 0.6 * k] as const), ...PALMS.map(([x, z]) => [x, z, 0.4] as const), ...ROCKS.map(([x, z, k]) => [x, z, 1.0 * k] as const), ...BAMBOO.map(([x, z]) => [x, z, 0.7] as const)],
    fixtures: FIXTURES,
    decor: DECOR,
  }),
  ground: { at: [0, -0.5, 0], half: [31, 0.5, 24] },
  exits: [{ to: 'z01-farm', edge: 'east', span: [2, 5] }],
  markers: [
    { key: 'to-farm', label: 'ไปสวนกลาง', at: [28.5, 3.5], range: 4 },
    { key: 'hotspring', label: 'บ่อน้ำอุ่น', at: [3.5, 0.5], range: 4 },
    { key: 'waterfall', label: 'น้ำตก', at: [12, -8.5], range: 5 },
    { key: 'summit', label: 'ยอดเนิน', at: [-13, -15.5], range: 4 },
    { key: 'icecave', label: 'เหมืองน้ำลด', at: [-23, 11], range: 4 },
    { key: 'lotus-pond', label: 'สระบัว', at: [-5.6, 16.5], range: 4 },
  ],
  hangouts: { krit: [9, 15], bua: [-10.5, 16.5] },
  plaza: [5, 4.5],
  build,
  conceptCamera: { at: [0, 22, 44], look: [0, 1, -3] },
}
