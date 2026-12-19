// Z1 สวนกลาง — ผังเดียวกับเกมต้นฉบับ (readable/game.mjs 34225, 34439–34452, 24714)
// ผู้เล่นเริ่มที่ (0, 6) หันไปทางบ้านปู่ (−Z) แปลงผัก 12 แปลงอยู่ซ้ายมือ คลองและท่าน้ำอยู่ขวามือ
import type { ZoneData, ZonePlot } from '../types'

const PLOT = { originX: -2, originZ: 5.8, stepX: 1.55, stepZ: 1.52, columns: 3, count: 12 }

/** พืชตั้งต้นของแต่ละแปลง (เรียงจากแถวหน้าใกล้ท่าน้ำ) ให้สวนดูมีชีวิตตั้งแต่เปิดเกม */
const STARTING_CROPS: (readonly [crop: string, stage: number] | null)[] = [
  ['eggplant', 3], ['chili', 3], null,
  ['eggplant', 3], ['eggplant', 2], ['chili', 3],
  ['lemongrass', 3], ['lemongrass', 2], ['chili', 1],
  null, ['eggplant', 1], ['lemongrass', 1],
]

const plots: ZonePlot[] = Array.from({ length: PLOT.count }, (_, i) => {
  const start = STARTING_CROPS[i]
  return {
    id: `p${i + 1}`,
    at: [PLOT.originX - (i % PLOT.columns) * PLOT.stepX, PLOT.originZ - Math.floor(i / PLOT.columns) * PLOT.stepZ],
    ...(start ? { crop: start[0], stage: start[1] } : {}),
  }
})

const zone: ZoneData = {
  id: 'z01-farm',
  name: 'สวนกลาง',
  size: [40, 40],
  spawn: { at: [0, 6], facing: 180 },
  backdrop: 'garden',
  water: [],
  colliders: [
    // พื้นที่เดินได้ของต้นฉบับ: x −9..2.1 (ริมตลิ่ง), z −12..11; หน้าบ้านเดินออกไปถึง x 4.95 ได้ช่วง z −7.3..−3.48
    { at: [-13, 0], size: [8, 40], kind: 'block' }, // ดงมะพร้าวฝั่งตะวันตก
    { at: [0, 15], size: [40, 8], kind: 'block' }, // ปลายสวนทิศใต้
    { at: [0, -16], size: [40, 8], kind: 'block' }, // ทางไปถนนริมน้ำ (เปิดเมื่อมีโซน Z2)
    { at: [6.1, 5.26], size: [8, 17.48], kind: 'block' }, // คลองหลัก (z > −3.48)
    { at: [8.95, -8], size: [8, 10], kind: 'block' }, // คลองหลังประตูน้ำ
    { at: [1.1, -9.65], size: [7.7, 4.7], kind: 'block' }, // ใต้ถุนบ้านปู่
    { at: [3.5, -10.5], size: [8.8, 5.6], height: 5.2, kind: 'solid' }, // ตัวเรือน (กันกล้องทะลุ)
  ],
  objects: [
    { key: 'maprang', category: 'characters', id: 'maprang', at: [-6, 0], label: 'มะปราง' },
    { key: 'natee', category: 'characters', id: 'natee', at: [1.85, 0.4], label: 'นที' },
    { key: 'kheng', category: 'characters', id: 'kheng', at: [4.3, -4], label: 'ลุงเข่ง' },
    { key: 'ploy', category: 'characters', id: 'ploy', at: [-8, -9.4], label: 'พลอย' },
    // สัตว์เลี้ยงตั้งต้นยืนหน้าคอก (ตำแหน่งแถวสัตว์ของต้นฉบับ) หมาข้าวตังอยู่ข้างผู้เล่น
    { key: 'dog', category: 'animals', id: 'dog', at: [0.85, 5.7], rot: 200 },
    { key: 'horse', category: 'animals', id: 'horse', at: [-7, 7.25], rot: 60 },
    { key: 'hen', category: 'animals', id: 'hen', at: [-5.74, 7.25], rot: 40 },
  ],
  signs: [
    { key: 'sell', text: 'ขายผลผลิต', at: [1.4, -4.5] },
    { key: 'home', text: 'บ้าน · นอน', at: [3.5, -5.5] },
    { key: 'gate', text: 'ประตูน้ำ', at: [4.7, -3.35] },
    { key: 'library', text: 'ห้องสมุด · พลอย', at: [-8, -9.4], height: 2.54 },
    { key: 'ranch', text: 'คอกสัตว์ · ร้านปศุสัตว์', at: [-8, 8], height: 2.54 },
    { key: 'pond', text: 'บ่อปลา', at: [0.6, 9.65], height: 2.54 },
    { key: 'bridge', text: '← สะพานสวน', at: [-9, 1], height: 2.54 },
    { key: 'pier', text: 'ท่าตกปลา', at: [1.85, 6.6], height: 1.9 },
  ],
  plots,
  exits: [
    { to: 'z02-riverside', edge: 'north', span: [-9, -2.75] },
    { to: 'z05-nipa-forest', edge: 'south', span: [-4, 0] },
    { to: 'z07-ranch', edge: 'west', span: [-2, 2] },
  ],
}

export default zone
