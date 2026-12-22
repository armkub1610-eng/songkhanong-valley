// ถ่ายภาพเกมจริงโซนละ 2–4 ภาพ (844×390) หรือแผนที่เต็มโซนไว้ตรวจผัง
// ใช้: node src/farm2d/tools/tour.mjs <โฟลเดอร์> [map] [port] [only=farm,town] [day=96] · ต้องเปิด vite ไว้ก่อน
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const args = process.argv.slice(2)
const out = args[0]
const map = args.includes('map')
const port = args.find((a) => /^\d+$/.test(a)) ?? '5180'
const only = args.find((a) => a.startsWith('only='))?.slice(5).split(',')
/** day=96 = ถ่ายฤดูอื่น (30 วันต่อฤดู: 0 ผลิ 30 ร้อน 60 ร่วง 90 หนาว) */
const day = args.find((a) => a.startsWith('day='))?.slice(4)
/** โซน → จุดยืน [ชื่อ, x, z, ชั่วโมง] */
const ZONES = {
  farm: ['z01-farm', [['home', -1.3, 1, 10], ['barn', -21, 1.4, 16.8]]],
  town: ['z02-riverside', [['square', -1, 6, 10], ['church', 26, -6.6, 17.4], ['gardens', -24.9, 1.2, 10], ['quay', -20, 23.6, 10]]],
  hill: ['z05-nipa-forest', [['stream', -3, 2.6, 10], ['pond', -14, 14.6, 10], ['spring', 10.4, 3, 10], ['summit', -21, -1, 10]]],
  ranch: ['z07-ranch', [['barns', -6, -6.6, 10], ['arena', 26, 1, 16.8], ['store', -22, 4, 10], ['pasture', 13, 8, 10]]],
  beach: ['z08-mudflat', [['shop', -11, -1.4, 10], ['pier', 3, 9, 17], ['mud', 19.4, 1, 10], ['sand', -14.6, 7.4, 10]]],
}
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
await Promise.all(Object.entries(ZONES).filter(([k]) => !only || only.includes(k)).map(async ([key, [zone, spots]]) => {
  const page = await browser.newPage(map ? { viewport: { width: 1600, height: 1000 } } : { viewport: { width: 844, height: 390 }, hasTouch: true })
  page.on('pageerror', (e) => console.log(key, 'pageerror', String(e)))
  await page.goto(`http://127.0.0.1:${port}/?zone=${zone}&time=10:00&weather=sun`)
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1' && window.__valley.flat?.()?.stats().chunks > 6, null, { timeout: 60000 })
  if (day) {
    await page.evaluate((d) => window.__valley.setDay(d), +day)
    await page.waitForTimeout(5000)
  }
  if (map) {
    await page.evaluate(() => { document.querySelector('#hud').style.display = 'none'; window.__valley.flat().overview(true) })
    await page.waitForFunction(() => { const s = window.__valley.flat().stats(); return s.chunks >= s.chunksAll }, null, { timeout: 60000 })
    await page.waitForTimeout(500)
    await page.screenshot({ path: join(out, `${key}-map.png`) })
  } else for (const [name, x, z, hour] of spots) {
    await page.evaluate(([x, z, hour]) => { window.__valley.flat().zoomTo(-1, false); window.__valley.setHour(hour); window.__valley.teleport(x, z) }, [x, z, hour])
    // พื้นวาดใน worker: รอครบทุกแผ่นก่อนถ่าย
    await page.waitForFunction(() => { const s = window.__valley.flat().stats(); return s.chunks >= s.chunksAll }, null, { timeout: 60000 }).catch(() => console.log(key, name, 'พื้นโหลดไม่ครบ'))
    await page.waitForTimeout(1600)
    await page.screenshot({ path: join(out, `${key}-${name}.png`) })
  }
  await page.close()
}))
await browser.close()
