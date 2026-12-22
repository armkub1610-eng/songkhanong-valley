// โซน B ธารน้ำพุร้อน (docs/GAME_V5.md ข้อ 2): น้ำตกกับลำธารฝั่งขวา บ่อน้ำอุ่นลงแช่ได้ ปากเหมืองใกล้บ่อ ลงใต้ไปป่าเมเปิล ขวาข้ามสะพานขึ้นเขา
import type { ZoneData } from '../../world/types'
import { box, flower, type Prop } from '../layout'
import { BRIDGE_DECK, bush, flatOne, glow, house, Land, lanternGlow, lily, makeScene, rail, rock, sceneColliders, thing, tree, zoneFrame, type At, type Lamp } from '../scene'

const BOUNDS = box(-34, -24, 34, 24)
const ROAD = 4
/** ลำธารจากน้ำตก ตั้งตรงช่วงที่มีสะพาน */
const STREAM: At[] = [[16, -12.4], [15.4, -8.6], [17.4, -4.6], [17, 0], [17, 7.6], [18.4, 11.4], [15.4, 16], [16.6, 20], [15, 32]]
const SPRING: At = [-13, -2.4]
/** ของป่ารอบบ่อน้ำอุ่น 3 จุดแรก (มีทุกวัน) แล้วจึงเป็นจุดอื่นในโซน */
const FORAGE: At[] = [[-20.4, -4.4], [-20.6, -0.6], [-6, -2.2], [-24.6, -8.4], [-28, 0.4], [-24, 8.6], [-16, 11], [-28, 13.6], [-10.6, 16.8], [1.4, 11], [8.6, 14.6], [10, 8.6], [12, -1.4], [11, -9.4], [22.6, -6.4], [27.6, -9], [27.4, 0], [22.4, 9], [28, 13.4], [21, 17]]
const props: Prop[] = [
  thing('footbath', -10.4, 9, 3.1, 1.5),
  { sprite: 'waterfall', at: [16, -12.2], solid: box(12.7, -18, 19.3, -12.6), sort: -12.6, shadow: 'none' },
  house('b-hotspring', ...SPRING, 11.6, 6.5), house('b-mine', 3.4, -4, 10.3, 5),
  ...([[-26.4, -4], [-22, -12], [-9.4, -11.8], [-3.6, -10.4], [10.6, -5.4], [23.6, -10.4], [29, -5], [28.6, 9.4], [22, 13.6], [-29, 8.8], [-21.6, 15.6], [-10.6, 19], [2.6, 17.6], [10.6, 18.6], [27, 18]] as At[]).map(([x, z], i) => tree(['pine', 'pine', 'birch'][i % 3], x, z)),
  ...([[-16.6, -11.8], [8.6, -11.8], [-24.4, 18], [6.4, 10], [24, -1.4], [-18, 12.6]] as At[]).map(([x, z]) => tree('blossom', x, z)),
  ...([[13.2, -8.4], [20, -7.2], [14, -1], [20.4, 0.8], [13.8, 9.4], [20, 10.4], [12, 15.4], [18.6, 18], [-3.2, -4.6], [9.8, -3.4], [-20, -6.6], [-6.2, -5]] as At[]).map(([x, z], i) => rock(i % 2 ? 'rock-a' : 'rock-b', x, z)),
  ...([[12.8, -10.4], [20.6, -10], [-21, -2.4], [-5.2, -0.2], [9.6, 0.6], [1.4, 7.4], [-7.4, 9.4], [2.6, 7], [-19.6, 7.6], [-27, 5.8], [22.8, 6.8], [26.6, 5.8], [-13, 14.6], [6, 14.4]] as At[]).map(([x, z], i) => bush(['bush-flower', 'bush-yellow', 'bush-green', 'bush-gold'][i % 4], x, z)),
  ...rail(-27.6, -23.2, 1.6), ...rail(-1.4, 3, 9.2),
  ...([['barrel', -19.6, 0.8, 0.8], ['barrel-flower', -6.6, 1.2, 0.9], ['bench', -17.4, 1.6, 1.6], ['stone-lantern', -8.2, 1.9, 0.8], ['stone-lantern', -19.4, -7.6, 0.8], ['stone-lantern', -14.2, 9, 0.8], ['signpost', -1.8, 6.4, 0.6], ['signpost', 23.8, 6, 0.6], ['cairn', 29, 1.8, 0.9], ['cairn', 7.4, -9.4, 0.9], ['sacks', 9.6, -1.4, 1.5], ['wheel', -2.6, -1.8, 1.3], ['picnic', -21, 11.6, 2.8], ['hives', 9.6, 12.4, 1.9], ['log-pile', 25.8, 1.8, 1.6],
    ['stone-lantern', -15.4, 2, 0.8], ['lamp-wood', 0.6, 2.2, 0.5], ['lamp-wood', 12, 1.8, 0.5], ['lamp-wood', 22.4, 1.8, 0.5], ['lamp-wood', -7.8, 10.6, 0.5], ['lamp-wood', -7.2, 18, 0.5]] as [string, number, number, number][]).map(([s, x, z, w]) => thing(s, x, z, w)),
  ...([['daisy', -25, -1], ['lupine', -22.6, -6], ['daisy', -11.6, -10], ['lupine', -6.4, -8.6], ['daisy', -0.6, -10.4], ['daisy', -25, 6.8], ['lupine', -17.4, 7.2], ['snapdragon', -13, 10], ['daisy', -11.6, 12.8], ['lupine', 0, 13.4], ['daisy', 4.6, 12.4], ['daisy', 8.4, 7], ['snapdragon', 11, 6.8], ['lupine', 24.6, 8.2], ['daisy', 25.6, 11.4], ['daisy', 25.4, -4], ['lupine', 22, -3.6], ['hydrangea', -24.6, -2.4], ['hydrangea', 6.6, 16.8]] as [string, number, number][]).map(([s, x, z]) => flower(s, x, z)),
  ...([[13.4, -11], [14.6, -5.6], [19, -3.4], [15, 0.6], [15, 7.6], [19, 8], [13.6, 13], [17.6, 15.4], [13, 18.6]] as At[]).map(([x, z]) => flower('cattail', x, z)),
  ...([[-13, -1], [-12.8, 0.4], [-13.2, 1.8], [3.3, -2.4], [3.6, -0.8], [3.3, 0.8]] as At[]).map(([x, z], i) => flatOne(`step-${'abcd'[i % 4]}`, x, z)),
  lily(17.2, 11, true), lily(15.2, 17, true),
]
export const hillScene = makeScene({
  id: 'z05-nipa-forest',
  atlas: 'hill',
  bounds: BOUNDS,
  water: [{ line: STREAM, half: 1.5 }, { box: box(13.4, -13, 19, -9.4), radius: 1.6 }],
  ground: [
    {
      kind: Land.path,
      areas: [
        { line: [[-40, ROAD], [40, ROAD]], half: 1.25 },
        { line: [[-13, -1.8], [-13, ROAD]], half: 1.3 }, { line: [[3.4, -3.4], [3.4, ROAD]], half: 1.3 },
        { line: [[-4, ROAD], [-5, 11], [-4.6, 17], [-4.6, 30]], half: 1.25 },
        { box: box(-18, -2.6, -8, 0.4), radius: 1.2 }, { box: box(-0.6, -4, 7.4, -1), radius: 1.2 },
      ],
    },
  ],
  woods: (x, z) => Math.max(-14.5 - z, z - 20.4, Math.abs(x) - 31.4),
  forest: ['pine', 'blossom', 'birch', 'pine', 'bush-flower', 'pine', 'apple', 'birch'],
  props,
  bridges: [{ sprite: 'bridge@0', at: [17, ROAD + BRIDGE_DECK.below] }],
  lamps: [...props.filter((p) => p.sprite === 'lamp-wood').map((p): Lamp => [p.at[0] + 0.6, p.at[1], 58, 90, 0xffc46a, 0.85]), ...glow(3.4, -4, 9), ...lanternGlow(props), [-15.6, -2.4, 70, 80, 0xffb347, 0.7], [-10.4, -2.4, 70, 80, 0xffb347, 0.7]],
  petals: [-18, 12.6],
  smoke: [[-14.6, -6], [-11.6, -6.3]],
  seed: 5151,
})
const { water, blocks } = sceneColliders(hillScene, [box(14, ROAD - BRIDGE_DECK.half, 20, ROAD + BRIDGE_DECK.half)])
export const hillZone: ZoneData = {
  id: 'z05-nipa-forest',
  name: 'ธารน้ำพุร้อน',
  ...zoneFrame(BOUNDS),
  spawn: { at: [-28, ROAD], facing: 90 },
  water,
  blocks,
  plaza: [-4, ROAD],
  plazaSpread: [2, 0.16],
  hangouts: { ing: [-16.4, 0], nuan: [-24, 3.4], pan: [23, 4.6], ladda: [-6.2, 13.4], hin: [6.6, -1.6], yaibua: [10, 4.6] },
  markers: [
    { key: 'door:mine', label: 'ปากเหมือง', at: [3.4, -3.6], action: 'enter', building: 'mine', range: 4 },
    { key: 'hotspring', label: 'บ่อน้ำอุ่น', at: [SPRING[0], SPRING[1] + 0.4], action: 'soak' },
    { key: 'waterfall', label: 'น้ำตก', at: [12.6, -9.2] },
    { key: 'to-farm', label: '← กลับฟาร์ม', at: [-31, ROAD], range: 9 },
    { key: 'to-forest', label: '↓ ไปป่าเมเปิล', at: [-4.6, 21], range: 9 },
    { key: 'to-mountain', label: '→ ขึ้นยอดเนินเมเปิล', at: [31, ROAD], range: 9 },
  ],
  exits: [
    { to: 'z01-farm', edge: 'west', span: [2.75, 5.25] },
    { to: 'z04-forest', edge: 'south', span: [-5.85, -3.35] },
    { to: 'z06-mountain', edge: 'east', span: [2.75, 5.25] },
  ],
  forage: FORAGE,
  soakAt: [SPRING[0] - 0.7, SPRING[1] - 2.9],
}
