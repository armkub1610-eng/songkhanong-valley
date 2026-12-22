// โซน C ทุ่งโคลเวอร์ (docs/GAME_V5.md ข้อ 2): ถนนดินแนวนอนจากลานเทศกาลถึงสะพานไปป่า ทางขึ้นเหนือไปฟาร์ม เล้าไบรอันซ้าย คอกเดซี่กับสนามแข่งขวา
import type { ZoneData } from '../../world/types'
import { box, flower, type Prop } from '../layout'
import { BRIDGE_DECK, bush, flatOne, lily, glow, house, Land, makeScene, rock, sceneColliders, thing, tree, zoneFrame, type At, type Lamp } from '../scene'

const BOUNDS = box(-36, -22, 48, 25)
const ROAD = 2
/** ลำธารริมขวา คั่นทุ่งกับป่าเมเปิล */
const STREAM_X = 40
const props: Prop[] = [
  house('b-barn2', -9, -9, 14.4, 5), house('b-silo', -21.4, -9.4, 7.4, 2.4), house('b-stable', 11.4, -9, 12.8, 4.6), house('b-arena', 26.6, -1, 16, 8),
  house('b-ranch', 24.6, 12, 13, 4.8), house('b-poultry', -25, 0, 12.4, 4.4),
  { sprite: 'koon', at: [-15.2, 1.2], foot: [1.05, 0.6], fade: true, sway: 1, shadow: 'tree' },
  ...([[-17.6, -8.6], [-32, -7], [18.6, 5.2], [35.6, 10.6], [-32.6, 9], [16, 11.4]] as At[]).map(([x, z], i) => tree(i % 3 ? 'apple' : 'birch', x, z)),
  ...([[36.4, -9], [44.6, -8], [45, 9], [36.8, 16.6], [44.8, 16.4]] as At[]).map(([x, z], i) => tree(i % 2 ? 'birch' : 'pine', x, z)),
  ...([[38, -11], [42.2, -5], [37.9, -1.6], [42.2, 6.8], [37.8, 9.6], [42, 14]] as At[]).map(([x, z]) => flower('cattail', x, z)), lily(40, 11, true), lily(40.2, -7, true),
  thing('hay', -13.6, 6.8, 1.7, 0.5), thing('hay', -12, 7.2, 1.7, 0.5), thing('hay', 5, -4.6, 1.7, 0.5), thing('hay', 6.6, 6.4, 1.7, 0.5), thing('logs', -17, 1, 1.5, 0.4),
  thing('bench', -31, 3.8, 1.6, 0.4), thing('bench', 14.4, 4.4, 1.6, 0.4),
  ...([[-32.4, 0], [-17.4, -0.4], [-16.6, -8.8], [18.6, -9], [18, -1.4], [35, -1.4], [17.6, 11.8], [31.4, 11.8], [-9, 4.4], [10.8, 6.4], [-9.2, 13], [9.8, 13], [-15.6, 9.6], [-20, 8.4], [-26, 8], [-31, 15.6], [-22, 17.6], [-12, 18.4], [-2, 18.6], [8, 18.4], [18, 17.8], [28, 17.6], [34, 14], [19.4, 7.2], [-5, -3.6], [6.4, -3.4], [-13.6, -3.4]] as At[]).map(([x, z], i) => bush(['bush-flower', 'bush-yellow', 'wild', 'bush-flower', 'bush-gold'][i % 5], x, z)),
  rock('rock-a', 16.6, 6.8), rock('rock-b', -19.4, 6.2), rock('rock-b', 32.6, 4.4), rock('rock-a', -6, 18.6),
  ...([[-25, 1.4], [-24, 2], [-9, -7.4], [11, -7.4], [25, 13.4], [26.4, 14], [1.5, -10], [1.7, -13]] as At[]).map(([x, z], i) => flatOne(`step-${'abcd'[i % 4]}`, x, z)),
  // ทุ่งที่เคยโล่ง: ลานเสบียงข้างร้าน แปลงหญ้าอาหารสัตว์มีหุ่นไล่กา กองฟางและถังนม โต๊ะพักริมลานประกวด
  ...([[-29, -8.6], [-33, -11.4], [21.6, -11.4], [31, 5.4], [-28, 18.4], [4, 18.8]] as At[]).map(([x, z]) => tree('blossom', x, z)),
  ...([['hay-stack', -26.6, -9.6, 1.8], ['wheel', -22.8, -6, 1.3], ['milk-can', -2.2, -5.5, 0.6], ['milk-can', -1.5, -5.2, 0.6], ['sacks', 4.7, -5.5, 1.6], ['grain-sacks', 33.6, 11.6, 2.4], ['crate-apple', 17.8, -3.2, 1.6], ['hay-stack', 19.8, -10.2, 1.8], ['barrel-sun', -3.4, -5.3, 1],
    ['picnic', 16.8, -0.4, 2.8], ['log-pile', 34, 4.4, 1.6], ['chop-block', 32, 7.4, 1.1], ['sacks', 20.6, 6.2, 1.6], ['hives', -30.4, -6.2, 1.9], ['hives', -27.4, -5.2, 1.9], ['barrel-sun', -32.4, 5.4, 1], ['picnic', -21.4, 5, 2.8], ['wheel', -12.8, 9.6, 1.3], ['hay-stack', -11.6, 11.8, 1.8], ['milk-can', -13.6, 11.8, 0.6], ['crate-apple', 10.8, 9.6, 1.6],
    ['scarecrow', -25, 10.2, 0.8], ['lamp-wood', -19.4, 4.4, 0.5], ['lamp-wood', 4.2, 0.2, 0.5], ['lamp-wood', 15, 6.2, 0.5], ['lamp-wood', -14.8, 12.6, 0.5], ['lamp-wood', 33.8, 5.6, 0.5]] as [string, number, number, number][]).map(([s, x, z, w]) => thing(s, x, z, w)),
  // ผืนโคลเวอร์ในทุ่งและริมทาง รางน้ำ ป้ายชี้ทาง
  ...([[-5.6, 7.6], [-1.6, 6.8], [6.4, 7.4], [-5, 11.4], [7, 11.6], [2.6, 12.9], [-13, 5.8], [-20, 7.2], [12, 9.6], [18, 1.6], [-3.6, 0.2], [6, 0.2], [-12, 17.6], [2.6, 18.2], [14, 18], [33.4, 16.6], [-29.4, 7.4], [-16, -3.4], [17.4, -5.6]] as At[]).map(([x, z]) => flatOne('clover', x, z)),
  thing('trough', 3.4, 7, 2.2, 0.4), thing('trough', 16.4, -6.6, 2.2, 0.4), thing('trough', -15.6, -5.6, 2.2, 0.4),
  thing('signpost', 3.8, 4.2, 0.6, 0.3), thing('signpost', -28.2, 5, 0.6, 0.3), thing('signpost', 36, 4.8, 0.6, 0.3),
  // แปลงข้าวโพดอาหารสัตว์และทานตะวันสองแถว
  ...[-29.4, -27.8, -26.2, -23.8, -22.2, -20.6].flatMap((x, i) => [flower(i % 2 ? 'plant-fodder@3' : 'plant-corn@3', x, 9.4), flower('plant-sunflower@3', x, 11.4)]),
  ...([['lupine', -24.4, -8.4], ['daisy', -26, -7.4], ['snapdragon', -22.6, -7.6], ['daisy', -19.6, -8.4], ['daisy', -6.4, -1.6], ['lupine', -4.6, -0.6], ['snapdragon', -8, -0.4], ['daisy', 4.4, -1.4], ['lupine', 7.4, -0.8], ['daisy', 10, -1.6], ['snapdragon', 12.4, -0.6], ['lupine', 24, -11.8], ['daisy', 27, -12.4], ['daisy', 20.4, 3.2], ['lupine', 22.4, 4.4], ['daisy', 25.4, 4], ['snapdragon', 28, 4.8], ['daisy', -26, 5.2], ['lupine', -28.6, 5.6], ['daisy', -11, 17.2], ['lupine', 0, 17.4], ['daisy', 12, 17.4], ['snapdragon', -18.4, 17.2]] as [string, number, number][]).map(([s, x, z]) => flower(s, x, z)),
]
export const ranchScene = makeScene({
  id: 'z07-ranch',
  atlas: 'ranch',
  bounds: BOUNDS,
  water: [{ line: [[41, -34], [39.4, -12], [40.6, -7], [STREAM_X, -2], [STREAM_X, 6], [39.2, 11], [40.6, 17], [STREAM_X, 36]], half: 1.6 }],
  ground: [
    { kind: Land.soil, areas: [{ box: box(-3.4, 8, 4.4, 11), radius: 1.4 }] },
    {
      kind: Land.path,
      areas: [
        { line: [[-38, 2.4], [-26, 2], [-14, 2.6], [0, 2.2], [14, 2.2], [26, ROAD], [54, ROAD]], half: 1.3 },
        { line: [[-24, 14.4], [-10, 15], [12, 15], [20, 14.2], [30, 14.2]], half: 1.15 },
        { line: [[-15, -7.4], [0, -7.2], [16, -7.4]], half: 1.1 }, { line: [[1.6, -28], [1.6, 2]], half: 1.3 },
        { line: [[13, 2.4], [13, 14.6]], half: 1 }, { line: [[-16.6, 2.6], [-17.4, 9], [-17, 14.4]], half: 1 },
        { box: box(-30, 0, -20, 3), radius: 1 }, { box: box(19.6, 12, 30.4, 15), radius: 1 }, { box: box(21, -1.2, 32, 2), radius: 1.2 },
      ],
    },
  ],
  woods: (x, z) => Math.max(-14.6 - z, z - 20.6, x - 46, -34 - x),
  forest: ['apple', 'birch', 'blossom', 'bush-flower', 'pine', 'birch', 'pine'],
  props,
  bridges: [{ sprite: 'bridge@0', at: [STREAM_X, ROAD + BRIDGE_DECK.below] }],
  // ทุ่งวัว: เว้นช่องประตูด้านเหนือ
  fencesH: [[-8, -0.6, 5], [2, 9, 5], [-8, 9, 13.2]],
  fencesV: [[5, 13.2, -8], [5, 13.2, 9]],
  lamps: [...props.filter((p) => p.sprite === 'lamp-wood').map((p): Lamp => [p.at[0] + 0.6, p.at[1], 58, 90, 0xffc46a, 0.85]), ...glow(-9, -9, 13), ...glow(11.4, -9, 12), ...glow(-25, 0, 12), ...glow(24.6, 12, 11), [26.6, -4.6, 60, 120, 0xffa63d, 0.45]],
  roamers: [
    ['cow', [-6.6, 6.6, 2, 8.6], 0.5, 0.7], ['cow', [0, 9.4, 7.6, 11.8], 0.45, 0.8], ['calf', [-6.6, 9.6, -1, 12], 0.7, 0.6], ['sheep', [2.4, 6.4, 7.6, 8.8], 0.5, 0.7],
    ['horse', [5.6, -5.4, 14, -2.6], 0.9, 0.5], ['foal', [-10, -5.2, -3, -2.6], 1, 0.5],
    ['hen', [18.6, 15.6, 26, 17], 0.6, 0.5], ['hen', [22, 15.6, 31, 17], 0.6, 0.5], ['chick', [20, 15.6, 28, 17], 0.7, 0.4], ['dog', [-22, 4, -16, 7], 0.9, 0.7],
  ],
  petals: [-15.2, 1.2],
  seed: 7171,
})
const { water, blocks } = sceneColliders(ranchScene, [box(STREAM_X - 3, ROAD - BRIDGE_DECK.half, STREAM_X + 3, ROAD + BRIDGE_DECK.half)])
export const ranchZone: ZoneData = {
  id: 'z07-ranch',
  name: 'ทุ่งโคลเวอร์',
  ...zoneFrame(BOUNDS),
  spawn: { at: [-10, 2.6], facing: 180 },
  water,
  blocks,
  plaza: [6, 2.9],
  plazaSpread: [1.2, 0.3],
  hangouts: { bua: [9, -6.4], taphan: [31, 14.4], jet: [4.4, 3.4], phanadet: [-29.4, 2.4], natee: [16.4, 2.8] },
  markers: [
    { key: 'door:ranch', label: 'คอกเดซี่', at: [24.6, 12.4], action: 'enter', building: 'ranch', range: 4 },
    { key: 'door:coop', label: 'เล้าไบรอัน', at: [-21.8, 0.4], action: 'enter', building: 'coop', range: 4 },
    { key: 'barn', label: 'โรงวัว', at: [-9, -8.6] },
    { key: 'stable', label: 'คอกม้า', at: [11.4, -8.6] },
    { key: 'arena', label: 'ลานประกวดสัตว์', at: [26.6, -0.4], range: 3 },
    { key: 'pasture', label: 'ทุ่งวัว', at: [0.7, 4.4], range: 3 },
    { key: 'to-plaza', label: '← ไปลานเทศกาล', at: [-33.6, 2.4], range: 9 },
    { key: 'to-farm', label: '↑ กลับฟาร์ม', at: [1.6, -19.4], range: 9 },
    { key: 'to-forest', label: '→ ไปป่าเมเปิล', at: [45, ROAD], range: 9 },
  ],
  exits: [
    { to: 'z03-plaza', edge: 'west', span: [1, 3.8] },
    { to: 'z01-farm', edge: 'north', span: [0.3, 2.9] },
    { to: 'z04-forest', edge: 'east', span: [0.95, 3.05] },
  ],
  forage: [[-31, 6], [-22.4, 9.4], [-11.4, 6], [16.4, 9.8], [31.6, 6.2], [16.8, -4.4]],
}
