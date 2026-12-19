// หน้าแผนที่: ผังโซน 5 โซนแบบย่อ แตะโซนเพื่อดูอาคาร เวลาเปิด และคนที่อยู่ตอนนี้
import type { ZoneKey } from '../data/town'
import type { MapZone } from '../sim/townMap'
import { el } from './icons'

/** ตำแหน่งในผัง 3 คอลัมน์ × 2 แถว: เนินไผ่ซ้าย เมืองบน สวนกลางล่างกลาง ทุ่งลมใต้ล่างขวา หาดเลนบนขวา */
const CELL: Record<ZoneKey, string> = { B: '1 / 1 / 3 / 2', D: '1 / 2 / 2 / 3', E: '1 / 3 / 2 / 4', A: '2 / 2 / 3 / 3', C: '2 / 3 / 3 / 4' }

/** ตำแหน่งชื่อโซนบนภาพแผนที่ (สัดส่วนของภาพ ซ้าย/บน %) — ปรับเมื่อได้ภาพจริง */
export const MAP_PIN: Record<ZoneKey, [number, number]> = { B: [16, 50], D: [50, 26], E: [84, 26], A: [50, 72], C: [84, 72] }

export function renderMap(
  body: HTMLElement,
  zones: MapZone[],
  selected: ZoneKey,
  onSelect: (key: ZoneKey) => void,
  opts: { image?: string } = {},
): void {
  const grid = el('div', { className: 'map-grid', testid: 'map-grid' })
  if (opts.image) {
    // มีภาพแผนที่: ใช้เป็นพื้นหลัง วางชื่อโซนและจุดตำแหน่งผู้เล่นทับ
    grid.classList.add('map-image')
    grid.style.backgroundImage = `url("${opts.image}")`
  }
  for (const z of zones) {
    const b = el('button', { type: 'button', className: 'map-zone', testid: `map-zone-${z.key}` }, [
      el('b', { textContent: z.name }),
      el('small', { textContent: z.here ? 'คุณอยู่ที่นี่' : `${z.buildings.length} อาคาร` }),
    ])
    if (opts.image) {
      b.style.left = `${MAP_PIN[z.key][0]}%`
      b.style.top = `${MAP_PIN[z.key][1]}%`
    } else b.style.gridArea = CELL[z.key]
    b.setAttribute('aria-pressed', String(z.key === selected))
    if (z.here) b.dataset.here = '1'
    b.addEventListener('click', () => onSelect(z.key))
    grid.append(b)
  }
  body.append(grid)
  const z = zones.find((x) => x.key === selected)!
  body.append(el('h3', { textContent: z.name, testid: 'map-selected' }))
  if (z.outside.length) body.append(el('p', { className: 'map-people', textContent: `กลางแจ้งตอนนี้: ${z.outside.join(' · ')}`, testid: 'map-outside' }))
  for (const bd of z.buildings)
    body.append(
      el('div', { className: 'hud-card', testid: `map-building-${bd.id}` }, [
        el('div', {}, [
          el('b', { textContent: bd.name }),
          el('br'),
          el('small', { textContent: `${bd.sign.replace(`${bd.name} `, '').replace(`${bd.name} · `, '')} · ${bd.services}` }),
          ...(bd.people.length ? [el('br'), el('small', { textContent: `อยู่ข้างใน: ${bd.people.join(' · ')}` })] : []),
        ]),
        el('span', { className: 'map-state', textContent: bd.open ? 'เข้าได้' : 'ปิด' }),
      ]),
    )
}
