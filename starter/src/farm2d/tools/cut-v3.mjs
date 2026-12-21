// ชิ้นงานที่ตัดจากฉาก v3 ที่เจ้าของเกมอนุมัติ (2d-v3/scenes) — มาก่อนชิ้นชื่อเดียวกันใน cut-manifest.mjs (2d/ = ของชั่วคราว)
// และช่องสำหรับไฟล์ที่ GPT จะวาดเพิ่ม: วางภาพเดี่ยวชื่อเดียวกับช่องไว้ใต้ 2d-v3/ แล้วรัน cut.mjs ใหม่ ภาพนั้นแทนที่ทันที
const M = 'M'
const S = 0.267 // ผู้เล่นในฉากสูง 240 px = 64 px ในเกม
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

/** โฟลเดอร์ที่ค้นหาภาพเดี่ยว <ช่อง>.png (พื้นขาวหรือโปร่งก็ได้ ขนาดเท่าไรก็ได้ ระบบย่อให้สูงเท่า SLOT_HEIGHT หรือเท่าชิ้นเดิม) */
export const SWAP_DIRS = ['buildings', 'props', 'nature', 'plants', 'crops', 'tiles', 'farm', 'objects'].map((d) => `2d-v3/${d}/`)
/** ช่องที่ใช้ภาพเดี่ยวชื่ออื่น: ช่อง → ไฟล์ใต้ 2d-v3/ และความกว้างในเกม (px; 32 = 1 ม.) */
export const SLOTS_V3 = {
  'house-1': { file: 'buildings/building-playerhouse-1.png', width: 340 },
  'house-2': { file: 'buildings/building-playerhouse-2.png', width: 340 },
  'house-3': { file: 'buildings/building-playerhouse-3.png', width: 350 },
  barn: { file: 'buildings/building-barn-1.png', width: 300 },
  coop: { file: 'buildings/building-coop-1.png', width: 132 },
  gatehut: { file: 'buildings/building-gatehut.png', width: 214 },
  doghouse: { file: 'buildings/building-doghouse.png', width: 72 },
  fishpond: { file: 'buildings/building-fishpond.png', width: 184 },
  dock: { file: 'buildings/building-dock.png', width: 132, holes: true },
}
/** แผ่น 4 ช่อง → ชิ้นชื่อ <ช่อง>@0..3 · cells = ช่องที่ใช้ตามลำดับ (ต้นไม้/พุ่ม/ดอก: ใบไม้ผลิ ร้อน ใบไม้ร่วง หนาว) · split = สัดส่วนความสูงที่พุ่มไหวได้ */
const S4 = [0, 1, 2, 3]
export const SHEETS_V3 = {
  // ต้นคูนยักษ์แยกไฟล์ต่อฤดู (ในภาพมีผู้เล่นยืนเทียบขนาดทางซ้าย ตัดออกด้วย cropX) — สูงราว 4 เท่าผู้เล่น
  koon: { files: ['spring', 'summer', 'autumn', 'winter'].map((s) => `props/trees-kun-${s}.png`), cropX: 118, width: 470, split: 0.66 },
  mango: { file: 'props/trees-mango.png', grid: [2, 2], join: 12, cropX: 130, cells: S4, width: 190, split: 0.62 },
  coconut: { file: 'props/trees-coconut.png', grid: [2, 2], join: 12, cropX: 130, cells: S4, width: 180, split: 0.5 },
  bamboo: { file: 'props/trees-bamboo.png', grid: [2, 2], join: 12, cropX: 130, cells: S4, width: 186, split: 0.7 },
  nipa: { file: 'props/trees-nipa.png', grid: [2, 2], join: 12, cropX: 130, cells: S4, width: 178, split: 0.7 },
  'bush-flower': { file: 'props/bushes-flowering.png', cells: S4, width: 62 },
  'bush-green': { file: 'props/bushes-green.png', cells: S4, width: 58 },
  wild: { file: 'props/flowers-wild.png', cells: S4, width: 52 },
  lotus: { file: 'props/flowers-lotus.png', cells: S4, width: 50 },
  fence: { file: 'props/fences-wood.png', cells: S4, width: 78 },
  bridge: { file: 'props/farm-bridge.png', cells: [0], width: 196 },
  boat: { file: 'props/farm-boat.png', cells: [1], width: 118 },
  shipbox: { file: 'props/farm-shipping-box.png', cells: [0, 2], width: 46 },
  mailbox: { file: 'props/farm-mailbox.png', cells: [1], width: 34 },
  hay: { file: 'props/farm-hay.png', cells: [0, 1], width: 60 },
  logs: { file: 'props/farm-logs.png', cells: [1, 0], width: 54 },
  'debris-weed': { file: 'props/debris-weeds.png', cells: S4, width: 28 },
  'debris-stone': { file: 'props/debris-rock.png', cells: S4, width: 24 },
  'debris-twig': { file: 'props/debris-branch.png', cells: S4, width: 32 },
  'debris-stump': { file: 'props/debris-stump.png', cells: S4, width: 38 },
  'debris-boulder': { file: 'props/debris-boulder.png', cells: S4, width: 42 },
}
/** พืช 23 ชนิด แผ่นละ 6 ช่อง: งอก ต้นอ่อน โต สุก ตอ (และผล ใช้เป็นไอคอน) — ย่อเท่ากันทั้งแผ่น ให้ต้นสุกกว้างไม่เกิน 43 px */
export const CROP_IDS = ['radish', 'morningglory', 'cucumber', 'cabbage', 'strawberry', 'chili', 'tomato', 'corn', 'watermelon', 'pumpkin', 'eggplant', 'lemongrass', 'carrot', 'yam', 'spinach', 'fodder', 'kumquat', 'marigold', 'zinnia', 'jasmine', 'sunflower', 'butterflypea', 'ixora']
for (const id of CROP_IDS) SHEETS_V3[`plant-${id}`] = { file: `props/crops-${id}.png`, grid: [6, 1], cells: [0, 1, 2, 3, 4], scale: 1 / 5.4, fit: [3, 43] }
/** ของแต่งพื้น 14 ชิ้น: กอหญ้า ดอกขาว ดอกชมพู แผ่นหิน ใบเหลือง ใบส้ม รอยเท้า รอยไก่ รอยหมา เมล็ด ก้อนดิน ฟาง กองฟาง ปุ๋ย */
SHEETS_V3.decor = { file: 'tiles/decor-ground.png', grid: [7, 2], cells: [...Array(14).keys()], scale: 1 / 6.4 }
SHEETS_V3.small = { file: 'tiles/decor-ground.png', grid: [7, 2], cells: [4, 5, 6, 7, 8], scale: 1 / 13 }
/** ชิ้นที่ตัดจากฉากหรือจาก 2d/ ที่เลิกใช้แล้วเพราะมีภาพเดี่ยว v3 แทน */
export const RETIRED = ['house', 'watergate', 'palm-a', 'tree-yellow', 'tree-small', 'bridge-h', 'bridge-h.front', 'bush-pink', 'bush-pink2', 'lotus-a', 'lotus-b', 'crop-cabbage', 'crop-eggplant', 'crop-corn', 'crop-tomato', ...Object.keys(SHEETS_V3)]
export const SLOT_HEIGHT = { house: 250, barn: 230, coop: 160, gatehut: 150, koon: 236 }

