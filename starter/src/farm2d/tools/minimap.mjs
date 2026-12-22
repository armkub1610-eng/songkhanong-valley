// ภาพแผนที่ย่อ: ถ่ายฉากจริงทั้งโซน 4 ฤดู ย่อเหลือกว้าง 360 px → src/ui/minimap-art/<โซน>-<ฤดู>.webp
// รันใหม่เมื่อย้ายอาคาร/ถนน: เปิด vite ไว้ก่อน แล้ว node src/farm2d/tools/minimap.mjs [port] [ที่อยู่ chrome]
import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'

const [port = '5173', chrome] = process.argv.slice(2).filter((a) => !a.startsWith('only='))
const ALL = ['z01-farm', 'z02-riverside', 'z03-plaza', 'z04-forest', 'z05-nipa-forest', 'z06-mountain', 'z07-ranch', 'z08-mudflat']
/** ถ่ายเฉพาะบางโซนได้: only=z01-farm,z02-riverside */
const only = process.argv.find((a) => a.startsWith('only='))?.slice(5).split(',')
const ZONES = only ? ALL.filter((z) => only.includes(z)) : ALL
const browser = await chromium.launch({ ...(chrome ? { executablePath: chrome } : { channel: 'msedge' }), args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
/** เขียนไฟล์ทีเดียวตอนจบ: เขียนระหว่างถ่าย vite จะรีโหลดหน้าเกม */
const made = []
const queue = [...ZONES]
const work = async () => { for (let zone; (zone = queue.shift()); ) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
  await page.goto(`http://127.0.0.1:${port}/?zone=${zone}&time=11:00&weather=sun`)
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60000 })
  await page.evaluate(() => { for (const id of ['hud', 'labels']) document.getElementById(id).style.display = 'none'; window.__valley.flat().overview(true) })
  for (const [i, season] of ['spring', 'summer', 'autumn', 'winter'].entries()) {
    await page.evaluate((d) => { window.__valley.setDay(d); window.__valley.setHour(11) }, [1, 32, 62, 95][i])
    await page.waitForTimeout(1500)
    await page.waitForFunction(() => { const s = window.__valley.flat().stats(); return s.stale === 0 }, null, { timeout: 60000 })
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
} }
await Promise.all([work(), work(), work()])
await browser.close()
for (const [name, data] of made) writeFileSync(new URL(`../../ui/minimap-art/${name}`, import.meta.url), data)
