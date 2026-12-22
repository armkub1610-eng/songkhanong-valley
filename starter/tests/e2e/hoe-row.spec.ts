// พรวนดินด้วยนิ้วบนจอมือถือ: เป้าไม่เด้ง กดแล้วลงช่องที่เห็น พรวน 6 ช่องติดกันไม่พลาด
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { FARM_AIM } from '../../src/data/controls'
import { cellCenter, cellId } from '../../src/sim/field'
import { createPlot } from '../../src/sim/plot'
import { center, fingers, openGame, pickTool, shotsRoot, snap, waitSim } from './helpers'

test.beforeEach(({}, info) => test.skip(!info.project.name.startsWith('mobile'), 'จอสัมผัส'))
const [COL, ROW] = [22, 8]
const RADIUS = 56
/** ไร่โล่งรอบแถวทดสอบ ตัวละครยืนหน้าช่องแรก หันขวา */
async function field(page: Page) {
  const errors = await openGame(page, '?time=9:00&weather=sun', '')
  await page.evaluate((list) => list.forEach(([id, p]) => window.__valley!.setPlot(id as string, p as never)),
    Array.from({ length: 11 * 7 }, (_, i) => { const id = cellId(COL - 1 + (i % 11), ROW - 3 + Math.floor(i / 11)); return [id, { ...createPlot(id), debris: null, debrisHp: undefined }] }))
  await pickTool(page, 'hoe')
  const [x, z] = cellCenter(COL - 1, ROW)
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [x, z])
  return errors
}
const tilled = (page: Page) => page.evaluate(() => window.__valley!.snapshot().plots.filter((p) => p.tilled).map((p) => p.id))
const stickAt = async (page: Page) => { const v = page.viewportSize()!; return { x: v.width * 0.22, y: v.height * 0.62 } }

test('โยกขวาค้างไว้ กดพรวนรัว ๆ: ได้แถวตรง 6 ช่องไม่ขาด', async ({ page }, info) => {
  const errors = await field(page)
  const before = await tilled(page)
  const f = await fingers(page)
  const o = await stickAt(page)
  const use = await center(page, 'btn-use')
  const want = Array.from({ length: 6 }, (_, i) => cellId(COL + i, ROW))
  // หันขวา แล้วพรวนช่องแรก จากนั้นโยกค้างเฉียงเล็กน้อยแบบนิ้วจริง และกดหนึ่งครั้งระหว่างเหวี่ยงแต่ละที
  await f.down(1, o.x, o.y)
  await f.move(1, o.x + 24, o.y)
  await expect.poll(async () => (await snap(page)).target?.id, { intervals: [20] }).toBe(want[0])
  await f.move(1, o.x, o.y)
  const seeds = (await snap(page)).inventory.handItem?.count
  await f.tap(2, use.x, use.y, 40)
  await f.move(1, o.x + RADIUS, o.y + 6)
  for (let i = 0; i < 6; i++) {
    await expect.poll(async () => { const s = await snap(page); return s.using && s.target?.id }, { intervals: [20], message: `เหวี่ยงที่ ${i + 1}` }).toBe(want[i])
    if (i < 5) await f.tap(2, use.x, use.y, 40)
  }
  await f.up(1)
  await expect.poll(() => tilled(page)).toContain(want[5])
  expect((await snap(page)).inventory.handItem?.count, 'กดรัวไม่หว่านเมล็ดเอง').toBe(seeds)
  const got = (await tilled(page)).filter((id) => !before.includes(id))
  for (const id of want) expect(got, id).toContain(id)
  expect(got.filter((id) => !want.includes(id))).toEqual([])
  await waitSim(page, 0.7)
  await page.screenshot({ path: path.join(shotsRoot, 'review/hoe-row', `${info.project.name}.png`) })
  expect(errors).toEqual([])
})

test('แตะจอยทีละช่องแล้วปล่อย: หยุดคม เป้านิ่ง กดทีละครั้งได้ครบ 6 ช่อง', async ({ page }) => {
  await field(page)
  const f = await fingers(page)
  const o = await stickAt(page)
  const use = await center(page, 'btn-use')
  for (let i = 0; i < 6; i++) {
    const want = cellId(COL + i, ROW)
    await f.down(1, o.x, o.y)
    await f.move(1, o.x + RADIUS, o.y - 5)
    await expect.poll(async () => (await snap(page)).target?.id, { intervals: [20], timeout: 5000 }).toBe(want)
    expect((await snap(page)).player.speed).toBeLessThanOrEqual(FARM_AIM.maxSpeed + 0.1)
    await f.up(1)
    await waitSim(page, 0.25)
    expect((await snap(page)).target?.id, 'ปล่อยแล้วเป้าไม่เลื่อน').toBe(want)
    const n = (await snap(page)).counts.use
    await f.tap(2, use.x, use.y, 60)
    await expect.poll(async () => (await snap(page)).counts.use, 'ปุ่มรับการกด').toBe(n + 1)
    await expect.poll(() => tilled(page)).toContain(want)
    await waitSim(page, 0.35)
  }
})

test('กดแล้วโยกหนีระหว่างเหวี่ยง: ลงช่องเดิม แล้วเดินต่อเองเมื่อจบท่า', async ({ page }) => {
  await field(page)
  const f = await fingers(page)
  const o = await stickAt(page)
  const use = await center(page, 'btn-use')
  await f.down(1, o.x, o.y)
  await f.move(1, o.x + 24, o.y)
  await waitSim(page, 0.05)
  await f.up(1)
  await waitSim(page, 0.2)
  const aimed = (await snap(page)).target!.id
  await f.tap(2, use.x, use.y, 40)
  await f.down(1, o.x, o.y)
  await f.move(1, o.x, o.y + RADIUS)
  const at = (await snap(page)).player
  expect((await snap(page)).target!.id).toBe(aimed)
  await expect.poll(() => tilled(page)).toContain(aimed)
  await waitSim(page, 0.7)
  expect((await snap(page)).player.z - at.z).toBeGreaterThan(0.4) // นิ้วค้างอยู่ เดินต่อทันที
  await f.up(1)
})

test('เดินข้ามไร่โดยไม่ใช้เครื่องมือ: 3 ช่องแรกช้า แล้วกลับเป็นความเร็วปกติ หยุดแล้วเริ่มช้าใหม่', async ({ page }) => {
  await field(page)
  const f = await fingers(page)
  const o = await stickAt(page)
  const start = (await snap(page)).player.x
  await f.down(1, o.x, o.y)
  await f.move(1, o.x + RADIUS, o.y)
  let early = 0
  await expect.poll(async () => {
    const p = (await snap(page)).player
    // เกมนับระยะที่เดินจริง (รวมที่เบนเข้ากลางแถว) ซึ่งยาวกว่าระยะแกน x เล็กน้อย
    if (p.x - start < FARM_AIM.slowCells - 0.5) early = Math.max(early, p.speed)
    return p.x - start
  }, { intervals: [20], timeout: 15_000 }).toBeGreaterThan(FARM_AIM.slowCells + FARM_AIM.easeCells + 0.8)
  expect(early).toBeLessThanOrEqual(FARM_AIM.maxSpeed + 0.1)
  expect((await snap(page)).player.speed).toBeGreaterThan(3.4)
  await f.up(1)
  await waitSim(page, 0.25)
  await f.down(1, o.x, o.y)
  await f.move(1, o.x - RADIUS, o.y)
  await waitSim(page, 0.4)
  expect((await snap(page)).player.speed).toBeLessThanOrEqual(FARM_AIM.maxSpeed + 0.1)
  await f.up(1)
})
