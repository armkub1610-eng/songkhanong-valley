// โซน A ฉบับ 2D (docs/tasks/remodel-2d-farm.md) — ผัง ตัวชน และจุดใช้งานจาก farm2d/layout.ts
// id ชื่อ กุญแจจุดใช้งาน และตารางไร่เหมือนเดิมทุกอย่าง เซฟเก่าใช้ต่อได้ · ฉบับ 3D เดิมยังอยู่ที่ testZones/z01-farm.ts (เปิดด้วย ?render=3d)
import { BOUNDS, BRIDGES, farmBlocks, PEN_SLOTS } from '../farm2d/layout'
import { moatRects } from '../sim/field'
import type { ZoneData } from './types'

export const farm2dZone: ZoneData = {
  id: 'z01-farm',
  name: 'สวนกลาง',
  flat: true,
  center: [(BOUNDS.x0 + BOUNDS.x1) / 2, (BOUNDS.z0 + BOUNDS.z1) / 2],
  size: [BOUNDS.x1 - BOUNDS.x0, BOUNDS.z1 - BOUNDS.z0],
  spawn: { at: [-1.3, -4.1], facing: 0 },
  field: true,
  water: [],
  blocks: [...farmBlocks(), ...moatRects()],
  pen: PEN_SLOTS,
  objects: [{ key: 'dog', category: 'animals', id: 'dog', at: [2.1, 8.6], rot: 30, label: 'ข้าวตัง' }],
  hangouts: { kheng: [5.9, 2.2], maprang: [-9.6, 2.2], natee: [6.1, 7.2] },
  plaza: [-11.5, -1.6],
  markers: [
    { key: 'sell', label: 'กล่องส่งของ', at: [-3.6, -2.8], action: 'ship' },
    { key: 'door:gatehut', label: 'กระท่อมลุงเข่ง', at: [4.1, 1], action: 'enter', building: 'gatehut' },
    { key: 'home', label: 'บ้าน · นอน', at: [-1.3, -5], action: 'sleep' },
    { key: 'sluice', label: 'ประตูน้ำ', at: [6.8, 0.6], action: 'gate' },
    { key: 'chest', label: 'หีบเครื่องมือ', at: [2.7, -4.1], action: 'chest' },
    { key: 'tap', label: 'ก๊อกน้ำ', at: [-5.1, -4.1], action: 'tap' },
    { key: 'pond', label: 'บ่อปลา', at: [3.4, 11.8], action: 'fish' },
    { key: 'pier', label: 'ท่าตกปลา', at: [6.8, 20], action: 'fish' },
    { key: 'coop', label: 'คอกริมสวน', at: [-24.4, -3.1], action: 'ranch' },
    { key: 'exit-west', label: 'ไปเนินไผ่', at: [-40.4, 1], range: 4 },
    { key: 'exit-north', label: 'ไปเมืองทรงคนอง', at: [-8.2, -13.6], range: 4 },
    { key: 'exit-east', label: 'ไปทุ่งลมใต้', at: [7.4, 5], range: 4 },
  ],
  plots: [],
  exits: BRIDGES.map((b) => ({
    to: b.to,
    edge: b.edge,
    line: b.line,
    span: b.edge === 'north' ? [b.deck.x0, b.deck.x1] : [b.deck.z0, b.deck.z1],
  })),
}
