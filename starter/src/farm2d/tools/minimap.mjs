// ภาพแผนที่ย่อ: ถ่ายฉากจริงทั้งโซน 4 ฤดู ย่อเหลือกว้าง 360 px → src/ui/minimap-art/<โซน>-<ฤดู>.webp
// รันใหม่เมื่อย้ายอาคาร/ถนน: เปิด vite ไว้ก่อน แล้ว node src/farm2d/tools/minimap.mjs [port] [ที่อยู่ chrome]
import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'

const [port = '5173', chrome] = process.argv.slice(2)
const ZONES = ['z01-farm', 'z02-riverside', 'z05-nipa-forest', 'z07-ranch', 'z08-mudflat']
const browser = await chromium.launch({ ...(chrome ? { executablePath: chrome } : { channel: 'msedge' }), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--no-proxy-server'] })
/** เขียนไฟล์ทีเดียวตอนจบ: เขียนระหว่างถ่าย vite จะรีโหลดหน้าเกม */
const made = []
for (const zone of ZONES) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
  await page.goto(`http://127.0.0.1:${port}/?zone=${zone}&time=11:00&weather=sun`)
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60000 })
  await page.evaluate(() => { for (const id of ['hud', 'labels']) document.getElementById(id).style.display = 'none'; window.__valley.flat().overview(true) })
  for (const [i, season] of ['spring', 'summer', 'autumn', 'winter'].entries()) {
    await page.evaluate((d) => { window.__valley.setDay(d); window.__valley.setHour(11) }, i * 30 + 3)
    await page.waitForTimeout(season === "winter" ? 9000 : 5000)
    await page.waitForFunction(() => { const s = window.__valley.flat().stats(); return s.chunks >= s.chunksAll }, null, { timeout: 60000 })
    await page.waitForTimeout(400)
    const shot = (await page.screenshot()).toString('base64')
    const url = await page.evaluate(async ({ shot, box }) => {
      const img = new Image(); img.src = `data:image/png;base64,${shot}`; await img.decode()
      // ฉากอยู่กลางจอแนวนอน ชิดบน ตัดขอบว่างออกตามสัดส่วนโซน
      const [w, h] = box, k = Math.min(img.width / w, img.height / h), sw = w * k, sh = h * k
      const c = document.createElement('canvas'); c.width = 360; c.height = Math.round((360 * h) / w)
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'
      g.filter = 'saturate(1.12) contrast(1.06)'
      g.drawImage(img, (img.width - sw) / 2, 0, sw, sh, 0, 0, c.width, c.height)
      return c.toDataURL('image/webp', 0.76)
    }, { shot, box: await page.evaluate(() => { const s = window.__valley.flat().stats(); return [s.width, s.height] }) })
    made.push([`${zone}-${season}.webp`, Buffer.from(url.split(',')[1], 'base64')])
    
  }
  console.log(zone, JSON.stringify(await page.evaluate(() => window.__valley.flat().stats())).slice(0, 160))
  await page.close()
}
await browser.close()
for (const [name, data] of made) writeFileSync(new URL(`../../ui/minimap-art/${name}`, import.meta.url), data)
