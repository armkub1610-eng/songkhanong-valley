// ข้อมูลโซน B–E ประกอบจากฉากจริงของฝั่งกราฟิก (assets.zones) + ฉากภายในอาคาร — ข้อมูลล้วน
import * as assets from '../assets/registry'
import { FISH_SPOTS, MINE, MINE_NAME, type MineId } from '../data/gather'
import { GREENHOUSE_PLOTS } from '../data/home'
import { BUILDING, BUILDINGS, ZONES } from '../data/town'
import { mineLayout } from '../sim/mine'
import { cutRects } from './geometry'
import type { ZoneBox, ZoneData, ZoneExit, ZoneGate, ZoneMarker, ZoneObject, ZoneRect } from './types'

/** อาคารในฉากที่ใช้ชื่ออื่นใน data/town.ts */
const LOT_BUILDING: Record<string, string> = { dock: 'boat' }
/** อาคารในฉากที่ไม่ใช่ 22 แห่งของเมือง (เข้าไม่ได้ มีแค่ป้าย) */
const LOT_LABEL: Record<string, string> = { barn: 'โรงวัว', stable: 'คอกม้า' }

/** ป้ายในฉากของฝั่งกราฟิกที่กดใช้ได้ ("โซน:ป้าย") */
const MARKER_ACTION: Record<string, ZoneMarker['action']> = {
  ...Object.fromEntries(Object.keys(FISH_SPOTS).map((k) => [k, 'fish' as const])),
  'z05-nipa-forest:hotspring': 'soak',
  'z05-nipa-forest:icecave': 'tideMine',
}

/** ป้ายในฉาก 2D ที่กดใช้ได้ แต่ฉากไม่ได้ระบุว่าทำอะไร ("โซน:ป้าย") */
export const SPOT_ACTION: Record<string, ZoneMarker['action']> = { 'z03-plaza:notice': 'notice', 'z04-forest:stump': 'chop' }

/** ส่วนที่เป็นกติกาเกม เติมบนฉากของฝั่งกราฟิก */
interface SceneExtra {
  exits?: ZoneExit[]
  markers?: ZoneMarker[]
  /** ป้ายในฉากที่ไม่ใช้ */
  dropMarkers?: string[]
  hangouts: Record<string, [number, number]>
  gates?: ZoneGate[]
  bridges?: ZoneRect[]
  /** ขยับอาคารจากตำแหน่งในฉาก */
  move?: Record<string, [number, number]>
  /** อาคารเปิดโล่งที่เดินผ่านได้: ใช้กล่องเสาแทนกล่องเต็มหลัง */
  open?: Record<string, ZoneBox[]>
  /** จุดหน้าประตูที่ปรับจากค่าของฉาก (ตัวอาคารลึกกว่าระยะมาตรฐาน) */
  doors?: Record<string, [number, number]>
}

/** ข้อมูลโซนจากฉากจริงของฝั่งกราฟิก (assets.zones) + ส่วนที่เป็นกติกาเกม (ทางออกเพิ่ม จุดยืนของชาวบ้าน) */
function sceneZone(key: 'B' | 'C' | 'D' | 'E', extra: SceneExtra): ZoneData {
  const s = assets.zones[key]
  const objects = s.lots.map((lot): ZoneObject => {
    const id = LOT_BUILDING[lot.id] ?? lot.id
    const def = BUILDING[id]
    return {
      key: `b:${id}`,
      category: 'buildings',
      id: lot.asset,
      at: extra.move?.[id] ?? lot.at,
      rot: lot.rot,
      solid: !extra.open?.[id],
      label: def?.name ?? LOT_LABEL[lot.id],
      ...(def ? { building: id, door: extra.doors?.[id] ?? s.doors[lot.id] } : {}),
    }
  })
  return {
    id: ZONES[key].id,
    name: ZONES[key].name,
    size: s.size,
    spawn: { at: s.spawn, facing: 180 },
    scene: key,
    water: (extra.bridges ?? []).reduce<ZoneRect[]>((w, b) => cutRects(w, b), s.water),
    solids: [...s.colliders, ...Object.values(extra.open ?? {}).flat()],
    bridges: extra.bridges,
    objects,
    markers: [...s.markers.filter((m) => !extra.dropMarkers?.includes(m.key)).map((m) => (MARKER_ACTION[`${ZONES[key].id}:${m.key}`] ? { ...m, action: MARKER_ACTION[`${ZONES[key].id}:${m.key}`] } : m)), ...(extra.markers ?? [])],
    plots: [],
    exits: [...s.exits, ...(extra.exits ?? [])],
    gates: extra.gates,
    plaza: s.plaza,
    hangouts: extra.hangouts,
  }
}

