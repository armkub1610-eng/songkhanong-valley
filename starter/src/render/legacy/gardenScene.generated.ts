// @ts-nocheck
/* eslint-disable */
// ฉากสวนกลางของเกมต้นฉบับ: พื้นหญ้า คลอง บ้านปู่ ต้นไม้ ดอกไม้ รั้ว ท่าน้ำ กอบัว เป็ด ฉากหลัง
// ย้ายแบบกลไกจาก readable/game.mjs บรรทัด 24108–24553 ด้วย scripts/port-legacy.mjs — ตัวเลขทุกตัวคงตามต้นฉบับ
// ชื่อตัวแปรภายในยังสั้นตามต้นฉบับ แก้เฉพาะเมื่อจำเป็น ชิ้นนี้เป็นตัวแทนชั่วคราวจนกว่า models/ จะเข้าสไตล์เดียวกัน
import * as THREE from 'three'
import { part, leafGeometry, leafMaterial, contactShadow, grassTexture, mergeGeometries, bakeGroup, setSceneClearing, isCleared } from './kit'
import { FARM_BOUNDS } from '../../art/farm/layout'
import { buildFieldLand } from '../../art/farm/field'
import { WATER_STYLE, shoreMask, waterMaterial } from '../../art/water'
import { FARM_PLOTS, plotBounds } from '../../art/farm/layout'
import { paintedGrass } from '../../art/paint'
import { stoneBanks } from '../../art/farm/banks'

// ลานไร่ 36×28 ช่อง (HARVEST_PLAN 6.1): ของประดับของฉากต้นฉบับที่ตกในลานถูกเคลียร์ออก (กอหญ้า ดอกหญ้า ใบกล้วยห้อย มะม่วงข้างคอก กอใบเตี้ย)
// คอกริมสวนย้ายขึ้นไปทางเหนือ บ่อปลาและท่าตกปลาอยู่ที่เดิม
const FIELD_CLEARING = { ...FARM_BOUNDS, treeFromY: 1.2, treeMargin: 3, keepLargerThan: 18 }
/** ระยะย้ายคอกริมสวนออกจากลานไร่ */
const RANCH_SHIFT = { x: -1.5, z: -13.5 }

export function buildGardenScene(scene) {
setSceneClearing(FIELD_CLEARING)
scene.add(buildFieldLand())
const staticGroup = new THREE.Group(),
  addStatic = part.bind(null, staticGroup),
  WOOD_LIGHT = 10047533,
  WOOD_DARK = 5516841,
  LEAF_GREEN = 5745970;
let seed = 143;
function rand() {
  return ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
}
const lawn = part(scene, 10148169, -7.35, -0.52, 1, 19.3, 1, 26);
// สนามหญ้าลายวาดมือ (ART_DIRECTION_V2 ข้อ 2) — ไม่มี DOM (เทสต์) ใช้ลายเดิม
const lawnMap = typeof document !== 'undefined' ? paintedGrass() : grassTexture();
if (typeof document !== 'undefined') lawnMap.repeat.set(5, 6.5);
lawn.material = new THREE.MeshLambertMaterial({ map: lawnMap });
const lawnStrip = part(scene, LEAF_GREEN, 3.65, -0.53, -7.7, 2.7, 1, 8.6);
lawnStrip.material = lawn.material;
const plankTexture = new THREE.TextureLoader().load(new URL("./textures/surface.jpg", import.meta.url).href);
plankTexture.colorSpace = THREE.SRGBColorSpace;
plankTexture.wrapS = plankTexture.wrapT = THREE.RepeatWrapping;
const plankMaterial = new THREE.MeshLambertMaterial({ map: plankTexture, color: 16764561 }),
  addPlank = (g, A, I, C, B, Q) => {
    const E = part(staticGroup, WOOD_LIGHT, g, A, I, C, B, Q);
    return ((E.material = plankMaterial), E);
  };
addStatic(8635979, 21, -0.56, 1, 9, 1, 28);
// ผิวน้ำคลอง: shader น้ำชุดเดียวของทั้งเกม (art/water.ts) แทนลายคลื่น sin ของต้นฉบับ — ฟองตามตลิ่งจากเขตน้ำของโซนสวนกลาง
const river = part(scene, 4110536, 0, -0.38, 0, 230, 0.1, 230);
// แผ่นดินของสวนกลาง: สนามหญ้า 2 ผืนของฉากต้นฉบับ + แปลงยกร่อง 4 ผืน (ใช้คำนวณฟองตามตลิ่ง)
const farmLand = [[-17, -12, 2.3, 14], [2.3, -12, 5, -3.4], ...FARM_PLOTS.map((p) => { const b = plotBounds(p); return [b.minX, b.minZ, b.maxX, b.maxZ]; })];
const riverWater = waterMaterial(WATER_STYLE.pixelCanal, shoreMask((x, z) => farmLand.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1), [-70, -50, 40, 50], 640));
scene.add(stoneBanks(farmLand));
const riverTime = riverWater.uTime;
river.material = riverWater.material;
for (let g = 0; g < 75; g++)
  addStatic(9755091, rand() * 60 - 50, -0.21, -14 - rand() * 28, rand() * 3, 0.02, 0.16);
