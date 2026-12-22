// ชิ้นงานที่ตัดจากฉาก v3 ที่เจ้าของเกมอนุมัติ (2d-v3/scenes) — มาก่อนชิ้นชื่อเดียวกันใน cut-manifest.mjs (2d/ = ของชั่วคราว)
// และช่องสำหรับไฟล์ที่ GPT จะวาดเพิ่ม: วางภาพเดี่ยวชื่อเดียวกับช่องไว้ใต้โฟลเดอร์ภาพ (2d-v4/ ก่อน แล้ว 2d-v3/ ตาม art-folders.json) แล้วรัน cut.mjs ใหม่ ภาพนั้นแทนที่ทันที
const M = 'M'
const S = 0.267 // ผู้เล่นในฉากสูง 240 px = 64 px ในเกม
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

/** โฟลเดอร์ที่ค้นหาภาพเดี่ยว <ช่อง>.png (พื้นขาวหรือโปร่งก็ได้ ขนาดเท่าไรก็ได้ ระบบย่อให้สูงเท่า SLOT_HEIGHT หรือเท่าชิ้นเดิม) */
export const SWAP_DIRS = ['buildings', 'props', 'nature', 'plants', 'crops', 'tiles', 'farm', 'objects']
/** ช่องที่ใช้ภาพเดี่ยวชื่ออื่น: ช่อง → ไฟล์ใต้โฟลเดอร์ภาพ และความกว้างในเกม (px; 32 = 1 ม.) */
export const SLOTS_V3 = {
  'house-1': { file: 'buildings/building-playerhouse-1.png', width: 376 },
  'house-2': { file: 'buildings/building-playerhouse-2.png', width: 404, min: 12000 },
  'house-3': { file: 'buildings/building-playerhouse-3.png', width: 436, min: 12000 },
  barn: { file: 'buildings/building-barn-1.png', width: 340 },
  coop: { file: 'buildings/building-coop-1.png', width: 132 },
  gatehut: { file: 'buildings/building-gatehut.png', width: 250 },
  doghouse: { file: 'buildings/building-doghouse.png', width: 112 },
  fishpond: { file: 'buildings/building-fishpond.png', width: 184 },
  dock: { file: 'buildings/building-dock.png', width: 132, holes: true },
  // เมือง (โซน D) — ความกว้างเลือกให้ประตูสูงราว 1.1–1.3 เท่าของผู้เล่น
  'b-radio': { file: 'buildings/building-radio.png', width: 400 },
  'b-clinic': { file: 'buildings/building-clinic.png', width: 400 },
  'b-hall': { file: 'buildings/building-hall.png', width: 540 },
  'b-lab': { file: 'buildings/building-lab.png', width: 370, min: 12000 },
  'b-temple': { file: 'buildings/building-temple-hall.png', width: 420 },
  'b-library': { file: 'buildings/building-library.png', width: 440 },
  'b-kitchen': { file: 'buildings/building-kitchen.png', width: 360, min: 12000 },
  'b-florist': { file: 'buildings/building-florist.png', width: 320 },
  'b-grocery': { file: 'buildings/building-grocery.png', width: 340,
    // ป้ายเดิมเป็นใบไม้ที่ดูเหมือนกัญชา: ถมลายไม้แล้วแปะแครอท (ไม่แก้ต้นฉบับ)
    inpaint: [{ box: [706, 118, 964, 276], from: [650, 180, 710, 272] }, { box: [796, 82, 876, 118], from: [650, 180, 710, 272] }], stamp: { file: 'props/sign-carrot.png', crop: [0, 0, 288, 288], at: [752, 94], scale: 0.6 } },
  'b-chief': { file: 'buildings/building-chief.png', width: 440 },
  'b-smith': { file: 'buildings/building-smithy.png', width: 360 },
  'b-market': { file: 'buildings/building-market.png', width: 360 },
  'b-niam': { file: 'buildings/building-yainiam.png', width: 400 },
  'b-pier': { file: 'buildings/building-town-pier.png', width: 400, holes: true },
  // เนินไผ่ (B)
  'b-carpenter': { file: 'buildings/building-carpenter.png', width: 360, min: 12000 },
  'b-mine': { file: 'buildings/building-mine.png', width: 330 },
  'b-lotus': { file: 'buildings/building-lotus-pavilion.png', width: 300 },
  'b-pavilion': { file: 'buildings/building-hill-pavilion.png', width: 270 },
  'b-hotspring': { file: 'buildings/building-hot-spring.png', width: 370, min: 12000 },
  'b-icecave': { file: 'buildings/building-winter-mine.png', width: 300 },
  // ทุ่งสัตว์ (C)
  'b-ranch': { file: 'buildings/building-ranch.png', width: 420 },
  'b-barn2': { file: 'buildings/building-barn-2.png', width: 460 },
  'b-stable': { file: 'buildings/building-stable.png', width: 410 },
  'b-poultry': { file: 'buildings/building-poultry.png', width: 400 },
  'b-silo': { file: 'buildings/building-silo.png', width: 236 },
  'b-arena': { file: 'buildings/building-arena.png', width: 520 },
  // หาด (E)
  'b-beach': { file: 'buildings/building-beach-shop.png', width: 480 },
  'b-boat': { file: 'buildings/building-merchant-boat.png', width: 330 },
}
/** แผ่น 4 ช่อง → ชิ้นชื่อ <ช่อง>@0..3 · cells = ช่องที่ใช้ตามลำดับ (ต้นไม้/พุ่ม/ดอก: ใบไม้ผลิ ร้อน ใบไม้ร่วง หนาว) · split = สัดส่วนความสูงที่พุ่มไหวได้ */
const S4 = [0, 1, 2, 3]
export const SHEETS_V3 = {
  // ต้นคูนยักษ์แยกไฟล์ต่อฤดู (ในภาพมีผู้เล่นยืนเทียบขนาดทางซ้าย ตัดออกด้วย cropX) — สูงราว 4 เท่าผู้เล่น
  koon: { files: ['spring', 'summer', 'autumn', 'winter'].map((s) => `props/trees-kun-${s}.png`), cropX: 160, width: 356, split: 0.66 },
  // ต้นเดียวกันติดแอปเปิลทอง ใช้กลางเมืองที่เดียว (make-v5.mjs)
  gold: { files: ['spring', 'summer', 'autumn', 'winter'].map((s) => `props/trees-gold-${s}.png`), cropX: 160, width: 356, split: 0.66 },
  palm: { file: 'props/trees-palm.png', grid: [4, 1], cells: S4, scale: 1 / 6, split: 0.66, clean: true },
  maple: { file: 'props/trees-maple.png', grid: [4, 1], cells: S4, scale: 1 / 6, split: 0.66, clean: true },
  // ต้นไม้วาดเอง 4 ชนิด (make-trees.mjs): พื้นโปร่งอยู่แล้ว ห้ามลบสีขาวในภาพ (เปลือกเบิร์ช หิมะ ดอกแอปเปิล)
  apple: { file: 'props/trees-apple.png', grid: [4, 1], cells: S4, scale: 1 / 6, split: 0.66, clean: true },
  pine: { file: 'props/trees-pine.png', grid: [4, 1], cells: S4, scale: 1 / 6, split: 0.66, clean: true },
  willow: { file: 'props/trees-willow.png', grid: [4, 1], cells: S4, scale: 1 / 6, split: 0.66, clean: true },
  birch: { file: 'props/trees-birch.png', grid: [4, 1], cells: S4, scale: 1 / 6, split: 0.66, clean: true },
  blossom: { file: 'props/trees-blossom.png', grid: [2, 2], join: 12, cropX: 130, cells: S4, width: 176, split: 0.66 },
  'bush-flower': { file: 'props/bushes-flowering.png', grid: [4, 1], cells: S4, scale: 1 / 6, clean: true },
  'bush-green': { file: 'props/bushes-green.png', grid: [4, 1], cells: S4, scale: 1 / 6, clean: true },
  wild: { file: 'props/flowers-wild.png', grid: [4, 1], cells: S4, scale: 1 / 6, clean: true },
  lotus: { file: 'props/flowers-lotus.png', cells: S4, width: 50 },
  fence: { file: 'props/fences-wood.png', grid: [4, 1], cells: S4, scale: 1 / 6, clean: true },
  'fence-white': { file: 'props/fences-white.png', grid: [1, 1], cells: [0], scale: 1 / 6, clean: true },
  gate: { file: 'props/fences-gate.png', grid: [1, 1], cells: [0], scale: 1 / 6, clean: true },
  bridge: { file: 'props/farm-bridge.png', grid: [1, 1], cells: [0], scale: 1 / 6, clean: true },
  boat: { file: 'props/farm-boat.png', cells: [1], width: 118 },
  shipbox: { file: 'props/farm-shipping-box.png', cells: [0, 2], width: 46 },
  mailbox: { file: 'props/farm-mailbox.png', cells: [1], width: 34 },
  hay: { file: 'props/farm-hay.png', cells: [0, 1], width: 60 },
  logs: { file: 'props/farm-logs.png', cells: [1, 0], width: 54 },
  'debris-weed': { file: 'props/debris-weeds.png', cells: S4, width: 28 },
  'debris-stone': { file: 'props/debris-rock.png', grid: [4, 1], cells: S4, scale: 1 / 6, clean: true },
  'debris-twig': { file: 'props/debris-branch.png', cells: S4, width: 32 },
  'debris-stump': { file: 'props/debris-stump.png', cells: S4, width: 38 },
  'debris-boulder': { file: 'props/debris-boulder.png', grid: [4, 1], cells: S4, scale: 1 / 6, clean: true },
}
/** พืช 23 ชนิด แผ่นละ 6 ช่อง: งอก ต้นอ่อน โต สุก ตอ (และผล ใช้เป็นไอคอน) — ย่อเท่ากันทั้งแผ่น ให้ต้นสุกกว้างไม่เกิน 43 px */
export const CROP_IDS = ['radish', 'morningglory', 'cucumber', 'cabbage', 'strawberry', 'chili', 'tomato', 'corn', 'watermelon', 'pumpkin', 'eggplant', 'lemongrass', 'carrot', 'yam', 'spinach', 'fodder', 'kumquat', 'marigold', 'zinnia', 'jasmine', 'sunflower', 'butterflypea', 'ixora']
for (const id of CROP_IDS) SHEETS_V3[`plant-${id}`] = { file: `props/crops-${id}.png`, grid: [6, 1], cells: [0, 1, 2, 3, 4], scale: 1 / 6, clean: true }
/** องุ่นบนค้างไม้ (make-wine.mjs วาดที่ 1 พิกเซลเกม = 6 px): ต้นกล้า โต ออกดอก สุก เหี่ยว */
/** เป็ด (make-ducks.mjs): 0–3 ว่าย 4–5 มุดหากิน */
// ของตกแต่งงานเทศกาล (make-festival.mjs) ช่องละฤดู
for (const n of ['flags', 'post', 'stage']) SHEETS_V3[`fest-${n}`] = { file: `props/fest-${n}.png`, grid: [4, 1], cells: S4, scale: 1 / 6, clean: true }
for (const n of ['hedge', 'planter', 'arch', 'leafpile', 'clover', 'dune', 'beachvine']) SHEETS_V3[n] = { file: `props/${n}.png`, grid: [4, 1], cells: S4, scale: 1 / 6, clean: true }
SHEETS_V3.cliff = { file: 'props/cliff.png', grid: [4, 1], cells: S4, scale: 1 / 6, clean: true, outline: false } // หน้าผา v5 ช่องละฤดู
SHEETS_V3.duck = { file: 'props/ducks.png', grid: [6, 1], cells: [0, 1, 2, 3, 4, 5], scale: 1 / 6, clean: true }
SHEETS_V3['plant-grape'] = { file: 'props/crops-grape.png', grid: [6, 1], cells: [0, 1, 2, 3, 4], scale: 1 / 6 }
/** ของแต่งพื้น 14 ชิ้น: กอหญ้า ดอกขาว ดอกชมพู แผ่นหิน ใบเหลือง ใบส้ม รอยเท้า รอยไก่ รอยหมา เมล็ด ก้อนดิน ฟาง กองฟาง ปุ๋ย */
SHEETS_V3.decor = { file: 'tiles/decor-ground.png', grid: [7, 2], cells: [...Array(14).keys()], scale: 1 / 6.4 }
SHEETS_V3.small = { file: 'tiles/decor-ground.png', grid: [7, 2], cells: [4, 5, 6, 7, 8], scale: 1 / 13 }
/** ชิ้นที่ตัดจากฉากหรือจาก 2d/ ที่เลิกใช้แล้วเพราะมีภาพเดี่ยว v3 แทน */
/** ภาพที่ใช้เฉพาะโซน: อยู่ใน atlas ของโซนนั้น โหลดเมื่อเข้าโซน (ที่เหลืออยู่ใน atlas รวม) */
export const ZONE_OF = {
  town: ['b-radio', 'b-clinic', 'b-hall', 'b-lab', 'b-temple', 'b-library', 'b-kitchen', 'b-florist', 'b-grocery', 'b-smith', 'b-niam', 'busstop', 'bike-a', 'bike-b', 'stall-pair', 'stall-table', 'stall-flower', 'gold'],
  plaza: ['b-chief', 'b-market', 'fountain', 'stage-small', 'stall-fruit', 'stall-sweet', 'medallion', 'balustrade'],
  forest: ['b-carpenter', 'leafpile', 'mushrooms'],
  mountain: ['b-lotus', 'b-pavilion', 'b-icecave', 'telescope', 'moonstone', 'cairn', 'cliff'],
  hill: ['b-mine', 'b-hotspring', 'waterfall', 'footbath'],
  ranch: ['b-ranch', 'b-barn2', 'b-stable', 'b-poultry', 'b-silo', 'b-arena', 'clover', 'trough'],
  room: ['r-bed', 'r-nightstand', 'r-shelf', 'r-fridge', 'r-stovetop', 'r-table', 'r-tv', 'r-lantern', 'r-calendar', 'r-window', 'r-kitchenwall', 'r-flowerpot', 'r-mat', 'r-slippers', 'r-stove', 'r-diner', 'r-crates-a', 'r-crates-b', 'r-jars', 'r-flowers', 'r-garlands', 'r-lotus-stand', 'r-forge', 'r-anvil', 'r-toolwall', 'r-coal', 'r-grind', 'r-workbench', 'r-planks', 'r-lumber', 'r-saws', 'r-sacks', 'r-feed', 'r-cans', 'r-medshelf', 'r-bar', 'r-counter', 'r-cafe', 'r-altar', 'r-books', 'r-studio', 'r-ward', 'r-cross', 'r-nests', 'r-eggs'],
  beach: ['b-beach', 'b-boat', 'b-pier', 'duck', 'crab', 'shell-a', 'shell-b', 'shell-c', 'shell-d', 'starfish', 'coconut-basket', 'surfboard', 'towel', 'sandcastle', 'net-rack', 'palm', 'dune', 'beachvine'],
}
/** ชิ้นใหม่ที่ไม่มีของเดิมให้แทน (ไฟล์ใน art-made/props) → ความสูงในเกม (px) */
export const EXTRA = { 'wine-cellar': 162, 'wine-barrel-empty': 44, 'wine-barrel-aging': 52, 'wine-barrel-ready': 51, 'hive-straw': 42, 'hive-box': 52, barrel: 30, 'barrel-flower': 54, lupine: 36, daisy: 24, cattail: 46, snapdragon: 28, hydrangea: 38,
  sacks: 48, 'grain-sacks': 44, 'barrel-sun': 54, 'crate-apple': 42, picnic: 52, 'flower-cart': 74, surfboard: 62, scarecrow: 60, hives: 52, 'chop-block': 38, 'log-pile': 48, 'hay-stack': 50, 'milk-can': 32, 'lamp-wood': 92, wheel: 42 }
