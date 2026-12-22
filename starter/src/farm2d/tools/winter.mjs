// ภาพหน้าหนาวของอาคารและของตั้งกลางแจ้ง: ทาทับชิ้นใน atlas ที่ตัดแล้ว → assets/atlas-winter.webp + json (ชื่อ <ชิ้น>@w)
// ใช้: node src/farm2d/tools/winter.mjs [sheet.png] [only=name,name]   (รันหลัง cut.mjs; ระบุ only = ดูแผ่นตรวจอย่างเดียว ไม่เขียน atlas)
// ขนาดและจุดยึดเท่าภาพเดิมทุกชิ้น ช่องประตู แสงหน้าต่าง และกรอบชนจึงใช้ค่าเดิม
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

const dir = new URL('../assets/', import.meta.url)
const sheetPath = process.argv[2]
const only = process.argv[3]?.replace('only=', '').split(',')

/**
 * พิกัดเป็น px ในชิ้นนั้น
 * eave   หลังคาสีน้ำเงิน: ก้อนสีน้ำเงินใหญ่ที่อยู่เหนือเส้นนี้ (min = ขนาดก้อนเล็กสุด)
 * roof   หลังคาสีอื่น: รูปหลายเหลี่ยม · hole = ส่วนที่ไม่ใช่หลังคา (จั่ว ปล่องไฟ)
 * cap    ความหนาหิมะบนขอบบนของรูปทรง · rails = กรอบที่มีราว/ขอบไม้ให้หิมะเกาะ
 * bed    กรอบกระถาง/กล่องดอกที่แทบไม่มีใบ: สีสดในกรอบนับเป็นดอกทั้งหมด (มาก่อน keep)
 * keep   กรอบที่ห้ามแตะ (ผักบนแผง ป้าย กระจกสี) · vine = กรอบเถาไม้ใบเหลือง
 */
