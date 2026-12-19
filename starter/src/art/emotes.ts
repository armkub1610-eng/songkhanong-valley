// ฟองอารมณ์เหนือหัวโมเดล 3D (CAST_AND_TOWN 5.1): ไอคอน SVG 6 แบบ วาดเองทั้งหมด ไม่ใช้ emoji
// หัวใจ โน้ตเพลง จุดสามจุด หยดเหงื่อ เส้นเลือดโกรธ เครื่องหมายตกใจ — ขึ้น 1.2 วินาที (เด้งขึ้น ค้าง แล้วจาง)
import * as THREE from 'three'

export const EMOTES = ['heart', 'note', 'dots', 'sweat', 'anger', 'exclaim'] as const
export type Emote = (typeof EMOTES)[number]
export const EMOTE_SECONDS = 1.2

/** สีหน้า → ฟองที่คู่กัน (ตารางให้ของขวัญ) */
export const EMOTE_FOR_GIFT = { love: 'heart', like: 'note', neutral: 'dots', dislike: 'sweat', hate: 'anger' } as const

const INK = '#4a2c2a'
const ICON: Record<Emote, string> = {
  heart: `<path d="M32 50C14 38 10 29 10 22a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 7-4 16-22 28z" fill="#ef4f6b" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M18 21a6 6 0 0 1 6-6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  note: `<path d="M26 44V16l22-5v26" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M26 23l22-5" stroke="${INK}" stroke-width="4"/><ellipse cx="20" cy="45" rx="8" ry="6" fill="#3aa0d8" stroke="${INK}" stroke-width="3"/><ellipse cx="42" cy="38" rx="8" ry="6" fill="#3aa0d8" stroke="${INK}" stroke-width="3"/>`,
  dots: `<circle cx="14" cy="32" r="6" fill="${INK}"/><circle cx="32" cy="32" r="6" fill="${INK}"/><circle cx="50" cy="32" r="6" fill="${INK}"/>`,
  sweat: `<path d="M32 8C24 22 17 30 17 39a15 15 0 0 0 30 0c0-9-7-17-15-31z" fill="#6cc4f0" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M24 39a8 8 0 0 0 6 8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  anger: `<g fill="none" stroke="#e23b3b" stroke-width="6" stroke-linecap="round"><path d="M12 24c8 0 12-4 12-12"/><path d="M40 12c0 8 4 12 12 12"/><path d="M52 40c-8 0-12 4-12 12"/><path d="M24 52c0-8-4-12-12-12"/></g>`,
  exclaim: `<path d="M26 8h12l-3 30h-6z" fill="#f2a01e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="50" r="6" fill="#f2a01e" stroke="${INK}" stroke-width="3"/>`,
}

/** SVG ของฟองอารมณ์ (ฟองขาวมีหาง + ไอคอน) — ฝั่ง UI ใช้เป็นรูปได้ด้วย */
export function emoteSvg(kind: Emote, bubble = true): string {
  const frame = bubble
    ? `<path d="M14 6h52a10 10 0 0 1 10 10v40a10 10 0 0 1-10 10H48l-8 11-8-11H14A10 10 0 0 1 4 56V16A10 10 0 0 1 14 6z" fill="#fffdf4" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
    : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="160" height="160">${frame}<g transform="translate(8 4)">${ICON[kind]}</g></svg>`
}

export const emoteUrl = (kind: Emote, bubble = true) => `data:image/svg+xml;utf8,${encodeURIComponent(emoteSvg(kind, bubble))}`

const textures = new Map<string, THREE.Texture>()
function texture(kind: Emote, bubble: boolean): THREE.Texture {
  const key = `${kind}:${bubble}`
  let t = textures.get(key)
  if (!t) {
    t = new THREE.TextureLoader().load(emoteUrl(kind, bubble))
    t.colorSpace = THREE.SRGBColorSpace
    textures.set(key, t)
  }
  return t
}

const sprite = (kind: Emote, bubble: boolean) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(kind, bubble), transparent: true, depthTest: false }))
  s.renderOrder = 20
  return s
}

/**
 * สร้างฟองอารมณ์ วางเหนือหัว (พิกัดในตัวละคร y ≈ 2.55) — burst = หัวใจลอยเพิ่ม 3 ดวง (ระดับชอบมาก)
 * ทุกเฟรมเรียก updateEmote(ฟอง, วินาทีนับจากเริ่ม); คืน false เมื่อครบ 1.2 วินาที แล้วเรียก disposeEmote
 */
export function createEmote(kind: Emote, burst = false): THREE.Group {
  const group = new THREE.Group()
  group.name = `emote/${kind}`
  const main = sprite(kind, true)
  main.center.set(0.5, 0)
  group.add(main)
  if (burst)
    for (let i = 0; i < 3; i++) {
      const extra = sprite(kind, false)
      extra.userData.float = i
      group.add(extra)
    }
  group.userData = { emote: kind, size: 0.62 }
  updateEmote(group, 0)
  return group
}

export function updateEmote(group: THREE.Group, t: number): boolean {
  const size = group.userData.size as number
  const rise = Math.min(1, t / 0.14)
  const pop = rise * (1 + 0.5 * Math.sin(Math.PI * rise) * (1 - rise * 0.4)) // เด้งเกินนิดแล้วนิ่ง
  const fade = Math.min(1, Math.max(0, (EMOTE_SECONDS - t) / 0.22))
  for (const child of group.children) {
    const s = child as THREE.Sprite
    const k = s.userData.float as number | undefined
    if (k === undefined) {
      s.scale.setScalar(Math.max(0.001, size * pop))
      s.position.y = 0.05 * Math.sin(t * 4)
      s.material.opacity = fade
    } else {
      // หัวใจลอย 3 ดวง: ออกทีละดวง ลอยขึ้นเฉียงออกข้าง
      const u = Math.min(1, Math.max(0, (t - 0.15 - k * 0.16) / 0.75))
      s.scale.setScalar(Math.max(0.001, size * 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (u > 0 ? 1 : 0) + (u > 0 ? size * 0.1 : 0)))
      s.position.set((k - 1) * 0.42 + 0.08 * Math.sin(t * 6 + k), 0.3 + u * 0.75, 0)
      s.material.opacity = u <= 0 ? 0 : Math.min(1, (1 - u) * 2.2)
    }
  }
  return t < EMOTE_SECONDS
}

export function disposeEmote(group: THREE.Group): void {
  for (const child of group.children) (child as THREE.Sprite).material.dispose()
  group.removeFromParent()
}
