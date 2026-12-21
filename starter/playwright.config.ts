import { defineConfig } from '@playwright/test'

// ใช้ Edge ที่ติดตั้งในเครื่อง (ไม่ต้องดาวน์โหลดเบราว์เซอร์เพิ่ม)
// ค่าเริ่มต้นเรนเดอร์ด้วย GPU ของเครื่อง (เฟรมเร็ว จังหวะแตะ/แตะสองครั้งตรงกับการใช้งานจริง)
// เครื่องที่ไม่มี GPU: ตั้ง VALLEY_E2E_GL=swiftshader (ช้ากว่ามาก เทสต์จังหวะแตะอาจไม่ผ่าน)
const gl =
  process.env.VALLEY_E2E_GL === 'swiftshader'
    ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
    : ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11']
const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }

// เครื่องที่ใช้ GPU/CPU ร่วมกับงานอื่น (เช่น มีอีกสำเนาของโปรเจกต์รันอยู่) วาดช้าลงจนเทสต์หมดเวลา
// ตั้ง E2E_SLOW=3 เพื่อคูณเวลารอทั้งหมด 3 เท่า (ไม่ได้ปิดหรือข้ามเทสต์ใด)
const slow = Math.max(1, Number(process.env.E2E_SLOW ?? 1))

// ใช้เซิร์ฟเวอร์ dev ที่เปิดอยู่แล้วที่พอร์ตอื่น: E2E_URL=http://127.0.0.1:5180
const url = process.env.E2E_URL ?? 'http://127.0.0.1:5173'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 240_000 * slow, // เผื่อเครื่องที่มีงานอื่นใช้ GPU พร้อมกัน
  expect: { timeout: 15_000 * slow },
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: url,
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
    url,
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
