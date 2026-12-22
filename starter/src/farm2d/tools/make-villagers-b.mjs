// แต่งตัวชาวบ้านอีก 29 คนแบบเมืองฮันนี่ฮิลล์: ทาสีผมกับเสื้อผ้าทับภาพ 2d-v3 เดิม → src/farm2d/art-made/villagers/<id>-{sprite,portrait}.png
// ใช้: node src/farm2d/tools/make-villagers-b.mjs [แผ่นเทียบก่อนหลัง.png] [only=chan,nueng] แล้วรัน villagers.mjs ต่อ (คู่จีบ 6 คนอยู่ใน make-villagers.mjs)
// ทุกทิศและทุกอารมณ์ใช้กติกาเดียวกัน จึงเป็นคนเดิมเสมอ · ไม่แตะผิว ใบหน้า ขนาด หรือการจัดวาง
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dataUrl, need } from './art-source.mjs'

/** สีกลางของแต่ละเฉด เงากับแสงคิดจากความสว่างเดิมในภาพ */
const DYE = {
  chestnut: [150, 78, 40], auburn: [158, 58, 30], ginger: [222, 112, 40], copper: [186, 84, 36], blond: [226, 172, 84], sand: [190, 136, 82], ash: [150, 128, 108], raven: [62, 58, 86], silver: [186, 188, 200], white: [240, 236, 228],
  red: [196, 48, 44], brick: [172, 74, 50], wine: [128, 40, 62], rose: [222, 118, 138], pink: [240, 168, 180], orange: [228, 122, 40], mustard: [220, 164, 48], butter: [246, 218, 140], cream: [242, 226, 194], tan: [198, 154, 104], brown: [130, 82, 50], cocoa: [92, 58, 42],
  forest: [58, 104, 62], leaf: [112, 156, 66], sage: [142, 170, 122], teal: [44, 136, 140], sky: [122, 176, 218], royal: [58, 98, 180], denim: [78, 106, 154], navy: [52, 64, 108], lilac: [172, 142, 208], plum: [116, 70, 124], slate: [104, 114, 134],
}
/** กติกา: [สีเดิม, สีใหม่, { s: ช่วงสูงในภาพยืน, p: ช่วงสูงในรูปหน้า, print, flat: ลบลายเดิม, head: ของบนหัว (ชิ้นใหญ่เท่านั้น), l: ช่วงความสว่าง, x: ช่วงกว้างต่อทิศ เว้นของที่ถือ }] ข้อแรกที่ตรงชนะ · ไม่ใส่ช่วง = ใต้คางลงมา · hair ใช้กับผมหนวดเครา */
const CAST = {
  chan: { name: 'พี่ลอร่า', hair: 'chestnut', wear: [['ribbon', 'red', { head: true, l: [112, 255], min: 70 }], ['yellow', 'sky', { print: 'gingham' }], ['pine', 'brick']] },
  nueng: { name: 'เบน', hair: 'chestnut', wear: [['orange', 'royal', { print: 'stripe' }], ['blue', 'tan']] },
  boon: { name: 'แบรม', wear: [['red', 'denim', { s: [0.3, 0.55], p: [0.8, 1.1], print: 'plaid' }]] },
  it: { name: 'ทอมมี่', hair: 'copper', wear: [['ochre', 'denim', { s: [0.34, 0.84] }], ['grey', 'red', { s: [0.36, 0.62], p: [0.74, 1], print: 'plaid' }]] },
  pen: { name: 'มาร์ธา', hair: 'auburn', wear: [['olive', 'red', { head: true }], ['red', 'sage', { s: [0.38, 0.955] }], ['dark', 'brown', { s: [0.6, 0.88] }]] },
  natee: { name: 'ไมลส์', hair: 'sand', neck: [0.36, 0.72], wear: [['orange', 'red', { s: [0.3, 0.62] }], ['blue', 'teal']] },
  busaba: { name: 'ฟลอร่า', hair: 'ginger', wear: [['red', 'pink', { head: true, l: [96, 255] }], ['wine', 'forest', { l: [0, 150] }], ['green', 'cream', { s: [0.34, 0.6] }]] },
  nuan: { name: 'เกรซ', hair: 'raven', wear: [['purple', 'mustard'], ['blue', 'teal']] },
  phakin: { name: 'ลีโอ', hair: 'ginger', neck: [0.335, 0.74], wear: [['blue', 'forest', { s: [0.3, 0.9] }]] },
  dao: { name: 'สเตลล่า', hair: 'blond', neck: [0.62, 1], specs: true, wear: [['green', 'white']] },
  sombat: { name: 'ผู้ใหญ่แฮโรลด์', hair: 'silver', neck: [0.36, 0.7], stache: true, coat: true, wear: [['khaki', 'navy', { s: [0.34, 0.93] }]] },
  jet: { name: 'ไรอัน', hair: 'sand', neck: [0.33, 0.68], wear: [['blue', 'forest'], ['red', 'mustard'], ['orange', 'mustard']] },
  arunee: { name: 'นายกเฮเลน', wear: [['wine', 'royal', { s: [0.3, 0.65] }], ['dark', 'slate', { s: [0.55, 0.9], p: [2, 3] }]] },
  pan: { name: 'พอลลี่', hair: 'copper', wear: [['lime', 'red', { head: true }], ['orange', 'royal', { s: [0.3, 0.6] }]] },
  waew: { name: 'ครูเอเลนอร์', wear: [['purple', 'cream', { s: [0, 0.27], head: true, l: [60, 255] }], ['purple', 'rose', { s: [0.3, 0.6] }], ['any', 'brown', { s: [0.6, 0.93], p: [2, 3], flat: true, print: 'tartan' }]] },
  piak: { name: 'ทิมมี่', hair: 'ginger', neck: [0.4, 0.68], wear: [['red', 'brown', { flat: true }], ['blue', 'leaf', { s: [0.3, 0.62] }], ['blue', 'cocoa']] },
  lamiet: { name: 'ป้ามาเบล', hair: 'ash', neck: [0.4, 0.8], wear: [['red', 'sky', { head: true, l: [60, 255] }], ['lime', 'pink'], ['wine', 'denim']] },
  niam: { name: 'ยายโรส', wear: [['lime', 'lilac', { s: [0.3, 0.7] }], ['any', 'plum', { s: [0.665, 0.92], p: [2, 3], flat: true, print: 'tartan' }]] },
  saeng: { name: 'เฟลิกซ์', wear: [['lime', 'mustard', { s: [0.8, 0.955] }], ['blue', 'red', { s: [0.3, 0.6] }]] },
  chit: { name: 'แจ็ค', hair: 'blond', neck: [0.4, 0.7], wear: [['ribbon', 'red', { head: true, l: [66, 255] }], ['orange', 'red'], ['blue', 'tan']] },
  taphan: { name: 'ตาเฟร็ด', wear: [['red', 'royal']] },
  phanadet: { name: 'ไบรอัน', hair: 'copper', neck: [0.4, 0.7], wear: [['gold', 'leaf', { head: true, l: [80, 255] }], ['lime', 'red', { print: 'plaid' }], ['red', 'brown', { s: [0.75, 1] }]] },
  tong: { name: 'ช่างกัส', hair: 'ginger', neck: [0.4, 0.82], wear: [['red', 'royal', { head: true, l: [40, 255] }], ['lime', 'red']] },
  ladda: { name: 'ไอวี่', hair: 'auburn', wear: [['honey', 'forest', { s: [0.36, 0.665], p: [0.74, 1.1], l: [84, 255], x: [[0.3, 1], [0.42, 1], [0, 0.74], [0, 0.58]] }], ['lime', 'brown', { s: [0.55, 0.93], p: [2, 3] }]], hat: true },
  yaibua: { name: 'ยายเฮเซล', wear: [['any', 'sage', { s: [0.63, 0.91], p: [2, 3], flat: true, print: 'tartan' }]] },
  hin: { name: 'ร็อค', wear: [['blue', 'brick']] },
  kheng: { name: 'ลุงวอลเตอร์', wear: [['red', 'mustard', { p: [0.74, 1.1], flat: true, print: 'plaid' }], ['blue', 'sage', { s: [0, 0.66] }], ['blue', 'brown']] },
  sampao: { name: 'กัปตันแซม', wear: [['red', 'teal', { s: [0.3, 0.63] }], ['wine', 'teal', { s: [0.3, 0.6] }]] },
  khram: { name: 'บลู', wear: [['teal', 'royal']] },
}
const args = process.argv.slice(2)
const only = args.find((a) => a.startsWith('only='))?.slice(5).split(',')
const sheet = args.find((a) => a.endsWith('.png'))
const src = (id, k) => dataUrl(need(`2d-v3/villagers/${id}-${k}.png`))
const jobs = Object.keys(CAST).filter((k) => !only || only.includes(k)).map((id) => ({ id, ...CAST[id], sprite: src(id, 'sprite'), portrait: src(id, 'portrait') }))

