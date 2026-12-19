import { defineConfig } from 'vitest/config'

// models/ และ crops/ อยู่นอก starter/ และ import 'three' เอง
// dedupe บังคับให้ทุกโมดูลใช้ three สำเนาเดียวจาก starter/node_modules
export default defineConfig({
  base: './',
  resolve: { dedupe: ['three'] },
  server: { host: '127.0.0.1', port: 5173, strictPort: true, fs: { allow: ['..'] } },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
})
