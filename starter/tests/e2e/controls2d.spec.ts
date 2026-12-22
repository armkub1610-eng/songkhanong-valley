// จอยอิสระในฉาก 2D (docs/tasks/controls-rov.md): ทดสอบด้วยนิ้วจำลองบนจอแนวนอน 844×390
import { expect, test, type Page } from '@playwright/test'
import { FIELD } from '../../src/data/farm'
import { fingers, openGame, snap, waitSim } from './helpers'

test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-landscape', 'จอสัมผัสแนวนอน'))
const open = (page: Page) => openGame(page, '?time=9:00&weather=sun', '')
const pos = async (page: Page) => (await snap(page)).player as unknown as { x: number; z: number; speed: number }
const [OX, OY] = [190, 250]
/** ตำแหน่งเมื่อเวลาในเกมผ่านไปแต่ละช่วง (วัดในหน้าเว็บทุกเฟรม ไม่คลาดเพราะรอเครื่องทดสอบ) */
const track = (page: Page, marks: number[]) =>
  page.evaluate((marks) => new Promise<{ t: number; x: number; z: number }[]>((done) => {
    const out: { t: number; x: number; z: number }[] = []
    const t0 = window.__valley!.snapshot().simTime
    const tick = () => {
      const s = window.__valley!.snapshot()
      if (s.simTime - t0 >= marks[out.length]) out.push({ t: s.simTime, x: s.player.x, z: s.player.z })
      if (out.length < marks.length) requestAnimationFrame(tick)
      else done(out)
    }
    tick()
  }), marks)

test('จอยแสดงที่มุมซ้ายล่างตลอด ย้ายไปใต้นิ้ว แล้วกลับที่เดิม', async ({ page }) => {
  await open(page)
  const f = await fingers(page)
  const stick = page.getByTestId('stick')
  const home = (await stick.boundingBox())!
  expect(home.x).toBeLessThan(60)
  expect(home.y + home.height).toBeGreaterThan(340)
  expect(await stick.evaluate((e) => Number(getComputedStyle(e).opacity))).toBeGreaterThan(0.3)
  await f.down(1, 300, 160)
  const now = (await stick.boundingBox())!
  expect(Math.abs(now.x + now.width / 2 - 300)).toBeLessThan(1.5)
  expect(Math.abs(now.y + now.height / 2 - 160)).toBeLessThan(1.5)
  await f.up(1)
  expect(await stick.boundingBox()).toEqual(home)
})

