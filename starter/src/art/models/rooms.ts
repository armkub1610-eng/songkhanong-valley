// ภายในอาคาร (หมวด rooms ของ docs/ASSETS.md) ตามภาพแบบ art2d/inbox/E-building-*-interior.png — ระดับ "ดีพอใช้" ทรงมน สีตามภาพ
// ห้องมาตรฐานของเกม 10×8 ม. (world/town.ts INTERIOR): กลางห้องที่ (0,0) ผนังหลัง z=−4 ผนังซ้ายขวา x=±5 ด้านหน้าเปิดให้กล้องมอง
// เคาน์เตอร์อยู่ที่ (0,−1.6) ประตูออกที่ (0,3.2) ทางเดินกลางห้องเว้นว่างเสมอ — ทั้งห้องรวมเป็น mesh เดียว (1 draw call)
// userData.solids = กล่องชนของเฟอร์นิเจอร์ [{ at:[x,z], half:[x,z], rot }] ให้ฝั่งระบบเกมใส่ collider
import * as THREE from 'three'
import { Builder, mergeTree } from '../build'
import { BALL_LOW, BALL_MID, BALL_TINY, BLADE, POST } from '../kit'
import { plankTexture } from '../paint'
import { C, pot } from './buildings'

const W = 10
const D = 8
const H = 2.6

type Put = (x: number, z: number, rot: number, build: (b: Builder) => void, half?: [number, number]) => void

// ---------- เฟอร์นิเจอร์ร่วม (จุดกำเนิดกลางฐาน หน้าหัน +Z) ----------

function shell(b: Builder, floor: number, wall: number, band: number, trim: number = C.white): void {
  b.box(floor, 0, -0.4, 0, W + 0.5, 0.4, D + 0.5)
  b.box(wall, 0, 0, -D / 2 - 0.125, W + 0.5, H, 0.25)
  for (const s of [-1, 1]) b.box(wall, s * (W / 2 + 0.125), 0, 0, 0.25, H, D)
  b.box(band, 0, 1.5, -D / 2 + 0.02, W, 0.5, 0.04)
  for (const s of [-1, 1]) b.box(band, s * (W / 2 - 0.02), 1.5, 0, 0.04, 0.5, D)
  b.box(trim, 0, H, -D / 2 - 0.125, W + 0.6, 0.14, 0.34)
  for (const s of [-1, 1]) b.box(trim, s * (W / 2 + 0.125), H, 0, 0.34, 0.14, D)
  b.box(0x4f7a52, 0, 0, 3.2, 1.6, 0.03, 1) // พรมหน้าประตู
}

/** ผนังบ้านผู้เล่นสำหรับกล้องแนวทแยง: ผนังหลังและซ้ายสูง ไม่มีผนังขวา (กล้องมองผ่าน) มีเสาและคานไม้ */
const HOME_H = 3.7
function homeShell(b: Builder, floor: number, wall: number): void {
  const wood = 0x8a5f3c
  b.box(floor, 0, -0.4, 0, W + 0.5, 0.4, D + 0.5)
  b.box(wall, 0, 0, -D / 2 - 0.125, W + 0.5, HOME_H, 0.25)
  b.box(wall, -W / 2 - 0.125, 0, 0, 0.25, HOME_H, D + 0.5)
  b.box(wood, 0, 1.25, -D / 2 + 0.04, W, 0.12, 0.08)
  b.box(wood, -W / 2 + 0.04, 1.25, 0, 0.08, 0.12, D)
  for (const x of [-W / 2 + 0.1, -1.75, 1.75, W / 2 - 0.1]) b.box(wood, x, 0, -D / 2 + 0.06, 0.2, HOME_H, 0.14)
  for (const z of [-0.9, 2.0, D / 2 - 0.1]) b.box(wood, -W / 2 + 0.06, 0, z, 0.14, HOME_H, 0.2)
  b.box(wood, 0, HOME_H, -D / 2 - 0.1, W + 0.6, 0.2, 0.36)
  b.box(wood, -W / 2 - 0.1, HOME_H, 0, 0.36, 0.2, D + 0.6)
  b.box(0x7c8a58, 0, 0, 3.2, 1.6, 0.03, 1) // พรมหน้าประตู
}

/** หน้าต่างบานสูงมีม่านสองข้าง */
function curtainWindow(b: Builder, w = 2): void {
  b.box(0x8a5f3c, 0, 1.55, 0, w + 0.2, 1.5, 0.08)
  b.box(0xb8d0c4, 0, 1.65, 0.03, w, 1.3, 0.08)
  b.box(0x9ab070, 0, 1.65, 0.04, w, 0.5, 0.08)
  b.box(0x8a5f3c, 0, 1.65, 0.06, 0.08, 1.3, 0.08)
  b.box(0x8a5f3c, 0, 2.3, 0.06, w, 0.07, 0.08)
  for (const s of [-1, 1]) b.rb(0x6fa09a, s * (w / 2 + 0.12), 1.4, 0.1, 0.42, 1.75, 0.14, 0.06)
  b.box(0xc49a5c, 0, 3.12, 0.1, w + 0.9, 0.08, 0.1)
}
/** ผ้าทอแขวนผนัง */
function hanging(b: Builder): void {
  b.box(0xc49a5c, 0, 2.95, 0, 1.5, 0.08, 0.1)
  b.box(0xb0584a, 0, 1.85, 0, 1.3, 1.1, 0.05)
  for (let i = 0; i < 3; i++) b.box(0xe0bc6c, 0, 2.0 + i * 0.34, 0.02, 1.3, 0.12, 0.05)
}
function picture(b: Builder, color: number): void {
  b.box(0x8a5f3c, 0, 1.9, 0, 0.8, 0.95, 0.06)
  b.box(0xefe4cc, 0, 1.97, 0.02, 0.66, 0.8, 0.06)
  b.box(color, 0, 2.2, 0.04, 0.4, 0.4, 0.06)
}
function fridge(b: Builder): void {
  b.box(0xd8d2c2, 0, 0, 0, 0.85, 1.9, 0.7)
  b.box(0x8f8a80, 0, 1.2, 0.35, 0.85, 0.05, 0.03)
  for (const y of [0.75, 1.4]) b.box(0x8f8a80, -0.3, y, 0.37, 0.06, 0.3, 0.05)
}
function vase(b: Builder, y: number, color: number): void {
  b.box(0xefe4cc, 0, y, 0, 0.2, 0.26, 0.2)
  for (const [x, z] of [[-0.12, 0], [0.12, 0.04], [0, -0.1], [0, 0.12]]) b.q(color, x, y + 0.42, z, 0.24, 0.22, 0.24, BALL_LOW)
}
function bigPlant(b: Builder): void {
  b.box(0xa8683e, 0, 0, 0, 0.55, 0.5, 0.55, POST).rotation.x = Math.PI
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const leaf = b.q(i % 2 ? 0x8fa84a : 0x6b8638, Math.cos(a) * 0.32, 0.95 + (i % 3) * 0.14, Math.sin(a) * 0.32, 0.26, 0.95, 0.14, BLADE)
    leaf.rotation.set(Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75)
  }
}

