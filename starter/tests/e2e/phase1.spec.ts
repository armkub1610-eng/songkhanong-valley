// เฟส 1 — บังคับมือถือในฉาก 2D: ปุ่มใช้ ปุ่มเก็บ แถบเครื่องมือ กระเป๋า ตั้งค่า (HARVEST_PLAN 3.0) ทดสอบด้วยนิ้วจำลองล้วน
// เขียนใหม่ 22 ธ.ค. 2026 จากชุด 3D เดิม: ผัง HUD อยู่ใน hud-v4.spec จอยใน controls2d.spec แตะคนเพื่อคุยใน farm2d.spec ซูมใน zoom2d.spec
// (กล้องหมุน/ถ่างนิ้ว/แตะสองครั้งเป็นของฉาก 3D เท่านั้น จึงตัดออก)
import { expect, test, type Page } from '@playwright/test'
import { aimCell, center, fingers, openGame, pickTool, shot, snap, waitSim } from './helpers'

test.beforeEach(({}, info) => {
  test.skip(!info.project.use.hasTouch, 'เฟส 1 ตัดสินที่จอมือถือแบบ touch')
})

const open = (page: Page, query = '?time=9:00&weather=sun') => openGame(page, query, '')
const plot = async (page: Page, id: string) => (await snap(page)).plots.find((p) => p.id === id)!
/** กลางผืนที่ถางไว้แล้วตั้งแต่วันแรก (FIELD.cleared) */
const [COL, ROW] = [32, 2]
/** ลานว่างฝั่งตะวันออกของไร่: ไม่มีคน แปลง หรือจุดใช้งานในระยะ */
const YARD = { x: 1, z: 8 }

/** กดปุ่มใช้แล้วรอให้ท่าใช้จบ */
async function pressUse(page: Page) {
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).using, { timeout: 30_000 }).toBeNull()
}

test('ไถ หว่าน รด เก็บ ด้วยปุ่ม: ไอคอนปุ่มใช้บอกงาน ของที่เก็บชูเหนือหัว เก็บ/วาง/หยิบได้', async ({ page }, info) => {
  const errors = await open(page)
  expect(await page.evaluate(() => !!window.__valley!.flat())).toBe(true) // ฉาก 2D จริง
  const p1 = await aimCell(page, COL + 1, ROW, 1) // ดินว่างยังไม่พรวน ทางขวาของตัวละคร
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'hoe') // ไอคอนปุ่มใช้บอกว่าช่องนี้ต้องใช้จอบ

  // ถือบัวรดน้ำอยู่ → บอกให้ลองจอบ และดินไม่เปลี่ยน
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('ลองใช้จอบ')
  expect((await plot(page, p1)).tilled).toBe(false)

  await pickTool(page, 'hoe')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).using).toBe('hoe') // เล่นท่าจอบ
  await expect.poll(async () => (await plot(page, p1)).tilled, { timeout: 30_000 }).toBe(true)
  await expect.poll(async () => (await snap(page)).using, { timeout: 30_000 }).toBeNull()
  await shot(page, info, 1, '04-tilled')

  // หว่าน: เลือกช่องเมล็ดในแถบ (ซองแรก 9 เมล็ด) แล้วกดใช้ — หว่านช่องที่พรวนแล้วรอบตัว
  await expect(page.getByTestId('slot-3')).toHaveAttribute('data-item', 'เมล็ดหัวแรดิช')
  await expect(page.getByTestId('slot-3-count')).toHaveText('9')
  await page.getByTestId('slot-3').tap()
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'seed')
  await pressUse(page)
  await expect.poll(async () => (await plot(page, p1)).crop).toBe('radish')
  expect(await plot(page, p1)).toMatchObject({ crop: 'radish', stage: 0, wet: false })
  await expect(page.getByTestId('toast')).toHaveText('ปลูกหัวแรดิชแล้ว')
  await expect(page.getByTestId('slot-3-count')).toHaveText('8')
  await pickTool(page, 'can')
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'can')
  await pressUse(page)
  await expect.poll(async () => (await plot(page, p1)).wet).toBe(true)
  await expect(page.getByTestId('toast')).toHaveText('รดน้ำแล้ว')

  // ปุ่มเก็บ: เมล็ดในมือเข้ากระเป๋า (มือว่างไว้รับผล)
  await page.getByTestId('btn-stow').tap()
  let s = await snap(page)
  expect(s.handItem).toBeNull()
  expect(s.inventory.items[0]).toEqual({ id: 'seed:radish', count: 8 })

  // เก็บผลสุกด้วยมือ ไม่ต้องหยิบเคียว → ชูเหนือหัว (แตงกวาเก็บซ้ำได้ ต้นยังอยู่)
  await page.evaluate(([col, row]) => window.__valley!.setPlot(`f${col}-${row}`, { debris: null, tilled: true, wet: true, crop: 'cucumber', stage: 3 }), [COL, ROW + 1])
  const p2 = await aimCell(page, COL, ROW + 1, 0)
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'hand')
  await pressUse(page)
  await expect.poll(async () => (await snap(page)).carried).toBe('cucumber')
  const got = await snap(page)
  expect(got.handItem).toEqual({ id: 'cucumber', count: 1 })
  expect(got.tool).toBe('can') // ไม่ได้สลับไปถือเคียว
  expect(got.plots.find((p) => p.id === p2)).toMatchObject({ crop: 'cucumber', regrown: true })
  await expect(page.getByTestId('btn-stow')).toHaveAttribute('data-carrying', '1')
  await waitSim(page, 0.6)
  await shot(page, info, 1, '05-carry-overhead')

  // ปุ่มเก็บ: แตะ = เข้ากระเป๋า
  await page.getByTestId('btn-stow').tap()
  s = await snap(page)
  expect(s.carried).toBeNull()
  expect(s.inventory.items[1]).toEqual({ id: 'cucumber', count: 1 })
  // แตะช่องของในมือ: แตงกวาในกระเป๋า → หยิบขึ้นมาถือ
  await page.getByTestId('slot-4').tap()
  await expect.poll(async () => (await snap(page)).carried).toBe('cucumber')
  // กดปุ่มเก็บค้างแล้วปล่อย = วางลงพื้นตรงหน้า (ยืนบนลานว่าง ไม่วางทับแปลง)
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [YARD.x, YARD.z])
  const f = await fingers(page)
  const stow = await center(page, 'btn-stow')
  await f.tap(1, stow.x, stow.y, 650)
  await expect.poll(async () => (await snap(page)).ground.length).toBe(1)
  s = await snap(page)
  expect(s.carried).toBeNull()
  expect(s.ground[0]).toMatchObject({ item: 'cucumber', count: 1 })
  await shot(page, info, 1, '06-placed-on-ground')
  // ปุ่มใช้ตอนของอยู่ตรงหน้า = หยิบขึ้นมา (ไอคอนมือ)
  await expect.poll(async () => (await snap(page)).target?.kind).toBe('item')
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'hand')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).carried).toBe('cucumber')
  expect((await snap(page)).ground).toHaveLength(0)
  expect(errors, errors.join('\n')).toEqual([])
})