/** ชิ้นวาดเองขนาดจริง (1 พิกเซลเกม = 6 px พื้นโปร่ง จาก make-*.mjs): ย่อตรงๆ ไม่ลบสีขาวในภาพ */
export const MADE = ['r-altar', 'r-garlands', 'r-lotus-stand', 'coconut-crate', 'busstop', 'bike-a', 'bike-b', 'waterfall',
  'r-table', 'r-diner', 'r-shelf', 'r-nightstand', 'r-counter', 'r-bar', 'r-cafe', 'r-forge', 'r-anvil', 'r-coal', 'r-grind', 'r-toolwall', 'r-saws', 'r-workbench', 'r-planks', 'r-lumber', 'r-jars', 'r-medshelf', 'r-books', 'r-kitchenwall', 'r-calendar', 'r-studio', 'r-ward', 'r-flowers', 'r-sacks', 'r-feed', 'r-cans', 'r-nests', 'r-eggs', 'r-flowerpot',
  'stall-flower', 'pot-pink', 'pot-pink2', 'pot-fern', 'rock-a', 'rock-b', 'bush-yellow', 'bush-gold', 'step-a', 'step-b', 'step-c', 'step-d', 'step-e', 'step-f', 'fence-post', 'bridge-v', 'stairs', 'notice-board', 'stage-small',
  'signpost', 'medallion', 'balustrade', 'stone-lantern', 'footbath', 'mushrooms', 'telescope', 'cairn', 'moonstone', 'trough', 'towel', 'sandcastle', 'net-rack']
