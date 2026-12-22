// เมืองทรงคนอง: โซน อาคาร 22 แห่ง ชาวบ้าน 35 คน (docs/CAST_AND_TOWN.md หัวข้อ 2–3) — ข้อมูลล้วน
// ชาวบ้านเดิมอีก 17 คนเก็บใน data/villagers-archive.ts (ไม่วางในแผนที่ ใช้เฉพาะฉากเนื้อเรื่องที่ต้องการ)

import { v4Name } from './names'

export type ZoneKey = 'A' | 'B' | 'C' | 'D' | 'E'

/** รหัสโซนตาม docs/ASSETS.md: z01=A, z05(+z09 z10)=B, z07=C, z02(+z03 z04 z06)=D, z08=E */
export const ZONES: Record<ZoneKey, { id: string; name: string }> = {
  A: { id: 'z01-farm', name: 'ฟาร์ม' },
  B: { id: 'z05-nipa-forest', name: 'เนินเมเปิล' },
  C: { id: 'z07-ranch', name: 'ทุ่งโคลเวอร์' },
  D: { id: 'z02-riverside', name: 'เมืองฮันนี่ฮิลล์' },
  E: { id: 'z08-mudflat', name: 'หาดเปลือกหอย' },
}

export type BuildingKind = 'shop' | 'home' | 'public'

export interface BuildingDef {
  id: string
  name: string
  zone: ZoneKey
  /** id ชิ้นงานใน registry หมวด buildings */
  asset: string
  kind: BuildingKind
  /** ผู้อยู่/ผู้ดูแล (id ชาวบ้าน) คนแรกคือเจ้าของ */
  residents: string[]
  /** เวลาเปิด–ปิด (ชั่วโมง) — ไม่กำหนด = บ้านคน (เข้าได้ 08–20 ถ้าเจ้าของอยู่) หรือที่สาธารณะเปิดตลอด */
  open?: number
  close?: number
  /** วันหยุด: 0 = จันทร์ … 6 = อาทิตย์ */
  closedDays: number[]
  /** สิ่งที่ทำได้ (ข้อความบนป้าย/แผนที่) */
  services: string
  /** บ้านที่เข้าได้ทุกเวลา (กระท่อมประตูน้ำ: ลุงเข่งเฝ้าน้ำทั้งวันทั้งคืน) */
  always?: boolean
  /** เปิดเฉพาะฤดู */
  onlySeason?: 'summer'
}

const b = (
  id: string,
  name: string,
  zone: ZoneKey,
  asset: string,
  kind: BuildingKind,
  residents: string[],
  hours: [number, number] | null,
  closedDays: number[],
  services: string,
  extra: Partial<BuildingDef> = {},
): BuildingDef => ({ id, name, zone, asset, kind, residents, open: hours?.[0], close: hours?.[1], closedDays, services, ...extra })

const MON = 0, TUE = 1, WED = 2, THU = 3, FRI = 4, SAT = 5, SUN = 6

