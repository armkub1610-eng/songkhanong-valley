// ไอคอนทั้งชุดของหมวด icons ใน docs/ASSETS.md (287 ชิ้น) ระดับ "ดีพอใช้"
//  - ไอคอนของ/สัตว์/ปลา: เรนเดอร์จากโมเดลจริงด้วย assets.icon (หาหมวดของ id ให้เอง · id ขึ้นต้น animal = สัตว์หรือปลา)
//  - ไอคอนสัญลักษณ์ UI 32 ชิ้น (ปุ่ม อากาศ ฤดู หัวใจ สถานะ หมุดแผนที่ ฯลฯ): SVG วาดเองในไฟล์นี้ ไม่มีตัวหนังสือ
// ใช้: iconUrl('turnip') · iconUrl('animalhen') · iconUrl('sun') → data URL หรือ '' ถ้ายังไม่มี
import * as assets from '../assets/registry'

/** ลำดับหมวดที่ใช้หาโมเดลของ id (หมวดแรกที่มีชนะ) */
const ORDER = ['harvest', 'tools', 'gear', 'seeds', 'forage', 'ore', 'products', 'cookware', 'food', 'supplies', 'flowers', 'fish', 'animals', 'furniture', 'nature', 'crops']

const svg = (body: string, bg?: string): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">${bg ? `<circle cx="12" cy="12" r="11" fill="${bg}"/>` : ''}${body}</svg>`)}`
const HEART = 'M12 20.5C4 14.5 2.5 10.5 4.5 7.3 6.3 4.4 10.2 4.6 12 7.6c1.8-3 5.700-3.200 7.500-.3 2 3.200.5 7.200-7.500 13.200z'
const heart = (fill: string) => svg(`<path d="${HEART}" fill="${fill}" stroke="#5a2a2a" stroke-width="1.2"/><ellipse cx="8.500" cy="9" rx="1.800" ry="1.200" fill="#fff" opacity=".6"/>`)
const OUT = 'stroke="#3a2f25" stroke-width="1.3"'
const leafShape = (fill: string) => `<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14z" fill="${fill}" ${OUT}/><path d="M5 19 14 10" fill="none" ${OUT}/>`
const cloud = (fill: string) => `<path d="M6.500 16a3.500 3.500 0 0 1 .4-7 5 5 0 0 1 9.600 1.200A3 3 0 0 1 17 16z" fill="${fill}" ${OUT}/>`

