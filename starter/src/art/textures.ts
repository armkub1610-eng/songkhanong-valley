// พื้นผิวภาพถ่าย CC0 จาก Poly Haven (ชุดเดียวกับเกมต้นฉบับ ดู CREDITS.md)
import * as THREE from 'three'
import planksUrl from './textures/planks.jpg'
import soilUrl from './textures/soil.jpg'

const cache = new Map<string, THREE.Texture>()

function load(url: string): THREE.Texture {
  let texture = cache.get(url)
  if (!texture) {
    texture = new THREE.TextureLoader().load(url)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    cache.set(url, texture)
  }
  return texture
}

/** ลายไม้กระดาน (Brown Planks 03) สำหรับฝาเรือนและบานประตูน้ำ */
export const planksTexture = () => load(planksUrl)
/** ลายดิน (Brown Mud 03) สำหรับแปลงผัก ย้อมสีตามสถานะแห้ง/พรวน/เปียก */
export const soilTexture = () => load(soilUrl)

/** สีย้อมดินของเกมต้นฉบับ (readable/game.mjs 34476) */
export const SOIL_TINT = { dry: 0xfff0bd, tilled: 0xffdcac, wet: 0xcfae83 }