const P = {
  'house-1': { bed: [[219, 147, 251, 171]], keep: [[172, 110, 242, 145], [180, 110, 216, 184], [282, 116, 308, 144]], eave: 100, rails: [[50, 158, 90, 172], [252, 158, 305, 172], [156, 174, 172, 186], [240, 174, 258, 186], [172, 183, 245, 190]] },
  'house-2': { bed: [[175, 146, 209, 161], [127, 152, 141, 164]], keep: [[146, 105, 198, 130], [177, 128, 209, 146], [146, 105, 176, 171], [208, 108, 232, 134]], eave: 98, rails: [[36, 146, 72, 160], [204, 146, 256, 160], [126, 160, 140, 174], [200, 160, 214, 174], [140, 171, 200, 178]] },
  'house-3': { bed: [[177, 69, 227, 86], [270, 148, 310, 161], [177, 159, 192, 176], [221, 151, 248, 169], [138, 183, 168, 206], [335, 156, 376, 190], [367, 161, 415, 175]], keep: [[170, 40, 230, 69], [187, 115, 242, 142], [187, 115, 217, 178], [57, 122, 82, 148], [275, 122, 312, 148]], eave: 126, rails: [[34, 154, 98, 168], [254, 154, 336, 168], [166, 172, 182, 186], [246, 172, 262, 186], [182, 178, 248, 186]] },
  barn: { bed: [[71, 113, 102, 127], [76, 130, 110, 148]], cap: 5, vine: [[80, 45, 130, 125]], keep: [[48, 85, 114, 160], [80, 30, 130, 45], [150, 60, 215, 100], [250, 125, 302, 162]], rails: [[25, 145, 310, 175]] },
  gatehut: { bed: [[42, 78, 78, 88], [118, 78, 151, 88], [25, 45, 55, 70]], roof: [[30, 16], [179, 16], [190, 44], [22, 44]], hole: [[[136, 0], [161, 0], [161, 27], [136, 27]]], keep: [[112, 58, 152, 80], [38, 58, 76, 80], [88, 44, 104, 66], [48, 62, 66, 78], [124, 62, 142, 78], [50, 98, 80, 122]], rails: [[172, 90, 238, 120]] },
  coop: { bed: [[2, 100, 28, 116], [106, 100, 132, 116]], eave: 84, min: 400, cap: 3 },
  doghouse: { eave: 30, min: 300, rails: [[14, 38, 100, 50]] },
  umbrella: { cap: 6 },
  'b-radio': { bed: [[74, 160, 113, 176], [232, 160, 270, 176], [284, 174, 332, 210]], eave: 126, cap: 3, keep: [[85, 22, 160, 72]] },
  'b-clinic': { red: [[60, 170, 140, 215]], bed: [[18, 150, 63, 198], [363, 145, 388, 175]], roof: [[60, 56], [366, 56], [379, 114], [29, 114]], hole: [[[211, 56], [138, 116], [285, 116]], [[79, 0], [114, 0], [114, 74], [79, 74]], [[190, 0], [235, 0], [235, 64], [190, 64]]], keep: [[118, 160, 150, 195], [178, 60, 245, 180]], rails: [[80, 150, 178, 172], [245, 150, 330, 172]] },
  'b-hall': { keep: [[85, 190, 250, 268], [300, 190, 470, 268]], bed: [[111, 241, 173, 266], [380, 241, 444, 266], [195, 255, 235, 280], [321, 255, 359, 280], [111, 279, 171, 308], [386, 279, 447, 308]], eave: 190, cap: 3, rails: [[78, 252, 470, 275]] },
  'b-lab': { bed: [[213, 142, 262, 176]], eave: 84, keep: [[128, 90, 262, 135]], rails: [[40, 122, 100, 145], [215, 122, 262, 145]] },
  'b-temple': { frost: [[50, 220, 72, 242], [308, 243, 334, 260]], red: [[140, 196, 292, 236]], bed: [[152, 204, 182, 234], [243, 204, 274, 234], [6, 208, 72, 248], [70, 226, 142, 246], [283, 226, 362, 246]], eave: 160, keep: [[185, 178, 240, 248], [98, 160, 126, 225], [296, 160, 326, 225], [186, 144, 235, 175]], rails: [[60, 228, 360, 245]] },
  'b-library': { bed: [[1, 142, 43, 176], [404, 142, 441, 176], [311, 154, 384, 174]], keep: [[74, 98, 136, 154], [306, 98, 368, 154], [130, 0, 305, 68], [196, 85, 256, 175]], eave: 88, cap: 3, vine: [[130, 70, 300, 160]] },
  'b-kitchen': { red: [[36, 100, 125, 126], [238, 100, 318, 126]], bed: [[43, 109, 119, 122], [246, 109, 312, 122]], eave: 70, cap: 3, vine: [[90, 50, 260, 120]], keep: [[43, 92, 119, 108], [246, 92, 312, 108], [72, 130, 122, 152], [245, 130, 310, 152], [160, 75, 205, 125], [50, 70, 125, 92], [240, 70, 315, 92]], rails: [[40, 125, 330, 150]] },
  'b-florist': { bed: [[122, 109, 149, 140]], eave: 68, roof: [[40, 26], [80, 26], [80, 62], [28, 62]], hole: [[[54, 0], [78, 0], [78, 44], [54, 44]]], keep: [[145, 26, 182, 46], [200, 66, 285, 88], [148, 80, 182, 125]], rails: [[15, 110, 300, 130]] },
  'b-grocery': { bed: [[301, 114, 340, 137]], cap: 4, ledge: [[32, 300, 58]], keep: [[35, 70, 325, 140], [48, 0, 295, 57]] },
  'b-chief': { bed: [[158, 178, 195, 204], [253, 178, 289, 204], [98, 203, 146, 226]], eave: 138, cap: 3, rails: [[160, 85, 290, 110], [55, 185, 400, 205]] },
  'b-smith': { roof: [[60, 31], [316, 31], [337, 85], [48, 82]], hole: [[[220, 28], [134, 90], [308, 92]], [[243, 0], [285, 0], [285, 54], [243, 54]]], vine: [[0, 35, 85, 130]], keep: [[180, 85, 300, 185]] },
  'b-market': { bed: [[13, 105, 49, 140]], cap: 6, keep: [[42, 10, 350, 150], [10, 10, 42, 98]] },
  'b-niam': { bed: [[49, 142, 91, 177]], roof: [[43, 22], [372, 22], [390, 72], [29, 72]], hole: [[[212, 0], [128, 58], [296, 58]], [[74, 0], [122, 0], [122, 48], [74, 48]]], vine: [[0, 40, 190, 130]], keep: [[90, 95, 345, 150]] },
  'b-pier': { bed: [[85, 121, 123, 144], [370, 142, 402, 170]], eave: 84, cap: 3, rails: [[20, 88, 390, 115]] },
  busstop: { art: 'busstop-winter' }, 'bike-a': { art: 'bike-a-winter' }, 'bike-b': { art: 'bike-b-winter' },
  fountain: { cap: 3 },
  'stall-pair': { cap: 6, keep: [[12, 66, 128, 128]] },
  'stall-table': { bed: [[78, 92, 116, 116], [5, 45, 50, 88]], cap: 6 },
  'stall-flower': { art: 'stall-flower-winter' },
  'stall-fruit': { bed: [[2, 66, 41, 98], [70, 103, 105, 126]], cap: 6, keep: [[38, 50, 96, 112], [0, 8, 106, 60]] },
  'stall-sweet': { bed: [[0, 103, 38, 128]], cap: 6, keep: [[10, 50, 100, 108]] },
  'b-carpenter': { bed: [[76, 78, 132, 104]], roof: [[52, 38], [325, 38], [345, 92], [25, 92]], hole: [[[193, 4], [113, 66], [113, 98], [280, 98], [280, 66]], [[72, 0], [106, 0], [106, 52], [72, 52]]], keep: [[128, 95, 245, 178], [245, 160, 305, 192]] },
  'b-mine': { cap: 5, keep: [[95, 55, 240, 172]] },
  'b-lotus': { eave: 58, min: 300, cap: 3, rails: [[55, 108, 250, 140]] },
  'b-pavilion@3': { eave: 62, min: 300, cap: 3, rails: [[40, 85, 230, 105]] },
  'b-hotspring': { bed: [[326, 126, 373, 168], [278, 20, 297, 40]], cap: 4, rails: [[20, 60, 355, 160]] },
  'b-beach': { bed: [[118, 176, 158, 215]], cap: 5, ledge: [[158, 336, 82]], keep: [[25, 118, 112, 152], [370, 118, 452, 152], [18, 172, 50, 222], [98, 172, 128, 222], [355, 172, 385, 222], [432, 172, 466, 222], [165, 95, 340, 210], [98, 45, 385, 75]], rails: [[20, 170, 130, 190], [355, 170, 460, 190]] },
  'b-boat': { cap: 5, keep: [[40, 40, 332, 100]] },
  'b-ranch': { bed: [[8, 148, 62, 190], [64, 141, 126, 164], [298, 141, 362, 164]], roof: [[35, 71], [390, 71], [403, 97], [22, 97]], cap: 4, keep: [[68, 105, 122, 142], [300, 105, 355, 142], [130, 95, 152, 140], [272, 95, 294, 140], [108, 150, 345, 215], [150, 0, 275, 68]] },
  'b-barn2': { red: [[362, 190, 396, 236], [20, 150, 125, 190]], bed: [[33, 166, 108, 188], [6, 172, 52, 205], [380, 173, 432, 208], [336, 178, 380, 205]], roof: [[75, 56], [168, 56], [168, 75], [150, 113], [16, 113]], hole: [[[134, 20], [168, 20], [168, 73], [134, 73]]], cap: 5, vine: [[165, 55, 225, 160]], keep: [[405, 130, 436, 185], [25, 112, 160, 180], [150, 155, 198, 205], [195, 115, 345, 205]], rails: [[130, 205, 400, 230]] },
  'b-stable': { bed: [[0, 160, 42, 196], [30, 185, 75, 215]], roof: [[80, 48], [338, 48], [390, 102], [28, 102]], hole: [[[207, 52], [138, 108], [276, 108]], [[180, 0], [238, 0], [238, 57], [180, 57]]], cap: 3, keep: [[60, 115, 330, 215]] },
  'b-poultry': { rust: true, bed: [[320, 152, 382, 185]], cap: 5, vine: [[34, 84, 145, 170], [112, 74, 150, 84], [250, 80, 300, 145]], keep: [[95, 125, 320, 190], [120, 48, 150, 76], [305, 120, 355, 165]], rails: [[95, 180, 325, 205]] },
  'b-silo': { cap: 6, keep: [[150, 90, 205, 138]], rails: [[10, 90, 235, 115]] },
  'b-arena': { bed: [[138, 112, 300, 140], [318, 112, 408, 140], [163, 220, 217, 254], [316, 220, 370, 254]], eave: 66, cap: 3, keep: [[120, 70, 400, 92], [65, 45, 120, 125], [410, 45, 465, 125]], rails: [[0, 145, 524, 163], [0, 163, 45, 262], [480, 163, 524, 262], [45, 222, 480, 262], [130, 118, 400, 140]] },
  fishpond: { cap: 3 },
  waterfall: { art: 'waterfall-winter' },
  ...Object.fromEntries(['bridge@0', 'bridge-v', 'stairs', 'notice-board', 'stage-small', 'signpost', 'balustrade', 'stone-lantern', 'footbath', 'mushrooms', 'telescope', 'cairn', 'trough', 'net-rack', 'towel', 'sandcastle', 'fence@0', 'fence@1', 'fence@2', 'fence@3', 'fence-post', 'fence-white@0', 'gate@0', 'hay@0', 'hay@1', 'logs@0', 'logs@1', 'barrel', 'sacks', 'grain-sacks', 'crate-apple', 'picnic', 'surfboard', 'scarecrow', 'hives', 'chop-block', 'log-pile', 'hay-stack', 'milk-can', 'lamp-wood', 'wheel', 'hive-straw', 'hive-box', 'mailbox@0', 'lamp-post', 'bench', 'bench-v3', 'boat@0', 'rock-a', 'rock-b', 'pot-pink', 'pot-pink2', 'pot-fern', 'cattail', 'decor@0', 'tuft-a', 'tuft-b', 'tuft-c', 'tuft-d', 'tuft-e', 'tuft-f'].map((n) => [n, { cap: /^(tuft|decor)/.test(n) ? 1 : /^(rock|bike|cattail|surf|scare|wheel|milk|lamp-w|picnic)/.test(n) ? 2 : 3, ...(/^pot-pink/.test(n) ? { bed: [[0, 0, 30, 14]] } : {}), ...(n === 'crate-apple' ? { keep: [[0, 0, 60, 14]] } : {}) }])),
  'flower-cart': { bed: [[0, 0, 80, 26]], cap: 2 },
  // วาดฉบับหน้าหนาวแยกไว้แล้ว (make-wine.mjs) ไม่ต้องทาทับ
  'wine-cellar': { art: 'wine-cellar-winter' },
}

