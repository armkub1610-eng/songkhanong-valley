// ของชิ้นเล็กระดับ "ดีพอใช้" จากรูปทรงร่วมไม่กี่แบบ (จาน ชาม แก้ว ขวด ก้อนแร่ ฯลฯ) — หมวด forage, ore, products, cookware, food, supplies, gear, furniture
// ของ docs/ASSETS.md · จุดกำเนิดกลางฐาน ขนาดพอถือ (0.3–0.6 ม.) ยกเว้น furniture ที่เป็นขนาดจริง · ชิ้นละ 1 draw call · ไอคอนเรนเดอร์จากโมเดลนี้ (assets.icon)
import * as THREE from 'three'
import { Builder, mergeTree } from '../build'
import { BALL_LOW, BALL_MID, BALL_TINY, BLADE, POST } from '../kit'
import * as props from '../props'

type Fn = (b: Builder) => void
type Table = Record<string, [name: string, build: Fn]>

const WHITE = 0xf7f3ea
const WOOD = 0xb5743c
const WOODL = 0xd9a25a
const IRON = 0x565b63
const STEEL = 0xb9c0c7
const LEAF = 0x5cb536
const GOLD = 0xf6c431

// ---------- รูปทรงร่วม ----------
const dots = (b: Builder, colors: number[], y: number, r = 0.11, s = 0.09) => colors.forEach((c, i) => b.q(c, Math.cos(i * 2.2) * r, y, Math.sin(i * 2.2) * r, s, s, s, BALL_TINY))
const plate = (b: Builder, c = WHITE) => b.box(c, 0, 0, 0, 0.56, 0.05, 0.56, POST).rotation.set(Math.PI, 0, 0)
/** จาน + กองอาหาร + ของโรยหน้า */
const dish = (food: number, top: number[] = [], h = 0.18): Fn => (b) => { plate(b); b.q(food, 0, 0.05 + h / 2, 0, 0.4, h, 0.4, BALL_LOW); dots(b, top, 0.07 + h) }
/** ชาม + น้ำแกง + ของลอยหน้า */
const bowl = (soup: number, top: number[] = [], c = WHITE): Fn => (b) => { b.box(c, 0, 0, 0, 0.5, 0.22, 0.5, POST).rotation.x = Math.PI; b.box(soup, 0, 0.19, 0, 0.42, 0.04, 0.42, POST); dots(b, top, 0.25) }
/** แก้ว + น้ำ + ของแต่ง */
const cup = (liquid: number, c = 0xdff4f4, top: number[] = []): Fn => (b) => { b.box(c, 0, 0, 0, 0.28, 0.36, 0.28, POST).rotation.x = Math.PI; b.box(liquid, 0, 0.33, 0, 0.24, 0.04, 0.24, POST); dots(b, top, 0.4, 0.05, 0.08); b.box(0xf46aa8, 0.06, 0.2, 0, 0.03, 0.34, 0.03).rotation.z = -0.2 }
/** ขนมชิ้น: ฐาน + หน้า + ของแต่ง */
const cake = (base: number, icing: number, top: number[] = []): Fn => (b) => { plate(b); b.box(base, 0, 0.05, 0, 0.36, 0.16, 0.36, POST); b.box(icing, 0, 0.21, 0, 0.3, 0.06, 0.3, POST); dots(b, top, 0.3, 0.08) }
/** แผ่นกลมแบน (พาย ทาร์ต แพนเค้ก) */
const pie = (crust: number, fill: number, top: number[] = []): Fn => (b) => { plate(b); b.box(crust, 0, 0.05, 0, 0.46, 0.1, 0.46, POST).rotation.x = Math.PI; b.box(fill, 0, 0.14, 0, 0.36, 0.03, 0.36, POST); dots(b, top, 0.19, 0.1) }
/** ไม้เสียบ */
const skewer = (colors: number[]): Fn => (b) => { plate(b); for (const s of [-1, 1]) { b.box(WOODL, 0, 0.1, s * 0.09, 0.56, 0.025, 0.025); colors.forEach((c, i) => b.q(c, -0.16 + i * 0.11, 0.11, s * 0.09, 0.1, 0.1, 0.1, BALL_TINY)) } }
/** ขวด/โหล: ตัว + ฝา (+ฉลาก) */
const jar = (body: number, lid: number, label?: number, h = 0.34, w = 0.26): Fn => (b) => { b.box(body, 0, 0, 0, w, h, w, POST); b.box(lid, 0, h, 0, w * 0.7, 0.07, w * 0.7, POST); if (label !== undefined) b.box(label, 0, h * 0.3, 0, w * 0.9, h * 0.3, w * 0.9, POST) }
const bottle = (body: number, cap: number, label?: number): Fn => (b) => { b.box(body, 0, 0, 0, 0.2, 0.3, 0.2, POST); b.box(body, 0, 0.3, 0, 0.08, 0.16, 0.08, POST); b.box(cap, 0, 0.46, 0, 0.07, 0.05, 0.07, POST); if (label !== undefined) b.box(label, 0, 0.08, 0, 0.19, 0.12, 0.19, POST) }
/** ก้อนแร่: หิน + เม็ดแร่สี */
const nugget = (rock: number, ore: number): Fn => (b) => { b.q(rock, 0, 0.16, 0, 0.44, 0.32, 0.38, BALL_LOW); b.q(rock, 0.14, 0.1, 0.1, 0.24, 0.2, 0.22, BALL_LOW); for (let i = 0; i < 4; i++) b.q(ore, Math.cos(i * 1.7) * 0.13, 0.22 + (i % 2) * 0.07, Math.sin(i * 1.7) * 0.12, 0.11, 0.11, 0.11, BALL_TINY) }
const gem = (c: number, glow = 0xffffff): Fn => (b) => { b.q(c, 0, 0.3, 0, 0.26, 0.26, 0.26, BLADE); b.q(c, 0, 0.1, 0, 0.26, 0.2, 0.26, BLADE).rotation.x = Math.PI; b.q(glow, 0.04, 0.34, 0.06, 0.06, 0.06, 0.06, BALL_TINY) }
const herb = (leaf: number, bud: number): Fn => (b) => { for (let i = 0; i < 5; i++) { const a = i * 1.26; b.q(leaf, Math.cos(a) * 0.08, 0.2, Math.sin(a) * 0.08, 0.1, 0.4, 0.06, BLADE).rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5) } b.q(bud, 0, 0.4, 0, 0.1, 0.1, 0.1, BALL_TINY); b.q(0xe9cf9c, 0, 0.08, 0, 0.1, 0.05, 0.1, POST) }
const sack = (c: number, mark: number): Fn => (b) => { b.rb(c, 0, 0, 0, 0.4, 0.44, 0.28, 0.12); b.box(c, 0, 0.44, 0, 0.2, 0.08, 0.14); b.q(mark, 0, 0.22, 0.15, 0.16, 0.16, 0.04, BALL_LOW) }
const paper = (c: number, mark: number, seal?: number): Fn => (b) => { const p = b.box(c, 0, 0.02, 0, 0.44, 0.03, 0.32); p.rotation.x = -0.25; p.position.y = 0.1; b.box(mark, 0, 0.12, 0.02, 0.3, 0.02, 0.05).rotation.x = -0.25; if (seal !== undefined) b.q(seal, 0.12, 0.09, 0.1, 0.09, 0.05, 0.09, BALL_TINY) }
const giftBox = (c: number, ribbon: number): Fn => (b) => { b.rb(c, 0, 0, 0, 0.4, 0.3, 0.4, 0.06); b.box(ribbon, 0, 0, 0, 0.08, 0.31, 0.42); b.box(ribbon, 0, 0, 0, 0.42, 0.31, 0.08); for (const s of [-1, 1]) b.q(ribbon, s * 0.08, 0.36, 0, 0.16, 0.1, 0.1, BALL_LOW) }
const loop = (c: number, r: number, jewel?: number): Fn => (b) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.q(c, Math.cos(a) * r, 0.06 + r + Math.sin(a) * r, 0, 0.07, 0.07, 0.07, BALL_TINY) } if (jewel !== undefined) b.q(jewel, 0, 0.1 + 2 * r, 0, 0.12, 0.12, 0.12, BLADE) }
const tool = (handle: number, head: Fn): Fn => (b) => { b.beam(handle, -0.16, 0.06, 0, 0.04, 0.26, 0, 0.06); head(b) }
const potion = (c: number, cork = WOODL): Fn => (b) => { b.q(c, 0, 0.16, 0, 0.3, 0.3, 0.3, BALL_LOW); b.box(0xdff4f4, 0, 0.28, 0, 0.1, 0.12, 0.1, POST); b.box(cork, 0, 0.4, 0, 0.09, 0.05, 0.09, POST) }

