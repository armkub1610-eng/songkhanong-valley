import { catalog, ring } from "./core.mjs";
export { dispose } from "./core.mjs";
const labels = {
  grandpa: "บ้านปู่",
  coop: "เล้าไก่",
  barn: "โรงนา",
  stable: "คอกม้า",
  kennel: "บ้านหมา",
  greenhouse: "เรือนกระจก",
  silo: "ไซโล",
  shipping: "กล่องส่งของ",
  gate: "ประตูน้ำ",
  dock: "ท่าเรือ",
  lotus: "ศาลาบัว",
  radio: "หอวิทยุ",
  grocery: "ร้านของชำ",
  clinic: "คลินิก",
  library: "ห้องสมุด",
  smith: "อู่ช่างเหล็ก",
  carpenter: "บ้านช่างไม้",
  ranch: "ร้านปศุสัตว์",
  kitchen: "ครัวเรือเร่",
  market: "แผงตลาด",
  stage: "เวทีลานกิจกรรม",
  house: "บ้านชาวบ้าน",
  temple: "ศาลาวัด",
  bell: "หอระฆัง",
  hall: "เทศบาล",
  mine: "ปากเหมือง",
  beach: "ร้านริมหาด",
  lab: "เรือนทดลองดิน",
  pierhouse: "เรือนริมท่า",
  chief: "บ้านผู้ใหญ่",
  florist: "เรือนดอกไม้",
  sound: "บ้านช่างเสียง",
  bridge: "สะพานเต่าเฒ่า",
};
const wood = 0x905231,
  cream = 0xffe5ac,
  deep = 0x473339,
  red = 0xd64c37,
  blue = 0x458caa;
