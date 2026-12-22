// เฟส 5: โลก 8 โซน ทางเชื่อม อาคารเข้าได้ ร้านในเมือง ชาวบ้านตามตาราง ระบบสนทนา แผนที่ (มือถือมาก่อน)
import { expect, test, type Page } from '@playwright/test'
import { BUILDING, VILLAGER } from '../../src/data/town'
import { openGame, shot, snap, waitSim } from './helpers'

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
// เดินข้ามโซนครบทุกทาง: zones2d.spec (เดิมใช้มุมกล้องของฉาก 3D)
const nameOf = (id: string) => VILLAGER[id].name

test('เข้าร้านของชำทางประตู: เวลาหยุด คุยกับพี่จันทร์ ซื้อของที่เคาน์เตอร์ แล้วออกมาหน้าร้าน', async ({ page }, info) => {
  const errors = await openGame(page, '?day=3&time=10:00&weather=sun', '')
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
  await goTo(page, chan.x + 1.3, chan.z, 'chan')
  await expect(page.getByTestId('btn-use')).toHaveAttribute('data-icon', 'talk')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('dialogue-name')).toHaveText(nameOf('chan'))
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
  await goTo(page, 0, -0.7, 'counter')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('panel-title')).toHaveText(`ร้านของชำ · ${nameOf('chan')}`)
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
  expect(Math.hypot(s.player.x - door.x, s.player.z - door.z)).toBeLessThan(2.5) // ยืนบนบันไดหน้าร้าน
  expect(s.clock.minute).toBeGreaterThanOrEqual(minute)
  expect(errors, errors.join('\n')).toEqual([])
})

test('ป้ายหน้าประตู: ร้านปิดนอกเวลา บ้านคนเข้าได้ 08–20 เมื่อเจ้าของอยู่ ที่สาธารณะเปิดตลอด', async ({ page }) => {
  await openGame(page, '?day=5&time=7:00&weather=sun', '') // ศุกร์: ร้านในเมืองเปิดครบ
  await toDoor(page, 'z02-riverside', 'grocery')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText('ร้านของชำ เปิด 08:00–18:00 · หยุด อ, อา')
  expect((await snap(page)).indoor).toBe(false)
  await toDoor(page, 'z03-plaza', 'chief')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toHaveText(`${BUILDING.chief.name} · มาเยี่ยมได้ 08:00–20:00`)
  await g(page, 'setHour', 10)
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe('chief')
  expect((await snap(page)).npcs.map((n) => n.id).sort()).toEqual(['jet', 'sombat'])
  await g(page, 'leaveBuilding')
  await g(page, 'gotoZone', 'z02-riverside')
  // ร้านในเมืองเข้าได้ครบเมื่อถึงเวลาเปิด: ลองทุกหลังที่เปิดอยู่ 11:00 วันอังคาร
  await g(page, 'setHour', 11)
  const opened: string[] = []
  for (const b of ['clinic', 'library', 'smith', 'kitchen', 'radio', 'lab', 'hall', 'temple', 'florist', 'niam']) {
    await toDoor(page, 'z02-riverside', b)
    await page.getByTestId('btn-use').tap()
    await expect.poll(async () => (await snap(page)).building, { message: b }).toBe(b)
    opened.push(b)
    await goTo(page, 0, 2.7, 'exit')
    await page.getByTestId('btn-use').tap()
    await expect.poll(async () => (await snap(page)).zone).toBe('z02-riverside')
  }
  expect(opened).toHaveLength(10)
  // ร้านดอกไม้หยุดวันอังคาร
  await g(page, 'setDay', 15)
  await toDoor(page, 'z02-riverside', 'florist')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('toast')).toContainText('วันหยุดร้าน')
  // ศาลาบัว (ที่สาธารณะ) เปิดตลอดแม้ตอนกลางคืน
  await g(page, 'setHour', 23)
  await toDoor(page, 'z06-mountain', 'lotus')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe('lotus')
})

