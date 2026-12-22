// แผนที่ย่อมุมขวาบน: เห็นนอกอาคาร ซ่อนในอาคาร แตะแล้วเปิดแผนที่ใหญ่ ไม่ทับปุ่มอื่น
import { expect, test } from '@playwright/test'

test('แผนที่ย่อ: แตะเปิดแผนที่ใหญ่ และซ่อนในอาคาร', async ({ page }) => {
  await page.goto('?time=10:00&weather=sun')
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1')
  const map = page.getByTestId('minimap')
  await expect(map).toBeVisible()
  const a = (await map.boundingBox())!
  for (const id of ['status', 'btn-use', 'btn-stow', 'btn-whistle', 'btn-menu']) {
    const b = (await page.getByTestId(id).boundingBox())!
    expect(a.x >= b.x + b.width || b.x >= a.x + a.width || a.y >= b.y + b.height || b.y >= a.y + a.height, id).toBe(true)
  }
  await map.click()
  await expect(page.getByText('คุณอยู่ที่นี่')).toBeVisible()
  await expect(map).toBeHidden()
  await page.getByRole('button', { name: 'ปิด' }).click()
  await expect(map).toBeVisible()
  await page.evaluate(() => window.__valley!.enterBuilding('grocery'))
  await expect(map).toBeHidden()
})
