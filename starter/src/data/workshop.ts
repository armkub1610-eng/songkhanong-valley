// ระบบเสริมที่ยังขาด (งาน 22 ธ.ค.): หินรับซื้อแร่ หลอมแร่ขยะ ขี่ม้า เรือนกระจกพังเพราะพายุ ของซ่อนในพื้นเหมือง
// ตัวเลขที่ HARVEST_PLAN ไม่ได้กำหนด เขียนว่า "ตั้งเอง"

/** หินที่ปากเหมืองรับซื้อแร่ (CAST_AND_TOWN 3: ปากเหมือง "รับซื้อแร่") — แพงกว่ากล่องส่งของ (ตั้งเอง) */
export const ORE_BUYBACK = { rate: 1.2, minPrice: 1 } as const

/** ช่างบูรณ์หลอมแร่ขยะรวมเป็นแร่ทองแดง (ตั้งเอง) */
export const SMELT = { from: 'scrap', count: 10, to: 'copper', fee: 100 } as const

/** ม้า "ลมใต้": ขี่ได้เมื่อโต (HARVEST_PLAN 8) — ความเร็วและหัวใจขั้นต่ำตั้งเอง */
export const RIDE = { speed: 1.8, minHeart: 3, /** ใกล้ม้าเท่านี้ (เมตร) จึงขึ้นได้ */ reach: 3, /** ยกตัวผู้เล่นขึ้นหลังม้า (เมตรบนจอ) */ seat: 1.3, /** จังหวะขาม้าต่อระยะเดิน */ gait: 0.5 } as const

/** เรือนกระจก: พายุมีโอกาสพัง 20% (HARVEST_PLAN 4) · ค่าซ่อมกับช่างโต้ง (ตั้งเอง) */
export const GREENHOUSE_STORM = { breakChance: 0.2, repairMoney: 6000, repairWood: 100, repairDays: 1 } as const

/** ขุดพื้นเหมืองด้วยจอบ: ของซ่อน (HARVEST_PLAN 9.3) — โอกาสต่อช่องและตารางของตามความลึก (ตั้งเอง) */
export const MINE_HIDDEN = {
  /** ช่องว่างในชั้นที่มีของซ่อน (สัดส่วน) */
  chance: 0.25,
  /** ของที่เจอ: [ชั้นตั้งแต่, id ของ, น้ำหนัก] */
  yard: [
    [1, 'scrap', 4],
    [1, 'copper', 3],
    [8, 'silver', 2],
    [15, 'gold', 2],
    [24, 'canalstar', 1],
  ],
  tide: [
    [1, 'copper', 3],
    [1, 'flake', 2],
    [6, 'shimmer', 2],
    [12, 'gold', 2],
    [20, 'canalstar', 1],
  ],
} as const
