// ฉากประกอบสำเร็จรูปที่โซนเรียกใช้ด้วย id (ZoneData.scenery) — วาดพื้น น้ำ และของประกอบฉากเอง
import * as THREE from 'three'
import { LIGHT } from '../data/light'
import { buildLibraryCorner, buildRiverBackdrop } from './legacy/backdrop.generated'
import { buildGardenScene, buildRanchScenery } from './legacy/gardenScene.generated'
import { leafMaterial, mergeByMaterial, withSmallPartLod } from './legacy/kit'
import { rawCharacterBuilders } from './legacy/rigs'
import { buildVillageBackdrop } from './legacy/village.generated'

export interface Scenery {
  /** time วินาที; tide −1..1 จาก sim */
  update(time: number, tide: number): void
  waterTime(): number
  waterLevel(): number
  dispose(): void
}

type Builder = (root: THREE.Group) => Scenery

const builders: Record<string, Builder> = {
  /** สวนกลางของเกมต้นฉบับ (พื้นหญ้า คลอง บ้านปู่ ต้นไม้ ดอกไม้ รั้ว ท่าน้ำ กอบัว เป็ด ฉากหลัง + คอกริมสวน) */
  'legacy-garden'(root) {
    return withSmallPartLod(() => legacyGarden(root))
  },
}

function legacyGarden(root: THREE.Group): Scenery {
  {
    const s = buildGardenScene(root)
    buildRanchScenery(root)
    const near = new Set(root.children)
    // หมู่บ้านริมทางเป็นฉากหลัง (ต้นฉบับเป็นโลกเดียวต่อเนื่อง) — ซ่อนห้องภายในและงานเทศกาล
    const chars = rawCharacterBuilders()
    const village = buildVillageBackdrop(root, chars.buildBase, chars.buildVillager)
    village.party.visible = false
    for (const b of village.buildings) b.room.visible = false
    const far = buildRiverBackdrop(root)
    far.boat.visible = false
    for (const sp of far.splashes) sp.visible = false
    const library = buildLibraryCorner(root, chars.buildBase, chars.buildVillager)
    library.room.visible = false
    for (const pile of library.piles) pile.visible = false
    // ฉากหลังไกล (หมู่บ้าน ฝั่งตรงข้าม) อยู่นอกกรอบเงา ±17 รอบผู้เล่น จึงไม่ต้องวาดในรอบเงา
    for (const child of root.children)
      if (!near.has(child)) child.traverse((o) => (o.castShadow = false))
    // รวมใบไม้และชิ้นไม้ลายกระดานให้เหลืออย่างละ mesh เดียว
    mergeByMaterial(root, leafMaterial, false)
    mergeByMaterial(root, s.plankMaterial, true)
    const river = s.river as THREE.Mesh
    const uTime = s.riverTime as { value: number }
    return {
      update(time, tide) {
        uTime.value = time
        river.position.y = LIGHT.water.base + tide * LIGHT.water.amplitude + LIGHT.water.ripple * Math.sin(time * 2)
      },
      waterTime: () => uTime.value,
      waterLevel: () => river.position.y,
      dispose() {
        root.traverse((o) => {
          const m = o as THREE.Mesh
          if (m.isMesh && (m === s.staticMesh || m.userData.baked)) m.geometry.dispose()
        })
        ;(s.lawn.material as THREE.MeshLambertMaterial).map?.dispose()
      },
    }
  }
}

export function hasScenery(id: string): boolean {
  return Object.hasOwn(builders, id)
}

export function buildScenery(id: string, root: THREE.Group): Scenery {
  if (!hasScenery(id)) throw new RangeError(`ไม่พบฉากประกอบ ${id}`)
  return builders[id](root)
}
