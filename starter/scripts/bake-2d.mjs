// แปลงภาพชุด 2d/ (ต้นฉบับใหญ่ 2–3 MB) เป็นของที่เกมใช้จริง: node scripts/bake-2d.mjs
//   src/data/pixelPalette.ts      พาเลตร่วม 64 สี (กลางวัน 48 + กลางคืน 16) จากภาพโซน A บ้าน แผนที่ และรูปหน้า
//   src/ui/pixel/faces/<id>/<สีหน้า>.png   รูปหน้า 128 px พื้นหลังโปร่ง
//   src/ui/pixel/map.png          แผนที่แบบแบน
// ใช้ canvas ของ Edge แทนไลบรารีภาพ จึงไม่ต้องติดตั้งอะไรเพิ่ม
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const starter = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(starter, '..', '2d')
const dataUrl = (p) => `data:image/png;base64,${readFileSync(join(src, p)).toString('base64')}`
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()

await page.evaluate(() => {
  window.load = async (url) => {
    const img = new Image()
    img.src = url
    await img.decode()
    return img
  }
  window.canvasOf = (w, h) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const x = c.getContext('2d', { willReadFrequently: true })
    x.imageSmoothingQuality = 'high'
    return [c, x]
  }
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  window.lab = (r, g, b) => {
    r = lin(r); g = lin(g); b = lin(b)
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
  }
  window.nearest = (list, p) => {
    let at = 0, best = 9
    for (let i = 0; i < list.length; i++) {
      const q = list[i], d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2
      if (d < best) { best = d; at = i }
    }
    return at
  }
})

// ---- พาเลต: k-means ใน Oklab (เริ่มจากจุดที่ไกลกันที่สุด ผลจึงเหมือนเดิมทุกครั้ง) ----
const palette = await page.evaluate(async (urls) => {
  const day = []
  for (const url of urls) {
    const img = await load(url)
    const [, x] = canvasOf(80, 60)
    x.imageSmoothingEnabled = false
    x.drawImage(img, 0, 0, 80, 60)
    const d = x.getImageData(0, 0, 80, 60).data
    for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 740) day.push([d[i], d[i + 1], d[i + 2]])
  }
  const cluster = (rgb, k) => {
    const pts = rgb.map((c) => lab(...c))
    const centers = [pts[0]]
    const dist = pts.map(() => 9)
    while (centers.length < k) {
      const c = centers.at(-1)
      let far = 0
      pts.forEach((p, i) => {
        dist[i] = Math.min(dist[i], (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2)
        if (dist[i] > dist[far]) far = i
      })
      centers.push(pts[far])
    }
    let sums
    for (let n = 0; n < 24; n++) {
      sums = centers.map(() => [0, 0, 0, 0, 0, 0, 0])
      pts.forEach((p, i) => {
        const s = sums[nearest(centers, p)]
        for (let j = 0; j < 3; j++) { s[j] += p[j]; s[j + 3] += rgb[i][j] }
        s[6]++
      })
      sums.forEach((s, i) => s[6] && (centers[i] = [s[0] / s[6], s[1] / s[6], s[2] / s[6]]))
    }
    return sums.filter((s) => s[6]).map((s) => [3, 4, 5].map((j) => Math.round(s[j] / s[6])))
  }
  const night = day.map(([r, g, b]) => [r * 0.36, g * 0.42, b * 0.62 + 8])
  const hex = (c) => c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
  return [...cluster(day, 47), [255, 250, 240], ...cluster(night, 16)].map(hex)
}, ['maps/E-zone-A.png', 'interiors/E-building-playerhouse-interior.png', 'maps/D-map-valley.png', 'portraits/A-sheet-player.png'].map(dataUrl))
writeFileSync(join(starter, 'src/data/pixelPalette.ts'), `// สร้างโดย scripts/bake-2d.mjs จากภาพใน 2d/ — ห้ามแก้มือ\nexport const PIXEL_PALETTE: readonly number[] = [\n${palette.map((c) => `  0x${c},`).join('\n')}\n]\n`)

const save = (path, url) => {
  const file = join(starter, 'src/ui/pixel', path)
  mkdirSync(dirname(file), { recursive: true })
  const bytes = Buffer.from(url.split(',')[1], 'base64')
  writeFileSync(file, bytes)
  console.log(path, `${Math.round(bytes.length / 1024)} KB`)
}
for (const id of ['player', 'ploy', 'ing', 'rin', 'june', 'maprang', 'bua'])
  (await page.evaluate(async (url) => {
    const img = await load(url)
    const [w, h] = [img.width, img.height]
    const [c, x] = canvasOf(w, h)
    x.drawImage(img, 0, 0)
    const im = x.getImageData(0, 0, w, h)
    const d = im.data
    // ลบพื้นขาวที่ต่อเนื่องจากขอบของแต่ละช่อง (สีขาวข้างในตัวละครไม่หาย)
    const seen = new Uint8Array(w * h)
    const queue = []
    const push = (i) => { if (!seen[i] && Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) > 232) { seen[i] = 1; queue.push(i) } }
    const [cw, ch] = [w / 3, h / 2]
    for (let i = 0; i < w; i++) for (const y of [0, ch - 1, ch, h - 1]) push(Math.floor(y) * w + i)
    for (let y = 0; y < h; y++) for (const i of [0, cw - 1, cw, 2 * cw - 1, 2 * cw, w - 1]) push(y * w + Math.floor(i))
    while (queue.length) {
      const i = queue.pop(), px = i % w
      if (px > 0) push(i - 1)
      if (px < w - 1) push(i + 1)
      if (i >= w) push(i - w)
      if (i < w * (h - 1)) push(i + w)
    }
    for (let i = 0; i < seen.length; i++) if (seen[i]) d[i * 4 + 3] = 0
    x.putImageData(im, 0, 0)
    const [o, y] = canvasOf(384, 256)
    y.drawImage(c, 0, 0, 384, 256)
    const out = y.getImageData(0, 0, 384, 256)
    for (let i = 0; i < out.data.length; i += 4) {
      out.data[i + 3] = out.data[i + 3] > 127 ? 255 : 0
      for (let j = 0; j < 3; j++) out.data[i + j] = out.data[i + 3] ? Math.round(out.data[i + j] / 12) * 12 : 0
    }
    y.putImageData(out, 0, 0)
    return [0, 1, 2, 3, 4, 5].map((i) => {
      const [f, z] = canvasOf(128, 128)
      z.drawImage(o, -(i % 3) * 128, -Math.floor(i / 3) * 128)
      return f.toDataURL('image/png')
    })
  }, dataUrl(`portraits/A-sheet-${id}.png`))).forEach((url, i) => save(`faces/${id}/${['normal', 'smile', 'shy', 'sad', 'angry', 'surprised'][i]}.png`, url))
save('map.png', await page.evaluate(async ([url, hex]) => {
  const img = await load(url)
  const [w, h] = [720, 540]
  const [c, x] = canvasOf(w, h)
  x.drawImage(img, 0, 0, w, h)
  const rgb = hex.slice(0, 48).map((v) => [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)))
  const labs = rgb.map((v) => lab(...v))
  const im = x.getImageData(0, 0, w, h)
  for (let i = 0; i < im.data.length; i += 4) {
    const v = rgb[nearest(labs, lab(im.data[i], im.data[i + 1], im.data[i + 2]))]
    im.data[i] = v[0]; im.data[i + 1] = v[1]; im.data[i + 2] = v[2]
  }
  x.putImageData(im, 0, 0)
  return c.toDataURL('image/png')
}, [dataUrl('maps/D-map-valley.png'), palette]))
await browser.close()
