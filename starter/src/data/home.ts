// บ้านผู้เล่น: ต่อเติมกับช่างโต้ง ครัว อุปกรณ์ สูตรอาหาร (HARVEST_PLAN 9.1–9.2) — ข้อมูลล้วน
// id อาหารและอุปกรณ์ตรงกับ docs/ASSETS.md หมวด food / cookware · ราคาอุปกรณ์ เครื่องปรุง และค่าพลังของอาหารตั้งเอง ปรับตอนทำสมดุล
export type BuildId = 'coop' | 'house1' | 'barn' | 'house2' | 'greenhouse' | 'winecellar'
export interface BuildDef {
  id: BuildId
  name: string
  money: number
  wood: number
  gives: string
}
/** ต้องสร้างตามลำดับ อย่างละ 3 วัน */
export const BUILDS: BuildDef[] = [
  { id: 'coop', name: 'ขยายเล้าไก่', money: 5000, wood: 300, gives: 'ไก่ได้ 10 ตัว' },
  { id: 'house1', name: 'ต่อเติมบ้าน 1', money: 5000, wood: 300, gives: 'ครัวและตู้เก็บของ' },
  { id: 'barn', name: 'ขยายโรงนา', money: 7500, wood: 450, gives: 'วัวและแกะได้ 20 ตัว' },
  { id: 'house2', name: 'ต่อเติมบ้าน 2', money: 12000, wood: 600, gives: 'ห้องนอนเตียงคู่' },
  { id: 'greenhouse', name: 'เรือนกระจก', money: 30000, wood: 500, gives: 'ปลูกได้ทุกฤดู 12 ช่อง' },
]
/** งานเสริม: สั่งเมื่อไรก็ได้ ไม่อยู่ในลำดับต่อเติม */
export const EXTRA_BUILDS: BuildDef[] = [{ id: 'winecellar', name: 'ห้องบ่มไวน์', money: 12000, wood: 150, gives: 'ถังหมัก 3 ใบ และชั้นบ่มไวน์' }]
export const ALL_BUILDS: BuildDef[] = [...BUILDS, ...EXTRA_BUILDS]
export const BUILD_DAYS = 3
export const WOOD = { pack: 10, price: 50 } as const

export type Cookware = 'knife' | 'pan' | 'pot' | 'oven' | 'blender' | 'roller' | 'seasoning'
export const COOKWARE: Record<Cookware, { name: string; price: number }> = {
  knife: { name: 'มีด', price: 800 },
  pan: { name: 'กระทะ', price: 1200 },
  pot: { name: 'หม้อ', price: 1000 },
  oven: { name: 'เตาอบ', price: 3500 },
  blender: { name: 'เครื่องปั่น', price: 2800 },
  roller: { name: 'ไม้นวด', price: 600 },
  seasoning: { name: 'เครื่องปรุงรส', price: 500 },
}
/** สั่งที่ร้านของชำแล้วของมาส่งใน 3 วัน */
export const DELIVERY_DAYS = 3

export interface Recipe {
  id: string
  name: string
  /** ชนิดของวัตถุดิบ อย่างละ 1 ('fish' = ปลาชนิดใดก็ได้, ผลผลิตสัตว์ใช้เกรดใดก็ได้) */
  needs: string[]
  tools: Cookware[]
  energy: number
  fatigue: number
  sell: number
}
const r = (id: string, name: string, needs: string, tools: string, energy: number, fatigue: number, sell: number): Recipe => ({ id, name, needs: needs.split(' '), tools: tools.split(' ') as Cookware[], energy, fatigue, sell })

