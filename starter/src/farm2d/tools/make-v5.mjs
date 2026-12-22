// ของในแผนที่ v5 วาดเอง: หน้าผา 4 ฤดู บันไดหิน ป้ายประกาศ เวทีเล็กของลานเทศกาล → art-made/props (1 พิกเซลเกม = 6 px พื้นโปร่ง)
// ใช้: node src/farm2d/tools/make-v5.mjs [แผ่นตรวจ.png] แล้วรัน cut.mjs และ winter.mjs ต่อ
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } })
await page.addScriptTag({ content: readFileSync(new URL('draw-kit.js', import.meta.url), 'utf8') })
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
  const one = { stairs: stairs(), 'notice-board': board(), 'stage-small': stage() }
  const sheets = { cliff: [0, 1, 2, 3].map(cliff) }
  return [...Object.entries(one).map(([n, c]) => [n, c, [trim(c)]]), ...Object.entries(sheets).map(([n, l]) => [n, strip(l), l.map(trim)])].map(([n, c, t]) => { const u = up(c); return [n, u.toDataURL('image/png'), u.width, t] })
})
for (const [n, u] of out) writeFileSync(new URL(`../art-made/props/${n}.png`, import.meta.url), Buffer.from(u.split(',')[1], 'base64'))
console.log(out.map(([n, , , t]) => `${n} ${t.map((v) => v.join('x')).join(' ')}`).join(' · '))
if (process.argv[2]) {
  await page.setContent(`<body style="margin:0;background:#8fb45a;width:1500px">${out.map(([, u, w]) => `<img src="${u}" style="image-rendering:pixelated;width:${Math.min(1480, (w / 6) * 4)}px;margin:8px">`).join('')}`)
  await page.screenshot({ path: process.argv[2], fullPage: true })
}
await browser.close()