test('ตอบสนองทันที โยกเบาช้า โยกสุดวิ่ง เดินได้ทุกองศา หยุดนุ่ม', async ({ page }) => {
  await open(page)
  const f = await fingers(page)
  await page.evaluate(() => window.__valley!.teleport(-9, 1.2))
  await page.evaluate(() => {
    const w = window as unknown as { log: { t: number; x: number; z: number; v: number }[] }
    w.log = []
    const tick = () => {
      const s = window.__valley!.snapshot()
      w.log.push({ t: s.simTime, x: s.player.x, z: s.player.z, v: s.player.speed })
      requestAnimationFrame(tick)
    }
    tick()
  })
  const log = () => page.evaluate(() => (window as unknown as { log: { t: number; x: number; z: number; v: number }[] }).log)
  // เริ่มเดินสวนทิศที่หันอยู่: ต้องขยับตั้งแต่ก้าวแรก ๆ ไม่ค้างหันก่อน
  await f.down(1, OX, OY)
  const before = (await log()).length
  await f.move(1, OX - 56, OY)
  await waitSim(page, 0.4)
  const l = (await log()).slice(before - 1)
  const i = l.findIndex((s, k) => k > 0 && Math.abs(s.x - l[0].x) > 0.002)
  // ตั้งแต่เฟรมแรกที่ขยับ ความเร็วไล่ขึ้นถึงวิ่งภายใน 0.35 วิ
  expect(l.find((s) => s.v > 5)!.t - l[i].t).toBeLessThan(0.35)
  expect((await pos(page)).speed).toBeGreaterThan(5.7)
  // ปล่อย: ช้าลงต่อเนื่อง (ยังไหลต่อเล็กน้อย) แล้วหยุดสนิท
  const end = (await log()).length
  await f.up(1)
  await waitSim(page, 0.6)
  const stop = (await log()).slice(end)
  expect(stop.some((s) => s.v > 0.4 && s.v < 4.5)).toBe(true)
  expect(stop.at(-1)!.v).toBeLessThan(0.05)
  // โยกเบา = เดินช้า
  await page.evaluate(() => window.__valley!.teleport(-9, 1.2))
  await f.down(1, OX, OY)
  await f.move(1, OX - 16, OY)
  await waitSim(page, 0.5)
  const slow = (await pos(page)).speed
  expect(slow).toBeGreaterThan(0.6)
  expect(slow).toBeLessThan(2.6)
  // มุมไหนก็ได้: ทิศที่เดินจริงตรงกับจอภายใน 3 องศา (ไม่ล็อก 8 ทิศ)
  for (const deg of [20, 100, 170, 200, 290, 340]) {
    await page.evaluate(() => window.__valley!.teleport(-10, 10))
    const a = (deg * Math.PI) / 180
    await f.move(1, OX + Math.cos(a) * 56, OY + Math.sin(a) * 56)
    const [p, q] = await track(page, [0.3, 0.45])
    const off = Math.atan2(q.z - p.z, q.x - p.x) - Math.atan2(Math.round(Math.sin(a) * 56 + OY) - OY, Math.round(Math.cos(a) * 56 + OX) - OX)
    expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) * (180 / Math.PI), `${deg}°`).toBeLessThan(3)
  }
  await f.up(1)
})

/** โยกไปตามจุดด้วยนิ้ว แล้วบันทึกช่วงที่นิ้วดันอยู่แต่ตัวไม่ขยับ */
async function course(page: Page, start: [number, number], points: [number, number][]) {
  const f = await fingers(page)
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), start)
  await f.down(1, OX, OY)
  let stuck = 0
  let last = { x: start[0], z: start[1] }
  let lastT = (await snap(page)).simTime
  for (const [x, z] of points) {
    for (let n = 0; ; n++) {
      const s = await snap(page)
      const p = s.player as unknown as { x: number; z: number }
      const d = Math.hypot(x - p.x, z - p.z)
      if (d < 0.35) break
      if (Math.hypot(p.x - last.x, p.z - last.z) > 0.12) { last = { x: p.x, z: p.z }; lastT = s.simTime }
      stuck = Math.max(stuck, s.simTime - lastT)
      expect(stuck, `ติดที่ ${p.x.toFixed(2)}, ${p.z.toFixed(2)} ระหว่างไป ${x}, ${z}`).toBeLessThan(0.6)
      expect(n).toBeLessThan(2000)
      await f.move(1, OX + ((x - p.x) / d) * 44, OY + ((z - p.z) / d) * 44)
    }
  }
  await f.up(1)
  return stuck
}

test('เดินวนรอบบ้าน และลอดทางระหว่างแปลงได้ไม่ติด', async ({ page }) => {
  await open(page)
  await course(page, [0.5, 1.2], [[-6.9, 0.9], [-7.1, -2.4], [-6.9, -5.2], [4.3, -5.4], [4.5, -2], [4.2, 0.6], [0.5, 1.2]])
  // ข้ามแผ่นไม้ทุกแผ่นที่คั่นแปลง
  for (const b of FIELD.bridges) {
    const x = FIELD.origin.x + (b.cols[0] + b.cols[1] + 1) / 2
    const z = FIELD.origin.z + (b.rows[0] + b.rows[1] + 1) / 2
    if (b.cols[0] === FIELD.moatCols[0]) await course(page, [x - 2.5, z], [[x + 2.5, z]])
    else await course(page, [x, z - 2.5], [[x, z + 2.5]])
  }
})