export const SOURCES_V3 = { M: '2d-v3/scenes/zone-a-farm-morning.png' }

const SAND = ['v3sand']
export const CUTS_V3 = [
  // ต้นคูน: ลำต้นจากฉาก พุ่มดอกเก็บเฉพาะช่อเหลืองกับเงาระหว่างช่อ แล้วต่อยอดด้วยพุ่มเดียวกันซ้อนขึ้นไป (ภาพต้นฉบับถูกขอบจอตัด)
  {
    name: 'koon', src: M, scale: 0.36, anchor: [432, 388], split: 262, keep: 'blossom', close: 13,
    poly: [[92, 0], [760, 0], [760, 175], [560, 235], [486, 232], [476, 262], [478, 300], [496, 330], [545, 362], [545, 368], [500, 360], [506, 378], [468, 366], [446, 380], [436, 392], [420, 366], [405, 345], [388, 352], [366, 356], [332, 378], [330, 368], [350, 345], [320, 345], [385, 318], [404, 292], [416, 250], [402, 215], [330, 240], [290, 285], [240, 282], [215, 245], [92, 170]],
    trunk: [[330, 60], [625, 90], [600, 135], [545, 165], [500, 190], [486, 232], [476, 262], [478, 300], [496, 330], [545, 362], [545, 368], [500, 360], [506, 378], [468, 366], [446, 380], [436, 392], [420, 366], [405, 345], [388, 352], [366, 356], [332, 378], [330, 368], [350, 345], [320, 345], [385, 318], [404, 292], [416, 250], [402, 215], [360, 178]],
    crown: [{ dx: 10, dy: -92, sx: 0.86 }, { dx: -8, dy: -168, sx: 0.62 }],
  },
  {
    name: 'coop', src: M, scale: 0.36, anchor: [112, 428], bg: [],
    poly: [[142, 158], [262, 214], [256, 262], [252, 270], [252, 400], [238, 402], [238, 340], [188, 412], [188, 440], [165, 440], [165, 430], [30, 430], [30, 440], [18, 440], [18, 322], [0, 328], [0, 290], [40, 215]],
    // ช่อคูนที่ห้อยทับหลังคา: ถมด้วยกระเบื้องข้าง ๆ
    inpaint: [{ box: [168, 172, 262, 240], from: [150, 240, 196, 280] }, { box: [136, 150, 168, 196], from: [124, 196, 142, 222] }],
  },
  {
    name: 'umbrella', src: M, scale: S, anchor: [676, 340], bg: ['darkGreen', 'grass', 'teal'], seeds: [[600, 240], [630, 240], [720, 240], [745, 240], [690, 240], [650, 330], [710, 330], [590, 300], [765, 250]],
    poly: [[558, 188], [672, 140], [680, 140], [789, 190], [789, 212], [779, 218], [779, 312], [806, 322], [818, 352], [800, 372], [764, 376], [590, 378], [560, 366], [556, 340], [570, 318], [570, 218], [558, 212]],
  },
  { name: 'fence-post', src: M, scale: 0.29, anchor: [316, 590], poly: [[299, 503], [306, 498], [326, 498], [333, 503], [333, 516], [330, 520], [330, 594], [302, 594], [302, 520], [299, 516]], bg: [] },
  { name: 'pot-fern', src: M, scale: S, anchor: [1051, 358], poly: [[988, 230], [1020, 214], [1078, 214], [1078, 240], [1104, 252], [1098, 300], [1080, 306], [1078, 364], [1022, 364], [1020, 308], [992, 300]], bg: ['plaster', 'v3plaster'] },
  { name: 'pot-pink', src: M, scale: S, anchor: [1026, 456], poly: [[992, 396], [1012, 378], [1040, 378], [1062, 398], [1062, 418], [1050, 424], [1046, 460], [1006, 460], [1002, 426], [990, 412]], bg: [] },
  { name: 'pot-pink2', src: M, scale: S, anchor: [1466, 468], poly: [[1424, 412], [1444, 386], [1474, 380], [1504, 396], [1512, 420], [1510, 440], [1490, 446], [1486, 472], [1448, 472], [1444, 444], [1426, 430]], bg: [] },
  { name: 'bush-pink', src: M, scale: 0.29, anchor: [1354, 668], poly: [[1302, 630], [1312, 616], [1330, 596], [1358, 592], [1392, 602], [1408, 630], [1406, 650], [1386, 664], [1350, 676], [1318, 664], [1306, 646]], bg: [] },
  { name: 'bush-pink2', src: M, scale: 0.29, anchor: [950, 376], poly: [[894, 350], [900, 324], [940, 302], [972, 300], [1000, 322], [1006, 352], [996, 376], [952, 384], [912, 376], [894, 364]], bg: [] },
  { name: 'bush-yellow', src: M, scale: 0.29, anchor: [342, 334], poly: [[282, 280], [300, 256], [336, 238], [362, 246], [394, 262], [396, 290], [376, 320], [348, 336], [312, 338], [296, 324], [296, 300]], bg: ['darkGreen', 'teal'] },
  { name: 'bush-gold', src: M, scale: 0.29, anchor: [184, 640], poly: [[140, 592], [158, 580], [186, 580], [212, 588], [226, 606], [216, 632], [196, 644], [168, 644], [152, 630], [142, 612]], bg: ['v3grass'] },
  { name: 'rock-b', src: M, scale: 0.29, anchor: [108, 652], poly: [[62, 642], [80, 614], [108, 606], [134, 608], [152, 638], [150, 654], [120, 664], [74, 660]], bg: ['v3grass'] },
  { name: 'rock-a', src: M, scale: 0.29, anchor: [388, 396], poly: [[352, 384], [366, 362], [394, 358], [414, 364], [426, 388], [410, 400], [362, 400]], bg: ['v3grass'] },
  // ของแบน: แผ่นหินทางเดิน กอหญ้า กลีบคูนร่วง
  { name: 'step-a', src: M, scale: S, anchor: [402, 562], poly: rect(362, 544, 442, 582), bg: [...SAND, 'v3grass'] },
  { name: 'step-b', src: M, scale: S, anchor: [382, 594], poly: rect(352, 580, 414, 608), bg: [...SAND, 'v3grass'] },
  { name: 'step-c', src: M, scale: S, anchor: [340, 614], poly: rect(318, 602, 362, 626), bg: [...SAND, 'v3grass'] },
  { name: 'step-d', src: M, scale: S, anchor: [1174, 496], poly: rect(1135, 478, 1214, 514), bg: SAND },
  { name: 'step-e', src: M, scale: S, anchor: [1214, 520], poly: rect(1177, 503, 1250, 536), bg: SAND },
  { name: 'step-f', src: M, scale: S, anchor: [1140, 535], poly: rect(1104, 518, 1176, 551), bg: SAND },
  { name: 'tuft-a', src: M, scale: S, anchor: [582, 550], poly: rect(536, 526, 636, 560), bg: SAND, outline: false, minIsland: 14 },
  { name: 'tuft-b', src: M, scale: S, anchor: [506, 586], poly: rect(470, 562, 546, 596), bg: SAND, outline: false, minIsland: 14 },
  { name: 'tuft-c', src: M, scale: S, anchor: [492, 680], poly: rect(454, 648, 536, 688), bg: SAND, outline: false, minIsland: 14 },
  { name: 'tuft-d', src: M, scale: S, anchor: [272, 662], poly: rect(232, 640, 312, 672), bg: SAND, outline: false, minIsland: 14 },
  { name: 'tuft-e', src: M, scale: S, anchor: [1046, 584], poly: rect(1012, 560, 1084, 592), bg: SAND, outline: false, minIsland: 14 },
  { name: 'tuft-f', src: M, scale: S, anchor: [382, 644], poly: rect(352, 626, 404, 652), bg: SAND, outline: false, minIsland: 14 },
  { name: 'fallen-a', src: M, scale: S, anchor: [576, 408], poly: rect(562, 398, 590, 416), keep: 'yellow', bg: [], outline: false },
  { name: 'fallen-b', src: M, scale: S, anchor: [598, 437], poly: rect(584, 426, 614, 446), keep: 'yellow', bg: [], outline: false },
  { name: 'lotus-a', src: M, scale: S, anchor: [1606, 640], poly: [[1566, 566], [1646, 566], [1646, 622], [1664, 640], [1658, 666], [1610, 676], [1556, 676], [1556, 652], [1510, 650], [1510, 624], [1566, 610]], bg: ['v3water'] },
  { name: 'lotus-b', src: M, scale: S, anchor: [1620, 784], poly: [[1580, 712], [1664, 712], [1664, 800], [1575, 804], [1574, 760], [1590, 756]], bg: ['v3water'] },
  { name: 'lotus-c', src: M, scale: S, anchor: [1548, 640], poly: rect(1514, 612, 1590, 652), bg: ['v3water'] },
  // พืชสุก: 1 ช่อง = 32 px
  { name: 'crop-cabbage', src: M, scale: 0.31, anchor: [120, 832], poly: [[66, 800], [72, 776], [100, 756], [140, 754], [176, 776], [180, 806], [166, 828], [130, 836], [96, 832], [72, 820]], bg: ['soil'] },
  { name: 'crop-eggplant', src: M, scale: 0.27, anchor: [442, 912], poly: [[370, 852], [380, 806], [420, 786], [452, 786], [470, 802], [510, 806], [512, 830], [496, 836], [500, 880], [486, 884], [484, 912], [462, 922], [402, 922], [392, 902], [394, 880], [372, 884]], bg: ['soil'] },
  { name: 'crop-corn', src: M, scale: 0.27, anchor: [852, 936], poly: [[762, 790], [790, 764], [826, 776], [846, 764], [872, 776], [900, 760], [912, 800], [886, 830], [900, 850], [882, 880], [872, 938], [838, 938], [800, 926], [778, 930], [782, 896], [812, 880], [772, 878], [776, 850], [800, 830], [786, 812]], bg: ['soil'] },
  { name: 'crop-tomato', src: M, scale: 0.27, anchor: [1232, 842], poly: [[1168, 818], [1168, 800], [1188, 768], [1224, 756], [1274, 758], [1288, 790], [1284, 826], [1270, 846], [1240, 852], [1196, 852], [1178, 834]], bg: ['soil'] },
  // ไก่ (หันซ้าย) สำหรับ critters.mjs
  { name: 'hen-src', src: M, scale: 0.29, anchor: [172, 502], poly: [[132, 452], [144, 430], [166, 430], [172, 452], [200, 452], [214, 480], [208, 492], [190, 500], [192, 510], [156, 510], [160, 496], [140, 482]], bg: ['soil', 'v3soil'] },
  { name: 'chick-src', src: M, scale: 0.29, anchor: [240, 506], poly: [[218, 482], [232, 472], [246, 474], [262, 484], [258, 502], [250, 512], [230, 512], [226, 500]], bg: ['soil', 'v3soil'] },
]
