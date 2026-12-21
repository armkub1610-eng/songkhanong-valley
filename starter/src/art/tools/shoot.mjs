// ถ่ายภาพฉากตรวจด้วย Edge ของเครื่อง (GPU จริง)
// ใช้: node src/art/tools/shoot.mjs <ไฟล์ผลลัพธ์.png> "<path?query>" [กว้าง=844] [สูง=390] [port=5180]
// หลายภาพในครั้งเดียว: node src/art/tools/shoot.mjs --batch <ไฟล์ json: [[out, path, w?, h?], ...]>
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'

const args = process.argv.slice(2)
const jobs = args[0] === '--batch' ? JSON.parse(readFileSync(args[1], 'utf8')) : [[args[0], args[1], Number(args[2] ?? 844), Number(args[3] ?? 390)]]
const port = Number(process.env.ART_PORT ?? (args[0] === '--batch' ? args[2] : args[4]) ?? 5180)

const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
for (const [out, path, width = 844, height = 390] of jobs) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(`http://127.0.0.1:${port}${path}`)
  try {
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60000 })
  } catch {
    console.log('ไม่พร้อมใน 60 วิ', path, errors.slice(0, 5))
  }
  await page.waitForTimeout(900)
  await page.screenshot({ path: out })
  const info = await page.evaluate(() => JSON.stringify(window.__zone?.stats ?? window.__review?.items?.map((i) => `${i.id}:${i.source}:${i.triangles}`) ?? null))
  console.log(out, info, errors.length ? errors.slice(0, 3) : '')
  await ctx.close()
}
await browser.close()
