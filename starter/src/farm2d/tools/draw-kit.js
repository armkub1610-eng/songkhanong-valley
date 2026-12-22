// เครื่องมือวาดพิกเซลในหน้าเว็บ ใช้ร่วมกันโดย make-trees / make-room-art / make-outdoor: วาดเวกเตอร์ 8 เท่าแล้วลงพิกเซลจริงของเกม
window.K = (() => {
  const SS = 8, UP = 6
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
  const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('') }
  /** outline = เส้นขอบเข้มรอบรูป (ชิ้นที่ผ่าน cut.mjs ไม่ต้องใส่ ตัวตัดใส่ให้) */
  const pixels = (w, h, draw, { outline = false } = {}) => {
    const hi = canvas(w * SS, h * SS), g = hi.getContext('2d', { willReadFrequently: true })
    g.scale(SS, SS); g.lineJoin = g.lineCap = 'round'
    draw(g)
    const s = g.getImageData(0, 0, w * SS, h * SS).data
    const c = canvas(w, h), q = c.getContext('2d'), im = q.createImageData(w, h), d = im.data
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let [r, gr, b, a] = [0, 0, 0, 0]
      for (let v = 0; v < SS; v++) for (let u = 0; u < SS; u++) { const i = ((y * SS + v) * w * SS + x * SS + u) * 4, k = s[i + 3]; r += s[i] * k; gr += s[i + 1] * k; b += s[i + 2] * k; a += k }
      if (a < 255 * SS * SS * 0.5) continue
      const o = (y * w + x) * 4
      ;[r, gr, b].forEach((v, n) => { d[o + n] = Math.min(255, Math.round(v / a / 9) * 9) })
      d[o + 3] = 255
    }
    if (outline) {
      const edge = []
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (d[o + 3] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => { const [a, b] = [x + u, y + v]; return a < 0 || b < 0 || a >= w || b >= h || !d[(b * w + a) * 4 + 3] })) edge.push(o) }
      for (const o of edge) { const l = d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11; const k = l > 205 ? 0.62 : l > 70 ? 0.5 : 0.9; for (let n = 0; n < 3; n++) d[o + n] = d[o + n] * k }
    }
    q.putImageData(im, 0, 0)
    return c
  }
  const poly = (g, pts, fill, stroke, lw = 1) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill() } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke() } }
  const curve = (g, pts, color, lw) => { g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 2) g.lineTo(...pts[1]); for (let i = 1; i + 1 < pts.length; i += 2) g.quadraticCurveTo(...pts[i], ...pts[i + 1]); g.strokeStyle = color; g.lineWidth = lw; g.stroke() }
  const oval = (g, x, y, rx, ry, fill, stroke, lw = 1, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill() } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke() } }
  const box = (g, x, y, w, h, fill, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill() }
  const clip = (g, path, draw) => { g.save(); path(); g.clip(); draw(); g.restore() }
  const WOOD = ['#5a3018', '#96592b', '#c17f3e', '#e6b069']
  /** ไม้ท่อนเหลี่ยม: ด้านซ้าย/บนสว่าง มีเสี้ยน */
  const beam = (g, x, y, w, h, p = WOOD) => {
    box(g, x, y, w, h, p[0]); box(g, x + 0.7, y + 0.7, w - 1.4, h - 1.4, p[1])
    if (h > w) { box(g, x + 0.7, y + 0.7, (w - 1.4) * 0.6, h - 1.4, p[2]); box(g, x + 0.7, y + 0.7, (w - 1.4) * 0.22, h - 1.4, p[3]); for (let k = y + 4; k < y + h - 3; k += 6 + rnd() * 5) box(g, x + w * 0.45, k, 0.7, 2.6, p[1]) }
    else { box(g, x + 0.7, y + 0.7, w - 1.4, (h - 1.4) * 0.6, p[2]); box(g, x + 0.7, y + 0.7, w - 1.4, (h - 1.4) * 0.22, p[3]); for (let k = x + 4; k < x + w - 3; k += 6 + rnd() * 5) box(g, k, y + h * 0.45, 2.6, 0.7, p[1]) }
  }
  const up = (c) => { const o = canvas(c.width * UP, c.height * UP), g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.height); return o }
  /** ขนาดในเกมหลังตัดขอบโปร่ง */
  const trim = (c) => { const { width: w, height: h } = c, d = c.getContext('2d').getImageData(0, 0, w, h).data; let [x0, x1, y0, y1] = [w, 0, h, 0]; for (let i = 0; i < w * h; i++) if (d[i * 4 + 3]) { x0 = Math.min(x0, i % w); x1 = Math.max(x1, i % w); y0 = Math.min(y0, Math.floor(i / w)); y1 = Math.max(y1, Math.floor(i / w)) } return [x1 - x0 + 1, y1 - y0 + 1] }
  /** เรียงหลายช่องเป็นแผ่นเดียว */
  const strip = (cells, pad = 8) => { const w = cells.reduce((a, c) => a + c.width + pad, 0), h = Math.max(...cells.map((c) => c.height)), o = canvas(w, h), g = o.getContext('2d'); let x = pad / 2; for (const c of cells) { g.drawImage(c, x, h - c.height); x += c.width + pad } return o }
  const TAU = Math.PI * 2
  const leaf = (g, x, y, a, l, w, c) => oval(g, x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2, l / 2, w / 2, c, null, 1, a)
  /** ใบปลายแหลม มีเส้นกลางใบ */
  const blade = (g, x, y, a, l, w, c, vein) => { const [u, v] = [Math.cos(a), Math.sin(a)], P = (t, s) => [x + u * l * t - v * w * s, y + v * l * t + u * w * s]; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(...P(0.42, 0.85), ...P(1, 0)); g.quadraticCurveTo(...P(0.42, -0.85), x, y); g.fillStyle = c; g.fill(); if (vein) curve(g, [P(0.1, 0), P(0.8, 0)], vein, 0.6) }
  /** ดอกบาน 5 กลีบ p = [ขอบ กลาง สว่าง] */
  const bloom = (g, x, y, r, p, eye = '#f6cf4a') => { oval(g, x, y, r + 0.6, r + 0.6, p[0]); for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - 1.57; oval(g, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.5, p[k === 0 || k === 4 ? 2 : 1]) } oval(g, x, y, r * 0.3, r * 0.3, eye) }
  const PETAL = { pink: ['#8e3560', '#e5749f', '#fbb8cf'], white: ['#a58f78', '#f3e6d2', '#ffffff'], gold: ['#9a6312', '#f0b62c', '#ffe57e'], red: ['#7c1a22', '#d83a36', '#f78268'], lilac: ['#5b3f86', '#a07fd0', '#d7bff0'], blue: ['#2f4a80', '#6b93c9', '#cfe0f5'], orange: ['#93400f', '#ee7f2c', '#ffbf7a'] }
  const GREEN = ['#24491f', '#3f7a2c', '#6aa838', '#a2cf52'], FROST = ['#5f7480', '#8fa5ae', '#c3d2d8', '#f2f7fb'], SNOW = ['#8fa6c8', '#c9d8ec', '#f8fbff']
  const ROCK = [['#4f403c', '#7d675a', '#a58c74', '#ccb395'], ['#4a4450', '#75707a', '#a19a9e', '#d0c8c4'], ['#54463f', '#87705f', '#b19779', '#d8c09c']]
  /** หินมน: หน้าบนสว่าง ซ้ายกลาง ขวาเข้ม (x,y = กึ่งกลางฐาน) */
  const stone = (g, x, y, w, h, p = ROCK[0], moss = 0) => {
    const [L, T] = [x - w / 2, y - h], P = (u, v) => [L + w * u, T + h * v]
    const out = [P(0.02, 0.72), P(0.1, 0.36), P(0.3, 0.08), P(0.56, 0), P(0.8, 0.14), P(0.96, 0.46), P(1, 0.78), P(0.9, 0.98), P(0.12, 1)]
    poly(g, out, p[0])
    clip(g, () => { g.beginPath(); out.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath() }, () => {
      poly(g, [P(0.05, 0.74), P(0.12, 0.4), P(0.34, 0.5), P(0.4, 0.96), P(0.12, 0.96)], p[2]); poly(g, [P(0.34, 0.5), P(0.7, 0.42), P(0.76, 0.96), P(0.4, 0.96)], p[1]); poly(g, [P(0.7, 0.42), P(0.94, 0.46), P(0.97, 0.78), P(0.88, 0.94), P(0.76, 0.96)], mix(p[0], p[1], 0.5))
      poly(g, [P(0.12, 0.4), P(0.31, 0.11), P(0.56, 0.04), P(0.78, 0.17), P(0.94, 0.46), P(0.7, 0.42), P(0.34, 0.5)], p[3]); poly(g, [P(0.2, 0.34), P(0.34, 0.14), P(0.54, 0.08), P(0.6, 0.24)], mix(p[3], '#fff4dc', 0.5))
      for (let k = 0; k < w * h * 0.018; k++) oval(g, L + w * rnd(), T + h * (0.3 + rnd() * 0.66), 0.8 + rnd(), 0.6, rnd() < 0.5 ? p[0] : p[3])
      for (let k = 0; k < moss * w; k++) oval(g, L + w * (0.1 + rnd() * 0.6), T + h * (0.1 + rnd() * rnd() * 0.7), 1.8, 1.2, GREEN[1 + Math.floor(rnd() * 3)])
    })
  }
  /** พุ่มโดม: ใบแหลมซ้อนเป็นชั้นจากบนลงล่าง ปลายใบชี้ออก pal 5 เฉด */
  const dome = (g, x, y, w, h, pal, { size = 9, rows = 6 } = {}) => {
    g.beginPath(); g.ellipse(x, y - h * 0.12, w / 2 - 3, h * 0.84, 0, Math.PI, 0); g.ellipse(x, y - h * 0.14, w / 2 - 3, h * 0.13, 0, 0, Math.PI); g.fillStyle = pal[0]; g.fill()
    const tuft = (cx, cy, dir, lit) => { // กระจุกใบ 5 ใบกางเป็นพัด ใบกลางสว่างสุด
      for (const [o, d] of [[-1.25, 0.9], [1.25, 0.9], [-0.62, 1], [0.62, 1], [0, 1.08]]) {
        const a = dir + o, n = Math.max(1, Math.min(4, Math.round(lit * 3.4 + 0.7 - Math.cos(a) * 0.7 - (d < 0.95 ? 0.5 : 0) + (rnd() - 0.5) * 0.5)))
        blade(g, cx, cy, a, size * d + 1, size * 0.62, pal[0]); blade(g, cx, cy - 0.4, a, size * d, size * 0.5, pal[n], pal[n - 1])
      }
    }
    for (let r = rows - 1; r >= 0; r--) { // ล่างขึ้นบน แถวบนทับแถวล่าง
      const v = r / (rows - 1), half = (w / 2 - size * 0.8) * Math.sqrt(1 - (1 - v) ** 2 * 0.86), n = Math.max(2, Math.round((half * 2) / (size * 0.95)))
      for (let k = 0; k < n; k++) {
        const u = ((k + 0.5 + (r % 2 ? 0.2 : -0.2)) / n - 0.5) * 2, cy = y - h + size * 0.95 + v * (h - size * 1.75) + u * u * h * 0.1 * (1 - v)
        tuft(x + u * half, Math.min(y - size * 0.6, cy), Math.PI / 2 - u * 1.15, 1 - v * 0.72 - u * 0.16)
      }
    }
    for (const u of [-0.8, -0.3, 0.25, 0.75]) tuft(x + u * w * 0.17, y - h + size * (1 + Math.abs(u) * 0.35), -Math.PI / 2 + u * 0.7, 0.9)
  }
  /** ไม้ซุงกลม ตั้งหรือนอน หัวไม้สีอ่อน */
  const LOG = ['#4a2612', '#8a4f24', '#bd7a38', '#e2a85c'], CUT = ['#8a5a24', '#e6bd78', '#ffe3a8']
  const log = (g, x, y, w, h, p = LOG) => {
    const v = h > w, r = Math.min(w, h) * 0.32
    box(g, x, y, w, h, p[0], r); box(g, x + 0.8, y + 0.8, w - 1.6, h - 1.6, p[1], r)
    if (v) { box(g, x + 0.8, y + 0.8, w * 0.52, h - 1.6, p[2], r); box(g, x + w * 0.18, y + 1.4, w * 0.18, h - 2.8, p[3], r * 0.5) } else { box(g, x + 0.8, y + 0.8, w - 1.6, h * 0.52, p[2], r); box(g, x + 1.4, y + h * 0.18, w - 2.8, h * 0.18, p[3], r * 0.5) }
    for (let k = 0; k < (w * h) / 46; k++) v ? box(g, x + w * (0.3 + rnd() * 0.5), y + 3 + rnd() * (h - 8), 0.7, 2 + rnd() * 3, p[1]) : box(g, x + 3 + rnd() * (w - 8), y + h * (0.35 + rnd() * 0.45), 2 + rnd() * 3, 0.7, p[1])
  }
  const cap = (g, x, y, w, h = w * 0.34) => { oval(g, x, y, w / 2 + 0.7, h + 0.8, CUT[0]); oval(g, x, y, w / 2 - 0.1, h, CUT[1]); oval(g, x - w * 0.06, y - h * 0.18, w * 0.32, h * 0.6, CUT[2]) }
  const pot = (g, x, y, w, h, c = ['#7c3517', '#c2652e', '#ec9a5c']) => { const a = w / 2; poly(g, [[x - a + 1, y - h + 2], [x + a - 1, y - h + 2], [x + a * 0.68, y], [x - a * 0.68, y]], c[0]); poly(g, [[x - a + 2, y - h + 2], [x + a - 2, y - h + 2], [x + a * 0.6, y - 0.9], [x - a * 0.6, y - 0.9]], c[1]); poly(g, [[x - a + 2.8, y - h + 2], [x - a * 0.35, y - h + 2], [x - a * 0.32, y - 0.9], [x - a * 0.52, y - 0.9]], c[2]); box(g, x - a, y - h, w, 3.6, c[0], 1); box(g, x - a + 0.8, y - h + 0.7, w - 1.6, 1.8, c[2], 0.7) }
  /** กอหญ้าโคนเสา */
  const grass = (g, x, y, n = 7, h = 7, p = GREEN) => { for (let k = 0; k < n; k++) { const u = (k / (n - 1) - 0.5) * 2; curve(g, [[x + u * n * 0.45, y], [x + u * n * 0.55, y - h * 0.6], [x + u * n * 0.95, y - h * (1 - Math.abs(u) * 0.5) * (0.8 + rnd() * 0.3)]], p[1 + (k % 3)], 1.4) } }
  return { rnd, setSeed: (n) => { seed = n }, canvas, mix, pixels, poly, curve, oval, box, clip, beam, up, trim, strip, WOOD, UP, TAU, leaf, blade, bloom, PETAL, GREEN, FROST, SNOW, ROCK, stone, dome, LOG, CUT, log, cap, pot, grass }
})()
