// ตัวสุ่มของงานภาพ (Lehmer / MINSTD) — สูตรเดียวกับเกมต้นฉบับ (readable/game.mjs 23763, 24114)
// ใช้กับ "การจัดวางภาพ" เท่านั้น เพื่อให้ฉากออกมาเหมือนเดิมทุกครั้ง กติกาเกมให้ใช้ sim/rng.ts

const MODULUS = 2147483647
const MULTIPLIER = 16807

/** คืนฟังก์ชันสุ่ม 0..1 ที่ให้ลำดับเดิมเสมอเมื่อ seed เท่ากัน */
export function lehmer(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * MULTIPLIER) % MODULUS
    return state / MODULUS
  }
}

/** seed ของลายพื้นหญ้าในเกมต้นฉบับ */
export const GRASS_SEED = 2805
/** seed ของการจัดวางฉากสวนกลางในเกมต้นฉบับ */
export const SCENE_SEED = 143
