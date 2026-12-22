// ไอคอน v3 ที่เจ้าของเกมอนุมัติ (2d-v3/ui) — สร้างด้วย src/farm2d/tools/ui.mjs · ไม่มีภาพของ id นั้นคืน '' ให้ใช้ภาพเดิม
const tools = import.meta.glob<string>('./pixel/v3/tools/*.png', { eager: true, query: '?inline', import: 'default' })
const icons = import.meta.glob<string>('./pixel/v3/icons/*.png', { eager: true, query: '?url', import: 'default' })

const icon = (id: string) => icons[`./pixel/v3/icons/${id}.png`] ?? ''
const TOOL: Record<string, string> = { shears: 'clipper', pail: 'milker' }
const WEATHER: Record<string, string> = { sun: 'sun', moon: 'moon', rain: 'rain', storm: 'storm', fog: 'cloud', blizzard: 'snow' }

/** ภาพของชิ้นตามหมวดใน registry */
export function artV3(category: string, id: string): string {
  if (category === 'tools' && barArt(id)) return barArt(id)
  if (category === 'tools' || category === 'gear') return tools[`./pixel/v3/tools/${TOOL[id] ?? id}.png`] ?? icon(id)
  if (category === 'fish') return icon(`fish-${id.replace(/-[ml]$/, '')}`)
  if (category === 'forage') return icon(`forage-${id}`)
  if (category === 'products') return icon(id.replace(/-.*$/, ''))
  if (category === 'seeds' && icon(`seed-${id}`)) return icon(`seed-${id}`)
  return ['harvest', 'seeds', 'ore', 'supplies', 'animals', 'flowers'].includes(category) ? icon(id) : ''
}
export const weatherArt = (id: string): string => (WEATHER[id] ? icon(`w-${WEATHER[id]}`) : '')

// แถบเครื่องมือที่เจ้าของเกมอนุมัติ (2d-v4) — สร้างด้วย src/farm2d/tools/toolbar.mjs
const bar = import.meta.glob<string>('./pixel/v4/*.png', { eager: true, query: '?url', import: 'default' })
/** รูปเดียวของเครื่องมือทุกที่ (แถบ ปุ่มใช้ กระเป๋า หีบ ร้านช่าง): hoe can axe sickle hammer seeds ('' = ไม่มีภาพ ใช้ภาพของชิ้นนั้นแทน)
 * ระดับ 2 ขึ้นไป = รูปเดิม + เพชรบอกระดับ */
export const barArt = (id: string, level = 1): string => bar[`./pixel/v4/${level > 1 ? `${id}-${level}` : id}.png`] ?? bar[`./pixel/v4/${id}.png`] ?? ''
/** ไอคอนฤดูบนกรอบเวลา (ใช้ไอคอนที่มีอยู่จนกว่าจะมีชุดฤดูใน 2d-v4) */
const SEASON_ICON: Record<string, string> = { spring: 'zinnia', summer: 'sunflower', autumn: 'pumpkin', winter: 'w-snow' }
export const seasonArt = (season: string): string => icon(SEASON_ICON[season])