for (let g = 0; g < 42; g++) {
  let A = 2 + rand() * 10;
  addStatic(5604015, rand() * 90 - 45, A / 2 - 1, -93 - rand() * 8, 2, A, 3);
}
for (let g of [-20, -13, 3])
  (addStatic(13525046, g, 4, -109, 0.5, 8, 0.5),
    addStatic(13525046, g + 2, 8, -109, 8, 0.4, 0.45),
    (addStatic(13525046, g + 1, 9, -109, 5, 0.3, 0.3).rotation.z = -0.48));
for (let g = 0; g < 16; g++) {
  let A = rand() * 100 - 50;
  for (let I = 0; I < 4; I++)
    addStatic(16777215, A + I * 2, 6 + rand() * 3, -109, 6, 3, 4, 1);
}
function addPalm(g, A, I) {
  addStatic(10840893, g, I / 2, A, 0.48, I, 0.48, 2);
  for (let C = 0; C < 10; C++) {
    const B = C * 2.4,
      Q = rand() * 1.9 - 0.3,
      E = new THREE.Mesh(
        leafGeometry(0.46, 3.55, 2.8 + Q, 3.7, [5092146, 8374568, 2724933][C % 3]),
        leafMaterial,
      );
    (E.position.set(g, I, A), (E.rotation.y = B), scene.add(E));
  }
  for (let C = -1; C <= 1; C++)
    addStatic(11718448, g + C * 0.36, I - 0.4, A + 0.26, 0.53, 0.67, 0.51, 1);
}
for (let g = 0; g < 23; g++)
  addPalm(
    g % 2 ? -11 - rand() * 4 : 20 + rand() * 6,
    (g % 2 ? -6 : 1) + rand() * 4,
    3 + rand() * 5,
  );
