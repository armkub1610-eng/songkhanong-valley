import assert from "node:assert/strict";
import { zones, interiors, festivals } from "./map.mjs";
import { mine, list } from "./mines.mjs";
import { buildZone, overlay } from "./build.mjs";
import { inside, clear } from "./layout.mjs";
import { rows } from "../models/inventory.mjs";
let calls = 0,
  triangles = 0;
function check(z) {
  for (const c of z.colliders)
    for (const k of z.colliders)
      if (c.index < k.index) {
        let [x, y, w, d] = k.rect,
          [a, b, u, v] = c.rect;
        assert(
          Math.abs(x - a) >= (w + u) / 2 || Math.abs(y - b) >= (d + v) / 2,
          z.id + " " + [c.index, k.index],
        );
      }
  for (let p of Object.values(z.spawnPoints)) assert(clear(z, p), z.id);
  const nodes = new Map(z.waypoints.map((n) => [String(n.pos), n])),
    seen = new Set([String(z.spawnPoints.entry)]);
  for (let key of seen) {
    const n = nodes.get(key);
    assert(clear(z, n.pos));
    for (let p of n.next) {
      assert(Math.hypot(p[0] - n.pos[0], p[2] - n.pos[2]) <= 1);
      seen.add(String(p));
    }
  }
  for (let n of [...z.doors, ...z.exits, ...z.npcSpots])
    assert(seen.has(String(n.pos)));
  const g = buildZone(z);
  let t = 0;
  for (const m of g.children) {
    t +=
      ((m.geometry.index ?? m.geometry.attributes.position).count / 3) *
      (m.count ?? 1);
    assert(m.geometry.attributes.position.array.every(Number.isFinite));
    if (m.instanceMatrix) assert(m.instanceMatrix.array.every(Number.isFinite));
  }
  calls = Math.max(calls, g.children.length);
  triangles = Math.max(triangles, t);
  assert(t <= 150000 && g.children.length <= 150);
  g.dispose();
}
for (let z of zones) {
  check(z);
  for (let e of z.exits) {
    let other = zones.find((o) => o.id === e.to);
    assert(
      other.exits.some((a) => a.to === z.id && inside(e.spawn, a.area)) &&
        clear(other, e.spawn),
    );
  }
}
for (const room of interiors) {
  for (const z of [room, ...room.upgrades]) {
    check(z);
    assert(
      zones.some(
        (q) =>
          q.id === z.exits[0].to && q.doors.some((d) => d.interior === room.id),
      ),
    );
  }
}
for (const f of festivals) {
  try {
    check(
      overlay(
        zones.find((z) => z.id === f.zone),
        f,
      ),
    );
  } catch (e) {
    throw Error(f.id + " " + e.message);
  }
}
for (const id of list())
  for (let floor = 1; floor <= 30; floor++) {
    const z = mine(id, { floor });
    assert.deepEqual(z, mine(id, { floor }));
    check(z);
  }
for (let [k, ids] of Object.entries({
  zones,
  rooms: interiors,
  festivals,
  mines: list().map((id) => ({ id })),
  map: [{ id: "valley" }],
}))
  assert.deepEqual(
    ids.map((o) => o.id).sort(),
    rows
      .filter((r) => r[0] === k)
      .map((r) => r[1])
      .sort(),
  );
console.log({ calls, triangles });
function distance(z, start, end) {
  const q = [start],
    visited = new Map([[String(start), 0]]);
  for (let p of q) {
    if (String(p) === String(end)) return visited.get(String(p));
    for (let [x, y] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const v = [p[0] + x, 0, p[2] + y];
      if (!visited.has(String(v)) && clear(z, v, 0.96)) {
        q.push(v);
        visited.set(String(v), visited.get(String(p)) + 1);
      }
    }
  }
  throw Error(z.id);
}
const [farm, town] = zones;
const shopping =
  (distance(farm, farm.doors[0].pos, farm.exits[0].pos) +
    distance(
      town,
      town.exits[0].pos,
      town.doors.find((d) => d.interior === "grocery").pos,
    )) /
  2.2;
let longest = 0;
function travel(z, p, previous, length) {
  longest = Math.max(longest, length + distance(z, p, z.spawnPoints.entry));
  for (const e of z.exits)
    if (e.to !== previous)
      travel(
        zones.find((a) => a.id === e.to),
        e.spawn,
        z.id,
        length + distance(z, p, e.pos),
      );
}
for (let z of zones) travel(z, z.spawnPoints.entry, null, 0);
console.log({ shopping, townSeconds: longest / 2.2 });
assert(shopping <= 40 && longest <= 330);
