// หน้าถ่าย sprite sheet — ?review=sprites&id=playerb (ไม่ใส่ id = ทุกชุด) · window.__sprites.sheets = [{ id, dataUrl, meta }]
// ใช้คู่กับ node src/art/tools/bake-sprites.mjs ที่บันทึกผลลง src/assets/sprites/
import { bakeSheet, type SheetMeta } from '../sprites/bake'
import { SHEET_SPECS } from '../sprites/sets'

declare global {
  interface Window {
    __sprites?: { sheets: { id: string; dataUrl: string; meta: SheetMeta }[] }
  }
}

export function startSpriteReview(): void {
  const q = new URLSearchParams(location.search)
  const ids = q.get('id')?.split(',') ?? Object.keys(SHEET_SPECS)
  document.querySelector<HTMLElement>('#hud')?.setAttribute('hidden', '')
  document.querySelector<HTMLElement>('#boot')?.setAttribute('hidden', '')
  document.querySelector<HTMLElement>('#scene')?.setAttribute('hidden', '')
  const page = document.createElement('div')
  page.style.cssText = 'position:fixed;inset:0;overflow:auto;background:#7fbf5a;padding:8px;display:flex;flex-direction:column;gap:8px;align-items:flex-start'
  document.body.append(page)
  const sheets: { id: string; dataUrl: string; meta: SheetMeta }[] = []
  for (const id of ids) {
    const spec = SHEET_SPECS[id]
    if (!spec) continue
    const { canvas, meta } = bakeSheet(spec)
    canvas.style.cssText = `zoom:${q.get('zoom') ?? 2};flex:none;image-rendering:pixelated`
    page.append(canvas)
    sheets.push({ id, dataUrl: canvas.toDataURL('image/webp', 1), meta })
  }
  window.__sprites = { sheets }
  document.documentElement.dataset.ready = '1'
}
