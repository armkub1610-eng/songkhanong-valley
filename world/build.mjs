import * as T from "three";
import * as buildings from "../models/buildings.mjs";
import * as props from "../models/props.mjs";
import * as nature from "../models/nature.mjs";
import { route } from "./layout.mjs";
const modules = { buildings, props, nature };
export function overlay(z, f) {
  if (z.id !== f.zone) throw RangeError(f.id);
  return route({
    ...z,
    objects: z.objects.concat(f.objects),
    colliders: z.colliders.concat(
      f.colliders.map((c) => ({ ...c, index: c.index + z.objects.length })),
    ),
    npcSpots: z.npcSpots.concat(f.npcSpots),
  });
}
export function buildZone(zone, { season = "spring", initial = true } = {}) {
  const group = new T.Group(),
    bins = new Map(),
    sources = [];
  group.name = zone.id;
  group.userData.colliders = zone.colliders.filter(
    (c) => initial || !zone.objects[c.index].initialOnly,
  );
  group.colliders = group.userData.colliders;
  for (const [
    i,
    {
      rect: [x, z, w, d],
      tint,
      type,
    },
  ] of zone.ground.entries()) {
    const m = new T.Mesh(
      new T.BoxGeometry(w, 0.06, d),
      new T.MeshLambertMaterial({ color: tint }),
    );
    m.position.set(
      x,
      -0.03 +
        i * 0.003 +
        (type === "water" ? (zone.seasonal[season]?.water ?? 0) * 0.005 : 0),
      z,
    );
    group.add(m);
  }
  for (const obj of zone.objects) {
    if (!initial && obj.initialOnly) continue;
    const [kind, id] = obj.model.split(":"),
      mod = modules[kind],
      options = { ...obj.options };
    if (mod.options(id).season) options.season = season;
    const key = JSON.stringify([kind, id, options]);
    if (!bins.has(key)) {
      const root = mod.make(id, options);
      root.updateMatrixWorld(true);
      sources.push(() => mod.dispose(root));
      bins.set(key, { root, matrices: [] });
    }
    const mat = new T.Matrix4()
      .makeRotationY(obj.rot)
      .scale(new T.Vector3().setScalar(obj.scale))
      .setPosition(...obj.pos);
    bins.get(key).matrices.push(mat);
  }
  for (const { root, matrices } of bins.values())
    root.traverse((m) => {
      if (!m.isMesh) return;
      const batch = new T.InstancedMesh(
        m.geometry,
        m.material,
        matrices.length,
      );
      matrices.forEach((mat, i) =>
        batch.setMatrixAt(i, mat.clone().multiply(m.matrixWorld)),
      );
      group.add(batch);
    });
  group.dispose = () => {
    for (const m of group.children) {
      if (m.isInstancedMesh) m.dispose();
      else {
        m.geometry.dispose();
        m.material.dispose();
      }
    }
    group.clear();
    sources.splice(0).forEach((f) => f());
    group.removeFromParent();
  };
  return group;
}
export function dispose(group) {
  group.dispose();
}
