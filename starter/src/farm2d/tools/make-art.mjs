// ทำชิ้นเดี่ยวเองระหว่างรอภาพจาก GPT: ตัดจากฉาก/อาคาร 2d-v4 หรือเปลี่ยนสีชิ้นเดิมของ 2d-v3 → src/farm2d/art-made/props/<ชื่อ>.png (พื้นโปร่ง ความละเอียดต้นฉบับ)
// ใช้: node src/farm2d/tools/make-art.mjs [แผ่นตรวจ.png] [only=ชื่อ,ชื่อ] แล้วรัน cut.mjs ต่อ · ไม่แก้ไฟล์ต้นฉบับ · ถ้าใน 2d-v4 มีไฟล์ชื่อเดียวกัน เกมใช้ของ 2d-v4 เอง
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dataUrl, need } from './art-source.mjs'
import { CUTS_V3, SOURCES_V3 } from './cut-v3.mjs'

const H = '2d-v4/scenes/house-interior.png'
const TOWN = '2d-v4/scenes/zone-d-town.png'
const BEACH = '2d-v4/scenes/zone-e-beach.png'
const MARKET = '2d-v4/buildings/building-market.png'
const SHOP = '2d-v4/buildings/building-beach-shop.png'
const GROCERY = '2d-v4/buildings/building-grocery.png'
const zoomed = (ox, oy, k, pts) => pts.map(([x, y]) => [ox + x / k, oy + y / k])
/**
 * polys = กรอบที่เก็บ · trim = ลอกพิกเซลสว่างที่ขอบจนถึงเส้นขอบเข้ม (px) · clone = [x,y,w,h, ไปx,ไปy] ถมส่วนที่ถูกบัง
 * mirror = แกน x ที่พลิกครึ่งขวาไปซ้าย · white = ลบพื้นขาว · gaps = กรอบที่ยอมให้ลบช่องขาวซึ่งถูกล้อม · flood = [ชนิดสี, x ซ้ายสุด, y บนสุด, y ล่างสุด] ลบพื้นที่ติดขอบ · erase = [กรอบ, ชนิดสี] · tint = ชนิดการเปลี่ยนสี · from = ใช้กรอบของชิ้น v3
 */
