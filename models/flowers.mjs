import { catalog, ring } from "./core.mjs";
export { dispose } from "./core.mjs";
const blooms = {
  marigold: 0xffa415,
  zinnia: 0xff417e,
  sunflower: 0xffcd16,
  butterflypea: 0x4844de,
  ixora: 0xf5331a,
};
const fruits = {
  radish: 0xfff0da,
  cucumber: 0x297c32,
  strawberry: 0xec2346,
  chili: 0xef351e,
  tomato: 0xef3920,
  corn: 0xffbf22,
  watermelon: 0x75ac2e,
  pumpkin: 0xff7512,
  eggplant: 0x7026a0,
  carrot: 0xff7a19,
  yam: 0x9a3442,
  kumquat: 0xff9518,
};
const labels = {
  marigold: "ดาวเรือง",
  zinnia: "บานชื่น",
  sunflower: "ทานตะวัน",
  butterflypea: "อัญชัน",
  ixora: "เข็มแดง",
  radish: "หัวไชเท้า",
  morningglory: "ผักบุ้ง",
  cucumber: "แตงกวา",
  cabbage: "กะหล่ำปลี",
  strawberry: "สตรอว์เบอร์รี",
  chili: "พริก",
  tomato: "มะเขือเทศ",
  corn: "ข้าวโพด",
  watermelon: "แตงโม",
  pumpkin: "ฟักทอง",
  eggplant: "มะเขือม่วง",
  lemongrass: "ตะไคร้",
  carrot: "แครอท",
  yam: "มันเทศ",
  spinach: "ผักโขม",
  fodder: "หญ้าเลี้ยงสัตว์",
  kumquat: "ส้มจี๊ด",
};
function variants(id) {
  const stage = ["ripe", "seedling", "young", "growing"];
  if (!blooms[id] && !["radish", "carrot", "spinach", "cabbage"].includes(id))
    stage.push("regrowth");
  else stage.push("spent");
  return { stage };
}
// Height, leaf reach, blade width, crown size, phyllotaxis (radians)
const habit = {
  marigold: [0.44, 0.15, 0.036, 9, 2.4],
  zinnia: [0.68, 0.17, 0.061, 6, 3.12],
  sunflower: [1.52, 0.24, 0.115, 6, 2.56],
  butterflypea: [1.14, 0.15, 0.075, 8, 1.76],
  ixora: [0.55, 0.19, 0.07, 9, 2.1],
  radish: [0.24, 0.24, 0.053, 8, 2.5],
  morningglory: [0.38, 0.19, 0.04, 7, 2.3],
  cucumber: [1.28, 0.19, 0.115, 7, 2.96],
  cabbage: [0.26, 0.17, 0.145, 7, 2.35],
  strawberry: [0.18, 0.17, 0.086, 6, 2.1],
  chili: [0.81, 0.205, 0.044, 10, 2.36],
  tomato: [0.49, 0.27, 0.092, 9, 1.85],
  corn: [1.65, 0.31, 0.063, 7, 3.14],
  watermelon: [0.12, 0.24, 0.093, 6, 1.36],
  pumpkin: [0.17, 0.28, 0.138, 7, 1.93],
  eggplant: [0.66, 0.29, 0.134, 6, 2.73],
  lemongrass: [0.94, 0.185, 0.022, 11, 2.4],
  carrot: [0.32, 0.11, 0.026, 10, 1.29],
  yam: [0.16, 0.21, 0.073, 6, 2.8],
  spinach: [0.27, 0.104, 0.084, 9, 2.63],
  fodder: [0.53, 0.135, 0.026, 14, 2.44],
  kumquat: [1.31, 0.28, 0.114, 10, 2.19],
};
function draw(id, { stage }, { gem, rod, box, oval, round, anchors }) {
  const [height, reach, width, count, angle] = habit[id],
    ripe = stage === "ripe",
    cut = stage === "regrowth";
  const phase = [
    "seedling",
    "young",
    "growing",
    "ripe",
    "regrowth",
    "spent",
  ].indexOf(stage);
  const grass = ["fodder", "lemongrass", "spinach", "carrot"].includes(id),
    vine = ["watermelon", "pumpkin", "yam"].includes(id);
  const h = height * [0.145, 0.42, 0.77, 1, grass ? 0.33 : 0.82, 0.08][phase],
    l = reach * [0.31, 0.62, 0.88, 1, 0.76, 0.26][phase],
    w = width * [0.36, 0.66, 0.93, 1, 0.82, 0.29][phase];
  const green = 0x377b36,
    wood = 0x926136,
    lime = 0x85bd36,
    c = fruits[id] ?? blooms[id];
  anchors.harvest = [0, h, 0];
  const n = [
    2 + (count % 2),
    Math.ceil(count * 0.56),
    count - 1,
    count,
    Math.ceil(count * 0.68),
    3,
  ][phase];
  if (id === "cucumber" && phase > 0 && phase < 5) {
    for (const k of [-1, 1])
      box(wood, k * 0.218, 0.69, 0, 0.032, 1.4, 0.04, 0, 0, k * 0.13);
    for (let i = 1; i < 5; i++) box(wood, 0, i * 0.315, 0, 0.61, 0.024, 0.027);
  }
  if (vine && phase > 0) {
    for (let k of [-1, 1])
      box(green, k * l * 0.73, 0.032, 0, l * 1.72, 0.018, 0.018, 0, k * 0.34);
  } else if (!grass)
    rod(id === "kumquat" ? wood : green, 0, h / 2, 0, 0.009, 0.024, h, 5);
  for (let i = 0; i < n; i++) {
    const a = angle * (i + 0.32),
      x = Math.sin(a),
      z = Math.cos(a),
      r = l * (0.56 + 0.1 * (i % 3)),
      f = i / n;
    const rosette = ["radish", "cabbage", "strawberry"].includes(id);
    const y = grass
      ? h * (0.35 + 0.058 * (i % 4))
      : vine
        ? h * 0.43
        : rosette
          ? h * 0.47
          : h * (0.27 + 0.64 * f);
    const bend = grass
      ? -0.3 - 0.42 * f
      : id === "cabbage"
        ? -0.95
        : phase === 0
          ? -0.65
          : -0.23 - 0.32 * f;
    if (grass)
      gem(
        i % 2 ? green : lime,
        x * r,
        y,
        z * r,
        w,
        y * 1.14,
        w * 0.54,
        -bend,
        a,
      );
    else if (id === "morningglory") {
      const px = ((i % 3) - 1) * l * 0.82;
      rod(green, px, y * 0.5, 0, 0.009, 0.013, y, 4);
      gem(lime, px + x * r * 0.52, y, z * r * 0.52, w, 0.019, r, -0.33, a);
    } else if (id === "cabbage")
      oval(i % 2 ? green : lime, x * r, y, z * r, w, 0.06, r, bend, a);
    else
      gem(
        i % 2 ? green : lime,
        x * r,
        y,
        z * r,
        w,
        w * 0.42,
        r * 1.21,
        bend,
        a,
      );
  }
  if (phase === 5) return;
  if (id === "cabbage" && phase > 0) {
    round(0xb6d550, 0, h * 0.77, 0, l, l * 0.92, l);
    return;
  }
  if (phase === 2 && !grass) gem(c ?? lime, 0, h, 0, w * 0.61, 0.063, w * 0.61);
  if (!ripe) return;
  if (id === "cucumber") {
    for (let k of [-1, 1])
      oval(
        c,
        0.156 * k,
        0.66 + k * 0.23,
        0.083,
        0.046,
        0.207,
        0.047,
        0,
        0,
        k * 0.11,
      );
  } else if (id === "corn") {
    for (let k of [-1, 1]) {
      oval(
        c,
        0.102 * k,
        0.92 + k * 0.2,
        0.035,
        0.081,
        0.222,
        0.087,
        0,
        0,
        -k * 0.3,
      );
      gem(lime, 0.096 * k, 0.82 + k * 0.2, 0.084, 0.078, 0.175, 0.061);
      gem(0xac5723, 0.17 * k, 1.16 + k * 0.2, 0.04, 0.023, 0.085, 0.023);
    }
    for (let k of [-1, 0, 1])
      gem(0xf5ce69, k * 0.059, h, 0, 0.02, 0.174, 0.025, 0, 0, -k * 0.52);
  } else if (vine) {
    const pumpkin = id === "pumpkin",
      r = pumpkin ? 0.184 : id === "yam" ? 0.088 : 0.203;
    oval(c, 0.095, r, 0.143, r, r, r);
    if (pumpkin)
      ring(7, (x, z) =>
        oval(
          0xff9223,
          0.095 + 0.147 * x,
          r,
          0.143 + 0.147 * z,
          0.084,
          0.172,
          0.084,
        ),
      );
    else if (id === "watermelon")
      ring(6, (x, z, a) =>
        gem(
          0x246b37,
          0.095 + 0.199 * x,
          r,
          0.143 + 0.199 * z,
          0.027,
          0.143,
          0.032,
          0,
          a,
        ),
      );
    gem(green, 0.095, r * 2, 0.143, 0.029, 0.061, 0.028);
    anchors.harvest = [0.095, r, 0.143];
  } else if (id === "tomato") {
    for (let k of [-1, 1])
      for (let j = 0; j < 3; j++)
        oval(c, k * (0.11 + 0.093 * j), 0.227 + 0.076 * (j % 2), 0.128, 0.078);
  } else if (id === "chili" || id === "eggplant") {
    const pepper = id === "chili";
    ring(pepper ? 6 : 3, (x, z, a, i) => {
      const r = pepper ? 0.028 : 0.081;
      oval(
        c,
        0.17 * x,
        h * (0.45 + 0.22 * (i % 2)),
        0.17 * z,
        r,
        pepper ? 0.099 : 0.138,
        r,
        pepper ? 0.54 : 0.18,
        a,
      );
    });
  } else if (id === "radish" || id === "carrot") {
    rod(c, 0, 0.07, 0, id === "carrot" ? 0.049 : 0.094, 0.014, 0.14, 7);
  } else if (id === "kumquat" || id === "strawberry")
    ring(6, (x, z, a, i) =>
      oval(c, l * x, h * (0.48 + i * 0.07), z * l, 0.051, 0.059, 0.051),
    );
  else if (id === "ixora" || id === "marigold") {
    ring(8, (x, z, a, i) =>
      oval(
        i % 2 ? c : id === "ixora" ? 0xff6741 : 0xffd420,
        x * 0.08,
        h + (i % 2) * 0.03,
        z * 0.08,
        id === "ixora" ? 0.044 : 0.071,
      ),
    );
    oval(c, 0, h + 0.065, 0, 0.069);
  } else if (id === "butterflypea") {
    for (let k of [-1, 1]) {
      oval(c, k * 0.102, h - 0.12 + k * 0.108, 0, 0.126, 0.097, 0.06);
      gem(0xb3baff, 0.102 * k, h - 0.14 + k * 0.108, 0.056, 0.06, 0.056, 0.036);
    }
  } else if (blooms[id]) {
    let r = id === "sunflower" ? 0.19 : 0.091;
    ring(13, (x, y, a) =>
      gem(
        c,
        r * x,
        h + r * y,
        -0.065 * y,
        r * 0.32,
        r * 0.62,
        0.035,
        -0.31,
        0,
        -a,
      ),
    );
    oval(
      id === "sunflower" ? 0x734120 : 0xffda31,
      0,
      h,
      0.021,
      r * 0.72,
      r * 0.72,
      0.063,
    );
  }
}
export const { names, list, options, make } = catalog(labels, variants, draw);
export { make as flower };