/** บ้านผู้เล่นทุกระดับ: เตียง ครัว โต๊ะกินข้าว มุมนั่งเล่น — จุดกดใช้ (เตียง เตา ตู้ ประตู) อยู่ที่เดิม */
function furnishHome(put: Put, cover: number, options: { kitchen: boolean; double?: boolean }): void {
  const back = -3.92
  // มุมนอน
  put(-3.7, -2.7, 0, (b) => { rug(b, 2.6, 3, 0xc9a96e); bed(b, cover) }, [0.9, 1.1])
  if (options.double) put(-2.0, -2.7, 0, (b) => bed(b, cover), [0.9, 1.1])
  put(-3.7, back, 0, hanging)
  if (!options.double) put(-2.35, -3.5, 0, (b) => { table(b, 0.65, 0.55, C.wood, 0.6); b.box(0xefd9a0, 0, 0.72, 0, 0.34, 0.36, 0.34, POST); b.box(0x8a5f3c, 0, 0.6, 0, 0.14, 0.12, 0.14) }, [0.3, 0.25])
  // ผนังหลัง: ตู้ลิ้นชักใต้หน้าต่าง
  put(0, back, 0, (b) => curtainWindow(b, 2.1))
  put(0, -3.55, 0, (b) => { cabinet(b, 2.0, 0xa8743f, 0xc49a5c, 0.85); vase(b, 0.92, 0xd59a94) }, [1.0, 0.3])
  if (options.kitchen) {
    put(3.7, -3.5, 0, (b) => { stove(b); b.box(0xb9b2a4, 0, 2.4, -0.1, 0.7, 1.2, 0.4) }, [1.2, 0.35])
    put(2.0, -3.5, 0, fridge, [0.45, 0.35])
  } else {
    put(3.5, -3.6, 0, (b) => shelf(b, 2.4, [0xb0584a, 0x5f8a94, 0x8fa84a, 0xe0bc6c, 0x8a6f8e], C.wood, 2.3), [1.2, 0.3])
  }
  // ผนังซ้าย: ชั้นหนังสือ รูป หน้าต่าง ตู้ทีวี
  put(-4.62, -0.2, 90, (b) => shelf(b, 1.3, [0x5f8a94, 0xb0584a, 0xe0bc6c, 0x8fa84a], C.wood, 1.7), [0.65, 0.3])
  put(-4.92, 0.6, 90, (b) => picture(b, 0xd59a94))
  put(-4.92, 3.0, 90, (b) => curtainWindow(b, 1.0))
  put(-4.6, 2.4, 90, (b) => { cabinet(b, 1.9, 0xa8743f, 0xc49a5c, 0.6); b.box(0x3c3630, -0.1, 0.7, -0.05, 1.1, 0.72, 0.1); b.q(0xe8c85a, 0.8, 0.85, 0, 0.26, 0.3, 0.26, BALL_LOW) }, [0.95, 0.3])
  // โต๊ะกินข้าว 4 ที่
  put(2.0, -1.0, 0, (b) => {
    rug(b, 3.0, 2.5, 0xb98a54, 0xdcc692)
    table(b, 1.6, 1.0, 0xb98a54)
    vase(b, 0.75, 0xe8c85a)
    for (const s of [-1, 1]) { const g = s * 1.1; b.box(0xa8743f, g, 0.4, 0, 0.42, 0.08, 0.46); b.box(0xa8743f, g + s * 0.19, 0.48, 0, 0.07, 0.5, 0.46); for (const z of [-0.18, 0.18]) b.box(0x8a5f3c, g, 0, z, 0.36, 0.4, 0.07) }
    b.box(0xa8743f, 0, 0.4, -0.78, 0.46, 0.08, 0.42); b.box(0xa8743f, 0, 0.48, -0.96, 0.46, 0.5, 0.07); b.box(0x8a5f3c, 0, 0, -0.78, 0.4, 0.4, 0.3)
    b.box(0xa8743f, 0, 0.36, 0.8, 0.44, 0.1, 0.4, POST); b.box(0x8a5f3c, 0, 0, 0.8, 0.3, 0.36, 0.3, POST)
  }, [0.8, 0.5])
  // มุมนั่งเล่น
  put(-2.2, 1.5, 0, (b) => rug(b, 3.6, 3.2, 0xa8743f, 0xd9bf88))
  put(-2.2, 0.7, 0, (b) => { sofa(b, 0xe6d6b4, 2.3); b.q(0x9aab4f, 0.55, 0.64, 0, 0.4, 0.34, 0.22, BALL_LOW) }, [1.15, 0.45])
  put(-2.2, 2.1, 0, (b) => { table(b, 1.3, 0.7, 0xb98a54, 0.45); vase(b, 0.45, 0xd59a94) }, [0.65, 0.35])
  put(-0.6, 1.5, 0, (b) => b.box(0xcba765, 0, 0, 0, 0.7, 0.42, 0.7, POST), [0.3, 0.3])
  // ด้านขวา (เตี้ย ไม่บังห้อง)
  put(4.5, 1.4, -90, (b) => { cabinet(b, 1.8, 0xa8743f, 0xc49a5c, 0.8); vase(b, 0.87, 0xefe4cc) }, [0.9, 0.35])
  put(3.0, 2.9, 0, (b) => crate(b, C.wood, 0xd98f4a), [0.45, 0.35])
  for (const [x, z] of [[4.5, 3.2], [4.55, -1.6], [-1.6, -3.4]]) if (!(options.double && x < 0)) put(x, z, 0, bigPlant, [0.28, 0.28])
}

function counter(b: Builder, body: number, top: number, icon: number): void {
  b.rb(body, 0, 0, 0, 3.2, 0.85, 0.7, 0.3)
  b.rb(top, 0, 0.85, 0, 3.4, 0.1, 0.9, 0.35)
  b.box(top, 0, 0.3, 0.36, 3.0, 0.12, 0.03)
  b.box(C.cream, 0, 0.28, 0.37, 0.56, 0.5, 0.05)
  b.q(icon, 0, 0.53, 0.42, 0.34, 0.34, 0.08, BALL_LOW)
  b.box(C.dark, 0.7, 0.95, -0.05, 0.5, 0.36, 0.06) // จอ
  b.box(C.dark, 0.7, 0.95, -0.05, 0.14, 0.1, 0.2)
}

/** ชั้นวางของ 3 ชั้น ของเรียงเป็นก้อนสี */
function shelf(b: Builder, w: number, colors: number[], frame: number = C.woodLight, h = 2): void {
  b.box(frame, 0, 0, -0.18, w, h, 0.08)
  for (const s of [-1, 1]) b.box(frame, s * (w / 2), 0, 0, 0.08, h, 0.44)
  const n = Math.max(2, Math.round(w / 0.42))
  for (let r = 0; r < 4; r++) {
    const y = 0.1 + (r * (h - 0.2)) / 3.2
    b.box(frame, 0, y, 0, w, 0.06, 0.44)
    if (r < 3 || h > 1.6) for (let i = 0; i < n; i++) b.box(colors[(i + r) % colors.length], -w / 2 + ((i + 0.5) * w) / n, y + 0.06, 0.02, (w / n) * 0.78, 0.34, 0.3)
  }
}

function table(b: Builder, w: number, d: number, top: number = C.woodLight, h = 0.75): void {
  b.rb(top, 0, h - 0.08, 0, w, 0.08, d, 0.1)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(C.wood, sx * (w / 2 - 0.12), 0, sz * (d / 2 - 0.12), 0.1, h - 0.08, 0.1)
}

function chair(b: Builder, color: number = C.woodLight): void {
  b.box(color, 0, 0.4, 0, 0.46, 0.08, 0.46)
  b.box(color, 0, 0.48, -0.2, 0.46, 0.5, 0.07)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(C.wood, sx * 0.18, 0, sz * 0.18, 0.07, 0.4, 0.07)
}

function stool(b: Builder, color: number = C.woodLight): void {
  b.box(color, 0, 0.36, 0, 0.42, 0.1, 0.42, POST)
  b.box(C.wood, 0, 0, 0, 0.3, 0.36, 0.3, POST)
}

/** โต๊ะ + เก้าอี้ 2 หรือ 4 ตัว */
function diningSet(b: Builder, top: number = C.woodLight, seats = 4): void {
  table(b, 1.3, 0.9, top)
  for (const s of [-1, 1]) {
    b.box(top, s * 0.95, 0.36, 0, 0.4, 0.1, 0.4, POST)
    if (seats > 2) b.box(top, 0, 0.36, s * 0.75, 0.4, 0.1, 0.4, POST)
  }
  b.q(C.pink, 0, 0.85, 0, 0.2, 0.2, 0.2, BALL_TINY)
}

function sofa(b: Builder, color: number, w = 1.8): void {
  b.rb(color, 0, 0.12, 0, w, 0.36, 0.8, 0.16)
  b.rb(color, 0, 0.3, -0.3, w, 0.6, 0.24, 0.1)
  for (const s of [-1, 1]) b.rb(color, s * (w / 2 - 0.1), 0.3, 0.02, 0.22, 0.4, 0.76, 0.1)
  b.q(C.yellow, -0.4, 0.62, 0, 0.36, 0.3, 0.2, BALL_LOW)
}

function bed(b: Builder, cover: number): void {
  b.box(C.wood, 0, 0, 0, 1.7, 0.36, 2.2)
  b.box(C.wood, 0, 0.36, -1.06, 1.7, 0.7, 0.1)
  b.rb(C.white, 0, 0.36, 0, 1.6, 0.2, 2.1, 0.1)
  b.rb(cover, 0, 0.44, 0.35, 1.64, 0.16, 1.4, 0.1)
  for (const s of [-1, 1]) b.rb(C.white, s * 0.4, 0.54, -0.75, 0.6, 0.14, 0.4, 0.1)
}

function rug(b: Builder, w: number, d: number, color: number, inner?: number): void {
  b.rb(color, 0, 0, 0, w, 0.025, d, 0.3)
  if (inner !== undefined) b.rb(inner, 0, 0.012, 0, w - 0.5, 0.025, d - 0.5, 0.2)
}

function crate(b: Builder, wood: number, fill: number): void {
  b.box(wood, 0, 0, 0, 0.9, 0.42, 0.7)
  for (let i = 0; i < 6; i++) b.q(fill, -0.26 + (i % 3) * 0.26, 0.48, -0.14 + Math.floor(i / 3) * 0.28, 0.26, 0.24, 0.26, BALL_TINY)
}

function cabinet(b: Builder, w: number, body: number, top: number = C.cream, h = 0.9): void {
  b.rb(body, 0, 0, 0, w, h, 0.6, 0.08)
  b.box(top, 0, h, 0, w + 0.06, 0.07, 0.66)
  const n = Math.max(1, Math.round(w / 0.8))
  for (let i = 0; i < n; i++) b.box(top, -w / 2 + ((i + 0.5) * w) / n, h * 0.55, 0.31, 0.2, 0.05, 0.03)
}

function pendant(b: Builder, y = H): void {
  b.box(C.dark, 0, y - 0.6, 0, 0.03, 0.6, 0.03)
  b.q(0xffe6a8, 0, y - 0.72, 0, 0.5, 0.3, 0.5, BLADE)
}

function wallIcon(b: Builder, color: number, shape: import('../kit').Shape = BALL_LOW, board: number = C.cream): void {
  b.rb(board, 0, 1.75, 0, 1.2, 0.7, 0.08, 0.03).rotation.x = 0
  b.q(color, 0, 2.1, 0.07, 0.46, 0.46, 0.1, shape)
}

function windowPane(b: Builder, w = 1.6, glass = 0xa8e6ea): void {
  b.box(C.white, 0, 1.0, 0, w + 0.16, 1.16, 0.06)
  b.box(glass, 0, 1.08, 0.02, w, 1.0, 0.06)
  b.box(C.white, 0, 1.08, 0.04, 0.06, 1.0, 0.05)
}

