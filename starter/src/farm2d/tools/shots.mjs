// ถ่ายภาพตรวจ 10 ภาพของฟาร์ม 2D จากเกมจริง (brief เฟส 9) + วัดเฟรมเรต + เก็บ error ในคอนโซล
// ใช้: node src/farm2d/tools/shots.mjs <โฟลเดอร์> [ฉาก,ฉาก | all] [port] [กว้างxสูง@dpr]
import { art, need } from './art-source.mjs'
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [, , out, pick = 'all', port = '5180', size = '1280x720@1'] = process.argv
const [, W, H, D] = size.match(/(\d+)x(\d+)@([\d.]+)/).map(Number)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: D, hasTouch: W < 1000 })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await page.goto(`http://127.0.0.1:${port}/?debug=1&hour=9`)
await page.waitForFunction(() => window.__valley?.flat?.()?.stats().chunks > 12, null, { timeout: 60000 })
await page.addStyleTag({ content: '.hud-debug{display:none!important}' })

await page.evaluate(() => window.__valley.setHour(9.5))
const wait = (ms) => page.waitForTimeout(ms)
const v = (fn, arg) => page.evaluate(fn, arg)
const at = (x, z, face) => v(([x, z]) => window.__valley.teleport(x, z), [x, z]).then(() => face && tap(face))
const tap = async (key) => { await page.keyboard.down(key); await wait(50); await page.keyboard.up(key); await wait(120) }
/** แปลงปลูกพร้อมถ่าย: ผัก 4 ชนิดในแปลงมุมบนขวา เหมือนภาพมาตรฐาน */
const plant = () => v(() => {
  const g = window.__valley
  const kinds = ['cabbage', 'eggplant', 'corn', 'tomato']
  for (let r = 0; r < 6; r++) for (let c = 20; c < 36; c++) {
    const crop = kinds[Math.floor((c - 20) / 4)]
    const bare = c % 4 === 3
    g.setPlot(`f${c}-${r}`, { debris: null, tilled: true, wet: r % 2 === 0, crop: bare ? null : crop, stage: r < 4 ? 3 : r === 4 ? 2 : 1 })
  }
})
const shot = async (name) => { await page.screenshot({ path: join(out, name) }); console.log(name) }
const scenes = {
  '01-player-in-front-of-house': async (n) => { await at(-1.3, 0.5, 's'); await wait(900); await shot(n) },
  '02-player-in-farm': async (n) => { await plant(); await at(-9.5, 5.2, 's'); await wait(900); await shot(n) },
  '03-player-watering': async (n) => {
    await plant()
    await v(() => { const g = window.__valley; for (let c = 20; c < 36; c++) g.setPlot(`f${c}-0`, { wet: false, crop: ['cabbage', 'eggplant', 'corn', 'tomato'][Math.floor((c - 20) / 4)], stage: 1 }); g.setTool('can') })
    await at(-9.5, 2.5, 's')
    await wait(1700)
    await page.keyboard.down('Space'); await wait(330); await page.keyboard.up('Space')
    await shot(n)
    await wait(600)
  },
  '04-player-with-animals': async (n) => { await at(-14.4, 0.9, 'a'); await wait(900); await shot(n) },
  '05-player-near-canal': async (n) => { await at(6, 4.9, 'd'); await wait(900); await shot(n) },
  '06-farm-morning': async (n) => { await plant(); await v(() => window.__valley.setHour(6.4)); await at(-8, 1.4, 's'); await wait(900); await shot(n); await v(() => window.__valley.setHour(9.5)) },
  '07-farm-evening': async (n) => { await plant(); await v(() => window.__valley.setHour(17.8)); await at(-8, 1.4, 's'); await wait(900); await shot(n); await v(() => window.__valley.setHour(9.5)) },
  '08-farm-night': async (n) => { await plant(); await v(() => window.__valley.setHour(20.6)); await at(-4, 1, 's'); await wait(1600); await shot(n); await v(() => window.__valley.setHour(9.5)) },
  '09-farm-full-map': async (n) => {
    await plant()
    await v(() => { document.querySelector('#hud').style.display = 'none'; document.querySelector('#labels').style.display = 'none'; window.__valley.flat().overview(true) })
    await page.waitForFunction(() => { const s = window.__valley.flat().stats(); return s.chunks >= s.chunksAll }, null, { timeout: 60000 })
    await wait(400)
    await shot(n)
    await v(() => { document.querySelector('#hud').style.display = ''; document.querySelector('#labels').style.display = ''; window.__valley.flat().overview(false) })
  },
  '10-reference-comparison': async (n) => {
    await plant(); await v(() => window.__valley.setTool('can')); await v(() => window.__valley.setHome({ built: ['house1', 'house2'] })); await at(-8.6, 0.3, 'd'); await wait(1800)
    const real = (await page.screenshot()).toString('base64')
    const ref = (art('00-style-ref-west-owner-approved.png') ?? need('00-style-ref-owner-approved.png')).toString('base64')
    const p = await browser.newPage({ viewport: { width: 1920, height: 580 } })
    await p.setContent(`<body style="margin:0;background:#33232b;display:flex;gap:8px;font:20px sans-serif;color:#fff"><div><div style="height:36px;padding:6px 12px;box-sizing:border-box">ภาพมาตรฐานที่อนุมัติ (00-style-ref)</div><img style="width:956px" src="data:image/png;base64,${ref}"></div><div><div style="height:36px;padding:6px 12px;box-sizing:border-box">ภาพจากเกมจริง (บ้านระดับ 3 · สาย)</div><img style="width:956px" src="data:image/png;base64,${real}"></div></body>`)
    await p.screenshot({ path: join(out, n) })
    await p.close()
    console.log(n)
  },
  // วัดเฟรมเรตจริงระหว่างวิ่งข้ามฟาร์ม 6 วินาที
  fps: async () => {
    await at(-1.7, 1, 'a')
    await page.keyboard.down('Shift'); await page.keyboard.down('a')
    const r = await v(() => new Promise((res) => {
      const t = []
      let last = performance.now()
      const end = last + 6000
      const tick = (now) => { t.push(now - last); last = now; now < end ? requestAnimationFrame(tick) : res(t.slice(5)) }
      requestAnimationFrame(tick)
    }))
    await page.keyboard.up('a'); await page.keyboard.up('Shift')
    r.sort((a, b) => a - b)
    const mean = r.reduce((a, b) => a + b, 0) / r.length
    const stats = { size, frames: r.length, fps: +(1000 / mean).toFixed(1), p95ms: +r[Math.floor(r.length * 0.95)].toFixed(1), worstMs: +r.at(-1).toFixed(1), renderer: await v(() => window.__valley.flat().stats()) }
    console.log(JSON.stringify(stats))
    writeFileSync(join(out, `fps-${size}.json`), JSON.stringify(stats, null, 1) + '\n')
  },
}
for (const [name, fn] of Object.entries(scenes)) if (pick === 'all' || pick.split(',').some((p) => name.startsWith(p))) await fn(`${name}.png`)
console.log(errors.length ? `console errors (${errors.length}): ${[...new Set(errors)].slice(0, 6).join('\n')}` : 'ไม่มี console error')
await browser.close()
