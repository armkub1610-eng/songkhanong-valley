// ชาวบ้านและรูปหน้าจาก villagers/ ในโฟลเดอร์ภาพ → actors/<id>.webp + json (8 ทิศ) และ src/ui/pixel/faces/<id>/*.png
// ใช้: node src/farm2d/tools/villagers.mjs   (ทำทุกคนที่มี <id>-sprite.png / <id>-portrait.png ใน branch ภาพ; คนอื่นใช้แผ่นที่ bake จากโมเดลไปก่อน)
// ภาพต้นฉบับมี 4 ท่ายืน (หน้า ขวา หลัง ซ้าย): ท่าเดินเกิดจากโยกตัวกับสลับขาซ้ายขวาที่ความละเอียดเกม
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dataUrl, list, need } from './art-source.mjs'

const all = list('villagers')
const ids = [...new Set(all.map((f) => /^([a-z-]+)-sprite\.png$/.exec(f)?.[1]).filter(Boolean))]
const jobs = ids.map((id) => ({ id, sprite: dataUrl(need(`villagers/${id}-sprite.png`)), face: all.includes(`${id}-portrait.png`) ? dataUrl(need(`villagers/${id}-portrait.png`)) : null }))
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()
const made = await page.evaluate(async (jobs) => {
  const CELL = 84
  const FOOT = Math.round(CELL * 0.8)
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
  const read = async (url) => {
    const img = new Image()
    img.src = url
    await img.decode()
    const c = canvas(img.naturalWidth, img.naturalHeight)
    const g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(img, 0, 0)
    return { c, g, d: g.getImageData(0, 0, c.width, c.height) }
  }
  /** ลบพื้นขาวกับเงาใต้เท้าจากขอบเข้ามา แล้วแบ่งเป็น n รูป */
  const figures = ({ c, g, d }, n, shadow, gap = false) => {
    const { width: W, height: H } = c
    const p = d.data
    const bg = (i) => {
      const [r, gg, b] = [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]]
      if (r > 238 && gg > 238 && b > 236) return true
      return shadow && Math.floor(i / W) > H * 0.6 && r > gg + 14 && r > b + 8 && r - b < 94 && Math.abs(gg - b) < 26 && r > 88 && r < 246
    }
    const seen = new Uint8Array(W * H)
    const q = []
    for (let i = 0; i < W * H; i++) if ((i < W || i >= W * H - W || i % W === 0 || i % W === W - 1) && bg(i)) { seen[i] = 1; q.push(i) }
    while (q.length) {
      const i = q.pop()
      for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < W * H && !seen[j] && bg(j)) { seen[j] = 1; q.push(j) }
    }
    // ช่องว่างระหว่างขาที่ขอบเข้าไม่ถึง: ก้อนที่มีทั้งพื้นขาวและเงาใต้เท้าติดกัน (รองเท้าหรือผ้าขาวไม่มีเงาปน; gap = คนที่ช่องขาไม่มีเงาและไม่ได้ใส่ของขาวช่วงล่าง)
    if (shadow) {
      const done = new Uint8Array(W * H)
      for (let i = Math.floor(H * 0.6) * W; i < W * H; i++) {
        if (seen[i] || done[i] || !bg(i)) continue
        const part = [i]
        done[i] = 1
        let [white, shade] = [0, 0]
        for (let k = 0; k < part.length; k++) {
          const a = part[k]
          if (p[a * 4 + 1] > 238) white++; else shade++
          for (const j of [a - 1, a + 1, a - W, a + W]) if (j >= 0 && j < W * H && !seen[j] && !done[j] && bg(j)) { done[j] = 1; part.push(j) }
        }
        if ((white > 40 && shade > 12) || (gap && white > 150)) for (const a of part) seen[a] = 1
      }
    }
    const cols = new Uint16Array(W)
    for (let i = 0; i < W * H; i++) if (seen[i]) p[i * 4 + 3] = 0
    else if (p[i * 4] * 0.3 + p[i * 4 + 1] * 0.59 + p[i * 4 + 2] * 0.11 < 190) cols[i % W]++
    g.putImageData(d, 0, 0)
    const runs = []
    for (let x = 0; x < W; x++) if (cols[x] > 2) { const r = runs.at(-1); if (r && x - r[1] < 7) r[1] = x; else runs.push([x, x]) }
    const big = runs.filter((r) => r[1] - r[0] > 60)
    if (big.length !== n) throw new Error('นับรูปได้ ' + big.length + ' ' + JSON.stringify(big))
    return big.map(([x0, x1]) => {
      let [t, b] = [H, 0]
      for (let y = 0; y < H; y++) { let k = 0; for (let x = x0; x <= x1; x++) if (p[(y * W + x) * 4 + 3]) k++; if (k > 3) { t = Math.min(t, y); b = y } }
      return { x0, x1, t, b }
    })
  }
  /** ย่อเฉลี่ยกล่องแบบทึบ/โปร่ง แล้วเติมขอบเข้ม 1 px */
  const shrink = (src, f, s, line) => {
    const w = Math.round((f.x1 - f.x0 + 1) * s)
    const h = Math.round((f.b - f.t + 1) * s)
    const p = src.d.data
    const W = src.c.width
    const o = canvas(w + 2, h + 2)
    const og = o.getContext('2d')
    const out = og.createImageData(w + 2, h + 2)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let [r, g, b, n, all] = [0, 0, 0, 0, 0]
      for (let sy = Math.floor(f.t + y / s); sy < f.t + (y + 1) / s; sy++) for (let sx = Math.floor(f.x0 + x / s); sx < f.x0 + (x + 1) / s; sx++) {
        all++
        const i = (sy * W + sx) * 4
        if (sx >= W || !p[i + 3]) continue
        r += p[i]; g += p[i + 1]; b += p[i + 2]; n++
      }
      if (n * 2 < all) continue
      out.data.set([r / n, g / n, b / n, 255], ((y + 1) * (w + 2) + x + 1) * 4)
    }
    if (line) {
      const solid = (x, y) => x >= 0 && y >= 0 && x < w + 2 && y < h + 2 && out.data[(y * (w + 2) + x) * 4 + 3] === 255
      const edge = []
      for (let y = 0; y < h + 2; y++) for (let x = 0; x < w + 2; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) edge.push((y * (w + 2) + x) * 4)
      for (const i of edge) out.data.set([48, 26, 30, 255], i)
    }
    og.putImageData(out, 0, 0)
    return o
  }
  const result = []
  for (const j of jobs) {
    const src = await read(j.sprite)
    const four = figures(src, 4, true, ['boon', 'saeng'].includes(j.id))
    const s = 62 / Math.max(...four.map((f) => f.b - f.t + 1))
    const [front, right, back, left] = four.map((f) => shrink(src, f, s, true))
    const rows = [front, left, left, back, back, back, right, right] // ทิศเฉียงใช้ภาพด้านข้าง
    rows[1] = left; rows[3] = left; rows[5] = right; rows[7] = right
    const clips = { idle: { col: 0, frames: 2, fps: 1.4, loop: true }, walk: { col: 2, frames: 4, fps: 7, loop: true }, giftLove: { col: 6, frames: 2, fps: 5, loop: true }, giftLike: { col: 6, frames: 2, fps: 3.5, loop: true }, giftDislike: { col: 8, frames: 1, fps: 1, loop: false }, giftHate: { col: 8, frames: 2, fps: 6, loop: true } }
    const c = canvas(CELL * 10, CELL * 8)
    const g = c.getContext('2d')
    g.imageSmoothingEnabled = false
    rows.forEach((img, row) => {
      const [w, h] = [img.width, img.height]
      const hip = Math.round(h * 0.74)
      const put = (col, { dy = 0, breathe = 0, legs = 0, dx = 0 }) => {
        const [x, y] = [col * CELL + ((CELL - w) >> 1) + dx, row * CELL + FOOT - h + 1]
        const cut = Math.round(h * 0.45)
        g.drawImage(img, 0, 0, w, cut, x, y + dy + breathe, w, cut)
        g.drawImage(img, 0, cut, w, hip - cut + Math.max(0, -dy), x, y + cut + dy, w, hip - cut + Math.max(0, -dy))
        const mid = w >> 1
        if (row === 0 || row === 4) {
          // หน้า/หลัง: ยกขาสลับข้าง
          g.drawImage(img, 0, hip, mid, h - hip, x, y + hip - (legs > 0 ? 2 : 0), mid, h - hip)
          g.drawImage(img, mid, hip, w - mid, h - hip, x + mid, y + hip - (legs < 0 ? 2 : 0), w - mid, h - hip)
        } else if (!legs) g.drawImage(img, 0, hip, w, h - hip, x, y + hip, w, h - hip)
        else for (const k of [-1, 1]) for (let r = 0; r < h - hip; r++) g.drawImage(img, 0, hip + r, w, 1, x + Math.round((k * legs * 4 * r) / (h - hip)), y + hip + r, w, 1)
      }
      put(0, {}); put(1, { breathe: 1 })
      put(2, { legs: 1, dy: 0 }); put(3, { dy: -1 }); put(4, { legs: -1, dy: 0 }); put(5, { dy: -1 })
      put(6, {}); put(7, { dy: -3 })
      put(8, { breathe: 1 }); put(9, { dx: 1 })
    })
    const faces = {}
    if (j.face) {
      const f = await read(j.face)
      const five = figures(f, 5, false)
      const k = 92 / Math.max(...five.map((q) => q.b - q.t + 1))
      const names = [['normal'], ['smile'], ['surprised'], ['sad'], ['angry', 'shy']]
      five.forEach((q, i) => {
        const im = shrink(f, q, k, false)
        const o = canvas(96, 96)
        o.getContext('2d').drawImage(im, (96 - im.width) >> 1, 96 - im.height)
        for (const n of names[i]) faces[n] = o.toDataURL('image/png')
      })
    }
    result.push({ id: j.id, url: c.toDataURL('image/webp', 1), faces, meta: { id: j.id, cell: CELL, cols: 10, rows: 8, directions: 8, feet: 1 - FOOT / CELL, clips, height: 62 } })
  }
  return result
}, jobs)
const dir = new URL('../assets/actors/', import.meta.url)
const bytes = (u) => Buffer.from(u.split(',')[1], 'base64')
for (const s of made) {
  writeFileSync(new URL(`${s.id}.webp`, dir), bytes(s.url))
  writeFileSync(new URL(`${s.id}.json`, dir), JSON.stringify(s.meta) + '\n')
  const faces = new URL(`../../ui/pixel/faces/${s.id}/`, import.meta.url)
  mkdirSync(faces, { recursive: true })
  for (const [n, u] of Object.entries(s.faces)) writeFileSync(new URL(`${n}.png`, faces), bytes(u))
  console.log(s.id, Object.keys(s.faces).join(' '))
}
await browser.close()
