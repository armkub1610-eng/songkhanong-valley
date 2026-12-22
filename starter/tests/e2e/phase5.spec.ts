// เฟส 5: โลก 5 โซน ทางเชื่อม อาคารเข้าได้ ร้านในเมือง ชาวบ้านตามตาราง ระบบสนทนา แผนที่ (มือถือมาก่อน)
import { expect, test, type Page } from '@playwright/test'
import { fingers, openGame, shot, snap, waitSim } from './helpers'

test.beforeEach(({}, info) => {
  test.skip(info.project.name === 'desktop', 'เฟส 5 ทดสอบบนจอสัมผัสสองขนาด (PC ตรวจในชุดถดถอย)')
})

const g = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([name, a]) => (window.__valley as unknown as Record<string, (...x: unknown[]) => T>)[name as string](...(a as unknown[])), [fn, args] as const)

async function goTo(page: Page, x: number, z: number, target: string) {
  await g(page, 'teleport', x, z)
  await expect.poll(async () => (await snap(page)).target?.id).toBe(target)
}
async function toDoor(page: Page, zone: string, building: string) {
  if ((await snap(page)).zone !== zone) await g(page, 'gotoZone', zone)
  const door = (await snap(page)).spots.find((m) => m.key === `door:${building}`)!
  await goTo(page, door.x, door.z, `door:${building}`)
  return door
}
/** ลากจอยขึ้นสุด (วิ่งไปตามทิศกล้อง) จนเปลี่ยนโซน */
async function walkOut(page: Page, x: number, z: number, yaw: number, want: string) {
  await g(page, 'teleport', x, z)
  await g(page, 'setCamera', yaw, 0, 1)
  const vp = page.viewportSize()!
  const f = await fingers(page)
  const ox = vp.width * 0.22
  const oy = vp.height * 0.62
  await f.down(1, ox, oy)
  await f.move(1, ox, oy - 56)
  await expect.poll(async () => (await snap(page)).zone, { timeout: 30_000 }).toBe(want)
  await f.up(1)
}
const N = 0 // กล้องหันเหนือ: จอยขึ้น = −z
const E = -Math.PI / 2
const W = Math.PI / 2

test('เดินข้ามโซนด้วยจอยครบ 5 โซน: สวนกลาง → เมือง → หาดเปลือกหอย → ทุ่งโคลเวอร์ → สวนกลาง → เนินเมเปิล → สวนกลาง', async ({ page }, info) => {
  test.setTimeout(400_000)
  const errors = await openGame(page, '?day=2&time=10:00&weather=sun')
  expect((await snap(page)).zone).toBe('z01-farm')
  const perf: string[] = []
  const note = async (name: string) => {
    await waitSim(page, 0.6)
    const s = await snap(page)
    perf.push(`${name}: ${Math.round(s.fps)} fps · ${s.render.calls} draw · ${s.render.triangles} tri · ชาวบ้าน ${s.npcs.length}`)
    return s
  }
  // สวนกลาง → เมือง (ทางเหนือ)
  await walkOut(page, -5.5, -10.6, N, 'z02-riverside')
  let s = await note('เมืองทรงคนอง')
  expect(s.zoneName).toBe('เมืองทรงคนอง')
  await expect(page.getByTestId('zone')).toHaveText('เมืองทรงคนอง')
  expect(s.player.z).toBeGreaterThan(17) // โผล่ทางใต้ของเมือง
  expect(Math.abs(s.player.x)).toBeLessThan(3.5)
  expect(s.spots.filter((m) => m.action === 'enter')).toHaveLength(14) // อาคารในเมือง 14 หลังเข้าได้
  await shot(page, info, 5, '01-town-arrive')
  // เมือง → หาดเปลือกหอย (ทางตะวันออกด้านบน)
  await walkOut(page, 28.6, -9.5, E, 'z08-mudflat')
  s = await note('หาดเปลือกหอย')
  expect(s.zoneName).toBe('หาดเปลือกหอย')
  await shot(page, info, 5, '02-mudflat')
  // หาดเปลือกหอย → ทุ่งโคลเวอร์
  await walkOut(page, -18.6, 0, W, 'z07-ranch')
  s = await note('ทุ่งโคลเวอร์')
  expect(s.player.x).toBeGreaterThan(15) // โผล่ฝั่งตะวันออกของทุ่ง
  await shot(page, info, 5, '03-ranch')
  // ทุ่งโคลเวอร์ → สวนกลาง
  await walkOut(page, -18.6, 0, W, 'z01-farm')
  s = await note('สวนกลาง')
  expect(s.plots.length).toBeGreaterThan(0) // แปลงยังอยู่ครบ
  expect(s.plots.every((p) => p.rebuilds >= 0)).toBe(true)
  // สวนกลาง → เนินเมเปิล (เลี้ยวซ้ายออกจากสวน)
  await walkOut(page, -8.4, 2, W, 'z05-nipa-forest')
  s = await note('เนินเมเปิล')
  expect(s.zoneName).toBe('เนินเมเปิล')
  expect(s.spots.filter((m) => m.action === 'enter').map((m) => m.building).sort()).toEqual(['carpenter', 'lotus', 'mine'])
  await shot(page, info, 5, '04-bamboo-hill')
  // เนินเมเปิล → สวนกลาง
  await walkOut(page, 23.4, 0, E, 'z01-farm')
  s = await snap(page)
  expect(s.player.x).toBeLessThan(-2) // โผล่ทางออกซ้ายของสวน (จอยยังค้างอยู่ จึงเดินเข้ามาอีกได้หลายก้าวเมื่อเครื่องช้า)
  console.log(`[phase5 ${info.project.name}]\n` + perf.join('\n'))
  info.annotations.push({ type: 'perf', description: perf.join(' | ') })
  expect(errors, errors.join('\n')).toEqual([])
})

