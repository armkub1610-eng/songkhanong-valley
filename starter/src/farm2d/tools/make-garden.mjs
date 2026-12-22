// แผงดอกไม้ กระถาง หิน พุ่มไม้ รั้ว ประตูรั้ว และสะพาน วาดเอง → art-made/props (1 พิกเซลเกม = 6 px พื้นโปร่ง)
// ใช้: node src/farm2d/tools/make-garden.mjs [แผ่นตรวจ.png] แล้วรัน cut.mjs และ winter.mjs ต่อ · ขนาดรั้วกับสะพานต้องเท่าเดิม ผังต่อท่อนตามความกว้างภาพ
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } })
await page.addScriptTag({ content: readFileSync(new URL('draw-kit.js', import.meta.url), 'utf8') })
const out = await page.evaluate(() => {
  const { rnd, setSeed, mix, pixels, poly, curve, oval, box, clip, beam, up, trim, strip, TAU, leaf, blade, bloom, PETAL, GREEN, FROST, SNOW, ROCK, stone, dome, LOG, CUT, log, cap, pot, grass } = K
  const P = PETAL

  // ---- แผงดอกไม้: หลังคาผ้าลายทางเล็ก ถังดอกไม้ 2 แถว ----
  const stall = (cold) => pixels(cold ? 112 : 110, cold ? 80 : 78, (g) => {
    if (cold) g.translate(1, 1)
    setSeed(61)
    const bucket = (x, y, p, r, big, tin) => {
      for (let k = 0; k < 13; k++) blade(g, x + (rnd() - 0.5) * 6, y - 12, -0.25 - rnd() * 2.65, 9 + rnd() * 8 * big, 4, (cold ? FROST : GREEN)[1 + Math.floor(rnd() * 3)])
      ;[[-7, -17], [7, -17], [-3.6, -23], [4, -22.6], [0, -16.4], [-9, -22.6], [9.2, -22.6], [0, -28]].slice(0, big > 1 ? 8 : 5).forEach(([u, v]) => (cold ? (oval(g, x + u, y + v, 2.6, 2.6, '#7c1a22'), oval(g, x + u - 0.4, y + v - 0.4, 1.8, 1.8, '#e0483a'), oval(g, x + u - 1, y + v - 1, 0.7, 0.7, '#ffd0c0')) : bloom(g, x + u, y + v, r, p)))
      pot(g, x, y, 15, 13, tin ? ['#54606e', '#8f9dab', '#d5dee6'] : ['#33548a', '#5f8bc4', '#cfe3f7'])
    }
    for (const x of [5, 101]) beam(g, x, 12, 4, 62)
    box(g, 9, 44, 92, 24, '#4a2814'); for (let x = 10; x < 100; x += 9) box(g, x, 45, 8, 22, '#8a5226')
    beam(g, 3, 42, 104, 6)
    ;[[17, P.white, 1], [36, P.lilac, 0], [55, P.pink, 1], [74, P.blue, 0], [93, P.red, 1]].forEach(([x, p, t]) => bucket(x, 44, p, 3.7, 1, t))
    beam(g, 1, 70, 108, 7)
    ;[[14, P.gold, 0], [34, P.pink, 1], [55, P.orange, 0], [76, P.white, 1], [96, P.lilac, 0]].forEach(([x, p, t]) => bucket(x, 73, p, 3.8, 1, t))
    // กันสาดผ้าลายทางชมพูครีม
    for (let k = 0; k < 11; k++) { const x = k * 10; const c = k % 2 ? ['#a5788a', '#fff4e4', '#ffffff'] : ['#8e3560', '#e5749f', '#fbb8cf']; poly(g, [[x + 3 - (k - 5) * 0.5, 0.6], [x + 13 - (k - 4) * 0.5, 0.6], [x + 10, 11], [x, 11]], c[1]); poly(g, [[x + 3 - (k - 5) * 0.5, 0.6], [x + 5.4 - (k - 5) * 0.5, 0.6], [x + 2.6, 11], [x, 11]], c[2]); g.beginPath(); g.arc(x + 5, 11, 5, 0, Math.PI); g.fillStyle = c[0]; g.fill(); g.beginPath(); g.arc(x + 5, 10.4, 4.3, 0, Math.PI); g.fillStyle = c[1]; g.fill() }
    if (cold) { // หิมะบนกันสาดและขอบชั้น
      poly(g, [[3, 0.6], [107, 0.6], [109, 7], ...Array.from({ length: 14 }, (_, i) => [109 - i * 8.3, i % 2 ? 9.4 : 6.2]), [1, 7]], SNOW[1]); poly(g, [[3, 0.2], [107, 0.2], [108.4, 5], ...Array.from({ length: 14 }, (_, i) => [108.4 - i * 8.2, i % 2 ? 7.6 : 4.8]), [1.4, 5]], SNOW[2])
      for (const [y, a, b] of [[42, 3, 107], [70, 1, 109]]) for (let x = a; x < b - 6; x += 19) { box(g, x, y - 0.6, 9, 2.4, SNOW[1], 1); box(g, x, y - 0.8, 8, 1.4, SNOW[2], 0.6) }
    }
  }, { outline: !!cold })

  // ---- กระถาง ----
  const potPink = (big) => pixels(big ? 24 : 20, big ? 26 : 23, (g) => { setSeed(big ? 5 : 4); const [x, b] = [big ? 12 : 10, big ? 25 : 22]; dome(g, x, b - 7, big ? 23 : 19, big ? 17 : 14.6, ['#24491f', '#3f7a2c', '#5b9a34', '#82bd42', '#b4da62'], { size: 6, rows: 4 }); (big ? [[6, 8], [12, 4.6], [18, 8], [9, 12.6], [15.4, 12.6]] : [[5, 7.4], [10, 4], [15, 7.4], [10, 10]]).forEach(([u, v], i) => bloom(g, u, v, 2.7, i % 3 === 2 ? P.white : P.pink)); pot(g, x, b, big ? 14 : 12, 9) })
  const potFern = () => pixels(32, 41, (g) => { setSeed(8); for (let k = 0; k < 17; k++) { const a = -0.12 - (k / 16) * 2.9, l = 13 + Math.sin((k / 16) * Math.PI) * 7, ex = 16 + Math.cos(a) * l * 0.74, ey = 24 + Math.sin(a) * l; const c = GREEN[1 + ((k * 2) % 3)]; const q = [[16, 26], [16 + Math.cos(a) * l * 0.4, 24 + Math.sin(a) * l * 1.05], [ex, ey + 4]]; curve(g, q, GREEN[0], 1.6); for (let t = 0.25; t < 1; t += 0.13) { const u = 1 - t, X = u * u * q[0][0] + 2 * u * t * q[1][0] + t * t * q[2][0], Y = u * u * q[0][1] + 2 * u * t * q[1][1] + t * t * q[2][1]; for (const s of [-1, 1]) leaf(g, X, Y, a + s * 1.1, 4.8 * (1.15 - t * 0.6), 2, c) } } pot(g, 16, 40, 17, 14) })

  // ---- หิน ----
  const rockA = () => pixels(23, 14, (g) => { setSeed(2); stone(g, 11.5, 13.4, 22, 13, ROCK[0]) })
  const rockB = () => pixels(29, 20, (g) => { setSeed(3); stone(g, 21, 19.4, 15, 9, ROCK[1]); stone(g, 12.4, 19.4, 24, 18.6, ROCK[2], 0.22) })
  const step = (w, h, k) => pixels(w + 2, h + 2, (g) => { setSeed(20 + k); const c = [['#8a7462', '#cdb498', '#ecd9bd'], ['#857a72', '#c2b6a8', '#e6dccd']][k % 2]; oval(g, w / 2 + 1, h / 2 + 1.4, w / 2, h / 2, c[0]); oval(g, w / 2 + 1, h / 2 + 0.6, w / 2 - 0.7, h / 2 - 0.8, c[1]); oval(g, w / 2 - 0.4, h / 2 - 0.2, w * 0.34, h * 0.26, c[2]); for (let i = 0; i < w / 4; i++) box(g, 4 + rnd() * (w - 8), h * 0.4 + rnd() * h * 0.4, 1.6, 0.7, c[0]) })
  const debrisStone = (k) => pixels(28, 20, (g) => { setSeed(40 + k); if (k % 2) stone(g, 21, 19, 12, 9, ROCK[(k + 1) % 3]); stone(g, k % 2 ? 11.5 : 14, 19, k % 2 ? 21 : 26, [13, 17.4, 12.4, 16.6][k], ROCK[[1, 0, 2, 1][k]], k === 1 ? 0.2 : 0); if (!(k % 2)) for (const x of [5, 23]) stone(g, x, 19.4, 6, 4.4, ROCK[2]) })
  const boulder = (k) => pixels(46, 38, (g) => { setSeed(50 + k); if (k !== 1) stone(g, 36, 37, 18, 15, ROCK[(k + 2) % 3]); stone(g, k === 1 ? 23 : 18, 37, k === 1 ? 43 : 35, [28, 36, 26, 27][k], ROCK[[1, 1, 0, 2][k]], 0.35); stone(g, k === 1 ? 8 : 33, 37.4, 11, 8, ROCK[2]); for (const x of [4, 42]) grass(g, x, 37.4, 5, 6) })

  // ---- พุ่มไม้ 4 ฤดู ----
  const LEAF = [['#28501f', '#437f2c', '#62a336', '#8ec746', '#c3e572'], ['#183f22', '#2b6a2a', '#47902f', '#71b33a', '#a8d656'], ['#5a2f14', '#96531a', '#c8801f', '#e7a92f', '#f8d468'], ['#2c4a42', '#4a6c60', '#6d8e80', '#9bb5aa', '#cfdfd8']]
  const snowcap = (g, x, y, w, h) => { poly(g, Array.from({ length: 25 }, (_, i) => { const t = i / 12 - 1; return [x + t * w * 0.43, y - h * 0.4 - Math.sqrt(Math.max(0, 1 - t * t)) * h * 0.58] }).concat(Array.from({ length: 13 }, (_, i) => { const t = 1 - i / 6; return [x + t * w * 0.43, y - h * (0.42 + (i % 2 ? 0.15 : -0.02)) + (1 - Math.abs(t)) * 3] })), SNOW[1]); poly(g, Array.from({ length: 25 }, (_, i) => { const t = i / 12 - 1; return [x - 0.8 + t * w * 0.39, y - h * 0.52 - Math.sqrt(Math.max(0, 1 - t * t)) * h * 0.47] }).concat(Array.from({ length: 13 }, (_, i) => { const t = 1 - i / 6; return [x - 0.8 + t * w * 0.39, y - h * (0.55 + (i % 2 ? 0.13 : 0)) + (1 - Math.abs(t)) * 3] })), SNOW[2]) }
  const bushGreen = (s) => pixels(60, 45, (g) => { setSeed(70 + s); dome(g, 30, 44, 58, 43, LEAF[s], { size: 11, rows: 7 }); if (s === 0) for (let k = 0; k < 7; k++) blade(g, 10 + k * 6.6, 12 + Math.abs(k - 3) * 2.6, -1.57 + (k - 3) * 0.16, 6, 3, LEAF[0][4]); if (s === 1) for (let k = 0; k < 9; k++) { const [x, y] = [9 + rnd() * 42, 18 + rnd() * 18]; oval(g, x, y, 1.9, 1.9, '#7c1a22'); oval(g, x - 0.3, y - 0.3, 1.2, 1.2, '#e0483a') } if (s === 3) snowcap(g, 30, 44, 58, 43) })
  const bushFlower = (s) => pixels(64, 46, (g) => { setSeed(80 + s); const C = [[P.pink, P.white], [P.pink, P.lilac], [P.red, P.orange], [P.white, P.white]][s]; dome(g, 32, 45, 62, 43, LEAF[s], { size: 11, rows: 7 }); if (s === 3) return snowcap(g, 32, 45, 62, 43)
    const at = [[32, 6], [20, 11], [44, 11], [31, 16], [11, 20], [53, 20], [21, 24], [42, 23], [32, 29], [12, 32], [52, 32], [23, 37], [42, 37]]; at.forEach(([x, y], i) => (s === 0 && i % 3 === 1 ? (oval(g, x, y, 2.6, 3.2, C[0][0]), oval(g, x - 0.3, y - 0.3, 1.8, 2.4, C[0][1]), oval(g, x - 0.7, y - 1, 0.8, 1.2, C[0][2])) : bloom(g, x + (rnd() - 0.5) * 3, y + (rnd() - 0.5) * 2, 4.4 + (i % 3 === 0 ? 0.8 : 0), C[i % 4 === 3 ? 1 : 0]))) })
  const small = (w, h, p, n, seed, r = 2.9) => pixels(w + 2, h + 1, (g) => { setSeed(seed); dome(g, w / 2 + 1, h, w, h - 1, LEAF[0], { size: 7.4, rows: 5 }); for (let k = 0; k < n; k++) { const a = (k / n) * TAU, q = k === 0 ? 0 : 0.62; bloom(g, w / 2 + 1 + Math.cos(a) * w * 0.4 * q, h * 0.46 + Math.sin(a) * h * 0.36 * q, r, p, '#b8641c') } })
  const wild = (s) => pixels(54, 28, (g) => { setSeed(90 + s); const L = LEAF[s]; g.beginPath(); g.ellipse(27, 24, 25, 9, 0, Math.PI, 0); g.ellipse(27, 24, 25, 3.4, 0, 0, Math.PI); g.fillStyle = L[0]; g.fill(); for (let k = 0; k < 110; k++) { const u = (rnd() - 0.5) * 2, x = 27 + u * 25, y = 26 - rnd() * 9 * Math.sqrt(1 - u * u); curve(g, [[x, y], [x + u, y - 3], [x + u * 3 + (rnd() - 0.5) * 2, y - 5 - rnd() * 4 * (1 - Math.abs(u) * 0.5)]], L[1 + Math.floor(rnd() * 4)], 1.2) }
    if (s === 3) { for (const [x, y, w] of [[14, 20, 11], [30, 16, 13], [43, 20, 9]]) { oval(g, x, y + 1, w, 3.6, SNOW[1]); oval(g, x - 0.4, y, w - 1, 2.6, SNOW[2]) } return }
    const C = [[P.white, P.gold, P.pink], [P.blue, P.white, P.gold], [P.orange, P.gold, P.red]][s]; for (let k = 0; k < 15; k++) { const u = (k / 14 - 0.5) * 2, x = 27 + u * 22, y = 21 - Math.sqrt(1 - u * u) * 13 * (0.35 + ((k * 7) % 5) / 6.4); curve(g, [[x, 23], [x, y]], L[1], 0.9); bloom(g, x, y, 2.3 + (k % 3) * 0.4, C[k % 3], k % 3 === 1 ? '#8a4a1c' : '#f6cf4a') } })

  // ---- รั้วไม้ซุง: กว้าง 78 เสาริมซ้อนกันได้ ----
  const fence = (k) => pixels(78, 37, (g) => {
    setSeed(110 + k)
    log(g, 6, 9, 66, 7); log(g, 6, 21, 66, 7)
    log(g, 35, 6, 8.6, 30.4); cap(g, 39.3, 6.4, 8.6)
    for (const x of [0.6, 66]) { log(g, x, 4, 11.4, 32.6); cap(g, x + 5.7, 4.6, 11.4) }
    if (k === 1) for (const x of [6.3, 71.7]) for (const y of [12, 24]) { curve(g, [[x - 6, y - 3.4], [x + 6, y + 3.4]], '#8a6a3c', 2.2); curve(g, [[x + 6, y - 3.4], [x - 6, y + 3.4]], '#8a6a3c', 2.2); curve(g, [[x - 6, y - 3.4], [x + 6, y + 3.4]], '#f0d9a0', 1.2); curve(g, [[x + 6, y - 3.4], [x - 6, y + 3.4]], '#f0d9a0', 1.2) }
    const vine = (pts, n, seed) => { curve(g, pts, GREEN[0], 1.5); for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, x = u * u * pts[0][0] + 2 * u * t * pts[1][0] + t * t * pts[2][0], y = u * u * pts[0][1] + 2 * u * t * pts[1][1] + t * t * pts[2][1]; blade(g, x, y, (i % 2 ? 0.6 : -2.4) + (rnd() - 0.5), 7, 5, GREEN[0]); blade(g, x, y - 0.4, (i % 2 ? 0.6 : -2.4) + (rnd() - 0.5) * 0.6, 6.4, 4.2, GREEN[1 + (i % 3)], GREEN[1]) } }
    if (k === 2) { vine([[24, 12], [48, 0], [74, 14]], 13); vine([[62, 10], [76, 20], [66, 34]], 7) }
    if (k === 3) { vine([[12, 14], [26, 4], [42, 10]], 8); vine([[46, 26], [58, 18], [66, 28]], 6); [[21, 11, 4.4], [35, 8, 3.6], [57, 23, 4.6], [63, 28, 3.4]].forEach(([x, y, r], i) => bloom(g, x, y, r, i % 2 ? P.white : P.pink)) }
  })
  const post = () => pixels(12, 30, (g) => { setSeed(120); log(g, 1.4, 4, 9.2, 25.6); cap(g, 6, 4.4, 9.4) })
  const WHITE = ['#7d7468', '#cfc5b4', '#f1e9da', '#fffdf6']
  const picket = () => pixels(76, 38, (g) => { setSeed(121); beam(g, 6, 13, 64, 5, WHITE); beam(g, 6, 25, 64, 5, WHITE); for (let k = 0; k < 6; k++) { const x = 16.4 + k * 7.6; poly(g, [[x, 11], [x + 2.6, 7.4], [x + 5.2, 11], [x + 5.2, 34], [x, 34]], WHITE[0]); poly(g, [[x + 0.7, 11.4], [x + 2.6, 8.6], [x + 4.5, 11.4], [x + 4.5, 33.2], [x + 0.7, 33.2]], WHITE[2]); box(g, x + 0.9, 11.6, 1.2, 21, WHITE[3]) } for (const x of [4, 63]) { beam(g, x, 7, 9, 30, WHITE); box(g, x - 1, 4, 11, 4, WHITE[0], 1); box(g, x - 0.3, 4.5, 9.6, 1.8, WHITE[3]); oval(g, x + 4.5, 3, 3, 2.6, WHITE[0]); oval(g, x + 4.2, 2.6, 2.2, 1.8, WHITE[3]) } for (const x of [8, 68]) grass(g, x, 37.4, 7, 7) })
  const gate = () => pixels(86, 47, (g) => { setSeed(122); const door = (x) => { box(g, x, 14, 29, 28, LOG[0], 1); for (let k = 0; k < 5; k++) { const h = [0, 2.4, 4, 5, 5.4][x < 40 ? k : 4 - k]; box(g, x + 1 + k * 5.5, 15 - h, 5, 26 + h, LOG[0]); box(g, x + 1.5 + k * 5.5, 15.6 - h, 4, 25 + h, k % 2 ? LOG[2] : '#c98a44'); box(g, x + 1.5 + k * 5.5, 15.6 - h, 1, 25 + h, LOG[3]) } beam(g, x, 19, 29, 4.6); beam(g, x, 35, 29, 4.6); const [a, b] = x < 40 ? [x + 3, x + 26] : [x + 26, x + 3]; curve(g, [[a, 34], [b, 24]], LOG[0], 4.4); curve(g, [[a, 34], [b, 24]], LOG[3], 2.4) }; door(14); door(43)
    for (const x of [1, 73]) { log(g, x, 5, 12, 41); cap(g, x + 6, 5.6, 12) } for (const [x, s] of [[13, 1], [73, -1]]) for (const y of [20.4, 36.4]) { box(g, s > 0 ? x : x - 8, y, 8, 2.2, '#2f353c', 0.6); box(g, s > 0 ? x : x - 8, y, 8, 0.8, '#8f9ba7') } oval(g, 43, 28, 3.4, 3.4, '#2f353c'); oval(g, 43, 28, 2.1, 2.1, '#c98a44'); for (const x of [7, 79]) grass(g, x, 46.4, 8, 7) })

  // ---- สะพาน ----
  const PLANK = ['#6b3a18', '#b87433', '#d99a4e', '#f3c47c']
  /** สะพานขวางลำน้ำ: พื้นเดินกว้าง 2 ช่อง y 46–110 ราวหลังโค้ง เสาใหญ่ 4 ต้น */
  const bridge = () => pixels(196, 139, (g) => {
    setSeed(130)
    for (const x of [30, 160]) log(g, x, 100, 7, 27, ['#2c170c', '#5a3018', '#7a4522', '#96592b'])
    const rail = (y0, bow, w, p) => curve(g, [[22, y0], [98, y0 - bow], [174, y0]], p, w)
    for (const x of [58, 98, 138]) log(g, x - 4, x === 98 ? 16 : 19, 8, 32)
    for (const [y, b] of [[23, 20], [38, 6]]) { rail(y, b, 8, LOG[0]); rail(y - 0.4, b, 6.2, LOG[1]); rail(y - 1.4, b, 3.6, LOG[2]); rail(y - 2.2, b, 1.2, LOG[3]) }
    for (const x of [6, 164]) { log(g, x, 7, 23, 50); cap(g, x + 11.5, 8.6, 23, 6.4) }
    // พื้นไม้มองเฉียง
    poly(g, [[27, 45], [169, 45], [176, 98], [20, 98]], PLANK[0]); const n = 14
    for (let k = 0; k < n; k++) { const [a, b, c, d] = [27 + (142 * k) / n, 27 + (142 * (k + 1)) / n, 20 + (156 * (k + 1)) / n, 20 + (156 * k) / n]; poly(g, [[a + 0.5, 45.8], [b - 0.5, 45.8], [c - 0.6, 98], [d + 0.6, 98]], ['#cf8f45', PLANK[2], '#c98640', '#dfa35a'][Math.floor(rnd() * 4)]); poly(g, [[a + 0.5, 45.8], [a + 1.8, 45.8], [d + 2, 98], [d + 0.6, 98]], PLANK[3]); for (let j = 0; j < 3; j++) { const t = 0.15 + rnd() * 0.7, x = a + (d - a) * t + 3 + rnd() * 4; curve(g, [[x, 46 + 52 * t], [x - 0.6, 50 + 52 * t]], PLANK[1], 0.8) } for (const t of [0.12, 0.88]) oval(g, a + (d - a) * t + 5, 45.8 + 52 * t, 0.8, 0.7, PLANK[0]) }
    box(g, 20, 97, 156, 8, PLANK[0])
    for (let k = 0; k < n; k++) { const x = 20 + (156 * k) / n; box(g, x + 0.6, 98, 156 / n - 1.2, 6, PLANK[3]); box(g, x + 0.6, 100.4, 156 / n - 1.2, 3.6, PLANK[2]) } box(g, 20, 104, 156, 9, LOG[0]); box(g, 21, 104.8, 154, 7, LOG[1]); box(g, 21, 105.2, 154, 2, LOG[2])
    for (const x of [1, 170]) { log(g, x, 59, 25, 79.4); cap(g, x + 12.5, 61, 25, 7); curve(g, [[x, 109], [x + 12.5, 113.6], [x + 25, 109]], '#6b4a22', 6.6); curve(g, [[x, 108.6], [x + 12.5, 113], [x + 25, 108.6]], '#e3c98e', 4.4); for (let k = 0; k < 6; k++) curve(g, [[x + 2 + k * 4, 107.6 + Math.sin((k / 5) * 3.1) * 2], [x + 4 + k * 4, 111.6 + Math.sin((k / 5) * 3.1) * 2]], '#a8874e', 0.9) }
  })
  /** สะพานตามลำน้ำ/ท่าเรือ: กระดานขวาง เสาซุงสองข้างข้างละ 3 */
  const bridgeV = () => pixels(149, 164, (g) => {
    setSeed(131); box(g, 23, 0.6, 103, 163, LOG[0])
    for (let k = 0; k < 13; k++) { const y = 1.4 + k * 12.55; box(g, 23.6, y, 101.8, 11.4, PLANK[0]); box(g, 24.4, y + 0.5, 100.2, 10.2, ['#cf8f45', PLANK[2], '#c98640', '#dfa35a'][Math.floor(rnd() * 4)]); box(g, 24.4, y + 0.5, 100.2, 1.8, PLANK[3]); box(g, 24.4, y + 9, 100.2, 1.7, PLANK[1]); for (let j = 0; j < 7; j++) box(g, 32 + rnd() * 80, y + 3.4 + rnd() * 4.4, 4 + rnd() * 8, 0.8, PLANK[1]); for (const x of [28.4, 119]) { oval(g, x, y + 5.4, 1.2, 1.2, PLANK[0]); oval(g, x - 0.3, y + 5, 0.6, 0.6, PLANK[3]) } }
    for (const x of [22, 123]) { box(g, x, 0.6, 4, 163, LOG[0]); box(g, x + 0.8, 0.6, 2, 163, LOG[2]) }
    for (const x of [1, 124]) { for (const [y, h] of [[8, 46], [54, 44], [92, 71.4]]) { log(g, x, y, 24, h); cap(g, x + 12, y + 2, 24, 7.4) } const R = x < 50 ? x + 5 : x + 19; for (const [a, b] of [[14, 58], [60, 96]]) { curve(g, [[R, a], [R + (x < 50 ? -4 : 4), (a + b) / 2 + 6], [R, b]], '#6b4a22', 3); curve(g, [[R, a], [R + (x < 50 ? -4 : 4), (a + b) / 2 + 6], [R, b]], '#e3c98e', 1.6) } }
  })

  const S4 = [0, 1, 2, 3]
  const one = { 'stall-flower': stall(), 'stall-flower-winter': stall(true), 'pot-pink': potPink(0), 'pot-pink2': potPink(1), 'pot-fern': potFern(), 'rock-a': rockA(), 'rock-b': rockB(), 'bush-yellow': small(32, 29, P.gold, 6, 101, 3.4), 'bush-gold': small(25, 20, P.gold, 5, 102, 2.6), 'step-a': step(20, 9, 0), 'step-b': step(15, 6.4, 1), 'step-c': step(12, 5.4, 0), 'step-d': step(20, 9, 3), 'step-e': step(19, 9, 2), 'step-f': step(18, 8, 5), 'fence-post': post(), 'bridge-v': bridgeV() }
  const sheets = { 'bushes-flowering': S4.map(bushFlower), 'bushes-green': S4.map(bushGreen), 'flowers-wild': S4.map(wild), 'debris-rock': S4.map(debrisStone), 'debris-boulder': S4.map(boulder), 'fences-wood': S4.map(fence), 'fences-white': [picket()], 'fences-gate': [gate()], 'farm-bridge': [bridge()] }
  return [...Object.entries(one).map(([n, c]) => [n, c, [trim(c)]]), ...Object.entries(sheets).map(([n, l]) => [n, strip(l), l.map(trim)])].map(([n, c, t]) => { const u = up(c); return [n, u.toDataURL('image/png'), u.width, t] })
})
for (const [n, u] of out) writeFileSync(new URL(`../art-made/props/${n}.png`, import.meta.url), Buffer.from(u.split(',')[1], 'base64'))
console.log(out.map(([n, , , t]) => `${n} ${t.map((v) => v.join('x')).join(' ')}`).join(' · '))
if (process.argv[2]) {
  await page.setContent(`<body style="margin:0;background:#8fb45a;width:1500px">${out.map(([, u, w]) => `<img src="${u}" style="image-rendering:pixelated;width:${(w / 6) * 3}px;margin:8px">`).join('')}`)
  await page.screenshot({ path: process.argv[2], fullPage: true })
}
await browser.close()
