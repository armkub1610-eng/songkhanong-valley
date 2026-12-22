// โซน B เนินเมเปิล: ลำธารจากน้ำตกไหลผ่ากลาง สะพานสองแห่ง บ่อน้ำอุ่น เหมือง บ้านช่างไม้ บึงบัวสาย ศาลายอดเนิน (แบบจัดวาง 2d-v3/scenes/zone-b-bamboo-hill.png)
import type { ZoneData } from '../../world/types'
import { box, flower, toRect, type Prop } from '../layout'
import { bush, flatOne, glow, house, Land, lily, makeScene, rail, rock, sceneColliders, thing, tree, zoneFrame, type At, type Lamp } from '../scene'

const BOUNDS = box(-34, -24, 31, 25)
/** ลำธารตั้งตรงช่วงที่มีสะพาน */
const STREAM: At[] = [[-12, -12.4], [-11, -9], [-7, -5], [-4, -1], [-4, 6], [-3, 10], [-2, 13], [-2, 27]]
const DECKS = [box(-7, 1.9, -1, 3.2), box(-5, 14.9, 1, 16.2)]
const props: Prop[] = [
  { sprite: 'waterfall', at: [-12, -12.2], solid: box(-15.3, -18, -8.7, -12.6), sort: -12.6, shadow: 'none' },
  house('b-hotspring', 7, -5, 11.6, 6.5), house('b-mine', 22, -6, 10.3, 5), house('b-carpenter', 18, 13, 11.3, 5),
  // ศาลายอดเนิน: ขึ้นบันไดไปยืนส่องกล้องได้ (ราวหน้าสองข้างอยู่ใน RAILS)
  { sprite: 'b-pavilion', at: [-23, -10], solid: box(-27, -14, -19, -11.5), sort: -11.6, shadow: 'building' }, house('b-icecave', -27, 1.4, 9.4, 4.4), house('b-lotus', -16.5, 13.6, 8, 3.6),
  // ต้นคูนริมสะพาน และไผ่กอใหญ่
  { sprite: 'koon', at: [-14, 0.4], foot: [1.05, 0.6], fade: true, sway: 1, shadow: 'tree' },
  ...([[-0.6, -9], [0, -5.4], [14.2, -7.4], [14.6, -3.8], [28.6, -2.6], [28.8, 8], [26.2, 12], [10.6, 9.4], [3.2, 21.4], [12, 21.6], [22.4, 20.4], [-31, 8.6], [-29.4, 18], [-18, -4.4]] as At[]).map(([x, z]) => tree('pine', x, z)),
  ...([[-4.4, -11], [27.6, 18], [-9, 20.6], [-30.4, -6]] as At[]).map(([x, z]) => tree('apple', x, z)),
  // หินริมลำธาร
  ...([[-14.2, -9.6], [-8.6, -8.6], [-9.8, -5.2], [-4.8, -4.4], [-6.6, -0.6], [-1.6, -2], [-6.4, 6.6], [-1.2, 7.4], [-5.6, 10], [-0.4, 11.4], [-4.6, 19], [0.6, 20], [-24.8, 8], [-9.2, 6.2], [12.6, -5], [27.6, -6.4], [15.6, -6.6], [-22.2, 0.9]] as At[]).map(([x, z], i) => rock(i % 2 ? 'rock-a' : 'rock-b', x, z)),
  ...([[-15.6, -10.4], [-7.4, -9.6], [-8.4, -2.8], [-2, -4.6], [-1.4, 5.8], [-7.2, 8.6], [0.4, 9.6], [0.2, -3.8], [13.6, -4.4], [15.8, -4.8], [28, -5], [11.4, 13.2], [24.8, 13.2], [-18.6, -9.6], [-27.8, -9.6], [-31.6, 2.6], [-22, 2], [-25.2, 10.6], [-7.4, 13.8], [4.4, 11], [12.2, 5.6], [22.6, 6], [5, -4.2 + 22], [-12, 19.4], [-20.6, 19.4], [8.4, 19.2]] as At[]).map(([x, z], i) => bush(['bush-flower', 'bush-yellow', 'bush-flower', 'wild', 'bush-gold'][i % 5], x, z)),
  thing('logs', 25.4, 14.6, 1.4, 0.4), thing('debris-stump', 9.4, 11.4, 0.9, 0.4), thing('bench', 13, 1, 1.6, 0.4),
  // ของแต่งสวน v4: รังผึ้งข้างบ้านช่างไม้และศาลา ถัง รั้วเตี้ย ดอกไม้ และกกริมน้ำ
  ...rail(0.4, 5.2, 11.9), ...rail(13.4, 19.6, 7.4), ...rail(-14.4, -9.8, 18.4),
  thing('hive-straw', 0.4, 9.2, 1.2), thing('hive-straw', 0.2, 10.6, 1.2), thing('hive-straw', 1.8, 11.2, 1.2), thing('hive-box', -28.6, -7.8, 1.2), thing('hive-box', -28.8, -6, 1.2),
  thing('barrel', 16.2, -4.7, 0.8), thing('barrel', 11.8, 11.6, 0.8), thing('barrel-flower', 24.6, 16.6, 0.9), thing('barrel-flower', 11, 0.6, 0.9), thing('barrel-flower', -10.4, 0.6, 0.9), thing('barrel-flower', 0.6, 6.2, 0.9),
  thing('hydrangea', -9.2, -1.4, 1.2), thing('hydrangea', 4.6, 7.4, 1.2), thing('hydrangea', -20.4, 0.4, 1.2), thing('hydrangea', 10.4, 17.2, 1.2), thing('hydrangea', 16.6, 6.2, 1.2),
  ...([['lupine', -10.6, -0.6], ['daisy', -8, 0.6], ['snapdragon', -12, 4.7], ['daisy', -15, 4.8], ['lupine', -19.4, 4.9], ['daisy', 2.2, 0.2], ['lupine', 3.6, -0.4], ['daisy', 1.4, -1.6], ['snapdragon', 5, 0.6], ['lupine', 9.4, 0.8], ['daisy', 12.6, 1.6], ['daisy', 17, 1.4], ['lupine', 19.4, 0.8],
    ['daisy', 1.2, 7.6], ['lupine', 0.4, 8.2], ['daisy', 3.6, 8.2], ['snapdragon', 4.4, 9.4], ['daisy', 3.4, 11.4], ['lupine', 5, 12.6], ['daisy', 10.4, 6], ['snapdragon', 13.6, 5.6], ['lupine', 19.6, 5.6], ['daisy', 25, 5.8], ['daisy', 14.4, 9.6], ['lupine', 23.4, 9],
    ['daisy', -5.4, 17.8], ['lupine', -9.6, 17.4], ['snapdragon', -14, 17.6], ['daisy', -18.6, 17.4], ['lupine', -23.4, 17.2], ['daisy', 3.6, 17.6], ['snapdragon', 6, 18], ['lupine', 13, 17.4], ['daisy', 18.6, 17.8], ['daisy', -29.6, 12], ['lupine', -29, 7], ['daisy', -25.6, 0.6], ['lupine', -20.4, -6], ['daisy', -25.4, -6.6], ['snapdragon', -19.4, -2.6], ['daisy', -14.6, -5.6], ['lupine', -16.6, -7]] as [string, number, number][]).map(([s, x, z]) => flower(s, x, z)),
  ...([[-24.6, 6.6], [-24.4, 11.6], [-16.4, 5], [-8.2, 9.4], [-8, 11.8], [-13.6, -8.8], [-8.4, -7.2], [-5.9, 0.4], [-6.1, 8.8], [-0.6, 13], [-4, 18.6], [0.1, 18.4], [-1.9, 4.9], [-20, 5]] as At[]).map(([x, z]) => flower('cattail', x, z)),
  // แผ่นหินทางเดิน
  ...([[7, -3.6], [7.2, -2.2], [6.8, -0.8], [7, 0.6], [21.8, -4], [22.2, -2.2], [21.9, -0.4], [-23, -8.6], [-22.8, -7]] as At[]).map(([x, z], i) => flatOne(`step-${'abcd'[i % 4]}`, x, z)),
  lily(-22, 8), lily(-19, 9.6, true), lily(-12, 8.2), lily(-10.6, 10.6), lily(-22.4, 11), lily(-14.8, 6.8, true), lily(-10, 12.2, true),
  ...([[-15, 1.4], [-12.6, 1.6], [-13.8, 2.2], [-16.2, 0.8]] as At[]).map(([x, z], i) => flatOne(`small@${i % 2}`, x, z)),
  // มุมที่เคยโล่ง: ลานฟืนข้างช่างไม้ สวนผึ้งเหนือบ่อน้ำอุ่น จุดปิกนิก และโคมไม้ริมทาง
  ...([[1.6, -12.6], [15.4, -9.6], [-18, 20.2], [16.6, 19.6]] as At[]).map(([x, z]) => tree('blossom', x, z)),
  ...([['log-pile', 24.4, 12.5, 1.6], ['chop-block', 10.6, 12.3, 1.1], ['wheel', 20.8, 7.6, 1.3], ['sacks', 26.8, -1.4, 1.5], ['milk-can', 14.8, 1.6, 0.6], ['hives', 7.4, -12.6, 1.9], ['hives', 11, -12.2, 1.9], ['picnic', 16.4, -0.6, 2.8], ['picnic', 2.6, 12.9, 2.8], ['barrel-sun', 13.4, -11.6, 1], ['barrel-sun', 6, 7.2, 1],
    ['lamp-wood', 8.8, 1.3, 0.5], ['lamp-wood', -7.4, 0.9, 0.5], ['lamp-wood', -18.6, 1.2, 0.5], ['lamp-wood', 7, 13.6, 0.5], ['lamp-wood', -8.7, 13.8, 0.5]] as [string, number, number, number][]).map(([s, x, z, w]) => thing(s, x, z, w)),
  ...([['daisy', 5.4, -11.8], ['lupine', 8.8, -11.6], ['daisy', 12.4, -11], ['snapdragon', 14, -10.4], ['lupine', 16, -10.8], ['daisy', 20.6, -10.6], ['lupine', 24, -10.4], ['daisy', 14, -1.6], ['snapdragon', 18.6, -1.6], ['lupine', -17.6, 0.8], ['daisy', -29.6, -2.6]] as [string, number, number][]).map(([s, x, z]) => flower(s, x, z)),
]
export const hillScene = makeScene({
  id: 'z05-nipa-forest',
  atlas: 'hill',
  bounds: BOUNDS,
  water: [{ line: STREAM, half: 1.5 }, { box: box(-14.6, -13, -9, -9.4), radius: 1.6 }, { box: box(-24, 5.4, -8.6, 13), radius: 3 }],
  ground: [
    {
      kind: Land.path,
      areas: [
        { line: [[33, 3.5], [22, 3.5], [8, 2.9], [0, 2.55], [-8, 2.55], [-18, 3], [-27, 3.2]], half: 1.25 },
        { line: [[7, -4.4], [7, 2.8]], half: 1.1 }, { line: [[22, -5.4], [22, 3.4]], half: 1.3 },
        { line: [[-20.6, 3], [-22.6, -3], [-23, -9.4]], half: 1 },
        { line: [[7, 3], [8, 9], [8.4, 15], [18, 14.8], [22, 14.6]], half: 1.1 },
        { line: [[8.4, 15.55], [0, 15.55], [-6, 15.55], [-16, 15.4], [-25, 15], [-27.4, 9], [-27, 3.2]], half: 1 },
        { box: box(13, 13, 23, 15.6), radius: 1 }, { box: box(-20, 13.6, -13, 16.2), radius: 1 }, { box: box(17.6, -5.6, 26.4, -2.6), radius: 1.2 },
        { box: box(1, 1.4, 6, 5.4), radius: 1.6 },
      ],
    },
  ],
  woods: (x, z) => Math.max(-14.5 - z, z - 21.6, x - 28.4, -30.6 - x),
  forest: ['pine', 'blossom', 'birch', 'pine', 'bush-flower', 'pine', 'apple', 'birch'],
  props,
  bridges: [{ sprite: 'bridge@0', at: [-4, 4.2] }, { sprite: 'bridge@0', at: [-2, 17.2] }],
  lamps: [...props.filter((p) => p.sprite === 'lamp-wood').map((p): Lamp => [p.at[0] + 0.6, p.at[1], 58, 90, 0xffc46a, 0.85]), ...glow(18, 13, 11), ...glow(22, -6, 9), ...glow(-16.5, 13.6, 8), ...glow(-23, -10, 8), [4.4, -5, 70, 80, 0xffb347, 0.7], [9.6, -5, 70, 80, 0xffb347, 0.7], [-27, 1.4, 60, 90, 0x9fd8ff, 0.4]],
  roamers: [['hen', [10, 5, 15, 8], 0.5, 0.6]],
  petals: [-14, 0.4],
  smoke: [[5.4, -8.6], [8.4, -8.9], [15.2, 7.6]],
  seed: 5151,
})
const { water, blocks: solids } = sceneColliders(hillScene, DECKS)
const RAILS = [box(-27, -11.6, -24.2, -10.1), box(-21.8, -11.6, -19, -10.1)]
const blocks = [...solids, ...RAILS.map(toRect)]
export const hillZone: ZoneData = {
  id: 'z05-nipa-forest',
  name: 'เนินเมเปิล',
  ...zoneFrame(BOUNDS),
  spawn: { at: [26, 3.5], facing: 180 },
  water,
  blocks,
  plaza: [5, 7],
  plazaSpread: [0.65, 0.6],
  hangouts: { ing: [4.6, -3.4], nuan: [-10.6, 4.6], pan: [-20.6, -8.6], ladda: [11.6, 3.8], yaibua: [-12.4, 15] },
  markers: [
    { key: 'door:carpenter', label: 'บ้านช่างไม้', at: [18, 13.4], action: 'enter', building: 'carpenter', range: 4 },
    { key: 'door:mine', label: 'ปากเหมือง', at: [22, -5.6], action: 'enter', building: 'mine', range: 4 },
    { key: 'door:lotus', label: 'ศาลาริมบึง', at: [-16.5, 14], action: 'enter', building: 'lotus', range: 4 },
    { key: 'hotspring', label: 'บ่อน้ำอุ่น', at: [7, -4.6], action: 'soak' },
    { key: 'icecave', label: 'เหมืองน้ำลด', at: [-27, 1.8], action: 'tideMine' },
    { key: 'lotus-pond', label: 'บึงบัวสาย', at: [-10.4, 14], action: 'fish' },
    { key: 'waterfall', label: 'น้ำตก', at: [-9, -9.6] },
    { key: 'summit', label: 'ยอดเนิน · ส่องกล้อง', at: [-23, -12.4], action: 'view' },
    { key: 'to-farm', label: '→ กลับฟาร์ม', at: [28.8, 3.5], range: 9 },
  ],
  exits: [{ to: 'z01-farm', edge: 'east', span: [2.1, 4.9] }],
  forage: [[-27, -12.4], [25.4, 0.6], [-2.4, -7.6], [-10.6, 17.6], [-19.6, -1.4], [5.4, 13.4], [-29, -4], [-26.6, -4], [-30, 5.8], [-29.4, 13], [25.4, 6.6], [12.8, 7.6], [2.6, 18.4], [-17.6, -7.6], [15.4, 18.4], [-10.4, -1.4], [3.4, -3.4], [10.8, -3.2], [9.6, -1.2], [-20.4, -6.2], [-29.4, 1.2], [15.4, 6.2], [3, 9.4]],
  soakAt: [6.3, -7.9],
}
