// ถ่ายในห้องจริงทีละห้อง (เข้าทางประตูเหมือนผู้เล่น) · ใช้: node src/farm2d/tools/rooms-tour.mjs <โฟลเดอร์> temple,florist ["day=4&time=15:00"] · ต้องเปิด vite 5180 ไว้ก่อน
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const [out, list, when = 'day=4&time=11:00'] = process.argv.slice(2)
const ZONE = { carpenter: 'z05-nipa-forest', lotus: 'z05-nipa-forest', mine: 'z05-nipa-forest', ranch: 'z07-ranch', coop: 'z07-ranch', beach: 'z08-mudflat', boat: 'z08-mudflat' }
mkdirSync(out, { recursive: true })
const todo = list.split(',')
const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
await Promise.all([0, 1].map(async () => {
  for (let id; (id = todo.shift());) {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true })
    page.on('pageerror', (e) => console.log(id, 'pageerror', String(e)))
    try {
      await page.goto(`http://127.0.0.1:5180/?${when}&weather=sun&zone=${ZONE[id] ?? 'z02-riverside'}`)
      await page.waitForFunction(() => document.documentElement.dataset.ready === '1' && window.__valley.flat?.()?.stats().chunks > 6, null, { timeout: 30000 })
      // ลิงก์เลือกวันได้แค่ฤดูแรก ฤดูอื่นตั้งวันในเกม
      await page.evaluate(([d, h]) => { window.__valley.setDay(d); window.__valley.setHour(h) }, [+/day=(\d+)/.exec(when)[1], +/time=(\d+)/.exec(when)[1]])
      await page.waitForTimeout(1500)
      await page.evaluate((id) => { const d = window.__valley.snapshot().spots.find((m) => m.key === `door:${id}`); if (!d) throw new Error('ไม่มีประตู ' + window.__valley.snapshot().spots.map((m) => m.key).join(' ')); window.__valley.teleport(d.x, d.z + 0.5) }, id)
      await page.waitForFunction((id) => window.__valley.snapshot().target?.id === `door:${id}`, id, { timeout: 8000 })
      await page.getByTestId('btn-use').tap()
      await page.waitForFunction((id) => window.__valley.snapshot().building === id, id, { timeout: 8000 })
      await page.evaluate(() => window.__valley.flat().zoomTo(-1, false))
      await page.waitForTimeout(1800)
      await page.screenshot({ path: join(out, `${id}.png`) })
    } catch (e) { console.log(id, 'พลาด', String(e).split('\n')[0], await page.evaluate(() => JSON.stringify(window.__valley.snapshot().target))) }
    await page.close()
  }
}))
await browser.close()