test('เข้าร้านของชำทางประตู: เวลาหยุด คุยกับพี่จันทร์ ซื้อของที่เคาน์เตอร์ แล้วออกมาหน้าร้าน', async ({ page }, info) => {
  const errors = await openGame(page, '?day=2&time=10:00&weather=sun')
  const door = await toDoor(page, 'z02-riverside', 'grocery')
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'hand')
  await shot(page, info, 5, '05-grocery-door')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe('grocery')
  let s = await snap(page)
  expect(s.indoor).toBe(true)
  await expect(page.getByTestId('zone')).toHaveText('ร้านของชำ')
  expect(s.npcs.map((n) => n.id).sort()).toEqual(['chan', 'nueng']) // เจ้าของร้านและลูกอยู่ในร้านเวลาทำงาน
  // เวลาในเกมหยุดเมื่ออยู่ในอาคาร
  const minute = s.clock.minute
  await waitSim(page, 1.2)
  expect((await snap(page)).clock.minute).toBe(minute)
  // คุยกับพี่จันทร์: ครั้งแรกเป็นบทเดิมของเกมต้นฉบับ
  const chan = s.npcs.find((n) => n.id === 'chan')!
  await goTo(page, chan.x - 0.9, chan.z + 0.9, 'chan')
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'talk')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('dialogue-name')).toHaveText('พี่จันทร์')
  await expect(page.getByTestId('dialogue-role')).toHaveText('เจ้าของร้านของชำ')
  const first = (await snap(page)).talk.chan.line
  expect(first.length).toBeGreaterThan(5)
  await expect(page.getByTestId('dialogue-text')).toHaveText(first) // ตัวหนังสือไหลจนครบ
  await shot(page, info, 5, '06-grocery-talk')
  await page.getByTestId('dialogue').tap()
  if (await page.getByTestId('dialogue').isVisible()) await page.getByTestId('dialogue').tap()
  await expect(page.getByTestId('dialogue')).toBeHidden()
  expect((await snap(page)).talk.chan.line).toBe(first)
  // เคาน์เตอร์ = หน้าซื้อของ
  await goTo(page, 0, -0.4, 'counter')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('panel-title')).toHaveText('ร้านของชำ · พี่จันทร์')
  await page.getByTestId('buy-seed:radish').tap()
  expect((await snap(page)).money).toBe(400)
  await shot(page, info, 5, '07-grocery-shop')
  await page.getByTestId('panel-close').tap()
  // ออกทางประตู → กลับมายืนหน้าร้านในเมือง
  await goTo(page, 0, 2.7, 'exit')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).zone).toBe('z02-riverside')
  s = await snap(page)
  expect(s.indoor).toBe(false)
  expect(Math.hypot(s.player.x - door.x, s.player.z - door.z)).toBeLessThan(0.5)
  expect(s.clock.minute).toBeGreaterThanOrEqual(minute)
  expect(errors, errors.join('\n')).toEqual([])
})

