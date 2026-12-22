// เฟส 3 — กระเป๋า ของในมือ ตะกร้า กล่องส่งของ ร้านของชำ (HARVEST_PLAN 5, 8.3) ในฉาก 2D บนจอมือถือแบบ touch
// เกณฑ์ผ่าน: ซื้อเมล็ด → ปลูก → เก็บ → ใส่กล่อง → ได้เงิน 17:00 (เขียนใหม่ 22 ธ.ค. 2026 จากชุด 3D เดิม: ไร่ตาราง ร้านในเมือง 2D)
import { expect, test, type Page } from '@playwright/test'
import { aimCell, atSpot, openGame, pickTool, shot, snap, waitSim } from './helpers'

test.beforeEach(({}, info) => {
  test.skip(!info.project.use.hasTouch, 'ตัดสินที่จอมือถือแบบ touch')
})

const open = (page: Page, query: string) => openGame(page, query, '')
const plot = async (page: Page, id: string) => (await snap(page)).plots.find((p) => p.id === id)!
/** กลางผืนที่ถางไว้แล้วตั้งแต่วันแรก (FIELD.cleared) */
const [COL, ROW] = [32, 2]
const cell = (dc: number, dr: number) => `f${COL + dc}-${ROW + dr}`
async function pressUse(page: Page) {
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).using, { timeout: 30_000 }).toBeNull()
}
const ripe = (page: Page, id: string, crop: string) => page.evaluate(([id, crop]) => window.__valley!.setPlot(id, { debris: null, tilled: true, wet: true, crop, stage: 3 }), [id, crop])
/** ร้านของชำอยู่ในเมือง: ยืนหน้าประตู */
async function toDoor(page: Page, id: string) {
  if ((await snap(page)).zone !== 'z02-riverside') await page.evaluate(() => window.__valley!.gotoZone('z02-riverside'))
  await expect.poll(async () => (await snap(page)).zone).toBe('z02-riverside')
  await atSpot(page, `door:${id}`, 0, 0.6)
}
/** เข้าร้านทางประตู แล้วเปิดหน้าร้านที่เคาน์เตอร์ */
async function openShop(page: Page, id: string) {
  await toDoor(page, id)
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe(id)
  await atSpot(page, 'counter')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('panel')).toBeVisible()
}
async function backToFarm(page: Page) {
  await page.evaluate(() => window.__valley!.gotoZone('z01-farm'))
  await expect.poll(async () => (await snap(page)).zone).toBe('z01-farm')
}

