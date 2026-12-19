import { catalog } from "./core.mjs";
import { looks, people, partners, accessories } from "./appearance.mjs";
export { dispose } from "./core.mjs";
export function palette(id) {
  const { hair, skin, color } = looks[id];
  return { hair, skin, color };
}
function variants(id) {
  const a = looks[id];
  return {
    accessory: [a.accessory, ...accessories.filter((v) => v !== a.accessory)],
    style: [a.style, ...[0, 1, 2, 3, 4, 5, 6].filter((v) => v !== a.style)],
    ...(partners.includes(id)
      ? { season: ["spring", "summer", "autumn", "winter", "wedding"] }
      : {}),
  };
}
function draw(id, opts, { joint, pen, anchors }) {
  const { hair, skin, color, accessory, style, season, height } = {
    ...looks[id],
    ...opts,
  };
  const child = ["baby", "crawler", "toddler"].includes(id);
  const u =
      id === "baby"
        ? 0.44
        : id === "crawler"
          ? 0.54
          : child
            ? 0.66
            : height / 1.76,
    ink = 0x41232b,
    shirt =
      {
        summer: 0x42baa5,
        autumn: 0xd77732,
        winter: 0x396699,
        wedding: 0xffefdb,
      }[season] ?? color;
  const y =
    id === "crawler" ? 0.24 : id === "baby" ? 0.17 : child ? 0.29 : 0.47;
  const body = joint("body", 0, u * y, 0),
    b = pen(body);
  b.rod(shirt, 0, u * 0.285, 0, 0.293 * u, 0.271 * u, 0.59 * u, 8);
  b.rod(color, 0, u * 0.13, 0, 0.24 * u, 0.235 * u, 0.085 * u, 8);
  b.box(0xffcd49, 0, u * 0.13, 0.239 * u, 0.089 * u, 0.062 * u, 0.016 * u);
  if (season === "winter" || season === "wedding")
    b.rod(
      season === "winter" ? color : 0xe7c46a,
      0,
      0.54 * u,
      0,
      0.29 * u,
      0.28 * u,
      0.112 * u,
    );
  if (season === "autumn" || style % 2)
    b.box(color, 0, 0.34 * u, 0.234 * u, 0.269 * u, 0.297 * u, 0.022 * u);
  const head = joint("head", 0, 0.824 * u, 0, body),
    p = pen(head);
  head.scale.set(1.68, 1.45, 1.59);
  p.round(skin, 0, 0, 0, 0.244 * u, 0.263 * u, 0.232 * u);
  p.round(hair, 0, 0.118 * u, -0.039 * u, 0.258 * u, 0.207 * u, 0.25 * u);
  for (let k of [-1, 1]) {
    p.oval(
      ink,
      k * 0.086 * u,
      0.004 * u,
      0.222 * u,
      0.035 * u,
      0.055 * u,
      0.019 * u,
    );
    p.oval(
      0xfff7e8,
      (k * 0.086 - 0.006) * u,
      0.027 * u,
      0.237 * u,
      0.012 * u,
      0.015 * u,
      0.009 * u,
    );
    p.oval(
      0xf08766,
      k * 0.134 * u,
      -0.063 * u,
      0.187 * u,
      0.032 * u,
      0.016 * u,
      0.015 * u,
      0,
      k * 0.5,
    );
    p.oval(
      hair,
      k * 0.096 * u,
      0.083 * u,
      0.208 * u,
      0.041 * u,
      0.012 * u,
      0.018 * u,
      0,
      0,
      k * -0.22,
    );
    p.oval(
      hair,
      k * 0.15 * u,
      0.185 * u,
      0.142 * u,
      0.107 * u,
      0.11 * u,
      0.103 * u,
      0,
      0,
      k * 0.31,
    );
    if (style > 0)
      p.oval(
        hair,
        k * 0.208 * u,
        0.04 * u,
        0.075 * u,
        0.06 * u,
        (0.072 + style * 0.029) * u,
        0.081 * u,
      );
    if (id === "kheng")
      p.oval(
        hair,
        k * 0.046 * u,
        -0.077 * u,
        0.222 * u,
        0.067 * u,
        0.029 * u,
        0.03 * u,
        0,
        0,
        -k * 0.19,
      );
    if (accessory === "glasses")
      p.rim(0x31263a, k * 0.087 * u, 0.003 * u, 0.249 * u, 0.074 * u);
    if (accessory === "headphones")
      p.oval(color, k * 0.247 * u, 0, 0, 0.064 * u, 0.1 * u, 0.094 * u);
    if (accessory === "bow")
      p.gem(
        color,
        k * 0.086 * u,
        0.297 * u,
        0.12 * u,
        0.094 * u,
        0.08 * u,
        0.044 * u,
      );
    const arm = pen(
      joint(k < 0 ? "armL" : "armR", 0.317 * k * u, 0.491 * u, 0, body),
    );
    arm.oval(shirt, 0, -0.095 * u, 0, 0.109 * u, 0.167 * u, 0.11 * u);
    arm.oval(skin, 0, -0.286 * u, 0, 0.081 * u, 0.146 * u, 0.084 * u);
    arm.oval(skin, 0, -0.393 * u, 0, 0.08 * u);
    const leg = pen(joint(k < 0 ? "legL" : "legR", 0.122 * k * u, 0, 0, body));
    leg.rod(0x36465c, 0, -y * 0.47 * u, 0, 0.114 * u, 0.084 * u, y * 0.94 * u);
    leg.box(
      0x70432e,
      0,
      -y * 0.93 * u,
      0.042 * u,
      0.19 * u,
      0.116 * u,
      0.29 * u,
    );
  }
  p.box(0x9f4544, 0, -0.106 * u, 0.215 * u, 0.067 * u, 0.016 * u, 0.016 * u);
  if (["maprang", "ploy", "busaba"].includes(id))
    p.oval(hair, 0, -0.111 * u, -0.237 * u, 0.12 * u, 0.249 * u, 0.133 * u);
  if (id === "kheng")
    for (let j = 0; j < 7; j++)
      b.box(
        j % 2 ? 0xffebd4 : 0xe02c34,
        0.164 * u,
        (0.077 + 0.076 * j) * u,
        0.224 * u,
        0.126 * u,
        0.078 * u,
        0.068 * u,
      );
  if (!child) {
    const { frame, cut, kit, lean } = looks[id];
    body.scale.set(frame, 1, 2 - frame);
    for (const k of [-1, 1]) {
      const arm = body.getObjectByName(k < 0 ? "armL" : "armR");
      arm.rotation.z = arm.userData.pose = k * (k < 0 ? lean : 0.06);
      if (cut === 1)
        p.oval(
          hair,
          k * 0.238 * u,
          0.17 * u,
          -0.13 * u,
          0.141 * u,
          0.13 * u,
          0.135 * u,
        );
      if (cut === 2)
        b.oval(
          shirt,
          k * 0.298 * u,
          0.426 * u,
          0,
          0.145 * u,
          0.168 * u,
          0.144 * u,
        );
      if (cut === 3)
        p.oval(
          hair,
          k * 0.215 * u,
          -0.166 * u,
          -0.169 * u,
          0.117 * u,
          0.365 * u,
          0.14 * u,
        );
    }
    if (cut === 4)
      b.rod(shirt, 0, -0.128 * u, 0, 0.239 * u, 0.398 * u, 0.493 * u, 9);
    if (cut === 5)
      p.oval(
        hair,
        0,
        0.078 * u,
        -0.32 * u,
        0.156 * u,
        0.32 * u,
        0.164 * u,
        0.6,
      );
    if (kit === 1) {
      b.box(color, 0, 0.27 * u, -0.292 * u, 0.53 * u, 0.59 * u, 0.285 * u);
      b.box(0xb47339, 0, 0.39 * u, -0.436 * u, 0.509 * u, 0.083 * u, 0.032 * u);
    }
    if (kit === 2) {
      b.rod(
        0xd89844,
        -0.418 * u,
        0.021 * u,
        0,
        0.22 * u,
        0.142 * u,
        0.304 * u,
        9,
      );
      b.rod(
        0xffda85,
        -0.418 * u,
        0.166 * u,
        0,
        0.235 * u,
        0.235 * u,
        0.03 * u,
        9,
      );
    }
    if (kit === 3) {
      b.box(
        0x854331,
        0.352 * u,
        0.072 * u,
        0.097 * u,
        0.305 * u,
        0.368 * u,
        0.204 * u,
      );
      b.box(
        0xfbc557,
        0.352 * u,
        0.11 * u,
        0.21 * u,
        0.088 * u,
        0.069 * u,
        0.02 * u,
      );
    }
    if (kit === 4)
      b.rod(
        color,
        0,
        0.55 * u,
        -0.308 * u,
        0.114 * u,
        0.114 * u,
        0.89 * u,
        9,
        0,
        0,
        1.57,
      );
    if (kit === 5) {
      b.rod(
        0x694532,
        -0.399 * u,
        0.085 * u,
        0.124 * u,
        0.028 * u,
        0.021 * u,
        1.49 * u,
        7,
        0,
        0,
        0.23,
      );
      b.gem(
        0xeb9840,
        -0.57 * u,
        0.79 * u,
        0.124 * u,
        0.096 * u,
        0.147 * u,
        0.096 * u,
      );
    }
  }
  if (style % 3 === 1) p.oval(hair, 0, 0.279 * u, -0.184 * u, 0.128 * u);
  if (style % 3 === 2)
    p.oval(
      hair,
      0,
      0.143 * u,
      0.177 * u,
      0.187 * u,
      0.082 * u,
      0.081 * u,
      0,
      0,
      0.22,
    );
  if (accessory === "hat" || accessory === "cap") {
    p.rod(
      accessory === "hat" ? 0xeeba58 : color,
      0,
      0.206 * u,
      0,
      0.404 * u,
      0.404 * u,
      0.034 * u,
      10,
    );
    p.rod(color, 0, 0.293 * u, 0, 0.186 * u, 0.244 * u, 0.159 * u, 10);
  }
  if (accessory === "flower" || season === "wedding")
    for (let i = 0; i < 5; i++)
      p.oval(
        i === 4 ? 0xffcd23 : 0xff6392,
        (0.181 + 0.046 * Math.sin(i * 1.57)) * u,
        (0.15 + 0.046 * Math.cos(i * 1.57)) * u,
        0.205 * u,
        0.06 * u,
      );
  if (accessory === "band")
    p.rod(color, 0, 0.109 * u, 0, 0.264 * u, 0.265 * u, 0.064 * u, 12);
  if (id === "baby")
    b.oval(0xffdeb5, 0, 0.076 * u, 0, 0.315 * u, 0.328 * u, 0.287 * u);
  anchors.hand = [
    (child ? 0.317 : 0.341 * looks[id].frame) * u,
    (y + 0.098) * u,
    0,
  ];
  anchors.hold = [0, (y + 1.32) * u, 0];
}
export const { names, list, make, options } = catalog(
  people,
  variants,
  draw,
  "person",
);
export { make as character };
export const clips =
  "idle walk run hoe can sickle axe hammer hold sit sleep wave tired fall".split(
    " ",
  );