const atlases = ['atlas', 'atlas-town', 'atlas-hill', 'atlas-beach', 'atlas-ranch', 'atlas-plaza', 'atlas-forest', 'atlas-mountain'].map((a) => ({ frames: JSON.parse(readFileSync(new URL(`${a}.json`, dir), 'utf8')).frames, url: 'data:image/webp;base64,' + readFileSync(new URL(`${a}.webp`, dir)).toString('base64') }))
const jobs = Object.entries(P).filter(([n]) => !only || only.includes(n)).map(([name, o]) => {
  const k = atlases.findIndex((a) => a.frames[name])
  if (k < 0) throw new Error(`ไม่มีชิ้น ${name} ใน atlas`)
  return { name, k, f: atlases[k].frames[name], o, art: o.art && 'data:image/png;base64,' + readFileSync(new URL(`../art-made/props/${o.art}.png`, import.meta.url)).toString('base64') }
})

const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 2048, height: 1200 } })
const made = await page.evaluate(async ({ jobs, urls, review }) => {
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
  const sheets = await Promise.all(urls.map(async (u) => { const i = new Image(); i.src = u; await i.decode(); return i }))
  const luma = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11
  /** [สี 0–360, ความสด 0–1] */
  const hs = (r, g, b) => {
    const [mx, mn] = [Math.max(r, g, b), Math.min(r, g, b)]
    const d = mx - mn
    if (!d) return [0, 0]
    const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
    return [h * 60, d / mx]
  }
  const within = (list, x, y) => list?.some(([a, b, c, d]) => x >= a && x < c && y >= b && y < d) ?? false
  const inPoly = (poly, x, y) => {
    let hit = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > y) !== (poly[j][1] > y) && x < ((poly[j][0] - poly[i][0]) * (y - poly[i][1])) / (poly[j][1] - poly[i][1]) + poly[i][0]) hit = !hit
    return hit
  }
  /** คลื่นนุ่ม 0–1 คงที่ต่อชิ้น */
  const wave = (x, seed) => (Math.sin(x * 0.21 + seed) + Math.sin(x * 0.083 + seed * 2.3) + Math.sin(x * 0.47 + seed * 0.7) * 0.5) / 5 + 0.5
  const WHITE = [248, 251, 255], SHADE = [186, 204, 230], LINE = [104, 122, 156]

  const paint = ({ k, f, o, name }) => {
    const { w: W, h: H } = f
    const c = canvas(W, H)
    const g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(sheets[k], f.x, f.y, W, H, 0, 0, W, H)
    const im = g.getImageData(0, 0, W, H)
    const src = im.data.slice()
    const out = im.data
    const N = W * H
    const seed = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 17
    const solid = (i) => src[i * 4 + 3] > 127
    const put = (i, [r, gr, b]) => { out[i * 4] = r; out[i * 4 + 1] = gr; out[i * 4 + 2] = b }
    const H_ = new Float32Array(N), S_ = new Float32Array(N), L = new Float32Array(N)
    for (let i = 0; i < N; i++) {
      const [r, gr, b] = [src[i * 4], src[i * 4 + 1], src[i * 4 + 2]]
      ;[H_[i], S_[i]] = hs(r, gr, b)
      L[i] = luma(r, gr, b)
    }

    // ---- หลังคา ----
    const roof = new Uint8Array(N)
    if (o.roof) for (let i = 0; i < N; i++) {
      const [x, y] = [i % W, Math.floor(i / W)]
      if (solid(i) && inPoly(o.roof, x, y) && !o.hole?.some((q) => inPoly(q, x, y))) roof[i] = 1
    }
    if (o.eave) {
      const blue = (i) => solid(i) && i < o.eave * W && H_[i] > 200 && H_[i] < 268 && S_[i] > 0.1 && L[i] < 200
      const seen = new Uint8Array(N)
      for (let i = 0; i < o.eave * W; i++) {
        if (seen[i] || !blue(i)) continue
        const part = [i]
        seen[i] = 1
        for (let n = 0; n < part.length; n++) {
          const a = part[n], x = a % W
          for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, -2], [0, 2]]) {
            const j = a + dx + dy * W
            if (x + dx >= 0 && x + dx < W && j >= 0 && j < N && !seen[j] && blue(j)) { seen[j] = 1; part.push(j) }
          }
        }
        if (part.length >= (o.min ?? 700)) for (const a of part) roof[a] = 1
      }
      // จุดสนิมและรอยต่อในหลังคา: ถูกล้อมด้วยหลังคา = หลังคา
      for (let pass = 0; pass < 9; pass++) {
        const was = roof.slice()
        for (let y = 1; y < o.eave; y++) for (let x = 1; x < W - 1; x++) {
          const i = y * W + x
          if (was[i] || !solid(i)) continue
          let n = 0
          for (const j of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) n += was[i + j] ?? 0
          if (n >= 5) roof[i] = 1
        }
      }
    }

    // ---- ใบไม้ หญ้า ดอกไม้ ----
    const green = new Uint8Array(N)
    for (let i = 0; i < N; i++) if (solid(i) && !roof[i] && H_[i] > 55 && H_[i] < 165 && S_[i] > 0.28 && L[i] > 22 && !(H_[i] < 68 && L[i] > 178) && !within(o.keep, i % W, Math.floor(i / W))) green[i] = 1
    // แสงโคมกับหน้าต่างอมเขียวเป็นจุดเล็กๆ ไม่ใช่ใบไม้
    {
      const seen = new Uint8Array(N)
      for (let i = 0; i < N; i++) {
        if (!green[i] || seen[i]) continue
        const part = [i]
        seen[i] = 1
        for (let n = 0; n < part.length; n++) for (const j of [part[n] - 1, part[n] + 1, part[n] - W, part[n] + W, part[n] - W - 1, part[n] - W + 1, part[n] + W - 1, part[n] + W + 1]) if (j >= 0 && j < N && green[j] && !seen[j]) { seen[j] = 1; part.push(j) }
        if (part.length < 7) for (const a of part) green[a] = 0
      }
    }
    // ใบสว่างอมเหลือง: นับเมื่อติดใบไม้จริง (แสงโคมสีเดียวกันแต่อยู่ลำพัง)
    const pale = []
    for (let i = 0; i < N; i++) if (solid(i) && !roof[i] && !green[i] && H_[i] > 55 && H_[i] < 68 && S_[i] > 0.28 && L[i] > 178 && !within(o.keep, i % W, Math.floor(i / W))) pale.push(i)
    for (let pass = 0; pass < 6; pass++) for (const i of pale) if (!green[i] && [i - 1, i + 1, i - W, i + W].some((j) => green[j])) green[i] = 1
    if (o.vine) for (let i = 0; i < N; i++) if (solid(i) && !roof[i] && within(o.vine, i % W, Math.floor(i / W)) && ((H_[i] > 36 && H_[i] < 62 && S_[i] > 0.6 && L[i] > 70) || (o.rust && H_[i] > 17 && H_[i] <= 36 && S_[i] > 0.7 && src[i * 4] > 145))) green[i] = 1
    // frost: ดอกเดี่ยวที่ค้างนอกแปลง ทาเป็นใบไม้มีน้ำแข็งเกาะ
    if (o.frost) for (let i = 0; i < N; i++) if (solid(i) && !roof[i] && L[i] > 105 && src[i * 4 + 2] < src[i * 4] + 12 && within(o.frost, i % W, Math.floor(i / W))) green[i] = 1
    // ดอก = ก้อนสีสดหรือขาวครีมขนาดเล็กที่ติดใบไม้ (ผนัง ประตู ฟาง เป็นก้อนใหญ่หรือไม่ติดใบ)
    const kind = new Uint8Array(N)
    for (let i = 0; i < N; i++) {
      if (!solid(i) || roof[i] || green[i] || within(o.keep, i % W, Math.floor(i / W))) continue
      const [h, s, l, mx] = [H_[i], S_[i], L[i], Math.max(src[i * 4], src[i * 4 + 1], src[i * 4 + 2])]
      if (within(o.vine, i % W, Math.floor(i / W))) continue
      if (h > 240 && h < 340 && s > 0.13 && l > 45) kind[i] = 3
      else if (h > 212 && h <= 240 && s > 0.15 && l > 105) kind[i] = 3
      else if ((h >= 340 || h < 16) && s > 0.5 && mx > 125) kind[i] = 1
      else if (h >= 16 && h <= 56 && s > 0.62 && mx > 188) kind[i] = 2
      else if (l > 172 && s < 0.36) kind[i] = 4
    }
    const LIMIT = [0, 700, 420, 3000, 130]
    /** สัดส่วนของก้อนที่ต้องอยู่ชิดใบไม้ */
    const TOUCH = [0, 0.14, 0.26, 0.08, 0.42]
    const clumps = []
    const seen = new Uint8Array(N)
    for (let i = 0; i < N; i++) {
      if (!kind[i] || seen[i]) continue
      const part = [i]
      seen[i] = 1
      for (let n = 0; n < part.length; n++) {
        const a = part[n], x = a % W
        for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
          const j = a + dy * W + dx
          if (x + dx >= 0 && x + dx < W && j >= 0 && j < N && !seen[j] && kind[j] === kind[i]) { seen[j] = 1; part.push(j) }
        }
      }
      if (part.length <= LIMIT[kind[i]]) clumps.push(part)
    }
    const bloom = new Uint8Array(N)
    const leafNear = (i) => [-1, 1, -W, W, -2, 2, -2 * W, 2 * W].some((d) => green[i + d])
    if (o.bed) for (let i = 0; i < N; i++) {
      if (!solid(i) || roof[i] || green[i] || !within(o.bed, i % W, Math.floor(i / W))) continue
      const [h, s, l, mx] = [H_[i], S_[i], L[i], Math.max(src[i * 4], src[i * 4 + 1], src[i * 4 + 2])]
      if ((h > 240 && h < 340 && s > 0.13 && l > 45) || ((h >= 340 || h < 18) && s > 0.7 && mx > 170) || (h >= 32 && h < 62 && s > 0.6 && mx > 150) || (h >= 18 && h < 32 && s > 0.82 && mx > 215) || (l > 172 && s < 0.36 && leafNear(i))) bloom[i] = 1
    }
    const leafy = (i) => {
      const [x, y] = [i % W, Math.floor(i / W)]
      for (let q = Math.max(0, y - 2); q <= Math.min(H - 1, y + 2); q++) for (let p = Math.max(0, x - 2); p <= Math.min(W - 1, x + 2); p++) if (green[q * W + p] || bloom[q * W + p]) return true
      return false
    }
    for (let pass = 0; pass < 4; pass++) for (const part of clumps) if (!bloom[part[0]] && part.filter(leafy).length >= part.length * TOUCH[kind[part[0]]]) for (const i of part) bloom[i] = 1
    // เงาในกลีบและเกสร: พิกเซลที่ถูกล้อมด้วยดอกกับใบ
    for (let pass = 0; pass < 6; pass++) {
      const was = bloom.slice()
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x
        if (was[i] || green[i] || roof[i] || !solid(i) || within(o.vine, x, y)) continue
        const bed = within(o.bed, x, y)
        if (!bed && (pass > 2 || L[i] < 34 || within(o.keep, x, y))) continue
        let [n, m] = [0, 0]
        for (const j of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) { n += was[i + j]; m += green[i + j] }
        if (n >= 2 && n + m >= 5) bloom[i] = 1
      }
    }
    // เกสรสีเข้มกลางดอกในกรอบ bed: ก้อนเล็กที่ล้อมด้วยดอกทั้งหมด
    if (o.bed) {
      const gone = new Uint8Array(N)
      for (let i = 0; i < N; i++) {
        if (gone[i] || bloom[i] || green[i] || !solid(i) || !within(o.bed, i % W, Math.floor(i / W))) continue
        const part = [i]
        gone[i] = 1
        for (let n = 0; n < part.length && part.length < 120; n++) for (const j of [part[n] - 1, part[n] + 1, part[n] - W, part[n] + W]) if (!gone[j] && !bloom[j] && !green[j]) { gone[j] = 1; part.push(j) }
        if (part.length < 90) for (const a of part) if (solid(a)) bloom[a] = 1
      }
    }
    // สีดอกที่ยังหลง: ชมพู/ม่วง (น้ำเงินมากกว่าเขียว) ที่อยู่ชิดพุ่ม ไล่ต่อกันไป — อิฐและไม้มีเขียวมากกว่าน้ำเงิน
    for (let pass = 0; pass < 5; pass++) {
      const was = bloom.slice()
      for (let i = 0; i < N; i++) {
        if (was[i] || green[i] || roof[i] || !solid(i)) continue
        const [x, y] = [i % W, Math.floor(i / W)]
        const [r, gr, b] = [src[i * 4], src[i * 4 + 1], src[i * 4 + 2]]
        const petal = r > gr * 1.12 && b > gr * 1.1 && Math.max(r, b) > 78
        const red = r > 120 && gr < r * 0.45 && b < r * 0.5 && (within(o.bed, x, y) || within(o.red, x, y))
        const cream = !pass && L[i] > 185 && S_[i] < 0.3
        const heart = pass && r > 170 && H_[i] > 34 && H_[i] < 60 && [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1].filter((d) => was[i + d] || green[i + d]).length > 4
        if (!(petal || red || cream || heart) || (within(o.keep, x, y) && !within(o.bed, x, y))) continue
        for (const d of [-1, 1, -W, W, -2, 2, -2 * W, 2 * W]) if (was[i + d] || green[i + d]) { bloom[i] = 1; break }
      }
    }
    // ---- พุ่ม = เนินหิมะเรียบ: ปิดช่องระหว่างดอก ตัดปลายกลีบ แล้วลงแสงตามความนูน ไม่ใช้ลายกลีบเดิม ----
    const inside = (i) => solid(i) && !roof[i]
    /** ขยาย (on = 1) หรือหด (on = 0) รัศมี r ในพื้นที่ที่ยอม */
    const grow = (m, r, on, ok) => {
      const next = m.slice()
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x
        if (!!m[i] === !!on || (ok && !ok(i))) continue
        for (let dy = -r, hit = false; dy <= r && !hit; dy++) for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy > r * r + 1 || x + dx < 0 || x + dx >= W || y + dy < 0 || y + dy >= H) continue
          if (!!m[i + dy * W + dx] === !!on) { next[i] = on; hit = true; break }
        }
      }
      return next
    }
    const leafOr = (i) => inside(i) && (green[i] || bloom[i] || (L[i] < 70 && !within(o.keep, i % W, Math.floor(i / W))) || within(o.bed, i % W, Math.floor(i / W)))
    let mound = new Uint8Array(N)
    if (o.mound) {
      // พุ่มเดี่ยว: หิมะคลุมส่วนบนทั้งก้อน เหลือใบโผล่ใต้เนิน
      for (let i = 0; i < N; i++) if (solid(i) && Math.floor(i / W) < H * o.mound - 3 * Math.abs(wave(i % W, seed) - 0.5) - 10 * (Math.abs((i % W) / W - 0.5) * 2) ** 3) mound[i] = 1
    } else {
      mound = grow(grow(bloom, 4, 1, leafOr), 3, 0)
      const open = (r) => grow(grow(mound, r, 0), r, 1, (i) => mound[i])
      const [small, mid, big] = [open(1), open(2), open(5)]
      const wide = grow(big, 8, 1)
      // ในกรอบกระถาง: ลบมุมให้มน (ก้อนบางใช้รัศมีเล็ก)
      for (let i = 0; i < N; i++) mound[i] = within(o.bed, i % W, Math.floor(i / W)) ? big[i] || (mid[i] && !wide[i] ? 1 : 0) : small[i]
      // ขอบบนของกองใหญ่ในกรอบโค้งลงสองข้าง ไม่เป็นแท่งเหลี่ยม
      for (const [x0, y0, x1, y1] of o.bed ?? []) if (y1 - y0 >= 18) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const side = Math.abs(((x - x0) / (x1 - x0)) * 2 - 1)
        if (y < y0 + (y1 - y0) * 0.4 * side ** 2.6 + wave(x * 1.7, seed) * 5) mound[y * W + x] = 0
      }
      // รูเล็กในเนิน (เกสรเดิม) ถมให้เต็ม
      const hole = new Uint8Array(N)
      for (let i = 0; i < N; i++) {
        if (mound[i] || hole[i] || !solid(i)) continue
        const part = [i]
        hole[i] = 1
        for (let n = 0; n < part.length && part.length < 260; n++) for (const j of [part[n] - 1, part[n] + 1, part[n] - W, part[n] + W]) if (!mound[j] && !hole[j]) { hole[j] = 1; part.push(j) }
        if (part.length < 240 && part.every((a) => solid(a) && !within(o.keep, a % W, Math.floor(a / W)))) for (const a of part) mound[a] = 1
      }
      // เศษหิมะเล็กกว่ากลีบเดียวทิ้ง
      const gone = new Uint8Array(N)
      for (let i = 0; i < N; i++) {
        if (!mound[i] || gone[i]) continue
        const part = [i]
        gone[i] = 1
        for (let n = 0; n < part.length; n++) for (const j of [part[n] - 1, part[n] + 1, part[n] - W, part[n] + W]) if (mound[j] && !gone[j]) { gone[j] = 1; part.push(j) }
        if (part.length < 14) for (const a of part) mound[a] = 0
      }
    }
    // ความนูน: เบลอรูปเนิน 3 รอบ ความชันของผลคือทิศผิว
    let puff = Float32Array.from(mound)
    for (let pass = 0; pass < 3; pass++) {
      const next = new Float32Array(N)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let t = 0
        for (let dy = -2; dy < 3; dy++) for (let dx = -2; dx < 3; dx++) if (x + dx >= 0 && x + dx < W && y + dy >= 0 && y + dy < H) t += puff[(y + dy) * W + x + dx]
        next[y * W + x] = t / 25
      }
      puff = next
    }
    for (let i = 0; i < N; i++) {
      const l = L[i]
      if (mound[i]) {
        const [gx, gy] = [(puff[i + 1] ?? 0) - (puff[i - 1] ?? 0), (puff[i + W] ?? 0) - (puff[i - W] ?? 0)]
        // แสงมาจากบนซ้าย แบ่งเป็น 4 ระดับแบบพิกเซลอาร์ต
        const lit = gx * 0.45 + gy + (puff[i] - 0.8) * 0.12
        const edge = i + W < N && solid(i + W) && !mound[i + W]
        put(i, edge ? [150, 170, 206] : lit > -0.02 ? WHITE : lit > -0.09 ? [228, 237, 250] : lit > -0.16 ? [206, 220, 241] : SHADE)
      } else if (green[i] || bloom[i]) { const v = bloom[i] ? 34 + l * 0.42 + (((i % W) * 7 + Math.floor(i / W) * 5) % 11 < 3 ? 22 : 0) : within(o.vine, i % W, Math.floor(i / W)) ? 36 + l * 0.46 : l; put(i, [v * 1.12 + 14, v * 1.12 + 36, v * 1.02 + 46]) }
    }

    // ---- หิมะบนหลังคา: เต็มผืน เหลือสีเดิมโผล่เป็นคลื่นเหนือชายคา ----
    const tones = []
    for (let i = 0; i < N; i++) if (roof[i]) tones.push(L[i])
    tones.sort((a, b) => a - b)
    const [lo, hi] = [tones[Math.floor(tones.length * 0.06)] ?? 0, tones[Math.floor(tones.length * 0.9)] ?? 1]
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) {
        if (!roof[y * W + x]) continue
        const top = y
        let end = y
        for (let q = y; q < H && q - end < 5; q++) if (roof[q * W + x]) end = q
        const tall = end - top + 1
        const bare = tall < 14 ? 1 : Math.round(2 + wave(x, seed) * Math.min(11, tall * 0.2))
        for (let q = top; q <= end; q++) {
          const i = q * W + x
          if (!roof[i]) continue
          const left = end - q - bare
          if (left < 0) { const [r, gr, b] = [src[i * 4], src[i * 4 + 1], src[i * 4 + 2]]; if ((H_[i] > 45 && H_[i] < 165 && S_[i] > 0.42) || (r > gr * 1.12 && b > gr * 1.1) || (r > 150 && gr < r * 0.5)) put(i, [L[i] * 1.12 + 14, L[i] * 1.12 + 36, L[i] * 1.02 + 46]); continue }
          if (left < 2) { put(i, left ? WHITE : SHADE); continue }
          const t = Math.min(1, Math.max(0, (L[i] - lo) / (hi - lo || 1))) ** 0.55
          put(i, [178 + t * 68, 196 + t * 54, 226 + t * 28])
        }
        y = end
      }
    }

    // ---- หิมะบนขอบบนของรูปทรง ----
    const cap = o.cap ?? 2
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
      const i = y * W + x
      if (!solid(i) || (y && solid(i - W))) continue
      let air = 0
      while (y - air - 1 >= 0 && air < 4 && !solid(i - (air + 1) * W)) air++
      if (y && air < 3 && y - air > 0) continue
      let run = 0
      while (y + run < H && solid(i + run * W)) run++
      if (run < 5) continue
      const n = Math.min(Math.round(cap * (0.7 + wave(x, seed + 3) * 0.7)), Math.floor(run / 2))
      for (let q = 0; q <= n; q++) put(i + q * W, q === 0 ? LINE : q === n ? SHADE : WHITE)
    }

    // ---- หิมะบนราวและขอบไม้: แถบสว่างที่มีเงามืดอยู่เหนือ ----
    const edge = (x, y) => y > 1 && solid(y * W + x) && solid((y - 1) * W + x) && L[y * W + x] - L[(y - 1) * W + x] > 34 && !green[y * W + x] && !bloom[y * W + x]
    for (const [x0, y0, x1, y1] of o.rails ?? []) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (!edge(x, y)) continue
      let n = 1
      let yy = y
      const line = [[x, y]]
      for (let q = x + 1; q < x1; q++) {
        const at = [yy, yy - 1, yy + 1].find((v) => edge(q, v))
        if (at === undefined) break
        yy = at
        line.push([q, at])
        n++
      }
      if (n >= 6) for (const [a, b] of line) { put((b - 1) * W + a, WHITE); put(b * W + a, WHITE); if (wave(a, seed) > 0.5) put((b + 1) * W + a, SHADE) }
    }
    for (const [x0, x1, y0] of o.ledge ?? []) for (let x = x0; x < x1; x++) {
      const n = 4 + Math.round(wave(x, seed) * 4)
      for (let q = 0; q <= n; q++) if (solid((y0 + q) * W + x)) put((y0 + q) * W + x, q === n ? SHADE : WHITE)
    }
    g.putImageData(im, 0, 0)
    return c
  }
  /** ภาพหน้าหนาวที่วาดแยก (1 พิกเซลเกม = 6 px): ตัดขอบโปร่ง ฐานและกึ่งกลางตรงกับชิ้นปกติ */
  const ready = async (j) => {
    const i = new Image(); i.src = j.art; await i.decode()
    const t = canvas(i.width / 6, i.height / 6), g = t.getContext('2d', { willReadFrequently: true })
    g.imageSmoothingEnabled = false
    g.drawImage(i, 0, 0, t.width, t.height)
    const d = g.getImageData(0, 0, t.width, t.height).data
    let [x0, x1, y0, y1] = [t.width, 0, t.height, 0]
    for (let n = 0; n < t.width * t.height; n++) if (d[n * 4 + 3]) { const [x, y] = [n % t.width, Math.floor(n / t.width)]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    const [w, h] = [x1 - x0 + 1, y1 - y0 + 1], c = canvas(w, h)
    c.getContext('2d').drawImage(t, -x0, -y0)
    return { ...j, c, f: { ...j.f, w, h, ax: j.f.ax + Math.round((w - j.f.w) / 2), ay: j.f.ay + h - j.f.h } }
  }
  const done = await Promise.all(jobs.map((j) => (j.art ? ready(j) : { ...j, c: paint(j) })))
  // จัดลง atlas แบบชั้นวาง
  const AW = 2048
  let x = 1, y = 1, rowH = 0
  for (const s of [...done].sort((a, b) => b.f.h - a.f.h)) {
    if (x + s.f.w + 1 > AW) { x = 1; y += rowH + 1; rowH = 0 }
    ;[s.x, s.y] = [x, y]
    x += s.f.w + 1
    rowH = Math.max(rowH, s.f.h)
  }
  const atlas = canvas(AW, y + rowH + 1)
  const g = atlas.getContext('2d')
  for (const s of done) g.drawImage(s.c, s.x, s.y)
  if (review) {
    const big = canvas(AW, atlas.height)
    const b = big.getContext('2d')
    b.fillStyle = '#b8d0b6'
    b.fillRect(0, 0, big.width, big.height)
    b.drawImage(atlas, 0, 0)
    big.id = 'sheet'
    document.body.style.margin = 0
    document.body.append(big)
  }
  return { url: atlas.toDataURL('image/webp', 1), size: [AW, atlas.height], frames: Object.fromEntries(done.map((s) => [`${s.name}@w`, { x: s.x, y: s.y, w: s.f.w, h: s.f.h, ax: s.f.ax, ay: s.f.ay }])) }
}, { jobs, urls: atlases.map((a) => a.url), review: !!sheetPath })
if (!only) {
  writeFileSync(new URL('atlas-winter.webp', dir), Buffer.from(made.url.split(',')[1], 'base64'))
  writeFileSync(new URL('atlas-winter.json', dir), JSON.stringify({ size: made.size, frames: made.frames }) + '\n')
}
if (sheetPath) await page.locator('#sheet').screenshot({ path: sheetPath })
console.log(`atlas-winter ${made.size.join('x')} · ${jobs.length} ชิ้น`)
await browser.close()