test('ซื้อเมล็ดที่ร้านของชำ → ปลูก → เก็บ → ใส่กล่องส่งของ → ได้เงินตอน 17:00', async ({ page }, info) => {
  test.setTimeout(300_000)
  const errors = await open(page, '?day=4&time=9:30&weather=sun') // พฤหัสฯ 09:30 ร้านเปิด
  // ---- ซื้อ ----
  await openShop(page, 'grocery')
  await expect(page.getByTestId('panel-title')).toContainText('ร้านของชำ')
  await expect(page.getByTestId('shop-money')).toContainText('เงินของคุณ 500 เหรียญ')
  await expect(page.getByTestId('offer-seed:radish')).toContainText('ซองเมล็ดหัวแรดิช (9 เมล็ด)')
  await expect(page.getByTestId('offer-seed:radish')).toContainText('100 เหรียญ · มีอยู่ 9')
  await expect(page.getByTestId('buy-bag:medium')).toHaveText('เงินไม่พอ (2500 เหรียญ)') // เงินไม่พอ ปุ่มจางพร้อมข้อความ
  await expect(page.getByTestId('buy-bag:medium')).toHaveAttribute('data-afford', '0')
  await shot(page, info, 3, '01-grocery')
  await page.getByTestId('qty-plus-seed:radish').tap()
  await expect(page.getByTestId('qty-seed:radish')).toHaveText('2')
  await expect(page.getByTestId('buy-seed:radish')).toHaveText('ซื้อ 200 เหรียญ')
  const paused = (await snap(page)).clock.minute
  await page.getByTestId('buy-seed:radish').tap()
  let s = await snap(page)
  expect(s.money).toBe(300)
  expect(s.handItem).toEqual({ id: 'seed:radish', count: 27 }) // 9 เดิม + 2 ซอง
  expect(s.clock.minute).toBe(paused) // เวลาหยุดระหว่างอยู่ในร้าน
  await expect(page.getByTestId('shop-money')).toContainText('300 เหรียญ')
  await page.getByTestId('buy-bag:medium').tap()
  await expect(page.getByTestId('toast')).toHaveText('เงินไม่พอ')
  expect((await snap(page)).money).toBe(300)
  await page.getByTestId('panel-close').tap()
  await backToFarm(page)

  // ---- ปลูก ----
  const p1 = await aimCell(page, COL + 1, ROW, 1)
  await pickTool(page, 'hoe')
  await pressUse(page)
  await expect.poll(async () => (await plot(page, p1)).tilled).toBe(true)
  await page.getByTestId('slot-3').tap() // เลือกเมล็ดในแถบ แล้วหว่าน
  await pressUse(page)
  await expect.poll(async () => (await plot(page, p1)).crop).toBe('radish')
  expect(await plot(page, p1)).toMatchObject({ crop: 'radish', stage: 0 })
  expect((await snap(page)).handItem).toEqual({ id: 'seed:radish', count: 26 })
  await pickTool(page, 'can')
  await pressUse(page)
  await expect.poll(async () => (await plot(page, p1)).wet).toBe(true)
  await shot(page, info, 3, '02-planted')
  // รดทุกวันจนสุก: หัวแรดิชโต 4 วัน (ข้ามคืน 4 คืน)
  for (let i = 0; i < 4; i++) {
    await page.evaluate((id) => {
      window.__valley!.setPlot(id, { wet: true })
      window.__valley!.sleepNow()
    }, p1)
  }
  expect(await plot(page, p1)).toMatchObject({ crop: 'radish', stage: 3 })

  // ---- เก็บ ----
  await page.evaluate((id) => window.__valley!.setPlot(id, { wet: true }), p1)
  if ((await snap(page)).panel) await page.getByTestId('panel-close').tap() // สรุปตอนเช้า (ถ้ามี)
  await aimCell(page, COL + 1, ROW, 1)
  await page.getByTestId('btn-stow').tap() // เก็บเมล็ดเข้ากระเป๋า มือว่างรับผล (ผลสุกเก็บด้วยมือ)
  await pressUse(page)
  await expect.poll(async () => (await snap(page)).carried).toBe('radish')
  s = await snap(page)
  expect(s.handItem).toEqual({ id: 'radish', count: 1 })

  // ---- ใส่กล่อง ----
  await atSpot(page, 'sell')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('ใส่หัวแรดิช ×1 ลงกล่องส่งของ')
  s = await snap(page)
  expect(s.handItem).toBeNull()
  expect(s.shipping.box).toEqual([{ id: 'radish', count: 1 }])
  await page.getByTestId('btn-use').tap() // มือเปล่า = เปิดดูกล่อง
  await expect(page.getByTestId('box-list')).toContainText('หัวแรดิช ×1 · 55 เหรียญ')
  await expect(page.getByTestId('box-total')).toHaveText('รวม 55 เหรียญ')
  await expect(page.getByTestId('box-log')).toHaveText('ยังไม่เคยส่งของ')
  await shot(page, info, 3, '03-shipping-box')
  await page.getByTestId('panel-close').tap()

  // ---- ได้เงิน 17:00 ----
  const before = (await snap(page)).money
  await page.evaluate(() => window.__valley!.setHour(16 + 58 / 60))
  await expect.poll(async () => (await snap(page)).clock.minute, { timeout: 60_000 }).toBeGreaterThanOrEqual(17 * 60)
  s = await snap(page)
  expect(s.money).toBe(before + 55)
  expect(s.shipping.box).toEqual([])
  expect(s.shipping.shipped).toEqual({ radish: 1 })
  await expect(page.getByTestId('toast')).toContainText('ได้ 55 เหรียญ')
  await expect(page.getByTestId('money')).toHaveText(`${before + 55} เหรียญ`)
  await shot(page, info, 3, '04-paid-at-17')
  await atSpot(page, 'sell')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('box-log')).toHaveText('หัวแรดิช 1') // สมุดของที่เคยส่ง
  expect(errors, errors.join('\n')).toEqual([])
})

