// ฉากทดลองของเฟส 0: พื้นตัดร่องน้ำจากข้อมูล + ชิ้นงานจาก models/ (เปิดด้วย ?zone=demo-ridge)
import type { ZoneData } from '../types'

const zone: ZoneData = {
  id: 'demo-ridge',
  name: 'สวนยกร่อง (ฉากทดลองเฟส 0)',
  size: [34, 28],
  spawn: { at: [0, 5], facing: 180 },
  water: [
    { at: [10, 0], size: [4, 28] }, // คลองหลักฝั่งตะวันออก
    { at: [-2, -2.5], size: [20, 1] }, // ร่องน้ำสวนยกร่อง
  ],
  objects: [
    { key: 'house', category: 'buildings', id: 'grandpa', at: [-8, -8], solid: true, label: 'บ้านปู่' },
    { key: 'shipping', category: 'buildings', id: 'shipping', at: [-3.5, -5.2], solid: true, label: 'กล่องส่งของ' },
    { key: 'kennel', category: 'buildings', id: 'kennel', at: [-12.5, -3], rot: 90, solid: true, label: 'บ้านบิสกิต' },
    { key: 'gate', category: 'buildings', id: 'gate', at: [10, -9], solid: true, label: 'ประตูระบายน้ำโรงสี' },
    { key: 'dock', category: 'buildings', id: 'dock', at: [7.2, 6], rot: 90, solid: false, label: 'ท่าเรือ' },
    { key: 'cassia', category: 'nature', id: 'cassia', at: [-11, 6], solid: true, label: 'ต้นแอปเปิลทองใหญ่' },
    { key: 'mango', category: 'nature', id: 'mango', at: [4.5, -7], solid: true, label: 'ต้นมะม่วง' },
    { key: 'rock', category: 'nature', id: 'rock', at: [5, 9], solid: true },
    { key: 'dog', category: 'animals', id: 'dog', at: [-11, -1.2], rot: 140, solid: false, label: 'บิสกิต' },
  ],
  plots: [
    { id: 'p1', at: [-1, 1], crop: 'chili', stage: 3 },
    { id: 'p2', at: [0, 1], crop: 'eggplant', stage: 2 },
    { id: 'p3', at: [1, 1], crop: 'lemongrass', stage: 1 },
    { id: 'p4', at: [-1, 2] },
    { id: 'p5', at: [0, 2], crop: 'sunflower', stage: 3 },
    { id: 'p6', at: [1, 2] },
  ],
  exits: [
    { to: 'z02-riverside', edge: 'north', span: [-4, 0] },
    { to: 'z05-nipa-forest', edge: 'south', span: [-4, 0] },
    { to: 'z07-ranch', edge: 'west', span: [-2, 2] },
  ],
}

export default zone
