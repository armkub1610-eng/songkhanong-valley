// วัด fps ของฉากที่ฝั่งงานภาพรับผิดชอบ บนจอมือถือจำลอง + หน่วง CPU (GPU จริงของเครื่อง)
// ใช้: node src/art/tools/measure-fps.mjs [cpuThrottle=4] [port=5180] [path ...]
//   ไม่ใส่ path = ฉากเริ่มเกม + ไร่ปลูกเต็ม (ผู้เล่นยืนกลางไร่)
import { chromium } from '@playwright/test'

const throttle = Number(process.argv[2] ?? 4)
const port = Number(process.argv[3] ?? 5180)
const paths = process.argv.slice(4)
const cases = paths.length
  ? paths.map((p) => [p, p])
  : [
      ['เริ่มเกม', '/'],
      ['ไร่ปลูกเต็ม มุมผู้เล่นกลางไร่', '/?review=farm&fill=full&view=player&fx=-19&fz=17'],
      ['ไร่ปลูกเต็ม มุมสูง', '/?review=farm&fill=full&view=top'],
    ]

const browser = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] })
const results = []
let gpu = 'unknown'
for (const [width, height] of [[844, 390]]) {
  for (const [name, path] of cases) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true })
    const page = await ctx.newPage()
    const cdp = await ctx.newCDPSession(page)
    await page.goto(`http://127.0.0.1:${port}${path}`)
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 180000 })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
    await page.waitForTimeout(2500)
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
          now - start < 6000 ? requestAnimationFrame(tick) : done()
        }
        requestAnimationFrame(tick)
      })
      times.shift()
      times.sort((a, b) => a - b)
      const avg = times.reduce((s, v) => s + v, 0) / times.length
      const s = window.__valley?.snapshot?.()
      const info = s?.render ?? window.__farm?.scene ?? window.__zone?.stats ?? {}
      return { gpu, avgFps: 1000 / avg, p95FrameMs: times[Math.floor(times.length * 0.95)], worstMs: times[times.length - 1], calls: info.calls, triangles: info.triangles }
    })
    gpu = r.gpu
    results.push({ ฉาก: name, จอ: `${width}x${height}`, cpu: `ช้า ${throttle} เท่า`, fps: +r.avgFps.toFixed(1), p95ms: +r.p95FrameMs.toFixed(1), worstMs: +r.worstMs.toFixed(1), calls: r.calls, triangles: r.triangles })
    await ctx.close()
  }
}
await browser.close()
console.table(results)
console.log('GPU:', gpu)
