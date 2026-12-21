// ตัดชิ้นงานจากภาพอ้างอิงใน 2d/ ตาม cut-manifest.mjs → src/farm2d/assets/atlas.png + atlas.json (sprite atlas)
// ใช้: node src/farm2d/tools/cut.mjs [contact-sheet.png] [only=name,name]
// ไม่แก้ไฟล์ใน 2d/ — อ่านอย่างเดียว แล้วตัด ลบพื้นหลัง ย่อ และเติมเส้นขอบเข้ม 1 พิกเซลให้อ่านเป็นพิกเซลอาร์ตชัด
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { CUTS, SOURCES } from './cut-manifest.mjs'

const repo = new URL('../../../../', import.meta.url)
const outDir = new URL('../assets/', import.meta.url)
mkdirSync(outDir, { recursive: true })
const sheetPath = process.argv[2]
const only = process.argv[3]?.replace('only=', '').split(',')
const images = Object.fromEntries(Object.entries(SOURCES).map(([k, p]) => [k, 'data:image/png;base64,' + readFileSync(new URL(p, repo)).toString('base64')]))

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1500, height: 1200 } })
page.on('pageerror', (e) => console.log('pageerror', String(e)))
await page.setContent('<body style="margin:0;background:#9ecf47"></body>')

const result = await page.evaluate(async ({ cuts, images }) => {
  const load = (url) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = url })
  const src = {}
  for (const [k, url] of Object.entries(images)) {
    const img = await load(url)
    const c = document.createElement('canvas')
    c.width = img.naturalWidth
    c.height = img.naturalHeight
    const g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(img, 0, 0)
    src[k] = { w: c.width, h: c.height, g }
  }
  const L = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11
  const PRED = {
    white: (r, g, b) => r > 226 && g > 226 && b > 226,
    shadow: (r, g, b) => b >= r + 10 && g >= r + 6 && L(r, g, b) < 200 && L(r, g, b) > 60 && Math.abs(g - b) < 45 && r < 190,
    water: (r, g, b) => (b > r + 38 && g > r + 25) || (r > 185 && g > 222 && b > 222 && b >= r),
    stone: (r, g, b) => Math.abs(r - g) < 48 && Math.abs(g - b) < 30 && r >= g - 6 && L(r, g, b) > 55 && L(r, g, b) < 215,
    darkGreen: (r, g, b) => g > r * 1.12 && g >= b && L(r, g, b) < 90,
    navy: (r, g, b) => b > g && b > r && L(r, g, b) < 100,
    grass: (r, g, b) => g > r * 1.02 && g > b * 1.6 && L(r, g, b) > 95,
    sand: (r, g, b) => r > 205 && g > 150 && g < 218 && b > 80 && b < 175 && r - b > 60,
    plaster: (r, g, b) => r > 210 && g > 198 && b > 168 && r - b < 52,
    soil: (r, g, b) => r > g && g >= b && L(r, g, b) < 108 && r - b > 22 && r < 175,
  }
  const inPoly = (poly, x, y) => {
    let inside = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i]
      const [xj, yj] = poly[j]
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
    }
    return inside
  }
  const sprites = []
  for (const cut of cuts) {
    const S = src[cut.src]
    const xs = cut.poly.map((p) => p[0])
    const ys = cut.poly.map((p) => p[1])
    const x0 = Math.max(0, Math.floor(Math.min(...xs)))
    const y0 = Math.max(0, Math.floor(Math.min(...ys)))
    const x1 = Math.min(S.w, Math.ceil(Math.max(...xs)))
    const y1 = Math.min(S.h, Math.ceil(Math.max(...ys)))
    let W = x1 - x0
    let H = y1 - y0
    let px = S.g.getImageData(x0, y0, W, H).data
    // ถมลายพื้นทับสิ่งที่ไม่ต้องการ
    for (const { box, from } of cut.inpaint ?? []) {
      const fw = from[2] - from[0]
      const fh = from[3] - from[1]
      const f = S.g.getImageData(from[0], from[1], fw, fh).data
      const fold = (v, n) => { const k = v % (2 * n); return k < n ? k : 2 * n - 1 - k } // ปูแบบสะท้อน รอยต่อไม่ขาด
      for (let y = box[1]; y < box[3]; y++)
        for (let x = box[0]; x < box[2]; x++) {
          const s = (fold(y - box[1], fh) * fw + fold(x - box[0], fw)) * 4
          const o = ((y - y0) * W + (x - x0)) * 4
          px[o] = f[s]; px[o + 1] = f[s + 1]; px[o + 2] = f[s + 2]
        }
    }
    let mask = new Uint8Array(W * H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) mask[y * W + x] = inPoly(cut.poly, x0 + x + 0.5, y0 + y + 0.5) && !(cut.erase ?? []).some((e) => inPoly(e, x0 + x + 0.5, y0 + y + 0.5)) ? 1 : 0
    // ไหลลบสีพื้นหลังจากขอบเข้ามา
    const preds = (cut.bg ?? []).map((n) => PRED[n])
    if (preds.length) {
      const isBg = (i) => preds.some((f) => f(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]))
      const queue = []
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = y * W + x
          if (!mask[i]) continue
          const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1 || !mask[i - 1] || !mask[i + 1] || !mask[i - W] || !mask[i + W]
          if (edge && isBg(i)) { mask[i] = 0; queue.push(i) }
        }
      while (queue.length) {
        const i = queue.pop()
        const x = i % W
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
          if (j < 0 || j >= W * H || !mask[j] || !isBg(j)) continue
          mask[j] = 0
          queue.push(j)
        }
      }
      // เก็บกวาดเศษเล็ก ๆ ที่หลุดจากตัวชิ้นงาน
      const seen = new Uint8Array(W * H)
      for (let s = 0; s < W * H; s++) {
        if (!mask[s] || seen[s]) continue
        const comp = [s]
        seen[s] = 1
        for (let k = 0; k < comp.length; k++) {
          const i = comp[k]
          const x = i % W
          for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && mask[j] && !seen[j]) { seen[j] = 1; comp.push(j) }
        }
        if (comp.length < (cut.minIsland ?? 40)) for (const i of comp) mask[i] = 0
      }
    }
    let [ax, ay] = [cut.anchor[0] - x0, cut.anchor[1] - y0]
    let split = cut.split !== undefined ? cut.split - y0 : undefined
    if (cut.repeatRow) {
      const r = cut.repeatRow.y - y0
      const n = cut.repeatRow.n
      const npx = new Uint8ClampedArray(W * (H + n) * 4)
      const nmask = new Uint8Array(W * (H + n))
      for (let y = 0; y < H + n; y++) {
        const sy = y <= r ? y : y <= r + n ? r : y - n
        npx.set(px.subarray(sy * W * 4, (sy + 1) * W * 4), y * W * 4)
        nmask.set(mask.subarray(sy * W, (sy + 1) * W), y * W)
      }
      px = npx
      mask = nmask
      H += n
      if (ay > r) ay += n
    }
    // ย่อ/ขยายแบบเฉลี่ยกล่อง (ทึบเมื่อเกินครึ่ง) เว้นขอบ 1 พิกเซลไว้ใส่เส้นขอบ
    const s = cut.scale
    const w = Math.max(1, Math.round(W * s))
    const h = Math.max(1, Math.round(H * s))
    const tw = w + 2
    const th = h + 2
    const out = new Uint8ClampedArray(tw * th * 4)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const sx0 = Math.floor(x / s), sx1 = Math.max(sx0 + 1, Math.floor((x + 1) / s))
        const sy0 = Math.floor(y / s), sy1 = Math.max(sy0 + 1, Math.floor((y + 1) / s))
        let r = 0, g = 0, b = 0, n = 0, total = 0
        for (let sy = sy0; sy < sy1 && sy < H; sy++)
          for (let sx = sx0; sx < sx1 && sx < W; sx++) {
            total++
            const i = sy * W + sx
            if (!mask[i]) continue
            r += px[i * 4]; g += px[i * 4 + 1]; b += px[i * 4 + 2]; n++
          }
        if (!n || n * 2 < total) continue
        const o = ((y + 1) * tw + x + 1) * 4
        out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255
      }
    if (cut.outline !== false) {
      const solid = new Uint8Array(tw * th)
      for (let i = 0; i < tw * th; i++) solid[i] = out[i * 4 + 3] ? 1 : 0
      for (let y = 0; y < th; y++)
        for (let x = 0; x < tw; x++) {
          const i = y * tw + x
          if (solid[i]) continue
          const near = [x > 0 ? i - 1 : -1, x < tw - 1 ? i + 1 : -1, i - tw, i + tw].filter((j) => j >= 0 && j < tw * th && solid[j])
          if (!near.length) continue
          let r = 0, g = 0, b = 0
          for (const j of near) { r += out[j * 4]; g += out[j * 4 + 1]; b += out[j * 4 + 2] }
          const k = 0.38 / near.length
          out[i * 4] = r * k + 10; out[i * 4 + 1] = g * k + 6; out[i * 4 + 2] = b * k + 12; out[i * 4 + 3] = 255
        }
    }
    const fax = Math.round(ax * s) + 1
    const fay = Math.round(ay * s) + 1
    const push = (name, yy0, yy1) => {
      // ตัดขอบว่างออก
      let top = yy1, bottom = yy0, left = tw, right = 0
      for (let y = yy0; y < yy1; y++) for (let x = 0; x < tw; x++) if (out[(y * tw + x) * 4 + 3]) { top = Math.min(top, y); bottom = Math.max(bottom, y); left = Math.min(left, x); right = Math.max(right, x) }
      if (bottom < top) return
      const cw = right - left + 1
      const ch = bottom - top + 1
      const data = new Uint8ClampedArray(cw * ch * 4)
      for (let y = 0; y < ch; y++) data.set(out.subarray(((top + y) * tw + left) * 4, ((top + y) * tw + left + cw) * 4), y * cw * 4)
      sprites.push({ name, w: cw, h: ch, ax: fax - left, ay: fay - top, data })
    }
    if (split !== undefined) {
      const sy = Math.round(split * s) + 1
      push(`${cut.name}.top`, 0, sy)
      push(`${cut.name}.base`, sy, th)
    } else push(cut.name, 0, th)
  }
  // จัดลง atlas แบบชั้นวาง
  const AW = 1024
  const order = [...sprites].sort((a, b) => b.h - a.h)
  let x = 1, y = 1, rowH = 0
  for (const sp of order) {
    if (x + sp.w + 1 > AW) { x = 1; y += rowH + 1; rowH = 0 }
    sp.x = x
    sp.y = y
    x += sp.w + 1
    rowH = Math.max(rowH, sp.h)
  }
  const AH = y + rowH + 1
  const atlas = document.createElement('canvas')
  atlas.width = AW
  atlas.height = AH
  const ag = atlas.getContext('2d')
  for (const sp of sprites) ag.putImageData(new ImageData(sp.data, sp.w, sp.h), sp.x, sp.y)
  // แผ่นตรวจ: ขยาย 2 เท่าบนพื้นหญ้า
  const sheet = document.createElement('canvas')
  sheet.width = AW * 2
  sheet.height = AH * 2
  sheet.id = 'sheet'
  const sg = sheet.getContext('2d')
  sg.imageSmoothingEnabled = false
  sg.fillStyle = '#9ecf47'
  sg.fillRect(0, 0, sheet.width, sheet.height)
  sg.drawImage(atlas, 0, 0, AW * 2, AH * 2)
  sg.font = '11px sans-serif'
  for (const sp of sprites) {
    sg.fillStyle = '#000'
    sg.fillText(`${sp.name} ${sp.w}x${sp.h}`, sp.x * 2 + 2, sp.y * 2 + 11)
    sg.fillStyle = '#f0f'
    sg.fillRect((sp.x + sp.ax) * 2 - 2, (sp.y + sp.ay) * 2 - 2, 4, 4)
  }
  document.body.append(sheet)
  return { png: atlas.toDataURL('image/png'), size: [AW, AH], frames: Object.fromEntries(sprites.map((sp) => [sp.name, { x: sp.x, y: sp.y, w: sp.w, h: sp.h, ax: sp.ax, ay: sp.ay }])) }
}, { cuts: only ? CUTS.filter((c) => only.includes(c.name)) : CUTS, images })

if (!only) {
  writeFileSync(new URL('atlas.png', outDir), Buffer.from(result.png.split(',')[1], 'base64'))
  writeFileSync(new URL('atlas.json', outDir), JSON.stringify({ size: result.size, frames: result.frames }, null, 1) + '\n')
}
console.log(`atlas ${result.size.join('x')} · ${Object.keys(result.frames).length} ชิ้น`)
for (const [n, f] of Object.entries(result.frames)) console.log(' ', n, `${f.w}x${f.h}`)
if (sheetPath) await page.locator('#sheet').screenshot({ path: sheetPath })
await browser.close()
