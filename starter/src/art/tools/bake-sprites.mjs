// ถ่าย sprite sheet ทุกชุดแล้วบันทึกลง src/assets/sprites/<id>.webp + <id>.json
// ใช้: node src/art/tools/bake-sprites.mjs [all | id,id,...] [port=5180]   (ต้องเปิด dev server ฝั่งงานภาพไว้ก่อน)
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'

const ids = process.argv[2] && process.argv[2] !== 'all' ? `&id=${process.argv[2]}` : ''
const port = Number(process.argv[3] ?? 5180)
const outDir = new URL('../../assets/sprites/', import.meta.url)
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto(`http://127.0.0.1:${port}/?review=sprites${ids}`)
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 })
const sheets = await page.evaluate(() => window.__sprites.sheets)
for (const s of sheets) {
  const bytes = Buffer.from(s.dataUrl.split(',')[1], 'base64')
  writeFileSync(new URL(`${s.id}.webp`, outDir), bytes)
  writeFileSync(new URL(`${s.id}.json`, outDir), JSON.stringify(s.meta, null, 1) + '\n')
  console.log(s.id, `${s.meta.cols}x${s.meta.rows} ช่อง`, `${s.meta.cols * s.meta.cell}x${s.meta.rows * s.meta.cell}px`, `${(bytes.length / 1024).toFixed(0)} KB`)
}
if (errors.length) console.log('errors', errors.slice(0, 5))
await browser.close()
