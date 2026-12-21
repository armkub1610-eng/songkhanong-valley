// ลายพื้นจาก 2d-v3/tiles → assets/tiles.png (128×128 เรียงลงล่าง): หญ้า 4 ฤดู · ทางดิน 2 · ดิน 2 · ดินพรวนแห้ง/เปียก · น้ำ
// ใช้: node src/farm2d/tools/tiles.mjs — แต่ละไฟล์มี 4 ช่องเรียงแนวนอนบนพื้นขาว
import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { art, dataUrl } from './art-source.mjs'

const LIST = [
  ...[0, 1, 2, 3].map((i) => ['seasons-grass', i]),
  ['ground-dirt-path', 0], ['ground-dirt-path', 1],
  ['ground-farm-soil', 0], ['ground-farm-soil', 1],
  ['ground-farm-soil', 2], ['ground-farm-soil', 3],
  ['water-canal', 2],
]
const images = Object.fromEntries([...new Set(LIST.map(([f]) => f))].map((f) => {
  const b = art(`2d-v3/tiles/${f}.png`)
  if (!b) throw new Error('ไม่พบ ' + f)
  return [f, dataUrl(b)]
}))
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()
const made = await page.evaluate(async ({ list, images }) => {
  const S = 128
  const out = document.createElement('canvas')
  out.width = S
  out.height = S * list.length
  const g = out.getContext('2d')
  g.imageSmoothingQuality = 'high'
  const src = {}
  const solid = (d, i) => d[i] < 236 || d[i + 1] < 236 || d[i + 2] < 225
  for (const [k, u] of Object.entries(images)) {
    const img = new Image()
    img.src = u
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.naturalWidth
    c.height = img.naturalHeight
    const q = c.getContext('2d', { willReadFrequently: true })
    q.drawImage(img, 0, 0)
    // หาช่องจากแถวกลางภาพ: ช่วงที่ไม่ใช่พื้นขาว
    const rows = [0, 20, 40, 60, 80].map((dy) => q.getImageData(0, (c.height >> 1) + dy, c.width, 1).data)
    const runs = []
    let from = -1
    let last = 0
    for (let x = 0; x <= c.width; x++) {
      if (x < c.width && rows.some((r) => solid(r, x * 4))) { if (from < 0) from = x; last = x } else if (from >= 0 && (x - last > 10 || x === c.width)) { if (last - from > 200) runs.push([from, last]); from = -1 }
    }
    src[k] = { img, q, runs, h: c.height }
  }
  const report = []
  list.forEach(([k, n], i) => {
    const s = src[k]
    const [x0, x1] = s.runs[n]
    const col = s.q.getImageData((x0 + x1) >> 1, 0, 1, s.h).data
    let y0 = 0
    let y1 = s.h - 1
    while (!solid(col, y0 * 4)) y0++
    while (!solid(col, y1 * 4)) y1--
    const m = 5
    g.drawImage(s.img, x0 + m, y0 + m, x1 - x0 + 1 - m * 2, y1 - y0 + 1 - m * 2, 0, i * S, S, S)
    report.push([k, n, x0, x1, y0, y1].join(' '))
  })
  return { png: out.toDataURL('image/png'), report }
}, { list: LIST, images })
writeFileSync(new URL('../assets/tiles.png', import.meta.url), Buffer.from(made.png.split(',')[1], 'base64'))
console.log(made.report.join('\n'))
await browser.close()
