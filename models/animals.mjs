import { catalog, ring } from "./core.mjs";
export { dispose } from "./core.mjs";
const fish = {
  barb: 0x68babc,
  seabass: 0x6791aa,
  snakehead: 0x759349,
  koi: 0xff692b,
  catfish: 0x425984,
  gourami: 0xe2b231,
};
const spirits = {
  rain: 0x419fea,
  leaf: 0x83ce37,
  stem: 0xff709e,
  pod: 0x1bac95,
  pollen: 0xffb923,
  mist: 0xb99aea,
  root: 0xbf6142,
};
const labels = {
  hen: "ไก่",
  chick: "ลูกเจี๊ยบ",
  cow: "วัว",
  calf: "ลูกวัว",
  sheep: "แกะ",
  lamb: "ลูกแกะ",
  horse: "ลมใต้",
  foal: "ลูกม้า",
  dog: "ข้าวตัง",
  barb: "ปลาตะเพียน",
  seabass: "ปลากะพง",
  snakehead: "ปลาช่อน",
  koi: "ปลาคาร์ป",
  catfish: "ปลาดุก",
  gourami: "ปลากระดี่",
  rain: "หยดฝน",
  leaf: "ใบอ่อน",
  stem: "สายบัว",
  pod: "ฝักบัว",
  pollen: "เกสร",
  mist: "หมอกเช้า",
  root: "รากแก้ว",
  turtle: "เต่าเฒ่า",
};
export function palette(id) {
  return {
    color:
      fish[id] ??
      spirits[id] ??
      {
        horse: 0xbc6130,
        foal: 0xe89351,
        dog: 0xe59c44,
        turtle: 0x599947,
        chick: 0xffd433,
      }[id] ??
      0xfff2d9,
  };
}
function draw(id, o, { joint, pen, oval, round, gem, box, anchors }) {
  const color = o.color ?? palette(id).color,
    dark = 0x362536,
    cream = 0xffebc6;
  if (fish[id]) {
    const i = Object.keys(fish).indexOf(id),
      l = 0.135 + i * 0.021,
      h = [0.086, 0.09, 0.061, 0.114, 0.082, 0.15][i];
    round(color, 0, h, 0, 0.064, h, l);
    const head = pen(joint("head", 0, h, l * 0.64));
    head.oval(color, 0, 0, 0, 0.06, h * 0.71, l * 0.51);
    for (const k of [-1, 1]) {
      head.oval(dark, 0.05 * k, 0.018, l * 0.15, 0.012);
      if (id === "catfish")
        head.box(
          dark,
          k * 0.059,
          -0.017,
          l * 0.52,
          0.005,
          0.005,
          0.15,
          0,
          k * 0.64,
        );
      pen(joint(k < 0 ? "finL" : "finR", 0.046 * k, h, 0)).gem(
        0xffc454,
        k * 0.036,
        0,
        -0.03,
        0.039,
        0.014,
        0.055,
      );
    }
    gem(0xf59045, 0, h * 1.88, -0.02, 0.018, h * 0.45, l * 0.51);
    pen(joint("tail", 0, h, -l * 0.8)).gem(
      0xed7536,
      0,
      0,
      -0.056,
      0.021,
      h,
      0.086,
    );
    return;
  }
  if (spirits[id]) {
    oval(color, 0, 0.15, 0, 0.13, 0.15, 0.12);
    const head = pen(joint("head", 0, 0.34, 0));
    head.round(cream, 0, 0, 0, 0.15, 0.14, 0.145);
    ring(7, (x, z, a) =>
      head.gem(
        color,
        x * 0.106,
        0.134,
        z * 0.106,
        0.068,
        0.104,
        0.054,
        0.55,
        a,
      ),
    );
    head.oval(0xffdb52, 0, 0.22, 0, 0.048);
    for (const k of [-1, 1]) {
      head.oval(dark, k * 0.053, 0, 0.135, 0.017, 0.025, 0.014);
      pen(joint(k < 0 ? "armL" : "armR", 0.09 * k, 0.22, 0)).gem(
        color,
        k * 0.066,
        0,
        0,
        0.09,
        0.05,
        0.047,
      );
    }
    return;
  }
  const bird = ["hen", "chick"].includes(id),
    cow = ["cow", "calf"].includes(id),
    wool = ["sheep", "lamb"].includes(id),
    horse = ["horse", "foal"].includes(id),
    turtle = id === "turtle",
    dog = id === "dog";
  const u = {
    hen: 0.26,
    chick: 0.115,
    cow: 0.81,
    calf: 0.48,
    sheep: 0.55,
    lamb: 0.33,
    horse: 0.9,
    foal: 0.57,
    dog: 0.36,
    turtle: 0.42,
  }[id];
  const y = turtle ? 0.44 : horse ? 1.18 : 0.93,
    z = bird ? 0.38 : 0.76;
  const fluffy = wool && o.stage !== "shorn";
  round(
    turtle ? 0x78542c : color,
    0,
    y * u,
    0,
    (turtle ? 0.78 : 0.5) * u,
    (turtle ? 0.4 : 0.51) * u,
    (bird ? 0.64 : 0.91) * u,
  );
  if (turtle || fluffy)
    ring(8, (x, b, a) =>
      oval(
        turtle ? 0x937d34 : cream,
        x * u * (turtle ? 0.42 : 0.35),
        u * (y + (turtle ? 0.21 : 0.19)),
        b * u * 0.55,
        u * 0.32,
        u * (turtle ? 0.18 : 0.38),
        u * 0.38,
      ),
    );
  if (cow)
    for (let k of [-1, 1])
      oval(
        dark,
        k * 0.404 * u,
        1.03 * u,
        k * 0.2 * u,
        0.134 * u,
        0.31 * u,
        0.39 * u,
      );
  if (horse) {
    oval(color, 0, 1.62 * u, 0.63 * u, 0.26 * u, 0.65 * u, 0.31 * u, 0.38);
    oval(dark, 0, 1.78 * u, 0.454 * u, 0.16 * u, 0.55 * u, 0.19 * u, 0.38);
  }
  const hy = turtle ? 0.51 : horse ? 2 : bird ? 1.44 : 1.23;
  const head = pen(joint("head", 0, u * hy, u * z)),
    face = wool ? 0xbc8554 : color;
  head.round(face, 0, 0, 0, u * 0.39, u * 0.4, u * 0.39);
  if (bird) {
    head.gem(0xff9922, 0, -0.05 * u, 0.4 * u, 0.18 * u, 0.11 * u, 0.2 * u);
    if (id === "hen")
      for (let j = -1; j <= 1; j++)
        head.oval(
          0xf03234,
          0,
          0.4 * u,
          j * 0.15 * u,
          0.092 * u,
          0.16 * u,
          0.11 * u,
        );
  } else if (!turtle) {
    head.oval(
      cow ? 0xffaf9c : cream,
      0,
      -0.16 * u,
      0.325 * u,
      0.292 * u,
      0.19 * u,
      0.24 * u,
    );
    if (dog) head.oval(dark, 0, -0.094 * u, 0.53 * u, 0.09 * u);
  }
  for (let k of [-1, 1]) {
    head.oval(dark, k * 0.198 * u, 0.04 * u, 0.324 * u, 0.055 * u);
    if (!bird && !turtle)
      head.gem(
        dog ? dark : face,
        k * 0.304 * u,
        0.275 * u,
        0,
        0.13 * u,
        0.23 * u,
        0.12 * u,
        0,
        0,
        -k * 0.55,
      );
    if (cow) {
      head.rod(0xeed58a, k * 0.22 * u, 0.4 * u, 0, 0, 0.084 * u, 0.23 * u);
      head.oval(dark, k * 0.11 * u, -0.16 * u, 0.54 * u, 0.036 * u);
    }
    if (bird)
      oval(color, 0.444 * u * k, y * u, 0, 0.17 * u, 0.31 * u, 0.43 * u);
    for (let j of bird ? [1] : [1, -1]) {
      let height = (turtle ? 0.32 : y - 0.21) * u;
      const leg = pen(
        joint(
          "leg" + (j > 0 ? "F" : "B") + (k < 0 ? "L" : "R"),
          k * (turtle ? 0.59 : 0.26) * u,
          height,
          bird ? 0 : j * 0.48 * u,
        ),
      );
      leg.rod(
        bird ? 0xf09b21 : face,
        0,
        -height / 2,
        0,
        0.14 * u,
        0.092 * u,
        height,
        6,
      );
      leg.oval(
        bird ? 0xf09b21 : dog || turtle ? face : dark,
        0,
        -height,
        0.043 * u,
        0.133 * u,
        0.097 * u,
        0.181 * u,
      );
    }
  }
  pen(joint("tail", 0, u * y, -u * (bird ? 0.5 : 0.81))).oval(
    horse || bird ? dark : color,
    0,
    horse ? -0.32 * u : 0.1 * u,
    -0.16 * u,
    0.105 * u,
    (horse ? 0.54 : 0.25) * u,
    0.14 * u,
    horse ? 0.36 : -0.7,
  );
  anchors.back = [0, u * (y + 0.52), 0];
}
export const { names, list, options, make } = catalog(
  labels,
  (id) => (id === "sheep" ? { stage: ["wool", "shorn"] } : {}),
  draw,
);
export { make as animal };
export const clips = ["idle", "walk", "eat", "sleep"];
export function animate(g, clip, t) {
  const walk = clip === "walk",
    sleep = clip === "sleep",
    wave = Math.sin(t * (walk ? 9 : 3));
  for (const p of g.children) {
    if (!p.isGroup) continue;
    p.position.fromArray(p.userData.rest);
    p.rotation.set(0, 0, 0);
    if (p.name === "head") {
      p.rotation.x =
        clip === "eat" ? 0.92 + 0.2 * wave : sleep ? 0.62 : 0.065 * wave;
      if (sleep || clip === "eat") p.position.y *= 0.76;
    } else if (p.name === "tail")
      p.rotation.y = sleep ? 0 : wave * (walk ? 0.7 : 0.35);
    else
      p.rotation.x = sleep
        ? 1.35
        : (walk ? 0.56 : 0.04) *
          wave *
          (["legFL", "legBR", "armL", "finL"].includes(p.name) ? 1 : -1);
  }
  g.scale.y = (g.userData.baseScale ??= g.scale.y) * (sleep ? 0.72 : 1);
}
