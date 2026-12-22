// แผ่นพื้นจาก tiles/ ในโฟลเดอร์ภาพ → assets/tiles.png + tiles.json (อ่านโดย view/terrain.ts)
// ใช้: node src/farm2d/tools/tiles.mjs
// แถวบน: เนื้อพื้น 64×64 (เม็ดพิกเซลจริงของต้นฉบับ) อย่างละ 4 แบบ · แถวล่าง: รูปรอยต่อ 32×32 จากแผ่น edge-* (ขาว = พื้นชนิดที่สอง)
import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { dataUrl, need } from './art-source.mjs'

/** [ไฟล์, แถวในไฟล์] ตามลำดับช่อง (แต่ละรายการได้ 4 ช่อง) — ลำดับต้องตรงกับ GROUND ใน terrain.ts */
const GROUND = [['seasons-grass', 0], ['seasons-grass', 1], ['seasons-grass', 2], ['seasons-grass', 3], ['ground-dirt-path', 0], ['ground-farm-soil', 0], ['ground-farm-soil', 1], ['ground-farm-soil', 2], ['water-canal', 0], ['ground-sand', 0], ['ground-town-paving', 0]]
/** ปรับสีให้เข้ากับภาพอ้างอิง v4 (วัดจาก 2d-v4/00-style-ref-west-owner-approved.png): [ค่าเฉลี่ยใหม่ r g b, ความต่างของลายที่เก็บไว้]
 * หญ้าใบไม้ผลิ/ร้อน = เขียวอมเหลืองนุ่ม · ทาง = ทรายน้ำตาล · ดินไร่ = น้ำตาลทราย เข้มกว่าทาง · พรวน = น้ำตาลเข้ม */