export const RECIPES: Recipe[] = [
  r('omelet', 'ออมเล็ตพริกหวาน', 'egg chili', 'pan', 30, 6, 140),
  r('gratin', 'มะเขืออบชีส', 'eggplant cheese', 'oven', 45, 10, 430),
  r('steamed', 'ปลานึ่งสมุนไพร', 'fish lemongrass', 'pot', 45, 12, 220),
  r('warmmilk', 'นมสดอุ่น', 'milk', 'pot', 20, 10, 120),
  r('springegg', 'ไข่ต้ม', 'egg', 'pot', 18, 4, 75),
  r('soup', 'ซุปหัวแรดิช', 'radish', 'pot seasoning', 22, 6, 90),
  r('curry', 'ซุปฟักทองครีม', 'pumpkin paste', 'pot', 45, 10, 400),
  r('salad', 'สลัดสวน', 'cucumber cabbage carrot', 'knife', 40, 10, 500),
  r('stirfry', 'ผัดผักกาดเนยกระเทียม', 'morningglory oil', 'pan', 26, 6, 120),
  r('pickles', 'แตงกวาดอง', 'cucumber', 'knife seasoning', 18, 6, 100),
  r('toast', 'ขนมปังชีส', 'flour cheese', 'oven', 35, 6, 380),
  r('cake', 'เค้กสตรอว์เบอร์รี', 'strawberry egg milk flour', 'oven', 60, 18, 360),
  r('jam', 'แยมสตรอว์เบอร์รี', 'strawberry', 'pot', 20, 6, 130),
  r('juice', 'น้ำเลมอน', 'kumquat', 'blender', 20, 10, 110),
  r('tea', 'ชาคาโมมายล์', 'butterflypea', 'pot', 12, 14, 60),
  r('lemonade', 'น้ำผึ้งมะนาว', 'honey kumquat', 'blender', 28, 16, 210),
  r('smoothie', 'แตงโมปั่น', 'watermelon', 'blender', 40, 16, 560),
  r('pudding', 'พุดดิ้งนม', 'milk egg', 'pot', 34, 10, 200),
  r('tart', 'ทาร์ตข้าวโพด', 'corn flour egg', 'roller oven', 45, 10, 280),
  r('pie', 'พายฟักทอง', 'pumpkin flour egg', 'roller oven', 55, 14, 460),
  r('pancake', 'แพนเค้กน้ำผึ้ง', 'flour egg milk honey', 'pan', 55, 16, 360),
  r('noodles', 'บะหมี่ผักโขม', 'spinach flour', 'roller pot', 36, 8, 190),
  r('pasta', 'พาสต้ามะเขือเทศ', 'tomato flour', 'roller pot', 36, 8, 170),
  r('roast', 'มันอบ', 'yam', 'oven', 26, 6, 160),
  r('rice', 'ไข่คนกับขนมปังปิ้ง', 'egg oil', 'pan', 30, 6, 140),
  r('porridge', 'ซุปปลาข้นใส่มันฝรั่ง', 'fish radish', 'pot', 36, 14, 230),
  r('grill', 'ปลาย่าง', 'fish', 'pan', 30, 6, 150),
  r('chili', 'ดิปปลาครีมชีส', 'fish chili', 'knife', 34, 8, 220),
  r('fritter', 'ข้าวโพดทอด', 'corn flour oil', 'pan', 38, 6, 270),
  r('chips', 'มันทอด', 'yam oil', 'knife pan', 30, 4, 220),
  r('stew', 'สตูเห็ด', 'mushroom tomato carrot', 'pot', 48, 14, 320),
  r('skewer', 'ผักเสียบไม้', 'tomato eggplant', 'knife pan', 34, 8, 200),
  r('dumpling', 'ราวิโอลี่เห็ด', 'mushroom flour', 'roller pot', 34, 8, 170),
  r('hotpot', 'สตูหม้อใหญ่', 'cabbage mushroom fish', 'pot', 60, 20, 540),
  r('wrap', 'กะหล่ำปลีห่อไข่', 'cabbage egg', 'pan', 38, 8, 390),
  r('muffin', 'มัฟฟินแครอท', 'carrot flour egg', 'oven', 40, 8, 300),
  r('biscuit', 'คุกกี้ดอกไม้', 'marigold flour', 'oven', 24, 10, 110),
  r('buns', 'พายเห็ด', 'mushroom flour oil', 'roller pot', 40, 10, 240),
  r('nipa', 'ขนมปังเมเปิล', 'nipafruit flour', 'pan', 28, 8, 150),
  r('icecream', 'ไอศกรีมนม', 'milk honey', 'blender', 32, 16, 260),
]
export const RECIPE: Record<string, Recipe> = Object.fromEntries(RECIPES.map((x) => [x.id, x]))
/** สูตร 4 อย่างจากเกมต้นฉบับ รู้ตั้งแต่ต้น */
export const FIRST_RECIPES = ['omelet', 'gratin', 'steamed', 'warmmilk']
/** ทำไม่ตรงสูตร */
export const BURNT = { id: 'burnt', name: 'อาหารพัง', energy: 2, fatigue: 0 } as const
/** ใส่วัตถุดิบได้ไม่เกินกี่อย่างตอนทดลอง */
export const MAX_INGREDIENTS = 4
/** แปลงในเรือนกระจก (id ขึ้นต้น gh) */
export const GREENHOUSE_PLOTS = [-0.9, 1.65].flatMap((z, row) => [-3.6, -2.2, -0.8, 0.6, 2, 3.4].map((x, i) => ({ id: `gh${row * 6 + i + 1}`, at: [x, z] as [number, number] })))
