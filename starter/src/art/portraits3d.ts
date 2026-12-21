// รูปหน้าในกล่องบทสนทนาของตัวละครทุกคน (หมวด portraits ของ docs/ASSETS.md) ระดับ "ดีพอใช้"
//  - คนที่มีรูป 2D ของ GPT แล้ว (src/art/portraits/*.webp): ใช้รูปนั้น (bust = true ภาพครึ่งตัวพร้อมใช้)
//  - คนที่ยังไม่มี: เรนเดอร์จากโมเดล 3D ของตัวละครพร้อมสีหน้า (bust = false ภาพเต็มตัว → ให้ UI ขยาย 165% ชิดบน ดู portraitStyle)
// ใช้: const p = portraitFor('natee', 'smile'); element.style.cssText += portraitStyle(p)
import * as assets from '../assets/registry'
import { renderIcon } from '../assets/icons'
import type { Expression } from '../assets/portraits'

export interface Portrait {
  url: string
  /** true = ภาพครึ่งตัว 2D พร้อมใช้ · false = ภาพเต็มตัวจากโมเดล 3D (ต้องขยายให้เห็นแค่หัวไหล่) */
  bust: boolean
}

const cache = new Map<string, Portrait | undefined>()

export function portraitFor(id: string, expression: Expression = 'normal', pixels = 384): Portrait | undefined {
  const key = `${id}/${expression}@${pixels}`
  if (cache.has(key)) return cache.get(key)
  let out: Portrait | undefined
  const flat = assets.portrait(id, expression)
  if (flat) out = { url: flat, bust: true }
  else if (typeof document !== 'undefined' && assets.has('characters', id)) {
    const model = assets.make('characters', id)
    if (!assets.isPlaceholder(model)) {
      assets.setExpression(model, expression)
      const url = renderIcon(model, pixels, { yaw: 0.35 })
      if (url) out = { url, bust: false }
    }
    assets.dispose(model)
  }
  cache.set(key, out)
  return out
}

/** CSS พื้นหลังของกรอบรูปหน้า (กรอบสี่เหลี่ยมจัตุรัส) */
export function portraitStyle(p: Portrait): string {
  return p.bust
    ? `background:url("${p.url}") center/contain no-repeat;`
    : `background:url("${p.url}") 50% 0%/165% no-repeat;`
}