const paint = async ({ job: j, DYE }) => {
  const read = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return { c, g, W: c.width, H: c.height, im: g.getImageData(0, 0, c.width, c.height) } }
  const luma = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b
  const hue = (r, g, b) => { const m = Math.max(r, g, b), d = m - Math.min(r, g, b); if (!d) return 0; const h = m === r ? ((g - b) / d) % 6 : m === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360 }
  const IS = {
    red: (h, s) => (h > 340 || h < 13) && s > 0.5,
    wine: (h, s) => (h > 300 || h < 8) && s > 0.2,
    orange: (h, s, l) => h > 13 && h < 42 && s > 0.79 && l > 60,
    ochre: (h, s, l) => h > 23 && h < 44 && s > 0.6 && l > 40,
    gold: (h, s, l) => h > 24 && h < 64 && s > 0.28 && l > 60,
    ribbon: (h, s) => h > 13 && h < 46 && s > 0.6,
    lime: (h, s) => h >= 43 && h < 175 && s > 0.2,
    honey: (h, s) => h > 13 && h < 64 && s > 0.34,
    any: () => true,
    olive: (h, s) => h >= 43 && h < 110 && s > 0.22,
    pine: (h, s) => h >= 135 && h < 190 && s > 0.2,
    dark: (h, s, l) => l < 110 && (s < 0.45 || (h > 190 && h < 340)),
    khaki: (h, s, l) => h > 18 && h < 48 && s > 0.2 && l > 40,
    yellow: (h, s, l) => h >= 40 && h < 66 && s > 0.3 && l > 40,
    green: (h, s) => h >= 58 && h < 185 && s > 0.12,
    teal: (h, s) => h >= 150 && h < 215 && s > 0.25,
    blue: (h, s) => h >= 195 && h < 285 && s > 0.12,
    purple: (h, s) => h >= 255 && h < 345 && s > 0.14,
    cool: (h, s) => h >= 190 && h < 345,
    grey: (h, s, l) => s < 0.3 && l > 24 && l < 150,
  }
  const PRINT = {
    tartan: (t, x, y, u) => t - (Math.floor(y / u) % 5 === 0 ? 0.22 : 0) - (Math.floor(x / u) % 5 === 0 ? 0.22 : 0) + (Math.floor(y / u) % 5 === 2 ? 0.14 : 0),
    gingham: (t, x, y, u) => t * 0.75 + 0.3 - 0.2 * ((Math.floor(y / u) % 2) + (Math.floor(x / u) % 2)),
    plaid: (t, x, y, u) => t + 0.08 - 0.2 * ((Math.floor(y / u) % 4 < 2 ? 1 : 0) + (Math.floor(x / u) % 4 < 2 ? 1 : 0)),
    stripe: (t, x, y, u) => (Math.floor(y / u) % 4 < 2 ? t + 0.55 : t),
  }
  /** t 0 = เงา, 0.6 = สีผ้า, 1 = แสง */
  const tone = (c, t) => { t = Math.max(0, Math.min(1.15, t)); return c.map((v) => (t < 0.6 ? v * (0.4 + t) : v + (255 - v) * (t - 0.6) * 1.1)) }
  const parts = (W, H, hit) => { const id = new Int32Array(W * H).fill(-1), list = []; for (let s = 0; s < W * H; s++) if (id[s] < 0 && hit(s)) { const q = [s]; id[s] = list.length; for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W; for (const n of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (n >= 0 && n < W * H && id[n] < 0 && hit(n)) { id[n] = list.length; q.push(n) } } list.push(q) } return { id, list } }
  const box = (q, W) => { let [a, b, c, d] = [1e9, 1e9, 0, 0]; for (const i of q) { const x = i % W, y = Math.floor(i / W); a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y) } return [a, b, c, d] }
  const figures = ({ W, H, im: { data: p } }) => {
    const ink = (i) => luma(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) < 190
    const runs = []
    for (let x = 0; x < W; x++) { let n = 0; for (let y = 0; y < H; y++) if (ink(y * W + x)) n++; if (n > 2) { const r = runs.at(-1); if (r && x - r[1] < 7) r[1] = x; else runs.push([x, x]) } }
    return runs.filter((r) => r[1] - r[0] > 60).map(([x0, x1]) => { let [t, b] = [H, 0]; for (let y = 0; y < H; y++) { let n = 0; for (let x = x0; x <= x1; x++) if (ink(y * W + x)) n++; if (n > 3) { t = Math.min(t, y); b = y } } return [x0, x1, t, b] })
  }
  const one = async (kind) => {
    const k = kind === 'sprite' ? 0 : 1
    const s = await read(j[kind]), { W, H, im } = s, p = im.data.slice(), o = im.data
    const at = (i) => [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]]
    const figs = figures(s), figOf = (i) => figs.findIndex(([a, b, c, d]) => { const x = i % W, y = i / W; return x >= a - 3 && x <= b + 3 && y >= c - 3 && y <= d + 3 })
    const paper = parts(W, H, (i) => Math.min(...at(i)) > 236)
    const edge = new Set(paper.list.map((q, n) => [q, n]).filter(([q]) => { const [a, b, c, d] = box(q, W); return !a || !b || c === W - 1 || d === H - 1 }).map(([, n]) => n))
    // ผิว: พื้นที่ในเส้นขอบที่สีผิวเป็นส่วนใหญ่
    const skin = new Uint8Array(W * H)
    const cells = parts(W, H, (i) => { const [r, g, b] = at(i); return luma(r, g, b) > 96 && r > b + 22 && g / r < 0.86 && b / r > 0.3 && hue(r, g, b) > 9 && hue(r, g, b) < 46 })
    for (const q of cells.list) { let n = 0; for (const i of q) { const [r, g, b] = at(i); if (r > 150 && g / r > 0.54 && g / r < 0.8 && b / r > 0.36 && b / r < 0.7) n++ } const cloth = j.coat && (() => { const f = figOf(q[0]); if (f < 0 || (Math.floor(q[q.length >> 1] / W) - figs[f][2]) / (figs[f][3] - figs[f][2]) < (k ? 0.7 : 0.36)) return false; const ss = q.map((i) => { const [r, , b] = at(i); return 1 - b / r }).sort((a, b) => a - b); return ss[ss.length >> 1] < 0.5 })()
      if (q.length > 60 && n > q.length * 0.5 && !cloth) for (const i of q) skin[i] = 1 }
    const v = (i, f) => (Math.floor(i / W) - figs[f][2]) / (figs[f][3] - figs[f][2])
    // ตา คิ้ว ปาก แว่น: ก้อนที่ผิวหน้าล้อมไว้
    const keep = new Uint8Array(W * H)
    const faces = figs.map((f, n) => parts(W, H, (i) => skin[i] === 1 && figOf(i) === n && v(i, n) < (k ? 0.85 : 0.45)).list.sort((a, b) => b.length - a.length)[0]).map((q) => q && q.length > 500 && box(q, W)).map((q, n) => (!k && n === 2 ? undefined : q))
    faces.forEach((fb) => { if (!fb) return; for (const q of parts(W, H, (i) => !skin[i] && i % W > fb[0] && i % W < fb[2] && i / W > fb[1] && i / W < fb[3]).list) { const [a, b, c, d] = box(q, W); if (a > fb[0] + 1 && c < fb[2] - 1 && b > fb[1] + 1 && d < fb[3] - 1) for (const i of q) keep[i] = 1 } })
    const inFace = (i, fb) => i % W > fb[0] - 6 && i % W < fb[2] + 6
    /** เงาใต้คาง กรอบแว่น ปาก และหนวดที่ให้คงเดิม ไม่นับเป็นผม */
    const notHair = (i, fb, h, sat, l) => {
      if (j.specs && (h < 18 || h > 345) && sat > 0.55 && l > 44) return true
      if (!fb || !inFace(i, fb)) return false
      const y = i / W, mid = (fb[0] + fb[2]) / 2
      if (y > fb[3] - 12 && Math.abs((i % W) - mid) < (fb[2] - fb[0]) * 0.36 && h > 10 && h < 34 && l > 62) return true
      if ((h < 12 || h > 345) && sat > 0.55 && l > 56 && y > (fb[1] + fb[3]) / 2 - 24) return true
      return j.stache && y > (fb[1] + fb[3]) / 2
    }
    const plan = [...(j.hair ? [['HAIR', j.hair, {}]] : []), ...j.wear]
    const pick = new Int8Array(W * H).fill(-1), fig = new Int8Array(W * H).fill(-1)
    for (let i = 0; i < W * H; i++) {
      const f = figOf(i); if (f < 0) continue
      const [r, g, b] = at(i), l = luma(r, g, b)
      if (l < 20 || skin[i] || keep[i] || edge.has(paper.id[i])) continue
      const h = hue(r, g, b), m = Math.max(r, g, b), sat = m ? (m - Math.min(r, g, b)) / m : 0, y = v(i, f)
      fig[i] = f
      let hit = -1
      plan.forEach(([cls, , opt = {}], n) => { if (hit >= 0 || cls === 'HAIR') return; const [a, z] = (k ? opt.p : opt.s) ?? (opt.head ? [0, k ? 0.86 : 0.42] : k ? [0.6, 1.1] : [0.3, 0.955]); const fb = faces[f]; if (!opt.head && fb && i / W < fb[3] - (k && j.hat ? 46 : 6) && i % W > fb[0] - 4 && i % W < fb[2] + 4) return; if (opt.head && fb && inFace(i, fb) && i / W > (fb[1] + fb[3]) / 2) return; if (!k && opt.x && y > 0.5) { const w = (i % W - figs[f][0]) / (figs[f][1] - figs[f][0]); if (w < opt.x[f][0] || w > opt.x[f][1]) return } if (y >= a && y <= z && l >= (opt.l?.[0] ?? 0) && l <= (opt.l?.[1] ?? 255) && IS[cls](h, sat, l)) hit = n })
      if (hit < 0 && j.hair && y < (j.neck?.[k] ?? (k ? 0.97 : 0.42)) && (h < 46 || h > 310) && l < 205 && !(sat < 0.12 && l > 150) && !(sat > 0.74 && l > 125 && h > 32) && !notHair(i, faces[f], h, sat, l)) hit = 0
      pick[i] = hit
    }
    // ของบนหัวต้องเป็นชิ้นใหญ่ เศษที่ตรงสีในผมคืนให้ผม
    plan.forEach(([, , opt = {}], n) => { if (opt.head) for (const q of parts(W, H, (i) => pick[i] === n).list) if (q.length < (opt.min ?? 260)) for (const i of q) pick[i] = j.hair ? 0 : -1 })
    // เกลี่ยจุดเดี่ยว: ตามเสียงข้างมากของ 8 จุดรอบข้าง
    for (let pass = 0; pass < 2; pass++) { const old = pick.slice(); for (let i = W + 1; i < W * H - W - 1; i++) { if (fig[i] < 0) continue; const n = {}; for (const a of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) if (fig[i + a] >= 0) n[old[i + a]] = (n[old[i + a]] ?? 0) + 1; const [best, c] = Object.entries(n).sort((a, b) => b[1] - a[1])[0] ?? []; if (c >= 6 && +best !== old[i]) pick[i] = +best } }
    plan.forEach(([, dye, opt = {}], n) => {
      const ls = []; for (let i = 0; i < W * H; i++) if (pick[i] === n) ls.push(luma(...at(i)))
      if (!ls.length) return
      ls.sort((a, b) => a - b)
      const [lo, mid, hi] = [0.03, 0.5, 0.97].map((q) => ls[Math.floor(ls.length * q)])
      for (let i = 0; i < W * H; i++) {
        if (pick[i] !== n) continue
        const x = i % W, y = Math.floor(i / W); let l = luma(...at(i))
        if (opt.flat) { let [sum, c] = [0, 0]; for (let dy = -9; dy <= 9; dy += 3) for (let dx = -9; dx <= 9; dx += 3) { const q = i + dy * W + dx; if (pick[q] === n) { sum += luma(...at(q)); c++ } } if (l > 34) l = sum / c }
        let t = l < mid ? (0.55 * (l - lo)) / Math.max(24, mid - lo) : 0.55 + (0.4 * (l - mid)) / Math.max(34, hi - mid)
        const f = figs[fig[i]]
        if (opt.print && l > 34) t = PRINT[opt.print](t, x - f[0], y - f[2], k ? 9 : 8)
        const c = tone(DYE[dye], t), fade = Math.min(1, l / 34)
        for (let q = 0; q < 3; q++) o[i * 4 + q] = Math.min(255, c[q] * fade)
      }
    })
    if (j.hat) reshapeHat({ W, H, o, p, figs, k })
    s.g.putImageData(im, 0, 0)
    return s.c.toDataURL('image/png')
  }
  /** งอบทรงกรวย → หมวกฟางมียอด: ดัดทีละคอลัมน์จากขอบปีกขึ้นไป ลายสานเดิมทั้งหมด แล้วคาดแถบผ้า */
  const reshapeHat = ({ W, H, o, p, figs, k }) => {
    const px = (i) => [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]]
    for (const [x0, x1, t, b] of figs) {
      const lim = t + (b - t) * (k ? 0.62 : 0.34), top = [], rim = []
      for (let x = x0; x <= x1; x++) {
        let y = t - 2, gap = 0, first = -1, last = -1
        for (; y < lim; y++) {
          const [r, g, bl] = px(y * W + x), l = luma(r, g, bl), h = hue(r, g, bl)
          if (first < 0) { if (l < 150) first = y; continue }
          if (l > 112 && h > 26 && h < 62 && Math.min(r, g, bl) < 225) { last = y; gap = 0 } else if (last >= 0 ? ++gap > 7 : y - first > 14) break
        }
        top.push(first); rim.push(last < 0 ? -1 : last)
      }
      const n = top.length, wide = rim.map((v, x) => (v < 0 ? -1 : x)).filter((x) => x >= 0)
      const [a, z] = [wide[0], wide.at(-1)]
      const soft = rim.map((_, x) => { const w = rim.slice(Math.max(0, x - 6), x + 7).filter((v) => v >= 0).sort((c, d) => c - d); return w[w.length >> 1] ?? -1 })
      const apex = top.reduce((m, v, x) => (x >= a && x <= z && v >= 0 && v < top[m] ? x : m), Math.round((a + z) / 2))
      const L = soft[apex] - top[apex], CROWN = 0.5, BRIM = 0.36
      const u = (x) => (x < apex ? (apex - x) / (apex - a) : (x - apex) / (z - apex))
      const high = (x) => { const own = soft[x] - top[x]; return u(x) < CROWN ? Math.round(L * (0.9 - 0.16 * (u(x) / CROWN) ** 4)) : Math.min(own, Math.round(L * BRIM)) }
      const put = (x, y, c) => { const i = (y * W + x0 + x) * 4; for (let q = 0; q < 3; q++) o[i + q] = c[q] }
      for (let x = a; x <= z; x++) {
        const own = soft[x] - top[x], h = high(x)
        if (own < 6) continue
        for (let y = top[x] - 3; y < soft[x]; y++) put(x, y, [255, 255, 255])
        const side = u(x) < CROWN && (u(Math.max(a, x - 4)) >= CROWN || u(Math.min(z, x + 4)) >= CROWN)
        for (let d = 0; d <= h; d++) {
          let c = px((soft[x] - Math.round((d * (own - 5)) / Math.max(1, h - 4))) * W + x0 + x)
          if (d > h - 4 || (side && d > L * BRIM)) c = [58, 24, 14]
          else if (u(x) < CROWN && d > L * BRIM && d < L * (BRIM + 0.17)) c = d < L * BRIM + 3 ? [92, 26, 22] : tone(DYE.red, 0.3 + luma(...c) / 620)
          put(x, soft[x] - d, c)
        }
      }
    }
  }
  return { id: j.id, name: j.name, before: [j.sprite, j.portrait], after: [await one('sprite'), await one('portrait')] }
}

