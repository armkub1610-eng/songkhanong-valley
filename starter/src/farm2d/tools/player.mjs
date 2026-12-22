// ประกอบแผ่นภาพผู้เล่นจากภาพที่เจ้าของเกมอนุมัติ (player/*.png ในโฟลเดอร์ภาพ) → src/farm2d/assets/actors/player{,-medium,-large}.webp + json
// ใช้: node src/farm2d/tools/player.mjs [preview.png]
// ภาพต้นฉบับมีทิศละ 1 ท่ายืน และท่าทำงานอย่างละ 1 ภาพ (หันขวา): เฟรมเดิน/วิ่ง/เงื้อเกิดจากตัดแขนขาออกเป็นชิ้นแล้วหมุนที่ความละเอียดต้นฉบับ
// จากนั้นย่อเป็นพิกเซลจริงและเติมเส้นขอบ — ถ้ามีแผ่นเฟรมจริงมาภายหลัง แทนที่ actors/player.webp + json ได้โดยไม่ต้องแก้เกม
import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { dataUrl, need } from './art-source.mjs'

const files = { T: 'player/player-turnaround.png', A: 'player/player-actions.png', B: 'player/player-backpack-sizes.png' }
const images = {}
for (const [k, p] of Object.entries(files)) {
  images[k] = dataUrl(need(p))
}
// เครื่องมือในมือ = ภาพเดียวกับแถบเครื่องมือที่เจ้าของเกมอนุมัติ (ชิ้นที่แถบไม่มีใช้ภาพในกระเป๋า)
for (const [k, p] of Object.entries({ hoe: 'v4/hoe', axe: 'v4/axe', hammer: 'v3/tools/hammer', sickle: 'v3/tools/sickle' }))
  images[`icon:${k}`] = dataUrl(readFileSync(new URL(`../../ui/pixel/${p}.png`, import.meta.url)))
