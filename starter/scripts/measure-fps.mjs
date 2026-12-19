// วัด fps ของ starter/ บนจอมือถือจำลอง ด้วย GPU จริงของเครื่อง (ไม่ใช่ SwiftShader) + หน่วง CPU
// ใช้: node scripts/measure-fps.mjs [cpuThrottle=4]   (ต้องเปิด dev server ไว้ก่อน)
import { chromium } from '@playwright/test'

const throttle = Number(process.argv[2] ?? 4)
const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
const results = []
for (const [name, width, height] of [['landscape', 844, 390], ['portrait', 390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true })
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
  for (const quality of ['low', 'mid', 'high']) {
    await page.goto(`http://127.0.0.1:5173/?quality=${quality}`)
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 120000 })
    await page.waitForTimeout(1500)
    const r = await page.evaluate(async () => {
      const gl = document.createElement('canvas').getContext('webgl2')
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'
      const times = []
      await new Promise((done) => {
        let last = performance.now()
        const start = last
        const tick = (now) => {
          times.push(now - last)
          last = now
          now - start < 5000 ? requestAnimationFrame(tick) : done()
        }
        requestAnimationFrame(tick)
      })
      times.shift()
      times.sort((a, b) => a - b)
      const avg = times.reduce((s, v) => s + v, 0) / times.length
      const s = window.__valley.snapshot()
      return { gpu, avgFps: 1000 / avg, p95FrameMs: times[Math.floor(times.length * 0.95)], calls: s.render.calls, triangles: s.render.triangles, pixelRatio: s.pixelRatio, shadows: s.shadows }
    })
    results.push({ screen: `${name} ${width}x${height}@3x`, quality, cpuThrottle: throttle, ...r, avgFps: +r.avgFps.toFixed(1), p95FrameMs: +r.p95FrameMs.toFixed(1) })
  }
  await ctx.close()
}
await browser.close()
console.table(results.map(({ gpu, ...r }) => r))
console.log('GPU:', results[0].gpu)
