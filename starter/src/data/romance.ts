// ฉากหัวใจ คู่แข่ง และการชวนไปงาน (HARVEST_PLAN 10.3–10.4, CAST_AND_TOWN หัวข้อ 4) — ข้อมูลล้วน
// บทอยู่ที่ docs/content/hearts, rivals; ไฟล์นี้บอกแค่ว่าฉากเกิดที่ไหนเมื่อไหร่

/** ชื่อสถานที่ในบท → จุดในเกม: อาคาร (เข้าไปเกิดข้างใน) หรือจุดกลางแจ้ง */
export type ScenePlace = { building: string } | { zone: string; at: [number, number]; range: number }
const TOWN = 'z02-riverside'
const HILL = 'z06-mountain'
export const SCENE_PLACE: Record<string, ScenePlace> = {
  คลินิก: { building: 'clinic' },
  ห้องสมุด: { building: 'library' },
  ห้องทดลองดิน: { building: 'lab' },
  สถานีวิทยุ: { building: 'radio' },
  ชั้นบนสถานีวิทยุ: { building: 'radio' },
  บ้านยายเนียม: { building: 'niam' },
  คอกบัวผัน: { building: 'ranch' },
  เล้าเดช: { building: 'coop' },
  // ชื่อรุ่น Honey Hill (เนื้อหาใหม่ใช้ชื่อนี้ ชื่อเดิมคงไว้ให้เนื้อหาเก่ายังหาสถานที่เจอ)
  บ้านยายโรส: { building: 'niam' },
  คอกเดซี่: { building: 'ranch' },
  เล้าไบรอัน: { building: 'coop' },
  ลานกลางเมือง: { zone: 'z03-plaza', at: [0, 5], range: 6 },
  ใต้ต้นคูน: { zone: TOWN, at: [0.6, 5.4], range: 4 },
  ใต้ต้นแอปเปิลทอง: { zone: TOWN, at: [0.6, 5.4], range: 4 },
  ท่าเรือเมือง: { zone: 'z08-mudflat', at: [-9, 15], range: 4.5 },
  ทุ่งโคลเวอร์: { zone: 'z07-ranch', at: [4.4, 3.4], range: 14 },
  บ่อน้ำอุ่น: { zone: 'z05-nipa-forest', at: [-13, -1], range: 4 },
  ป่าเมเปิล: { zone: 'z04-forest', at: [-3.4, 3.6], range: 6 },
  ยอดเนิน: { zone: HILL, at: [16, -16], range: 6 },
  ยอดเนินเมเปิล: { zone: HILL, at: [16, -16], range: 6 },
  บึงบัวสาย: { zone: HILL, at: [-4.4, 5.4], range: 5 },
  หาดเปลือกหอย: { zone: 'z08-mudflat', at: [18, -5.6], range: 8 },
  แปลงสวนกลาง: { zone: 'z01-farm', at: [-9, 6], range: 7 },
}
/** หน้าประตูอาคาร: เดินมาใกล้เท่านี้แล้วฉากเริ่ม (ม.) */
export const SCENE_DOOR_RANGE = 2.2

/** ช่วงเวลาในบท → นาทีของวัน (หลังเที่ยงคืนนับต่อจาก 1440) */
export const SCENE_TIME: Record<string, { spans: [number, number][]; wet?: boolean }> = {
  เช้ามืด: { spans: [[360, 450], [1560, 1740]] },
  เช้า: { spans: [[360, 660]] },
  กลางวัน: { spans: [[600, 900]] },
  บ่าย: { spans: [[720, 1020]] },
  เย็น: { spans: [[960, 1140]] },
  ค่ำ: { spans: [[1080, 1320]] },
  ดึก: { spans: [[1260, 1560]] },
  วันฝน: { spans: [[480, 1140]], wet: true },
}

/** คู่แข่งหัวใจ: ไฟล์บท docs/content/rivals/<key>.json (คนแรกคือคู่จีบ) */
export const RIVALS: Record<string, [string, string]> = {
  'ploy-it': ['ploy', 'it'],
  'ing-jet': ['ing', 'jet'],
  'rin-phakin': ['rin', 'phakin'],
  'june-natee': ['june', 'natee'],
  'bua-phanadet': ['bua', 'phanadet'],
  'maprang-saeng': ['maprang', 'saeng'],
}
/** เว้นระยะระหว่างฉากคู่แข่งของคู่เดียวกัน (วัน) — ตั้งเอง */
export const RIVAL_GAP_DAYS = 14
/** คู่แข่งแต่งงานกันได้ตั้งแต่ปีนี้ */
export const RIVAL_WEDDING_YEAR = 4

/** งานที่ชวนคู่ไปได้ (HARVEST_PLAN 11) */
export const DATE_FESTIVALS = ['flowers', 'fireworks', 'moon', 'stars']
export const DATE = { minHeart: 'green' as const, points: 30 }
