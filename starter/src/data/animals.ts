// สัตว์เลี้ยง (HARVEST_PLAN 7) — ข้อมูลล้วน ค่าที่แผนไม่ได้กำหนดมีหมายเหตุ "(ตั้งเอง)" ปรับได้ตอนทำสมดุลเฟส 14
export type AnimalKind = 'hen' | 'cow' | 'sheep' | 'horse'
export type House = 'coop' | 'barn' | 'stable'
export type Grade = 'normal' | 'good' | 'excellent' | 'gold'
/** egg/milk/wool มาจากสัตว์ · mayo/cheese/yarn มาจากเครื่องแปรรูป (เฟส 8) */
export type Product = 'egg' | 'milk' | 'wool' | 'mayo' | 'cheese' | 'yarn'

export interface SpeciesDef {
  name: string
  house: House
  /** ราคาซื้อ (ไม่มี = ไม่ขาย) */
  price?: number
  /** จำนวนวันของแต่ละระยะก่อนโตเต็มวัย */
  growDays: number[]
  /** id ชิ้นงานหมวด animals: ระยะเด็ก / โตเต็มวัย */
  asset: { baby: string; adult: string }
  product?: Product
  /** ผลผลิตออกทุกกี่วัน */
  every?: number
  feed: 'chickenfeed' | 'hay'
  /** คนที่รับไปรักษา (id ชาวบ้าน) */
  vet: 'bua' | 'phanadet'
}

export const SPECIES: Record<AnimalKind, SpeciesDef> = {
  hen: { name: 'ไก่', house: 'coop', price: 1200, growDays: [7], asset: { baby: 'chick', adult: 'hen' }, product: 'egg', every: 1, feed: 'chickenfeed', vet: 'phanadet' },
  cow: { name: 'วัว', house: 'barn', price: 5500, growDays: [14, 14], asset: { baby: 'calf', adult: 'cow' }, product: 'milk', every: 1, feed: 'hay', vet: 'bua' },
  sheep: { name: 'แกะ', house: 'barn', price: 3800, growDays: [14, 14], asset: { baby: 'lamb', adult: 'sheep' }, product: 'wool', every: 7, feed: 'hay', vet: 'bua' },
  /** วินดี้: เดซี่ฝากเลี้ยง โตใน 1 ปี (120 วัน) */
  horse: { name: 'ม้า', house: 'stable', growDays: [120], asset: { baby: 'foal', adult: 'horse' }, feed: 'hay', vet: 'bua' },
}

/** ความจุตามระดับต่อเติม (ระดับ 1, 2) */
export const HOUSE_CAPACITY: Record<House, number[]> = { coop: [5, 10], barn: [10, 20], stable: [1, 1] }

export const ANIMAL_HEART = {
  max: 10,
  /** หัวใจเริ่มของตัวที่ซื้อ / ที่เกิดในฟาร์ม */
  bought: 0,
  born: 3,
  /** ต่อวัน (ตั้งเอง): ดูแลครบทุกวัน +0.6 → 10 หัวใจใน ~17 วัน */
  pet: 0.2,
  brush: 0.2,
  sunshine: 0.2,
  contestWin: 1,
  hungry: -0.5,
  rainedOn: -1,
  /** ถูกรับไปรักษาแล้วกลับมา */
  afterVet: -3,
  /** หัวใจขั้นต่ำของเกรดดี / เยี่ยม */
  good: 4,
  excellent: 8,
} as const

export const ANIMAL_HEALTH = {
  /** หิวติดกันกี่วันจึงป่วย */
  hungryDays: 2,
  /** ป่วยเกินกี่วันจึงถูกรับไปรักษา (โหมดง่าย) / ตาย (โหมดยาก) */
  sickLimit: 4,
  vetDays: 3,
  /** ม้าฝากเลี้ยง: หิวติดกันเท่านี้บัวผันเอาคืน (ตั้งเอง) */
  horseTakenBack: 5,
} as const

export const BREEDING = { incubateDays: 3, pregnantDays: 20 } as const

/** ราคาขายผลผลิตตามเกรด; ไข่มีแค่ธรรมดากับทอง (เกรดดี/เยี่ยมขายราคาธรรมดา) */
export const PRODUCT_PRICE: Record<Product, Record<Grade, number>> = {
  egg: { normal: 50, good: 50, excellent: 50, gold: 140 },
  milk: { normal: 90, good: 140, excellent: 190, gold: 280 },
  wool: { normal: 100, good: 380, excellent: 480, gold: 580 },
  mayo: { normal: 90, good: 140, excellent: 190, gold: 280 },
  cheese: { normal: 280, good: 380, excellent: 480, gold: 580 },
  yarn: { normal: 280, good: 650, excellent: 780, gold: 950 },
}

export const RANCH_PRICE = { chickenfeed: 10, hay: 20, medicine: 800, breeding: 2800 } as const

/** ของใช้ในคอก: เก็บในตู้ข้างคอก ไม่กินช่องกระเป๋า (หญ้าแห้งอยู่ในไซโล = GameState.hay); icon = ชิ้นงานหมวด gear */
export type Supply = 'chickenfeed' | 'hay' | 'medicine' | 'breeding'
export const SUPPLIES: Record<Supply, { name: string; icon: string; pack: number }> = {
  chickenfeed: { name: 'อาหารไก่', icon: 'feed', pack: 5 },
  hay: { name: 'หญ้าแห้ง', icon: 'hay', pack: 5 },
  medicine: { name: 'ยาสัตว์', icon: 'medicine', pack: 1 },
  breeding: { name: 'ยาบำรุงแม่พันธุ์', icon: 'tonic', pack: 1 },
}
/** เครื่องมือดูแลสัตว์จากอู่ช่างบูรณ์ ซื้อครั้งเดียว ใช้เองอัตโนมัติ (ราคาตั้งเอง) */
export type RanchGear = 'brush' | 'pail' | 'shears'
export const RANCH_GEAR: Record<RanchGear, { name: string; price: number }> = {
  brush: { name: 'แปรง', price: 800 },
  pail: { name: 'ถังรีดนม', price: 2000 },
  shears: { name: 'กรรไกรตัดขน', price: 1800 },
}
/** เครื่องมือที่ต้องมีก่อนเก็บผลผลิต (ไข่เก็บมือเปล่า) */
export const PRODUCT_GEAR: Partial<Record<Product, RanchGear>> = { milk: 'pail', wool: 'shears' }
/** พลังที่ใช้ต่อครั้ง: รีดนม/ตัดขน/แปรง (HARVEST_PLAN 4.3) */
export const RANCH_ENERGY = 1

/** คอกริมสวนในโซน A: จุดวางสัตว์ในฉาก */
export const PEN = { origin: [-8.3, -4.7], cols: 4, gap: [1.25, 1.15], shown: 12, notice: 2.6 } as const

/** ขายคืน: สัดส่วนของราคาซื้อที่หัวใจ 0 และ 10 (ตั้งเอง) */
export const RESALE = { atZero: 0.5, atMax: 1 } as const

/** บ่อปลา: ให้อาหารแล้วเพิ่ม 1 ตัวต่อปลา 10 ตัว (ปัดขึ้น) ต่อวัน ต้องมีอย่างน้อย 2 ตัว (ตั้งเอง); ครบ 50 มีเหตุการณ์ */
export const POND = { minBreed: 2, perNewFish: 10, event: 50, max: 99 } as const