addPalm(-10, -10, 6);
addPalm(-9, -11, 6.45);
for (let g = 0; g < 280; g++) {
  let A = g % 2 ? 18 + rand() * 3 : -11 - rand() * 3;
  addStatic(
    g % 3 ? LEAF_GREEN : 10603308,
    A,
    1,
    (g % 3 ? 4 : -12) + rand() * 7,
    0.52,
    2 + rand() * 2,
    0.38,
    1,
  ).rotation.z = rand() * 1.7 - 0.85;
}
for (let g = 0; g < 520; g++) {
  let A = rand() * 15 - 10,
    I = rand() * 21 - 11;
  Math.hypot(A - 0.6, I - 9.65) < 1.55 ||
    (A > 2.25 && I > -3.5) ||
    (A > -7 && A < -1 && I > -2 && I < 7) ||
    ((addStatic(g % 5 ? 7386418 : 12642125, A, 0.07, I, 0.1, 0.24, 0.1, 2).rotation.z =
      0.4),
    g % 6 === 0 &&
      addStatic(g % 4 ? 16763698 : 16776170, A, 0.19, I, 0.18, 0.14, 0.18, 1));
}
for (let [g, A, I] of [
  [-8, -4, 4],
  [-12, 5, 5],
  [-14, -9, 4],
  [20, -4, 5],
]) {
  addStatic(WOOD_LIGHT, g, I / 2, A, 0.56, I, 0.55, 2);
  for (let C = 0; C < 24; C++) {
    let B = C * 2.4,
      Q = rand() * 2.4,
      E = g + Math.sin(B) * Q,
      i = A + Math.cos(B) * Q,
      D = I + rand() * 1.2 - Q * 0.3;
    addStatic([6010667, 8570918, 3512379][C % 3], E, D, i, 2.6, 2.2, 2.5, 1);
    for (let t = 0; t < 3; t++)
      addStatic(16762922, E + rand() - 0.5, D - 1, i + 0.7, 0.26, 0.46, 0.25, 1);
  }
}
const houseStart = staticGroup.children.length;
for (let g of [-4.5, -2, 1, 3.5])
  for (let A of [-10, -5.6]) addStatic(WOOD_DARK, g, 1.9, A, 0.22, 3.8, 0.22);
addStatic(WOOD_LIGHT, -0.5, 1, -8, 8.6, 0.32, 5.5);
for (let g = 0; g < 13; g++)
  addStatic(g % 2 ? 12351553 : 11232057, -0.5, 1.26 + g * 0.2, -8.75, 8, 0.195, 3.2);
for (let g of [-3, 2]) {
  addStatic(WOOD_DARK, g, 2.6, -7.1, 1.45, 1.52, 0.1);
  for (let A of [-1, 1])
    addStatic(1480585, g + A * 0.96, 2.6, -7, 0.5, 1.52, 0.18).rotation.y = A * 0.4;
}
addStatic(WOOD_DARK, -0.5, 2.31, -7, 1.5, 2.4, 0.18);
for (let g of [-1, 1])
  for (let A = 0; A < 32; A++)
    addStatic(
      A % 2 ? 13453608 : 15099697,
      -5.15 + A * 0.3,
      4.48,
      -8 + g * 1.69,
      0.31,
      0.21,
      3.99,
    ).rotation.x = g * 0.41;
for (let g = 0; g < 6; g++)
  addStatic(WOOD_LIGHT, -0.5, 0.091 + g * 0.18, -3.2 - g * 0.36, 2, 0.18, 0.45);
for (let g of [-4, 2, 3])
  (addStatic(12084792, g, 1.5, -5.7, 0.68, 0.8, 0.68, 2),
    addStatic(LEAF_GREEN, g, 2, -5.7, 0.98, 0.8, 0.85, 1),
    addStatic(16736386, g, 2.4, -5.7, 0.55, 0.46, 0.53, 1));
for (let g of [-4.2, -3.3, -2.4, -1.6, 0.65, 1.6, 2.5, 3.4])
  (addStatic(WOOD_LIGHT, g, 1.64, -5.5, 0.085, 1, 0.09),
    addStatic(8470572, g, 2.13, -5.5, 1, 0.12, 0.14));
for (let g = 0; g < 11; g++)
  addStatic(9325607, -0.5, 3.86 + g * 0.13, -8, 8.5 - g * 0.73, 0.13, 0.3);
