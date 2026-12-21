// ถ่ายฉากตรวจเป็น JPEG (ใช้ทำภาพพื้นหลัง UI เช่น ฉากหลังหน้าเริ่มเกม)
// ใช้: node src/art/tools/shoot-jpg.mjs <ไฟล์ผลลัพธ์.jpg> "<path?query>" [กว้าง=844] [สูง=390] [คุณภาพ=86]
import { chromium } from '@playwright/test'

const [out, path, w = '844', h = '390', quality = '86'] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 2 })
await page.goto(`http://127.0.0.1:${process.env.ART_PORT ?? 5180}${path}`)
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60000 })
await page.waitForTimeout(900)
await page.screenshot({ path: out, type: 'jpeg', quality: Number(quality) })
console.log(out)
await browser.close()
