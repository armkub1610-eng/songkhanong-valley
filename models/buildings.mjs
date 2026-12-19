import * as T from "three";
import { catalog, ring } from "./core.mjs";
import { dispose as release } from "./core.mjs";
export function dispose(group) {
  group.traverse((o) => {
    if (o.userData.glass) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
  release(group);
}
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
  ...{
    pond: "บ่อปลา",
    lumber: "กองไม้",
    merchant: "เรือเร่",
    arena: "ลานประกวด",
    springpool: "บ่อน้ำอุ่น",
    rooftop: "ดาดฟ้า",
  },
};
const wood = 0x905231,
  cream = 0xffe5ac,
  deep = 0x473339,
  red = 0xd64c37,
  blue = 0x458caa;
function draw(id, { level = 1 }, { root, box, rod, oval, gem, anchors }) {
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
    for (let j = 0; j < (id === "bridge" ? 18 : 12); j++)
      box(
        j % 2 ? 0xc5814b : 0xd09358,
        0,
        0.12,
        (j - (id === "bridge" ? 8.5 : 5.5)) * 0.4,
        3,
        0.24,
        0.389,
      );
    for (let k of [-1, 1])
      for (let z of id === "bridge" ? [-3, -1, 1, 3] : [-2, 0, 2])
        rod(wood, k * 1.38, 0.47, z, 0.106, 0.12, 0.94);
    if (id === "bridge")
      for (let k of [-1, 1]) box(red, k * 1.38, 0.94, 0, 0.14, 0.18, 6.7);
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
  if (id === "pond" || id === "springpool") {
    const pond = id === "pond",
      r = pond ? 2.7 : 1.85;
    rod(pond ? 0x419ba9 : 0x80e0ca, 0, 0.1, 0, r, r, 0.2, 24);
    for (let j = 0; j < 36; j++) {
      let a = (j * Math.PI) / 18,
        x = Math.sin(a) * r,
        z = Math.cos(a) * r;
      oval(
        j % 2 ? 0x888880 : 0xb8ab96,
        x,
        0.14,
        z,
        0.32,
        0.21 + 0.08 * Math.sin(a * 8),
        0.31,
      );
      if (pond && j % 5 === 1) {
        rod(0x509951, x * 0.76, 0.22, z * 0.76, 0.32, 0.32, 0.025, 8);
        gem(0xff8fa3, x * 0.76, 0.32, z * 0.76, 0.12, 0.16, 0.12);
      }
      if (!pond && j > 12 && j < 24)
        rod(0xc29652, x * 1.18, 0.59, z * 1.18, 0.16, 0.16, 1.35, 7);
    }
    if (!pond) {
      rod(wood, 1, 0.54, 1, 0.107, 0.107, 1.08);
      rod(0xb69e4c, 1, 1, 1, 0.122, 0.122, 1.2, 7, 1.57);
      rod(blue, 1, 0.59, 0.4, 0.066, 0.066, 0.82);
    }
    anchors.water = [0, 0.2, 0];
    return;
  }
  if (id === "lumber") {
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 6 - j; i++) {
        const x = (i - 2.5 + j * 0.5) * 0.34,
          y = 0.17 + 0.3 * j;
        rod(wood, x, y, 0, 0.17, 0.17, 1.52, 8, 1.57);
        rod(cream, x, y, 0.76, 0.136, 0.136, 0.018, 8, 1.57);
        rod(wood, x, y, 0.78, 0.066, 0.066, 0.018, 7, 1.57);
      }
    return;
  }
  if (id === "merchant") {
    for (let i = -8; i <= 8; i++) {
      const w = 1.92 - i * i * 0.024;
      box(wood, 0, 0.17 + i * i * 0.004, i * 0.32, w, 0.27, 0.323);
      for (let k of [-1, 1])
        box(
          red,
          k * w * 0.48,
          0.38 + i * i * 0.004,
          i * 0.32,
          0.08,
          0.27,
          0.32,
        );
    }
    for (let k of [-1, 1])
      for (let j of [-1, 1]) rod(wood, k * 0.8, 1.24, j, 0.054, 0.054, 2);
    for (let j = -5; j <= 5; j++)
      box(
        j % 2 ? cream : blue,
        j * 0.2,
        2.42 - 0.062 * Math.abs(j),
        0,
        0.213,
        0.114,
        2.8,
        0,
        0,
        -Math.sign(j) * 0.3,
      );
    for (let i = -2; i <= 2; i++) {
      rod(0xdf9f4b, i * 0.31, 0.49, 1.58, 0.18, 0.12, 0.29);
      for (let j = -1; j <= 1; j++)
        oval(i % 2 ? red : 0xb9d344, i * 0.31, 0.68, 1.58 + 0.112 * j, 0.11);
    }
    anchors.deck = [0, 0.31, 0];
    return;
  }
  if (id === "arena") {
    rod(0xe7bc6a, 0, 0.06, 0, 5, 5, 0.12, 32);
    for (let j = 2; j < 31; j++) {
      const a = (j * Math.PI) / 16,
        x = 4.9 * Math.sin(a),
        z = 4.9 * Math.cos(a);
      rod(wood, x, 0.63, z, 0.095, 0.095, 1.26);
      if (j < 30)
        for (let h of [0.42, 0.91])
          box(
            cream,
            4.88 * Math.sin(a + 0.098),
            h,
            4.88 * Math.cos(a + 0.098),
            0.98,
            0.11,
            0.084,
            0,
            a + 0.098,
          );
      if (j % 4 === 0) {
        rod(wood, x, 1.73, z, 0.042, 0.042, 1.62);
        box(red, x + 0.33, 2.26, z, 0.67, 0.39, 0.07);
      }
    }
    anchors.judge = [0, 0.12, -4];
    return;
  }
  if (id === "rooftop") {
    box(0xabbabc, 0, 0.16, 0, 6, 0.32, 4);
    for (let k of [-1, 1]) {
      for (let i = -8; i <= 8; i++)
        rod(deep, i * 0.35, 0.81, k * 1.91, 0.028, 0.028, 1);
      box(blue, 0, 1.31, k * 1.91, 5.92, 0.08, 0.08);
      for (let i = 0; i < 7; i++)
        box(cream, k * 1.65, 0.57, -1.52 + i * 0.078, 1.16, 0.52, 0.04);
    }
    rod(deep, -2.6, 1.91, 0, 0.036, 0.08, 3.26);
    for (let i = 0; i < 6; i++)
      box(red, -2.6, 2.29 + i * 0.21, 0, 1.46 - i * 0.18, 0.061, 0.08);
    anchors.stairs = [2, 0.32, 0];
    return;
  }
  const sizes = {
    coop: [2.2 + level * 0.7, 2.23, 1.55],
    barn: [4.8 + level, 4.5, 4.45],
    stable: [4, 5.4, 3.32],
    greenhouse: [4, 5.75, 2.4],
    radio: [3.25, 3, 5.44],
    grocery: [5.7, 2.65, 2.83],
    clinic: [4.2, 4.81, 4.34],
    library: [6.52, 3.87, 3.55],
    smith: [3.85, 3.45, 2.76],
    carpenter: [5.23, 2.77, 3.15],
    ranch: [3.48, 3.1, 2.7],
    kitchen: [4.09, 2.55, 2.61],
    market: [2.6, 1.65, 2.5],
    stage: [6.6, 3, 3.81],
    temple: [6.6, 5.3, 3.28],
    bell: [2.9, 2.9, 4.7],
    hall: [8.24, 5.1, 4.46],
    beach: [3.63, 2.36, 2.71],
    lab: [3.2, 4.1, 3.66],
    pierhouse: [5.89, 3.28, 2.83],
    chief: [5.27, 4.43, 3.86],
    florist: [3.07, 2.1, 2.32],
    sound: [3.64, 3.55, 3.7],
    house: [
      [3.21, 3.03, 2.58],
      [5.5, 2.52, 2.48],
      [3, 4, 4.03],
      [4.35, 3.4, 3.7],
    ][level - 1],
    grandpa: [3.4 + level, 3.42, 2.85],
    kennel: [1.16, 1.25, 0.94],
  };
  const [w, d, h] = sizes[id] ?? [4.6, 3.42, 2.85];
  const zf = d / 2;
  if (open) {
    for (let j = 0; j < 12; j++)
      box(
        j % 2 ? 0xc98648 : 0xd79050,
        ((j - 5.5) * w) / 12,
        0.318,
        0,
        w / 12 - 0.012,
        0.046,
        d,
      );
    for (let k of [-1, 1]) {
      box(wood, k * w * 0.46, h - 0.22, 0, 0.14, 0.23, d);
      box(cream, 0, h - 0.2, k * d * 0.47, w, 0.146, 0.14);
      for (let j = -2; j <= 2; j++)
        box(wood, k * w * 0.46, 0.68, j * d * 0.2, 0.093, 0.77, 0.09);
      box(cream, k * w * 0.46, 1.03, 0, 0.13, 0.1, d);
    }
    if (["temple", "lotus", "bell", "stable", "stage"].includes(id)) {
      for (let j = 0; j < 9; j++) {
        let x = (j - 4) * w * 0.093;
        rod(wood, x, h - 0.35, zf, 0.014, 0.014, 0.5, 4);
        oval(j % 2 ? red : 0xffd465, x, h - 0.61, zf, 0.102, 0.144, 0.1);
        gem(cream, x, h - 0.83, zf, 0.024, 0.094, 0.026);
      }
      for (let k of [-1, 1])
        for (let j = -2; j <= 2; j++)
          box(
            cream,
            k * w * 0.44,
            h - 0.4,
            j * d * 0.18,
            0.104,
            0.15,
            0.53,
            0.51,
          );
    }
  }
  if (["coop", "barn", "sound", "greenhouse"].includes(id))
    for (let k of [-1, 1])
      for (let j = -2; j <= 2; j++)
        box(cream, k * w * 0.5, h * 0.54, d * j * 0.18, 0.077, h * 0.86, 0.046);
  // Plinth, horizontal cladding, bargeboards and corner lanterns.
  if (!tiny) {
    for (let k of [-1, 1]) {
      for (let j = 0; j < 10; j++) {
        if (!open && id !== "greenhouse")
          box(wood, (k * w) / 2, ((j + 0.45) * h) / 10, 0, 0.054, 0.034, d);
        box(
          wood,
          k * w * 0.48,
          0.19,
          (j * d) / 10 - d * 0.45,
          0.25,
          0.38,
          0.096,
        );
      }
      for (const z of [-1, 1]) {
        rod(wood, k * w * 0.47, 0.28, z * d * 0.48, 0.164, 0.18, 0.56, 8);
        rod(cream, k * w * 0.47, h - 0.17, z * d * 0.48, 0.176, 0.15, 0.24, 8);
        rod(
          0xffc657,
          k * w * 0.45,
          h - 0.49,
          z * d * 0.48,
          0.111,
          0.11,
          0.32,
          8,
        );
      }
    }
  }
  if (id === "greenhouse") {
    const glass = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshPhongMaterial({
        color: 0x72eadb,
        opacity: 0.21,
        transparent: true,
        depthWrite: false,
      }),
    );
    glass.position.y = h / 2;
    glass.userData.glass = true;
    root.add(glass);
    box(wood, 0, 0.09, 0, w, 0.18, d);
    for (let j = -4; j <= 4; j++)
      for (let k of [-1, 1]) {
        const z = (d * j) / 8;
        box(cream, (k * w) / 2, h / 2, z, 0.07, h, 0.07);
        box(cream, (k * w) / 4, h + 0.4, z, 2.17, 0.08, 0.08, 0, 0, -k * 0.38);
        if (j % 2 === 0) {
          box(wood, k, 0.32, z, 0.81, 0.35, 0.82);
          oval(0x65b537, k, 0.84, z, 0.42, 0.59, 0.436);
        }
      }
    for (let k of [-1, 1])
      for (let j of [1, 2, 3])
        box(cream, (k * w) / 2, j * 0.79, 0, 0.09, 0.062, d);
    anchors.door = [0, 0, zf + 0.35];
    return;
  }
  if (id === "radio") {
    box(blue, 0, h / 2, 0, w, h, d);
    box(cream, 0, h, 0, w + 0.66, 0.26, d + 0.6);
    for (let k of [-1, 1]) {
      for (let j = 0; j < 9; j++)
        box(wood, 1.72 * k, h + 0.48, j * 0.4 - 1.6, 0.05, 0.88, 0.06);
      box(wood, 1.72 * k, h + 0.94, 0, 0.08, 0.09, 3.45);
      for (let j = 0; j < 4; j++)
        box(cream, 0, j * 1.31 + 0.97, 1.51, 2.92, 0.53, 0.09);
      rod(red, k * 0.22, h + 1.8, 0, 0.03, 0.115, 3.6, 6, 0, 0, k * 0.116);
    }
    for (let j = 0; j < 6; j++)
      box(cream, 0, h + 0.5 + j * 0.52, 0, 1.64 - 0.17 * j, 0.066, 0.07);
    for (let j = 0; j < 24; j++) {
      const x = j < 12 ? -2.4 : -3.6,
        z = 1.97 - Math.min(j, 23 - j) * 0.34;
      box(wood, x, ((j + 1) * h) / 24, z, 1.2, 0.188, 0.39);
    }
    box(wood, -3, h / 2, -2.11, 2.4, 0.19, 0.68);
    box(wood, -2.93, h, 2.3, 2.56, 0.18, 0.94);
    box(wood, -1.54, h, 1.88, 0.7, 0.18, 1.01);
    anchors.roof = [0, h + 0.13, 1];
    anchors.door = [-2.4, 0, 2.5];
    return;
  }
  if (id === "coop") {
    box(wood, 0, h / 2, 0, w, h, d);
    box(deep, 0, 0.83, zf, 0.86, 0.94, 0.08);
    for (let j = 0; j < 10; j++)
      box(
        cream,
        0,
        0.46 - j * 0.046,
        zf + 0.07 + j * 0.145,
        0.85,
        0.078,
        0.146,
      );
    for (let k of [-1, 1]) {
      box(0x5f998b, k * w * 0.32, 0.9, zf, 0.71, 0.66, 0.071);
      for (let j = -3; j <= 3; j++)
        box(cream, k * w * 0.32 + j * 0.1, 0.9, zf + 0.05, 0.024, 0.67, 0.03);
    }
    for (let j = -8; j <= 8; j++)
      box(
        roof,
        (j * w) / 16,
        h + 0.14,
        0,
        w / 16 + 0.003,
        0.18,
        d + 0.48,
        -0.14,
      );
    anchors.door = [0, 0, zf + 1.63];
    return;
  }
  if (
    [
      "grocery",
      "ranch",
      "florist",
      "library",
      "smith",
      "carpenter",
      "beach",
      "clinic",
      "kitchen",
      "market",
    ].includes(id)
  ) {
    box(wood, 0.18 * w, h + 0.22, zf + 0.23, 1.31, 0.67, 0.11);
    for (let k of [-1, 1])
      box(cream, 0.18 * w + k * 0.57, h + 0.16, zf + 0.25, 0.052, 0.82, 0.17);
    const symbol = {
      grocery: "fruit",
      ranch: "milk",
      library: "book",
      smith: "anvil",
      florist: "flower",
      carpenter: "log",
      clinic: "cross",
    }[id];
    const x = 0.18 * w,
      y = h + 0.23,
      z = zf + 0.32;
    if (symbol === "book")
      for (let k of [-1, 1])
        box(cream, x + 0.192 * k, y, z, 0.36, 0.42, 0.052, 0, 0, k * 0.17);
    else if (symbol === "anvil") {
      box(cream, x, y + 0.11, z, 0.76, 0.14, 0.06);
      box(cream, x, y - 0.08, z, 0.29, 0.26, 0.06);
    } else if (symbol === "milk") rod(cream, x, y, z, 0.116, 0.173, 0.455, 8);
    else if (symbol === "cross")
      for (let k of [0, 1])
        box(red, x, y, z, k ? 0.14 : 0.49, k ? 0.49 : 0.14, 0.04);
    else if (symbol === "flower")
      ring(6, (a, b) => oval(0xff94bd, x + 0.147 * a, y + 0.147 * b, z, 0.104));
    else if (symbol === "log")
      box(cream, x, y, z, 0.79, 0.14, 0.05, 0, 0, 0.36);
    else oval(0xffba34, x, y, z, 0.223, 0.21, 0.092);
  }
  if (id === "barn") {
    for (const k of [-1, 1]) {
      box(wood, k * 0.76, 1.69, zf + 0.21, 1.5, 3.36, 0.18);
      for (let j of [-1, 1])
        box(cream, k * 0.76, 1.7, zf + 0.34, 0.107, 3.54, 0.08, 0, 0, 0.4 * j);
    }
    box(cream, 0, h + w * 0.21, 0, 1.2, 1.5, 1.32);
    rod(roof, 0, h + w * 0.21 + 0.94, 0, 0.03, 1.23, 0.74, 4, 0, 0.785);
  }
  if (id === "library")
    for (let k of [-1, 1]) {
      box(wood, k * 2, 0.82, zf + 0.54, 1.61, 1.63, 0.37);
      for (let j = 0; j < 9; j++)
        for (let a of [0, 1])
          box(
            [red, blue, cream][j % 3],
            k * 2 + (j - 4) * 0.16,
            0.49 + 0.74 * a,
            zf + 0.76,
            0.123,
            0.41 + 0.036 * (j % 4),
            0.18,
          );
    }
  if (id === "smith") {
    rod(0x733833, -w / 2 - 0.35, 0.99, 0, 0.68, 0.93, 1.98, 9);
    rod(deep, -w / 2 - 0.35, 3, 0, 0.24, 0.43, 3.3, 8);
    box(deep, 1.32, 0.44, zf + 0.48, 0.55, 0.85, 0.5);
    box(0x596476, 1.32, 0.94, zf + 0.48, 1.12, 0.24, 0.52);
  }
  if (id === "ranch")
    for (let j = 0; j < 3; j++) {
      rod(0xbad6da, -2, 0.48, j - 0.9, 0.298, 0.37, 0.93, 8);
      rod(blue, -2, 0.98, j - 0.9, 0.23, 0.25, 0.12);
    }
  if (id === "hall" || id === "clinic") {
    box(cream, 0, h * 0.72, zf + 0.6, w * 0.92, 0.27, 1.53);
    for (let j of [-3, -2, -1, 1, 2, 3])
      rod(cream, w * j * 0.13, h * 0.36, zf + 1.14, 0.127, 0.157, h * 0.72, 10);
    box(blue, 0, h - 0.62, zf, w * 0.76, 0.53, 0.12);
    if (id === "hall") rod(roof, 0, h + 1.42, 0, 0.8, 1.54, 2.16, 8);
  }
  if (id === "pierhouse")
    for (let j = 1; j <= 9; j++)
      box(wood, 0, 0.21, zf + 0.69 + j * 0.24, 2, 0.23, 0.225);
  if (id === "carpenter")
    for (let j = 0; j < 6; j++)
      rod(
        wood,
        -w * 0.68,
        0.27 + 0.46 * (j % 3),
        0.49 * Math.floor(j / 3),
        0.225,
        0.225,
        3.53,
        8,
        1.57,
      );
  if (id === "beach")
    for (let k of [-1, 1]) {
      rod(wood, k * 2.4, 1.28, 1, 0.052, 0.058, 2.56);
      rod(cream, k * 2.4, 2.61, 1, 0.06, 1.04, 0.58, 8);
    }
  if (id === "lab") rod(0x7ed0b5, 0, h + 0.76, 0, 0.71, 1.22, 1.46, 10);
  if (id === "florist")
    for (let k of [-1, 1])
      for (let j = 0; j < 4; j++) {
        rod(wood, k * 1.92, 0.34, j - 0.91, 0.33, 0.23, 0.68);
        oval(0xfb73b5, k * 1.92, 0.82, j - 0.91, 0.354);
      }
  if (id === "chief") box(roof, 0, 2.69, 2.33, 5.8, 0.22, 2.16);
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
