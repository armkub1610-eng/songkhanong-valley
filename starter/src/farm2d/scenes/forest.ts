// โซน G ป่าเมเปิล (docs/GAME_V5.md ข้อ 2): ทุ่งดอกไม้ป่ากับต้นไม้ดอกชมพูด้านบน ลานตอไม้ด้านขวา บ้านช่างไม้ด้านล่าง สะพานข้ามลำธารไปทุ่งโคลเวอร์ทางซ้าย
import type { ZoneData } from '../../world/types'
import { box, flower, type Prop } from '../layout'
import { BRIDGE_DECK, bush, flatOne, glow, house, Land, lily, makeScene, rail, rock, sceneColliders, thing, tree, zoneFrame, type At, type Lamp } from '../scene'

const BOUNDS = box(-34, -24, 32, 24)
const ROAD = 2
const STREAM_X = -23
/** ตอไม้และท่อนไม้ที่ผ่าเก็บไม้ได้ทุกวัน (จุดกด stump:0–5) */
export const STUMPS: At[] = [[18, 6.4], [24.6, 6], [26.4, 10.4], [17.4, 11.2], [25.6, -1.6], [-13, 8]]
const props: Prop[] = [
  house('b-carpenter', 9, 14, 11.3, 5),
  ...STUMPS.map(([x, z], i) => thing(i % 2 ? 'logs' : 'debris-stump', x, z, i % 2 ? 1.4 : 0.9, 0.4)),
  // ทุ่งดอกไม้ป่า: ต้นดอกชมพูล้อม ดอกไม้กลางทุ่งเดินผ่านได้
  ...([[5, -13], [12, -14.4], [19.6, -13.6], [26.4, -11.6], [28, -5], [6, -3.4], [-6, -12.6], [-13, -13.6], [-5.4, -4.6]] as At[]).map(([x, z]) => tree('blossom', x, z)),
  ...[...Array(66)].map((_, i) => flower(['daisy', 'lupine', 'snapdragon', 'daisy', 'wild', 'lupine', 'daisy', 'bush-flower'][i % 8 === 7 && i % 3 ? 0 : i % 8], 4.8 + ((i * 0.7549 + Math.sin(i * 5.1) * 0.05 + 1) % 1) * 20.4, -11.8 + ((i * 0.5698 + Math.sin(i * 3.7) * 0.05 + 1) % 1) * 9.6)),
  // กองใบไม้ เห็ด และป้ายชี้ทางตรงสามแยก
  ...([[-11.6, 7], [-5.4, 13.2], [-16.6, 16.6], [14.4, 9.6], [27.6, 16.6], [-7.4, -7], [-15.8, -10.8], [3, 7.4]] as At[]).map(([x, z]) => thing('leafpile', x, z, 1.5, 0.4)),
  ...([[-13, 13.6], [-9.6, 16.4], [-18.6, 10.4], [-27.6, -4.6], [22.4, 12], [-12.4, -7], [-4, 9.8], [28.6, 9.8]] as At[]).map(([x, z]) => flower('mushrooms', x, z)),
  thing('signpost', 2, 0, 0.6, 0.3), thing('signpost', -2.2, 5, 0.6, 0.3),
  ...([[-14, -5.6], [-18, -9.4], [-29.6, -6], [-30, 9], [-17, 12.4], [-8.6, 14.4], [-13.6, 17.4], [30.4, 4.4], [29, 14.6]] as At[]).map(([x, z], i) => tree(i % 2 ? 'maple' : 'pine', x, z)),
  ...([[-18.6, -2.6], [-9, 10.8], [-6, 18]] as At[]).map(([x, z]) => tree('maple', x, z)),
  ...([[-20.4, -5.4], [-25.8, -8.6], [-20.2, 7.4], [-26, 11.4], [-20.6, 14.8], [28.6, 7.6], [-10.6, -8.4], [14, 5.6]] as At[]).map(([x, z], i) => rock(i % 2 ? 'rock-a' : 'rock-b', x, z)),
  ...([[-16, -1.6], [-9.4, -1.4], [3.4, -1.4], [-3.8, 5], [4.8, 5.6], [11, 4.8], [-28.6, 5], [-28.6, -1.6], [-12, 13.2], [-4.4, 11.4], [16.4, 14.6], [26.4, 14.4], [-18.4, 18], [3, 18.8], [16, 18.4], [23, 18.2]] as At[]).map(([x, z], i) => bush(['bush-flower', 'bush-yellow', 'bush-green', 'bush-gold'][i % 4], x, z)),
  ...rail(-7.6, -3.2, 8.6),
  ...([['log-pile', 16.6, 8.6, 1.6], ['chop-block', 18.6, 13.2, 1.1], ['wheel', 15.8, 13.4, 1.3], ['log-pile', 28, 12.4, 1.6], ['barrel', 2.4, 13.6, 0.8], ['barrel-flower', 2.2, 12.2, 0.9], ['picnic', 13.6, -1.2, 2.8], ['hives', -9.6, -4.4, 1.9],
    ['lamp-wood', -15.6, 4.4, 0.5], ['lamp-wood', 3.2, 4.6, 0.5], ['lamp-wood', -3, 14.2, 0.5], ['lamp-wood', 17.8, 4.4, 0.5], ['lamp-wood', -2.2, -8, 0.5]] as [string, number, number, number][]).map(([s, x, z, w]) => thing(s, x, z, w)),
  ...([['daisy', -12, 5.6], ['lupine', -6, 6.6], ['daisy', -17, 7.4], ['snapdragon', -12.4, 9.8], ['daisy', 7.6, 5.6], ['lupine', 13, 7.4], ['daisy', 20, 10.6], ['daisy', -16, 15], ['lupine', 6, 18.4], ['daisy', 11.6, 18.4], ['lupine', 23.4, 13], ['daisy', -29.4, 14], ['lupine', -29.4, -10]] as [string, number, number][]).map(([s, x, z]) => flower(s, x, z)),
  ...([[-25.4, -12], [-21, -11.4], [-25.2, -4], [-20.8, -1], [-25.4, 6.4], [-21, 10.8], [-25, 15], [-20.8, 18]] as At[]).map(([x, z]) => flower('cattail', x, z)),
  ...([[0, -13], [0.3, -9.6], [-0.2, -6]] as At[]).map(([x, z], i) => flatOne(`step-${'abc'[i]}`, x, z)),
  lily(-23, -8, true), lily(-22.6, 12, true),
]
export const forestScene = makeScene({
  id: 'z04-forest',
  atlas: 'forest',
  bounds: BOUNDS,
  water: [{ line: [[-24, -34], [-22.2, -13], [-23.8, -7], [STREAM_X, -2], [STREAM_X, 6], [-21.8, 11], [-23.8, 17], [-23, 34]], half: 1.6 }],
  ground: [
    {
      kind: Land.path,
      areas: [
        { line: [[-40, ROAD], [22, ROAD]], half: 1.25 }, { line: [[0, -30], [0, ROAD]], half: 1.25 },
        { line: [[0, ROAD], [-0.6, 9], [-0.4, 15.6], [9, 15.6], [20.6, 15.6]], half: 1.2 }, { line: [[22, ROAD], [21.6, 9], [20.6, 15.6]], half: 1.2 },
        { box: box(4, 13, 14, 16.4), radius: 1 },
      ],
    },
  ],
  woods: (x, z) => Math.max(-16.4 - z, z - 20.6, x - 29.8, -31.6 - x),
  forest: ['maple', 'pine', 'maple', 'birch', 'maple', 'bush-flower', 'pine', 'maple', 'blossom'],
  props,
  bridges: [{ sprite: 'bridge@0', at: [STREAM_X, ROAD + BRIDGE_DECK.below] }],
  lamps: [...props.filter((p) => p.sprite === 'lamp-wood').map((p): Lamp => [p.at[0] + 0.6, p.at[1], 58, 90, 0xffc46a, 0.85]), ...glow(9, 14, 11)],
  roamers: [],
  petals: [12, -14.4],
  smoke: [[6.2, 8.6]],
  seed: 4141,
})
const { water, blocks } = sceneColliders(forestScene, [box(STREAM_X - 3, ROAD - 1.05, STREAM_X + 3, ROAD + 1.05)])
export const forestZone: ZoneData = {
  id: 'z04-forest',
  name: 'ป่าเมเปิล',
  ...zoneFrame(BOUNDS),
  spawn: { at: [0, -8], facing: 0 },
  water,
  blocks,
  plaza: [-8, 3],
  plazaSpread: [1, 0.35],
  hangouts: { ladda: [-3.4, 3.6], tong: [14.6, 16.6], nuan: [10, -7], ing: [7.6, 3.6], natee: [19.4, 4] },
  markers: [
    { key: 'door:carpenter', label: 'บ้านช่างไม้', at: [9, 14.4], action: 'enter', building: 'carpenter', range: 4 },
    { key: 'meadow', label: 'ทุ่งดอกไม้ป่า', at: [14, -6], range: 4 },
    ...STUMPS.map(([x, z], i) => ({ key: `stump:${i}`, label: i % 2 ? 'ท่อนไม้' : 'ตอไม้', at: [x, z + 0.5] as At, range: 2 })),
    { key: 'to-hotspring', label: '↑ ไปธารน้ำพุร้อน', at: [0, -20.6], range: 9 },
    { key: 'to-ranch', label: '← ไปทุ่งโคลเวอร์', at: [-31, ROAD], range: 9 },
  ],
  exits: [
    { to: 'z05-nipa-forest', edge: 'north', span: [-1.25, 1.25] },
    { to: 'z07-ranch', edge: 'west', span: [0.95, 3.05] },
  ],
  forage: [[8, -8.6], [16.4, -4.6], [22, -8], [-9, -10], [-16.6, -7], [-12, -2.6], [-27.6, 8], [-15.6, 10], [-7, 12.4], [27.4, 1], [23.4, 11.4], [14.6, 3.8], [-28, -8], [18, 18.6]],
}
