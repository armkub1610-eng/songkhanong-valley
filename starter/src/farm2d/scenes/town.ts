// โซน D เมืองทรงคนอง: ลานอิฐกลางเมืองมีน้ำพุ อาคาร 14 หลังสามแถวหันหน้าเข้าจอ ถนนอิฐเชื่อมทุกประตู คลองและท่าเรือด้านใต้ (แบบจัดวาง 2d-v3/scenes/zone-d-town.png)
import type { ZoneData, ZoneMarker } from '../../world/types'
import { box, flower, type Prop } from '../layout'
import { bush, flatOne, house, Land, lily, makeScene, rock, sceneColliders, thing, tree, type DoorSpot, type Lamp } from '../scene'

const BOUNDS = box(-42, -22, 42, 36)
const CANAL = box(-60, 25, 60, 30)
/** อาคาร: ภาพ จุดยึด ความกว้าง ความลึกตัวชน · ช่องประตู px [ซ้าย ขวา บน ล่าง] (null = หน้าร้านเปิดโล่ง) · ป้ายประตูเลื่อนจากกลาง (ม.) */
const LOTS: [building: string, sprite: string, label: string, x: number, z: number, w: number, deep: number, hole: [number, number, number, number] | null, dx?: number][] = [
  ['radio', 'b-radio', 'สถานีวิทยุและห้องเสียง', -34, -8, 12.5, 6, [-53, -5, -91, -31], -0.9],
  ['clinic', 'b-clinic', 'คลินิก', -20, -8, 12.5, 6, [-9, 27, -104, -35], 0.3],
  ['hall', 'b-hall', 'ศาลากลาง', -1, -8, 16.9, 7, [-20, 31, -102, -46]],
  ['lab', 'b-lab', 'ห้องทดลองดิน', 15, -8, 10.6, 4, [-27, -5, -96, -34], -0.5],
  ['temple', 'b-temple', 'โบสถ์', 31, -8, 13.1, 6, [-25, 23, -106, -31]],
  ['library', 'b-library', 'ห้องสมุดใต้ต้นแอปเปิลทอง', -33, 6.5, 13.8, 6, [-28, 29, -114, -40]],
  ['kitchen', 'b-kitchen', 'ร้านอาหารมาร์ธา', -18.5, 6.5, 11.2, 5.5, [-20, 21, -92, -31]],
  ['florist', 'b-florist', 'ร้านดอกไม้', 15.5, 6.5, 10, 5, [-14, 17, -101, -37]],
  ['grocery', 'b-grocery', 'ร้านของชำ', 29, 6.5, 10.6, 5.5, [-17, 18, -100, -38]],
  ['chief', 'b-chief', 'บ้านแฮโรลด์', -33, 20.5, 13.8, 5.5, [-23, 24, -89, -28]],
  ['smith', 'b-smith', 'โรงตีเหล็กแบรม', -18, 20.5, 11.2, 5, null, 1.2],
  ['market', 'b-market', 'แผงตลาดลานกลาง', 15.5, 20.5, 11.2, 4.4, null],
  ['niam', 'b-niam', 'บ้านยายโรส', 30, 20.5, 12.5, 4, [-3, 34, -122, -46], 0.5],
]
const STREETS: [number, number][][] = [[[-46, -5.5], [46, -5.5]], [[-46, 9.5], [46, 9.5]], [[-41, 23.4], [41, 23.4]]]
const stall = (sprite: string, x: number, z: number, w: number): Prop => ({ sprite, at: [x, z], solid: box(x - w / 2, z - 1.1, x + w / 2, z - 0.1), sort: z - 0.1, fade: true, shadow: 'round', foot: [w / 2, 0.4] })
const pots = (x: number, z: number): Prop[] => [thing('pot-pink', x, z, 0.7, 0.4)]
const props: Prop[] = [
  ...LOTS.map(([, sprite, , x, z, w, deep]) => house(sprite, x, z, w, deep)),
  // ท่าเรือเมืองยื่นลงคลอง: เดินขึ้นจากทางเลียบคลอง
  { sprite: 'b-pier', at: [15, 29.8], sort: 28.6, fade: true, shadow: 'none' },
  { sprite: 'dock', at: [31, 27.7], flat: true, shadow: 'none' },
  { sprite: 'boat', at: [25, 28.4], bob: 1, shadow: 'none' }, { sprite: 'boat', at: [-22, 28.8], bob: 1, shadow: 'none' },
  // ลานกลางเมือง
  { sprite: 'fountain', at: [-1, 4.2], solid: box(-5.7, 1.2, 3.7, 4), sort: 4, fade: true, shadow: 'none' },
  { sprite: 'busstop', at: [-7.4, 20.6], solid: box(-9.5, 19.4, -5.3, 20.4), sort: 20.4, fade: true, shadow: 'none' },
  thing('bike-a', -4, 20.6, 1.6, 0.3), thing('bike-b', -10.6, 20.7, 1.6, 0.3),
  { sprite: 'koon', at: [4.6, 17.2], foot: [1.05, 0.6], fade: true, sway: 1, shadow: 'tree' },
  // แผงลอยรอบลาน: ร่มเหลือง-ฟ้าหน้าถนนเหนือ ขนมและผลไม้ข้างป้ายรถเมล์ ดอกไม้กับโต๊ะขนมฝั่งขวา
  stall('stall-pair', -7.9, 1.6, 4), stall('stall-table', 6.4, 1.4, 2.6), stall('stall-fruit', -8.35, 14.6, 2.95), stall('stall-sweet', -5.4, 14.6, 3), stall('stall-flower', 7.3, 6, 3),
  // ต้นไม้ให้ร่มริมลาน
  tree('mango', -11, 6.4), tree('coconut', 9, -0.6), tree('mango', -10.8, 18.4),
  // ทางเดินกลางจากสะพานถึงน้ำพุ: พุ่มดอกสองข้าง
  ...[12.6, 14.6, 16.6].flatMap((z, i) => [bush(i % 2 ? 'bush-yellow' : 'bush-flower', -3.3, z), bush(i % 2 ? 'bush-flower' : 'bush-yellow', 1, z)]),
  thing('pot-fern', -6.2, 4.6, 0.7, 0.3), thing('pot-fern', 4.2, 4.6, 0.7, 0.3), thing('pot-pink2', -10.4, 2.6, 0.7, 0.3), thing('pot-pink2', 4.2, 1.8, 0.7, 0.3),
  // แปลงดอกไม้มุมลาน
  ...[[-10.8, 2], [-10.8, 13.4], [8.6, 1.6], [-6.6, 17], [-8.6, 17.4]].map(([x, z], i) => bush(i % 2 ? 'bush-yellow' : 'bush-flower', x, z)),
  ...([[-9.4, -1.6], [7.6, -1.6], [-9.4, 7.2], [8.2, 8.2], [8.6, 20], [-26.2, 10.8], [-13, 11.4], [10.4, 11.4], [22.2, 11.4], [-26.9, -3.6], [-11.4, -3.6], [23, -3.6], [-24.9, 22], [22.4, 22]] as [number, number][]).map(([x, z]) => thing('lamp-post', x, z, 0.4, 0.25)),
  ...([[-6.4, 6.8], [3.6, 6.8], [-6.6, -2.2], [4.6, -2.2], [0.9, 19.2], [-3.6, 19.2], [-36, 24.6], [-14, 24.6], [6, 24.6], [24, 24.6]] as [number, number][]).map(([x, z]) => thing('bench-v3', x, z, 1.6, 0.4)),
  // กระถางและพุ่มไม้ล้อมอาคาร
  ...[[-8.8, -7.4], [6.8, -7.4], [9.4, 7], [21.2, 7], [23.2, 7], [34.8, 7], [-12.4, 7], [-24.6, 7], [9.6, 21], [21.6, 21]].flatMap(([x, z]) => pots(x, z)),
  ...([[-26.9, -8], [-12.6, -8.2], [8.8, -8.4], [21.6, -8.4], [23, -8.8], [38.4, -8.2], [-40.6, -8.2], [-40.8, 6], [-25.4, 3.2], [-11.6, 3.6], [9, 3.8], [21.8, 3.4], [35.6, 5.8], [38.4, 6.4], [-40.8, 20.2], [-25.6, 17], [-11.4, 20.4], [22.6, 17.4], [37.4, 20], [39.4, 21]] as [number, number][]).map(([x, z], i) => bush(i % 3 ? 'bush-flower' : 'bush-yellow', x, z)),
  ...([[-39.6, 4.4], [37, 4.4], [39.8, 3.6], [-40.4, 17.6], [38.8, 17.4], [22.2, 1.4], [-25.2, 0.6], [-25, 15.6], [22.4, 15.4], [40, -9.6], [-41, -10]] as [number, number][]).map(([x, z], i) => tree(['mango', 'coconut', 'mango', 'bamboo'][i % 4], x, z)),
  ...([[-5.6, 21.4], [1.8, 21.2]] as [number, number][]).map(([x, z]) => bush('bush-flower', x, z)),
  rock('rock-a', -39.4, 31.4), bush('bush-flower', -10, 31.6), bush('bush-gold', 8, 32), bush('bush-flower', 22.4, 31.6), bush('bush-flower', -28, 31.4), bush('bush-yellow', 35.6, 31.4),
  lily(-34, 27.4), lily(-30, 28.6, true), lily(-12, 27.6), lily(-9.4, 28.6, true), lily(6, 28.2), lily(35.4, 28.4), lily(-17, 26.8, true), lily(38, 27, true),
  ...([[3.2, 18.4], [6.4, 18.2], [2.2, 17.4], [7.6, 17.2], [5, 19]] as [number, number][]).map(([x, z], i) => flatOne(`small@${i % 2}`, x, z)),
  // สวนหลังอาคารสองแถวกลาง: แปลงดอกไม้ โต๊ะปิกนิก และต้นดอกชมพู คั่นทุ่งหญ้าที่เคยโล่ง
  ...([[-36.4, -0.4], [-14.4, -0.2], [12, -0.6], [33.4, -0.2], [-36.6, 13.6], [34, 13.4]] as [number, number][]).map(([x, z]) => tree('blossom', x, z)),
  ...([['picnic', -29.6, -0.6, 2.8], ['flower-cart', -20.4, -0.6, 2.2], ['picnic', 18.4, -0.7, 2.8], ['barrel-sun', 15, -0.9, 1], ['barrel-sun', 27.4, -0.8, 1], ['hives', 30, -0.7, 1.8], ['log-pile', -15.2, 14, 1.6], ['chop-block', -13.2, 14.2, 1], ['wheel', -21.8, 14.2, 1.2], ['sacks', 12.4, 14.2, 1.6], ['crate-apple', 15, 14.3, 1.6], ['hay-stack', 28.8, 14.2, 1.7], ['scarecrow', 31.4, 14, 0.8], ['picnic', -30, 14, 2.8],
    // ริมคลอง: ของขึ้นลงเรือ เว้นทางเดินเลียบน้ำไว้
    ['crate-apple', -30.4, 24.6, 1.6], ['barrel-sun', -32.4, 24.6, 1], ['barrel-flower', -19.8, 24.6, 1], ['grain-sacks', -9.6, 24.6, 2.4], ['barrel-flower', 8.6, 24.6, 1], ['sacks', 21.4, 24.6, 1.6], ['barrel-sun', 35, 24.6, 1], ['log-pile', 37.4, 24.6, 1.6],
    // ขอบถนนอิฐ: กระถางถังไม้และรถเข็นดอกไม้ชิดขอบ กลางถนนเดินได้เต็ม
    ['barrel-flower', -35, -3.2, 1], ['flower-cart', -30.6, -3.3, 2.2], ['barrel-sun', -18.6, -3.2, 1], ['barrel-flower', 13.2, -3.2, 1], ['barrel-sun', 18.4, -3.2, 1], ['barrel-flower', 30.4, -3.2, 1],
    ['barrel-sun', -35, 11.3, 1], ['barrel-flower', -21, 11.3, 1], ['barrel-flower', 16.4, 11.3, 1], ['barrel-sun', 29.4, 11.3, 1]] as [string, number, number, number][]).map(([s, x, z, w]) => thing(s, x, z, w)),
  ...([['lupine', -31.6, -1.4], ['daisy', -27.4, -0.6], ['snapdragon', -24, -1.2], ['daisy', -18.2, -0.8], ['lupine', -17, -1.6], ['hydrangea', -12.4, -1.4], ['daisy', 13.6, -1.4], ['lupine', 20.6, -1], ['snapdragon', 24.6, -1.2], ['daisy', 26, -0.8], ['lupine', 31.8, -1.4], ['daisy', 36.2, -0.8],
    ['daisy', -33.8, 13.4], ['lupine', -27.8, 13.6], ['daisy', -26.4, 14.2], ['snapdragon', -19.6, 13.8], ['daisy', -17.4, 14.2], ['lupine', 10.6, 13.6], ['daisy', 17.4, 14.2], ['lupine', 19.2, 13.8], ['daisy', 25.4, 14.2], ['lupine', 26.8, 13.6], ['snapdragon', 36.4, 14]] as [string, number, number][]).map(([s, x, z]) => flower(s, x, z)),
]
/** พื้นไม้ที่เดินได้เหนือน้ำ: สะพานไปสวน ท่าเรือ และท่าตกปลา */
const DECKS = [box(-2.3, 25, 0.3, 28.8), box(10, 25, 19, 28), box(29.2, 25, 32.8, 27)]