for (let g = 0; g < 18; g++) {
  let A = -4.3 + g * 0.46;
  addStatic(7420963, A, 3.56, -4.69, 0.12, 0.16, 0.52);
}
addPlank(-0.5, 2.53, -8.74, 8.04, 2.67, 3.34);
for (let g of [-4.58, 3.58]) {
  for (let A = 0; A < 13; A++)
    addStatic(9979161, g, 3.8 + A * 0.116, -8, 0.15, 0.13, 6.5 - A * 0.5);
  for (let A of [-1, 1])
    addStatic(16764296, g, 4.46, -8 + A * 1.69, 0.19, 0.19, 4.05).rotation.x =
      A * 0.41;
  addStatic(16764561, g, 3.66, -8, 0.2, 0.16, 7.3);
  for (let A of [-8.1, -9.7]) {
    (addStatic(6959644, g, 2.56, A, 0.15, 1.56, 1.35),
      addStatic(2309699, g - 0.09, 2.56, A, 0.06, 1.22, 1.12));
    for (let I of [-1, 0, 1])
      addStatic(16040072, g - 0.16, 2.56, A + I * 0.56, 0.09, 1.32, 0.055);
  }
}
for (let g of [-3, 2]) {
  addStatic(2242107, g, 2.6, -7, 1.4, 1.45, 0.15);
  for (let A of [-1, 0, 1])
    addStatic(16768154, g + A * 0.68, 2.6, -6.88, 0.068, 1.55, 0.1);
  for (let A of [-1, 1])
    addStatic(16173457, g, 2.6 + A * 0.72, -6.88, 1.65, 0.08, 0.12);
  for (let A = 0; A < 8; A++)
    for (let I of [-1, 1])
      addStatic(3779732, g + I * 0.99, 2.04 + A * 0.16, -6.86, 0.42, 0.05, 0.1);
}
for (let g = 0; g < 23; g++)
  addStatic(6763812, -4.8 + g * 0.397, 3.62, -4.58, 0.08, 0.22, 0.44);
addStatic(16765077, -0.5, 3.68, -4.44, 9.55, 0.11, 0.13);
addStatic(7813161, -0.5, 5.32, -8, 9.9, 0.26, 0.27);
for (let g of [-1, 1])
  (addStatic(7746853, -0.5 + g * 0.91, 2.35, -6.82, 0.15, 2.35, 0.12),
    addStatic(15641940, -0.5 + g * 0.88, 2.98, -5.5, 0.26, 0.4, 0.26, 2));
for (let g = 0; g < 6; g++)
  addStatic(15115099, -0.5, 0.185 + g * 0.18, -2.99 - g * 0.36, 2.12, 0.055, 0.1);
for (let g of staticGroup.children.slice(houseStart))
  (g.position
    .sub(new THREE.Vector3(-0.5, 0, -8))
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.41)
    .add(new THREE.Vector3(2.05, 0, -10.35)),
    (g.rotation.order = "YXZ"),
    (g.rotation.y += 0.41),
    g.material === plankMaterial && scene.add(g));
const houseShadow = contactShadow(12, 8);
houseShadow.position.set(2, 0.001, -9);
scene.add(houseShadow);
for (let g = 0; g < 13; g++) {
  let A = 1.95 + g * 0.65,
    I = -4.1 + Math.sin(g * 0.35) * 0.6;
  (addStatic(13024420, A, 0.35, I, 0.69, 0.22, 1.1),
    g % 3 === 0 && addStatic(11973277, A, 0.14, I, 0.19, 1.6, 0.22));
}
for (let g = 0; g < 6; g++) addStatic(WOOD_LIGHT, 2.3 + g * 0.27, 0.04, 0.4, 0.26, 0.18, 1.82);
for (let g of [-0.5, 1.3]) addStatic(WOOD_DARK, 3.63, 0.28, g, 0.13, 1.4, 0.13);
for (let g of [-1, 1])
  for (let A = -5; A <= 5; A++) {
    const I = 0.59 - 0.015 * A * A;
    ((addStatic(
      10638373,
      4.43 + g * I,
      0.032 + A * A * 0.006,
      1.2 + A * 0.38,
      0.105,
      0.46,
      0.43,
    ).rotation.y = -g * A * 0.074),
      (addStatic(
        15244116,
        4.43 + g * I,
        0.27 + A * A * 0.006,
        1.2 + A * 0.38,
        0.128,
        0.064,
        0.43,
      ).rotation.y = -g * A * 0.074),
      g === 1 && addStatic(6763553, 4.43, -0.125, 1.2 + A * 0.38, I * 2, 0.12, 0.4));
  }