test('ป้ายหน้าประตู: ร้านปิดนอกเวลา บ้านคนเข้าได้ 08–20 เมื่อเจ้าของอยู่ ที่สาธารณะเปิดตลอด', async ({ page }) => {
  await openGame(page, '?day=2&time=7:00&weather=sun')
  await toDoor(page, 'z02-riverside', 'grocery')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('ร้านของชำ เปิด 09:00–17:00 · หยุด พ, อา')
  expect((await snap(page)).indoor).toBe(false)
  await toDoor(page, 'z02-riverside', 'chief')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('บ้านผู้ใหญ่สมบัติ · มาเยี่ยมได้ 08:00–20:00')
  await g(page, 'setHour', 10)
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe('chief')
  expect((await snap(page)).npcs.map((n) => n.id).sort()).toEqual(['jet', 'sombat'])
  await g(page, 'leaveBuilding')
  // ร้านในเมืองเข้าได้ครบเมื่อถึงเวลาเปิด: ลองทุกหลังที่เปิดอยู่ 11:00 วันอังคาร
  await g(page, 'setHour', 11)
  const opened: string[] = []
  for (const b of ['clinic', 'library', 'smith', 'kitchen', 'radio', 'lab', 'hall', 'temple', 'market', 'pier', 'niam']) {
    await toDoor(page, 'z02-riverside', b)
    await page.getByTestId('btn-use').tap()
    await expect.poll(async () => (await snap(page)).building, { message: b }).toBe(b)
    opened.push(b)
    await goTo(page, 0, 2.7, 'exit')
    await page.getByTestId('btn-use').tap()
    await expect.poll(async () => (await snap(page)).zone).toBe('z02-riverside')
  }
  expect(opened).toHaveLength(11)
  // ร้านดอกไม้หยุดวันอังคาร
  await toDoor(page, 'z02-riverside', 'florist')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toContainText('หยุด อ')
  // ศาลาบัว (ที่สาธารณะ) เปิดตลอดแม้ตอนกลางคืน
  await g(page, 'setHour', 23)
  await toDoor(page, 'z05-nipa-forest', 'lotus')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe('lotus')
})

