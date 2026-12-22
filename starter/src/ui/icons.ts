// ไอคอน SVG ชั่วคราวของ HUD (วาดเป็นเส้นทางง่าย ๆ) — จะเปลี่ยนไปใช้ชุด ui/icons เมื่อทีมภาพส่งเข้ามา
const SVG = 'http://www.w3.org/2000/svg'

export const ICON_PATHS = {
  bolt: 'M9.5 0 3 9h4l-1 7 7-10H8.5z',
  sprout: 'M8 16V9C8 6 6 4 2 4c0 3 2 5 6 5m0 0c0-3 2-6 6-6 0 4-2 6-6 6',
  heart: 'M8 14S1.5 10 1.5 5.5A3.5 3.5 0 0 1 8 4a3.5 3.5 0 0 1 6.5 1.5C14.5 10 8 14 8 14',
  menu: 'M2 3h12v2H2zm0 4h12v2H2zm0 4h12v2H2z',
  hoe: 'M3 2h6v2.5H6.6L13 13l-1.6 1.2L5 5.5V4.5H3z',
  seed: 'M8 1.5c3 2.2 4.5 5 4.5 7.5a4.5 4.5 0 0 1-9 0C3.5 6.5 5 3.7 8 1.5z',
  can: 'M2 6h7v8H2zm7 2 4-4 1.2 1.2L10.5 9.5zM3.5 6a2 2 0 0 1 4 0H6.4a.9.9 0 0 0-1.8 0z',
  sickle: 'M3 14.5 4.5 13l2 2-1.5 1.5zM5 12.5C2.5 8 4.5 2.5 10.5 1.5c3 0 4.5 2 4.5 2C10.5 3 6.5 6 7 11z',
  talk: 'M2 2h12v9H7l-3.5 3v-3H2z',
  bag: 'M4 5V4a4 4 0 0 1 8 0v1h2v10H2V5zm2 0h4V4a2 2 0 0 0-4 0z',
  map: 'M1.5 3 6 1.5l4 1.5 4.5-1.5V13L10 14.5 6 13l-4.5 1.5zM6 3v8.5l4 1.5V4.5z',
  stow: 'M7 1h2v6h3l-4 4-4-4h3zM2 11h2v2h8v-2h2v4H2z',
  run: 'M9.5 2.5a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0zM4 6l3-1.5 2.5 1L11 8l2.5.5-.3 1.5-3.2-.6-1-1.4-.8 2.3 2 2.2V16h-1.6v-2.9L6.6 11l-.9 2.6-3.6-.8.3-1.5 2.3.5L6.2 7 4.6 7.7 4 9.5 2.5 9z',
  crop: 'M8 2c1 0 1.5.8 1.5 1.5C12 4 13.5 6.5 13.5 9a5.5 5.5 0 0 1-11 0C2.5 6.5 4 4 6.5 3.5 6.5 2.8 7 2 8 2z',
  axe: 'M3 14.5 9.2 5.4 7.6 3.8 9.5 1.5l5 5-2.3 1.9-1.6-1.6L4.5 16z',
  hammer: 'M2 3h8l2 2v2H9.5v8h-2V7H2z',
  // ฟองอารมณ์ (CAST_AND_TOWN 5.1)
  note: 'M6 2h7v2.2H8V11a2.5 2.5 0 1 1-2-2.45z',
  dots: 'M2.5 6.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm5.5 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm5.5 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z',
  sweat: 'M8 1.5c2.2 3 4 5.4 4 7.6a4 4 0 0 1-8 0c0-2.2 1.8-4.6 4-7.6z',
  anger: 'M3 2h2v3H2V3zm8 0h2l1 1v2h-3zM2 11h3v3H3l-1-1zm9 0h3v2l-1 1h-2zM6.5 6.5h3v3h-3z',
  surprise: 'M6.8 1.5h2.4l-.5 8.5H7.3zM8 11.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z',
  rod: 'M2 15 13 2l1 1L4 15zM14 3v7a2 2 0 0 1-4 0h1.2a.8.8 0 0 0 1.6 0V3z',
  gate: 'M2 2h2v12H2zm10 0h2v12h-2zM4 4h8v2H4zm0 4h8v2H4z',
  hand: 'M6 1.5a1.2 1.2 0 0 1 2.4 0V7l.6-.3V3.2a1.1 1.1 0 0 1 2.2 0v4l.5-.1V5a1.1 1.1 0 0 1 2.2 0v5.2c0 3-2 5.3-5 5.3-2.4 0-3.6-1-4.9-3.2L2.2 9.3a1.2 1.2 0 0 1 2-1.3L6 10z',
} as const
export type IconName = keyof typeof ICON_PATHS

/** เปลี่ยนรูปของไอคอนที่มีอยู่ (ใช้กับปุ่มที่ไอคอนเปลี่ยนตามบริบท) */
export function setIcon(svg: SVGSVGElement, name: IconName, color = 'currentColor'): void {
  if (svg.dataset.icon === name && svg.dataset.color === color) return
  svg.dataset.icon = name
  svg.dataset.color = color
  const p = svg.firstElementChild!
  p.setAttribute('d', ICON_PATHS[name])
  p.setAttribute('fill', color)
}

