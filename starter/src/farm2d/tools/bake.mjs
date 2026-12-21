// ถ่าย sprite sheet ตัวละคร/สัตว์ของฟาร์ม 2D แล้วบันทึกลง src/farm2d/assets/actors/<id>.webp (ไม่เสียรายละเอียด) + <id>.json
// ใช้: node src/farm2d/tools/bake.mjs [all | id,id,...] [port=5180] [preview.png]   (ต้องเปิด dev server ไว้ก่อน)
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'

const ids = process.argv[2] && process.argv[2] !== 'all' ? `&id=${process.argv[2]}` : ''
const port = Number(process.argv[3] ?? 5180)
const outDir = new URL('../assets/actors/', import.meta.url)
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto(`http://127.0.0.1:${port}/?review=bake2d${ids}`)
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 })
const sheets = await page.evaluate(() => window.__bake2d)
for (const s of sheets) {
  const bytes = Buffer.from(s.dataUrl.split(',')[1], 'base64')
  writeFileSync(new URL(`${s.id}.webp`, outDir), bytes)
  writeFileSync(new URL(`${s.id}.json`, outDir), JSON.stringify(s.meta) + '\n')
  console.log(s.id, `${s.meta.cols}x${s.meta.rows}`, `สูง ${s.meta.height}px`, `${(bytes.length / 1024).toFixed(0)} KB`)
}
if (process.argv[4]) await page.screenshot({ path: process.argv[4] })
if (errors.length) console.log('errors', errors.slice(0, 5))
await browser.close()
