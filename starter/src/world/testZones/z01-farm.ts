// โซน A "สวนกลาง": บ้านปู่และลานหน้าบ้านตามเกมต้นฉบับ + ลานไร่ 36×28 ช่องทางตะวันตกเฉียงใต้ (data/farm.ts FIELD, ฉากจากฝั่งกราฟิก)
// คนในโซนมาตามตารางประจำวัน (data/town.ts + sim/schedule.ts): ลุงเข่งประจำประตูน้ำ คนอื่นแวะมาตามเวลา
import { FIELD } from '../../data/farm'
import { moatRects } from '../../sim/field'
import type { ZoneData, ZoneRect } from '../types'

const FIELD_X0 = FIELD.origin.x
const FIELD_Z0 = FIELD.origin.z
const FIELD_X1 = FIELD_X0 + FIELD.cols * FIELD.cell // −1
const FIELD_Z1 = FIELD_Z0 + FIELD.rows * FIELD.cell // 31
const EAST = 4.95
const NORTH = -12
/** ขอบตะวันตกของสนามหน้าบ้าน (เหนือลานไร่) */
const YARD_WEST = -9
/** ปลายสนามหญ้าด้านใต้ข้างบ่อปลา */
const YARD_SOUTH = 11

const rect = (x0: number, z0: number, x1: number, z1: number): ZoneRect => ({ at: [(x0 + x1) / 2, (z0 + z1) / 2], size: [x1 - x0, z1 - z0] })

const zone: ZoneData = {
  id: 'z01-farm',
  name: 'ฟาร์ม',
  center: [(FIELD_X0 + EAST) / 2, (NORTH + FIELD_Z1) / 2],
  size: [EAST - FIELD_X0, FIELD_Z1 - NORTH],
  spawn: { at: [0, 6], facing: 180 },
  scenery: 'legacy-garden',
  look: 'v3',
  field: true,
  water: [],
  blocks: [
    rect(2.1, -3.48, EAST, FIELD_Z1), // คลองฝั่งตะวันออก
    { at: [1.1, -9.65], size: [7.7, 4.7] }, // ใต้ถุน/ตัวบ้านปู่ (x > −2.75, z < −7.3)
    rect(FIELD_X0, NORTH, YARD_WEST, FIELD_Z0), // คลองและคอกทางตะวันตกของสนามหน้าบ้าน
    rect(FIELD_X1, YARD_SOUTH, 2.1, FIELD_Z1), // คลองใต้บ่อปลา
    { at: [0.6, 9.65], size: [2.2, 1.8] }, // บ่อปลา
    ...moatRects(),
  ],
  solids: [
    { at: [3.5, 2.6, -10.5], half: [4.4, 2.6, 2.8] }, // ตัวบ้าน: กันกล้องทะลุ
    { at: [-6.8, 0.5, -1.8], half: [4.2, 0.5, 0.12] }, // รั้วคอกริมสวน
  ],
  paths: [rect(-7.4, NORTH, -3.6, -5)], // ทางดินไปเมือง
  objects: [
    { key: 'dog', category: 'animals', id: 'dog', at: [0.4, 7.1], rot: 150, label: 'บิสกิต' },
  ],
  // ชาวบ้านมาตามตารางประจำวัน (sim/schedule): ลุงเข่งเฝ้าประตูน้ำทั้งวัน มะปรางมาดูแปลงหลังเลิกงาน
  hangouts: { kheng: [4.3, -4], maprang: [-6, 0.6], natee: [1.85, 0.4] },
  plaza: [-3.5, -4.5],
  markers: [
    { key: 'sell', label: 'กล่องส่งของ', at: [1.4, -4.5], action: 'ship' },
    { key: 'door:gatehut', label: 'กระท่อมลุงวอลเตอร์', at: [2.5, -3.75], action: 'enter', building: 'gatehut' },
    { key: 'home', label: 'บ้าน · นอน', at: [3.5, -5.5], action: 'sleep' },
    { key: 'sluice', label: 'ประตูระบายน้ำโรงสี', at: [4.7, -3.35], action: 'gate' },
    { key: 'chest', label: 'หีบเครื่องมือ', at: [1.9, -6.6], action: 'chest' },
    { key: 'tap', label: 'ก๊อกน้ำ', at: [0.2, -6.8], action: 'tap' },
    { key: 'pond', label: 'บ่อปลา', at: [0.6, 9.65], action: 'fish' },
    { key: 'pier', label: 'ท่าตกปลา', at: [2.1, 1.2], action: 'fish' },
    { key: 'coop', label: 'คอกริมสวน', at: [-8.4, -5.5], action: 'ranch' }, // สัตว์ของผู้เล่นวาดโดย render/herd.ts
    { key: 'exit-west', label: 'ไปเนินเมเปิล', at: [-8.6, 1], range: 4 },
    { key: 'exit-north', label: 'ไปเมืองฮันนี่ฮิลล์', at: [-5.5, -11.4], range: 4 },
    { key: 'exit-east', label: 'ไปทุ่งโคลเวอร์', at: [4.6, -5.4], range: 4 },
  ],
  plots: [],
  // ทางออกตาม docs/CAST_AND_TOWN.md หัวข้อ 2: ซ้าย→B เนินเมเปิล · บน→D เมือง · ขวา→C ทุ่งโคลเวอร์ (ข้ามสันประตูน้ำมุมตะวันออกเฉียงเหนือ)
  exits: [
    { to: 'z05-nipa-forest', edge: 'west', span: [-1.4, 2.8], line: YARD_WEST },
    { to: 'z02-riverside', edge: 'north', span: [-9, -2.75] },
    { to: 'z07-ranch', edge: 'east', span: [-7.3, -4.5] },
  ],
}

export default zone
