// แถบเฟรมท่าเหวี่ยงจากเกมจริงบนจอมือถือ: เครื่องมือโผล่ในมือตอนกด ลงช่องเป้าพร้อมผล แล้วหายเมื่อจบท่า
// ภาพ: แถว = หันลง ขวา ขึ้น ซ้าย · คอลัมน์ = เวลาหลังกดตาม TIMES (วินาที)
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { cellCenter, cellId } from '../../src/sim/field'
import { createPlot } from '../../src/sim/plot'
import { openGame, shotsRoot, snap, waitSim } from './helpers'

test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-landscape', 'จอมือถือแนวนอนพอ'))
const TIMES = [0.02, 0.09, 0.19, 0.31, 0.38, 0.44, 0.53, 0.68]
const DIRS = [[0, 1, 'KeyS'], [1, 0, 'KeyD'], [0, -1, 'KeyW'], [-1, 0, 'KeyA']] as const
const PLOT: Record<string, object> = {
  hoe: { debris: null }, can: { debris: null, tilled: true, crop: 'cabbage' }, sickle: { debris: 'weed' }, axe: { debris: 'twig' }, hammer: { debris: 'stone' },
}
for (const tool of ['hoe', 'sickle', 'axe', 'hammer', 'can'])
  test(`แถบเฟรม ${tool}`, async ({ page }) => {
    const errors = await openGame(page, '?time=10:00&weather=sun', '')
    await page.evaluate((id) => { const v = window.__valley!; const inv = v.snapshot().inventory; v.setInventory({ ...inv, tools: [id, ...inv.tools.filter((t) => t !== id)].slice(0, Math.max(1, inv.tools.length)) as never, handTool: id as never }); window.__valley!.setCan(20) }, tool)
    const [COL, ROW] = [22, 8]
    const id = cellId(COL, ROW)
    const [x, z] = cellCenter(COL, ROW)
    const rows: string[][] = []
    for (const [dx, dz, key] of DIRS) {
      // ช่องรอบ ๆ ว่าง ช่องกลางต้องการเครื่องมือนี้
      await page.evaluate((list) => list.forEach(([id, p]) => window.__valley!.setPlot(id as string, p as never)),
        Array.from({ length: 25 }, (_, i) => { const c = cellId(COL - 2 + (i % 5), ROW - 2 + Math.floor(i / 5)); return [c, { ...createPlot(c), debris: null, debrisHp: undefined, ...(c === id ? PLOT[tool] : {}) }] }))
      await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [x - dx * 1.05, z - dz * 1.05])
      await page.keyboard.down(key)
      await waitSim(page, 0.05)
      await page.keyboard.up(key)
      await waitSim(page, 0.4)
      expect((await snap(page)).target?.id).toBe(id)
      const before = JSON.stringify((await snap(page)).plots.find((p) => p.id === id))
      rows.push(await page.evaluate(async (times) => {
        const v = window.__valley!
        const canvas = document.querySelector<HTMLCanvasElement>('#farm2d')!
        const film: { t: number; url: HTMLCanvasElement }[] = []
        const t0 = v.snapshot().simTime
        v.useStart()
        v.useEnd()
        await new Promise<void>((done) => {
          const grab = () => {
            const t = v.snapshot().simTime - t0
            const c = Object.assign(document.createElement('canvas'), { width: 120, height: 120 })
            c.getContext('2d')!.drawImage(canvas, (canvas.width >> 1) - 60, (canvas.height >> 1) - 58, 120, 120, 0, 0, 120, 120)
            film.push({ t, url: c })
            if (t < times.at(-1)! + 0.05) requestAnimationFrame(grab)
            else done()
          }
          requestAnimationFrame(grab)
        })
        return times.map((want) => film.reduce((a, b) => (Math.abs(b.t - want) < Math.abs(a.t - want) ? b : a)).url.toDataURL())
      }, TIMES))
      expect(JSON.stringify((await snap(page)).plots.find((p) => p.id === id)), 'ผลเกิดที่ช่องเป้า').not.toBe(before)
      expect((await snap(page)).using).toBeNull()
    }
    const strip = await page.evaluate(async (rows) => {
      const [W, H] = [220, 220]
      const c = Object.assign(document.createElement('canvas'), { width: W * rows[0].length, height: H * rows.length })
      const g = c.getContext('2d')!
      g.imageSmoothingEnabled = false
      for (const [r, row] of rows.entries()) for (const [i, url] of row.entries()) { const img = new Image(); img.src = url; await img.decode(); g.drawImage(img, 5, 5, 110, 110, i * W, r * H, W - 2, H - 2) }
      return c.toDataURL('image/png')
    }, rows)
    writeFileSync(path.join(shotsRoot, 'review/tool-swings', `${tool}.png`), Buffer.from(strip.split(',')[1], 'base64'))
    expect(errors).toEqual([])
  })

