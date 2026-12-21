// หน้าถ่าย sprite sheet ของฟาร์ม 2D — ?review=bake2d&id=playerb,hen (ไม่ใส่ id = ทุกชุด) · window.__bake2d = [{ id, dataUrl, meta }]
// ใช้คู่กับ node src/farm2d/tools/bake.mjs ที่บันทึกผลลง src/farm2d/assets/actors/
import { bakeFitted, bakeSheet, fitDensity, type SheetMeta } from './bake'
import { cropSheet, fittedSpecs, PLAYER_ID } from './sets'

declare global {
  interface Window {
    __bake2d?: { id: string; dataUrl: string; meta: SheetMeta & { height: number } }[]
  }
}

export function startBake2d(): void {
  const q = new URLSearchParams(location.search)
  const specs = fittedSpecs()
  const ids = q.get('id')?.split(',') ?? [...Object.keys(specs), 'crops']
  for (const sel of ['#hud', '#boot', '#scene']) document.querySelector<HTMLElement>(sel)?.setAttribute('hidden', '')
  const page = document.createElement('div')
  page.style.cssText = 'position:fixed;inset:0;overflow:auto;background:#9ecf47;padding:8px;display:flex;flex-direction:column;gap:8px;align-items:flex-start'
  document.body.append(page)
  const person = fitDensity(specs[PLAYER_ID].spec, specs[PLAYER_ID].fit)
  const out: NonNullable<Window['__bake2d']> = []
  for (const id of ids) {
    const s = specs[id]
    if (!s && id !== 'crops') continue
    const { canvas, meta } = id === 'crops' ? (({ canvas, meta }) => ({ canvas, meta: { ...meta, height: 0 } }))(bakeSheet(cropSheet())) : bakeFitted(s.spec, s.fit ? (id.startsWith(PLAYER_ID) ? person : fitDensity(s.spec, s.fit)) : person)
    canvas.style.cssText = `zoom:${q.get('zoom') ?? 2};flex:none;image-rendering:pixelated`
    page.append(canvas)
    out.push({ id, dataUrl: canvas.toDataURL('image/webp', id === 'crops' ? 1 : 0.86), meta })
  }
  window.__bake2d = out
  document.documentElement.dataset.ready = '1'
}