export const RETIRED = ['egret', 'mangrove', 'fallen-a', 'fallen-b', 'house', 'watergate', 'palm-a', 'tree-yellow', 'tree-small', 'bridge-h', 'bridge-h.front', 'bush-pink', 'bush-pink2', 'lotus-a', 'lotus-b', 'crop-cabbage', 'crop-eggplant', 'crop-corn', 'crop-tomato', ...Object.keys(SHEETS_V3)]
export const SLOT_HEIGHT = {
  house: 250, barn: 230, coop: 160, gatehut: 150, koon: 236,
  // ชิ้นใน art-made ที่สัดส่วนต่างจากของเดิม
  'r-tv': 54, 'r-stove': 44, 'r-stovetop': 48, 'r-fridge': 64, 'r-lantern': 30, 'r-slippers': 11, 'r-crates-a': 50, 'r-crates-b': 56,
  fountain: 116, 'lamp-post': 104, 'stall-table': 112, 'stall-fruit': 134, 'stall-pair': 158, 'stall-sweet': 134, umbrella: 88, 'coconut-basket': 26, starfish: 11, 'shell-b': 10,
}

/** ภาพที่ตัดตามพิกัด: เจาะจง 2d-v3 เสมอ เพราะพิกัดใช้กับภาพใหม่ไม่ได้ — จะเปลี่ยนชิ้นไหนให้วางภาพเดี่ยว <ชื่อชิ้น>.png (ดูรายชื่อ: npm run art:status) */
export const SOURCES_V3 = { M: '2d-v3/scenes/zone-a-farm-morning.png', D3: '2d-v3/scenes/zone-d-town.png', B3: '2d-v3/scenes/zone-b-bamboo-hill.png', E3: '2d-v3/scenes/zone-e-beach.png', H: '2d-v3/scenes/house-interior.png',
  // ของในร้าน: ตัดจากภาพอาคารความละเอียดเต็ม
  'kitchen': '2d-v3/buildings/building-kitchen.png', 'grocery': '2d-v3/buildings/building-grocery.png', 'florist': '2d-v3/buildings/building-florist.png', 'smithy': '2d-v3/buildings/building-smithy.png', 'carpenter': '2d-v3/buildings/building-carpenter.png', 'ranch': '2d-v3/buildings/building-ranch.png', 'beach-shop': '2d-v3/buildings/building-beach-shop.png', 'temple-hall': '2d-v3/buildings/building-temple-hall.png', 'library': '2d-v3/buildings/building-library.png', 'radio': '2d-v3/buildings/building-radio.png', 'clinic': '2d-v3/buildings/building-clinic.png', 'poultry': '2d-v3/buildings/building-poultry.png', market: '2d-v3/buildings/building-market.png' }