function desk(b: Builder, top: number = C.woodLight): void {
  table(b, 1.5, 0.7, top)
  b.box(C.dark, 0, 0.9, -0.15, 0.56, 0.38, 0.05)
  b.box(C.dark, 0, 0.75, -0.15, 0.14, 0.16, 0.14)
}

function sacks(b: Builder, color = 0xe9dcc0): void {
  for (let i = 0; i < 5; i++) b.rb(color, -0.5 + (i % 3) * 0.5 + (i > 2 ? 0.25 : 0), i > 2 ? 0.34 : 0, 0, 0.6, 0.36, 0.5, 0.16)
}

function hay(b: Builder): void {
  b.rb(0xf2c84b, 0, 0, 0, 1.2, 0.7, 0.8, 0.1)
  b.rb(0xf2c84b, 0.2, 0.7, 0, 1.0, 0.6, 0.8, 0.1)
}

function forge(b: Builder): void {
  b.rb(C.brick, 0, 0, 0, 2.2, 1.3, 1.1, 0.1)
  b.box(0x2e2a2a, 0, 0.3, 0.5, 1.2, 0.8, 0.14)
  b.q(0xff8a2a, 0, 0.6, 0.56, 0.9, 0.5, 0.12, BALL_LOW)
  b.q(0xffd43b, 0, 0.5, 0.6, 0.5, 0.3, 0.1, BALL_LOW)
  b.roof(C.brick, 0, 1.3, 0, 2.2, 0.9, 1.1, 0)
  b.box(C.iron, 0, 2.0, 0, 0.5, 0.6, 0.5)
}

function anvil(b: Builder): void {
  b.box(C.wood, 0, 0, 0, 0.6, 0.45, 0.6, POST)
  b.box(C.iron, 0, 0.45, 0, 0.9, 0.16, 0.36)
  b.box(C.iron, 0, 0.61, 0, 0.5, 0.2, 0.3)
}

function barrel(b: Builder, color: number = C.wood, fill?: number): void {
  b.box(color, 0, 0, 0, 0.7, 0.8, 0.7, POST).rotation.x = Math.PI
  if (fill !== undefined) b.box(fill, 0, 0.74, 0, 0.56, 0.06, 0.56, POST)
}

function seatRow(b: Builder, color: number, n = 3): void {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.6
    b.rb(color, x, 0.34, 0, 0.52, 0.1, 0.5, 0.1)
    b.rb(color, x, 0.44, -0.2, 0.52, 0.45, 0.1, 0.04)
  }
  b.box(C.steel, 0, 0, 0, n * 0.6, 0.34, 0.08)
}

function flowerStand(b: Builder, colors: number[]): void {
  b.box(0x8fd3c0, 0, 0, 0, 1.6, 0.5, 0.7)
  colors.forEach((c, i) => {
    const x = -0.55 + i * 0.37
    b.box(C.white, x, 0.5, 0, 0.26, 0.22, 0.26, POST).rotation.x = Math.PI
    b.q(c, x, 0.92, 0, 0.36, 0.36, 0.36, BALL_LOW)
  })
}

function stove(b: Builder): void {
  cabinet(b, 2.4, 0xb9c0c7, C.steel)
  for (const x of [-0.6, 0.3]) {
    b.box(C.dark, x, 0.97, 0, 0.5, 0.04, 0.5, POST)
    b.box(C.steel, x, 1.0, 0, 0.42, 0.26, 0.42, POST).rotation.x = Math.PI
  }
  b.box(C.steel, 0, 2.0, -0.1, 1.6, 0.4, 0.5)
}

function mixer(b: Builder): void {
  table(b, 2.4, 1.2, 0xf2b84b)
  b.box(C.dark, 0, 0.75, -0.2, 1.4, 0.16, 0.5)
  for (const s of [-1, 1]) {
    b.box(C.dark, s * 0.7, 0.75, 0.3, 0.04, 0.4, 0.04)
    b.q(C.dark, s * 0.7, 1.2, 0.3, 0.12, 0.2, 0.12, BALL_LOW)
  }
}

function planterBed(b: Builder, crop: number): void {
  b.box(C.wood, 0, 0, 0, 1.8, 0.4, 0.8)
  b.box(C.soil, 0, 0.36, 0, 1.66, 0.06, 0.66)
  for (let i = 0; i < 5; i++) b.q(crop, -0.66 + i * 0.33, 0.56, 0, 0.26, 0.3, 0.26, BALL_TINY)
}

function buddha(b: Builder): void {
  b.rb(C.redTile, 0, 0, 0, 2.6, 0.5, 1.2, 0.1)
  b.rb(C.gold, 0, 0.5, 0, 1.6, 0.3, 0.9, 0.1)
  b.q(C.gold, 0, 1.3, 0, 1.0, 1.1, 0.7, BALL_MID)
  b.q(C.gold, 0, 2.05, 0, 0.5, 0.5, 0.5, BALL_LOW)
  b.q(C.gold, 0, 2.45, 0, 0.14, 0.4, 0.14, BLADE)
  for (const s of [-1, 1]) b.q(C.pink, s * 1.0, 0.7, 0.2, 0.3, 0.3, 0.3, BALL_LOW)
}

// ---------- ห้อง ----------

interface Room {
  name: string
  floor: number
  wall: number
  band: number
  /** สีเคาน์เตอร์ [ตัว, ท็อป, สัญลักษณ์]; ไม่ใส่ = ไม่มีเคาน์เตอร์ (บ้าน) */
  counter?: [number, number, number]
  build(put: Put): void
}

const SEEDS = [0xe5483b, 0xff8a3c, 0x6fc23e, 0x8e5bd0, 0xffd43b]
const BOOKS = [0xe5483b, 0x2f8fd8, 0x3fae6a, 0xffc93c, 0x8e5bd0]
const BASKETS = [0xd9a25a, 0xc98a3c, 0xe9c98a]
const TOOLS = [C.iron, C.steel, 0x8a5a36]
const MEDS = [C.white, 0x9fe0e0, 0x76cfd8]
const FLOWERS = [C.pink, C.yellow, 0xff7d7d, 0xb48cf0, C.white]

const plantAt = (put: Put, x: number, z: number) => put(x, z, 0, (b) => pot(b, 0, 0), [0.25, 0.25])
const backIcon = (put: Put, color: number, shape?: import('../kit').Shape, board?: number) => put(0, -3.94, 0, (b) => wallIcon(b, color, shape, board))
const lamps = (put: Put) => { for (const x of [-2.2, 2.2]) put(x, -1.2, 0, (b) => pendant(b)) }

