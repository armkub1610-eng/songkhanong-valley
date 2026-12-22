// ภาพตรวจแผนที่ v5 ของหนึ่งโซน: ภาพเต็มโซนและ 844×390 ทั้ง 4 ฤดูกับกลางคืน → docs/shots/review/map-v5/<โซน>/ (jpg)
// ใช้: node src/farm2d/tools/v5shots.mjs <โซน> [โฟลเดอร์] [port] · ต้องเปิด vite ไว้ก่อน · จุดยืนอยู่ใน tour-spots.mjs
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { ZONES } from './tour-spots.mjs'

const [zoneKey, dir = `../docs/shots/review/map-v5/${process.argv[2]}`, port = '5180'] = process.argv.slice(2)
const [zone, spots] = ZONES[zoneKey]
mkdirSync(dir, { recursive: true })
/** วันธรรมดาที่ไม่มีงาน: [ชื่อ, วัน, ชั่วโมง] */
const LOOKS = [['spring', 1, 10], ['summer', 32, 10], ['autumn', 62, 10], ['winter', 95, 10], ['night', 1, 21]]
const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
const chunks = (page) => page.waitForFunction(() => { const s = window.__valley.flat().stats(); return s.chunks >= s.chunksAll }, null, { timeout: 60000 })
const queue = [...LOOKS]
const work = async () => {
  for (let look; (look = queue.shift()); ) {
    const [name, day, hour] = look
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true })
    page.on('pageerror', (e) => console.log(name, 'pageerror', String(e)))
    await page.goto(`http://127.0.0.1:${port}/?zone=${zone}&time=10:00&weather=sun`)
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1' && window.__valley.flat?.()?.stats().chunks > 6, null, { timeout: 60000 })
    await page.evaluate(([d, h]) => { window.__valley.setDay(d); window.__valley.setHour(h) }, [day, hour])
    await page.waitForTimeout(name === 'spring' || name === 'night' ? 800 : 3500)
    for (const [spot, x, z] of name === 'spring' ? spots : spots.slice(0, 2)) {
      await page.evaluate(([x, z, h]) => { window.__valley.flat().zoomTo(-1, false); window.__valley.setHour(h); window.__valley.teleport(x, z) }, [x, z, hour])
      await chunks(page).catch(() => console.log(name, spot, 'พื้นโหลดไม่ครบ'))
      await page.waitForTimeout(1200)
      await page.screenshot({ path: join(dir, `${name}-${spot}.jpg`), quality: 84, type: 'jpeg' })
    }
    await page.setViewportSize({ width: 1600, height: 1000 })
    await page.evaluate(() => { for (const id of ['hud', 'labels']) document.getElementById(id).style.display = 'none'; window.__valley.flat().overview(true) })
    await page.waitForTimeout(300)
    await chunks(page)
    await page.waitForTimeout(400)
    await page.screenshot({ path: join(dir, `full-${name}.jpg`), quality: 84, type: 'jpeg' })
    await page.close()
  }
}
await Promise.all([work(), work(), work()])
await browser.close()
