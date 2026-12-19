export const point = (x, z) => [x, 0, z];
export function area(id, nameTh, w, d, tint) {
  return {
    id,
    nameTh,
    size: [w, d],
    ground: [{ type: "base", rect: [0, 0, w, d], tint }],
    heights: [],
    objects: [],
    colliders: [],
    walkable: [[0, 0, w, d]],
    water: [],
    exits: [],
    doors: [],
    docks: [],
    spawnPoints: { entry: point(0, 0) },
    interactables: [],
    npcSpots: [],
    waypoints: [],
    forage: [],
    fishing: [],
    tillable: [],
    seasonal: {},
    lighting: [],
  };
}
export function add(
  z,
  model,
  x,
  y,
  w = 0,
  d = w,
  options = {},
  scale = 1,
  rot = 0,
) {
  const pos = point(x, y),
    index = z.objects.length;
  z.objects.push({ model, pos, rot, scale, options });
  if (w) z.colliders.push({ index, rect: [x, y, w, d] });
  return index;
}
export const inside = ([x, , z], [a, b, w, d], pad = 0) =>
  Math.abs(x - a) < w / 2 + pad && Math.abs(z - b) < d / 2 + pad;
export function clear(zone, p, pad = 0.35) {
  return (
    zone.walkable.some((r) => inside(p, r, -pad)) &&
    !zone.colliders.some((c) => inside(p, c.rect, pad)) &&
    !zone.water.some((r) => inside(p, r, pad))
  );
}
// Connect all targets to an integer lattice, retaining only the paths used.
export function route(z) {
  const start = z.spawnPoints.entry,
    queue = [start],
    parents = new Map([[String(start), null]]);
  const goals = [...z.doors, ...z.npcSpots, ...z.exits].map((t) => t.pos);
  const pending = new Set(goals.map(String));
  for (let i = 0; i < queue.length && pending.size; i++) {
    const p = queue[i];
    pending.delete(String(p));
    for (const [dx, dz] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ]) {
      const n = point(p[0] + dx, p[2] + dz);
      if (
        !parents.has(String(n)) &&
        clear(z, n, z.size[0] > 30 ? 0.96 : 0.36)
      ) {
        parents.set(String(n), p);
        queue.push(n);
      }
    }
  }
  if (pending.size) throw Error(z.id + " blocked " + [...pending].join(";"));
  const nodes = new Map();
  for (let p of [start, ...goals]) {
    let prev;
    while (p) {
      const key = String(p),
        seen = nodes.has(key),
        node = nodes.get(key) ?? { pos: p, next: [] };
      nodes.set(key, node);
      if (prev) {
        node.next.push(prev.pos);
        prev.next.push(node.pos);
      }
      if (seen) break;
      prev = node;
      p = parents.get(key);
    }
  }
  z.waypoints = [...nodes.values()];
  return z;
}