test('ดันเฉียงเข้ารั้ว กำแพงบ้าน และตลิ่ง แล้วไถลไปต่อ', async ({ page }) => {
  await open(page)
  const f = await fingers(page)
  // [จุดเริ่ม, ทิศดัน (องศาจอ), แกนที่ต้องไถล, ชื่อ]
  const runs: [[number, number], number, 0 | 1, number, string][] = [
    [[-38, 0.2], -45, 0, 1, 'รั้วคอกแนวนอน'],
    [[-31.3, -4.2], 45, 1, 1, 'รั้วคอกแนวตั้ง'],
    [[3.2, -5.1], 135, 0, -1, 'หลังบ้าน'],
    [[-24, 0.1], -135, 0, -1, 'หน้าโรงวัว'],
  ]
  for (const [start, deg, axis, sign, name] of runs) {
    await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), start)
    const a = (deg * Math.PI) / 180
    await f.down(1, OX, OY)
    await f.move(1, OX + Math.cos(a) * 56, OY + Math.sin(a) * 56)
    const [p, q] = await track(page, [0.3, 0.55])
    await f.up(1)
    const along = ((axis ? q.z - p.z : q.x - p.x) * sign) / (q.t - p.t)
    const into = Math.abs(axis ? q.x - p.x : q.z - p.z)
    expect(into, `${name}: ชนอยู่จริง`).toBeLessThan(0.12)
    expect(along, `${name}: ไถลเกือบเต็มความเร็วตามแนว (4.24)`).toBeGreaterThan(3.4)
  }
})

test('ต้นไม้และหลังคาจางเหลือราว 40% เมื่อผู้เล่นอยู่ด้านหลัง', async ({ page }) => {
  await open(page)
  const faded = () => page.evaluate(() => (window.__valley!.flat() as unknown as { stats(): { faded: number } }).stats().faded)
  await page.evaluate(() => window.__valley!.teleport(-9, 1.2)) // ลานโล่งหน้าบ้าน
  await expect.poll(faded).toBe(0)
  for (const [x, z, name] of [[-1, -5.2, 'หลังบ้าน'], [-10, -4.5, 'หลังต้นคูน'], [-25, -4.6, 'หลังโรงวัว']] as const) {
    await page.evaluate(() => window.__valley!.teleport(-9, 1.2)) // ล้างของที่จางจากจุดก่อน
    await expect.poll(faded).toBe(0)
    await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [x, z])
    await expect.poll(faded, name).toBeGreaterThan(0)
  }
})

test('จอเตี้ย 960×300: แถบบนบางแถวเดียว ปุ่มไม่ซ้อนกัน จอยอยู่ในจอ', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 300 })
  await open(page)
  const box = async (id: string) => (await page.getByTestId(id).boundingBox())!
  const ids = ['status', 'clockface', 'btn-bag', 'btn-map', 'btn-menu', 'btn-use', 'btn-stow', 'toolbar', 'stick']
  const r = Object.fromEntries(await Promise.all(ids.map(async (id) => [id, await box(id)] as const)))
  expect(r.status.height).toBeLessThanOrEqual(36)
  expect(r.clockface.height).toBeLessThanOrEqual(36)
  expect(r['btn-use'].width).toBe(56)
  for (const id of ids) {
    expect(r[id].x, id).toBeGreaterThanOrEqual(0)
    expect(r[id].y, id).toBeGreaterThanOrEqual(0)
    expect(r[id].x + r[id].width, id).toBeLessThanOrEqual(960)
    expect(r[id].y + r[id].height, id).toBeLessThanOrEqual(300)
  }
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      const [a, b] = [r[ids[i]], r[ids[j]]]
      const gap = Math.max(Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width)), Math.max(a.y - (b.y + b.height), b.y - (a.y + a.height)))
      expect(gap, `${ids[i]} ↔ ${ids[j]}`).toBeGreaterThanOrEqual(4)
    }
  // ข้อความในแถบไม่ล้นกรอบ
  for (const id of ['status', 'clockface']) expect(await page.getByTestId(id).evaluate((e) => e.scrollWidth <= e.clientWidth + 1), id).toBe(true)
})
