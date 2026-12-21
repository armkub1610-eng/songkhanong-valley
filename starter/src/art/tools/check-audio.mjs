import { chromium } from '@playwright/test'
const browser = await chromium.launch({ channel: 'msedge' })
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 })).newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto('http://127.0.0.1:5180/?review=audio')
await page.waitForFunction(() => window.__audio?.ready, null, { timeout: 60000 })
await page.screenshot({ path: process.argv[2] })
const items = await page.evaluate(() => window.__audio.items)
console.log(items.map((i) => `${i.kind}/${i.id} ${i.seconds}s peak ${i.peak}`).join('\n'))
console.log('bad:', items.filter((i) => i.peak < 0.02 || i.peak > 1).map((i) => i.id), errors)
await browser.close()