// ---------- ตารางชิ้นงาน ----------
const FORAGE: Table = {
  shoot: ['หน่อไม้', (b) => { b.q(0xe9d8a0, 0, 0.24, 0, 0.26, 0.48, 0.26, BLADE); for (let i = 0; i < 3; i++) b.q(0x8a6a3a, Math.cos(i * 2.1) * 0.07, 0.14 + i * 0.07, Math.sin(i * 2.1) * 0.07, 0.16, 0.2, 0.08, BALL_TINY) }],
  mushroom: ['เห็ด', (b) => { b.box(0xf2e6d2, 0, 0, 0, 0.14, 0.24, 0.14, POST); b.q(0xc9793f, 0, 0.3, 0, 0.42, 0.24, 0.42, BALL_LOW); dots(b, [WHITE, WHITE, WHITE], 0.4, 0.1, 0.06) }],
  berries: ['ผลไม้ป่า', (b) => { for (let i = 0; i < 6; i++) b.q(i % 2 ? 0x7a3fb8 : 0xc23a6a, Math.cos(i * 1.05) * 0.1, 0.1 + (i % 3) * 0.08, Math.sin(i * 1.05) * 0.1, 0.15, 0.15, 0.15, BALL_LOW); b.q(LEAF, 0, 0.34, 0, 0.2, 0.05, 0.12, BALL_TINY) }],
  redherb: ['สมุนไพรแดง', herb(0xd9483b, 0xff8a7a)],
  blueherb: ['สมุนไพรฟ้า', herb(0x3f8fd8, 0x9fd0ff)],
  greenherb: ['สมุนไพรเขียว', herb(0x4fae3a, 0xc8f08a)],
  honey: ['น้ำผึ้ง', jar(0xf2a82a, WOODL, 0xfff3c4)],
  nipafruit: ['ลูกจาก', (b) => { for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; b.q(0x7a4e2c, Math.cos(a) * 0.12, 0.18, Math.sin(a) * 0.12, 0.16, 0.3, 0.16, BALL_LOW) } b.q(0x5a3a22, 0, 0.3, 0, 0.18, 0.2, 0.18, BALL_LOW) }],
  seashell: ['เปลือกหอย', (b) => { b.q(0xffd9c4, 0, 0.1, 0, 0.44, 0.2, 0.36, BALL_LOW); for (let i = -2; i <= 2; i++) b.box(0xf7a88a, i * 0.07, 0.17, 0.02, 0.025, 0.04, 0.3).rotation.y = -i * 0.25 }],
}

const ORE: Table = {
  scrap: ['แร่ขยะ', nugget(0x8a7a6a, 0x5a4a3a)],
  copper: ['ทองแดง', nugget(0x8f9499, 0xd9793f)],
  silver: ['เงิน', nugget(0x8f9499, 0xe9eef2)],
  gold: ['ทอง', nugget(0x8f9499, GOLD)],
  canalstar: ['ดาวคลอง', (b) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.q(0xffe14d, Math.sin(a) * 0.12, 0.26 + Math.cos(a) * 0.12, 0, 0.12, 0.24, 0.1, BLADE).rotation.z = -a } b.q(0xfff3a8, 0, 0.26, 0, 0.18, 0.18, 0.12, BALL_LOW) }],
  flake: ['เกล็ดน้ำ', gem(0x7fd8f0)],
  shimmer: ['ประกายคลอง', gem(0xb48cf0, 0xffe14d)],
}

const egg = (c: number): Fn => (b) => b.q(c, 0, 0.2, 0, 0.3, 0.4, 0.3, BALL_MID)
const PRODUCTS: Table = {
  egg: ['ไข่', egg(0xf7e6cf)],
  milk: ['นม', bottle(WHITE, 0x3f8fd8, 0x9fd0ff)],
  wool: ['ขนแกะ', (b) => { for (let i = 0; i < 5; i++) b.q(WHITE, Math.cos(i * 1.26) * 0.11, 0.16 + (i % 2) * 0.08, Math.sin(i * 1.26) * 0.11, 0.26, 0.24, 0.26, BALL_LOW) }],
  mayo: ['มายองเนส', jar(0xfff3c4, 0xe5483b, 0xffd43b)],
  cheese: ['ชีส', (b) => { b.box(0xffc93c, 0, 0, 0, 0.44, 0.2, 0.3); dots(b, [0xe9a82a, 0xe9a82a, 0xe9a82a], 0.2, 0.1, 0.08) }],
  yarn: ['ไหมพรม', (b) => { b.q(0xf07ba8, 0, 0.2, 0, 0.4, 0.4, 0.4, BALL_MID); for (let i = 0; i < 3; i++) b.box(0xd95a8a, 0, 0.1 + i * 0.1, 0, 0.42, 0.025, 0.42, POST) }],
}

