// ดึงพาเลตสีของเกมจากภาพแบบพิกเซลใน 2d/ (ART_DIRECTION_V2 กล่องอัปเดตสุดท้าย ข้อ 2: ปัดสีเข้าพาเลต ~48–64 สี)
// ใช้: node src/art/tools/extract-palette.mjs [จำนวนสี=56]   → เขียน src/art/palette.ts
// วิธี: ย่อภาพแบบ nearest (ไม่ผสมสี) แล้วแบ่งกล่องสีแบบ median cut ใช้ Edge ในเครื่องผ่าน Playwright
import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, '../../../..')
const SOURCES = ['2d/maps/E-zone-A.png', '2d/interiors/E-building-playerhouse-interior.png', '2d/portraits/A-sheet-player.png', '2d/maps/E-zone-D.png', '2d/props/E-props-street.png']
const count = Number(process.argv[2] ?? 56)

async function cutInPage({ sheets, count }) {
  const pixels = []
  for (const src of sheets) {
    const image = new Image()
    image.src = src
    await image.decode()
    const w = 384
    const h = Math.round((image.naturalHeight / image.naturalWidth) * w)
    const c = new OffscreenCanvas(w, h)
    const g = c.getContext('2d')
    g.imageSmoothingEnabled = false
    g.drawImage(image, 0, 0, w, h)
    const d = g.getImageData(0, 0, w, h).data
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && !(d[i] > 246 && d[i + 1] > 246 && d[i + 2] > 246)) pixels.push([d[i], d[i + 1], d[i + 2]])
  }
  let boxes = [pixels]
  const range = (box, ch) => {
    let lo = 255, hi = 0
    for (const p of box) { if (p[ch] < lo) lo = p[ch]; if (p[ch] > hi) hi = p[ch] }
    return hi - lo
  }
  while (boxes.length < count) {
    // แบ่งกล่องที่ (ช่วงสีกว้างสุด × จำนวนจุด^0.5) มากที่สุด เพื่อไม่ให้สีพื้นใหญ่ ๆ กินพาเลตหมด
    let best = -1, bestScore = 0, bestCh = 0
    boxes.forEach((box, i) => {
      if (box.length < 2) return
      for (let ch = 0; ch < 3; ch++) {
        const score = range(box, ch) * [0.9, 1.2, 0.7][ch] * Math.sqrt(box.length)
        if (score > bestScore) { bestScore = score; best = i; bestCh = ch }
      }
    })
    if (best < 0) break
    const box = boxes[best].sort((a, b) => a[bestCh] - b[bestCh])
    const mid = box.length >> 1
    boxes.splice(best, 1, box.slice(0, mid), box.slice(mid))
  }
  return boxes.map((box) => {
    const s = [0, 0, 0]
    for (const p of box) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2] }
    return s.map((v) => Math.round(v / box.length))
  })
}

const sheets = []
for (const file of SOURCES) sheets.push('data:image/png;base64,' + (await readFile(path.join(repo, file))).toString('base64'))
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()
const colors = await page.evaluate(cutInPage, { sheets, count })
await browser.close()
const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11
// เพิ่มสีขอบเข้ม ขาวนวล และเทากลาง 3 ระดับ (หิน โลหะ — ภาพแบบมีเทาน้อยจนถูกปัดเป็นฟ้า) ไว้เสมอ
// ตัดสีม่วงหม่นออก (เงาบนไม้และดินถูกปัดไปเป็นม่วง) แล้วเติมน้ำตาลไม้ ดินเหลือง และเขียวหญ้าให้ครบช่วง
const muddy = ([r, g, b]) => r > g && b >= g - 14 && r - Math.min(g, b) < 85 && lum([r, g, b]) > 70 && lum([r, g, b]) < 190
const EXTRA = [[92, 90, 92], [141, 138, 134], [184, 180, 172], [112, 72, 40], [150, 92, 48], [176, 116, 62], [190, 146, 78], [218, 178, 104], [122, 178, 34], [58, 88, 52], [104, 144, 88]]
// หม่นสีตาม LOOK_GATE ข้อ 3 (สูตรเดียวกับ tone ใน art/pixel.ts)
const tone = ([r, g, b]) => {
  const l = r * 0.3 + g * 0.59 + b * 0.11
  const x = (Math.max(r, g, b) - Math.min(r, g, b)) / 255
  const k = x <= 0.22 ? 1 : (0.22 + (x - 0.22) * 0.5) / x
  const f = (v, warm) => Math.round(Math.min(255, Math.max(0, 128 + (l + (v - l) * k - 128) * 0.92 + 4 + warm)))
  return [f(r, 3), f(g, 0), f(b, -4)]
}
// สีหลักของพื้นและพืชที่ใช้ตรง ๆ (paint.ts, sprites/crops.ts)
const FIXED = [0xc9a96e, 0xd4b67c, 0xbb995f, 0xa5824c, 0x9aab4f, 0xa9b95c, 0x889b44, 0x64763a, 0x8a6440, 0x9a7450, 0x765434, 0x5c4230, 0xb4c464, 0x8fa84a, 0x6b8638, 0x44582a, 0x9cb458, 0x74924a, 0x56743a, 0x3a4e2a, 0xefe4cc, 0xcfc0a0, 0xcdd68c, 0xe6eab4, 0xe8c85a, 0x7a664a].map((h) => [h >> 16, (h >> 8) & 255, h & 255])
const all = [[43, 27, 23], ...[...[...colors.filter((c) => !muddy(c)), ...EXTRA].map(tone), ...FIXED].sort((a, b) => lum(a) - lum(b)), [255, 250, 236]]
const hex = all.map((c) => '0x' + c.map((v) => v.toString(16).padStart(2, '0')).join(''))
const lines = []
for (let i = 0; i < hex.length; i += 8) lines.push('  ' + hex.slice(i, i + 8).join(', ') + ',')
await writeFile(
  path.resolve(here, '../palette.ts'),
  `// พาเลตสีของเกม (สร้างด้วย src/art/tools/extract-palette.mjs จากภาพแบบใน 2d/ — อย่าแก้มือ)\n// เรียงจากมืดไปสว่าง · สีแรก = สีเส้นขอบ\nexport const PALETTE: readonly number[] = [\n${lines.join('\n')}\n]\n`,
)
console.log(all.length, 'สี →', hex.join(' '))