test('ชาวบ้านมาตามตารางเวลา: เวลางานอยู่ในร้าน เลิกงานออกมาลานเมือง ค่ำกลับบ้าน วันฝนไม่ออกมา', async ({ page }, info) => {
  const errors = await openGame(page, '?day=2&time=10:00&weather=sun&zone=z02-riverside')
  let s = await snap(page)
  const ids = (x: typeof s) => x.npcs.map((n) => n.id)
  expect(ids(s)).not.toContain('chan') // 10:00 พี่จันทร์อยู่ในร้าน
  expect(ids(s)).toContain('saeng') // แสงทำงานกลางแจ้งที่ท่าเรือ
  expect(ids(s)).toContain('busaba') // ร้านดอกไม้หยุดวันอังคาร บุษบาออกมาลานวัด
  await g(page, 'setHour', 18)
  await expect.poll(async () => ids(await snap(page))).toContain('chan')
  s = await snap(page)
  expect(s.npcs.length).toBeGreaterThan(8)
  // ทุกคนมีป้ายชื่อ และยืนไม่ทับกัน
  for (const n of s.npcs) await expect(page.locator(`[data-label="npc:${n.id}"]`)).toHaveText(n.name)
  for (let i = 0; i < s.npcs.length; i++)
    for (let j = i + 1; j < s.npcs.length; j++) expect(Math.hypot(s.npcs[i].x - s.npcs[j].x, s.npcs[i].z - s.npcs[j].z)).toBeGreaterThan(0.8)
  const chan = s.npcs.find((n) => n.id === 'chan')!
  await g(page, 'teleport', 0, 12.5) // ยืนทางใต้ของลาน มองขึ้นเหนือเห็นทั้งลานกลางเมือง
  await g(page, 'setCamera', 0, 0, 1)
  await waitSim(page, 0.6)
  s = await snap(page)
  await shot(page, info, 5, '08-town-evening')
  const evening = `เมืองตอน 18:00: ${Math.round(s.fps)} fps · ${s.render.calls} draw · ${s.render.triangles} tri · ชาวบ้าน ${s.npcs.length}`
  console.log(`[phase5 ${info.project.name}] ${evening}`)
  info.annotations.push({ type: 'perf', description: evening })
  // คุยกับคนเดิมซ้ำในวันเดียวกันได้บทเดิม; วันถัดไปได้บทใหม่ที่ไม่ซ้ำเมื่อวาน
  const talk = async () => {
    await goTo(page, chan.x, chan.z + 1, 'chan')
    await page.getByTestId('btn-use').tap()
    const t = (await snap(page)).talk.chan.line
    await expect(page.getByTestId('dialogue-text')).toHaveText(t)
    await page.getByTestId('dialogue').tap()
    if (await page.getByTestId('dialogue').isVisible()) await page.getByTestId('dialogue').tap()
    await expect(page.getByTestId('dialogue')).toBeHidden()
    return t
  }
  const day1 = await talk()
  expect(await talk()).toBe(day1)
  await g(page, 'setDay', s.clock.dayIndex + 1) // พุธ: ร้านของชำหยุด พี่จันทร์อยู่ลานเมืองทั้งวัน
  const day2 = await talk()
  expect(day2).not.toBe(day1)
  expect(day2.length).toBeGreaterThan(5)
  // ค่ำ: ทุกคนกลับบ้าน
  await g(page, 'setHour', 21)
  await expect.poll(async () => (await snap(page)).npcs.length).toBe(0)
  await expect(page.locator('[data-label^="npc:"]')).toHaveCount(0)
  // วันฝน: นอกเวลางานอยู่ในอาคาร
  await openGame(page, '?day=3&time=12:00&weather=rain&zone=z02-riverside')
  expect(ids(await snap(page))).not.toContain('chan')
  // สวนกลาง: ลุงเข่งเฝ้าประตูน้ำตั้งแต่เช้า มะปรางมาดูแปลงหลังเลิกงาน
  await openGame(page, '?day=2&time=6:00&weather=sun')
  expect(ids(await snap(page))).toEqual(['kheng'])
  await g(page, 'setHour', 17)
  await expect.poll(async () => ids(await snap(page)).sort()).toEqual(['kheng', 'maprang'])
  expect(errors, errors.join('\n')).toEqual([])
})

test('แผนที่: 5 โซน ตำแหน่งปัจจุบัน อาคาร เวลาเปิด และคนที่อยู่ตอนนี้ — แผงไม่ล้นจอ', async ({ page }, info) => {
  const errors = await openGame(page, '?day=2&time=10:00&weather=sun')
  await page.getByTestId('btn-map').tap()
  await expect(page.getByTestId('panel-title')).toHaveText('แผนที่ทรงคนอง')
  for (const k of ['A', 'B', 'C', 'D', 'E']) await expect(page.getByTestId(`map-zone-${k}`)).toBeVisible()
  await expect(page.getByTestId('map-zone-A')).toHaveAttribute('data-here', '1')
  await expect(page.getByTestId('map-dot')).toBeVisible() // จุดบอกตำแหน่งบนภาพแผนที่
  await expect(page.getByTestId('map-selected')).toHaveText('สวนกลาง')
  await expect(page.getByTestId('map-outside')).toContainText('ลุงเข่ง')
  // ปุ่มโซนแตะง่าย (≥ 44 px) และแผงอยู่ในจอ
  const vp = page.viewportSize()!
  for (const k of ['A', 'B', 'C', 'D', 'E']) {
    const b = (await page.getByTestId(`map-zone-${k}`).boundingBox())!
    expect(Math.min(b.width, b.height) + 20).toBeGreaterThanOrEqual(44) // ป้ายบนภาพขยายพื้นที่แตะข้างละ 10 px (::after)
    expect(b.x).toBeGreaterThanOrEqual(0)
    expect(b.x + b.width).toBeLessThanOrEqual(vp.width)
  }
  const paused = (await snap(page)).clock.minute
  await page.getByTestId('map-zone-D').tap()
  await expect(page.getByTestId('map-selected')).toHaveText('เมืองทรงคนอง')
  await expect(page.getByTestId('map-building-grocery')).toContainText('เปิด 09:00–17:00 · หยุด พ, อา')
  await expect(page.getByTestId('map-building-grocery')).toContainText('เข้าได้')
  await expect(page.getByTestId('map-building-grocery')).toContainText('อยู่ข้างใน: พี่จันทร์ · หนึ่ง')
  await expect(page.getByTestId('map-building-florist')).toContainText('ปิด')
  await expect(page.locator('[data-testid^="map-building-"]')).toHaveCount(14)
  await shot(page, info, 5, '09-map')
  expect((await snap(page)).clock.minute).toBe(paused) // เปิดแผนที่ เวลาหยุด
  await page.getByTestId('panel-close').tap()
  await expect(page.getByTestId('panel')).toBeHidden()
  expect(errors, errors.join('\n')).toEqual([])
})

