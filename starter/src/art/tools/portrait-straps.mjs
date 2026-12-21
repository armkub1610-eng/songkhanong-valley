// เติมสายสะพายเป้สองข้างบนรูปหน้าผู้เล่น (ART_DIRECTION_V2 ข้อ 3.7) — รันต่อจาก cut-portraits.mjs เมื่อรูปหน้าผู้เล่นถูกตัดใหม่
// ใช้: node src/art/tools/portrait-straps.mjs   (ทับเฉพาะพิกเซลเสื้อสีเขียวน้ำทะเล จึงไม่ทับผม คอ แขน เข็มขัด และรันซ้ำแล้วภาพไม่เปลี่ยนรูป)
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const dir = new URL('../portraits/', import.meta.url)
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()
for (const name of ['normal', 'smile', 'shy', 'sad', 'angry', 'surprised']) {
  const file = new URL(`player-${name}.webp`, dir)
  const out = await page.evaluate(async (src) => {
    const image = new Image()
    image.src = src
    await image.decode()
    const canvas = new OffscreenCanvas(image.width, image.height)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0)
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const px = data.data
    const S = 6 // เม็ดพิกเซลของภาพต้นแบบ ≈ 6 px
    const COLORS = [[74, 38, 22], [176, 108, 58], [140, 80, 42], [74, 38, 22]]
    let painted = 0
    for (let y = 324; y < 446; y++)
      for (let x = 0; x < canvas.width; x++) {
        const i = (y * canvas.width + x) * 4
        // เสื้อ = เขียวและน้ำเงินมากกว่าแดงชัดเจน (รวมเส้นรอยพับสีเข้ม)
        if (px[i + 3] < 128 || !(px[i + 1] > px[i] + 12 && px[i + 2] > px[i] + 8)) continue
        const row = Math.floor((y - 324) / S)
        const lean = row < 4 ? (4 - row) * 2 : 0 // ช่วงบนเบนเข้าหาคอ
        for (const [left, toNeck] of [[196, 1], [320, -1]]) {
          const col = Math.floor((x - left - lean * toNeck) / S)
          if (col < 0 || col > 4) continue
          const c = col === 0 || col === 4 ? COLORS[0] : col === 1 ? COLORS[1] : COLORS[2]
          const brass = row >= 11 && row <= 13 && col > 0 && col < 4
          const p = brass ? (row === 12 && col === 2 ? COLORS[0] : [240, 192, 96]) : c
          px[i] = p[0]
          px[i + 1] = p[1]
          px[i + 2] = p[2]
          painted++
        }
      }
    ctx.putImageData(data, 0, 0)
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/webp', quality: 0.9 })).arrayBuffer())
    let text = ''
    for (const b of bytes) text += String.fromCharCode(b)
    return { base64: btoa(text), painted }
  }, 'data:image/webp;base64,' + readFileSync(file).toString('base64'))
  if (out.painted) writeFileSync(file, Buffer.from(out.base64, 'base64'))
  console.log(name, out.painted, 'px')
}
await browser.close()