const ROOMS: Record<string, Room> = {
  grocery: {
    name: 'ร้านของชำ', floor: 0xe9d8c4, wall: 0x2bb5b8, band: C.cream, counter: [0x2bb5b8, C.cream, 0xff8a3c],
    build(put) {
      backIcon(put, 0xff8a3c)
      put(-3.2, -3.6, 0, (b) => shelf(b, 2.6, SEEDS), [1.3, 0.3])
      put(3.2, -3.6, 0, (b) => shelf(b, 2.6, SEEDS), [1.3, 0.3])
      put(0, -3.6, 0, (b) => cabinet(b, 3.2, 0x2bb5b8), [1.6, 0.35])
      put(-4.6, -0.8, 90, (b) => shelf(b, 2.6, [0xf46aa8, 0xffc93c, 0x4fc3e8, 0x6fc23e, ...BASKETS]), [1.3, 0.3])
      put(4.6, -0.8, -90, (b) => shelf(b, 2.6, BASKETS), [1.3, 0.3])
      put(-2.6, 1.0, 90, (b) => shelf(b, 2.0, SEEDS, C.cream, 1.3), [1.0, 0.3])
      put(2.6, 1.0, -90, (b) => shelf(b, 2.0, SEEDS, C.cream, 1.3), [1.0, 0.3])
      put(-3.9, 3.0, 0, (b) => crate(b, 0xd9953f, 0xe5483b), [0.5, 0.4])
      put(-2.9, 3.0, 0, (b) => crate(b, 0xd9953f, 0xff8a3c), [0.5, 0.4])
      put(3.9, 3.0, 0, (b) => crate(b, 0xd9953f, 0x6fc23e), [0.5, 0.4])
      put(2.9, 3.0, 0, (b) => crate(b, 0xd9953f, 0xffd43b), [0.5, 0.4])
      plantAt(put, -4.5, 1.6)
      plantAt(put, 4.5, 1.6)
      lamps(put)
    },
  },
  clinic: {
    name: 'คลินิก', floor: 0xefe6dc, wall: C.white, band: 0xa8e6ea, counter: [C.white, 0x2bb5b8, C.red],
    build(put) {
      backIcon(put, C.red, 0)
      put(-3.5, -3.3, 0, (b) => { b.box(C.steel, 0, 0, 0, 2.0, 0.5, 0.9); b.rb(0x9fe0e0, 0, 0.5, 0, 2.0, 0.2, 0.9, 0.1); b.rb(C.white, -0.7, 0.66, 0, 0.5, 0.12, 0.6, 0.1) }, [1.0, 0.5]) // เตียงตรวจ
      put(3.4, -3.6, 0, (b) => shelf(b, 2.6, MEDS, C.white), [1.3, 0.3])
      put(-4.6, -0.6, 90, (b) => cabinet(b, 2.2, C.white, 0x2bb5b8), [1.1, 0.35])
      put(4.5, -0.6, -90, (b) => desk(b, C.white), [0.8, 0.4])
      put(-1.3, 1.5, 0, (b) => seatRow(b, 0x2bb5b8, 3), [0.9, 0.3])
      put(1.3, 1.5, 0, (b) => seatRow(b, 0x2bb5b8, 3), [0.9, 0.3])
      put(-4.4, 2.4, 90, (b) => seatRow(b, 0x2bb5b8, 2), [0.6, 0.3])
      put(-1.5, -3.94, 0, (b) => windowPane(b))
      plantAt(put, 4.5, 2.8)
      plantAt(put, -4.5, 0.9)
      lamps(put)
    },
  },
  library: {
    name: 'ห้องสมุด', floor: 0xe6c79a, wall: C.cream, band: 0xd9a25a, counter: [0xd9a25a, C.cream, 0x2f8fd8],
    build(put) {
      put(0, -3.94, 0, (b) => { windowPane(b, 3.4, 0xbfe8a8) })
      put(-3.5, -3.6, 0, (b) => shelf(b, 2.6, BOOKS), [1.3, 0.3])
      put(3.5, -3.6, 0, (b) => shelf(b, 2.6, BOOKS), [1.3, 0.3])
      put(-4.6, -1, 90, (b) => shelf(b, 2.8, BOOKS), [1.4, 0.3])
      put(4.6, -1, -90, (b) => shelf(b, 2.8, BOOKS), [1.4, 0.3])
      put(-2.6, 1.3, 0, (b) => { rug(b, 2.6, 2, 0xc9d98a); diningSet(b, C.woodLight, 4) }, [0.7, 0.5])
      put(2.6, 1.3, 0, (b) => { rug(b, 2.6, 2, 0xc9d98a); diningSet(b, C.woodLight, 4) }, [0.7, 0.5])
      put(-4.2, 3.0, 45, (b) => sofa(b, C.cream, 1.1), [0.6, 0.45])
      put(3.6, 3.3, 0, (b) => shelf(b, 1.8, BOOKS, C.woodLight, 0.9), [0.9, 0.3])
      plantAt(put, 4.6, 1.2)
      lamps(put)
    },
  },
  smith: {
    name: 'อู่ช่างเหล็ก', floor: 0xd9c2a8, wall: 0xb5743c, band: 0x8a5a36, counter: [0xc98a4c, 0xa8552f, C.iron],
    build(put) {
      put(0, -3.3, 0, forge, [1.2, 0.7])
      put(0, -0.2, 0, (b) => rug(b, 0.1, 0.1, 0xd9c2a8))
      put(-3.4, -3.6, 0, (b) => shelf(b, 2.4, TOOLS, C.wood), [1.2, 0.3])
      put(3.4, -3.6, 0, (b) => shelf(b, 2.4, TOOLS, C.wood), [1.2, 0.3])
      put(-4.6, -0.8, 90, (b) => shelf(b, 2.6, TOOLS, C.wood), [1.3, 0.3])
      put(4.6, -0.8, -90, (b) => shelf(b, 2.6, [C.woodLight, C.steel, 0x8a5a36], C.wood), [1.3, 0.3])
      put(2.6, 0.9, 0, anvil, [0.5, 0.3])
      put(-2.6, 0.9, 0, (b) => barrel(b, C.wood, 0x4fb8e0), [0.4, 0.4])
      put(-3.8, 2.6, 0, (b) => crate(b, C.wood, 0x3a3d42), [0.5, 0.4])
      put(3.8, 2.6, 0, (b) => { b.q(C.wood, 0, 0.7, 0, 1.4, 0.14, 1.4, POST).rotation.x = Math.PI / 2; b.box(C.wood, 0, 0, 0, 0.3, 0.7, 0.5) }, [0.7, 0.3]) // ล้อเกวียน
      lamps(put)
    },
  },
  kitchen: {
    name: 'ครัวเรือเร่', floor: 0xd9825a, wall: 0xf7c94a, band: 0x8a5a36, counter: [C.cream, 0xd9a25a, 0xff8a3c],
    build(put) {
      backIcon(put, C.white, BALL_LOW, 0x8a5a36)
      put(-3.2, -3.5, 0, stove, [1.2, 0.35])
      put(3.2, -3.5, 0, (b) => shelf(b, 2.6, [C.white, 0xff8a3c, 0x6fc23e, C.cream], C.wood), [1.3, 0.3])
      put(-3.3, 0.6, 0, (b) => diningSet(b), [0.7, 0.5])
      put(3.3, 0.6, 0, (b) => diningSet(b), [0.7, 0.5])
      put(-3.3, 2.7, 0, (b) => diningSet(b), [0.7, 0.5])
      put(3.3, 2.7, 0, (b) => diningSet(b), [0.7, 0.5])
      put(-4.94, -1.4, 90, (b) => windowPane(b, 1.2, 0x9fd65a))
      put(4.94, -1.4, -90, (b) => windowPane(b, 1.2, 0x9fd65a))
      plantAt(put, -4.5, -2.6)
      plantAt(put, 4.5, -2.6)
      lamps(put)
    },
  },
  florist: {
    name: 'เรือนดอกไม้', floor: 0xefe0cf, wall: 0xa8dcf0, band: C.white, counter: [0x8fd3c0, C.cream, C.pink],
    build(put) {
      for (const x of [-3, 0, 3]) put(x, -3.94, 0, (b) => windowPane(b, 1.3, 0x7fd0c0))
      put(-3.4, -3.5, 0, (b) => flowerStand(b, FLOWERS.slice(0, 4)), [0.8, 0.4])
      put(3.4, -3.5, 0, (b) => flowerStand(b, FLOWERS.slice(1, 5)), [0.8, 0.4])
      put(-4.6, -0.8, 90, (b) => shelf(b, 2.6, FLOWERS, C.cream), [1.3, 0.3])
      put(4.6, -0.8, -90, (b) => shelf(b, 2.6, FLOWERS, C.cream), [1.3, 0.3])
      put(-2.5, 1.6, 0, (b) => flowerStand(b, [C.pink, 0x8fb8f0, C.white, C.yellow]), [0.8, 0.4])
      put(2.5, 1.6, 0, (b) => flowerStand(b, [C.yellow, 0xb48cf0, C.pink, 0xff7d7d]), [0.8, 0.4])
      put(-4.4, 2.6, 0, (b) => { pot(b, 0, 0); b.q(C.pink, 0, 1.0, 0, 0.7, 0.6, 0.7, BALL_LOW) }, [0.3, 0.3])
      put(4.4, 2.6, 0, (b) => { pot(b, 0, 0); b.q(0xb48cf0, 0, 1.0, 0, 0.7, 0.6, 0.7, BALL_LOW) }, [0.3, 0.3])
      lamps(put)
    },
  },
  radio: {
    name: 'สถานีวิทยุ', floor: 0xe6dccf, wall: C.white, band: 0x2f8fd8, counter: [C.white, 0x2f8fd8, 0xffc93c],
    build(put) {
      put(0, -3.0, 0, (b) => { b.box(0x9fe0f0, 0, 0, 0.9, 4.4, 2.2, 0.06); b.box(0x2f6fb8, 0, 2.2, 0.4, 4.6, 0.3, 1.2); for (const s of [-1, 1]) b.box(0x9fe0f0, s * 2.2, 0, 0.4, 0.06, 2.2, 1.0); mixer(b) }, [2.3, 1.0]) // ห้องส่งกระจก
      backIcon(put, 0xffc93c, POST)
      put(-3.9, -3.5, 0, (b) => desk(b, C.white), [0.8, 0.4])
      put(3.9, -3.5, 0, (b) => desk(b, C.white), [0.8, 0.4])
      put(-4.6, 0, 90, (b) => shelf(b, 2.0, [C.dark, 0xffc93c, 0x2f8fd8], C.woodLight), [1.0, 0.3])
      put(-3.6, 2.4, 30, (b) => sofa(b, 0x2f9fb8, 1.5), [0.8, 0.45])
      put(3.6, 2.4, -30, (b) => sofa(b, 0x2f9fb8, 1.5), [0.8, 0.45])
      put(3.4, 0.4, 0, (b) => { table(b, 0.9, 0.9, C.woodLight, 0.5) }, [0.45, 0.45])
      plantAt(put, 4.5, -1.6)
      plantAt(put, -4.5, 1.6)
    },
  },
  lab: {
    name: 'เรือนทดลองดิน', floor: 0xe6c79a, wall: C.cream, band: 0xf07b2c, counter: [0xd9a25a, C.cream, 0x6fc23e],
    build(put) {
      backIcon(put, 0x6fc23e, BLADE)
      put(-3.3, -3.6, 0, (b) => shelf(b, 2.6, [0x8a5a36, 0xc9a26b, 0x6b4a2c, 0xe9cfa0], C.woodLight), [1.3, 0.3])
      put(-4.5, -0.8, 90, (b) => desk(b), [0.8, 0.4])
      put(3.3, -3.4, 0, (b) => { b.box(0xa8e6d8, 0, 0, -0.5, 3.0, 2.3, 0.05); planterBed(b, 0x6fc23e) }, [0.9, 0.45])
      put(4.3, -1.2, -90, (b) => planterBed(b, 0x8fd04a), [0.9, 0.45])
      put(4.3, 1.0, -90, (b) => planterBed(b, 0x3f9a2e), [0.9, 0.45])
      put(-3.2, 1.6, 0, (b) => { table(b, 1.0, 1.0); for (const a of [0, 2.1, 4.2]) b.box(C.woodLight, Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8, 0.36, 0.4, 0.36, POST) }, [0.6, 0.6])
      put(-4.4, 3.0, 0, (b) => sacks(b, 0xc9a26b), [0.8, 0.3])
      plantAt(put, 4.5, 3.0)
      lamps(put)
    },
  },
  chief: {
    name: 'บ้านผู้ใหญ่', floor: 0xc98a4c, wall: C.cream, band: C.redTile,
    build(put) {
      put(0, -3.94, 0, (b) => windowPane(b, 2.4))
      put(-3.4, -3.5, 0, (b) => cabinet(b, 2.4, C.wood), [1.2, 0.35])
      put(3.4, -3.6, 0, (b) => shelf(b, 2.4, BOOKS, C.wood), [1.2, 0.3])
      put(0, -1.8, 0, (b) => { desk(b, C.wood); b.box(C.red, -0.5, 0.75, 0, 0.1, 0.5, 0.1) }, [0.8, 0.4])
      put(0, -2.7, 0, (b) => chair(b, C.wood), [0.25, 0.25])
      put(-3, 1.4, 90, (b) => sofa(b, 0xd9a25a, 2.2), [1.1, 0.45])
      put(3, 1.4, -90, (b) => sofa(b, 0xd9a25a, 2.2), [1.1, 0.45])
      put(0, 1.4, 0, (b) => { rug(b, 3.4, 2.4, C.redTile, 0xf2d8a0); table(b, 1.2, 0.7, C.wood, 0.45) }, [0.6, 0.35])
      plantAt(put, -4.5, 3.0)
      plantAt(put, 4.5, 3.0)
      lamps(put)
    },
  },
  hall: {
    name: 'เทศบาล', floor: 0xe6dccf, wall: C.white, band: 0x8a93b8, counter: [C.cream, 0xd9a25a, 0x8a93b8],
    build(put) {
      backIcon(put, C.gold, BLADE)
      put(-3.4, -3.6, 0, (b) => shelf(b, 2.6, [C.cream, 0xd9a25a, 0x8a93b8], C.woodLight), [1.3, 0.3])
      put(3.4, -3.6, 0, (b) => shelf(b, 2.6, [C.cream, 0xd9a25a, 0x8a93b8], C.woodLight), [1.3, 0.3])
      put(-4.4, -0.8, 90, (b) => desk(b), [0.8, 0.4])
      put(4.4, -0.8, -90, (b) => desk(b), [0.8, 0.4])
      put(-2.6, 1.8, 0, (b) => seatRow(b, 0xd9a25a, 4), [1.2, 0.3])
      put(2.6, 1.8, 0, (b) => seatRow(b, 0xd9a25a, 4), [1.2, 0.3])
      put(-4.5, 2.6, 0, (b) => { b.box(C.gold, 0, 0, 0, 0.3, 0.1, 0.3, POST); b.box(C.woodLight, 0, 0.1, 0, 0.06, 2.2, 0.06); b.box(C.red, 0.3, 1.5, 0, 0.6, 0.8, 0.04) }, [0.2, 0.2])
      plantAt(put, 4.5, 2.8)
      lamps(put)
    },
  },
  temple: {
    name: 'ศาลาวัด', floor: 0xb5743c, wall: C.white, band: C.gold,
    build(put) {
      put(0, -3.1, 0, buddha, [1.4, 0.7])
      put(0, 0.4, 0, (b) => rug(b, 4.4, 3.4, C.redTile, 0xf2c84b))
      for (const s of [-1, 1]) {
        put(s * 3.8, -3.3, 0, (b) => { b.box(C.gold, 0, 0, 0, 0.4, 1.4, 0.4, POST); b.q(0xffe6a8, 0, 1.6, 0, 0.3, 0.4, 0.3, BLADE) }, [0.25, 0.25])
        put(s * 4.94, 0, s > 0 ? -90 : 90, (b) => windowPane(b, 1.2, 0xffe6a8))
        put(s * 3.6, 1.2, 0, (b) => { for (let i = 0; i < 3; i++) b.rb(0xd9a25a, 0, 0, -0.8 + i * 0.8, 0.7, 0.1, 0.6, 0.2) })
      }
      put(-1.6, -1.6, 0, (b) => { table(b, 0.9, 0.5, C.wood, 0.4); b.q(C.gold, 0, 0.5, 0, 0.3, 0.24, 0.3, BALL_LOW) }, [0.5, 0.3])
      put(1.6, -1.6, 0, (b) => { b.box(C.gold, 0, 0, 0, 0.6, 0.7, 0.6, POST).rotation.x = Math.PI }, [0.3, 0.3]) // ฆ้อง/บาตร
      plantAt(put, -4.5, 3.0)
      plantAt(put, 4.5, 3.0)
    },
  },
  market: {
    name: 'แผงตลาด', floor: 0xd9c2a8, wall: 0xf7e9c9, band: 0xf46aa8, counter: [0xd9a25a, C.cream, 0xffc93c],
    build(put) {
      put(-3.2, -3.4, 0, (b) => crate(b, 0xd9953f, 0xe5483b), [0.5, 0.4])
      put(-2.1, -3.4, 0, (b) => crate(b, 0xd9953f, 0xffd43b), [0.5, 0.4])
      put(2.1, -3.4, 0, (b) => crate(b, 0xd9953f, 0x6fc23e), [0.5, 0.4])
      put(3.2, -3.4, 0, (b) => crate(b, 0xd9953f, 0xff8a3c), [0.5, 0.4])
      put(-4.6, -0.6, 90, (b) => shelf(b, 2.6, SEEDS), [1.3, 0.3])
      put(4.6, -0.6, -90, (b) => shelf(b, 2.6, BASKETS), [1.3, 0.3])
      put(-3.4, 2.2, 0, (b) => sacks(b), [0.8, 0.3])
      put(3.4, 2.2, 0, (b) => barrel(b, C.wood, 0xffd43b), [0.4, 0.4])
      backIcon(put, 0xffc93c)
      lamps(put)
    },
  },
  niam: {
    name: 'บ้านยายเนียม', floor: 0xb5743c, wall: 0xd7a468, band: 0x8a5a36,
    build(put) {
      put(0, -3.94, 0, (b) => windowPane(b, 1.6, 0xfff1d0))
      put(-3.6, -2.6, 0, (b) => bed(b, 0xd9825a), [0.9, 1.1])
      put(3.4, -3.6, 0, (b) => shelf(b, 2.4, [0xe9cfa0, 0x8a5a36, 0xc9a26b, 0xd9825a], C.wood), [1.2, 0.3])
      put(4.5, -0.8, -90, (b) => cabinet(b, 2.0, C.wood), [1.0, 0.35])
      put(0, -1.2, 0, (b) => { rug(b, 3, 2.2, 0xd9825a, 0xf2d8a0); table(b, 1.4, 0.9, C.woodLight, 0.4) }, [0.7, 0.45])
      put(-3.6, 1.8, 0, (b) => { for (let i = 0; i < 2; i++) { b.box(0xd9a25a, -0.5 + i, 0.3, 0, 0.9, 0.08, 0.9, POST); b.box([0x9a2f2f, 0xffc93c][i], -0.5 + i, 0.36, 0, 0.74, 0.04, 0.74, POST) } }, [1.0, 0.5])
      put(3.6, 2.2, 0, (b) => sacks(b), [0.8, 0.3])
      plantAt(put, -4.5, 3.2)
      lamps(put)
    },
  },
  gatehut: {
    name: 'กระท่อมประตูน้ำ', floor: 0xc98a4c, wall: 0xc48a52, band: 0x74492a,
    build(put) {
      put(0, -3.94, 0, (b) => windowPane(b, 1.6))
      put(-3.6, -2.6, 0, (b) => bed(b, 0x4fa8c8), [0.9, 1.1])
      put(3.2, -3.5, 0, (b) => desk(b, C.wood), [0.8, 0.4])
      put(4.5, -0.6, -90, (b) => shelf(b, 2.0, TOOLS, C.wood), [1.0, 0.3])
      put(0, 0, 0, (b) => { rug(b, 2.6, 2, 0x4fa8c8); diningSet(b, C.woodLight, 2) }, [0.7, 0.5])
      put(-4.2, 1.6, 0, (b) => { b.q(C.wood, 0, 0.8, 0, 1.2, 0.2, 1.2, POST).rotation.x = Math.PI / 2; b.box(C.iron, 0, 0, 0, 0.3, 0.8, 0.3) }, [0.6, 0.2]) // พวงมาลัยประตูน้ำ
      put(3.8, 2.4, 0, (b) => barrel(b), [0.4, 0.4])
      lamps(put)
    },
  },
  pierhouse: {
    name: 'เรือนริมท่า', floor: 0xc98a4c, wall: 0xc48a52, band: 0x9a5b3c, counter: [0xc98a4c, C.cream, 0x3fa9e0],
    build(put) {
      backIcon(put, 0x3fa9e0)
      put(-3.4, -3.6, 0, (b) => shelf(b, 2.4, [0x3fa9e0, C.white, C.red, 0xd9a25a], C.wood), [1.2, 0.3])
      put(3.4, -3.6, 0, (b) => shelf(b, 2.4, BASKETS, C.wood), [1.2, 0.3])
      put(-4.7, -0.6, 90, (b) => { for (let i = 0; i < 4; i++) b.beam(C.woodLight, -1 + i * 0.6, 0, 0, -1 + i * 0.6, 2.3, -0.2, 0.05) }) // คันเบ็ดพิงผนัง
      put(4.5, -0.6, -90, (b) => cabinet(b, 2.0, 0x4fa8c8), [1.0, 0.35])
      put(-3.4, 2.0, 0, (b) => barrel(b, C.wood, 0x4fb8e0), [0.4, 0.4])
      put(-2.4, 2.6, 0, (b) => barrel(b), [0.4, 0.4])
      put(3.4, 2.2, 0, (b) => { b.q(C.white, 0, 0.5, 0, 1.0, 0.24, 1.0, POST).rotation.x = Math.PI / 2; b.q(C.red, 0, 0.5, 0.05, 0.5, 0.26, 0.5, POST).rotation.x = Math.PI / 2 }, [0.5, 0.2])
      lamps(put)
    },
  },
  ranch: {
    name: 'ร้านปศุสัตว์', floor: 0xc98a4c, wall: 0xb5743c, band: 0x8a5a36, counter: [0xc98a4c, 0xd9a25a, C.gold],
    build(put) {
      backIcon(put, C.gold, BLADE, 0x8a5a36)
      put(-3.2, -3.6, 0, (b) => shelf(b, 2.6, [0xe9dcc0, 0xf2c84b, 0xc9a26b], C.woodLight), [1.3, 0.3])
      put(3.2, -3.6, 0, (b) => shelf(b, 2.6, [0xe9dcc0, 0xf2c84b, 0xc9a26b], C.woodLight), [1.3, 0.3])
      put(-4.4, -0.8, 90, (b) => { b.box(C.woodLight, 0, 0, 0, 2.4, 0.5, 0.8); b.box(0xe9c96a, 0, 0.5, 0, 2.2, 0.05, 0.66) }, [1.2, 0.4]) // กระบะเมล็ด
      put(4.4, -0.8, -90, (b) => { b.box(C.woodLight, 0, 0, 0, 2.4, 0.5, 0.8); b.box(0xc9a26b, 0, 0.5, 0, 2.2, 0.05, 0.66) }, [1.2, 0.4])
      put(-3.6, 2.2, 0, sacks, [0.8, 0.3])
      put(3.6, 2.2, 0, hay, [0.7, 0.45])
      plantAt(put, -4.5, 3.3)
      plantAt(put, 4.5, 3.3)
      lamps(put)
    },
  },
  coop: {
    name: 'เล้าไก่', floor: 0xd9b98a, wall: 0xc98a4c, band: 0x8a5a36,
    build(put) {
      for (const x of [-3.4, -1.1, 1.2, 3.5]) put(x, -3.5, 0, (b) => { b.box(C.woodLight, 0, 0.4, 0, 1.8, 0.7, 0.8); b.box(0x8a5a36, 0, 0.5, 0.36, 1.4, 0.5, 0.1); b.q(0xf2c84b, 0, 0.7, 0.1, 1.2, 0.3, 0.5, BALL_LOW); b.box(C.wood, 0, 0, 0, 1.7, 0.4, 0.1) }, [0.9, 0.4]) // รังไข่
      put(-4.3, 0, 90, (b) => { b.box(C.wood, 0, 0, 0, 2.4, 0.3, 0.6); b.box(0xe9c96a, 0, 0.3, 0, 2.2, 0.04, 0.46) }, [1.2, 0.3]) // รางอาหาร
      put(4.3, 0, -90, (b) => { b.box(C.steel, 0, 0, 0, 2.0, 0.3, 0.6); b.box(0x4fb8e0, 0, 0.3, 0, 1.8, 0.04, 0.46) }, [1.0, 0.3]) // รางน้ำ
      put(-3.6, 2.4, 0, hay, [0.7, 0.45])
      put(3.6, 2.4, 0, sacks, [0.8, 0.3])
      lamps(put)
    },
  },
  carpenter: {
    name: 'บ้านช่างไม้', floor: 0xd9953f, wall: 0xc98a4c, band: 0x8a5a36, counter: [0xd9953f, C.woodLight, 0xe0b070],
    build(put) {
      put(-2.6, -3.94, 0, (b) => windowPane(b, 1.4))
      put(2.8, -3.6, 0, (b) => shelf(b, 3.0, TOOLS, C.woodLight), [1.5, 0.3])
      put(-4.5, -2.4, 90, (b) => sofa(b, 0xe9c98a, 1.6), [0.8, 0.45])
      put(-3.0, 0.8, 0, (b) => { rug(b, 2.4, 1.8, 0xe9c98a); table(b, 1.2, 0.7, C.woodLight, 0.45) }, [0.6, 0.35])
      put(3.2, 0.6, 0, (b) => { table(b, 2.0, 0.9, 0xe0b070, 0.85); b.box(0xe0b070, 0, 0.85, 0, 1.6, 0.1, 0.3) }, [1.0, 0.45]) // โต๊ะเลื่อย
      put(4.3, 2.6, -90, (b) => { for (let i = 0; i < 6; i++) b.q(0xe0b070, 0, 0.25 + Math.floor(i / 3) * 0.44, -0.44 + (i % 3) * 0.44, 0.44, 1.8, 0.44, POST).rotation.z = Math.PI / 2 }, [0.9, 0.7]) // กองซุง
      put(-4.2, 2.8, 0, (b) => crate(b, C.wood, 0xe0b070), [0.5, 0.4])
      lamps(put)
    },
  },
  lotus: {
    name: 'ศาลาบัว', floor: 0xb5743c, wall: 0xf2d8a0, band: C.pink,
    build(put) {
      put(0, -3.0, 0, (b) => { b.rb(0x4fb8c8, 0, 0, 0, 3.4, 0.3, 1.6, 0.7); for (const x of [-1, 0, 1]) { b.box(0x4fae4a, x, 0.3, 0, 0.7, 0.04, 0.7, POST); b.q(C.pink, x, 0.5, 0, 0.3, 0.36, 0.3, BLADE) } }, [1.7, 0.8]) // อ่างบัว
      put(0, 0.6, 0, (b) => rug(b, 3.6, 3, C.pink, 0xfbe6ee))
      for (const s of [-1, 1]) {
        put(s * 4.2, -1.5, s > 0 ? -90 : 90, (b) => { b.box(C.woodLight, 0, 0.36, 0, 2.2, 0.1, 0.6); for (const k of [-1, 1]) b.box(C.wood, k * 0.9, 0, 0, 0.1, 0.36, 0.5) }, [1.1, 0.3])
        put(s * 3.8, 2.4, 0, (b) => { b.box(C.gold, 0, 0, 0, 0.4, 1.2, 0.4, POST); b.q(0xffe6a8, 0, 1.4, 0, 0.3, 0.4, 0.3, BLADE) }, [0.25, 0.25])
      }
      plantAt(put, -4.5, -3.4)
      plantAt(put, 4.5, -3.4)
    },
  },
  mine: {
    name: 'เหมืองท้ายเนิน', floor: 0x8a7a6a, wall: 0x6f757b, band: 0x8a5a36,
    build(put) {
      put(0, -3.6, 0, (b) => { b.box(0x2e2a2a, 0, 0, 0, 2.4, 2.3, 0.3); for (const s of [-1, 1]) b.box(C.wood, s * 1.3, 0, 0.1, 0.3, 2.5, 0.3); b.box(C.wood, 0, 2.3, 0.1, 3.2, 0.3, 0.3) }, [1.6, 0.3]) // ปากอุโมงค์
      put(0, -1.2, 0, (b) => { b.box(0x6b5a4a, 0, 0, 0, 1.2, 0.05, 4.4); b.box(C.wood, 0, 0.15, 0.6, 1.1, 0.6, 1.4); b.q(0x565b63, 0, 0.9, 0.6, 0.9, 0.5, 1.1, BALL_LOW) }, [0.6, 0.8]) // ราง+รถแร่
      for (const [x, z, c] of [[-3.6, -2.8, 0x8f9499], [3.4, -2.6, 0x8f9499], [-4, 0.6, 0xc98a3c], [4, 0.8, 0xb9c0c7], [-3.4, 2.8, 0xf6c431], [3.6, 2.8, 0x6f757b]] as const)
        put(x, z, x * 40, (b) => { b.q(0x8f9499, 0, 0.5, 0, 1.6, 1.3, 1.3, BALL_LOW); for (let i = 0; i < 3; i++) b.q(c, -0.4 + i * 0.4, 0.8 - i * 0.2, 0.5, 0.3, 0.3, 0.3, BALL_TINY) }, [0.8, 0.65])
      for (const s of [-1, 1]) put(s * 2.2, -3.4, 0, (b) => b.q(C.warm, 0, 1.9, 0.3, 0.3, 0.4, 0.3, BALL_LOW))
    },
  },
  dock: {
    name: 'ท่าเรือ', floor: 0xc98a4c, wall: 0xd7a468, band: 0x3fa9e0, counter: [0xc98a4c, C.cream, 0x3fa9e0],
    build(put) {
      backIcon(put, 0x3fa9e0)
      put(-3.4, -3.94, 0, (b) => windowPane(b, 1.6, 0x4fc3e8))
      put(3.4, -3.94, 0, (b) => windowPane(b, 1.6, 0x4fc3e8))
      put(-4.3, -0.6, 90, (b) => seatRow(b, 0xd9a25a, 4), [1.2, 0.3])
      put(4.3, -0.6, -90, (b) => seatRow(b, 0xd9a25a, 4), [1.2, 0.3])
      put(-3.6, 2.4, 0, (b) => crate(b, C.wood, 0x8fd04a), [0.5, 0.4])
      put(3.6, 2.4, 0, (b) => barrel(b), [0.4, 0.4])
      lamps(put)
    },
  },
  beach: {
    name: 'ร้านริมหาด', floor: 0xe9d2a0, wall: 0xd7a468, band: C.white, counter: [0xd9953f, C.cream, 0x8fd04a],
    build(put) {
      backIcon(put, 0x8fd04a)
      put(-3.2, -3.6, 0, (b) => shelf(b, 2.6, [0x8fd04a, 0xffc93c, 0x4fc3e8, C.white], C.woodLight), [1.3, 0.3])
      put(3.2, -3.6, 0, (b) => shelf(b, 2.6, [0x8fd04a, 0xffc93c, 0x4fc3e8, C.white], C.woodLight), [1.3, 0.3])
      for (const x of [-1.2, -0.4, 0.4, 1.2]) put(x, -0.7, 0, (b) => stool(b, 0x4fc3c8), [0.2, 0.2])
      put(-3.3, 1.6, 0, (b) => { diningSet(b); b.q(0xf7ecd0, 0, 2.2, 0, 2.0, 0.4, 2.0, BLADE); b.box(C.dark, 0, 0, 0, 0.05, 2.1, 0.05) }, [0.7, 0.5])
      put(3.3, 1.6, 0, (b) => { diningSet(b); b.q(0xf7ecd0, 0, 2.2, 0, 2.0, 0.4, 2.0, BLADE); b.box(C.dark, 0, 0, 0, 0.05, 2.1, 0.05) }, [0.7, 0.5])
      plantAt(put, -4.5, 3.2)
      plantAt(put, 4.5, 3.2)
    },
  },
  playerhouse: {
    name: 'บ้านผู้เล่น', floor: 0xc49a5c, wall: 0xe6d3a8, band: 0x8a5a36,
    build(put) {
      furnishHome(put, 0xc07a70, { kitchen: true })
    },
  },
  grandpa: {
    name: 'บ้านปู่', floor: 0xc98a4c, wall: 0xe9d2a0, band: 0x8a5a36,
    build(put) {
      put(0, -3.94, 0, (b) => windowPane(b, 2.0, 0x9fd65a))
      put(-3.7, -2.7, 0, (b) => bed(b, 0x6f9a5a), [0.9, 1.1])
      put(3.4, -3.6, 0, (b) => shelf(b, 2.4, BOOKS, C.wood), [1.2, 0.3])
      put(3.6, -0.6, -90, (b) => { sofa(b, 0x8a5a36, 1.2) }, [0.6, 0.45]) // เก้าอี้โยก
      put(0.6, 0.4, 0, (b) => { rug(b, 2.6, 2, 0xc8623e, 0xe9c98a); table(b, 1.0, 0.7, C.wood, 0.5); b.box(0xc23a2a, 0, 0.5, 0, 0.3, 0.06, 0.4) }, [0.5, 0.35]) // สมุดแดงบนโต๊ะ
      put(-4.4, 1.6, 90, (b) => { cabinet(b, 1.6, C.wood); b.rb(0xc9793f, 0, 0.9, 0, 0.6, 0.36, 0.24, 0.08) }, [0.8, 0.35]) // วิทยุเก่า
      put(-2.6, 2.9, 0, (b) => crate(b, C.wood, 0xe9c96a), [0.5, 0.4])
      plantAt(put, 4.5, 3.2)
      lamps(put)
    },
  },
  barn: {
    name: 'โรงนา', floor: 0xd9b98a, wall: 0xc8553d, band: C.white,
    build(put) {
      // คอกสัตว์ 4 ช่องชิดผนังหลัง + รางอาหารยาว
      for (const x of [-3.6, -1.2, 1.2, 3.6]) put(x, -2.9, 0, (b) => { for (const s of [-1, 1]) b.box(C.wood, s * 1.1, 0, 0, 0.12, 1.1, 2.0); b.box(0xf2c84b, 0, 0, 0, 2.0, 0.08, 1.8) }, [1.15, 0.1])
      put(0, -1.3, 0, (b) => { b.box(C.wood, 0, 0, 0, 8.6, 0.4, 0.6); b.box(0xe9c96a, 0, 0.4, 0, 8.4, 0.05, 0.46) }, [4.3, 0.3])
      put(-4.0, 1.4, 0, hay, [0.7, 0.45])
      put(-4.0, 2.8, 0, hay, [0.7, 0.45])
      put(4.0, 2.6, 0, sacks, [0.8, 0.3])
      put(4.2, 0.8, -90, (b) => { b.box(C.steel, 0, 0, 0, 1.6, 0.4, 0.7); b.box(0x4fb8e0, 0, 0.4, 0, 1.4, 0.04, 0.5) }, [0.8, 0.35])
      put(2.4, 3.0, 0, (b) => barrel(b, C.wood, C.white), [0.4, 0.4])
      lamps(put)
    },
  },
  stable: {
    name: 'คอกม้า', floor: 0xc9a26b, wall: 0xb5743c, band: 0x6b4a2c,
    build(put) {
      for (const x of [-2.6, 2.6]) put(x, -2.6, 0, (b) => { for (const s of [-1, 1]) b.box(C.wood, s * 2.1, 0, 0, 0.14, 1.4, 2.6); b.box(C.wood, 0, 0.9, 1.3, 4.2, 0.14, 0.12); b.box(0xf2c84b, 0, 0, 0, 4.0, 0.08, 2.4) }, [2.1, 0.1])
      put(-4.3, 1.2, 90, (b) => { b.box(C.wood, 0, 0, 0, 2.0, 0.4, 0.6); b.box(0xe9c96a, 0, 0.4, 0, 1.8, 0.05, 0.46) }, [1.0, 0.3])
      put(4.3, 1.0, -90, (b) => { b.box(C.woodLight, 0, 0.9, 0, 1.6, 0.1, 0.4); b.rb(0x8a5a36, 0, 1.0, 0, 0.6, 0.3, 0.5, 0.12); for (const k of [-1, 1]) b.box(C.wood, k * 0.7, 0, 0, 0.1, 0.9, 0.3) }, [0.8, 0.25]) // ราวอาน
      put(-3.6, 2.9, 0, hay, [0.7, 0.45])
      put(3.4, 2.9, 0, (b) => barrel(b, C.wood, 0x4fb8e0), [0.4, 0.4])
      lamps(put)
    },
  },
  greenhouse: {
    name: 'เรือนกระจก', floor: 0xcfc8b8, wall: 0xbfeee6, band: C.white,
    build(put) {
      for (const x of [-3.2, 0, 3.2]) put(x, -3.94, 0, (b) => windowPane(b, 2.4, 0xdff8f4))
      for (const [x, c] of [[-3, 0xe5483b], [0, 0xffd43b], [3, 0x8e5bd0]] as const) {
        put(x, -2.2, 0, (b) => planterBed(b, c), [1.0, 0.5])
        put(x, 0.4, 0, (b) => planterBed(b, c), [1.0, 0.5])
      }
      put(-4.3, 2.6, 90, (b) => { table(b, 1.6, 0.6, C.woodLight, 0.8); for (const k of [-0.5, 0, 0.5]) pot(b, k, 0) }, [0.8, 0.3])
      put(4.2, 2.6, 0, (b) => barrel(b, 0x3f8fd8, 0x4fb8e0), [0.4, 0.4])
      put(2.6, 2.9, 0, sacks, [0.8, 0.3])
    },
  },
  sound: {
    name: 'ห้องเสียง', floor: 0x8a5a36, wall: 0x6a5a8a, band: C.gold, counter: [0x4a3a6a, C.woodLight, C.gold],
    build(put) {
      backIcon(put, C.gold, BLADE, 0x4a3a6a)
      for (const s of [-1, 1]) put(s * 3.4, -3.5, 0, (b) => { b.rb(0x2e2a2a, 0, 0, 0, 1.2, 1.8, 0.7, 0.1); for (const y of [0.5, 1.2]) b.q(0x565b63, 0, y, 0.36, 0.7, 0.7, 0.06, BALL_LOW) }, [0.6, 0.35]) // ลำโพง
      put(-4.3, 0.2, 90, (b) => shelf(b, 2.4, [0x2e2a2a, 0xe5483b, 0xffd43b, 0x2f8fd8], C.wood), [1.2, 0.3]) // ชั้นเทป
      put(4.3, 0.2, -90, (b) => sofa(b, 0xc8553d, 2.0), [1.0, 0.45])
      put(0, 1.4, 0, (b) => rug(b, 3.4, 2.4, 0x4a3a6a, C.gold))
      put(-3.4, 2.8, 0, (b) => { b.box(0xc23a2a, 0, 0.2, 0, 0.9, 0.7, 0.9, POST); b.box(0xf7ecd0, 0, 0.9, 0, 0.66, 0.04, 0.66, POST) }, [0.45, 0.45]) // กลอง
      lamps(put)
    },
  },
  merchant: {
    name: 'เรือพ่อค้าเร่', floor: 0xb5743c, wall: 0xd7a468, band: 0xe5483b, counter: [0xb5743c, C.cream, 0xe5483b],
    build(put) {
      backIcon(put, 0xe5483b, BLADE)
      put(-3.2, -3.6, 0, (b) => shelf(b, 2.6, [0xe5483b, 0xffd43b, 0x4fc3e8, 0xb48cf0], C.woodLight), [1.3, 0.3])
      put(3.2, -3.6, 0, (b) => shelf(b, 2.6, BASKETS, C.woodLight), [1.3, 0.3])
      for (const [x, z, c] of [[-3.8, 0.4, 0xe5483b], [3.8, 0.4, 0x8fd04a], [-3.6, 2.6, 0xffd43b], [3.6, 2.6, 0x4fc3e8]] as const) put(x, z, 0, (b) => crate(b, C.wood, c), [0.5, 0.4])
      put(0, 1.6, 0, (b) => rug(b, 3, 2.2, 0xe5483b, 0xf7e9c9))
      put(-2.2, 2.9, 0, (b) => barrel(b), [0.4, 0.4])
      lamps(put)
    },
  },
  // บ้านชาวบ้าน 10 หลัง + บ้านผู้เล่นขยาย 4 ระดับ: ผังร่วมชุดเดียว เปลี่ยนสีผนัง/ผ้าปู/ของประจำตัว
  homemaprang: home('บ้านมะปราง', 0xf7d8e0, C.pink, 0xf07ba8, 'flowers'),
  homenatee: home('บ้านนที', 0xd8e8f0, 0x3fa9e0, 0x4fa8c8, 'boat'),
  homebusaba: home('บ้านบุษบา', 0xf2e6c8, 0xb48cf0, 0xb48cf0, 'flowers'),
  homephakin: home('บ้านภาคิน', 0xe0e6d8, 0x5a8a4a, 0x6f9a5a, 'books'),
  homeploy: home('บ้านพลอย', 0xfbe6ee, 0xf46aa8, 0xff9ab8, 'desk'),
  hometham: home('บ้านธรรม', 0xe9d2a0, 0x8a5a36, 0xc8623e, 'books'),
  homeing: home('บ้านอิง', 0xe6f4e0, 0x6fc23e, 0x8fd04a, 'kitchen'),
  homeit: home('บ้านอิฐ', 0xe0d8d0, 0xc8553d, 0xd9793f, 'tools'),
  homejune: home('บ้านจูน', 0xfff3c4, 0xffc93c, 0xffd43b, 'desk'),
  homejet: home('บ้านเจ็ท', 0xd8e0f0, 0x3a4fb8, 0x4f6ad8, 'tools'),
  housea: playerHome('บ้านผู้เล่น ระดับ 1', 0xc07a70, { kitchen: false }),
  houseb: playerHome('บ้านผู้เล่น ระดับ 2', 0xc07a70, { kitchen: true }),
  housec: playerHome('บ้านผู้เล่น ระดับ 3', 0x6fa09a, { kitchen: true }),
  housed: playerHome('บ้านผู้เล่น ระดับ 4', 0xb0584a, { kitchen: true, double: true }),
}

