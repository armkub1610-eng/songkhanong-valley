// โซน C ทุ่งลมใต้: โรงวัว ไซโล คอกม้า ลานประกวด ร้านคอกบัวผัน เล้าเดช ล้อมทุ่งวัวกลางโซน (แบบจัดวาง 2d-v3/scenes/zone-c-ranch.png)
import type { ZoneData } from '../../world/types'
import { box, type Prop } from '../layout'
import { bush, flatOne, glow, house, Land, makeScene, rock, sceneColliders, thing, tree, zoneFrame, type At } from '../scene'

const BOUNDS = box(-36, -22, 38, 25)
const props: Prop[] = [
  house('b-barn2', -9, -9, 14.4, 5), house('b-silo', 1.6, -9.4, 5.4, 2.4), house('b-stable', 11.4, -9, 12.8, 4.6), house('b-arena', 26.6, -1, 16, 8),
  house('b-ranch', -25, 0, 13, 4.8), house('b-poultry', 24.6, 12, 12.4, 4.4),
  { sprite: 'koon', at: [-14, 1], foot: [1.05, 0.6], fade: true, sway: 1, shadow: 'tree' },
  ...([[-17.6, -8.6], [-32, -7], [18.6, 5.2], [33.8, 8], [-32.6, 9], [16, 11.4]] as At[]).map(([x, z], i) => tree(i % 3 ? 'mango' : 'coconut', x, z)),
  thing('hay', -13.6, 6.8, 1.7, 0.5), thing('hay', -12, 7.2, 1.7, 0.5), thing('hay', 4.6, -7.9, 1.7, 0.5), thing('hay', 6.6, 6.4, 1.7, 0.5), thing('logs', -17, 1, 1.5, 0.4),
  thing('bench', -31, 3.8, 1.6, 0.4), thing('bench', 14.4, 4.4, 1.6, 0.4),
  ...([[-32.4, 0], [-17.4, -0.4], [-16.6, -8.8], [4.4, -9.6], [18.6, -9], [18, -1.4], [35, -1.4], [17.6, 11.8], [31.4, 11.8], [-9, 4.4], [10.8, 6.4], [-9.2, 13], [9.8, 13], [-15.6, 9.6], [-20, 8.4], [-26, 8], [-31, 15.6], [-22, 17.6], [-12, 18.4], [-2, 18.6], [8, 18.4], [18, 17.8], [28, 17.6], [34, 14], [19.4, 7.2], [-5, -3.6], [6.4, -3.4], [-13.6, -3.4]] as At[]).map(([x, z], i) => bush(['bush-flower', 'bush-yellow', 'wild', 'bush-flower', 'bush-gold'][i % 5], x, z)),
  rock('rock-a', 16.6, 6.8), rock('rock-b', -19.4, 6.2), rock('rock-b', 32.6, 4.4), rock('rock-a', -6, 18.6),
  ...([[-25, 1.4], [-24, 2], [-9, -7.4], [11, -7.4], [25, 13.4], [26.4, 14], [0.4, -4.6], [0.6, -1.6]] as At[]).map(([x, z], i) => flatOne(`step-${'abcd'[i % 4]}`, x, z)),
]
export const ranchScene = makeScene({
  id: 'z07-ranch',
  atlas: 'ranch',
  bounds: BOUNDS,
  water: [{ line: [[-60, 32], [60, 32]], half: 1 }],
  ground: [
    { kind: Land.soil, areas: [{ box: box(-3.4, 8, 4.4, 11), radius: 1.4 }] },
    {
      kind: Land.path,
      areas: [
        { line: [[-38, 2.4], [-26, 2], [-14, 2.6], [0, 2], [14, 2.2], [26, 1.4], [40, 2]], half: 1.3 },
        { line: [[-38, 14.6], [-24, 14.4], [-10, 15], [12, 15], [20, 14.2], [30, 14.2]], half: 1.15 },
        { line: [[-15, -7.4], [0, -7.2], [16, -7.4]], half: 1.1 }, { line: [[0.6, -7], [0.6, 2]], half: 1.2 },
        { line: [[13, 2.4], [13, 14.6]], half: 1 }, { line: [[-16.6, 2.6], [-17.4, 9], [-17, 14.4]], half: 1 },
        { box: box(-30, 0, -20, 3), radius: 1 }, { box: box(19.6, 12, 30.4, 15), radius: 1 }, { box: box(21, -1.2, 32, 2), radius: 1.2 },
      ],
    },
  ],
  woods: (x, z) => Math.max(-14.6 - z, z - 20.6, x - 36, -34 - x),
  forest: ['mango', 'coconut', 'mango', 'bush-flower', 'bamboo', 'mango', 'nipa'],
  props,
  // ทุ่งวัว: เว้นช่องประตูด้านเหนือ
  fencesH: [[-8, -0.6, 5], [2, 9, 5], [-8, 9, 13.2]],
  fencesV: [[5, 13.2, -8], [5, 13.2, 9]],
  lamps: [...glow(-9, -9, 13), ...glow(11.4, -9, 12), ...glow(-25, 0, 12), ...glow(24.6, 12, 11), ...glow(26.6, -9, 12)],
  roamers: [
    ['cow', [-6.6, 6.6, 2, 8.6], 0.5, 0.7], ['cow', [0, 9.4, 7.6, 11.8], 0.45, 0.8], ['calf', [-6.6, 9.6, -1, 12], 0.7, 0.6], ['sheep', [2.4, 6.4, 7.6, 8.8], 0.5, 0.7],
    ['horse', [5.6, -5.4, 14, -2.6], 0.9, 0.5], ['foal', [-10, -5.2, -3, -2.6], 1, 0.5],
    ['hen', [18.6, 15.6, 26, 17], 0.6, 0.5], ['hen', [22, 15.6, 31, 17], 0.6, 0.5], ['chick', [20, 15.6, 28, 17], 0.7, 0.4], ['dog', [-22, 4, -16, 7], 0.9, 0.7],
  ],
  petals: [-14, 1],
  seed: 7171,
})
const { water, blocks } = sceneColliders(ranchScene)
export const ranchZone: ZoneData = {
  id: 'z07-ranch',
  name: 'ทุ่งลมใต้',
  ...zoneFrame(BOUNDS),
  spawn: { at: [-10, 2.6], facing: 180 },
  water,
  blocks,
  plaza: [6, 2.9],
  plazaSpread: [1.2, 0.3],
  hangouts: { bua: [9, -6.4], taphan: [-29.4, 2.4], jet: [3, -4.4] },
  markers: [
    { key: 'door:ranch', label: 'คอกเดซี่', at: [-25, 0.4], action: 'enter', building: 'ranch', range: 4 },
    { key: 'door:coop', label: 'เล้าไบรอัน', at: [27.8, 12.4], action: 'enter', building: 'coop', range: 4 },
    { key: 'barn', label: 'โรงวัว', at: [-9, -8.6] },
    { key: 'stable', label: 'คอกม้า', at: [11.4, -8.6] },
    { key: 'arena', label: 'ลานประกวดสัตว์', at: [26.6, -0.4], range: 3 },
    { key: 'pasture', label: 'ทุ่งวัว', at: [0.7, 4.4], range: 3 },
    { key: 'to-town', label: 'ไปเมืองฮันนี่ฮิลล์', at: [-33.6, 2.4], range: 4 },
    { key: 'to-farm', label: 'กลับฟาร์ม', at: [-33.6, 14.6], range: 4 },
    { key: 'to-beach', label: 'ไปหาดเลน', at: [35.8, 1.9], range: 4 },
  ],
  exits: [
    { to: 'z02-riverside', edge: 'west', span: [1, 3.8] },
    { to: 'z01-farm', edge: 'west', span: [13.2, 16] },
    { to: 'z08-mudflat', edge: 'east', span: [0.5, 3.3] },
  ],
  forage: [[-31, 6], [-22.4, 9.4], [-11.4, 6], [16.4, 9.8], [31.6, 6.2], [16.8, -4.4]],
}
