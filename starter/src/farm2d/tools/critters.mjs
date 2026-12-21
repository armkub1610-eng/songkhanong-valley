// ไก่และลูกไก่จากฉาก v3 (ภาพเดียว หันซ้าย) → แผ่นท่า 8 ทิศ: เดินโยกตัว จิกพื้น นอน
// ใช้หลัง cut.mjs: node src/farm2d/tools/critters.mjs   (มีแผ่นจริงจาก GPT เมื่อไร วางทับ actors/hen.webp + json ได้เลย)
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
const dir = new URL('../assets/', import.meta.url)
const { frames } = JSON.parse(readFileSync(new URL('atlas.json', dir), 'utf8'))
const png = 'data:image/png;base64,' + readFileSync(new URL('atlas.png', dir)).toString('base64')
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()
const out = await page.evaluate(async ({ png, list }) => {
  const img = new Image()
  img.src = png
  await img.decode()
  return list.map(({ id, f, cell }) => {
    const clips = { idle: { col: 0, frames: 2, fps: 1.5, loop: true }, walk: { col: 2, frames: 4, fps: 8, loop: true }, eat: { col: 6, frames: 2, fps: 3, loop: true }, sleep: { col: 8, frames: 1, fps: 1, loop: true } }
    const c = Object.assign(document.createElement('canvas'), { width: cell * 9, height: cell * 8 })
    const g = c.getContext('2d')
    g.imageSmoothingEnabled = false
    const foot = Math.round(cell * 0.78)
    const put = (col, row, dy, rot, sy = 1) => {
      g.save()
      g.beginPath()
      g.rect(col * cell, row * cell, cell, cell)
      g.clip()
      g.translate(col * cell + cell / 2, row * cell + foot + dy)
      if (row >= 5) g.scale(-1, 1)
      g.rotate((rot * Math.PI) / 180)
      g.scale(1, sy)
      g.drawImage(img, f.x, f.y, f.w, f.h, -Math.round(f.w / 2), -f.h, f.w, f.h)
      g.restore()
    }
    for (let row = 0; row < 8; row++) {
      put(0, row, 0, 0); put(1, row, 0, 0, 0.95)
      ;[[0, 5], [-1, 0], [0, -5], [-1, 0]].forEach(([dy, r], i) => put(2 + i, row, dy, r))
      put(6, row, 1, -26); put(7, row, 1, -14)
      put(8, row, 0, 0, 0.72)
    }
    return { id, url: c.toDataURL('image/webp', 1), meta: { id, cell, cols: 9, rows: 8, directions: 8, feet: 1 - foot / cell, clips, height: f.h } }
  })
}, { png, list: [{ id: 'hen', f: frames['hen-src'], cell: 36 }, { id: 'chick', f: frames['chick-src'], cell: 24 }] })
for (const s of out) {
  writeFileSync(new URL(`actors/${s.id}.webp`, dir), Buffer.from(s.url.split(',')[1], 'base64'))
  writeFileSync(new URL(`actors/${s.id}.json`, dir), JSON.stringify(s.meta) + '\n')
  console.log(s.id, s.meta.height)
}
await browser.close()