function playerHome(name: string, cover: number, options: { kitchen: boolean; double?: boolean }): Room {
  return { name, floor: 0xc49a5c, wall: 0xe6d3a8, band: 0x8a5a36, build: (put) => furnishHome(put, cover, options) }
}

type Hobby = 'flowers' | 'boat' | 'books' | 'desk' | 'kitchen' | 'tools' | 'none'
function home(name: string, wall: number, band: number, cover: number, hobby: Hobby, living = true, big = false): Room {
  return {
    name, floor: 0xe0b070, wall, band,
    build(put) {
      put(1.2, -3.94, 0, (b) => windowPane(b, 2.2))
      put(-3.7, -2.7, 0, (b) => bed(b, cover), [big ? 1.3 : 0.9, 1.1])
      if (big) put(-2.3, -2.7, 0, (b) => bed(b, cover), [0.9, 1.1])
      put(big ? -0.9 : -1.9, -3.5, 0, (b) => { table(b, 0.6, 0.5, C.wood, 0.5); b.q(0xffe6a8, 0, 0.75, 0, 0.3, 0.4, 0.3, BLADE) }, [0.3, 0.25])
      if (hobby === 'kitchen') put(3.6, -3.5, 0, stove, [1.2, 0.35])
      if (hobby === 'books') put(3.4, -3.6, 0, (b) => shelf(b, 2.4, BOOKS, C.wood), [1.2, 0.3])
      if (hobby === 'flowers') put(3.4, -3.4, 0, (b) => flowerStand(b, FLOWERS), [1.0, 0.4])
      if (hobby === 'tools') put(3.4, -3.6, 0, (b) => shelf(b, 2.4, TOOLS, C.woodLight), [1.2, 0.3])
      if (hobby === 'desk') put(3.4, -3.3, 0, (b) => desk(b), [0.8, 0.4])
      if (hobby === 'boat') put(3.4, -3.4, 0, (b) => { b.q(C.wood, 0, 0.5, 0, 2.4, 0.5, 0.7, BALL_LOW); b.box(C.woodLight, 0, 0.7, 0, 1.8, 0.05, 0.5); for (const k of [-1, 1]) b.box(C.wood, k * 0.8, 0, 0, 0.1, 0.4, 0.6) }, [1.2, 0.4])
      put(1.4, -1.0, 0, (b) => { rug(b, 2.4, 2, band, 0xf7ecd8); diningSet(b, C.woodLight, big ? 4 : 2) }, [0.7, 0.5])
      if (living) {
        put(-2.8, 1.6, 0, (b) => sofa(b, cover, big ? 2.4 : 1.8), [big ? 1.2 : 0.9, 0.45])
        put(-2.8, 2.9, 0, (b) => table(b, 1.0, 0.5, C.woodLight, 0.4), [0.5, 0.25])
      }
      put(4.5, 1.4, -90, (b) => cabinet(b, 1.8, C.wood), [0.9, 0.35])
      if (big) put(-4.6, -0.2, 90, (b) => shelf(b, 1.6, BOOKS, C.wood), [0.8, 0.3])
      plantAt(put, 4.5, 3.2)
      lamps(put)
    },
  }
}

