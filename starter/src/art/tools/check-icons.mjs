import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
const ids = [...readFileSync(process.argv[2], 'utf8').matchAll(/^\| icons \| (\S+) \|/gm)].map((m) => m[1])
const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 })).newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto(`http://127.0.0.1:5180/?review=icons&size=32&ids=${ids.join(',')}`)
await page.waitForFunction(() => window.__icons?.ready, null, { timeout: 180000 })
await page.waitForTimeout(500)
await page.screenshot({ path: process.argv[3] })
console.log(JSON.stringify(await page.evaluate(() => window.__icons)), errors.slice(0, 3))
await browser.close()