const GLYPHS: Record<string, string> = {
  // ปุ่ม
  a: svg(`<path d="M9 11V5.500a1.500 1.500 0 0 1 3 0V10l4.500 1c1 .3 1.500 1 1.400 2l-.6 4.500c-.2 1.200-1 2-2.200 2H11c-1 0-1.800-.5-2.300-1.300L6 13.800c-.5-.900.7-2 1.700-1.200z" fill="#fff" ${OUT}/>`, '#4fae4a'),
  b: svg(`<path d="M7 17 17 7m-4-1h5v5" fill="none" stroke="#fff" stroke-width="2.600"/>`, '#e59a3c'),
  menu: svg(`<path d="M6 7.500h12M6 12h12M6 16.500h12" fill="none" stroke="#3a2f25" stroke-width="2.400"/>`, '#fff3d6'),
  // อากาศ
  sun: svg(`<g stroke="#f2a52a" stroke-width="2"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></g><circle cx="12" cy="12" r="5" fill="#ffd43b" ${OUT}/>`),
  rain: svg(`${cloud('#b8c8d8')}<path d="M8 18.500l-1 2.500M12 18.500l-1 2.500M16 18.500l-1 2.500" stroke="#3f8fd8" stroke-width="1.800" fill="none"/>`),
  storm: svg(`${cloud('#7a8696')}<path d="M12.500 15.500 10 19.500h3l-1.500 3.500" fill="none" stroke="#ffd43b" stroke-width="1.800"/>`),
  fog: svg(`${cloud('#e6ecec')}<path d="M4 18.500h13M7 21.500h13" stroke="#9aa8a8" stroke-width="1.800" fill="none"/>`),
  blizzard: svg(`${cloud('#d0dcec')}<g stroke="#5aa8e8" stroke-width="1.500" fill="none"><path d="M8 18v4M6.300 19l3.400 2M9.700 19l-3.400 2M16 18v4M14.300 19l3.400 2M17.700 19l-3.400 2"/></g>`),
  // ฤดู
  spring: svg(`<g fill="#ff9ac0" ${OUT}><circle cx="12" cy="6.500" r="3.200"/><circle cx="17.200" cy="10.300" r="3.200"/><circle cx="15.200" cy="16.400" r="3.200"/><circle cx="8.800" cy="16.400" r="3.200"/><circle cx="6.800" cy="10.300" r="3.200"/></g><circle cx="12" cy="12" r="2.600" fill="#ffd43b" ${OUT}/>`),
  summer: svg(`<g stroke="#f2a52a" stroke-width="2"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></g><circle cx="12" cy="12" r="5" fill="#ff8a3c" ${OUT}/>`),
  autumn: svg(leafShape('#e0782e')),
  winter: svg(`<g stroke="#5aa8e8" stroke-width="2" fill="none"><path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M12 6l-2-2m2 2 2-2M12 18l-2 2m2-2 2 2"/></g>`),
  // หัวใจความสนิท (ดำ → แดง)
  black: heart('#4a4a52'), purple: heart('#9a5ad8'), sky: heart('#5ab8f0'), green: heart('#5cc24a'), yellow: heart('#ffd43b'), orange: heart('#ff8a3c'), red: heart('#f0425a'),
  // สถานะสัตว์
  sick: svg(`<circle cx="12" cy="12" r="9" fill="#b8e0a0" ${OUT}/><path d="M8 9.500l2 1M16 9.500l-2 1M8.500 16c2-2 5-2 7 0" fill="none" ${OUT}/><path d="M17.500 4.500v4M15.500 6.500h4" stroke="#e5483b" stroke-width="1.800"/>`),
  hungry: svg(`<path d="M4 11h16c0 5-3.500 8-8 8s-8-3-8-8z" fill="#fff3d6" ${OUT}/><path d="M9 7.500c0-1.500 1.500-1.500 1.500-3M13.500 7.500c0-1.500 1.500-1.500 1.500-3" fill="none" stroke="#9aa8a8" stroke-width="1.500"/>`),
  happy: svg(`<circle cx="12" cy="12" r="9" fill="#ffd43b" ${OUT}/><path d="M8 10c.7-1 1.600-1 2.300 0M13.700 10c.7-1 1.600-1 2.300 0M8 14c2 3 6 3 8 0" fill="none" ${OUT}/>`),
  pregnant: svg(`<path d="${HEART}" fill="#ff9ac0" ${OUT}/><path d="M12 9.500v6M9 12.500h6" stroke="#fff" stroke-width="2"/>`),
  // แผนที่และเมนู
  pin: svg(`<path d="M12 22c-5-6.500-7-9.500-7-12.500a7 7 0 0 1 14 0c0 3-2 6-7 12.500z" fill="#f0425a" ${OUT}/><circle cx="12" cy="9.500" r="2.600" fill="#fff"/>`),
  shop: svg(`<path d="M4 10h16v10H4z" fill="#fff3d6" ${OUT}/><path d="M3 10l2-5h14l2 5c0 1.500-1.200 2.500-2.600 2.500S16 11.500 16 10c0 1.500-1.200 2.500-2.600 2.500h-2.800C9.200 12.500 8 11.500 8 10c0 1.500-1 2.500-2.400 2.500S3 11.500 3 10z" fill="#ff8a8a" ${OUT}/><path d="M10 20v-5h4v5" fill="#c98a4c" ${OUT}/>`),
  farm: svg(`<path d="M4 20v-9l8-6 8 6v9z" fill="#e5674a" ${OUT}/><path d="M9.500 20v-6h5v6" fill="#fff3d6" ${OUT}/><path d="M9.500 14l5 6M14.500 14l-5 6" fill="none" ${OUT}/>`),
  person: svg(`<circle cx="12" cy="8" r="4.200" fill="#ffd9b0" ${OUT}/><path d="M4.500 21c0-4.500 3.300-7 7.500-7s7.500 2.500 7.500 7z" fill="#4fa8c8" ${OUT}/>`),
  map: svg(`<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="#d8ecc0" ${OUT}/><path d="M9 4v14M15 6v14" fill="none" ${OUT}/><path d="M5 12c2-2 3 1 4-1" fill="none" stroke="#3f8fd8" stroke-width="1.500"/>`),
  settings: svg(`<g stroke="#6a7682" stroke-width="3.200"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200"/></g><circle cx="12" cy="12" r="5.500" fill="#b9c0c7" ${OUT}/><circle cx="12" cy="12" r="2" fill="#fff" ${OUT}/>`),
  save: svg(`<path d="M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" fill="#c23a2a" ${OUT}/><path d="M7.500 3v7h9V3" fill="#fff3d6" ${OUT}/><path d="M12 13.500l1 2h2l-1.600 1.400.6 2.100-2-1.200-2 1.200.6-2.100L9 15.500h2z" fill="#ffd43b"/>`),
  back: svg(`<path d="M10 7l-5 5 5 5M5 12h9a5 5 0 0 1 0 10" fill="none" stroke="#3a2f25" stroke-width="2.400" transform="translate(0 -3)"/>`, '#fff3d6'),
  dock: svg(`<circle cx="12" cy="5" r="2.200" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 7.200V20M7.500 11h9M5 14c0 4 3 6 7 6s7-2 7-6" fill="none" stroke="#fff" stroke-width="2.200"/>`, '#3f8fd8'),
  energy: svg(`<path d="M13.500 2 5 13.500h5.500L9.500 22 19 10h-5.500z" fill="#ffd43b" ${OUT}/>`),
  whistle: svg(`<path d="M3 9h10a5.500 5.500 0 1 1-5.300 7L3 13z" fill="#ffc93c" ${OUT}/><circle cx="13" cy="14.500" r="2" fill="#fff" ${OUT}/><path d="M17 4l1 2.500M20 6l-1.500 2M21.500 9.500l-2.300.6" stroke="#3f8fd8" stroke-width="1.500" fill="none"/>`),
}
// อาหารเสริม/ของลอยของสัตว์ที่ใช้ชื่อ animal* แต่ไม่ใช่ตัวสัตว์
Object.assign(GLYPHS, {
  animalrain: svg(`<path d="M12 3c4 5.500 6 8.500 6 11.500a6 6 0 0 1-12 0C6 11.500 8 8.500 12 3z" fill="#5ab8f0" ${OUT}/><ellipse cx="9.800" cy="13" rx="1.200" ry="2" fill="#fff" opacity=".7"/>`),
  animalleaf: svg(leafShape('#8fd04a')),
  animalstem: svg(`<path d="M6 21c0-8 3-9 6-10s6-3 6-8" fill="none" stroke="#5cb536" stroke-width="3"/><circle cx="18" cy="4" r="2.400" fill="#ff9ac0" ${OUT}/>`),
  animalpod: svg(`<path d="M4 9h16c0 6-3 11-8 11S4 15 4 9z" fill="#8fbf5a" ${OUT}/><ellipse cx="12" cy="9" rx="8" ry="3" fill="#b8dc8a" ${OUT}/><g fill="#4a6a2a"><circle cx="8.500" cy="9" r="1"/><circle cx="12" cy="9.600" r="1"/><circle cx="15.500" cy="9" r="1"/></g>`),
  animalpollen: svg(`<g fill="#ffd43b" ${OUT}><circle cx="12" cy="12" r="3.500"/><circle cx="6" cy="8" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="7" cy="17.500" r="2"/><circle cx="17" cy="17.500" r="2"/></g>`),
  animalmist: svg(`${cloud('#eef4f4')}<path d="M5 19h14" stroke="#9aa8a8" stroke-width="1.800" fill="none"/>`),
  animalroot: svg(`<path d="M12 3v7m0 0c-1 4-4 5-6 10m6-10c1 4 4 5 6 10m-6-10v11" fill="none" stroke="#b5743c" stroke-width="2.200"/><path d="M12 3c3-1 5 0 6 2-3 1-5 0-6-2z" fill="#8fd04a" ${OUT}/>`),
})

const cache = new Map<string, string>()

/** หมวดของโมเดลที่ใช้เรนเดอร์ไอคอน id นี้ (undefined = ไม่มีโมเดล) */
export function iconSource(id: string): { category: string; id: string } | undefined {
  const tries = id.startsWith('animal') && id.length > 6 ? [id.slice(6), id] : [id]
  for (const name of tries) for (const category of ORDER) if (assets.has(category, name)) return { category, id: name }
  return undefined
}

export function isGlyph(id: string): boolean {
  return id in GLYPHS
}

/** data URL ของไอคอน (PNG จากโมเดล หรือ SVG สัญลักษณ์) · '' = ยังไม่มี */
export function iconUrl(id: string, pixels = 128): string {
  const key = `${id}@${pixels}`
  let url = cache.get(key)
  if (url !== undefined) return url
  const source = GLYPHS[id] ? undefined : iconSource(id)
  url = GLYPHS[id] ?? (source ? assets.icon(source.category, source.id, {}, pixels) : '')
  cache.set(key, url)
  return url
}