export const names: Record<string, string> = Object.fromEntries(Object.entries(ROOMS).map(([id, r]) => [id, r.name]))

const material = new THREE.MeshLambertMaterial({ vertexColors: true })

/** ห้องในโซนฟาร์มที่ปูลายไม้กระดานพิกเซล (พื้น, ผนัง) */
const HOME_PLANKS = ['#c49a5c', '#b98a54'] as const
const PLANKS: Record<string, readonly [floor: string, wall: string]> = { playerhouse: HOME_PLANKS, housea: HOME_PLANKS, houseb: HOME_PLANKS, housec: HOME_PLANKS, housed: HOME_PLANKS, grandpa: ['#a8743f', '#c9a96e'] }
const isHome = (id: string) => id === 'playerhouse' || /^house[a-d]$/.test(id)
const plankMaterials = new Map<string, THREE.MeshLambertMaterial>()
function plankMaterial(color: string, width: number, height: number, upright = false): THREE.MeshLambertMaterial {
  const key = `${color}/${width}x${height}/${upright}`
  let m = plankMaterials.get(key)
  if (!m) {
    const map = plankTexture(color)
    // upright = ไม้ฝาตั้งแนวดิ่ง (ผนัง)
    if (upright) { map.rotation = Math.PI / 2; map.repeat.set(height / 2, width / 2) } else map.repeat.set(width / 2, height / 2)
    plankMaterials.set(key, (m = new THREE.MeshLambertMaterial({ map })))
  }
  return m
}
/** แผ่นลายไม้บาง ๆ ทับพื้นและผนังในของห้อง */
function plankSkin(root: THREE.Group, floor: string, wall: string, sides: readonly number[], h: number): void {
  const add = (w: number, h: number, color: string, place: (m: THREE.Mesh) => void) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plankMaterial(color, w, h, color === wall && isHome(root.userData.id)))
    m.receiveShadow = true
    place(m)
    root.add(m)
  }
  add(W, D, floor, (m) => { m.rotation.x = -Math.PI / 2; m.position.y = 0.012 })
  add(W, h, wall, (m) => m.position.set(0, h / 2, -D / 2 + 0.01))
  for (const s of sides) add(D, h, wall, (m) => { m.rotation.y = (-s * Math.PI) / 2; m.position.set(s * (W / 2 - 0.01), h / 2, 0) })
}

