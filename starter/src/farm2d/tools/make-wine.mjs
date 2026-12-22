// ชุดองุ่นและไวน์ วาดเองทั้งหมดด้วยโค้ด (ไม่ได้ตัดจากภาพอื่น ไม่มียี่ห้อจริง)
// ใช้: node src/farm2d/tools/make-wine.mjs [แผ่นตรวจ.png] แล้วรัน cut.mjs และ winter.mjs ต่อ
// ได้: art-made/props/{crops-grape,wine-barrel-empty,wine-barrel-aging,wine-barrel-ready,wine-cellar,wine-cellar-winter}.png (1 พิกเซลในเกม = 6×6)
//      และไอคอน 48×48 ใน src/ui/pixel/v3/icons/{grape,seed-grape,wine}.png
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } })
const out = await page.evaluate(() => {
  const SS = 8, UP = 6
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('') }
  const INK = '#3a2118'
  /** วาดเวกเตอร์ที่ 8 เท่า แล้วลงพิกเซลจริง: ขอบคม สีจำกัด เส้นขอบเข้มรอบรูป */
  const pixels = (w, h, draw, { outline = true } = {}) => {
    const hi = Object.assign(document.createElement('canvas'), { width: w * SS, height: h * SS }), g = hi.getContext('2d')
    g.scale(SS, SS); g.lineJoin = g.lineCap = 'round'
    draw(g)
    const s = g.getImageData(0, 0, w * SS, h * SS).data
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), q = c.getContext('2d'), im = q.createImageData(w, h), d = im.data
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let [r, gr, b, a] = [0, 0, 0, 0]
      for (let v = 0; v < SS; v++) for (let u = 0; u < SS; u++) { const i = ((y * SS + v) * w * SS + x * SS + u) * 4, k = s[i + 3]; r += s[i] * k; gr += s[i + 1] * k; b += s[i + 2] * k; a += k }
      if (a < 255 * SS * SS * 0.5) continue
      const o = (y * w + x) * 4
      ;[r, gr, b].forEach((v, n) => { d[o + n] = Math.min(255, Math.round(v / a / 9) * 9) })
      d[o + 3] = 255
    }
    if (outline) {
      const edge = []
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (d[o + 3] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => { const [a, b] = [x + u, y + v]; return a < 0 || b < 0 || a >= w || b >= h || !d[(b * w + a) * 4 + 3] })) edge.push(o) }
      for (const o of edge) { const l = d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11; const k = l > 205 ? 0.62 : l > 70 ? 0.5 : 0.9; for (let n = 0; n < 3; n++) d[o + n] = d[o + n] * k }
    }
    q.putImageData(im, 0, 0)
    return c
  }
  const poly = (g, pts, fill, stroke, lw = 1) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill() } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke() } }
  const curve = (g, pts, color, lw) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i + 1 < pts.length; i += 2) g.quadraticCurveTo(...pts[i], ...pts[i + 1]); g.strokeStyle = color; g.lineWidth = lw; g.stroke() }
  const oval = (g, x, y, rx, ry, fill, stroke, lw = 1, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill() } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke() } }
  const box = (g, x, y, w, h, fill, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill() }

  // ---- ใบองุ่น 5 แฉก · พวงองุ่น · ไม้ ----
  const GREEN = ['#1f5320', '#3f8a1f', '#6bb526', '#a5dc3f'], YOUNG = ['#2f6b1c', '#5fa322', '#8fcf34', '#c8ee62']
  const DRY = ['#4f2f17', '#8a5524', '#b57c34', '#d9a95a'], FROST = ['#55716f', '#8ba7a6', '#b8cfd2', '#eef6fb']
  const leaf = (g, x, y, r, rot, p = GREEN) => {
    const at = (k) => Array.from({ length: 41 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2
      const lobe = 0.56 + 0.44 * Math.abs(Math.cos(a * 2.5)) ** 0.8 + (i % 2 ? 0.05 : 0)
      const stem = a < 0.32 || a > Math.PI * 2 - 0.32 ? 0.42 : 1
      return [Math.sin(a) * r * lobe * stem * k, -Math.cos(a) * r * lobe * stem * k]
    })
    g.save(); g.translate(x, y); g.rotate(rot)
    poly(g, at(1), p[1], p[0], 1.5)
    poly(g, at(0.8).map(([a, b]) => [a - 0.4, b - 0.5]), p[2])
    g.save(); g.beginPath(); g.rect(-r * 1.2, -r * 1.2, r * 1.15, r * 2); g.clip(); poly(g, at(0.56).map(([a, b]) => [a - r * 0.12, b - r * 0.1]), p[3]); g.restore()
    for (const [a, k] of [[0, 0.86], [1.15, 0.7], [-1.15, 0.7]]) { g.beginPath(); g.moveTo(0, -r * 0.25); g.lineTo(Math.sin(a) * r * k, Math.cos(a) * r * k); g.strokeStyle = p[1]; g.lineWidth = 0.55; g.stroke() }
    g.restore()
  }
  const PURPLE = ['#2a0e45', '#5a2390', '#8440bd', '#d9b4f5'], RAISIN = ['#2c1a1c', '#4a2c30', '#6b4344', '#93695f']
  const bunch = (g, x, y, rad, rows, p = PURPLE) => {
    const step = rad * 1.72
    rows.forEach((n, r) => { for (let i = 0; i < n; i++) oval(g, x + (i - (n - 1) / 2) * step, y + r * rad * 1.5, rad + 0.7, rad + 0.7, p[0]) })
    rows.forEach((n, r) => { for (let i = 0; i < n; i++) {
      const [a, b] = [x + (i - (n - 1) / 2) * step, y + r * rad * 1.5]
      oval(g, a, b, rad, rad, p[0]); oval(g, a - 0.1, b - 0.15, rad * 0.84, rad * 0.84, i === n - 1 && n > 1 ? mix(p[0], p[1], 0.7) : p[1]); oval(g, a - rad * 0.18, b - rad * 0.2, rad * 0.56, rad * 0.56, p[2]); oval(g, a - rad * 0.32, b - rad * 0.36, rad * 0.27, rad * 0.27, p[3])
    } })
  }
  const WOOD = ['#5a3018', '#96592b', '#c17f3e', '#e6b069']
  /** ไม้ท่อนเหลี่ยม: ด้านซ้าย/บนสว่าง มีเสี้ยน */
  const beam = (g, x, y, w, h, p = WOOD) => {
    box(g, x, y, w, h, p[0]); box(g, x + 0.7, y + 0.7, w - 1.4, h - 1.4, p[1])
    if (h > w) { box(g, x + 0.7, y + 0.7, (w - 1.4) * 0.6, h - 1.4, p[2]); box(g, x + 0.7, y + 0.7, (w - 1.4) * 0.22, h - 1.4, p[3]); for (let k = y + 4; k < y + h - 3; k += 6 + rnd() * 5) box(g, x + w * 0.45, k, 0.7, 2.6, p[1]) }
    else { box(g, x + 0.7, y + 0.7, w - 1.4, (h - 1.4) * 0.6, p[2]); box(g, x + 0.7, y + 0.7, w - 1.4, (h - 1.4) * 0.22, p[3]); for (let k = x + 4; k < x + w - 3; k += 6 + rnd() * 5) box(g, k, y + h * 0.45, 2.6, 0.7, p[1]) }
  }
  const soil = (g, x, y, w) => {
    oval(g, x, y, w / 2, 3.6, '#4d2716')
    for (let i = 0; i < w * 0.9; i++) { const a = rnd() * Math.PI * 2, k = Math.sqrt(rnd()); const [u, v] = [x + Math.cos(a) * k * (w / 2 - 1.5), y - 0.6 + Math.sin(a) * k * 2.7]; oval(g, u, v, 1.7, 1.2, '#6b3a20'); oval(g, u - 0.2, v - 0.4, 1.1, 0.7, rnd() < 0.5 ? '#a4623a' : '#8a4d2b') }
  }
  /** ค้างไม้: เสา 2 ต้น คาน 2 ชั้น เชือกผูก */
  const trellis = (g, top, bottom, x0, x1) => {
    beam(g, x0 - 3, top + 4, x1 - x0 + 6, 3.4); beam(g, x0 - 2, top + 16, x1 - x0 + 4, 3)
    for (const x of [x0, x1]) { beam(g, x - 2, top, 4, bottom - top); for (const y of [top + 5.6, top + 17.4]) { box(g, x - 2.4, y - 1.4, 4.8, 2.8, '#7d5a2c'); box(g, x - 2.2, y - 1, 4.4, 0.8, '#f0d79a'); box(g, x - 2.2, y + 0.6, 4.4, 0.8, '#d2b06a') } }
  }
  const trunk = (g, x, y, top, x0, x1, c = ['#4a2a18', '#8a5a34']) => { for (const [k, col] of [[2.6, c[0]], [1.3, c[1]]]) { curve(g, [[x, y], [x + 3, y - 7], [x - 0.5, y - 13], [x - 3, y - 18], [x, top + 5]], col, k); curve(g, [[x, top + 7], [x - 6, top + 3], [x0 + 2, top + 5]], col, k * 0.75); curve(g, [[x, top + 7], [x + 6, top + 3], [x1 - 2, top + 5]], col, k * 0.75) } }
  const tendril = (g, x, y, s, col = '#6fae2a') => curve(g, [[x, y], [x + 4 * s, y - 1], [x + 4.6 * s, y - 4], [x + 4.4 * s, y - 6], [x + 2.6 * s, y - 5]], col, 0.9)
  const blossom = (g, x, y) => { curve(g, [[x, y - 2], [x, y + 3], [x, y + 6]], '#7fae35', 0.9); for (const [u, v] of [[-2.2, 0], [0, -0.6], [2.2, 0], [-1.5, 2], [1.5, 2], [0, 3.6], [0, 5.6]]) { oval(g, x + u, y + v, 1.5, 1.4, '#7d8b2c'); oval(g, x + u - 0.1, y + v - 0.2, 1.1, 1, '#f4f0b4'); oval(g, x + u - 0.3, y + v - 0.4, 0.5, 0.5, '#ffffff') } }

  // ชิ้นที่ผ่าน cut.mjs ไม่ต้องใส่เส้นขอบที่นี่ (ตัวตัดใส่ให้)
  const CUT = { outline: false }
  const CW = 52, CH = 50, GY = 45
  const plant = (n) => pixels(CW, CH, (g) => {
    seed = 31 + n * 7
    const [cx, x0, x1, top] = [26, 11, 41, 6]
    if (n === 0) {
      // ต้นกล้า: ไม้หลักสั้น ใบอ่อนสามใบ
      soil(g, cx, GY - 1, 24); beam(g, cx + 3, GY - 18, 3, 17)
      curve(g, [[cx - 1, GY - 2], [cx - 2, GY - 7], [cx, GY - 12]], '#3f7a1d', 2); curve(g, [[cx - 1, GY - 2], [cx - 2, GY - 7], [cx, GY - 12]], '#8fcf34', 0.9)
      leaf(g, cx - 5.5, GY - 9, 4.4, 1.1, YOUNG); leaf(g, cx + 4.4, GY - 8, 3.8, -1, YOUNG); leaf(g, cx - 0.5, GY - 14.5, 4, 0.1, YOUNG)
      return
    }
    soil(g, cx, GY - 1, 40)
    trellis(g, top, GY - 1, x0, x1)
    if (n === 1) {
      const p = [[cx, GY - 2], [cx + 4, GY - 9], [cx, GY - 15], [cx - 3, GY - 21], [cx + 1, GY - 27]]
      curve(g, p, '#4d3a1a', 2.4); curve(g, p, '#8aa83a', 1.1)
      tendril(g, cx + 1, GY - 27, 1)
      for (const [x, y, r, a] of [[-7, -7, 4.6, 0.9], [7, -10, 4.8, -0.8], [-6, -17, 5, 0.7], [6, -21, 4.6, -0.6], [-2, -29, 4.4, 0.2]]) leaf(g, cx + x, GY + y, r, a, YOUNG)
      return
    }
    if (n === 4) {
      // เหี่ยว: เถาแห้ง ใบน้ำตาลห้อย พวงแห้ง
      trunk(g, cx, GY - 2, top, x0, x1, ['#3f2a1c', '#7a6048'])
      tendril(g, x1 - 6, top + 8, 1, '#8a6a42'); tendril(g, cx - 6, top + 4, -1, '#8a6a42')
      for (const [x, y, r, a] of [[-11, 13, 4.2, 0.5], [10, 12, 4.4, -0.4], [-3, 23, 3.6, 0.6], [5, 30, 3.2, -0.7]]) leaf(g, cx + x, top + y, r, a, DRY)
      bunch(g, cx - 6, top + 12, 1.5, [3, 2, 1], RAISIN); bunch(g, cx + 4, top + 13, 1.5, [2, 2, 1], RAISIN)
      leaf(g, cx - 12, GY - 1, 3, 1.4, DRY); leaf(g, cx + 13, GY - 0.5, 2.8, -1.2, DRY)
      return
    }
    trunk(g, cx, GY - 2, top, x0, x1)
    const back = [[-15, 13, 5], [15, 13, 5], [-8, 21, 5], [9, 21, 5], [-15, 24, 4.4], [15, 25, 4.4], [0, 14, 5]]
    for (const [x, y, r] of back) leaf(g, cx + x, top + y, r, x * 0.05, ['#1b471c', '#2f6d1c', '#478f22', '#63a92c'])
    tendril(g, x1 + 1, top + 5, 1); tendril(g, x0 - 1, top + 9, -1)
    if (n === 3) for (const [x, y, rows] of [[-11, 15, [3, 4, 3, 2, 1]], [1, 18, [3, 4, 3, 3, 2, 1]], [12, 14, [3, 4, 3, 2, 1]]]) bunch(g, cx + x, top + y, 1.75, rows)
    const front = [[-16, 6, 5.4, 0.5], [-7, 3, 5.6, -0.2], [3, 4, 5.6, 0.2], [12, 3, 5.4, -0.3], [18, 9, 4.8, -0.6], [-5, 11, 4.6, 0.5], [7, 11, 4.6, -0.4]]
    for (const [x, y, r, a] of front) leaf(g, cx + x, top + y, r, a)
    if (n === 2) { for (const [x, y] of [[-12, 13], [0, 15], [12, 13], [-6, 23], [8, 23]]) blossom(g, cx + x, top + y); leaf(g, cx - 4, GY - 8, 3.8, 0.8); leaf(g, cx + 5, GY - 7, 3.6, -0.8) }
    else { leaf(g, cx - 5, GY - 6, 3.8, 0.8); leaf(g, cx + 6, GY - 5, 3.6, -0.8) }
  }, CUT)
  const grapeArt = (g, x, y, k) => {
    curve(g, [[x, y + 3 * k], [x - 1 * k, y - 4 * k], [x + 4 * k, y - 7 * k]], '#4a2a18', 2.6 * k); curve(g, [[x, y + 3 * k], [x - 1 * k, y - 4 * k], [x + 4 * k, y - 7 * k]], '#a56c38', 1.2 * k)
    bunch(g, x, y + 6 * k, 3.5 * k, [4, 5, 4, 3, 2, 1])
    leaf(g, x - 7 * k, y + 1 * k, 7.4 * k, 0.75); leaf(g, x + 8 * k, y + 1 * k, 6.2 * k, -0.7)
    tendril(g, x + 5 * k, y - 4 * k, 1.1 * k)
  }
  const icon = (draw) => pixels(48, 48, draw)
  const grape = icon((g) => grapeArt(g, 23, 10, 1))
  const pouch = icon((g) => {
    // ถุงผ้าผูกเชือก ปักรูปพวงองุ่น เมล็ดหกข้างถุง
    const body = [[13, 17], [8, 27], [6, 38], [10, 45], [37, 45], [41, 38], [39, 27], [33, 17]]
    poly(g, body, '#d9a860', '#6b4320', 1.6)
    poly(g, [[14, 18], [10, 27], [8.5, 37], [11.5, 43], [21, 43.5], [17, 30], [20, 18]], '#efcb8a')
    poly(g, [[32, 18], [37.5, 28], [39.4, 38], [36, 43.6], [30, 43.6], [34, 32]], '#b98343')
    poly(g, [[12, 6], [17, 9], [20, 5], [24, 8.5], [28, 5], [31, 9], [36, 6], [33, 16], [14, 16]], '#e6bc78', '#6b4320', 1.4)
    for (const x of [17, 21, 25.5, 30]) curve(g, [[x, 9.5], [x + 0.4, 12], [x - 0.2, 15]], '#a87238', 0.9)
    box(g, 12.4, 14.6, 22.2, 4, '#6d2a86', 2); box(g, 13, 15.2, 21, 1.4, '#a85cc6', 1)
    curve(g, [[31, 17], [37, 18], [36, 25]], '#6d2a86', 1.7); curve(g, [[30, 18], [32, 21], [31.4, 26]], '#8d3fae', 1.5)
    bunch(g, 23, 28.5, 2.35, [3, 4, 3, 2, 1]); leaf(g, 20, 26, 3.6, 0.7); leaf(g, 26.4, 26, 3.3, -0.7)
    for (const [x, y, a] of [[4.5, 44, 0.5], [42.6, 44.4, -0.4], [45, 41.5, 0.9]]) { oval(g, x, y, 2.1, 1.6, '#4c2a14', null, 1, a); oval(g, x - 0.3, y - 0.4, 1.2, 0.8, '#b8793e', null, 1, a) }
  })
  const bottleShape = (g, x, y, k) => { g.beginPath(); g.moveTo(x - 2.9 * k, y - 38 * k); g.lineTo(x - 2.9 * k, y - 28 * k); g.bezierCurveTo(x - 3 * k, y - 24 * k, x - 7.6 * k, y - 24 * k, x - 7.6 * k, y - 18 * k); g.lineTo(x - 7.6 * k, y - 1.6 * k); g.quadraticCurveTo(x - 7.4 * k, y, x - 5.6 * k, y); g.lineTo(x + 5.6 * k, y); g.quadraticCurveTo(x + 7.4 * k, y, x + 7.6 * k, y - 1.6 * k); g.lineTo(x + 7.6 * k, y - 18 * k); g.bezierCurveTo(x + 7.6 * k, y - 24 * k, x + 3 * k, y - 24 * k, x + 2.9 * k, y - 28 * k); g.lineTo(x + 2.9 * k, y - 38 * k); g.closePath() }
  const bottle = (g, x, y, k) => {
    bottleShape(g, x, y, k); g.fillStyle = '#1f3d26'; g.fill(); g.strokeStyle = '#10231a'; g.lineWidth = 1.5 * k; g.stroke()
    g.save(); bottleShape(g, x, y, k); g.clip()
    box(g, x - 6.6 * k, y - 25 * k, 4.4 * k, 26 * k, '#3f7a42'); box(g, x - 6 * k, y - 21 * k, 1.5 * k, 19 * k, '#9ed48a'); box(g, x + 4.6 * k, y - 24 * k, 3 * k, 24 * k, '#142a1c'); box(g, x - 1.9 * k, y - 34 * k, 1.2 * k, 10 * k, '#7fbf74')
    // ฉลากกระดาษเรียบ ไม่มีตัวหนังสือ
    box(g, x - 7.8 * k, y - 16.5 * k, 15.6 * k, 11.5 * k, '#a98a5c'); box(g, x - 7.8 * k, y - 15.7 * k, 15.6 * k, 9.9 * k, '#f6e8c4'); box(g, x + 3.8 * k, y - 15.7 * k, 4 * k, 9.9 * k, '#dcc592')
    box(g, x - 7.8 * k, y - 14.4 * k, 15.6 * k, 0.8 * k, '#b0476a'); box(g, x - 7.8 * k, y - 7.9 * k, 15.6 * k, 0.8 * k, '#b0476a')
    g.restore()
    box(g, x - 3.6 * k, y - 40 * k, 7.2 * k, 9.4 * k, '#4d1024', 1); box(g, x - 2.8 * k, y - 39.2 * k, 5.6 * k, 7.8 * k, '#97264a', 0.8); box(g, x - 2.2 * k, y - 39 * k, 1.4 * k, 7.4 * k, '#e07a98', 0.6); box(g, x - 3.6 * k, y - 32.4 * k, 7.2 * k, 1.5 * k, '#651730')
  }
  const wine = icon((g) => bottle(g, 24, 45, 1.04))

  // ---- ถังโอ๊ก: ตั้งตรง มองเห็นฝาบน ----
  const OAK = ['#4d2a14', '#8f5426', '#bd7b38', '#e2ab5e']
  const staves = (g, x, y, w, h, lidY) => {
    const side = (k) => { g.beginPath(); g.moveTo(x - w * 0.43 * k, lidY); g.quadraticCurveTo(x - w * 0.58 * k, lidY + h * 0.5, x - w * 0.43 * k, lidY + h); g.quadraticCurveTo(x, lidY + h + 5.5, x + w * 0.43 * k, lidY + h); g.quadraticCurveTo(x + w * 0.58 * k, lidY + h * 0.5, x + w * 0.43 * k, lidY); g.closePath() }
    side(1); g.fillStyle = OAK[1]; g.fill(); g.strokeStyle = OAK[0]; g.lineWidth = 1.4; g.stroke()
    g.save(); side(1); g.clip()
    const n = 7
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 - 1, u = x + Math.sin(t * 1.35) * w * 0.52, ww = Math.cos(t * 1.2) * w * 0.17; g.fillStyle = t < -0.75 ? OAK[1] : t < 0.1 ? OAK[t < -0.2 ? 3 : 2] : t < 0.6 ? OAK[2] : OAK[1]; g.fillRect(u - ww / 2, lidY - 3, ww, h + 10); g.fillStyle = OAK[0]; g.fillRect(u + ww / 2 - 0.4, lidY - 3, 0.9, h + 10); for (let k = 0; k < 3; k++) { g.fillStyle = OAK[1]; g.fillRect(u - ww * 0.2 + rnd() * 1.5, lidY + rnd() * h, 0.8, 3) } }
    for (const k of [0.12, 0.4, 0.72, 0.97]) for (const [dy, col, lw] of [[0, '#2b2d33', 3.4], [-0.3, '#6d7078', 1.9], [-0.8, '#b9bdc4', 0.8]]) { g.beginPath(); g.moveTo(x - w * 0.62, lidY + h * k - 1 + dy); g.quadraticCurveTo(x, lidY + h * k + 5.2 + dy, x + w * 0.62, lidY + h * k - 1 + dy); g.strokeStyle = col; g.lineWidth = lw; g.stroke() }
    g.restore()
  }
  const glass = (g, x, y, k = 1) => { box(g, x - 0.6 * k, y - 5 * k, 1.2 * k, 4.4 * k, '#cfe3ea'); oval(g, x, y - 0.4 * k, 2.8 * k, 1 * k, '#cfe3ea', '#5d7780', 0.6); g.beginPath(); g.moveTo(x - 3.2 * k, y - 12 * k); g.quadraticCurveTo(x - 4 * k, y - 5 * k, x, y - 4.6 * k); g.quadraticCurveTo(x + 4 * k, y - 5 * k, x + 3.2 * k, y - 12 * k); g.closePath(); g.fillStyle = '#e4f2f6'; g.fill(); g.strokeStyle = '#5d7780'; g.lineWidth = 0.8; g.stroke(); g.save(); g.clip(); g.fillStyle = '#8e1f4c'; g.fillRect(x - 5 * k, y - 9.6 * k, 10 * k, 6 * k); g.fillStyle = '#d2527f'; g.fillRect(x - 2.4 * k, y - 9.2 * k, 1.2 * k, 3 * k); g.restore() }
  const barrel = (state) => pixels(52, 56, (g) => {
    seed = 77
    const [x, w, h, lid] = [24, 32, 33, 17]
    oval(g, x + 1, 52, 17, 3, '#4b3a26')
    staves(g, x, 0, w, h, lid)
    const [rx, ry] = [w * 0.45, 5.2]
    oval(g, x, lid, rx, ry, OAK[3], OAK[0], 1.4)
    if (state === 'empty') {
      oval(g, x, lid + 0.2, rx - 2, ry - 1.4, '#24130b')
      g.save(); g.beginPath(); g.ellipse(x, lid + 0.2, rx - 2, ry - 1.4, 0, 0, Math.PI * 2); g.clip(); for (let i = -5; i < 6; i++) { box(g, x + i * 2.8, lid - 5, 2, 4.4, i < 0 ? '#5f381b' : '#7d4b24') } g.restore()
      // ฝาพิงข้างถัง
      g.save(); g.translate(43, 43); g.rotate(-0.22); oval(g, 0, 0, 5.6, 9.6, OAK[1], OAK[0], 1.4); oval(g, -0.8, -0.3, 4.2, 8, OAK[2]); for (const k of [-2.4, 0.4]) box(g, k, -8, 0.8, 16, OAK[0]); beam(g, -4.6, -1.6, 8.6, 3); g.restore()
      return
    }
    oval(g, x, lid + 0.3, rx - 1.8, ry - 1.2, OAK[2]); for (const k of [-8, -3, 2, 7]) box(g, x + k, lid - 4, 0.8, 8, OAK[1]); oval(g, x, lid + 0.3, rx - 1.2, ry - 0.8, null, OAK[0], 0.8)
    if (state === 'aging') {
      // หลอดกันอากาศมีฟอง + ป้ายรูปนาฬิกาทราย (ไม่มีตัวหนังสือ)
      box(g, x - 2.4, lid - 3, 4.8, 3.6, '#8a5a30', 1); box(g, x - 1.9, lid - 2.8, 1.6, 2.6, '#d39c5c')
      box(g, x - 3.4, lid - 12.5, 6.8, 10, '#5d7780', 2.4); box(g, x - 2.5, lid - 11.7, 5, 8.4, '#e4f2f6', 2); box(g, x - 2.5, lid - 7.4, 5, 4.2, '#a03a80', 1.4); oval(g, x - 0.8, lid - 8.6, 0.9, 0.9, '#d98fc6'); oval(g, x + 1.2, lid - 10.3, 0.8, 0.8, '#d98fc6'); box(g, x - 3.8, lid - 13.6, 7.6, 1.8, '#8a5a30', 0.8)
      curve(g, [[x - 6, lid + 11], [x, lid + 8], [x + 6, lid + 11]], '#f0d79a', 1.1)
      box(g, x - 7, lid + 10.5, 14, 14, '#5a3018', 1.6); box(g, x - 6, lid + 11.5, 12, 12, '#f3dcae', 1)
      poly(g, [[x - 3.4, lid + 13], [x + 3.4, lid + 13], [x + 0.4, lid + 17.5], [x + 3.4, lid + 22], [x - 3.4, lid + 22], [x - 0.4, lid + 17.5]], '#fffaf0', '#6b3a20', 1); poly(g, [[x - 2, lid + 21.4], [x + 2, lid + 21.4], [x, lid + 18.6]], '#8e1f4c'); poly(g, [[x - 1.6, lid + 14.8], [x + 1.6, lid + 14.8], [x, lid + 17]], '#8e1f4c'); box(g, x - 4.2, lid + 12.2, 8.4, 1.4, '#6b3a20'); box(g, x - 4.2, lid + 21.6, 8.4, 1.4, '#6b3a20')
      return
    }
    // พร้อมดื่ม: ก๊อกไม้ หยดไวน์ แก้วเต็มกับพวงองุ่นบนฝา
    glass(g, x + 6.5, lid + 1.6, 1.15)
    bunch(g, x - 5.5, lid - 5.6, 1.9, [2, 3, 3]); leaf(g, x - 6, lid - 8, 4.6, 0.2); leaf(g, x - 10.4, lid - 3.4, 3.6, 0.9)
    oval(g, x, lid + 19, 5.4, 5.4, OAK[0]); oval(g, x, lid + 19, 4.4, 4.4, OAK[1]); box(g, x - 2, lid + 16, 4, 10, '#6b4a12', 1); box(g, x - 1.3, lid + 16.6, 2.4, 8.6, '#e9b93c', 0.8); box(g, x - 1.1, lid + 17, 0.9, 7.6, '#fff0a0'); box(g, x - 4.8, lid + 13.6, 9.6, 3, '#6b4a12', 1.2); box(g, x - 4, lid + 14.2, 8, 1.6, '#e9b93c', 0.8)
    oval(g, x, lid + 28.6, 1.9, 2.3, '#8e1f4c'); oval(g, x - 0.4, lid + 28, 0.7, 0.9, '#f08fb0')
  }, CUT)

  // ---- เรือนเก็บไวน์ ----
  const stones = (g, x0, y0, x1, y1) => {
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip()
    box(g, x0, y0, x1 - x0, y1 - y0, '#5f5044')
    for (let y = y0 + 0.4, r = 0; y < y1; r++) {
      const h = 7 + rnd() * 3
      for (let x = x0 - rnd() * 9; x < x1;) {
        const w = 8 + rnd() * 9, c = mix(['#b9a78f', '#a79581', '#c6b397', '#9a8d80'][Math.floor(rnd() * 4)], '#8a7a6c', rnd() * 0.3)
        box(g, x + 0.5, y + 0.5, w - 1, h - 1, mix(c, '#4b3d34', 0.42), 1.8); box(g, x + 0.5, y + 0.5, w - 1.8, h - 2, c, 1.8); box(g, x + 1.4, y + 0.9, w - 4, 1.2, mix(c, '#fff3d8', 0.5), 0.6)
        if (rnd() < 0.5) box(g, x + 2 + rnd() * (w - 5), y + 3 + rnd() * 2, 2, 0.8, mix(c, '#4b3d34', 0.35))
        x += w
      }
      y += h
    }
    g.restore()
  }
  const lamp = (g, x, y, cold) => { box(g, x - 0.6, y - 6, 1.2, 4, '#2a2420'); poly(g, [[x - 4, y - 1.4], [x, y - 4.4], [x + 4, y - 1.4]], '#2a2420'); box(g, x - 3.4, y - 1.4, 6.8, 8.4, '#2a2420', 1); box(g, x - 2.4, y - 0.5, 4.8, 6.4, '#f7a823'); box(g, x - 1.4, y + 0.6, 2.8, 4, '#fff0a0'); box(g, x - 0.3, y - 0.5, 0.7, 6.4, '#2a2420'); if (cold) box(g, x - 3.6, y - 4.4, 7.2, 1.8, '#f8fbff', 1) }
  const snow = (g, pts) => { poly(g, pts.map(([x, y]) => [x, y + 1]), '#a9bedd'); poly(g, pts, '#f8fbff') }
  const drift = (g, x, y, w, h) => { oval(g, x, y, w, h, '#7f95b8'); oval(g, x, y - 0.8, w - 0.8, h - 0.6, '#c2d2e8'); oval(g, x - w * 0.08, y - 1.6, w * 0.88, h * 0.8, '#f8fbff') }
  const cask = (g, x, y, cold) => { // ถังนอนบนแคร่ เห็นหน้าถัง
    beam(g, x - 11, y - 4, 22, 4); oval(g, x, y - 12, 10.4, 10.4, OAK[0]); oval(g, x, y - 12, 9.4, 9.4, '#6d7078'); oval(g, x - 0.4, y - 12.4, 8.6, 8.6, '#aeb2ba'); oval(g, x, y - 12, 7.8, 7.8, OAK[0]); g.save(); g.beginPath(); g.arc(x, y - 12, 7.2, 0, Math.PI * 2); g.clip(); for (let i = -3; i < 4; i++) { box(g, x + i * 2.9 - 1.4, y - 21, 2.6, 18, i < 0 ? OAK[3] : OAK[2]) } box(g, x - 8, y - 13.4, 16, 3, OAK[1]); box(g, x - 8, y - 13.2, 16, 1, OAK[3]); g.restore(); oval(g, x, y - 8, 1.6, 1.6, '#4d1024')
    if (cold) snow(g, [[x - 9.6, y - 16], [x - 7, y - 21], [x, y - 24.4], [x + 7, y - 21], [x + 9.6, y - 16], [x + 6, y - 18], [x + 2, y - 19.4], [x - 3, y - 18.6]])
  }
  const cellar = (cold) => pixels(236, 176, (g) => {
    seed = 1234
    const cx = 118, base = 164
    const L = cold ? FROST : GREEN
    // พื้นหญ้า/หิมะ
    oval(g, cx, base, 116, 8, cold ? '#9db2c4' : '#4c7b18'); oval(g, cx, base - 1, 114, 6.6, cold ? '#e3ecf6' : '#7aa81e')
    // ปล่องลม
    stones(g, 172, 14, 190, 52); box(g, 169, 10, 24, 6, '#5f5044', 1); box(g, 170, 10.8, 22, 3.4, '#cbb99e', 1); if (cold) snow(g, [[168, 12], [171, 7], [181, 5], [191, 7], [194, 12], [186, 13], [178, 12]])
    // ผนังหินสองข้าง
    stones(g, 34, 78, 202, base - 2)
    for (const x of [34, 194]) for (let y = 80, k = 0; y < base - 4; y += 10, k++) { box(g, x - 1.4 - (k % 2) * 0, y, k % 2 ? 11 : 9, 9.4, '#6b5a4c', 1.4); box(g, x - 0.8, y + 0.4, k % 2 ? 9.4 : 7.4, 7.6, '#d2c0a4', 1.2) }
    // หลังคากระเบื้องหินชนวน
    const roof = [[40, 30], [196, 30], [214, 84], [22, 84]]
    g.save(); poly(g, roof, '#3a3a55'); g.clip()
    for (let y = 29, r = 0; y < 86; y += 6, r++) for (let x = 14 - (r % 2) * 4 - rnd() * 2; x < 222;) { const w = 7 + rnd() * 3.4, c = mix(['#5d6083', '#6a6d90', '#53567a', '#747798'][Math.floor(rnd() * 4)], '#3a3a55', rnd() * 0.2); box(g, x, y, w - 0.8, 5.3, c, 1); box(g, x + 0.6, y + 0.2, w - 2.4, 1, mix(c, '#c9cdea', 0.45)); x += w }
    if (cold) { const e = []; for (let x = 12; x <= 226; x += 4) e.push([x, 71 + Math.sin(x * 0.21) * 3 + Math.sin(x * 0.09 + 1) * 4 + rnd() * 2]); poly(g, [[12, 20], [226, 20], ...e.map(([x, y]) => [x, y + 2]).reverse()], '#a9bedd'); poly(g, [[12, 20], [226, 20], ...e.reverse()], '#f1f6fd'); for (let y = 37; y < 70; y += 7) for (let x = 20 + rnd() * 6; x < 214; x += 9 + rnd() * 8) { box(g, x, y, 5 + rnd() * 4, 0.9, '#cddcf0'); box(g, x, y - 3, 0.9, 3, '#dbe6f5') } }
    g.restore()
    beam(g, 38, 27, 160, 4.4, ['#2f2f47', '#4a4c6c', '#6a6d90', '#8e92b4']); beam(g, 20, 83, 196, 5)
    if (cold) { snow(g, [[37, 30], [40, 25], [80, 23.4], [120, 24.4], [160, 23.2], [196, 25], [199, 30]]); for (let x = 26; x < 212; x += 6 + rnd() * 7) if (Math.abs(x - cx) > 40) { const h = 4 + rnd() * 6; poly(g, [[x - 1.3, 87], [x + 1.3, 87], [x, 87 + h]], '#b9d6ee'); poly(g, [[x - 0.9, 87], [x + 0.1, 87], [x - 0.3, 85 + h]], '#f4faff') } }
    // หน้าต่างโค้งมีซี่กรง
    for (const x of [58, 178]) {
      const arch = (k) => { g.beginPath(); g.moveTo(x - 9 - k, 128 + k); g.lineTo(x - 9 - k, 110); g.arc(x, 110, 9 + k, Math.PI, 0); g.lineTo(x + 9 + k, 128 + k); g.closePath() }
      arch(4); g.fillStyle = '#5f5044'; g.fill(); arch(3.2); g.fillStyle = '#d2c0a4'; g.fill(); for (let a = 0.35; a < Math.PI; a += 0.48) { g.beginPath(); g.moveTo(x - Math.cos(a) * 9, 110 - Math.sin(a) * 9); g.lineTo(x - Math.cos(a) * 12.6, 110 - Math.sin(a) * 12.6); g.strokeStyle = '#6b5a4c'; g.lineWidth = 0.8; g.stroke() }
      arch(0.4); g.fillStyle = INK; g.fill(); arch(-1); g.fillStyle = '#e58a1e'; g.fill(); oval(g, x, 116, 5, 7, '#ffd564')
      for (const k of [-4, 0, 4]) box(g, x + k - 0.6, 100, 1.2, 28, '#2a2420'); box(g, x - 8, 114, 16, 1.2, '#2a2420'); box(g, x - 13.6, 129, 27.2, 4, '#6b5a4c', 1); box(g, x - 13, 129.2, 26, 2.2, '#dccbb0', 1); if (cold) { drift(g, x, 129, 12, 2.8) }
    }
    // หน้าจั่วหินยื่นออกมา + ประตูโค้งสองบาน
    const gable = [[cx - 36, 82], [cx, 40], [cx + 36, 82], [cx + 36, base], [cx - 36, base]]
    g.save(); g.beginPath(); gable.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.clip(); stones(g, cx - 37, 36, cx + 37, base); g.restore()
    for (const x of [cx - 37, cx + 28]) for (let y = 86, k = 0; y < base - 4; y += 10, k++) { box(g, x, y, 9.4, 9.4, '#6b5a4c', 1.4); box(g, x + 0.6, y + 0.4, 7.8, 7.6, k % 2 ? '#d8c7ab' : '#c9b698', 1.2) }
    for (const s of [-1, 1]) { const q = [[cx, 32], [cx + s * 43, 82], [cx + s * 43, 89], [cx, 40]]; poly(g, q, WOOD[1], WOOD[0], 1.4); poly(g, [[cx, 33], [cx + s * 42, 82.4], [cx + s * 42, 84.4], [cx, 35.4]], s < 0 ? WOOD[3] : WOOD[2]) }
    if (cold) for (const s of [-1, 1]) snow(g, [[cx, 27], [cx + s * 20, 49], [cx + s * 45, 78], [cx + s * 45, 83], [cx + s * 34, 73], [cx + s * 22, 59], [cx + s * 10, 45], [cx, 35]])
    // ป้ายไม้กลมรูปพวงองุ่น
    oval(g, cx, 66, 12.4, 12.4, WOOD[0]); oval(g, cx, 66, 11.2, 11.2, WOOD[2]); oval(g, cx, 66, 9.4, 9.4, '#f3dcae'); bunch(g, cx, 63, 2, [3, 4, 3, 2, 1]); leaf(g, cx - 3, 61, 3.4, 0.6); leaf(g, cx + 3.4, 61, 3.2, -0.6)
    const door = (k) => { g.beginPath(); g.moveTo(cx - 21 - k, base - 6); g.lineTo(cx - 21 - k, 112); g.arc(cx, 112, 21 + k, Math.PI, 0); g.lineTo(cx + 21 + k, base - 6); g.closePath() }
    door(6); g.fillStyle = '#5f5044'; g.fill()
    for (let i = 0; i < 11; i++) { const a = Math.PI * (i + 0.5) / 11, a0 = Math.PI * i / 11 + 0.03, a1 = Math.PI * (i + 1) / 11 - 0.03; g.beginPath(); g.arc(cx, 112, 26.2, Math.PI + a0, Math.PI + a1); g.arc(cx, 112, 21.6, Math.PI + a1, Math.PI + a0, true); g.closePath(); g.fillStyle = i === 5 ? '#ecdcbf' : a < 1.6 ? '#d8c7ab' : '#bfac90'; g.fill() }
    for (const s of [-1, 1]) for (let y = 113; y < base - 8; y += 9) box(g, s < 0 ? cx - 26.4 : cx + 21.6, y, 4.8, 8, s < 0 ? '#d8c7ab' : '#bfac90', 1)
    door(0.4); g.fillStyle = INK; g.fill()
    g.save(); door(-0.8); g.clip()
    for (let i = 0; i < 8; i++) { const x = cx - 20.4 + i * 5.1, c = ['#8a4f26', '#99592c', '#7d4620'][i % 3]; box(g, x + 0.3, 88, 4.6, 74, c); box(g, x + 0.6, 88, 1, 74, '#c48446'); for (let k = 0; k < 4; k++) box(g, x + 2.4, 94 + rnd() * 58, 0.8, 4, '#5d3216') }
    for (const y of [112, 141]) { box(g, cx - 21, y, 42, 4.6, '#26262c'); box(g, cx - 21, y + 0.6, 42, 1.4, '#7c7f88'); for (let x = cx - 18; x < cx + 20; x += 6) oval(g, x, y + 2.6, 0.9, 0.9, '#c2c5cc') }
    box(g, cx - 0.9, 88, 1.8, 76, '#2a160c')
    g.restore()
    for (const s of [-1, 1]) oval(g, cx + s * 4.6, 131, 2.3, 2.8, null, '#d9a441', 1.4)
    // ขั้นบันไดหิน
    for (const [y, w] of [[base - 7, 30], [base - 2, 36]]) { box(g, cx - w, y, w * 2, 5.4, '#6b5a4c', 1.4); box(g, cx - w + 0.8, y + 0.4, w * 2 - 1.6, 3, '#d2c0a4', 1); for (const k of [-0.4, 0.3]) box(g, cx + w * k, y + 0.4, 0.9, 5, '#6b5a4c') }
    if (cold) { drift(g, cx - 25, base - 5, 9, 3); drift(g, cx + 27, base - 1, 11, 3.4) }
    lamp(g, cx - 31, 105, cold); lamp(g, cx + 31, 105, cold)
    // เถาองุ่นเลื้อยข้างขวาขึ้นชายคา
    const vine = [[206, base - 3], [212, 140], [205, 120], [199, 104], [206, 90], [208, 80], [196, 79], [184, 78], [170, 81]]
    curve(g, vine, '#4a2a18', 3); curve(g, vine, '#96683e', 1.4)
    const vl = [[207, 152, 5], [211, 143, 5.6], [203, 137, 5], [209, 128, 6], [202, 120, 5.4], [208, 111, 6], [200, 103, 5.4], [210, 96, 6.2], [203, 88, 6], [212, 82, 6], [196, 82, 6], [187, 79, 5.6], [178, 82, 5.6], [169, 80, 5], [204, 77, 5.6], [192, 90, 4.6]]
    vl.forEach(([x, y, r], i) => { if (!cold || i % 3) leaf(g, x, y, cold ? r * 0.86 : r, Math.sin(i * 2.1) * 0.8, i % 3 === 0 ? ['#1b471c', '#2f6d1c', '#478f22', '#7ab833'] : L) })
    if (!cold) for (const [x, y] of [[184, 87], [201, 95], [211, 104], [203, 128], [173, 87]]) bunch(g, x, y, 1.8, [3, 3, 2, 1])
    if (cold) for (const [x, y, w] of [[205, 79, 9], [188, 77, 8], [209, 109, 5], [204, 133, 5]]) drift(g, x, y - 2, w, 3)
    // ถังโอ๊ก ลังขวด หิน พุ่มไม้
    cask(g, 47, base + 1, cold); cask(g, 70, base + 2, cold); 
    box(g, 160, 146, 27, 18, WOOD[0], 1); for (const [x, k] of [[165, 0], [173.5, 1], [182, 2]]) bottle(g, x, 158, 0.42)
    for (const y of [150, 156.5]) beam(g, 159.6, y, 28, 6.4)
    if (cold) snow(g, [[160, 150], [164, 148], [172, 149], [180, 147.6], [187, 150], [180, 151.4], [170, 151]])
    const rock = (x, y, r) => { oval(g, x, y, r, r * 0.72, '#5d5048'); oval(g, x - 0.4, y - 0.8, r - 1, r * 0.56, '#a39384'); oval(g, x - r * 0.25, y - r * 0.3, r * 0.45, r * 0.22, '#d5c6b3'); if (cold) drift(g, x, y - r * 0.45, r * 0.8, r * 0.36) }
    for (const [x, y, r] of [[24, base - 1, 6], [16, base + 2, 4.4], [196, base + 2, 5.4], [219, base, 6.4], [86, base + 4, 3.6]]) rock(x, y, r)
    const bush = (x, y, r, petal) => { for (const [u, v, k] of [[-0.8, 0.1, 0.6], [0.8, 0.1, 0.6], [0, -0.5, 0.75], [-0.4, 0.3, 0.6], [0.45, 0.3, 0.6]]) leaf(g, x + u * r, y + v * r, r * k, u, L); if (cold) return drift(g, x, y - r * 0.5, r * 1.02, r * 0.52); for (const [u, v] of [[-0.7, -0.3], [0, -0.8], [0.7, -0.3], [-0.2, -0.1], [0.4, 0.25], [-0.8, 0.35]]) { const [a, b] = [x + u * r, y + v * r]; for (let q = 0; q < 5; q++) oval(g, a + Math.cos(q * 1.257) * 1.5, b + Math.sin(q * 1.257) * 1.5, 1.2, 1.2, petal); oval(g, a, b, 0.9, 0.9, '#f6c02c') } }
    bush(27, 150, 9, '#b98ae6'); bush(222, 150, 7.4, '#fbf6ea'); bush(148, 158, 6, '#e8607e')
    // กอหญ้าขอบล่าง
    for (let x = 6; x < 232; x += 2.6) { if (Math.abs(x - cx) < 34) continue; const y = base + 5 - Math.abs(x - cx) * 0.03 + rnd() * 2, h = 3 + rnd() * 4; for (const s of [-1.2, 0, 1.3]) curve(g, [[x, y], [x + s, y - h * 0.6], [x + s * 1.8, y - h]], cold ? (rnd() < 0.5 ? '#f8fbff' : '#a9c0cf') : ['#4c8a18', '#83b71f', '#b4d53a'][Math.floor(rnd() * 3)], 1) }
  }, { outline: cold })

  const up = (c) => { const o = Object.assign(document.createElement('canvas'), { width: c.width * UP, height: c.height * UP }), g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.height); return o }
  const cells = [0, 1, 2, 3, 4].map(plant)
  const sheet = Object.assign(document.createElement('canvas'), { width: (CW + 8) * 6, height: CH + 4 }), sg = sheet.getContext('2d')
  cells.forEach((c, i) => sg.drawImage(c, i * (CW + 8) + 4, 2)); sg.drawImage(grape, 5 * (CW + 8) + 6, 2)
  const made = { 'props/crops-grape': up(sheet), 'props/wine-cellar': up(cellar(false)), 'props/wine-cellar-winter': up(cellar(true)), 'icons/grape': grape, 'icons/seed-grape': pouch, 'icons/wine': wine }
  for (const s of ['empty', 'aging', 'ready']) made[`props/wine-barrel-${s}`] = up(barrel(s))
  /** ขนาดจริงในเกม (px) หลังตัดขอบโปร่ง */
  const trim = (c) => { const { width: w, height: h } = c, d = c.getContext('2d').getImageData(0, 0, w, h).data; let [x0, x1, y0, y1] = [w, 0, h, 0]; for (let i = 0; i < w * h; i++) if (d[i * 4 + 3]) { x0 = Math.min(x0, i % w); x1 = Math.max(x1, i % w); y0 = Math.min(y0, Math.floor(i / w)); y1 = Math.max(y1, Math.floor(i / w)) } return [(x1 - x0 + 1) / UP, (y1 - y0 + 1) / UP] }
  return Object.entries(made).map(([n, c]) => [n, c.toDataURL('image/png'), c.width, c.height, trim(c)])
})
const DIRS = { props: new URL('../art-made/props/', import.meta.url), icons: new URL('../../ui/pixel/v3/icons/', import.meta.url) }
for (const [n, u] of out) { const [d, f] = n.split('/'); mkdirSync(DIRS[d], { recursive: true }); writeFileSync(new URL(`${f}.png`, DIRS[d]), Buffer.from(u.split(',')[1], 'base64')) }
console.log(out.map(([n, , w, h, trim]) => `${n} ${w}x${h}${n.startsWith('props/w') ? ` (ในเกม ${trim.join('x')})` : ''}`).join(' · '))
if (process.argv[2]) {
  await page.setContent(`<body style="margin:0;background:#8fbf5a;display:flex;flex-wrap:wrap;gap:12px;align-items:end">${out.map(([n, u, w]) => `<img src="${u}" style="image-rendering:pixelated;width:${n.startsWith('icons') ? 240 : n.includes('cellar') ? 708 : n.includes('crops') ? 1440 : 208}px">`).join('')}`)
  await page.screenshot({ path: process.argv[2], fullPage: true })
}
await browser.close()
