// เป็ดว่ายน้ำ → art-made/props/ducks.png: ช่อง 0–3 ว่าย (คอโยก หางกระดิก ปีกขยับ) ช่อง 4–5 มุดหัวหากิน · 1 พิกเซลเกม = 6 px
// ใช้: node src/farm2d/tools/make-ducks.mjs [แผ่นตรวจ.png] แล้วรัน cut.mjs ต่อ (รอยคลื่นวาดในเกม ดู view/life.ts)
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1300, height: 200 } })
await page.addScriptTag({ content: readFileSync(new URL('draw-kit.js', import.meta.url), 'utf8') })
const [url, size] = await page.evaluate(() => {
  const { pixels, poly, curve, oval, clip, up, strip, trim } = K
  const [D, M, L, B] = ['#a99a86', '#e6dccb', '#ffffff', ['#a8500f', '#f0902a', '#ffc46a']]
  /** ครึ่งตัวบนผิวน้ำ ท้องตัดเรียบที่เส้นน้ำ y = 21 */
  const afloat = (g, draw) => clip(g, () => { g.beginPath(); g.rect(0, 0, 40, 21) }, draw)
  const swim = (k) => pixels(36, 24, (g) => afloat(g, () => {
    const nod = [0, 1, 1.6, 0.8][k], wag = [0, -1, 0, 1][k], wing = [0, 0.5, 1, 0.5][k]
    poly(g, [[8, 13], [1.4, 8.6 + wag], [3.4, 13 + wag * 0.5], [2.4, 14.6], [7, 19]], D); poly(g, [[8, 13.6], [2.8, 10 + wag], [4.6, 13.6], [8, 17]], M)
    oval(g, 14.6, 17, 11.4, 6.6, D); oval(g, 14.6, 16.4, 10.6, 5.8, M); oval(g, 14, 14.6, 8.6, 3.4, L)
    oval(g, 12.4, 15.6 - wing, 7, 3.8, D); oval(g, 12.6, 15 - wing, 6.4, 3.2, L); curve(g, [[6.6, 16 - wing], [11, 18.4 - wing], [17, 16.6 - wing]], D, 0.9); curve(g, [[7.6, 14.4 - wing], [11, 16 - wing], [15.6, 14.8 - wing]], M, 0.9)
    curve(g, [[21.6, 16.6], [26 + nod, 13], [24 + nod, 7]], D, 6.4); curve(g, [[21.6, 16.4], [25.6 + nod, 13], [23.8 + nod, 7]], M, 4.8); curve(g, [[21, 15], [24.8 + nod, 12], [23 + nod, 7]], L, 2.6)
    oval(g, 24.8 + nod, 6, 4.6, 4.4, D); oval(g, 24.6 + nod, 5.8, 3.9, 3.7, M); oval(g, 24 + nod, 5, 2.9, 2.6, L)
    poly(g, [[28 + nod, 5], [33.4 + nod, 7], [33 + nod, 8.8], [28 + nod, 8.6]], B[0]); poly(g, [[28 + nod, 5.6], [32.8 + nod, 7.2], [28 + nod, 7.6]], B[2]); poly(g, [[28 + nod, 7.4], [32.6 + nod, 7.4], [32 + nod, 8.2], [28 + nod, 8]], B[1])
    oval(g, 26 + nod, 5, 1, 1.1, '#241a18')
  }))
  const dabble = (k) => pixels(36, 24, (g) => afloat(g, () => {
    const u = k ? 1.4 : 0
    poly(g, [[10, 14], [12.6 - u, 1.4], [16, 6], [18.6 - u, 2.4], [21, 12]], D); poly(g, [[11.6, 13], [13.2 - u, 3.4], [15.8, 7.6], [18.2 - u, 4.6], [19.6, 12]], L)
    oval(g, 16.6, 17.4, 9.4, 8.4, D); oval(g, 16.4, 17, 8.6, 7.6, M); oval(g, 14.6, 15, 5.6, 5, L); curve(g, [[19, 12], [23.6, 15], [23, 20]], D, 1)
    for (const s of [0, 1]) { const x = 8.6 - s * 1.6 + (s === k ? 1.4 : 0); curve(g, [[11, 17 + s], [x + 1, 15 + s * 2]], B[0], 2.2); oval(g, x, 14.6 + s * 2.4, 2.4, 1.5, B[0], null, 1, -0.5); oval(g, x, 14.2 + s * 2.4, 1.7, 0.9, B[1], null, 1, -0.5) }
  }))
  const cells = [0, 1, 2, 3].map(swim).concat([0, 1].map(dabble)); return [up(strip(cells)).toDataURL('image/png'), cells.map(trim)]
})
writeFileSync(new URL('../art-made/props/ducks.png', import.meta.url), Buffer.from(url.split(',')[1], 'base64'))
console.log(size.map((v) => v.join('x')).join(' '))
if (process.argv[2]) {
  await page.setContent(`<body style="margin:0;background:#1fa9b4"><img src="${url}" style="image-rendering:pixelated;width:1300px">`)
  await page.screenshot({ path: process.argv[2] })
}
await browser.close()
