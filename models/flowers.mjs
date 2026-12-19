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
function draw(id, { stage }, { rod, oval, gem, anchors }) {
  if (stage === "spent") {
    for (let i = -1; i <= 1; i++)
      gem(0x997338, i * 0.07, 0.036, 0, 0.03, 0.046, 0.027, 0, 0, -i * 0.6);
    anchors.harvest = [0, 0.05, 0];
    return;
  }
  const ripe = stage === "ripe",
    cut = stage === "regrowth",
    s = { ripe: 1, seedling: 0.18, young: 0.46, growing: 0.75, regrowth: 0.83 }[
      stage
    ];
  const h =
    ({
      sunflower: 1.45,
      corn: 1.52,
      kumquat: 1.23,
      cucumber: 1.04,
      butterflypea: 1.1,
      watermelon: 0.23,
      pumpkin: 0.27,
      cabbage: 0.24,
      strawberry: 0.28,
      radish: 0.24,
      yam: 0.21,
      carrot: 0.25,
    }[id] ?? 0.66) * s;
  const green = 0x479234,
    lime = 0x94c93c;
  anchors.harvest = [0, h, 0];
  if (["lemongrass", "fodder", "morningglory", "spinach"].includes(id)) {
    const height = cut ? h * 0.41 : h,
      wide = ["spinach", "morningglory"].includes(id);
    ring(ripe ? 12 : 7, (x, z, a, i) => {
      const k = height * (0.68 + 0.16 * (i % 3));
      gem(
        i % 2 ? green : lime,
        x * k * 0.22,
        k * 0.51,
        z * k * 0.22,
        (wide ? 0.12 : 0.032) * s,
        k * 0.54,
        0.025 * s,
        0.42,
        a,
      );
      if (id === "lemongrass")
        rod(
          0xe2e993,
          x * 0.06 * s,
          k * 0.15,
          z * 0.06 * s,
          0.017 * s,
          0.024 * s,
          k * 0.3,
          4,
        );
    });
    return;
  }
  rod(
    id === "kumquat" ? 0x855736 : green,
    0,
    h / 2,
    0,
    0.014 * s,
    0.03 * s,
    h,
    5,
  );
  if (["cucumber", "butterflypea"].includes(id) && s > 0.2)
    rod(0xa07641, -0.04, h * 0.54, 0, 0.015, 0.015, h * 1.08);
  ring(s < 0.3 ? 2 : 8, (x, z, a, i) => {
    const cabbage = id === "cabbage",
      y = cabbage ? h * 0.55 : h * (0.18 + ((i * 3) % 8) * 0.085);
    gem(
      i % 2 ? lime : green,
      x * 0.132 * s,
      y,
      z * 0.132 * s,
      (cabbage ? 0.146 : 0.078) * s,
      (cabbage ? 0.073 : 0.038) * s,
      0.18 * s,
      cabbage ? -0.84 : -0.39,
      a,
    );
  });
  if (id === "cabbage") {
    oval(0xb4d94c, 0, h * 0.7, 0, 0.24 * s, 0.21 * s, 0.24 * s);
    return;
  }
  if (!ripe) {
    if (stage === "growing")
      oval(blooms[id] ?? lime, 0, h, 0, 0.046, 0.071, 0.046);
    return;
  }
  if (blooms[id]) {
    let c = blooms[id];
    if (id === "ixora" || id === "marigold") {
      ring(8, (x, z, a, i) => {
        const r = id === "ixora" ? 0.046 : 0.069;
        oval(
          i % 2 ? c : id === "ixora" ? 0xff6142 : 0xffce22,
          x * 0.084,
          h + 0.014 * (i % 3),
          z * 0.084,
          r,
          r,
          r,
        );
      });
      oval(c, 0, h + 0.067, 0, 0.08);
    } else if (id === "butterflypea") {
      for (let i of [-1, 1]) {
        oval(c, 0.11 * i, h - 0.12 + i * 0.1, 0.04, 0.123, 0.102, 0.06);
        gem(0xd9d6ff, 0.11 * i, h - 0.14 + i * 0.1, 0.09, 0.06, 0.064, 0.03);
      }
    } else {
      let r = id === "sunflower" ? 0.157 : 0.09;
      ring(13, (x, y, a, i) =>
        gem(
          i % 2 ? c : id === "sunflower" ? 0xffa309 : 0xff86a7,
          r * x,
          h + r * y,
          -0.04 * y,
          r * 0.33,
          r * 0.61,
          0.036,
          -0.23,
          0,
          -a,
        ),
      );
      oval(
        id === "sunflower" ? 0x75381d : 0xffcc21,
        0,
        h,
        0.03,
        r * 0.72,
        r * 0.72,
        0.05,
      );
    }
    return;
  }
  const c = fruits[id];
  if (["watermelon", "pumpkin"].includes(id)) {
    oval(c, 0.08, 0.195, 0.09, 0.254, 0.2, 0.235);
    ring(8, (x, z, a) =>
      oval(
        id === "pumpkin" ? 0xff9417 : 0x307c32,
        0.08 + x * 0.192,
        0.197,
        0.09 + z * 0.192,
        id === "pumpkin" ? 0.1 : 0.028,
        0.185,
        0.064,
        0,
        a,
      ),
    );
    rod(green, 0.08, 0.4, 0.09, 0.025, 0.034, 0.11);
  } else if (["radish", "carrot", "yam"].includes(id)) {
    rod(c, 0, 0.085, 0, 0.11, 0.021, 0.17, 8);
    oval(c, 0, 0.165, 0, 0.11, 0.058, 0.11);
  } else {
    ring(id === "kumquat" ? 6 : 3, (x, z, a, i) => {
      let y = h * (0.48 + i * 0.08),
        r =
          {
            corn: 0.08,
            cucumber: 0.05,
            chili: 0.026,
            strawberry: 0.053,
            kumquat: 0.06,
          }[id] ?? 0.084;
      let length =
        { corn: 0.19, cucumber: 0.15, chili: 0.094, eggplant: 0.13 }[id] ?? r;
      oval(c, x * 0.121, y, z * 0.121, r, length, r, 0.21, a);
      gem(
        green,
        x * 0.121,
        y + length * 0.84,
        z * 0.121,
        r * 0.85,
        0.03,
        r * 0.85,
      );
    });
  }
}
export const { names, list, options, make } = catalog(labels, variants, draw);
export { make as flower };
