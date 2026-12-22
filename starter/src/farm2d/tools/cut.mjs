// ตัดชิ้นงานจากภาพอ้างอิงใน 2d/ ตาม cut-manifest.mjs → src/farm2d/assets/atlas.png + atlas.json (sprite atlas)
// ใช้: node src/farm2d/tools/cut.mjs [contact-sheet.png] [only=name,name]
// ไม่แก้ไฟล์ใน 2d/ — อ่านอย่างเดียว แล้วตัด ลบพื้นหลัง ย่อ และเติมเส้นขอบเข้ม 1 พิกเซลให้อ่านเป็นพิกเซลอาร์ตชัด
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { art, dataUrl, find, folders, need } from './art-source.mjs'
import { CUTS as BASE, SOURCES } from './cut-manifest.mjs'
import { leafTones } from './leaves.mjs'
import { CUTS_V3, EXTRA, MADE, RETIRED, SHEETS_V3, SLOT_HEIGHT, SLOTS_V3, SOURCES_V3, SWAP_DIRS, ZONE_OF } from './cut-v3.mjs'

/** ชิ้นจาก 2d/ วัดเทียบผู้เล่น 56 px; ผู้เล่น v3 สูง 64 px */
const GROW = 64 / 56
const outDir = new URL('../assets/', import.meta.url)
mkdirSync(outDir, { recursive: true })
const sheetPath = process.argv[2]
const only = process.argv[3]?.startsWith('only=') ? process.argv[3].slice(5).split(',') : undefined
/** zone=<atlas>: ตัดและเขียนเฉพาะ atlas นั้น (เร็วกว่าทั้งชุดมาก) */
const onlyZone = process.argv[3]?.startsWith('zone=') ? process.argv[3].slice(5) : undefined
const images = {}
for (const [k, p] of Object.entries({ ...SOURCES, ...SOURCES_V3 })) {
  const b = art(p)
  if (b) images[k] = dataUrl(b)
  else console.log('ไม่พบ', p)
}
// ลำดับความสำคัญ: ภาพเดี่ยวในโฟลเดอร์ภาพ (2d-v4 ก่อน 2d-v3) → ตัดจากฉาก v3 → ตัดจาก 2d/ (ของชั่วคราว)
const v3 = CUTS_V3.filter((c) => images[c.src])
const taken = new Set([...v3.map((c) => c.name), ...RETIRED])
const CUTS = [...v3.filter((c) => !RETIRED.includes(c.name)), ...BASE.filter((c) => !taken.has(c.name)).map((c) => ({ ...c, scale: c.scale * GROW, placeholder: true }))]
// อาคารโปร่งที่มีช่องทะลุจริง: ลบก้อนขาวเฉพาะในกรอบเหล่านี้ (สัดส่วนของภาพ x0 y0 x1 y1) — อาคารอื่นมีของสีขาวจริง เช่น ธง ผนัง สิงห์ วัว
const ALL = [[0, 0, 1, 1]]
const OPEN = {
  gatehut: [[0.7, 0, 1, 0.45]], coop: [[0, 0.7, 1, 1]],
  'b-hall': [[0.05, 0.4, 0.3, 0.9], [0.7, 0.4, 0.95, 0.9]], 'b-temple': [[0.4, 0.1, 0.6, 0.4]],
  'b-clinic': [[0, 0.35, 0.2, 0.7], [0.8, 0.35, 1, 0.7]], 'b-florist': [[0, 0.3, 0.2, 0.75], [0.85, 0.3, 1, 0.75]], 'b-kitchen': [[0, 0.3, 0.2, 0.75], [0.8, 0.3, 1, 0.75]],
  'b-market': [[0, 0.25, 0.3, 0.75], [0.3, 0.3, 0.4, 0.5], [0.62, 0.3, 1, 0.75]], 'b-ranch': [[0, 0.3, 0.2, 0.9], [0.85, 0.3, 1, 0.9]],
  'b-lotus': [[0.15, 0.3, 0.85, 0.72]], 'b-pavilion': [[0.1, 0.25, 0.9, 0.7]], 'b-hotspring': [[0, 0.35, 0.25, 0.75], [0.75, 0.35, 1, 0.75]],
  'b-arena': [[0.2, 0.2, 0.36, 0.55], [0.64, 0.2, 0.8, 0.55]], 'b-beach': [[0, 0.25, 0.3, 0.65], [0.7, 0.25, 1, 0.65]], 'b-boat': ALL, 'b-pier': ALL,
}
for (const [name, slot] of Object.entries(SLOTS_V3)) {
  const b = art(slot.file)
  if (!b) { console.log('ไม่พบ', slot.file); continue }
  images[name] = dataUrl(b)
  if (slot.stamp) images[slot.stamp.file] = dataUrl(need(slot.stamp.file))
  const cut = { name, src: name, whole: true, width: slot.width, holes: slot.holes, gaps: OPEN[name] && 220, gapIn: OPEN[name], bg: ['white', 'paper'], minIsland: slot.min ?? 400, inpaint: slot.inpaint, stamp: slot.stamp }
  const i = CUTS.findIndex((c) => c.name === name)
  if (i < 0) CUTS.push(cut)
  else CUTS[i] = cut
}
for (const [name, s] of Object.entries(SHEETS_V3)) {
  if (s.files) {
    s.files.forEach((file, i) => {
      images[file] = dataUrl(need(file))
      CUTS.push({ name: `${name}@${i}`, src: file, whole: true, cropX: s.cropX, width: s.width, splitAt: s.split, bg: ['white', 'paper'], paperFrom: 0.85, minIsland: 200, gaps: 14 })
    })
    continue
  }
  const b = art(s.file)
  if (!b) { console.log('ไม่พบ', s.file); continue }
  images[s.file] = dataUrl(b)
  s.cells.forEach((cell, i) => CUTS.push({ name: `${name}@${i}`, src: s.file, whole: true, cell, grid: s.grid, join: s.join, cropX: s.cropX, scale0: s.scale, fit: s.fit, width: s.width, splitAt: s.split, clean: s.clean, outline: s.outline, bg: s.clean ? [] : ['white', 'paper'], paperFrom: 0.72, minIsland: 120, gaps: s.clean ? undefined : s.split ? 14 : 40 }))
}
/** ภาพเดี่ยวของชิ้นนี้ ถ้าวางไว้ใน 2 โฟลเดอร์ย่อย ภาพชุดใหม่กว่าชนะ */
const swap = (name) => SWAP_DIRS.map((d) => find(`${d}/${name}.png`)).filter(Boolean).sort((a, b) => folderRank(a.path) - folderRank(b.path))[0]
const folderRank = (path) => folders.findIndex((f) => path.startsWith(f.dir + '/'))
for (const [i, c] of CUTS.entries()) {
  if (c.whole) continue
  const file = swap(c.name)
  if (!file) continue
  images[c.name] = dataUrl(file.data)
  CUTS[i] = { name: c.name, src: c.name, whole: true, height: SLOT_HEIGHT[c.name], like: c, bg: ['white'] }
  console.log('ใช้ภาพใหม่', file.path)
}
for (const name of MADE) {
  const file = swap(name)
  if (!file) { console.log('ไม่พบ', name); continue }
  images[name] = dataUrl(file.data)
  const cut = { name, src: name, whole: true, scale0: 1 / 6, bg: [], clean: true, outline: !/^(bike|busstop|waterfall)/.test(name) }
  const i = CUTS.findIndex((c) => c.name === name)
  if (i < 0) CUTS.push(cut)
  else CUTS[i] = cut
}
for (const [name, height] of Object.entries(EXTRA)) {
  const file = swap(name)
  if (!file) { console.log('ไม่พบ', name); continue }
  images[name] = dataUrl(file.data)
  CUTS.push({ name, src: name, whole: true, height, bg: ['white'] })
}

