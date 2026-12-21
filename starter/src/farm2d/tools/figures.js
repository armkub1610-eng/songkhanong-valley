// ฟังก์ชันในหน้าเว็บที่เครื่องมือตัดภาพใช้ร่วมกัน: อ่านภาพ หารูปบนพื้นขาว ลบพื้นขาว/เงาเทา ย่อเป็นพิกเซลเกม
window.F = {
  canvas: (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }),
  async read(url) {
    const img = new Image()
    img.src = url
    await img.decode()
    const c = F.canvas(img.naturalWidth, img.naturalHeight)
    const g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(img, 0, 0)
    return { c, g, d: g.getImageData(0, 0, c.width, c.height), W: c.width, H: c.height }
  },
  /** ลบพื้นหลังจากขอบภาพเข้ามา (เงาเทาอ่อนลบด้วยเมื่อ shadow) + ช่องขาวที่ถูกล้อมซึ่งใหญ่กว่า gaps */
  clear(s, shadow = true, gaps = 60, light = 104) {
    const { W, H } = s
    const p = s.d.data
    const N = W * H
    const white = (i) => p[i * 4] > 236 && p[i * 4 + 1] > 236 && p[i * 4 + 2] > 234
    const bg = (i) => {
      if (white(i)) return true
      if (!shadow) return false
      const [r, g, b] = [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]]
      return Math.max(r, g, b) - Math.min(r, g, b) < 44 && r * 0.3 + g * 0.59 + b * 0.11 > light && b >= g - 4
    }
    const seen = new Uint8Array(N)
    const q = []
    const flow = () => {
      while (q.length) {
        const i = q.pop()
        const x = i % W
        for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !seen[j] && bg(j)) { seen[j] = 1; q.push(j) }
      }
    }
    for (let i = 0; i < N; i++) if ((i < W || i >= N - W || i % W === 0 || i % W === W - 1) && white(i)) { seen[i] = 1; q.push(i) }
    flow()
    if (gaps) {
      const done = new Uint8Array(N)
      for (let k = 0; k < N; k++) {
        if (seen[k] || done[k] || !(p[k * 4] > 250 && p[k * 4 + 1] > 250 && p[k * 4 + 2] > 250)) continue
        const comp = [k]
        done[k] = 1
        for (let n = 0; n < comp.length; n++) for (const j of [comp[n] - 1, comp[n] + 1, comp[n] - W, comp[n] + W]) if (j >= 0 && j < N && !seen[j] && !done[j] && p[j * 4] > 250 && p[j * 4 + 1] > 250 && p[j * 4 + 2] > 250) { done[j] = 1; comp.push(j) }
        if (comp.length >= gaps) for (const j of comp) { seen[j] = 1; q.push(j) }
      }
      flow()
    }
    for (let i = 0; i < N; i++) if (seen[i]) p[i * 4 + 3] = 0
    return s
  },
  /** กล่องของแต่ละรูปเรียงซ้าย→ขวา บน→ล่าง; ใช้หลัง clear() */
  boxes(s, join = 14, min = 24) {
    const { W, H } = s
    const p = s.d.data
    const runs = (n, m, at) => {
      const out = []
      for (let a = 0; a < n; a++) {
        let k = 0
        for (let b = 0; b < m && k < 3; b++) if (p[at(a, b) * 4 + 3]) k++
        if (k < 3) continue
        const l = out.at(-1)
        if (l && a - l[1] <= join) l[1] = a
        else out.push([a, a])
      }
      return out.filter((r) => r[1] - r[0] >= min)
    }
    return runs(H, W, (y, x) => y * W + x).flatMap(([t, b]) => runs(W, b - t + 1, (x, y) => (t + y) * W + x).map(([l, r]) => {
      let [y0, y1] = [b, t]
      for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) if (p[(y * W + x) * 4 + 3]) { y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
      return { x0: l, x1: r, t: y0, b: y1 }
    }))
  },
  /** ย่อเฉลี่ยเป็นพิกเซลทึบ/โปร่ง + ขอบเข้ม 1 px (line = สีขอบ) */
  shrink(s, f, k, line) {
    const w = Math.max(1, Math.round((f.x1 - f.x0 + 1) * k))
    const h = Math.max(1, Math.round((f.b - f.t + 1) * k))
    const e = line ? 1 : 0
    const p = s.d.data
    const o = F.canvas(w + 2 * e, h + 2 * e)
    const g = o.getContext('2d')
    const out = g.createImageData(o.width, o.height)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let [r, gg, b, n, all] = [0, 0, 0, 0, 0]
      for (let sy = Math.floor(f.t + y / k); sy < f.t + (y + 1) / k; sy++) for (let sx = Math.floor(f.x0 + x / k); sx < f.x0 + (x + 1) / k; sx++) {
        all++
        const i = (sy * s.W + sx) * 4
        if (sx >= s.W || sy >= s.H || !p[i + 3]) continue
        r += p[i]; gg += p[i + 1]; b += p[i + 2]; n++
      }
      if (n * 2 >= all) out.data.set([r / n, gg / n, b / n, 255], ((y + e) * o.width + x + e) * 4)
    }
    if (line) {
      const solid = (x, y) => x >= 0 && y >= 0 && x < o.width && y < o.height && out.data[(y * o.width + x) * 4 + 3] === 255
      const rim = []
      for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) rim.push((y * o.width + x) * 4)
      for (const i of rim) out.data.set([...line, 255], i)
    }
    g.putImageData(out, 0, 0)
    return o
  },
}