const COOKWARE: Table = {
  knife: ['มีด', tool(WOOD, (b) => b.beam(STEEL, 0.04, 0.26, 0, 0.26, 0.5, 0, 0.09).scale.z = 0.3)],
  pan: ['กระทะ', (b) => { b.box(IRON, 0, 0, 0, 0.5, 0.1, 0.5, POST).rotation.x = Math.PI; b.box(WOOD, 0.42, 0.04, 0, 0.36, 0.05, 0.07) }],
  pot: ['หม้อ', (b) => { b.box(STEEL, 0, 0, 0, 0.44, 0.3, 0.44, POST).rotation.x = Math.PI; b.box(0x9ea3ab, 0, 0.3, 0, 0.46, 0.05, 0.46, POST); b.q(IRON, 0, 0.38, 0, 0.1, 0.07, 0.1, BALL_TINY); for (const s of [-1, 1]) b.box(IRON, s * 0.25, 0.2, 0, 0.1, 0.04, 0.1) }],
  oven: ['เตาอบ', (b) => { b.rb(WHITE, 0, 0, 0, 0.5, 0.4, 0.4, 0.06); b.box(0x3a3d42, -0.05, 0.08, 0.2, 0.3, 0.24, 0.02); for (let i = 0; i < 2; i++) b.q(0xe5483b, 0.19, 0.12 + i * 0.14, 0.21, 0.06, 0.06, 0.03, BALL_TINY) }],
  blender: ['เครื่องปั่น', (b) => { b.box(WHITE, 0, 0, 0, 0.26, 0.14, 0.26, POST); b.box(0xbfeee6, 0, 0.14, 0, 0.22, 0.3, 0.22, POST).rotation.x = Math.PI; b.box(0xe5483b, 0, 0.44, 0, 0.2, 0.05, 0.2, POST) }],
  roller: ['ไม้นวด', (b) => { b.box(WOODL, 0, 0.06, 0, 0.12, 0.4, 0.12, POST).rotation.z = Math.PI / 2; for (const s of [-1, 1]) b.box(WOOD, s * 0.27, 0.09, 0, 0.14, 0.05, 0.05) }],
  seasoning: ['เครื่องปรุงรส', (b) => { jar(0xe9dcc0, 0xe5483b)(b); b.box(0xd95a3a, 0.2, 0, 0.04, 0.14, 0.24, 0.14, POST); b.box(STEEL, 0.2, 0.24, 0.04, 0.1, 0.05, 0.1, POST) }],
}

