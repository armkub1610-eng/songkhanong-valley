import { CONTROLS } from '../data/controls'
import { PLAYER } from '../data/player'

/** ความเร็วตามแรงโยก 0..1: ต่ำกว่า walkFrom หยุด, โยกเบาเดินช้า, ถึง runFrom เดิน, เกินนั้นไล่ขึ้นถึงวิ่งแบบต่อเนื่อง */
export function speedForStrength(strength: number): number {
  const s = Math.min(1, Math.max(0, strength))
  if (s < CONTROLS.walkFrom) return 0
  if (s < CONTROLS.walkFull) return (PLAYER.walkSpeed * s) / CONTROLS.walkFull
  if (s <= CONTROLS.runFrom) return PLAYER.walkSpeed
  return PLAYER.walkSpeed + ((s - CONTROLS.runFrom) / (1 - CONTROLS.runFrom)) * (PLAYER.runSpeed - PLAYER.walkSpeed)
}