const doors: DoorSpot[] = LOTS.flatMap(([building, , , x, z, , , hole]) => (hole ? [{ building, at: [x, z], hole }] : []))
const lamps: Lamp[] = [
  ...LOTS.flatMap(([, , , x, z, w]): Lamp[] => [[x, z, 70, w * 11, 0xffa63d, 0.5], [x, z, -6, w * 8, 0xff9a3a, 0.35]]),
  ...props.filter((p) => p.sprite === 'lamp-post').flatMap((p): Lamp[] => [[p.at[0], p.at[1], 84, 62, 0xffd890, 1], [p.at[0], p.at[1], 0, 118, 0xff9a3c, 0.8]]),
  ...props.filter((p) => p.sprite.startsWith('stall-')).map((p): Lamp => [p.at[0], p.at[1], 30, 104, 0xffa040, 0.85]),
  ...[-4.4, 2.4].flatMap((x): Lamp[] => [[x, 4.2, 76, 62, 0xffd890, 1], [x, 4.2, 0, 118, 0xff9a3c, 0.8]]), [15, 31, 120, 120, 0xffa63d, 0.6],
]
export const townScene = makeScene({
  id: 'z02-riverside',
  atlas: 'town',
  bounds: BOUNDS,
  water: [{ box: CANAL }],
  ground: [
    {
      kind: Land.paving,
      areas: [
        { line: STREETS[0], half: 2.6 }, { line: STREETS[1], half: 2 }, { line: STREETS[2], half: 1.7 },
        { box: box(-11.6, -7, 9.4, 25), radius: 2 },
        { line: [[-24.9, -5], [-24.9, 23]], half: 0.9 }, { line: [[22.2, -5], [22.2, 23]], half: 1 },
        // หน้าอาคาร: ลานอิฐถึงบันได
        ...LOTS.map(([, , , x, z, w]) => ({ box: box(x - w / 2 + 0.6, z - 1, x + w / 2 - 0.6, z + 2) })),
      ],
    },
    { kind: Land.path, areas: [{ line: [[-1, 30], [-1, 37]], half: 1.2 }] },
  ],
  woods: (x, z) => Math.max(-12 - z, z - 35, Math.abs(x) > 41 ? 0.2 : -9),
  forest: ['mango', 'coconut', 'blossom', 'bamboo', 'mango', 'bush-flower', 'nipa', 'blossom'],
  props,
  bridges: [{ sprite: 'bridge-v', at: [-1, 30.2] }],
  lamps,
  doors,
  roamers: [['dog', [-6, 9, 3, 11.4], 0.8, 0.8], ['hen', [-9.6, 15.6, -4.6, 16.6], 0.6, 0.5], ['chick', [-9.6, 15.6, -4.6, 16.6], 0.7, 0.4]],
  petals: [4.6, 17.2],
  smoke: [[-15.8, 1.2], [-15.2, 14.2], [9.9, 1.4], [12.6, -13]],
  seed: 4242,
})

