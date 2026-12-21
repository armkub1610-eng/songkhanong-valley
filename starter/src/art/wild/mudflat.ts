// โซน E หาดเลนปากคลอง ตามภาพแบบ art2d/inbox/E-zone-E.png (รอบ blockout): ป่าโกงกาง หาดเลน ลำธารไหลลงทะเล
// ร้านริมหาด ศาลาท่าเรือ ท่าเรือไม้ยาว เรือเร่ เรือหางยาว เรือเร็ว แพตกปลา ทะเลอยู่ทิศใต้
//
//   z=−20 ┌ ป่า     ทางดิน → D (เหนือ)        ร้านริมหาด     ┐
//         │ โกงกาง   ลำธาร                 หาดทราย    → C (ตะวันออก)
//   z=2   │ หาดเลน ~~~~~~~~~~ [ศาลาท่าเรือ] ~~~~~~~~~~~~~~~~│
//   z=20  └ ทะเล   เรือเร่  เรือ ═ท่าเรือ═ เรือเร็ว แพตกปลา      ┘
import type * as THREE from 'three'
import * as props from '../props'
import { WATER_STYLE } from '../water'
import type { Placement, XZ } from '../scenekit'
import type { Lot } from '../town/layout'
import { MUD, SAND, Stage, collidersOf, doorsOf, inArea, rectOfArea, type Area, type Decor, type Fixture } from '../zonekit'
import type { ZoneScene } from '../zones'

const SIZE: [number, number] = [60, 40]
const SEA: Area = [-140, 2, 140, 140]
const STREAM: Area = [-6, -40, -3, 2]
const WATER = [SEA, STREAM]
const PIER = { x: 6, z0: 1.6, len: 15 }
const RAFT: XZ = [15, 12]

const LOTS: Lot[] = [
  { id: 'beach', asset: 'beach', at: [17, -11], rot: 0 },
  { id: 'dock', asset: 'dock', at: [6, -0.6], rot: 0 },
]
const DECOR: Decor[] = []
const FIXTURES: Fixture[] = [
  { x: PIER.x, z: PIER.z0, build: (b) => props.pier(b, PIER.len, 2.6) },
  { x: RAFT[0], z: RAFT[1], y: -0.4, build: props.raft },
  { x: PIER.x + 4.2, z: 9.8, build: (b) => b.box(0xc98a4c, 0, -0.3, 0, 6, 0.315, 1.6) }, // ทางเชื่อมแพ
  { x: -8, z: 9, y: -0.42, rot: 70, build: (b) => props.longtailBoat(b, 0xffb347) },
  { x: 1.5, z: 6.5, y: -0.42, rot: 80, build: (b) => props.longtailBoat(b, 0xf46aa8) },
  { x: 1.5, z: 11.5, y: -0.42, rot: 80, build: (b) => props.longtailBoat(b, 0x4fc3e8) },
  { x: 19, z: 6, y: -0.4, rot: -70, build: props.speedboat },
  { x: -4.5, z: -1, half: [1.6, 1.2], build: (b) => { b.q(0x8fe3f2, 0, -0.3, 2.4, 2.6, 0.9, 1.2); b.q(0xffffff, 0, -0.35, 3.2, 3, 0.4, 0.8) } }, // น้ำตกเล็กปากลำธาร
]
const TREES: [number, number, number][] = [[-12, -15, 1.3], [0, -16, 1.3], [8, -16, 1.2], [26, -16, 1.4], [27, -4, 1.2], [-1, -8, 1.1]]
const PALMS: [number, number, number][] = [[-9, -11, 1.2], [3, -12, 1.2], [9, -10, 1.1], [25, -13, 1.2], [11, -17, 1.1], [-14, -18, 1.1]]
const ROCKS: [number, number, number][] = [[-7.5, -0.5, 1], [-1.5, -0.5, 1], [-8.5, 1, 0.8], [0, 1, 0.8], [24, 0.5, 0.7]]
const MANGROVES: [number, number, number][] = [
  [-28, -6, 1.1], [-24.5, -8, 1], [-21, -6.5, 1.1], [-17.5, -8, 1], [-27, -11, 1.2], [-22, -12, 1.1], [-17, -12.5, 1], [-26, -2, 1], [-19.5, -3, 0.9], [-13.5, -7.5, 1],
  [26, 0.5, 1], [28.5, -1.5, 1.1], [29, 1.5, 0.9],
]
const PATHS: XZ[][] = [
  [[1.5, -20], [1, -13], [3, -6], [6, -3.2]],
  [[6, -3.2], [12, -6.5], [17, -7.6]],
  [[17, -7.6], [24, -8], [30, -8]],
]

