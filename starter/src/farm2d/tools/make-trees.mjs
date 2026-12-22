// ต้นไม้ 4 ชนิดวาดเอง ทรงต่างกันชัด: แอปเปิล สน หลิว เบิร์ช ชนิดละ 4 ฤดู (ผลิ ร้อน ร่วง หนาว) → art-made/props/trees-{apple,pine,willow,birch}.png
// ใช้: node src/farm2d/tools/make-trees.mjs [แผ่นตรวจ.png] แล้วรัน cut.mjs และ winter.mjs ต่อ (1 พิกเซลเกม = 6 px)
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } })
await page.addScriptTag({ content: readFileSync(new URL('draw-kit.js', import.meta.url), 'utf8') })
const out = await page.evaluate(() => {
  const { rnd, setSeed, mix, pixels, poly, curve, oval, box, up, trim, strip } = K
  const TAU = Math.PI * 2
  const SNOW = ['#8fa6c8', '#c9d8ec', '#f8fbff']
  // ---- กิ่งและลำต้น ----
  const BARK = ['#3a2015', '#6b3d20', '#965a2c', '#c98a4a'], WHITE = ['#4a4440', '#b9b0a4', '#e9e2d4', '#fffdf5']
  /** ลำต้นเรียวจากโคนถึงปลาย pts = จุดกลางลำ */
  const limb = (g, pts, w0, w1, p = BARK) => {
    const N = 22, at = (t) => { const k = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)), f = k - i; const q = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))]; const h = (n) => { const [a, b, c, d] = [q(i - 1)[n], q(i)[n], q(i + 1)[n], q(i + 2)[n]]; return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3) }; return [h(0), h(1)] }
    for (const [k, col, dx] of [[1, p[0], 0], [0.78, p[1], 0], [0.5, p[2], -0.16], [0.2, p[3], -0.26]]) for (let i = 0; i <= N * 2; i++) { const t = i / N / 2, [x, y] = at(t), w = (w0 + (w1 - w0) * t ** 0.7) * k; if (w > 0.35) oval(g, x + dx * w0 * (1 - t * 0.8), y, w / 2, Math.max(w / 2, 0.8), col) }
    return at
  }
  /** กิ่งแตกแขนง (ต้นโกร๋น) คืนรายการเส้นไว้โรยหิมะ */
  const twigs = (g, x, y, a, len, w, depth, p, list = []) => {
    const [ex, ey] = [x + Math.cos(a) * len, y + Math.sin(a) * len], mid = [(x + ex) / 2 + Math.sin(a) * len * 0.12 * (rnd() - 0.5) * 2, (y + ey) / 2 + len * 0.06]
    curve(g, [[x, y], mid, [ex, ey]], p[0], w + 1); curve(g, [[x, y], mid, [ex, ey]], p[1], w); if (w > 1.2) curve(g, [[x - 0.4, y - 0.3], [mid[0] - 0.4, mid[1] - 0.3], [ex - 0.3, ey]], p[2], w * 0.45)
    list.push([[x, y], mid, [ex, ey], w])
    if (depth) for (const s of [-1, 1]) twigs(g, ex, ey, a + s * (0.32 + rnd() * 0.32) + (Math.abs(a + Math.PI / 2) > 1 ? -Math.sign(Math.cos(a)) * 0.12 : 0), len * (0.68 + rnd() * 0.16), w * 0.66, depth - 1, p, list)
    return list
  }
  const snowOn = (g, list, k = 1) => { for (const [a, m, b, w] of list) if (Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) * 0.35) { const u = w * 0.5 + 0.7; curve(g, [[a[0], a[1] - u], [m[0], m[1] - u - 0.4], [b[0], b[1] - u]], SNOW[1], 1.9 * k); curve(g, [[a[0], a[1] - u - 0.4], [m[0], m[1] - u - 0.9], [b[0], b[1] - u - 0.4]], SNOW[2], 1.2 * k) } }
