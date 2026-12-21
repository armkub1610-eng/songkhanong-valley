// ค่าภาพอ้างอิงจาก Handoff.pdf หน้า 2–3 — แก้ตัวเลขภาพที่นี่ที่เดียว
export const VISUAL = {
  colors: { grass: 0x9ecf47, water: 0x32a8b4, sky: 0x85dcff, sun: 0xffefd1 },
  camera: {
    fov: 48,
    near: 0.08,
    far: 150,
    zoom: 7.35,
    zoomMin: 3.4,
    zoomMax: 16,
    pullIn: 0.25,
    minDistance: 1,
    yaw: 0,
    /** มุมก้มฐาน = atan(0.315) ≈ 17.5° (ต้นฉบับบรรทัด 36521) ผู้เล่นปรับเพิ่ม/ลดได้ในช่วง tilt */
    pitchSlope: 0.315,
    tilt: [-0.19, 0.91] as const,
    pitchClamp: [0.08, 1.38] as const,
    /** ซูมไกลกว่า 8 จะก้มเพิ่ม 0.041 ต่อหน่วย */
    farTilt: { from: 8, perUnit: 0.041 },
    /** ความสูงจุดมอง: 1.06 เมื่อซูมใกล้สุด เพิ่มอีก 0.91 เมื่อถึงระยะปกติ */
    focusHeight: { base: 1.06, extra: 0.91 },
    zoomResponse: 11,
  },
  sun: { position: [-12, 14, 9] as const, intensity: 2, shadowMap: 1024, shadowExtent: 17, shadowBias: -0.0005 },
  hemi: { sky: 0xfffaff, ground: 0xffe2ba, intensity: 1.75 },
  fog: { color: 0xc0ebff, near: 14, far: 84 },
  skyDome: { radius: 100 },
  grassTexture: { size: 512, blades: 6400, seed: 2805, repeat: [5, 6] as const },
  contactShadow: { size: 64 },
  water: { level: -0.38 },
  quality: {
    low: { pixelRatio: 0.65, shadows: false, label: 'ต่ำ' },
    mid: { pixelRatio: 1, shadows: true, label: 'กลาง' },
    high: { pixelRatio: 1.35, shadows: true, label: 'สูง' },
  },
  /** สีย้อมพื้นผิวดิน Brown Mud 03 ตามสถานะ (ต้นฉบับ 34470) */
  soil: { dry: 16773053, tilled: 16767916, wet: 13610627 },
  plot: { tile: [1.44, 0.16, 1.42] as const, tileY: 0.04, plantY: 0.12, shadow: [1.62, 1.4] as const, shadowY: 0.135 },
  selectRing: { inner: 0.67, outer: 0.72, color: 16772981 },
} as const

/** ท้องฟ้าตามเวลา: [ชั่วโมง, ช่วงวัน] ระหว่างสองจุดผสมสีต่อเนื่อง */
export const SKY = {
  phases: [
    [0, 'night'],
    [4.5, 'night'],
    [6, 'dawn'],
    [8, 'noon'],
    [16, 'noon'],
    [18, 'dusk'],
    [19.5, 'night'],
    [24, 'night'],
  ] as [number, 'dawn' | 'noon' | 'dusk' | 'night'][],
  /** ความหนาม่านสีทับภาพ (คูณค่าของฝั่งกราฟิก) */
  veil: 0.7,
  burstSeconds: { splash: 0.6, dust: 0.6, sparkle: 0.8, hearts: 1.6, smoke: 1.6 },
} as const

export type Quality = keyof typeof VISUAL.quality
export const QUALITY_ORDER: Quality[] = ['low', 'mid', 'high']

/** ภาพไอคอนเรนเดอร์ของเครื่องมือ/ของ (render/thumbs.ts) */
export const THUMB = {
  size: 128,
  hemi: 1.5,
  sun: 1.6,
  /** ทิศกล้อง (มองเฉียงจากหน้า-บน-ขวา) */
  view: [0.8, 0.4, 0.8] as [number, number, number],
  releaseMs: 4000,
} as const