const G = 0x6fc23e
const R = 0xe5483b
const Y = 0xffd43b
const O = 0xff8a3c
const FOOD: Table = {
  omelet: ['ไข่เจียวพริกสวน', dish(0xf7c93c, [R, G, R], 0.12)],
  gratin: ['มะเขืออบชีส', pie(0x8a5a36, 0xffc93c, [0x7221af, 0x7221af, O])],
  steamed: ['ปลานึ่งตะไคร้', (b) => { plate(b); b.q(0xc9d8e0, 0, 0.12, 0, 0.46, 0.12, 0.2, BALL_LOW); b.q(0xc9d8e0, 0.26, 0.12, 0, 0.12, 0.14, 0.04, BLADE).rotation.z = -1.57; dots(b, [G, 0xc8f08a, R], 0.2, 0.08) }],
  warmmilk: ['นมสดอุ่น', cup(WHITE, 0xf2d8a0)],
  springegg: ['ไข่ต้มบ่อน้ำอุ่น', (b) => { bowl(0xdff4f4)(b); b.q(WHITE, 0, 0.26, 0, 0.22, 0.26, 0.22, BALL_LOW); b.q(0xffc93c, 0, 0.36, 0.02, 0.1, 0.06, 0.1, BALL_TINY) }],
  soup: ['แกงจืดหัวไชเท้า', bowl(0xf2e6b8, [WHITE, WHITE, G])],
  curry: ['แกงฟักทอง', bowl(0xf2a02a, [O, O, G])],
  salad: ['สลัดสวน', bowl(0x8fd04a, [R, Y, 0xc2e596], 0xd9a25a)],
  stirfry: ['ผักบุ้งไฟแดง', dish(0x3f9a2e, [R, R, 0xf2e6b8], 0.14)],
  pickles: ['แตงกวาดอง', jar(0x9fd65a, STEEL, 0x4f9e2f)],
  toast: ['ขนมปังชีส', (b) => { plate(b); b.rb(0xe0a85a, 0, 0.05, 0, 0.34, 0.08, 0.34, 0.08); b.box(0xffc93c, 0, 0.13, 0, 0.26, 0.03, 0.26) }],
  cake: ['เค้กสตรอว์เบอร์รี', cake(0xf7e6c0, WHITE, [0xe8263a, 0xe8263a, 0xe8263a])],
  jam: ['แยมสตรอว์เบอร์รี', jar(0xd9264a, WHITE, 0xffb3c4)],
  juice: ['น้ำส้มจี๊ด', cup(0xffa82a, 0xdff4f4, [G])],
  tea: ['ชาอัญชัน', cup(0x5a4fd8, WHITE, [0xb48cf0])],
  lemonade: ['น้ำผึ้งมะนาว', cup(0xf7e04a, 0xdff4f4, [0xc8f04a])],
  smoothie: ['แตงโมปั่น', cup(0xf2627a, 0xdff4f4, [0x2f7d3a])],
  pudding: ['พุดดิ้งนม', cake(0xfff3c4, 0xc9793f)],
  tart: ['ทาร์ตข้าวโพด', pie(0xe0a85a, 0xf7c93c, [Y, Y, WHITE])],
  pie: ['พายฟักทอง', pie(0xd9953f, 0xf2852a, [WHITE])],
  pancake: ['แพนเค้กน้ำผึ้ง', (b) => { plate(b); for (let i = 0; i < 3; i++) b.box(0xe9b86a, 0, 0.05 + i * 0.06, 0, 0.38, 0.05, 0.38, POST); b.box(0xf2a82a, 0, 0.23, 0, 0.26, 0.02, 0.26, POST); b.box(0xfff3c4, 0, 0.25, 0, 0.1, 0.04, 0.1) }],
  noodles: ['บะหมี่ผักโขม', bowl(0x8fc84a, [0x3f9a2e, WHITE, R])],
  pasta: ['พาสต้ามะเขือเทศ', dish(0xf2d88a, [0xf03a22, 0xf03a22, G])],
  roast: ['มันเผา', (b) => { b.q(0x8a4a6a, 0, 0.12, 0, 0.5, 0.24, 0.24, BALL_LOW); b.q(0xf7c93c, 0.1, 0.16, 0, 0.2, 0.18, 0.2, BALL_LOW) }],
  rice: ['ข้าวผัดไข่', dish(0xf7ecc8, [Y, G, O])],
  porridge: ['ข้าวต้มปลา', bowl(0xf7f3ea, [0xc9d8e0, G, 0xe9cf9c])],
  grill: ['ปลาย่าง', (b) => { plate(b); b.q(0xb5743c, 0, 0.12, 0, 0.46, 0.12, 0.2, BALL_LOW); b.q(0xb5743c, 0.26, 0.12, 0, 0.12, 0.14, 0.04, BLADE).rotation.z = -1.57; for (const x of [-0.1, 0, 0.1]) b.box(0x5a3a22, x, 0.18, 0, 0.02, 0.02, 0.16) }],
  chili: ['น้ำพริกปลา', bowl(0xc23a2a, [R, G], 0x8a5a36)],
  fritter: ['ข้าวโพดทอด', dish(0xe9a82a, [Y, Y, Y], 0.14)],
  chips: ['มันทอด', (b) => { b.box(R, 0, 0, 0, 0.3, 0.3, 0.2, POST).rotation.x = Math.PI; for (let i = 0; i < 5; i++) b.box(0xf7d84a, -0.1 + i * 0.05, 0.26, 0, 0.04, 0.18, 0.04).rotation.z = (i - 2) * 0.12 }],
  stew: ['สตูเห็ด', bowl(0x9a6a3a, [0xe9d8b8, 0xc9793f, O])],
  skewer: ['ผักเสียบไม้', skewer([R, G, Y, 0x7221af])],
  dumpling: ['เกี๊ยวเห็ด', (b) => { plate(b); for (let i = 0; i < 4; i++) b.q(0xf7ecd0, Math.cos(i * 1.57) * 0.1, 0.11, Math.sin(i * 1.57) * 0.1, 0.18, 0.12, 0.14, BALL_LOW) }],
  hotpot: ['แกงหม้อรวม', (b) => { b.box(0x8a5a36, 0, 0, 0, 0.54, 0.24, 0.54, POST).rotation.x = Math.PI; b.box(0xe9793a, 0, 0.21, 0, 0.46, 0.04, 0.46, POST); dots(b, [G, WHITE, Y, R, 0xc9793f], 0.27, 0.13) }],
  wrap: ['กะหล่ำปลีห่อไข่', (b) => { plate(b); for (const s of [-1, 1]) { b.q(0xc2e596, s * 0.1, 0.12, 0, 0.18, 0.14, 0.3, BALL_LOW); b.q(Y, s * 0.1, 0.12, 0.14, 0.1, 0.08, 0.06, BALL_TINY) } }],
  muffin: ['มัฟฟินแครอท', (b) => { b.box(0xf7ecd0, 0, 0, 0, 0.26, 0.18, 0.26, POST).rotation.x = Math.PI; b.q(0xd9853a, 0, 0.24, 0, 0.34, 0.2, 0.34, BALL_LOW); dots(b, [O, O], 0.34, 0.05, 0.06) }],
  biscuit: ['คุกกี้ดอกไม้', (b) => { plate(b); for (let i = 0; i < 3; i++) { const x = Math.cos(i * 2.1) * 0.12; const z = Math.sin(i * 2.1) * 0.12; b.box(0xe9b86a, x, 0.05, z, 0.2, 0.04, 0.2, POST); b.q([0xf58ab8, Y, 0xb48cf0][i], x, 0.1, z, 0.08, 0.04, 0.08, BALL_TINY) } }],
  buns: ['ซาลาเปาเห็ด', (b) => { b.box(WOODL, 0, 0, 0, 0.5, 0.1, 0.5, POST); for (let i = 0; i < 3; i++) b.q(WHITE, Math.cos(i * 2.1) * 0.11, 0.2, Math.sin(i * 2.1) * 0.11, 0.22, 0.2, 0.22, BALL_LOW) }],
  nipa: ['ขนมจาก', (b) => { plate(b); for (const s of [-1, 1]) { b.box(0x6f8a3a, s * 0.09, 0.05, 0, 0.14, 0.05, 0.42); b.box(0xe9cf9c, s * 0.09, 0.08, 0, 0.09, 0.04, 0.34) } }],
  icecream: ['ไอศกรีมนม', (b) => { b.q(0xe0a85a, 0, 0.14, 0, 0.2, 0.3, 0.2, BLADE).rotation.x = Math.PI; b.q(WHITE, 0, 0.36, 0, 0.26, 0.24, 0.26, BALL_LOW); b.q(0xf58ab8, 0, 0.5, 0, 0.16, 0.14, 0.16, BALL_LOW) }],
}