const browser = await chromium.launch({ channel: 'msedge' })
/** ตัดชิ้นงานชุดหนึ่งในหน้าของตัวเอง (หลายหน้าทำงานขนานกัน) */
const slice = async ({ cuts, images }) => {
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
    cyan: (r, g, b) => b > 150 && g > 140 && b - r > 60,
    white: (r, g, b) => r > 226 && g > 226 && b > 226,
    paper: (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b) < 34 && L(r, g, b) > 138,
    shadow: (r, g, b) => b >= r + 10 && g >= r + 6 && L(r, g, b) < 200 && L(r, g, b) > 60 && Math.abs(g - b) < 45 && r < 190,
    water: (r, g, b) => (b > r + 38 && g > r + 25) || (r > 185 && g > 222 && b > 222 && b >= r),
    stone: (r, g, b) => Math.abs(r - g) < 48 && Math.abs(g - b) < 30 && r >= g - 6 && L(r, g, b) > 55 && L(r, g, b) < 215,
    darkGreen: (r, g, b) => g > r * 1.12 && g >= b && L(r, g, b) < 90,
    navy: (r, g, b) => b > g && b > r && L(r, g, b) < 100,
    grass: (r, g, b) => g > r * 1.02 && g > b * 1.6 && L(r, g, b) > 95,
    sand: (r, g, b) => r > 205 && g > 150 && g < 218 && b > 80 && b < 175 && r - b > 60,
    teal: (r, g, b) => g > r + 14 && b > r + 8 && L(r, g, b) < 110,
    v3sand: (r, g, b) => r > 196 && g > 138 && r - g > 24 && b < 118,
    v3paving: (r, g, b) => r > 120 && r - g > 24 && r - g < 92 && g - b > -6 && g - b < 52 && b > 58,
    v3grass: (r, g, b) => g > b + 60 && r < 235 && g > 90 && Math.abs(r - g) < 45,
    v3water: (r, g, b) => (b > r + 24 && g > r + 20) || (r > 170 && g > 215 && b > 215),
    v3plaster: (r, g, b) => r > 195 && g > 165 && b > 130 && r - b < 80,
    v3soil: (r, g, b) => r > g + 18 && g >= b && r < 210 && L(r, g, b) < 150,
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
    if (cut.whole) {
      // ภาพเดี่ยว: ใช้ทั้งภาพ เท้าอยู่กลางล่าง สูงเท่าช่องเดิม
      let [cx0, cx1] = [cut.cropX ?? 0, S.w]
      let [cy0, cy1] = [0, S.h]
      if (cut.cell !== undefined) {
        // แผ่น 4 ช่อง: หาช่วงคอลัมน์ที่มีภาพ แล้วแบ่งตรงกลางช่องว่าง
        const [nx, ny] = cut.grid ?? [4, 1]
        const all = S.g.getImageData(0, 0, S.w, S.h).data
        const dark = (i) => all[i + 3] > 127 && (cut.clean || L(all[i], all[i + 1], all[i + 2]) < 150 || (cut.grid && Math.max(all[i], all[i + 1], all[i + 2]) - Math.min(all[i], all[i + 1], all[i + 2]) > 70))
        if (ny > 1) {
          const lines = []
          for (let y = 0; y < S.h; y++) { let k = 0; for (let x = cut.cropX ?? 0; x < S.w; x++) if (dark((y * S.w + x) * 4)) k++; if (k > 3) { const r = lines.at(-1); if (r && y - r[1] < (cut.join ?? 14)) r[1] = y; else lines.push([y, y]) } }
          const bands = lines.filter((r) => r[1] - r[0] > 40)
          if (bands.length !== ny) throw new Error(cut.src + ' แถว ' + JSON.stringify(bands))
          const j = Math.floor(cut.cell / nx)
          cy0 = j ? (bands[j - 1][1] + bands[j][0]) >> 1 : 0
          cy1 = j < ny - 1 ? (bands[j][1] + bands[j + 1][0]) >> 1 : S.h
        }
        const ink = new Uint16Array(S.w)
        for (let y = cy0; y < cy1; y++) for (let x = cut.cropX ?? 0; x < S.w; x++) { const i = (y * S.w + x) * 4; if (dark(i)) ink[x]++ }
        // ภาพแต่ละชุดเว้นช่องไม่เท่ากัน: ถ้าช่องติดกันเกินไป ลดระยะเชื่อมจนนับได้ครบ
        let big = []
        for (let join = cut.join ?? (ny > 1 ? 40 : 26); join >= 4 && big.length < nx; join -= 2) {
          const runs = []
          for (let x = 0; x < S.w; x++) if (ink[x] > 2) { const r = runs.at(-1); if (r && x - r[1] < join) r[1] = x; else runs.push([x, x]) }
          big = runs.filter((r) => r[1] - r[0] > 50)
        }
        if (big.length !== nx) throw new Error(cut.src + ' ช่อง ' + JSON.stringify(big))
        const i = cut.cell % nx
        if (cut.scale0) cut.scale0 = Math.min(cut.scale0, cut.fit ? cut.fit[1] / (big[cut.fit[0]][1] - big[cut.fit[0]][0]) : 1)
        cx0 = i ? (big[i - 1][1] + big[i][0]) >> 1 : cut.cropX ?? 0
        cx1 = i < nx - 1 ? (big[i][1] + big[i + 1][0]) >> 1 : S.w
      }
      cut.poly = [[cx0, cy0], [cx1, cy0], [cx1, cy1], [cx0, cy1]]
      const d = S.g.getImageData(0, 0, S.w, S.h).data
      let [l, r, t, b] = [S.w, 0, S.h, 0]
      const cols = new Uint16Array(S.w)
      const rows = new Uint16Array(S.h)
      for (let y = cy0; y < cy1; y++) for (let x = cx0; x < cx1; x++) {
        const i = (y * S.w + x) * 4
        if (d[i + 3] < 128 || (!cut.clean && L(d[i], d[i + 1], d[i + 2]) > 150)) continue
        cols[x]++; rows[y]++
      }
      for (let x = 0; x < S.w; x++) if (cols[x] > 5) { l = Math.min(l, x); r = Math.max(r, x) }
      for (let y = 0; y < S.h; y++) if (rows[y] > 5) { t = Math.min(t, y); b = Math.max(b, y) }
      const like = cut.like
      if (!like) { cut.scale = cut.scale0 ?? (cut.height ? cut.height / (b - t + 1) : cut.width / (r - l + 1)); cut.anchor = [(l + r) / 2, b]; cut.paperY = t + (b - t) * (cut.paperFrom ?? 0); if (cut.splitAt) cut.split = t + (b - t) * cut.splitAt } else {
      const old = Math.max(...like.poly.map((p) => p[1])) - Math.min(...like.poly.map((p) => p[1]))
      cut.scale = (cut.height ?? old * like.scale) / (b - t + 1)
      cut.anchor = [(l + r) / 2, b]
      if (like.split !== undefined) cut.split = t + ((like.split - Math.min(...like.poly.map((p) => p[1]))) / old) * (b - t)
      }
    }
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
    if (cut.stamp) {
      // แปะภาพเล็กจากไฟล์อื่น (พื้นขาวและเงาจางโปร่ง) ลงบนชิ้นงาน
      const { file, crop: [sx, sy, sw, sh], at, scale } = cut.stamp
      const f = src[file].g.getImageData(sx, sy, sw, sh).data
      for (let y = 0; y < sh * scale; y++) for (let x = 0; x < sw * scale; x++) {
        const s = (Math.floor(y / scale) * sw + Math.floor(x / scale)) * 4
        if (f[s + 3] < 128) continue
        const [r, g, b] = [f[s], f[s + 1], f[s + 2]]
        if (Math.max(r, g, b) - Math.min(r, g, b) < 44 && L(r, g, b) > 130) continue
        px.set([r, g, b], ((at[1] + y - y0) * W + at[0] + x - x0) * 4)
      }
    }
    if (cut.planks) {
      // ผนังไม้มืดด้านในอาคาร (แทนสัตว์ที่วาดติดมากับภาพ)
      const [bx0, by0, bx1, by1] = cut.planks
      for (let y = by0; y < by1; y++)
        for (let x = bx0; x < bx1; x++) {
          const u = (x - bx0) % 14
          const t = (y - by0) / (by1 - by0)
          const base = t > 0.82 ? [120, 78, 34] : u < 1 ? [30, 14, 12] : u < 3 ? [104, 60, 34] : [78, 43, 27]
          const k = t > 0.82 ? 0.75 + 0.35 * (((x * 7 + y * 13) % 11) / 11) : 0.55 + 0.4 * t
          const o = ((y - y0) * W + (x - x0)) * 4
          for (let c = 0; c < 3; c++) px[o + c] = base[c] * k
        }
    }
    let mask = new Uint8Array(W * H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) mask[y * W + x] = inPoly(cut.poly, x0 + x + 0.5, y0 + y + 0.5) && !(cut.erase ?? []).some((e) => inPoly(e, x0 + x + 0.5, y0 + y + 0.5)) ? 1 : 0
    // เก็บเฉพาะเนื้อไม้สว่าง (รั้ว) พร้อมเส้นขอบเข้มที่ติดกัน 1 พิกเซล
    if (cut.keep === 'wood') {
      const wood = new Uint8Array(W * H)
      for (let i = 0; i < W * H; i++) wood[i] = mask[i] && px[i * 4] > 150 && px[i * 4] - px[i * 4 + 2] > 85 && px[i * 4 + 1] < 215 && px[i * 4 + 1] > 85 ? 1 : 0
      for (let i = 0; i < W * H; i++) mask[i] = wood[i]
    }
    if (cut.whole) for (let i = 0; i < W * H; i++) if (px[i * 4 + 3] < 128) mask[i] = 0
    if (cut.keep === 'yellow') for (let i = 0; i < W * H; i++) if (!(px[i * 4] > 215 && px[i * 4 + 1] > 165 && px[i * 4 + 2] < 70 && px[i * 4] - px[i * 4 + 1] < 62)) mask[i] = 0
    if (cut.keep === 'blossom') {
      // ช่อดอกเหลือง + ปิดช่องว่างแคบระหว่างช่อ (ได้เงาใบเข้มจากภาพจริงมาด้วย) + ลำต้นตามเส้นรอบรูป
      const yel = new Uint8Array(W * H)
      for (let i = 0; i < W * H; i++) yel[i] = mask[i] && px[i * 4] > 200 && px[i * 4 + 1] > 130 && px[i * 4 + 2] < 110 ? 1 : 0
      for (let y = 262 - y0; y < H; y++) yel.fill(0, y * W, (y + 1) * W)
      const grow = (m, r, v) => {
        // ขยาย (v=1) หรือหด (v=0) แบบสี่เหลี่ยมสองรอบ
        const a = new Uint8Array(m)
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let hit = 0; for (let k = -r; k <= r && !hit; k++) { const q = x + k; if (q >= 0 && q < W && m[y * W + q] === v) hit = 1 } a[y * W + x] = hit ? v : 1 - v }
        const b = new Uint8Array(m)
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let hit = 0; for (let k = -r; k <= r && !hit; k++) { const q = y + k; if (q >= 0 && q < H && a[q * W + x] === v) hit = 1 } b[y * W + x] = hit ? v : 1 - v }
        return b
      }
      const closed = grow(grow(yel, cut.close, 1), cut.close, 0)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; mask[i] = mask[i] && (yel[i] || closed[i] || inPoly(cut.trunk, x0 + x + 0.5, y0 + y + 0.5)) ? 1 : 0 }
    }
    if (cut.crown) {
      // ต่อยอดพุ่ม: ซ้อนสำเนาพุ่มเดิมที่ย่อความกว้าง เลื่อนขึ้น วาดจากไกลมาใกล้
      const add = -Math.min(...cut.crown.map((c) => c.dy))
      const NH = H + add
      const npx = new Uint8ClampedArray(W * NH * 4)
      const nm = new Uint8Array(W * NH)
      const mid = cut.anchor[0] - x0
      const canopy = cut.split - y0
      const lay = (dx, dy, sx, shade, all) => {
        for (let y = 0; y < (all ? H : canopy); y++)
          for (let x = 0; x < W; x++) {
            const ux = Math.round((x - mid - dx) / sx + mid)
            if (ux < 0 || ux >= W || !mask[y * W + ux]) continue
            const s = y * W + ux
            if (!all && inPoly(cut.trunk, x0 + ux + 0.5, y0 + y + 0.5) && !(px[s * 4] > 200 && px[s * 4 + 1] > 130 && px[s * 4 + 2] < 110)) continue
            // ยอดมน: ตัดมุมบนของสำเนาบนสุดให้โค้ง
            const o = (y + add + dy) * W + x
            if (o < 0) continue
            npx[o * 4] = px[s * 4] * shade; npx[o * 4 + 1] = px[s * 4 + 1] * shade; npx[o * 4 + 2] = px[s * 4 + 2] * shade; npx[o * 4 + 3] = 255
            nm[o] = 1
          }
      }
      for (const c of [...cut.crown].reverse()) lay(c.dx, c.dy, c.sx, 1, false)
      lay(0, 0, 1, 1, true)
      // ลบมุมให้ทรงพุ่มเป็นโดมหยัก
      const half = W / 2
      for (let y = 0; y < add + 70; y++) for (let x = 0; x < W; x++) {
        const t = (y + 4) / (add + 70)
        const edge = half * Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)) * 1.02 + 9 * Math.sin(y * 0.21) + 7 * Math.sin(x * 0.17)
        if (Math.abs(x - half) > edge) nm[y * W + x] = 0
      }
      px = npx
      mask = nm
      H = NH
      cut.lift = add
    }
    // ไหลลบสีพื้นหลังจากขอบเข้ามา
    const preds = (cut.bg ?? []).map((n) => PRED[n])
    if (preds.length) {
      const isBg = (i) => preds.some((f) => (f !== PRED.paper || y0 + Math.floor(i / W) >= (cut.paperY ?? 0)) && f(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]))
      const queue = []
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = y * W + x
          if (!mask[i]) continue
          const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1 || !mask[i - 1] || !mask[i + 1] || !mask[i - W] || !mask[i + W]
          if (edge && isBg(i)) { mask[i] = 0; queue.push(i) }
        }
      for (const [sx, sy] of cut.seeds ?? []) {
        const i = (sy - y0) * W + sx - x0
        if (mask[i] && isBg(i)) { mask[i] = 0; queue.push(i) }
      }
      if (cut.holes) for (let i = 0; i < W * H; i++) if (mask[i] && isBg(i)) { mask[i] = 0; queue.push(i) }
      if (cut.gaps) {
        // ช่องขาวที่กิ่งไม้ล้อมไว้: ลบเฉพาะก้อนขาวล้วนที่ใหญ่พอ (ดอกสีขาวเล็ก ๆ ไม่โดน)
        const pure = (i) => px[i * 4] > 240 && px[i * 4 + 1] > 240 && px[i * 4 + 2] > 240
        const done = new Uint8Array(W * H)
        for (let s = 0; s < W * H; s++) {
          if (!mask[s] || done[s] || !pure(s)) continue
          const comp = [s]
          done[s] = 1
          for (let k = 0; k < comp.length; k++) for (const j of [comp[k] - 1, comp[k] + 1, comp[k] - W, comp[k] + W]) if (j >= 0 && j < W * H && mask[j] && !done[j] && pure(j)) { done[j] = 1; comp.push(j) }
          if (comp.length < cut.gaps) continue
          const cx = comp.reduce((a, i) => a + (i % W), 0) / comp.length / W
          const cy = comp.reduce((a, i) => a + Math.floor(i / W), 0) / comp.length / H
          if ((cut.gapIn ?? [[0, 0, 1, 1]]).some(([x0, y0, x1, y1]) => cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1)) for (const i of comp) { mask[i] = 0; queue.push(i) }
        }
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
      // ขอบเทาจาง (พื้นขาวผสมขอบภาพ) ของภาพเดี่ยว: ลอกออก 3 พิกเซลต้นฉบับ
      if (cut.whole) for (let k = 0; k < 3; k++) {
        const rim = []
        for (let i = W; i < W * H - W; i++) {
          if (!mask[i] || (mask[i - 1] && mask[i + 1] && mask[i - W] && mask[i + W])) continue
          const [r, g, b] = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]
          if (Math.max(r, g, b) - Math.min(r, g, b) < 40 && L(r, g, b) > 120) rim.push(i)
        }
        for (const i of rim) mask[i] = 0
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
    if (cut.lift) { ay += cut.lift; split += cut.lift }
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
  for (const sp of sprites) {
    const c = Object.assign(document.createElement('canvas'), { width: sp.w, height: sp.h })
    c.getContext('2d').putImageData(new ImageData(sp.data, sp.w, sp.h), 0, 0)
    sp.url = c.toDataURL('image/png')
    delete sp.data
  }
  return sprites
}
const zoneOf = (n) => Object.entries(ZONE_OF).find(([, list]) => list.some((x) => n === x || n.startsWith(x + '@') || n.startsWith(x + '.')))?.[0] ?? 'atlas'
const wanted = only ? CUTS.filter((c) => only.includes(c.name)) : onlyZone ? CUTS.filter((c) => zoneOf(c.name) === onlyZone) : CUTS
// ชิ้นจากภาพเดียวกันอยู่หน้าเดียวกัน จะได้ถอดรหัสภาพครั้งเดียว
const JOBS = 4
const groups = Array.from({ length: JOBS }, () => [])
;[...new Set(wanted.map((c) => c.src))].forEach((s, i) => groups[i % JOBS].push(...wanted.filter((c) => c.src === s)))
const parts = await Promise.all(groups.filter((g) => g.length).map(async (cuts) => {
  const p = await browser.newPage()
  const r = await p.evaluate(slice, { cuts, images: Object.fromEntries([...new Set(cuts.flatMap((c) => (c.stamp ? [c.src, c.stamp.file] : [c.src])))].map((k) => [k, images[k]])) })
  await p.close()
  return r
}))
const rank = new Map(wanted.map((c, i) => [c.name, i]))
const baseOf = (n) => (rank.has(n) ? n : n.replace(/\.(top|base)$/, ''))
const placeholders = wanted.filter((c) => c.placeholder).map((c) => c.name)
const page = await browser.newPage({ viewport: { width: 2048, height: 1200 } })
await page.setContent('<body style="margin:0"></body>')
const pack = (sprites) => page.evaluate(async ({ sprites, placeholders }) => {
  document.body.replaceChildren()
  for (const sp of sprites) { sp.img = new Image(); sp.img.src = sp.url; await sp.img.decode() }
  // จัดลง atlas แบบชั้นวาง
  const AW = 2048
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
  for (const sp of sprites) ag.drawImage(sp.img, sp.x, sp.y)
  // แผ่นตรวจ: ขยาย 2 เท่าบนพื้นหญ้า
  const sheet = document.createElement('canvas')
  sheet.width = AW
  sheet.height = AH
  sheet.id = 'sheet'
  const sg = sheet.getContext('2d')
  sg.imageSmoothingEnabled = false
  sg.fillStyle = '#fdca57'
  sg.fillRect(0, 0, sheet.width, sheet.height)
  sg.drawImage(atlas, 0, 0)
  sg.font = '11px sans-serif'
  for (const sp of sprites) {
    sg.fillStyle = '#000'
    sg.fillText(`${sp.name} ${sp.w}x${sp.h}`, sp.x + 2, sp.y + 11)
    sg.fillStyle = '#f0f'
    sg.fillRect(sp.x + sp.ax - 1, sp.y + sp.ay - 1, 3, 3)
  }
  document.body.append(sheet)
  return { png: atlas.toDataURL('image/webp', 1), size: [AW, AH], frames: Object.fromEntries(sprites.map((sp) => [sp.name, { x: sp.x, y: sp.y, w: sp.w, h: sp.h, ax: sp.ax, ay: sp.ay, ...(placeholders.some((c) => sp.name === c || sp.name.startsWith(c + '.')) ? { placeholder: true } : {}) }])) }
}, { sprites, placeholders })
const all = parts.flat().sort((a, b) => rank.get(baseOf(a.name)) - rank.get(baseOf(b.name)))
// ศาลาบนเนินวาดมาพร้อมต้นไม้ใบเหลืองกับใบแดง: เก็บภาพเดิมไว้ใช้ฤดูใบไม้ร่วง (@2) ฤดูอื่นใบเขียว หน้าหนาวใบเคลือบหิมะ (@3)
const hut = all.find((s) => s.name === 'b-pavilion')
if (hut) {
  const [green, snow] = await page.evaluate(leafTones, { url: hut.url, w: hut.w, h: hut.h })
  all.splice(all.indexOf(hut) + 1, 0, { ...hut, name: 'b-pavilion@2' }, { ...hut, name: 'b-pavilion@3', url: snow })
  hut.url = green
}
for (const zone of ['atlas', ...Object.keys(ZONE_OF)]) {
  const mine = all.filter((s) => zoneOf(s.name) === zone)
  if (!mine.length) continue
  const result = await pack(mine)
  const file = zone === 'atlas' ? 'atlas' : `atlas-${zone}`
  if (!only) {
    writeFileSync(new URL(`${file}.webp`, outDir), Buffer.from(result.png.split(',')[1], 'base64'))
    writeFileSync(new URL(`${file}.json`, outDir), JSON.stringify({ size: result.size, frames: result.frames }) + '\n')
  }
  console.log(`${file} ${result.size.join('x')} · ${mine.length} ชิ้น`)
  for (const [n, f] of Object.entries(result.frames)) console.log(' ', n, `${f.w}x${f.h}`)
  if (sheetPath && zone === 'atlas') await page.locator('#sheet').screenshot({ path: sheetPath })
}
await browser.close()
