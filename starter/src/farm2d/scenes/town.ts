// โซน D เมืองฮันนี่ฮิลล์ (docs/GAME_V5.md ข้อ 2): ถนนอิฐวนเป็นสี่เหลี่ยมหนึ่งวง กลางวงเป็นสนามหญ้าร่มไม้กับต้นแอปเปิลทอง
// แถวเหนือ 6 หลังหันลงถนนเหนือ แถวใต้ 5 หลังหันลงถนนใต้ · เข้าจากฟาร์มทางขวาบน ลงใต้ไปลานเทศกาล
import type { ZoneData } from '../../world/types'
import { box, flower, type Prop } from '../layout'
import { archway, bush, flatOne, glow, Land, lotDoors, lotHouses, lotMarkers, makeScene, rock, run, sceneColliders, thing, tree, zoneFrame, type At, type Lamp, type Lot } from '../scene'

const BOUNDS = box(-46, -23, 46, 28)
/** ถนนวน (ต้องตรงกับ townLoop ใน docs/map-v5.json) */
const LOOP = { west: -28, east: 28, north: -5.5, south: 16 }
const NORTH: Lot[] = [
  ['library', 'b-library', 'ห้องสมุดใต้ต้นแอปเปิลทอง', -34, -8.2, 13.8, 6, [-28, 29, -114, -40]],
  ['grocery', 'b-grocery', 'ร้านของชำ', -19.9, -8.2, 10.6, 5.5, [-17, 18, -100, -38]],
  ['clinic', 'b-clinic', 'คลินิก', -6.4, -8.2, 12.5, 6, [-9, 27, -104, -35], 0.3],
  ['lab', 'b-lab', 'ห้องทดลองดิน', 7.8, -8.2, 11.6, 4, [-27, -5, -96, -34], -0.5],
  ['radio', 'b-radio', 'สถานีวิทยุและห้องเสียง', 22, -8.2, 12.5, 6, [-53, -5, -91, -31], -0.9],
  ['smith', 'b-smith', 'โรงตีเหล็กแบรม', 35.6, -8.2, 11.2, 5, null, 1.2],
]
const SOUTH: Lot[] = [
  ['temple', 'b-temple', 'โบสถ์', -37, 13.2, 13.1, 6, [-25, 23, -106, -31]],
  ['florist', 'b-florist', 'ร้านดอกไม้', -15.6, 13.2, 10, 5, [-14, 17, -101, -37]],
  ['kitchen', 'b-kitchen', 'ร้านอาหารมาร์ธา', 0, 13.2, 11.2, 5.5, [-20, 21, -92, -31]],
  ['hall', 'b-hall', 'ศาลากลาง', 16.8, 13.2, 16.9, 7, [-20, 31, -102, -46]],
  ['niam', 'b-niam', 'บ้านยายโรส', 37, 13.2, 12.5, 4, [-3, 34, -122, -46], 0.5],
]
const LOTS = [...NORTH, ...SOUTH]
const APPLE: At = [0, 3.4]
const stall = (sprite: string, x: number, z: number, w: number): Prop => ({ sprite, at: [x, z], solid: box(x - w / 2, z - 1.1, x + w / 2, z - 0.1), sort: z - 0.1, fade: true, shadow: 'round' })
const list = (rows: [string, number, number, number][]): Prop[] => rows.map(([s, x, z, w]) => thing(s, x, z, w))
const props: Prop[] = [
  ...lotHouses(LOTS),
  // สนามหญ้ากลางวง: ต้นแอปเปิลทอง ม้านั่งใต้ร่ม
  { sprite: 'gold', at: APPLE, foot: [1.05, 0.6], fade: true, sway: 1, shadow: 'tree' },
  ...([[-4.4, 4.6], [3.8, 4.6], [-14.6, 1.6], [14.8, 1.6], [-23.4, 3], [22, 3], [-30.6, 19.2], [-9, 19.2], [9, 19.2], [30.6, 19.2]] as At[]).map(([x, z]) => thing('bench-v3', x, z, 1.6, 0.4)),
  ...([[-19, -0.4], [-11, -0.6], [12, -0.4], [19.4, -0.6]] as At[]).map(([x, z]) => tree('blossom', x, z)),
  ...([[-24.4, 7.4], [24.6, 1], [-32.6, 1], [-42, 2.4], [33.2, 0.8], [42, 2.2]] as At[]).map(([x, z], i) => tree(i % 2 ? 'birch' : 'apple', x, z)),
  ...([[-37.6, 4], [37.6, 4]] as At[]).map(([x, z]) => tree('blossom', x, z)),
  stall('stall-table', -20.4, 4.8, 2.6), stall('stall-pair', 13.2, 4.6, 4), stall('stall-flower', -9.8, 4.8, 3),
  ...list([['picnic', -15.6, 4.6, 2.8], ['picnic', 19.4, 2, 2.8], ['barrel-sun', -2.6, -2, 1], ['barrel-flower', 2.6, -2, 1], ['flower-cart', -24, -1.4, 2.2], ['crate-apple', 23.6, -1.6, 1.6]]),
  // พุ่มตัดแต่งล้อมสนาม เว้นช่องเดินเข้ากว้างสามช่วง และกระบะดอกไม้ริมถนน
  ...([[-23.6, -15.6, -2.2], [-9.6, -3.6, -2.2], [3.6, 9.6, -2.2], [16.6, 23.6, -2.2], [-37, -32, -2.2], [32, 37, -2.2]] as [number, number, number][]).flatMap(([a, b, z]) => run('hedge', a, b, z)),
  ...([[-24.4, 13.2], [-7.6, 12.6], [7, 12.6], [26.4, 13.2], [-29, 19], [15.6, 19], [27, 19]] as At[]).map(([x, z]) => thing('planter', x, z, 1.9, 0.5)),
  ...archway(0, 22.6), thing('signpost', 3.2, 19.4, 0.6, 0.3), thing('signpost', 38, -2.6, 0.6, 0.3),
  // โคมสองข้างถนนวน
  ...([[-25.8, -2.9], [-13.4, -2.9], [-6.8, -2.9], [7.2, -2.9], [14.8, -2.9], [25.8, -2.9], [-40.6, -2.9], [40.6, -2.9], [-30.2, 5], [30.2, 5], [-25.8, 10.6], [26.6, 5.6], [-42, 18.7], [-22, 18.7], [-4.4, 18.7], [5, 18.7], [22, 18.7], [42, 18.7]] as At[]).map(([x, z]) => thing('lamp-post', x, z, 0.4, 0.25)),
  // กระถางและพุ่มข้างอาคาร
  ...([[-26.4, -8], [-13.8, -8], [1.2, -8], [14.7, -8], [28.9, -8], [-21.8, 13], [-9.4, 13], [27, 9.4], [29.6, 12.8], [-29.8, 12.6]] as At[]).map(([x, z], i) => thing(i % 2 ? 'pot-pink' : 'pot-pink2', x, z, 0.7, 0.4)),
  ...([[-42, -8.2], [42.4, -8.4], [-44, 12.6], [44, 12.8], [-33, 4.4], [33.4, 4.6], [-5.2, 0.6], [4.7, 0.9], [-22, 8.6]] as At[]).map(([x, z], i) => bush(i % 3 ? 'bush-flower' : 'bush-yellow', x, z)),
  ...([['daisy', -23, 0.4], ['lupine', -16.6, -1.2], ['daisy', -13, 1], ['snapdragon', -8.4, -1.4], ['daisy', 2.6, -1], ['lupine', 9.8, -1.2], ['daisy', 16, -1.4], ['snapdragon', 21.6, 0], ['daisy', -5.6, 2.6], ['lupine', 4.4, 2.4], ['daisy', -17.8, 6.2], ['hydrangea', -36, 1.6], ['hydrangea', 36, 1.4], ['daisy', -40, 5.6], ['daisy', 40.4, 5.6], ['lupine', -34.6, -1], ['lupine', 35, -1.2],
    ['daisy', -38, 20.4], ['lupine', -26, 20.6], ['daisy', -14, 20.4], ['snapdragon', 13, 20.6], ['daisy', 25, 20.4], ['lupine', 37, 20.6]] as [string, number, number][]).map(([s, x, z]) => flower(s, x, z)),
  ...([[-2.8, 4.2], [0.6, 4.8], [2, 4], [-3, 2.8], [3, 3]] as At[]).map(([x, z], i) => flatOne(`small@${i % 2}`, x, z)),
  // ใต้ถนนใต้: ป้ายรถเมล์ สวนแนวยาวก่อนถึงป่า
  { sprite: 'busstop', at: [-13.6, 20.4], solid: box(-15.7, 19.2, -11.5, 20.2), sort: 20.2, fade: true, shadow: 'none' },
  thing('bike-a', -17.6, 20.2, 1.6, 0.3), thing('bike-b', -19.6, 20.4, 1.6, 0.3),
  ...([[-34, 21.4], [-24, 21.6], [-6, 21.6], [7, 21.6], [17, 21.4], [27, 21.6], [35, 21.4]] as At[]).map(([x, z], i) => tree(['apple', 'blossom', 'birch'][i % 3], x, z)),
  ...([[-40, 21], [-29, 21.2], [-4.6, 20.6], [4.8, 20.8], [12.4, 21.4], [21.6, 21], [31, 21.2], [40, 21]] as At[]).map(([x, z], i) => bush(i % 3 ? 'bush-flower' : 'bush-gold', x, z)),
  ...list([['barrel-sun', -6.2, 19, 1], ['barrel-flower', 6.8, 19, 1], ['crate-apple', 19, 19.4, 1.6], ['flower-cart', -25.6, 19.4, 2.2]]),
  rock('rock-a', -43, 20.6), rock('rock-b', 43.4, 20.6),
]
export const townScene = makeScene({
  id: 'z02-riverside',
  atlas: 'town',
  bounds: BOUNDS,
  water: [],
  ground: [
    {
      kind: Land.paving,
      areas: [
        { line: [[-42, LOOP.north], [52, LOOP.north]], half: 2 }, { line: [[-43, LOOP.south], [43, LOOP.south]], half: 2 },
        { line: [[LOOP.west, LOOP.north], [LOOP.west, LOOP.south]], half: 1.5 }, { line: [[LOOP.east, LOOP.north], [LOOP.east, LOOP.south]], half: 1.5 },
        { line: [[0, LOOP.south], [0, 34]], half: 1.5 },
        ...LOTS.map(([, , , x, z, w]) => ({ box: box(x - w / 2 + 0.6, z - 1, x + w / 2 - 0.6, z + 2) })),
      ],
    },
  ],
  woods: (x, z) => Math.max(-12.4 - z, z - 22.6, Math.abs(x) > 44.6 ? 0.8 : -9),
  forest: ['apple', 'birch', 'blossom', 'pine', 'birch', 'bush-flower', 'pine', 'blossom'],
  props,
  lamps: [
    ...LOTS.flatMap(([, , , x, z, w]) => glow(x, z, w)),
    ...props.filter((p) => p.sprite === 'lamp-post').flatMap((p): Lamp[] => [[p.at[0], p.at[1], 84, 62, 0xffd890, 1], [p.at[0], p.at[1], 0, 118, 0xff9a3c, 0.8]]),
    ...props.filter((p) => p.sprite.startsWith('stall-')).map((p): Lamp => [p.at[0], p.at[1], 30, 104, 0xffa040, 0.85]),
  ],
  doors: lotDoors(LOTS),
  roamers: [['dog', [-24, 1.8, -17, 3.6], 0.8, 0.8], ['hen', [15, 5.4, 22, 5.9], 0.6, 0.5], ['chick', [15, 5.2, 22, 5.9], 0.7, 0.4]],
  petals: APPLE,
  smoke: [[2.7, 7.9], [38.4, -14.5], [-21.2, 8.1], [5.4, -13.2]],
  seed: 4242,
})
const { water, blocks } = sceneColliders(townScene)
export const townZone: ZoneData = {
  id: 'z02-riverside',
  name: 'เมืองฮันนี่ฮิลล์',
  ...zoneFrame(BOUNDS),
  spawn: { at: [40, -5.5], facing: -90 },
  water,
  blocks,
  plaza: [0, 16.4],
  plazaSpread: [2.6, 0.18],
  hangouts: {
    // ใต้ต้นแอปเปิลทองและสนามกลางวง
    ploy: [0.6, 5.4], chan: [-12.4, 3], nueng: [-17.6, 2.4], niam: [10.4, 3], sombat: [16.8, 3.4], lamiet: [-33.4, 17.2], phanadet: [-13.6, 21.2],
    // หน้าร้านแถวเหนือ
    dao: [-30.4, -5], waew: [-38, -5], ing: [-10, -5], rin: [-3.4, -4.6], phakin: [-41, 16.4], piak: [31.6, -5], hin: [38.6, -4.6], boon: [33.6, -3.9], it: [28, -1],
    // หน้าร้านแถวใต้
    pen: [4.8, 14.8], arunee: [-4.2, 14.8], tong: [3.6, 17.4], chit: [-3.6, 17.4], busaba: [-19.4, 15], nuan: [-12, 15], pan: [11.6, 15],
  },
  markers: [
    ...lotMarkers(LOTS),
    { key: 'apple', label: 'ต้นแอปเปิลทอง', at: [0.4, 4.6], range: 3 },
    { key: 'bus', label: 'ป้ายรถเมล์', at: [-13.6, 21], range: 3 },
    { key: 'to-farm', label: '→ กลับฟาร์ม', at: [43.4, -5.5], range: 9 },
    { key: 'to-plaza', label: '↓ ไปลานเทศกาล', at: [0, 25.6], range: 9 },
  ],
  exits: [
    { to: 'z01-farm', edge: 'east', span: [-7.5, -3.5] },
    { to: 'z03-plaza', edge: 'south', span: [-1.5, 1.5] },
  ],
}