const SUPPLIES: Table = {
  gift: ['ของขวัญ', giftBox(0xf46aa8, Y)],
  necklace: ['สร้อย', loop(GOLD, 0.14, 0x4fc3e8)],
  bracelet: ['กำไล', loop(0xe9eef2, 0.11)],
  ring: ['แหวน', loop(GOLD, 0.07, 0xf46aa8)],
  earring: ['ต่างหู', (b) => { for (const s of [-1, 1]) { b.q(GOLD, s * 0.08, 0.26, 0, 0.06, 0.06, 0.06, BALL_TINY); b.q(0xb48cf0, s * 0.08, 0.14, 0, 0.1, 0.16, 0.1, BLADE).rotation.x = Math.PI } }],
  goldseed: ['เมล็ดคูนทอง', sack(0xf7e9c9, GOLD)],
  indigoseed: ['เมล็ดคราม', sack(0xf7e9c9, 0x3a4fb8)],
  wrapping: ['กระดาษห่อ', (b) => { b.box(0xf46aa8, 0, 0.07, 0, 0.14, 0.5, 0.14, POST).rotation.z = Math.PI / 2; b.box(Y, 0, 0.07, 0, 0.15, 0.08, 0.15, POST).rotation.z = Math.PI / 2 }],
  flour: ['แป้ง', sack(WHITE, 0xe9cf9c)],
  oil: ['น้ำมัน', bottle(0xf2d04a, 0x3a8423, WHITE)],
  paste: ['เครื่องแกง', jar(0xc2452a, WOODL, 0xf7e9c9, 0.26)],
  wood: ['ไม้', (b) => { for (let i = 0; i < 3; i++) b.q(0xc98a4c, 0, 0.09 + (i === 2 ? 0.15 : 0), i === 2 ? 0 : (i - 0.5) * 0.18, 0.17, 0.5, 0.17, POST).rotation.z = Math.PI / 2 }],
  coin: ['เหรียญแข่งเรือ', (b) => { b.q(GOLD, 0, 0.2, 0, 0.36, 0.05, 0.36, POST).rotation.x = Math.PI / 2; b.q(0xfff3a8, 0, 0.2, 0.03, 0.18, 0.04, 0.1, BALL_LOW).rotation.x = Math.PI / 2 }],
  boot: ['รองเท้าเก่า', (b) => { b.box(0x6b4a2c, -0.06, 0, 0, 0.18, 0.36, 0.2); b.rb(0x6b4a2c, 0.08, 0, 0, 0.4, 0.14, 0.2, 0.06); b.box(0x3a2a1a, 0.08, 0, 0, 0.42, 0.03, 0.22) }],
  tin: ['กระป๋อง', (b) => { jar(STEEL, STEEL, 0xd9483b, 0.3, 0.22)(b) }],
  bottle: ['ขวดจดหมาย', (b) => { bottle(0x9fe0c8, WOODL)(b); b.box(0xf7ecd0, 0, 0.06, 0, 0.08, 0.2, 0.08, POST) }],
  letter: ['จดหมาย', paper(0xf7ecd0, 0xe9cf9c, R)],
  invite: ['คำเชิญ', paper(0xffe6f0, 0xf46aa8, GOLD)],
  notice: ['ใบแจ้งจากร้าน', paper(WHITE, 0x3f8fd8)],
  cure: ['ยาฟื้นพลัง', potion(0x4fd07a)],
  boost: ['ยาฟื้นพลังพิเศษ', potion(0x2fb8a8, GOLD)],
  relief: ['ยาลดล้า', potion(0x4fa8f0)],
  refresh: ['ยาลดล้าพิเศษ', potion(0x8e5bd0, GOLD)],
  journal: ['สมุดแดง', (b) => { b.box(0xc23a2a, 0, 0, 0, 0.34, 0.08, 0.44); b.box(WHITE, 0.01, 0.01, 0, 0.3, 0.06, 0.42); b.box(GOLD, -0.1, 0.08, 0, 0.03, 0.01, 0.44) }],
  photo: ['รูปถ่าย', (b) => { const p = b.box(WHITE, 0, 0.14, 0, 0.4, 0.44, 0.03); p.rotation.x = -0.3; b.box(0x7fd0f0, 0, 0.22, 0.03, 0.32, 0.28, 0.02).rotation.x = -0.3 }],
  tape: ['เทป', (b) => { b.rb(0x3a3d42, 0, 0, 0, 0.46, 0.08, 0.3, 0.04); for (const s of [-1, 1]) b.box(WHITE, s * 0.1, 0.08, 0, 0.1, 0.01, 0.1, POST); b.box(Y, 0, 0.08, 0.1, 0.36, 0.01, 0.06) }],
  garland: ['มาลัย', (b) => { loop(WHITE, 0.15)(b); for (let i = 0; i < 3; i++) b.q(i === 2 ? Y : 0xf46aa8, 0, 0.04 - i * 0.0 + (i === 2 ? -0.02 : 0.03 * i), 0.0 + i * 0.0, 0.1, 0.1, 0.1, BALL_TINY) }],
  paddle: ['ไม้พาย', (b) => { b.beam(WOODL, -0.2, 0.06, 0, 0.14, 0.4, 0, 0.05); b.beam(WOOD, 0.14, 0.4, 0, 0.28, 0.54, 0, 0.16).scale.z = 0.3 }],
  gem: ['อัญมณี', gem(0xf46aa8)],
  burnt: ['อาหารพัง', dish(0x3a3230, [0x5a4a40, 0x2a2420], 0.14)],
}

