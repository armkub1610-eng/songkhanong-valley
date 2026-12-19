import * as T from "three";
import assert from "node:assert/strict";
// Orthographic, 8 m from centre, 36 degrees down and 32 degrees around Y.
// Fixed pixels per metre within a category. Rasterize triangles, never colours.
export function mask(root, density) {
  const ctr = new T.Box3().setFromObject(root, true).getCenter(new T.Vector3());
  const view = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
  view.position.setFromSphericalCoords(8, 0.942, 0.559).add(ctr);
  view.lookAt(ctr);
  view.updateMatrixWorld();
  const pixels = new Set(),
    v = new T.Vector3();
  root.traverse((mesh) => {
    if (!mesh.isMesh || mesh.material.opacity < 0.5) return;
    const g = mesh.geometry.index
        ? mesh.geometry.toNonIndexed()
        : mesh.geometry,
      p = g.attributes.position;
    const mat = new T.Matrix4().multiplyMatrices(
      view.matrixWorldInverse,
      mesh.matrixWorld,
    );
    const x = [],
      y = [];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mat);
      x.push(v.x * density);
      y.push(v.y * density);
      if (i % 3 !== 2) continue;
      for (let j = Math.ceil(Math.min(...y)); j <= Math.max(...y); j++) {
        let lo = Infinity,
          hi = -Infinity;
        for (let k = 0; k < 3; k++) {
          const b = (k + 1) % 3;
          if (y[k] > j === y[b] > j) continue;
          const a = x[k] + ((j - y[k]) * (x[b] - x[k])) / (y[b] - y[k]);
          lo = Math.min(lo, a);
          hi = Math.max(hi, a);
        }
        for (let k = Math.ceil(lo); k <= hi; k++) pixels.add(j * 65536 + k);
      }
      x.length = y.length = 0;
    }
  });
  assert(pixels.size, root.name);
  return pixels;
}
export function compare(groups, density) {
  const masks = groups.map(([id, g]) => [id, mask(g, density)]);
  const failures = [];
  let worst = 0;
  for (let i = 0; i < masks.length; i++)
    for (let j = 0; j < i; j++) {
      const [a, A] = masks[i],
        [b, B] = masks[j];
      let n = 0;
      for (const p of A.size < B.size ? A : B)
        if ((A.size < B.size ? B : A).has(p)) n++;
      const score = n / (A.size + B.size - n);
      worst = Math.max(worst, score);
      if (score > 0.85) failures.push([a, b, score.toFixed(3)]);
    }
  return { worst, failures };
}
export async function silhouettes(category, settings = [{}], density = 100) {
  const m = await import("./" + category + ".mjs");
  let errors = [],
    max = 0;
  for (const o of settings) {
    const items = m.list().map((id) => [id, m.make(id, o)]);
    const { worst, failures } = compare(items, density);
    max = Math.max(max, worst);
    errors.push(...failures);
    items.forEach(([, g]) => m.dispose(g));
  }
  console.log(
    category,
    "max IoU",
    max.toFixed(4),
    errors.length,
    errors.slice(0, 20),
  );
  assert.equal(errors.length, 0, category + " silhouette overlap > 85%");
}
