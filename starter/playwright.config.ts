import { defineConfig } from '@playwright/test'

// ใช้ Edge ที่ติดตั้งในเครื่อง (ไม่ต้องดาวน์โหลดเบราว์เซอร์เพิ่ม)
const gl = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
// พอร์ตของ dev server: ตั้ง E2E_PORT เมื่อมีอีกสำเนาของโปรเจกต์ใช้ 5173 อยู่ (กันไปทดสอบเกมของสำเนาอื่นโดยไม่รู้ตัว)
const port = Number(process.env.E2E_PORT ?? 5173)
const origin = `http://127.0.0.1:${port}`
const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: origin,
    channel: 'msedge',
    launchOptions: { args: gl },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 720 } } },
    { name: 'mobile-landscape', use: { viewport: { width: 844, height: 390 }, ...touch } },
    { name: 'mobile-portrait', use: { viewport: { width: 390, height: 844 }, ...touch } },
  ],
  webServer: {
    command: `npm run dev -- --port ${port} --strictPort`,
    url: origin,
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