test('ร้านของชำ: ปิดนอกเวลาและวันหยุด ป้ายบอกเวลาเปิด สต็อกเมล็ดตามฤดู', async ({ page }) => {
  await open(page, '?day=3&time=7:00&zone=z02-riverside')
  await toDoor(page, 'grocery')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('ร้านของชำ เปิด 08:00–18:00 · หยุด อ, อา')
  await expect(page.getByTestId('panel')).toBeHidden()
  expect((await snap(page)).building).toBeNull()
  await open(page, '?day=2&time=12:00&zone=z02-riverside') // อังคาร = วันหยุดร้าน
  await toDoor(page, 'grocery')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('ร้านของชำ วันนี้ปิด เป็นวันหยุดร้าน · เปิดพรุ่งนี้ 08:00')
  await expect(page.getByTestId('panel')).toBeHidden()
  expect((await snap(page)).building).toBeNull()
  await open(page, '?season=autumn&day=1&time=12:00&zone=z02-riverside') // ฤดูใบไม้ร่วง: เมล็ดอีกชุด
  await openShop(page, 'grocery')
  await expect(page.getByTestId('offer-seed:eggplant')).toContainText('140 เหรียญ')
  await expect(page.getByTestId('offer-seed:carrot')).toContainText('280 เหรียญ')
  await expect(page.getByTestId('offer-seed:radish')).toHaveCount(0)
})

test('กระเป๋าเต็ม: ของขึ้นมือ แล้วซื้อกระเป๋ากลางปลดล็อกช่องเพิ่ม', async ({ page }, info) => {
  await open(page, '?day=3&time=10:00&money=3000&weather=sun')
  // ทำให้กระเป๋าเล็กเต็ม: มือถือเมล็ด, 2 ช่องเป็นของต่างชนิด
  await page.evaluate(() => {
    const g = window.__valley!
    const inv = g.snapshot().inventory
    inv.items = [{ id: 'chili', count: 2 }, { id: 'lemongrass', count: 1 }]
    g.setInventory(inv)
  })
  const p2 = cell(0, 1)
  await ripe(page, p2, 'cucumber') // แตงกวาสุก (เก็บด้วยมือ)
  await aimCell(page, COL, ROW + 1, 0)
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('มือและกระเป๋าเต็ม เก็บของหรือใส่กล่องส่งของก่อน')
  expect(await plot(page, p2)).toMatchObject({ crop: 'cucumber', stage: 3 }) // ยังไม่ถูกเก็บ
  await page.getByTestId('btn-stow').tap()
  await expect(page.getByTestId('toast')).toHaveText('กระเป๋าเต็ม ของยังอยู่ในมือ')

  // ซื้อกระเป๋ากลาง 2,500 เหรียญ
  await openShop(page, 'grocery')
  await page.getByTestId('buy-bag:medium').tap()
  let s = await snap(page)
  expect(s.money).toBe(500)
  expect(s.inventory.size).toBe('medium')
  expect([s.inventory.tools.length, s.inventory.items.length]).toEqual([4, 4])
  await expect(page.getByTestId('offer-bag:large')).toContainText('6000 เหรียญ') // ใบใหญ่ขายหลังซื้อใบกลาง
  await page.getByTestId('panel-close').tap()
  await backToFarm(page)
  await page.getByTestId('btn-bag').tap()
  await expect(page.getByTestId('panel-title')).toHaveText('กระเป๋า · กระเป๋ากลาง')
  await expect(page.getByTestId('bag-item-3')).toBeVisible()
  await expect(page.getByTestId('bag-lock-item-4')).toBeVisible()
  await expect(page.getByTestId('bag-lock-item-3')).toHaveCount(0)
  // แตะช่องของ → รายละเอียดบอกราคาขาย + ปุ่มถือ/วางลงพื้น
  await page.getByTestId('bag-item-0').tap()
  await expect(page.getByTestId('bag-detail')).toHaveText('พริก ×2 · ขายได้ชิ้นละ 50 เหรียญ')
  await shot(page, info, 3, '05-bag-medium')
  await page.getByTestId('bag-act-hold').tap()
  s = await snap(page)
  expect(s.handItem).toEqual({ id: 'chili', count: 2 })
  expect(s.carried).toBe('chili')
  await page.getByTestId('panel-close').tap()
  // ตอนนี้เก็บแตงกวาได้แล้ว (มีช่องว่าง) — ผลลงกระเป๋าเพราะมือถือพริกอยู่
  await aimCell(page, COL, ROW + 1, 0)
  await pressUse(page)
  await expect.poll(async () => (await snap(page)).inventory.items.some((st) => st?.id === 'cucumber')).toBe(true)
  await expect(page.getByTestId('toast')).toContainText('เก็บเข้ากระเป๋า')
})

