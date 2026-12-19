// แผนที่ "หมวด → ไฟล์โมดูล" ตาม docs/ASSETS.md และขนาด/สีกล่องชั่วคราวของแต่ละหมวด
// เมื่อทีมภาพส่งไฟล์เข้ามา (เช่น models/props.mjs) registry จะใช้ของจริงเองโดยไม่ต้องแก้โค้ดระบบ

/** ชื่อไฟล์ (ไม่รวม .mjs) ที่เก็บแต่ละหมวด */
export const ASSET_SOURCE: Record<string, string> = {
  flowers: 'models/flowers',
  animals: 'models/animals',
  fish: 'models/animals',
  buildings: 'models/buildings',
  extensions: 'models/buildings',
  characters: 'models/characters',
  crops: 'crops/crops',
  harvest: 'crops/harvest',
  tools: 'models/props',
  seeds: 'models/props',
  supplies: 'models/props',
  products: 'models/props',
  ore: 'models/props',
  gear: 'models/props',
  furniture: 'models/props',
  food: 'models/props',
  cookware: 'models/props',
  nature: 'models/nature',
  forage: 'models/nature',
}

export interface PlaceholderSpec {
  size: readonly [number, number, number] // กว้าง สูง ลึก (เมตร)
  color: number
}

/** ขนาดตั้งต้นต่อหมวด */
export const PLACEHOLDER_BY_CATEGORY: Record<string, PlaceholderSpec> = {
  flowers: { size: [0.5, 0.6, 0.5], color: 0x6fbf4a },
  animals: { size: [0.8, 0.9, 1.2], color: 0xd9a066 },
  fish: { size: [0.15, 0.2, 0.5], color: 0x5fa8d3 },
  buildings: { size: [5, 4, 5], color: 0xc98f5b },
  extensions: { size: [3, 3, 3], color: 0xc98f5b },
  characters: { size: [0.55, 1.6, 0.4], color: 0xe58f7b },
  crops: { size: [0.4, 0.4, 0.4], color: 0xe0b23c },
  harvest: { size: [0.3, 0.3, 0.3], color: 0xe0b23c },
  tools: { size: [0.15, 1.0, 0.3], color: 0x8d8f99 },
  seeds: { size: [0.25, 0.3, 0.08], color: 0xcdb98a },
  supplies: { size: [0.3, 0.3, 0.3], color: 0xb7a48d },
  products: { size: [0.25, 0.25, 0.25], color: 0xf2e6c9 },
  ore: { size: [0.3, 0.25, 0.3], color: 0x7d8597 },
  gear: { size: [0.4, 0.4, 0.4], color: 0x9a8c98 },
  furniture: { size: [1, 0.9, 0.6], color: 0xa9825a },
  food: { size: [0.3, 0.15, 0.3], color: 0xf4a261 },
  cookware: { size: [0.35, 0.2, 0.35], color: 0x6c757d },
  nature: { size: [1.2, 2.4, 1.2], color: 0x3f8f4f },
  forage: { size: [0.3, 0.3, 0.3], color: 0x9c6644 },
}

/** ขนาดเฉพาะ id (ทับค่าหมวด) — ใช้เมื่อชิ้นนั้นใหญ่/เล็กกว่าค่าหมวดชัดเจน */
export const PLACEHOLDER_BY_ID: Record<string, PlaceholderSpec> = {
  'nature/cassia': { size: [3.2, 5.5, 3.2], color: 0xe9c432 },
  'nature/mango': { size: [2.6, 4.2, 2.6], color: 0x3f8f4f },
  'nature/tamarind': { size: [3, 5, 3], color: 0x4a8f45 },
  'nature/coconut': { size: [1.6, 6, 1.6], color: 0x4f9a52 },
  'nature/banyan': { size: [4, 5.5, 4], color: 0x3b7d46 },
  'nature/nipa': { size: [1.8, 2.6, 1.8], color: 0x4c9a6a },
  'nature/bush': { size: [1, 0.8, 1], color: 0x58a55c },
  'nature/rock': { size: [0.9, 0.6, 0.8], color: 0x8a8f98 },
  'nature/lotus': { size: [0.9, 0.3, 0.9], color: 0xe58fb0 },
  'nature/grass': { size: [0.9, 0.35, 0.9], color: 0x86c64a },
}

export const PLACEHOLDER_FALLBACK: PlaceholderSpec = { size: [0.5, 0.5, 0.5], color: 0xd65db1 }

/**
 * ชิ้นที่ให้ใช้ "ตัวแทนสไตล์เกมต้นฉบับ" (starter/src/assets/legacy.ts) แทนของใน models/ ไปก่อน
 * เพราะของใน models/ ยังไม่เข้าสไตล์ต้นฉบับ (docs/ART_STYLE.md) — เมื่อชิ้นไหนผ่านแล้วให้ลบบรรทัดนั้นออก
 * รูปแบบ: 'หมวด/id' หรือ 'หมวด/*'
 */
export const LEGACY_STANDIN: string[] = [
  'characters/*',
  'animals/dog',
  'animals/horse',
  'animals/foal',
  'animals/hen',
  'animals/chick',
  'animals/cow',
  'animals/calf',
  'animals/sheep',
  'animals/lamb',
  'flowers/chili',
  'flowers/eggplant',
  'flowers/lemongrass',
  'tools/can',
]
