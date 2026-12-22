// โซน E หาดเปลือกหอย (docs/GAME_V5.md ข้อ 2): บันไดลงจากลานเทศกาล ร้านริมหาด ท่าเรือเมือง เรือสินค้า จุดตกปลาสองจุด และหาดเลนข้ามลำธาร
import type { ZoneData } from '../../world/types'
import { box, flower, type Prop } from '../layout'
import { bush, flatOne, glow, house, Land, makeScene, rail, rock, sceneColliders, thing, tree, zoneFrame, type At, type Lamp } from '../scene'

const BOUNDS = box(-36, -22, 34, 24)
const DECKS = [box(1.7, 7, 4.3, 18.4), box(8, -6.95, 14, -4.85), box(-22.8, 8, -19.2, 12), box(-14, 11, -5, 14.8)]
const props: Prop[] = [
  house('b-beach', -13, -3, 15, 5),
  { sprite: 'b-boat', at: [10.2, 15.6], bob: 1, shadow: 'none' },
  // ท่าเรือเมือง: เรือนไม้บนเสา เดินขึ้นจากหาด
  { sprite: 'b-pier', at: [-9, 16.6], sort: 15.4, fade: true, shadow: 'none' },
  ...([[1.5, -17.4], [1.5, -20], [1.5, -22.4]] as At[]).map(([x, z]): Prop => ({ sprite: 'stairs', at: [x, z], flat: true, shadow: 'none' })),
  { sprite: 'dock', at: [-21, 12.5], flat: true, shadow: 'none' },
  { sprite: 'boat', at: [-29, 14.6], bob: 1, shadow: 'none' }, { sprite: 'boat', at: [22, 16], bob: 1, shadow: 'none' },
  thing('coconut-basket', -20.6, -1.6, 1.3, 0.5),
  thing('umbrella', -3, 3.4, 2.1, 0.7), thing('umbrella', -27, 3.6, 2.1, 0.7), thing('bench', -8, 5.4, 1.6, 0.4),
  // บนทราย: มะพร้าว กอหญ้าเนินทราย ผักบุ้งทะเล · สนอยู่บนหญ้าเท่านั้น
  ...([[-23.6, -3], [-30.6, 0.6], [-4.4, -2.4], [-33, 6], [5.8, 2.4], [-23.4, 5.4]] as At[]).map(([x, z]) => tree('palm', x, z)),
  ...([[-28.6, -7], [6, -9]] as At[]).map(([x, z]) => tree('pine', x, z)),
  ...([[-33.4, 2.6], [-29, 1.6], [-32.4, 7.6], [-25.6, 1.8], [-24.8, 9.8], [-1.6, 4], [7.6, 3.4], [6.8, 9.8], [2.6, 2.4], [-14.4, 11], [-6.2, 2.6]] as At[]).map(([x, z]) => flower('dune', x, z)),
  ...([[-31, 5.2], [-17.6, 3], [-3.2, 8.4], [3.4, 5], [-26.4, 10.6], [-11.4, 0.8]] as At[]).map(([x, z]) => flatOne('beachvine', x, z)),
  ...([[17.4, -9.6], [22.6, -11.4], [28.4, -9.4], [19, -1.4], [30, -2.4], [25.4, 3.4], [16.8, 5.4], [31, 5.6]] as At[]).map(([x, z], i) => tree(i % 2 ? 'willow' : 'birch', x, z)),
  ...([[14.6, -10.6], [32, -12]] as At[]).map(([x, z]) => tree('willow', x, z)),
  ...([[17, -4.4], [21.4, 1.8], [27.4, -5.6], [22.8, 7], [29.6, 1.6]] as At[]).map(([x, z]): Prop => ({ sprite: 'crab', at: [x, z], flat: true, shadow: 'none' })),
  ...([[-31, 9], [-26, 8.2], [-16, 8.8], [-13, 7.4], [-9.4, 9], [-5.6, 8], [-1, 8.8], [6.6, 8.4], [-18, 5.6], [-29, 6.4], [0.4, 5.6], [-10.6, 3.6]] as At[]).map(([x, z], i) => flatOne(['shell-a', 'shell-d', 'starfish', 'shell-c', 'shell-b'][i % 5], x, z)),
  ...([[-21.6, -3.6], [-5.2, -3.4], [-22.4, -7.4], [-4, -7], [3.6, -5], [5.4, -4], [-1.4, -8], [6.6, -13], [-6, -11.4], [-14, -11.6], [-22, -11.4], [-30, -10.6], [-33, -3.6]] as At[]).map(([x, z], i) => bush(['bush-flower', 'bush-yellow', 'bush-flower', 'wild'][i % 4], x, z)),
  // ของแต่งสวน v4: รังผึ้งฟางหลังร้าน ถังข้างร้าน รั้ว ดอกไม้ และกกริมคลอง
  ...rail(-29.4, -23.2, -6.8), ...rail(3, 7.4, -11.1),
  thing('hive-straw', -26.6, -8.4, 1.2), thing('hive-straw', -25, -9, 1.2), thing('hive-straw', -26, -10, 1.2), thing('hive-straw', 5.2, -9, 1.2), thing('hive-straw', 4.2, -10.2, 1.2),
  thing('barrel', -21.8, -5, 0.8), thing('barrel', -4.2, -4.6, 0.8), thing('barrel-flower', -21.8, -0.9, 0.9), thing('barrel-flower', -5.2, -0.4, 0.9), thing('barrel', 0.6, 6.8, 0.8), thing('barrel', 5.2, 7, 0.8), thing('barrel-flower', -0.4, -8.6, 0.9),
  thing('hydrangea', -2.6, -5.6, 1.2), thing('hydrangea', -23.6, -5.6, 1.2), thing('hydrangea', 4.6, -7.6, 1.2), thing('hydrangea', -29.4, -7.6, 1.2),
  ...([['daisy', -1.6, -6.4], ['lupine', -2.8, -7.4], ['daisy', -0.4, -10], ['snapdragon', -1.6, -11], ['daisy', -5, -9], ['lupine', -8.4, -9.4], ['daisy', -11.4, -10], ['snapdragon', -16.8, -10], ['daisy', -19.6, -9], ['lupine', -23.6, -9.6], ['daisy', -27.8, -9.6], ['lupine', -28.2, -11],
    ['daisy', 3.6, -8.4], ['lupine', 6, -7.6], ['daisy', 6.4, -10.2], ['snapdragon', 3.4, -11.6], ['daisy', 4, -3.4], ['lupine', 6.6, -3.6], ['daisy', 7.4, -4.2], ['daisy', -26.6, -5.8], ['snapdragon', -31, -7], ['lupine', -33, -8], ['daisy', -32, -2.6], ['lupine', 3.8, -13.4], ['daisy', -2, -13.4], ['daisy', 15.4, -12.6], ['lupine', 14.6, -13.6]] as [string, number, number][]).map(([s, x, z]) => flower(s, x, z)),
  ...([[9, -13], [8.8, -10.6], [8.8, -8], [8.9, -3], [9, 0.6], [8.6, 3.4], [13.2, -10], [13.2, -2.4], [13, 1.6], [12.6, 6], [13.4, 9.4], [-33.6, 10.8], [-31.8, 11.2], [-15.4, 11], [-13.6, 11.2], [18, 9.4], [24, 9], [30, 9.4]] as At[]).map(([x, z]) => flower('cattail', x, z)),
  rock('rock-a', -24.6, -0.6), rock('rock-b', 6.6, 4.8), rock('rock-a', -32.6, 9.4), rock('rock-b', 7.4, 0.6), rock('rock-a', 15, -8),
  // ผ้าปูใต้ร่ม ปราสาททราย ราวตากอวนข้างท่าเรือ ป้ายชี้ทาง
  flatOne('towel', -4.8, 5.6), flatOne('towel', -8, 9.2), flatOne('towel', -18.4, 8.2), thing('sandcastle', -12.6, 9.2, 1.6, 0.5), thing('sandcastle', -27.6, 8.6, 1.6, 0.5),
  thing('net-rack', -17.2, 10.4, 2.4, 0.3), thing('net-rack', 7, 5.4, 2.4, 0.3), thing('net-rack', 25.6, 0.2, 2.4, 0.3), thing('signpost', -0.8, -12.4, 0.6, 0.3), thing('signpost', -2.8, 9.8, 0.6, 0.3),
  // หาดทรายกลาง: กระดานโต้คลื่น โต๊ะปิกนิก ลังผลไม้ และโคมไม้ · หาดเลน: ขอนไม้ กก หิน และลังของคนเก็บหอย
  tree('blossom', -17.6, -9.4), tree('blossom', -9.6, -12), tree('blossom', 5, -13.6), tree('blossom', 27.6, -12.4),
  ...([['surfboard', -20.2, 1.2, 0.7], ['surfboard', -21.3, 1.6, 0.7], ['picnic', -15.4, 5.2, 2.8], ['umbrella', -20.6, 6.6, 2.1], ['crate-apple', -11.4, 6.6, 1.6], ['barrel-sun', -27.8, -0.2, 1], ['log-pile', -31.6, 3.4, 1.6], ['chop-block', -30.4, 5.3, 1.1], ['surfboard', 7.4, 7.6, 0.7], ['sacks', -1, 7.4, 1.5], ['picnic', -0.2, 1.2, 2.8],
    ['lamp-wood', -24.6, 7.6, 0.5], ['lamp-wood', 5.4, 8.9, 0.5], ['lamp-wood', -5.6, 9, 0.5], ['lamp-wood', 14.4, -7.4, 0.5],
    ['crate-apple', 19.6, -6.6, 1.6], ['barrel', 21.2, -6.8, 0.8], ['log-pile', 21.6, -0.4, 1.6], ['wheel', 28, 4.2, 1.3], ['barrel', 14.6, 3.6, 0.8]] as [string, number, number, number][]).map(([s, x, z, w]) => thing(s, x, z, w)),
  ...([[16.6, -1.8], [17.6, 1.8], [20.4, 4.4], [24.6, -3.4], [28.4, 7.4], [22, -9.4], [31.4, -6.6], [19.6, 7.2], [26.6, 1.4]] as At[]).map(([x, z]) => flower('cattail', x, z)),
  rock('rock-a', 18.8, 3.4), rock('rock-b', 27, -1.8), rock('rock-a', 24.4, 6.4), rock('rock-b', 15.8, 8.2), rock('rock-a', 21.4, -3.2),
  ...([[17.8, -2.8], [23.4, -5], [26, 7.6], [30.6, 4]] as At[]).map(([x, z]): Prop => ({ sprite: 'crab', at: [x, z], flat: true, shadow: 'none' })),
]
export const beachScene = makeScene({
  id: 'z08-mudflat',
  atlas: 'beach',
  bounds: BOUNDS,
  water: [
    { box: box(-70, 12, 70, 60) }, { line: [[-34, 13], [-24, 11.6], [-12, 13], [2, 11.4], [12, 12.4], [24, 11], [36, 12]], half: 1.5 },
    { line: [[17, -30], [14, -16], [11, -11], [11, -1], [10, 5], [11, 14]], half: 1.7 },
  ],
  ground: [
    { kind: Land.sand, areas: [{ box: box(-60, -1.6, 9.6, 40), radius: 2 }, { line: [[-24, -2], [-2, -2]], half: 1.6 }] },
    { kind: Land.mud, areas: [{ box: box(12, -8, 60, 40), radius: 3 }, { box: box(16, -14, 60, 0), radius: 3 }] },
    { kind: Land.path, areas: [{ line: [[1.5, -25], [1.5, -10], [0.6, -5.9], [-1.4, -2.4]], half: 1.2 }, { line: [[0.6, -5.9], [16, -5.9]], half: 1 }, { line: [[-29, -4.2], [-25.6, -2]], half: 1.2 }] },
  ],
  woods: (x, z) => Math.max(-14.4 - z, Math.min(x - 32.4, 8 - z), Math.min(-33.8 - x, 6 - z)),
  forest: ['pine', 'birch', 'willow', 'apple', 'bush-flower', 'pine', 'willow'],
  props,
  ducks: [[10.7, -1.8], [10.9, 2.2], [9.9, 5.4]],
  bridges: [{ sprite: 'bridge@0', at: [11, -3.85] }, { sprite: 'bridge-v', at: [3, 18.8] }, { sprite: 'bridge-v', at: [3, 14.4] }],
  lamps: [...props.filter((p) => p.sprite === 'lamp-wood').map((p): Lamp => [p.at[0] + 0.6, p.at[1], 58, 90, 0xffc46a, 0.85]), ...glow(-13, -3, 14), [10.2, 15.6, 70, 110, 0xffb347, 0.6], [3, 18, 20, 70, 0xffd27a, 0.5]],
  roamers: [['hen', [-31, -2, -26, 1], 0.5, 0.6]],
  seed: 8181,
})
const { water, blocks } = sceneColliders(beachScene, DECKS)
export const beachZone: ZoneData = {
  id: 'z08-mudflat',
  name: 'หาดเปลือกหอย',
  ...zoneFrame(BOUNDS),
  spawn: { at: [1.5, -10], facing: 0 },
  water,
  blocks,
  plaza: [-11, 1.6],
  plazaSpread: [1.1, 0.3],
  hangouts: { rin: [-11.6, 9.6], chit: [-6, 10.4], natee: [2.2, 9.4], saeng: [-20.4, 9.4], june: [18, -5.6], sampao: [2.4, 14.4], khram: [-10, -1.4] },
  markers: [
    { key: 'door:beach', label: 'ร้านริมหาด', at: [-14, -2.4], action: 'enter', building: 'beach', range: 4 },
    { key: 'door:boat', label: 'เรือสินค้ากัปตันแซม', at: [3.3, 15.4], action: 'enter', building: 'boat', range: 4 },
    { key: 'door:pier', label: 'ท่าเรือเมือง', at: [-9, 14], action: 'enter', building: 'pier', range: 4 },
    { key: 'pier', label: 'ท่าเรือ', at: [3, 18], action: 'fish' },
    { key: 'fishing', label: 'จุดตกปลา', at: [-21, 11.3], action: 'fish' },
    { key: 'shells', label: 'หาดเปลือกหอย', at: [20, -5.4], range: 4 },
    { key: 'to-plaza', label: '↑ ไปลานเทศกาล', at: [1.5, -20], range: 9 },
  ],
  exits: [
    { to: 'z03-plaza', edge: 'north', span: [0.1, 2.9] },
  ],
  forage: [[-30, 3.4], [-15, 6.4], [-24, 8.6], [16.4, 1.4], [24.4, -7], [-6.4, 6.4]],
}
