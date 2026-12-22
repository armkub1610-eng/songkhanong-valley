// โซน H ยอดเนินเมเปิล (docs/GAME_V5.md ข้อ 2): ทางไต่ขึ้นสามชั้น ชั้นล่างทางเข้า ชั้นกลางทะเลสาบบึงบัวสายกับศาลาและถ้ำน้ำแข็ง ยอดเขามีศาลาชมวิวกับลานจัดงานคืนพระจันทร์
import type { ZoneData } from '../../world/types'
import { box, flower, toRect, type Prop } from '../layout'
import { bush, cliff, flatOne, glow, house, Land, lanternGlow, lily, makeScene, rock, sceneColliders, thing, tree, zoneFrame, type At, type Lamp } from '../scene'

const BOUNDS = box(-32, -30, 32, 24)
/** แนวฐานหน้าผา และบันไดที่ผ่าหน้าผา */
const LOW = 9.6, HIGH = -7
const STAIR_A = 21, STAIR_B = -25
/** ลานโล่งบนยอด จัดงานคืนพระจันทร์ */
export const SUMMIT_OPEN = box(-12, -19, 6, -11.6)
const props: Prop[] = [
  ...cliff(-32, STAIR_A - 1.5, LOW), ...cliff(STAIR_A + 1.5, 32, LOW),
  ...cliff(-32, STAIR_B - 1.5, HIGH), ...cliff(STAIR_B + 1.5, 32, HIGH),
  { sprite: 'stairs', at: [STAIR_A, LOW], flat: true, shadow: 'none' }, { sprite: 'stairs', at: [STAIR_B, HIGH], flat: true, shadow: 'none' },
  house('b-lotus', -9, 3.2, 8, 3.6), house('b-icecave', 9, 1, 9.4, 4.4),
  { sprite: 'b-pavilion', at: [16, -14], solid: box(12, -18, 20, -15.5), sort: -15.6, shadow: 'building' },
  // ลานพระจันทร์บนยอด กล้องส่องทางไกล โคมหินและกองหินบอกทาง
  flatOne('moonstone', -3, -12.6), thing('telescope', 21.2, -13.4, 1.2, 0.4),
  ...([[-13.4, -18.6], [7.4, -18.6], [-13.4, -11.2], [7.4, -11], [STAIR_A - 2.2, 10.6], [STAIR_A + 2.2, 10.6], [STAIR_B - 2.2, -5.8], [STAIR_B + 2.2, -5.8], [-3.8, 6.8], [3.6, 6.8]] as At[]).map(([x, z]) => thing('stone-lantern', x, z, 0.8, 0.3)),
  ...([[STAIR_A - 2.4, 6.8], [STAIR_B + 2.4, -9.8], [-28.8, 12.4], [24, -9.8]] as At[]).map(([x, z]) => thing('cairn', x, z, 0.9, 0.4)), thing('signpost', 18.2, 17, 0.6, 0.3), thing('signpost', -22.4, 3.4, 0.6, 0.3),
  // หินและพุ่มแต่งโคนหน้าผา ดอกไม้บนขอบ
  ...([[-28, 10.4], [-19.4, 10.4], [-6.6, 10.3], [11.6, 10.4], [26.6, 10.4], [-16, -6.2], [6.4, -6.2], [12.6, -6.2], [28, -6.2]] as At[]).map(([x, z], i) => rock(i % 2 ? 'rock-a' : 'rock-b', x, z)),
  ...([[-10.6, 10.4], [-1, 10.4], [8.4, 10.4], [15.8, 10.5], [-19.8, -6], [17.4, -6], [24.6, -6.1]] as At[]).map(([x, z], i) => bush(i % 2 ? 'bush-flower' : 'bush-green', x, z)),
  ...([['daisy', -24, 7.4], ['lupine', -17.6, 7.5], ['daisy', -11.6, 7.4], ['snapdragon', -8, 7.5], ['daisy', 6.8, 7.4], ['lupine', 11, 7.5], ['daisy', 15, 7.4], ['daisy', 26.6, 7.3], ['daisy', -18.6, -9.4], ['lupine', -8.6, -9.4], ['daisy', -1, -9.3], ['snapdragon', 5.6, -9.4], ['daisy', 13, -9.4], ['lupine', 18.6, -9.3]] as [string, number, number][]).map(([s, x, z]) => flower(s, x, z)),
  // ชั้นล่าง
  ...([[-22.8, 18.4], [-17, 12.2], [-9, 18.6], [2, 12.4], [9, 18.8], [27.6, 17.6]] as At[]).map(([x, z], i) => tree(i % 2 ? 'maple' : 'pine', x, z)),
  ...([[-22, 11.8], [-12.6, 17.6], [-4, 12], [5, 17.6], [14.6, 12.2], [24.8, 13], [18, 18.2]] as At[]).map(([x, z], i) => bush(['bush-flower', 'bush-green', 'bush-yellow'][i % 3], x, z)),
  // ชั้นกลาง
  ...([[27.6, 4], [15.6, -2.4], [21, -3.6], [-28.6, 5.6], [-21, -3.4]] as At[]).map(([x, z], i) => tree(i % 2 ? 'birch' : 'maple', x, z)),
  ...([[-19.6, 3.4], [2.8, 2.8], [3.4, -3.4], [-18, -4.8], [15.6, 1.4], [24, 0.4]] as At[]).map(([x, z], i) => rock(i % 2 ? 'rock-a' : 'rock-b', x, z)),
  ...([[25, 3], [26, -2.4], [-22, 2], [-28.4, -1]] as At[]).map(([x, z], i) => bush(i % 2 ? 'bush-flower' : 'bush-green', x, z)),
  // ยอด
  ...([[-19, -17], [-16, -21], [-4, -21.8], [8.6, -21.4], [25, -19], [26.4, -11.4], [-28.4, -17.6]] as At[]).map(([x, z], i) => tree(['maple', 'blossom', 'pine'][i % 3], x, z)),
  ...([[-20.6, -10.4], [9.4, -10], [22.6, -12.4], [-13.6, -10.4]] as At[]).map(([x, z], i) => bush(i % 2 ? 'bush-flower' : 'bush-gold', x, z)),
  thing('bench', -14, -15, 1.6, 0.4), thing('bench', 8, -14.6, 1.6, 0.4), thing('bench', -14.6, 7, 1.6, 0.4),
  ...([['lamp-wood', -24, 12.6, 0.5], ['lamp-wood', -2, 16.6, 0.5], ['lamp-wood', 15.4, 12.8, 0.5], ['lamp-wood', 18.4, 3, 0.5], ['lamp-wood', -21.6, 7, 0.5], ['lamp-wood', -21.6, -10.4, 0.5], ['lamp-wood', 9.8, -14.4, 0.5]] as [string, number, number, number][]).map(([s, x, z, w]) => thing(s, x, z, w)),
  ...([['daisy', -19, 17.6], ['lupine', -14.6, 11.6], ['daisy', -6, 17.4], ['snapdragon', -1, 11.6], ['daisy', 8, 12], ['lupine', 13, 17.8], ['daisy', 25, 18], ['daisy', 25.6, 6.4], ['lupine', 13.6, -4], ['daisy', 18, -5], ['lupine', -26.8, 7], ['daisy', -29, 2.4],
    ['daisy', -17, -13], ['lupine', -8, -21], ['daisy', 2.4, -21.4], ['snapdragon', 12, -20.4], ['daisy', 21.6, -18], ['lupine', 24, -14.4], ['daisy', -24, -19]] as [string, number, number][]).map(([s, x, z]) => flower(s, x, z)),
  ...([[-19.6, -0.6], [-19.4, 1.6], [-14.6, 4], [3, -1], [2.6, 1], [-12, -5.8], [-2, -5.8]] as At[]).map(([x, z]) => flower('cattail', x, z)),
  lily(-15, -3), lily(-12, 0.4, true), lily(-4, -3.6), lily(-0.6, 0.4), lily(-15.6, 1.4), lily(-7.6, -2.4, true),
]
export const mountainScene = makeScene({
  id: 'z06-mountain',
  atlas: 'mountain',
  bounds: BOUNDS,
  water: [{ box: box(-18.6, -5.2, 2, 3), radius: 3 }],
  ground: [
    {
      kind: Land.path,
      areas: [
        { line: [[-38, 15], [-20, 14.6], [0, 15], [21, 14.8]], half: 1.25 }, { line: [[STAIR_A, 14.8], [STAIR_A, 5.2]], half: 1.25 },
        { line: [[STAIR_A, 5.2], [-25, 5.2]], half: 1.15 }, { line: [[STAIR_B, 5.2], [STAIR_B, -12.6]], half: 1.25 }, { line: [[STAIR_B, -12.6], [16, -12.6]], half: 1.2 },
        { box: SUMMIT_OPEN, radius: 2 }, { box: box(-13, 3, -5, 5.4), radius: 1 }, { box: box(5, 0.6, 13, 5), radius: 1 }, { box: box(12, -14.4, 20, -11.6), radius: 1 },
      ],
    },
  ],
  woods: (x, z) => Math.max(-22.4 - z, z - 20.4, Math.abs(x) - 29.8),
  forest: ['pine', 'maple', 'pine', 'maple', 'birch', 'pine', 'bush-green', 'maple'],
  props,
  lamps: [...lanternGlow(props), ...props.filter((p) => p.sprite === 'lamp-wood').map((p): Lamp => [p.at[0] + 0.6, p.at[1], 58, 90, 0xffc46a, 0.85]), ...glow(-9, 3.2, 8), ...glow(16, -14, 8), [9, 1, 60, 90, 0x9fd8ff, 0.4]],
  seed: 6161,
})
const { water, blocks } = sceneColliders(mountainScene)
/** ราวหน้าศาลาสองข้างบันได */
const RAILS = [box(12, -15.6, 14.8, -14.1), box(17.2, -15.6, 20, -14.1)]
export const mountainZone: ZoneData = {
  id: 'z06-mountain',
  name: 'ยอดเนินเมเปิล',
  ...zoneFrame(BOUNDS),
  spawn: { at: [-26, 15], facing: 90 },
  water,
  blocks: [...blocks, ...RAILS.map(toRect)],
  plaza: [-3, -14.6],
  plazaSpread: [1.1, 0.4],
  hangouts: { yaibua: [-4.4, 5.4], pan: [18.8, -12.4], nuan: [-27, 3.4], ing: [14.4, 6], hin: [6, 4.6], ladda: [-14, 15.8], ploy: [4, -16.4] },
  markers: [
    { key: 'door:lotus', label: 'ศาลาริมบึง', at: [-9, 3.6], action: 'enter', building: 'lotus', range: 4 },
    { key: 'icecave', label: 'ถ้ำน้ำแข็ง', at: [9, 1.4], action: 'tideMine' },
    { key: 'lotus-pond', label: 'บึงบัวสาย', at: [-3.4, 4], action: 'fish' },
    { key: 'summit', label: 'ยอดเนิน · ส่องกล้อง', at: [16, -16.4], action: 'view' },
    { key: 'moon', label: 'ลานชมพระจันทร์', at: [-3, -15], range: 3 },
    { key: 'to-hotspring', label: '← ไปธารน้ำพุร้อน', at: [-29, 15], range: 9 },
  ],
  exits: [{ to: 'z05-nipa-forest', edge: 'west', span: [13.75, 16.25] }],
  forage: [[-24.6, 17], [-6, 12.4], [12.6, 17], [26.8, 11.6], [24.8, -4.4], [-28, 3.2], [13.6, -1.6], [-16, -18.6], [2, -20.4], [23.4, -17], [-27, -14.4]],
}
