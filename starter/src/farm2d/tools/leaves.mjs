/** (รันใน browser) ภาพศาลาบนเนินที่ต้นไม้ใบเหลือง/แดง → [ใบเขียว, ใบเคลือบหิมะ] แตะเฉพาะพุ่มใบ ไม่แตะเสา หลังคา และดอกไม้ */
export async function leafTones({ url, w, h }) {
  const img = new Image()
  img.src = url
  await img.decode()
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const g = c.getContext('2d', { willReadFrequently: true })
  g.drawImage(img, 0, 0)
  const src = g.getImageData(0, 0, w, h).data
  let leaf = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) {
    const [r, gr, b, a] = src.subarray(i * 4, i * 4 + 4)
    const [x, y] = [(i % w) / w, Math.floor(i / w) / h]
    if (a < 128 || y < 0.14 || y > 0.64 || r < 70) continue
    if ((x < 0.31 && b < r * 0.27 && gr > r * 0.45 && (x < 0.17 || y < 0.355 || x > 0.245 || (r > 165 && b < r * 0.2))) || (x > 0.67 && x < 0.95 && gr < r * 0.5 && b < r * 0.42)) leaf[i] = 1
  }
  // จุดโดดบนเนื้อไม้ทิ้ง จุดแสงกลางพุ่มเก็บ
  for (let pass = 0; pass < 3; pass++) {
    const next = leaf.slice()
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x
      let n = 0
      for (const k of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) n += leaf[i + k]
      if (leaf[i] && n < 3) next[i] = 0
      const outer = x / w < 0.17 || x / w > 0.825
      if (!leaf[i] && src[i * 4 + 3] > 127 && src[i * 4] > 110 && src[i * 4 + 2] < 150 && y / h < 0.6 && n >= (outer ? 3 : 6)) next[i] = 1
    }
    leaf = next
  }
  return [
    (l) => [l * 0.88 + 4, l * 1.02 + 8, l * 0.16 + 10],
    (l) => [l * 0.75 + 62, l * 0.78 + 70, l * 0.72 + 92],
  ].map((tone) => {
    const im = new ImageData(new Uint8ClampedArray(src), w, h)
    for (let i = 0; i < w * h; i++) if (leaf[i]) {
      const [r, gr] = [src[i * 4], src[i * 4 + 1]]
      tone((i % w) / w < 0.5 ? r * 0.3 + gr * 0.6 : r * 0.62 + gr * 0.5).forEach((v, k) => { im.data[i * 4 + k] = v })
    }
    g.putImageData(im, 0, 0)
    return c.toDataURL('image/png')
  })
}
