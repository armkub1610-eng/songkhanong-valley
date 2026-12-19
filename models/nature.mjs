import { catalog } from "./core.mjs";
export { dispose } from "./core.mjs";
const forage = {
    shoot: "หน่อไม้",
    mushroom: "เห็ด",
    berries: "ผลไม้ป่า",
    redherb: "สมุนไพรแดง",
    blueherb: "สมุนไพรฟ้า",
    greenherb: "สมุนไพรเขียว",
    honey: "น้ำผึ้ง",
    nipafruit: "ลูกจาก",
  },
  labels = {
    ...{
      cassia: "คูน",
      nipa: "ต้นจาก",
      mango: "มะม่วง",
      tamarind: "มะขาม",
      coconut: "มะพร้าว",
      banyan: "ไทร",
      bush: "พุ่มไม้",
      grass: "หญ้าเลี้ยงสัตว์",
      lotus: "กอบัว",
      rock: "หิน",
    },
    ...forage,
  },
  seasons = ["spring", "summer", "autumn", "winter"];
function variants(id) {
  return id in forage
    ? {}
    : id === "cassia"
      ? { level: [1, 2, 3, 4, 5] }
      : id === "grass"
        ? { stage: [1, 2, 3] }
        : { season: seasons };
}
function draw(
  id,
  { stage, level, season },
  { box, rod: r, oval: o, gem: g, anchors },
) {
  const w = 0x8e4f2d,
    c = 0xffe5aa,
    y = 0xffc529,
    s = seasons.indexOf(season),
    green = [0x88c541, 0x29975a, 0xdb8336, 0x78a995][s] ?? 0x6aa231;
  function radial(n, fn) {
    for (let j = 0; j < n; j++) {
      let a = (j * 6.283185) / n;
      fn(Math.sin(a), Math.cos(a), a, j);
    }
  }
  if (id === "rock") {
    o(0x8a8982, 0, 0.37, 0, 0.726, 0.495, 0.641);
    o(green, -0.14, 0.72, 0, 0.419, 0.111, 0.392);
  } else if (id === "lotus")
    radial(3, (x, z, a, j) => {
      r(green, x * 0.31, 0.046, z * 0.31, 0.303, 0.297, 0.06, 9);
      if (j !== 2)
        radial(5, (u, v, q) =>
          g(
            0xff81ac,
            x * 0.31 + u * 0.068,
            0.167,
            z * 0.31 + v * 0.068,
            0.046,
            0.122,
            0.051,
            0.46,
            q,
          ),
        );
    });
  else if (id === "grass" || id.endsWith("herb")) {
    const n = stage
        ? stage * 5
        : { redherb: 5, blueherb: 8, greenherb: 11 }[id],
      h = stage
        ? stage * 0.111
        : { redherb: 0.197, blueherb: 0.113, greenherb: 0.23 }[id];
    radial(n, (x, z, a, j) => {
      g(
        green,
        x * h * 0.53,
        h * 0.64,
        z * h * 0.53,
        stage ? 0.039 : 0.064,
        h,
        0.034,
        0.42 + (j % 3) * 0.26,
        a,
      );
      if (!stage && j % 2 === 0)
        o(
          id === "redherb" ? 0xf55942 : id === "blueherb" ? 0x4c8cef : 0xabdf54,
          x * h,
          h * 1.42,
          z * h,
          0.038,
        );
    });
  } else if (id === "shoot")
    for (let j = 0; j < 5; j++)
      r(
        j % 2 ? green : c,
        0,
        j * 0.083,
        0,
        0.104 - j * 0.026,
        0.151 - j * 0.027,
        0.123,
      );
  else if (id === "mushroom") {
    r(c, 0, 0.094, 0, 0.042, 0.063, 0.18);
    r(0xbc5037, 0, 0.208, 0, 0.048, 0.157, 0.118, 9);
    o(c, 0, 0.266, 0, 0.038, 0.017, 0.04);
  } else if (id === "berries") {
    radial(6, (x, z, a) => o(0x813881, x * 0.061, 0.086, z * 0.061, 0.048));
    g(green, 0, 0.16, 0, 0.107, 0.027, 0.062);
  } else if (id === "honey") {
    for (let j = 0; j < 5; j++)
      r(
        j % 2 ? w : y,
        0,
        0.048 * j,
        0,
        0.153 - 0.018 * Math.abs(2 - j),
        0.142,
        0.052,
      );
    o(w, 0, 0.093, 0.149, 0.046);
  } else if (id === "nipafruit") {
    radial(11, (x, z, a, j) =>
      g(
        w,
        x * 0.12,
        0.21 + (j % 2) * 0.042,
        z * 0.12,
        0.084,
        0.176,
        0.093,
        0.84,
        a,
      ),
    );
    o(c, 0, 0.224, 0, 0.12);
  } else if (id === "bush")
    radial(5, (x, z, a, j) =>
      o(green, x * 0.394, 0.336, z * 0.28, 0.488, 0.414 + j * 0.043, 0.396),
    );
  else if (["nipa", "coconut"].includes(id)) {
    const h = id === "nipa" ? 0.47 : 4.51;
    r(w, 0, h / 2, 0, 0.127, 0.267, h, 9);
    radial(8, (x, z, a, j) => {
      g(
        green,
        x * 0.856,
        h + 0.351,
        z * 0.856,
        0.369,
        1.24,
        0.137,
        1.193 - (j % 3) * 0.339,
        a,
      );
      g(green, x * 1.931, h + 0.414, z * 1.931, 0.307, 0.822, 0.099, 1.96, a);
      if (j % 2 === 0)
        o(
          id === "nipa" ? w : 0xb2c83c,
          x * 0.28,
          h - 0.13,
          z * 0.28,
          0.18,
          0.21,
          0.18,
        );
    });
    anchors.fruit = [0, h - 0.24, 0];
  } else {
    const h = { cassia: 4.8, banyan: 3.18, mango: 2.55, tamarind: 3.92 }[id];
    r(w, 0, h / 2, 0, 0.193, id === "banyan" ? 0.584 : 0.307, h, 7);
    radial(id === "cassia" ? 4 : 5, (x, z, a, j) => {
      let d = id === "banyan" ? 1.872 : id === "mango" ? 0.82 : 1.329;
      g(w, x * d * 0.47, h - 0.34, z * d * 0.47, 0.193, 1.314, 0.19, 0.91, a);
      o(
        green,
        x * d,
        h + (j % 2) * 0.38,
        z * d,
        id === "tamarind" ? 1.03 : 1.502,
        id === "mango" ? 1.39 : 0.948,
        1.248,
      );
      if (id === "cassia")
        for (let k = 0; k < level - 1; k++)
          g(
            y,
            x * (d + 0.75) + 0.34 * Math.cos(k * 2),
            h - 0.776 - 0.16 * (k % 3),
            z * (d + 0.75) + 0.34 * Math.sin(k * 2),
            0.23,
            0.719,
            0.22,
          );
      if (id === "banyan")
        for (let k = 0; k < 2; k++)
          box(w, x * d + k * 0.25, h / 2, z * d, 0.066, h, 0.065);
      if (id === "mango" && s === 1)
        o(y, x * 1.835, h - 0.77, z * 1.835, 0.112, 0.16, 0.114);
      if (id === "tamarind")
        g(w, x * 1.971, h - 0.751, z * 1.971, 0.076, 0.286, 0.064, 0.33, a);
    });
    anchors.trunk = [0, h * 0.4, 0];
  }
}
export const { make, options, list, names } = catalog(labels, variants, draw);
export { make as nature };
