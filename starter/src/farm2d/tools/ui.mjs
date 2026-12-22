// UI และไอคอนจาก ui/ ในโฟลเดอร์ภาพ → src/ui/pixel/v3/{frames,tools,icons}/*.png (อ่านโดย src/ui/artV3.ts และ paper.css)
// ใช้: node src/farm2d/tools/ui.mjs
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dataUrl, need } from './art-source.mjs'

/** แผ่นไอคอน: id เรียงซ้าย→ขวา บน→ล่าง (null = ไม่ใช้) */
const ICONS = {
  'ui/icons-crops': ['radish', 'morningglory', 'cucumber', 'cabbage', 'strawberry', 'chili', 'tomato', 'corn', 'watermelon', 'pumpkin', 'eggplant', 'lemongrass', 'carrot', 'yam', 'spinach', 'fodder', 'kumquat', 'marigold', 'zinnia', 'jasmine', 'sunflower', 'butterflypea', 'ixora'],
  'ui/icons-fish': ['barb', 'seabass', 'snakehead', 'koi', 'catfish', 'gourami', 'tilapia', 'carp', 'catla', 'climbingperch', 'mullet', 'needlefish', 'goby', 'eel', 'pangasius', 'trevally', 'pomfret', 'snapper', 'mackerel', 'archer', 'featherback', 'loach', 'ray', 'betta', 'moonfin', 'sunscale', 'reedking', 'fogcarp', 'pearlray', 'thunderbarb'].map((id) => `fish-${id}`),
  'ui/icons-forage': ['shoot', 'greenherb', 'mushroom', 'berries', 'redherb', 'nipafruit', 'honey', 'blueherb', 'shell'].map((id) => `forage-${id}`),
  'ui/icons-animals': ['egg', 'mayo', 'milk', 'cheese', 'wool', 'yarn', ...Array(18).fill(null)],
  'ui/icons-materials': ['scrap', 'copper', 'silver', 'gold', 'canalstar', 'flake', 'shimmer', 'wood', 'stone', 'chickenfeed', 'fertilizer', null, null, null, null, 'bouquet', null, 'gift', 'coin', 'letter', 'radio'],
}
const TOOLS = ['hoe', 'can', 'sickle', 'axe', 'hammer', 'rod', 'brush', 'milker', 'clipper', 'basket', 'seedbag', 'bag', 'map', 'gift', 'slot']
const WEATHER = ['sun', 'cloud', 'rain', 'storm', 'wind', 'snow']
const ANIMALS = { hen: 'chicken', chick: 'chick', cow: 'cow', calf: 'calf', dog: 'dog', horse: 'horse', foal: 'foal', sheep: 'sheep', lamb: 'lamb' }

