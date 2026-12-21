// ระดับและจังหวะเสียง (HARVEST_PLAN 13.3)
export const SOUND = {
  /** เพลงเบาลงตามสถานการณ์ */
  rainMusic: 0.6,
  indoorMusic: 0.7,
  /** เพลงกลางคืนตั้งแต่ชั่วโมงนี้ ถึงเช้า */
  nightFrom: 18,
  nightTo: 5,
  /** เปลี่ยนเพลงแบบเฟดข้าม (วินาที) */
  fade: 1.5,
  /** เสียงฝนยาว 2.4 วิ เล่นซ้ำซ้อนกันเล็กน้อย */
  rainEvery: 1.9,
  rainVolume: 0.5,
  /** ก้าวเดินทุกกี่เมตร */
  stride: 0.85,
  stepVolume: 0.35,
  voiceVolume: 0.1,
} as const
