// ทะเบียนฉาก 2D ทุกโซน (ไม่แตะ DOM: ใช้ใน worker วาดพื้นด้วย)
import { type Prop } from '../layout'
import type { Scene } from '../scene'
import type { ZoneKey } from '../../data/town'
import { beachScene } from './beach'
import { farmScene } from './farm'
import { dressScene } from './festival'
import { forestScene } from './forest'
import { hillScene } from './hill'
import { mountainScene } from './mountain'
import { plazaScene } from './plaza'
import { ranchScene } from './ranch'
import { roomScene } from './rooms'
import { townScene } from './town'

const SCENES = new Map<string, Scene>([farmScene, townScene, hillScene, ranchScene, beachScene, plazaScene, forestScene, mountainScene].map((s) => [s.id, s]))
/** โซนที่กำลังจัดงานเทศกาล → ฉากที่มีของตกแต่ง (จำไว้ต่อฉากเดิม ฉากชิ้นเดิมไม่ต้องสร้างภาพใหม่) */
const dressed = new Map<string, ZoneKey>()
const DRESSED = new WeakMap<Scene, Scene>()
export const setDressed = (id: string, key: ZoneKey | null): void => void (key ? dressed.set(id, key) : dressed.delete(id))
export const sceneOf = (id: string): Scene | undefined => {
  const s = SCENES.get(id) ?? roomScene(id)
  const key = dressed.get(id)
  if (!s || !key) return s
  if (!DRESSED.has(s)) DRESSED.set(s, dressScene(s, key))
  return DRESSED.get(s)
}
/** เปลี่ยนของที่วางในฟาร์ม (ห้องบ่มไวน์) — ฉากชิ้นใหม่ทำให้ setScene สร้างภาพใหม่ */
export const setFarmProps = (props: Prop[]): void => void SCENES.set(farmScene.id, { ...farmScene, props })
export const allScenes = (): Scene[] => [...SCENES.values()]
