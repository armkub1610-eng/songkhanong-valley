// ของตกแต่งงานเทศกาล 4 ฤดู วาดเอง: ธงราว เสาโคมกระดาษ เวทีไม้เตี้ย → art-made/props/fest-{flags,post,stage}.png (ช่องละฤดู 1 พิกเซลเกม = 6 px)
// ใช้: node src/farm2d/tools/make-festival.mjs [แผ่นตรวจ.png] แล้วรัน cut.mjs ต่อ · ตำแหน่งวางอยู่ใน scenes/festival.ts
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1400, height: 700 } })
await page.addScriptTag({ content: readFileSync(new URL('draw-kit.js', import.meta.url), 'utf8') })
const out = await page.evaluate(() => {
  const { rnd, setSeed, mix, pixels, poly, curve, oval, box, clip, up, strip, TAU, blade, bloom, PETAL, GREEN, FROST, SNOW, LOG, log, cap } = K
  // [ธง 3 สี, โคม 2 ชุดสี (เข้ม กลาง สว่าง), ผ้าหน้าเวที 2 สี]
  const LOOK = [
    { flags: ['#f090b4', '#fff6e4', '#8cc85a'], lamp: [['#a03c68', '#f090b4', '#ffd4e2'], ['#a89468', '#fff0cc', '#ffffff']], cloth: ['#e5749f', '#fff4e4'] },
    { flags: ['#e4483a', '#fff6e4', '#3f8ed0'], lamp: [['#8c1c1c', '#ec5040', '#ffb090'], ['#9a6410', '#fbc438', '#fff0a8']], cloth: ['#3f8ed0', '#fff4e4'] },
    { flags: ['#e8782a', '#fbc84a', '#8c3a24'], lamp: [['#8a3a0c', '#f08a2c', '#ffd488'], ['#7c2414', '#c84c28', '#f8a070']], cloth: ['#b4482a', '#fbd87c'] },
    { flags: ['#c8362f', '#f8fbff', '#4a78b8'], lamp: [['#2c4c80', '#6fa4dc', '#dcf0ff'], ['#7c1a22', '#d8403a', '#ffb8a8']], cloth: ['#b8302e', '#f8fbff'] },
  ]
  const leafS = [GREEN, GREEN, ['#6a2f12', '#a8501c', '#d8842a', '#f4bc50'], ['#1f4a38', '#2f6a4a', '#4c8a60', '#a8ccb8']]
  const fruit = (g, s, x, y, r) => { if (s === 0) bloom(g, x, y, r, rnd() < 0.5 ? PETAL.pink : PETAL.white); if (s === 1) bloom(g, x, y, r, PETAL.gold, '#6a3a1a'); if (s === 2) { oval(g, x, y, r, r * 0.8, '#8f3c0c'); oval(g, x - r * 0.4, y, r * 0.45, r * 0.66, '#f79a38'); oval(g, x + r * 0.35, y, r * 0.45, r * 0.66, '#e0731c'); curve(g, [[x, y - r * 0.6], [x + 0.6, y - r * 1.2]], '#5d7a2c', 1.1) } if (s === 3) { oval(g, x, y, r * 0.55, r * 0.55, '#7c1420'); oval(g, x - 0.2, y - 0.2, r * 0.38, r * 0.38, '#ef4a3c') } }
  const at = (t) => [2 + t * 160, 3 + Math.sin(t * Math.PI) * 11]
  const flags = (s) => pixels(164, 32, (g) => {
    setSeed(700 + s); const rope = Array.from({ length: 41 }, (_, i) => at(i / 40))
    const line = (c, w, dy = 0) => { g.beginPath(); rope.forEach(([x, y], i) => (i ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy))); g.strokeStyle = c; g.lineWidth = w; g.stroke() }
    for (let k = 0; k < 13; k++) { const t = (k + 0.5) / 13, [x, y] = at(t), c = LOOK[s].flags[k % 3]; poly(g, [[x - 5, y], [x + 5, y], [x, y + 13.6]], mix(c, '#3a2118', 0.5)); poly(g, [[x - 4, y + 0.4], [x + 4, y + 0.4], [x, y + 11.6]], c); poly(g, [[x - 4, y + 0.4], [x - 1.4, y + 0.4], [x - 0.6, y + 9]], mix(c, '#ffffff', 0.4)) }
    line('#5a3a1c', 2.4); line('#e6c88c', 1.1, -0.3)
    for (let k = 0; k <= 13; k++) { const [x, y] = at(k / 13); for (const a of [2.4, 0.7, -0.6, -2.5]) blade(g, x, y, a, 4.6, 3, leafS[s][1 + (k % 3)]); fruit(g, s, x, y, 2.6); if (s === 3) { oval(g, x, y - 2, 4, 1.4, SNOW[1]); oval(g, x, y - 2.4, 3.4, 0.9, SNOW[2]) } }
  })
  const lantern = (g, x, y, [d, m, l], s) => { curve(g, [[x, y - 11], [x, y - 7]], '#4a2612', 1); oval(g, x, y, 7, 7.6, d); oval(g, x, y, 6, 6.8, m); oval(g, x - 1, y, 3.4, 6, l); for (const u of [-3.6, 0, 3.4]) curve(g, [[x + u * 0.5, y - 6.6], [x + u * 1.2, y], [x + u * 0.5, y + 6.6]], mix(m, d, 0.45), 0.6); box(g, x - 3.4, y - 8, 6.8, 2, '#5a3018', 0.6); box(g, x - 3.4, y + 6.2, 6.8, 2, '#5a3018', 0.6); curve(g, [[x, y + 8], [x, y + 12]], d, 1.8); if (s === 3) { oval(g, x, y - 8.2, 4.6, 1.7, SNOW[1]); oval(g, x - 0.3, y - 8.6, 3.9, 1.1, SNOW[2]) } }
  const post = (s) => pixels(42, 88, (g) => {
    setSeed(720 + s); log(g, 17.6, 4, 7, 80); cap(g, 21, 4.6, 7.6)
    box(g, 4, 14, 34, 4.4, LOG[0], 1.4); box(g, 4.8, 14.7, 32.4, 1.6, LOG[3], 0.6); box(g, 4.8, 16.2, 32.4, 1.4, LOG[1], 0.6)
    curve(g, [[13, 17], [18, 19], [18.4, 25]], LOG[1], 1.8); curve(g, [[29, 17], [24, 19], [23.6, 25]], LOG[1], 1.8)
    lantern(g, 8, 29, LOOK[s].lamp[0], s); lantern(g, 34, 29, LOOK[s].lamp[1], s)
    for (let k = 0; k < 9; k++) { const y = 34 + k * 4.6, x = 21 + Math.sin(k * 1.25) * 3.6; for (const a of [0.4, 2.7]) blade(g, x, y, a, 5, 3.2, leafS[s][1 + (k % 3)]) ; if (k % 3 === 1) fruit(g, s, x, y, 2.6) }
    for (let k = 0; k < 11; k++) blade(g, 21 + (k - 5) * 1.5, 85, -1.57 + (k - 5) * 0.26, 9, 4.6, leafS[s][1 + (k % 3)])
    for (const [x, y, r] of [[14, 82, 3.6], [28, 82, 3.6], [21, 83, 4.2]]) fruit(g, s, x, y, s === 2 ? r * 1.35 : r)
    if (s === 3) { oval(g, 21, 84.6, 11, 2.6, SNOW[1]); oval(g, 20.6, 84, 10, 1.8, SNOW[2]); oval(g, 21, 2.8, 4.6, 2, SNOW[2]); box(g, 5, 13, 11, 1.8, SNOW[2], 0.8); box(g, 26, 13, 11, 1.8, SNOW[2], 0.8) }
  })
  const stage = (s) => pixels(140, 50, (g) => {
    setSeed(740 + s); const [a, b] = LOOK[s].cloth, W = 138
    poly(g, [[8, 1], [132, 1], [139, 31], [1, 31]], LOG[0])
    for (let k = 0; k < 5; k++) { const [t, u] = [k / 5, (k + 1) / 5], y = 2 + t * 28, y1 = 2 + u * 28, x = 8.6 - t * 6.6, x1 = 8.6 - u * 6.6; poly(g, [[x, y], [140 - x, y], [140 - x1, y1 - 0.8], [x1, y1 - 0.8]], ['#cf8f45', '#d99a4e', '#c98640'][k % 3]); poly(g, [[x, y], [140 - x, y], [140 - x, y + 1.2], [x, y + 1.2]], '#f3c47c'); for (let j = 0; j < 6; j++) box(g, 14 + rnd() * 108, y + 2 + rnd() * 2, 4 + rnd() * 7, 0.7, '#b87433'); const j = 24 + ((k * 37) % 90); box(g, j, y, 0.9, y1 - y - 0.8, '#8a4f24') }
    box(g, 1, 31, W, 15, LOG[0]); box(g, 1.6, 31.4, W - 1.2, 2.6, '#f3c47c'); box(g, 2, 34, W - 2, 11.4, mix(a, '#2a1418', 0.35))
    for (let k = 0; k < 9; k++) { const x = 2 + k * 15.2, c = k % 2 ? b : a; g.beginPath(); g.moveTo(x, 34); g.lineTo(x + 15.2, 34); g.quadraticCurveTo(x + 7.6, 53, x, 34); g.fillStyle = mix(c, '#3a2118', 0.4); g.fill(); g.beginPath(); g.moveTo(x + 0.8, 34); g.lineTo(x + 14.4, 34); g.quadraticCurveTo(x + 7.6, 50.4, x + 0.8, 34); g.fillStyle = c; g.fill(); for (const u of [4.4, 7.6, 10.8]) curve(g, [[x + u, 34.4], [x + 7.6 + (u - 7.6) * 0.7, 39]], mix(c, '#3a2118', 0.22), 0.8) }
    for (let k = 0; k <= 9; k++) { const x = 2 + k * 15.1; for (const q of [2.5, 0.6, 1.57]) blade(g, x, 34.4, q, 4.8, 3, leafS[s][1 + (k % 3)]); fruit(g, s, x, 34.4, 2.8) }
    // บันไดกลาง
    for (const [y, w] of [[37, 30], [42, 36]]) { box(g, 70 - w / 2, y, w, 6.4, LOG[0], 0.8); box(g, 70 - w / 2 + 0.8, y + 0.6, w - 1.6, 2.6, '#f3c47c'); box(g, 70 - w / 2 + 0.8, y + 3, w - 1.6, 2.8, '#b87433') }
    if (s === 3) for (const [x, y, w] of [[12, 4, 16], [112, 3.6, 14], [6, 28, 20], [118, 28.6, 16], [58, 3, 10]]) { oval(g, x + w / 2, y + 1, w / 2 + 2, 2.2, SNOW[1]); oval(g, x + w / 2 - 0.4, y + 0.5, w / 2 + 1, 1.5, SNOW[2]) }
  })
  const S4 = [0, 1, 2, 3]
  return Object.entries({ 'fest-flags': S4.map(flags), 'fest-post': S4.map(post), 'fest-stage': S4.map(stage) }).map(([n, l]) => { const u = up(strip(l)); return [n, u.toDataURL('image/png'), u.width] })
})
for (const [n, u] of out) writeFileSync(new URL(`../art-made/props/${n}.png`, import.meta.url), Buffer.from(u.split(',')[1], 'base64'))
if (process.argv[2]) {
  await page.setContent(`<body style="margin:0;background:#8fb45a;width:1400px">${out.map(([, u, w]) => `<img src="${u}" style="image-rendering:pixelated;width:${(w / 6) * 2}px;margin:6px;display:block">`).join('')}`)
  await page.screenshot({ path: process.argv[2], fullPage: true })
}
await browser.close()
