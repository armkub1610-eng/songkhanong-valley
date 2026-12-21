// หน้าครัว: สูตรที่รู้ ทดลองสูตร ตู้เก็บของ — รับข้อมูลที่คำนวณแล้ว ไม่แตะสถานะเกม
import { MAX_INGREDIENTS, type Recipe } from '../data/home'
import { el } from './icons'

export interface RecipeRow {
  recipe: Recipe
  icon: string
  /** "ไข่ 1 · พริก 0" */
  needs: string
  /** ข้อความเมื่อยังทำไม่ได้ (null = ทำได้เลย) */
  blocked: string | null
}
export function renderRecipes(body: HTMLElement, rows: RecipeRow[], total: number, onCook: (r: Recipe) => void): void {
  body.append(el('p', { textContent: `รู้แล้ว ${rows.length}/${total} สูตร`, testid: 'recipe-count' }))
  for (const row of [...rows].sort((a, b) => Number(!!a.blocked) - Number(!!b.blocked))) {
    const b = el('button', { type: 'button', textContent: 'ทำ', testid: `cook-${row.recipe.id}` })
    b.dataset.afford = row.blocked ? '0' : '1'
    b.addEventListener('click', () => onCook(row.recipe))
    body.append(
      el('div', { className: 'hud-card' }, [
        el('img', { src: row.icon, alt: '', className: 'hud-pic' }),
        el('div', {}, [el('b', { textContent: row.recipe.name }), el('br'), el('small', { textContent: `${row.needs} · พลัง +${row.recipe.energy}${row.blocked ? ` · ${row.blocked}` : ''}` })]),
        b,
      ]),
    )
  }
}

export interface Pick {
  id: string
  name: string
  icon: string
  count: number
}
/** ช่องของให้แตะเลือก */
export function renderPicks(body: HTMLElement, items: Pick[], picked: string[], prefix: string, empty: string, onTap: (id: string) => void): void {
  if (!items.length) return body.append(el('p', { textContent: empty }))
  body.append(
    el(
      'div',
      { className: 'hud-panel-row' },
      items.map((i) => {
        const b = el('button', { type: 'button', className: 'hud-slot', testid: `${prefix}-${i.id}` }, [el('img', { src: i.icon, alt: '', className: 'hud-pic' }), el('small', { textContent: `${i.name} ×${i.count}` })])
        if (picked.includes(i.id)) b.dataset.selected = '1'
        b.addEventListener('click', () => onTap(i.id))
        return b
      }),
    ),
  )
}
export const togglePick = (picked: string[], id: string): string[] => (picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id].slice(-MAX_INGREDIENTS))
