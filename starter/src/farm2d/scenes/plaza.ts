// โซน F ลานเทศกาล (docs/GAME_V5.md ข้อ 2): ลานอิฐโล่งไว้จัดงาน น้ำพุ เวทีเล็ก ป้ายประกาศ แผงตลาดป้ามาเบล บ้านแฮโรลด์ บันไดลงหาดทางใต้
import type { ZoneData } from '../../world/types'
import { box, flower, type Prop } from '../layout'
import { archway, bush, flatOne, glow, Land, lotDoors, lotHouses, lotMarkers, makeScene, rock, run, sceneColliders, thing, tree, zoneFrame, type At, type Lamp, type Lot } from '../scene'

const BOUNDS = box(-34, -22, 34, 24)
/** ที่โล่งสำหรับจัดงาน 26×14 ม. ห้ามวางของ (tests/unit/scenesv5) */
export const PLAZA_OPEN = box(-13, -1, 13, 13)
const LOTS: Lot[] = [
  ['chief', 'b-chief', 'บ้านแฮโรลด์', -23, 1.6, 13.8, 5.5, [-23, 24, -89, -28]],
  ['market', 'b-market', 'แผงตลาดของป้ามาเบล', 23, 0.6, 11.2, 4.4, null],
]
const props: Prop[] = [
  ...lotHouses(LOTS),
  { sprite: 'fountain', at: [-9, -2.2], solid: box(-12.8, -4.8, -5.2, -2.4), sort: -2.4, fade: true, shadow: 'none' },
  // ลายดอกไม้กลางลาน พุ่มล้อมลาน ราวหินชมหาด ซุ้มทางเข้า
  flatOne('medallion', 0, 8.4),
  ...run('hedge', -14, -4, -6.2), ...run('hedge', 5, 14, -6.2), ...run('balustrade', -14.2, -2.4, 15.9), ...run('balustrade', 2.4, 14.2, 15.9),
  ...archway(0, -7.6), thing('signpost', 3.2, -8.8, 0.6, 0.3), thing('signpost', 16.8, 1.2, 0.6, 0.3),
  ...([[-16.6, -1.6], [16.8, -2.2], [-17, 7.6], [17, 9], [-6.6, 17], [6.6, 17]] as At[]).map(([x, z]) => thing('planter', x, z, 1.9, 0.5)),
  // เวทีเล็กเดินขึ้นได้ และป้ายประกาศข้างทางเข้า
  { sprite: 'stage-small', at: [8.6, -2.6], flat: true, shadow: 'none' },
  { sprite: 'notice-board', at: [3.4, -4.6], solid: box(2.4, -4.95, 4.4, -4.65), sort: -4.65, fade: true, shadow: 'round' },
  // ม้านั่งและโคมรอบขอบลาน
  ...([[-14.4, 6.6], [-14.4, 11], [14.4, 8.4], [14.4, 11.6], [-8, 14.7], [8, 14.7]] as At[]).map(([x, z]) => thing('bench-v3', x, z, 1.6, 0.4)),
  ...([[-15, -4.6], [15, -4.6], [-15, 9], [15, 6.4], [-5, 14.8], [5, 14.8], [-2.6, -9.6], [2.6, -15]] as At[]).map(([x, z]) => thing('lamp-post', x, z, 0.4, 0.25)),
  ...([[-15.4, 13.6], [15.4, 13.6], [-6, -7], [13.4, -3.4], [3.6, -3.4]] as At[]).map(([x, z], i) => thing(i % 2 ? 'pot-pink2' : 'pot-fern', x, z, 0.7, 0.3)),
  { sprite: 'stall-sweet', at: [-20.5, 11.6], solid: box(-22, 10.5, -19, 11.5), sort: 11.5, fade: true, shadow: 'round' },
  { sprite: 'stall-fruit', at: [20.5, 11.6], solid: box(19.05, 10.5, 21.95, 11.5), sort: 11.5, fade: true, shadow: 'round' },
  ...([[-19, -10], [-8, -11.6], [8.4, -11.6], [18, -10], [-28.4, 12.4], [28.6, 12.6], [-11, 19], [11.4, 19], [-28.6, -8.6], [29, -7.4]] as At[]).map(([x, z], i) => tree(i % 2 ? 'apple' : 'blossom', x, z)),
  ...([[-26, -9.4], [26, -9], [-24, 17], [24, 17]] as At[]).map(([x, z]) => tree('birch', x, z)),
  ...([[-15.4, 1.4], [-30.6, 1.8], [16.4, 0.6], [30, 0.6], [-17.4, -6.4], [17.4, -6.4], [-4, 18], [4, 18], [-17, 17], [17.4, 17.2], [-29, 8.6], [29.6, 8.8]] as At[]).map(([x, z], i) => bush(i % 3 ? 'bush-flower' : 'bush-yellow', x, z)),
  ...([['barrel-sun', -17.6, 11.6, 1], ['crate-apple', 24, 11.8, 1.6], ['barrel-flower', 17.8, 11.6, 1], ['flower-cart', -25.4, 11.8, 2.2], ['picnic', -22, -7.6, 2.8], ['picnic', 21.4, -7.4, 2.8], ['picnic', -21, 7.6, 2.8], ['bench-v3', 25, 7.6, 1.6]] as [string, number, number, number][]).map(([s, x, z, w]) => thing(s, x, z, w)),
  ...([['daisy', -21, -9], ['lupine', -13, -10.4], ['daisy', -5.4, -12], ['snapdragon', 5.6, -10.6], ['daisy', 13, -10], ['lupine', 21.6, -8.6], ['daisy', -21, 16], ['lupine', -14, 18.4], ['daisy', -7.6, 18.4], ['snapdragon', 7.6, 18.6], ['daisy', 14.6, 18.2], ['lupine', 21, 16], ['hydrangea', -27, 15], ['hydrangea', 27, 15.4]] as [string, number, number][]).map(([s, x, z]) => flower(s, x, z)),
  rock('rock-a', -30, 15.4), rock('rock-b', 30.4, 16),
]
/** บันไดหินลงหาด: ของแบน เดินทับได้ */
const STAIRS: At[] = [[0, 19.4], [0, 22], [0, 24.6]]
props.push(...STAIRS.map(([x, z]): Prop => ({ sprite: 'stairs', at: [x, z], flat: true, shadow: 'none' })))

