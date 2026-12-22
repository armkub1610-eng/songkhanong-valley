// หัวใจสีเฉพาะคู่จีบ 6 คน · คนอื่นเป็นแถบมิตรภาพ (CAST_AND_TOWN 21 ธ.ค. 17:38)
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { openGame, shotsRoot } from './helpers'

test('สมุดชาวบ้านและหน้าความสนิท: หัวใจเฉพาะคู่จีบ', async ({ page }, info) => {
  await openGame(page, '', '')
  await page.evaluate(() => {
    const g = window.__valley! as unknown as { setFriendship(id: string, p: number): void }
    g.setFriendship('ploy', 300)
    g.setFriendship('kheng', 60)
  })
  await page.getByTestId('btn-menu').click()
  await page.getByTestId('menu-people').click()
  await expect(page.getByTestId('person-ploy').locator('.hud-dialogue-heart')).toHaveAttribute('data-heart', 'green')
  await expect(page.getByTestId('person-kheng').locator('.friend-bar')).toBeVisible()
  await expect(page.locator('.people-card .hud-dialogue-heart')).toHaveCount(6)
  // หัวใจต้องอยู่ในการ์ดของคนนั้น ไม่ลอยไปมุมจอ
  const inside = await page.locator('.people-card .hud-dialogue-heart').evaluateAll((hs) => hs.every((h) => { const a = h.getBoundingClientRect(), b = h.closest('.people-card')!.getBoundingClientRect(); return a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom }))
  expect(inside).toBe(true)
  await page.waitForTimeout(1500)
  await page.getByTestId('person-ploy').scrollIntoViewIfNeeded()
  await page.screenshot({ path: path.join(shotsRoot, 'review/hearts', `${info.project.name}-book-candidates.png`) })
  await page.getByTestId('person-kheng').scrollIntoViewIfNeeded()
  await page.screenshot({ path: path.join(shotsRoot, 'review/hearts', `${info.project.name}-book.png`) })
  await page.getByTestId('person-kheng').click()
  const mark = page.getByTestId('person-closeness')
  await expect(mark.locator('.friend-bar')).toBeVisible()
  await expect(mark).not.toContainText(/♥|แต้ม|\d/)
  await page.screenshot({ path: path.join(shotsRoot, 'review/hearts', `${info.project.name}-person.png`) })
})