for (let g of [-0.32, 0.48, 1.8, 2.72])
  addStatic(14919002, 4.43, 0.106, g, 0.94, 0.1, 0.32);
addStatic(15575904, 4.5, 0.38, 1.5, 0.09, 0.07, 2.5).rotation.y = 0.39;
addStatic(14058810, 4.99, 0.38, 2.65, 0.29, 0.08, 0.69, 1).rotation.y = 0.39;
for (let g = 0; g < 54; g++) {
  let A = rand() * 12 - 3,
    I = 2.23 + rand() * 0.19;
  addStatic(8696891, I, -0.075, A, 0.4, 0.24, 0.36, 1);
  for (let C = 0; C < 4; C++)
    addStatic(
      C % 2 ? 7914804 : 11919158,
      I,
      0.095,
      A,
      0.07,
      0.45,
      0.087,
      2,
    ).rotation.z = rand() * 2 - 1;
}
for (let g of [5, 10]) addStatic(WOOD_DARK, g, 1, -3, 0.4, 3, 0.42);
addStatic(WOOD_LIGHT, 7.5, 2, -3, 5.4, 0.27, 0.4);
addStatic(WOOD_DARK, 7.5, 1.8, -3, 0.12, 2.2, 0.12);
for (let g = 0; g < 12; g++) {
  let A = (g * Math.PI) / 6;
  addStatic(
    16738593,
    7.5 + 0.53 * Math.cos(A),
    2.65,
    -3 + 0.53 * Math.sin(A),
    0.14,
    0.14,
    0.33,
  ).rotation.y = -A;
}
const gateBoard = part(scene, WOOD_LIGHT, 7.5, 0.44, -3, 5, 1.8, 0.28);
for (let g of [-1, 1])
  (addStatic(7485206, 1.4 + 0.65 * g, 0.47, -4, 0.12, 0.92, 0.12),
    (addStatic(7353369, 1.4, 0.45, -4 + g * 0.03, 1.39, 0.093, 0.07).rotation.z =
      g * 0.52));
for (let g of [-1, 0, 1])
  addStatic(13601862, 1.4, 0.46, -4.5 + g * 0.01, 1.45, 0.3, 0.96);
for (let g of [-7.9, -7.5]) addStatic(4372403, g, 0, 2, 0.41, 0.05, 16);
for (let [g, A] of [
  [5.9, 1.8],
  [6.8, 1.1],
  [5.68, 3.12],
]) {
  (addStatic(16774610, g, -0.08, A, 0.56, 0.46, 0.8, 1),
    addStatic(16776165, g, 0.23, A + 0.22, 0.45, 0.46, 0.45, 1),
    addStatic(16748842, g, 0.17, A + 0.47, 0.24, 0.095, 0.24, 1));
  for (let I of [-1, 1])
    addStatic(3086634, g + I * 0.144, 0.26, A + 0.37, 0.065, 0.07, 0.064, 1);
}
for (let g = 0; g < 115; g++)
  addStatic(
    8642783,
    2.45 + rand() * 7.4,
    -0.23,
    rand() * 21 - 12,
    0.14 + rand() * 0.7,
    0.015,
    0.045,
  );