export const plazaScene = makeScene({
  id: 'z03-plaza',
  atlas: 'plaza',
  bounds: BOUNDS,
  water: [],
  ground: [
    {
      kind: Land.paving,
      areas: [
        { box: box(-16, -6.4, 16, 15.6), radius: 2 },
        { line: [[0, -26], [0, -5]], half: 1.5 }, { line: [[14, 3.4], [38, 3.4]], half: 1.5 }, { line: [[-28, 3.6], [-14, 3.6]], half: 1.4 },
        { box: box(-28.6, 0.6, -17.4, 4), radius: 1 }, { box: box(18, -0.4, 28, 4), radius: 1 }, { box: box(-1.6, 14, 1.6, 30) },
      ],
    },
  ],
  woods: (x, z) => Math.max(-13 - z, z - 20.4, Math.abs(x) - 31.6),
  forest: ['apple', 'birch', 'blossom', 'pine', 'bush-flower', 'birch', 'pine', 'blossom'],
  props,
  lamps: [
    ...LOTS.flatMap(([, , , x, z, w]) => glow(x, z, w)),
    ...props.filter((p) => p.sprite === 'lamp-post').flatMap((p): Lamp[] => [[p.at[0], p.at[1], 84, 62, 0xffd890, 1], [p.at[0], p.at[1], 0, 118, 0xff9a3c, 0.8]]),
    ...props.filter((p) => p.sprite.startsWith('stall-')).map((p): Lamp => [p.at[0], p.at[1], 30, 104, 0xffa040, 0.85]),
    ...[-12.4, -5.6].flatMap((x): Lamp[] => [[x, -2.2, 76, 62, 0xffd890, 1], [x, -2.2, 0, 118, 0xff9a3c, 0.8]]),
  ],
  doors: lotDoors(LOTS),
  seed: 3131,
})
const { water, blocks } = sceneColliders(plazaScene)
export const plazaZone: ZoneData = {
  id: 'z03-plaza',
  name: 'ลานเทศกาล',
  ...zoneFrame(BOUNDS),
  spawn: { at: [0, -10], facing: 0 },
  water,
  blocks,
  plaza: [0, 6],
  plazaSpread: [1.3, 0.6],
  hangouts: { sombat: [-16.6, 4.4], jet: [-20, 4.6], lamiet: [19.4, 2.4], niam: [16.8, 2.8], chan: [-6.4, 0.6], nueng: [-3.6, 9.4], phanadet: [9.4, 7.6], arunee: [4.6, -3.2], pan: [11.4, 1.4], busaba: [-11.4, 9.6], chit: [4.4, 11.8] },
  markers: [
    ...lotMarkers(LOTS),
    { key: 'plaza', label: 'ลานเทศกาล', at: [0, 5], range: 3 },
    { key: 'notice', label: 'ป้ายประกาศ', at: [3.4, -4], range: 3 },
    { key: 'stage', label: 'เวที', at: [8.6, -3], range: 3 },
    { key: 'fountain', label: 'น้ำพุ', at: [-9, -1.6], range: 2.4 },
    { key: 'to-town', label: '↑ ไปเมืองฮันนี่ฮิลล์', at: [0, -19.6], range: 9 },
    { key: 'to-beach', label: '↓ ไปหาดเปลือกหอย', at: [0, 21.6], range: 9 },
    { key: 'to-ranch', label: '→ ไปทุ่งโคลเวอร์', at: [31.6, 3.4], range: 9 },
  ],
  exits: [
    { to: 'z02-riverside', edge: 'north', span: [-1.5, 1.5] },
    { to: 'z08-mudflat', edge: 'south', span: [-1.6, 1.6] },
    { to: 'z07-ranch', edge: 'east', span: [1.9, 4.9] },
  ],
}
