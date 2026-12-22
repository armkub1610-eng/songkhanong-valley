// โซน A ฉบับ 2D (docs/tasks/remodel-2d-farm.md) — ผัง ตัวชน และจุดใช้งานจาก farm2d/layout.ts
// id ชื่อ กุญแจจุดใช้งาน และตารางไร่เหมือนเดิมทุกอย่าง เซฟเก่าใช้ต่อได้ · ฉบับ 3D เดิมยังอยู่ที่ testZones/z01-farm.ts (เปิดด้วย ?render=3d)
import { BARREL_AT, BOUNDS, BRIDGES, CELLAR_DOOR, cellarProps, PROPS, farmBlocks, farmWater, PEN_SLOTS } from '../farm2d/layout'
import { moatRects } from '../sim/field'
import { setFarmProps } from '../farm2d/scenes'
import { WINE } from '../data/wine'
import type { ZoneData } from './types'

export const farm2dZone: ZoneData = {
  id: 'z01-farm',
  name: 'ฟาร์ม',
  flat: true,
  center: [(BOUNDS.x0 + BOUNDS.x1) / 2, (BOUNDS.z0 + BOUNDS.z1) / 2],
  size: [BOUNDS.x1 - BOUNDS.x0, BOUNDS.z1 - BOUNDS.z0],
  spawn: { at: [-1.3, 0.2], facing: 0 },
  field: true,
  water: farmWater(),
  blocks: [...farmBlocks(), ...moatRects()],
  pen: PEN_SLOTS,
  objects: [{ key: 'dog', category: 'animals', id: 'dog', at: [4, 3.4], rot: 30, label: 'บิสกิต' }],
  hangouts: { kheng: [4.2, 11.9], maprang: [-9.4, 2.2], natee: [2.2, 7] },
  plaza: [-10.5, 1.2],
  plazaSpread: [1, 0.1],
  markers: [
    { key: 'sell', label: 'กล่องส่งของ', at: [-5.1, 1], action: 'ship' },
    { key: 'door:gatehut', label: 'กระท่อมลุงวอลเตอร์', at: [3.2, 11.3], action: 'enter', building: 'gatehut' },
    { key: 'home', label: 'บ้าน · นอน', at: [-1.3, -0.6], action: 'sleep' },
    { key: 'sluice', label: 'ประตูระบายน้ำโรงสี', at: [6.6, 11.3], action: 'gate' },
    { key: 'chest', label: 'หีบเครื่องมือ', at: [6.2, 0], action: 'chest' },
    { key: 'mailbox', label: 'ตู้จดหมาย', at: [3.3, 0.9], action: 'mailbox' },
    { key: 'tap', label: 'ก๊อกน้ำ', at: [4.9, 0.8], action: 'tap' },
    { key: 'pond', label: 'บ่อปลา', at: [3.4, 19.1], action: 'fish' },
    { key: 'pier', label: 'ท่าตกปลา', at: [6.6, 20.4], action: 'fish' },
    { key: 'coop', label: 'คอกริมสวน', at: [-16.4, -0.7], action: 'ranch' },
    { key: 'exit-west', label: '← ไปเนินเมเปิล', at: [-40.4, 1], range: 9 },
    { key: 'exit-north', label: '↑ ไปเมืองฮันนี่ฮิลล์', at: [-18.7, -10.1], range: 9 },
    { key: 'exit-south', label: '↓ ไปชายหาด', at: [1, 33], range: 9 },
    { key: 'exit-east', label: '→ ไปทุ่งโคลเวอร์', at: [7.4, 5], range: 9 },
  ],
  plots: [],
  exits: BRIDGES.map((b) => ({
    to: b.to,
    edge: b.edge,
    line: b.line,
    span: b.edge === 'north' || b.edge === 'south' ? [b.deck.x0, b.deck.x1] : [b.deck.z0, b.deck.z1],
  })),
}

const plain = { blocks: farm2dZone.blocks!, markers: farm2dZone.markers! }
/** ห้องบ่มไวน์ในฟาร์ม: ภาพ ตัวชน และจุดกด (null = ยังไม่สร้าง) */
export function setCellar(barrels: string[] | null): void {
  const props = barrels ? cellarProps(barrels) : PROPS
  setFarmProps(props)
  farm2dZone.blocks = barrels ? [...farmBlocks(props), ...moatRects()] : plain.blocks
  farm2dZone.markers = barrels
    ? [
        ...plain.markers,
        { key: 'cellar', label: 'ห้องบ่มไวน์', at: CELLAR_DOOR, action: 'cellar', range: 5 },
        ...BARREL_AT.slice(0, WINE.barrels).map((at, i) => ({ key: `barrel:${i}`, label: `ถัง ${i + 1}`, at: [at[0], at[1] + 0.4] as [number, number], action: 'barrel' as const, range: 3 })),
      ]
    : plain.markers
}
