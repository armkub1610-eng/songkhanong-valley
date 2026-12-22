// สัตว์จาก props/ ในโฟลเดอร์ภาพ: animals-*.png (4 ทิศ ท่าเดียว) → actors/<id>.webp + json 8 ทิศ: ยืนหายใจ เดิน กิน นอน
// ใช้: node src/farm2d/tools/animals.mjs   (ท่าเดิน/กินเกิดจากสลับขาและเอียงตัว จนกว่าจะมีเฟรมวาดจริง)
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { dataUrl, need } from './art-source.mjs'

/** id ในเกม: [ไฟล์, ความสูง px — สัดส่วนต่อผู้เล่น 64 px ตาม brief] */
const LIST = { hen: ['chicken', 23], chick: ['chick', 13], cow: ['cow', 68], calf: ['calf', 44], dog: ['dog', 33], horse: ['horse', 80], foal: ['foal', 48], sheep: ['sheep', 47], lamb: ['lamb', 32] }
const jobs = Object.entries(LIST).map(([id, [file, height]]) => ({ id, height, url: dataUrl(need(`props/animals-${file}.png`)) }))
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()
await page.addScriptTag({ content: readFileSync(new URL('figures.js', import.meta.url), 'utf8') })
const made = await page.evaluate(async (jobs) => {
  const out = []
  for (const j of jobs) {
    const s = F.clear(await F.read(j.url), true, 0)
    const four = F.boxes(s, 14, 60)
    if (four.length !== 4) throw new Error(`${j.id}: ${JSON.stringify(four)}`)
    const k = j.height / Math.max(...four.map((f) => f.b - f.t + 1))
    const [front, right, back, left] = four.map((f) => F.shrink(s, f, k, [52, 30, 34]))
    const rows = [front, left, left, left, back, right, right, right]
    const cell = Math.ceil((Math.max(...rows.flatMap((r) => [r.width, r.height])) * 1.28) / 4) * 4
    const foot = Math.round(cell * 0.82)
    const c = F.canvas(cell * 9, cell * 8)
    const g = c.getContext('2d')
    g.imageSmoothingEnabled = false
    rows.forEach((img, row) => {
      const [w, h] = [img.width, img.height]
      const side = row !== 0 && row !== 4
      const face = row >= 5 ? 1 : -1
      const hip = Math.round(h * 0.78)
      const put = (col, { dy = 0, tilt = 0, legs = 0, sy = 1 }) => {
        g.save()
        g.beginPath(); g.rect(col * cell, row * cell, cell, cell); g.clip()
        g.translate(col * cell + (cell >> 1), row * cell + foot)
        if (tilt) g.rotate((tilt * face * Math.PI) / 180)
        const [x, y] = [-(w >> 1), -h + 1]
        if (sy !== 1) g.drawImage(img, 0, 0, w, h, x, Math.round(-h * sy) + 1, w, Math.round(h * sy))
        else if (!legs) g.drawImage(img, x, y + dy)
        else {
          // ครึ่งหน้าและครึ่งหลังของขาก้าวสวนกัน ลำตัวทับด้านบน
          const mid = w >> 1
          g.drawImage(img, 0, hip, mid, h - hip, x + (side ? legs : 0), y + hip - (side || legs < 0 ? 0 : 1), mid, h - hip)
          g.drawImage(img, mid, hip, w - mid, h - hip, x + mid - (side ? legs : 0), y + hip - (side || legs > 0 ? 0 : 1), w - mid, h - hip)
          g.drawImage(img, 0, 0, w, hip + 1, x, y + dy, w, hip + 1)
        }
        g.restore()
      }
      put(0, {}); put(1, { sy: 1 - 1.01 / h })
      const step = h > 30 ? 2 : 1
      put(2, { legs: step }); put(3, { dy: -1 }); put(4, { legs: -step }); put(5, { dy: -1 })
      put(6, side ? { tilt: 13 } : { sy: 0.9 }); put(7, side ? { tilt: 8 } : { sy: 0.94 })
      put(8, { sy: 0.8 })
    })
    const clips = { idle: { col: 0, frames: 2, fps: 1.5, loop: true }, walk: { col: 2, frames: 4, fps: 7, loop: true }, eat: { col: 6, frames: 2, fps: 3, loop: true }, sleep: { col: 8, frames: 1, fps: 1, loop: false } }
    out.push({ id: j.id, url: c.toDataURL('image/webp', 1), meta: { id: j.id, cell, cols: 9, rows: 8, directions: 8, feet: 1 - foot / cell, clips, height: j.height } })
  }
  return out
}, jobs)
const dir = new URL('../assets/actors/', import.meta.url)
for (const s of made) {
  writeFileSync(new URL(`${s.id}.webp`, dir), Buffer.from(s.url.split(',')[1], 'base64'))
  writeFileSync(new URL(`${s.id}.json`, dir), JSON.stringify(s.meta) + '\n')
  console.log(s.id, s.meta.cell)
}
await browser.close()