const browser = await chromium.launch({ channel: 'msedge' })
const done = []
const queue = [...jobs]
await Promise.all(Array.from({ length: 4 }, async () => { const page = await browser.newPage(); for (let j; (j = queue.shift()); ) done.push(await page.evaluate(paint, { job: j, DYE })); await page.close() }))
done.sort((a, b) => Object.keys(CAST).indexOf(a.id) - Object.keys(CAST).indexOf(b.id))
const dir = new URL('../art-made/villagers/', import.meta.url)
mkdirSync(dir, { recursive: true })
for (const d of done) ['sprite', 'portrait'].forEach((k, i) => writeFileSync(new URL(`${d.id}-${k}.png`, dir), Buffer.from(d.after[i].split(',')[1], 'base64')))
if (sheet) {
  const page = await browser.newPage({ viewport: { width: 1700, height: 900 } })
  const row = (u, h) => `<div style="height:${h}px;overflow:hidden;display:flex;align-items:center"><img src="${u}" style="width:840px"></div>`
  await page.setContent(`<body style="margin:0;background:#fff;font:bold 22px sans-serif;width:1700px">${done.map((d) => `<div style="padding:4px 10px;background:#6b3f22;color:#fff">${d.id} → ${d.name} · ซ้าย: ก่อน · ขวา: หลัง</div><div style="display:grid;grid-template-columns:850px 850px">${row(d.before[0], 290)}${row(d.after[0], 290)}${row(d.before[1], 170)}${row(d.after[1], 170)}</div>`).join('')}`)
  await page.waitForTimeout(500)
  await page.screenshot({ path: sheet, fullPage: true })
}
await browser.close()
