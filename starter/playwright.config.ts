import { defineConfig } from '@playwright/test'

// ใช้ Edge ที่ติดตั้งในเครื่อง (ไม่ต้องดาวน์โหลดเบราว์เซอร์เพิ่ม)
const gl = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5173',
    channel: 'msedge',
    launchOptions: { args: gl },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 720 } } },
    { name: 'mobile-landscape', use: { viewport: { width: 844, height: 390 }, ...touch } },
    { name: 'mobile-portrait', use: { viewport: { width: 390, height: 844 }, ...touch } },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
