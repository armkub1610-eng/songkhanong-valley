// วางภาพต้นฉบับ (ซ้าย) คู่กับ starter (ขวา) เป็นภาพเดียวใน docs/shots/parity/ — ใช้: node scripts/compose-parity.mjs
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const dir = path.resolve('../docs/shots/parity')
const b64 = (f) => `data:image/png;base64,${readFileSync(path.join(dir, f)).toString('base64')}`
const browser = await chromium.launch({ channel: 'msedge' })
for (const [tag, w] of [['1280x720', 1280], ['844x390', 844]])
  for (const shot of ['01-start', '02-walk']) {
    const page = await browser.newPage({ viewport: { width: w * 2 + 36, height: 100 } })
    await page.setContent(`<body style="margin:0;background:#17332b;font:600 18px sans-serif;color:#fff">
      <div style="display:flex;gap:12px;padding:12px">
        <figure style="margin:0"><figcaption style="padding:0 0 8px">ต้นฉบับ dist/ · ${tag}</figcaption><img width="${w}" src="${b64(`original-${tag}-${shot}.png`)}"></figure>
        <figure style="margin:0"><figcaption style="padding:0 0 8px">starter/ · ${tag}</figcaption><img width="${w}" src="${b64(`starter-${tag}-${shot}.png`)}"></figure>
      </div></body>`)
    await page.screenshot({ path: path.join(dir, `compare-${tag}-${shot}.png`), fullPage: true })
    await page.close()
  }
await browser.close()
console.log('compare-*.png →', dir)
