import { crop, names } from "./crops.mjs";
import assert from "node:assert/strict";
assert.equal(Object.keys(names).length, 12);
for (const id of Object.keys(names)) {
  const a = crop(id).children[0].geometry.attributes;
  assert(a.position.count > 0 && a.position.count % 3 === 0);
  for (const k of ["position", "normal", "color"]) {
    assert.equal(a[k].count, a.position.count);
    assert(a[k].array.every(Number.isFinite));
  }
}
