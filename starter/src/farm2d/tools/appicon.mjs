// ไอคอนแอป (PWA) จากภาพผู้เล่น 2d-v3 บนพื้นหญ้า → public/icon-*.png · node src/farm2d/tools/appicon.mjs
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
const sheet = 'data:image/webp;base64,' + readFileSync(new URL('../assets/actors/player.webp', import.meta.url)).toString('base64')
const b = await chromium.launch({ channel: 'msedge' })
const p = await b.newPage()
const out = await p.evaluate(async (src) => {
  const img = new Image(); img.src = src; await img.decode()
  const make = (size, pad) => {
    const c = Object.assign(document.createElement('canvas'), { width: size, height: size }); const g = c.getContext('2d'); g.imageSmoothingEnabled = false
    g.fillStyle = '#9ecf47'; g.fillRect(0, 0, size, size); g.fillStyle = '#7fb83c'
    for (let i = 0; i < 40; i++) g.fillRect(((i * 97) % 16) * size / 16, ((i * 53) % 16) * size / 16, size / 16, size / 32)
    const k = Math.floor((size * (1 - pad * 2)) / 80); const d = 80 * k
    g.drawImage(img, 20, 30, 80, 80, (size - d) / 2, (size - d) / 2, d, d)
    return c.toDataURL('image/png')
  }
  return { 'icon-192.png': make(192, 0), 'icon-512.png': make(512, 0), 'icon-maskable-512.png': make(512, 0.14) }
}, sheet)
for (const [n, u] of Object.entries(out)) writeFileSync(new URL('../../../public/' + n, import.meta.url), Buffer.from(u.split(',')[1], 'base64'))
await b.close()
