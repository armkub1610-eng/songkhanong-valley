// ชุดตกแต่งเทศกาล 20 งาน (หมวด festivals) และชั้นเหมือง 2 แห่ง (หมวด mines) ของ docs/ASSETS.md ระดับ "ดีพอใช้"
//  - festivals/<id>: ของจัดงานวางบนลานขนาดราว 16×10 ม. จุดกำเนิดกลางลาน หันหน้าไป +z · 1 draw call · userData.solids = กล่องชน
//  - mines/<id>: ชั้นเหมือง 14×12 ม. option level 1–30 (ยิ่งลึกแร่ยิ่งดี สีหินเข้มขึ้น) และ seed (ผังหินไม่ซ้ำ) · anchors.ladder / anchors.pit
// ประกอบจากชิ้นใน things.ts (ธงราว โคมดาว กลอง โต๊ะ ฯลฯ) — ไม่มีตัวหนังสือบนป้าย
import * as THREE from 'three'
import { Builder, mergeTree } from '../build'
import { BALL_LOW, BALL_TINY, BLADE, POST } from '../kit'
import { furnitureParts as F } from './things'

type Fn = (b: Builder) => void
type Put = (x: number, z: number, rot: number, build: Fn, half?: [number, number]) => void
interface Solid { at: [number, number]; half: [number, number]; rot: number }

const RED = 0xe5483b
const YELLOW = 0xffd43b
const BLUE = 0x2f8fd8
const PINK = 0xf46aa8
const WHITE = 0xf7f3ea
const WOOD = 0xb5743c
const WOODL = 0xd9a25a
const GREEN = 0x5cb536

