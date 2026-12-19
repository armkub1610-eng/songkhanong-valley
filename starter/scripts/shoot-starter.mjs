// ถ่ายภาพ starter/ มุมเดียวกับ scripts/shoot-original.mjs — ต้องเปิด dev server ไว้ก่อน (npm run dev)
// ใช้: node scripts/shoot-starter.mjs <outDir> [w] [h]
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

const out = path.resolve(process.argv[2] ?? '../docs/shots/parity')
const width = Number(process.argv[3] ?? 844)
const height = Number(process.argv[4] ?? 390)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await page.goto('http://127.0.0.1:5173/')
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60000 }).catch(() => {})
await page.waitForTimeout(2500)
const tag = `${width}x${height}`
await page.screenshot({ path: path.join(out, `starter-${tag}-01-start.png`) })
await page.keyboard.down('KeyW')
await page.waitForTimeout(2500)
await page.keyboard.up('KeyW')
await page.waitForTimeout(600)
await page.screenshot({ path: path.join(out, `starter-${tag}-02-walk.png`) })
const s = await page.evaluate(() => window.__valley?.snapshot())
console.log(JSON.stringify({ fps: s?.fps, render: s?.render, missing: s?.missingAssets, errors }, null, 1))
await browser.close()