test('ชาวบ้านมาตามตารางเวลา: เวลางานอยู่ในร้าน เลิกงานออกมาลานเมือง ค่ำกลับบ้าน วันฝนไม่ออกมา', async ({ page }, info) => {
  const errors = await openGame(page, '?day=3&time=10:00&weather=sun&zone=z08-mudflat', '')
  let s = await snap(page)
  const ids = (x: typeof s) => x.npcs.map((n) => n.id)
  expect(ids(s)).not.toContain('chan') // 10:00 พี่จันทร์อยู่ในร้าน
  expect(ids(s)).toContain('saeng') // แสงทำงานกลางแจ้งที่ท่าเรือ
  expect(ids(s)).toContain('rin') // คลินิกหยุดวันพุธ ออกมาที่ท่าเรือ
  await g(page, 'gotoZone', 'z03-plaza')
  await g(page, 'setHour', 18.8)
  await expect.poll(async () => ids(await snap(page))).toContain('chan')
  s = await snap(page)
  expect(s.npcs.length).toBeGreaterThan(3)
  // ทุกคนมีป้ายชื่อ และยืนไม่ทับกัน
  for (const n of s.npcs) expect(n.name).toBe(nameOf(n.id))
  for (let i = 0; i < s.npcs.length; i++)
    for (let j = i + 1; j < s.npcs.length; j++) expect(Math.hypot(s.npcs[i].x - s.npcs[j].x, s.npcs[i].z - s.npcs[j].z)).toBeGreaterThan(0.8)
  const chan = s.npcs.find((n) => n.id === 'chan')!
  await g(page, 'teleport', 0, 12.5) // ยืนทางใต้ของลาน มองขึ้นเหนือเห็นทั้งลานกลางเมือง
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
  await g(page, 'setDay', s.clock.dayIndex + 1) // เย็นวันถัดไป
  const day2 = await talk()
  expect(day2).not.toBe(day1)
  expect(day2.length).toBeGreaterThan(5)
  // ค่ำ: ทุกคนกลับบ้าน
  await g(page, 'setHour', 21)
  await expect.poll(async () => (await snap(page)).npcs.length).toBe(0)
  await expect(page.locator('[data-label^="npc:"]')).toHaveCount(0)
  // วันฝน: นอกเวลางานอยู่ในอาคาร
  await openGame(page, '?day=2&time=12:00&weather=rain&zone=z03-plaza', '')
  expect(ids(await snap(page))).not.toContain('chan')
  // สวนกลาง: ลุงเข่งเฝ้าประตูน้ำตั้งแต่เช้า มะปรางมาดูแปลงหลังเลิกงาน
  await openGame(page, '?day=2&time=6:00&weather=sun', '')
  expect(ids(await snap(page))).toEqual(['kheng'])
  await g(page, 'setHour', 17)
  await expect.poll(async () => ids(await snap(page)).sort()).toEqual(['kheng', 'maprang'])
  expect(errors, errors.join('\n')).toEqual([])
})