for (let g = 0; g < 2200; g++) {
  let A = rand() * 15 - 10,
    I = rand() * 23 - 11;
  if (
    Math.hypot(A - 0.6, I - 9.65) < 1.55 ||
    (A > 2.25 && I > -3.5) ||
    (A > -6 && A < -0.99 && I > -0.1 && I < 6.6) ||
    (Math.abs(A - 1.6) < 1.35 && I < 7)
  )
    continue;
  const C = 0.08 + rand() * 0.12;
  for (let B = -1; B < 2; B++)
    addStatic(
      [8634681, 6994230, 12181317][g % 3],
      A + B * 0.06,
      C * 0.5,
      I,
      0.045,
      C,
      0.045,
      2,
    ).rotation.z = -B * 0.5;
  if (g % 12 === 0) {
    for (let B = 0; B < 5; B++)
      addStatic(
        g % 24 ? 16776170 : 16761888,
        A + Math.sin(B * 1.257) * 0.085,
        0.24,
        I + Math.cos(B * 1.257) * 0.085,
        0.123,
        0.076,
        0.12,
        1,
      );
    addStatic(16756248, A, 0.284, I, 0.087, 0.08, 0.087, 1);
  }
}
for (let g = 0; g < 22; g++) {
  let A = -24 + rand() * 27,
    I = 2 + rand() * 6;
  addStatic(7706540, A, I / 2, -106, 1.3, I, 2);
  for (let C = 1; C < I; C++) addStatic(11718877, A, C, -105, 1.13, 0.13, 0.04);
}
for (let g of [-14, -10, -6]) {
  for (let A of [-1, 1])
    addStatic(10049114, g + A * 0.7, 2.2, -105, 0.12, 4.7, 0.12).rotation.z = A * 0.18;
  (addStatic(11950156, g + 1, 4, -105, 5, 0.17, 0.18),
    (addStatic(11753538, g + 0.7, 4.62, -105, 3.4, 0.105, 0.11).rotation.z = -0.39));
}
for (let g = 0; g < 95; g++) {
  let A = -8 + rand() * 4,
    I = -5 + rand() * 3,
    C = 3.7 + rand() * 1.5;
  addStatic(6864169, A, C, I, 0.63, 0.42, 0.56, 1);
  for (let B = 0; B < 4; B++)
    addStatic(
      B % 2 ? 16768790 : 16760596,
      A + 0.06 * Math.sin(B),
      C - B * 0.116,
      I + 0.23,
      0.21 - B * 0.027,
      0.17,
      0.18,
      1,
    );
}
for (let g = 0; g < 30; g++) {
  let A = 6.4 + rand() * 3,
    I = -2 + rand() * 8;
  (addStatic(5880130, A, -0.155, I, 0.54, 0.09, 0.49, 1),
    g % 4 === 0 && addStatic(12615914, A, -0.029, I, 0.18, 0.29, 0.18, 1));
}
for (let g = 0; g < 16; g++) {
  const A = new THREE.Mesh(leafGeometry(0.31, 1.5, 2.3, 2.5, g % 2 ? 9099813 : 3776032), leafMaterial);
  (A.position.set(5.55, 2.8, -5.8),
    (A.rotation.y = g * 2.4),
    (A.rotation.x = g * 0.043),
    scene.add(A));
}
addStatic(8822842, 5.55, 1.4, -5.8, 0.28, 2.8, 0.29, 2);
for (let g = 0; g < 11; g++)
  addStatic(
    16767014,
    5.38 + Math.sin(g) * 0.24,
    2.17 + g * 0.041,
    -5.53,
    0.13,
    0.36,
    0.16,
    1,
  ).rotation.z = 0.42;
gateBoard.material = plankMaterial;
for (let g of [0.27, 1.12]) {
  addStatic(5847079, 7.5, g, -2.79, 5.3, 0.14, 0.15);
  for (let A of [5.25, 6.9, 8.3, 9.8])
    addStatic(13143897, A, g, -2.68, 0.12, 0.12, 0.11, 1);
}
for (let g of [5, 10])
  for (let A of [0.15, 1.87]) addStatic(4278097, g, A, -3, 0.48, 0.23, 0.51);
part(scene, 5422545, -0.991, -0.005, 3.55, 0.524, 0.044, 6.9);
for (let g of [-1, 1])
  for (let A = 0; A < 42; A++) {
    let I = -0.99 + 0.302 * g,
      C = 0.15 + A * 0.165;
    (addStatic(A % 3 ? 9616177 : 8760638, I, 0.035, C, 0.111, 0.101, 0.205, 1),
      A % 3 === 0 &&
        addStatic(11792106, -1 + rand() * 0.2, 0.025, C, 0.14, 0.012, 0.035));
  }
