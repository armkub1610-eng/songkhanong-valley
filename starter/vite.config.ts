import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'

/**
 * Rapier รุ่น compat ฝัง wasm เป็น base64 4.1 MB ใน JS (80% ของไฟล์หลัก มือถือต้องอ่านทั้งก้อนก่อนเริ่มเกม)
 * ตอน build ดึงออกเป็นไฟล์ .wasm แยก ให้เบราว์เซอร์คอมไพล์ระหว่างดาวน์โหลด; ตอน dev/เทสต์ใช้แบบเดิม
 */
const rapierWasmFile = (): Plugin => ({
  name: 'rapier-wasm-file',
  apply: 'build',
  transform(code, id) {
    if (!id.replace(/\\/g, '/').includes('@dimforge/rapier3d-compat/')) return null
    const m = /[\w$]+\.toByteArray\("([A-Za-z0-9+/=]{100000,})"\)\.buffer/.exec(code)
    if (!m) {
      this.warn('ไม่พบ wasm ที่ฝังใน Rapier — ใช้แบบฝังตามเดิม (ไฟล์หลักจะใหญ่)')
      return null
    }
    const ref = this.emitFile({ type: 'asset', name: 'rapier.wasm', source: Buffer.from(m[1], 'base64') })
    return { code: code.slice(0, m.index) + `new URL(import.meta.ROLLUP_FILE_URL_${ref})` + code.slice(m.index + m[0].length), map: null }
  },
})

// models/ และ crops/ อยู่นอก starter/ และ import 'three' เอง
// dedupe บังคับให้ทุกโมดูลใช้ three สำเนาเดียวจาก starter/node_modules
export default defineConfig({
  base: './',
  plugins: [rapierWasmFile()],
  resolve: { dedupe: ['three'] },
  server: { host: '127.0.0.1', port: 5173, strictPort: true, fs: { allow: ['..'] } },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 1000,
    // three แยกก้อน: แก้โค้ดเกมแล้วผู้เล่นไม่ต้องโหลด three ใหม่
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] } } },
  },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
})