/** D เมืองทรงคนอง: ถนนวงแหวนรอบลานกลาง อาคาร 14 หลัง คลองใต้และตะวันออก */
const town = sceneZone('D', {
  doors: { temple: [23, -13.9] },
  // จุดยืนแยกตามที่ทำงาน/ที่ประจำ: จุดละไม่เกิน 3 คน ลานกลางไม่เกิน 4 คน (มีเทสต์คุม)
  hangouts: {
    // ลานกลาง
    chan: [4.6, -7.6], nueng: [3.6, 0.6], sombat: [-2.2, 4.4], niam: [-10.8, -4.6],
    // ริมคลองและป้ายรถเมล์
    pen: [-12.4, 9.8], phanadet: [9.8, 11.6],
    // หน้าเรือนครัวเพ็ญ
    boon: [-24.9, -8.2], arunee: [-24.6, -11.4], tong: [-22, -9.4],
    // หน้าห้องสมุดและใต้ต้นคูน
    it: [24.9, 0.6], dao: [24.6, 5], waew: [21.4, 3.2], ploy: [23, 9.4],
    // ลานวัด
    busaba: [27.2, -12], phakin: [17.4, -12.4], lamiet: [20.6, -11],
    // อู่ช่างบูรณ์
    piak: [-24.4, 4], hin: [-24.6, 7],
    // ท่าเรือเมือง
    saeng: [24.3, 20], rin: [24.3, 17], chit: [20.6, 11],
  },
})

/** C ทุ่งโคลเวอร์: ฉากมีทางไปเมืองและหาด — ทางกลับสวนกลางอยู่ปลายตลิ่งตะวันตกด้านใต้ (หลังข้ามสะพาน) */
const ranch = sceneZone('C', {
  // ขยับเล้าไปทางซ้าย 0.5 ม. ให้ช่องประตูลานไก่กว้างพอเดิน (เดิมเหลือข้างละ 0.8 ม.)
  move: { coop: [19.5, 13] },
  doors: { coop: [19.5, 16.6] },
  hangouts: { bua: [-9.6, 14], taphan: [-12.4, -4.4], jet: [1, 5.2] },
  gates: [
    { key: 'pasture', from: [3, -8], to: [6, -8] },
    { key: 'horses', from: [-2, 11], to: [-3.7, 11] },
    { key: 'hens', from: [23.5, 11], to: [22.3, 11] },
    { key: 'arena', from: [11.53, 6.37], to: [16.47, 6.37] },
  ],
  exits: [{ to: ZONES.A.id, edge: 'south', span: [-31.5, -28.5] }],
  markers: [{ key: 'to-farm', label: 'กลับฟาร์ม', at: [-30, 20.5], range: 5 }],
})

/** B เนินเมเปิล: ป่าเมเปิล บ้านช่างไม้ บ่อน้ำอุ่น น้ำตก บึงบัวสาย ปากเหมือง ยอดเนิน */
const hill = sceneZone('B', {
  hangouts: { ing: [5.4, 0.6], nuan: [-9, 4.6], pan: [-10.4, -16.4], ladda: [-18.6, 1.6], yaibua: [-8, 16.4] },
})

/** E หาดเปลือกหอยปากคลอง: ท่าเรือ เรือสินค้า ร้านริมหาด จุดตกปลา */
const beach = sceneZone('E', {
  dropMarkers: ['boat-vendor'], // เรือสินค้า = ศาลาท่าเรือ (กดเข้าที่ศาลา)
  // ลำธารตัดหาดออกเป็นสองฝั่ง: สะพานไม้ไปหาดเปลือกหอยและป่าโกงกาง
  bridges: [{ at: [-4.5, -5], size: [4.4, 2.4] }],
  // ศาลาท่าเรือเปิดโล่ง เดินทะลุไปบนท่าเรือได้
  open: {
    boat: [
      ...[-1.3, 1.3].flatMap((dx) => [-1.3, 1.3].map((dz): ZoneBox => ({ at: [6 + dx, 1.2, -0.6 + dz], half: [0.13, 1.2, 0.13] }))),
      ...[-1.2, 1.2].map((dx): ZoneBox => ({ at: [6 + dx, 0.3, -0.6], half: [0.22, 0.3, 1.1] })),
    ],
  },
  hangouts: { natee: [6, 8], saeng: [14.4, 11.6], june: [-14, -1.4], sampao: [8.6, -3.6], khram: [20.6, -6] },
})

export const TOWN_ZONES: ZoneData[] = [town, ranch, hill, beach]

/** อาคารที่ห้องใน registry ใช้ชื่ออื่น */
const ROOM: Record<string, string> = { pier: 'pierhouse', boat: 'merchant' }
/** ฉากภายในอาคาร: ห้องจริง assets.make('rooms', id) ทุกห้องขนาดเดียวกัน เคาน์เตอร์และประตูออกอยู่จุดเดียวกัน */
export const INTERIOR_PREFIX = 'in:'
export const INTERIOR = { size: [10, 8] as [number, number], exit: [0, 3.2] as [number, number], counter: [0, -1.6] as [number, number] }