const TUNE = { 0: [[160, 176, 58], 0.8], 1: [[132, 160, 48], 0.72], 2: [[186, 158, 46], 0.8], 4: [[230, 172, 98], 0.85], 5: [[193, 134, 80], 0.72], 7: [[122, 72, 44], 0.95] }
/** [แผ่นรอยต่อ, พื้นแรก, พื้นที่สอง] */
const EDGES = [['edge-grass-dirt', 'ground-grass', 'ground-dirt-path'], ['edge-grass-soil', 'ground-grass', 'ground-farm-soil'], ['edge-grass-water', 'ground-grass', 'water-canal'], ['edge-dirt-water', 'ground-dirt-path', 'water-canal'], ['edge-grass-sand', 'ground-grass', 'ground-sand'], ['edge-paving-grass', 'ground-grass', 'ground-town-paving'], ['edge-sand-water', 'ground-sand', 'water-canal']]
/** มุมที่เป็นพื้นชนิดที่สองของรูปรอยต่อแต่ละช่อง (บิต: 1 ซ้ายบน 2 ขวาบน 4 ขวาล่าง 8 ซ้ายล่าง) — ลำดับเดียวกับ SHAPE ใน terrain.ts */
const SLOTS = [12, 9, 3, 6, 13, 11, 7, 14, 2, 4, 8, 1]
const images = Object.fromEntries([...new Set([...GROUND.map((g) => g[0]), ...EDGES.flat()])].map((n) => [n, dataUrl(need(`tiles/${n}.png`))]))
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()
const out = await page.evaluate(async ({ images, GROUND, EDGES, SLOTS, TUNE }) => {
  const src = {}
  for (const [k, url] of Object.entries(images)) {
    const img = new Image()
    img.src = url
    await img.decode()
    const c = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight })
    const g = c.getContext('2d')
    g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height).data
    const [W, H] = [c.width, c.height]
    const runs = (n, m, at) => {
      const r = []
      for (let a = 0; a < n; a++) {
        let q = 0
        for (let b = 0; b < m; b++) { const i = at(a, b) * 4; if (Math.min(d[i], d[i + 1], d[i + 2]) < 235) q++ }
        if (q < 41) continue
        const l = r.at(-1)
        if (l && l[1] === a - 1) l[1] = a
        else r.push([a, a])
      }
      return r.filter((x) => x[1] - x[0] > 150).map((x) => x[0])
    }
    src[k] = { d, W, xs: runs(W, H, (x, y) => y * W + x), ys: runs(H, W, (y, x) => y * W + x) }
    if (src[k].xs.length !== 4) throw new Error(`${k}: ช่อง ${src[k].xs}`)
  }
  const block = (s, x, y, n) => {
    const v = [0, 0, 0]
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) v[c] += s.d[((y + j) * s.W + x + i) * 4 + c]
    return v.map((q) => q / n / n)
  }
  const mean = (k) => block(src[k], src[k].xs[0] + 4, src[k].ys[0] + 4, 180)
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 448 })
  const g = c.getContext('2d')
  const im = g.createImageData(1024, 448)
  const set = (x, y, v) => im.data.set([...v, 255], (y * 1024 + x) * 4)
  GROUND.forEach(([k, row], n) => {
    const tune = TUNE[n]
    const from = tune && src[k].xs.map((x) => block(src[k], x, src[k].ys[row], 192)).reduce((a, v) => a.map((q, i) => q + v[i] / 4), [0, 0, 0])
    const paint = (v) => (tune ? v.map((q, i) => Math.max(0, Math.min(255, tune[0][i] + (q - from[i]) * tune[1]))) : v)
    for (let v = 0; v < 4; v++) {
      const t = n * 4 + v
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) set((t % 16) * 64 + x, (t >> 4) * 64 + y, paint(block(src[k], src[k].xs[v] + x * 3, src[k].ys[row] + y * 3, 3)))
    }
  })
  const rims = EDGES.map(([k, ka, kb], n) => {
    const [a, b, s] = [mean(ka), mean(kb), src[k]]
    const far = (v, m) => (v[0] - m[0]) ** 2 + (v[1] - m[1]) ** 2 + (v[2] - m[2]) ** 2
    const rim = []
    const done = new Set()
    for (let t = 0; t < 12; t++) {
      const [tx, ty] = [s.xs[t % 4], s.ys[Math.floor(t / 4)]]
      const m = new Uint8Array(1024)
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        let q = 0
        for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const o = ((ty + y * 6 + j) * s.W + tx + x * 6 + i) * 4; const v = [s.d[o], s.d[o + 1], s.d[o + 2]]; if (far(v, b) < far(v, a)) q++ }
        m[y * 32 + x] = q > 17 ? 1 : 0
      }
      // ลายพื้นหยาบทำให้มีจุดหลง: เสียงข้างมากรอบตัว แล้วกลับสีก้อนเล็กที่ไม่ติดผืนหลัก
      for (let k = 0; k < 3; k++) {
        const old = m.slice()
        for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
          let n = 0, c = 0
          for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const [u, v] = [x + i, y + j]; if (u >= 0 && v >= 0 && u < 32 && v < 32) { n++; c += old[v * 32 + u] } }
          m[y * 32 + x] = c * 2 > n ? 1 : c * 2 < n ? 0 : old[y * 32 + x]
        }
      }
      const seen = new Uint8Array(1024)
      const comps = []
      for (let i = 0; i < 1024; i++) if (!seen[i]) {
        const q = [i]; seen[i] = 1
        for (let k = 0; k < q.length; k++) { const u = q[k] % 32; for (const j of [u ? q[k] - 1 : -1, u < 31 ? q[k] + 1 : -1, q[k] - 32, q[k] + 32]) if (j >= 0 && j < 1024 && !seen[j] && m[j] === m[i]) { seen[j] = 1; q.push(j) } }
        comps.push(q)
      }
      for (const v of [0, 1]) { const own = comps.filter((q) => m[q[0]] === v).sort((p, q) => q.length - p.length).slice(1); for (const q of own) for (const i of q) m[i] = 2 + (1 - v) }
      for (let i = 0; i < 1024; i++) if (m[i] > 1) m[i] -= 2
      // แผ่นบางแผ่นสลับพื้นแรกกับพื้นที่สอง: หาช่องจากมุมจริงของรูป
      const slot = SLOTS.indexOf(m[2 * 32 + 2] | (m[2 * 32 + 29] << 1) | (m[29 * 32 + 29] << 2) | (m[29 * 32 + 2] << 3))
      if (slot < 0 || done.has(slot)) throw new Error(`${k} รูปที่ ${t} ช่อง ${slot}`)
      done.add(slot)
      for (let i = 0; i < 1024; i++) set(slot * 32 + (i % 32), 192 + n * 32 + (i >> 5), m[i] ? [255, 255, 255] : [0, 0, 0])
      for (let y = 1; y < 31; y++) for (let x = 1; x < 31; x++) {
        const i = y * 32 + x
        if (!m[i] || (m[i - 1] && m[i + 1] && m[i - 32] && m[i + 32])) continue
        // จุดเข้มสุดในบล็อก = สีเส้นขอบที่วาดไว้
        let best = null
        for (let v = 0; v < 6; v += 2) for (let u = 0; u < 6; u += 2) { const w = block(s, tx + x * 6 + u, ty + y * 6 + v, 2); if (!best || w[0] + w[1] + w[2] < best[0] + best[1] + best[2]) best = w }
        rim.push(best)
      }
    }
    rim.sort((p, q) => p[0] + p[1] + p[2] - q[0] - q[1] - q[2])
    const half = rim.slice(0, Math.ceil(rim.length / 6))
    return [0, 1, 2].map((i) => Math.round(half.reduce((v, w) => v + w[i], 0) / half.length))
  })
  g.putImageData(im, 0, 0)
  const ratio = mean('ground-farm-soil').map((v, i) => +(block(src['ground-farm-soil'], src['ground-farm-soil'].xs[0] + 4, src['ground-farm-soil'].ys[1] + 4, 180)[i] / v).toFixed(3))
  return { png: c.toDataURL('image/png'), rims, wet: ratio }
}, { images, GROUND, EDGES, SLOTS, TUNE })
const dir = new URL('../assets/', import.meta.url)
writeFileSync(new URL('tiles.png', dir), Buffer.from(out.png.split(',')[1], 'base64'))
writeFileSync(new URL('tiles.json', dir), JSON.stringify({ rims: out.rims, wet: out.wet }) + '\n')
console.log(JSON.stringify(out.rims), out.wet)
await browser.close()
