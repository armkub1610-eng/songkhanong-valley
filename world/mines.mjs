import { area, point, add, route } from "./layout.mjs";
export const names = { yard: "เหมืองท้ายอู่", tide: "เหมืองน้ำลด" },
  list = () => Object.keys(names);
export function mine(id, { seed = 1, floor = 1 } = {}) {
  if (
    !list().includes(id) ||
    !Number.isInteger(floor) ||
    floor < 1 ||
    floor > 30
  )
    throw RangeError(id);
  let state = (seed ^ (floor * 673) ^ (id === "yard" ? 517 : 827)) >>> 0;
  const rand = (n) =>
    Math.floor(
      ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296) *
        n,
    );
  const a = 6 + rand(4),
    b = 6 + rand(4),
    z = area(id, names[id], a * 2, b * 2, id === "yard" ? 0x93755e : 0x567589);
  z.seed = seed;
  z.floor = floor;
  z.ore = [];
  z.drops = [];
  z.stairs = [];
  if (id === "tide") z.available = ["winter"];
  for (let k of [-1, 1]) {
    let pos = point(0, k * (b - 2));
    if (k === 1 && floor === 30) continue;
    z.stairs.push({ pos, floor: floor + k, hidden: k > 0 });
    if (k < 0) add(z, "props:ladder", 0, pos[2]);
    z.npcSpots.push({ id: k === 1 ? "down" : "up", pos });
  }
  for (let x = 2 - a; x < a - 1; x += 2)
    for (let y = 2 - b; y < b - 1; y += 2) {
      if (Math.abs(x) < 2 || Math.abs(y) < 2 || rand(4) === 0) continue;
      const index = add(z, "props:stone", x, y, 0.72, 0.72, {}, 1.43);
      z.ore.push({
        index,
        id:
          id === "tide" && rand(3)
            ? ["flake", "shimmer"][rand(2)]
            : ["scrap", "copper", "silver", "gold", "canalstar"][
                rand(Math.min(5, 2 + Math.floor(floor / 7)))
              ],
      });
    }
  if (floor < 29)
    z.drops.push({
      pos: point(a - 2, 0),
      floor: Math.min(30, floor + 2 + rand(4)),
    });
  if (id === "tide" && floor >= 24)
    z.treasure =
      floor === 30
        ? "goldseed"
        : {
            id: ["hoe", "hammer", "axe", "can", "sickle"][floor % 5],
            level: "cursed",
          };
  return route(z);
}
