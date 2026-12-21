// ทำภาพ UI เป็นพิกเซล: ย่อ SVG ต้นแบบ → ปัดสีเข้าพาเลตของเกม → PNG ขนาดพิกเซลจริง (แสดงด้วย CSS image-rendering: pixelated)
// และถ่ายฉากหลังหน้าเริ่มเกมที่ความละเอียดพิกเซลจริง 563×260
// ใช้: node src/art/tools/pixelate-ui.mjs [port=5180]   (ต้องเปิด dev server ฝั่งงานภาพไว้ก่อน)
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const port = Number(process.argv[2] ?? 5180)
const ui = new URL('../../assets/ui/', import.meta.url)
const JOBS = [
  ['logo', 256, 120],
  ['summary-bg', 32, 32, false], // พื้นพาสเทล: ไม่ปัดเข้าพาเลต (พาเลตของฉากไม่มีเขียวอ่อน)
]

const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
const page = await browser.newPage({ viewport: { width: 563, height: 260 }, deviceScaleFactor: 1 })
await page.goto(`http://127.0.0.1:${port}/?review=look&scene=title&t=1`)
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60000 })
await page.waitForTimeout(900)
// เขียนไฟล์ทั้งหมดตอนท้าย: เขียนระหว่างทางทำให้ vite โหลดหน้าใหม่กลางคัน
const files = [['title-bg', await page.screenshot()]]
for (const [name, w, h, quantize = true] of JOBS) {
  const svg = readFileSync(new URL(`${name}.svg`, ui), 'utf8')
  const base64 = await page.evaluate(async ({ svg, w, h, quantize }) => {
    const { quantizePixels } = await import('/src/art/pixel.ts')
    const image = new Image()
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    await image.decode()
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.imageSmoothingQuality = 'high'
    g.drawImage(image, 0, 0, w, h)
    const d = g.getImageData(0, 0, w, h)
    if (quantize) quantizePixels(d.data)
    g.putImageData(d, 0, 0)
    return c.toDataURL('image/png').split(',')[1]
  }, { svg, w, h, quantize })
  files.push([name, Buffer.from(base64, 'base64')])
}
await browser.close()
for (const [name, bytes] of files) writeFileSync(new URL(`${name}.png`, ui), bytes)
console.log('ok')
