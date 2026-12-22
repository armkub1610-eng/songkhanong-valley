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
  farm: ['z01-farm', [['home', -1.3, 1, 10], ['barn', -21, 1.4, 16.8], ['west', -39, 0.6, 10], ['south', 1, 31, 10]]],
  town: ['z02-riverside', [['gate', 39, -5.5, 10], ['apple', 0.6, 5.4, 10], ['kitchen', 0, 16, 17.4], ['library', -33, -5, 10], ['hall', 16.8, 16, 10], ['church', -36, 16.4, 20]]],
  plaza: ['z03-plaza', [['centre', 0, 5, 10], ['market', 22, 3.4, 10], ['harold', -22, 4, 16.8], ['stairs', 0, 17, 10]]],
  hill: ['z05-nipa-forest', [['spring', -13, 2.6, 10], ['mine', 3.4, 1, 10], ['bridge', 17, 4, 10], ['south', -5, 15, 16.8]]],
  forest: ['z04-forest', [['bridge', -22, 2, 10], ['meadow', 14, -5, 10], ['carpenter', 7, 15.8, 10], ['stumps', 21.6, 9, 16.8]]],
  mountain: ['z06-mountain', [['foot', 20, 14, 10], ['lake', -4, 5.4, 10], ['cave', 9, 4, 10], ['summit', -2, -13, 16.8], ['view', 16, -12.6, 10]]],
  ranch: ['z07-ranch', [['barns', -6, -6.6, 10], ['arena', 26, 2.4, 16.8], ['coop', -22, 3, 10], ['bridge', 38, 2.4, 10], ['north', 1.6, -12, 10]]],
  beach: ['z08-mudflat', [['shop', -11, -1.4, 10], ['pier', -9, 11, 17], ['stairs', 1.5, -14, 10], ['boat', 3, 12, 10]]],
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
