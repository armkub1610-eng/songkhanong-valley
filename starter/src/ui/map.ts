// หน้าแผนที่: ผังโลก 8 โซนจากภาพย่อของฉากจริง แตะโซนเพื่อดูอาคาร เวลาเปิด และคนที่อยู่ตอนนี้
import type { ZoneKey } from '../data/town'
import type { MapZone } from '../sim/townMap'
import { el } from './icons'

/** ผังโลก 4 คอลัมน์ × 3 แถว (docs/GAME_V5.md ข้อ 1): [คอลัมน์ แถว] */
export const MAP_CELL: Record<ZoneKey, [number, number]> = { D: [0, 0], A: [1, 0], B: [2, 0], H: [3, 0], F: [0, 1], C: [1, 1], G: [2, 1], E: [0, 2] }
/** ช่องหนึ่งกว้าง 25% สูง 33.3% ของแผ่น 4:3 (เป็นจัตุรัส) เว้นขอบไว้ให้เส้นทางและชื่อ */
const TILE = { w: 25, h: 100 / 3, x: 2, top: 6, tall: 20 } as const
/** กรอบของแต่ละโซนบนแผ่น [ซ้าย บน ขวา ล่าง] % — ใช้วางภาพโซนและจุดผู้เล่น */
export const MAP_AREA = Object.fromEntries(
  Object.entries(MAP_CELL).map(([k, [c, r]]) => [k, [c * TILE.w + TILE.x, r * TILE.h + TILE.top, (c + 1) * TILE.w - TILE.x, r * TILE.h + TILE.top + TILE.tall]]),
) as Record<ZoneKey, [number, number, number, number]>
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
  opts: { /** ภาพย่อของแต่ละโซนตามฤดู */ art?: (key: ZoneKey) => Promise<string> | undefined; /** ทางเชื่อมระหว่างโซน */ links?: [ZoneKey, ZoneKey][]; player?: { key: ZoneKey; u: number; v: number }; /** ทางไปโซนที่เลือกจากตรงนี้ */ way?: string } = {},
): void {
  const grid = el('div', { className: 'map-grid', testid: 'map-grid' })
  grid.classList.add('map-image')
  Object.assign(grid.style, { aspectRatio: '4 / 3', background: '#8fbf62' })
  const middle = (k: ZoneKey) => [(MAP_AREA[k][0] + MAP_AREA[k][2]) / 2, (MAP_AREA[k][1] + MAP_AREA[k][3]) / 2]
  for (const [a, b] of opts.links ?? []) {
    const [ax, ay] = middle(a), [bx, by] = middle(b)
    const road = el('span', { className: 'map-link', testid: `map-link-${a}${b}` })
    const flat = ay === by
    Object.assign(road.style, { position: 'absolute', background: '#e0b56c', left: `calc(${Math.min(ax, bx)}% - ${flat ? 0 : 5}px)`, top: `calc(${Math.min(ay, by)}% - ${flat ? 5 : 0}px)`, width: flat ? `${Math.abs(bx - ax)}%` : '10px', height: flat ? '10px' : `${Math.abs(by - ay)}%` })
    grid.append(road)
  }
  for (const { key } of zones) {
    const [x0, y0, x1, y1] = MAP_AREA[key]
    const tile = el('span', { className: 'map-tile' })
    Object.assign(tile.style, { position: 'absolute', left: `${x0}%`, top: `${y0}%`, width: `${x1 - x0}%`, height: `${y1 - y0}%`, borderRadius: '6px', boxShadow: '0 0 0 3px #7a4a22', backgroundColor: '#b9d67f', backgroundSize: '100% 100%' })
    void opts.art?.(key)?.then((url) => (tile.style.backgroundImage = `url("${url}")`))
    tile.addEventListener('click', () => onSelect(key)) // แตะที่ภาพก็ได้ ไม่ต้องแตะชื่อพอดี
    grid.append(tile)
  }
  if (opts.player) {
    const dot = el('span', { className: 'map-dot', testid: 'map-dot', ariaLabel: 'ตำแหน่งของคุณ' })
    const [x, y] = mapDot(opts.player.key, opts.player.u, opts.player.v)
    dot.style.left = `${x}%`
    dot.style.top = `${y}%`
    grid.append(dot)
  }
  for (const z of zones) {
    const b = el('button', { type: 'button', className: 'map-zone', testid: `map-zone-${z.key}` }, [
      el('b', { textContent: z.name }),
      el('small', { textContent: z.here ? 'คุณอยู่ที่นี่' : `${z.buildings.length} อาคาร` }),
    ])
    b.style.left = `${(MAP_AREA[z.key][0] + MAP_AREA[z.key][2]) / 2}%`
    b.style.top = `${MAP_AREA[z.key][3]}%`
    Object.assign(b.style, { fontSize: '11px', padding: '0 3px', whiteSpace: 'nowrap', minWidth: '0', minHeight: '24px' }) // 4 คอลัมน์: ชื่อยาวต้องไม่ทับกัน
    b.lastElementChild!.remove() // บนภาพแสดงแค่ชื่อ (จุดแดงบอกตำแหน่งแล้ว)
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
