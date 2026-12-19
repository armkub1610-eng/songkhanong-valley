// ผังโซน B–E (โซนทดสอบจนกว่าฝั่งกราฟิกจะส่งฉากจริง) + ฉากภายในอาคารแบบมาตรฐาน — ข้อมูลล้วน
// ผังและตำแหน่งออกแบบเองตาม docs/CAST_AND_TOWN.md หัวข้อ 2–3: ฟาร์มล่างกลาง เนินซ้าย เมืองบน ทุ่งสัตว์ขวา หาดขวาสุด
import { BUILDING, BUILDINGS, ZONES, type ZoneKey } from '../data/town'
import type { ZoneData, ZoneExit, ZoneMarker, ZoneObject } from './types'

/** ระยะจากกลางอาคารถึงจุดหน้าประตู */
const DOOR_OUT = 3.4

interface Lot {
  id: string
  at: [number, number]
  /** หมุน (องศา): 0 = หน้าบ้านหัน +Z, 180 = หัน −Z, 90 = หัน +X, −90 = หัน −X */
  rot?: number
}

function buildingObject(lot: Lot): ZoneObject {
  const b = BUILDING[lot.id]
  const r = ((lot.rot ?? 0) * Math.PI) / 180
  return {
    key: `b:${lot.id}`,
    category: 'buildings',
    id: b.asset,
    at: lot.at,
    rot: lot.rot ?? 0,
    solid: true,
    label: b.name,
    building: lot.id,
    door: [lot.at[0] + Math.sin(r) * DOOR_OUT, lot.at[1] + Math.cos(r) * DOOR_OUT],
  }
}

function townZone(
  key: ZoneKey,
  size: [number, number],
  spawn: [number, number],
  lots: Lot[],
  exits: ZoneExit[],
  markers: ZoneMarker[],
  plaza: [number, number],
  hangouts: Record<string, [number, number]> = {},
  plazaSpread: [number, number] = [1, 1],
): ZoneData {
  return {
    id: ZONES[key].id,
    name: ZONES[key].name,
    size,
    spawn: { at: spawn, facing: 180 },
    water: [],
    objects: lots.map(buildingObject),
    markers,
    plots: [],
    exits,
    plaza,
    plazaSpread,
    hangouts,
  }
}

const A = ZONES.A.id, C = ZONES.C.id, D = ZONES.D.id, E = ZONES.E.id

/** D เมืองทรงคนอง: ถนนวนรอบลานกลาง อาคาร 14 หลัง ศาลาวัดมุมบนขวา */
const town = townZone(
  'D',
  [60, 44],
  [0, 18],
  [
    { id: 'library', at: [-23, -14] },
    { id: 'hall', at: [-13, -14] },
    { id: 'lab', at: [-3, -14] },
    { id: 'clinic', at: [7, -14] },
    { id: 'temple', at: [20, -14] },
    { id: 'grocery', at: [-23, 13], rot: 180 },
    { id: 'smith', at: [-13, 13], rot: 180 },
    { id: 'florist', at: [10, 13], rot: 180 },
    { id: 'radio', at: [20, 13], rot: 180 },
    { id: 'chief', at: [-25, 3], rot: 90 },
    { id: 'niam', at: [-25, -5], rot: 90 },
    { id: 'kitchen', at: [25, -4], rot: -90 },
    { id: 'pier', at: [25, 4], rot: -90 },
    { id: 'market', at: [0, -3] },
  ],
  [
    { to: A, edge: 'south', span: [-3, 3] },
    { to: E, edge: 'east', span: [-11, -8] },
    { to: C, edge: 'east', span: [9, 12] },
  ],
  [
    { key: 'plaza', label: 'ลานกลางเมือง', at: [0, 4], range: 6 },
    { key: 'to-farm', label: 'ไปสวนกลาง', at: [0, 20.5], range: 5 },
    { key: 'to-beach', label: 'ไปหาดเลน', at: [28.5, -9.5], range: 5 },
    { key: 'to-ranch', label: 'ไปทุ่งลมใต้', at: [28.5, 10.5], range: 5 },
  ],
  [0, 5],
  { ploy: [-23, -8.5], saeng: [21.5, 6.5], chit: [19, 0] },
  [1.7, 0.7],
)

/** C ทุ่งลมใต้: คอกบัวผัน เล้าเดช ลานประกวดสัตว์ */
const ranch = townZone(
  'C',
  [40, 28],
  [-17, 0],
  [
    { id: 'ranch', at: [-6, -8] },
    { id: 'coop', at: [8, -8] },
  ],
  [
    { to: A, edge: 'west', span: [-3, 3] },
    { to: D, edge: 'north', span: [12, 16] },
    { to: E, edge: 'east', span: [-3, 3] },
  ],
  [
    { key: 'ring', label: 'ลานประกวดสัตว์', at: [0, 6], range: 6 },
    { key: 'to-farm', label: 'ไปสวนกลาง', at: [-18.5, 0], range: 5 },
    { key: 'to-town', label: 'ไปเมือง', at: [14, -12.5], range: 5 },
    { key: 'to-beach', label: 'ไปหาดเลน', at: [18.5, 0], range: 5 },
  ],
  [0, 4],
  { taphan: [-3, -3.5] },
)

