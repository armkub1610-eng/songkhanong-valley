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
  // เมือง (โซน D) — ความกว้างเลือกให้ประตูสูงราว 1.1–1.3 เท่าของผู้เล่น
  'b-radio': { file: 'buildings/building-radio.png', width: 400 },
  'b-clinic': { file: 'buildings/building-clinic.png', width: 400 },
  'b-hall': { file: 'buildings/building-hall.png', width: 540 },
  'b-lab': { file: 'buildings/building-lab.png', width: 340 },
  'b-temple': { file: 'buildings/building-temple-hall.png', width: 420 },
  'b-library': { file: 'buildings/building-library.png', width: 440 },
  'b-kitchen': { file: 'buildings/building-kitchen.png', width: 360 },
  'b-florist': { file: 'buildings/building-florist.png', width: 320 },
  'b-grocery': { file: 'buildings/building-grocery.png', width: 340 },
  'b-chief': { file: 'buildings/building-chief.png', width: 440 },
  'b-smith': { file: 'buildings/building-smithy.png', width: 360 },
  'b-market': { file: 'buildings/building-market.png', width: 360 },
  'b-niam': { file: 'buildings/building-yainiam.png', width: 400 },
  'b-pier': { file: 'buildings/building-town-pier.png', width: 400, holes: true },
  // เนินไผ่ (B)
  'b-carpenter': { file: 'buildings/building-carpenter.png', width: 360 },
  'b-mine': { file: 'buildings/building-mine.png', width: 330 },
  'b-lotus': { file: 'buildings/building-lotus-pavilion.png', width: 300 },
  'b-pavilion': { file: 'buildings/building-hill-pavilion.png', width: 270 },
  'b-hotspring': { file: 'buildings/building-hot-spring.png', width: 370 },
  'b-icecave': { file: 'buildings/building-winter-mine.png', width: 300 },
  // ทุ่งสัตว์ (C)
  'b-ranch': { file: 'buildings/building-ranch.png', width: 420 },
  'b-barn2': { file: 'buildings/building-barn-2.png', width: 460 },
  'b-stable': { file: 'buildings/building-stable.png', width: 410 },
  'b-poultry': { file: 'buildings/building-poultry.png', width: 400 },
  'b-silo': { file: 'buildings/building-silo.png', width: 150 },
  'b-arena': { file: 'buildings/building-arena.png', width: 520 },
  // หาด (E)
  'b-beach': { file: 'buildings/building-beach-shop.png', width: 480 },
  'b-boat': { file: 'buildings/building-merchant-boat.png', width: 330 },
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
  'fence-white': { file: 'props/fences-white.png', cells: [0], width: 74 },
  gate: { file: 'props/fences-gate.png', grid: [6, 1], join: 12, cells: [0], width: 84 },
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
/** ภาพที่ใช้เฉพาะโซน: อยู่ใน atlas ของโซนนั้น โหลดเมื่อเข้าโซน (ที่เหลืออยู่ใน atlas รวม) */
export const ZONE_OF = {
  town: ['b-radio', 'b-clinic', 'b-hall', 'b-lab', 'b-temple', 'b-library', 'b-kitchen', 'b-florist', 'b-grocery', 'b-chief', 'b-smith', 'b-market', 'b-niam', 'b-pier', 'fountain', 'lamp-post', 'bench-v3', 'busstop', 'bike-a', 'bike-b', 'stall-pair', 'stall-table', 'stall-flower', 'stall-fruit', 'stall-sweet'],
  hill: ['b-carpenter', 'b-mine', 'b-lotus', 'b-pavilion', 'b-hotspring', 'b-icecave', 'waterfall'],
  ranch: ['b-ranch', 'b-barn2', 'b-stable', 'b-poultry', 'b-silo', 'b-arena'],
  beach: ['b-beach', 'b-boat', 'mangrove', 'egret', 'crab', 'shell-a', 'shell-b', 'shell-c', 'shell-d', 'starfish', 'coconut-basket', 'coconut-crate'],
}
export const RETIRED = ['house', 'watergate', 'palm-a', 'tree-yellow', 'tree-small', 'bridge-h', 'bridge-h.front', 'bush-pink', 'bush-pink2', 'lotus-a', 'lotus-b', 'crop-cabbage', 'crop-eggplant', 'crop-corn', 'crop-tomato', ...Object.keys(SHEETS_V3)]
export const SLOT_HEIGHT = { house: 250, barn: 230, coop: 160, gatehut: 150, koon: 236 }