const grids = new Map<string, string>()
/** เส้นโค้งของไอคอน → ช่องสี่เหลี่ยมบนตาราง 16×16 (ไอคอนพิกเซล ยังเปลี่ยนสีด้วย CSS ได้) */
function pixelPath(d: string): string {
  let out = grids.get(d)
  if (out !== undefined) return out
  const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!x || typeof Path2D === 'undefined') return d
  x.canvas.width = x.canvas.height = 16
  x.fill(new Path2D(d))
  const a = x.getImageData(0, 0, 16, 16).data
  out = ''
  for (let y = 0; y < 16; y++)
    for (let i = 0; i < 16; i++) {
      let n = 0
      while (i + n < 16 && a[(y * 16 + i + n) * 4 + 3] > 115) n++
      if (n) out += `M${i} ${y}h${n}v1h-${n}z`
      i += n
    }
  grids.set(d, out)
  return out
}

export function icon(name: IconName, color = 'currentColor'): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('viewBox', '0 0 16 16')
  svg.setAttribute('aria-hidden', 'true')
  svg.classList.add('hud-icon')
  svg.dataset.icon = name
  const p = document.createElementNS(SVG, 'path')
  p.setAttribute('d', pixelPath(ICON_PATHS[name]))
  p.setAttribute('fill', color)
  p.setAttribute('shape-rendering', 'crispEdges')
  svg.append(p)
  return svg
}

/** เป้สะพายหลังสีจริง (พิกเซล 16×16): หูหิ้ว ฝาปิดมีหัวเข็มขัด กระเป๋าหน้า และสายข้าง — ไม่ให้สับสนกับแม่กุญแจ */
const BACKPACK = [
  '.....kkkkkk.....', '....kd....dk....', '...kkkkkkkkkk...', '..klllllllllmk..', '..klllllllllmk..', '.kklllllllllmkk.', 'kdkmmmmmmmmmmkdk', 'kdkkkkkyykkkkkdk',
  'kdkbbbkyykbbdkdk', 'kdkbbbbkkbbbdkdk', 'kdkbkkkkkkkkdkdk', 'kdkbklllllmkdkdk', 'kdkbklllllmkdkdk', '.kkbkmmmmmmkdkk.', '..kdkkkkkkkkdk..', '..kkkkkkkkkkkk..',
]
const PACK_COLOR: Record<string, string> = { k: '#3a1f12', l: '#ee6a4a', m: '#b83a2c', b: '#d94f36', d: '#8f2a22', y: '#ffd45a' }
export const backpackIcon = (): SVGSVGElement => pixelArt(BACKPACK, PACK_COLOR)

function pixelArt(rows: readonly string[], colors: Record<string, string>): SVGSVGElement {
  const svg = icon('bag')
  svg.replaceChildren(
    ...Object.entries(colors).map(([key, color]) => {
      const p = document.createElementNS(SVG, 'path')
      p.setAttribute('fill', color)
      p.setAttribute('shape-rendering', 'crispEdges')
      p.setAttribute('d', rows.flatMap((row, y) => [...row].map((c, x) => (c === key ? `M${x} ${y}h1v1h-1z` : ''))).join(''))
      return p
    }),
  )
  return svg
}

/** หน้าล้า 3 ระดับ (พิกเซล 16×16): ตาปรือ → ตาหลับเหงื่อหยด → ตากากบาทอ้าปาก — ต่างกันที่หน้าตาด้วย ไม่ใช่สีอย่างเดียว */
const TIRED = [
  [
    '................', '....kkkkkkkk....', '...kffffffffk...', '..kffffffffffk..', '.kffffffffffffk.', '.kffffffffffffk.', '.kfkkkffffkkkfk.', '.kffkkffffkkffk.',
    '.kffffffffffffk.', '.kffffffffffffk.', '.kffffkkkkffffk.', '.kffffffffffffk.', '..kffffffffffk..', '...kffffffffk...', '....kkkkkkkk....', '................',
  ],
  [
    '.............b..', '....kkkkkkkk.bb.', '...kfffffffkbbbb', '..kffffffffkbwbb', '.kffffffffffkbb.', '.kffffffffffffk.', '.kfkffkffkffkfk.', '.kffkkffffkkffk.',
    '.kffffffffffffk.', '.kfffffkkfffffk.', '.kffffkffkffffk.', '.kffffffffffffk.', '..kffffffffffk..', '...kffffffffk...', '....kkkkkkkk....', '................',
  ],
  [
    '.b...........b..', 'bb..kkkkkkkk.bb.', 'bbbkfffffffkbbbb', 'bwkffffffffkbwbb', '.kffffffffffkbb.', '.kfkfkffffkfkfk.', '.kffkffffffkffk.', '.kfkfkffffkfkfk.',
    '.kffffffffffffk.', '.kffffkkkkffffk.', '.kfffkrrrrkfffk.', '.kfffkrrrrkfffk.', '..kfffkkkkfffk..', '...kffffffffk...', '....kkkkkkkk....', '................',
  ],
] as const
const TIRED_COLOR = ['#ffd45a', '#f59a3c', '#ee5a44']
export const fatigueIcon = (level: 1 | 2 | 3): SVGSVGElement => pixelArt(TIRED[level - 1], { k: '#3a1f12', f: TIRED_COLOR[level - 1], b: '#4fb4ea', w: '#e8f8ff', r: '#8f2a22' })

/** click จากคีย์บอร์ด โปรแกรมอ่านจอ หรือ .click() — ไม่ใช่นิ้ว/เมาส์ (อย่าใช้ detail: บางเบราว์เซอร์ส่ง 0 จากนิ้วด้วย) */
export const isKeyClick = (e: MouseEvent): boolean => e.detail === 0 && !(e as PointerEvent).pointerType

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> & { testid?: string } = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const { testid, ...rest } = props
  const node = Object.assign(document.createElement(tag), rest)
  if (testid) node.dataset.testid = testid
  node.append(...children)
  return node
}
