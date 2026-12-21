// วางภาพแบบ (ซ้าย) กับภาพจากเกม (ขวา) เคียงกันเป็นไฟล์เดียว
// ใช้: node src/art/tools/compare.mjs <concept.png> <ingame.png> <out.png>
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'

const [concept, ingame, out] = process.argv.slice(2)
const uri = (file) => `data:image/png;base64,${readFileSync(file).toString('base64')}`
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 2048, height: 683 } })
await page.setContent(`<body style="margin:0;display:flex;background:#222"><img src="${uri(concept)}" style="width:50%;height:683px;object-fit:cover"><img src="${uri(ingame)}" style="width:50%;height:683px;object-fit:cover"></body>`)
await page.waitForFunction(() => [...document.images].every((i) => i.complete))
await page.screenshot({ path: out })
await browser.close()
console.log(out)