test('แผนที่: 8 โซน ตำแหน่งปัจจุบัน อาคาร เวลาเปิด และคนที่อยู่ตอนนี้ — แผงไม่ล้นจอ', async ({ page }, info) => {
  const errors = await openGame(page, '?day=3&time=10:00&weather=sun', '')
  await page.getByTestId('btn-map').tap()
  await expect(page.getByTestId('panel-title')).toHaveText('แผนที่ฮันนี่ฮิลล์')
  for (const k of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']) await expect(page.getByTestId(`map-zone-${k}`)).toBeVisible()
  await expect(page.getByTestId('map-zone-A')).toHaveAttribute('data-here', '1')
  await expect(page.getByTestId('map-dot')).toBeVisible() // จุดบอกตำแหน่งบนภาพแผนที่
  await expect(page.getByTestId('map-selected')).toHaveText('ฟาร์ม')
  await expect(page.getByTestId('map-outside')).toContainText(nameOf('kheng'))
  // ปุ่มโซนแตะง่าย (≥ 44 px) และแผงอยู่ในจอ
  const vp = page.viewportSize()!
  for (const k of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']) {
    const b = (await page.getByTestId(`map-zone-${k}`).boundingBox())!
    expect(Math.min(b.width, b.height) + 20).toBeGreaterThanOrEqual(44) // ป้ายบนภาพขยายพื้นที่แตะข้างละ 10 px (::after)
    expect(b.x).toBeGreaterThanOrEqual(0)
    expect(b.x + b.width).toBeLessThanOrEqual(vp.width)
  }
  const paused = (await snap(page)).clock.minute
  await page.getByTestId('map-zone-D').tap()
  await expect(page.getByTestId('map-selected')).toHaveText('เมืองฮันนี่ฮิลล์')
  await expect(page.getByTestId('map-building-grocery')).toContainText('เปิด 08:00–18:00 · หยุด อ, อา')
  await expect(page.getByTestId('map-building-grocery')).toContainText('เข้าได้')
  await expect(page.getByTestId('map-building-grocery')).toContainText(`อยู่ข้างใน: ${nameOf('chan')} · ${nameOf('nueng')}`)
  await expect(page.getByTestId('map-building-clinic')).toContainText('ปิด')
  await expect(page.locator('[data-testid^="map-building-"]')).toHaveCount(11)
  await shot(page, info, 5, '09-map')
  expect((await snap(page)).clock.minute).toBe(paused) // เปิดแผนที่ เวลาหยุด
  await page.getByTestId('panel-close').tap()
  await expect(page.getByTestId('panel')).toBeHidden()
  expect(errors, errors.join('\n')).toEqual([])
})

test('ร้านอื่นในเมือง: กินข้าวที่เรือนครัวเพ็ญฟื้นพลัง ซื้อไม้ที่ช่างไม้ หมดสติแล้วตื่นที่คลินิก', async ({ page }, info) => {
  const errors = await openGame(page, '?day=2&time=12:00&weather=sun&money=1000', '')
  await g(page, 'setVitals', 20, 30)
  await toDoor(page, 'z02-riverside', 'kitchen')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe('kitchen')
  await goTo(page, 0, -0.7, 'counter')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('panel-title')).toHaveText(`${BUILDING.kitchen.name} · ${nameOf('pen')}`)
  await page.getByTestId('buy-meal:curry-rice').tap()
  await expect(page.getByTestId('toast')).toHaveText('กินข้าวราดแกงแล้ว · พลัง 60/100')
  let s = await snap(page)
  expect(s.money).toBe(920)
  expect(s.vitals).toMatchObject({ energy: 60, fatigue: 20 })
  await shot(page, info, 5, '10-kitchen')
  await page.getByTestId('panel-close').tap()
  await g(page, 'leaveBuilding')
  // ช่างไม้ (ป่าเมเปิล) เปิด 11–17
  await toDoor(page, 'z04-forest', 'carpenter')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe('carpenter')
  await page.getByTestId('btn-stow').tap() // เก็บเมล็ดเข้ากระเป๋า ให้มือว่างรับไม้
  await goTo(page, 0, -0.7, 'counter')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('offer-wood')).toContainText('ไม้ 10 ท่อน')
  await page.getByTestId('buy-wood').tap()
  s = await snap(page)
  expect(s.money).toBe(420)
  expect(s.home.wood).toBe(10) // ไม้มัดละ 10 ท่อนเข้ากองไม้ที่บ้าน
  await page.getByTestId('panel-close').tap()
  // เคาน์เตอร์ศาลาริมบึงเปิดหน้าของที่นั่น
  await g(page, 'leaveBuilding')
  await toDoor(page, 'z06-mountain', 'lotus')
  await page.getByTestId('btn-use').tap()
  await expect.poll(async () => (await snap(page)).building).toBe('lotus')
  await goTo(page, 0, -0.7, 'counter')
  await page.getByTestId('btn-use').tap()
  await expect(page.getByTestId('lotus-offer')).toBeVisible() // ศาลาเปิดหน้าถวายของและภูต
  await page.getByTestId('panel-close').tap()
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
