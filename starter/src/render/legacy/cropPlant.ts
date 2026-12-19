// ต้นพืชในแปลงแบบต้นฉบับ (readable/game.mjs 34447–34515): พริก มะเขือ ตะไคร้
import * as THREE from 'three'
import { bakeGroup, cropFruitMaterials, cropFruits, cropLeaves, leafMaterial, mergeByMaterial, part, withSmallPartLod } from './kit'

export const LEGACY_CROPS = ['chili', 'eggplant', 'lemongrass'] as const
const STAGE_SCALE = [0.22, 0.5, 0.76, 1]

/** crop 0..2, stage 0..3 (3 = สุก), variant = ลำดับแปลง (ทำให้แต่ละต้นหมุนไม่ซ้ำกัน) */
export function buildCropPlant(crop: number, stage: number, variant = 0): THREE.Group {
  const plant = new THREE.Group()
  for (const side of [-1, 1]) {
    const x = side * 0.29
    part(plant, 4622376, x, 0.4, 0, 0.06, 0.85, 0.06)
    for (let i = 0; i < (crop === 2 ? 19 : 14); i++) {
      const leaf = new THREE.Mesh(cropLeaves[crop], leafMaterial)
      leaf.rotation.y = i * 2.4 + variant
      leaf.position.set(x, crop === 2 ? 0 : 0.23 + i * 0.06, 0)
      leaf.scale.setScalar(0.68 + Math.sin(i * 12 + variant) * 0.18 + i * 0.024)
      leaf.castShadow = true
      plant.add(leaf)
    }
    if (stage === 3 && crop !== 2)
      for (const i of [-1, 0, 1]) {
        const fruit = new THREE.Mesh(cropFruits[crop], cropFruitMaterials[crop])
        fruit.position.set(x + i * 0.21, 0.52 + Math.sin(variant + i) * 0.11, 0.28 - Math.abs(i) * 0.1)
        fruit.rotation.z = i * 0.35 + 0.14
        fruit.castShadow = true
        plant.add(fruit)
        // ขั้วผลเป็นชิ้นจิ๋ว ใช้รูปทรงสามเหลี่ยมน้อยแบบชิ้นเล็กของฉาก
        withSmallPartLod(() => part(plant, 3834915, fruit.position.x - i * 0.04, fruit.position.y + 0.173, fruit.position.z, 0.19, 0.116, 0.18, 1))
      }
  }
  // รวมใบ ผล และก้าน ให้เหลือไม่เกิน 3 mesh ต่อแปลง
  mergeByMaterial(plant, leafMaterial, true)
  if (crop !== 2) mergeByMaterial(plant, cropFruitMaterials[crop], true)
  bakeGroup(plant)
  plant.scale.setScalar(STAGE_SCALE[stage])
  return plant
}

/** บัวรดน้ำที่ถือในมือ (ต้นฉบับ 34516–34522) */
export function buildWateringCan(): THREE.Group {
  const can = new THREE.Group()
  part(can, 7784156, 0, 0, 0, 0.43, 0.39, 0.43, 2)
  part(can, 10870509, 0, -0.188, 0, 0.455, 0.053, 0.455, 2)
  part(can, 7519696, -0.29, 0.061, 0, 0.089, 0.5, 0.089, 2).rotation.z = 0.99
  part(can, 5805491, -0.491, 0.208, 0, 0.18, 0.066, 0.18, 2).rotation.z = 0.99
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.164, 0.026, 6, 18), new THREE.MeshLambertMaterial({ color: 4889778 }))
  handle.position.y = 0.193
  can.add(handle)
  return can
}