/** บ้านผู้เล่น 3 ระดับ และเรือนกระจก (ห้องจริงหมวด rooms: housea–housec, greenhouse) */
const HOME_ROOMS: Record<string, { name: string; building: string; room: string; markers: ZoneMarker[]; greenhouse?: boolean }> = {
  home1: { name: 'บ้าน', building: 'home', room: 'housea', markers: [] },
  home2: { name: 'บ้าน', building: 'home', room: 'houseb', markers: [] },
  home3: { name: 'บ้าน', building: 'home', room: 'housec', markers: [] },
  greenhouse: { name: 'เรือนกระจก', building: 'greenhouse', room: 'greenhouse', markers: [], greenhouse: true },
}
const EXIT_MARKER: ZoneMarker = { key: 'exit', label: 'ออก', at: INTERIOR.exit, action: 'exit', range: 4 }
const BED: ZoneMarker = { key: 'bed', label: 'เตียง · นอน', at: [-2.4, -2.1], action: 'sleep', range: 4 }
const KITCHEN: ZoneMarker[] = [
  { key: 'stove', label: 'ครัว', at: [3.4, -2.6], action: 'cook', range: 4 },
  { key: 'cabinet', label: 'ตู้เก็บของ', at: [3.6, 1.4], action: 'storage', range: 4 },
]
/** วิทยุตั้งบนชั้นชิดผนังเหนือ */
const radioAt = (x: number): ZoneMarker => ({ key: 'radio', label: 'วิทยุ', at: [x, -2.6], action: 'radio', range: 4 })
/** กรอบรูปของปู่บนโต๊ะข้างเตียง (จุดค้นหาเบาะแสชิ้นแรก ขึ้นเฉพาะตอนมีเบาะแสให้หา) */
export const CLUE_AT: [number, number] = [-1.4, -2.6]
HOME_ROOMS.home1.markers = [BED, radioAt(0.6)]
HOME_ROOMS.home2.markers = HOME_ROOMS.home3.markers = [BED, radioAt(-0.2), ...KITCHEN]

/** ชั้นเหมือง: "mine:<เหมือง>:<ชั้น>:<seed>" */
export const MINE_PREFIX = 'mine:'
export const mineZoneId = (id: MineId, level: number, seed: number): string => `${MINE_PREFIX}${id}:${level}:${seed}`
export function mineZone(rest: string): ZoneData {
  const [id, lv, sd] = rest.split(':')
  if (!Object.hasOwn(MINE_NAME, id)) throw new RangeError(`ไม่พบเหมือง ${id}`)
  const level = Number(lv)
  const seed = Number(sd)
  const { ladder, pit } = mineLayout(level, seed)
  return {
    id: MINE_PREFIX + rest,
    name: `${MINE_NAME[id as MineId]} ชั้น ${level}`,
    size: [13, 10.4],
    spawn: { at: [ladder[0], ladder[1] + 0.65], facing: 180 },
    water: [],
    objects: [],
    markers: [
      { key: 'mine-up', label: 'ขึ้นไปปากเหมือง', at: ladder, action: 'mineUp', range: 2.2 },
      ...(level < MINE.floors ? [{ key: 'mine-down', label: 'หลุมลงชั้นล่าง', at: pit, action: 'mineDown' as const, range: 3 }] : []),
    ],
    plots: [],
    exits: [],
    indoor: true,
    mine: { id: id as MineId, level, seed },
    plaza: [0, 0],
  }
}

export function interiorZone(buildingId: string): ZoneData {
  const own = Object.hasOwn(HOME_ROOMS, buildingId) ? HOME_ROOMS[buildingId] : null
  if (own)
    return {
      id: `${INTERIOR_PREFIX}${buildingId}`,
      name: own.name,
      size: INTERIOR.size,
      spawn: { at: [0, 2.2], facing: 180 },
      water: [],
      objects: [],
      markers: [EXIT_MARKER, ...own.markers],
      plots: own.greenhouse ? GREENHOUSE_PLOTS.map((p) => ({ ...p })) : [],
      exits: [],
      indoor: true,
      building: own.building,
      room: own.room,
      look: 'v3',
      plaza: [0, 0.5],
    }
  const b = BUILDING[buildingId]
  if (!b) throw new RangeError(`ไม่พบอาคาร ${buildingId}`)
  // คนในอาคารยืนที่หัวเคาน์เตอร์และมุมห้อง (เดินเข้าไปคุยได้ ไม่ถูกเคาน์เตอร์กั้น)
  // ร้านค้า: เจ้าของยืนประจำหลังเคาน์เตอร์ คนช่วยอยู่ข้างเคาน์เตอร์ (ครัวกับโรงไก่ ของตั้งชิดเคาน์เตอร์ เดินเข้าหลังไม่ได้)
  const slots: [number, number][] = b.kind === 'shop' && b.id !== 'kitchen' && b.id !== 'coop' ? [[0, -2.9], [2.7, -1.6]] : [[2.5, -1.5], [-2.6, -0.6]]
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
    room: ROOM[b.id] ?? b.id,
    plaza: [0, 0.5],
    hangouts: Object.fromEntries(b.residents.map((id, i) => [id, slots[i % slots.length]])),
  }
}

/** อาคารทั้งหมดที่วางในโซนทดสอบ (ใช้ตรวจว่าครบ 22 แห่ง) */
export function placedBuildings(zones: ZoneData[]): string[] {
  return zones.flatMap((z) => z.objects.filter((o) => o.building).map((o) => o.building!))
}

export const allBuildingIds = (): string[] => BUILDINGS.map((b) => b.id)
