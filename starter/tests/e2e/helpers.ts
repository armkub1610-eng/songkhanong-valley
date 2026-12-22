import { expect, type Page, type TestInfo } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Game } from '../../src/game'
import { cellCenter, cellId } from '../../src/sim/field'

const here = path.dirname(fileURLToPath(import.meta.url))
export const shotsRoot = path.resolve(here, '../../../docs/shots')

export type Snapshot = ReturnType<Game['snapshot']>

/** ชุดเทสต์ 3D เดิมที่ยังเหลือ ผูกกับพิกัดของฟาร์ม 3D จึงเปิดด้วย ?render=3d; ฟาร์ม 2D มีชุดของตัวเองใน farm2d.spec.ts (render = '') */
export async function openGame(page: Page, query = '', render = 'render=3d'): Promise<string[]> {
  if (render) query = query ? `${query}&${render}` : `?${render}`
  if (!query) query = '?title=0' // เปิดเปล่า ๆ เกมจะขึ้นหน้า "แตะเพื่อเริ่ม" บังปุ่ม
  const errors: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto('/' + query)
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60_000 })
  await page.waitForFunction(() => window.__valley!.snapshot().render.frames > 3)
  return errors
}

export const snap = (page: Page): Promise<Snapshot> => page.evaluate(() => window.__valley!.snapshot())

export async function shot(page: Page, info: TestInfo, phase: number, name: string) {
  await page.screenshot({ path: path.join(shotsRoot, `phase-${phase}`, `${info.project.name}-${name}.png`) })
}

/** รอให้วาดอีก n เฟรม (ให้ render ตามสถานะล่าสุดทัน) */
export async function frames(page: Page, n = 2) {
  const start = (await snap(page)).render.frames
  await expect.poll(async () => (await snap(page)).render.frames - start, { timeout: 30_000 }).toBeGreaterThanOrEqual(n)
}

/** รอให้เกมเดินไปอย่างน้อย n วินาทีของ sim (ไม่ขึ้นกับความเร็วเครื่อง) */
export async function waitSim(page: Page, seconds: number) {
  const start = (await snap(page)).simTime
  await expect.poll(async () => (await snap(page)).simTime - start, { timeout: 60_000 }).toBeGreaterThan(seconds)
}

/** นิ้วจำลองหลายนิ้วผ่าน CDP (ใช้ได้เฉพาะโปรเจกต์แบบ touch) */
export async function fingers(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  const points = new Map<number, { x: number; y: number }>()
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd') =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: [...points].map(([id, p]) => ({ id, x: Math.round(p.x), y: Math.round(p.y) })),
    })
  const api = {
    async down(id: number, x: number, y: number) {
      points.set(id, { x, y })
      await send('touchStart')
    },
    async move(id: number, x: number, y: number) {
      points.set(id, { x, y })
      await send('touchMove')
    },
    async up(id: number) {
      // CDP: touchEnd ระบุ "นิ้วที่ปล่อย" ใน touchPoints (นิ้วอื่นยังกดอยู่ต่อ)
      const p = points.get(id)!
      points.delete(id)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x: Math.round(p.x), y: Math.round(p.y) }] })
    },
    async tap(id: number, x: number, y: number, holdMs = 40) {
      await api.down(id, x, y)
      await page.waitForTimeout(holdMs)
      await api.up(id)
    },
  }
  return api
}

/** ผ่านหน้าตั้งชื่อ: ช่องที่ว่างกดสุ่มชื่อให้ */
export async function nameAll(page: Page) {
  const done = page.getByTestId('name-done'), next = page.getByTestId('name-next')
  await expect(page.getByTestId('naming')).toBeVisible()
  for (let i = 0; i < 12 && !(await done.isVisible()); i++) {
    if (await next.isDisabled()) await page.getByTestId('naming').getByRole('button', { name: 'สุ่มชื่อ' }).click()
    await next.click({ timeout: 5000 })
  }
  await done.click({ timeout: 5000 })
}

/** จุดกึ่งกลางของปุ่ม HUD */
export async function center(page: Page, testid: string) {
  const b = (await page.getByTestId(testid).boundingBox())!
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, left: b.x, top: b.y, w: b.width, h: b.height }
}

/** ฉาก 2D: ยืนในช่องข้างเคียงแล้วหันเข้าหาช่องไร่ (col,row) จนเป็นเป้า — facing 0 = ลงล่างจอ (+z), 1 = ขวา, 2 = ขึ้น, 3 = ซ้าย; คืน id ของช่อง */
export async function aimCell(page: Page, col: number, row: number, facing = 0): Promise<string> {
  const [dx, dz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][facing]
  const [x, z] = cellCenter(col - dx, row - dz)
  await page.evaluate(([x, z, f]) => window.__valley!.teleport(x, z, f), [x, z, facing])
  const id = cellId(col, row)
  await expect.poll(async () => (await snap(page)).target?.id).toBe(id)
  return id
}

/** ยืนหน้าจุดใช้งานของโซนปัจจุบัน (ป้าย ประตู กล่อง หีบ) จนเป็นเป้า */
export async function atSpot(page: Page, key: string, dx = 0, dz = 0.9) {
  const m = (await snap(page)).spots.find((s) => s.key === key)
  if (!m) throw new Error(`ไม่พบจุด ${key} ในโซนนี้`)
  await page.evaluate(([x, z]) => window.__valley!.teleport(x, z), [m.x + dx, m.z + dz])
  await expect.poll(async () => (await snap(page)).target?.id).toBe(key)
}

/** หยิบเครื่องมือแบบผู้เล่น: แตะช่องในแถบ ถ้าไม่อยู่ในแถบให้หยิบจากกระเป๋า */
export async function pickTool(page: Page, tool: string) {
  const s = await snap(page)
  if (s.tool !== tool) {
    const slot = page.locator(`.bar-slot[data-kind="${tool}"][data-missing="0"]`)
    if (await slot.count()) await slot.tap()
    else {
      await page.getByTestId('btn-bag').tap()
      await page.getByTestId(`bag-tool-${s.inventory.tools.indexOf(tool)}`).tap()
      await page.getByTestId('bag-act-hold').tap()
      await page.getByTestId('panel-close').tap()
    }
  }
  const now = (await snap(page)).tool
  if (now !== tool) throw new Error(`หยิบ ${tool} ไม่ได้ (ถือ ${now})`)
}
