// ของในแผนที่ v5 วาดเอง: หน้าผา 4 ฤดู บันไดหิน ป้ายประกาศ เวทีเล็กของลานเทศกาล → art-made/props (1 พิกเซลเกม = 6 px พื้นโปร่ง)
// ใช้: node src/farm2d/tools/make-v5.mjs [แผ่นตรวจ.png] แล้วรัน cut.mjs และ winter.mjs ต่อ
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { need } from './art-source.mjs'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } })
await page.addScriptTag({ content: readFileSync(new URL('draw-kit.js', import.meta.url), 'utf8') })
// ต้นแอปเปิลทองกลางเมือง: ต้นใหญ่ของเราเอง เติมแอปเปิลทองบนเรือนยอด
const big = {}
for (const s of ['spring', 'summer', 'autumn', 'winter']) big[s] = 'data:image/png;base64,' + need(`props/trees-kun-${s}.png`).toString('base64')
const gold = await page.evaluate(async (big) => {
  const { setSeed, rnd, oval, curve, canvas } = K, out = {}
  for (const [i, [s, url]] of Object.entries(big).entries()) {
    const img = new Image(); img.src = url; await img.decode()
    const c = canvas(img.width, img.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height).data, leafy = (x, y) => { const o = (Math.round(y) * c.width + Math.round(x)) * 4; return Math.max(d[o], d[o + 1], d[o + 2]) - Math.min(d[o], d[o + 1], d[o + 2]) > (i === 3 ? 20 : 45) }
    const R = [11, 13, 15, 13][i], want = [20, 30, 40, 12][i], put = []
    setSeed(777)
    for (let n = 0; n < 9000 && put.length < want; n++) {
      const [x, y] = [420 + rnd() * (c.width - 520), 60 + rnd() * c.height * 0.5]
      if (![[0, 0], [-34, 0], [34, 0], [0, -30], [0, 30]].every(([u, v]) => leafy(x + u, y + v)) || put.some(([a, b]) => Math.hypot(a - x, b - y) < 74)) continue
      put.push([x, y])
      curve(g, [[x, y - R], [x + 3, y - R * 1.7]], '#3a2015', 5); oval(g, x, y, R + 3.4, R + 3.4, '#5e3208'); oval(g, x, y, R, R, '#e08a12'); oval(g, x - R * 0.16, y - R * 0.18, R * 0.78, R * 0.76, '#ffc62e'); oval(g, x - R * 0.34, y - R * 0.38, R * 0.36, R * 0.32, '#fff3a6')
      if (i === 3) { oval(g, x, y - R * 0.8, R * 0.9, R * 0.42, '#c9d8ec'); oval(g, x, y - R * 0.95, R * 0.8, R * 0.34, '#fbfdff') }
    }
    out[s] = c.toDataURL('image/png')
  }
  return out
}, big)
for (const [s, u] of Object.entries(gold)) writeFileSync(new URL(`../art-made/props/trees-gold-${s}.png`, import.meta.url), Buffer.from(u.split(',')[1], 'base64'))
const out = await page.evaluate(() => {
  const { rnd, setSeed, mix, pixels, poly, curve, oval, box, clip, beam, up, trim, strip, blade, bloom, PETAL, GREEN, SNOW, ROCK, stone, LOG, log, cap, grass } = K
  const PLANK = ['#6b3a18', '#b87433', '#d99a4e', '#f3c47c']
  const LIP = [GREEN, ['#1f4a22', '#35752a', '#5b9f34', '#8fc84a'], ['#6b3d16', '#a8691f', '#d39a34', '#efc45e'], ['#7c8fae', ...SNOW]]
  /** หน้าผาหนึ่งช่วง 4 ม. สูง 2 ม.: หินก่อสามแถว ขอบบนเป็นพื้นหญ้าย้อยลงมา */
  const cliff = (season) => pixels(132, 72, (g) => {
    setSeed(500); const L = LIP[season]
    box(g, 0, 4, 132, 66, '#3a2c2a')
    for (const [y, h, n, off] of [[30, 26, 6, 0], [51, 25, 5, -11], [70, 24, 6, 5]])
      for (let k = -1; k <= n; k++) { const w = 132 / n; stone(g, off + w * (k + 0.5), y + rnd() * 1.5, w * (1.02 + rnd() * 0.12), h + rnd() * 3, ROCK[Math.floor(rnd() * 3)], season === 3 ? 0 : 0.12) }
    g.fillStyle = 'rgba(40,24,30,.28)'; g.fillRect(0, 60, 132, 10)
    if (season === 3) for (let k = 0; k < 9; k++) { const x = 6 + k * 15 + rnd() * 6, y = [32, 52][k % 2]; oval(g, x, y, 6 + rnd() * 4, 1.8, SNOW[1]); oval(g, x - 0.6, y - 0.7, 5 + rnd() * 3, 1.3, SNOW[2]) }
    // ขอบหญ้า
    box(g, 0, 0, 132, 9, L[1]); box(g, 0, 0, 132, 5, L[2])
    for (let k = 0; k < 24; k++) { const x = k * 5.7 + rnd() * 2; if (season === 3) { oval(g, x, 9, 4.6, 3 + rnd() * 3, L[1]); oval(g, x, 7, 4.4, 3 + rnd() * 2, L[3]) } else { for (const [dx, a] of [[-1.6, 1.95], [1.6, 1.2], [0, 1.57]]) blade(g, x + dx, 6, a, 7 + rnd() * 6, 4, L[dx ? 1 : 2], L[0]) } }
    for (let k = 0; k < 26; k++) oval(g, rnd() * 132, 1.5 + rnd() * 4, 2 + rnd() * 2, 0.8, season === 3 ? L[3] : L[3])
  })
  /** บันไดหินกว้าง 3 ม. หกขั้น ขอบหินสองข้าง */
  const stairs = () => pixels(98, 82, (g) => {
    setSeed(510); box(g, 4, 2, 90, 78, '#4f403c')
    for (let k = 0; k < 7; k++) {
      const y = 3 + k * 11
      box(g, 10, y, 78, 11, '#5e4c44'); box(g, 10.5, y + 0.4, 77, 6.6, '#cdb698'); box(g, 10.5, y + 0.4, 77, 1.6, '#ecdcc0'); box(g, 10.5, y + 7, 77, 3.4, '#8d7664')
      for (let x = 10 + ((k * 13) % 22); x < 86; x += 22) box(g, x, y + 0.6, 1, 9.6, '#7a6455')
      for (let j = 0; j < 5; j++) oval(g, 14 + rnd() * 70, y + 2.6 + rnd() * 3, 1.6, 0.6, '#b39b7f')
    }
    for (const x of [7, 91]) for (let k = 0; k < 5; k++) stone(g, x, 18 + k * 15.4, 14, 17, ROCK[k % 3], 0.2)
  })
  /** ป้ายประกาศไม้มีหลังคา กระดาษติดหมุด (ไม่มีตัวหนังสือ) */
  const board = () => pixels(70, 74, (g) => {
    setSeed(520)
    for (const x of [8, 55]) log(g, x, 14, 7, 58)
    box(g, 9, 20, 52, 34, LOG[0], 1); box(g, 11, 22, 48, 30, '#c99a5e'); for (let k = 0; k < 40; k++) box(g, 12 + rnd() * 45, 23 + rnd() * 27, 1.6, 0.7, rnd() < 0.5 ? '#b38249' : '#dfb679')
    for (const [x, y, w, h, c, p] of [[14, 25, 13, 16, '#fff6df', '#d8433a'], [30, 24, 15, 12, '#fbe3a3', '#4d7fb8'], [47, 26, 10, 14, '#fff6df', '#e6a52b'], [31, 38.6, 12, 11, '#d9ecf5', '#d8433a'], [46, 42, 11, 8, '#fbd3cf', '#5a9a3a']]) {
      box(g, x - 0.7, y - 0.4, w + 1.4, h + 1.6, '#7a4e26'); box(g, x, y, w, h, c); for (let k = 0; k < h / 3 - 2; k++) box(g, x + 2, y + 4 + k * 2.6, w - 4 - rnd() * 3, 0.9, mix(c, '#6b4a22', 0.45)); oval(g, x + w / 2, y + 1.4, 1.3, 1.3, p)
    }
    poly(g, [[2, 18], [10, 4], [60, 4], [68, 18]], LOG[0]); for (let k = 0; k < 9; k++) poly(g, [[4 + k * 7, 17], [11 + k * 5.5, 5], [15.8 + k * 5.5, 5], [10.4 + k * 7, 17]], ['#b5452f', '#c9573b'][k % 2]); box(g, 10, 4, 50, 1.6, '#f0906a'); box(g, 3, 16.6, 64, 2.2, '#7c2a1c')
    for (const x of [11.5, 58.5]) grass(g, x, 73, 7, 8)
  })
  /** เวทีเตี้ยถาวร เดินขึ้นได้ */
  const stage = () => pixels(178, 74, (g) => {
    setSeed(530); box(g, 1, 6, 176, 66, PLANK[0], 2)
    for (let k = 0; k < 14; k++) { const x = 3 + k * 12.3; box(g, x, 7, 11.6, 50, ['#cf8f45', PLANK[2], '#c98640', '#dfa35a'][Math.floor(rnd() * 4)]); box(g, x, 7, 1.4, 50, PLANK[3]); for (let j = 0; j < 5; j++) box(g, x + 3 + rnd() * 6, 10 + rnd() * 42, 0.8, 4 + rnd() * 5, PLANK[1]); for (const y of [10, 53]) oval(g, x + 6, y, 1, 1, PLANK[0]) }
    box(g, 1, 56, 176, 3, PLANK[3]); box(g, 2, 59, 174, 12, PLANK[1]); for (let k = 0; k < 9; k++) box(g, 2 + k * 19.6, 59, 1.2, 12, PLANK[0])
    for (let k = 0; k < 11; k++) { const x = 4 + k * 15.6, c = ['#d8433a', '#f0b62c', '#4d8fc4'][k % 3]; poly(g, [[x, 58.4], [x + 14, 58.4], [x + 7, 68]], mix(c, '#3a1c12', 0.35)); poly(g, [[x + 1, 58.6], [x + 13, 58.6], [x + 7, 66.4]], c) }
    for (const x of [1, 168]) { log(g, x, 48, 9, 24); cap(g, x + 4.5, 49, 9, 3) }
    box(g, 70, 64, 38, 9, PLANK[0]); box(g, 71, 64.6, 36, 5, PLANK[2]); box(g, 71, 64.6, 36, 1.4, PLANK[3])
  })
  // ---- เมือง ----
  const FLOWERS = [['pink', 'white', 'lilac'], ['red', 'gold', 'white'], ['gold', 'red', 'lilac'], []]
  /** พุ่มตัดแต่งเป็นแนวรั้วเตี้ย ยาว 2 ม. */
  const hedge = (s) => pixels(68, 30, (g) => {
    setSeed(540); const L = LIP[s], P = s === 3 ? ['#24402c', '#35593a', '#4d7748', '#6f9460'] : L
    box(g, 1, 5, 66, 24, P[0], 5); box(g, 2, 5, 64, 9, P[2], 4)
    for (let k = 0; k < 190; k++) { const x = 3 + rnd() * 62, y = 6 + rnd() * 21; blade(g, x, y, 1.57 + (rnd() - 0.5) * 2, 4.4, 2.8, P[y < 12 ? 2 + Math.floor(rnd() * 2) : y < 21 ? 1 + Math.floor(rnd() * 2) : Math.floor(rnd() * 2)]) }
    if (s === 3) { box(g, 2, 2, 64, 6, SNOW[1], 3); box(g, 3, 1.4, 62, 4.6, SNOW[2], 2.4); for (let k = 0; k < 7; k++) oval(g, 6 + k * 9.4, 7.6, 4, 2 + rnd(), SNOW[1]) }
    else for (let k = 0; k < 7; k++) { const p = PETAL[FLOWERS[s][k % 3]]; bloom(g, 6 + k * 9.2 + rnd() * 3, 9 + (k % 2) * 8 + rnd() * 2, 2, p) }
  })
  /** กระบะหินปลูกดอกไม้ */
  const planter = (s) => pixels(62, 40, (g) => {
    setSeed(550); const L = LIP[s]
    if (s === 3) { for (let k = 0; k < 7; k++) { const x = 9 + k * 7.4; for (const a of [-2, -1.57, -1.1]) blade(g, x, 21, a, 12, 5, ['#24402c', '#35593a', '#4d7748'][k % 3]) ; oval(g, x + 1, 12 + (k % 2) * 3, 1.9, 1.9, '#c9231f') } }
    else for (let k = 0; k < 40; k++) blade(g, 7 + rnd() * 48, 23, -0.5 - rnd() * 2.1, 9 + rnd() * 8, 4.4, L[1 + Math.floor(rnd() * 3)], L[0])
    if (s !== 3) for (let k = 0; k < 11; k++) bloom(g, 7 + k * 4.8, 7 + ((k * 7) % 11) + rnd() * 2, 2.9, PETAL[FLOWERS[s][k % 3]])
    box(g, 2, 21, 58, 18, '#4f403c', 2); box(g, 3, 22, 56, 5, '#e0cfb2', 1.4); box(g, 4, 27.6, 54, 10, '#a58c74'); for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) box(g, 4 + k * 10 - (r ? 5 : 0) + 0.6, 28 + r * 5, 9, 4.2, ['#b89d80', '#a08468', '#c6ad90'][Math.floor(rnd() * 3)]); box(g, 3, 27, 1, 11, '#4f403c'); box(g, 58, 27, 1, 11, '#4f403c')
    if (s === 3) { box(g, 3, 19, 56, 5, SNOW[1], 2.4); box(g, 4, 18.4, 54, 3.6, SNOW[2], 1.8) }
  })
  /** ป้ายชี้ทางไม้ สามแผ่น ไม่มีตัวหนังสือ */
  const signpost = () => pixels(56, 72, (g) => {
    setSeed(560); log(g, 24, 8, 8, 62); cap(g, 28, 8.6, 8, 3)
    for (const [y, d, c] of [[14, 1, '#d99a4e'], [27, -1, '#c98640'], [40, 1, '#dfa35a']]) { const X = (u) => 28 + d * u; poly(g, [[X(-15), y], [X(15), y], [X(24), y + 5.5], [X(15), y + 11], [X(-15), y + 11]], PLANK[0]); poly(g, [[X(-14), y + 1], [X(14.6), y + 1], [X(22), y + 5.5], [X(14.6), y + 10], [X(-14), y + 10]], c); poly(g, [[X(-14), y + 1], [X(14.6), y + 1], [X(16), y + 2.4], [X(-14), y + 2.4]], PLANK[3]); for (let k = 0; k < 3; k++) box(g, 17 + rnd() * 18, y + 4 + rnd() * 4, 5, 0.8, PLANK[1]); oval(g, X(-11), y + 5.5, 1, 1, PLANK[0]) }
    grass(g, 28, 71, 9, 9)
  })
  /** ซุ้มประตูไม้เลื้อย ช่องลอด 3.6 ม. */
  const arch = (s) => pixels(150, 118, (g) => {
    setSeed(570); const L = s === 3 ? LIP[3] : LIP[s]
    for (const x of [6, 134]) { log(g, x, 26, 10, 90); stone(g, x + 5, 117, 20, 12, ROCK[0], s === 3 ? 0 : 0.2) }
    for (const [dy, w, c] of [[0, 9, LOG[0]], [-0.4, 7.2, LOG[1]], [-1.4, 4.2, LOG[2]], [-2.4, 1.4, LOG[3]]]) curve(g, [[8, 34 + dy], [75, -8 + dy], [142, 34 + dy]], c, w)
    for (const x of [36, 56, 75, 94, 114]) { const y = 34 - 21 * (1 - ((x - 75) / 67) ** 2); log(g, x - 2.5, y - 4, 5, 18) } log(g, 9, 34, 132, 6)
    const vine = [...Array(46)].map((_, k) => { const t = k / 45, x = 8 + t * 134; return [x, 34 - 42 * 2 * t * (1 - t) + (rnd() - 0.5) * 8] }).concat([...Array(26)].map((_, k) => [(k % 2 ? 139 : 11) + (rnd() - 0.5) * 9, 34 + (k / 26) * 64]))
    for (const [x, y] of vine) { if (s === 3) { curve(g, [[x - 4, y], [x + 4, y + (rnd() - 0.5) * 6]], '#6b3d20', 1.4); if (rnd() < 0.7 && y < 40) { oval(g, x, y - 4, 5, 2.2, SNOW[1]); oval(g, x, y - 5, 4.6, 1.7, SNOW[2]) } if (rnd() < 0.35) oval(g, x, y, 1.8, 1.8, '#c9231f') } else for (let j = 0; j < 4; j++) blade(g, x, y, rnd() * 6.3, 7, 4.4, L[1 + Math.floor(rnd() * 3)], L[0]) }
    if (s !== 3) vine.forEach(([x, y], k) => k % 3 === 0 && bloom(g, x + rnd() * 3, y + rnd() * 3, 3.1, PETAL[FLOWERS[s][(k / 3) % 3]]))
  })
  // ---- ลานเทศกาล ----
  /** ลายดอกไม้บนพื้นลาน (แบน) */
  const medallion = () => pixels(226, 150, (g) => {
    setSeed(580); g.save(); g.translate(113, 75); g.scale(1, 0.65); const T = 6.2832
    oval(g, 0, 0, 111, 111, '#6d5a52'); oval(g, 0, 0, 108, 108, '#c9ad8d'); oval(g, 0, 0, 97, 97, '#7a6358'); oval(g, 0, 0, 94, 94, '#a98f79')
    const petal = (a, r0, r1, w, c, e) => { g.beginPath(); const [u, v] = [Math.cos(a), Math.sin(a)]; g.moveTo(u * r0, v * r0); g.quadraticCurveTo(u * (r0 + r1) / 2 - v * w, v * (r0 + r1) / 2 + u * w, u * r1, v * r1); g.quadraticCurveTo(u * (r0 + r1) / 2 + v * w, v * (r0 + r1) / 2 - u * w, u * r0, v * r0); g.fillStyle = c; g.fill(); g.strokeStyle = e; g.lineWidth = 1.6; g.stroke() }
    for (let k = 0; k < 8; k++) petal((k + 0.5) * T / 8, 30, 92, 26, k % 2 ? '#8fa9a0' : '#7f9b95', '#5a625c')
    for (let k = 0; k < 8; k++) petal(k * T / 8, 18, 90, 30, k % 2 ? '#d9b377' : '#c98f6a', '#6d5a52')
    oval(g, 0, 0, 26, 26, '#6d5a52'); oval(g, 0, 0, 23.6, 23.6, '#e9cf9a'); oval(g, 0, 0, 14, 14, '#c98f6a')
    for (let k = 0; k < 30; k++) { const a = k * T / 30; curve(g, [[Math.cos(a) * 97, Math.sin(a) * 97], [Math.cos(a) * 108, Math.sin(a) * 108]], '#7a6358', 1.6) }
    g.restore(); for (let k = 0; k < 520; k++) { const a = rnd() * T, r = Math.sqrt(rnd()) * 106; box(g, 113 + Math.cos(a) * r, 75 + Math.sin(a) * r * 0.65, 1 + rnd() * 2, 0.8, rnd() < 0.5 ? 'rgba(90,66,56,.35)' : 'rgba(255,240,214,.3)') }
  })
  /** ราวหินริมลานเหนือหาด ยาว 2 ม. */
  const balustrade = () => pixels(66, 34, (g) => {
    setSeed(590); box(g, 0, 27, 66, 7, '#5e4c44'); box(g, 0, 27.4, 66, 4, '#b89d80')
    for (let k = 0; k < 5; k++) { const x = 11 + k * 11; box(g, x - 3, 11, 6, 17, '#5e4c44', 2); oval(g, x, 21, 3.6, 5, '#5e4c44'); oval(g, x - 0.4, 21, 2.8, 4.2, '#cdb698'); box(g, x - 2, 12, 4, 7, '#cdb698'); box(g, x - 2, 12, 1.3, 13, '#ecdcc0') }
    box(g, 0, 5, 66, 8, '#5e4c44', 2); box(g, 0.6, 5.6, 65, 5.6, '#cdb698', 1.6); box(g, 0.6, 5.6, 65, 1.8, '#f1e3ca', 1)
    for (const x of [0, 58]) { box(g, x, 2, 8, 32, '#5e4c44', 1); box(g, x + 0.8, 3, 6.4, 30, '#bca286'); box(g, x + 0.8, 3, 2.2, 30, '#e6d4b6'); oval(g, x + 4, 3, 4.4, 2.6, '#5e4c44'); oval(g, x + 4, 2.6, 3.6, 2, '#e6d4b6') }
  })
  // ---- ธารน้ำพุร้อน ----
  const lantern = () => pixels(34, 58, (g) => {
    setSeed(600); stone(g, 17, 57, 26, 10, ROCK[1], 0.3); box(g, 13, 32, 8, 17, '#4a4450'); box(g, 14, 32, 5.6, 17, '#a19a9e'); box(g, 14, 32, 2, 17, '#d0c8c4')
    box(g, 7, 28, 20, 6, '#4a4450', 1.4); box(g, 8, 28.6, 18, 3.6, '#a19a9e', 1); box(g, 9, 15, 16, 14, '#4a4450', 1); box(g, 11, 17, 12, 10.4, '#ffd36a'); box(g, 12.6, 18.6, 6, 6, '#fff3b8'); box(g, 16.4, 16, 1.4, 12, '#4a4450')
    poly(g, [[1, 17], [9, 7], [25, 7], [33, 17]], '#4a4450'); poly(g, [[3, 15.8], [10, 8], [24, 8], [31, 15.8]], '#8b858c'); poly(g, [[3, 15.8], [10, 8], [15, 8], [11, 15.8]], '#c4bcbb'); oval(g, 17, 5.6, 3.6, 3.8, '#4a4450'); oval(g, 16.6, 5, 2.4, 2.6, '#c4bcbb')
    for (let k = 0; k < 7; k++) oval(g, 6 + rnd() * 20, 12 + rnd() * 4, 1.6, 0.9, GREEN[2])
  })
  /** บ่อแช่เท้าเล็ก ขอบหิน น้ำอุ่นมีไอ */
  const footbath = () => pixels(102, 62, (g) => {
    setSeed(610); oval(g, 51, 36, 45, 21, '#4a4450')
    for (let k = 0; k < 9; k++) { const a = 3.3 + k * 0.33; stone(g, 51 + Math.cos(a) * 41, 39 + Math.sin(a) * 17, 16, 14, ROCK[k % 3], 0.2) }
    oval(g, 51, 37, 38, 16, '#1f7f93'); oval(g, 51, 38, 36, 14, '#49b8c4'); oval(g, 44, 36, 24, 8, '#86dcdc')
    for (let k = 0; k < 9; k++) curve(g, [[24 + rnd() * 46, 32 + rnd() * 13], [30 + rnd() * 46, 31 + rnd() * 13]], '#dcfaf4', 0.9)
    for (let k = 0; k < 11; k++) { const a = -0.15 + k * 0.345; stone(g, 51 + Math.cos(a) * 42, 47 + Math.sin(a) * 14, 16 + rnd() * 3, 13, ROCK[(k + 1) % 3], 0.25) }
  })
  // ---- ป่า ----
  const mushrooms = () => pixels(44, 34, (g) => {
    setSeed(620); const m = (x, y, r, c) => { box(g, x - r * 0.3, y - r * 1.1, r * 0.6, r * 1.2, '#8a6a4c', 1); box(g, x - r * 0.2, y - r * 1.1, r * 0.34, r * 1.1, '#fbeed2', 1); g.beginPath(); g.ellipse(x, y - r, r, r * 0.8, 0, Math.PI, 0); g.ellipse(x, y - r, r, r * 0.25, 0, 0, Math.PI); g.fillStyle = c[0]; g.fill(); g.beginPath(); g.ellipse(x, y - r - 0.5, r * 0.88, r * 0.66, 0, Math.PI, 0); g.fillStyle = c[1]; g.fill(); oval(g, x - r * 0.35, y - r * 1.4, r * 0.3, r * 0.16, c[2]); for (const [u, v] of [[0.2, 1.45], [-0.55, 1.15], [0.6, 1.15]]) oval(g, x + r * u, y - r * v, r * 0.13, r * 0.11, '#fff6df') }
    grass(g, 10, 32, 8, 9); grass(g, 36, 31, 7, 8); m(33, 25, 7, ['#7c1a22', '#d83a36', '#f78268']); m(12, 28, 7.6, ['#7c4a16', '#d2903a', '#f3c47c']); m(23, 32, 11, ['#7c1a22', '#d83a36', '#f78268']); m(38, 33, 5, ['#7c4a16', '#d2903a', '#f3c47c'])
  })
  const leafpile = (s) => pixels(58, 28, (g) => {
    setSeed(630); const c = [['#5a7a28', '#8bb034', '#e5a0b4', '#fbd3dd'], ['#22592a', '#367a2f', '#569c38', '#8cc24c'], ['#8e1f18', '#c93a1e', '#ec6a26', '#fdb04a'], SNOW.concat('#ffffff')][s]
    for (let k = 0; k < 150; k++) { const u = (rnd() + rnd() - 1), h = rnd(), x = 29 + u * 27, y = 25 - h * 17 * (1 - u * u); s === 3 ? oval(g, x, y, 5, 3, c[Math.min(3, Math.floor(h * 3 + 1))]) : blade(g, x, y, rnd() * 6.3, 6, 4.6, c[Math.min(3, Math.floor(h * 2.4 + rnd() * 1.6))], c[0]) }
  })
  // ---- ยอดเขา ----
  const telescope = () => pixels(48, 60, (g) => {
    setSeed(640); for (const [x, w] of [[8, 4], [38, 4], [24, 4]]) { curve(g, [[24, 28], [x, 58]], LOG[0], w); curve(g, [[23.6, 28], [x - 0.4, 57.6]], LOG[2], w - 2) }
    oval(g, 24, 28, 5, 4, '#5e3208'); oval(g, 23.6, 27.4, 3.4, 2.6, '#e6a52b'); g.save(); g.translate(24, 22); g.rotate(-0.42)
    box(g, -20, -5, 26, 10, '#4a2a10', 2); box(g, -19, -4, 24, 8, '#c98a1e', 1.4); box(g, -19, -3.6, 24, 2.6, '#ffdf7a'); box(g, 4, -7, 17, 14, '#4a2a10', 2); box(g, 5, -6, 15, 12, '#3d6a8e', 1.4); box(g, 5, -5.4, 15, 3.4, '#8fc0dc'); box(g, 18, -7.6, 4, 15.2, '#4a2a10', 1); box(g, 18.8, -6.6, 2.4, 13.2, '#ffdf7a'); box(g, -24, -3.4, 6, 6.8, '#4a2a10', 1); g.restore()
  })
  const cairn = () => pixels(36, 46, (g) => { setSeed(650); for (const [y, w, h] of [[45, 32, 14], [34, 25, 12], [24.6, 19, 10], [16.6, 13, 8], [10, 8, 7]]) stone(g, 18 + (rnd() - 0.5) * 3, y, w, h, ROCK[Math.floor(rnd() * 3)], 0.25) })
  /** ลานหินวงกลมลายพระจันทร์ (แบน) */
  const moonstone = () => pixels(164, 100, (g) => {
    setSeed(660); g.save(); g.translate(82, 50); g.scale(1, 0.6); oval(g, 0, 0, 80, 80, '#5b5560'); oval(g, 0, 0, 77, 77, '#a7a0a4'); oval(g, 0, 0, 62, 62, '#6e6873'); oval(g, 0, 0, 60, 60, '#8d8791'); oval(g, -4, 0, 40, 40, '#5b5560'); oval(g, -4, 0, 38, 38, '#f0dfae'); oval(g, 12, -8, 32, 32, '#8d8791')
    for (let k = 0; k < 16; k++) { const a = k * 0.3927; curve(g, [[Math.cos(a) * 62, Math.sin(a) * 62], [Math.cos(a) * 77, Math.sin(a) * 77]], '#6e6873', 2) } for (const [x, y, r] of [[34, -30, 4], [44, 6, 3], [22, 30, 3.4], [38, 34, 2.4]]) for (let j = 0; j < 4; j++) { const a = j * 1.571; poly(g, [[x + Math.cos(a) * r * 2, y + Math.sin(a) * r * 2], [x + Math.cos(a + 1.57) * r * 0.5, y + Math.sin(a + 1.57) * r * 0.5], [x + Math.cos(a - 1.57) * r * 0.5, y + Math.sin(a - 1.57) * r * 0.5]], '#f0dfae') }
    g.restore(); for (let k = 0; k < 240; k++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 74; box(g, 82 + Math.cos(a) * r, 50 + Math.sin(a) * r * 0.6, 1 + rnd() * 2, 0.8, rnd() < 0.5 ? 'rgba(60,54,66,.3)' : 'rgba(255,255,255,.28)') }
  })
  // ---- ทุ่ง ----
  /** ผืนโคลเวอร์ (แบน) */
  const clover = (s) => pixels(96, 54, (g) => {
    setSeed(670); const L = LIP[s], c = s === 3 ? ['#7f97a4', '#a9bcc4', '#dfe9ef'] : [L[1], L[2], L[3]]
    for (let k = 0; k < 130; k++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()), x = 48 + Math.cos(a) * r * 43, y = 28 + Math.sin(a) * r * 22, t = c[Math.floor(rnd() * 3)]; for (const q of [-1.57, 0.52, 2.62]) { oval(g, x + Math.cos(q) * 1.9, y + Math.sin(q) * 1.6, 2.3, 1.9, L[0]); oval(g, x + Math.cos(q) * 1.9, y + Math.sin(q) * 1.6 - 0.3, 1.7, 1.3, t) } }
    if (s !== 3) for (let k = 0; k < (s === 2 ? 5 : 15); k++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()), x = 48 + Math.cos(a) * r * 38, y = 26 + Math.sin(a) * r * 18, p = PETAL[k % 3 ? 'white' : 'pink']; oval(g, x, y, 3, 2.8, p[0]); oval(g, x, y - 0.4, 2.3, 2, p[1]); oval(g, x - 0.5, y - 1, 1.3, 1, p[2]) }
  })
  const trough = () => pixels(74, 34, (g) => { setSeed(680); for (const x of [8, 58]) log(g, x, 20, 8, 13); box(g, 1, 9, 72, 18, LOG[0], 2); box(g, 2, 10, 70, 7, '#1f7f93'); box(g, 4, 11, 66, 4.6, '#49b8c4'); for (let k = 0; k < 4; k++) box(g, 8 + k * 16, 12 + (k % 2), 8, 0.9, '#c8f3ee'); for (const y of [16.6, 21.6]) { box(g, 2, y, 70, 4.6, PLANK[1]); box(g, 2, y, 70, 1.4, PLANK[3]) } box(g, 0.6, 8, 72.8, 2.4, PLANK[2]); for (const x of [14, 56]) box(g, x, 16, 3, 11, '#5b6470') })
  // ---- หาด ----
  const towel = () => pixels(48, 72, (g) => { setSeed(690); poly(g, [[4, 3], [45, 1], [44, 69], [3, 71]], '#7c3a4a'); poly(g, [[5, 4], [44, 2], [43, 68], [4, 70]], '#fff3dc'); for (let k = 0; k < 6; k++) poly(g, [[5 - k * 0.02, 8 + k * 11], [44, 6 + k * 11], [44, 11 + k * 11], [5, 13 + k * 11]], ['#e2557a', '#3f9fc0'][k % 2]); for (const y of [2, 70]) for (let k = 0; k < 10; k++) curve(g, [[6 + k * 4, y], [6 + k * 4, y + (y < 9 ? -1.6 : 1.8)]], '#7c3a4a', 1) })
  const castle = () => pixels(58, 48, (g) => {
    setSeed(700); const C = ['#9a6a30', '#d9a75a', '#f1cd86', '#ffe9b4']; oval(g, 29, 42, 28, 5.6, C[1]); oval(g, 28, 41, 25, 4.4, C[2])
    const tower = (x, y, w, h) => { box(g, x, y - h, w, h, C[0], 1); box(g, x + 0.8, y - h + 0.8, w - 1.6, h - 1.4, C[1]); box(g, x + 0.8, y - h + 0.8, w * 0.42, h - 1.4, C[2]); for (let k = 0; k < 3; k++) { box(g, x + k * (w / 2.6), y - h - 3, w / 4.4, 4, C[0]); box(g, x + k * (w / 2.6) + 0.6, y - h - 2.4, w / 4.4 - 1.2, 3.4, C[3]) } }
    tower(20, 41, 18, 24); tower(8, 43, 13, 17); tower(37, 43, 13, 17); g.beginPath(); g.ellipse(29, 41, 4, 8, 0, Math.PI, 0); g.fillStyle = C[0]; g.fill(); curve(g, [[29, 14], [29, 2]], '#5a3018', 1.4); poly(g, [[29.6, 2], [38, 5], [29.6, 8]], '#d83a36'); for (const x of [13, 43]) oval(g, x, 33, 1.4, 2, C[0]); oval(g, 7, 44, 2.6, 1.8, '#fbb8cf')
  })
  const nets = () => pixels(82, 58, (g) => {
    setSeed(710); for (const x of [6, 68]) log(g, x, 6, 7, 51); log(g, 2, 8, 78, 5.6)
    for (let k = 0; k <= 12; k++) { const x = 13 + k * 4.6; curve(g, [[x, 12], [x + 3, 28], [x + Math.sin(k) * 4, 45 + Math.sin(k * 0.9) * 5]], '#4d6f6a', 1.1); curve(g, [[x, 12], [x - 4, 28], [x + Math.cos(k) * 4, 44 + Math.sin(k * 0.9) * 5]], '#86a89c', 1) }
    for (let k = 0; k < 6; k++) curve(g, [[13, 17 + k * 5], [40, 22 + k * 5], [69, 17 + k * 5]], '#6d8f86', 0.9); for (let k = 0; k < 6; k++) { const x = 15 + k * 10.4; oval(g, x, 46 + (k % 2) * 3, 3.2, 3.2, '#7c1a22'); oval(g, x - 0.4, 45.6 + (k % 2) * 3, 2.3, 2.3, ['#e0483a', '#f0b62c'][k % 2]) }
  })
  /** กอหญ้าเนินทราย รวงอ่อน */
  const dune = (s) => pixels(58, 44, (g) => {
    setSeed(720); const c = [['#5d6a2c', '#93a047', '#c3c96a', '#ecebA8'], ['#55652a', '#869a40', '#b6c15e', '#e2e596'], ['#7a5a22', '#b08a38', '#d8b45a', '#f6e09a'], ['#6f7c84', '#9fb0b6', '#cfdde0', '#ffffff']][s]
    oval(g, 29, 40, 22, 3.4, 'rgba(150,104,48,.45)')
    for (let k = 0; k < 46; k++) { const a = -1.57 + (rnd() - 0.5) * 1.9, l = 17 + rnd() * 17 * (1 - Math.abs(a + 1.57) * 0.35); blade(g, 29 + (rnd() - 0.5) * 22, 40, a, l, 3, c[1 + Math.floor(rnd() * 2.4)], c[0]) }
    for (let k = 0; k < 6; k++) { const x = 12 + k * 7, y = 9 + (k % 3) * 4; curve(g, [[29 + (x - 29) * 0.5, 34], [x, y + 8]], c[1], 1); for (let j = 0; j < 4; j++) oval(g, x + (j % 2 ? 1 : -1), y + j * 2.4, 1.5, 2, j % 2 ? c[2] : c[3]) }
  })
  /** ผักบุ้งทะเลเลื้อยบนทราย (แบน) */
  const beachvine = (s) => pixels(92, 50, (g) => {
    setSeed(730); const c = [['#24502a', '#3b7f34', '#6bb044', '#a6d860'], ['#1d4828', '#2f7030', '#569c3c', '#92cc52'], ['#55501c', '#87812a', '#b3a83c', '#dccf66'], ['#4a6660', '#789a90', '#a9c4ba', '#eef6f4']][s]
    // เถายาวไม่เท่ากัน ใบกลมเว้าโปรยหลวมๆ เห็นทรายลอดระหว่างใบ
    const A = [[0.1, 42], [0.8, 26], [1.7, 19], [2.6, 34], [3.3, 40], [4.1, 24], [5.0, 18], [5.7, 33]].map(([a, l]) => [[46, 26], [46 + Math.cos(a + 0.35) * l * 0.55, 26 + Math.sin(a + 0.35) * l * 0.34], [46 + Math.cos(a) * l, 26 + Math.sin(a) * l * 0.52]])
    for (const a of A) curve(g, a, '#8a5630', 1.3)
    const leaf = (x, y, r, a) => { for (const e of [-1, 1]) { const u = x + Math.cos(a) * e * r * 0.55, v = y + Math.sin(a) * e * r * 0.4; oval(g, u, v, r * 0.85, r * 0.72, c[0]) } for (const e of [-1, 1]) { const u = x + Math.cos(a) * e * r * 0.55, v = y + Math.sin(a) * e * r * 0.4 - 0.4; oval(g, u, v, r * 0.62, r * 0.5, e < 0 ? c[2] : c[1]) } oval(g, x - r * 0.5, y - r * 0.4, r * 0.24, r * 0.2, c[3]) }
    for (const a of A) for (let t = 0.1; t <= 1; t += 0.17) { const q = (i) => (1 - t) ** 2 * a[0][i] + 2 * t * (1 - t) * a[1][i] + t * t * a[2][i], e = rnd() < 0.5 ? -1 : 1; leaf(q(0) + (rnd() - 0.5) * 5, q(1) + e * (2 + rnd() * 3.4), 3.1 + rnd() * 1.7, rnd() * 3) }
    if (s < 2) for (const [x, y] of [[24, 19], [40, 36], [60, 17], [72, 30], [48, 14]]) { oval(g, x, y, 3.8, 3.4, '#6d2a78'); oval(g, x, y - 0.3, 3, 2.6, '#d77fd6'); oval(g, x, y, 1.3, 1.1, '#fbe0f6') }
  })
  const one = { stairs: stairs(), signpost: signpost(), medallion: medallion(), balustrade: balustrade(), 'stone-lantern': lantern(), footbath: footbath(), mushrooms: mushrooms(), telescope: telescope(), cairn: cairn(), moonstone: moonstone(), trough: trough(), towel: towel(), sandcastle: castle(), 'net-rack': nets(), 'notice-board': board(), 'stage-small': stage() }
  const S4 = [0, 1, 2, 3], sheets = { cliff: S4.map(cliff), hedge: S4.map(hedge), planter: S4.map(planter), arch: S4.map(arch), leafpile: S4.map(leafpile), clover: S4.map(clover), dune: S4.map(dune), beachvine: S4.map(beachvine) }
  return [...Object.entries(one).map(([n, c]) => [n, c, [trim(c)]]), ...Object.entries(sheets).map(([n, l]) => [n, strip(l), l.map(trim)])].map(([n, c, t]) => { const u = up(c); return [n, u.toDataURL('image/png'), u.width, t] })
})
for (const [n, u] of out) writeFileSync(new URL(`../art-made/props/${n}.png`, import.meta.url), Buffer.from(u.split(',')[1], 'base64'))
console.log(out.map(([n, , , t]) => `${n} ${t.map((v) => v.join('x')).join(' ')}`).join(' · '))
if (process.argv[2]) {
  await page.setContent(`<body style="margin:0;background:#8fb45a;width:1500px">${out.map(([, u, w]) => `<img src="${u}" style="image-rendering:pixelated;width:${Math.min(1480, (w / 6) * 2.6)}px;margin:8px">`).join('')}`)
  await page.screenshot({ path: process.argv[2], fullPage: true })
}
await browser.close()
