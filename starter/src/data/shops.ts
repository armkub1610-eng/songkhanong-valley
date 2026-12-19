// ร้านค้า (CAST_AND_TOWN หัวข้อ 3, HARVEST_PLAN 8.3) — เฟส 3 มีร้านของชำ; ร้านอื่นเพิ่มในเฟส 5
export interface ShopDef {
  id: string
  name: string
  owner: string
  /** เปิด–ปิด (ชั่วโมง) */
  open: number
  close: number
  /** วันหยุด: 0 = จันทร์ … 6 = อาทิตย์ */
  closedDays: number[]
}

export const SHOPS: Record<string, ShopDef> = {
  grocery: { id: 'grocery', name: 'ร้านของชำ', owner: 'พี่จันทร์', open: 9, close: 17, closedDays: [2, 6] }, // หยุด พ, อา
}

/** กล่องส่งของ (5.5): ชิดมาเก็บ 17:00 ทุกวัน เว้นวันเทศกาล */
export const SHIPPING = { pickupMinute: 17 * 60, collector: 'ชิด' } as const
