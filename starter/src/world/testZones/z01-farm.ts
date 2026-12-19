// โซนทดสอบ "สวนกลาง" — ผังตามเกมต้นฉบับ (readable/game.mjs: ฉาก 24108–24553, แปลง 34447, ทางเดิน St() 24714)
// ใช้จนกว่า world/zones/z01-farm.mjs ของจริงจะเข้ามา (id เดียวกันจะทับไฟล์นี้เอง)
// คนในโซนมาตามตารางประจำวัน (data/town.ts + sim/schedule.ts): ลุงเข่งประจำประตูน้ำ คนอื่นแวะมาตามเวลา
import type { ZoneData, ZonePlot } from '../types'

// แปลง 12 ช่องเดิม: 3 คอลัมน์ × 4 แถว ระยะ 1.55 × 1.52
const plots: ZonePlot[] = Array.from({ length: 12 }, (_, i) => {
  const at: [number, number] = [-2 - (i % 3) * 1.55, 5.8 - Math.floor(i / 3) * 1.52]
  if (i === 0) return { id: 'p1', at } // แปลงแรกยังไม่พรวน (ต้นฉบับให้ผู้เล่นเริ่มที่แปลงนี้)
  const crop = ['chili', 'eggplant', 'lemongrass'][i < 3 ? 1 : Math.floor(i / 3) - 1]
  return { id: `p${i + 1}`, at, crop, stage: 3, tilled: true, wet: true }
})

// ช่องดินที่ยังรก (เฟส 4): คอลัมน์ที่ 4 ทางตะวันตก 4 ช่อง (เว้นช่องข้างมะปรางไว้ให้เดินเข้าไปคุยได้) + แถวที่ 5 ทางเหนือ 2 ช่อง — ต้องเก็บเศษซากก่อนไถ
const wild: ZonePlot[] = [
  { id: 'p13', at: [-6.65, 5.8], debris: 'weed' },
  { id: 'p14', at: [-6.65, 4.28], debris: 'stone' },
  { id: 'p15', at: [-6.65, 2.76], debris: 'twig' },
  { id: 'p16', at: [-6.65, 7.32], debris: 'weed' },
  { id: 'p17', at: [-2, -0.28], debris: 'twig' },
  { id: 'p18', at: [-3.55, -0.28], debris: 'stone' },
]

const zone: ZoneData = {
  id: 'z01-farm',
  name: 'สวนกลาง',
  // ขอบเขตเดินได้ของต้นฉบับ: x −9..4.95, z −12..11
  center: [-2.025, -0.5],
  size: [13.95, 23],
  spawn: { at: [0, 6], facing: 180 },
  scenery: 'legacy-garden',
  water: [],
  blocks: [
    { at: [3.525, 3.76], size: [2.85, 14.48] }, // คลองฝั่งตะวันออก (x > 2.1, z > −3.48)
    { at: [1.1, -9.65], size: [7.7, 4.7] }, // ใต้ถุน/ตัวบ้านปู่ (x > −2.75, z < −7.3)
  ],
  solids: [{ at: [3.5, 2.6, -10.5], half: [4.4, 2.6, 2.8] }], // ตัวบ้าน: กันกล้องทะลุ
  objects: [
    { key: 'dog', category: 'animals', id: 'dog', at: [-0.9, 7.1], rot: 150, label: 'ข้าวตัง' },
    { key: 'horse', category: 'animals', id: 'horse', at: [-5.74, 7.25], rot: 80, facePlayer: true },
    { key: 'hen', category: 'animals', id: 'hen', at: [-4.48, 7.25], rot: 100, facePlayer: true },
  ],
  // ชาวบ้านมาตามตารางประจำวัน (sim/schedule): ลุงเข่งเฝ้าประตูน้ำทั้งวัน มะปรางมาดูแปลงหลังเลิกงาน
  hangouts: { kheng: [4.3, -4], maprang: [-6, 0], natee: [1.85, 0.4] },
  plaza: [-4.5, -4.5],
  markers: [
    { key: 'sell', label: 'กล่องส่งของ', at: [1.4, -4.5], action: 'ship' },
    { key: 'door:gatehut', label: 'กระท่อมลุงเข่ง', at: [2.5, -3.75], action: 'enter', building: 'gatehut' },
    { key: 'home', label: 'บ้าน · นอน', at: [3.5, -5.5], action: 'sleep' },
    { key: 'sluice', label: 'ประตูน้ำ', at: [4.7, -3.35], action: 'gate' },
    { key: 'chest', label: 'หีบเครื่องมือ', at: [1.9, -6.6], action: 'chest' },
    { key: 'pond', label: 'บ่อปลา', at: [0.6, 9.65] },
    { key: 'pier', label: 'ท่าตกปลา', at: [2.1, 1.2] },
    { key: 'coop', label: 'คอกริมสวน', at: [-8, 8] },
    { key: 'exit-west', label: 'ไปเนินไผ่', at: [-8.6, 2], range: 4 },
    { key: 'exit-north', label: 'ไปเมืองทรงคนอง', at: [-5.5, -11.4], range: 4 },
    { key: 'exit-east', label: 'ไปทุ่งลมใต้', at: [4.6, -5.4], range: 4 },
  ],
  plots: [...plots, ...wild],
  // ทางออกตาม docs/CAST_AND_TOWN.md หัวข้อ 2 (มีผลเหนือ HARVEST_PLAN 8.1): โซน A ซ้าย→B เนินไผ่ · บน→D เมือง · ขวา→C ทุ่งลมใต้
  // รหัสโซน: z05 (+z09 z10) = B, z02 (+z03 z04 z06) = D, z07 = C — ทางขวาข้ามสันประตูน้ำที่มุมตะวันออกเฉียงเหนือ
  exits: [
    { to: 'z05-nipa-forest', edge: 'west', span: [0, 4] },
    { to: 'z02-riverside', edge: 'north', span: [-9, -2.75] },
    { to: 'z07-ranch', edge: 'east', span: [-7.3, -4.5] },
  ],
}

export default zone