const SAND = ['v3sand']
const PAVE = ['v3paving']
export const CUTS_V3 = [
  // ภายในอาคาร: เฟอร์นิเจอร์จากฉากบ้าน (ผู้เล่นในฉากสูง 280 px) และของเฉพาะร้านจากภาพหน้าอาคาร
  { name: 'r-bed', src: 'H', scale: 0.236, anchor: [319, 490], poly: [[197, 404], [215, 360], [246, 304], [246, 232], [254, 227], [264, 238], [300, 226], [345, 223], [385, 231], [422, 238], [430, 227], [440, 234], [440, 330], [434, 366], [418, 400], [418, 488], [400, 490], [396, 470], [218, 466], [212, 472], [199, 472]], bg: [] },
  { name: 'r-nightstand', src: 'H', scale: 0.236, anchor: [499, 410], poly: [[450, 310], [474, 304], [478, 292], [466, 288], [449, 276], [452, 240], [480, 228], [520, 230], [548, 248], [546, 276], [516, 292], [522, 304], [547, 310], [547, 408], [532, 410], [530, 382], [466, 382], [464, 410], [452, 410]], bg: [] },
  { name: 'r-shelf', src: 'H', scale: 0.236, anchor: [818, 404], poly: [[644, 304], [684, 300], [684, 266], [700, 260], [764, 262], [768, 300], [868, 302], [858, 280], [870, 250], [910, 240], [950, 245], [976, 270], [974, 296], [991, 304], [990, 330], [986, 404], [975, 404], [972, 390], [660, 390], [658, 404], [646, 404]], bg: [] },
  { name: 'r-fridge', src: 'H', scale: 0.236, anchor: [1128, 411], poly: [[1072, 196], [1080, 184], [1174, 182], [1183, 196], [1183, 410], [1074, 411]], bg: [] },
  { name: 'r-stovetop', src: 'H', scale: 0.236, anchor: [1335, 412], poly: [[1187, 310], [1194, 300], [1192, 262], [1206, 250], [1220, 244], [1234, 250], [1246, 262], [1246, 300], [1256, 288], [1280, 284], [1276, 268], [1300, 254], [1325, 254], [1344, 268], [1342, 286], [1360, 292], [1424, 290], [1420, 262], [1436, 252], [1452, 262], [1454, 288], [1476, 294], [1482, 306], [1482, 412], [1188, 412]], bg: [] },
  { name: 'r-table', src: 'H', scale: 0.236, anchor: [1287, 702], poly: [[1097, 530], [1103, 466], [1118, 460], [1138, 464], [1148, 540], [1176, 538], [1177, 490], [1236, 487], [1228, 466], [1240, 440], [1280, 430], [1322, 442], [1336, 464], [1324, 487], [1396, 488], [1399, 540], [1418, 532], [1424, 466], [1438, 460], [1454, 468], [1448, 526], [1476, 530], [1470, 688], [1452, 688], [1452, 660], [1402, 660], [1388, 662], [1386, 702], [1368, 702], [1364, 616], [1210, 616], [1206, 702], [1188, 702], [1186, 660], [1120, 656], [1118, 688], [1104, 688]], bg: [] },
  { name: 'r-tv', src: 'H', scale: 0.236, anchor: [232, 776], poly: [[82, 632], [106, 622], [100, 586], [106, 556], [130, 544], [156, 558], [158, 488], [304, 455], [308, 520], [320, 512], [345, 514], [374, 542], [356, 560], [358, 582], [397, 574], [397, 656], [392, 686], [374, 684], [370, 670], [212, 722], [196, 730], [194, 776], [110, 776], [104, 728], [66, 690], [70, 656], [92, 646]], bg: [] },
  { name: 'r-lantern', src: 'H', scale: 0.236, anchor: [345, 184], poly: [[339, 30], [351, 30], [354, 92], [382, 114], [384, 144], [362, 168], [350, 184], [341, 184], [330, 168], [308, 146], [306, 115], [334, 92]], bg: [] },
  { name: 'r-calendar', src: 'H', scale: 0.236, anchor: [504, 213], poly: [[456, 122], [480, 112], [503, 94], [528, 112], [551, 120], [551, 213], [457, 213]], bg: [] },
  { name: 'r-window', src: 'H', scale: 0.236, anchor: [837, 285], poly: [[605, 79], [1069, 79], [1069, 96], [1056, 100], [1063, 240], [1063, 285], [1019, 285], [1014, 240], [652, 240], [650, 285], [607, 285], [612, 190], [616, 98], [605, 95]], bg: [] },
  { name: 'r-kitchenwall', src: 'H', scale: 0.236, anchor: [1296, 242], poly: [[1118, 84], [1474, 84], [1474, 242], [1118, 242]], bg: [] },
  { name: 'r-flowerpot', src: 'H', scale: 0.236, anchor: [509, 918], poly: [[438, 784], [450, 768], [462, 752], [500, 742], [524, 740], [562, 752], [580, 782], [574, 808], [546, 828], [552, 862], [544, 900], [526, 918], [484, 918], [462, 896], [458, 866], [466, 836], [444, 812]], bg: [] },
  { name: 'r-mat', src: 'H', scale: 0.236, anchor: [829, 835], poly: [[710, 770], [947, 770], [947, 835], [710, 835]], bg: [] },
  { name: 'r-slippers', src: 'H', scale: 0.236, anchor: [641, 815], poly: [[603, 800], [610, 776], [630, 770], [646, 776], [660, 770], [679, 778], [677, 798], [662, 815], [642, 812], [622, 815], [608, 814]], bg: [] },
  { name: 'r-stove', src: 'kitchen', scale: 0.36, anchor: [1117, 842], poly: [[1022, 738], [1036, 722], [1044, 702], [1088, 700], [1092, 672], [1112, 650], [1130, 612], [1190, 612], [1206, 662], [1212, 690], [1172, 722], [1172, 742], [1166, 842], [1028, 842]], bg: [] },
  { name: 'r-diner', src: 'kitchen', scale: 0.36, anchor: [750, 850], poly: [[654, 784], [688, 776], [690, 744], [720, 738], [722, 708], [780, 704], [784, 738], [812, 744], [812, 776], [846, 786], [846, 850], [656, 850]], bg: [] },
  { name: 'r-crates-a', src: 'grocery', scale: 0.29, anchor: [563, 842], poly: [[388, 752], [396, 690], [430, 664], [474, 668], [502, 694], [512, 734], [530, 718], [604, 716], [624, 690], [652, 678], [690, 694], [738, 740], [738, 770], [726, 842], [388, 842]], bg: [] },
  { name: 'r-crates-b', src: 'grocery', scale: 0.29, anchor: [1097, 842], poly: [[902, 784], [916, 748], [950, 732], [990, 738], [1014, 772], [1030, 738], [1080, 718], [1136, 734], [1160, 742], [1172, 700], [1180, 656], [1200, 642], [1282, 642], [1288, 700], [1292, 842], [904, 842]], bg: [] },
  { name: 'r-jars', src: 'grocery', scale: 0.36, anchor: [539, 704], poly: [[446, 566], [632, 566], [632, 704], [446, 704]], bg: [] },
  { name: 'r-flowers', src: 'florist', scale: 0.29, anchor: [553, 860], poly: [[386, 700], [400, 664], [440, 590], [500, 604], [552, 584], [610, 598], [660, 588], [716, 640], [720, 700], [712, 770], [716, 858], [614, 860], [580, 852], [396, 854], [392, 800], [402, 770]], bg: [] },
  { name: 'r-garlands', src: 'florist', scale: 0.32, anchor: [1169, 682], poly: [[1032, 494], [1306, 494], [1306, 682], [1032, 682]], bg: [] },
  { name: 'r-lotus-stand', src: 'florist', scale: 0.29, anchor: [1132, 872], poly: [[974, 704], [1004, 682], [1060, 684], [1104, 712], [1130, 694], [1170, 690], [1206, 676], [1250, 690], [1290, 724], [1290, 862], [1120, 864], [1070, 872], [1024, 866], [982, 846], [976, 780]], bg: [] },
  { name: 'r-forge', src: 'smithy', scale: 0.4, anchor: [1119, 816], poly: [[1012, 704], [1034, 690], [1036, 620], [1056, 572], [1084, 548], [1090, 532], [1196, 532], [1206, 556], [1222, 600], [1226, 700], [1222, 816], [1014, 816]], bg: [] },
  { name: 'r-anvil', src: 'smithy', scale: 0.32, anchor: [831, 846], poly: [[748, 700], [914, 696], [912, 722], [872, 752], [868, 772], [890, 786], [902, 842], [764, 846], [770, 786], [804, 772], [800, 752], [762, 728]], bg: [] },
  { name: 'r-toolwall', src: 'smithy', scale: 0.36, anchor: [804, 682], poly: [[684, 552], [924, 552], [924, 682], [684, 682]], bg: [] },
  { name: 'r-coal', src: 'smithy', scale: 0.32, anchor: [1275, 842], poly: [[1212, 732], [1226, 702], [1262, 680], [1300, 684], [1328, 708], [1337, 734], [1332, 842], [1216, 842]], bg: [] },
  { name: 'r-grind', src: 'smithy', scale: 0.32, anchor: [461, 846], poly: [[382, 752], [404, 746], [414, 700], [440, 674], [476, 674], [502, 700], [510, 748], [538, 752], [538, 772], [526, 778], [540, 846], [386, 846], [394, 778], [382, 772]], bg: [] },
  { name: 'r-workbench', src: 'carpenter', scale: 0.27, anchor: [889, 776], poly: [[684, 592], [732, 580], [736, 556], [770, 540], [776, 516], [798, 518], [802, 540], [862, 538], [856, 566], [960, 566], [1094, 578], [1094, 622], [1076, 632], [1090, 746], [1048, 748], [1026, 690], [976, 690], [984, 776], [858, 776], [872, 690], [788, 660], [752, 640], [730, 744], [700, 746], [716, 632], [686, 626]], bg: [] },
  { name: 'r-planks', src: 'carpenter', scale: 0.27, anchor: [628, 746], poly: [[562, 480], [600, 440], [652, 430], [694, 690], [666, 712], [604, 746], [566, 730]], bg: [] },
  { name: 'r-lumber', src: 'carpenter', scale: 0.27, anchor: [434, 796], poly: [[372, 600], [440, 578], [508, 590], [508, 796], [360, 796], [360, 640]], bg: [] },
  { name: 'r-saws', src: 'carpenter', scale: 0.32, anchor: [979, 562], poly: [[866, 424], [1092, 424], [1092, 562], [866, 562]], bg: [] },
  { name: 'r-sacks', src: 'ranch', scale: 0.28, anchor: [1199, 812], poly: [[1066, 614], [1080, 566], [1146, 558], [1180, 566], [1186, 522], [1210, 508], [1310, 508], [1342, 530], [1346, 600], [1340, 700], [1344, 812], [1182, 812], [1160, 776], [1052, 752], [1064, 720]], bg: [] },
  { name: 'r-feed', src: 'ranch', scale: 0.28, anchor: [827, 840], poly: [[650, 742], [676, 690], [716, 664], [770, 664], [812, 690], [830, 712], [850, 688], [890, 664], [944, 666], [986, 694], [1004, 742], [1002, 838], [656, 840]], bg: [] },
  { name: 'r-cans', src: 'ranch', scale: 0.28, anchor: [538, 838], poly: [[448, 700], [466, 668], [510, 660], [542, 672], [554, 668], [590, 660], [616, 672], [628, 700], [622, 838], [450, 838]], bg: [] },
  { name: 'r-medshelf', src: 'ranch', scale: 0.36, anchor: [560, 622], poly: [[474, 476], [646, 476], [646, 622], [474, 622]], bg: [] },
  { name: 'r-bar', src: 'beach-shop', scale: 0.3, anchor: [804, 762], poly: [[592, 604], [596, 512], [616, 502], [754, 502], [764, 592], [790, 590], [1014, 560], [1016, 604], [1010, 762], [616, 762], [614, 622]], bg: [] },
  { name: 'r-counter', src: 'beach-shop', scale: 0.3, anchor: [804, 762], poly: [[592, 602], [1016, 602], [1016, 622], [1010, 762], [616, 762], [614, 622]], bg: [] },
  { name: 'r-cafe', src: 'beach-shop', scale: 0.27, anchor: [1363, 744], poly: [[1188, 600], [1212, 580], [1262, 584], [1288, 610], [1330, 602], [1334, 560], [1360, 546], [1386, 550], [1388, 602], [1430, 610], [1440, 590], [1500, 576], [1534, 594], [1538, 650], [1520, 734], [1424, 734], [1408, 744], [1318, 744], [1296, 734], [1204, 728], [1200, 670]], bg: [] },
  { name: 'r-altar', src: 'temple-hall', scale: 0.42, anchor: [733, 706], poly: [[656, 520], [684, 474], [731, 424], [782, 474], [810, 520], [810, 706], [656, 706]], bg: [] },
  { name: 'r-books', src: 'library', scale: 0.5, anchor: [1200, 504], poly: [[1122, 440], [1278, 440], [1278, 504], [1122, 504]], bg: [] },
  { name: 'r-studio', src: 'radio', scale: 0.3, anchor: [799, 572], poly: [[576, 388], [1022, 388], [1022, 572], [576, 572]], bg: [] },
  { name: 'r-ward', src: 'clinic', scale: 0.34, anchor: [1212, 506], poly: [[1102, 378], [1322, 378], [1322, 506], [1102, 506]], bg: [] },
  { name: 'r-cross', src: 'clinic', scale: 0.2, anchor: [887, 362], poly: [[866, 234], [908, 234], [908, 276], [950, 276], [950, 320], [908, 320], [908, 362], [866, 362], [866, 320], [824, 320], [824, 276], [866, 276]], bg: [] },
  { name: 'r-nests', src: 'poultry', scale: 0.28, anchor: [468, 682], poly: [[306, 488], [630, 488], [630, 682], [306, 682]], bg: [] },
  { name: 'r-eggs', src: 'poultry', scale: 0.29, anchor: [1398, 784], poly: [[1306, 692], [1318, 650], [1410, 650], [1490, 662], [1490, 712], [1476, 784], [1310, 784]], bg: [] },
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
