// ค่าภาพอ้างอิงจาก Handoff.pdf หน้า 2–3 — แก้ตัวเลขภาพที่นี่ที่เดียว
export const VISUAL = {
  colors: { grass: 0x9ecf47, water: 0x32a8b4, sky: 0x85dcff, sun: 0xffefd1 },
  camera: { fov: 48, near: 0.08, far: 150, zoom: 7.35, zoomMin: 3.4, zoomMax: 16, pullIn: 0.25,
    // ค่าจากเกมต้นฉบับ: มุมเงย atan(0.315), ปรับได้ −0.19..+0.91, เพิ่ม 0.041 ต่อเมตรเมื่อซูมเกิน 8
    pitch: 0.3052, pitchDown: 0.19, pitchUp: 0.91, pitchPerZoom: 0.041, pitchZoomFrom: 8, yaw: 0,
    targetBase: 1.06, targetRise: 0.91, zoomEase: 11,
  },
  sun: { position: [-12, 14, 9] as const, intensity: 2, shadowMap: 1024, shadowExtent: 17, shadowBias: -0.0005 },
  hemi: { sky: 0xfffaff, ground: 0xffe2ba, intensity: 1.75 },
  fog: { color: 0xc0ecff, near: 14, far: 84 },
  skyDome: { radius: 100 },
  grassTexture: { size: 512, blades: 6400, seed: 2805, repeat: [5, 6] as const },
  contactShadow: { size: 64 },
  water: { level: -0.38, tideAmplitude: 0.05, tidePeriodSec: 40 },
  quality: {
    low: { pixelRatio: 0.65, shadows: false, label: 'ต่ำ' },
    mid: { pixelRatio: 1, shadows: true, label: 'กลาง' },
    high: { pixelRatio: 1.35, shadows: true, label: 'สูง' },
  },
  soil: { dry: 0xa9794f, tilled: 0x8a5a36, wet: 0x5b3a25 },
} as const

export type Quality = keyof typeof VISUAL.quality
export const QUALITY_ORDER: Quality[] = ['low', 'mid', 'high']