export const BUILDINGS: BuildingDef[] = [
  b('grocery', 'ร้านของชำ', 'D', 'grocery', 'shop', ['chan', 'nueng'], [8, 18], [TUE, SUN], 'เมล็ดตามฤดู กระเป๋า ตะกร้า เครื่องปรุง กระดาษห่อของขวัญ'),
  b('clinic', 'คลินิก', 'D', 'clinic', 'shop', ['rin', 'ing'], [9, 18], [WED], 'ตรวจร่างกาย ยาบำรุง นอนพักฟื้น'),
  b('library', 'ห้องสมุดใต้ต้นแอปเปิลทอง', 'D', 'library', 'public', ['ploy'], [10, 16], [MON], 'อ่านตำรา สูตรอาหาร ตำนาน'),
  b('smith', 'โรงตีเหล็กแบรม', 'D', 'smith', 'shop', ['boon', 'it'], [10, 16], [THU], 'อัปเกรดเครื่องมือ เครื่องประดับ เครื่องแปรรูป'),
  b('kitchen', 'ร้านอาหารมาร์ธา', 'D', 'kitchen', 'shop', ['pen', 'natee'], [8, 21], [], 'อาหารจานเดียว น้ำ นั่งคุยตอนค่ำ'),
  b('florist', 'ร้านดอกไม้', 'D', 'florist', 'shop', ['busaba', 'nuan'], [9, 17], [TUE], 'เมล็ดดอกไม้ ช่อดอกไม้ ย้อมผ้า'),
  b('radio', 'สถานีวิทยุและห้องเสียง', 'D', 'radio', 'public', ['june', 'phakin'], [10, 18], [SAT], 'ขอเพลง ฟังเทป ช้อปทางวิทยุ'),
  b('lab', 'ห้องทดลองดิน', 'D', 'lab', 'public', ['maprang', 'dao'], [9, 16], [SUN], 'ตรวจดิน ปุ๋ย'),
  b('chief', 'บ้านแฮโรลด์', 'D', 'chief', 'home', ['sombat', 'jet'], null, [], 'เควสต์ชุมชน'),
  b('hall', 'ศาลากลาง', 'D', 'hall', 'public', ['arunee', 'pan'], [9, 16], [SAT, SUN], 'ประกาศเทศกาล แผนที่ ถ่ายรูปที่ระลึก'),
  b('temple', 'โบสถ์', 'D', 'temple', 'public', ['waew', 'piak'], [10, 17], [], 'ระฆัง งานแต่ง งานดนตรี'),
  b('market', 'แผงตลาดลานกลาง', 'D', 'market', 'shop', ['lamiet'], [7, 13], [MON], 'ขนมอบ รับฝากขายของแปรรูป'),
  b('niam', 'บ้านยายโรส', 'D', 'house', 'home', ['niam'], null, [], 'แลกเมล็ดหายาก'),
  b('pier', 'ท่าเรือเมือง', 'D', 'pierhouse', 'public', ['saeng', 'chit'], null, [], 'สอนตกปลา ขายเหยื่อ'),
  b('ranch', 'คอกเดซี่', 'C', 'ranch', 'shop', ['bua', 'taphan'], [9, 15], [MON], 'วัว แกะ ม้า อาหารสัตว์ ยา'),
  b('coop', 'เล้าไบรอัน', 'C', 'coop', 'shop', ['phanadet'], [11, 16], [SUN], 'ไก่ อาหารไก่ ตู้ฟัก'),
  b('carpenter', 'บ้านช่างไม้', 'B', 'carpenter', 'shop', ['tong', 'ladda'], [11, 17], [SAT, SUN], 'ไม้ ต่อเติมทุกอย่าง'),
  b('lotus', 'ศาลาริมบึง', 'B', 'lotus', 'public', ['yaibua'], null, [], 'ถวายของ จ้างภูตน้ำค้าง'),
  b('mine', 'ปากเหมือง', 'B', 'mine', 'public', ['hin'], null, [], 'บอกชั้นเหมือง รับซื้อแร่'),
  b('gatehut', 'กระท่อมประตูระบายน้ำ', 'A', 'house', 'home', ['kheng'], null, [], 'สอนเล่น 3 วันแรก ประตูระบายน้ำ', { always: true }),
  b('boat', 'เรือสินค้ากัปตันแซม', 'E', 'dock', 'shop', ['sampao'], [11, 16], [FRI], 'เมล็ดหายาก ของแปลก'),
  b('beach', 'ร้านริมหาด', 'E', 'beach', 'shop', ['khram'], [11, 19], [], 'อาหารฤดูร้อน', { onlySeason: 'summer' }),
]

export const BUILDING: Record<string, BuildingDef> = Object.fromEntries(BUILDINGS.map((d) => [d.id, d]))

export interface VillagerDef {
  /** id ตรงกับ docs/ASSETS.md หมวด characters */
  id: string
  name: string
  role: string
  /** อาคารที่อยู่/ทำงาน */
  home: string
  /** จุดพักผ่อนประจำ: โซน + คำอธิบาย (ตำแหน่งจริงอยู่ในข้อมูลโซน marker 'hang:<id>' หรือจุดกลางโซน) */
  leisure: { zone: ZoneKey; place: string }
  /** คู่จีบ (หัวข้อ 4) */
  candidate?: boolean
  /** ชื่อในเกมต้นฉบับ (ใช้ดึงบทพูดบรรทัดแรก) — ไม่มี = ตัวละครใหม่ */
  legacyName?: string
  /** บทบรรทัดแรกของตัวละครใหม่ที่ไม่มีในเกมต้นฉบับ */
  firstLine?: string
  /** ทำงานกลางแจ้ง (ไม่อยู่ในอาคาร): ช่วงเวลางานยืนที่จุดประจำของโซนบ้าน */
  worksOutside?: boolean
  /** เวลางานเฉพาะตัว (ชั่วโมง) แทนเวลาเปิดปิดของอาคาร */
  hours?: [from: number, to: number]
}

