// แปลงภาพ 2D จาก art2d (แผนที่ ภาพฉาก หน้าเปิดเกม) เป็น WebP ให้อยู่ในเพดานขนาดไฟล์
// ใช้: node src/art/tools/to-webp.mjs <ไฟล์เข้า.png> <ไฟล์ออก.webp> [เพดานกิโลไบต์ = 250] [กว้างสูงสุด = 2048]
// ลดคุณภาพทีละขั้นก่อน ถ้ายังเกินจึงย่อขนาดภาพ ใช้เบราว์เซอร์ Edge ในเครื่องผ่าน Playwright (ไม่ต้องติดตั้งไลบรารีภาพเพิ่ม)
import { chromium } from '@playwright/test'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const [input, output, maxKb = '250', maxWidth = '2048'] = process.argv.slice(2)
if (!input || !output) {
  console.error('ใช้: node src/art/tools/to-webp.mjs <ไฟล์เข้า.png> <ไฟล์ออก.webp> [เพดาน KB] [กว้างสูงสุด]')
  process.exit(1)
}

async function convertInPage({ source, maxBytes, maxWidth }) {
  const image = new Image()
  image.src = source
  await image.decode()
  let width = Math.min(image.naturalWidth, maxWidth)
  for (;;) {
    const height = Math.round((image.naturalHeight * width) / image.naturalWidth)
    const canvas = new OffscreenCanvas(width, height)
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, 0, 0, width, height)
    for (let quality = 0.86; quality >= 0.5; quality -= 0.06) {
      const blob = await canvas.convertToBlob({ type: 'image/webp', quality })
      if (blob.size <= maxBytes) {
        const bytes = new Uint8Array(await blob.arrayBuffer())
        let text = ''
        for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
        return { base64: btoa(text), width, height, quality: Math.round(quality * 100) / 100, bytes: blob.size }
      }
    }
    width = Math.round(width * 0.85) // ยังเกินที่คุณภาพต่ำสุด: ย่อภาพลง 15% แล้วลองใหม่
  }
}

const browser = await chromium.launch({ channel: 'msedge' })
try {
  const page = await browser.newPage()
  const source = 'data:image/png;base64,' + (await readFile(input)).toString('base64')
  const result = await page.evaluate(convertInPage, { source, maxBytes: Number(maxKb) * 1024, maxWidth: Number(maxWidth) })
  await mkdir(path.dirname(output), { recursive: true })
  await writeFile(output, Buffer.from(result.base64, 'base64'))
  console.log(`${path.basename(output)}: ${result.width}×${result.height} คุณภาพ ${result.quality} ขนาด ${Math.round(result.bytes / 1024)} KB`)
} finally {
  await browser.close()
}