export function make(id: string, _options: Record<string, string | number | boolean> = {}): THREE.Group {
  const room = ROOMS[id]
  if (!room) throw new RangeError(`rooms/${id}`)
  const temp = new THREE.Group()
  const solids: { at: [number, number]; half: [number, number]; rot: number }[] = []
  const put: Put = (x, z, rot, build, half) => {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.rotation.y = (rot * Math.PI) / 180
    temp.add(g)
    build(new Builder(g))
    if (half) solids.push({ at: [x, z], half, rot })
  }
  put(0, 0, 0, (b) => (isHome(id) ? homeShell(b, room.floor, room.wall) : shell(b, room.floor, room.wall, room.band)))
  if (room.counter) {
    const [body, top, icon] = room.counter
    put(0, -1.6, 0, (b) => counter(b, body, top, icon), [1.7, 0.45])
  }
  room.build(put)
  const mesh = new THREE.Mesh(mergeTree(temp), material)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.name = 'room'
  const root = new THREE.Group()
  root.name = `rooms/${id}`
  root.add(mesh)
  root.userData.id = id
  const planks = PLANKS[id]
  if (planks && typeof document !== 'undefined') plankSkin(root, planks[0], planks[1], isHome(id) ? [-1] : [-1, 1], isHome(id) ? 1.25 : 1.5)
  root.userData = { id, options: {}, size: { width: W, depth: D, height: H }, anchors: { exit: [0, 0, 3.2], counter: [0, 0, -1.6] }, solids, kind: 'room' }
  return root
}

export function dispose(root: THREE.Object3D): void {
  root.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
  root.removeFromParent()
}