const preview = process.argv[2]
const browser = await chromium.launch({ channel: 'msedge' })
const page = await browser.newPage({ viewport: { width: 1800, height: 1000 } })
page.on('pageerror', (e) => console.log('pageerror', String(e)))
await page.setContent('<body style="margin:0;background:#e6bb78"></body>')
const sheets = await page.evaluate(async (images) => {
  const CELL = 120
  const FEET = 0.2
  const HEIGHT = 64
  const FIG = 398 // ความสูงตัวละครในภาพหมุนรอบตัว
  const K = FIG / HEIGHT // พิกเซลต้นฉบับต่อพิกเซลเกม
  const BIG = Math.round(CELL * K)
  const OX = BIG / 2
  const OY = BIG * (1 - FEET)
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
  const D = Math.PI / 180

  // ---------- โหลดและลบพื้นขาวกับเงาใต้เท้า ----------
  const src = {}
  const icon = {}
  for (const [k, url] of Object.entries(images)) {
    const img = new Image()
    img.src = url
    await img.decode()
    if (k.startsWith('icon:')) {
      const c = canvas(img.naturalWidth, img.naturalHeight)
      const ig = c.getContext('2d')
      ig.drawImage(img, 0, 0)
      const d = ig.getImageData(0, 0, c.width, c.height)
      // ลอกขอบครีมรอบไอคอนในกระเป๋า (มีไว้ให้เด่นบนเมนู ไม่ใช่ของตัวเครื่องมือ)
      const [W, H, p] = [c.width, c.height, d.data]
      const empty = (x, y) => x < 0 || y < 0 || x >= W || y >= H || p[(y * W + x) * 4 + 3] < 128
      const halo = []
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        if (p[i + 3] < 128 || p[i] < 150 || p[i + 2] < 85 || p[i] - p[i + 2] < 38) continue
        let edge = false
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (empty(x + dx, y + dy)) edge = true
        if (edge) halo.push(i)
      }
      for (const i of halo) p[i + 3] = 0
      // เส้นประรอบนอกหลุดออกจากตัวแล้ว: เก็บเฉพาะก้อนใหญ่สุด
      const group = new Int32Array(W * H).fill(-1)
      const sizes = []
      for (let s = 0; s < W * H; s++) {
        if (group[s] >= 0 || p[s * 4 + 3] < 128) continue
        const comp = [s]
        group[s] = sizes.length
        for (let n = 0; n < comp.length; n++) {
          const [x, y] = [comp[n] % W, (comp[n] / W) | 0]
          for (const [u, v] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (!empty(u, v) && group[v * W + u] < 0) { group[v * W + u] = sizes.length; comp.push(v * W + u) }
        }
        sizes.push(comp.length)
      }
      const main = sizes.indexOf(Math.max(...sizes))
      for (let s = 0; s < W * H; s++) if (group[s] !== main) p[s * 4 + 3] = 0
      ig.putImageData(d, 0, 0)
      icon[k.slice(5)] = c
      continue
    }
    const c = canvas(img.naturalWidth, img.naturalHeight)
    const g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height)
    const p = d.data
    const W = c.width
    const N = W * c.height
    const bg = (i) => {
      const [r, gg, b] = [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]]
      if (r > 222 && gg > 222 && b > 222) return true
      return r > gg + 14 && r > b + 14 && r - b < 76 && Math.abs(gg - b) < 22 && r > 88 && r < 215 // เงามัวใต้เท้า
    }
    const seen = new Uint8Array(N)
    const q = []
    for (let i = 0; i < N; i++) if ((i < W || i >= N - W || i % W === 0 || i % W === W - 1) && bg(i)) { seen[i] = 1; q.push(i) }
    while (q.length) {
      const i = q.pop()
      for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < N && !seen[j] && bg(j)) { seen[j] = 1; q.push(j) }
    }
    // ช่องขาวที่แขนขากับเครื่องมือล้อมไว้: ลบก้อนขาวล้วนที่ใหญ่กว่าตาขาว
    const pure = (i) => !seen[i] && Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) > 238
    const done = new Uint8Array(N)
    for (let i = 0; i < N; i++) {
      if (done[i] || !pure(i)) continue
      const hole = [i]
      done[i] = 1
      for (let n = 0; n < hole.length; n++) for (const j of [hole[n] - 1, hole[n] + 1, hole[n] - W, hole[n] + W]) if (j >= 0 && j < N && !done[j] && pure(j)) { done[j] = 1; hole.push(j) }
      if (hole.length > 250) for (const j of hole) seen[j] = 1
    }
    for (let i = 0; i < N; i++) if (seen[i]) p[i * 4 + 3] = 0
    // บัวรดน้ำในภาพท่าทำงานเป็นสีเขียวน้ำทะเล: เปลี่ยนเป็นสีเงินแบบแถบเครื่องมือ
    if (k === 'A')
      for (let y = 160; y < 256; y++) for (let x = 1118; x < 1232; x++) {
        const i = (y * W + x) * 4
        if (p[i + 1] - p[i] < 22 || (x < 1145 && y < 206)) continue
        const v = p[i] * 0.2 + p[i + 1] * 0.55 + p[i + 2] * 0.25
        ;[p[i], p[i + 1], p[i + 2]] = [v * 1.12 + 4, v * 1.1 + 6, v * 1.18 + 14]
      }
    g.putImageData(d, 0, 0)
    src[k] = c
  }
  const path = (g, poly) => {
    g.beginPath()
    poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.closePath()
  }
  /** ตัดชิ้นตามเส้นรอบรูป แล้วลบ erase ออก; คืน canvas เท่ากรอบพร้อมพิกัดต้นฉบับ */
  const piece = (k, poly, erase = [], shade = 0) => {
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1])
    const x = Math.min(...xs), y = Math.min(...ys)
    const c = canvas(Math.max(...xs) - x, Math.max(...ys) - y)
    const g = c.getContext('2d')
    g.translate(-x, -y)
    g.save()
    path(g, poly)
    g.clip()
    g.drawImage(src[k], 0, 0)
    g.restore()
    g.globalCompositeOperation = 'destination-out'
    for (const e of erase) { path(g, e); g.fill() }
    if (shade) {
      g.globalCompositeOperation = 'source-atop'
      g.fillStyle = `rgba(24,14,44,${shade})`
      g.fillRect(x, y, c.width, c.height)
    }
    return { c, x, y }
  }

  // ---------- ชิ้นส่วนต่อทิศ ----------
  const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
  const TEAL = '#1b585f', JEAN = '#48426f', BROWN = '#8c3f1a'
  const DIRS = {
    0: { box: R(130, 10, 385, 432), cx: 257, foot: 419, view: 'front',
      legs: [{ poly: R(190, 316, 257, 432), hip: [228, 318] }, { poly: R(257, 316, 322, 432), hip: [286, 318] }],
      arms: [{ poly: [[160, 246], [206, 262], [209, 332], [160, 332]], at: [196, 246] }, { poly: [[352, 246], [308, 262], [305, 332], [352, 332]], at: [318, 246] }], fill: [], pack: [257, 250, 1.12, 'behind'] },
    7: { box: R(530, 10, 775, 432), cx: 654, foot: 420, view: 'side',
      legs: [{ poly: [[594, 320], [655, 320], [650, 374], [662, 380], [662, 430], [594, 430]], hip: [630, 322] }, { poly: [[655, 320], [724, 320], [720, 430], [662, 430], [662, 380], [650, 374]], hip: [674, 322], far: true }],
      arms: [{ poly: [[584, 250], [628, 262], [624, 288], [633, 296], [633, 336], [584, 336]], at: [610, 246] }, { poly: [[694, 256], [714, 248], [724, 290], [722, 330], [694, 330]], at: [706, 248], far: true }],
      fill: [[TEAL, R(604, 254, 632, 292)], [JEAN, R(606, 292, 634, 320)], [BROWN, R(580, 254, 604, 290)]], pack: [590, 262, 0.62, 'behind'] },
    6: { box: R(920, 10, 1155, 432), cx: 1036, foot: 420, view: 'side',
      legs: [{ poly: [[992, 322], [1064, 322], [1062, 376], [1074, 386], [1074, 430], [990, 430], [990, 350]], hip: [1030, 324] }, null],
      arms: [{ poly: [[1009, 252], [1046, 252], [1050, 290], [1059, 296], [1059, 334], [1012, 334]], at: [1030, 246] }, null],
      drop: [R(1058, 345, 1100, 430)],
      fill: [[TEAL, R(1008, 252, 1050, 293)], [JEAN, R(1010, 293, 1062, 322)]], pack: [974, 262, 0.7, 'over'] },
    5: { box: R(1300, 10, 1540, 432), cx: 1426, foot: 420, view: 'side',
      legs: [{ poly: [[1408, 322], [1467, 322], [1468, 352], [1484, 380], [1484, 430], [1408, 430]], hip: [1436, 324] }, { poly: [[1370, 322], [1408, 322], [1408, 424], [1366, 424], [1366, 345]], hip: [1392, 324], far: true }],
      arms: [{ poly: [[1442, 254], [1480, 251], [1496, 290], [1492, 338], [1448, 336]], at: [1460, 246] }, null],
      fill: [[TEAL, R(1438, 254, 1456, 292)], [JEAN, R(1440, 292, 1462, 322)]], pack: [1392, 262, 1, 'over'] },
    4: { box: R(130, 484, 385, 906), cx: 255, foot: 894, view: 'back',
      legs: [{ poly: R(190, 790, 254, 906), hip: [226, 792] }, { poly: R(254, 790, 322, 906), hip: [284, 792] }],
      arms: [{ poly: [[165, 720], [210, 734], [209, 806], [165, 806]], at: [196, 720] }, { poly: [[345, 720], [300, 734], [301, 806], [345, 806]], at: [316, 720] }], fill: [], pack: [255, 738, 1.12, 'over'] },
  }
  const parts = {}
  for (const [dir, d] of Object.entries(DIRS)) {
    const legs = d.legs.map((l) => l && { ...l, ...piece('T', l.poly) })
    const arms = d.arms.map((a) => a && { ...a, ...piece('T', a.poly) })
    if (!legs[1]) legs[1] = { ...d.legs[0], ...piece('T', d.legs[0].poly, [], 0.35), far: true }
    if (!arms[1] && d.view === 'side') arms[1] = { ...d.arms[0], ...piece('T', d.arms[0].poly, [], 0.3), far: true }
    const torso = piece('T', d.box, [...d.legs, ...d.arms].filter(Boolean).map((l) => l.poly).concat(d.drop ?? []))
    parts[dir] = { ...d, legs, arms, torso }
  }
  // ---------- ท่าทำงาน (ภาพเต็มตัว หันขวา) ----------
  const ACT = {
    walk: { s: 1.363, at: [212, 306], poly: R(130, 0, 330, 312) },
    hoe: { s: 1.363, at: [742, 309], poly: [[660, 20], [930, 20], [930, 262], [916, 306], [878, 306], [885, 285], [864, 280], [822, 284], [822, 306], [790, 314], [660, 316]], erase: [[[851, 200], [935, 200], [935, 312], [868, 312], [868, 262], [851, 254]]], pack: [706, 160, 25] },
    can: { s: 1.363, at: [1105, 307], poly: [[1030, 0], [1210, 0], [1214, 60], [1227, 200], [1227, 240], [1190, 247], [1170, 264], [1155, 264], [1155, 314], [1030, 314]], pack: [1060, 178, 0] },
    harvest: { s: 1.363, at: [1448, 305], poly: R(1340, 30, 1580, 312), erase: [[[1484, 186], [1562, 186], [1562, 246], [1525, 240], [1512, 236], [1500, 230], [1486, 222]], [[1474, 256], [1580, 246], [1580, 316], [1462, 316], [1462, 290], [1474, 284]]], pack: [1384, 184, 20] },
    axe: { s: 1.447, at: [128, 617], poly: [[20, 335], [264, 335], [264, 452], [225, 470], [225, 521], [264, 524], [264, 560], [250, 584], [212, 580], [194, 566], [194, 620], [20, 626]], erase: [R(200, 500, 270, 600)], pack: [104, 474, 18] },
    hammer: { s: 1.447, at: [440, 617], poly: [[370, 335], [590, 335], [590, 455], [530, 470], [530, 515], [568, 522], [568, 570], [548, 588], [506, 588], [496, 574], [496, 614], [370, 626]], erase: [[[511, 490], [600, 490], [600, 600], [494, 600], [494, 582], [502, 575], [502, 550], [511, 545]]], pack: [424, 476, 18] },
    sickle: { s: 1.447, at: [752, 615], poly: [[680, 360], [905, 360], [905, 480], [835, 500], [828, 545], [852, 562], [866, 562], [845, 541], [848, 534], [874, 545], [893, 572], [893, 602], [872, 621], [842, 623], [836, 612], [856, 604], [862, 590], [852, 582], [832, 576], [813, 580], [813, 607], [790, 620], [680, 626]], erase: [R(825, 515, 910, 630)], pack: [718, 490, 24] },
    fish: { s: 1.447, at: [1094, 615], poly: [[1010, 335], [1180, 335], [1180, 420], [1230, 395], [1290, 385], [1282, 410], [1282, 570], [1294, 580], [1294, 600], [1262, 600], [1262, 580], [1274, 570], [1274, 408], [1240, 420], [1165, 480], [1155, 620], [1010, 622]], pack: [1050, 506, 0] },
    gift: { s: 1.474, at: [242, 921], poly: [[150, 645], [345, 645], [345, 742], [380, 770], [380, 830], [310, 842], [310, 930], [150, 930]], pack: [208, 808, 0] },
    pet: { s: 1.474, at: [545, 920], poly: [[455, 660], [690, 660], [690, 790], [664, 800], [658, 824], [622, 822], [602, 838], [600, 926], [455, 926]], pack: [494, 828, 14] },
    sleep: { s: 1.474, at: [975, 912], poly: R(780, 740, 1175, 925), pack: [968, 806, 90] },
    tired: { s: 1.474, at: [1325, 922], poly: [[1240, 650], [1460, 650], [1460, 738], [1424, 748], [1414, 796], [1396, 806], [1396, 928], [1240, 928]], pack: [1274, 776, 18] },
  }
  for (const a of Object.values(ACT)) Object.assign(a, piece('A', a.poly, a.erase))
  // หัวเครื่องมือ (ใช้กับทิศหน้า/หลัง และจังหวะเงื้อ): at = จุดต่อด้าม, up = มุมของด้ามในภาพ
  const TOOL = {
    can: { ...piece('A', [[1122, 207], [1146, 207], [1146, 198], [1166, 198], [1172, 170], [1188, 186], [1190, 215], [1212, 198], [1228, 212], [1227, 242], [1190, 247], [1168, 254], [1122, 238]]), at: [1150, 196], turn: 0, len: 0, s: 1.363 },
    rod: { ...piece('A', [[1138, 480], [1156, 486], [1240, 420], [1292, 408], [1292, 386], [1230, 395]]), at: [1142, 484], turn: 36, len: 0, s: 1.447 },
  }
  // ไอคอน: grip = ปลายด้าม, head = จุดต่อหัว (พิกเซลของไอคอน), s = เทียบพิกเซลเกม, on/turn = หัวอยู่ตรงไหนในภาพท่าลง และมุมด้าม
  const ICON = {
    hoe: { grip: [6, 36], head: [26, 12], s: 1.02, on: [893, 262], turn: 118 },
    axe: { grip: [7, 36], head: [26, 14], s: 1.02, on: [240, 552], turn: 108 },
    hammer: { grip: [6, 43], head: [28, 15], s: 0.8, on: [540, 556], turn: 110 },
    sickle: { grip: [6, 43], head: [22, 28], s: 0.78, on: [838, 556], turn: 112 },
  }
  const PACK = {
    medium: { ...piece('B', [[720, 424], [730, 405], [745, 396], [864, 396], [874, 420], [878, 462], [890, 470], [891, 538], [870, 549], [830, 562], [775, 560], [735, 547], [712, 532], [714, 506], [707, 500], [707, 468], [719, 462]]), at: [800, 478] },
    large: { ...piece('B', [[1214, 356], [1235, 338], [1430, 344], [1437, 380], [1433, 420], [1412, 430], [1412, 462], [1433, 466], [1435, 562], [1400, 582], [1350, 590], [1250, 590], [1215, 564], [1203, 558], [1203, 510], [1195, 500], [1197, 463], [1216, 456], [1216, 430]]), at: [1318, 478] },
  }

  // ---------- วาดหนึ่งเฟรม ----------
  const work = canvas(BIG, BIG)
  const g = work.getContext('2d', { willReadFrequently: true })
  g.imageSmoothingQuality = 'high'
  const put = (p, at, X, Y, rot = 0, sx = 1, sy = sx) => {
    g.save()
    g.translate(X, Y)
    g.rotate(rot * D)
    g.scale(sx, sy)
    g.drawImage(p.c, p.x - at[0], p.y - at[1])
    g.restore()
  }
  const drawTool = (name, X, Y, ang, len = 1, flip = 1) => {
    // ang: 0 = ชี้ขึ้น, 90 = ชี้ขวา
    if (ICON[name]) {
      const t = ICON[name]
      const axis = Math.atan2(t.head[0] - t.grip[0], t.grip[1] - t.head[1])
      g.save()
      g.translate(X, Y)
      g.rotate(ang * D)
      g.scale(K * t.s * flip, K * t.s * len)
      g.rotate(-axis)
      g.imageSmoothingEnabled = false
      g.drawImage(icon[name], -t.grip[0], -t.grip[1])
      g.restore()
      g.imageSmoothingEnabled = true
      return
    }
    const t = TOOL[name]
    put(t, t.at, X, Y, name === 'rod' ? ang - 90 + t.turn : ang, t.s * (name === 'rod' ? len : flip), t.s)
  }
  const pack = (size, X, Y, squash, rot = 0) => size && put(PACK[size], PACK[size].at, X, Y, rot, 0.556 * squash, 0.556)
  // ---------- สีหน้าตอนออกแรงชาร์จ (วาดเองทับหน้าเดิม) ----------
  // พิกัดบนภาพหมุนรอบตัว: ตา คิ้ว ปาก [x0, y0, x1, y1] · head = กรอบหน้าไว้หาผิว
  const FACE = {
    0: { eyes: [[208, 132, 242, 168], [269, 132, 299, 168]], brows: [[206, 117, 245, 135], [266, 117, 304, 135]], mouth: [234, 170, 276, 188], skin: [255, 150], head: [180, 95, 330, 200], sweat: [[196, 128], [318, 146]], steam: [[112, 74], [402, 74]] },
    7: { eyes: [[638, 131, 672, 168], [692, 131, 712, 168]], brows: [[633, 115, 676, 134], [691, 115, 715, 132]], mouth: [662, 168, 698, 187], skin: [682, 158], head: [585, 95, 722, 200], sweat: [[628, 140]], steam: [[532, 66], [784, 66]] },
    6: { eyes: [[1065, 131, 1091, 167]], brows: [[1060, 112, 1096, 132]], mouth: [1076, 168, 1098, 186], skin: [1058, 162], head: [1005, 95, 1108, 200], sweat: [[1052, 134]], steam: [[912, 62], [1158, 78]] },
    5: { head: [1430, 140, 1480, 200], eyes: [], brows: [], sweat: [[1484, 150]], steam: [[1292, 66], [1550, 110]] },
    4: { head: [170, 640, 345, 680], eyes: [], brows: [], sweat: [[166, 640], [346, 650]], steam: [[112, 548], [398, 548]] },
  }
  const RED = {}
  /** ผิวหน้าชุดแดง k (0–1): เฉพาะพิกเซลผิวในกรอบหน้า */
  const flush = (dir, k) => (RED[dir + k] ??= (() => {
    const [x0, y0, x1, y1] = FACE[dir].head
    const c = canvas(x1 - x0, y1 - y0)
    const fg = c.getContext('2d')
    const d = src.T.getContext('2d').getImageData(x0, y0, c.width, c.height)
    const p = d.data
    for (let i = 0; i < p.length; i += 4) {
      const [r, gg, b] = [p[i], p[i + 1], p[i + 2]]
      if (!p[i + 3] || r < 190 || gg > 206 || gg < 90 || b < 62 || r - b > 172) { p[i + 3] = 0; continue }
      p[i + 1] = gg * (1 - k * 0.52)
      p[i + 2] = b * (1 - k * 0.38)
    }
    fg.putImageData(d, 0, 0)
    return { c, x: x0, y: y0 }
  })())
  const INK = '#3a1a14'
  const strain = (dir, level) => {
    const f = FACE[dir]
    const d = parts[dir]
    g.save()
    g.translate(OX - d.cx, OY - d.foot)
    const red = [0, 0, 0, 0.25, 0.65, 1][level]
    const tone = f.skin && (() => { const q = src.T.getContext('2d').getImageData(f.skin[0], f.skin[1], 1, 1).data; return `rgb(${q[0]},${q[1] * (1 - red * 0.52)},${q[2] * (1 - red * 0.38)})` })()
    if (red) { const r = flush(dir, red); g.drawImage(r.c, r.x, r.y) }
    g.lineCap = 'round'
    g.lineJoin = 'round'
    const line = (pts, w = 8, color = INK) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
    const wipe = ([x0, y0, x1, y1]) => { g.fillStyle = tone; g.fillRect(x0, y0, x1 - x0, y1 - y0) }
    if (level >= 2 && f.mouth) {
      const two = f.eyes.length === 2
      f.brows.forEach((b, i) => {
        wipe(b)
        // คิ้วขมวด: ปลายด้านในต่ำลง
        const inner = two && i === 1 ? [b[0] + 5, b[2] - 5] : [b[2] - 5, b[0] + 5]
        line([[inner[1], b[1] + 5 - (level > 3 ? 3 : 0)], [inner[0], b[3] - 1]], 11)
      })
      f.eyes.forEach((e, i) => {
        const [x0, y0, x1, y1] = e
        const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2]
        if (level === 2) {
          // หรี่ตาเพ่ง
          g.fillStyle = tone; g.fillRect(x0, y0, x1 - x0, 15)
          line([[x0 + 4, y0 + 15], [x1 - 4, y0 + 15]], 8)
        } else {
          wipe(e)
          if (level === 3) line([[x0 + 5, my - 1], [mx, my + 8], [x1 - 5, my - 1]], 8)
          else {
            // หลับตาปี๋ > <
            const out = two && i === 0 ? -1 : 1
            const w = Math.min(12, (x1 - x0) / 2 - 3)
            line([[mx + out * w, my - 11], [mx - out * w, my + 1], [mx + out * w, my + 12]], 8)
          }
        }
      })
      wipe(f.mouth)
      const [x0, y0, x1, y1] = f.mouth
      const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2]
      if (level === 2) line([[x0 + 9, my], [x1 - 9, my]], 7)
      else if (level === 3) line([[x0 + 7, my + 4], [mx, my - 4], [x1 - 7, my + 4]], 7)
      else {
        g.fillStyle = INK
        g.fillRect(x0 + 1, my - (level === 4 ? 9 : 11), x1 - x0 - 2, level === 4 ? 18 : 25)
        g.fillStyle = level === 4 ? '#fff6ea' : '#c4303a'
        g.fillRect(x0 + 6, my - (level === 4 ? 4 : 6), x1 - x0 - 12, level === 4 ? 9 : 15)
        if (level === 5) { g.fillStyle = '#fff6ea'; g.fillRect(x0 + 6, my - 6, x1 - x0 - 12, 5) }
      }
    }
    const drop = ([x, y], s = 1) => { g.fillStyle = '#6fc7ee'; g.beginPath(); g.moveTo(x, y - 15 * s); g.quadraticCurveTo(x + 13 * s, y + 4, x, y + 11 * s); g.quadraticCurveTo(x - 13 * s, y + 4, x, y - 15 * s); g.fill(); g.fillStyle = '#e6f8ff'; g.fillRect(x - 4, y - 1, 5, 6) }
    if (level >= 3) drop(f.sweat[0], 1)
    if (level >= 4 && f.sweat[1]) drop(f.sweat[1], 1.1)
    if (level === 5) for (const [x, y] of f.steam) {
      g.fillStyle = '#ffffff'
      for (const [dx, dy, r] of [[0, 0, 17], [x < d.cx ? -18 : 18, -14, 14], [x < d.cx ? -6 : 6, -24, 11]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, TAU); g.fill() }
    }
    g.restore()
  }
  /** ท่าประกอบจากชิ้นส่วน: legs/arms = [มุม, ยกขึ้น] ต่อข้าง; up = ตัวส่วนบนเลื่อนลง; lean = เอน */
  const pose = (dir, size, o) => {
    const d = parts[dir]
    const at = (p) => [OX + p[0] - d.cx, OY + p[1] - d.foot]
    const legs = o.legs ?? [[0, 0], [0, 0]]
    const arms = o.arms ?? [[0, 0], [0, 0]]
    const up = o.up ?? 0
    const order = d.view === 'side' ? [1, 0] : [0, 1]
    const body = (fn) => {
      g.save()
      const [hx, hy] = [OX, OY - 100]
      g.translate(hx, hy + up)
      g.rotate((o.lean ?? 0) * D)
      g.translate(-hx, -hy)
      fn()
      g.restore()
    }
    const arm = (i) => {
      const a = d.arms[i]
      if (!a) return
      const [x, y] = at(a.at)
      put(a, a.at, x, y - (arms[i][1] ?? 0), arms[i][0], 1, arms[i][2] ?? 1)
    }
    const tool = () => (o.smear && smear(OX + o.smear[0], OY + o.smear[1], ...o.smear.slice(2)), o.tool) && drawTool(...o.tool.map((v, i) => (i === 1 ? OX + v : i === 2 ? OY + v : v)))
    if (o.toolBehind) body(tool)
    if (d.pack[3] === 'behind') body(() => pack(size, ...at(d.pack), d.pack[2]))
    if (d.view === 'side' && dir !== '5') body(() => arm(1))
    if (d.view === 'back') body(() => { arm(0); arm(1) })
    for (const i of order) {
      const l = d.legs[i]
      const [x, y] = at(l.hip)
      put(l, l.hip, x + (legs[i][2] ?? 0), y + up * 0.4 - (legs[i][1] ?? 0), legs[i][0])
    }
    body(() => {
      for (const [c, p] of d.fill) { g.fillStyle = c; g.save(); g.translate(OX - d.cx, OY - d.foot); path(g, p); g.fill(); g.restore() }
      put(d.torso, [d.cx, d.foot], OX, OY)
      if (o.face) strain(dir, o.face)
      if (d.pack[3] === 'over') pack(size, ...at(d.pack), d.pack[2])
      if (d.view === 'side') { if (o.tool && !o.toolBehind) tool(); arm(0) }
      else if (d.view === 'front') { arm(0); arm(1); if (o.tool && !o.toolBehind) tool() }
      else if (o.tool && !o.toolBehind) tool()
    })
  }
  /** รอยเหวี่ยง: แถบโค้งปลายเรียวตามทางที่หัวเครื่องมือผ่าน */
  const smear = (X, Y, r, a0, a1, w = 72, squash = 1) => {
    g.save()
    g.translate(X, Y)
    g.scale(1, squash)
    for (const [k, color] of [[1, '#f3cf8e'], [0.55, '#fffbe8']]) {
      g.fillStyle = color
      g.beginPath()
      const N = 24
      const at = (i, q) => { const f = i / N; const a = (a0 + (a1 - a0) * f) * D; const R0 = r + q * w * k * f * 0.5; g.lineTo(S(a) * R0, -C(a) * R0) }
      for (let i = 0; i <= N; i++) at(i, 1)
      for (let i = N; i >= 0; i--) at(i, -1)
      g.fill()
    }
    g.restore()
  }
  const act = (name, size, dy = 0, rot = 0) => {
    const a = ACT[name]
    g.save()
    g.translate(OX, OY)
    g.rotate(rot * D)
    g.translate(-OX, -OY)
    const t = ICON[name]
    if (t) {
      const reach = Math.hypot(t.head[0] - t.grip[0], t.head[1] - t.grip[1]) * K * t.s
      drawTool(name, OX + (t.on[0] - a.at[0]) * a.s - S(t.turn * D) * reach, OY + dy + (t.on[1] - a.at[1]) * a.s + C(t.turn * D) * reach, t.turn)
    }
    put(a, a.at, OX, OY + dy, 0, a.s, a.s * (1 - dy / 400))
    if (a.pack && size) pack(size, OX + (a.pack[0] - a.at[0]) * a.s - 6, OY + (a.pack[1] - a.at[1]) * a.s + dy, name === 'sleep' ? 0.5 : 0.7, name === 'sleep' ? 0 : a.pack[2])
    g.restore()
  }

  // ---------- คลังท่า ----------
  const S = Math.sin, C = Math.cos, TAU = Math.PI * 2
  const step = (dir, size, i, n, run, extra = {}) => {
    const p = ((i + 0.5) / n) * TAU
    const side = parts[dir].view === 'side'
    const amp = run ? 44 : 27
    const swing = S(p)
    const lift = (q) => Math.max(0, C(q)) * (run ? 26 : 13)
    const bounce = -Math.abs(C(p)) * (run ? 13 : 7)
    if (side) pose(dir, size, {
      legs: [[-amp * swing, lift(p), 0], [amp * swing, lift(p + Math.PI), 0]],
      arms: [[amp * 1.1 * swing, 0], [-amp * 1.1 * swing, 0]],
      up: bounce + (run ? 6 : 3), lean: run ? (dir === '5' ? 4 : 8) : 1.5, ...extra,
    })
    else {
      const h = run ? 30 : 19
      pose(dir, size, {
        legs: [[0, Math.max(0, swing) * h, 0], [0, Math.max(0, -swing) * h, 0]],
        arms: [[run ? 10 : 3, Math.max(0, -swing) * h * 0.8 - 2, 1], [run ? -10 : -3, Math.max(0, swing) * h * 0.8 - 2, 1]],
        up: bounce + 3, ...extra,
      })
    }
  }
  const RAISED = { front: [[162, 0, 1], [-162, 0, 1]], back: [[162, 0, 1], [-162, 0, 1]], side: [[-155, 0, 1], [-168, 0, 1]] }
  // จังหวะเหวี่ยง 6 เฟรม: เครื่องมือโผล่ในมือ · ยก · เงื้อสุด (ค้างสั้น ๆ) · ฟาด (มีรอยเหวี่ยง) · ลงช่องเป้า ตรงเวลาที่ผลเกิด · คืนตัว
  const SWING_AT = [0, 0.06, 0.13, 0.27, 0.36, 0.5]
  const useTool = (name) => (dir, size, i) => {
    const view = parts[dir].view
    const side = dir === '6' || dir === '7'
    if (name === 'can') {
      if (side) return act('can', size, [6, 0, -4, 2, 4, 2][i], [0, -5, -9, 4, 9, 7][i])
      if (view === 'front') return pose(dir, size, { arms: [[-34, 0], [34, 0]], up: [6, 2, -3, 4, 8, 6][i], tool: ['can', 6, [-138, -158, -176, -140, -118, -122][i], [0, -8, -14, 14, 30, 26][i], 1, 1.3] })
      return pose(dir, size, { arms: [[-20, 8], [40, 8]], up: [5, 2, -3, 3, 6, 5][i], toolBehind: true, tool: ['can', 74, [-150, -172, -196, -186, -180, -178][i], [-10, -20, -30, -14, -2, -4][i], 1, 1.25] })
    }
    const sweep = name === 'sickle'
    if (side) {
      if (i >= 4) return act(name, size, i === 4 ? 7 : 1, i === 4 ? 2 : 0)
      return pose(dir, size, [
        { arms: [[-62, 0], [-54, 0]], up: 3, lean: 2, tool: [name, 34, -160, 38] },
        { arms: [[-112, 0], [-118, 0]], up: 0, lean: -4, tool: [name, 48, -226, 4] },
        { arms: RAISED.side, up: 5, lean: -10, tool: [name, 26, -262, sweep ? -62 : -44] },
        { arms: [[-92, 0], [-86, 0]], up: 6, lean: 9, tool: [name, 62, -196, 66], smear: [40, -200, 236, -40, 62] },
      ][i])
    }
    if (view === 'side') {
      // หันเฉียงหลัง: เครื่องมือยื่นออกไปทางขวาบน เห็นพ้นตัว
      return pose(dir, size, [
        { arms: [[-50, 0], [0, 0]], up: 3, tool: [name, 50, -150, 34], toolBehind: true },
        { arms: [[-110, 0], [0, 0]], up: 0, lean: -3, tool: [name, 50, -220, 6], toolBehind: true },
        { arms: RAISED.side, up: 4, lean: -9, tool: [name, 18, -262, -40] },
        { arms: [[-96, 0], [0, 0]], up: 5, lean: 7, tool: [name, 62, -200, 52, 0.95], toolBehind: true, smear: [40, -200, 220, -40, 48] },
        { arms: [[-64, 0], [0, 0]], up: 10, lean: 13, tool: [name, 66, -140, 78, 0.9], toolBehind: true },
        { arms: [[-58, 0], [0, 0]], up: 6, lean: 9, tool: [name, 60, -146, 70, 0.9], toolBehind: true },
      ][i])
    }
    if (view === 'front') {
      const down = sweep ? 200 : 180
      return pose(dir, size, [
        { arms: [[-46, 6], [46, 6]], up: 4, tool: [name, -10, -150, 42, 0.9] },
        { arms: [[-24, 4], [-128, 0]], up: 0, tool: [name, 122, -220, 20, 0.95] },
        { arms: [[24, 4], [-164, 0]], up: -3, tool: [name, 86, -250, sweep ? 26 : -8] },
        { arms: [[-40, 4], [-52, 0]], up: 9, tool: [name, 112, -136, 142, 0.9], smear: [70, -160, 214, 8, 134] },
        { arms: [[-34, -6], [34, -6]], up: 20, tool: [name, 4, -160, down, 0.96] },
        { arms: [[-38, 0], [38, 0]], up: 10, tool: [name, 4, -166, down - 8, 0.92] },
      ][i])
    }
    // หันหลัง: เงื้อเหนือหมวก แล้วฟาดออกไปข้างหน้า (ขึ้นจอ) เยื้องขวาให้พ้นตัว
    return pose(dir, size, [
      { arms: [[-20, 10], [46, 6]], up: 4, toolBehind: true, tool: [name, 60, -150, 40, 0.9] },
      { arms: [[14, 4], [-134, 0]], up: 0, tool: [name, 118, -226, 20, 0.9] },
      { arms: [[-22, 4], [-166, 0]], up: 5, tool: [name, 84, -252, -10] },
      { arms: [[24, 8], [-122, 0, 1]], up: 0, tool: [name, 124, -214, 30, 0.8], smear: [60, -190, 220, -14, 42, 60] },
      { arms: [[-14, 14], [-62, 0]], up: -8, tool: [name, 118, -136, 44, 0.72] },
      { arms: [[-10, 8], [-48, 0]], up: 0, tool: [name, 106, -126, 38, 0.76] },
    ][i])
  }
  // ชาร์จ 5 ระดับ (เฟรมละระดับ): 1 เตรียม · 2 ยก หรี่ตา · 3 เอนหลัง หลับตา · 4 เอนมาก หน้าแดง กัดฟัน · 5 สุดแรง หน้าแดงจัด ร้องลั่น ควันออกหู
  const charging = (name) => (dir, size, i) => {
    const view = parts[dir].view
    const can = name === 'can'
    const face = i + 1
    if (view === 'side') {
      const lean = [2, -7, -14, -20, -27][i]
      const legs = [[[0, 0], [0, 0]], [[-6, 0], [8, 0]], [[-12, 0], [14, 0]], [[-18, 0], [22, 0]], [[-20, 0], [46, 14]]][i]
      const up = [3, 3, 7, 11, 8][i]
      const tools = can
        ? [[name, 62, -150, -8, 1, 1.15], [name, 70, -196, -14, 1, 1.15], [name, 66, -244, -26, 1, 1.15], [name, 40, -346, -34, 1, 1.15], [name, 0, -366, -56, 1, 1.15]]
        : [[name, 34, -160, 38], [name, 44, -246, 4], [name, 24, -266, -46], [name, 6, -266, -78], [name, -6, -258, -112]]
      const arms = can
        ? [[[-62, 0], [-54, 0]], [[-96, 0], [-90, 0]], [[-126, 0], [-120, 0]], [[-152, 0], [-160, 0]], [[-172, 0], [-178, 0]]]
        : [[[-62, 0], [-54, 0]], [[-128, 0], [-136, 0]], [[-155, 0], [-166, 0]], [[-168, 0], [-176, 0]], [[-178, 0], [-184, 0]]]
      return pose(dir, size, { face, lean, legs, up, arms: arms[i], tool: tools[i], toolBehind: dir === '5' ? i < 2 : i >= 2 && !can })
    }
    const front = view === 'front'
    const wide = [0, 4, 9, 14, 16][i]
    const legs = [[wide * 0.9, 0, -wide * 0.6], [-wide * 0.9, i === 4 ? 16 : 0, wide * 0.6]]
    const up = [4, 0, 8, 15, 10][i]
    const lean = [0, 0, 5, 9, 14][i]
    const tools = can
      ? [[name, 6, -146, -4, 1, 1.25], [name, 6, -186, -8, 1, 1.25], [name, 66, -226, -14, 1, 1.25], [name, 20, -352, -18, 1, 1.25], [name, 0, -374, -34, 1, 1.25]]
      : [[name, -10, -150, 42, 0.9], [name, 86, -250, -8], [name, 74, -258, 34], [name, 40, -276, 66], [name, 10, -286, 96]]
    const arms = can
      ? [[[-34, 0], [34, 0]], [[-52, 14], [52, 14]], [[-30, 0], [-142, 0]], RAISED[view], [[172, 6], [-172, 6]]]
      : [[[-46, 6], [46, 6]], [[-22, 4], [-164, 0]], [[-36, 0], [-160, 0]], [[166, 0], [-168, 0]], [[176, 6], [-176, 6]]]
    return pose(dir, size, { face, lean, legs, up, arms: arms[i], tool: tools[i], toolBehind: front ? i >= 2 && !can : i < 1 })
  }
  const fishing = (dir, size, i) => {
    const view = parts[dir].view
    if ((dir === '6' || dir === '7') && i >= 2) return act('fish', size, i === 2 ? 5 : i === 4 ? 2 : 0)
    if (view === 'side') return pose(dir, size, { arms: [[-80, 0], [-70, 0]], up: 0, tool: ['rod', 60, -190, i === 0 ? 10 : i === 1 ? -30 : 62, 0.9], toolBehind: dir === '5' })
    if (view === 'front') return pose(dir, size, { arms: [[-42, 0], [42, 0]], up: 3, tool: ['rod', 0, -160, i < 2 ? 30 - i * 40 : 120, 0.8] })
    return pose(dir, size, { arms: [[-22, 10], [22, 10]], up: 2, toolBehind: true, tool: ['rod', 34, -190, i < 2 ? 30 - i * 30 : 20, 0.9] })
  }
  const CARRY = { front: [[158, 0, 0.95], [-158, 0, 0.95]], back: [[158, 0, 0.95], [-158, 0, 0.95]], side: [[-160, 0, 1], [-172, 0, 1]] }
  const bend = (name) => (dir, size, i) => {
    const view = parts[dir].view
    const k = [0.4, 1, 1, 0.3][i]
    if (dir === '6' || dir === '7') return i === 0 || i === 3 ? pose(dir, size, { arms: [[-40, 0], [-34, 0]], up: 12, lean: 12 }) : act(name, size)
    if (view === 'side') return pose(dir, size, { arms: [[-48 * k, 0], [-44 * k, 0]], up: 24 * k, lean: 16 * k })
    return pose(dir, size, { arms: [[-36 * k, 0], [36 * k, 0]], up: 30 * k })
  }
  const CLIPS = [
    ['idle', 2, 1.4, true, (d, s, i) => pose(d, s, { up: i * 6 })],
    ['walk', 6, 9, true, (d, s, i) => step(d, s, i, 6, false)],
    ['run', 6, 13, true, (d, s, i) => step(d, s, i, 6, true)],
    ...['hoe', 'can', 'sickle', 'axe', 'hammer'].map((t) => [t, 6, 6 / 0.58, false, useTool(t), SWING_AT]),
    ...['hoe', 'can', 'sickle'].map((t) => [`charge-${t}`, 5, 1, false, charging(t)]),
    ['harvest', 4, 4 / 0.58, false, bend('harvest')],
    ['gift', 3, 5, false, (d, s, i) => (d === '6' || d === '7' ? act('gift', s, i === 0 ? 5 : 0) : pose(d, s, { arms: parts[d].view === 'side' ? [[-70, 0], [-64, 0]] : [[-46, 6], [46, 6]], up: i === 1 ? 4 : 0 }))],
    ['fish', 5, 6, false, fishing],
    ['carry', 2, 1.4, true, (d, s, i) => pose(d, s, { up: i * 6, arms: CARRY[parts[d].view] })],
    ['carrywalk', 6, 9, true, (d, s, i) => step(d, s, i, 6, false, { arms: CARRY[parts[d].view] })],
    ['lift', 3, 9, false, (d, s, i) => (i < 2 ? bend('harvest')(d, s, [1, 0][i]) : pose(d, s, { arms: CARRY[parts[d].view], up: -4 }))],
    ['pet', 4, 6, true, (d, s, i) => (d === '6' || d === '7' ? act('pet', s, i % 2 ? 5 : 0) : bend('harvest')(d, s, i % 2 ? 1 : 2))],
    ['tired', 2, 2.2, true, (d, s, i) => (d === '4' || d === '5' ? pose(d, s, { up: 12 + i * 7, lean: d === '5' ? 8 : 0 }) : act('tired', s, i * 7))],
    ['sleep', 2, 0.8, true, (d, s, i) => act('sleep', s, i * 6)],
  ]

  // ---------- ย่อเป็นพิกเซลจริง ----------
  const shrink = () => {
    const p = g.getImageData(0, 0, BIG, BIG).data
    const out = new Uint8ClampedArray(CELL * CELL * 4)
    for (let y = 0; y < CELL; y++)
      for (let x = 0; x < CELL; x++) {
        let r = 0, gg = 0, b = 0, w = 0, a = 0, n = 0
        const cx = (x + 0.5) * K, cy = (y + 0.5) * K
        for (let sy = Math.max(0, Math.floor(y * K)); sy < Math.min(BIG, (y + 1) * K); sy++)
          for (let sx = Math.max(0, Math.floor(x * K)); sx < Math.min(BIG, (x + 1) * K); sx++) {
            const i = (sy * BIG + sx) * 4
            n++
            const al = p[i + 3] / 255
            a += al
            // เน้นจุดกลางช่อง: คมกว่าเฉลี่ยเท่ากัน
            const k = al * (1.6 - Math.max(Math.abs(sx + 0.5 - cx), Math.abs(sy + 0.5 - cy)) / (K / 2))
            r += p[i] * k; gg += p[i + 1] * k; b += p[i + 2] * k; w += k
          }
        if (a < n * 0.5) continue
        const o = (y * CELL + x) * 4
        // เพิ่มคอนทราสต์เล็กน้อยชดเชยการเฉลี่ย แล้วปัดเป็นขั้นสี
        const f = (v) => Math.round(Math.min(255, Math.max(0, (v / w - 118) * 1.1 + 120)) / 10) * 10
        out[o] = f(r); out[o + 1] = f(gg); out[o + 2] = f(b); out[o + 3] = 255
      }
    // เศษเงาจากภาพต้นฉบับที่หลุดจากตัว
    const seen = new Uint8Array(CELL * CELL)
    for (let s = 0; s < CELL * CELL; s++) {
      if (seen[s] || !out[s * 4 + 3]) continue
      const comp = [s]
      seen[s] = 1
      for (let k = 0; k < comp.length; k++) for (const j of [comp[k] - 1, comp[k] + 1, comp[k] - CELL, comp[k] + CELL]) if (j >= 0 && j < CELL * CELL && !seen[j] && out[j * 4 + 3]) { seen[j] = 1; comp.push(j) }
      if (comp.length < 26) for (const i of comp) out[i * 4 + 3] = 0
    }
    const solid = Uint8Array.from({ length: CELL * CELL }, (_, i) => (out[i * 4 + 3] ? 1 : 0))
    for (let i = 0; i < CELL * CELL; i++) {
      if (solid[i]) continue
      const x = i % CELL
      if ((x > 0 && solid[i - 1]) || (x < CELL - 1 && solid[i + 1]) || solid[i - CELL] || solid[i + CELL]) out.set([44, 20, 18, 255], i * 4)
    }
    return new ImageData(out, CELL, CELL)
  }

  // แผ่นภาพพับเป็นแถบละ 32 เฟรม (8 แถวทิศต่อแถบ): ไม่เกิน 4096 px ที่มือถือรับได้ทุกเครื่อง
  const cols = 32
  const banks = Math.ceil(CLIPS.reduce((n, c) => n + c[1], 0) / cols)
  const result = []
  for (const size of [null, 'medium', 'large']) {
    const sheet = canvas(cols * CELL, banks * 8 * CELL)
    const sg = sheet.getContext('2d')
    const meta = {}
    let col = 0
    for (const [name, frames, fps, loop, fn, at] of CLIPS) {
      meta[name] = { col, frames, fps, loop, ...(at && { at }) }
      for (const dir of ['0', '7', '6', '5', '4'])
        for (let i = 0; i < frames; i++) {
          g.clearRect(0, 0, BIG, BIG)
          fn(dir, size, i)
          const tile = canvas(CELL, CELL)
          tile.getContext('2d').putImageData(shrink(), 0, 0)
          const [bx, by] = [(col + i) % cols, Math.floor((col + i) / cols) * 8]
          sg.drawImage(tile, bx * CELL, (by + +dir) * CELL)
          const twin = { 7: 1, 6: 2, 5: 3 }[dir]
          if (twin === undefined) continue
          sg.save()
          sg.translate((bx + 1) * CELL, (by + twin) * CELL)
          sg.scale(-1, 1)
          sg.drawImage(tile, 0, 0)
          sg.restore()
        }
      col += frames
    }
    result.push({ id: size ? `player-${size}` : 'player', url: sheet.toDataURL('image/webp', 1), meta: { id: size ? `player-${size}` : 'player', cell: CELL, cols, rows: banks * 8, directions: 8, feet: FEET, clips: meta, height: HEIGHT } })
    if (size === 'large' || !size) {
      const v = canvas(1800, 1000)
      v.className = 'v'
      const vg = v.getContext('2d')
      vg.imageSmoothingEnabled = false
      const show = size ? [['idle', 0], ['walk', 0], ['walk', 2], ['hoe', 1], ['hoe', 2], ['carry', 0], ['tired', 0]] : [['idle', 0], ['walk', 0], ['walk', 1], ['walk', 3], ['walk', 4], ['run', 0], ['run', 3], ['hoe', 0], ['hoe', 1], ['hoe', 2], ['can', 2], ['axe', 1], ['sickle', 2], ['harvest', 1], ['fish', 3], ['carry', 0], ['gift', 1], ['pet', 0], ['tired', 0], ['sleep', 0]]
      show.forEach(([n, f], i) => [0, 7, 6, 5, 4].forEach((dir, r) => vg.drawImage(sheet, ((meta[n].col + f) % cols) * CELL, (dir + Math.floor((meta[n].col + f) / cols) * 8) * CELL, CELL, CELL, i * 88 - 16, r * 196 - 30, CELL * 1.9, CELL * 1.9)))
      document.body.append(v)
    }
  }
  return result
}, images)
for (const s of sheets) {
  const bytes = Buffer.from(s.url.split(',')[1], 'base64')
  const out = new URL(`../assets/actors/${s.id}`, import.meta.url)
  writeFileSync(new URL(out + '.webp'), bytes)
  writeFileSync(new URL(out + '.json'), JSON.stringify(s.meta) + '\n')
  console.log(s.id, `${s.meta.cols} เฟรม × 8 ทิศ`, `${(bytes.length / 1024).toFixed(0)} KB`)
}
if (preview) {
  await page.locator('.v').nth(0).screenshot({ path: preview })
  await page.locator('.v').nth(1).screenshot({ path: preview.replace('.png', '-large.png') })
}
await browser.close()
