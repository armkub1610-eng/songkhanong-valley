// ตัดแผ่นรวมรูปหน้า 2D (art2d/README.md ชุด A: A-sheet-<id>.png, 2 แถว × 3 = 6 สีหน้า) เป็นไฟล์เดี่ยวสำหรับกล่องบทสนทนา
//   1. แบ่ง 6 ช่อง ลำดับ: แถวบน normal smile shy · แถวล่าง sad angry surprised
//   2. ลบพื้นขาวให้โปร่งใส (ไล่จากขอบซ้าย ขวา บน ของช่อง — ไม่ไล่จากขอบล่างเพราะตัวถูกตัดตรงนั้น) แล้วทำขอบให้นุ่ม
//   3. จัดให้ยอดหัวและกึ่งกลางหัวอยู่ตำแหน่งเดียวกันทุกสีหน้า ใช้อัตราย่อเดียวกันทั้งหกภาพ
//   4. ส่งออก WebP 512×512 ไม่เกิน 60 KB + แผ่นตรวจบนพื้นตารางหมากรุก (PNG)
//
// ใช้: node src/art/tools/cut-portraits.mjs <โฟลเดอร์ที่มี A-sheet-*.png> [id ...]
// เขียนผลไปที่ src/art/portraits/<id>-<สีหน้า>.webp และ ../docs/shots/review/portraits/<id>-check.png
// ใช้เบราว์เซอร์ Edge ในเครื่องผ่าน Playwright (ไม่ต้องติดตั้งไลบรารีภาพเพิ่ม)
import { chromium } from '@playwright/test'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const EXPRESSIONS = ['normal', 'smile', 'shy', 'sad', 'angry', 'surprised']
const OUTPUT = { size: 512, maxBytes: 60 * 1024, headTop: 14, fill: 0.93 }
/** พื้นขาว: ทุกช่องสีไม่ต่ำกว่านี้ถือเป็นพื้นหลัง (หมวก/ผ้ากันเปื้อนสีขาวนวลของตัวละครต่ำกว่านี้) */
const WHITE = { background: 249, softFrom: 232 }

const here = path.dirname(fileURLToPath(import.meta.url))
const starter = path.resolve(here, '../../..')
const outDir = path.join(starter, 'src/art/portraits')
const checkDir = path.resolve(starter, '../docs/shots/review/portraits')

const [inputDir, ...only] = process.argv.slice(2)
if (!inputDir) {
  console.error('ใช้: node src/art/tools/cut-portraits.mjs <โฟลเดอร์ที่มี A-sheet-*.png> [id ...]')
  process.exit(1)
}