for (let g = 0; g < 190; g++) {
  let A = rand() * 9 - 3,
    I = 0.43 + 0.38 * Math.sin(A * 0.83) + rand() * 0.77;
  addStatic(
    g % 4 === 0 ? 14403192 : 12896357,
    I,
    -0.008,
    A,
    0.05 + rand() * 0.51,
    0.024,
    0.068 + rand() * 0.22,
    1,
  );
}
for (let g = 0; g < 140; g++) {
  let A = rand() * 13 - 7,
    I = -6 - rand() * 2,
    C = new THREE.Mesh(leafGeometry(0.12, 0.38, 0.74, 0.45, g % 2 ? 6667323 : 8567840), leafMaterial);
  (C.position.set(I, 0, A), (C.rotation.y = rand() * 6), isCleared(I, 0, A) || scene.add(C));
}
const staticGeometries = staticGroup.children.map((g) => {
    let A = g;
    A.updateMatrix();
    const I = A.geometry.clone().applyMatrix4(A.matrix),
      C = [];
    for (let B = 0; B < I.attributes.position.count; B++)
      C.push(...A.material.color.toArray());
    return (I.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)), I);
  }),
  staticMesh = new THREE.Mesh(mergeGeometries(staticGeometries), new THREE.MeshLambertMaterial({ vertexColors: !0 }));
staticMesh.castShadow = staticMesh.receiveShadow = !0;
scene.add(staticMesh);
setSceneClearing(null)
return { lawn, lawnStrip, river, riverTime, staticMesh, plankMaterial, gateBoard, houseShadow }
}

/** คอกริมสวน: รั้ว เล้า กองฟาง และขอบบ่อปลา (ต้นฉบับ 25717–25745) */
export function buildRanchScenery(scene) {
  const g = new THREE.Group(),
    A = part.bind(null, g);
  scene.add(g);
  // รั้ว โรงเรือน กองฟาง อยู่ในกลุ่มย่อยที่ย้ายออกจากลานไร่ (บ่อปลาด้านล่างอยู่ที่เดิม)
  const ranch = new THREE.Group(),
    R = part.bind(null, ranch);
  ranch.position.set(RANCH_SHIFT.x, 0, RANCH_SHIFT.z);
  g.add(ranch);
  for (let Q of [-9.6, -7, -4, -1])
    if ((R(8732706, Q, 0.49, 11.7, 0.21, 1.15, 0.21), Q !== -1))
      for (let E of [0.36, 0.83])
        R(13599300, Q + 1.43, E, 11.7, 2.96, 0.13, 0.11);
  R(11751215, -11.44, 1.16, 8, 3.28, 2.35, 5);
  for (let Q of [-1, 1])
    ((R(2516062, -11.44 + Q * 0.98, 2.68, 8, 2.33, 0.17, 5.68).rotation.z =
      -Q * 0.39),
      R(16765846, -9.76, 1.15, 8 + Q * 1.04, 0.17, 2.28, 0.14));
  (R(4793643, -9.78, 0.98, 8, 0.16, 1.96, 1.96),
    R(16765846, -9.72, 2.08, 8, 0.14, 0.18, 4.99));
  for (let Q = 0; Q < 4; Q++)
    R(15314744, -9.34, 0.32, 9.8 + 0.44 * Q, 0.74, 0.66, 0.41, 2);
  bakeGroup(ranch);
  A(4499904, 0.6, 0.016, 9.65, 2.95, 0.084, 2.56, 1);
  for (let Q = 0; Q < 24; Q++)
    A(
      9012599,
      0.6 + 1.47 * Math.sin(Q * 0.262),
      0.04,
      9.65 + 1.25 * Math.cos(Q * 0.262),
      0.45,
      0.24,
      0.41,
      1,
    );
  bakeGroup(g);
return g
}