test('ร้านอื่นในเมือง: กินข้าวที่เรือนครัวเพ็ญฟื้นพลัง ซื้อไม้ที่ช่างไม้ หมดสติแล้วตื่นที่คลินิก', async ({ page }, info) => {
  const errors = await openGame(page, '?day=2&time=12:00&weather=sun&money=1000')
  await g(page, 'setVitals', 20, 30)
  await toDoor(page, 'z02-riverside', 'kitchen')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe('kitchen')
  await goTo(page, 0, -0.4, 'counter')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('panel-title')).toHaveText('เรือนครัวเพ็ญ · เพ็ญ')
  await page.getByTestId('buy-meal:curry-rice').tap()
  await expect(page.getByTestId('toast')).toHaveText('กินข้าวราดแกงแล้ว · พลัง 60/100')
  let s = await snap(page)
  expect(s.money).toBe(920)
  expect(s.vitals).toMatchObject({ energy: 60, fatigue: 20 })
  await shot(page, info, 5, '10-kitchen')
  await page.getByTestId('panel-close').tap()
  await g(page, 'leaveBuilding')
  // ช่างไม้ (เนินเมเปิล) เปิด 11–17
  await toDoor(page, 'z05-nipa-forest', 'carpenter')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe('carpenter')
  await page.getByTestId('btn-stow').tap() // เก็บเมล็ดเข้ากระเป๋า ให้มือว่างรับไม้
  await goTo(page, 0, -0.4, 'counter')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('offer-wood')).toContainText('50 เหรียญ')
  await page.getByTestId('qty-plus-wood').tap()
  await page.getByTestId('buy-wood').tap()
  s = await snap(page)
  expect(s.money).toBe(820)
  expect(s.inventory.items.find((st) => st?.id === 'wood')?.count).toBe(2) // ของที่ซื้อเข้ากระเป๋า
  await page.getByTestId('panel-close').tap()
  // เคาน์เตอร์ของที่ที่ยังไม่มีของขาย บอกบริการของที่นั่น
  await g(page, 'leaveBuilding')
  await toDoor(page, 'z05-nipa-forest', 'lotus')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe('lotus')
  await goTo(page, 0, -0.4, 'counter')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('ศาลาริมบึง · ถวายของ จ้างภูตน้ำค้าง')
  // หมดสติ → ตื่นที่คลินิกในเมือง 10:00 วันถัดไป
  await g(page, 'leaveBuilding')
  const day = (await snap(page)).clock.dayIndex
  await g(page, 'collapseNow')
  await expect.poll(async () => (await snap(page)).building, { timeout: 30_000 }).toBe('clinic')
  s = await snap(page)
  expect(s.clock.dayIndex).toBe(day + 1)
  expect(s.clock.time).toBe('10:00')
  expect(s.returnTo?.zone).toBe('z02-riverside')
  await shot(page, info, 5, '11-wake-at-clinic')
  expect(errors, errors.join('\n')).toEqual([])
})
