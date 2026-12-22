// ป้ายชื่อทุกแบบ: วรรณยุกต์เหนือสระอยู่ในกล่อง ไม่ทับขอบ
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { openGame, shotsRoot } from './helpers'

test('วรรณยุกต์และสระล่างของทุกชื่ออยู่ในกล่องป้าย', async ({ page }, info) => {
  await openGame(page, '?time=9:00&weather=sun', '')
  const bad = await page.evaluate(async () => {
    const { VILLAGERS } = (await import(/* @vite-ignore */ '/src/data/villagers.ts' as string)) as { VILLAGERS: { name: string }[] }
    const names = [...VILLAGERS.map((v) => v.name), 'พี่ปุ๋ย', 'ญี่ปุ่น', 'ฟื้น']
    const hosts: [string, (n: string) => HTMLElement][] = [
      ['world-label', (n) => { const e = document.createElement('div'); e.className = 'world-label'; e.textContent = n; document.querySelector('#labels')!.append(e); return e }],
      ['hud-toast', (n) => { const e = document.createElement('div'); e.className = 'hud-toast'; e.textContent = n; document.querySelector('#hud')!.append(e); return e }],
      ['hud-dialogue', (n) => { const d = document.createElement('div'); d.className = 'hud-dialogue'; const t = document.createElement('div'); t.className = 'hud-dialogue-name'; const e = document.createElement('b'); e.textContent = n; t.append(e); d.append(t); document.querySelector('#hud')!.append(d); return e }],
    ]
    await document.fonts.ready
    const c = document.createElement('canvas').getContext('2d')!
    const out: string[] = []
    for (const [kind, make] of hosts)
      for (const n of names) {
        const e = make(n)
        const cs = getComputedStyle(e)
        c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
        const m = c.measureText(n)
        // เส้นฐานจริง: กล่องศูนย์สูงที่วางบนเส้นฐาน
        const mark = document.createElement('span')
        mark.style.cssText = 'display:inline-block;width:0;height:0'
        e.append(mark)
        const box = (kind === 'hud-dialogue' ? e.parentElement! : e).getBoundingClientRect()
        const base = mark.getBoundingClientRect().bottom
        const [top, bottom] = [base - m.actualBoundingBoxAscent - box.top, box.bottom - base - m.actualBoundingBoxDescent]
        if (top < 1 || bottom < 0) out.push(`${kind} ${n}: บน ${top.toFixed(1)} ล่าง ${bottom.toFixed(1)}`)
        ;(kind === 'hud-dialogue' ? e.closest('.hud-dialogue')! : e).remove()
      }
    const sheet = document.createElement('div')
    sheet.style.cssText = 'position:fixed;inset:0;background:#7a9a50;z-index:99999;display:flex;flex-wrap:wrap;gap:9px;padding:8px;align-content:flex-start'
    for (const n of names) { const e = hosts[0][1](n); e.style.position = 'relative'; sheet.append(e) }
    document.querySelector('#labels')!.append(sheet)
    return out
  })
  if (info.project.name === 'mobile-landscape') await page.screenshot({ path: path.join(shotsRoot, 'review/name-labels.png') })
  expect(bad).toEqual([])
})
