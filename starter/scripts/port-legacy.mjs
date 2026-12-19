// ย้ายโค้ดวาดฉาก/ตัวละคร/สัตว์จากเกมต้นฉบับ (readable/game.mjs) มาเป็นไฟล์ใน src/render/legacy/
// ทำงานแบบกลไก: ตัดช่วงบรรทัด → เปลี่ยนชื่อย่อเป็นชื่อจริง → ห่อเป็นฟังก์ชัน export
// รันครั้งเดียวแล้ว commit ผลลัพธ์ (ไฟล์ *.generated.ts) — รันซ้ำเมื่ออยากดึงช่วงอื่นเพิ่ม
//   node scripts/port-legacy.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const lines = readFileSync(path.resolve(here, '../../readable/game.mjs'), 'utf8').replace(/\r/g, '').split('\n')
const out = path.resolve(here, '../src/render/legacy')
const cut = (a, b) => lines.slice(a - 1, b).join('\n')

// ชื่อย่อจาก bundle → ชื่อจริง
const THREE_NAMES = {
  cI: 'THREE.Mesh', gI: 'THREE.Group', _g: 'THREE.MeshLambertMaterial', _A: 'THREE.Color', j: 'THREE.Vector3',
  YA: 'THREE.Vector2', rI: 'THREE.Float32BufferAttribute', wg: 'THREE.BufferGeometry', xS: 'THREE.TextureLoader',
  hg: 'THREE.SRGBColorSpace', LQ: 'THREE.RepeatWrapping', mg: 'THREE.DoubleSide', fC: 'THREE.TorusGeometry',
  gE: 'THREE.PlaneGeometry', yB: 'THREE.MeshBasicMaterial', Si: 'THREE.LatheGeometry', ik: 'THREE.MeshPhongMaterial',
  fS: 'THREE.CanvasTexture',
}
const KIT_NAMES = {
  nA: 'part', SB: 'leafGeometry', CE: 'leafMaterial', ni: 'contactShadow', $r: 'grassTexture', Pt: 'mergeGeometries',
  qg: 'bakeGroup', mA: 'scene',
}
const SCENE_NAMES = {
  BE: 'staticGroup', QA: 'addStatic', pC: 'WOOD_LIGHT', jC: 'WOOD_DARK', vt: 'LEAF_GREEN', Eo: 'seed', jA: 'rand',
  Ae: 'lawn', il: 'lawnStrip', WE: 'plankTexture', Xt: 'plankMaterial', ol: 'addPlank', QE: 'river', Ie: 'riverTime',
  zt: 'addPalm', tl: 'houseStart', ge: 'houseShadow', Ce: 'gateBoard', Dl: 'staticGeometries', tt: 'staticMesh',
}
const CHAR_NAMES = { UB: 'buildBase', Ul: 'buildVillager', hl: 'SHIRT_COLORS', pC: 'WOOD_LIGHT', jC: 'WOOD_DARK' }
const ANIMAL_NAMES = { Hl: 'buildDog', Ll: 'buildLivestock' }

function rename(code, table) {
  // ข้ามสตริง แล้วแทนเฉพาะตัวระบุที่ไม่ใช่ property (.x)
  const parts = code.split(/("(?:[^"\\]|\\.)*"|`[^`]*`)/)
  for (let i = 0; i < parts.length; i += 2)
    parts[i] = parts[i].replace(/(?<![.\w$])([A-Za-z_$][\w$]*)(?![\w$])/g, (m, id, at, text) => {
      if (!Object.hasOwn(table, id)) return m
      // คีย์ของ object literal ({ a: 1, b: 2 }) ไม่ใช่ตัวแปร — ternary (x ? a : b) ยังต้องเปลี่ยนชื่อ
      const before = text.slice(0, at).trimEnd().slice(-1)
      const after = text.slice(at + id.length).trimStart()[0]
      if (after === ':' && (before === '{' || before === ',')) return m
      return table[id]
    })
  return parts.join('')
}
const header = (title, ranges) => `// @ts-nocheck
/* eslint-disable */
// ${title}
// ย้ายแบบกลไกจาก readable/game.mjs บรรทัด ${ranges} ด้วย scripts/port-legacy.mjs — ตัวเลขทุกตัวคงตามต้นฉบับ
// ชื่อตัวแปรภายในยังสั้นตามต้นฉบับ แก้เฉพาะเมื่อจำเป็น ชิ้นนี้เป็นตัวแทนชั่วคราวจนกว่า models/ จะเข้าสไตล์เดียวกัน
import * as THREE from 'three'
`

// ---------- ฉากสวนกลาง ----------
{
  let code = cut(24108, 24553)
  code = code.replace('"./surface.jpg"', '"./textures/surface.jpg"')
  code = rename(code, { ...THREE_NAMES, ...KIT_NAMES, ...SCENE_NAMES })
  writeFileSync(
    path.join(out, 'gardenScene.generated.ts'),
    `${header('ฉากสวนกลางของเกมต้นฉบับ: พื้นหญ้า คลอง บ้านปู่ ต้นไม้ ดอกไม้ รั้ว ท่าน้ำ กอบัว เป็ด ฉากหลัง', '24108–24553')}import { part, leafGeometry, leafMaterial, contactShadow, grassTexture, mergeGeometries, bakeGroup } from './kit'

export function buildGardenScene(scene) {
${code}
return { lawn, lawnStrip, river, riverTime, staticMesh, plankMaterial, gateBoard, houseShadow }
}

/** คอกริมสวน: รั้ว เล้า กองฟาง และขอบบ่อปลา (ต้นฉบับ 25717–25745) */
export function buildRanchScenery(scene) {
${rename(cut(25717, 25745), { ...THREE_NAMES, ...KIT_NAMES })}
return g
}
`,
  )
}