const GEAR: Table = {
  brush: ['แปรง', (b) => { b.rb(WOODL, 0, 0.1, 0, 0.44, 0.08, 0.2, 0.08); for (let i = 0; i < 5; i++) b.box(0xf2e6b8, -0.16 + i * 0.08, 0, 0, 0.06, 0.1, 0.16) }],
  pail: ['ถังรีดนม', (b) => { b.box(STEEL, 0, 0, 0, 0.4, 0.36, 0.4, POST).rotation.x = Math.PI; b.box(WHITE, 0, 0.32, 0, 0.34, 0.03, 0.34, POST); for (let i = 0; i < 6; i++) { const a = (i / 5) * Math.PI; b.q(IRON, Math.cos(a) * 0.2, 0.36 + Math.sin(a) * 0.16, 0, 0.04, 0.04, 0.04, BALL_TINY) } }],
  shears: ['กรรไกร', (b) => { for (const s of [-1, 1]) { b.beam(STEEL, 0, 0.22, 0, s * 0.08, 0.5, 0, 0.05); b.q(R, s * 0.08, 0.1, 0, 0.14, 0.16, 0.05, BALL_LOW) } }],
  basket: ['ตะกร้า', (b) => { b.box(WOODL, 0, 0, 0, 0.48, 0.26, 0.48, POST).rotation.x = Math.PI; b.box(0xc98a3c, 0, 0.1, 0, 0.47, 0.04, 0.47, POST); for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; b.q(0xc98a3c, Math.cos(a) * 0.22, 0.26 + Math.sin(a) * 0.2, 0, 0.05, 0.05, 0.05, BALL_TINY) } }],
  bag: ['กระเป๋า', (b) => { b.rb(0xc9793f, 0, 0, 0, 0.42, 0.4, 0.22, 0.08); b.rb(0xa85a2a, 0, 0.2, 0.02, 0.44, 0.2, 0.22, 0.08); b.box(GOLD, 0, 0.2, 0.12, 0.08, 0.08, 0.03); b.box(0xa85a2a, 0, 0.4, 0, 0.2, 0.08, 0.04) }],
  bell: ['กระดิ่ง', (b) => { b.q(GOLD, 0, 0.2, 0, 0.3, 0.32, 0.3, BALL_LOW); b.box(GOLD, 0, 0.02, 0, 0.36, 0.06, 0.36, POST); b.q(IRON, 0, 0.03, 0, 0.08, 0.08, 0.08, BALL_TINY); b.box(R, 0, 0.36, 0, 0.06, 0.12, 0.06) }],
  medicine: ['ยาสัตว์', bottle(0xf7f3ea, R, 0xe5483b)],
  tonic: ['ยาบำรุงแม่พันธุ์', bottle(0xf58ab8, GOLD, WHITE)],
  ball: ['ลูกบอล', (b) => { b.q(R, 0, 0.2, 0, 0.4, 0.4, 0.4, BALL_MID); b.box(WHITE, 0, 0.17, 0, 0.41, 0.06, 0.41, POST) }],
  flute: ['ขลุ่ย', (b) => { b.box(WOODL, 0, 0.06, 0, 0.08, 0.56, 0.08, POST).rotation.z = Math.PI / 2; for (let i = 0; i < 4; i++) b.q(0x5a3a22, -0.12 + i * 0.09, 0.11, 0, 0.03, 0.02, 0.03, BALL_TINY); b.box(R, 0.22, 0.06, 0, 0.09, 0.05, 0.09, POST).rotation.z = Math.PI / 2 }],
  key: ['กุญแจคู่', (b) => { for (const s of [-1, 1]) { b.q(GOLD, s * 0.08, 0.36, 0, 0.14, 0.14, 0.04, BALL_LOW); b.box(GOLD, s * 0.08, 0.06, 0, 0.04, 0.26, 0.03); b.box(GOLD, s * 0.08 + 0.04, 0.08, 0, 0.06, 0.04, 0.03) } }],
  feed: ['อาหารไก่', sack(0xe9cf9c, 0xf7c93c)],
  hay: ['หญ้าแห้ง', (b) => { b.rb(0xf2c84b, 0, 0, 0, 0.5, 0.3, 0.34, 0.06); b.box(0xd9a83a, 0, 0.1, 0, 0.52, 0.04, 0.36) }],
  pellets: ['อาหารปลา', jar(0xbfeee6, 0x3f8fd8, 0xc9793f)],
  disc: ['จานร่อน', (b) => { b.box(0x4fc3e8, 0, 0.04, 0, 0.5, 0.06, 0.5, POST); b.box(WHITE, 0, 0.1, 0, 0.26, 0.02, 0.26, POST) }],
  saddle: ['กระเป๋าอาน', (b) => { b.rb(0x8a5a36, 0, 0.1, 0, 0.5, 0.12, 0.3, 0.1); for (const s of [-1, 1]) b.rb(0xa8703d, s * 0.2, 0, 0, 0.16, 0.26, 0.26, 0.05) }],
}

