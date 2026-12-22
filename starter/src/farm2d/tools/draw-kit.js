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
  return { rnd, setSeed: (n) => { seed = n }, canvas, mix, pixels, poly, curve, oval, box, clip, beam, up, trim, strip, WOOD, UP }
})()