/** โคนต้นบานออกเป็นพูราก 4 ง่าม */
  const roots = (g, x, y, w, p = BARK) => {
    const foot = (k, dy) => { g.beginPath(); g.moveTo(x - w * 0.44 * k, y - w * 1.1); g.quadraticCurveTo(x - w * 0.5 * k, y - w * 0.3, x - w * 1.02 * k, y - 0.6 + dy); g.quadraticCurveTo(x - w * 0.6 * k, y + 0.4 + dy, x - w * 0.42 * k, y - 0.8 + dy); g.quadraticCurveTo(x - w * 0.3 * k, y + 3.4 + dy, x - w * 0.12 * k, y + 2.6 + dy); g.quadraticCurveTo(x, y - 0.6 + dy, x + w * 0.16 * k, y + 2.8 + dy); g.quadraticCurveTo(x + w * 0.36 * k, y + 3.2 + dy, x + w * 0.44 * k, y - 0.4 + dy); g.quadraticCurveTo(x + w * 0.66 * k, y + 1.2 + dy, x + w * 1.06 * k, y + 0.4 + dy); g.quadraticCurveTo(x + w * 0.5 * k, y - w * 0.32, x + w * 0.44 * k, y - w * 1.1); g.closePath() }
    foot(1, 0); g.fillStyle = p[0]; g.fill(); foot(0.82, -0.8); g.fillStyle = p[1]; g.fill()
    g.save(); foot(0.8, -1); g.clip(); g.fillStyle = p[2]; g.fillRect(x - w * 1.1, y - w * 1.2, w * 1.02, w * 1.3); for (const d of [-0.62, -0.3, 0.1, 0.42]) curve(g, [[x + d * w * 0.4, y - w], [x + d * w * 0.5, y - w * 0.4], [x + d * w * 1.1, y + 2]], d < -0.4 ? p[3] : p[0], 0.9); g.restore()
  }
  /** ลายเปลือก: เส้นตั้งเข้ม/สว่างสลับ */
  const bark = (g, at, w, to = 0.9, p = BARK) => { for (let t = 0.02; t < to; t += 0.022) { const [a, b] = at(t), k = w * (1 - t * 0.45), d = (rnd() - 0.5) * 0.72; curve(g, [[a + d * k, b], [a + d * k + (rnd() - 0.5), b - 2 - rnd() * 3]], d < -0.12 ? (rnd() < 0.5 ? p[3] : p[1]) : p[0], 0.8) } }
  // ---- ใบ ----
  /** กลุ่มใบ: ฐานเข้ม ใบเล็กซ้อนจากล่างขึ้นบน แสงซ้ายบน · leaf(x,y,สี,มุม) */
  const clump = (g, x, y, rx, ry, pal, leaf, n = rx * ry * 0.2, dark = 0) => {
    oval(g, x, y + 0.6, rx * 0.92, ry * 0.9, pal[0])
    const L = Array.from({ length: Math.round(n) }, () => { const a = rnd() * TAU, r = Math.sqrt(rnd()); return [Math.cos(a) * r, Math.sin(a) * r] }).sort((a, b) => b[1] - a[1])
    for (const [u, v] of L) { const l = 0.5 - v * 0.42 - u * 0.24 + (rnd() - 0.5) * 0.42 - dark; leaf(x + u * rx, y + v * ry, pal[Math.max(1, Math.min(pal.length - 1, 1 + Math.floor(l * (pal.length - 1))))], Math.atan2(v + 0.5, u) + (rnd() - 0.5) * 0.9) }
  }
  const ovalLeaf = (g, a = 2.5, b = 1.5) => (x, y, c, r) => oval(g, x, y, a, b, c, null, 1, r)

  // ---- แอปเปิล: พุ่มกลมเตี้ย ลำต้นสั้นแตกง่าม ----
  const APPLE = [
    ['#4d6a34', '#5e8a30', '#d78fa8', '#f3b9cb', '#fde2ea', '#ffffff'],
    ['#17421d', '#26661f', '#3d8a22', '#62ad28', '#93cc34', '#cdea58'],
    ['#5c2f12', '#8a4a16', '#b9701c', '#d99a26', '#efc23c', '#fbe27a'],
  ]
  const fruit = (g, x, y, r, p) => { oval(g, x, y, r + 0.6, r + 0.6, p[0]); oval(g, x, y, r, r, p[1]); oval(g, x - r * 0.25, y - r * 0.3, r * 0.55, r * 0.5, p[2]); oval(g, x - r * 0.4, y - r * 0.45, r * 0.24, r * 0.24, '#fff3dc'); curve(g, [[x, y - r * 0.8], [x + 0.8, y - r * 1.5]], '#4a2a18', 0.8) }
  const RED = ['#5e0f12', '#c9231f', '#ee5238'], GREENA = ['#3f5a14', '#a3c22c', '#d8ea6a']
  const apple = (s) => pixels(172, 158, (g) => {
    setSeed(101)
    const [x, y] = [86, 150]
    roots(g, x, y, 22)
    if (s === 3) {
      const l = []
      bark(g, limb(g, [[x, y - 5], [x - 1, y - 20], [x - 4, y - 42]], 19, 12), 15)
      for (const [a, n, w] of [[-2.72, 27, 6], [-2.2, 30, 7], [-1.62, 32, 7], [-1.0, 30, 7], [-0.42, 27, 6]]) twigs(g, x - 3, y - 40, a, n, w, 4, BARK, l)
      snowOn(g, l); for (const [u, v] of [[-34, -58], [27, -68], [40, -52]]) { fruit(g, x + u, y + v, 2.8, RED); oval(g, x + u, y + v - 2.6, 2.4, 1.2, SNOW[2]) }
      for (const [u, w] of [[-9, 12], [9, 12]]) { oval(g, x + u, y + 2.4, w, 3, SNOW[1]); oval(g, x + u, y + 1.6, w - 1, 2.2, SNOW[2]) }
      return
    }
    const p = APPLE[s]
    const C = [[0, -112, 32, 24], [-34, -101, 27, 21], [33, -100, 27, 21], [-58, -78, 24, 20], [57, -77, 24, 20], [0, -88, 30, 22], [-29, -76, 25, 19], [29, -75, 25, 19], [-62, -57, 19, 14], [61, -56, 19, 14], [-44, -51, 20, 13], [43, -50, 20, 13], [0, -65, 20, 13], [-19, -55, 15, 10], [20, -54, 15, 10]]
    for (const [u, v, a, b] of C) oval(g, x + u, y + v + 3, a * 0.96, b * 0.98, p[0])
    bark(g, limb(g, [[x, y - 5], [x - 1, y - 22], [x - 3, y - 44]], 19, 13), 15)
    for (const [u, v] of [[-36, -66], [-16, -78], [16, -80], [38, -66]]) limb(g, [[x - 2, y - 38], [x + u * 0.45, y + v * 0.72], [x + u, y + v]], 9, 3)
    C.forEach(([u, v, a, b], i) => {
      clump(g, x + u, y + v, a, b, p, ovalLeaf(g), a * b * 0.34, u > 20 ? 0.12 : u < -20 ? -0.06 : 0)
      if (!s) for (let k = 0; k < 7; k++) { const [m, n] = [x + u + (rnd() - 0.5) * a * 1.6, y + v + (rnd() - 0.6) * b * 1.3]; oval(g, m, n, 2, 1.4, '#7fb32e', null, 1, rnd() * 3); if (k < 4) { for (let q = 0; q < 5; q++) oval(g, m + 3 + Math.cos(q * 1.257) * 1.5, n + Math.sin(q * 1.257) * 1.5, 1.2, 1.2, '#ffffff'); oval(g, m + 3, n, 0.9, 0.9, '#f2c13a') } }
      if (s && i % 5 !== 2) for (let k = 0; k < (s === 2 ? 3 : 2); k++) fruit(g, x + u + (rnd() - 0.5) * a * 1.3, y + v + (rnd() - 0.2) * b * 1.0, s === 2 ? 3.4 : 2.7, s === 2 ? RED : k ? GREENA : ['#6b2a14', '#d86a2c', '#f5a860'])
    })
    if (s === 2) for (const [u, v] of [[-26, 1], [22, 2.5], [33, -1]]) fruit(g, x + u, y + v, 2.8, RED)
  })

  // ---- สน: กรวยเป็นชั้น เขียวทั้งปี ----
  const PINE = [
    ['#0f3a2c', '#1d5a38', '#2f7a3c', '#57a03c', '#a6d845'],
    ['#0b2f29', '#15493a', '#1f6544', '#33854a', '#5fae54'],
    ['#1a3524', '#2f5230', '#4a6d34', '#74883a', '#b09a40'],
    ['#12332f', '#224f4a', '#35695f', '#5c8d85', '#9dbfc0'],
  ]
  const pine = (s) => pixels(124, 182, (g) => {
    setSeed(55)
    const [x, y, p] = [62, 174, PINE[s]]
    roots(g, x, y, 13); bark(g, limb(g, [[x, y - 5], [x, y - 60], [x, y - 160]], 11, 2), 9, 0.2)
    const T = [[22, 56, 34], [44, 51, 33], [66, 45, 31], [87, 38, 29], [107, 30, 27], [125, 22, 25], [141, 14, 24]]
    for (const [i, [h, w, d]] of T.entries()) {
      const base = y - h, top = base - d
      poly(g, [[x, top - 4], ...Array.from({ length: 21 }, (_, k) => { const t = k / 10 - 1; return [x + t * w, base + 3 - Math.abs(t) * 7 + (k % 2 ? 3.4 : -1.6)] }).reverse()], p[0])
      // กิ่งสน: จากลำต้นออกไปปลาย เข็มแตกสองข้าง
      const B = []
      for (let k = -8; k <= 8; k++) B.push(k / 8 + (rnd() - 0.5) * 0.05)
      for (const pass of [0, 1]) for (const t of B.sort((a, b) => Math.abs(b) - Math.abs(a))) {
        const k = pass ? 0.72 : 1, [ex, ey] = [x + t * w * k, base + (pass ? -9 : 1.5) - Math.abs(t) * (pass ? 4 : 7) + rnd() * 2], sx = x + t * w * 0.16, sy = top + d * (pass ? 0.16 : 0.3)
        const lit = 0.55 - t * 0.35 + (pass ? 0.18 : 0) + (rnd() - 0.5) * 0.25, col = p[Math.max(1, Math.min(3, 1 + Math.floor(lit * 3)))]
        const n = 9
        for (let j = 1; j <= n; j++) { const f = j / n, [m, q] = [sx + (ex - sx) * f, sy + (ey - sy) * f ** 0.85], r = 2 + 2.6 * Math.sin(f * 2.6); for (const e of [-1, 1]) curve(g, [[m, q], [m + (t * 2.2 + e * 1.1) * r * 0.5, q + r]], j > n - 2 && lit > 0.42 ? p[4] : col, 1.25) }
      }
      if (s === 3) for (const t of [-0.86, -0.55, -0.2, 0.18, 0.52, 0.84]) { const [a, b, r] = [x + t * w * 0.88, base - 5.6 - Math.abs(t) * 5.5 + rnd() * 2, w * 0.14 + 2.6]; oval(g, a, b + 1, r, 2.9, SNOW[1], null, 1, t * 0.35); oval(g, a - 0.4, b, r * 0.88, 2.2, SNOW[2], null, 1, t * 0.35) }
      if (s === 2 && i < 5) for (const t of [-0.62, 0.05, 0.58]) { const [a, b] = [x + t * w * 0.8, base - 2 - Math.abs(t) * 5]; oval(g, a, b, 1.9, 3, '#4a2614'); oval(g, a - 0.3, b - 0.3, 1.2, 2.2, '#a5652e'); box(g, a - 1, b - 0.6, 2, 0.6, '#5f3419') }
    }
    if (s === 3) { poly(g, [[x, y - 172], [x + 5, y - 158], [x, y - 161], [x - 5, y - 158]], SNOW[2]); for (const u of [-1, 1]) { oval(g, x + u * 8, y + 1.4, 11, 2.8, SNOW[1]); oval(g, x + u * 8, y + 0.7, 10, 2, SNOW[2]) } }
    else curve(g, [[x, y - 172], [x, y - 164]], p[4], 1.8)
  })

  // ---- หลิว: โดมกว้าง กิ่งห้อยเกือบถึงพื้น ----
  const WILLOW = [
    ['#4a6a1c', '#7b9a22', '#a3bf2a', '#cddf4a', '#eff48c'],
    ['#1f4d20', '#3a7426', '#5b9630', '#84b83e', '#bddb62'],
    ['#6a4712', '#a37316', '#cf9a1e', '#ecc136', '#fbe57e'],
    ['#5a4634', '#7d6549', '#a78c66', '#cdb890', '#ece2c8'],
  ]
  const willow = (s) => pixels(188, 164, (g) => {
    setSeed(900)
    const [x, y, p, bare] = [94, 155, WILLOW[s], s === 3]
    const dome = (t) => [x + t * 80, y - 62 - Math.sqrt(Math.max(0, 1 - t * t)) * 76]
    const strand = (t, len, tone, lw) => {
      if (!bare) tone += Math.round(Math.sin(t * 26) * 0.75); const [a, b] = dome(t), sway = t * 9 + (rnd() - 0.5) * 5, end = [a + sway, b + len]
      const P = (f) => [a + sway * f ** 1.4 + Math.sin(f * 3 + t * 9) * 1.2, b + len * f]
      curve(g, [[a, b], P(0.5), end], bare ? p[1] : p[Math.max(0, tone - 1)], lw)
      if (bare) { if (rnd() < 0.7) curve(g, [[a - 0.5, b], P(0.35), P(0.62)], tone > 2 ? '#e6eef8' : p[2], 0.8); return }
      for (let f = 0.04; f < 1; f += 3.1 / len) { const [m, q] = P(f); for (const e of [-1, 1]) oval(g, m + e * 1.5, q + 1, 0.95, 2.5, p[Math.max(1, Math.min(4, tone + (rnd() < 0.25 ? 1 : rnd() < 0.25 ? -1 : 0) - (f > 0.8 ? 1 : 0)))], null, 1, -e * 0.5) }
      if (!s && rnd() < 0.5) for (const f of [0.35, 0.6, 0.85]) { const [m, q] = P(f); oval(g, m + 1.8, q, 1.1, 2.2, '#fff7c2') }
    }
    if (!bare) { g.beginPath(); g.ellipse(x, y - 64, 78, 70, 0, Math.PI, 0); g.lineTo(x + 74, y - 34); g.lineTo(x + 40, y - 44); g.lineTo(x, y - 52); g.lineTo(x - 40, y - 44); g.lineTo(x - 74, y - 34); g.closePath(); g.fillStyle = p[0]; g.fill() }
    for (let k = 0; k < 34; k++) strand((k / 33) * 1.9 - 0.95, 84 + rnd() * 34 - Math.abs(k / 33 - 0.5) * 30, 1, 1)
    roots(g, x, y, 24)
    bark(g, limb(g, [[x + 1, y - 6], [x - 3, y - 24], [x + 2, y - 50], [x - 2, y - 74]], 22, 13), 18, 0.95)
    const l = []
    for (const [u, v] of [[-52, -100], [-28, -122], [0, -128], [30, -121], [54, -98]]) { limb(g, [[x, y - 62], [x + u * 0.4, y + v * 0.78], [x + u, y + v]], 10, 3); l.push([[x + u * 0.25, y - 62 + (v + 62) * 0.45], [x + u * 0.6, y - 62 + (v + 62) * 0.85], [x + u, y + v], 5]) }
    if (bare) { const arch = []
      for (let k = -6; k <= 6; k++) { const t = k / 6.6, [a, b] = dome(t); const q = [[x + t * 22, y - 66 - (1 - Math.abs(t)) * 22], [x + t * 58, b - 7 + Math.abs(t) * 6], [a + t * 3, b + 7 + Math.abs(t) * 12]]; curve(g, q, BARK[0], 3.4); curve(g, q, BARK[1], 2.2); arch.push([...q, 2.4]) }
      snowOn(g, arch, 1.25); for (let k = 0; k < 64; k++) { const t = (k / 63) * 1.94 - 0.97; strand(t, 56 + rnd() * 50 - Math.abs(t) * 8, rnd() < 0.45 ? 3 : 2, 1.5) }
      for (let k = -9; k <= 9; k++) { const t = k / 9.9, [a, b] = dome(t); if (k % 3 === 2) continue; const e = Math.atan2(t, Math.sqrt(1 - t * t)); oval(g, a, b + 1.6, 6.4 + rnd() * 2, 2.8, SNOW[1], null, 1, e); oval(g, a - 0.4, b + 0.8, 5.8 + rnd() * 2, 2, SNOW[2], null, 1, e) }
      for (const u of [-1, 1]) { oval(g, x + u * 11, y + 1.6, 14, 3.2, SNOW[1]); oval(g, x + u * 11, y + 0.8, 13, 2.4, SNOW[2]) } return }
    for (let k = 0; k < 46; k++) { const t = (k / 45) * 1.94 - 0.97; if (Math.abs(t) < 0.16 && k % 2) continue; strand(t, 62 + rnd() * 50 + Math.abs(t) * 10 - (Math.abs(t) < 0.2 ? 34 : 0), t < -0.25 ? 3 : t > 0.45 ? 2 : 2 + (k % 2), 0.9) }
    // มงกุฎใบบนโดม ห้อยสั้น
    for (let r = 0; r < 4; r++) for (let k = 0; k < 24; k++) { const t = ((k + (r % 2) * 0.5) / 23.5) * 1.9 - 0.95, [a, b] = dome(t * (1 - r * 0.13)); const yy = b + r * 9 + (r * r * 1.5), n = 20 + rnd() * 14; for (let f = 0; f < 1; f += 0.13) for (const e of [-1, 1]) oval(g, a + t * 5 * f + e * 1.6, yy + n * f, 1.05, 2.6, p[Math.max(1, Math.min(4, Math.round(3.9 - f * 2.1 - (t > 0.3 ? 0.9 : 0) + Math.sin(k * 1.9 + r) * 0.8 + (rnd() - 0.5))))], null, 1, -e * 0.5) }
  })

  // ---- เบิร์ช: ลำต้นขาวลายดำ สูงโปร่ง ----
  const BIRCH = [
    ['#4c7a22', '#6b9c28', '#93c02e', '#bfdf48', '#e6f68a'],
    ['#24592a', '#3d7f2c', '#63a434', '#92c840', '#c9e66a'],
    ['#94590f', '#c98212', '#eeb01c', '#fdd23a', '#fff09a'],
  ]
  const birch = (s) => pixels(132, 182, (g) => {
    setSeed(321)
    const [x, y] = [66, 174], lean = [[x, y - 5], [x - 2, y - 45], [x + 2, y - 95], [x, y - 150]]
    const marks = (at, from, to, w) => { for (let t = from; t < to; t += 0.045 + rnd() * 0.035) { const [a, b] = at(t), k = w * (1 - t * 0.75), e = rnd() < 0.5 ? -1 : 1; box(g, a + (e < 0 ? -k * 0.48 : 0.2), b, k * (0.28 + rnd() * 0.24), 1.1, '#3a332f', 0.4); if (rnd() < 0.3) poly(g, [[a - k * 0.4, b], [a, b - 1.6], [a + k * 0.35, b], [a, b + 1.8]], '#3a332f') } }
    const C = [[0, -152, 19, 14], [-17, -136, 19, 14], [18, -133, 19, 14], [-32, -114, 20, 14], [33, -111, 20, 14], [2, -118, 18, 13], [-41, -89, 18, 12], [42, -87, 18, 12], [-16, -95, 18, 12], [19, -92, 18, 12], [-29, -70, 16, 10], [31, -68, 16, 10], [3, -74, 13, 9]]
    const forks = [[-34, -112, 0.5], [35, -110, 0.52], [-42, -88, 0.36], [43, -86, 0.38], [-17, -134, 0.66], [19, -131, 0.68], [-30, -69, 0.27], [31, -67, 0.29]]
    const trunk = () => {
      roots(g, x, y, 13, WHITE); const at = limb(g, lean, 13, 3, WHITE); marks(at, 0.02, 0.9, 12)
      box(g, x - 6, y - 5, 12, 4, '#6b5f55', 1.5); box(g, x - 5, y - 9, 4, 3, '#4a4440', 1)
      const l = []
      for (const [u, v, t] of forks) { const [a, b] = at(t); limb(g, [[a, b], [a + (u - (a - x)) * 0.5, b + (y + v - b) * 0.42], [x + u, y + v]], 4.8, 1.6, WHITE); l.push([[a, b], [a + (u - (a - x)) * 0.5, b + (y + v - b) * 0.42], [x + u, y + v], 2.4]) }
      return l
    }
    if (s === 3) {
      const l = trunk(), fine = []
      for (const [u, v] of forks) for (const a of [-2.6, -1.9, -1.2, -0.5]) if ((u < 0 ? a < -1 : a > -2.1)) twigs(g, x + u * 0.86, y + v * 0.98 + 2, a, 12, 1.7, 2, ['#4b3a34', '#7a6358', '#a89484'], fine)
      for (const a of [-2.3, -1.8, -1.3, -0.8]) twigs(g, x, y - 146, a, 12, 1.8, 2, ['#4b3a34', '#7a6358', '#a89484'], fine)
      snowOn(g, l, 1.3); snowOn(g, fine, 0.85)
      for (const u of [-1, 1]) { oval(g, x + u * 8, y + 1.4, 11, 2.8, SNOW[1]); oval(g, x + u * 8, y + 0.7, 10, 2, SNOW[2]) }
      return
    }
    const p = BIRCH[s], leafy = ovalLeaf(g, 1.9, 1.35)
    for (const [u, v, a, b] of C.filter((_, i) => i % 3 === 2 || i > 9)) clump(g, x + u * 1.08, y + v + 4, a * 0.9, b * 0.9, p.slice(0, 3), leafy, a * b * 0.3, 0.2)
    trunk()
    C.forEach(([u, v, a, b]) => { // กลุ่มใบโปร่ง: ฐานเข้มเล็ก ใบกระจาย เห็นกิ่งขาวลอดออกมา
      clump(g, x + u, y + v, a * 0.82, b * 0.8, p, leafy, a * b * 0.42, u > 14 ? 0.14 : -0.04)
      for (let k = 0; k < 9; k++) { const t = rnd() * TAU; leafy(x + u + Math.cos(t) * a, y + v + Math.sin(t) * b, p[1 + Math.floor(rnd() * 4)], rnd() * 3) }
      if (!s) for (let k = 0; k < 3; k++) { const m = x + u + (rnd() - 0.5) * a, n = y + v + b * 0.6; oval(g, m, n + 1.8, 1, 2.8, '#c9a24a') }
    })
  })

  // ---- เมเปิล: เรือนยอดกว้างเป็นชั้น ใบแฉกห้า ร่วงแดงจัด ----
  const MAPLE = [
    ['#3d5a1e', '#5f8428', '#8bb034', '#b9d14a', '#f0a06a'],
    ['#143a1c', '#22592a', '#367a2f', '#569c38', '#8cc24c'],
    ['#4e0f10', '#8e1f18', '#c93a1e', '#ec6a26', '#fdb04a'],
  ]
  const maple = (s) => pixels(168, 186, (g) => {
    setSeed(712)
    const [x, y] = [84, 178], star = (a, b, c, r) => { g.beginPath(); for (let k = 0; k < 10; k++) { const d = k % 2 ? 1.15 : 3.1, q = r + (k * TAU) / 10; g.lineTo(a + Math.cos(q) * d, b + Math.sin(q) * d) } g.closePath(); g.fillStyle = c; g.fill() }
    const C = [[0, -150, 26, 17], [-27, -134, 27, 18], [27, -132, 27, 18], [-49, -108, 27, 18], [49, -106, 27, 18], [0, -120, 30, 19], [-60, -80, 21, 14], [60, -78, 21, 14], [-28, -92, 26, 16], [28, -90, 26, 16], [0, -76, 22, 13], [-40, -66, 18, 11], [40, -64, 18, 11]]
    roots(g, x, y, 20)
    const trunk = () => { const at = limb(g, [[x, y - 5], [x + 2, y - 30], [x - 1, y - 62], [x, y - 100]], 17, 7); bark(g, at, 14, 0.7) }
    if (s === 3) {
      const l = []; trunk()
      for (const [h, a, n, w] of [[-56, -2.55, 30, 6], [-58, -0.6, 30, 6], [-74, -2.2, 30, 6], [-76, -0.95, 30, 6], [-96, -1.85, 30, 5.6], [-96, -1.3, 30, 5.6]]) twigs(g, x, y + h, a, n, w, 3, BARK, l)
      snowOn(g, l, 1.1); for (const [u, v] of [[-48, -92], [38, -110], [58, -76], [-12, -140]]) star(x + u, y + v, '#b5442a', 0.6)
      for (const [u, w] of [[-9, 12], [9, 12]]) { oval(g, x + u, y + 2.4, w, 3, SNOW[1]); oval(g, x + u, y + 1.6, w - 1, 2.2, SNOW[2]) }
      return
    }
    const p = MAPLE[s]
    for (const [u, v, a, b] of C) oval(g, x + u, y + v + 3, a * 0.95, b * 0.96, p[0])
    trunk(); for (const [u, v] of [[-44, -82], [-24, -104], [24, -104], [44, -80]]) limb(g, [[x, y - 50], [x + u * 0.45, y + v * 0.8], [x + u, y + v]], 8, 3)
    for (const [u, v, a, b] of C) clump(g, x + u, y + v, a, b, p.slice(0, s ? 5 : 4), star, a * b * 0.2, u > 20 ? 0.14 : u < -20 ? -0.06 : 0)
    if (!s) for (const [u, v, a, b] of C) for (let k = 0; k < 5; k++) star(x + u + (rnd() - 0.6) * a * 1.5, y + v - b * (0.2 + rnd() * 0.6), p[4], rnd() * 3)
    if (s === 2) for (let k = 0; k < 16; k++) star(x + (rnd() - 0.5) * 84, y - 1 + rnd() * 5, p[2 + Math.floor(rnd() * 3)], rnd() * 3)
  })

  // ---- มะพร้าวริมหาด: ลำต้นโค้งเอน ทางใบห้อยรอบยอด ----
  const PALM = [['#1d4a24', '#2f7a30', '#56a838', '#9ad24c'], ['#163f24', '#26692c', '#469236', '#86c244'], ['#4a4a1c', '#7d7a26', '#ada233', '#dccb58'], ['#25483a', '#3f6d55', '#64917a', '#9dc0ad']]
  const palm = (s) => pixels(156, 172, (g) => {
    setSeed(840)
    const [x, y, p] = [66, 164, PALM[s]], [hx, hy] = [84, 58], T = ['#4a2c18', '#8a6238', '#b88a52', '#e0ba7e']
    for (const [u, w] of [[-7, 9], [7, 9]]) oval(g, x + u, y + 1, w, 3, s === 3 ? SNOW[1] : T[0])
    const at = limb(g, [[x, y - 2], [x + 1, y - 34], [x + 8, y - 72], [hx, hy + 2]], 15, 8, T)
    for (let t = 0.03; t < 0.97; t += 0.05) { const [a, b] = at(t), w = (15 - 7 * t ** 0.7) / 2; curve(g, [[a - w, b], [a, b + 2.4], [a + w, b]], T[0], 1.1); curve(g, [[a - w * 0.7, b + 1.4], [a - w * 0.1, b + 3.2]], T[3], 0.8) }
    /** ทางใบหนึ่งก้าน: โค้งขึ้นแล้วห้อย ใบย่อยสองข้าง */
    const frond = (a, len, tone) => {
      const ex = hx + Math.cos(a) * len, ey = hy + Math.sin(a) * len * 0.62 + len * 0.36, mx = hx + Math.cos(a) * len * 0.52, my = hy + Math.sin(a) * len * 0.62 - len * 0.2
      const P = (t) => [(1 - t) ** 2 * hx + 2 * t * (1 - t) * mx + t * t * ex, (1 - t) ** 2 * hy + 2 * t * (1 - t) * my + t * t * ey]
      for (const [dx, k, w] of [[1, 0, 3], [0, 1, 1.9]]) for (let t = 0.08; t <= 1; t += 0.036) { const [u, v] = P(t), [u2, v2] = P(Math.min(1, t + 0.02)), d = Math.atan2(v2 - v, u2 - u) || 0, L = 15 * Math.sin(0.45 + t * 2.3) + 2; for (const e of [-1, 1]) { const q = d + e * (1.0 - t * 0.35); curve(g, [[u, v], [u + Math.cos(q) * L * 0.6, v + Math.sin(q) * L * 0.6 + 1 + dx], [u + Math.cos(q) * L, v + Math.sin(q) * L + 4 + dx]], k ? p[Math.max(1, Math.min(3, tone + (e < 0 ? 1 : 0)))] : p[0], w) } }
      curve(g, [[hx, hy], [mx, my], [ex, ey]].map((_, i) => P(i / 2)), p[3], 1.3)
      if (s === 3) for (const t of [0.3, 0.45, 0.6]) { const [u, v] = P(t); oval(g, u, v - 1.4, 6, 2.2, SNOW[1]); oval(g, u, v - 2.2, 5.4, 1.6, SNOW[2]) }
    }
    for (const [a, l, t] of [[-2.7, 56, 1], [-0.45, 56, 1], [-1.95, 48, 1], [-1.15, 48, 1], [2.75, 56, 1], [0.4, 56, 1], [2.2, 44, 2], [0.95, 44, 2], [-2.35, 50, 2], [-0.8, 50, 2], [-1.57, 40, 2]]) frond(a, l, t)
    if (s !== 3) for (const [u, v] of [[-7, 7], [1, 10], [8, 6]]) { oval(g, hx + u, hy + v, 5.4, 5.8, '#3a2412'); oval(g, hx + u, hy + v, 4.4, 4.8, s === 2 ? '#a5652e' : '#7c9a34'); oval(g, hx + u - 1.4, hy + v - 1.6, 1.8, 1.8, s === 2 ? '#d39a5a' : '#bcd45e') }
  })

  return Object.entries({ apple, pine, willow, birch, maple, palm }).map(([n, f]) => { const cells = [0, 1, 2, 3].map(f), c = up(strip(cells)); return [n, c.toDataURL('image/png'), c.width, c.height, cells.map(trim)] })
})
for (const [n, u] of out) writeFileSync(new URL(`../art-made/props/trees-${n}.png`, import.meta.url), Buffer.from(u.split(',')[1], 'base64'))
console.log(out.map(([n, , , , t]) => `${n} ${t.map((v) => v.join('x')).join(' ')}`).join(' · '))
if (process.argv[2]) {
  await page.setContent(`<body style="margin:0;background:#8fbf5a">${out.map(([, u, w]) => `<img src="${u}" style="display:block;image-rendering:pixelated;width:${w / 3}px">`).join('')}`)
  await page.screenshot({ path: process.argv[2], fullPage: true })
}
await browser.close()