// ---------- ชิ้นร่วมของงานเทศกาล ----------
const stage = (color: number): Fn => (b) => { b.box(WOOD, 0, 0, 0, 5, 0.5, 2.6); b.box(color, 0, 0.5, 0, 5, 0.04, 2.6); for (const s of [-1, 1]) b.box(WOOD, s * 2.4, 0.5, -1.2, 0.12, 2.6, 0.12); b.box(color, 0, 2.9, -1.2, 5, 0.5, 0.08) }
const stall = (roof: number, goods: number[]): Fn => (b) => {
  b.box(WOODL, 0, 0, 0, 2.2, 0.85, 1.0)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(WOOD, sx * 1.05, 0, sz * 0.5, 0.08, 2.2, 0.08)
  b.roof(roof, 0, 2.2, 0, 2.6, 0.6, 1.5, 2.6, 0)
  goods.forEach((c, i) => b.q(c, -0.75 + i * 0.5, 0.98, 0, 0.34, 0.26, 0.34, BALL_LOW))
}
const longTable = (cloth: number, tops: number[]): Fn => (b) => {
  b.box(cloth, 0, 0, 0, 3.6, 0.78, 1.0)
  b.box(WHITE, 0, 0.78, 0, 3.7, 0.03, 1.1)
  tops.forEach((c, i) => { b.box(WHITE, -1.4 + i * 0.7, 0.81, 0, 0.44, 0.04, 0.44, POST); b.q(c, -1.4 + i * 0.7, 0.92, 0, 0.3, 0.18, 0.3, BALL_LOW) })
}
const pen = (color: number): Fn => (b) => { for (const s of [-1, 1]) { b.box(color, 0, 0.3, s * 1.5, 3.4, 0.1, 0.08); b.box(color, 0, 0.7, s * 1.5, 3.4, 0.1, 0.08); b.box(color, s * 1.7, 0.3, 0, 0.08, 0.1, 3.0); b.box(color, s * 1.7, 0.7, 0, 0.08, 0.1, 3.0) } for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(WOOD, sx * 1.7, 0, sz * 1.5, 0.14, 1.0, 0.14); b.box(0xf2c84b, 0, 0, 0, 3.2, 0.04, 2.8) }
const podium: Fn = (b) => { b.box(0xb9c0c7, -0.9, 0, 0, 0.9, 0.5, 0.9); b.box(YELLOW, 0, 0, 0, 0.9, 0.8, 0.9); b.box(0xc98a4c, 0.9, 0, 0, 0.9, 0.35, 0.9); b.q(YELLOW, 0, 1.0, 0, 0.3, 0.36, 0.3, BLADE) }
const bigPot: Fn = (b) => { b.box(0x3a3d42, 0, 0.3, 0, 1.8, 0.9, 1.8, POST).rotation.x = Math.PI; b.box(0xe9793a, 0, 1.12, 0, 1.6, 0.05, 1.6, POST); for (let i = 0; i < 5; i++) b.q([GREEN, WHITE, YELLOW, RED, 0xc9793f][i], Math.cos(i * 1.26) * 0.45, 1.2, Math.sin(i * 1.26) * 0.45, 0.3, 0.2, 0.3, BALL_LOW); for (let i = 0; i < 4; i++) b.q(0x8f9499, Math.cos(i * 1.57) * 0.9, 0.15, Math.sin(i * 1.57) * 0.9, 0.5, 0.3, 0.5, BALL_LOW) }
const bell: Fn = (b) => { for (const s of [-1, 1]) b.box(WOOD, s * 0.9, 0, 0, 0.2, 2.6, 0.2); b.box(RED, 0, 2.6, 0, 2.4, 0.2, 0.4); b.q(0xf6c431, 0, 1.7, 0, 1.0, 1.2, 1.0, BALL_LOW); b.box(0xf6c431, 0, 1.1, 0, 1.1, 0.12, 1.1, POST) }
const moonArch: Fn = (b) => { b.q(0xfff3b0, 0, 3.2, 0, 2.2, 2.2, 0.3, BALL_LOW); for (const s of [-1, 1]) b.box(WOOD, s * 1.6, 0, 0, 0.14, 3.0, 0.14); b.box(WOOD, 0, 2.0, 0, 3.4, 0.12, 0.12) }
const flowerArch = (colors: number[]): Fn => (b) => { for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; b.q(colors[i % colors.length], Math.cos(a) * 1.8, Math.sin(a) * 2.6 + 0.2, 0, 0.7, 0.7, 0.6, BALL_LOW) } }
const mudPit: Fn = (b) => { b.box(0x8a6a4a, 0, 0, 0, 7, 0.05, 5, POST); b.box(0x6b4a2c, 0, 0.05, 0, 5.6, 0.03, 3.8, POST); for (let i = 0; i < 6; i++) b.q(0x6b4a2c, Math.cos(i * 1.05) * 2.2, 0.18, Math.sin(i * 1.05) * 1.4, 0.4, 0.34, 0.4, BALL_LOW) }
const raceBoat = (color: number): Fn => (b) => { b.q(color, 0, 0.3, 0, 0.9, 0.5, 5.0, BALL_LOW); b.box(WOODL, 0, 0.45, 0, 0.6, 0.05, 3.6); b.q(YELLOW, 0, 0.75, 2.3, 0.3, 0.6, 0.3, BLADE) }
const launcher: Fn = (b) => { b.box(WOOD, 0, 0, 0, 1.6, 0.3, 0.8); for (let i = 0; i < 3; i++) { b.box([RED, BLUE, YELLOW][i], -0.5 + i * 0.5, 0.3, 0, 0.24, 0.9, 0.24, POST); b.q(0xfff3a8, -0.5 + i * 0.5, 1.3, 0, 0.16, 0.3, 0.16, BLADE) } }
const cushions = (color: number): Fn => (b) => { for (let i = 0; i < 4; i++) b.rb(i % 2 ? color : WHITE, -1.2 + i * 0.8, 0, 0, 0.6, 0.14, 0.6, 0.06); b.box(WOODL, 0, 0, -0.9, 1.4, 0.3, 0.7); b.q(0x8fd0c0, 0, 0.42, -0.9, 0.3, 0.24, 0.3, BALL_LOW) }
const giftPile: Fn = (b) => { [[0, 0, PINK, 0.7], [0.7, 0.2, BLUE, 0.5], [-0.6, 0.3, YELLOW, 0.5], [0.1, 0.7, GREEN, 0.4]].forEach(([x, z, c, s]) => { b.rb(c, x, 0, z, s, s * 0.8, s, 0.05); b.box(WHITE, x, 0, z, s * 0.16, s * 0.82, s * 1.02) }) }

interface Festival { name: string; build(put: Put): void }