const PIECES = {
  'r-tv': { src: H, trim: 3, polys: [[[497, 331], [508, 329], [508, 272], [516, 264], [528, 262], [545, 262], [545, 256], [556, 254], [544, 231], [544, 224], [550, 224], [553, 231], [561, 250], [572, 226], [572, 218], [580, 218], [580, 224], [576, 230], [567, 254], [578, 256], [578, 262], [602, 264], [612, 268], [616, 274], [616, 335], [631, 338], [631, 348], [628, 350], [628, 418], [616, 420], [613, 409], [545, 417], [545, 428], [532, 428], [532, 394], [527, 388], [520, 372], [512, 362], [500, 359], [497, 352], [494, 340]]] },
  'r-stove': { src: H, trim: 3, polys: [[[864, 252], [862, 243], [886, 243], [895, 243], [893, 238], [887, 231], [887, 225], [895, 226], [900, 228], [901, 216], [908, 214], [926, 216], [928, 226], [934, 232], [934, 244], [958, 256], [958, 374], [876, 377], [874, 262], [872, 260]]] },
  'r-stovetop': {
    src: H, clone: [[665, 356, 51, 32, 764, 353], [665, 356, 53, 32, 815, 350], [690, 356, 24, 32, 741, 354]],
    polys: [[[632, 275], [636, 265], [641, 262], [657, 258], [658, 243], [666, 243], [667, 254], [676, 254], [676, 222], [680, 210], [690, 207], [700, 210], [704, 220], [704, 232], [698, 232], [696, 218], [690, 214], [686, 220], [685, 254], [694, 254], [694, 243], [704, 243], [705, 258], [738, 260], [738, 250], [752, 246], [768, 249], [770, 222], [776, 220], [794, 221], [796, 232], [800, 226], [816, 226], [817, 252], [843, 246], [843, 241], [886, 243], [893, 238], [887, 231], [887, 225], [900, 228], [901, 216], [908, 214], [926, 216], [928, 226], [934, 232], [934, 244], [958, 256], [958, 374], [872, 378], [746, 383], [656, 386], [632, 387]]],
  },
  'r-fridge': { src: H, trim: 3, polys: [[[975, 158], [980, 150], [990, 146], [1008, 145], [1030, 148], [1050, 148], [1066, 152], [1076, 160], [1079, 168], [1079, 386], [1058, 391], [976, 376], [975, 370]]] },
  'r-lantern': { src: '2d-v4/buildings/building-playerhouse-1.png', trim: 4, polys: [[[987, 478], [988, 470], [1003, 470], [1007, 478], [1007, 486], [1018, 494], [1028, 502], [1027, 511], [1023, 512], [1023, 550], [1019, 556], [1010, 564], [984, 564], [976, 557], [973, 550], [973, 512], [966, 511], [966, 502], [978, 492], [987, 486]]] },
  'r-slippers': { src: '2d-v4/player/player-turnaround.png', white: true, polys: [[[205, 377], [247, 377], [249, 395], [247, 418], [240, 421], [203, 421], [196, 412], [198, 398], [204, 388]], [[262, 377], [304, 377], [307, 388], [314, 398], [315, 414], [310, 421], [266, 421], [260, 412], [262, 395]]] },
  'r-crates-a': { src: GROCERY, trim: 3, polys: [zoomed(150, 480, 1.36, [[195, 158], [265, 150], [355, 158], [455, 155], [528, 168], [512, 150], [515, 100], [560, 68], [615, 70], [665, 95], [680, 140], [672, 185], [690, 235], [700, 290], [697, 352], [148, 352], [145, 290]])] },
  'r-crates-b': { src: GROCERY, trim: 3, polys: [zoomed(150, 480, 1.36, [[1122, 140], [1135, 125], [1200, 105], [1290, 115], [1312, 138], [1380, 120], [1432, 130], [1440, 100], [1480, 82], [1530, 95], [1560, 138], [1652, 140], [1655, 195], [1675, 285], [1670, 352], [1490, 352], [1488, 385], [1365, 387], [1330, 398], [1200, 398], [1180, 382], [1130, 382]])] },
  fountain: { src: TOWN, mirror: 798, flood: ['paving', 850, 0, 534], polys: [[[798, 384], [804, 385], [812, 392], [814, 414], [832, 413], [842, 422], [845, 440], [846, 455], [849, 457], [851, 445], [862, 443], [875, 444], [880, 434], [887, 437], [898, 440], [900, 446], [912, 449], [915, 458], [921, 460], [928, 457], [929, 447], [940, 440], [950, 442], [964, 447], [976, 458], [976, 472], [980, 476], [980, 480], [974, 484], [974, 520], [968, 524], [952, 522], [951, 530], [953, 534], [944, 535], [942, 525], [936, 538], [924, 545], [920, 560], [908, 563], [890, 562], [880, 556], [876, 543], [874, 556], [846, 560], [798, 560]]] },
  'lamp-post': { src: TOWN, trim: 3, polys: [[[514, 474], [524, 474], [525, 487], [540, 501], [539, 504], [534, 506], [529, 530], [525, 535], [524, 546], [520, 550], [522, 615], [525, 620], [530, 628], [529, 655], [535, 662], [535, 673], [525, 677], [510, 677], [501, 672], [503, 660], [507, 655], [506, 628], [511, 618], [513, 612], [512, 548], [507, 540], [507, 532], [501, 508], [497, 504], [497, 499], [508, 489], [513, 484]]] },
  'stall-table': { src: TOWN, flood: ['paving', 0, 484, 620], erase: [[[[302, 483], [446, 480], [446, 490], [418, 500], [414, 512], [302, 508]], 'light']], polys: [[[360, 409], [366, 412], [400, 430], [453, 450], [454, 470], [454, 490], [465, 491], [478, 498], [486, 510], [482, 530], [474, 538], [482, 555], [482, 566], [474, 568], [473, 598], [450, 603], [388, 600], [376, 590], [360, 582], [352, 575], [340, 560], [325, 545], [310, 535], [296, 515], [300, 510], [299, 470], [286, 465], [286, 452], [320, 430]]] },
  'stall-fruit': { src: MARKET, white: true, gaps: [[150, 440, 330, 600], [390, 240, 530, 345]], polys: [[[52, 520], [98, 385], [150, 380], [300, 290], [350, 170], [520, 170], [524, 245], [395, 262], [500, 300], [526, 286], [565, 286], [565, 345], [570, 352], [570, 398], [562, 402], [562, 720], [582, 740], [582, 826], [560, 838], [500, 862], [52, 862]]] },
  'stall-pair': { src: MARKET, white: true, polys: [[[497, 350], [524, 345], [524, 288], [565, 286], [566, 292], [780, 160], [818, 150], [818, 60], [1000, 60], [1000, 145], [850, 150], [1104, 292], [1143, 286], [1146, 345], [1176, 350], [1176, 398], [1146, 402], [1146, 698], [1190, 730], [1190, 822], [1150, 846], [1100, 880], [560, 880], [500, 840], [478, 822], [478, 720], [526, 704], [526, 402], [497, 398]]] },
  'stall-sweet': { src: MARKET, white: true, gaps: [[1380, 440, 1530, 600], [1140, 240, 1270, 345]], polys: [[[1104, 286], [1143, 286], [1146, 292], [1262, 250], [1264, 170], [1425, 170], [1425, 245], [1310, 262], [1520, 385], [1572, 392], [1572, 440], [1548, 470], [1550, 600], [1582, 625], [1582, 700], [1622, 750], [1622, 862], [1160, 870], [1100, 838], [1076, 822], [1076, 740], [1104, 700], [1104, 402], [1100, 398], [1100, 350], [1106, 345]]] },
  umbrella: {
    src: SHOP, polys: [
      [[268, 452], [280, 452], [282, 464], [310, 470], [350, 486], [385, 505], [402, 516], [403, 540], [396, 545], [384, 546], [372, 542], [350, 549], [322, 547], [306, 545], [292, 550], [256, 551], [238, 544], [214, 549], [186, 547], [176, 541], [164, 546], [150, 544], [145, 536], [144, 516], [170, 496], [210, 476], [250, 466], [266, 462]],
      [[269, 548], [280, 548], [280, 592], [269, 592]],
      [[238, 586], [250, 583], [262, 590], [281, 590], [290, 583], [306, 586], [318, 602], [318, 622], [308, 630], [318, 640], [300, 642], [292, 640], [290, 668], [258, 668], [256, 645], [240, 646], [236, 632], [230, 620], [236, 606]],
      [[184, 664], [215, 656], [255, 653], [300, 653], [345, 655], [374, 664], [374, 678], [332, 692], [331, 806], [310, 814], [245, 814], [224, 806], [223, 692], [186, 682]],
      [[108, 640], [115, 640], [116, 646], [140, 634], [168, 634], [170, 630], [184, 634], [188, 660], [190, 684], [200, 712], [222, 716], [223, 732], [212, 738], [222, 780], [224, 790], [212, 792], [198, 740], [176, 740], [156, 764], [176, 806], [162, 802], [146, 770], [128, 792], [122, 786], [142, 758], [132, 736], [125, 732], [126, 722], [118, 690]],
      [[380, 636], [392, 630], [396, 638], [430, 640], [444, 638], [456, 642], [454, 656], [436, 710], [436, 728], [424, 740], [420, 752], [438, 788], [428, 790], [412, 762], [396, 806], [386, 804], [402, 744], [372, 742], [350, 762], [338, 792], [330, 788], [346, 742], [332, 730], [332, 716], [368, 708], [376, 680], [374, 664], [378, 650]],
    ],
    erase: [[[[100, 628], [224, 628], [224, 810], [100, 810]], 'leaf'], [[[332, 628], [460, 628], [460, 810], [332, 810]], 'leaf']],
  },
  'coconut-basket': { src: BEACH, trim: 2, tint: 'apple', polys: [[[466, 314], [472, 312], [472, 304], [480, 299], [486, 300], [488, 292], [497, 289], [509, 291], [512, 297], [520, 296], [521, 304], [531, 305], [533, 312], [539, 314], [540, 320], [537, 324], [536, 344], [500, 350], [482, 346], [469, 340], [468, 322]]] },
  starfish: { src: BEACH, trim: 1, polys: [[[1045, 652], [1050, 649], [1065, 650], [1070, 643], [1077, 643], [1081, 652], [1098, 660], [1098, 664], [1082, 665], [1079, 674], [1073, 675], [1066, 665], [1050, 668], [1046, 663], [1055, 656]]] },
  'shell-b': { src: BEACH, trim: 1, polys: [[[988, 636], [994, 628], [1002, 621], [1014, 621], [1024, 628], [1031, 638], [1031, 644], [1022, 649], [1012, 651], [1000, 650], [994, 646], [988, 645]]] },
  egret: { src: '2d-v4/scenes/zone-a-farm-morning.png', polys: [[[1429, 640], [1436, 634], [1443, 627], [1452, 627], [1456, 634], [1456, 646], [1470, 647], [1480, 650], [1488, 647], [1488, 654], [1484, 664], [1476, 670], [1444, 670], [1436, 664], [1436, 650], [1438, 644], [1430, 643]]], erase: [[[[1425, 620], [1492, 620], [1492, 675], [1425, 675]], 'water']] },
  // ของเดิมที่รูปทรงใช้ได้ เปลี่ยนแค่สีให้เข้าชุดบ้านไร่
  'r-bed': { from: 'r-bed', tint: 'greenBlue' },
  'r-window': { from: 'r-window', tint: 'tealBlue' },
  'r-cross': { from: 'r-cross', tint: 'greenRed' },
  'r-mat': { from: 'r-mat', tint: 'stripes' },
}
const args = process.argv.slice(2)
const only = args.find((a) => a.startsWith('only='))?.slice(5).split(',')
const sheet = args.find((a) => a.endsWith('.png'))
const jobs = Object.entries(PIECES).filter(([k]) => !only || only.includes(k)).map(([name, p]) => {
  const like = p.from && CUTS_V3.find((c) => c.name === p.from)
  return { name, ...p, src: like ? SOURCES_V3[like.src] : p.src, polys: like ? [like.poly] : p.polys }
})
const images = Object.fromEntries([...new Set(jobs.map((j) => j.src))].map((f) => [f, dataUrl(need(f))]))
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } })
const out = await page.evaluate(async ({ jobs, images }) => {
  const src = {}
  for (const [k, u] of Object.entries(images)) { const i = new Image(); i.src = u; await i.decode(); src[k] = i }
  const luma = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b
  const IS = {
    paving: (r, g, b) => r > 150 && g > 110 && b > 90 && r - b < 90 && r - g > 12 && r - g < 60,
    light: (r, g, b) => r > 130 && g > 90 && r - g < 78 && g - b < 80,
    leaf: (r, g) => g >= r - 6,
    water: (r, g, b) => b > r + 12,
  }
  const TINT = {
    greenBlue: (r, g, b) => (g > r + 4 && g > b ? [r * 0.55 + 18, g * 0.72, g * 1.12 + 14] : null),
    tealBlue: (r, g, b) => (b > r + 14 && g > r + 10 ? [r * 0.9 + 26, g * 0.74, b * 1.12 + 22] : null),
    greenRed: (r, g, b) => (g > r + 8 && g > b ? [g * 1.12 + 34, r * 0.5 + 24, b * 0.4 + 20] : null),
    apple: (r, g, b, x, y) => { if (y > 319 || (y > 313 && b > 60 && g < r * 0.7)) return null; const l = luma(r, g, b); return l > 228 ? [250, 150, 120] : l < 45 ? null : [Math.min(236, 70 + l * 1.05), 14 + l * 0.2, 22 + l * 0.14] },
    stripes: (r, g, b, x, y, u) => { const s = Math.floor(u * 21) % 3 === 1; return luma(r, g, b) < 70 ? null : s ? [r * 0.36, g * 0.52, b * 1.15 + 40] : [r * 1.02, g * 1.04, b * 1.25 + 24] },
  }
  const path = (g, poly) => { g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }
  return jobs.map((j) => {
    const all = j.polys.flat()
    const bx = Math.floor(Math.min(...all.map((p) => p[0]))) - 2, by = Math.floor(Math.min(...all.map((p) => p[1]))) - 2
    const W = Math.ceil(Math.max(...all.map((p) => p[0]))) - bx + 3, HH = Math.ceil(Math.max(...all.map((p) => p[1]))) - by + 3
    const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
    const c = mk(W, HH), g = c.getContext('2d', { willReadFrequently: true })
    g.translate(-bx, -by)
    g.drawImage(src[j.src], 0, 0)
    for (const [x, y, w, h, tx, ty] of j.clone ?? []) g.drawImage(src[j.src], x, y, w, h, tx, ty, w, h)
    const mask = (polys) => { const m = mk(W, HH), q = m.getContext('2d'); q.translate(-bx, -by); q.fillStyle = '#000'; for (const p of polys) { path(q, p); q.fill() } return q.getImageData(0, 0, W, HH).data }
    const keep = mask(j.polys)
    const im = g.getImageData(0, 0, W, HH), d = im.data, N = W * HH
    for (let i = 0; i < N; i++) d[i * 4 + 3] = keep[i * 4 + 3] > 127 ? 255 : 0
    const near = (i) => [i % W ? i - 1 : -1, i % W < W - 1 ? i + 1 : -1, i - W, i + W].filter((k) => k >= 0 && k < N)
    const at = (i) => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]
    for (const [poly, kind] of j.erase ?? []) { const m = mask([poly]); for (let i = 0; i < N; i++) if (m[i * 4 + 3] > 127 && IS[kind](...at(i))) d[i * 4 + 3] = 0 }
    if (j.white) {
      // พื้นขาว: ไล่จากขอบเข้ามา + ช่องขาวล้วนที่ถูกล้อม
      const pale = (i) => Math.min(...at(i)) > 236
      const seen = new Uint8Array(N)
      for (let s = 0; s < N; s++) if (!seen[s] && d[s * 4 + 3] && pale(s)) {
        const q = [s]; seen[s] = 1; let edge = false
        for (let k = 0; k < q.length; k++) for (const n of near(q[k])) { if (!d[n * 4 + 3]) edge = true; else if (!seen[n] && pale(n)) { seen[n] = 1; q.push(n) } }
        const [x, y] = [(s % W) + bx, Math.floor(s / W) + by]
        if (edge || (q.length > 160 && (j.gaps ?? [[0, 0, 1e4, 1e4]]).some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1))) for (const i of q) d[i * 4 + 3] = 0
      }
    }
    if (j.flood) {
      const [kind, left, top, floor] = j.flood
      const q = []
      const hit = (i) => d[i * 4 + 3] && (i % W) + bx >= left && Math.floor(i / W) + by >= top && Math.floor(i / W) + by < floor && IS[kind](...at(i))
      for (let i = 0; i < N; i++) if (hit(i) && near(i).some((n) => !d[n * 4 + 3])) q.push(i)
      for (const i of q) d[i * 4 + 3] = 0
      for (let k = 0; k < q.length; k++) for (const n of near(q[k])) if (hit(n)) { d[n * 4 + 3] = 0; q.push(n) }
    }
    for (let k = 0; k < (j.trim ?? 0); k++) {
      const drop = []
      for (let i = 0; i < N; i++) if (d[i * 4 + 3] && luma(...at(i)) > 78 && near(i).some((n) => !d[n * 4 + 3])) drop.push(i)
      for (const i of drop) d[i * 4 + 3] = 0
    }
    // เศษลอยเล็ก ๆ ทิ้ง
    const seen = new Uint8Array(N)
    for (let s = 0; s < N; s++) if (!seen[s] && d[s * 4 + 3]) { const q = [s]; seen[s] = 1; for (let k = 0; k < q.length; k++) for (const n of near(q[k])) if (!seen[n] && d[n * 4 + 3]) { seen[n] = 1; q.push(n) } if (q.length < 30) for (const i of q) d[i * 4 + 3] = 0 }
    if (j.tint) for (let i = 0; i < N; i++) if (d[i * 4 + 3]) { const t = TINT[j.tint](...at(i), (i % W) + bx, Math.floor(i / W) + by, (i % W) / W); if (t) for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.min(255, t[k]) }
    g.putImageData(im, 0, 0)
    if (j.mirror === undefined) return [j.name, c.toDataURL('image/png'), W, HH]
    const half = W - (j.mirror - bx), m = mk(half * 2, HH), q = m.getContext('2d')
    q.drawImage(c, j.mirror - bx, 0, half, HH, half, 0, half, HH)
    q.scale(-1, 1); q.drawImage(c, j.mirror - bx, 0, half, HH, -half, 0, half, HH)
    return [j.name, m.toDataURL('image/png'), half * 2, HH]
  })
}, { jobs, images })
const dir = new URL('../art-made/props/', import.meta.url)
mkdirSync(dir, { recursive: true })
for (const [name, url] of out) writeFileSync(new URL(`${name}.png`, dir), Buffer.from(url.split(',')[1], 'base64'))
console.log(out.map(([n, , w, h]) => `${n} ${w}x${h}`).join(' · '))
// ต้นไม้ชั่วคราวจากเมเปิล v4 (trees-kun 4 ฤดู): แผ่น 2×2 แบบเดียวกับไฟล์ต้นไม้ v3 ต่างกันที่ด้านและเฉดเขียว
const TREES = { 'trees-mango': [false, [1, 1, 1]], 'trees-nipa': [true, [0.84, 0.96, 0.8]], 'trees-coconut': [true, [0.95, 1, 0.9]], 'trees-bamboo': [false, [0.7, 0.88, 0.78]] }
const trees = Object.entries(TREES).filter(([k]) => !only || only.includes(k))
if (trees.length) {
  const seasons = ['spring', 'summer', 'autumn', 'winter'].map((s) => dataUrl(need(`props/trees-kun-${s}.png`)))
  const made = await page.evaluate(async ({ trees, seasons }) => {
    const [CW, CH, X, Y, W, H] = [380, 350, 384, 50, 904, 840] // ช่องละ 380×350 · ตัวต้นในภาพต้นฉบับ (ไม่รวมคนยืนเทียบ)
    const imgs = await Promise.all(seasons.map(async (u) => { const i = new Image(); i.src = u; await i.decode(); return i }))
    return trees.map(([name, [flip, tone]]) => {
      const c = Object.assign(document.createElement('canvas'), { width: CW * 2 + 160, height: CH * 2 }), g = c.getContext('2d', { willReadFrequently: true })
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height)
      imgs.forEach((im, i) => {
        const [x, y] = [160 + (i % 2) * CW, Math.floor(i / 2) * CH]
        g.save(); g.translate(x + CW / 2, y + 12); if (flip) g.scale(-1, 1)
        g.drawImage(im, X, Y, W, H, -W * 0.2, 0, W * 0.4, H * 0.4); g.restore()
        if (i > 1) return
        const d = g.getImageData(x, y, CW, CH)
        for (let k = 0; k < d.data.length; k += 4) { const [r, q, b] = d.data.subarray(k, k + 3); if (q > r * 0.88 && q > b + 24) for (let n = 0; n < 3; n++) d.data[k + n] *= tone[n] }
        g.putImageData(d, x, y)
      })
      return [name, c.toDataURL('image/png')]
    })
  }, { trees, seasons })
  for (const [name, url] of made) writeFileSync(new URL(`${name}.png`, dir), Buffer.from(url.split(',')[1], 'base64'))
  console.log(trees.map(([k]) => k).join(' · '))
}
if (sheet) {
  await page.setContent(`<body style="margin:0;background:#c84fc8;display:flex;flex-wrap:wrap;gap:8px;font:14px sans-serif">${out.map(([n, u, w, h]) => `<div><img src="${u}" style="image-rendering:pixelated;height:${Math.min(420, h * 3)}px"><br>${n}</div>`).join('')}`)
  await page.screenshot({ path: sheet, fullPage: true })
}
await browser.close()