function draw(id, { level = 1 }, { box, rod, oval, gem, anchors }) {
  const i = Object.keys(labels).indexOf(id),
    roof =
      {
        clinic: 0x36bba0,
        barn: red,
        greenhouse: 0x73cfd4,
        lotus: 0xe4658c,
        temple: 0xe27322,
        house: [blue, red, 0x6ba654, 0x9661bb][level - 1],
      }[id] ?? [0x247d80, 0xd97934, red, 0x528156, blue][i % 5];
  if (id === "silo") {
    rod(0xc3d7ce, 0, 1.8, 0, 1, 1, 3.6, 12);
    for (let h of [0.2, 1.8, 3.5]) rod(wood, 0, h, 0, 1.05, 1.05, 0.14, 12);
    rod(red, 0, 4, 0, 0.1, 1.2, 0.86, 12);
    return;
  }
  if (id === "shipping") {
    box(wood, 0, 0.42, 0, 1.3, 0.84, 0.92);
    box(deep, 0, 0.86, 0, 1.31, 0.08, 0.94);
    box(0xffbc43, 0, 0.6, 0.47, 0.47, 0.26, 0.05);
    anchors.slot = [0, 0.92, 0];
    return;
  }
  if (id === "dock" || id === "bridge") {
    for (let j = 0; j < 12; j++)
      box(
        j % 2 ? 0xc5814b : 0xd09358,
        0,
        0.12,
        (j - 5.5) * 0.4,
        3,
        0.24,
        0.389,
      );
    for (let k of [-1, 1])
      for (let z of [-2, 0, 2]) rod(wood, k * 1.38, 0.47, z, 0.106, 0.12, 0.94);
    if (id === "bridge")
      for (let k of [-1, 1]) box(red, k * 1.38, 0.94, 0, 0.14, 0.18, 4.7);
    anchors.board = [0, 0.24, 2];
    return;
  }
  if (id === "gate" || id === "mine") {
    if (id === "mine") {
      for (let k = -4; k <= 4; k++)
        oval(0x62636a, k * 0.64, 1.4 - 0.07 * k * k, 0, 1, 1.8, 1.27);
      box(0x2c2639, 0, 1, 1.24, 2, 2, 0.24);
    } else {
      for (let j = 0; j < 5; j++)
        box(blue, 0, 0.2 + 0.31 * j, 0, 2.5, 0.29, 0.3);
      rod(red, 0, 2.74, 0, 0.45, 0.45, 0.1, 10);
    }
    for (let k of [-1, 1])
      box(wood, 1.24 * k, 1.15, 1.32 * (id === "mine"), 0.32, 2.3, 0.46);
    box(cream, 0, 2.3, 1.32 * (id === "mine"), 3, 0.32, 0.47);
    return;
  }
  const tiny = id === "kennel",
    farm = ["coop", "barn", "grandpa"].includes(id),
    open = [
      "market",
      "stage",
      "lotus",
      "bell",
      "temple",
      "stable",
      "kitchen",
      "beach",
    ].includes(id);
  const w = tiny
      ? 1.16
      : id === "market"
        ? 2.6
        : farm
          ? 3.5 + level * 0.95
          : id === "house"
            ? 3.4 + level * 0.26
            : 4.6,
    d = tiny ? 1.25 : id === "market" ? 1.65 : 3.42,
    h = tiny
      ? 0.94
      : id === "bell"
        ? 4.7
        : id === "house"
          ? 2.4 + level * 0.2
          : 2.85;
  const wall =
    id === "greenhouse"
      ? 0x99e7e6
      : id === "barn"
        ? 0xbb4231
        : [cream, 0xffcd99, 0xffebb8, 0xabe1c4][i % 4];
  box(wood, 0, 0.15, 0, w + 0.23, 0.3, d + 0.18);
  if (!open) box(wall, 0, h / 2, 0, w, h, d);
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      box(wood, x * w * 0.48, h / 2, z * d * 0.49, 0.14, h, 0.14);
  if (id === "lotus" || id === "temple" || id === "bell") {
    for (let j = 0; j < 2; j++)
      rod(
        j ? roof : 0xf4ac35,
        0,
        h + 0.42 + j * 0.22,
        0,
        0.28,
        w * 0.79 - j * 0.21,
        1.22,
        4,
        0,
        0.785,
      );
    gem(0xffc829, 0, h + 1.44, 0, 0.17, 0.48, 0.17);
    if (id === "bell") {
      rod(0xd69f36, 0, h - 0.91, 0, 0.52, 0.86, 1.6, 10);
      rod(deep, 0, h - 1.7, 0, 0.94, 0.94, 0.16, 10);
    } else
      ring(8, (x, z, a) =>
        gem(roof, x * 0.46, 0.68, z * 0.46, 0.28, 0.56, 0.18, 0.78, a),
      );
  } else {
    const slope = tiny ? 0.26 : 0.43;
    for (const k of [-1, 1]) {
      box(
        roof,
        k * w * 0.25,
        h + w * 0.1,
        0,
        w * 0.62,
        0.18,
        d + 0.56,
        0,
        0,
        -k * slope,
      );
      for (let j = -2; j <= 2; j++)
        box(
          id === "greenhouse" ? cream : roof,
          k * w * 0.25,
          h + w * 0.1 + 0.11,
          j * d * 0.26,
          w * 0.62,
          0.075,
          0.072,
          0,
          0,
          -k * slope,
        );
    }
    box(wood, 0, h + w * 0.219, 0, 0.16, 0.16, d + 0.68);
    if (!open)
      for (let j = 0; j < 5; j++)
        box(wall, 0, h + w * j * 0.04, 0, w * (1 - j * 0.19), w * 0.045, d);
  }
  if (tiny) {
    box(deep, 0, 0.36, 0.633, 0.59, 0.73, 0.04);
    return;
  }
  anchors.door = [0, 0, d / 2 + 0.52];
  if (
    id === "house" ||
    id === "grandpa" ||
    id === "pierhouse" ||
    id === "chief"
  ) {
    box(wood, 0, 0.18, 2, w, 0.32, 0.86);
    for (let k of [-1, 1]) {
      box(cream, k * w * 0.34, 0.91, 2.24, w * 0.28, 0.1, 0.11);
      for (let j = 0; j < 4; j++)
        box(wood, k * w * (0.22 + j * 0.075), 0.6, 2.24, 0.065, 0.62, 0.08);
      rod(red, k * w * 0.37, 1.2, 2, 0.18, 0.12, 0.32);
      oval(0x66aa32, k * w * 0.37, 1.5, 2, 0.29, 0.31, 0.24);
    }
    if (level % 2 === 0) box(roof, 0, 2.48, 2, w + 0.15, 0.15, 1, 0.18);
  }
  if (
    [
      "smith",
      "carpenter",
      "coop",
      "ranch",
      "florist",
      "lab",
      "barn",
      "stable",
    ].includes(id)
  ) {
    for (let k of [-1, 1])
      box(wood, k * w * 0.487, 1.44, 0, 0.15, 0.13, 4.1, 0.74 * k);
    if (id === "florist" || id === "lab")
      for (let j = 0; j < 8; j++)
        oval(j % 2 ? 0xf169ab : 0xffcb00, -2 + j * 0.15, 1.28, 2, 0.14);
    if (id === "smith") {
      box(deep, -1.48, 0.44, 2, 1, 0.86, 0.7);
      box(0xff7333, -1.48, 0.5, 2.36, 0.7, 0.34, 0.04);
    }
    if (id === "barn" || id === "stable")
      for (let k of [-1, 1])
        box(cream, 0, 1.1, d / 2 + 0.18, 0.1, 2.1, 0.12, 0, 0, 0.47 * k);
  }
  if (id === "radio" || id === "sound")
    rod(cream, -1.05, 3.96, 0.33, 0.69, 0.14, 0.48, 10, 1.1);
  if (!open) {
    box(deep, 0, 1.11, d / 2, 1.14, 2.2, 0.1);
    box(wood, 0, 1.08, d / 2 + 0.068, 0.94, 2.08, 0.06);
    oval(0xffcb52, 0.34, 1.02, d / 2 + 0.13, 0.067);
    for (let k of [-1, 1]) {
      box(wood, k * w * 0.32, 1.57, d / 2, 0.99, 1.05, 0.12);
      for (let a of [-1, 1])
        box(
          0x65abb5,
          k * w * 0.32 + a * 0.21,
          1.57,
          d / 2 + 0.065,
          0.38,
          0.84,
          0.04,
        );
      box(cream, k * w * 0.32, 1, d / 2 + 0.1, 1.13, 0.12, 0.33);
    }
  }
  if (
    [
      "market",
      "kitchen",
      "grocery",
      "ranch",
      "beach",
      "florist",
      "library",
    ].includes(id)
  ) {
    for (let j = -4; j <= 4; j++) {
      box(
        j % 2 ? roof : cream,
        (w * j) / 9,
        2.49,
        d / 2 + 0.33,
        w / 9,
        0.18,
        1.16,
        0.21,
      );
      if (id === "library")
        box(
          j % 2 ? red : blue,
          j * 0.185,
          3.18,
          d / 2 + 0.09,
          0.15,
          0.45,
          0.19,
        );
      else if (Math.abs(j) > 1 || open)
        oval(
          [red, 0xffbb33, 0x619d45][Math.abs(j) % 3],
          (w * j) / 10,
          1,
          d / 2 + 0.3,
          0.19,
        );
    }
    for (let k of [-1, 1])
      box(wood, k * w * 0.34, 0.48, d / 2 + 0.27, w * 0.28, 0.9, 0.56);
  }
  if (id === "kitchen") box(0x3d6975, 0, 0.31, 0, 5.58, 0.61, 4.03);
  if (id === "clinic")
    for (let k of [0, 1])
      box(red, 0, 2.94, d / 2 + 0.14, k ? 0.29 : 1, k ? 1 : 0.29, 0.12);
  if (id === "radio" || id === "sound") {
    rod(deep, 0, 5, 0, 0.06, 0.15, 4);
    for (let j of [5, 6, 7]) box(red, 0, j, 0, 1.3, 0.09, 0.1);
    oval(0xff5533, 0, 7.16, 0, 0.16);
  }
  if ((id === "grandpa" && level >= 2) || id === "smith")
    box(0x994533, 1.25, 3.43, -0.91, 0.62, 2.41, 0.65);
  if (id === "grandpa" && level === 3) {
    box(cream, -1, 3.67, 0.65, 1.65, 1.62, 1.76);
    box(roof, -1, 4.53, 0.65, 2, 0.21, 2);
    box(blue, -1, 3.92, 1.55, 1, 0.73, 0.12);
  }
  if (id === "stage") {
    box(deep, 0, 1.6, -1.44, w, 2.66, 0.14);
    for (let j = -2; j <= 2; j++)
      oval(j % 2 ? red : 0xffd53d, j * 0.84, 2.49, 1.6, 0.15);
  }
  if (["carpenter", "pierhouse", "coop", "stable"].includes(id))
    for (let j = 0; j < 3; j++)
      rod(wood, -w * 0.55, 0.25 + j * 0.37, 0, 0.2, 0.2, 2.6, 7, 1.57);
  if (["hall", "chief", "lab"].includes(id))
    for (let k of [-1, 1])
      rod(cream, k * 0.85, 1.29, d / 2 + 0.43, 0.14, 0.18, 2.58, 8);
}
export const { names, list, options, make } = catalog(
  labels,
  (id) =>
    ({ house: 4, grandpa: 3, coop: 2, barn: 2 })[id]
      ? {
          level: Array.from(
            { length: { house: 4, grandpa: 3, coop: 2, barn: 2 }[id] },
            (_, i) => i + 1,
          ),
        }
      : {},
  draw,
);
export { make as building };
