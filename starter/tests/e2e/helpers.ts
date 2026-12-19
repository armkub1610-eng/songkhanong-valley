import { expect, type Page, type TestInfo } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Game } from '../../src/game'

const here = path.dirname(fileURLToPath(import.meta.url))
export const shotsRoot = path.resolve(here, '../../../docs/shots')

export type Snapshot = ReturnType<Game['snapshot']>

export async function openGame(page: Page, query = ''): Promise<string[]> {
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