/** ของร่วมทุกงาน: ธงราว 2 แถว + โคมดาว 2 ต้น */
function common(put: Put, lanterns = true) {
  put(-4.5, -4.2, 0, F.banner)
  put(4.5, -4.2, 0, F.banner)
  if (lanterns) for (const s of [-1, 1]) put(s * 7.4, 3.6, 0, F.lantern, [0.15, 0.15])
}
const fest = (name: string, build: (put: Put) => void, lanterns = true): Festival => ({ name, build: (put) => { common(put, lanterns); build(put) } })
const stalls = (put: Put, roofs: number[], goods: number[]) => roofs.forEach((c, i) => put(-6 + i * (12 / Math.max(1, roofs.length - 1)), 3.4, 180, stall(c, goods), [1.1, 0.5]))

const FESTIVALS: Record<string, Festival> = {
  newyear: fest('เช้าปีใหม่ริมคลอง', (put) => { put(0, -2.6, 0, stage(RED), [2.5, 1.3]); put(0, -2.4, 0, (b) => { F.drum(b) }); stalls(put, [RED, YELLOW], [WHITE, 0xf2a82a, RED]); put(-5, 0, 0, longTable(RED, [WHITE, YELLOW, 0xf2a82a, WHITE, RED]), [1.8, 0.5]) }),
  tea: fest('งานน้ำชาใต้ใบบัว', (put) => { for (const x of [-4, 0, 4]) put(x, -1, 0, cushions(0x8fd04a), [0.7, 0.35]); put(0, -3.4, 0, flowerArch([PINK, 0x8fd04a, WHITE])); stalls(put, [0x8fd04a, PINK], [0x8fd0c0, WHITE, PINK]) }),
  flowers: fest('เทศกาลดอกไม้', (put) => { put(0, -3, 0, flowerArch([PINK, YELLOW, 0xb48cf0, WHITE, RED])); for (const x of [-5.4, -1.8, 1.8, 5.4]) put(x, 0.4, 0, stall([PINK, YELLOW, 0xb48cf0, RED][Math.round((x + 5.4) / 3.6)], [PINK, YELLOW, 0xb48cf0, WHITE]), [1.1, 0.5]) }),
  sweets: fest('วันขนมแทนใจ', (put) => { put(0, -2.4, 0, longTable(PINK, [0xf7ecd0, PINK, 0xc9793f, WHITE, RED]), [1.8, 0.5]); put(-5, 0.6, 0, giftPile, [0.8, 0.6]); put(5, 0.6, 0, giftPile, [0.8, 0.6]); stalls(put, [PINK, WHITE], [PINK, 0xc9793f, WHITE]) }),
  rowing: fest('แข่งเรือพายชิงธง (ต้นปี)', (put) => { put(-3, -1.5, 90, raceBoat(RED), [2.5, 0.45]); put(-3, 0.3, 90, raceBoat(BLUE), [2.5, 0.45]); put(4.5, -1, 0, podium, [1.4, 0.45]); put(6.8, -2.6, 0, F.flag, [0.15, 0.15]); stalls(put, [BLUE, YELLOW], [WHITE, 0xf2a82a, GREEN]) }),
  feast: fest('ประชันสำรับ', (put) => { for (const [x, c] of [[-5, RED], [0, YELLOW], [5, BLUE]] as const) put(x, -1.6, 0, longTable(c, [0xf2a82a, GREEN, RED, WHITE, 0xc9793f]), [1.8, 0.5]); put(0, 1.4, 0, podium, [1.4, 0.45]) }),
  opening: fest('วันเปิดคลอง', (put) => { put(0, -2.6, 0, stage(BLUE), [2.5, 1.3]); for (const s of [-1, 1]) put(s * 4.2, -2.4, 0, F.flag, [0.15, 0.15]); put(0, 0.8, 0, (b) => { b.box(RED, 0, 1.0, 0, 6, 0.12, 0.04); for (const s of [-1, 1]) b.box(WOOD, s * 3, 0, 0, 0.12, 1.2, 0.12) }); stalls(put, [BLUE, WHITE], [WHITE, BLUE, YELLOW]) }),
  hen: fest('ประกวดไก่งาม', (put) => { put(-3.4, -1, 0, pen(WHITE), [1.7, 1.5]); put(3.6, -1.6, 0, podium, [1.4, 0.45]); put(3.6, 0.6, 0, longTable(YELLOW, [0xf7e6cf, 0xf7e6cf, YELLOW, 0xf7e6cf, 0xf7e6cf]), [1.8, 0.5]) }),
  mud: fest('ศึกปาโคลน', (put) => { put(0, -0.6, 0, mudPit); for (const s of [-1, 1]) { put(s * 5.4, -0.6, 0, (b) => { b.box(s > 0 ? RED : BLUE, 0, 0, 0, 0.3, 1.2, 3.4); b.box(WOOD, 0, 0, 1.8, 0.2, 1.4, 0.2); b.box(WOOD, 0, 0, -1.8, 0.2, 1.4, 0.2) }, [0.2, 1.8]); put(s * 6.6, 1.2, 0, F.flag, [0.15, 0.15]) } }),
  cow: fest('ประกวดโคนม', (put) => { put(-3.4, -1, 0, pen(WOODL), [1.7, 1.5]); put(3.6, -1.6, 0, podium, [1.4, 0.45]); put(3.6, 0.6, 0, longTable(BLUE, [WHITE, WHITE, 0xffc93c, WHITE, WHITE]), [1.8, 0.5]) }),
  fireworks: fest('คืนดอกไม้ไฟ', (put) => { for (const x of [-4, 0, 4]) put(x, -3, 0, launcher, [0.8, 0.4]); for (const x of [-5, 0, 5]) put(x, 0.6, 0, cushions(RED), [0.7, 0.35]); stalls(put, [RED, 0xb48cf0], [YELLOW, RED, 0x6ad8ff]) }),
  bells: fest('คืนเสียงระฆัง', (put) => { put(0, -2.4, 0, bell, [1.0, 0.3]); for (const x of [-6, -3, 3, 6]) put(x, -1, 0, F.lantern, [0.15, 0.15]); put(0, 1.2, 0, cushions(YELLOW), [0.7, 0.35]) }),
  harvest: fest('งานเก็บเกี่ยว แกงหม้อรวม', (put) => { put(0, -1.4, 0, bigPot, [1.0, 1.0]); for (const s of [-1, 1]) { put(s * 4.6, -2.2, 0, longTable(0xe0902e, [0xf2852a, GREEN, 0xf7c93c, RED, 0x7221af]), [1.8, 0.5]); put(s * 6.4, 0.8, 0, (b) => { for (let i = 0; i < 3; i++) b.q(0xf2852a, (i - 1) * 0.5, 0.3, 0, 0.6, 0.5, 0.6, BALL_LOW); b.rb(0xf2c84b, 0, 0, -0.7, 1.6, 0.6, 0.7, 0.08) }, [0.8, 0.7]) } }),
  moon: fest('คืนชมจันทร์', (put) => { put(0, -3, 0, moonArch, [1.7, 0.2]); for (const x of [-4.4, 0, 4.4]) put(x, 0, 0, cushions(0x4f6ad8), [0.7, 0.35]); put(0, -1.4, 0, longTable(0x3a4fb8, [WHITE, WHITE, 0xfff3b0, WHITE, WHITE]), [1.8, 0.5]) }),
  regatta: fest('แข่งเรือพายชิงธง (ปลายปี)', (put) => { put(-3, -2.2, 90, raceBoat(YELLOW), [2.5, 0.45]); put(-3, -0.6, 90, raceBoat(GREEN), [2.5, 0.45]); put(-3, 1.0, 90, raceBoat(RED), [2.5, 0.45]); put(4.5, -1, 0, podium, [1.4, 0.45]); put(6.8, -2.6, 0, F.flag, [0.15, 0.15]) }),
  sheep: fest('ประกวดแกะขนฟู', (put) => { put(-3.4, -1, 0, pen(PINK), [1.7, 1.5]); put(3.6, -1.6, 0, podium, [1.4, 0.45]); put(3.6, 0.6, 0, longTable(PINK, [WHITE, PINK, WHITE, PINK, WHITE]), [1.8, 0.5]) }),
  dog: fest('วันหมาสวน', (put) => { for (const x of [-5, -2.5, 0]) put(x, -1.4, 0, (b) => { for (const s of [-1, 1]) b.box(s > 0 ? RED : WHITE, 0, 0, s * 0.8, 0.1, 0.9, 0.1); b.box(BLUE, 0, 0.5, 0, 0.08, 0.08, 1.6) }, [0.1, 0.9]); put(3, -1.4, 0, (b) => { for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; b.q(i % 2 ? RED : YELLOW, Math.cos(a) * 0.9, Math.sin(a) * 0.9 + 0.3, 0, 0.3, 0.3, 0.3, BALL_LOW) } }, [1.0, 0.2]); put(6, 0.4, 0, podium, [1.4, 0.45]); put(-6.4, 1.6, 0, (b) => { F.table(b); b.q(RED, 0, 0.95, 0, 0.4, 0.4, 0.4, BALL_LOW); b.box(0x4fc3e8, 0.4, 0.75, 0.2, 0.44, 0.06, 0.44, POST) }, [0.65, 0.45]) }),
  thanks: fest('วันขอบคุณ', (put) => { put(0, -2.2, 0, longTable(0xe0902e, [PINK, YELLOW, WHITE, PINK, YELLOW]), [1.8, 0.5]); for (const s of [-1, 1]) put(s * 4.6, -1.6, 0, giftPile, [0.8, 0.6]); put(0, -3.6, 0, flowerArch([0xe0902e, YELLOW, WHITE])) }),
  stars: fest('คืนโคมดาว', (put) => { for (let i = 0; i < 9; i++) put(-6.4 + i * 1.6, -2.4 + (i % 2) * 1.6, 0, F.lantern, [0.15, 0.15]); put(0, 1.6, 0, cushions(0x4f6ad8), [0.7, 0.35]); stalls(put, [0x3a4fb8, YELLOW], [YELLOW, WHITE, 0xfff3a8]) }, false),
  farewell: fest('ส่งท้ายปี', (put) => { put(0, -2.6, 0, stage(0xb48cf0), [2.5, 1.3]); put(0, -2.4, 0, bell); for (const x of [-5.6, 5.6]) put(x, -2.8, 0, launcher, [0.8, 0.4]); put(-5, 0.6, 0, longTable(0xb48cf0, [WHITE, YELLOW, RED, WHITE, YELLOW]), [1.8, 0.5]); put(5, 0.6, 0, giftPile, [0.8, 0.6]) }),
}