test('ตะกร้า: ซื้อ ถือ เก็บผลลงตะกร้า แล้วเทลงกล่องส่งของทีเดียว', async ({ page }, info) => {
  await open(page, '?day=3&time=10:00&money=4500&weather=sun')
  await page.getByTestId('btn-stow').tap() // เก็บเมล็ดเข้ากระเป๋า
  await openShop(page, 'grocery')
  await expect(page.getByTestId('offer-basket')).toContainText('4000 เหรียญ')
  await page.getByTestId('buy-basket').tap()
  let s = await snap(page)
  expect(s.money).toBe(500)
  await expect(page.getByTestId('offer-basket')).toHaveCount(0) // มีแล้วไม่ขายซ้ำ
  await page.getByTestId('panel-close').tap()
  await backToFarm(page)
  // ถือตะกร้า
  for (let i = 0; i < 4 && (await snap(page)).handItem?.id !== 'basket'; i++) await page.getByTestId('slot-4').tap()
  expect((await snap(page)).handItem?.id).toBe('basket')
  // เก็บผล 3 ช่องด้วยมือ ลงตะกร้าทั้งหมด
  await ripe(page, cell(1, 0), 'cucumber')
  await ripe(page, cell(-1, 0), 'cucumber')
  await ripe(page, cell(0, 1), 'morningglory')
  for (const [dc, dr, facing] of [[1, 0, 1], [-1, 0, 3], [0, 1, 0]] as const) {
    await aimCell(page, COL + dc, ROW + dr, facing)
    await pressUse(page)
    await expect.poll(async () => (await plot(page, cell(dc, dr))).stage).toBeLessThan(3)
  }
  s = await snap(page)
  expect(s.inventory.basket).toEqual([{ id: 'cucumber', count: 2 }, { id: 'morningglory', count: 1 }])
  await expect(page.getByTestId('slot-4-count')).toHaveText('3')
  await expect(page.getByTestId('toast')).toContainText('ใส่ตะกร้า (3/30)')
  await shot(page, info, 3, '06-basket')
  // เทลงกล่องส่งของ
  await atSpot(page, 'sell')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('เทตะกร้าลงกล่องส่งของ 3 ชิ้น')
  s = await snap(page)
  expect(s.inventory.basket).toEqual([])
  expect(s.handItem?.id).toBe('basket')
  expect(s.shipping.box).toEqual([{ id: 'cucumber', count: 2 }, { id: 'morningglory', count: 1 }])
  // นอนก่อน 17:00: เช้าวันใหม่ได้เงินจากรอบเก็บของเมื่อวาน
  await page.evaluate(() => window.__valley!.sleepNow())
  s = await snap(page)
  expect(s.money).toBe(500 + 2 * 65 + 35)
  expect(s.lastReport?.shipped).toBe(165)
  await expect(page.getByTestId('toast')).toContainText('ได้ 165 เหรียญ')
})

test('เซฟ/โหลดเก็บกระเป๋า ของในมือ และกล่องส่งของครบ', async ({ page }) => {
  await open(page, '?day=2&time=10:00')
  await page.evaluate(async () => {
    const g = window.__valley!
    const inv = g.snapshot().inventory
    inv.items = [{ id: 'chili', count: 4 }, null]
    g.setInventory(inv)
    await g.saveSlot(1)
  })
  const saved = await snap(page)
  await open(page, '')
  const info = await page.evaluate(() => window.__valley!.loadSlot(1))
  expect(info.save).not.toBeNull()
  const s = await snap(page)
  expect(s.inventory).toEqual(saved.inventory)
  expect(s.handItem).toEqual({ id: 'seed:radish', count: 9 })
  await expect(page.getByTestId('slot-3')).toHaveAttribute('data-item', 'เมล็ดหัวแรดิช')
  await waitSim(page, 0.2)
})
