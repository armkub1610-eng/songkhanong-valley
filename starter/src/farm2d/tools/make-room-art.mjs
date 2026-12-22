// ของในห้องที่วาดเอง → art-made/props/<ชื่อ>.png (1 พิกเซลเกม = 6 px พื้นโปร่ง) แล้วรัน cut.mjs ต่อ
// ใช้: node src/farm2d/tools/make-room-art.mjs [แผ่นตรวจ.png]
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1800, height: 900 } })
await page.addScriptTag({ content: readFileSync(new URL('draw-kit.js', import.meta.url), 'utf8') })
const out = await page.evaluate(() => {
  const { rnd, setSeed, pixels, poly, curve, oval, box, clip, beam, up, trim, WOOD } = K
  const TAU = Math.PI * 2
  const leaf = (g, x, y, a, l, w, c) => oval(g, x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2, l / 2, w / 2, c, null, 1, a)
  /** ดอกบาน 5 กลีบ */
  const bloom = (g, x, y, r, p, eye = '#f6cf4a') => { oval(g, x, y, r + 0.7, r + 0.7, p[0]); for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - 1.57; oval(g, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.5, p[k === 0 || k === 4 ? 2 : 1]) } oval(g, x, y, r * 0.3, r * 0.3, eye) }
  const tulip = (g, x, y, p) => { oval(g, x, y, 3.1, 3.7, p[0]); poly(g, [[x - 2.6, y - 0.5], [x - 2.5, y - 4], [x - 1, y - 2.2], [x, y - 4.6], [x + 1, y - 2.2], [x + 2.5, y - 4], [x + 2.6, y - 0.5], [x, y + 3]], p[1]); oval(g, x - 1, y - 0.6, 0.9, 2.3, p[2]) }
  const candle = (g, x, y, h, w = 3.6) => { box(g, x - w / 2 - 0.6, y - h - 0.6, w + 1.2, h + 0.6, '#a98a5a', 1); box(g, x - w / 2, y - h, w, h, '#efe0b8', 0.6); box(g, x - w / 2, y - h, w * 0.4, h, '#fff8e0', 0.4); box(g, x - 0.4, y - h - 2, 0.8, 2, '#4a3020'); oval(g, x, y - h - 4.2, 2, 3.2, '#e8781c'); oval(g, x, y - h - 3.6, 1.1, 2.1, '#ffe27a') }
  const PINK = ['#8e3560', '#e5749f', '#fbb8cf'], WHITE = ['#a58f78', '#f3e6d2', '#ffffff'], GOLD = ['#9a6312', '#f0b62c', '#ffe57e'], REDS = ['#7c1a22', '#d83a36', '#f78268'], LILAC = ['#5b3f86', '#a07fd0', '#d7bff0']
  const GREEN = ['#24491f', '#3f7a2c', '#6aa838', '#a2cf52']

  // แท่นพิธีไม้: โต๊ะลิ้นชัก ผ้าคาดกลาง ซุ้มโค้งดอกไม้ เทียนสองข้าง
  const altar = () => pixels(80, 88, (g) => {
    setSeed(12)
    const [cx, top, y] = [40, 52, 86]
    // ซุ้มโค้งไม้หลังแท่น
    curve(g, [[13, top], [12, 6], [cx, 6], [68, 6], [67, top]], WOOD[0], 6); curve(g, [[13, top], [12, 6], [cx, 6], [68, 6], [67, top]], WOOD[2], 4); curve(g, [[12, top], [11, 5], [cx, 5]], WOOD[3], 1.2)
    const arc = Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = 1 - t; const q = t < 0.5 ? [[13, top - 6], [12, 6], [cx, 6]] : [[cx, 6], [68, 6], [67, top - 6]], k = t < 0.5 ? t * 2 : t * 2 - 1; return [0, 1].map((n) => (1 - k) ** 2 * q[0][n] + 2 * k * (1 - k) * q[1][n] + k * k * q[2][n]).concat(u) })
    for (const [x, v] of arc) for (let k = 0; k < 5; k++) leaf(g, x, v, rnd() * TAU, 6, 2.6, GREEN[1 + Math.floor(rnd() * 3)])
    arc.forEach(([x, v], i) => { if (i % 3 === 0) bloom(g, x + (rnd() - 0.5) * 2, v + (rnd() - 0.5) * 2, 3.3, [PINK, WHITE, LILAC][(i / 3) % 3]) })
    // ตัวแท่น
    box(g, 5, top + 5, 70, y - top - 5, WOOD[0]); box(g, 6, top + 6, 68, y - top - 9, WOOD[1])
    for (const x of [8, 53]) { box(g, x, top + 10, 19, 19, WOOD[0]); box(g, x + 1, top + 11, 17, 17, WOOD[2]); box(g, x + 1, top + 11, 17, 2, WOOD[3]); box(g, x + 4, top + 14, 11, 11, WOOD[1]); box(g, x + 5, top + 15, 9, 9, '#ad6f34') }
    for (const x of [5, 70]) beam(g, x, top + 5, 5, y - top - 5)
    beam(g, 2, top, 76, 7); box(g, 3, top - 4, 74, 5, WOOD[0], 1); box(g, 4, top - 3.4, 72, 3.6, WOOD[3], 1)
    // ผ้าคาดสีครีมขอบน้ำเงิน ลายดอกเดซี่
    poly(g, [[28, top - 4], [52, top - 4], [53, top + 24], [40, top + 30], [27, top + 24]], '#5f6f9e'); poly(g, [[29.5, top - 4], [50.5, top - 4], [51, top + 22.5], [40, top + 27.6], [29, top + 22.5]], '#f7ecd2'); box(g, 29.5, top - 3.6, 21, 3.4, '#fffaf0'); poly(g, [[46, top + 1], [50.6, top + 1], [51, top + 22.5], [47, top + 24]], '#dccdaa')
    bloom(g, 40, top + 13, 5, WHITE); for (const a of [2.4, 0.75]) leaf(g, 40, top + 18, a, 7, 3, GREEN[2])
    // บนแท่น: แจกันดอกไม้กลาง เทียนสองข้าง
    oval(g, 40, top - 7, 6, 5.4, '#33548a'); oval(g, 39, top - 7.6, 4.8, 4.2, '#5f8bc4'); oval(g, 37.4, top - 9, 1.5, 1.5, '#cfe3f7')
    for (let k = 0; k < 22; k++) leaf(g, 40, top - 13, -0.1 - rnd() * 2.95, 7 + rnd() * 9, 3, GREEN[1 + Math.floor(rnd() * 3)])
    ;[[30, -18, PINK], [49, -18, GOLD], [35, -24, WHITE], [45, -25, PINK], [40, -17, REDS], [40, -29, GOLD]].forEach(([x, v, p]) => bloom(g, x, top + v, 3.9, p))
    for (const [x, h] of [[15, 13], [22, 9], [58, 9], [65, 13]]) { oval(g, x, top - 3, 4, 1.8, '#8a5a1c'); oval(g, x, top - 3.6, 3.4, 1.3, '#e2b04a'); candle(g, x, top - 3.6, h) }
  })

  // พวงดอกไม้แห้ง: คานไม้แขวนพวงหรีด 2 พวง กับช่อลาเวนเดอร์และข้าวสาลีห้อยหัว
  const garlands = () => pixels(100, 62, (g) => {
    setSeed(31)
    const wreath = (x, y, r, ps, bow) => {
      curve(g, [[x, 6], [x, y - r]], '#8a6a3c', 1.4)
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x, y, r - 1.5 + k * 1.6, 0, TAU); g.strokeStyle = ['#4f3018', '#8a5a2c', '#b98546'][k]; g.lineWidth = 1.9; g.stroke() }
      for (let k = 0; k < 52; k++) { const a = rnd() * TAU, q = r + (rnd() - 0.5) * 5; leaf(g, x + Math.cos(a) * q, y + Math.sin(a) * q, a + 1.57 + (rnd() - 0.5) * 1.5, 6, 2.5, ['#5d6b34', '#7f8c45', '#a9ad62', '#c9bd7a'][Math.floor(rnd() * 4)]) }
      for (let k = 0; k < 9; k++) { const a = k * TAU / 9 + 0.35; if (Math.sin(a) > 0.86) continue; bloom(g, x + Math.cos(a) * r, y + Math.sin(a) * r, k % 2 ? 2.7 : 3.5, ps[k % ps.length], '#8a4f22') }
      for (const s of [-1, 1]) { poly(g, [[x, y + r], [x + s * 7, y + r - 4], [x + s * 7, y + r + 3.6]], bow[0]); poly(g, [[x, y + r], [x + s * 6, y + r - 2.6], [x + s * 6, y + r + 2.2]], bow[1]); poly(g, [[x, y + r], [x + s * 5, y + r + 9], [x + s * 1.6, y + r + 9]], bow[s < 0 ? 1 : 0]) }
      oval(g, x, y + r, 1.8, 1.8, bow[1], bow[0], 0.7)
    }
    const DRY = [['#8a4a52', '#cf8a8a', '#efc0b4'], ['#98703a', '#e3bd72', '#f8e2aa'], ['#6a5580', '#a792bd', '#d3c4de'], ['#9a7f64', '#ecdcc0', '#fff8e6']]
    const sheaf = (x, len, col, tip) => {
      for (let k = -4; k <= 4; k++) { const ex = x + k * 1.9, ey = 10 + len - Math.abs(k) * 1.6; curve(g, [[x + k * 0.5, 8], [x + k * 0.6, 20], [ex, ey - 9]], '#7f8048', 1.1); for (let q = 0; q < 6; q++) for (const s of [-1, 1]) oval(g, ex + s * 0.9, ey - 9 + q * 1.8, 1.15, 1.5, col[(q + (s > 0 ? 1 : 0) + Math.abs(k)) % 3]); if (tip) curve(g, [[ex, ey + 1], [ex + k * 0.3, ey + 4]], col[2], 0.6) }
      box(g, x - 3.6, 13, 7.2, 3, '#7a2f2c', 1); box(g, x - 3.6, 13, 7.2, 1.2, '#c9564a', 1)
    }
    sheaf(13, 36, ['#6d55a0', '#927ac4', '#b9a5de'], false); sheaf(50, 40, ['#b07a20', '#dca63a', '#f6d579'], true); sheaf(87, 36, ['#a34a5e', '#d77a86', '#f3b1ac'], false)
    wreath(30, 32, 12, [DRY[0], DRY[1], DRY[3]], ['#7a2f2c', '#c9564a']); wreath(70, 32, 12, [DRY[2], DRY[3], DRY[1]], ['#33548a', '#6b93c9'])
    beam(g, 1, 3, 98, 6)
    for (const x of [4, 94]) { oval(g, x + 1, 6, 1.6, 1.6, '#3a332f'); oval(g, x + 0.6, 5.6, 0.7, 0.7, '#a59b90') }
  })

  // แผงทิวลิป: ชั้นไม้ 2 ขั้น ถังสังกะสีและกระถางทิวลิปหลายสี
  const tulips = () => pixels(96, 74, (g) => {
    setSeed(77)
    const pot = (x, y, p, tin) => {
      for (let k = 0; k < 9; k++) { const a = -0.45 - rnd() * 2.25; leaf(g, x + (rnd() - 0.5) * 6, y - 11, a, 12 + rnd() * 5, 3, GREEN[1 + Math.floor(rnd() * 3)]) }
      const heads = [[-6.4, -21], [0, -24], [6.4, -21], [-3.3, -17], [3.4, -17.4]]
      for (const [u, v] of heads) curve(g, [[x + u * 0.4, y - 9], [x + u, y + v + 3]], GREEN[2], 1.2)
      for (const [u, v] of heads) tulip(g, x + u, y + v, p)
      const c = tin ? ['#54606e', '#8f9dab', '#d5dee6'] : ['#7c3517', '#c2652e', '#ec9a5c']
      poly(g, [[x - 7.6, y - 11], [x + 7.6, y - 11], [x + 5.8, y], [x - 5.8, y]], c[0]); poly(g, [[x - 6.6, y - 10], [x + 6.6, y - 10], [x + 5, y - 1], [x - 5, y - 1]], c[1]); poly(g, [[x - 5.6, y - 10], [x - 2.6, y - 10], [x - 2.4, y - 1], [x - 4.4, y - 1]], c[2])
      box(g, x - 8.2, y - 12.4, 16.4, 3.2, c[0], 1); box(g, x - 7.4, y - 11.8, 14.8, 1.8, c[2], 0.8)
    }
    const Y = ['#9a6a10', '#f4bf2e', '#ffe98c'], O = ['#93400f', '#ee7f2c', '#ffbf7a']
    beam(g, 5, 30, 4, 42); beam(g, 87, 30, 4, 42)
    box(g, 8, 44, 80, 22, '#4a2814'); box(g, 9, 45, 78, 20, '#7a4522'); for (let x = 14; x < 86; x += 9) box(g, x, 45, 1, 20, '#5a3018')
    beam(g, 3, 40, 90, 6)
    ;[[16, REDS, 1], [37, WHITE, 0], [59, PINK, 1], [80, LILAC, 0]].forEach(([x, p, t]) => pot(x, 41, p, t))
    beam(g, 0.5, 66, 95, 6.5)
    ;[[13, Y, 0], [31, PINK, 1], [48, REDS, 0], [65, O, 1], [83, WHITE, 0]].forEach(([x, p, t]) => pot(x, 67.5, p, t))
  })

  // ลังเหยือกน้ำผึ้ง: ไม้ระแนง เหยือกแก้ว 4 ใบฝาผ้าลายตาราง ไม้ตักน้ำผึ้ง
  const honey = () => pixels(44, 40, (g) => {
    setSeed(5)
    const jar = (x, y, cloth) => {
      oval(g, x, y - 5, 5.2, 6.6, '#7a4408'); box(g, x - 5.2, y - 9, 10.4, 11, '#7a4408', 2.6); box(g, x - 4.3, y - 9.4, 8.6, 10.6, '#e08f12', 2.2); box(g, x - 4.3, y - 9.4, 3.6, 10.6, '#f9b934', 2); box(g, x - 3.4, y - 8.6, 1.2, 7, '#fff0b0', 0.6); box(g, x - 4.3, y - 1.6, 8.6, 2.8, '#b9670a', 1)
      poly(g, [[x - 5.6, y - 9], [x - 4.4, y - 13.4], [x + 4.4, y - 13.4], [x + 5.6, y - 9], [x + 3, y - 10], [x, y - 8.6], [x - 3, y - 10]], cloth[0]); poly(g, [[x - 4.6, y - 9.8], [x - 3.8, y - 12.7], [x + 3.8, y - 12.7], [x + 4.6, y - 9.8], [x, y - 9.6]], cloth[1]); for (const u of [-2.6, 0.2, 3]) box(g, x + u - 0.6, y - 12.7, 1.2, 3, cloth[2]); box(g, x - 4.6, y - 10.4, 9.2, 0.9, '#8a5a1c')
    }
    const RED = ['#8a2a22', '#e8584a', '#fff0dc'], BLU = ['#2f4a80', '#6b93c9', '#f2f6fb']
    curve(g, [[30, 18], [37, 3]], '#5a3018', 3); curve(g, [[30, 18], [37, 3]], '#d99a4c', 1.6)
    box(g, 3, 17, 38, 8, '#4a2814')
    jar(10, 20, RED); jar(22, 18.6, BLU); jar(34, 20, RED); jar(16, 25, BLU); jar(28, 25, RED)
    for (const y of [22, 28.4]) beam(g, 2, y, 40, 6)
    box(g, 2.6, 34, 38.8, 4, '#4a2814'); beam(g, 2, 34, 40, 4.6)
    for (const x of [1, 38.4]) { beam(g, x, 20.4, 4.6, 18.4); for (const y of [25, 31.4]) oval(g, x + 2.3, y, 0.7, 0.7, '#3a332f') }
    // ตรารวงผึ้งบนลัง
    const hex = (x, y, r, c) => poly(g, Array.from({ length: 6 }, (_, k) => [x + Math.cos(k * TAU / 6) * r, y + Math.sin(k * TAU / 6) * r]), c)
    for (const [x, y] of [[17.6, 28.4], [22, 25.9], [22, 30.9], [26.4, 28.4]]) { hex(x, y, 3.1, '#7a4408'); hex(x, y, 2.2, '#ffc53a') }
  })

  // ---- เฟอร์นิเจอร์บ้านและร้าน ----
  const TOP = '#f0c284', DARK = '#4a2814'
  /** แผ่นไม้มองเฉียง: ผิวบนสว่าง ขอบหน้าเข้ม */
  const slab = (g, x, y, w, d, t = 3) => { box(g, x, y, w, d + t, WOOD[0], 1); box(g, x + 0.8, y + 0.7, w - 1.6, d, WOOD[2], 0.6); box(g, x + 0.8, y + 0.7, w - 1.6, 1.3, TOP, 0.4); for (let k = 0; k < (w * d) / 60; k++) box(g, x + 3 + rnd() * (w - 12), y + 2.4 + rnd() * Math.max(0, d - 3.4), 4 + rnd() * 5, 0.7, WOOD[1]); box(g, x + 0.8, y + d + 0.6, w - 1.6, t - 1.3, WOOD[1]) }
  const legs = (g, xs, y0, y1, w = 4) => xs.forEach((x) => beam(g, x, y0, w, y1 - y0))
  const vase = (g, x, y, ps, r = 3, c = ['#33548a', '#5f8bc4', '#cfe3f7'], s = 1) => { for (let k = 0; k < 16; k++) leaf(g, x, y - 6 * s, -0.1 - rnd() * 2.95, (6 + rnd() * 6) * s, 2.5, GREEN[1 + Math.floor(rnd() * 3)]); [[-6, -11], [6, -11], [-3, -16], [3.4, -15.4], [0, -10.6]].forEach(([u, v], i) => bloom(g, x + u * s, y + v * s, r, ps[i % ps.length])); oval(g, x, y - 3.4, 4 * s, 3.8 * s, c[0]); oval(g, x - 0.4, y - 3.8, 3.1 * s, 2.9 * s, c[1]); oval(g, x - 1.5, y - 4.8, 1, 1, c[2]) }
  /** หมอนลายตาราง */
  const check = (g, x, y, w, h, a, b) => { box(g, x, y, w, h, a, 1); for (let i = 0; i < w - 1; i += 3) for (let j = 0; j < h - 1; j += 3) if ((i + j) % 6 === 0) box(g, x + i, y + j, Math.min(3, w - i), Math.min(3, h - j), b) }
  const chairSide = (g, x, y, s) => { const f = (u, w) => (s > 0 ? x + u : x - u - w); beam(g, f(0, 4), y - 38, 4, 38); beam(g, f(13, 3.6), y - 16, 3.6, 15); slab(g, f(0, 17), y - 21, 17, 5, 2.6); check(g, f(4, 12), y - 21.6, 12, 4.6, '#d8574a', '#f8e6cf'); for (const v of [-35, -29]) beam(g, f(3, 4), y + v, 4, 3) }
  const table = () => pixels(90, 66, (g) => {
    setSeed(1); chairSide(g, 1, 63, 1); chairSide(g, 89, 63, -1)
    legs(g, [21, 64], 40, 65, 5); box(g, 26, 43, 38, 4, DARK); slab(g, 17, 24, 56, 17, 4)
    check(g, 35, 24, 20, 23, '#6b93c9', '#f7f2e2'); box(g, 34.4, 46.4, 21.2, 1.4, '#33548a'); vase(g, 45, 33, [REDS, WHITE, GOLD], 3.4)
  })
  const stool = (g, x, y, h) => { legs(g, [x - 5.6, x + 2.6], y - h + 3, y, 3); box(g, x - 4, y - h * 0.4, 8, 2, WOOD[1]); oval(g, x, y - h + 2, 7.2, 3.6, WOOD[0]); oval(g, x, y - h + 1.2, 6.4, 2.7, WOOD[2]); oval(g, x - 1, y - h + 0.6, 4.6, 1.6, TOP) }
  const diner = () => pixels(70, 54, (g) => {
    setSeed(2); stool(g, 9, 46, 21); stool(g, 61, 46, 21); legs(g, [16, 49], 30, 53, 5); slab(g, 11, 17, 48, 13, 4)
    check(g, 13, 17.8, 44, 11.6, '#d8574a', '#fbf0dc'); poly(g, [[13, 29], [57, 29], [57, 33], [46, 35.6], [35, 33], [24, 35.6], [13, 33]], '#b8443a'); poly(g, [[13, 29], [57, 29], [57, 31], [46, 33.6], [35, 31], [24, 33.6], [13, 31]], '#f3dcc4')
    for (const [x, c] of [[26, ['#5c6a78', '#dfe7ec']], [44, ['#7c1a22', '#d83a36']]]) { box(g, x - 2.6, 15, 5.2, 8, c[0], 1.4); box(g, x - 1.9, 15.8, 3.4, 6.4, c[1], 1); box(g, x - 1.6, 13.6, 3.2, 2.2, '#8d969e', 0.8) }
    vase(g, 35, 24, [GOLD, WHITE], 2.8)
  })
  const books = (g, x0, x1, y, h, gap = 0.1) => { const C = ['#b8443a', '#3b5a94', '#4d8a4a', '#d9a03a', '#7c5a9c', '#e6d3ae', '#2f7f86', '#a3582c']; for (let x = x0; x < x1 - 2;) { const w = 2.4 + rnd() * 1.8, k = h * (0.76 + rnd() * 0.24), c = C[Math.floor(rnd() * C.length)]; if (rnd() < gap) { x += 2; continue } if (x + w > x1) break; box(g, x, y - k, w, k, K.mix(c, '#2a1a14', 0.45)); box(g, x + 0.3, y - k + 0.3, w - 1, k - 0.3, c); box(g, x + 0.3, y - k + 0.3, 0.7, k - 0.3, K.mix(c, '#ffffff', 0.35)); box(g, x + 0.4, y - k + 2, w - 1.2, 0.9, '#f3dfa6'); x += w } }
  const cube = (g, x, y, w, h) => { box(g, x, y, w, h, WOOD[0]); box(g, x + 1.4, y + 1.4, w - 2.8, h - 2.8, '#3a2012') }
  const shelf = () => pixels(82, 44, (g) => {
    setSeed(3); legs(g, [3, 74], 38, 43, 5); slab(g, 1, 14, 80, 4, 3); box(g, 3, 20, 76, 20, WOOD[1]); for (const x of [4, 29, 54]) cube(g, x, 21, 24, 18)
    books(g, 6, 27, 37.4, 13); check(g, 32, 26, 18, 11.4, '#c98f45', '#e8bf74'); box(g, 32, 26, 18, 2, '#8a5a24'); oval(g, 41, 30.4, 2.4, 1.2, '#5a3018'); books(g, 56, 67, 37.4, 12); oval(g, 71.6, 34, 3.6, 3.6, '#7c3517'); oval(g, 71, 33.4, 2.7, 2.7, '#d9783c')
    // วิทยุไม้ กับกระถางเฟิร์น
    box(g, 9, 3, 20, 11.6, WOOD[0], 2.6); box(g, 10, 4, 18, 9.6, '#a5602e', 2); box(g, 11, 4.6, 16, 1, WOOD[3]); oval(g, 15.4, 9.4, 3.2, 3.2, '#5a3018'); oval(g, 15.4, 9.4, 2.2, 2.2, '#e0bf86'); box(g, 20.4, 6.6, 6, 2.6, '#fff0c0'); oval(g, 22, 11.4, 0.9, 0.9, '#ffe9b8'); oval(g, 25, 11.4, 0.9, 0.9, '#ffe9b8')
    for (let k = 0; k < 24; k++) { const a = -0.1 - rnd() * 2.95, l = 8 + rnd() * 6; curve(g, [[64, 9], [64 + Math.cos(a) * l * 0.7, 9 + Math.sin(a) * l], [64 + Math.cos(a) * l * 1.25, 10 + Math.sin(a) * l * 0.4]], GREEN[1 + Math.floor(rnd() * 3)], 1.7) } poly(g, [[59, 8], [69, 8], [67.4, 15], [60.6, 15]], '#7c3517'); poly(g, [[60, 8.8], [68, 8.8], [66.6, 14.2], [61.2, 14.2]], '#c2652e'); box(g, 61, 9.4, 1.6, 4, '#ec9a5c')
  })
  const night = () => pixels(26, 45, (g) => { setSeed(4); legs(g, [3, 19], 38, 44, 4); slab(g, 1, 18, 24, 4, 3); box(g, 3, 24, 20, 16, WOOD[0]); for (const y of [25, 32.6]) { box(g, 4, y, 18, 6.6, WOOD[2]); box(g, 4, y, 18, 1.2, WOOD[3]); oval(g, 13, y + 3.6, 1.4, 1.4, '#5a3018'); oval(g, 12.7, y + 3.2, 0.7, 0.7, '#ffe08a') } box(g, 11.4, 11, 3.2, 9, '#8a5a1c'); oval(g, 13, 20, 4.6, 1.8, '#8a5a1c'); oval(g, 13, 19.4, 3.8, 1.2, '#e2b04a'); poly(g, [[8.6, 1.4], [17.4, 1.4], [21, 12.4], [5, 12.4]], '#a8602a'); poly(g, [[9.4, 2.2], [16.6, 2.2], [19.8, 11.6], [6.2, 11.6]], '#ffd98a'); poly(g, [[9.4, 2.2], [12, 2.2], [10.6, 11.6], [6.2, 11.6]], '#fff4cc'); box(g, 5.6, 10.6, 14.8, 1.2, '#e08f4a') })
  /** เคาน์เตอร์ร้าน: แผงไม้กรอบสีครีม ท็อปไม้หนา */
  const front = (g, y, h) => { box(g, 3, y, 120, h, WOOD[0]); box(g, 4, y, 118, h - 1, '#a5602e'); for (let k = 0; k < 5; k++) { const x = 6 + k * 23.2; box(g, x, y + 5, 21, h - 12, WOOD[0]); box(g, x + 1, y + 6, 19, h - 14, '#c98a4a'); box(g, x + 1, y + 6, 19, 1.4, WOOD[3]); box(g, x + 4, y + 9, 13, h - 20, '#a96c34'); box(g, x + 4, y + 9, 13, 1, '#7a4522') } box(g, 3, y + h - 5, 120, 5, DARK); box(g, 4, y + h - 5, 118, 1.6, WOOD[1]) }
  const counterTop = (g, y) => { slab(g, 0.5, y, 125, 7, 4) }
  const till = () => pixels(126, 50, (g) => { setSeed(5); front(g, 17, 32); counterTop(g, 9)
    box(g, 88, 1, 19, 12, '#5a2f1c', 1.6); box(g, 89, 2, 17, 10, '#b8443a', 1.2); box(g, 91, 0.6, 13, 4, '#33302e', 0.8); box(g, 92, 1.4, 11, 2.2, '#bfe8b0'); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) box(g, 91.4 + i * 3.4, 6 + j * 2.6, 2.4, 1.6, '#fff0d0') // เครื่องคิดเงิน
    poly(g, [[22, 13], [25, 5.4], [31, 5.4], [34, 13]], '#8a5a1c'); poly(g, [[23.4, 12.2], [26, 6], [30, 6], [32.6, 12.2]], '#e8bf4a'); oval(g, 28, 4.6, 1.6, 1.6, '#8a5a1c') }) // กระดิ่ง
  const bar = () => pixels(128, 78, (g) => { setSeed(6); front(g, 45, 32); counterTop(g, 36)
    for (const [x, c] of [[8, ['#d9a21c', '#ffd95a']], [22, ['#c9501c', '#ff9a4a']], [36, ['#b02a3c', '#f0657a']]]) { box(g, x - 5, 16, 11, 20, '#6d7a84', 2); box(g, x - 4, 17, 9, 15, '#eef6f8', 1.4); box(g, x - 4, 20, 9, 12, c[0]); box(g, x - 4, 20, 3.4, 12, c[1]); box(g, x - 5.4, 13.6, 11.8, 3.4, '#8a5a24', 1.4); oval(g, x + 0.5, 13, 1.6, 1.4, '#e2b04a'); box(g, x - 5.4, 32, 11.8, 6, '#5a4a40', 1); box(g, x - 1, 33, 3, 3.6, '#d5dee6', 0.6) }
    // ชั้นขนม ถาดเค้ก และแก้ว
    oval(g, 64, 38, 12, 3.6, '#8a7a6a'); oval(g, 64, 37.2, 11, 2.7, '#fff6e6'); oval(g, 64, 33, 8, 3, '#7a3d1c'); box(g, 56, 29, 16, 4.6, '#b8703a'); box(g, 56, 31, 16, 1.4, '#fff0dc'); oval(g, 64, 29, 8, 3, '#ffe3e8'); for (const u of [-5, 0, 5]) oval(g, 64 + u, 28 - (u ? 0 : 0.8), 1.5, 1.5, '#d83a36')
    for (const x of [86, 94, 102]) { box(g, x, 30, 6, 8.6, '#5f8bc4', 1); box(g, x + 0.7, 30.6, 4.4, 7.4, '#f4f8fb', 0.8); box(g, x + 0.7, 33, 4.4, 1.6, '#6b93c9') } vase(g, 117, 40, [GOLD, WHITE, REDS], 2.8) })
  const cafe = () => pixels(96, 56, (g) => { setSeed(7)
    const chair = (x) => { g.beginPath(); g.ellipse(x, 24, 11.4, 14, 0, Math.PI, 0); g.lineTo(x + 11.4, 36); g.lineTo(x - 11.4, 36); g.closePath(); g.fillStyle = '#6b421c'; g.fill(); g.beginPath(); g.ellipse(x, 24, 9.8, 12.4, 0, Math.PI, 0); g.lineTo(x + 9.8, 35); g.lineTo(x - 9.8, 35); g.closePath(); g.fillStyle = '#c98f45'; g.fill(); for (let y = 14; y < 34; y += 3) for (let k = -3; k <= 3; k++) if (Math.hypot(k * 2.8 / 9, (y - 24) / 12) < 0.95 || y > 24) box(g, x + k * 2.8 - 0.9 + (y % 2) * 1.2, y, 1.6, 1.5, '#f0c67c'); legs(g, [x - 10, x + 7], 40, 54, 3); oval(g, x, 38, 11.4, 4.4, '#6b421c'); oval(g, x, 36.8, 10.4, 3.6, '#4f79b4'); oval(g, x - 1, 36, 8, 2.2, '#8fb3de') }
    chair(13); chair(83); box(g, 45, 34, 6, 18, WOOD[0]); box(g, 46, 34, 2.4, 18, WOOD[2]); oval(g, 48, 52, 11, 3, WOOD[0]); oval(g, 48, 51.2, 10, 2.2, WOOD[2]); oval(g, 48, 30, 23, 7.8, WOOD[0]); oval(g, 48, 28.4, 22, 6.8, WOOD[2]); oval(g, 47, 27.6, 19, 5, TOP)
    vase(g, 48, 29, [PINK, WHITE, LILAC], 3); for (const x of [34, 61]) { oval(g, x, 29.6, 4, 1.6, '#8fa3b4'); oval(g, x, 29, 3.4, 1.2, '#ffffff'); box(g, x - 2, 25.4, 4, 3.4, '#f4f8fb', 1); oval(g, x, 25.6, 1.9, 0.7, '#7a4522') } })

  // ---- โรงตีเหล็ก ช่างไม้ ----
  const brick = (g, x0, y0, w, h, C = ['#a34a34', '#b85a3e', '#c96c4a'], S0 = '#5c4038') => clip(g, () => { g.beginPath(); g.rect(x0, y0, w, h) }, () => { box(g, x0, y0, w, h, S0); for (let y = y0, r = 0; y < y0 + h; y += 5, r++) for (let x = x0 - (r % 2) * 5; x < x0 + w; x += 10) { box(g, x + 0.4, y + 0.4, 9.2, 4.2, C[Math.floor(rnd() * C.length)], 0.6); box(g, x + 0.6, y + 0.4, 8.6, 1, '#e2926c') } })
  const fire = (g, x, y, s) => { for (const [c, k] of [['#c43a12', 1], ['#f07a1c', 0.78], ['#ffc53a', 0.52], ['#fff3b0', 0.26]]) { g.beginPath(); g.moveTo(x - 13 * s * k, y); g.quadraticCurveTo(x - 14 * s * k, y - 10 * s * k, x - 7 * s * k, y - 15 * s * k); g.quadraticCurveTo(x - 6 * s * k, y - 9 * s * k, x - 3 * s * k, y - 9 * s * k); g.quadraticCurveTo(x - 3 * s * k, y - 19 * s * k, x + 2 * s * k, y - 24 * s * k); g.quadraticCurveTo(x + 3 * s * k, y - 14 * s * k, x + 7 * s * k, y - 12 * s * k); g.quadraticCurveTo(x + 9 * s * k, y - 14 * s * k, x + 9 * s * k, y - 17 * s * k); g.quadraticCurveTo(x + 15 * s * k, y - 8 * s * k, x + 13 * s * k, y); g.closePath(); g.fillStyle = c; g.fill() } }
  const ember = (g, x0, x1, y) => { for (let x = x0; x < x1; x += 4.4) { oval(g, x, y, 3.4, 2.6, '#2f2422'); oval(g, x - 0.4, y - 0.4, 2.2, 1.6, rnd() < 0.5 ? '#d8481c' : '#6b2a1c'); oval(g, x - 0.6, y - 0.8, 1, 0.8, '#ffb24a') } }
  const forge = () => pixels(88, 116, (g) => { setSeed(8)
    brick(g, 26, 0, 36, 24); box(g, 22, 0, 44, 6, '#8d8178', 1); box(g, 23, 0.6, 42, 2.4, '#c4b8aa')
    clip(g, () => { g.beginPath(); g.moveTo(26, 20); g.lineTo(62, 20); g.lineTo(82, 44); g.lineTo(82, 70); g.lineTo(6, 70); g.lineTo(6, 44); g.closePath() }, () => brick(g, 4, 18, 82, 54)); curve(g, [[26, 20], [6, 44], [6, 70]], '#5c4038', 1.4); curve(g, [[62, 20], [82, 44], [82, 70]], '#5c4038', 1.4)
    g.beginPath(); g.arc(44, 52, 23, Math.PI, 0); g.lineTo(67, 74); g.lineTo(21, 74); g.closePath(); g.fillStyle = '#8d8178'; g.fill(); for (let k = 0; k <= 10; k++) { const a = Math.PI + (k / 10) * Math.PI; curve(g, [[44 + Math.cos(a) * 18, 52 + Math.sin(a) * 18], [44 + Math.cos(a) * 23, 52 + Math.sin(a) * 23]], '#5a4e48', 1) } g.beginPath(); g.arc(44, 52, 21, Math.PI * 1.05, Math.PI * 1.7); g.strokeStyle = '#c4b8aa'; g.lineWidth = 1.6; g.stroke()
    g.beginPath(); g.arc(44, 52, 18, Math.PI, 0); g.lineTo(62, 74); g.lineTo(26, 74); g.closePath(); g.fillStyle = '#2a1716'; g.fill(); oval(g, 44, 62, 15, 13, '#6b2414'); fire(g, 44, 70, 1.15); ember(g, 29, 62, 71)
    box(g, 1, 73, 86, 9, '#5a4e48', 1); box(g, 2, 74, 84, 4, '#c4b8aa', 1); box(g, 2, 78, 84, 3, '#8d8178'); brick(g, 4, 82, 80, 33); g.beginPath(); g.arc(44, 100, 13, Math.PI, 0); g.lineTo(57, 115); g.lineTo(31, 115); g.closePath(); g.fillStyle = '#2a1716'; g.fill(); for (const [x, y] of [[36, 112], [42, 112], [48, 112], [53, 112], [39, 107], [45, 107], [50, 107.4]]) { oval(g, x, y, 3.4, 3.4, '#5a3018'); oval(g, x, y, 2.5, 2.5, '#d9a562'); oval(g, x, y, 1, 1, '#96592b') } })
  const STEEL = ['#2f353c', '#5c6772', '#8f9ba7', '#d5dee6']
  const anvil = () => pixels(56, 50, (g) => { setSeed(9); poly(g, [[12, 28], [44, 28], [47, 49], [9, 49]], WOOD[0]); poly(g, [[13, 29], [43, 29], [45.6, 48], [10.4, 48]], WOOD[1]); for (let k = 0; k < 7; k++) curve(g, [[15 + k * 4.4, 30], [14 + k * 4.8, 47]], k % 2 ? WOOD[2] : WOOD[0], 1.3); oval(g, 28, 28, 16, 4.6, WOOD[0]); oval(g, 28, 27.4, 15, 3.8, WOOD[3]); g.beginPath(); g.ellipse(28, 27.4, 9, 2.2, 0, 0, TAU); g.strokeStyle = WOOD[1]; g.lineWidth = 0.9; g.stroke(); box(g, 9.6, 38, 36.8, 3, STEEL[1])
    poly(g, [[18, 27.6], [21, 20], [20, 13], [36, 13], [35, 20], [39, 27.6]], STEEL[0]); poly(g, [[20, 26.4], [23, 20], [22, 13], [28, 13], [28, 26.4]], STEEL[2]); poly(g, [[1, 3.6], [47, 1.4], [54, 1.4], [54, 9], [40, 14], [16, 14], [6, 9]], STEEL[0]); poly(g, [[3, 4.4], [47, 2.2], [53, 2.2], [53, 5], [16, 6.6]], STEEL[3]); poly(g, [[8, 7.4], [53, 5.6], [53, 8.4], [40, 12.8], [17, 12.8]], STEEL[1]); box(g, 44, 2.8, 2, 1.6, STEEL[0]) })
  const coal = () => pixels(42, 53, (g) => { setSeed(10); oval(g, 21, 18, 17, 8, DARK); for (let k = 0; k < 34; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()), x = 21 + Math.cos(a) * r * 13.6, y = 14 + Math.sin(a) * r * 9 - (1 - r) * 5; poly(g, [[x - 3.4, y], [x - 1, y - 3], [x + 2.6, y - 2.4], [x + 3.4, y + 1], [x, y + 3]], '#1f2126'); poly(g, [[x - 2.4, y - 0.4], [x - 0.8, y - 2.2], [x + 1.8, y - 1.8], [x, y + 0.6]], ['#3c424b', '#565f6b', '#78848f'][Math.floor(rnd() * 3)]) }
    poly(g, [[4, 19], [38, 19], [40, 36], [37, 52], [5, 52], [2, 36]], WOOD[0]); clip(g, () => { g.beginPath(); g.moveTo(5, 19); g.lineTo(37, 19); g.lineTo(39, 36); g.lineTo(36, 51); g.lineTo(6, 51); g.lineTo(3, 36); g.closePath() }, () => { for (let k = 0; k < 7; k++) { box(g, 3 + k * 5.3, 18, 4.7, 34, [WOOD[3], WOOD[2], WOOD[2], WOOD[1], WOOD[2], WOOD[1], WOOD[1]][k]); box(g, 3 + k * 5.3, 18, 1, 34, TOP) } for (const y of [22, 34, 45]) { box(g, 0, y, 42, 3.4, STEEL[0]); box(g, 3, y + 0.6, 34, 1.3, STEEL[2]) } }) })
  const grind = () => pixels(54, 56, (g) => { setSeed(11); legs(g, [6, 43], 26, 55, 5); beam(g, 5, 44, 44, 4); oval(g, 27, 22, 19, 19.6, '#5a4e48'); oval(g, 26, 21.6, 17.6, 18.4, '#a99b8c'); oval(g, 24.6, 20.4, 14, 14.6, '#c9bcac'); for (let k = 0; k < 24; k++) { const a = rnd() * TAU, r = 6 + rnd() * 10; oval(g, 26 + Math.cos(a) * r, 21.6 + Math.sin(a) * r, 0.9, 0.7, rnd() < 0.5 ? '#8a7c70' : '#e6dccd') } oval(g, 26, 22, 4, 4, STEEL[0]); oval(g, 26, 22, 2.6, 2.6, STEEL[3]); beam(g, 3, 25, 18, 5); beam(g, 32, 25, 19, 5); box(g, 20, 26, 13, 2.6, STEEL[1]); curve(g, [[48, 27], [53, 27], [52, 20]], STEEL[0], 2.4); box(g, 49.4, 14, 4, 7, WOOD[2], 1); box(g, 12, 46, 30, 6, '#3d5f7c', 1); box(g, 13, 46.4, 28, 2, '#8fc3e0') })
  const boardWall = (g, w, h) => { box(g, 0.5, 0.5, w - 1, h - 1, WOOD[0], 1); for (let y = 2; y < h - 4; y += 9) { box(g, 2, y, w - 4, 8, '#a96c34'); box(g, 2, y, w - 4, 1.2, WOOD[2]) } beam(g, 0.5, 0.5, w - 1, 4); beam(g, 0.5, h - 4.6, w - 1, 4) }
  const peg = (g, x, y) => { oval(g, x, y, 1.5, 1.5, DARK); oval(g, x - 0.3, y - 0.3, 0.8, 0.8, '#ffe08a') }
  const toolwall = () => pixels(88, 48, (g) => { setSeed(12); boardWall(g, 88, 48)
    const handle = (x, y0, y1) => { box(g, x - 1.5, y0, 3, y1 - y0, WOOD[0], 1); box(g, x - 0.9, y0 + 0.4, 1.4, y1 - y0 - 0.8, WOOD[3]) }
    handle(11, 14, 40); box(g, 4.6, 8, 13, 7, STEEL[0], 1); box(g, 5.4, 8.8, 11.4, 2.4, STEEL[3]) // ค้อน
    for (const s of [-1, 1]) { curve(g, [[27 + s * 2, 40], [27 + s * 4, 26], [27, 19], [27 - s * 4, 14], [27 - s * 1, 9]], STEEL[0], 2.6); curve(g, [[27 + s * 2, 40], [27 + s * 4, 26], [27, 19], [27 - s * 4, 14], [27 - s * 1, 9]], STEEL[2], 1.2) } // คีม
    g.beginPath(); g.arc(44, 24, 9.4, 0.25 * Math.PI + Math.PI, 0.75 * Math.PI + TAU); g.strokeStyle = STEEL[0]; g.lineWidth = 4.4; g.stroke(); g.strokeStyle = STEEL[2]; g.lineWidth = 2.4; g.stroke(); for (const a of [2.7, 3.7, 5.7, 6.7]) oval(g, 44 + Math.cos(a) * 9.4, 24 + Math.sin(a) * 9.4, 0.8, 0.8, STEEL[0]) // เกือกม้า
    handle(62, 22, 41); poly(g, [[56, 9], [68, 9], [66, 22], [58, 22]], STEEL[0]); poly(g, [[57.2, 10], [62, 10], [61.4, 21], [59, 21]], STEEL[3]); poly(g, [[62, 10], [66.8, 10], [65, 21], [61.4, 21]], STEEL[1]) // พลั่วเล็ก
    handle(78, 24, 41); poly(g, [[76, 24], [80, 24], [80, 10], [76, 7.4]], STEEL[0]); box(g, 76.8, 10, 1.3, 14, STEEL[3]); for (const x of [11, 27, 62, 78]) peg(g, x, 7) })
  const saws = () => pixels(74, 46, (g) => { setSeed(13); boardWall(g, 74, 46); poly(g, [[6, 14], [46, 10], [46, 15], [8, 24]], STEEL[0]); poly(g, [[8, 15], [45, 11], [45, 13], [9, 20]], STEEL[3]); for (let k = 0; k < 13; k++) poly(g, [[9 + k * 2.9, 23.4 - k * 0.68], [10.6 + k * 2.9, 25.4 - k * 0.68], [12 + k * 2.9, 22.8 - k * 0.68]], STEEL[1]); box(g, 45, 8, 10, 11, WOOD[0], 2.6); box(g, 46, 9, 8, 9, WOOD[3], 2); box(g, 48, 11.4, 4, 4, DARK, 1)
    for (const [x, c] of [[12, '#d83a36'], [21, '#f0b62c'], [30, '#5f8bc4'], [39, '#6aa838']]) { poly(g, [[x - 1.6, 41], [x + 1.6, 41], [x + 1.2, 33], [x - 1.2, 33]], STEEL[2]); box(g, x - 2.2, 26, 4.4, 8, DARK, 1.4); box(g, x - 1.5, 26.6, 3, 6.8, c, 1) }
    box(g, 50, 24, 17, 3.6, WOOD[0]); box(g, 50.6, 24.4, 15.6, 1.4, TOP); box(g, 63, 24, 3.6, 16, WOOD[0]); box(g, 63.6, 25, 1.4, 14.4, TOP); for (let k = 0; k < 4; k++) box(g, 52 + k * 3, 25.6, 0.6, 1.6, DARK); peg(g, 64, 8); peg(g, 26, 8) })
  const bench = () => pixels(112, 72, (g) => { setSeed(14); legs(g, [7, 97], 34, 71, 8); beam(g, 12, 56, 88, 5); box(g, 15, 36, 82, 10, WOOD[0]); for (const x of [18, 46, 74]) { box(g, x, 37, 22, 8, WOOD[2]); box(g, x, 37, 22, 1.2, WOOD[3]); oval(g, x + 11, 41.4, 1.5, 1.5, DARK); oval(g, x + 10.7, 41, 0.8, 0.8, '#ffe08a') } slab(g, 2, 20, 108, 13, 5)
    box(g, 14, 12, 26, 9, WOOD[0], 1.6); box(g, 15, 13, 24, 4, TOP); box(g, 15, 17, 24, 3, WOOD[2]); poly(g, [[24, 13], [27, 5], [31, 5], [31, 13]], STEEL[1]); curve(g, [[17, 13], [15, 8], [19, 6]], WOOD[1], 3) // กบไสไม้
    for (const [x, y] of [[44, 26], [50, 23.6], [54, 28], [47, 30]]) { g.beginPath(); g.arc(x, y, 2.4, 0.4, 5.2); g.strokeStyle = '#ffe3b0'; g.lineWidth = 1.3; g.stroke() }
    box(g, 62, 24, 34, 5, WOOD[0]); box(g, 62.7, 24.6, 32.6, 2, '#ffe0a8'); box(g, 88, 10, 14, 14, STEEL[0], 1); box(g, 89, 11, 12, 4, STEEL[3]); box(g, 94, 15, 3, 9, STEEL[2]); box(g, 85, 18, 5, 2.4, STEEL[1]) // ปากกาจับไม้
    box(g, 24, 58.6, 24, 11, '#7c3517', 1); box(g, 25, 59.4, 22, 9.4, '#b8443a'); box(g, 25, 59.4, 22, 2, '#f78268'); box(g, 33, 57, 6, 2.6, STEEL[1], 1); for (const [x, y] of [[62, 66], [69, 66], [76, 66], [65.4, 61], [72.4, 61]]) { oval(g, x, y, 3.7, 3.7, WOOD[0]); oval(g, x, y, 2.8, 2.8, '#e8bf84'); oval(g, x, y, 1.2, 1.2, WOOD[1]) } })
  const planks = () => pixels(40, 86, (g) => { setSeed(15); [[2, 10, '#a96c34'], [9, 3, WOOD[2]], [16, 8, WOOD[3]], [23, 1, WOOD[2]], [30, 12, '#b8793c']].forEach(([x, y, c], i) => { const l = i * 0.4; poly(g, [[x, y], [x + 7.6, y], [x + 7.6 + l, 85], [x + l, 85]], WOOD[0]); poly(g, [[x + 0.8, y + 0.8], [x + 6.8, y + 0.8], [x + 6.8 + l, 84], [x + 0.8 + l, 84]], c); box(g, x + 0.9, y + 0.8, 1.2, 82 - y, TOP); for (let k = y + 6; k < 78; k += 9 + rnd() * 7) { curve(g, [[x + 4, k], [x + 4.6, k + 3], [x + 4, k + 6]], WOOD[1], 0.8); if (rnd() < 0.25) oval(g, x + 4.6, k + 3, 1.3, 1.8, WOOD[0]) } }); curve(g, [[1.4, 58], [20, 61], [39, 58]], '#e6d3ae', 2) })
  const lumber = () => pixels(44, 60, (g) => { setSeed(16); for (let r = 0; r < 6; r++) for (let k = 0; k < 4 - (r === 5 ? 1 : 0); k++) { const x = 1 + k * 10.6 + (r === 5 ? 5 : 0), y = 50 - r * 9.4; box(g, x, y, 10, 9, WOOD[0], 0.8); box(g, x + 0.8, y + 0.8, 8.4, 7.4, rnd() < 0.5 ? '#e8bf84' : '#d9a562', 0.6); box(g, x + 0.8, y + 0.8, 8.4, 1.2, '#ffe6bc'); g.beginPath(); g.arc(x + 5, y + 5, 2.4, 0, TAU); g.strokeStyle = WOOD[2]; g.lineWidth = 0.8; g.stroke(); oval(g, x + 5, y + 5, 0.8, 0.8, WOOD[1]) } for (const x of [10, 32]) { box(g, x, 12, 2.4, 47, '#8a5a24'); box(g, x + 0.4, 12, 0.9, 47, '#e8d3a0') } })

  // ---- ชั้นขวด คลินิก วิทยุ ----
  const rack = (w, h, rows, fill) => (g) => { box(g, 0.5, 0.5, w - 1, h - 1, WOOD[0], 1); box(g, 3, 3, w - 6, h - 6, '#4a2a18'); const step = (h - 7) / rows; for (let r = 0; r < rows; r++) { const y = 4 + (r + 1) * step; fill(g, r, y - 2.4, step); beam(g, 1.5, y - 2.6, w - 3, 3.6) } beam(g, 0.5, 0.5, 3.8, h - 1); beam(g, w - 4.3, 0.5, 3.8, h - 1); beam(g, 0.5, 0.5, w - 1, 4) }
  const jarAt = (g, x, y, h, c, lid) => { box(g, x, y - h, 6, h, K.mix(c, '#1f120c', 0.55), 1.4); box(g, x + 0.7, y - h + 0.7, 4.6, h - 1.2, c, 1); box(g, x + 1.2, y - h + 1.6, 1.1, h - 3, K.mix(c, '#ffffff', 0.6)); box(g, x + 0.2, y - h - 1.2, 5.6, 2.2, lid, 0.8) }
  const jars = () => pixels(68, 50, (g) => { setSeed(17); rack(68, 50, 3, (g, r, y) => { const C = ['#d8443a', '#f0a02c', '#7fae3a', '#b0508a', '#f2d05a', '#c8683a']; for (let k = 0; k < 8; k++) jarAt(g, 5.4 + k * 7.3, y, 8.4, C[(k * (r + 1) + r * 2) % 6], ['#e8c98a', '#b8443a', '#5f8bc4'][(k + r) % 3]) })(g) })
  const med = () => pixels(64, 54, (g) => { setSeed(18); rack(64, 54, 3, (g, r, y) => { if (r === 1) { for (const [x, c] of [[6, '#5f8bc4'], [24, '#f4f8fb'], [42, '#6aa88a']]) { box(g, x, y - 9.4, 15, 9.4, '#4b5a66', 1); box(g, x + 0.8, y - 8.6, 13.4, 8, c); box(g, x + 0.8, y - 8.6, 13.4, 1.4, '#ffffff'); const [m, n] = [x + 6, Math.round(y - 7)]; box(g, m - 1, n - 1, 5, 7, '#ffffff'); box(g, m - 2, n, 7, 5, '#ffffff'); box(g, m, n, 3, 5, '#d83a36'); box(g, m - 1, n + 1, 5, 3, '#d83a36') } } else for (let k = 0; k < 7; k++) jarAt(g, 5.8 + k * 7.6, y, k % 3 === 1 ? 7 : 9.4, ['#f4ecdc', '#8fc3b0', '#c9763a', '#dfe9f2'][(k + r) % 4], ['#5c6a78', '#3d8f6a'][(k + r) % 2]) })(g) })
  const bookrack = () => pixels(80, 34, (g) => { setSeed(19); rack(80, 34, 2, (g, r, y) => { books(g, 5, 38, y, 10.4, 0.04); books(g, 43, 75, y, 10.4, 0.04); box(g, 38.4, y - 12, 3.2, 14, WOOD[1]) })(g) })
  const kitchenwall = () => pixels(86, 40, (g) => { setSeed(20); beam(g, 1, 13, 84, 5); for (const x of [8, 74]) { poly(g, [[x, 18], [x + 4, 18], [x, 25]], WOOD[0]) }
    for (const [x, c] of [[8, '#d83a36'], [17, '#f2d05a'], [26, '#7fae3a']]) jarAt(g, x, 13, 8.6, c, '#e8c98a'); for (const [x, c] of [[41, '#5f8bc4'], [52, '#f4ecdc'], [63, '#e0785a']]) { oval(g, x + 4, 11.6, 5, 2, K.mix(c, '#1f120c', 0.5)); box(g, x, 5, 8, 7.6, K.mix(c, '#1f120c', 0.5), 2); box(g, x + 0.8, 5.6, 6.4, 6.2, c, 1.6); box(g, x + 1.4, 6, 1.4, 4.4, '#ffffff') } for (let k = 0; k < 14; k++) leaf(g, 79, 9, -0.2 - rnd() * 2.8, 5 + rnd() * 4, 2.2, GREEN[1 + Math.floor(rnd() * 3)]); poly(g, [[75, 8], [83, 8], [81.6, 13.4], [76.4, 13.4]], '#c2652e')
    box(g, 14, 21, 60, 1.6, STEEL[1]); for (const [x, r] of [[20, 6.4], [35, 5]]) { box(g, x - 1, 21, 2, 9, STEEL[0]); oval(g, x, 33 - (6.4 - r), r, r, STEEL[0]); oval(g, x - 0.4, 32.6 - (6.4 - r), r - 1.2, r - 1.2, '#b8683a'); oval(g, x - 1.6, 31 - (6.4 - r), r * 0.36, r * 0.3, '#f0b68a') } for (const x of [47, 54]) { box(g, x - 0.9, 21, 1.8, 11, STEEL[2]); oval(g, x, 34, 2.8, 3.6, STEEL[1]); oval(g, x - 0.4, 33.4, 1.8, 2.4, STEEL[3]) } check(g, 60, 22, 11, 15, '#6b93c9', '#f7f2e2') })
  const calendar = () => pixels(24, 30, (g) => { curve(g, [[7, 6], [12, 0.8], [17, 6]], '#6b421c', 1.2); box(g, 1, 5, 22, 24, '#8a7358', 1); box(g, 1.8, 5.8, 20.4, 22.4, '#fff8e4'); box(g, 1.8, 5.8, 20.4, 8.4, '#8fc36a'); oval(g, 7, 14.4, 6, 3.4, '#5f9a44'); oval(g, 17, 14.8, 7, 3.6, '#4a8a3c'); oval(g, 17.4, 8.6, 1.9, 1.9, '#ffd45a'); box(g, 1.8, 14, 20.4, 14, '#fff8e4'); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) box(g, 3.6 + c * 3, 16 + r * 3, 1.8, 1.6, c === 0 ? '#d8574a' : r === 2 && c === 3 ? '#3d8f6a' : '#b9a78f') })
  const studio = () => pixels(136, 57, (g) => { setSeed(21) // ห้องส่ง: กระจกกั้น แผงเก็บเสียง ไมค์ มิกเซอร์ แผ่นเสียง
    box(g, 0.5, 0.5, 135, 56, WOOD[0], 1.4); box(g, 5, 5, 126, 47, '#34466b'); for (let y = 6, r = 0; y < 38; y += 8, r++) for (let x = 6; x < 130; x += 9) { box(g, x, y, 8.2, 7.2, (x / 9 + r) % 2 < 1 ? '#4a6296' : '#40558a', 1); box(g, x + 0.6, y + 0.4, 7, 1.2, '#7f9acb') }
    box(g, 54, 7, 28, 9, '#5a1c1c', 1.6); box(g, 55, 8, 26, 7, '#d83a36', 1.2); oval(g, 60, 11.4, 2, 2, '#ffe08a'); box(g, 64, 10, 14, 1.4, '#ffe9d8'); box(g, 64, 12.6, 10, 1.2, '#ffc0b0')
    for (const x of [16, 108]) { box(g, x, 10, 14, 24, '#241a18', 1.4); box(g, x + 1, 11, 12, 22, '#6b4226', 1); oval(g, x + 7, 26, 4.6, 4.6, '#241a18'); oval(g, x + 7, 26, 3.2, 3.2, '#5c6772'); oval(g, x + 7, 26, 1.2, 1.2, '#d5dee6'); oval(g, x + 7, 16, 2.6, 2.6, '#241a18'); oval(g, x + 7, 16, 1.4, 1.4, '#8f9ba7') }
    slab(g, 6, 38, 124, 6, 8); box(g, 48, 32, 40, 9, '#2f353c', 1); for (let k = 0; k < 9; k++) { box(g, 51 + k * 4, 33.4, 1.2, 6, '#8f9ba7'); box(g, 50 + k * 4, 34 + ((k * 7) % 4), 3.2, 1.8, ['#ffd45a', '#f78268', '#8fd0a0'][k % 3]) }
    for (const x of [36, 101]) { oval(g, x, 40, 10, 3.6, '#241a18'); oval(g, x, 39.4, 8, 2.6, '#3c424b'); oval(g, x, 39.4, 2.6, 1, '#f0b62c'); curve(g, [[x + 8, 35], [x + 3, 38]], '#d5dee6', 1.2) }
    for (const [x, s] of [[46, 1], [90, -1]]) { curve(g, [[x, 39], [x + s * 2, 26], [x + s * 10, 23]], STEEL[0], 2.4); curve(g, [[x, 39], [x + s * 2, 26], [x + s * 10, 23]], STEEL[2], 1); oval(g, x + s * 12, 25, 3, 4.4, STEEL[0]); oval(g, x + s * 11.6, 24.4, 2, 3.2, STEEL[3]); for (const v of [-1, 1]) box(g, x + s * 12 - 2, 25 + v * 1.4, 4, 0.6, STEEL[1]) }
    beam(g, 0.5, 0.5, 135, 5); beam(g, 0.5, 51.5, 135, 5); beam(g, 0.5, 0.5, 5, 56); beam(g, 130.5, 0.5, 5, 56) })
  const ward = () => pixels(78, 46, (g) => { setSeed(22); box(g, 0.5, 0.5, 77, 45, '#6d8f88', 1); box(g, 2, 2, 74, 42, '#d9efe6'); for (let x = 4; x < 76; x += 6) box(g, x, 3, 1, 40, '#c2e0d5')
    box(g, 30, 5, 20, 14, WOOD[0], 1); box(g, 31, 6, 18, 12, '#9fd4ee'); oval(g, 35, 17, 6, 4, '#7fb85a'); oval(g, 45, 17.4, 6, 4, '#5f9a44'); box(g, 31, 16, 18, 2, '#5f9a44'); box(g, 39.4, 6, 1.2, 12, TOP); box(g, 31, 11, 18, 1.2, TOP); box(g, 30, 18, 20, 2, WOOD[2])
    box(g, 14, 25, 4, 19, STEEL[2], 1); box(g, 62, 28, 4, 16, STEEL[2], 1); box(g, 15, 32, 50, 8, '#5c6772', 1); box(g, 16, 29, 48, 7, '#ffffff', 2); box(g, 30, 28.6, 34, 9.4, '#33706a', 2); box(g, 30.8, 29.2, 32.4, 7.4, '#5fb09a', 1.6); check(g, 34, 30.6, 27, 5.6, '#5fb09a', '#8fd0ba'); box(g, 17, 25.4, 13, 6, '#8fa3b4', 2.4); box(g, 17.6, 25.8, 11.8, 4.6, '#ffffff', 2)
    for (const [x, s] of [[2, 1], [76, -1]]) for (let k = 0; k < 4; k++) { const a = x + s * k * 3; poly(g, [[a, 3], [a + s * 3, 3], [a + s * 3.4, 42], [a, 43]], k % 2 ? '#8fc9b6' : '#b9e4d4') } box(g, 1, 2, 76, 2.4, STEEL[1], 1); box(g, 1, 2.2, 76, 0.9, STEEL[3]) })

  // ---- ของวางร้านและฟาร์ม ----
  const flowers = () => pixels(98, 82, (g) => { setSeed(23)
    const bucket = (x, y, p, r, tin, big = 1) => { for (let k = 0; k < 14; k++) leaf(g, x, y - 11, -0.2 - rnd() * 2.75, 9 + rnd() * 10 * big, 3, GREEN[1 + Math.floor(rnd() * 3)]); [[-7, -19], [7, -19], [-3.6, -26], [4, -25.6], [0, -18.6], [-9.4, -25], [9.6, -25], [0, -31]].slice(0, big > 1 ? 8 : 6).forEach(([u, v]) => bloom(g, x + u, y + v * (big > 1 ? 1.08 : 0.94), r, p)); const c = tin ? ['#54606e', '#8f9dab', '#d5dee6'] : ['#33548a', '#5f8bc4', '#cfe3f7']; poly(g, [[x - 7, y - 13], [x + 7, y - 13], [x + 5.4, y], [x - 5.4, y]], c[0]); poly(g, [[x - 6, y - 12], [x + 6, y - 12], [x + 4.6, y - 1], [x - 4.6, y - 1]], c[1]); poly(g, [[x - 5, y - 12], [x - 2.4, y - 12], [x - 2.2, y - 1], [x - 4, y - 1]], c[2]); box(g, x - 7.6, y - 14, 15.2, 2.8, c[0], 1); box(g, x - 7, y - 13.6, 14, 1.4, c[2]) }
    legs(g, [4, 90], 34, 80, 4.4); box(g, 8, 48, 82, 24, DARK); for (let x = 10; x < 88; x += 9) { box(g, x, 49, 8, 22, '#8a5226') } slab(g, 2, 42, 94, 5, 3)
    bucket(16, 46, PINK, 4.2, 1, 1.2); bucket(38, 46, WHITE, 4.4, 0, 1.2); bucket(60, 46, LILAC, 4.2, 1, 1.2); bucket(82, 46, REDS, 4.2, 0, 1.2); slab(g, 0.5, 73, 97, 5, 3.6); bucket(26, 77, GOLD, 4.2, 0); bucket(49, 77, REDS, 3.8, 1); bucket(72, 77, WHITE, 4, 0) })
  const sack = (g, x, y, w, h, c = ['#6b4c2a', '#c9a468', '#e6cb94']) => { box(g, x, y, w, h, c[0], h * 0.42); box(g, x + 0.9, y + 0.8, w - 1.8, h - 1.8, c[1], h * 0.38); box(g, x + 2.4, y + 1.2, w - 6, h * 0.34, c[2], 2); for (let k = 0; k < w / 4; k++) box(g, x + 4 + rnd() * (w - 9), y + h * 0.5 + rnd() * h * 0.26, 2, 0.7, '#a8824c'); for (const u of [1.6, w - 3.2]) box(g, x + u, y + h * 0.36, 1.6, h * 0.28, c[0]) }
  const sacks = () => pixels(84, 74, (g) => { setSeed(24); for (const [x, y] of [[4, 60], [30, 60], [6, 48.6], [32, 48.6], [10, 37.4], [34, 37.4], [22, 26.4]]) sack(g, x, y, 27, 12.6)
    poly(g, [[58, 42], [80, 42], [83, 73], [55, 73]], '#6b4c2a'); poly(g, [[59, 43], [79, 43], [81.6, 71.8], [56.4, 71.8]], '#c9a468'); poly(g, [[60, 43], [66, 43], [64, 71], [57.6, 71]], '#e6cb94'); oval(g, 69, 42, 11.4, 4.4, '#6b4c2a'); oval(g, 69, 41, 10, 3.6, '#f2d58a'); for (let k = 0; k < 26; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()); oval(g, 69 + Math.cos(a) * r * 9, 39.6 + Math.sin(a) * r * 3.4 - (1 - r) * 3, 1.3, 0.9, rnd() < 0.5 ? '#fff0b8' : '#d9a83c') } for (let k = -1; k <= 1; k++) leaf(g, 69 + k * 3, 60, -1.57 + k * 0.6, 9, 3, k ? GREEN[2] : GREEN[1]) })
  const feed = () => pixels(100, 50, (g) => { setSeed(25); [[25, ['#b07a10', '#f0b62c', '#ffe57e'], 0], [75, ['#5a2f1c', '#96592b', '#d9995c'], 1]].forEach(([x, p, k]) => { poly(g, [[x - 20, 16], [x + 20, 16], [x + 24, 34], [x + 21, 49], [x - 21, 49], [x - 24, 34]], '#6b4c2a'); poly(g, [[x - 19, 17], [x + 19, 17], [x + 22.6, 34], [x + 20, 47.8], [x - 20, 47.8], [x - 22.6, 34]], '#c9a468'); poly(g, [[x - 18, 17], [x - 8, 17], [x - 11, 47], [x - 19, 47], [x - 21.4, 34]], '#e6cb94'); oval(g, x, 16, 21, 7, '#6b4c2a'); oval(g, x, 15, 19.4, 6, '#e6cb94'); oval(g, x, 14, 17, 6, p[0]); for (let n = 0; n < 60; n++) { const a = rnd() * TAU, r = Math.sqrt(rnd()); oval(g, x + Math.cos(a) * r * 16, 12 + Math.sin(a) * r * 6 - (1 - r) * 5, 1.9, 1.5, p[Math.floor(rnd() * 3)]) } // ตรา: ดอกเดซี่ / หัวม้าแทนด้วยเกือกม้า
      if (!k) bloom(g, x, 34, 6, WHITE); else { g.beginPath(); g.arc(x, 33, 5.4, 0.8 * Math.PI, 2.2 * Math.PI); g.strokeStyle = '#33548a'; g.lineWidth = 3; g.stroke() } }) })
  const cans = () => pixels(52, 52, (g) => { for (const x of [13.5, 38.5]) { box(g, x - 11, 17, 22, 34, STEEL[0], 3); box(g, x - 10, 18, 20, 32, STEEL[2], 2.4); box(g, x - 8.6, 18, 5, 32, STEEL[3]); box(g, x + 4, 18, 5, 32, STEEL[1]); poly(g, [[x - 10.6, 19], [x - 6, 10], [x + 6, 10], [x + 10.6, 19]], STEEL[0]); poly(g, [[x - 9, 18.4], [x - 5, 10.6], [x + 5, 10.6], [x + 9, 18.4]], STEEL[2]); poly(g, [[x - 8, 18], [x - 4.6, 10.6], [x - 2, 10.6], [x - 4, 18]], STEEL[3]); box(g, x - 7.4, 4.6, 14.8, 6.6, STEEL[0], 2); box(g, x - 6.4, 5.4, 12.8, 4, STEEL[3], 1.4); box(g, x - 2.6, 1.6, 5.2, 4, STEEL[1], 1.4); for (const s of [-1, 1]) curve(g, [[x + s * 9, 17], [x + s * 13, 14], [x + s * 10.4, 23]], STEEL[0], 1.8); box(g, x - 10, 26, 20, 1.6, STEEL[1]); box(g, x - 10, 42, 20, 1.6, STEEL[1]); box(g, x - 6, 30, 12, 9, '#33548a', 1.4); box(g, x - 5, 31, 10, 7, '#8fb3de', 1); bloom(g, x, 34.4, 2.6, WHITE) } })
  const hen = (g, x, y, c) => { poly(g, [[x - 9, y - 9], [x - 5, y - 3], [x - 4, y - 8]], c[0]); oval(g, x, y - 4.4, 7, 5, c[0]); oval(g, x - 0.4, y - 4.8, 6, 4, c[1]); oval(g, x + 5, y - 10, 3.6, 4, c[0]); oval(g, x + 4.8, y - 10.2, 2.8, 3.2, c[1]); oval(g, x - 1.6, y - 4.4, 3.4, 2.2, c[2]); oval(g, x + 4.6, y - 14, 1.3, 1.5, '#d83a36'); oval(g, x + 6.4, y - 13.4, 1.1, 1.2, '#d83a36'); poly(g, [[x + 7.6, y - 10.6], [x + 11, y - 9.4], [x + 7.6, y - 8.4]], '#f0a02c'); oval(g, x + 6, y - 10.8, 0.7, 0.7, '#241a18') }
  const nests = () => pixels(92, 56, (g) => { setSeed(26); box(g, 1, 4, 90, 51, WOOD[0]); for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = 4 + c * 29, y = 8 + r * 23; box(g, x, y, 27, 20, '#3a2012'); for (let k = 0; k < 46; k++) { const a = x + 1 + rnd() * 22, b = y + 13 + rnd() * 6; curve(g, [[a, b], [a + 3 + rnd() * 2, b + (rnd() - 0.5) * 3]], ['#b07a20', '#e0b04a', '#f8dc88'][Math.floor(rnd() * 3)], 1.2) }
      const k = r * 3 + c; if ([0, 2, 4].includes(k)) hen(g, x + 12, y + 16.4, k === 2 ? ['#7a3d1c', '#b8683a', '#d9995c'] : ['#9a8a7a', '#f4ecdc', '#ffffff']); else for (const [u, v] of [[9, 14], [14, 13], [18.6, 14.4], [13, 16]]) { oval(g, x + u, y + v, 3, 2.6, '#9a7f64'); oval(g, x + u - 0.3, y + v - 0.4, 2.2, 1.9, k === 3 ? '#e6b98a' : '#fff6e6') } beam(g, x - 1, y + 18, 29, 4.4) } for (const x of [0.5, 30, 59, 87]) beam(g, x, 4, 4.4, 51); slab(g, 0.5, 1, 91, 2.4, 2.6) })
  const eggs = () => pixels(56, 41, (g) => { setSeed(27); legs(g, [4, 47], 18, 40, 5); beam(g, 7, 32, 42, 4); slab(g, 1, 13, 54, 5, 3.4); check(g, 6, 5, 18, 10, '#8a6a4a', '#a9855c'); box(g, 5, 11, 20, 4, WOOD[0]); for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { oval(g, 8.6 + k * 4.4, 10.4 - r * 3.4, 2.3, 2.6, '#9a7f64'); oval(g, 8.3 + k * 4.4, 10 - r * 3.4, 1.7, 2, (k + r) % 3 ? '#fff6e6' : '#e6b98a') } box(g, 5, 11.6, 20, 3, '#b8a48c', 0.6)
    oval(g, 41, 13.4, 10, 3.6, '#6b421c'); poly(g, [[31, 9], [51, 9], [49, 16], [33, 16]], '#c98f45'); for (let x = 32; x < 49; x += 3) box(g, x, 11 + (x % 2), 1.7, 2.6, '#f0c67c'); for (const [u, v, k] of [[-6, 0, 1], [0, 0, 0], [6, 0, 1], [-3, -3.4, 0], [3, -3.4, 1]]) { oval(g, 41 + u, 8 + v, 3.2, 3.2, '#9a7f64'); oval(g, 40.7 + u, 7.6 + v, 2.4, 2.4, k ? '#e6b98a' : '#fff6e6') } box(g, 30.6, 8.6, 20.8, 2, '#6b421c', 1); jarAt(g, 15, 32, 9, '#f0a02c', '#b8443a'); jarAt(g, 24, 32, 9, '#d8443a', '#e8c98a'); jarAt(g, 33, 32, 9, '#f2d05a', '#5f8bc4') })
  const flowerpot = () => pixels(36, 44, (g) => { setSeed(28); for (let k = 0; k < 40; k++) leaf(g, 18, 24, -0.05 - rnd() * 3.05, 10 + rnd() * 9, 4, GREEN[1 + Math.floor(rnd() * 3)]); [[8, 13, PINK], [18, 7, WHITE], [28, 13, PINK], [12.6, 19.6, GOLD], [24, 20, WHITE], [18, 14.6, PINK], [5.6, 21, WHITE], [30.6, 21, GOLD]].forEach(([x, y, p]) => bloom(g, x, y, 3.7, p)); poly(g, [[7, 26], [29, 26], [26, 43], [10, 43]], '#33548a'); poly(g, [[8, 27], [28, 27], [25, 42], [11, 42]], '#5f8bc4'); poly(g, [[9.6, 27], [14, 27], [14.4, 42], [12, 42]], '#cfe3f7'); box(g, 5.4, 23.6, 25.2, 4.6, '#33548a', 1.4); box(g, 6.4, 24.4, 23.2, 2, '#a9c6ea', 1); for (const x of [16, 21, 25]) oval(g, x, 34, 1.2, 1.2, '#ffffff') })
  const FURNITURE = { 'r-table': table, 'r-diner': diner, 'r-shelf': shelf, 'r-nightstand': night, 'r-counter': till, 'r-bar': bar, 'r-cafe': cafe, 'r-forge': forge, 'r-anvil': anvil, 'r-coal': coal, 'r-grind': grind, 'r-toolwall': toolwall, 'r-saws': saws, 'r-workbench': bench, 'r-planks': planks, 'r-lumber': lumber, 'r-jars': jars, 'r-medshelf': med, 'r-books': bookrack, 'r-kitchenwall': kitchenwall, 'r-calendar': calendar, 'r-studio': studio, 'r-ward': ward, 'r-flowers': flowers, 'r-sacks': sacks, 'r-feed': feed, 'r-cans': cans, 'r-nests': nests, 'r-eggs': eggs, 'r-flowerpot': flowerpot }

  return Object.entries({ 'r-altar': altar, 'r-garlands': garlands, 'r-lotus-stand': tulips, 'coconut-crate': honey, ...FURNITURE }).map(([n, f]) => { const c = f(), u = up(c); return [n, u.toDataURL('image/png'), u.width, trim(c)] })
})
for (const [n, u] of out) writeFileSync(new URL(`../art-made/props/${n}.png`, import.meta.url), Buffer.from(u.split(',')[1], 'base64'))
console.log(out.map(([n, , , t]) => `${n} ${t.join('x')}`).join(' · '))
if (process.argv[2]) {
  await page.setContent(`<body style="margin:0;background:#c79a62">${out.map(([, u, w]) => `<img src="${u}" style="image-rendering:pixelated;width:${(w / 6) * 3}px;margin:8px">`).join('')}`)
  await page.screenshot({ path: process.argv[2], fullPage: true })
}
await browser.close()
