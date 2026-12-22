// หน้าแผนที่: ผังโซน 5 โซนแบบย่อ แตะโซนเพื่อดูอาคาร เวลาเปิด และคนที่อยู่ตอนนี้
import type { ZoneKey } from '../data/town'
import type { MapZone } from '../sim/townMap'
import { el } from './icons'

/** ตำแหน่งในผัง 3 คอลัมน์ × 2 แถว: เนินเมเปิลซ้าย เมืองบน สวนกลางล่างกลาง ทุ่งโคลเวอร์ล่างขวา หาดเปลือกหอยบนขวา */
const CELL: Record<ZoneKey, string> = { B: '1 / 1 / 3 / 2', D: '1 / 2 / 2 / 3', E: '1 / 3 / 2 / 4', A: '2 / 2 / 3 / 3', C: '2 / 3 / 3 / 4' }

/** ตำแหน่งชื่อโซนบนภาพแผนที่ (สัดส่วนของภาพ ซ้าย/บน %) */
export const MAP_PIN: Record<ZoneKey, [number, number]> = { B: [15, 50], D: [50, 7], E: [50, 93], A: [50, 63], C: [82, 24] }
/** กรอบของแต่ละโซนบนภาพ [ซ้าย บน ขวา ล่าง] % — ใช้วางจุดผู้เล่นตามตำแหน่งในโซน */
export const MAP_AREA: Record<ZoneKey, [number, number, number, number]> = {
  B: [5, 17, 33, 73],
  D: [27, 10, 77, 31],
  E: [24, 75, 76, 95],
  A: [34, 38, 66, 61],
  C: [67, 28, 92, 67],
}
/** ตำแหน่งบนภาพ (%) ของผู้เล่นที่อยู่ในโซน key ที่สัดส่วน u, v (0–1 จากซ้าย/บนของโซน) */
export function mapDot(key: ZoneKey, u: number, v: number): [number, number] {
  const [x0, y0, x1, y1] = MAP_AREA[key]
  const c = (n: number) => Math.min(1, Math.max(0, n))
  return [x0 + (x1 - x0) * c(u), y0 + (y1 - y0) * c(v)]
}

export function renderMap(
  body: HTMLElement,
  zones: MapZone[],
  selected: ZoneKey,
  onSelect: (key: ZoneKey) => void,
  opts: { image?: { url: string; aspect: number }; player?: { key: ZoneKey; u: number; v: number }; /** ทางไปโซนที่เลือกจากตรงนี้ */ way?: string } = {},
): void {
  const grid = el('div', { className: 'map-grid', testid: 'map-grid' })
  if (opts.image) {
    // มีภาพแผนที่: ใช้เป็นพื้นหลัง วางชื่อโซนและจุดตำแหน่งผู้เล่นทับ
    grid.classList.add('map-image')
    grid.style.backgroundImage = `url("${opts.image.url}")`
    grid.style.aspectRatio = String(opts.image.aspect)
    if (opts.player) {
      const dot = el('span', { className: 'map-dot', testid: 'map-dot', ariaLabel: 'ตำแหน่งของคุณ' })
      const [x, y] = mapDot(opts.player.key, opts.player.u, opts.player.v)
      dot.style.left = `${x}%`
      dot.style.top = `${y}%`
      grid.append(dot)
    }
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
    if (opts.image) b.lastElementChild!.remove() // บนภาพแสดงแค่ชื่อ (จุดแดงบอกตำแหน่งแล้ว)
    b.setAttribute('aria-pressed', String(z.key === selected))
    if (z.here) b.dataset.here = '1'
    b.addEventListener('click', () => onSelect(z.key))
    grid.append(b)
  }
  const info = el('div', { className: 'map-info' })
  body.append(el('div', { className: 'map-page' }, [grid, info]))
  const z = zones.find((x) => x.key === selected)!
  info.append(el('h3', { textContent: z.name, testid: 'map-selected' }))
  if (opts.way) info.append(el('p', { className: 'map-way', textContent: opts.way, testid: 'map-way' }))
  if (z.outside.length) info.append(el('p', { className: 'map-people', textContent: `กลางแจ้งตอนนี้: ${z.outside.join(' · ')}`, testid: 'map-outside' }))
  for (const bd of z.buildings)
    info.append(
      el('div', { className: 'hud-card map-card', testid: `map-building-${bd.id}` }, [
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