/** B เนินไผ่: ป่าจากป่าไผ่ บ้านช่างไม้ บ่อน้ำอุ่น น้ำตก (ฉากสวยอย่างเดียว) สระบัวและศาลาบัว ปากเหมือง ยอดเนิน */
const hill = townZone(
  'B',
  [48, 36],
  [21, 0],
  [
    { id: 'carpenter', at: [10, -9] },
    { id: 'lotus', at: [-12, -10] },
    { id: 'mine', at: [-19, 7], rot: 90 },
  ],
  [{ to: A, edge: 'east', span: [-3, 3] }],
  [
    { key: 'spring', label: 'บ่อน้ำอุ่น', at: [0, 9], range: 5 },
    { key: 'waterfall', label: 'น้ำตก', at: [-20, -14], range: 6 },
    { key: 'hilltop', label: 'ยอดเนิน', at: [-3, -15], range: 6 },
    { key: 'bamboo', label: 'ป่าไผ่', at: [8, 9], range: 5 },
    { key: 'pond', label: 'สระบัว', at: [-12, -3], range: 5 },
    { key: 'to-farm', label: 'ไปสวนกลาง', at: [22.5, 0], range: 5 },
  ],
  [4, 2],
  { ing: [1.5, 8], nuan: [-6, -15], pan: [-3, -13.5], ladda: [9, 9.5], yaibua: [-11, -4] },
)

/** E หาดเลนปากคลอง: ท่าเรือ เรือเร่ ร้านริมหาด จุดตกปลา */
const beach = townZone(
  'E',
  [40, 24],
  [-17, 0],
  [
    { id: 'boat', at: [0, -5] },
    { id: 'beach', at: [12, -5] },
  ],
  [
    { to: C, edge: 'west', span: [-3, 3] },
    { to: D, edge: 'north', span: [-16, -12] },
  ],
  [
    { key: 'fishing', label: 'จุดตกปลาปากคลอง', at: [6, 8], range: 5 },
    { key: 'shells', label: 'หาดเลน', at: [-6, 8], range: 5 },
    { key: 'to-ranch', label: 'ไปทุ่งลมใต้', at: [-18.5, 0], range: 5 },
    { key: 'to-town', label: 'ไปเมือง', at: [-14, -10.5], range: 5 },
  ],
  [0, 3],
  { natee: [-3, 7], june: [-7, 8.5], saeng: [6.5, 8.5], khram: [10, 6] },
)

export const TOWN_ZONES: ZoneData[] = [town, ranch, hill, beach]

/** ฉากภายในอาคารแบบมาตรฐาน: ห้องเดียว มีเคาน์เตอร์และประตูออก (ฝั่งกราฟิกจะแทนด้วยฉากจริงทีละหลัง) */
export const INTERIOR_PREFIX = 'in:'
export const INTERIOR = { size: [10, 8] as [number, number], exit: [0, 3.2] as [number, number], counter: [0, -1.6] as [number, number] }

export function interiorZone(buildingId: string): ZoneData {
  const b = BUILDING[buildingId]
  if (!b) throw new RangeError(`ไม่พบอาคาร ${buildingId}`)
  // คนในอาคารยืนที่หัวเคาน์เตอร์และมุมห้อง (เดินเข้าไปคุยได้ ไม่ถูกเคาน์เตอร์กั้น)
  const slots: [number, number][] = [
    [2.5, -1.5],
    [-2.9, -2.2],
    [3.6, 0.6],
  ]
  return {
    id: `${INTERIOR_PREFIX}${b.id}`,
    name: b.name,
    size: INTERIOR.size,
    spawn: { at: [0, 2.2], facing: 180 },
    water: [],
    objects: [],
    markers: [
      { key: 'exit', label: 'ออก', at: INTERIOR.exit, action: 'exit', range: 4 },
      { key: 'counter', label: b.kind === 'shop' ? 'เคาน์เตอร์' : b.services, at: INTERIOR.counter, action: 'counter', range: 5 },
    ],
    plots: [],
    exits: [],
    indoor: true,
    building: b.id,
    plaza: [0, 0.5],
    hangouts: Object.fromEntries(b.residents.map((id, i) => [id, slots[i % slots.length]])),
  }
}

/** อาคารทั้งหมดที่วางในโซนทดสอบ (ใช้ตรวจว่าครบ 22 แห่ง) */
export function placedBuildings(zones: ZoneData[]): string[] {
  return zones.flatMap((z) => z.objects.filter((o) => o.building).map((o) => o.building!))
}

export const allBuildingIds = (): string[] => BUILDINGS.map((b) => b.id)