// ---------- เหมือง ----------
const MINES: Record<string, { name: string; floor: number; rock: number; wet: boolean }> = {
  yard: { name: 'เหมืองท้ายอู่', floor: 0x8a7a6a, rock: 0x7a7f86, wet: false },
  tide: { name: 'เหมืองน้ำลด', floor: 0x6f8088, rock: 0x5a7482, wet: true },
}
const ORES = [0x5a4a3a, 0xd9793f, 0xe9eef2, 0xf6c431, 0x7fd8f0]
const rand = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }

function buildMine(id: string, put: Put, level: number, seed: number): { ladder: [number, number, number]; pit: [number, number, number] } {
  const m = MINES[id]
  const depth = Math.min(1, (level - 1) / 29)
  const shade = (c: number) => new THREE.Color(c).multiplyScalar(1 - depth * 0.35).getHex()
  put(0, 0, 0, (b) => {
    b.box(shade(m.floor), 0, -0.2, 0, 14, 0.2, 12)
    // ผนังหินรอบชั้น (เว้นด้านหน้าให้กล้องมองเข้า)
    for (let i = 0; i < 10; i++) b.q(shade(m.rock), -6.6 + i * 1.47, 1.1, -6.2, 2.2, 2.6 + (i % 3) * 0.5, 1.6, BALL_LOW)
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) b.q(shade(m.rock), s * 7.2, 1.0, -5.4 + i * 1.5, 1.6, 2.4 + ((i + (s > 0 ? 1 : 0)) % 3) * 0.4, 2.0, BALL_LOW)
    if (m.wet) for (let i = 0; i < 4; i++) b.box(0x4fb8c8, -4 + rand(seed + i) * 8, 0.005, -3 + rand(seed + i + 9) * 7, 1.6 + rand(i) * 1.4, 0.02, 1.2 + rand(i + 3), POST)
    for (const s of [-1, 1]) { b.box(0xb5743c, s * 2.4, 0, -5.2, 0.3, 2.6, 0.3); b.q(0xffe6a8, s * 2.4, 2.2, -4.9, 0.3, 0.4, 0.3, BALL_LOW) }
  })
  // ช่องตาราง 6×5: บันไดขึ้น 1 ช่อง จุดลง 1 ช่อง ที่เหลือสุ่มเป็นหิน/แร่/ว่าง
  const cells: [number, number][] = []
  for (let gx = 0; gx < 6; gx++) for (let gz = 0; gz < 5; gz++) cells.push([-5 + gx * 2, -3.6 + gz * 1.8])
  const order = cells.map((_, i) => i).sort((a, b) => rand(seed * 7 + a) - rand(seed * 7 + b))
  const ladderAt = cells[order[0]]
  const pitAt = cells[order[1]]
  put(ladderAt[0], ladderAt[1], 0, (b) => { F.ladder(b); b.box(0x3a2a1a, 0, 0.01, 0.4, 1.0, 0.02, 1.0, POST) }, [0.35, 0.2])
  put(pitAt[0], pitAt[1], 0, F.pit)
  const best = Math.min(ORES.length - 1, Math.floor(depth * 4.99))
  order.slice(2, 2 + 12 + Math.floor(depth * 6)).forEach((ci, n) => {
    const [x, z] = cells[ci]
    const kind = rand(seed * 13 + ci)
    const ore = kind > 0.55 ? ORES[Math.max(0, best - Math.floor(rand(ci + seed) * 2))] : undefined
    put(x + (rand(ci) - 0.5) * 0.5, z + (rand(ci + 5) - 0.5) * 0.4, rand(ci + 2) * 360, (b) => {
      b.q(shade(m.rock + 0x101010), 0, 0.4, 0, 1.2, 0.9 + (n % 3) * 0.2, 1.0, BALL_LOW)
      if (ore !== undefined) for (let i = 0; i < 4; i++) b.q(ore, Math.cos(i * 1.7) * 0.34, 0.5 + (i % 2) * 0.22, Math.sin(i * 1.7) * 0.3, 0.24, 0.24, 0.24, BALL_TINY)
    }, [0.55, 0.45])
  })
  return { ladder: [ladderAt[0], 0, ladderAt[1] + 0.8], pit: [pitAt[0], 0, pitAt[1]] }
}