// ---------- ตัวละคร ----------
{
  let code = cut(24554, 24667) + '\n' + cut(25040, 25063)
  code = rename(code, { ...THREE_NAMES, ...KIT_NAMES, ...CHAR_NAMES })
  writeFileSync(
    path.join(out, 'characters.generated.ts'),
    `${header('ตัวละครของเกมต้นฉบับ: ร่างฐาน 5 แบบ (ผู้เล่นหญิง/ชาย มะปราง นที ลุงเข่ง) และชาวบ้าน 48 แบบ', '24554–24667, 25040–25063')}import { part, contactShadow, bakeGroup, WOOD_LIGHT, WOOD_DARK } from './kit'

/** scene = กลุ่มพักชั่วคราวที่ตัวสร้างจะ add ร่างลงไป (ผู้เรียกย้ายออกเอง) */
export function createCharacterBuilders(scene) {
${code}
return { buildBase, buildVillager }
}
`,
  )
}

// ---------- สัตว์ ----------
{
  // หมา: ตัดเฉพาะส่วนสร้างร่าง (ก่อนส่วนพฤติกรรมเดินตามที่บรรทัด 25626)
  let dog = cut(25582, 25625).replace(/C = new gI\(\),\s*B = new Yl\(\);/, 'C = new gI();')
  dog += '\n  return { g, body: A, head: I, tail: C, legs: a };\n}'
  let code = dog + '\n' + cut(25646, 25715)
  code = rename(code, { ...THREE_NAMES, ...KIT_NAMES, ...ANIMAL_NAMES })
  writeFileSync(
    path.join(out, 'animals.generated.ts'),
    `${header('สัตว์ของเกมต้นฉบับ: หมา (มีข้อต่อขา) และ ม้า ไก่ วัว แกะ ปลา', '25582–25625, 25646–25715')}import { part, contactShadow, bakeGroup } from './kit'

export function createAnimalBuilders(scene) {
${code}
return { buildDog, buildLivestock }
}
`,
  )
}
// ---------- หมู่บ้านฉากหลัง (ถนนริมน้ำ) ----------
{
  let code = cut(24700, 24713) + '\n' + cut(24795, 25039)
  code = rename(code, { ...THREE_NAMES, ...KIT_NAMES, ...CHAR_NAMES, nl: 'buildVillage', VC: 'areaZ', at: 'areaOf', kg: 'PLACES' })
  writeFileSync(
    path.join(out, 'village.generated.ts'),
    `${header('หมู่บ้านริมทาง (ถนนริมน้ำ) ของเกมต้นฉบับ: ทางเดิน บ้าน 4 หลัง ร้าน คลินิก เทศบาล ลานกิจกรรม — ใช้เป็นฉากหลังของสวนกลาง', '24700–24713, 24795–25039')}import { part, contactShadow, bakeGroup, leafGeometry, leafMaterial, WOOD_LIGHT, WOOD_DARK, LEAF_GREEN } from './kit'

export function buildVillageBackdrop(scene, buildBase, buildVillager) {
${code}
return buildVillage()
}
`,
  )
}
// ---------- ฝั่งคลองตรงข้าม + มุมห้องสมุด ----------
{
  const names = { ...THREE_NAMES, ...KIT_NAMES, ...CHAR_NAMES }
  const far = 'const stopZ = (g) => 32 - 16 * g; // ต้นฉบับบรรทัด 26058\n' + rename(cut(26095, 26244), { ...names, eB: 'stopZ' })
  const lib = rename(cut(25411, 25463), names)
  writeFileSync(
    path.join(out, 'backdrop.generated.ts'),
    `${header('ฉากหลังของเกมต้นฉบับ: ฝั่งคลองตรงข้าม (บ้านเรือนริมน้ำ เรือพาย) และมุมห้องสมุดริมสวน', '26095–26244, 25411–25463')}import { part, contactShadow, bakeGroup, mergeGeometries, leafGeometry, leafMaterial, WOOD_LIGHT, WOOD_DARK, LEAF_GREEN } from './kit'

/** ฝั่งคลองตรงข้าม — คืนเรือพาย (boat) และละอองน้ำ (splashes) ให้ผู้เรียกซ่อน/ใช้ภายหลัง */
export function buildRiverBackdrop(scene) {
${far}
return { boat: g, splashes: t }
}

/** มุมห้องสมุดริมสวน — คืน { reader, room, piles } */
export function buildLibraryCorner(scene, buildBase, buildVillager) {
${lib}
return { reader: I, room: C, piles: B }
}
`,
  )
}
console.log('generated → src/render/legacy/*.generated.ts')
