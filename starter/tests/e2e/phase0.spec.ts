// เฟส 0 — ฐานของเกม 2D: เปิดได้ไม่มี error แสงตามเวลา แปลงเปลี่ยนภาพเมื่อสถานะเปลี่ยน พารามิเตอร์ใน URL
// ชน/ไถลตามกำแพงและตลิ่ง: controls2d, farm2d · กล้องและซูม: zoom2d · ป้ายหลังเปลี่ยนขนาดจอ: farm2d
import { expect, test } from '@playwright/test'
import { aimCell, frames, openGame, shot, snap, waitSim } from './helpers'

const CELL = 'f33-2'
const plot = async (page: Parameters<typeof snap>[0], id: string) => (await snap(page)).plots.find((p) => p.id === id)!

test('เปิดเกมได้ ไม่มี error นาฬิกาเดินจาก 06:00 แผงทดสอบไม่ขึ้นถ้าไม่ขอ', async ({ page }, info) => {
  const errors = await openGame(page, '', '')
  const s = await snap(page)
  expect(s.zone).toBe('z01-farm')
  await expect(page.locator('#farm2d')).toBeVisible()
  await expect(page.getByTestId('clock')).toHaveText(/^06:\d\d$/)
  await expect(page.getByTestId('debug')).toHaveCount(0)
  const vp = page.viewportSize()!
  const status = (await page.getByTestId('status').boundingBox())!
  expect(status.x + status.width).toBeGreaterThan(vp.width - 40) // แถบสถานะขวาบน
  expect(status.x + status.width).toBeLessThanOrEqual(vp.width)
  expect(status.y).toBeLessThan(vp.height / 3)
  await shot(page, info, 0, '01-baseline')
  expect(errors, errors.join('\n')).toEqual([])
})

test('แสงเปลี่ยนตามเวลา: เที่ยงสว่างสุด เย็นลดลง กลางคืนมืด', async ({ page }, info) => {
  await openGame(page, '?debug=1&weather=sun', '')
  await expect(page.getByTestId('debug')).toBeVisible()
  const light: number[] = []
  for (const [h, name] of [[12, '04-noon'], [17.75, '05-dusk'], [22, '06-night']] as const) {
    await page.evaluate((x) => window.__valley!.setHour(x), h)
    await frames(page, 3)
    light.push((await snap(page)).light.sun)
    await shot(page, info, 0, name)
  }
  expect(light[0]).toBeCloseTo(2.25, 2)
  expect(light[1]).toBeLessThan(light[0])
  expect(light[2]).toBeLessThan(light[1])
})

test('สลับดินแห้ง/เปียกด้วยคีย์บอร์ด', async ({ page }, info) => {
  await openGame(page, '?time=9:00&weather=sun', '')
  await page.evaluate((id) => window.__valley!.setPlot(id, { debris: null, tilled: true, crop: 'chili', stage: 1, wet: false }), CELL)
  await aimCell(page, 33, 2, 1)
  expect((await plot(page, CELL)).wet).toBe(false)
  await page.keyboard.press('Digit2') // บัวรดน้ำ
  expect((await snap(page)).tool).toBe('can')
  await page.keyboard.press('Space')
  await expect.poll(async () => (await plot(page, CELL)).wet).toBe(true)
  await expect(page.getByTestId('toast')).toHaveText('รดน้ำแล้ว')
  await waitSim(page, 0.5)
  await shot(page, info, 0, '08-plot-wet')
  await page.evaluate((id) => window.__valley!.setPlot(id, { wet: false }), CELL)
  expect((await plot(page, CELL)).wet).toBe(false)
})

test('พารามิเตอร์ใน URL: เวลาและคุณภาพ และฉากทดลองจากข้อมูลโซน', async ({ page }) => {
  const errors = await openGame(page, '?time=20:30&quality=low', '')
  const s = await snap(page)
  expect(s.hour).toBeGreaterThanOrEqual(20.5)
  expect(s.hour).toBeLessThan(21)
  expect(s.quality).toBe('low')
  await openGame(page, '?zone=demo-ridge', '')
  expect((await snap(page)).zone).toBe('demo-ridge')
  expect(errors, errors.join('\n')).toEqual([])
})