const v = (id: string, name: string, role: string, home: string, leisureZone: ZoneKey, place: string, extra: Partial<VillagerDef> = {}): VillagerDef => ({
  id,
  name: v4Name(name), // ชื่อแสดงรุ่น Honey Hill · ชื่อเดิมเก็บใน legacyName ไว้ค้นบทพูดต้นฉบับ
  role,
  home,
  leisure: { zone: leisureZone, place },
  legacyName: name,
  ...extra,
})

/** ชาวบ้าน 35 คนที่อยู่ในแผนที่ (บทบาทบางคนปรับตาม CAST_AND_TOWN) */
export const VILLAGERS: VillagerDef[] = [
  v('chan', 'พี่จันทร์', 'เจ้าของร้านของชำ', 'grocery', 'D', 'ลานกลางเมือง'),
  v('nueng', 'หนึ่ง', 'ลูกชายพี่ลอร่า (9 ขวบ)', 'grocery', 'D', 'ลานกลางเมือง'),
  v('rin', 'หมอริน', 'แพทย์', 'clinic', 'D', 'ท่าเรือเมือง', { candidate: true, legacyName: undefined, firstLine: 'นอนให้พอ กินให้ตรงเวลา ยาที่ดีที่สุดไม่ได้อยู่ในตู้ของฉันหรอก' }),
  v('ing', 'อิง', 'พยาบาล', 'clinic', 'B', 'บ่อน้ำอุ่น', { candidate: true }),
  v('ploy', 'พลอย', 'บรรณารักษ์', 'library', 'D', 'ใต้ต้นแอปเปิลทองหน้าห้องสมุด', { candidate: true }),
  v('boon', 'บูรณ์', 'ช่างตีเหล็ก', 'smith', 'D', 'ร้านอาหารมาร์ธา'),
  v('it', 'อิฐ', 'ช่างฝึกหัด (หลานแบรม)', 'smith', 'D', 'ห้องสมุด'),
  v('pen', 'เพ็ญ', 'แม่ครัว', 'kitchen', 'D', 'ริมลำธารหน้าเมือง'),
  v('natee', 'นที', 'ครูพายเรือ', 'kitchen', 'E', 'ท่าเรือปากลำธาร'),
  v('busaba', 'บุษบา', 'ช่างดอกไม้', 'florist', 'D', 'ลานโบสถ์'),
  v('nuan', 'นวล', 'ช่างย้อมผ้า', 'florist', 'B', 'ทุ่งดอกไม้ป่า'),
  v('june', 'จูน', 'นักจัดรายการวิทยุ', 'radio', 'E', 'หาดเปลือกหอย', { candidate: true }),
  v('phakin', 'ภาคิน', 'ช่างเสียง (พี่ชายโรซี่)', 'radio', 'D', 'ลานโบสถ์'),
  v('maprang', 'มะปราง', 'นักวิจัยดิน', 'lab', 'A', 'แปลงในฟาร์ม', { candidate: true }),
  v('dao', 'ดาว', 'ผู้ช่วยวิจัย', 'lab', 'D', 'ห้องสมุด'),
  v('sombat', 'ผู้ใหญ่สมบัติ', 'หัวหน้าหมู่บ้าน', 'chief', 'D', 'ลานกลางเมือง'),
  v('jet', 'เจตน์', 'อาสาลาดตระเวน (ลูกชายหัวหน้าหมู่บ้าน)', 'chief', 'C', 'ทุ่งโคลเวอร์'),
  v('arunee', 'อรุณี', 'นายกเทศมนตรี', 'hall', 'D', 'ร้านอาหารมาร์ธา'),
  v('pan', 'ป่าน', 'ช่างเขียนแบบและช่างภาพ', 'hall', 'B', 'ยอดเนิน'),
  v('waew', 'ครูแววดาว', 'ครูเกษียณ', 'temple', 'D', 'ห้องสมุด'),
  v('piak', 'เปี๊ยก', 'ช่างระฆัง', 'temple', 'D', 'โรงตีเหล็กแบรม'),
  v('lamiet', 'ป้าละเมียด', 'แม่ค้าขนมอบ', 'market', 'D', 'โบสถ์'),
  v('niam', 'ยายเนียม', 'คนเก็บเมล็ดพันธุ์', 'niam', 'D', 'แผงตลาด'),
  v('saeng', 'แสง', 'คนตกปลา', 'pier', 'E', 'จุดตกปลาปากลำธาร', { worksOutside: true }),
  v('chit', 'ชิด', 'คนส่งของ', 'pier', 'D', 'ร้านอาหารมาร์ธา'),
  v('bua', 'บัวผัน', 'คนเลี้ยงม้า', 'ranch', 'C', 'ทุ่งโคลเวอร์', { candidate: true }),
  v('taphan', 'ตาผัน', 'ปู่ของเดซี่', 'ranch', 'C', 'ม้านั่งหน้าคอก', { legacyName: undefined, firstLine: 'ม้ามันรู้นะว่าใครรักมัน ไม่ต้องพูดสักคำ' }),
  v('phanadet', 'เดช', 'คนเลี้ยงไก่', 'coop', 'D', 'ป้ายรถเมล์'),
  v('tong', 'ช่างโต้ง', 'ช่างไม้', 'carpenter', 'D', 'ร้านอาหารมาร์ธา'),
  v('ladda', 'ลัดดา', 'คนหาของป่า (ภรรยาช่างกัส)', 'carpenter', 'B', 'ป่าเมเปิล'),
  v('yaibua', 'ยายบัว', 'คนเฝ้าศาลาริมบึง', 'lotus', 'B', 'บึงบัวสาย', { worksOutside: true }),
  v('hin', 'หิน', 'คนงานเหมือง', 'mine', 'D', 'โรงตีเหล็กแบรม'),
  v('kheng', 'ลุงเข่ง', 'คนเฝ้าน้ำ', 'gatehut', 'A', 'ประตูระบายน้ำ', { worksOutside: true, hours: [6, 20] }), // เฝ้าประตูน้ำตั้งแต่เช้าจนค่ำ (สอนเล่น 3 วันแรก)
  v('sampao', 'เฮียสำเภา', 'พ่อค้าเรือสินค้า', 'boat', 'E', 'ท่าเรือสินค้า', { legacyName: undefined, firstLine: 'ของบนเรือฉันไม่ซ้ำกันสักเที่ยว อยากได้อะไรต้องรีบนะ' }),
  v('khram', 'คราม', 'เจ้าของร้านริมหาด (มาเฉพาะฤดูร้อน)', 'beach', 'E', 'หาดเปลือกหอย', { legacyName: undefined, firstLine: 'หน้าร้อนปีนี้ลมดี น้ำมะพร้าวเย็น ๆ สักแก้วไหม' }),
]

