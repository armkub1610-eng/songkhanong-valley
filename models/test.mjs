import assert from "node:assert/strict";
import * as T from "three";
function casesFor(options) {
  return Object.entries(options).reduce(
    (rows, [key, values]) =>
      rows.flatMap((row) => values.map((v) => ({ ...row, [key]: v }))),
    [{}],
  );
}
async function check(category, count, limit) {
  const m = await import("./" + category + ".mjs");
  const path = category.startsWith("..")
    ? category.slice(3) + ".mjs"
    : "models/" + category + ".mjs";
  assert.deepEqual(
    m.list().sort(),
    rows
      .filter((r) => r[4] === path && r[5] === "เสร็จ")
      .map((r) => r[1])
      .sort(),
  );
  assert.deepEqual(m.list(), Object.keys(m.names));
  assert.equal(m.list().length, count);
  let max = 0,
    n = 0;
  for (const id of m.list()) {
    assert.match(id, /^[a-z]+$/);
    assert(m.names[id]);
    for (const opts of casesFor(m.options(id))) {
      const g = m.make(id, opts);
      assert(g.isGroup);
      let triangles = 0;
      const bounds = new T.Box3().setFromObject(g, true),
        s = bounds.getSize(new T.Vector3()),
        center = bounds.getCenter(new T.Vector3());
      assert(
        Math.max(
          Math.abs(center.x),
          Math.abs(center.z),
          Math.abs(bounds.min.y),
        ) < 1e-5,
        id,
      );
      const { width, depth, height } = g.userData.size;
      assert(Math.hypot(width - s.x, depth - s.z, height - s.y) < 1e-6, id);
      assert([s.x, s.y, s.z].every((v) => v > 0 && Number.isFinite(v)));
      assert(Object.values(g.userData.anchors).flat().every(Number.isFinite));
      g.traverse((p) => {
        if (!p.isMesh) return;
        for (const a of Object.values(p.geometry.attributes))
          assert(a.array.every(Number.isFinite), id);
        triangles +=
          (p.geometry.index?.count ?? p.geometry.attributes.position.count) / 3;
      });
      assert(triangles > 0 && triangles <= limit, id + " " + triangles);
      max = Math.max(max, triangles);
      n++;
      for (const clip of m.clips ?? []) {
        m.animate(g, clip, 0.48);
        g.updateMatrixWorld(true);
        g.traverse((p) =>
          assert(p.matrixWorld.elements.every(Number.isFinite)),
        );
      }
      m.dispose(g);
    }
  }
  console.log(category, n, "variants, peak", max, "/", limit);
}

// flowers
// Tests for flowers
await check("flowers", 22, 300);
// End flowers

// animals
// Tests for animals
await check("animals", 47, 1200);
// End animals

// buildings
// Tests for buildings
await check("buildings", 39, 3000);
// End buildings

// props
// Tests for props
await check('props', 172, 300)
// End props

// nature
// Tests for nature
await check('nature', 18, 300)
// End nature

// characters
// Tests for characters
await check('characters', 56, 1200)
// End characters
import { audit, rows } from "./inventory.mjs";
audit();
await check("../crops/harvest", 27, 300);
import { silhouettes } from "./silhouette.mjs";
await silhouettes(
  "flowers",
  ["seedling", "young", "growing", "ripe"].map((stage) => ({ stage })),
  240,
);
await silhouettes("animals", [{}], 220);
await silhouettes("buildings", [{}], 32);
await silhouettes('characters',[{}],110)
await silhouettes('props',[{}],110)
await silhouettes('nature',[{}],72)
