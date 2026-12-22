// แต่งตัวชาวบ้านใหม่แบบเมืองฮันนี่ฮิลล์: ทาสีผม ตา และเสื้อผ้าทับภาพ 2d-v3 เดิม → src/farm2d/art-made/villagers/<id>-{sprite,portrait}.png
// ใช้: node src/farm2d/tools/make-villagers.mjs [แผ่นเทียบก่อนหลัง.png] [only=ploy,ing] แล้วรัน villagers.mjs ต่อ
// ทุกทิศและทุกอารมณ์ผ่านกติกาสีชุดเดียวกัน จึงเป็นคนเดิมเสมอ · ไม่แตะผิว ใบหน้า ขนาด หรือการจัดวาง
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dataUrl, need } from './art-source.mjs'

/** ไล่สีตามความสว่างเดิม (0–255): เส้นขอบและแสงเงาอยู่ที่เดิม */
const HAIR = {
  copper: [[0, 24, 8, 8], [38, 92, 26, 14], [70, 158, 56, 24], [105, 206, 92, 40], [160, 246, 154, 82], [230, 255, 214, 150]],
  platinum: [[0, 34, 18, 12], [16, 66, 38, 20], [28, 146, 88, 38], [44, 218, 160, 76], [72, 246, 206, 112], [120, 255, 234, 160], [230, 255, 250, 220]],
  raven: [[0, 8, 6, 14], [40, 30, 28, 48], [75, 52, 52, 82], [110, 84, 92, 132], [160, 134, 152, 196], [230, 206, 220, 244]],
  ginger: [[0, 34, 10, 6], [36, 138, 50, 14], [66, 212, 98, 26], [100, 240, 136, 44], [150, 252, 184, 86], [230, 255, 232, 160]],
  honey: [[0, 30, 14, 8], [22, 62, 30, 12], [38, 150, 88, 24], [60, 212, 144, 44], [95, 242, 186, 78], [160, 250, 214, 122], [230, 255, 242, 190]],
  sand: [[0, 30, 16, 10], [34, 112, 60, 28], [60, 176, 106, 50], [95, 216, 148, 80], [160, 244, 200, 130], [230, 255, 236, 200]],
}
const CLOTH = {
  sage: [[0, 16, 24, 18], [90, 44, 70, 48], [140, 74, 106, 70], [190, 112, 146, 94], [225, 150, 180, 120], [255, 206, 224, 168]],
  rose: [[0, 40, 12, 24], [70, 134, 56, 78], [120, 196, 100, 120], [165, 232, 146, 158], [215, 250, 200, 204], [255, 255, 236, 234]],
  denim: [[0, 10, 14, 30], [35, 34, 50, 84], [60, 56, 82, 128], [90, 84, 116, 166], [130, 124, 156, 200], [220, 200, 218, 240]],
  brown: [[0, 22, 10, 8], [60, 78, 44, 28], [110, 128, 76, 44], [170, 172, 112, 66], [225, 206, 150, 96], [255, 236, 196, 146]],
  red: [[0, 34, 6, 10], [50, 116, 20, 26], [85, 176, 36, 38], [125, 208, 62, 54], [180, 232, 108, 90], [240, 250, 176, 150]],
  leaf: [[0, 12, 24, 10], [70, 42, 78, 34], [130, 78, 126, 52], [180, 122, 168, 74], [225, 172, 206, 112], [255, 216, 236, 166]],
  mustard: [[0, 40, 20, 4], [80, 148, 92, 18], [130, 206, 146, 40], [180, 236, 184, 74], [255, 252, 226, 150]],
}
const EYE = { green: [70, 156, 84], blue: [66, 134, 214], steel: [104, 138, 176], amber: [214, 142, 40], teal: [40, 156, 150], sky: [80, 160, 226] }
/** กรอบม่านตาในภาพต้นฉบับ [x0, x1, y0, y1] ทุกท่าและทุกอารมณ์ที่ลืมตา */
const IRIS = {
  ploy: { sprite: [[116, 137, 330, 354], [170, 190, 330, 354], [648, 660, 313, 350], [1432, 1443, 313, 348]], portrait: [[191, 216, 444, 482], [250, 274, 438, 476], [848, 873, 444, 481], [902, 924, 438, 476], [1165, 1205, 466, 489], [1230, 1249, 459, 483], [1497, 1527, 485, 511], [1556, 1579, 486, 511]] },
  ing: { sprite: [[120, 137, 326, 354], [170, 187, 326, 354], [649, 660, 326, 352], [1453, 1463, 326, 352]], portrait: [[180, 207, 422, 460], [236, 259, 421, 458], [846, 872, 422, 460], [898, 918, 415, 452], [1173, 1201, 434, 465], [1230, 1250, 432, 458], [1495, 1521, 460, 483], [1549, 1568, 460, 481]] },
  rin: { sprite: [[116, 135, 250, 280], [163, 181, 250, 280], [636, 647, 243, 275], [1473, 1484, 243, 275]], portrait: [[178, 205, 406, 445], [234, 256, 405, 443], [837, 862, 405, 445], [895, 914, 400, 438], [1163, 1197, 422, 448], [1226, 1249, 418, 441], [1488, 1523, 441, 466], [1549, 1575, 440, 466]] },
  june: { sprite: [[139, 155, 270, 302], [184, 200, 270, 302], [656, 668, 275, 297], [1461, 1471, 275, 297]], portrait: [[196, 223, 408, 447], [249, 269, 408, 444], [839, 864, 405, 444], [895, 916, 405, 444], [1165, 1191, 429, 454], [1217, 1238, 427, 450], [1485, 1510, 446, 468], [1534, 1558, 446, 470]] },
  bua: { sprite: [[141, 159, 322, 344], [185, 203, 322, 344], [645, 657, 315, 341], [1452, 1462, 315, 341]], portrait: [[200, 225, 405, 441], [254, 273, 404, 437], [843, 868, 405, 441], [895, 914, 400, 438], [1156, 1182, 426, 453], [1212, 1228, 422, 446], [1476, 1501, 442, 469], [1528, 1543, 443, 470]] },
  maprang: { sprite: [[127, 145, 304, 330], [177, 194, 304, 330], [646, 658, 299, 328], [1416, 1427, 299, 328]], portrait: [[226, 251, 419, 450], [279, 299, 414, 447], [862, 886, 417, 450], [916, 936, 411, 447], [1191, 1216, 435, 459], [1241, 1259, 431, 453], [1506, 1530, 448, 471], [1556, 1577, 447, 471]] },
}
/** จุดที่สีชนกันจนกติกาแยกไม่ได้ ชี้มือ: [ชนิด, x,y, x,y, …] (สองจุด = กรอบ) · skin/keep = คงเดิม · hair · 0,1,… = เสื้อผ้าลำดับนั้น */
const FIX = {
  ploy: { sprite: [['skin', 135, 476, 146, 462, 168, 462, 171, 480, 171, 498, 136, 500], ['skin', 141, 384, 162, 384, 162, 396, 152, 405, 141, 396], ['skin', 664, 458, 670, 446, 685, 448, 685, 480, 672, 487, 664, 482], ['skin', 1403, 448, 1417, 446, 1425, 460, 1425, 482, 1416, 487, 1403, 480], ['keep', 634, 425, 655, 412, 670, 418, 649, 430, 649, 456, 634, 456], ['keep', 1418, 418, 1434, 411, 1452, 422, 1452, 456, 1437, 456, 1437, 430]], portrait: [['keep', 215, 612, 217, 604, 226, 598, 282, 589, 290, 592, 228, 613, 222, 616], ['keep', 545, 612, 547, 604, 556, 598, 612, 589, 620, 592, 558, 613, 552, 616], ['keep', 872, 612, 874, 604, 883, 598, 939, 589, 947, 592, 885, 613, 879, 616], ['keep', 1195, 612, 1197, 604, 1206, 598, 1262, 589, 1270, 592, 1208, 613, 1202, 616], ['keep', 1520, 612, 1522, 604, 1531, 598, 1587, 589, 1595, 592, 1533, 613, 1527, 616], ['hole', 50, 300, 128, 470], ['hole', 380, 300, 458, 470], ['hole', 707, 300, 785, 470], ['hole', 1030, 300, 1108, 470], ['hole', 1355, 300, 1433, 470], ['hole', 278, 420, 318, 535], ['hole', 608, 420, 648, 535], ['hole', 935, 420, 975, 535], ['hole', 1258, 420, 1298, 535], ['hole', 1583, 420, 1623, 535], ['skin', 1500, 535, 1562, 556], ['keep', 166, 540, 182, 528, 216, 528, 226, 542, 236, 562, 240, 590, 214, 600, 208, 628, 203, 628, 196, 596, 182, 568], ['skin', 200, 663, 206, 650, 222, 646, 246, 652, 254, 663], ['keep', 496, 540, 512, 528, 546, 528, 556, 542, 566, 562, 570, 590, 544, 600, 538, 628, 533, 628, 526, 596, 512, 568], ['skin', 530, 663, 536, 650, 552, 646, 576, 652, 584, 663], ['keep', 823, 540, 839, 528, 873, 528, 883, 542, 893, 562, 897, 590, 871, 600, 865, 628, 860, 628, 853, 596, 839, 568], ['skin', 857, 663, 863, 650, 879, 646, 903, 652, 911, 663], ['keep', 1146, 540, 1162, 528, 1196, 528, 1206, 542, 1216, 562, 1220, 590, 1194, 600, 1188, 628, 1183, 628, 1176, 596, 1162, 568], ['skin', 1180, 663, 1186, 650, 1202, 646, 1226, 652, 1234, 663], ['keep', 1471, 540, 1487, 528, 1521, 528, 1531, 542, 1541, 562, 1545, 590, 1519, 600, 1513, 628, 1508, 628, 1501, 596, 1487, 568], ['skin', 1505, 663, 1511, 650, 1527, 646, 1551, 652, 1559, 663]] },
  ing: { sprite: [['skin', 84, 338, 101, 367], ['skin', 196, 338, 212, 367], ['skin', 141, 391, 168, 391, 168, 402, 155, 414, 146, 402], [0, 66, 405, 107, 461], [0, 202, 405, 246, 461], [0, 566, 405, 614, 461], [0, 978, 405, 1012, 461], [0, 1098, 405, 1136, 461], [0, 1480, 405, 1526, 461], [0, 545, 588, 573, 652], [0, 984, 624, 1003, 652], [0, 1434, 622, 1475, 652], ['skin', 592, 338, 618, 368], ['skin', 1492, 338, 1520, 368]], portrait: [['skin', 1474, 505, 1520, 540]] },
  bua: { sprite: [['skin', 155, 372, 183, 372, 183, 385, 170, 392, 155, 385], ['hair', 562, 368, 592, 390], ['hair', 1508, 368, 1538, 390], ['hole', 970, 355, 1000, 400], ['hole', 1110, 355, 1140, 400], ['keep', 130, 421, 148, 441], ['keep', 196, 421, 214, 441], ['keep', 628, 422, 646, 441], ['keep', 1456, 422, 1475, 441]], portrait: [['hole', 1545, 430, 1595, 512], ['keep', 193, 588, 217, 612], ['keep', 273, 590, 298, 614], ['keep', 513, 588, 537, 612], ['keep', 593, 590, 618, 614], ['keep', 833, 588, 857, 612], ['keep', 913, 590, 938, 614], ['keep', 1143, 591, 1167, 615], ['keep', 1223, 593, 1248, 617], ['keep', 1456, 593, 1480, 617], ['keep', 1536, 595, 1561, 619], ['skin', 177, 480, 226, 480, 226, 530, 205, 520, 177, 508], ['skin', 497, 480, 546, 480, 546, 530, 525, 520, 497, 508], ['skin', 817, 480, 866, 480, 866, 530, 845, 520, 817, 508], ['skin', 1127, 483, 1176, 483, 1176, 533, 1155, 523, 1127, 511], ['skin', 1440, 485, 1489, 485, 1489, 535, 1468, 525, 1440, 513]] },
  june: { sprite: [['hole', 40, 300, 115, 375], ['hole', 236, 300, 272, 348], ['hole', 500, 340, 570, 375], ['hole', 940, 300, 1010, 365], ['hole', 1110, 300, 1165, 365], ['hole', 1560, 340, 1620, 375]], portrait: [] },
  maprang: { sprite: [], portrait: [['leaf', 133, 379, 182, 416], ['leaf', 456, 379, 506, 416], ['leaf', 774, 379, 824, 416]] },
  rin: { sprite: [['hair', 1040, 190, 1092, 208], ['skin', 138, 315, 162, 315, 162, 332, 150, 343, 138, 332], ['skin', 82, 260, 101, 292], ['skin', 192, 260, 208, 292], ['skin', 592, 288, 627, 318], ['skin', 1478, 288, 1512, 318]], portrait: [['hair', 140, 325, 185, 352], ['hair', 1252, 425, 1264, 492]] },
}
/** ขอบล่างของปีกหมวกฟางเดซี่ [x,y, x,y, …] ทุกอย่างเหนือเส้นคือหมวก (ใช้ทรงนี้ทำหมวกให้คนอื่น) */
const shift = (line, dx, dy) => line.map((v, i) => v + (i % 2 ? dy : dx))
const BUST = [52, 460, 62, 452, 72, 437, 81, 421, 102, 403, 127, 387, 163, 367, 199, 350, 224, 337, 245, 331, 274, 335, 302, 344, 327, 360, 334, 373, 338, 388, 342, 402]
const BRIM = {
  sprite: [[52, 332, 58, 322, 65, 300, 75, 288, 90, 280, 106, 275, 122, 272, 140, 268, 155, 264, 165, 259, 175, 259, 185, 264, 200, 267, 220, 270, 240, 275, 258, 281, 272, 290, 282, 303, 288, 322, 293, 332], [485, 376, 493, 372, 503, 357, 512, 345, 526, 334, 540, 323, 562, 309, 593, 294, 624, 277, 656, 261, 687, 255, 701, 256, 707, 262], [940, 315, 953, 331, 977, 348, 996, 357, 1024, 365, 1092, 365, 1124, 357, 1146, 346, 1167, 327, 1178, 312], [1404, 259, 1409, 255, 1440, 256, 1459, 262, 1493, 281, 1524, 298, 1556, 317, 1581, 337, 1602, 356, 1608, 372, 1616, 376]],
  portrait: [BUST, shift(BUST, 320, 0), shift(BUST, 638, 1), shift(BUST, 953, 1), [1326, 462, 1335, 455, 1344, 441, 1355, 424, 1376, 407, 1412, 384, 1448, 366, 1484, 350, 1519, 340, 1555, 339, 1584, 349, 1605, 359, 1615, 370]],
}
/** neck = [sprite, portrait] เส้นคอ (สัดส่วนความสูงของตัว) ผมหาเหนือเส้นนี้ เสื้อผ้าหาใต้เส้น */
/** ลิลลี่: กากบาทแดงบนหมวกและกระเป๋า → หัวใจชมพู [x0, y0, x1, y1, เลื่อนหัวใจ x, y] ของกากบาทแต่ละอัน */
const CROSS = {
  ing: {
    sprite: [[135, 213, 171, 244], [609, 212, 638, 243, -7, 3], [1477, 212, 1505, 243, 7, 3], [88, 533, 111, 557, 4, 1], [557, 538, 579, 562], [1529, 538, 1552, 561]],
    portrait: [[176, 292, 215, 327], [503, 292, 542, 327], [833, 292, 872, 327], [1162, 292, 1202, 327], [1493, 292, 1533, 327]],
  },
}
const CAST = {
  ploy: { name: 'เอมมี่', hair: 'copper', eye: 'green', neck: [0.4, 0.72], wear: [['cream', 'sage'], ['wine', null, 'tartan']] },
  ing: { name: 'ลิลี่', hair: 'platinum', eye: 'blue', neck: [0.385, 0.68], wear: [['blue', 'rose', 'gingham'], ['sun', 'rose', 'gingham']] },
  rin: { name: 'หมอแคลร์', hair: 'raven', eye: 'steel', neck: [0.31, 0.66], wear: [['teal', 'red'], ['navy', 'denim'], ['shoe', 'brown']] },
  june: { name: 'โรซี่', hair: 'ginger', eye: 'amber', neck: [0.34, 0.72], wear: [['pink', 'red', 'plaid'], ['gold', 'red', 'plaid'], ['navy', 'denim']], hat: 'brown' },
  bua: { name: 'เดซี่', hair: 'honey', eye: 'sky', neck: [0.5, 0.95], wear: [['yellow', 'leaf'], ['green', 'brown']] },
  maprang: { name: 'โคลอี้', hair: 'sand', eye: 'teal', neck: [0.47, 0.98], wear: [['white', null, 'check'], ['orange', 'mustard'], ['olive', 'denim']] },
}
const args = process.argv.slice(2)
const only = args.find((a) => a.startsWith('only='))?.slice(5).split(',')
const sheet = args.find((a) => a.endsWith('.png'))
const ids = Object.keys(CAST).filter((k) => !only || only.includes(k))
const src = (id, k) => dataUrl(need(`2d-v3/villagers/${id}-${k}.png`))
const jobs = ids.map((id) => ({ id, ...CAST[id], iris: IRIS[id], fix: FIX[id] ?? { sprite: [], portrait: [] }, sprite: src(id, 'sprite'), portrait: src(id, 'portrait') }))
const hats = { sprite: src('bua', 'sprite'), portrait: src('bua', 'portrait') }
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1700, height: 900 } })
const out = await page.evaluate(async ({ jobs, hats, BRIM, HAIR, CLOTH, EYE, CROSS }) => {
  const read = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return { c, g, W: c.width, H: c.height, im: g.getImageData(0, 0, c.width, c.height) } }
  const luma = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b
  const ramp = (stops, l) => { let k = 1; while (k < stops.length - 1 && stops[k][0] < l) k++; const [a, b] = [stops[k - 1], stops[k]]; const t = Math.max(0, Math.min(1, (l - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * t) }
  const parts = (W, H, hit) => { const id = new Int32Array(W * H).fill(-1); const list = []; for (let s = 0; s < W * H; s++) if (id[s] < 0 && hit(s)) { const q = [s]; id[s] = list.length; for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && id[j] < 0 && hit(j)) { id[j] = list.length; q.push(j) } } list.push(q) } return { id, list } }
  const box = (q, W) => { let [x0, y0, x1, y1] = [1e9, 1e9, 0, 0]; for (const i of q) { const [x, y] = [i % W, Math.floor(i / W)]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } return [x0, y0, x1, y1] }
  /** แบ่งรูปตามช่องว่างแนวตั้ง: [x0, x1, บน, ล่าง] */
  const figures = ({ W, H, im: { data: p } }) => {
    const ink = (i) => luma(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) < 190
    const runs = []
    for (let x = 0; x < W; x++) { let n = 0; for (let y = 0; y < H; y++) if (ink(y * W + x)) n++; if (n > 2) { const r = runs.at(-1); if (r && x - r[1] < 7) r[1] = x; else runs.push([x, x]) } }
    return runs.filter((r) => r[1] - r[0] > 60).map(([x0, x1]) => { let [t, b] = [H, 0]; for (let y = 0; y < H; y++) { let n = 0; for (let x = x0; x <= x1; x++) if (ink(y * W + x)) n++; if (n > 3) { t = Math.min(t, y); b = y } } return [x0, x1, t, b] })
  }
  const skinny = (r, g, b) => r > 186 && g / r > 0.6 && g / r < 0.775 && b / r > 0.4 && b / r < 0.7
  const IS = {
    cream: (r, g, b) => luma(r, g, b) > 70 && r > g && b / r < 0.71 && g / r > 0.42,
    wine: (r, g, b) => r > g + 24 && b > g + 8 && b < r,
    blue: (r, g, b) => b > r + 5 && b > 60,
    sun: (r, g, b) => luma(r, g, b) > 100 && luma(r, g, b) < 246 && g / r > 0.82 && b / r < 1.06 && !(r > g + 14 && b / r > 0.78),
    teal: (r, g, b) => g > r + 14 && b > r + 8,
    navy: (r, g, b) => b > r + 5 && b >= g,
    pink: (r, g, b) => r > g + 40 && r > 80 && (b > g * 1.05 || g / r < 0.6),
    gold: (r, g, b) => r > 150 && g > 90 && g / r > 0.5 && b / r < 0.86,
    yellow: (r, g, b) => r > 130 && g / r > 0.42 && b / r < 0.4,
    green: (r, g, b) => g > r + 6 && g > b + 20,
    white: (r, g, b) => luma(r, g, b) > 110 && Math.max(r, g, b) - Math.min(r, g, b) < 84 && b / r > 0.6 && g / r > 0.7,
    orange: (r, g, b) => r > 150 && g / r > 0.36 && g / r < 0.62 && b / r < 0.42,
    olive: (r, g, b) => r - g < 62 && g > b + 14 && g / r > 0.7,
    shoe: (r, g, b) => luma(r, g, b) > 60 && Math.max(r, g, b) - Math.min(r, g, b) < 46,
  }
  /** ลายผ้า: คืนตัวคูณสี ตามตำแหน่งบนตัว */
  const PRINT = {
    tartan: (c, x, y, u) => { const [h, v] = [Math.floor(y / u) % 5, Math.floor(x / u) % 5]; let o = c; if (h === 0 || v === 0) o = o.map((k) => k * 0.58); if (h === 2) o = [o[0] * 0.5 + 118, o[1] * 0.5 + 92, o[2] * 0.5 + 50]; return o },
    gingham: (c, x, y, u) => { const n = (Math.floor(y / (u * 1.4)) % 2) + (Math.floor(x / (u * 1.4)) % 2); return n === 0 ? c.map((k) => k * 0.45 + 140) : n === 2 ? c.map((k, i) => k * [0.92, 0.72, 0.78][i]) : c },
    plaid: (c, x, y, u) => { const [h, v] = [Math.floor(y / u) % 4, Math.floor(x / u) % 4]; const n = (h < 2 ? 1 : 0) + (v < 2 ? 1 : 0); return n === 2 ? c.map((k) => k * 0.42) : n === 1 ? c.map((k) => k * 0.76) : c },
    check: (c, x, y, u) => { const n = (Math.floor(y / (u * 1.2)) % 3 === 0 ? 1 : 0) + (Math.floor(x / (u * 1.2)) % 3 === 0 ? 1 : 0); return n ? [c[0] * (n > 1 ? 0.34 : 0.6), c[1] * (n > 1 ? 0.6 : 0.8), c[2] * (n > 1 ? 0.4 : 0.62)] : c },
  }
  const hatOf = {}
  const strawy = (r, g, b) => (r > 108 && b < 20 && g / r > 0.32) || (r > 222 && g / r > 0.7 && r - b > 7 && !(g / r < 0.78 && b / r > 0.26)) || (r > 185 && g / r > 0.12 && g / r < 0.52 && b < 48) || (r > 120 && g / r < 0.3 && b < 24)
  /** หมวกของเดซี่แยกเป็นชิ้น: { cv, face } ต่อท่า ใช้เป็นทรงหมวกให้คนอื่น */
  const cutHats = async (kind) => {
    const s = await read(hats[kind]); const { W, H, im: { data: p } } = s
    return figures(s).map(([x0, x1, t, b], n) => {
      const inFig = (i) => i % W >= x0 && i % W <= x1
      const straw = parts(W, H, (i) => inFig(i) && Math.floor(i / W) < t + (b - t) * (kind === 'sprite' ? 0.34 : 0.56) && strawy(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]))
      const m = new Uint8Array(W * H)
      const big = straw.list.filter((q) => q.length > 300 && box(q, W)[1] < t + (b - t) * 0.26)
      for (const q of big) for (const i of q) m[i] = 1
      return { m, n, t, x0, x1, b }
    }).map((f) => {
      // ปิดรู แล้วขยายไปกินเส้นขอบเข้ม
      const { m } = f
      const paper = parts(W, H, (i) => Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) > 236)
      const rim = (i) => { for (let a = 1; a < 9; a++) for (const q of [-a, a, -a * W, a * W]) if (paper.id[i + q] === paper.id[0]) return true; return false }
      for (let k = 0; k < 9; k++) { const add = []; for (let y = f.t - 3; y < f.b; y++) for (let x = f.x0 - 3; x <= f.x1 + 3; x++) { const i = y * W + x; if (m[i]) continue; const n = m[i - 1] + m[i + 1] + m[i - W] + m[i + W]; const l = luma(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]); if (n >= 3 || (n && ((l < 52 && k < 3) || (l < 120 && k < 8 && rim(i))))) add.push(i) } for (const i of add) m[i] = 1 }
      const [ax, ay, bx, by] = [f.x0 - 8, f.t - 8, f.x1 + 8, Math.round(f.t + (f.b - f.t) * 0.6)]
      const out = new Uint8Array(W * H), q = [ay * W + ax]
      out[q[0]] = 1
      for (let k = 0; k < q.length; k++) for (const j of [q[k] - 1, q[k] + 1, q[k] - W, q[k] + W]) { const [x, y] = [j % W, Math.floor(j / W)]; if (x >= ax && x <= bx && y >= ay && y <= by && !out[j] && !m[j]) { out[j] = 1; q.push(j) } }
      for (const q of parts(W, H, (i) => { const [x, y] = [i % W, Math.floor(i / W)]; return x >= ax && x <= bx && y >= ay && y <= by && !out[i] && !m[i] }).list) if (q.length < 260) for (const i of q) m[i] = 1
      const top = new Uint8Array(W * H), line = BRIM[kind][f.n]
      const blank = parts(W, H, (i) => Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) > 178)
      for (let q = 0; q < line.length - 2; q += 2) for (let x = line[q]; x <= line[q + 2]; x++) { const to = line[q + 1] + ((line[q + 3] - line[q + 1]) * (x - line[q])) / (line[q + 2] - line[q]) + 2; for (let y = f.t - 3; y <= to; y++) top[y * W + x] = blank.id[y * W + x] === blank.id[0] ? 2 : 1 }
      const band = new Uint8Array(W * H)
      for (const q of parts(W, H, (i) => top[i] === 1 && p[i * 4] > 90 && p[i * 4 + 1] / p[i * 4] < (p[i * 4] > 185 ? 0.5 : 0.36)).list) if (q.length > 240) for (const i of q) for (const a of [0, 1, -1, W, -W, 2, -2]) if (p[(i + a) * 4 + 1] / p[(i + a) * 4] < 0.6) band[i + a] = 1
      return { ...f, W, p, top, band }
    })
  }
  const faceOf = (p, W, H, [x0, x1, t, b], neck) => parts(W, H, (i) => { const [x, y] = [i % W, Math.floor(i / W)]; return x >= x0 && x <= x1 && y >= t && y < t + (b - t) * neck && skinny(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) }).list.sort((a, b) => b.length - a.length)[0]
  const log = []
  const paint = async (j, kind) => {
    const s = await read(j[kind]); const { W, H, im } = s; const p = im.data; const o = new Uint8ClampedArray(p)
    const figs = figures(s), k = kind === 'sprite' ? 0 : 1, unit = k ? 9 : 8
    const at = (i) => [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]]
    // ผิว = พื้นที่ในเส้นขอบเข้มที่มีสีผิวเป็นส่วนใหญ่ (หน้า หู คอ มือ) รวมเงาและแก้มแดง
    const flesh = new Uint8Array(W * H)
    const zone = (i) => { if (j.id !== 'ploy') return true; const f = figs.findIndex((f) => i % W >= f[0] && i % W <= f[1]); if (f < 0) return false; const [u, v] = [(i % W - figs[f][0]) / (figs[f][1] - figs[f][0]), (Math.floor(i / W) - figs[f][2]) / (figs[f][3] - figs[f][2])]; return v < (k ? 0.68 : f === 2 ? 0.3 : 0.335) || (k ? (v < 0.77 && u > 0.45 && u < 0.7) : v > 0.68) }
    const cells = parts(W, H, (i) => { const [r, g, b] = at(i); return luma(r, g, b) > 100 && r > b + 22 && g / r < 0.87 && zone(i) })
    for (const q of cells.list) { let n = 0; for (const i of q) { const [r, g, b] = at(i); if (r > 150 && g / r > 0.5 && g / r < (j.id === 'ploy' ? 0.775 : 0.79) && b / r > 0.39 && b / r < (j.id === 'maprang' ? 0.62 : 0.76)) n++ } if (q.length > (j.id === 'ing' && Math.floor(q[0] / W) < H * (k ? 0.55 : 0.43) ? 700 : j.id === 'bua' && !k && Math.floor(q[0] / W) < H * 0.47 ? 220 : 90) && n > q.length * 0.42) for (const i of q) flesh[i] = 1 }
    // ปาก ฟัน จมูก: ก้อนที่ถูกผิวล้อมไว้ในครึ่งล่างของหน้า
    for (const f of figs) { const big = parts(W, H, (i) => flesh[i] === 1 && i % W >= f[0] && i % W <= f[1] && Math.floor(i / W) < f[2] + (f[3] - f[2]) * (j.neck[k] + 0.04)).list.sort((a, b) => b.length - a.length)[0]; if (!big) continue; const fb = box(big, W); for (const q of parts(W, H, (i) => !flesh[i] && i % W > fb[0] && i % W < fb[2] && Math.floor(i / W) > fb[1] && Math.floor(i / W) < fb[3]).list) { const [a, c, d, e] = box(q, W); if (a > fb[0] + 2 && d < fb[2] - 2 && e < fb[3] - 2 && c > fb[1] + (fb[3] - fb[1]) * 0.48) for (const i of q) flesh[i] = 1 } }
    for (const [a, b, c, d] of j.iris[kind]) for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (luma(...at(y * W + x)) < 125) flesh[y * W + x] = 0
    const force = new Map()
    for (const [what, ...n] of j.fix[kind]) {
      if (what === 'hole') continue
      const pts = n.length === 4 ? [[n[0], n[1]], [n[2], n[1]], [n[2], n[3]], [n[0], n[3]]] : n.flatMap((v, q) => (q % 2 ? [] : [[v, n[q + 1]]]))
      const [xs, ys] = [pts.map((q) => q[0]), pts.map((q) => q[1])]
      for (let y = Math.min(...ys); y <= Math.max(...ys); y++) for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
        let inn = n.length === 4
        if (!inn) for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) if (pts[a][1] > y !== pts[b][1] > y && x < ((pts[b][0] - pts[a][0]) * (y - pts[a][1])) / (pts[b][1] - pts[a][1]) + pts[a][0]) inn = !inn
        const [r, g, b] = at(y * W + x)
        if (what === 'leaf') { if (g / r > 0.66 && b / r < 0.45 && luma(r, g, b) > 60) force.set(y * W + x, 'leaf'); continue }
        if (inn && (what !== 'skin' || (luma(r, g, b) > 84 && r > b + 22))) force.set(y * W + x, what)
      }
    }
    if (j.id === 'bua') { hatOf[kind] ??= await cutHats(kind); for (const h of hatOf[kind]) h.m.forEach((v, i) => { if (v) force.set(i, 'keep') }) }
    const isSkin = (i) => flesh[i] === 1
    const paper = parts(W, H, (i) => Math.min(...at(i)) > 236)
    const outside = (i) => paper.id[i] === paper.id[0] && paper.id[i] >= 0
    for (const f of figs) {
      const [x0, x1, t, b] = f, tall = b - t, neck = t + tall * j.neck[k]
      const inside = (i) => i % W >= x0 - 2 && i % W <= x1 + 2 && i / W >= t - 2 && i / W <= b + 2
      const mark = new Set()
      for (const [a, d, c, e] of j.iris[kind]) if (a >= x0 && d <= x1) for (let y = c - 2; y <= e + 2; y++) for (let x = a - 2; x <= d + 2; x++) { const i = y * W + x, [r, g, bl] = at(i); if (r > 40 && r > bl + 12 && bl < g + 6 && luma(r, g, bl) < 172 && !isSkin(i) && !skinny(r, g, bl)) mark.add(i) }
      for (const i of mark) { const l = luma(...at(i)) / 92; for (let n = 0; n < 3; n++) o[i * 4 + n] = Math.min(255, EYE[j.eye][n] * (0.24 + l * 0.86)) }
      for (let y = Math.max(0, t - 2); y <= b; y++) for (let x = Math.max(0, x0 - 2); x <= Math.min(W - 1, x1 + 2); x++) {
        const i = y * W + x
        if (mark.has(i)) continue
        const [r, g, bl] = at(i), l = luma(r, g, bl)
        const must = force.get(i)
        if (l < 14 || outside(i) || must === 'skin' || must === 'keep' || (isSkin(i) && must === undefined)) continue
        if (must === 'leaf') { ramp(CLOTH.leaf, l).forEach((v, n) => (o[i * 4 + n] = v)); continue }
        if (must === 'hair' || (must === undefined && y < neck && isHair(j, r, g, bl, l, (x - x0) / (x1 - x0), (y - t) / tall, k, figs.indexOf(f)))) { ramp(HAIR[j.hair], l).forEach((v, n) => (o[i * 4 + n] = v)); continue }
        for (const [cls, dye, print] of typeof must === 'number' ? [j.wear[must]] : j.wear) {
          if (typeof must === 'number' ? l < 60 : !IS[cls](r, g, bl) || !allowed(j.id, cls, (x - x0) / (x1 - x0), (y - t) / tall, k, r, g, bl, figs.indexOf(f))) continue
          let c = dye ? ramp(CLOTH[dye], cls === 'gold' ? l * 0.58 : l) : [r, g, bl]
          if (print) c = PRINT[print](c, x - x0, y - t, unit)
          c.forEach((v, n) => (o[i * 4 + n] = v))
          break
        }
      }
    }
    // ช่องว่างขาวที่ผมล้อมไว้ ตัวตัดพื้นหลังเข้าไม่ถึง: ถมเป็นเงาผม
    for (const [what, a, c, d, e] of j.fix[kind]) if (what === 'hole') for (let y = c; y <= e; y++) for (let x = a; x <= d; x++) { const i = y * W + x; if (Math.min(...at(i)) > 170 && Math.max(...at(i)) - Math.min(...at(i)) < 30 && !outside(i) && ![i - 1, i + 1, i - W, i + W].some(outside)) ramp(HAIR[j.hair], 44).forEach((v, n) => (o[i * 4 + n] = v)) }
    im.data.set(o)
    if (j.id === 'ploy') pages(im.data, p, W, H)
    if (j.hat) {
      hatOf[kind] ??= await cutHats(kind)
      const hp = hatOf[kind], bua = await read(hats[kind])
      figs.forEach((f, n) => {
        const h = hp[n], fa = faceOf(p, W, H, f, j.neck[k]), fb = faceOf(bua.im.data, bua.W, bua.H, [h.x0, h.x1, h.t, h.b], 0.5)
        const back = kind === 'sprite' && n === 2
        const [A, B] = [box(fa, W), box(fb, bua.W)]
        const edge = kind === 'portrait' || n === 1 ? 2 : n === 3 ? 0 : -1 // ด้านข้างยึดขอบหน้า หน้าตรงยึดกลาง · แนวตั้งยึดคาง
        const dx = back ? Math.round((f[0] + f[1]) / 2 - (h.x0 + h.x1) / 2) : edge < 0 ? Math.round((A[0] + A[2]) / 2 - (B[0] + B[2]) / 2) : A[edge] - B[edge]
        const dy = back ? (hatOf.dy ?? 0) : A[3] - B[3] - (kind === 'portrait' ? 14 : 8)
        if (kind === 'sprite' && n === 0) hatOf.dy = dy
        log.push([kind, n, dx, dy])
        const d = im.data
        // เหนือขอบปีก = ทับทุกอย่าง · ใต้ปีกอยู่หลังศีรษะ วาดเฉพาะที่ว่าง
        for (let x = h.x0 - 5; x <= h.x1 + 5; x++) {
          let top = -1
          for (let y = Math.max(0, h.t - 5); y < h.b; y++) if (h.top[y * W + x] === 1) { top = y; break }
          if (top >= 0) for (let y = 0; y < top + dy; y++) { const i = (y * W + x + dx) * 4; d[i] = d[i + 1] = d[i + 2] = 255 }
          for (let y = Math.max(0, h.t - 5); y < h.b; y++) {
            const i = y * W + x, to = ((y + dy) * W + x + dx) * 4
            if (h.top[i] === 2) { d[to] = d[to + 1] = d[to + 2] = 255; continue }
            if (!h.top[i] && (!h.m[i] || Math.min(d[to], d[to + 1], d[to + 2]) < 140 || d[to] - d[to + 2] > 46)) continue
            const [r, g, bl] = [h.p[i * 4], h.p[i * 4 + 1], h.p[i * 4 + 2]], l = luma(r, g, bl)
            const c = l < 40 ? [r, g, bl] : h.band[i] ? ramp(CLOTH.red, l) : ramp(CLOTH.brown, l * 0.82)
            c.forEach((v, q) => (d[to + q] = v))
          }
        }
      })
    }
    s.g.putImageData(im, 0, 0)
    log.push(`${j.id} ${kind}`)
    return s.c.toDataURL('image/png')
  }
  /** หน้ากระดาษของสมุดเอมมี่คงสีครีม: ก้อนที่ติดปกแดง */
  const pages = (d, p, W, H) => {
    const red = (i) => p[i * 4] > 90 && p[i * 4 + 1] < 66 && p[i * 4 + 2] < 66 && p[i * 4] - p[i * 4 + 1] > 56
    const hit = (i, step) => { for (let n = 2; n < 27; n++) if (red(i + step * n)) return true; return false }
    for (let y = Math.floor(H * 0.42); y < H * 0.75; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (p[i * 4] > 120 && p[i * 4 + 1] / p[i * 4] > 0.6 && hit(i, W) && hit(i, -W)) for (let c = 0; c < 3; c++) d[i * 4 + c] = p[i * 4 + c] }
  }
  const isHair = (j, r, g, b, l, u, v, k, n) => {
    if (j.id === 'ing' && v < (k ? 0.12 : 0.09)) return false
    if (j.id === 'ing') return (l < 150 || b / r < 0.5 || (l < 196 && b / r < 0.72 && g / r < 0.76)) && r > b - 6 && Math.max(r, g, b) - Math.min(r, g, b) > 8 && !(r > 150 && g / r < 0.3) && !(b / r > 0.8 && l > 130)
    if (j.id === 'june') return r > g + 18 && r > b + 18 && !(b < 90 && g / r > 0.62 && v > (k ? 0.42 : 0.2)) && !(b > g + 16 && v > (k ? 0.6 : 0.32))
    if (j.id === 'bua' && r > 185 && v > (k ? 0.55 : 0.36) && (b / r > 0.35 || g / r < 0.5)) return false
    if (j.id === 'bua' && b < 60 && r > 150 && g / r > 0.5 && (k ? v > 0.56 && u > 0.3 && u < 0.85 && (v < 0.7 || u < 0.78 || g / r > 0.72) : v > 0.33 && v < 0.43 && (n === 1 ? u > 0.5 : n === 3 ? u < 0.5 : u > 0.3 && u < 0.7))) return false
    if (j.id === 'bua') return v > (k ? 0.12 : 0.1) && r > b + 10 && g / r > (r > 110 ? 0.345 : 0.24) && g / r < 0.74 && l < 190 && (l < 50 || b / r > 0.25 || g / r < 0.54) && !(b / r > 0.6 && l > 100) && !(l > 70 && (k ? u > 0.38 && u < 0.68 && v > 0.55 : u > 0.36 && u < 0.64 && v > 0.32))
    if (j.id === 'maprang' && v > 0.33 && b / r > 0.62 && l > 118 && !k) return false
    if (j.id === 'maprang') { if (k ? u > 0.62 && v > 0.7 : v > 0.36 && (n === 3 ? u < 0.5 : n !== 2 && u > 0.52)) return false; if (l > 60 && (r < g * 1.25 || (g / r > 0.76 && b / r < 0.5))) return false; return r > b + 12 && r >= g && g / r > 0.28 && !(r > 200 && g / r < 0.6 && v > (k ? 0.66 : 0.33)) }
    if (j.id === 'ploy' && v > (k ? 0.68 : 0.335) && g / r > 0.66 && l > 100) return false
    if (j.id === 'ploy' && !k && v > 0.355 && u > (n === 1 ? 0.3 : 0.15) && u < (n === 3 ? 0.7 : 0.85) && l > 70) return false
    if (j.id === 'ploy') return r > b + 12 && g / r > 0.3 && !(g / r > 0.66 && b / r < 0.42 && l > 150 && v < 0.24) && !(b > g + 8 && l > 50)
    return r > b + 8 && r >= g && l < 205 && g / r > 0.3 && !(b / r > 0.72 && l > 120)
  }
  const allowed = (id, cls, u, v, k, r, g, b, n) => {
    if (id === 'ploy') return cls === 'wine' ? !k && v > 0.52 : v > (k ? 0.66 : 0.355) && (k || v < 0.655) && !(r > 110 && g < 60)
    if (id === 'ing') return (cls !== 'sun' || (k ? u < 0.36 || u > 0.86 : v > 0.36 && v < 0.5 && (u < 0.24 || u > 0.76))) && v > (k ? 0.62 : 0.34)
    if (id === 'rin') return cls === 'shoe' ? !k && v > 0.915 && luma(r, g, b) > 90 : v > (k ? 0.6 : 0.28) && (cls !== 'navy' || (!k && v > 0.45))
    if (id === 'june' && cls === 'gold' && k && u > 0.3 && u < 0.62 && v < 0.8) return false
    if (id === 'june') return cls === 'navy' ? !k && v > 0.44 : cls === 'gold' ? v > (k ? 0.72 : 0.32) && v < (k ? 2 : 0.445) : v > (k ? 0.62 : 0.32) && (k || v < 0.6)
    if (id === 'bua') return cls === 'yellow' ? v > (k ? 0.58 : 0.33) && v < (k ? 0.84 : 0.43) && (k ? u > (v > 0.745 ? 0.5 : 0.3) && u < (v < 0.69 ? 0.72 : 0.85) : n === 2 ? false : n === 1 ? u > (v > 0.375 ? 0.62 : 0.42) : n === 3 ? u < (v > 0.375 ? 0.38 : 0.58) : u > (v > 0.36 ? 0.38 : 0.3) && u < 0.7) : !k && v > 0.75
    if (id === 'maprang') return cls === 'white' ? v > (k ? 0.6 : 0.31) && (k || v < 0.505) : cls === 'orange' ? v > (k ? 0.64 : 0.33) && u > (k ? 0.4 : 0.3) && u < (k ? 0.8 : 0.72) && (k || v < 0.5) : !k && v > 0.53 && v < 0.9
    return true
  }
  /** ลบกากบาทด้วยสีผ้ารอบ ๆ แล้ววางหัวใจพิกเซลกลางที่เดิม */
  const hearts = async (url, list) => {
    if (!list) return url
    const i = new Image(); i.src = url; await i.decode()
    const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight
    const g = c.getContext('2d'); g.drawImage(i, 0, 0)
    const im = g.getImageData(0, 0, c.width, c.height); const p = im.data; const W = c.width
    const red = (x, y) => { const k = (y * W + x) * 4; return p[k] > 125 && p[k + 1] / p[k] < 0.62 && p[k + 2] / p[k] < 0.62 }
    for (const [x0, y0, x1, y1, sx = 0, sy = 0] of list) {
      const m = 2
      const hit = []
      for (let y = y0 - m; y <= y1 + m; y++) for (let x = x0 - m; x <= x1 + m; x++) if (red(x, y)) hit.push([x, y])
      // ขอบชมพูจาง ๆ ที่เหลือรอบกากบาท (ห่างไม่เกิน 2 px และไม่ใช่เส้นขอบเข้ม)
      const near = new Set(hit.flatMap(([x, y]) => { const o = []; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) o.push((y + dy) * W + x + dx); return o }))
      for (const k of near) if (!red(k % W, Math.floor(k / W)) && p[k * 4] > 170 && p[k * 4 + 1] / p[k * 4] < 0.88) hit.push([k % W, Math.floor(k / W)])
      const bad = new Set(hit.map(([x, y]) => y * W + x))
      const fill = hit.map(([x, y]) => {
        // ผ้าสว่างที่ใกล้ที่สุดในแถวเดียวกันก่อน แล้วค่อยแถวข้าง ๆ
        for (let r = 1; r < 40; r++) for (const [dx, dy] of [[-r, 0], [r, 0], [0, -r], [0, r]]) {
          const k = (y + dy) * W + x + dx
          if (!bad.has(k) && p[k * 4 + 3] > 200 && luma(p[k * 4], p[k * 4 + 1], p[k * 4 + 2]) > 185 && p[k * 4] - p[k * 4 + 2] < 60) return [p[k * 4], p[k * 4 + 1], p[k * 4 + 2]]
        }
        return [250, 236, 226]
      })
      hit.forEach(([x, y], n) => { const k = (y * W + x) * 4; [p[k], p[k + 1], p[k + 2]] = fill[n] })
      const art = ['.oo.oo.', 'oLpopPo', 'oLpppPo', 'oppppPo', '.oppPo.', '..oPo..', '...o...']
      const tone = { o: [196, 74, 112], L: [255, 206, 218], p: [246, 138, 166], P: [230, 108, 144] }
      const [w, h] = [x1 - x0 + 1, y1 - y0 + 1]
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const t = tone[art[Math.floor((y * 7) / h)][Math.floor((x * 7) / w)]]
        if (t) { const k = ((y0 + y + sy) * W + x0 + x + sx) * 4; [p[k], p[k + 1], p[k + 2], p[k + 3]] = [...t, 255] }
      }
    }
    g.putImageData(im, 0, 0)
    return c.toDataURL('image/png')
  }
  const done = []
  for (const j of jobs) done.push({ id: j.id, name: j.name, before: [j.sprite, j.portrait], after: [await hearts(await paint(j, 'sprite'), CROSS[j.id]?.sprite), await hearts(await paint(j, 'portrait'), CROSS[j.id]?.portrait)] })
  return { done, log }
}, { jobs, hats, BRIM, HAIR, CLOTH, EYE, CROSS })
console.log(out.log.join(' | '))
const dir = new URL('../art-made/villagers/', import.meta.url)
mkdirSync(dir, { recursive: true })
for (const d of out.done) ['sprite', 'portrait'].forEach((k, i) => writeFileSync(new URL(`${d.id}-${k}.png`, dir), Buffer.from(d.after[i].split(',')[1], 'base64')))
if (sheet) {
  const row = (u, h) => `<div style="height:${h}px;overflow:hidden;display:flex;align-items:center"><img src="${u}" style="width:840px"></div>`
  await page.setContent(`<body style="margin:0;background:#fff;font:bold 22px sans-serif;width:1700px">${out.done.map((d) => `<div style="padding:4px 10px;background:#6b3f22;color:#fff">${d.id} → ${d.name} · ซ้าย: ก่อน · ขวา: หลัง</div><div style="display:grid;grid-template-columns:850px 850px">${row(d.before[0], 330)}${row(d.after[0], 330)}${row(d.before[1], 230)}${row(d.after[1], 230)}</div>`).join('')}`)
  await page.screenshot({ path: sheet, fullPage: true })
}
await browser.close()
