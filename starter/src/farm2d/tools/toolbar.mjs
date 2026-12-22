// แถบเครื่องมือที่เจ้าของเกมอนุมัติ (00-ui-toolbar-ref-owner-approved.png) → src/ui/pixel/v4/*.png
//   hoe can axe sickle hammer = รูปเดียวของเครื่องมือทุกที่ในเกม (sickle hammer มาจากชุดกระเป๋า ลอกขอบครีมออก)
//   <เครื่องมือ>-2…5 = รูปเดิม + เพชรมุมล่างขวาบอกระดับ: ทองแดง เงิน ทอง ดาวลำธาร
//   bar = แถบเปล่า 5 ช่อง · on = กรอบเรืองของช่องที่เลือก · hoe can axe seeds = รูปในช่อง
// ใช้: node src/farm2d/tools/toolbar.mjs [preview.png]
// ภาพต้นแบบขยายไว้ 2 เท่า: ย่อครึ่งหนึ่งได้เม็ดพิกเซลจริง = 1 px ของ CSS ในเกม
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dataUrl, need } from './art-source.mjs'

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()
page.on('console', (m) => console.log(m.text()))
const own = (n) => dataUrl(readFileSync(new URL(`../../ui/pixel/v3/tools/${n}.png`, import.meta.url)))
const out = await page.evaluate(async ({ url, extra }) => {
  const img = new Image()
  img.src = url
  await img.decode()
  const [W, H] = [img.naturalWidth, img.naturalHeight]
  const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
  const c = make(W, H)
  const g = c.getContext('2d', { willReadFrequently: true })
  g.drawImage(img, 0, 0)
  const src = g.getImageData(0, 0, W, H)
  const p = src.data
  /** ช่อง: ขอบในซ้าย–ขวา (พิกัดภาพต้นแบบ) */
  const SLOTS = [[40, 122], [141, 226], [245, 329], [347, 433], [456, 528]]
  const [TOP, BOTTOM] = [28, 102]
  const cream = (i) => p[i] > 205 && p[i + 1] > 135 && p[i + 2] > 60 && p[i] - p[i + 2] > 30
  const icons = SLOTS.map(([x0, x1]) => {
    const [w, h] = [x1 - x0 + 1, BOTTOM - TOP + 1]
    const at = (x, y) => ((y + TOP) * W + x + x0) * 4
    // ก้อนที่ไม่ใช่พื้นครีมและใหญ่กว่าหมุดมุม = รูป
    const solid = new Uint8Array(w * h)
    const seen = new Uint8Array(w * h)
    const near = (k) => { const x = k % w; return [x ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w].filter((j) => j >= 0 && j < w * h) }
    for (let k = 0; k < w * h; k++) {
      if (seen[k] || cream(at(k % w, (k / w) | 0))) continue
      const comp = [k]
      seen[k] = 1
      for (let n = 0; n < comp.length; n++) for (const j of near(comp[n])) if (!seen[j] && !cream(at(j % w, (j / w) | 0))) { seen[j] = 1; comp.push(j) }
      if (comp.length > 300) for (const j of comp) solid[j] = 1
    }
    // ข้างในเส้นขอบที่ปิดล้อม (ถุงสีครีม) เป็นของรูปด้วย
    const outside = new Uint8Array(w * h)
    const q = []
    for (let k = 0; k < w * h; k++) { const x = k % w; const y = (k / w) | 0; if (!solid[k] && (!x || !y || x === w - 1 || y === h - 1)) { outside[k] = 1; q.push(k) } }
    while (q.length) for (const j of near(q.pop())) if (!outside[j] && !solid[j]) { outside[j] = 1; q.push(j) }
    const mask = (x, y) => x >= 0 && y >= 0 && x < w && y < h && !outside[y * w + x]
    // รูป 44×44 วางตำแหน่งเดิมเทียบกึ่งกลางช่อง
    const o = make(44, 44)
    const og = o.getContext('2d')
    const cx = Math.round((x0 + x1) / 4) * 2 - 44
    const cy = 64 - 44
    const d = og.createImageData(44, 44)
    for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) {
      let [n, r, gg, b] = [0, 0, 0, 0]
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const [sx, sy] = [cx + x * 2 + dx, cy + y * 2 + dy]
        if (!mask(sx - x0, sy - TOP)) continue
        const i = (sy * W + sx) * 4
        n++; r += p[i]; gg += p[i + 1]; b += p[i + 2]
      }
      if (n >= 2) d.data.set([r / n, gg / n, b / n, 255], (y * 44 + x) * 4)
    }
    og.putImageData(d, 0, 0)
    return { url: o.toDataURL('image/png'), x0, w, h, mask }
  })
  // เติมพื้นครีมแทนรูป: ไล่สีจากพื้นจริงซ้ายไปขวาของแถวเดียวกัน
  const blank = new ImageData(new Uint8ClampedArray(p), W, H)
  for (const { x0, w, h, mask } of icons)
    for (let y = 0; y < h; y++) {
      const fat = (x) => [-2, -1, 0, 1, 2].some((dx) => [-2, -1, 0, 1, 2].some((dy) => mask(x + dx, y + dy)))
      for (let x = 0; x < w; x++) {
        if (!fat(x)) continue
        let a = x
        let b = x
        while (a > 0 && fat(a)) a--
        while (b < w - 1 && fat(b)) b++
        const k = (x - a) / Math.max(1, b - a)
        for (let ch = 0; ch < 3; ch++) blank.data[((y + TOP) * W + x + x0) * 4 + ch] = p[((y + TOP) * W + a + x0) * 4 + ch] * (1 - k) + p[((y + TOP) * W + b + x0) * 4 + ch] * k
      }
    }
  g.putImageData(blank, 0, 0)
  const half = (sx, sy, w, h, keep = () => true) => {
    const o = make(w / 2, h / 2)
    const og = o.getContext('2d')
    og.imageSmoothingEnabled = true
    og.drawImage(c, sx, sy, w, h, 0, 0, w / 2, h / 2)
    const d = og.getImageData(0, 0, w / 2, h / 2)
    for (let y = 0; y < h / 2; y++) for (let x = 0; x < w / 2; x++) if (!keep(sx + x * 2 + 1, sy + y * 2 + 1)) d.data[(y * (w / 2) + x) * 4 + 3] = 0
    og.putImageData(d, 0, 0)
    return o.toDataURL('image/png')
  }
  // กรอบเรือง: ตัดเฉพาะวงจากช่องที่ 5 (มุมเฉียงและตรงกลางโปร่ง)
  const GLOW = [444, 20, 98, 90]
  const on = half(...GLOW, (x, y) => { const [dx, dy] = [Math.min(x - GLOW[0], GLOW[0] + GLOW[2] - x), Math.min(y - GLOW[1], GLOW[1] + GLOW[3] - y)]; return dx + dy > 10 && Math.min(dx, dy) < 16 })
  // ช่องที่ 5 แบบไม่ถูกเลือก = ช่องที่ 4
  g.drawImage(c, 338, 18, 106, 92, 440, 18, 106, 92)
  const RECTS = [[18, 7, 556, 121], [12, 17, 562, 111], [8, 19, 564, 106], [4, 19, 568, 38], [4, 89, 568, 106]]
  const bar = half(0, 4, 572, 120, (x, y) => RECTS.some(([a, b, cc, d]) => x > a && x < cc && y > b && y < d))
  const tools = { hoe: icons[0].url, can: icons[1].url, axe: icons[2].url }
  const load = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i }
  for (const [name, u] of Object.entries(extra)) {
    const img = await load(u)
    {
      const c = make(img.naturalWidth, img.naturalHeight)
      const ig = c.getContext('2d')
      ig.drawImage(img, 0, 0)
      const d = ig.getImageData(0, 0, c.width, c.height)
      // ลอกขอบครีมรอบไอคอนในกระเป๋า (มีไว้ให้เด่นบนเมนู ไม่ใช่ของตัวเครื่องมือ)
      const [W, H, p] = [c.width, c.height, d.data]
      const empty = (x, y) => x < 0 || y < 0 || x >= W || y >= H || p[(y * W + x) * 4 + 3] < 128
      const halo = []
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        if (p[i + 3] < 128 || p[i] < 150 || p[i + 2] < 85 || p[i] - p[i + 2] < 38) continue
        let edge = false
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (empty(x + dx, y + dy)) edge = true
        if (edge) halo.push(i)
      }
      for (const i of halo) p[i + 3] = 0
      // เส้นประรอบนอกหลุดออกจากตัวแล้ว: เก็บเฉพาะก้อนใหญ่สุด
      const group = new Int32Array(W * H).fill(-1)
      const sizes = []
      for (let s = 0; s < W * H; s++) {
        if (group[s] >= 0 || p[s * 4 + 3] < 128) continue
        const comp = [s]
        group[s] = sizes.length
        for (let n = 0; n < comp.length; n++) {
          const [x, y] = [comp[n] % W, (comp[n] / W) | 0]
          for (const [u, v] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (!empty(u, v) && group[v * W + u] < 0) { group[v * W + u] = sizes.length; comp.push(v * W + u) }
        }
        sizes.push(comp.length)
      }
      const main = sizes.indexOf(Math.max(...sizes))
      for (let s = 0; s < W * H; s++) if (group[s] !== main) p[s * 4 + 3] = 0
      ig.putImageData(d, 0, 0)
      const o = make(44, 44)
      // ติ่งเส้นประที่ยังเกาะอยู่: พิกเซลที่มีเพื่อนบ้านไม่เกินหนึ่ง
      for (let n = 0; n < 4; n++) {
        const thin = []
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!empty(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !empty(x + dx, y + dy)).length < 2) thin.push((y * W + x) * 4)
        for (const i of thin) p[i + 3] = 0
      }
      ig.putImageData(d, 0, 0)
      let [x0, y0, x1, y1] = [99, 99, 0, 0]
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!empty(x, y)) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)]
      // ย่อให้สูงเท่าจอบกับขวานในแถบ แล้วเดินเส้นขอบใหม่ 1 px
      const k = 36 / (y1 - y0)
      const [w, h] = [Math.round((x1 - x0) * k), 36]
      const at = [(44 - w) >> 1, 4]
      console.log(name, `พิกเซลใหม่ = (เดิม - ${x0},${y0}) × ${k.toFixed(3)} + ${at}`)
      const og = o.getContext('2d')
      og.imageSmoothingQuality = 'high'
      og.drawImage(c, x0, y0, x1 - x0, y1 - y0, ...at, w, h)
      const od = og.getImageData(0, 0, 44, 44)
      const q = od.data
      const solid = Uint8Array.from({ length: 44 * 44 }, (_, i) => (q[i * 4 + 3] > 127 ? 1 : 0))
      for (let i = 0; i < 44 * 44; i++) {
        const x = i % 44
        const rim = !solid[i] && ((x && solid[i - 1]) || (x < 43 && solid[i + 1]) || solid[i - 44] || solid[i + 44])
        if (solid[i]) q[i * 4 + 3] = 255
        else if (rim) q.set([42, 23, 16, 255], i * 4)
        else q[i * 4 + 3] = 0
      }
      og.putImageData(od, 0, 0)
      tools[name] = o.toDataURL('image/png')
    }
  }
  // เพชรบอกระดับ 9×9 พร้อมเส้นขอบเข้ม
  const levels = {}
  const GEM = { 2: ['#d9793f', '#f7b886'], 3: ['#c9d6e2', '#ffffff'], 4: ['#f2b51d', '#ffe98a'], 5: ['#4fc3ea', '#d8f6ff'] }
  for (const [name, u] of Object.entries(tools)) {
    const img = await load(u)
    for (const [lv, [base, shine]] of Object.entries(GEM)) {
      const o = make(44, 44)
      const og = o.getContext('2d')
      og.drawImage(img, 0, 0)
      for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
        const d = Math.abs(x) + Math.abs(y)
        if (d > 6) continue
        og.fillStyle = d > 4 ? '#3a1f14' : x + y < -1 ? shine : base
        og.fillRect(36 + x, 36 + y, 1, 1)
      }
      levels[`${name}-${lv}`] = o.toDataURL('image/png')
    }
  }
  return { bar, on, seeds: icons[3].url, ...tools, ...levels }
}, { url: dataUrl(need('00-ui-toolbar-ref-owner-approved.png')), extra: { sickle: own('sickle'), hammer: own('hammer') } })
const dir = new URL('../../ui/pixel/v4/', import.meta.url)
mkdirSync(dir, { recursive: true })
for (const [n, u] of Object.entries(out)) writeFileSync(new URL(`${n}.png`, dir), Buffer.from(u.split(',')[1], 'base64'))
console.log('แถบเครื่องมือ', Object.keys(out).length, 'ไฟล์')
if (process.argv[2]) {
  await page.setViewportSize({ width: 1180, height: 520 })
  await page.setContent(`<body style="margin:0;background:#8fbf5a">${Object.values(out).map((u) => `<img src="${u}" style="image-rendering:pixelated;zoom:4;margin:1px">`).join('')}</body>`)
  await page.screenshot({ path: process.argv[2] })
}
await browser.close()