test('ปุ่มโปร่ง 70% จางเหลือ 35% เมื่อไม่ได้แตะ 4 วินาที แล้วกลับมาชัดทันทีเมื่อแตะจอ', async ({ page }) => {
  await open(page)
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [YARD.x, YARD.z])
  const vp = page.viewportSize()!
  const opacity = () => page.getByTestId('btn-stow').evaluate((e) => Number(getComputedStyle(e).opacity))
  const f = await fingers(page)
  const stick = { x: vp.width * 0.22, y: vp.height * 0.62 } // แตะฝั่งจอย: ไม่ได้สั่งให้เดินไปหาอะไร
  await f.tap(1, stick.x, stick.y)
  await expect.poll(opacity).toBeCloseTo(0.7, 1)
  await page.waitForTimeout(4600)
  await expect.poll(opacity).toBeCloseTo(0.35, 1)
  await f.tap(1, stick.x, stick.y)
  await expect.poll(opacity).toBeCloseTo(0.7, 1)
})

test('กระเป๋าและเมนูตั้งค่า: ถือเครื่องมือจากกระเป๋า ช่องล็อกบอกวิธีปลด สลับมือและขนาดปุ่มถูกจำไว้', async ({ page }, info) => {
  await open(page)
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [YARD.x, YARD.z])
  const vp = page.viewportSize()!
  // กระเป๋า: แผ่นเลื่อนขึ้นจากล่าง ชิดขอบล่าง
  await page.getByTestId('btn-bag').tap()
  await expect(page.getByTestId('panel-title')).toHaveText('กระเป๋า · กระเป๋าเล็ก')
  const sheet = (await page.getByTestId('panel').boundingBox())!
  expect(Math.round(sheet.y + sheet.height)).toBe(vp.height)
  expect(sheet.y).toBeGreaterThan(0) // เหลือขอบบนให้แตะปิด
  await shot(page, info, 1, '08-bag')
  // แตะช่องเครื่องมือ → รายละเอียด + ปุ่มถือ
  const second = (await snap(page)).inventory.tools[1]!
  await page.getByTestId('bag-tool-1').tap()
  await expect(page.getByTestId('bag-detail')).toBeVisible()
  await page.getByTestId('bag-act-hold').tap()
  expect((await snap(page)).tool).toBe(second)
  // ช่องล็อก: บอกวิธีปลดล็อก
  await page.getByTestId('bag-lock-item-2').tap()
  await expect(page.getByTestId('toast')).toHaveText('ซื้อกระเป๋าใบใหญ่ขึ้นได้ที่ร้านของชำ')
  // แตะนอกกรอบเพื่อปิด
  const f = await fingers(page)
  await f.tap(1, vp.width / 2, Math.max(4, sheet.y / 2))
  await expect(page.getByTestId('panel')).toBeHidden()
  expect((await snap(page)).panel).toBe(false)

  // เมนู: สลับมือ → ปุ่มใช้ย้ายไปซ้าย ปุ่มใหญ่ขึ้น 1.2 เท่า และจอยทำงานที่ครึ่งขวา
  const before = await center(page, 'btn-use')
  expect(before.x).toBeGreaterThan(vp.width / 2)
  await page.getByTestId('btn-menu').tap()
  await page.getByTestId('menu-settings').tap()
  await page.getByTestId('set-hand').tap()
  await page.getByTestId('set-scale').fill('120')
  await page.getByTestId('panel-close').tap()
  const use = await center(page, 'btn-use')
  expect(use.x).toBeLessThan(vp.width / 2)
  const scale = (await snap(page)).settings.buttonScale
  expect(scale).toBeGreaterThan(1)
  expect(use.w / before.w).toBeCloseTo(scale, 1)
  await shot(page, info, 1, '10-left-handed')
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [YARD.x, YARD.z])
  await f.down(2, vp.width * 0.8, vp.height * 0.6)
  await f.move(2, vp.width * 0.8, vp.height * 0.6 - 40)
  await waitSim(page, 0.5)
  expect((await snap(page)).player.speed).toBeGreaterThan(3)
  await f.up(2)
  expect((await snap(page)).settings).toMatchObject({ leftHanded: true })
  // ค่าตั้งถูกจำไว้เมื่อเปิดเกมใหม่
  await open(page)
  expect((await center(page, 'btn-use')).x).toBeLessThan(vp.width / 2)
  expect((await snap(page)).settings).toMatchObject({ leftHanded: true, buttonScale: scale })
  await page.evaluate(() => localStorage.clear())
})

