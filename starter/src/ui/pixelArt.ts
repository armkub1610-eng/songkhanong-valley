// ภาพใน UI แบบพิกเซล: รูปหน้าและแผนที่จาก 2d/ (scripts/bake-2d.mjs) + ย่อไอคอน/ภาพอื่นทุกชิ้นใน HUD ให้เป็นเม็ดพิกเซล
import type { Expression } from '../assets/registry'
import mapUrl from './pixel/map.png'

const files = import.meta.glob('./pixel/faces/*/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

/** รูปหน้าพิกเซลจาก 2d/portraits (มี 7 คน) */
export function pixelFace(id: string, face: Expression = 'normal'): string | undefined {
  const who = id === 'playera' || id === 'playerb' ? 'player' : id
  return files[`./pixel/faces/${who}/${face}.png`] ?? files[`./pixel/faces/${who}/normal.png`]
}
export const PIXEL_MAP = { url: mapUrl, aspect: 4 / 3 }

const done = new Map<string, Promise<string>>()
/** ย่อภาพให้ด้านยาวเหลือ size px สีหยาบ ขอบคม → data URL */
export function pixelate(url: string, size: number): Promise<string> {
  const key = `${size}|${url}`
  let job = done.get(key)
  if (!job) {
    job = (async () => {
      const img = new Image()
      img.src = url
      await img.decode()
      // SVG ที่ไม่มีขนาดในตัวให้ถือเป็นสี่เหลี่ยมจัตุรัส
      const [w, h] = [img.naturalWidth || size, img.naturalHeight || size]
      const k = size / Math.max(w, h)
      const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) })
      const x = c.getContext('2d', { willReadFrequently: true })!
      x.imageSmoothingQuality = 'high'
      x.drawImage(img, 0, 0, c.width, c.height)
      const im = x.getImageData(0, 0, c.width, c.height)
      const d = im.data
      for (let i = 0; i < d.length; i += 4) {
        d[i + 3] = d[i + 3] > 110 ? 255 : 0
        for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, Math.round(d[i + j] / 17) * 17)
      }
      x.putImageData(im, 0, 0)
      return c.toDataURL('image/png')
    })().catch(() => url)
    done.set(key, job)
  }
  return job
}

/** ทุก <img> ใน root: เมื่อโหลดเสร็จเปลี่ยนเป็นรุ่นพิกเซล (1 เม็ด = 2 px บนจอ) — จุดเดียว ไม่ต้องแก้ทุกหน้า */
export function pixelateImages(root: HTMLElement): void {
  root.addEventListener(
    'load',
    (e) => {
      const img = e.target
      if (!(img instanceof HTMLImageElement) || img.src === img.dataset.px || img.src.includes('/pixel/') || img.classList.contains('title-logo')) return
      const src = img.src
      const size = Math.min(160, Math.max(14, Math.round(Math.max(img.clientWidth, img.clientHeight) / 2)))
      if (!img.clientWidth || Math.max(img.naturalWidth, img.naturalHeight) <= size) return
      void pixelate(src, size).then((url) => {
        if (img.src !== src) return
        img.dataset.px = url
        img.src = url
      })
    },
    true,
  )
}
