// ป้ายรถเมล์ จักรยาน 2 คัน และน้ำตก วาดเอง พร้อมภาพหน้าหนาวแยก (<ชื่อ>-winter.png) → art-made/props (1 พิกเซลเกม = 6 px)
// ใช้: node src/farm2d/tools/make-outdoor.mjs [แผ่นตรวจ.png] แล้วรัน cut.mjs และ winter.mjs ต่อ
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
await page.addScriptTag({ content: readFileSync(new URL('draw-kit.js', import.meta.url), 'utf8') })
const out = await page.evaluate(() => {
  const { rnd, setSeed, mix, pixels, poly, curve, oval, box, beam, clip, up, trim } = K
  const TAU = Math.PI * 2
  const GREEN = ['#24491f', '#3f7a2c', '#6aa838', '#a2cf52'], FROST = ['#5f7480', '#8fa5ae', '#c3d2d8', '#f2f7fb'], SNOW = ['#8fa6c8', '#c9d8ec', '#f8fbff']
  const PETAL = [['#8e3560', '#e5749f', '#fbb8cf'], ['#a58f78', '#f3e6d2', '#ffffff'], ['#9a6312', '#f0b62c', '#ffe57e'], ['#5b3f86', '#a07fd0', '#d7bff0'], ['#7c1a22', '#d83a36', '#f78268']]
  const bloom = (g, x, y, r, p) => { oval(g, x, y, r + 0.5, r + 0.5, p[0]); for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - 1.57; oval(g, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.5, p[k === 0 || k === 4 ? 2 : 1]) } oval(g, x, y, r * 0.3, r * 0.3, '#f6cf4a') }
  /** พุ่มใบกับดอกเล็ก หน้าหนาวเป็นใบเกาะน้ำแข็งมีหิมะบนยอด */
  const bush = (g, x, y, rx, ry, cold, flowers = []) => {
    const p = cold ? FROST : GREEN
    oval(g, x, y, rx * 0.9, ry * 0.85, p[0])
    const L = Array.from({ length: Math.round(rx * ry * 0.75) }, () => { const a = rnd() * TAU, r = Math.sqrt(rnd()); return [Math.cos(a) * r, Math.sin(a) * r] }).sort((a, b) => b[1] - a[1])
    for (const [u, v] of L) oval(g, x + u * rx, y + v * ry, 2.3, 1.3, p[Math.max(0, Math.min(3, Math.floor(1.7 - v * 1.3 - u * 0.5 + (rnd() - 0.5) * 1.5)))], null, 1, Math.atan2(v + 0.6, u))
    if (cold) { oval(g, x, y - ry * 0.55, rx * 0.72, ry * 0.42, SNOW[1]); oval(g, x - 0.5, y - ry * 0.68, rx * 0.64, ry * 0.32, SNOW[2]) }
    else flowers.forEach((p, i) => bloom(g, x + ((i + 0.5) / flowers.length - 0.5) * rx * 1.6, y + (rnd() - 0.65) * ry, 2.4, p))
  }
  const EDGE = { outline: true } // ใส่เส้นขอบเองทั้งภาพปกติและหน้าหนาว ขนาดจึงเท่ากัน (cut.mjs ไม่ใส่ซ้ำ)

  // ---- ป้ายรถเมล์บ้านไร่: เพิงไม้ขาว หลังคาแป้นเกล็ดสีน้ำเงิน ฐานอิฐ ม้านั่ง กระดานเวลา ป้ายกลมรูปรถ ----
  const busstop = (cold) => pixels(146, 104, (g) => {
    setSeed(40)
    const CREAM = ['#8a7358', '#cdb896', '#f3e6cb', '#fffaf0'], by = 99
    box(g, 8, by - 5, 116, 6, '#6f6259', 1.5); box(g, 9, by - 5, 114, 3, cold ? SNOW[2] : '#c4b5a2', 1) // พื้นหิน
    // ผนังหลัง: อิฐครึ่งล่าง ไม้ตั้งครึ่งบน
    box(g, 16, 30, 100, 66, '#5d4a3c')
    for (let x = 17; x < 115; x += 7) { box(g, x, 31, 6.2, 36, '#d9c39d'); box(g, x, 31, 1.6, 36, '#efdfbf') }
    for (let y = 68, r = 0; y < 94; y += 4.4, r++) for (let x = 17 - (r % 2) * 4.5; x < 115; x += 9) { const a = Math.max(17, x), b = Math.min(115, x + 8.2); if (b > a) { box(g, a, y, b - a, 3.6, ['#b4583c', '#c66a48', '#a64c36'][Math.floor(rnd() * 3)], 0.5); box(g, a, y, b - a, 1, '#e0906a') } }
    beam(g, 15, 64, 102, 5, CREAM)
    // กระดานเวลาเดินรถ (ขีดแทนตัวหนังสือ) กับแผนที่เส้นทาง
    beam(g, 26, 36, 48, 27); box(g, 29, 39, 42, 21, '#fff6dc'); box(g, 29, 39, 42, 4.4, '#3d64a0')
    for (let y = 46; y < 59; y += 3.2) { box(g, 32, y, 8, 1.3, '#c4553a'); for (let x = 43; x < 68; x += 6.4) box(g, x, y, 4.4, 1.3, '#8d7a62') }
    beam(g, 80, 36, 28, 27); box(g, 83, 39, 22, 21, '#cfe5b4'); curve(g, [[85, 56], [90, 42], [94, 50], [98, 58], [103, 43]], '#3d8fb8', 2); for (const [x, y] of [[86, 54], [93, 48.6], [102, 45]]) { oval(g, x, y, 1.9, 1.9, '#8a2a22'); oval(g, x, y, 1.1, 1.1, '#ffd45a') }
    // ม้านั่ง
    for (const x of [36, 64, 92]) { box(g, x, 82, 4.4, 14, '#5a3018'); box(g, x + 0.7, 82, 1.6, 13, '#c17f3e') }
    beam(g, 28, 71, 76, 4.6); beam(g, 26, 79, 80, 5.4); if (cold) { box(g, 34, 77.6, 26, 2.4, SNOW[1], 1.2); box(g, 34, 77.2, 26, 1.6, SNOW[2], 0.8) }
    // เสาขาวและค้ำยัน
    for (const x of [12, 112]) { beam(g, x, 27, 8, 70, CREAM); box(g, x - 1.4, 91, 10.8, 7, '#7a6a5c', 1); box(g, x - 0.6, 91.6, 9.2, 5, '#b3a18e', 1) }
    curve(g, [[20, 44], [22, 34], [32, 30]], CREAM[0], 4); curve(g, [[20, 44], [22, 34], [32, 30]], CREAM[2], 2.4); curve(g, [[112, 44], [110, 34], [100, 30]], CREAM[0], 4); curve(g, [[112, 44], [110, 34], [100, 30]], CREAM[2], 2.4)
    // หลังคาแป้นเกล็ด
    const R = [[20, 3], [112, 3], [130, 28], [2, 28]]
    poly(g, R, cold ? '#9fb4d2' : '#22325a')
    clip(g, () => { g.beginPath(); R.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }, () => {
      for (let r = 4; r >= 0; r--) { const y = 3.4 + r * 5; for (let x = -4 + (r % 2) * 4; x < 134; x += 8) { const c = cold ? [SNOW[1], '#dfe8f5', SNOW[2]][Math.floor(rnd() * 3)] : ['#3b5a94', '#46699f', '#33508a', '#5278b0'][Math.floor(rnd() * 4)]; box(g, x + 0.4, y, 7.2, 5.6, c, [0, 0, 2.4, 2.4]); box(g, x + 1, y + 0.4, 6, 1.1, mix(c, '#ffffff', 0.35)); box(g, x + 7, y, 0.8, 5, cold ? '#b5c6df' : '#22325a') } }
    })
    beam(g, 17, 0.6, 98, 4.6, cold ? [SNOW[0], SNOW[1], SNOW[2], '#ffffff'] : ['#22325a', '#3b5a94', '#6d92c8', '#a5c2ea']); beam(g, 0.6, 26.4, 131, 5, CREAM)
    if (cold) { for (let x = 3; x < 128; x += 5 + rnd() * 4) { const h = 2 + rnd() * 4; poly(g, [[x, 27], [x + 4.6, 27], [x + 2.4, 28 + h]], SNOW[2]) } box(g, 1, 24.6, 130, 3.4, SNOW[2], 1.6) }
    // ป้ายกลมริมทาง: รูปรถบัสสีเหลือง
    beam(g, 134.4, 26, 4, 72); oval(g, 136.4, 97.6, 6, 2.6, '#6f6259'); oval(g, 136.4, 96.8, 5, 1.8, cold ? SNOW[2] : '#b3a18e')
    oval(g, 136.4, 19, 9, 9, '#5a3018'); oval(g, 136.4, 19, 8, 8, '#fff6dc'); oval(g, 136.4, 19, 6.8, 6.8, '#3d8f6a')
    box(g, 131.6, 14.6, 9.6, 7.4, '#8a5a12', 1.4); box(g, 132.2, 15.2, 8.4, 6, '#ffcf3e', 1); box(g, 133, 16, 3, 2.4, '#dff2ff'); box(g, 136.8, 16, 3, 2.4, '#dff2ff'); oval(g, 134, 22, 1.4, 1.4, '#2f2a2a'); oval(g, 138.8, 22, 1.4, 1.4, '#2f2a2a')
    if (cold) { oval(g, 136.4, 10.4, 6.4, 2, SNOW[1]); oval(g, 136.2, 9.8, 5.8, 1.6, SNOW[2]) }
    // กระถางสองข้าง
    for (const [x, f] of [[6.4, [PETAL[0], PETAL[1]]], [124, [PETAL[2], PETAL[4]]]]) { poly(g, [[x - 6, 87], [x + 6, 87], [x + 4.4, 98], [x - 4.4, 98]], '#7c3517'); poly(g, [[x - 5, 87.6], [x + 5, 87.6], [x + 3.6, 97.2], [x - 3.6, 97.2]], '#c2652e'); box(g, x - 4, 88, 2, 8, '#ec9a5c'); bush(g, x, 82.4, 6.2, 6, cold, f) }
  }, EDGE)

  // ---- จักรยานบ้านไร่ ----
  const bike = (P, load, cold) => pixels(60, 45, (g) => {
    setSeed(load === 'flowers' ? 3 : 9)
    const [bx, fx, wy, r] = [13, 46, 31, 11.4]
    const wheel = (x) => { g.beginPath(); g.arc(x, wy, r, 0, TAU); g.strokeStyle = '#2f2a2c'; g.lineWidth = 2.9; g.stroke(); g.beginPath(); g.arc(x, wy, r - 1.7, 0, TAU); g.strokeStyle = '#d9d2c4'; g.lineWidth = 1.1; g.stroke(); for (let k = 0; k < 4; k++) { const a = k * TAU / 8 + 0.2; curve(g, [[x - Math.cos(a) * 9, wy - Math.sin(a) * 9], [x + Math.cos(a) * 9, wy + Math.sin(a) * 9]], '#a59d92', 0.62) } oval(g, x, wy, 1.9, 1.9, '#4a4444'); oval(g, x - 0.3, wy - 0.3, 0.9, 0.9, '#e4ddd0') }
    wheel(bx); wheel(fx)
    const tube = (pts, w = 2.7) => { curve(g, pts, P[0], w + 0.7); curve(g, pts, P[1], w - 0.4); curve(g, pts.map(([x, y]) => [x - 0.4, y - 0.5]), P[2], 0.9) }
    // โซ่ บันได
    curve(g, [[bx, wy + 1.4], [27, 34]], '#4a4444', 1); curve(g, [[bx, wy - 1.4], [27, 30]], '#4a4444', 1)
    tube([[bx, wy], [27, 32]], 2.2); tube([[bx, wy], [22, 17]], 2.2); tube([[27, 32], [21.5, 13.5]]); tube([[27, 32], [35, 27], [40.6, 13]]); tube([[23.4, 20], [33, 22], [40.6, 12.4]])
    tube([[40, 9.6], [42, 17], [fx, wy]], 2.5)
    curve(g, [[40.2, 10], [39.4, 6]], '#8d8780', 2); curve(g, [[39.6, 6], [36, 3.4], [32.6, 6.4]], '#5a5450', 2.4); curve(g, [[39.6, 6], [36, 3.4], [33.4, 6]], '#d9d2c4', 1.2); curve(g, [[34.4, 5.2], [32.4, 6.8]], '#7a3d1c', 3)
    oval(g, 27, 32, 3.6, 3.6, '#4a4444'); oval(g, 27, 32, 2.4, 2.4, '#b9b0a4'); curve(g, [[27, 32], [30, 37]], '#5a5450', 1.6); box(g, 27.6, 36.4, 5.4, 2, '#3a3432', 0.8)
    // บังโคลน
    for (const [x, a, b] of [[bx, 3.3, 5.6], [fx, 3.9, 5.7]]) { g.beginPath(); g.arc(x, wy, r + 1.9, a, b); g.strokeStyle = P[0]; g.lineWidth = 2.4; g.stroke(); g.strokeStyle = P[1]; g.lineWidth = 1.3; g.stroke() }
    // อานหนัง
    curve(g, [[21.5, 13.5], [21, 10.6]], '#8d8780', 1.8); oval(g, 20.4, 9.6, 6.2, 2.7, '#4a2412'); oval(g, 19.6, 8.9, 5.2, 1.7, '#a5602e'); oval(g, 18.2, 8.5, 2.4, 0.8, '#d9995c')
    // ตะกร้าหวายหน้า
    poly(g, [[42.4, 7], [57.6, 7], [55.4, 18.6], [44.6, 18.6]], '#6b421c'); poly(g, [[43.4, 8], [56.6, 8], [54.6, 17.8], [45.4, 17.8]], '#c98f45'); for (let y = 9.4; y < 17.6; y += 2.6) for (let x = 44.4; x < 55.6; x += 2.8) box(g, x + ((y * 10) % 5 > 2 ? 1.2 : 0), y, 1.5, 1.4, '#f0c67c')
    if (cold) { oval(g, 50, 7, 7.2, 3.4, SNOW[1]); oval(g, 49.6, 6, 6.4, 2.6, SNOW[2]) }
    else if (load === 'flowers') { bush(g, 50, 5.4, 6.8, 3.6, false); [[45.6, 4.6, 0], [50, 2.8, 1], [54.4, 4.8, 3], [48, 6.6, 2], [52.4, 6.8, 0]].forEach(([x, y, k]) => bloom(g, x, y, 2.3, PETAL[k])) }
    else { for (const [x, y] of [[46.6, 5.6], [50.8, 4.4], [54, 6]]) { oval(g, x, y, 3, 3, '#7c1a22'); oval(g, x, y, 2.3, 2.3, '#d83a36'); oval(g, x - 0.7, y - 0.8, 0.8, 0.8, '#ffc0a4'); oval(g, x + 0.6, y - 2.8, 1.3, 0.6, '#6aa838', null, 1, -0.6) } }
    box(g, 41.8, 6.2, 16.4, 2, '#6b421c', 1); box(g, 42.4, 6.4, 15.2, 1, '#e8b466', 0.5)
    // ตะแกรงหลัง
    curve(g, [[6.6, 16.4], [20, 16.4]], '#4a4444', 1.8); curve(g, [[8, 16.4], [bx, wy]], '#4a4444', 1); if (cold) { oval(g, 12.4, 15.2, 6, 1.7, SNOW[1]); oval(g, 12.2, 14.7, 5.4, 1.3, SNOW[2]); oval(g, 19.8, 7.6, 5, 1.4, SNOW[2]) }
  }, EDGE)
  const MINT = ['#1d5a55', '#4fae9c', '#a8e2cf'], CORAL = ['#7a2018', '#dc5238', '#ffa384']

  // ---- น้ำตกสองชั้น: ผาหินอุ่น มอส ดอกไม้ป่า แอ่งฟอง ----
  const waterfall = (cold) => pixels(217, 197, (g) => {
    setSeed(2026)
    const ROCK = [['#4f403c', '#7d675a', '#a58c74', '#ccb395'], ['#48393a', '#705a54', '#977d6c', '#bfa285'], ['#54463f', '#87705f', '#b19779', '#d8c09c']]
    const AQUA = ['#0f7f8f', '#1fa9b4', '#4fd0d2', '#a8f0ea', '#ffffff']
    /** หินก้อน: หน้าบนสว่าง หน้าซ้ายกลาง หน้าขวาเข้ม มีรอยแตก (x,y = กึ่งกลางฐาน) */
    const rock = (x, y, w, h, k = Math.floor(rnd() * 3), snow = true) => {
      const p = ROCK[k], j = () => (rnd() - 0.5) * w * 0.07, L = x - w / 2, R = x + w / 2, T = y - h
      const top = [[L + w * 0.16 + j(), T + h * 0.1], [L + w * 0.42 + j(), T], [R - w * 0.24 + j(), T + h * 0.04], [R - w * 0.06, T + h * 0.2]], lip = [[R - w * 0.3 + j(), T + h * 0.31], [L + w * 0.36 + j(), T + h * 0.34], [L + w * 0.03, T + h * 0.25]]
      poly(g, [...top, [R, y - h * 0.4], [R - w * 0.05, y], [L + w * 0.06, y], [L, y - h * 0.42], [L + w * 0.03, T + h * 0.25]], p[0])
      const m = [L + w * 0.56 + j(), y - 1]
      poly(g, [[L + w * 0.04, T + h * 0.29], [L + w * 0.35, T + h * 0.38], [L + w * 0.3 + j(), y - 1], [L + w * 0.08, y - 1], [L + w * 0.02, y - h * 0.42]], p[2])
      poly(g, [[L + w * 0.38, T + h * 0.38], [R - w * 0.31, T + h * 0.35], m, [L + w * 0.33, y - 1]], p[1])
      poly(g, [[R - w * 0.28, T + h * 0.34], [R - w * 0.07, T + h * 0.25], [R - w * 0.03, y - h * 0.4], [R - w * 0.08, y - 1], [m[0] + 1.6, y - 1]], mix(p[0], p[1], 0.45))
      poly(g, [...top, ...lip], p[3]); poly(g, [top[1], top[2], [R - w * 0.34, T + h * 0.2], [L + w * 0.4, T + h * 0.2]], mix(p[3], '#fff2d6', 0.4))
      for (let n = 0; n < w * h * 0.035; n++) { const v = 0.36 + rnd() * 0.58, a = L + w * (0.08 + rnd() * 0.84), b = T + h * v, q = (a - L) / w, tone = q < 0.33 ? [p[3], p[1]] : q < 0.6 ? [p[2], p[0]] : [p[1], p[0]]; poly(g, [[a, b], [a + 2 + rnd() * 3, b - 1 - rnd()], [a + 1.5 + rnd() * 3, b + 1.6 + rnd() * 2.4]], mix(tone[rnd() < 0.55 ? 0 : 1], p[1], 0.35)) }
      for (let n = 0; n < w / 8; n++) oval(g, L + w * (0.2 + rnd() * 0.6), T + h * (0.08 + rnd() * 0.18), 1.1 + rnd() * 1.6, 0.7, mix(p[3], rnd() < 0.5 ? '#ffffff' : p[1], 0.4))
      for (let n = 0; n < w / 7; n++) { const a = L + w * (0.1 + rnd() * 0.8), b = T + h * (0.45 + rnd() * 0.4); curve(g, [[a, b], [a + 2 * (rnd() - 0.5), b + 3], [a + 3 * (rnd() - 0.5), b + 4 + rnd() * h * 0.12]], p[0], 0.9); if (rnd() < 0.6) curve(g, [[a - 1, b], [a - 1, b + 3]], p[3], 0.7) }
      if (cold && snow) { poly(g, [...top.map(([a, b]) => [a, b - 1.4]), ...lip.map(([a, b], i) => [a, b + (i % 2 ? 2.4 : 0)])], SNOW[1]); poly(g, [...top.map(([a, b]) => [a, b - 2]), ...lip.map(([a, b]) => [a, b - 1.6])], SNOW[2]) }
    }
    /** ม่านน้ำ: เส้นตั้งหลายเฉด ขอบบนโค้งรับน้ำ */
    const fall = (x0, x1, y0, y1, flare) => {
      const at = (t, f) => [x0 + (x1 - x0) * t + (t - 0.5) * flare * f, y0 + (y1 - y0) * f + Math.sin(t * 9) * (1 - f) * 0.8]
      poly(g, [at(0, 0), at(0.5, 0), at(1, 0), at(1, 1), at(0, 1)], AQUA[1])
      const n = Math.round((x1 - x0) * 1.7)
      for (let i = 0; i < n; i++) { const t = (i + rnd()) / n, a = rnd() < 0.42 ? 0 : rnd() * 0.75, b = Math.min(1, a + 0.22 + rnd() * 0.5), c = AQUA[t < 0.06 || t > 0.94 ? 0 : [0, 1, 2, 2, 3, 3, 4][Math.floor(rnd() * 7)]]; curve(g, [at(t, a), at(t, b)], c, 0.9 + rnd() * 0.9) }
      for (let i = 0; i < n / 2; i++) { const t = rnd(), [x, y] = at(t, 0); curve(g, [[x, y - 1.6], [x, y + 3 + rnd() * 5]], AQUA[3 + (rnd() < 0.5 ? 1 : 0)], 1.3) }
    }
    const foam = (x, y, w, h) => { for (let i = 0; i < w * 0.9; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()); oval(g, x + Math.cos(a) * r * w / 2, y + Math.sin(a) * r * h / 2, 1.8 + rnd() * 2.4, 1.3 + rnd() * 1.5, AQUA[rnd() < 0.3 ? 3 : 4]) } for (let i = 0; i < w * 0.35; i++) oval(g, x + (rnd() - 0.5) * w * 0.72, y - h * 0.4 - rnd() * 6, 0.8, 0.8, '#ffffff') }
    // เนื้อผาด้านหลังทุกก้อน ปิดช่องระหว่างหิน แล้วแซมหินเล็กในเงา
    const mass = [[8, 176], [5, 60], [14, 34], [40, 14], [74, 6], [140, 6], [172, 24], [192, 50], [211, 70], [213, 176], [176, 188], [40, 188]]
    poly(g, mass, '#41353a')
    clip(g, () => { g.beginPath(); mass.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }, () => { for (let k = 0; k < 70; k++) { const x = 6 + rnd() * 204, y = 20 + rnd() * 166, w = 9 + rnd() * 10; poly(g, [[x, y], [x + w * 0.5, y - 3], [x + w, y + 1], [x + w * 0.9, y + 11], [x + 1, y + 12]], '#5a4a48'); poly(g, [[x, y], [x + w * 0.5, y - 3], [x + w, y + 1], [x + w * 0.4, y + 3.4]], '#75615a') } })
    // ผาหลัง
    for (const [x, y, w, h] of [[56, 60, 50, 50], [92, 42, 46, 38], [128, 52, 50, 48], [160, 74, 46, 56], [30, 92, 56, 66], [186, 112, 56, 62], [22, 130, 42, 60]]) rock(x, y, w, h)
    poly(g, [[56, 34], [128, 32], [130, 108], [150, 112], [152, 176], [70, 178], [66, 108], [54, 104]], '#2f3a42')
    // น้ำบนลานหิน → ม่านบน → แอ่งกลาง → ม่านล่าง → แอ่งล่าง
    poly(g, [[66, 16], [84, 13], [106, 15], [116, 24], [120, 34], [56, 36], [58, 24]], AQUA[1]); for (let k = 0; k < 9; k++) { const y = 21 + rnd() * 12, x = 64 + rnd() * 34; curve(g, [[x, y], [x + 7, y - 1], [x + 14, y]], AQUA[2 + Math.floor(rnd() * 3)], 1.2) }
    fall(58, 118, 34, 100, 6)
    rock(60, 34, 20, 18); rock(118, 36, 22, 24); rock(88, 38, 13, 9)
    rock(48, 114, 38, 48); rock(136, 106, 40, 66)
    poly(g, [[56, 98], [124, 98], [146, 108], [140, 118], [66, 118]], AQUA[1]); foam(90, 101, 68, 12)
    fall(70, 142, 112, 172, 10); fall(126, 140, 78, 104, 2); foam(133, 105, 20, 6)
    rock(56, 158, 46, 56); rock(26, 176, 48, 54); rock(60, 178, 26, 24); rock(168, 162, 50, 64); rock(196, 176, 40, 48)
    // แอ่งล่างต่อกับลำธาร
    poly(g, [[40, 178], [62, 170], [150, 170], [176, 178], [180, 190], [160, 196], [60, 196], [38, 190]], AQUA[1])
    for (let k = 0; k < 34; k++) { const y = 176 + rnd() * 18, x = 44 + rnd() * 116; curve(g, [[x, y], [x + 5, y + (rnd() - 0.5) * 2], [x + 8 + rnd() * 6, y]], AQUA[[0, 2, 3, 4][Math.floor(rnd() * 4)]], 1.1) }
    foam(107, 173, 88, 12); foam(107, 180, 60, 6)
    rock(38, 196, 38, 26); rock(66, 197, 20, 13); rock(174, 196, 40, 28); rock(203, 195, 26, 24); rock(150, 197, 16, 10)
    // มอส พุ่ม และดอกไม้ป่า
    const F = PETAL
    ;[[32, 28, 15, 8, [F[1], F[2]]], [150, 20, 19, 9, [F[2], F[1], F[0]]], [20, 68, 14, 8, [F[3]]], [178, 48, 19, 9, [F[3], F[1]]], [40, 102, 15, 8, [F[2], F[1]]], [156, 98, 15, 8, [F[0], F[1]]], [195, 126, 17, 9, [F[2], F[4], F[1]]], [20, 122, 13, 7, [F[0]]], [58, 146, 13, 7, []], [172, 172, 11, 6, [F[1]]], [16, 182, 11, 7, [F[3], F[1]]], [208, 178, 9, 7, [F[0]]], [98, 9, 15, 6, [F[1]]]].forEach(([x, y, a, b, f]) => bush(g, x, y, a, b, cold, f))
    if (!cold) for (const [x, y] of [[44, 34], [140, 30], [28, 76], [168, 58], [184, 134], [50, 110], [148, 106]]) for (let k = 0; k < 5; k++) { const a = x + (k - 2) * 2.6, l = 5 + rnd() * 8; curve(g, [[a, y - 2], [a + 1, y + l * 0.5], [a, y + l]], GREEN[1 + (k % 3)], 1.6) }
    else for (const [x, y, n] of [[62, 38, 4], [112, 36, 4], [74, 116, 5], [132, 116, 4], [128, 82, 2]]) for (let k = 0; k < n; k++) { const h = 7 + rnd() * 12, a = x + k * 3.6 - n * 1.8; poly(g, [[a - 1.6, y], [a + 1.6, y], [a, y + h]], '#8fc3e0'); poly(g, [[a - 1, y], [a + 0.5, y], [a - 0.3, y + h * 0.8]], '#f2fbff') } // แท่งน้ำแข็ง
  }, EDGE)

  const all = {}
  for (const [n, f] of Object.entries({ busstop, 'bike-a': (c) => bike(MINT, 'flowers', c), 'bike-b': (c) => bike(CORAL, 'apples', c), waterfall })) { all[n] = f(false); all[`${n}-winter`] = f(true) }
  return Object.entries(all).map(([n, c]) => { const u = up(c); return [n, u.toDataURL('image/png'), u.width, trim(c)] })
})
for (const [n, u] of out) writeFileSync(new URL(`../art-made/props/${n}.png`, import.meta.url), Buffer.from(u.split(',')[1], 'base64'))
console.log(out.map(([n, , , t]) => `${n} ${t.join('x')}`).join(' · '))
if (process.argv[2]) {
  await page.setContent(`<body style="margin:0;background:#8fbf5a;width:1400px">${out.map(([, u, w]) => `<img src="${u}" style="image-rendering:pixelated;width:${(w / 6) * 3}px;margin:8px">`).join('')}`)
  await page.screenshot({ path: process.argv[2], fullPage: true })
}
await browser.close()
