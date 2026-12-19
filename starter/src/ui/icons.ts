// ไอคอน SVG ชุดเดียวทั้งเกม (วาดเอง เส้นหนา 2 มุมมน) — ไม่ใช้ emoji เป็นไอคอน
const PATHS = {
  bolt: 'M13 2 5 13h5l-1 9 8-12h-5l1-8Z',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6Zm6-2v14m6-12v14',
  bag: 'M6 8h12l1 12H5L6 8Zm3 0V6a3 3 0 0 1 6 0v2',
  menu: 'M4 7h16M4 12h16M4 17h16',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  reset: 'M4 12a8 8 0 1 0 3-6.2M4 4v5h5',
} as const

export type IconName = keyof typeof PATHS

const SVG_NS = 'http://www.w3.org/2000/svg'

export function icon(name: IconName): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('class', `icon icon-${name}`)
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute('d', PATHS[name])
  svg.append(path)
  return svg
}
