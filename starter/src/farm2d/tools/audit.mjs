// ตรวจตัวชนเทียบภาพทุกโซน: ความกว้างฐานภาพ (แถบล่างสุด) กับกรอบชน และของที่บังผู้เล่นมิดโดยไม่จาง
// ใช้: node src/farm2d/tools/audit.mjs [port] [แผ่นตรวจ.png] · ต้องเปิด vite ไว้ก่อน · แผ่นตรวจ = กรอบแดง (ตัวชน) ทับภาพทุกแบบ
import { chromium } from '@playwright/test'
const port = process.argv.find((a) => /^\d+$/.test(a)) ?? '5180', sheet = process.argv.find((a) => a.endsWith('.png'))
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()
await page.route('**/audit.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body>' }))
await page.goto(`http://127.0.0.1:${port}/audit.html`)
const rows = await page.evaluate(async () => {
  const [{ sceneOf }, { footOf }, { LOOK2D, SEASONAL }] = await Promise.all(['/src/farm2d/scenes/index.ts', '/src/farm2d/layout.ts', '/src/data/look2d.ts'].map((u) => import(u)))
  const PX = LOOK2D.px, frames = {}
  for (const a of ['atlas', 'atlas-town', 'atlas-hill', 'atlas-ranch', 'atlas-beach']) {
    const im = new Image(); im.src = `/src/farm2d/assets/${a}.webp`; await im.decode()
    const c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0)
    const j = await (await fetch(`/src/farm2d/assets/${a}.json`)).json()
    for (const [n, f] of Object.entries(j.frames)) if (!frames[n]) frames[n] = { ...f, g }
  }
  const alpha = (f) => (f.d ??= f.g.getImageData(f.x, f.y, f.w, f.h).data)
  const out = []
  for (const id of ['z01-farm', 'z02-riverside', 'z05-nipa-forest', 'z07-ranch', 'z08-mudflat', 'z03-plaza', 'z04-forest', 'z06-mountain']) for (const p of sceneOf(id).props) {
    if (p.flat || SEASONAL[p.sprite]?.[0] === null || p.sprite === 'house') continue
    const name = [p.sprite, `${p.sprite}@0`, `${p.sprite}@0.base`, `${p.sprite}.base`].find((n) => frames[n])
    if (!name) { out.push({ id, sprite: p.sprite, at: p.at, kind: 'ไม่มีภาพ' }); continue }
    const f = frames[name], d = alpha(f), b = footOf(p), [px, pz] = [p.at[0] * PX, p.at[1] * PX]
    const band = Math.min(8, Math.round(f.h * 0.25)); let [l, r] = [f.w, -1]
    for (let y = f.h - 1; y >= f.h - band; y--) for (let x = 0; x < f.w; x++) if (d[(y * f.w + x) * 4 + 3] > 127) { l = Math.min(l, x); r = Math.max(r, x) }
    const pic = [(l - f.ax) / PX, (r + 1 - f.ax) / PX], bottom = (f.h - 1 - f.ay) / PX
    const hit = b && [b.x0 - p.at[0], b.x1 - p.at[0]]
    // ยืนชิดหลังของ: ตัวผู้เล่น 20×44 px ถูกบังกี่ส่วน
    let cover = 0; const back = b ? b.z0 : p.at[1] - 0.05, fy = back * PX - (pz - f.ay), mid = f.ax + (b ? ((b.x0 + b.x1) / 2) * PX - px : 0)
    for (let y = fy - 44; y < fy; y++) for (let x = mid - 10; x < mid + 10; x++) { const [u, v] = [Math.round(x), Math.round(y)]; if (u >= 0 && v >= 0 && u < f.w && v < f.h && d[(v * f.w + u) * 4 + 3] > 127) cover++ }
    out.push({ id, sprite: p.sprite, at: p.at, pic: pic.map((v) => +v.toFixed(2)), hit: hit?.map((v) => +v.toFixed(2)), deep: b && +(b.z1 - b.z0).toFixed(2), front: b && +(b.z1 - p.at[1]).toFixed(2), bottom: +bottom.toFixed(2), h: f.h, cover: +(cover / 880).toFixed(2), fade: !!p.fade || f.h > LOOK2D.fade.tall })
  }
  return out
})
if (sheet) {
  await page.setViewportSize({ width: 1900, height: 900 })
  await page.evaluate(async (rows) => {
    document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#9fb878;font:11px sans-serif'
    const img = {}, done = new Set()
    for (const a of ['atlas', 'atlas-town', 'atlas-hill', 'atlas-ranch', 'atlas-beach']) { const im = new Image(); im.src = `/src/farm2d/assets/${a}.webp`; await im.decode(); img[a] = [im, (await (await fetch(`/src/farm2d/assets/${a}.json`)).json()).frames] }
    for (const r of rows.filter((r) => r.hit).sort((a, b) => a.h - b.h)) {
      const key = r.sprite + r.hit; if (done.has(key)) continue; done.add(key)
      const parts = [`${r.sprite}.base`, `${r.sprite}@0.base`, r.sprite, `${r.sprite}@0`, `${r.sprite}.top`, `${r.sprite}@0.top`].flatMap((n) => { const a = Object.values(img).find(([, f]) => f[n]); return a ? [[a[0], a[1][n]]] : [] })
      const L = Math.max(...parts.map(([, f]) => f.ax), -r.hit[0] * 32) + 4, R = Math.max(...parts.map(([, f]) => f.w - f.ax), r.hit[1] * 32) + 4, T = Math.max(...parts.map(([, f]) => f.ay)) + 4
      const c = Object.assign(document.createElement('canvas'), { width: L + R, height: T + 14 }), g = c.getContext('2d')
      for (const [im, f] of parts) g.drawImage(im, f.x, f.y, f.w, f.h, L - f.ax, T - f.ay, f.w, f.h)
      g.strokeStyle = '#f00'; g.lineWidth = 2; g.strokeRect(L + r.hit[0] * 32, T + (r.front - r.deep) * 32, (r.hit[1] - r.hit[0]) * 32, r.deep * 32)
      if (r.h > 110 || r.pic[1] - r.pic[0] > 7) c.style.zoom = 0.62
      const d = document.createElement('div'); d.style.cssText = 'display:inline-block;margin:3px;vertical-align:bottom'; d.append(c, document.createElement('br'), `${r.id.slice(1, 3)} ${r.sprite}`); document.body.append(d)
    }
  }, rows)
  await page.screenshot({ path: sheet, fullPage: true })
}
await browser.close()
const seen = new Map()
for (const r of rows) { const k = r.sprite + JSON.stringify(r.hit ?? null); if (!seen.has(k)) seen.set(k, { ...r, n: 0 }); seen.get(k).n++ }
const list = [...seen.values()]
const off = (r) => (r.hit ? Math.max(Math.abs(r.pic[0] - r.hit[0]), Math.abs(r.pic[1] - r.hit[1])) : r.pic ? r.pic[1] - r.pic[0] : 9)
console.log(`${rows.length} ชิ้น ${list.length} แบบ`)
for (const r of list.sort((a, b) => off(b) - off(a))) {
  const bad = off(r) > 0.2 || (r.cover > 0.8 && !r.fade)
  if (bad) console.log(`${r.id.slice(0, 3)} ${r.sprite} ×${r.n} (${r.at}) ภาพ ${r.pic} ชน ${r.hit ?? '-'} ลึก ${r.deep ?? '-'} สูง ${r.h} บัง ${r.cover}${r.fade ? ' จาง' : ''}`)
}