const { water, blocks } = sceneColliders(townScene, DECKS)
export const townZone: ZoneData = {
  id: 'z02-riverside',
  name: 'เมืองฮันนี่ฮิลล์',
  flat: true,
  center: [(BOUNDS.x0 + BOUNDS.x1) / 2, (BOUNDS.z0 + BOUNDS.z1) / 2],
  size: [BOUNDS.x1 - BOUNDS.x0, BOUNDS.z1 - BOUNDS.z0],
  spawn: { at: [-1, 22.6], facing: 180 },
  water,
  blocks,
  objects: [],
  plots: [],
  plaza: [-1, 7.4],
  plazaSpread: [1.6, 0.7],
  hangouts: {
    // ลานกลาง
    chan: [1.2, 7.4], nueng: [3.6, 9.8], sombat: [-4.4, 8.6], niam: [-7.2, 2.4],
    // ริมคลองและป้ายรถเมล์
    pen: [-9, 15.2], phanadet: [6, 2.2], ploy: [-1, 6.2],
    // หน้าเรือนครัวเพ็ญและถนนเหนือ
    boon: [-22.6, 9.6], arunee: [-3.4, -3.6], tong: [-8.6, 8.8],
    it: [-14.4, 22.4], dao: [11.8, -5], waew: [35.6, -4.8],
    // ลานวัด
    busaba: [6.6, 6.8], phakin: [-29.6, -5], lamiet: [-5.6, 15.4],
    piak: [5, 9.8], hin: [-22, 23.2],
    // ท่าเรือเมือง
    saeng: [12.4, 26.4], rin: [-15, -5], chit: [27, 23.2],
  },
  markers: [
    ...LOTS.map(([building, , label, x, z, , , , dx = 0]): ZoneMarker => ({ key: `door:${building}`, label, at: [x + dx, z + 0.35], action: 'enter', building, range: 4 })),
    { key: 'door:pier', label: 'ท่าเรือเมือง', at: [15, 27.2], action: 'enter', building: 'pier', range: 4 },
    { key: 'plaza', label: 'ลานกลางเมือง', at: [-1, 5.4], range: 3 },
    { key: 'bus', label: 'ป้ายรถเมล์', at: [-7.4, 21.4] },
    { key: 'jetty', label: 'ท่าตกปลา', at: [31, 26.3], action: 'fish' },
    { key: 'to-farm', label: '↓ กลับฟาร์ม', at: [-1, 25], range: 9 },
    { key: 'to-ranch2', label: '→ ไปทุ่งโคลเวอร์', at: [39.6, -5.5], range: 9 },
    { key: 'to-ranch', label: '→ ไปทุ่งโคลเวอร์', at: [39.6, 9.5], range: 9 },
  ],
  exits: [
    { to: 'z01-farm', edge: 'south', line: 28, span: [-2.3, 0.3] },
    // ถนนฝั่งขวาทั้งสองสายไปทุ่งสัตว์เหมือนกัน ไม่มีทางหลง
    { to: 'z07-ranch', edge: 'east', span: [7.6, 11.4] },
    { to: 'z07-ranch', edge: 'east', span: [-7.6, -3.4] },
  ],
}
