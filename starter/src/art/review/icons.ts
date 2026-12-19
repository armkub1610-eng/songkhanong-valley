// หน้าตรวจไอคอน — เปิดด้วย ?review=icons&set=tools|seeds|harvest|hand
// แสดงไอคอนที่เรนเดอร์จากโมเดลจริง (assets.icon) บนพื้นสามสี (ครีมของปุ่ม เขียวหญ้า น้ำเงินเข้มกลางคืน)
// ที่ขนาดปุ่มจริง 48 px และ 64 px เพื่อตรวจว่า "ดูภาพเดียวแล้วบอกได้ว่าเป็นอะไร" และเงาขอบอ่านออกบนทุกพื้น
import * as assets from '../../assets/registry'
import { artModules } from '../models'
import { LEVELS } from '../models/tools'

interface Cell {
  category: string
  id: string
  options?: Record<string, string | number>
  label: string
}

const TOOL_SHORT: Record<string, string> = { hoe: 'จอบ', can: 'บัว', sickle: 'เคียว', axe: 'ขวาน', hammer: 'ค้อน', rod: 'เบ็ด' }
const LEVEL_SHORT: Record<string, string> = { '1': 'เก่า', '2': 'ทองแดง', '3': 'เงิน', '4': 'ทอง', '5': 'ดาวคลอง', cursed: 'ต้องมนต์', '6': 'มงคล' }

function cells(set: string): Cell[] {
  if (set === 'tools') {
    const out: Cell[] = []
    for (const level of LEVELS)
      for (const id of ['hoe', 'can', 'sickle', 'axe', 'hammer', 'rod'])
        out.push({ category: id === 'rod' ? 'gear' : 'tools', id, options: { level }, label: `${TOOL_SHORT[id]} ${LEVEL_SHORT[level]}` })
    return out
  }
  if (set === 'hand')
    // ของในมือที่ใช้บ่อยตอนเริ่มเกม: เครื่องมือ 6 ชิ้นระดับแรก ซองเมล็ดและผลของพืชเริ่มต้น ช่อดอกไม้
    return [
      ...['hoe', 'can', 'sickle', 'axe', 'hammer'].map((id) => ({ category: 'tools', id, label: TOOL_SHORT[id] })),
      { category: 'gear', id: 'rod', label: TOOL_SHORT.rod },
      ...['seedchili', 'seedeggplant', 'seedlemongrass', 'seedradish'].map((id) => ({ category: 'seeds', id, label: assets.nameOf('seeds', id) ?? id })),
      ...['chili', 'eggplant', 'lemongrass', 'radish'].map((id) => ({ category: 'harvest', id, label: assets.nameOf('harvest', id) ?? id })),
      { category: 'flowers', id: 'bouquet', label: 'ช่อดอกไม้' },
    ]
  // เฉพาะ id ที่ทำแล้วใน src/art/models (ไม่รวมชิ้นสไตล์เก่าใน models/ crops/)
  return Object.keys(artModules[set]?.names ?? {}).map((id) => ({ category: set, id, label: assets.nameOf(set, id) ?? id }))
}

const BACKDROPS = [
  ['#f1e8cf', '#17332b'],
  ['#9ecf47', '#17332b'],
  ['#1b2a4a', '#ffffff'],
] as const

export function startIconReview(): void {
  const q = new URLSearchParams(location.search)
  const set = q.get('set') ?? 'hand'
  const size = Number(q.get('size') ?? 48)
  const list = cells(set)
  document.querySelector<HTMLElement>('#hud')?.setAttribute('hidden', '')
  document.querySelector<HTMLElement>('#scene')?.setAttribute('hidden', '')
  const boot = document.querySelector<HTMLElement>('#boot')
  if (boot) boot.hidden = true

  const page = document.createElement('div')
  page.dataset.review = 'icons'
  page.style.cssText = 'position:fixed;inset:0;overflow:auto;display:flex;flex-direction:column;font:600 9px/1.2 "Noto Sans Thai","Leelawadee UI",sans-serif'
  let made = 0
  for (const [background, ink] of BACKDROPS) {
    const strip = document.createElement('div')
    strip.style.cssText = `flex:1;display:flex;flex-wrap:wrap;align-content:center;gap:2px 4px;padding:4px 6px;background:${background};color:${ink}`
    for (const cell of list) {
      const url = assets.icon(cell.category, cell.id, cell.options ?? {}, size * 2)
      if (url) made++
      const box = document.createElement('figure')
      box.style.cssText = `margin:0;width:${size + 6}px;text-align:center;overflow:hidden;white-space:nowrap`
      const img = document.createElement('img')
      img.width = img.height = size
      img.alt = cell.label
      if (url) img.src = url
      const caption = document.createElement('figcaption')
      caption.textContent = url ? cell.label : `${cell.label} ✕`
      box.append(img, caption)
      strip.append(box)
    }
    page.append(strip)
  }
  document.body.append(page)
  window.__icons = { ready: true, count: list.length, rendered: made / BACKDROPS.length }
  document.documentElement.dataset.ready = '1'
}

declare global {
  interface Window {
    __icons?: { ready: boolean; count: number; rendered: number }
  }
}
