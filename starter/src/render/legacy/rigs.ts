// ตัวสร้างร่างตัวละคร/สัตว์แบบต้นฉบับ (ใช้ร่วมกันระหว่าง assets/legacy.ts และฉากหลังหมู่บ้าน)
import * as THREE from 'three'
import { createAnimalBuilders } from './animals.generated'
import { createCharacterBuilders } from './characters.generated'
import { bakeGroup } from './kit'

export interface CharacterRig {
  g: THREE.Group
  legs: THREE.Group[]
  arms: THREE.Group[]
  head: THREE.Group
}
export interface DogRig {
  g: THREE.Group
  body: THREE.Group
  head: THREE.Group
  tail: THREE.Group
  legs: { thigh: THREE.Group; shin: THREE.Group; a: number; j: number }[]
}

const holder = new THREE.Group()
let chars: ReturnType<typeof createCharacterBuilders> | null = null
let animals: ReturnType<typeof createAnimalBuilders> | null = null

/** ร่างฐาน 0–4: ผู้เล่นหญิง ผู้เล่นชาย มะปราง นที ลุงเข่ง — รวม mesh ต่อข้อต่อเพื่อลด draw call */
export function buildBaseCharacter(variant: number): CharacterRig {
  chars ??= createCharacterBuilders(holder)
  const rig: CharacterRig = chars.buildBase(variant)
  for (const g of [rig.g, rig.head, ...rig.legs, ...rig.arms]) bakeGroup(g)
  rig.g.removeFromParent()
  return rig
}

/** ชาวบ้าน 0–47 (ต้นฉบับรวม mesh ให้แล้ว) */
export function buildVillagerCharacter(index: number): CharacterRig {
  chars ??= createCharacterBuilders(holder)
  const rig: CharacterRig = chars.buildVillager(index)
  rig.g.removeFromParent()
  return rig
}

/** ตัวสร้างดิบสำหรับฉากหลังหมู่บ้าน (ต้นฉบับเรียก UB/Ul ตรง ๆ แล้วจัดวางเอง) */
export function rawCharacterBuilders() {
  chars ??= createCharacterBuilders(holder)
  return chars
}

export function buildDogRig(): DogRig {
  animals ??= createAnimalBuilders(holder)
  const rig: DogRig = animals.buildDog()
  for (const g of [rig.body, rig.head, rig.tail]) bakeGroup(g)
  for (const l of rig.legs) {
    bakeGroup(l.shin)
    bakeGroup(l.thigh)
  }
  rig.g.removeFromParent()
  return rig
}

export function buildLivestock(kind: number): THREE.Group {
  animals ??= createAnimalBuilders(holder)
  const g = animals.buildLivestock(kind) as THREE.Group
  g.removeFromParent()
  return g
}
