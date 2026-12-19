import * as T from "three";
export const names = {
  turnip: "หัวผักกาด",
  potato: "มันฝรั่ง",
  cabbage: "กะหล่ำปลี",
  strawberry: "สตรอว์เบอร์รี",
  tomato: "มะเขือเทศ",
  corn: "ข้าวโพด",
  pineapple: "สับปะรด",
  pumpkin: "ฟักทอง",
  eggplant: "มะเขือม่วง",
  yam: "มันเทศ",
  grapes: "องุ่น",
  apple: "แอปเปิล",
};
const { sin, cos, PI } = Math;
function ring(n, f) {
  for (let i = 0; i < n; i++) f((i * 2 * PI) / n, i);
}
export function crop(id) {
  const root = new T.Group(),
    parts = [],
    colors = [];
  function add(g, color, x = 0, y = 0, z = 0, tilt = 0, yaw = 0) {
    g.rotateZ(tilt).rotateY(yaw).translate(x, y, z);
    let p = (g.index ? g.toNonIndexed() : g).attributes.position.array,
      c = new T.Color(color);
    for (let i = 0; i < p.length; i += 3) {
      parts.push(p[i], p[i + 1], p[i + 2]);
      colors.push(c.r, c.g, c.b);
    }
  }
  function ball(c, x, y, z, w, h = w, d = w, t = 0, a = 0) {
    add(new T.SphereGeometry(1, 12, 8).scale(w, h, d), c, x, y, z, t, a);
  }
  function shape(c, profile, x = 0, y = 0, z = 0, t = 0) {
    add(
      new T.LatheGeometry(
        profile.map((v) => new T.Vector2(...v)),
        16,
      ),
      c,
      x,
      y,
      z,
      t,
    );
  }
  function stem(y, c = 0x754122) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          [
            [0, y, 0],
            [0.04, y + 0.24, 0],
            [0.2, y + 0.36, 0],
          ].map((v) => new T.Vector3(...v)),
        ),
        6,
        0.055,
        7,
      ),
      c,
    );
  }
  function leaves(y, n, l, w, h, bend, off = 0) {
    ring(n, (a, i) => {
      let v = [],
        idx = [];
      for (let j = 0; j <= 8; j++) {
        let u = j / 8,
          r = w * Math.pow(sin(PI * u), 0.75);
        for (let k of [-1, 0, 1])
          v.push(k * r, h * u + bend * sin(PI * u) + (k ? 0 : r * 0.38), l * u);
        let b = j * 3;
        if (j)
          for (let m of [b, b + 1])
            idx.push(m - 3, m, m + 1, m - 3, m + 1, m - 2);
      }
      add(
        new T.BufferGeometry()
          .setAttribute("position", new T.Float32BufferAttribute(v, 3))
          .setIndex(idx),
        [0x579423, 0x83b52b, 0x33762f][i % 3],
        0,
        y,
        0,
        0,
        a + off,
      );
    });
  }
  switch (id) {
    case "turnip":
      shape(0xffefcf, [
        [0, -0.84],
        [0.08, -0.55],
        [0.39, -0.4],
        [0.54, -0.17],
        [0.52, 0.06],
        [0.35, 0.22],
        [0, 0.24],
      ]);
      leaves(0.19, 7, 0.77, 0.21, 0.43, 0.32);
      leaves(0.19, 4, 0.36, 0.17, 0.85, 0.16);
      break;
    case "potato":
      for (let i of [-1, 1]) {
        let x = i * 0.39,
          z = -i * 0.24;
        ball(i > 0 ? 0xcf833b : 0xe8a753, x, 0, z, 0.57, 0.44, 0.44, 0.2);
        for (let [u, v] of [
          [-0.28, 0.13],
          [0.14, 0.28],
          [0.28, -0.08],
          [-0.14, -0.12],
        ])
          ball(
            0x935121,
            x + u,
            v,
            z + 0.44 * Math.sqrt(1 - (u / 0.57) ** 2 - (v / 0.44) ** 2) - 0.015,
            0.048,
            0.035,
            0.036,
          );
      }
      break;
    case "cabbage":
      ball(0xbadc51, 0, 0, 0, 0.66, 0.59, 0.66);
      ring(9, (a, i) =>
        ball(
          [0x76ad24, 0x97ca39, 0x52972e][i % 3],
          0.54 * cos(a),
          -0.04,
          -0.54 * sin(a),
          0.17,
          0.58,
          0.37,
          0.28,
          a,
        ),
      );
      ring(5, (a) =>
        ball(
          0xc8e85e,
          0.26 * cos(a),
          0.41,
          -0.26 * sin(a),
          0.26,
          0.19,
          0.34,
          0.48,
          a,
        ),
      );
      break;
    case "strawberry":
    case "tomato": {
      let berry = id === "strawberry";
      if (berry) {
        shape(0xe62737, [
          [0, -0.78],
          [0.21, -0.64],
          [0.43, -0.3],
          [0.58, 0.06],
          [0.55, 0.32],
          [0.4, 0.51],
          [0, 0.54],
        ]);
        [
          [-0.51, 0.29],
          [-0.24, 0.45],
          [0.02, 0.55],
          [0.27, 0.55],
          [0.43, 0.45],
        ].forEach(([y, r], j) =>
          ring(6 + j * 2, (a) =>
            ball(
              0xffdc70,
              r * sin(a + j),
              y,
              r * cos(a + j),
              0.031,
              0.06,
              0.031,
            ),
          ),
        );
      } else ball(0xf43216, 0, 0, 0, 0.77, 0.61, 0.77);
      leaves(berry ? 0.52 : 0.6, 7, 0.57, 0.105, -0.09, 0.12);
      if (!berry) stem(0.51, 0x447526);
      break;
    }
    case "corn":
      ball(0xffba16, 0, 0, 0, 0.34, 0.97, 0.34);
      for (let j = 0; j < 12; j++)
        ring(10, (a, i) => {
          let r = 0.293 - 0.01 * Math.max(0, j - 6) ** 2 * 0.19;
          ball(
            (i + j) % 3 ? 0xffc316 : 0xffdb46,
            r * sin(a),
            -0.81 + j * 0.148,
            r * cos(a),
            0.105,
            0.094,
            0.104,
          );
        });
      leaves(-0.97, 4, 0.61, 0.27, 1.17, 0.29, 0.8);
      root.rotation.z = -0.52;
      break;
    case "pineapple":
      ball(0xea8815, 0, 0, 0, 0.56, 0.75, 0.56);
      for (let j = -3; j <= 3; j++)
        ring(11, (a, i) => {
          let r = 0.52 * Math.sqrt(1 - (j * 0.24) ** 2);
          a += j * 0.286;
          add(
            new T.OctahedronGeometry(1).scale(0.16, 0.19, 0.105),
            (i + j) % 2 ? 0xffb310 : 0xffcc34,
            r * sin(a),
            j * 0.17,
            r * cos(a),
            0,
            a,
          );
        });
      leaves(0.56, 9, 0.68, 0.15, 0.47, 0.14);
      leaves(0.6, 6, 0.39, 0.14, 0.84, 0.07);
      break;
    case "pumpkin":
      ring(10, (a, i) =>
        ball(
          i % 2 ? 0xff8206 : 0xf77105,
          0.43 * cos(a),
          0,
          -0.43 * sin(a),
          0.43,
          0.62,
          0.284,
          0,
          a,
        ),
      );
      stem(0.44);
      break;
    case "eggplant":
      shape(0x692592, [
        [0, -0.91],
        [0.33, -0.82],
        [0.51, -0.53],
        [0.52, -0.26],
        [0.43, 0.04],
        [0.28, 0.46],
        [0.25, 0.7],
        [0, 0.77],
      ]);
      leaves(0.74, 6, 0.39, 0.125, -0.41, 0.13);
      stem(0.65, 0x445326);
      root.rotation.z = -0.53;
      break;
    case "yam":
      shape(
        0xab3953,
        [
          [0, -1],
          [0.22, -0.74],
          [0.39, -0.29],
          [0.38, 0.21],
          [0.29, 0.6],
          [0, 1],
        ],
        -0.17,
        0,
        -0.15,
        -0.96,
      );
      ball(0x963553, 0.28, -0.29, 0.25, 0.55, 0.31, 0.32, -0.24);
      ball(0xffba30, 0.28, -0.28, 0.32, 0.52, 0.283, 0.31, -0.24);
      break;
    case "grapes":
      [1, 3, 5, 7, 5].forEach((n, j) =>
        ring(n, (a, i) => {
          let r = n === 1 ? 0 : n * 0.06;
          ball(
            [0x66319b, 0x50207f, 0x8341ad][(i + j) % 3],
            r * sin(a + j),
            j * 0.32 - 0.71,
            r * cos(a + j),
            0.237,
          );
        }),
      );
      stem(0.52);
      leaves(0.79, 3, 0.77, 0.29, -0.36, 0.12, 0.48);
      break;
    case "apple":
      shape(0xd72122, [
        [0, -0.51],
        [0.28, -0.62],
        [0.48, -0.54],
        [0.68, -0.13],
        [0.72, 0.22],
        [0.63, 0.48],
        [0.4, 0.62],
        [0.21, 0.59],
        [0, 0.4],
      ]);
      stem(0.46);
      leaves(0.73, 1, 0.7, 0.21, 0.07, 0.14, -1.23);
      break;
    default:
      throw Error("Unknown crop " + id);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(parts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(
    geo,
    new T.MeshPhongMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      shininess: 14,
      specular: 0x171313,
    }),
  );
  mesh.castShadow = true;
  root.add(mesh);
  root.name = id;
  return root;
}