test('เดินด้วยนิ้วซ้ายพร้อมกดใช้ด้วยนิ้วขวา 60 วินาที ไม่มีการกดพลาด', async ({ page }, info) => {
  test.setTimeout(240_000)
  await open(page, '?time=20:30&weather=sun') // หลังสองทุ่มชาวบ้านกลับบ้านหมด กดใช้แล้วไม่เปิดบทพูด
  const home = { x: 20, z: 3 } // ทุ่งโล่งฝั่งตะวันออก ห่างประตูและของที่กดได้ทุกอย่างเกิน 6 ม. (ลานหน้าบ้านเดินไปถึงประตูแล้วเข้าออกบ้านเอง)
  // กดใช้แล้วไม่มีอะไรตรงหน้า (ถือบัวรดน้ำ: กดเปล่าไม่เหวี่ยง เดินต่อได้)
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [home.x, home.z])
  const vp = page.viewportSize()!
  const f = await fingers(page)
  const ox = vp.width * 0.22
  const oy = vp.height * 0.62
  const use = await center(page, 'btn-use')
  const start = await snap(page)
  expect(start.tool).toBe('can')
  await f.down(1, ox, oy)
  let presses = 0
  let moved = 0
  let last = start.player
  for (let i = 0; (await snap(page)).simTime - start.simTime < 60; i++) {
    // เดินวนไปเรื่อย ๆ ถ้าออกห่างจุดเริ่มเกิน 1.2 หน่วยให้โยกจอยกลับ (ขึ้นจอ = −z, ขวา = +x)
    const dx = home.x - last.x
    const dz = home.z - last.z
    const far = Math.hypot(dx, dz) > 1.2
    const a = far ? Math.atan2(dx, -dz) : i * 0.7
    await f.move(1, ox + Math.sin(a) * 26, oy - Math.cos(a) * 26)
    await f.down(2, use.x, use.y) // นิ้วขวากดปุ่มใช้ขณะนิ้วซ้ายยังลากอยู่
    await page.waitForTimeout(60)
    await f.up(2)
    presses++
    await page.waitForTimeout(240)
    const s = await snap(page)
    moved += Math.hypot(s.player.x - last.x, s.player.z - last.z)
    last = s.player
    if (i === 20) await shot(page, info, 1, '11-two-finger-play')
  }
  await f.up(1)
  const end = await snap(page)
  expect(end.simTime - start.simTime).toBeGreaterThanOrEqual(60)
  expect(end.counts.use - start.counts.use).toBe(presses) // กดกี่ครั้งนับได้เท่านั้น
  expect(end.counts.zoom).toBe(start.counts.zoom) // ไม่มีการซูมโดยไม่ตั้งใจ
  expect(end.counts.tapScene).toBe(start.counts.tapScene) // ไม่มีการแตะฉากหลุด
  expect(moved).toBeGreaterThan(40) // เดินต่อเนื่องตลอด ไม่สะดุดเพราะกดปุ่ม
  expect(end.building).toBeNull()
  expect(end.dialogue).toBe(false)
  expect(end.panel).toBe(false)
  expect(Math.hypot(end.player.x - home.x, end.player.z - home.z)).toBeLessThan(4) // ยังอยู่ในลาน
  info.annotations.push({ type: 'two-finger', description: `${presses} ครั้ง ใน 60 วินาที เดิน ${moved.toFixed(1)} หน่วย` })
})
