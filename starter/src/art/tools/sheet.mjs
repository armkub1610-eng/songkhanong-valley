// ถ่ายภาพหลายฉากจากหน้าตรวจแล้วเรียงเป็นแผ่นเดียว (ประหยัดจำนวนไฟล์ภาพตอนตรวจกลุ่ม)
// ใช้: node src/art/tools/sheet.mjs <out.png> <cols> <path1> <path2> ...   (แต่ละช่อง 422×195 ที่ DPR 2 = ครึ่งจอ 844×390)
import { chromium } from '@playwright/test'

const [out, colsArg, ...paths] = process.argv.slice(2)
const cols = Number(colsArg)
const port = 5180
const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 })
const shots = []
for (const p of paths) {
  const page = await ctx.newPage()
  await page.goto(`http://127.0.0.1:${port}${p}`)
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 })
  await page.waitForTimeout(300)
  shots.push((await page.screenshot()).toString('base64'))
  await page.close()
}
const rows = Math.ceil(paths.length / cols)
const sheet = await ctx.newPage()
await sheet.setViewportSize({ width: cols * 844, height: rows * 390 })
await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},844px)">${shots.map((s) => `<img src="data:image/png;base64,${s}" style="display:block">`).join('')}</body>`)
await sheet.waitForFunction(() => [...document.images].every((i) => i.complete))
await sheet.screenshot({ path: out })
await browser.close()
console.log(out, paths.length)