test('แถบท่าชาร์จ 5 ระดับ แล้วปล่อยลงช่อง', async ({ page }) => {
  const errors = await openGame(page, '?time=10:00&weather=sun', '')
  const [COL, ROW] = [22, 8]
  const [x, z] = cellCenter(COL, ROW)
  await page.evaluate(() => { const v = window.__valley!; v.setTool('hoe' as never); const tools = v.gameState().gather.tools; v.setGather({ tools: { ...tools, hoe: { ...tools.hoe, level: 5 } } } as never) })
  const rows: string[][] = []
  for (const [dx, dz, key] of DIRS) {
    await page.evaluate((list) => list.forEach(([id, p]) => window.__valley!.setPlot(id as string, p as never)),
      Array.from({ length: 49 }, (_, i) => { const c = cellId(COL - 3 + (i % 7), ROW - 3 + Math.floor(i / 7)); return [c, { ...createPlot(c), debris: null, debrisHp: undefined }] }))
    await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [x - dx * 1.05, z - dz * 1.05])
    await page.keyboard.down(key)
    await waitSim(page, 0.05)
    await page.keyboard.up(key)
    await waitSim(page, 0.3)
    const row = await page.evaluate((times) => new Promise<string[]>((done) => {
      const v = window.__valley!
      const canvas = document.querySelector<HTMLCanvasElement>('#farm2d')!
      const out: string[] = []
      const t0 = v.snapshot().simTime
      v.useStart()
      const grab = () => {
        if (v.snapshot().simTime - t0 >= times[out.length]) {
          const c = Object.assign(document.createElement('canvas'), { width: 150, height: 150 })
          c.getContext('2d')!.drawImage(canvas, (canvas.width >> 1) - 75, (canvas.height >> 1) - 83, 150, 150, 0, 0, 150, 150)
          out.push(c.toDataURL())
        }
        if (out.length < times.length) requestAnimationFrame(grab)
        else done(out)
      }
      requestAnimationFrame(grab)
    }), [0.15, 0.6, 1.05, 1.5, 1.95])
    await page.evaluate(() => window.__valley!.useEnd())
    await waitSim(page, 0.7)
    expect((await snap(page)).plots.filter((p) => p.tilled).length).toBe(9)
    rows.push(row)
  }
  const strip = await page.evaluate(async (rows) => {
    const c = Object.assign(document.createElement('canvas'), { width: 300 * 5, height: 300 * rows.length })
    const g = c.getContext('2d')!
    g.imageSmoothingEnabled = false
    for (const [r, row] of rows.entries()) for (const [i, url] of row.entries()) { const img = new Image(); img.src = url; await img.decode(); g.drawImage(img, i * 300, r * 300, 298, 298) }
    return c.toDataURL('image/png')
  }, rows)
  writeFileSync(path.join(shotsRoot, 'review/tool-swings', 'charge-hoe.png'), Buffer.from(strip.split(',')[1], 'base64'))
  expect(errors).toEqual([])
})
