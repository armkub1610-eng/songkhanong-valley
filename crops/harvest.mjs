import { catalog, ring } from "../models/core.mjs";
export { dispose } from "../models/core.mjs";
const labels = {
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
  marigold: "ดาวเรือง",
  zinnia: "บานชื่น",
  sunflower: "ทานตะวัน",
  butterflypea: "อัญชัน",
  ixora: "เข็มแดง",
  radish: "หัวไชเท้า",
  morningglory: "ผักบุ้ง",
  cucumber: "แตงกวา",
  chili: "พริก",
  watermelon: "แตงโม",
  lemongrass: "ตะไคร้",
  carrot: "แครอท",
  spinach: "ผักโขม",
  fodder: "หญ้าเลี้ยงสัตว์",
  kumquat: "ส้มจี๊ด",
};
const palette = {
  turnip: 0xfdf4d6,
  potato: 0xcd8941,
  cabbage: 0x85be43,
  strawberry: 0xf12c43,
  tomato: 0xf03718,
  corn: 0xffc41c,
  pineapple: 0xea9521,
  pumpkin: 0xff7c16,
  eggplant: 0x772798,
  yam: 0xab3345,
  grapes: 0x7533a4,
  apple: 0xe42920,
  marigold: 0xffa514,
  zinnia: 0xff4477,
  sunflower: 0xffce25,
  butterflypea: 0x5530db,
  ixora: 0xf03518,
  radish: 0xfff8de,
  cucumber: 0x439534,
  chili: 0xef240b,
  watermelon: 0x5faf37,
  carrot: 0xff821c,
  kumquat: 0xff9822,
};
function draw(id, o, { oval, gem, rod, round, anchors }) {
  const c = palette[id],
    green = 0x518f32;
  anchors.grip = [0, 0, 0];
  if (!c) {
    ring(10, (x, z, a, i) =>
      gem(
        i % 2 ? green : 0x94b939,
        x * 0.04,
        0.1,
        z * 0.04,
        id === "spinach" ? 0.044 : 0.014,
        id === "lemongrass" ? 0.225 : 0.129,
        0.012,
        0.42,
        a,
      ),
    );
    rod(0xf3c669, 0, 0.055, 0, 0.044, 0.039, 0.023);
    return;
  }
  if (
    ["marigold", "zinnia", "sunflower", "butterflypea", "ixora"].includes(id)
  ) {
    rod(green, 0, 0.125, 0, 0.006, 0.008, 0.25);
    gem(green, 0.034, 0.142, 0, 0.022, 0.069, 0.012, 0, 0, -0.86);
    const r = id === "sunflower" ? 0.063 : 0.041;
    ring(id === "butterflypea" ? 4 : 10, (x, y, a) =>
      oval(c, x * r, 0.28 + y * r, 0, r * 0.42, r * 0.77, 0.014, 0, 0, -a),
    );
    oval(
      id === "sunflower" ? 0x81401a : 0xffde55,
      0,
      0.28,
      0.009,
      r * 0.77,
      r * 0.77,
      0.024,
    );
    return;
  }
  if (id === "grapes") {
    for (let j = 0; j < 4; j++)
      ring(j + 1, (x, z) =>
        oval(c, x * 0.016 * j, j * 0.043, z * 0.016 * j, 0.035),
      );
  } else if (["radish", "carrot", "chili", "strawberry"].includes(id)) {
    rod(c, 0, 0, 0, 0.046, 0.009, 0.152, 9);
    oval(c, 0, 0.074, 0, 0.049, 0.024, 0.049);
    if (id === "strawberry")
      ring(10, (x, z, a, i) =>
        gem(
          0xffeb89,
          x * (0.031 + 0.01 * (i % 2)),
          0.009 + 0.04 * (i % 2),
          z * (0.031 + 0.01 * (i % 2)),
          0.005,
          0.009,
          0.005,
        ),
      );
  } else {
    const r =
      {
        watermelon: 0.175,
        pumpkin: 0.157,
        cabbage: 0.12,
        cucumber: 0.036,
        corn: 0.052,
        chili: 0.024,
        kumquat: 0.035,
      }[id] ?? 0.078;
    const h = ["cucumber", "corn", "pineapple", "eggplant", "yam"].includes(id)
      ? 0.135
      : r * 0.91;
    round(c, 0, 0, 0, r, h, r);
    if (["pumpkin", "watermelon", "cabbage"].includes(id))
      ring(8, (x, z, a) =>
        oval(
          id === "watermelon" ? 0x287636 : c,
          r * x * 0.75,
          0,
          r * z * 0.75,
          r * 0.31,
          h * 0.91,
          r * 0.3,
          0,
          a,
        ),
      );
    if (id === "potato" || id === "yam") return;
    if (id === "corn" || id === "pineapple")
      for (let j = -1; j <= 1; j++)
        ring(6, (x, z) =>
          gem(
            0xffce39,
            x * r * 0.91,
            j * 0.054,
            z * r * 0.91,
            0.025,
            0.036,
            0.025,
          ),
        );
    if (id === "pineapple" || id === "corn")
      ring(6, (x, z, a) =>
        gem(green, 0.04 * x, h + 0.018, 0.04 * z, 0.021, 0.074, 0.02, 0.45, a),
      );
    else gem(green, 0, h, 0.01, r * 0.53, 0.025, r * 0.23);
    return;
  }
  ring(5, (x, z, a) =>
    gem(
      green,
      x * 0.024,
      id === "grapes" ? 0.164 : 0.104,
      z * 0.024,
      0.016,
      id === "carrot" ? 0.071 : 0.035,
      0.01,
      0.85,
      a,
    ),
  );
}
export const { names, list, options, make } = catalog(labels, () => ({}), draw);
export { make as harvest };