const FURNITURE: Table = {
  fence: ['รั้ว', (b) => props.fencePanel(b)],
  stump: ['ตอไม้', (b) => { b.box(0x8a5a34, 0, 0, 0, 0.8, 0.5, 0.8, POST); b.box(0xe0b070, 0, 0.5, 0, 0.56, 0.02, 0.56, POST) }],
  branch: ['กิ่งไม้', (b) => { b.beam(0x8a5a34, -0.4, 0.06, 0, 0.4, 0.1, 0.1, 0.09); b.beam(0x8a5a34, 0, 0.08, 0.05, 0.25, 0.2, -0.2, 0.06); b.q(LEAF, 0.28, 0.24, -0.22, 0.2, 0.08, 0.14, BALL_TINY) }],
  stone: ['หินเล็ก', (b) => b.q(0x9ba3a8, 0, 0.16, 0, 0.5, 0.34, 0.42, BALL_LOW)],
  boulder: ['หินใหญ่', props.boulder],
  weed: ['วัชพืช', (b) => { for (let i = 0; i < 5; i++) { const a = i * 1.26; b.q(i % 2 ? 0x6fa83a : 0x4f8a2a, Math.cos(a) * 0.1, 0.2, Math.sin(a) * 0.1, 0.12, 0.42, 0.06, BLADE).rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5) } }],
  boat: ['เรือพาย', (b) => { b.q(WOOD, 0, 0.2, 0, 1.2, 0.6, 3.2, BALL_MID); b.box(WOODL, 0, 0.36, 0, 0.9, 0.05, 2.2); for (const z of [-0.5, 0.5]) b.box(0xe59a3c, 0, 0.4, z, 0.8, 0.08, 0.24) }],
  bench: ['ม้านั่ง', props.bench],
  lamp: ['โคมไฟ', (b) => { b.box(IRON, 0, 0, 0, 0.3, 0.1, 0.3, POST); b.box(IRON, 0, 0.1, 0, 0.08, 1.5, 0.08); b.q(0xffe6a8, 0, 1.75, 0, 0.36, 0.4, 0.36, BALL_LOW); b.box(IRON, 0, 1.95, 0, 0.4, 0.06, 0.4, POST) }],
  sign: ['ป้าย', (b) => { b.box(WOOD, 0, 0, 0, 0.1, 1.2, 0.1); b.box(WOODL, 0, 0.7, 0.04, 0.9, 0.56, 0.08); b.q(LEAF, 0, 0.98, 0.1, 0.3, 0.3, 0.06, BALL_LOW) }],
  mailbox: ['ตู้จดหมาย', (b) => { b.box(WOOD, 0, 0, 0, 0.1, 1.0, 0.1); b.rb(R, 0, 1.0, 0, 0.4, 0.3, 0.56, 0.1); b.box(Y, 0.22, 1.2, 0.1, 0.03, 0.24, 0.1) }],
  bed: ['เตียง', (b) => { b.box(WOOD, 0, 0, 0, 1.2, 0.36, 2.1); b.box(WOOD, 0, 0.36, -1.0, 1.2, 0.6, 0.1); b.rb(WHITE, 0, 0.36, 0, 1.1, 0.2, 2.0, 0.1); b.rb(0x4fa8c8, 0, 0.44, 0.35, 1.14, 0.16, 1.3, 0.1); b.rb(WHITE, 0, 0.54, -0.7, 0.7, 0.14, 0.4, 0.1) }],
  doublebed: ['เตียงคู่', (b) => { b.box(WOOD, 0, 0, 0, 2.0, 0.36, 2.1); b.box(WOOD, 0, 0.36, -1.0, 2.0, 0.7, 0.1); b.rb(WHITE, 0, 0.36, 0, 1.9, 0.2, 2.0, 0.1); b.rb(0xf07ba8, 0, 0.44, 0.35, 1.94, 0.16, 1.3, 0.1); for (const s of [-1, 1]) b.rb(WHITE, s * 0.48, 0.54, -0.7, 0.7, 0.14, 0.4, 0.1) }],
  fridge: ['ตู้เย็น', (b) => { b.rb(WHITE, 0, 0, 0, 0.8, 1.8, 0.7, 0.1); b.box(0xd9d4c8, 0, 1.1, 0.35, 0.78, 0.03, 0.02); for (const y of [0.8, 1.3]) b.box(STEEL, 0.28, y, 0.36, 0.05, 0.3, 0.04) }],
  stove: ['เตา', (b) => { b.rb(STEEL, 0, 0, 0, 0.9, 0.9, 0.7, 0.06); b.box(0x3a3d42, 0, 0.2, 0.35, 0.6, 0.4, 0.02); for (const s of [-1, 1]) b.box(0x3a3d42, s * 0.2, 0.9, 0, 0.3, 0.04, 0.3, POST) }],
  radio: ['วิทยุ', (b) => { b.rb(0xc9793f, 0, 0, 0, 0.6, 0.36, 0.24, 0.08); b.q(0x3a3d42, -0.12, 0.18, 0.12, 0.24, 0.24, 0.04, BALL_LOW); b.box(Y, 0.16, 0.2, 0.12, 0.18, 0.1, 0.02); b.beam(STEEL, 0.22, 0.36, 0, 0.36, 0.7, 0, 0.03) }],
  chest: ['หีบ', (b) => { b.rb(WOOD, 0, 0, 0, 1.0, 0.5, 0.6, 0.06); b.rb(0x8a5a36, 0, 0.5, 0, 1.02, 0.2, 0.62, 0.1); b.box(GOLD, 0, 0.4, 0.3, 0.14, 0.18, 0.04); for (const s of [-1, 1]) b.box(IRON, s * 0.4, 0, 0, 0.06, 0.71, 0.63) }],
  cupboard: ['ตู้เก็บของ', (b) => { b.rb(WOOD, 0, 0, 0, 1.2, 1.8, 0.6, 0.06); b.box(0x8a5a36, 0, 0.1, 0.3, 0.03, 1.6, 0.02); for (const s of [-1, 1]) b.q(GOLD, s * 0.08, 0.9, 0.32, 0.06, 0.06, 0.04, BALL_TINY) }],
  table: ['โต๊ะ', (b) => { b.rb(WOODL, 0, 0.67, 0, 1.3, 0.08, 0.9, 0.1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(WOOD, sx * 0.53, 0, sz * 0.33, 0.1, 0.67, 0.1) }],
  chair: ['เก้าอี้', (b) => { b.box(WOODL, 0, 0.4, 0, 0.46, 0.08, 0.46); b.box(WOODL, 0, 0.48, -0.2, 0.46, 0.5, 0.07); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(WOOD, sx * 0.18, 0, sz * 0.18, 0.07, 0.4, 0.07) }],
  bookshelf: ['ชั้นหนังสือ', (b) => { b.box(WOOD, 0, 0, 0, 1.2, 1.8, 0.4); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) b.box([R, 0x2f8fd8, 0x3fae6a, Y, 0x8e5bd0][(i + r) % 5], -0.45 + i * 0.18, 0.12 + r * 0.42, 0.06, 0.14, 0.32, 0.3) }],
  calendar: ['ปฏิทิน', (b) => { b.box(WHITE, 0, 1.2, 0, 0.5, 0.6, 0.03); b.box(R, 0, 1.68, 0.01, 0.5, 0.12, 0.03); for (let i = 0; i < 6; i++) b.box(0xc8c2b8, -0.14 + (i % 3) * 0.14, 1.32 + Math.floor(i / 3) * 0.16, 0.02, 0.08, 0.08, 0.01) }],
  fireplace: ['เตาผิง', (b) => { b.rb(0xc8623e, 0, 0, 0, 1.6, 1.3, 0.6, 0.08); b.box(0x2e2a2a, 0, 0, 0.26, 0.9, 0.8, 0.1); b.q(0xff8a2a, 0, 0.3, 0.3, 0.6, 0.5, 0.1, BLADE); b.q(Y, 0, 0.22, 0.34, 0.3, 0.3, 0.08, BLADE); b.box(0xe9dcc3, 0, 1.3, 0, 1.8, 0.1, 0.7) }],
  phone: ['โทรศัพท์', (b) => { b.rb(R, 0, 0, 0, 0.36, 0.14, 0.3, 0.06); b.rb(R, 0, 0.18, 0, 0.44, 0.08, 0.1, 0.04); b.q(WHITE, 0, 0.15, 0.06, 0.16, 0.02, 0.16, POST) }],
  incubator: ['ตู้ฟัก', (b) => { b.rb(WOODL, 0, 0, 0, 0.9, 0.5, 0.7, 0.06); b.rb(0xbfeee6, 0, 0.5, 0, 0.8, 0.44, 0.6, 0.2); b.q(0xf7e6cf, 0, 0.66, 0, 0.26, 0.34, 0.26, BALL_LOW); b.q(0xffe6a8, 0.3, 0.86, 0, 0.1, 0.1, 0.1, BALL_TINY) }],
  churn: ['เครื่องมายองเนส', (b) => { b.rb(WHITE, 0, 0, 0, 0.8, 0.9, 0.7, 0.08); b.box(0xfff3c4, 0, 0.9, 0, 0.5, 0.4, 0.5, POST); b.box(R, 0, 1.3, 0, 0.3, 0.08, 0.3, POST); b.q(Y, 0, 0.5, 0.36, 0.3, 0.3, 0.04, BALL_LOW) }],
  press: ['เครื่องชีส', (b) => { b.rb(WOODL, 0, 0, 0, 0.9, 0.6, 0.7, 0.06); b.box(0xffc93c, 0, 0.6, 0, 0.6, 0.24, 0.6, POST); b.box(IRON, 0, 0.84, 0, 0.7, 0.08, 0.7, POST); b.box(IRON, 0, 0.92, 0, 0.08, 0.5, 0.08); b.box(IRON, 0, 1.4, 0, 0.5, 0.06, 0.06) }],
  spinner: ['เครื่องปั่นไหม', (b) => { b.box(WOOD, 0, 0, 0, 1.0, 0.1, 0.5); b.q(WOODL, -0.2, 0.6, 0, 0.9, 0.08, 0.9, POST).rotation.x = Math.PI / 2; b.box(WOOD, -0.2, 0.1, 0.12, 0.08, 0.5, 0.08); b.q(0xf07ba8, 0.34, 0.3, 0, 0.26, 0.3, 0.26, BALL_LOW) }],
  counter: ['เคาน์เตอร์', (b) => { b.rb(WOOD, 0, 0, 0, 3.2, 0.85, 0.7, 0.2); b.rb(WOODL, 0, 0.85, 0, 3.4, 0.1, 0.9, 0.25) }],
  trough: ['รางอาหาร', (b) => { b.box(WOOD, 0, 0, 0, 2.0, 0.3, 0.6); b.box(0xe9c96a, 0, 0.3, 0, 1.8, 0.04, 0.46); for (const s of [-1, 1]) b.box(0x8a5a36, s * 0.9, 0, 0, 0.1, 0.44, 0.7) }],
  ladder: ['บันได', (b) => { for (const s of [-1, 1]) b.box(WOOD, s * 0.3, 0, 0, 0.08, 2.4, 0.08); for (let i = 0; i < 6; i++) b.box(WOODL, 0, 0.2 + i * 0.38, 0, 0.6, 0.06, 0.06) }],
  pit: ['จุดตก', (b) => { b.box(0x3a2a1a, 0, 0, 0, 1.2, 0.02, 1.2, POST); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; b.q(0x8f9499, Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62, 0.36, 0.2, 0.3, BALL_LOW) } }],
  flag: ['ธง', props.flagPole],
  lantern: ['โคมดาว', (b) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.q(0xffe14d, Math.sin(a) * 0.2, 1.6 + Math.cos(a) * 0.2, 0, 0.2, 0.4, 0.14, BLADE).rotation.z = -a } b.q(0xfff3a8, 0, 1.6, 0, 0.3, 0.3, 0.18, BALL_LOW); b.box(WOOD, 0, 0, 0, 0.06, 1.3, 0.06) }],
  banner: ['ธงราว', (b) => { for (const s of [-1, 1]) b.box(WOOD, s * 1.5, 0, 0, 0.08, 2.2, 0.08); b.box(0x4a4f57, 0, 2.1, 0, 3.0, 0.03, 0.03); [R, Y, 0x2f8fd8, 0x3fae6a, 0xf46aa8, O].forEach((c, i) => b.q(c, -1.25 + i * 0.5, 1.88, 0, 0.3, 0.4, 0.03, BLADE).rotation.x = Math.PI) }],
  drum: ['กลอง', (b) => { b.box(R, 0, 0.2, 0, 0.9, 0.7, 0.9, POST); b.box(0xf7ecd0, 0, 0.9, 0, 0.66, 0.04, 0.66, POST); for (const s of [-1, 1]) b.box(WOOD, s * 0.3, 0, 0, 0.08, 0.3, 0.6) }],
  trophy: ['ถ้วยรางวัล', (b) => { b.box(WOOD, 0, 0, 0, 0.3, 0.1, 0.3); b.box(GOLD, 0, 0.1, 0, 0.08, 0.16, 0.08); b.box(GOLD, 0, 0.26, 0, 0.3, 0.3, 0.3, POST).rotation.x = Math.PI; for (const s of [-1, 1]) b.q(GOLD, s * 0.18, 0.42, 0, 0.1, 0.16, 0.04, BALL_LOW) }],
  buoy: ['ทุ่น', (b) => { b.q(R, 0, 0.3, 0, 0.6, 0.6, 0.6, BALL_MID); b.box(WHITE, 0, 0.25, 0, 0.61, 0.1, 0.61, POST); b.box(IRON, 0, 0.6, 0, 0.05, 0.5, 0.05); b.q(Y, 0, 1.1, 0, 0.12, 0.12, 0.12, BALL_TINY) }],
}

