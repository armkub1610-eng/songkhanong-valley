import RAPIER from '@dimforge/rapier3d-compat'
import { FIXED_DT, PLAYER } from '../data/player'

// กลุ่มชน: SOLID = บังทั้งผู้เล่นและกล้อง, BLOCK = กันเดินอย่างเดียว (ขอบโซน/ผิวน้ำ)
const SOLID = 0x0001
const BLOCK = 0x0002
const PLAYER_G = 0x0004
const groups = (member: number, filter: number) => ((member << 16) | filter) >>> 0
const G_SOLID = groups(SOLID, 0xffff)
const G_BLOCK = groups(BLOCK, 0xffff)
const G_PLAYER = groups(PLAYER_G, SOLID | BLOCK)
const G_CAMERA_RAY = groups(0xffff, SOLID)

export interface Vec3Like {
  x: number
  y: number
  z: number
}

export interface Physics {
  addBox(
    center: Vec3Like,
    half: Vec3Like,
    rotYDeg: number,
    kind: 'solid' | 'block',
  ): () => void
  /** ขยับผู้เล่นตามความเร็ว (ม./วิ) หนึ่งก้าว fixed แล้วคืนตำแหน่งเท้า */
  movePlayer(vx: number, vz: number): Vec3Like
  teleportPlayer(x: number, z: number): void
  playerPos(): Vec3Like
  /** ระยะที่กล้องอยู่ได้โดยไม่ทะลุของแข็ง (ยิง ray จากเป้าไปหากล้อง) */
  cameraDistance(from: Vec3Like, dir: Vec3Like, max: number): number
  clear(): void
}

/** ต้อง await ก่อนเริ่มลูป (CLAUDE.md) */
export async function createPhysics(): Promise<Physics> {
  await RAPIER.init()
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  world.timestep = FIXED_DT

  const capsuleHalf = (PLAYER.height - PLAYER.radius * 2) / 2
  const centerY = PLAYER.height / 2 + 0.02
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, centerY, 0),
  )
  const collider = world.createCollider(
    RAPIER.ColliderDesc.capsule(capsuleHalf, PLAYER.radius).setCollisionGroups(G_PLAYER),
    body,
  )
  const controller = world.createCharacterController(0.02)
  controller.enableAutostep(PLAYER.stepHeight, 0.15, false)
  controller.enableSnapToGround(0.3)
  controller.setSlideEnabled(true)
  controller.setMaxSlopeClimbAngle((50 * Math.PI) / 180)

  const statics: RAPIER.Collider[] = []
  const desired = { x: 0, y: 0, z: 0 }
  const next = { x: 0, y: centerY, z: 0 }
  const foot = { x: 0, y: 0, z: 0 }
  const ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 })

  const syncFoot = () => {
    const t = body.translation()
    foot.x = t.x
    foot.y = t.y - centerY
    foot.z = t.z
    return foot
  }

  return {
    addBox(center, half, rotYDeg, kind) {
      const a = (rotYDeg * Math.PI) / 360
      const desc = RAPIER.ColliderDesc.cuboid(half.x, half.y, half.z)
        .setTranslation(center.x, center.y, center.z)
        .setRotation({ x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) })
        .setCollisionGroups(kind === 'solid' ? G_SOLID : G_BLOCK)
      const made = world.createCollider(desc)
      statics.push(made)
      world.step() // ให้ query pipeline เห็น collider ใหม่ทันที
      return () => {
        const i = statics.indexOf(made)
        if (i < 0) return
        statics.splice(i, 1)
        world.removeCollider(made, false)
        world.step()
      }
    },
    movePlayer(vx, vz) {
      desired.x = vx * FIXED_DT
      desired.y = -4 * FIXED_DT
      desired.z = vz * FIXED_DT
      controller.computeColliderMovement(collider, desired, undefined, G_PLAYER)
      const m = controller.computedMovement()
      const t = body.translation()
      next.x = t.x + m.x
      next.y = Math.max(centerY, t.y + m.y)
      next.z = t.z + m.z
      body.setNextKinematicTranslation(next)
      world.step()
      return syncFoot()
    },
    teleportPlayer(x, z) {
      body.setTranslation({ x, y: centerY, z }, true)
      body.setNextKinematicTranslation({ x, y: centerY, z })
      world.step()
      syncFoot()
    },
    playerPos: syncFoot,
    cameraDistance(from, dir, max) {
      ray.origin.x = from.x
      ray.origin.y = from.y
      ray.origin.z = from.z
      ray.dir.x = dir.x
      ray.dir.y = dir.y
      ray.dir.z = dir.z
      const hit = world.castRay(ray, max, true, undefined, G_CAMERA_RAY, collider)
      return hit ? hit.timeOfImpact : max
    },
    clear() {
      for (const c of statics) world.removeCollider(c, false)
      statics.length = 0
      world.step()
    },
  }
}