export const SOURCES_V3 = { M: '2d-v3/scenes/zone-a-farm-morning.png', D3: '2d-v3/scenes/zone-d-town.png', B3: '2d-v3/scenes/zone-b-bamboo-hill.png', E3: '2d-v3/scenes/zone-e-beach.png', market: '2d-v3/buildings/building-market.png' }

const SAND = ['v3sand']
const PAVE = ['v3paving']
export const CUTS_V3 = [
  // ของในลานเมือง (ผู้เล่นในฉาก D สูง 170 px = 64 px)
  { name: 'fountain', src: 'D3', scale: 0.6, anchor: [836, 514], poly: [[572, 470], [600, 430], [636, 420], [636, 362], [662, 362], [662, 340], [688, 340], [690, 392], [780, 372], [800, 335], [872, 335], [890, 368], [984, 392], [986, 340], [1010, 340], [1010, 360], [1038, 360], [1038, 430], [1070, 432], [1102, 480], [1098, 506], [1040, 518], [1006, 520], [636, 520], [576, 502]], bg: PAVE },
  { name: 'lamp-post', src: 'D3', scale: 0.62, anchor: [1022, 514], poly: [[1022, 360], [1024, 360], [1028, 372], [1037, 380], [1038, 385], [1034, 387], [1032, 404], [1027, 409], [1028, 414], [1027, 465], [1029, 468], [1029, 480], [1031, 504], [1034, 508], [1034, 516], [1011, 516], [1011, 508], [1015, 504], [1017, 480], [1017, 468], [1019, 465], [1018, 414], [1018, 409], [1013, 404], [1012, 387], [1008, 385], [1009, 380], [1018, 372]] },
  { name: 'bench-v3', src: 'D3', scale: 0.62, anchor: [709, 514], poly: [[677, 462], [682, 462], [682, 465], [742, 465], [742, 461], [748, 461], [748, 480], [749, 492], [748, 497], [745, 500], [745, 517], [738, 517], [738, 500], [677, 500], [677, 517], [671, 517], [671, 500], [669, 492], [671, 481], [677, 479]] },
  // แผงลอยรอบลานเมือง: ร่มเหลือง-ฟ้า โต๊ะขนมร่มชมพู ซุ้มดอกไม้ (ฉาก D) และแผงผลไม้/ขนมจากภาพตลาด
  { name: 'stall-pair', src: 'D3', scale: 0.62, anchor: [462, 451], poly: [[432, 308], [441, 317], [469, 298], [503, 285], [508, 283], [512, 289], [557, 312], [578, 320], [578, 331], [574, 334], [574, 415], [569, 416], [568, 408], [541, 410], [540, 421], [532, 421], [531, 413], [517, 415], [516, 427], [507, 428], [505, 447], [494, 450], [471, 448], [460, 450], [452, 446], [447, 453], [410, 453], [405, 437], [394, 438], [385, 450], [381, 449], [380, 436], [360, 436], [358, 443], [356, 443], [357, 387], [353, 382], [354, 378], [361, 364], [358, 356], [356, 343], [394, 326], [429, 312]] },
  { name: 'stall-table', src: 'D3', scale: 0.62, anchor: [1155, 455], bg: PAVE, minIsland: 300, poly: [[1164, 318], [1201, 334], [1235, 349], [1235, 360], [1208, 365], [1206, 432], [1200, 446], [1182, 450], [1176, 456], [1144, 455], [1140, 440], [1132, 453], [1109, 453], [1108, 434], [1101, 432], [1096, 426], [1073, 425], [1072, 388], [1101, 386], [1100, 360], [1091, 356], [1090, 346], [1126, 331]] },
  { name: 'stall-flower', src: 'D3', scale: 0.58, anchor: [1216, 614], poly: [[1122, 566], [1124, 540], [1146, 520], [1150, 500], [1172, 484], [1192, 492], [1204, 506], [1230, 502], [1250, 512], [1262, 520], [1290, 524], [1310, 540], [1308, 566], [1296, 576], [1292, 598], [1256, 602], [1246, 614], [1202, 612], [1180, 600], [1160, 598], [1156, 576]] },
  { name: 'stall-fruit', src: 'market', scale: 0.175, anchor: [690, 890], poly: [[441, 302], [500, 272], [600, 252], [700, 235], [776, 208], [792, 162], [1030, 162], [932, 296], [932, 372], [955, 385], [955, 830], [862, 868], [770, 870], [740, 888], [620, 888], [560, 895], [470, 893], [440, 860], [418, 750], [462, 725], [462, 378], [441, 350]] },
  { name: 'stall-sweet', src: 'market', scale: 0.175, anchor: [1230, 894], poly: [[1034, 162], [1262, 160], [1264, 132], [1358, 130], [1362, 165], [1402, 218], [1556, 312], [1556, 376], [1490, 388], [1490, 720], [1500, 740], [1494, 868], [1440, 884], [1312, 884], [1290, 896], [1262, 896], [1258, 872], [1150, 872], [1020, 866], [1018, 888], [990, 890], [988, 860], [962, 862], [962, 760], [972, 740], [972, 690], [964, 680], [964, 386], [934, 372], [934, 300]] },
  { name: 'bike-b', src: 'D3', scale: 0.52, anchor: [551, 696], poly: [[495, 682], [497, 662], [505, 654], [501, 632], [522, 629], [527, 621], [545, 621], [546, 629], [534, 632], [533, 642], [562, 645], [556, 641], [556, 633], [577, 633], [577, 641], [568, 646], [572, 654], [588, 652], [602, 664], [606, 678], [598, 694], [582, 696], [570, 690], [548, 691], [540, 684], [534, 694], [516, 697], [500, 692]], bg: PAVE, holes: true, minIsland: 200 },
  { name: 'busstop', src: 'D3', scale: 0.62, anchor: [404, 698], poly: [[290, 560], [312, 543], [496, 543], [518, 566], [514, 580], [490, 584], [490, 702], [318, 702], [318, 584], [292, 582]], bg: PAVE },
  { name: 'bike-a', src: 'D3', scale: 0.52, anchor: [249, 694], poly: [[194, 672], [197, 660], [206, 649], [213, 647], [227, 648], [225, 625], [229, 619], [245, 618], [246, 630], [236, 632], [234, 640], [262, 640], [258, 634], [259, 631], [279, 630], [279, 636], [270, 641], [274, 651], [285, 651], [296, 656], [302, 666], [302, 680], [296, 690], [286, 695], [272, 694], [264, 688], [258, 687], [256, 692], [250, 692], [249, 686], [239, 680], [236, 690], [224, 695], [208, 695], [198, 688]], bg: PAVE, holes: true, minIsland: 200 },
  // น้ำตกพร้อมหน้าผา (ฉาก B) · ป่าโกงกาง นก ปู หอย และของหน้าร้าน (ฉาก E)
  { name: 'waterfall', src: 'B3', scale: 0.62, anchor: [390, 304], poly: [[214, 34], [226, 14], [270, 10], [276, 1], [340, 0], [360, 8], [376, 18], [382, 34], [402, 18], [424, 13], [446, 22], [458, 40], [466, 62], [468, 90], [464, 104], [482, 112], [500, 136], [506, 170], [512, 184], [524, 200], [519, 214], [532, 222], [542, 244], [545, 262], [554, 280], [552, 296], [535, 304], [352, 306], [346, 312], [264, 312], [260, 294], [272, 276], [272, 258], [258, 240], [250, 214], [238, 196], [222, 186], [212, 164], [211, 120]] },
  { name: 'mangrove', src: 'E3', scale: 0.62, anchor: [1354, 250], split: 128, crown: [{ dx: 4, dy: -62, sx: 0.84 }], bg: ['cyan'], holes: true,
    trunk: [[1296, 128], [1420, 128], [1420, 260], [1190, 260], [1190, 150], [1240, 150]],
    poly: [[1168, 24], [1180, 8], [1200, 0], [1470, 0], [1478, 26], [1486, 48], [1478, 70], [1486, 96], [1470, 116], [1466, 140], [1450, 148], [1420, 150], [1400, 168], [1440, 184], [1462, 208], [1473, 232], [1464, 238], [1446, 230], [1438, 242], [1422, 242], [1398, 246], [1386, 252], [1340, 246], [1320, 252], [1306, 242], [1290, 246], [1268, 238], [1262, 222], [1246, 226], [1236, 218], [1216, 224], [1202, 218], [1212, 196], [1232, 180], [1242, 164], [1230, 148], [1212, 150], [1208, 128], [1184, 130], [1180, 110], [1196, 94], [1192, 70], [1170, 62], [1162, 40]] },
  { name: 'egret', src: 'E3', scale: 0.46, anchor: [1368, 318], poly: [[1328, 268], [1344, 256], [1354, 255], [1358, 262], [1357, 274], [1375, 272], [1394, 290], [1392, 299], [1382, 299], [1374, 295], [1374, 316], [1376, 320], [1358, 320], [1364, 312], [1367, 295], [1352, 284], [1348, 268], [1330, 271]] },
  { name: 'crab', src: 'E3', scale: 0.46, anchor: [1525, 374], poly: [[1499, 367], [1503, 355], [1511, 350], [1510, 347], [1519, 347], [1520, 353], [1531, 353], [1534, 347], [1541, 348], [1540, 354], [1548, 358], [1551, 368], [1541, 375], [1532, 374], [1514, 375], [1504, 372]] },
  { name: 'shell-a', src: 'E3', scale: 0.32, anchor: [216, 678], poly: [[194, 670], [198, 660], [208, 655], [224, 655], [234, 661], [238, 670], [228, 680], [204, 679]] },
  { name: 'shell-b', src: 'E3', scale: 0.32, anchor: [92, 742], poly: [[65, 730], [72, 720], [84, 714], [102, 714], [114, 722], [118, 732], [104, 744], [80, 743]] },
  { name: 'shell-c', src: 'E3', scale: 0.32, anchor: [46, 764], poly: [[23, 754], [30, 743], [40, 738], [54, 739], [66, 747], [69, 757], [58, 766], [34, 765]] },
  { name: 'shell-d', src: 'E3', scale: 0.4, anchor: [289, 700], poly: [[274, 696], [276, 686], [288, 681], [300, 684], [305, 693], [296, 702], [282, 701]] },
  { name: 'starfish', src: 'E3', scale: 0.32, anchor: [192, 738], poly: [[163, 723], [182, 721], [194, 705], [199, 706], [201, 720], [221, 722], [221, 728], [206, 733], [207, 744], [200, 744], [188, 736], [168, 743], [165, 739], [174, 730]] },
  { name: 'coconut-basket', src: 'E3', scale: 0.4, anchor: [272, 522], poly: [[216, 439], [231, 437], [233, 422], [250, 415], [252, 403], [257, 414], [264, 408], [282, 407], [292, 416], [299, 420], [302, 418], [303, 426], [314, 434], [317, 449], [329, 453], [324, 500], [322, 519], [294, 526], [252, 512], [221, 498]] },
  { name: 'coconut-crate', src: 'E3', scale: 0.4, anchor: [374, 530], poly: [[326, 484], [344, 482], [342, 462], [356, 455], [370, 455], [374, 439], [386, 434], [387, 440], [380, 443], [376, 456], [386, 466], [397, 461], [411, 476], [406, 489], [421, 490], [421, 522], [358, 533], [326, 520]] },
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