// ---------- ตัวสร้างโมดูล ----------
const material = new THREE.MeshLambertMaterial({ vertexColors: true })

function moduleOf(category: string, table: Table) {
  return {
    names: Object.fromEntries(Object.entries(table).map(([id, [name]]) => [id, name])) as Record<string, string>,
    make(id: string, options: Record<string, string | number | boolean> = {}): THREE.Group {
      const row = table[id]
      if (!row) throw new RangeError(`${category}/${id}`)
      const temp = new THREE.Group()
      row[1](new Builder(temp))
      // ระดับคุณภาพ good/excellent/gold: ติดดาวทองเล็กเหนือของ (ใช้กับ products)
      const stars = { good: 1, excellent: 2, gold: 3 }[String(options.quality ?? options.grade ?? '')] ?? 0
      const b = new Builder(temp)
      for (let i = 0; i < stars; i++) b.q(GOLD, (i - (stars - 1) / 2) * 0.12, 0.62, 0, 0.1, 0.1, 0.05, BLADE)
      const mesh = new THREE.Mesh(mergeTree(temp), material)
      mesh.castShadow = true
      const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position as THREE.BufferAttribute)
      const root = new THREE.Group()
      root.name = `${category}/${id}`
      root.add(mesh)
      root.userData = { id, options, size: { width: box.max.x - box.min.x, depth: box.max.z - box.min.z, height: box.max.y }, anchors: {} }
      return root
    },
    dispose(root: THREE.Object3D): void {
      root.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
      root.removeFromParent()
    },
  }
}

export const forage = moduleOf('forage', FORAGE)
export const ore = moduleOf('ore', ORE)
export const products = moduleOf('products', PRODUCTS)
export const cookware = moduleOf('cookware', COOKWARE)
export const food = moduleOf('food', FOOD)
export const supplies = moduleOf('supplies', SUPPLIES)
export const furniture = moduleOf('furniture', FURNITURE)
export const gearExtra = moduleOf('gear', GEAR)

/** ตัวสร้างชิ้นเฟอร์นิเจอร์/ของจัดงาน ให้ไฟล์อื่นประกอบฉากใหญ่ได้ (เช่น ชุดตกแต่งเทศกาล) */
export const furnitureParts: Record<string, (b: Builder) => void> = Object.fromEntries(Object.entries(FURNITURE).map(([id, row]) => [id, row[1]]))