/** ทำงานในหน้าเว็บ: รับแผ่นรวมเป็น data URL คืน WebP 6 ภาพ (base64) + แผ่นตรวจ + ตัวเลขตรวจ */
async function cutInPage({ sheet, expressions, output, white }) {
  const image = new Image()
  image.src = sheet
  await image.decode()
  const cellW = Math.floor(image.naturalWidth / 3)
  const cellH = Math.floor(image.naturalHeight / 2)

  const cells = expressions.map((name, index) => {
    const canvas = new OffscreenCanvas(cellW, cellH)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(image, (index % 3) * cellW, Math.floor(index / 3) * cellH, cellW, cellH, 0, 0, cellW, cellH)
    const data = ctx.getImageData(0, 0, cellW, cellH)
    const px = data.data
    const isWhite = (i) => px[i] >= white.background && px[i + 1] >= white.background && px[i + 2] >= white.background

    // ไล่พื้นขาวจากขอบซ้าย ขวา บน
    const background = new Uint8Array(cellW * cellH)
    const stack = []
    const seed = (x, y) => {
      const p = y * cellW + x
      if (!background[p] && isWhite(p * 4)) {
        background[p] = 1
        stack.push(p)
      }
    }
    for (let x = 0; x < cellW; x++) seed(x, 0)
    for (let y = 0; y < cellH; y++) {
      seed(0, y)
      seed(cellW - 1, y)
    }
    while (stack.length) {
      const p = stack.pop()
      const x = p % cellW
      const y = (p - x) / cellW
      if (x > 0) seed(x - 1, y)
      if (x < cellW - 1) seed(x + 1, y)
      if (y > 0) seed(x, y - 1)
      if (y < cellH - 1) seed(x, y + 1)
    }
    // ทำโปร่งใส และทำขอบนุ่ม: จุดที่ติดพื้นหลังและยังเกือบขาว ให้โปร่งตามความขาว (กันขอบขาวเป็นเส้น)
    let minX = cellW, maxX = 0, minY = cellH, maxY = 0
    for (let y = 0; y < cellH; y++)
      for (let x = 0; x < cellW; x++) {
        const p = y * cellW + x
        const i = p * 4
        if (background[p]) {
          px[i + 3] = 0
          continue
        }
        const touches =
          (x > 0 && background[p - 1]) || (x < cellW - 1 && background[p + 1]) || (y > 0 && background[p - cellW]) || (y < cellH - 1 && background[p + cellW])
        if (touches) {
          const darkest = Math.min(px[i], px[i + 1], px[i + 2])
          if (darkest > white.softFrom) px[i + 3] = Math.round((255 * (255 - darkest)) / (255 - white.softFrom))
        }
        if (px[i + 3] > 40) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    ctx.putImageData(data, 0, 0)

    // กึ่งกลางหัว = จุดศูนย์ถ่วงแนวนอนของส่วนบน 45% ของตัว
    const headBottom = minY + (maxY - minY) * 0.45
    let sumX = 0
    let count = 0
    for (let y = minY; y <= headBottom; y++)
      for (let x = minX; x <= maxX; x++)
        if (px[(y * cellW + x) * 4 + 3] > 40) {
          sumX += x
          count++
        }
    return { name, canvas, box: { minX, maxX, minY, maxY }, headX: count ? sumX / count : (minX + maxX) / 2, cleared: background.reduce((a, b) => a + b, 0) / background.length }
  })

  // อัตราย่อเดียวกันทั้งหก: ให้ภาพที่ใหญ่ที่สุดพอดีกรอบ
  const largest = Math.max(...cells.map((c) => Math.max(c.box.maxX - c.box.minX, c.box.maxY - c.box.minY)))
  const scale = (output.size * output.fill) / largest

  const toBase64 = async (blob) => {
    const bytes = new Uint8Array(await blob.arrayBuffer())
    let text = ''
    for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
    return btoa(text)
  }

  const results = []
  const check = new OffscreenCanvas(output.size * 3, output.size * 2)
  const cctx = check.getContext('2d')
  for (let y = 0; y < check.height; y += 32)
    for (let x = 0; x < check.width; x += 32) {
      cctx.fillStyle = (x / 32 + y / 32) % 2 ? '#cfd8d3' : '#8fa39a'
      cctx.fillRect(x, y, 32, 32)
    }
  for (const [index, cell] of cells.entries()) {
    const out = new OffscreenCanvas(output.size, output.size)
    const octx = out.getContext('2d')
    octx.imageSmoothingQuality = 'high'
    // วางให้ยอดหัวอยู่ที่ headTop และกึ่งกลางหัวอยู่กลางภาพ
    octx.drawImage(cell.canvas, output.size / 2 - cell.headX * scale, output.headTop - cell.box.minY * scale, cell.canvas.width * scale, cell.canvas.height * scale)
    let quality = 0.86
    let blob = await out.convertToBlob({ type: 'image/webp', quality })
    while (blob.size > output.maxBytes && quality > 0.4) {
      quality -= 0.08
      blob = await out.convertToBlob({ type: 'image/webp', quality })
    }
    cctx.drawImage(out, (index % 3) * output.size, Math.floor(index / 3) * output.size)
    results.push({ name: cell.name, base64: await toBase64(blob), bytes: blob.size, quality: Math.round(quality * 100) / 100, headX: Math.round(cell.headX * scale), top: Math.round(cell.box.minY * scale), cleared: Math.round(cell.cleared * 100) })
  }
  // ย่อแผ่นตรวจลงครึ่งหนึ่ง
  const small = new OffscreenCanvas(check.width / 2, check.height / 2)
  small.getContext('2d').drawImage(check, 0, 0, small.width, small.height)
  return { results, check: await toBase64(await small.convertToBlob({ type: 'image/png' })), scale }
}

const files = (await readdir(inputDir)).filter((f) => /^A-sheet-[a-z]+\.png$/.test(f))
await mkdir(outDir, { recursive: true })
await mkdir(checkDir, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage()
try {
  for (const file of files) {
    const id = file.slice('A-sheet-'.length, -'.png'.length)
    if (only.length && !only.includes(id)) continue
    const sheet = 'data:image/png;base64,' + (await readFile(path.join(inputDir, file))).toString('base64')
    const { results, check, scale } = await page.evaluate(cutInPage, { sheet, expressions: EXPRESSIONS, output: OUTPUT, white: WHITE })
    for (const r of results) await writeFile(path.join(outDir, `${id}-${r.name}.webp`), Buffer.from(r.base64, 'base64'))
    await writeFile(path.join(checkDir, `${id}-check.png`), Buffer.from(check, 'base64'))
    console.log(`${id}: scale ${scale.toFixed(3)} · ` + results.map((r) => `${r.name} ${Math.round(r.bytes / 1024)}KB q${r.quality} พื้นหลัง ${r.cleared}%`).join(' · '))
  }
} finally {
  await browser.close()
}