// ---------- โมดูล ----------
const material = new THREE.MeshLambertMaterial({ vertexColors: true })

function finish(category: string, id: string, temp: THREE.Group, solids: Solid[], size: [number, number, number], extra: Record<string, unknown>): THREE.Group {
  const mesh = new THREE.Mesh(mergeTree(temp), material)
  mesh.castShadow = mesh.receiveShadow = true
  const root = new THREE.Group()
  root.name = `${category}/${id}`
  root.add(mesh)
  root.userData = { id, size: { width: size[0], depth: size[1], height: size[2] }, solids, anchors: {}, ...extra }
  return root
}
function putter(temp: THREE.Group, solids: Solid[]): Put {
  return (x, z, rot, build, half) => {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.rotation.y = (rot * Math.PI) / 180
    temp.add(g)
    build(new Builder(g))
    if (half) solids.push({ at: [x, z], half, rot })
  }
}
const dispose = (root: THREE.Object3D): void => {
  root.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
  root.removeFromParent()
}

export const festivals = {
  names: Object.fromEntries(Object.entries(FESTIVALS).map(([id, f]) => [id, f.name])) as Record<string, string>,
  make(id: string, options: Record<string, string | number | boolean> = {}): THREE.Group {
    const f = FESTIVALS[id]
    if (!f) throw new RangeError(`festivals/${id}`)
    const temp = new THREE.Group()
    const solids: Solid[] = []
    f.build(putter(temp, solids))
    return finish('festivals', id, temp, solids, [16, 10, 3.5], { options })
  },
  dispose,
}

export const mines = {
  names: Object.fromEntries(Object.entries(MINES).map(([id, m]) => [id, m.name])) as Record<string, string>,
  options: (_id: string): Record<string, unknown[]> => ({ level: [1, 10, 20, 30], seed: [0, 1, 2] }),
  make(id: string, options: Record<string, string | number | boolean> = {}): THREE.Group {
    if (!MINES[id]) throw new RangeError(`mines/${id}`)
    const level = Math.min(30, Math.max(1, Number(options.level ?? 1)))
    const seed = Number(options.seed ?? level)
    const temp = new THREE.Group()
    const solids: Solid[] = []
    const anchors = buildMine(id, putter(temp, solids), level, seed)
    const root = finish('mines', id, temp, solids, [14, 12, 3], { options: { level, seed } })
    root.userData.anchors = anchors
    return root
  },
  dispose,
}
