// ของตกแต่งวันงานเทศกาล: เวทีเตี้ย (เดินขึ้นได้) เสาโคม 2 ต้น (ชนได้) และธงราวเหนือหัว อยู่หลังจุดร่วมงานของโซน
// ภาพเปลี่ยนตามฤดู (ช่อง @0–3 จาก tools/make-festival.mjs) · ขึ้นทั้งวันของวันงาน เฉพาะโซนที่จัด
import type { ZoneKey } from '../../data/town'
import { box, footOf, toRect, type Prop } from '../layout'
import type { Scene } from '../scene'
import type { ZoneRect } from '../../world/types'

/** [กลางเวที x, แนวเสา z] ของแต่ละโซน (จุดร่วมงานอยู่หน้าเวที) */
export const FAIR_AT: Record<ZoneKey | 'F' | 'G' | 'H', [number, number]> = { A: [-10.5, -0.1], B: [-4, 1.9], C: [6.2, 0.8], D: [0, 14.6], E: [-11, -0.7], F: [0, 2], G: [11, 1.2], H: [-3, -17.4] }
/** ครึ่งระยะระหว่างเสา (ม.): ธงราวกว้าง 160 px พอดีหัวเสา */
const HALF = 2.5
const posts = (key: ZoneKey): [number, number][] => { const [x, z] = FAIR_AT[key]; return [[x - HALF, z], [x + HALF, z]] }

export const fairProps = (key: ZoneKey): Prop[] => {
  const [x, z] = FAIR_AT[key]
  return [
    { sprite: 'fest-stage', at: [x, z + 0.75], flat: true, shadow: 'none' },
    ...posts(key).map((at): Prop => ({ sprite: 'fest-post', at, solid: box(at[0] - 0.28, at[1] - 0.3, at[0] + 0.28, at[1]), foot: [0.28, 0.3], shadow: 'round' })),
    { sprite: 'fest-flags', at: [x, z - 1.62], sort: z + 0.02, shadow: 'none' },
  ]
}
export const fairBlocks = (key: ZoneKey): ZoneRect[] => fairProps(key).map(footOf).filter((b) => !!b).map(toRect)
/** ฉากเดิม + ของตกแต่ง + แสงโคม */
export const dressScene = (s: Scene, key: ZoneKey): Scene => ({
  ...s,
  props: [...s.props, ...fairProps(key)],
  lamps: [...s.lamps, ...posts(key).flatMap(([x, z]): Scene['lamps'] => [[x - 0.4, z, 57, 60, 0xffb45a, 0.6], [x + 0.4, z, 57, 60, 0xffb45a, 0.6]])],
})
