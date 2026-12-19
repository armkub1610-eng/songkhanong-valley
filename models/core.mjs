import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const cache = new Map();
export function dispose(root) {
  root.traverse((m) => {
    if (!m.isMesh || !m.userData.owned) return;
    m.userData.owned = false;
    m.geometry.dispose();
    const entry = cache.get(m.material.userData.cacheKey);
    if (entry && !--entry.refs) {
      cache.delete(m.material.userData.cacheKey);
      m.material.dispose();
    }
  });
  root.removeFromParent();
}
export function catalog(labels, variants, draw, style = "") {
  const names = Object.freeze(labels);
  const list = () => Object.keys(names);
  function options(id) {
    if (!Object.hasOwn(names, id)) throw RangeError(id);
    return variants(id);
  }
  function make(id, opts = {}) {
    const choices = options(id),
      o = { ...opts };
    for (const [key, values] of Object.entries(choices)) {
      o[key] ??= values[0];
      if (!values.includes(o[key])) throw RangeError(key);
    }
    const root = new T.Group(),
      batches = new Map(),
      anchors = {};
    root.name = id;
    function joint(name, x, y, z, parent = root) {
      const g = new T.Group();
      g.name = name;
      g.position.set(x, y, z);
      parent.add(g);
      return g;
    }
    // Geometry is baked in the coordinate system of the nearest moving joint.
    function pen(parent = root) {
      const parts = [];
      batches.set(parts, parent);
      function put(geo, c, x, y, z, rx = 0, ry = 0, rz = 0) {
        const g = geo.index ? geo.toNonIndexed() : geo;
        g.deleteAttribute("uv");
        g.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z);
        if (!style) g.computeVertexNormals();
        const rgb = new T.Color(c),
          colors = new Float32Array(g.attributes.position.count * 3);
        for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
        g.setAttribute("color", new T.BufferAttribute(colors, 3));
        parts.push(g);
      }
      const ball = (w, h, d) => new T.SphereGeometry(1, 7, 4).scale(w, h, d);
      const rounded = (top, base, h, n) => {
        const edge = Math.min(top, base, h * 0.36) * 0.46;
        return new T.LatheGeometry(
          [
            [0, -h / 2],
            [base - edge, -h / 2],
            [base, -h / 2 + edge],
            [top, h / 2 - edge],
            [top - edge, h / 2],
            [0, h / 2],
          ].map(([x, y]) => new T.Vector2(x, y)),
          n,
        );
      };
      if (style === "person")
        return {
          rim: (c, x, y, z, r) =>
            put(new T.TorusGeometry(r, r * 0.1, 3, 12), c, x, y, z),
          box: (c, x, y, z, w, h, d, ...r) =>
            put(ball(w * 0.6, h * 0.6, d * 0.6), c, x, y, z, ...r),
          oval: (c, x, y, z, w, h = w, d = w, ...r) =>
            put(ball(w, h, d), c, x, y, z, ...r),
          gem: (c, x, y, z, w, h = w, d = w, ...r) =>
            put(ball(w, h, d), c, x, y, z, ...r),
          rod: (c, x, y, z, t, b, h, n = 6, ...r) =>
            put(rounded(t, b, h, n), c, x, y, z, ...r),
          round: (c, x, y, z, w, h, d, ...r) =>
            put(
              new T.SphereGeometry(1, 12, 9).scale(w, h, d),
              c,
              x,
              y,
              z,
              ...r,
            ),
        };
      return {
        box: (c, x, y, z, w, h, d, ...r) =>
          put(new T.BoxGeometry(w, h, d), c, x, y, z, ...r),
        oval: (c, x, y, z, w, h = w, d = w, ...r) =>
          put(new T.IcosahedronGeometry(1).scale(w, h, d), c, x, y, z, ...r),
        gem: (c, x, y, z, w, h = w, d = w, ...r) =>
          put(new T.OctahedronGeometry().scale(w, h, d), c, x, y, z, ...r),
        rod: (c, x, y, z, top, base, h, n = 6, ...r) =>
          put(new T.CylinderGeometry(top, base, h, n), c, x, y, z, ...r),
        round: (c, x, y, z, w, h, d, ...r) =>
          put(new T.SphereGeometry(1, 9, 6).scale(w, h, d), c, x, y, z, ...r),
      };
    }
    draw(id, o, { root, pen, joint, anchors, ...pen() });
    for (const [parts, parent] of batches) {
      if (!parts.length) continue;
      const geo = mergeGeometries(parts);
      const attr = geo.attributes.color;
      // Single-colour batches share a tinted material. Mixed batches use vertex colours.
      const first = new T.Color().fromBufferAttribute(attr, 0);
      const solid = attr.array.every((v, i) => v === attr.array[i % 3]);
      const tint = solid ? first.getHex() : 0xffffff;
      const key = style + ":" + tint;
      if (solid) attr.array.fill(1);
      if (!cache.has(key))
        cache.set(key, {
          refs: 0,
          material: new T.MeshLambertMaterial({
            color: tint,
            vertexColors: true,
            flatShading: !style,
          }),
        });
      const entry = cache.get(key);
      entry.material.userData.cacheKey = key;
      entry.refs++;
      const mesh = new T.Mesh(geo, entry.material);
      mesh.userData.owned = true;
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
    const bounds = new T.Box3().setFromObject(root, true),
      s = bounds.getSize(new T.Vector3()),
      center = bounds.getCenter(new T.Vector3());
    center.y = bounds.min.y;
    for (const child of root.children) child.position.sub(center);
    for (const a of Object.values(anchors))
      a.forEach((v, i) => (a[i] = v - center.getComponent(i)));
    root.userData = {
      id,
      options: o,
      size: { width: s.x, depth: s.z, height: s.y },
      anchors,
    };
    root.traverse((g) => {
      if (g !== root && g.isGroup) g.userData.rest = g.position.toArray();
    });
    return root;
  }
  return { names, list, options, make };
}
export function ring(n, fn) {
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n;
    fn(Math.sin(a), Math.cos(a), a, i);
  }
}
