// โซน A สวนกลาง: ผังเดิมใน layout.ts ห่อเป็นฉาก 2D
import { BOUNDS, BRIDGES, FENCES_H, FENCES_V, FIELD_BOX, islandDistance, KOON, landDepth, OUTER, pathDistance, PROPS } from '../layout'
import { Land, lanternGlow, type Scene } from '../scene'

export const farmScene: Scene = {
  id: 'z01-farm',
  bounds: BOUNDS,
  land(x, z) {
    if (landDepth(x, z) < 0.01) return Land.water
    const F = FIELD_BOX
    if (x > F.x0 && x < F.x1 && z > F.z0 && z < F.z1) return Land.soil
    if (pathDistance(x, z) < 0.12) return Land.path
    const d = islandDistance(x, z)
    return d > OUTER.path[0] - 0.2 && d < OUTER.path[1] + 0.2 ? Land.path : Land.grass
  },
  depth: landDepth,
  path(x, z) {
    const d = islandDistance(x, z)
    return Math.min(pathDistance(x, z), Math.max(OUTER.path[0] - d, d - OUTER.path[1]))
  },
  woods: (x, z) => islandDistance(x, z) - OUTER.forest - 0.35,
  forest: ['birch', 'apple', 'pine', 'birch', 'apple', 'bush-green', 'pine', 'bush-flower', 'birch', 'pine', 'rock-b'],
  props: PROPS,
  bridges: BRIDGES,
  fencesH: FENCES_H,
  fencesV: FENCES_V,
  lamps: [
    ...lanternGlow(PROPS),
    [-1.25, -0.7, 86, 120, 0xffa63d, 0.55], [-1.25, -0.7, -14, 140, 0xff9a3a, 0.5],
    [-25.4, -0.9, 80, 110, 0xffb04a, 0.45], [4.45, 11, 92, 60, 0xffb04a, 0.8], [4.45, 11, -4, 64, 0xff9a3a, 0.3],
  ],
  roamers: [
    ['hen', [-17.4, -0.4, -13, 1.6], 0.7, 0.65], ['hen', [-17, -0.2, -12.4, 1.4], 0.9, 0.6], ['hen', [-17.4, 0, -13.2, 1.8], 0.8, 0.7], ['hen', [-16.6, -0.4, -12.8, 1.2], 1, 0.55],
    ['chick', [-16.6, 0, -13, 1.4], 1.1, 0.5], ['chick', [-16.6, 0, -13, 1.4], 1.2, 0.5], ['cow', [-37.4, -3.6, -32, -1], 0.35, 0.7],
  ],
  doors: [],
  field: FIELD_BOX,
  petals: KOON,
  seed: 20261221,
}