export const VILLAGER: Record<string, VillagerDef> = Object.fromEntries(VILLAGERS.map((d) => [d.id, d]))

/** ชาวบ้านเดิมที่ไม่วางในแผนที่รุ่นนี้ (ชื่อตามเกมต้นฉบับ) — ข้อมูลและบทพูดยังอยู่ใน generated/places.json */
export const ARCHIVED_NAMES = ['อ้อ', 'สน', 'วารี', 'ภพ', 'แพร', 'เกื้อ', 'แก้ม', 'ส้ม', 'ไหม', 'หมอธาม', 'ขุน', 'พิม', 'ชัย', 'รุ้ง', 'กานต์', 'กิ่ง', 'หยดฝน'] as const

/** ตารางประจำวัน: ช่วงเวลา (ชั่วโมง) ที่ใช้เมื่อไม่มีเวลาทำงานของอาคาร */
export const ROUTINE = {
  wake: 6,
  /** บ้านคนเข้าได้ช่วงนี้ถ้าเจ้าของอยู่ */
  visitFrom: 8,
  visitTo: 20,
  /** กลับบ้านตอนค่ำ */
  homeBy: 20,
  /** เวลาทำงานของคนที่ที่ทำงานไม่มีเวลาเปิดปิด */
  workFrom: 8,
  workTo: 17,
} as const