const url = (n) => dataUrl(need(`${n}.png`))
const input = {
  sheets: Object.entries(ICONS).map(([f, ids]) => ({ f, ids, url: url(f) })),
  animals: Object.entries(ANIMALS).map(([id, f]) => ({ id, url: url(`props/animals-${f}`) })),
  tools: url('ui/tools'), clock: url('ui/clock'), dialogue: url('ui/dialogue'), energy: url('ui/energy'), TOOLS, WEATHER,
}
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()
await page.addScriptTag({ content: readFileSync(new URL('figures.js', import.meta.url), 'utf8') })
const out = await page.evaluate(async (q) => {
  const made = {}
  const SIZE = 48
  /** ย่อให้ด้านยาวเท่า size วางกลางช่องจัตุรัส */
  const square = (s, f, size) => {
    const im = F.shrink(s, f, (size - 2) / Math.max(f.x1 - f.x0 + 1, f.b - f.t + 1), [58, 34, 28])
    const c = F.canvas(size, size)
    c.getContext('2d').drawImage(im, (size - im.width) >> 1, (size - im.height) >> 1)
    return c.toDataURL('image/png')
  }
  const expect = (name, list, n) => { if (list.length !== n) throw new Error(`${name}: ได้ ${list.length} ต้องการ ${n} ${JSON.stringify(list.map((b) => [b.x0, b.t, b.x1 - b.x0, b.b - b.t]))}`); return list }
  for (const sh of q.sheets) {
    const s = F.clear(await F.read(sh.url), true, 0, 168)
    expect(sh.f, F.boxes(s, sh.f.endsWith('fish') || sh.f.endsWith('crops') ? 8 : 5, 30), sh.ids.length).forEach((f, i) => { if (sh.ids[i]) made[`icons/${sh.ids[i]}`] = square(s, f, SIZE) })
  }
  for (const a of q.animals) {
    const s = F.clear(await F.read(a.url), true, 0)
    made[`icons/${a.id}`] = square(s, expect(a.id, F.boxes(s, 14, 60), 4)[1], SIZE)
  }
  // ---- เครื่องมือ: ตัดเฉพาะรูปในกรอบ พื้นครีมโปร่ง · ช่องสุดท้าย = กรอบปุ่มเปล่า ----
  {
    const s = F.clear(await F.read(q.tools), true, 0)
    const p = s.d.data
    expect('tools', F.boxes(s, 5, 100), 15).forEach((f, n) => {
      if (n === 14) return void (made['frames/slot'] = F.shrink(s, f, 1 / 5).toDataURL('image/png'))
      const m = 32
      const b = { x0: f.x0 + m, x1: f.x1 - m, t: f.t + m, b: f.b - m }
      const cream = (i) => p[i * 4 + 3] && p[i * 4] > 226 && p[i * 4 + 1] > 190 && p[i * 4 + 2] > 128 && p[i * 4] - p[i * 4 + 2] < 112 && p[i * 4] - p[i * 4 + 2] > 14
      const stack = []
      for (let y = b.t; y <= b.b; y++) for (let x = b.x0; x <= b.x1; x++) if ((y === b.t || y === b.b || x === b.x0 || x === b.x1) && cream(y * s.W + x)) stack.push(y * s.W + x)
      // ช่องครีมที่ถูกล้อม (หูกระป๋อง คันเบ็ด): ก้อนครีมล้วนก็ลบด้วย
      const base = (() => { const i = ((b.t + 4) * s.W + b.x0 + 4) * 4; return [p[i], p[i + 1], p[i + 2]] })()
      for (let y = b.t; y <= b.b; y++) for (let x = b.x0; x <= b.x1; x++) { const i = y * s.W + x; if (Math.abs(p[i * 4] - base[0]) + Math.abs(p[i * 4 + 1] - base[1]) + Math.abs(p[i * 4 + 2] - base[2]) < 12) stack.push(i) }
      while (stack.length) {
        const i = stack.pop()
        if (!p[i * 4 + 3] || !cream(i)) continue
        p[i * 4 + 3] = 0
        const [x, y] = [i % s.W, Math.floor(i / s.W)]
        if (x > b.x0) stack.push(i - 1)
        if (x < b.x1) stack.push(i + 1)
        if (y > b.t) stack.push(i - s.W)
        if (y < b.b) stack.push(i + s.W)
      }
      // เศษกรอบที่ติดขอบ: ทิ้งก้อนที่เล็กกว่า 900 px
      const seen = new Uint8Array(s.W * s.H)
      for (let y = b.t; y <= b.b; y++) for (let x = b.x0; x <= b.x1; x++) {
        const st = y * s.W + x
        if (seen[st] || !p[st * 4 + 3]) continue
        const comp = [st]
        seen[st] = 1
        for (let k = 0; k < comp.length; k++) for (const j of [comp[k] - 1, comp[k] + 1, comp[k] - s.W, comp[k] + s.W]) { const [u, v] = [j % s.W, Math.floor(j / s.W)]; if (u >= b.x0 && u <= b.x1 && v >= b.t && v <= b.b && !seen[j] && p[j * 4 + 3]) { seen[j] = 1; comp.push(j) } }
        if (comp.length < 900) for (const j of comp) p[j * 4 + 3] = 0
      }
      let [x0, x1, t, bt] = [b.x1, b.x0, b.b, b.t]
      for (let y = b.t; y <= b.b; y++) for (let x = b.x0; x <= b.x1; x++) if (p[(y * s.W + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); t = Math.min(t, y); bt = Math.max(bt, y) }
      made[`tools/${q.TOOLS[n]}`] = square(s, { x0, x1, t, b: bt }, SIZE)
    })
  }
  // ---- นาฬิกา: กรอบแคปซูลเปล่า และอากาศ 6 แบบ ----
  {
    const s = F.clear(await F.read(q.clock), true, 0, 168)
    const all = F.boxes(s, 5, 60)
    const pill = all.find((f) => f.x1 - f.x0 > 600 && f.x1 - f.x0 < 800)
    made['frames/pill'] = F.shrink(s, pill, 1 / 3).toDataURL('image/png')
    expect('weather', all.slice(-6), 6).forEach((f, i) => { made[`icons/w-${q.WEATHER[i]}`] = square(s, f, 40) })
  }
  {
    const s = F.clear(await F.read(q.energy), true, 0)
    const last = expect('energy', F.boxes(s, 5, 60), 4)[3]
    // ต้นอ่อนหน้าหลอด: สีเขียว/น้ำตาลเข้มในส่วนซ้ายของกรอบ
    const h = last.b - last.t
    const b = { x0: last.x0 + Math.round(h * 0.32), x1: last.x0 + Math.round(h * 0.98), t: last.t + Math.round(h * 0.14), b: last.b - Math.round(h * 0.2) }
    const p = s.d.data
    for (let y = b.t; y <= b.b; y++) for (let x = b.x0; x <= b.x1; x++) { const i = (y * s.W + x) * 4; if (p[i] > 205 && p[i + 1] > 165 && p[i + 2] > 105) p[i + 3] = 0 }
    made['icons/sprout'] = square(s, b, 24)
  }
  // ---- กล่องบทพูด: กรอบ 9 ส่วนจากมุมขวา (ด้านซ้ายมีป้ายชื่อและช่อดอก) + ป้ายชื่อ + ช่อดอก ----
  {
    const s = F.clear(await F.read(q.dialogue))
    const f = F.boxes(s, 14, 200)[0]
    const whole = F.shrink(s, f, 1 / 3)
    const [W, H] = [whole.width, whole.height]
    const top = 18 // กรอบเริ่มใต้ยอดป้ายชื่อ
    const g0 = whole.getContext('2d').getImageData(0, 0, W, H).data
    const probe = Math.round(W * 0.7)
    let y0 = 0
    while (!g0[(y0 * W + probe) * 4 + 3]) y0++
    const c = F.canvas(48, 48)
    const g = c.getContext('2d')
    const k = 11
    const cut = (sx, sy, sw, sh, dx, dy, flip) => { g.save(); if (flip) { g.translate(dx + sw, dy); g.scale(-1, 1); g.drawImage(whole, sx, sy, sw, sh, 0, 0, sw, sh) } else g.drawImage(whole, sx, sy, sw, sh, dx, dy, sw, sh); g.restore() }
    const mid = Math.round((y0 + H) / 2)
    for (const flip of [false, true]) {
      const dx = flip ? 0 : 48 - k
      cut(W - k, y0, k, k, dx, 0, flip)
      cut(W - k, mid - 13, k, 26, dx, k, flip)
      cut(W - k, H - k, k, k, dx, 48 - k, flip)
    }
    cut(probe, y0, 26, k, k, 0)
    cut(probe, H - k, 26, k, k, 48 - k)
    cut(probe, mid - 13, 26, 26, k, k)
    made['frames/panel'] = c.toDataURL('image/png')
    const part = (x, y, w, h) => { const o = F.canvas(w, h); o.getContext('2d').drawImage(whole, x, y, w, h, 0, 0, w, h); return o.toDataURL('image/png') }
    made['frames/tab'] = part(Math.round(W * 0.088), 0, Math.round(W * 0.235), y0 + 6)
    made['frames/flower'] = part(0, H - 36, 50, 36)
    made.info = JSON.stringify({ W, H, y0, top })
  }
  return made
}, input)
console.log(out.info)
delete out.info
const dir = new URL('../../ui/pixel/v3/', import.meta.url)
for (const d of ['frames', 'tools', 'icons']) mkdirSync(new URL(`${d}/`, dir), { recursive: true })
for (const [n, u] of Object.entries(out)) writeFileSync(new URL(`${n}.png`, dir), Buffer.from(u.split(',')[1], 'base64'))
console.log(Object.keys(out).length, 'ไฟล์')
if (process.argv[2]) {
  await page.setViewportSize({ width: 1400, height: 760 })
  await page.setContent(`<body style="margin:0;background:#8fbf5a;font:10px sans-serif">${Object.entries(out).map(([n, u]) => `<div style="display:inline-block;margin:4px;text-align:center;vertical-align:top"><img src="${u}" style="image-rendering:pixelated;zoom:1.4"><br>${n.split('/')[1]}</div>`).join('')}</body>`)
  await page.screenshot({ path: process.argv[2] })
}
await browser.close()
