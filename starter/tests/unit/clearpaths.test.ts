import { expect, it } from 'vitest'
import { allScenes } from '../../src/farm2d/scenes'

it('ไม่มีต้นไม้ขวางกลางซอยแคบ (ลานกว้างมีต้นไม้ให้ร่มได้)', () => {
  const bad = allScenes().flatMap((s) =>
    s.props.filter((p) => p.shadow === 'tree' && s.path(p.at[0], p.at[1] - 0.2) < -0.4 && s.path(p.at[0] - 1.8, p.at[1]) > 0 && s.path(p.at[0] + 1.8, p.at[1]) > 0).map((p) => `${s.id} ${p.sprite} ${p.at}`))
  expect(bad).toEqual([])
})
