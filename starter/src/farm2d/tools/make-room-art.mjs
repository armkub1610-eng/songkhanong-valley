// ของในห้องที่วาดเอง → art-made/props/<ชื่อ>.png (1 พิกเซลเกม = 6 px พื้นโปร่ง) แล้วรัน cut.mjs ต่อ
// ใช้: node src/farm2d/tools/make-room-art.mjs [แผ่นตรวจ.png]
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } })
await page.addScriptTag({ content: readFileSync(new URL('draw-kit.js', import.meta.url), 'utf8') })
const out = await page.evaluate(() => {
  const { rnd, setSeed, pixels, poly, curve, oval, box, beam, up, trim, WOOD } = K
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

  return Object.entries({ 'r-altar': altar, 'r-garlands': garlands, 'r-lotus-stand': tulips, 'coconut-crate': honey }).map(([n, f]) => { const c = f(), u = up(c); return [n, u.toDataURL('image/png'), u.width, trim(c)] })
})
for (const [n, u] of out) writeFileSync(new URL(`../art-made/props/${n}.png`, import.meta.url), Buffer.from(u.split(',')[1], 'base64'))
console.log(out.map(([n, , , t]) => `${n} ${t.join('x')}`).join(' · '))
if (process.argv[2]) {
  await page.setContent(`<body style="margin:0;background:#c79a62">${out.map(([, u, w]) => `<img src="${u}" style="image-rendering:pixelated;width:${(w / 6) * 5}px;margin:12px">`).join('')}`)
  await page.screenshot({ path: process.argv[2], fullPage: true })
}
await browser.close()
