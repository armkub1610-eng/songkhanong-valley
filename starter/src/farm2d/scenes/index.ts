// ทะเบียนฉาก 2D ทุกโซน (ไม่แตะ DOM: ใช้ใน worker วาดพื้นด้วย)
import type { Scene } from '../scene'
import { beachScene } from './beach'
import { farmScene } from './farm'
import { hillScene } from './hill'
import { ranchScene } from './ranch'
import { roomScene } from './rooms'
import { townScene } from './town'

const SCENES = new Map<string, Scene>([farmScene, townScene, hillScene, ranchScene, beachScene].map((s) => [s.id, s]))
export const sceneOf = (id: string): Scene | undefined => SCENES.get(id) ?? roomScene(id)
export const allScenes = (): Scene[] => [...SCENES.values()]