function build(root: THREE.Group) {
  const s = new Stage(root)
  s.waterStyle = WATER_STYLE.sea
  for (const [x, z] of [[-8, 9], [1.5, 6.5], [1.5, 11.5], [19, 6]] as const) s.foam(x, z, 1.3)
  s.land(WATER)
  s.ground.rect(-34, -4.5, 34, 2, 0.012, SAND)
  s.patch(12, -5, 20, 6, SAND, 0.013)
  s.patch(-20, -1.5, 13, 5, MUD, 0.016)
  for (const [x, z, r] of [[-24, 0, 2.2], [-17, -2.5, 1.6], [-21, -4, 1.2]]) s.patch(x, z, r, r * 0.6, 0x8fb8b0, 0.02) // แอ่งน้ำบนเลน
  for (const p of PATHS) s.path(p, 2.2, 0xe9d2a0, 0.022)
  for (const f of FIXTURES) s.place(f)
  for (const d of DECOR) s.decor(d)
  const at = (list: [number, number, number][]): Placement[] => list.map(([x, z, scale], i) => ({ x, z, scale, rot: i * 67 }))
  s.many('trees', (t) => props.streetTree(t, false), at(TREES))
  s.many('palms-in', props.palm, at(PALMS))
  s.many('boulders', props.boulder, at(ROCKS))
  s.many('mangroves', props.mangrove, at(MANGROVES))
  s.backdrop(SIZE, (x, z) => WATER.some((w) => inArea(x, z, w, 1.5)), ['n', 'e', 'w'])
  return s.finish()
}

export const MUDFLAT: ZoneScene = {
  id: 'z08-mudflat',
  name: 'หาดเลนปากคลอง',
  size: SIZE,
  spawn: [1.5, -17],
  lots: LOTS,
  doors: doorsOf(LOTS, 3.2),
  water: [
    rectOfArea([-30, 2.2, PIER.x - 1.5, 20]),
    rectOfArea([PIER.x + 1.5, 2.2, 30, 8.8]),
    rectOfArea([PIER.x + 1.5, 10.8, RAFT[0] - 1.6, 20]),
    rectOfArea([RAFT[0] - 1.6, 13.4, 30, 20]),
    rectOfArea([RAFT[0] + 1.6, 8.8, 30, 13.4]),
    rectOfArea([PIER.x - 1.5, PIER.z0 + PIER.len + 0.2, PIER.x + 1.5, 20]),
    rectOfArea([-6, -20, -3, 2.2]),
  ],
  colliders: collidersOf({
    posts: [...TREES.map(([x, z, k]) => [x, z, 0.6 * k] as const), ...PALMS.map(([x, z]) => [x, z, 0.4] as const), ...ROCKS.map(([x, z, k]) => [x, z, 1.0 * k] as const), ...MANGROVES.map(([x, z, k]) => [x, z, 1.3 * k] as const)],
    fixtures: FIXTURES,
    decor: DECOR,
  }),
  ground: { at: [0, -0.5, 0], half: [31, 0.5, 21] },
  exits: [
    { to: 'z02-riverside', edge: 'north', span: [0, 3] },
    { to: 'z07-ranch', edge: 'east', span: [-9.5, -6.5] },
  ],
  markers: [
    { key: 'to-town', label: 'ไปเมืองทรงคนอง', at: [1.5, -18.5], range: 4 },
    { key: 'to-ranch', label: 'ไปทุ่งลมใต้', at: [28.5, -8], range: 4 },
    { key: 'pier', label: 'ท่าเรือ', at: [6, 8], range: 5 },
    { key: 'fishing', label: 'จุดตกปลา', at: [RAFT[0], RAFT[1]], range: 3 },
    { key: 'shells', label: 'หาดเลน', at: [-20, -1.5], range: 6 },
    { key: 'boat-vendor', label: 'เรือเร่', at: [-3, 1], range: 4 },
  ],
  hangouts: { saeng: [6, 12], june: [12, -2] },
  plaza: [6, -3.2],
  build,
  conceptCamera: { at: [0, 20, 40], look: [0, 1, -2] },
}
