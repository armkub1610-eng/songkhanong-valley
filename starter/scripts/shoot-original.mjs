// เปิดเกมต้นฉบับ (dist/) แล้วถ่ายภาพไว้เทียบ — ใช้: node scripts/shoot-original.mjs <outDir> [w] [h]
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

const out = path.resolve(process.argv[2] ?? '../docs/shots/parity')
const width = Number(process.argv[3] ?? 844)
const height = Number(process.argv[4] ?? 390)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)))
await page.goto('http://127.0.0.1:8000/dist/')
await page.waitForTimeout(6000)
const tag = `${width}x${height}`
await page.screenshot({ path: path.join(out, `original-${tag}-00-first.png`) })
console.log('dialog:', (await page.locator('dialog').innerText().catch(() => '')).slice(0, 600))
console.log('aside:', (await page.locator('aside').innerText().catch(() => '')).slice(0, 400))
console.log('footer:', (await page.locator('footer').innerText().catch(() => '')).slice(0, 400))
console.log('buttons:', await page.locator('dialog button').allInnerTexts().catch(() => []))
await page.getByRole('button', { name: 'เริ่มดูแลสวน' }).click()
await page.waitForTimeout(2500)
console.log('dialog2:', (await page.locator('dialog[open]').innerText().catch(() => '')).slice(0, 300))
await page.screenshot({ path: path.join(out, `original-${tag}-01-start.png`) })
// เดินขึ้นไปทางแปลง/บ้าน แล้วถ่ายอีกมุม
await page.keyboard.down('KeyW')
await page.waitForTimeout(2500)
await page.keyboard.up('KeyW')
await page.waitForTimeout(600)
await page.screenshot({ path: path.join(out, `original-${tag}-02-walk.png`) })
await browser.close()