export function animate(g, clip, t) {
  const body = g.getObjectByName("body"),
    get = (n) => body.getObjectByName(n);
  for (const p of [body, ...body.children.filter((v) => v.isGroup)]) {
    p.position.fromArray(p.userData.rest);
    p.rotation.set(0, 0, p.userData.pose ?? 0);
  }
  const run = clip === "run",
    w = Math.sin(t * (run ? 13 : 8)),
    stride = run ? 0.97 : clip === "walk" ? 0.58 : 0;
  const l = get("armL"),
    r = get("armR"),
    a = get("legL"),
    b = get("legR");
  l.rotation.x = b.rotation.x = stride * w;
  r.rotation.x = a.rotation.x = -stride * w;
  body.position.y += stride * 0.068 * Math.abs(w);
  body.rotation.x = run ? 0.19 : 0;
  get("head").rotation.y = 0.09 * Math.sin(2 * t);
  if (clip === "wave") {
    r.rotation.z = 2.48 + 0.4 * w;
  }
  if (clip === "hold") {
    l.rotation.x = r.rotation.x = -2.86;
  }
  if (clip === "sit") {
    a.rotation.x = b.rotation.x = -1.57;
    body.position.y *= 0.5;
  }
  if (clip === "sleep" || clip === "fall") {
    body.rotation.x = (clip === "sleep" ? -1 : Math.min(1, t * 2)) * 1.57;
    body.position.y = 0.31;
  }
  if (clip === "tired") {
    body.rotation.x = 0.41 + 0.08 * w;
    get("head").rotation.x = 0.34;
  }
  if (g.name === "crawler") {
    body.rotation.x = 1.22;
    body.position.y = 0.295;
    get("head").rotation.x = -1;
    l.rotation.x -= 1.2;
    r.rotation.x -= 1.2;
  }
  const power = (1 - Math.cos(t * 6)) * 0.5;
  if (clip === "hoe") {
    l.rotation.x = r.rotation.x = -2 + power * 1.6;
    body.rotation.x = 0.48 * power;
  }
  if (clip === "axe") {
    r.rotation.x = -3 + power * 2.6;
    body.rotation.y = 0.74 * w;
  }
  if (clip === "hammer") {
    r.rotation.x = -2.83 + 2.37 * power;
  }
  if (clip === "sickle") {
    r.rotation.x = -1;
    body.rotation.y = w;
    r.rotation.z = 0.57 * w;
  }
  if (clip === "can") {
    r.rotation.x = -1.3;
    r.rotation.z = 0.63 + 0.23 * w;
  }
}
