// ผลผลิตแบบหมุนเส้นหน้าตัด (LatheGeometry) — ย้ายจากเกมต้นฉบับ (readable/game.mjs 23828–23853)
// ผลทุกชนิดในเกมวาดเส้นขอบครึ่งซีก (รัศมี, ความสูง) แล้วหมุนรอบแกนตั้ง ผิวใช้ MeshPhongMaterial ให้มีประกายเล็กน้อย
// ต่างจากชิ้นอื่นทั้งเกมที่เป็น Lambert ด้าน → ผลผลิตจึงดู "ฉ่ำ" เด่นออกมาจากใบ
import * as THREE from 'three'

export type Profile = readonly (readonly [radius: number, height: number])[]

/** หมุนเส้นหน้าตัดเป็นทรงผล */
export function latheGeometry(profile: Profile, segments: number): THREE.LatheGeometry {
  return new THREE.LatheGeometry(
    profile.map(([r, h]) => new THREE.Vector2(r, h)),
    segments,
  )
}

const glossyByColor = new Map<number, THREE.MeshPhongMaterial>()

/** วัสดุผิวผลผลิต: Phong ประกาย 22 แสงสะท้อนสี #885566 (ค่าต้นฉบับ) */
export function glossy(color: number): THREE.MeshPhongMaterial {
  let m = glossyByColor.get(color)
  if (!m) {
    m = new THREE.MeshPhongMaterial({ color, shininess: 22, specular: 0x885566 })
    glossyByColor.set(color, m)
  }
  return m
}

/** เส้นหน้าตัดของผลในเกมต้นฉบับ */
export const PROFILE = {
  /** พริก: เรียวยาวปลายแหลม */
  chili: [
    [0.005, -0.29],
    [0.042, -0.19],
    [0.076, -0.04],
    [0.086, 0.09],
    [0.068, 0.15],
    [0.01, 0.17],
  ],
  /** มะเขือม่วง: อ้วนป้อมก้นกลม */
  eggplant: [
    [0.001, -0.28],
    [0.11, -0.25],
    [0.16, -0.17],
    [0.16, -0.03],
    [0.11, 0.09],
    [0.085, 0.19],
    [0.005, 0.22],
  ],
} as const satisfies Record<string, Profile>

export const PRODUCE_COLOR = { chili: 0xf5260a, eggplant: 0x7221af, calyx: 0x3a8423 }
