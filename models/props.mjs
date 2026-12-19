import { catalog } from "./core.mjs";
export { dispose } from "./core.mjs";
const tools = {
    hoe: "จอบ",
    can: "บัวรดน้ำ",
    sickle: "เคียว",
    axe: "ขวาน",
    hammer: "ค้อน",
  },
  gear = {
    rod: "เบ็ด",
    brush: "แปรง",
    pail: "ถังรีดนม",
    shears: "กรรไกร",
    basket: "ตะกร้า",
    bag: "กระเป๋า",
    bell: "กระดิ่ง",
    medicine: "ยาสัตว์",
    tonic: "ยาบำรุงแม่พันธุ์",
    ball: "ลูกบอล",
    flute: "ขลุ่ย",
    key: "กุญแจคู่",
    feed: "อาหารไก่",
    hay: "หญ้าแห้ง",
    pellets: "อาหารปลา",
    disc: "จานร่อน",
    saddle: "กระเป๋าอาน",
  },
  seeds = {
    seedmarigold: "ซองดาวเรือง",
    seedzinnia: "ซองบานชื่น",
    seedsunflower: "ซองทานตะวัน",
    seedbutterflypea: "ซองอัญชัน",
    seedixora: "ซองเข็มแดง",
    seedradish: "ซองหัวไชเท้า",
    seedmorningglory: "ซองผักบุ้ง",
    seedcucumber: "ซองแตงกวา",
    seedcabbage: "ซองกะหล่ำปลี",
    seedstrawberry: "ซองสตรอว์เบอร์รี",
    seedchili: "ซองพริก",
    seedtomato: "ซองมะเขือเทศ",
    seedcorn: "ซองข้าวโพด",
    seedwatermelon: "ซองแตงโม",
    seedpumpkin: "ซองฟักทอง",
    seedeggplant: "ซองมะเขือม่วง",
    seedlemongrass: "ซองตะไคร้",
    seedcarrot: "ซองแครอท",
    seedyam: "ซองมันเทศ",
    seedspinach: "ซองผักโขม",
    seedfodder: "ซองหญ้าเลี้ยงสัตว์",
    seedkumquat: "ซองส้มจี๊ด",
  },
  products = {
    egg: "ไข่",
    milk: "นม",
    wool: "ขนแกะ",
    mayo: "มายองเนส",
    cheese: "ชีส",
    yarn: "ไหมพรม",
  },
  ore = {
    scrap: "แร่ขยะ",
    copper: "ทองแดง",
    silver: "เงิน",
    gold: "ทอง",
    canalstar: "ดาวคลอง",
    flake: "เกล็ดน้ำ",
    shimmer: "ประกายคลอง",
  },
  supplies = {
    gift: "ของขวัญ",
    necklace: "สร้อย",
    bracelet: "กำไล",
    ring: "แหวน",
    earring: "ต่างหู",
    goldseed: "เมล็ดคูนทอง",
    indigoseed: "เมล็ดคราม",
    wrapping: "กระดาษห่อ",
    flour: "แป้ง",
    oil: "น้ำมัน",
    paste: "เครื่องแกง",
    wood: "ไม้",
    coin: "เหรียญแข่งเรือ",
    boot: "รองเท้าเก่า",
    tin: "กระป๋อง",
    bottle: "ขวดจดหมาย",
    letter: "จดหมาย",
    invite: "คำเชิญ",
    notice: "ใบแจ้งจากร้าน",
    cure: "ยาฟื้นพลัง",
    boost: "ยาฟื้นพลังพิเศษ",
    relief: "ยาลดล้า",
    refresh: "ยาลดล้าพิเศษ",
    journal: "สมุดแดง",
    photo: "รูปถ่าย",
    tape: "เทป",
    garland: "มาลัย",
    paddle: "ไม้พาย",
    gem: "อัญมณี",
    burnt: "อาหารพัง",
  },
  cookware = {
    knife: "มีด",
    pan: "กระทะ",
    pot: "หม้อ",
    oven: "เตาอบ",
    blender: "เครื่องปั่น",
    roller: "ไม้นวด",
    seasoning: "เครื่องปรุงรส",
  },
  food = {
    omelet: "ไข่เจียวพริกสวน",
    gratin: "มะเขืออบชีส",
    steamed: "ปลานึ่งตะไคร้",
    warmmilk: "นมสดอุ่น",
    springegg: "ไข่ต้มบ่อน้ำอุ่น",
    soup: "แกงจืดหัวไชเท้า",
    curry: "แกงฟักทอง",
    salad: "สลัดสวน",
    stirfry: "ผักบุ้งไฟแดง",
    pickles: "แตงกวาดอง",
    toast: "ขนมปังชีส",
    cake: "เค้กสตรอว์เบอร์รี",
    jam: "แยมสตรอว์เบอร์รี",
    juice: "น้ำส้มจี๊ด",
    tea: "ชาอัญชัน",
    lemonade: "น้ำผึ้งมะนาว",
    smoothie: "แตงโมปั่น",
    pudding: "พุดดิ้งนม",
    tart: "ทาร์ตข้าวโพด",
    pie: "พายฟักทอง",
    pancake: "แพนเค้กน้ำผึ้ง",
    noodles: "บะหมี่ผักโขม",
    pasta: "พาสต้ามะเขือเทศ",
    roast: "มันเผา",
    rice: "ข้าวผัดไข่",
    porridge: "ข้าวต้มปลา",
    grill: "ปลาย่าง",
    chili: "น้ำพริกปลา",
    fritter: "ข้าวโพดทอด",
    chips: "มันทอด",
    stew: "สตูเห็ด",
    skewer: "ผักเสียบไม้",
    dumpling: "เกี๊ยวเห็ด",
    hotpot: "แกงหม้อรวม",
    wrap: "กะหล่ำปลีห่อไข่",
    muffin: "มัฟฟินแครอท",
    biscuit: "คุกกี้ดอกไม้",
    buns: "ซาลาเปาเห็ด",
    nipa: "ขนมจาก",
    icecream: "ไอศกรีมนม",
  },
  furniture = {
    fence: "รั้ว",
    stump: "ตอไม้",
    branch: "กิ่งไม้",
    stone: "หินเล็ก",
    boulder: "หินใหญ่",
    weed: "วัชพืช",
    boat: "เรือพาย",
    bench: "ม้านั่ง",
    lamp: "โคมไฟ",
    sign: "ป้าย",
    mailbox: "ตู้จดหมาย",
    bed: "เตียง",
    doublebed: "เตียงคู่",
    fridge: "ตู้เย็น",
    stove: "เตา",
    radio: "วิทยุ",
    chest: "หีบ",
    cupboard: "ตู้เก็บของ",
    table: "โต๊ะ",
    chair: "เก้าอี้",
    bookshelf: "ชั้นหนังสือ",
    calendar: "ปฏิทิน",
    fireplace: "เตาผิง",
    phone: "โทรศัพท์",
    incubator: "ตู้ฟัก",
    churn: "เครื่องมายองเนส",
    press: "เครื่องชีส",
    spinner: "เครื่องปั่นไหม",
    counter: "เคาน์เตอร์",
    trough: "รางอาหาร",
    ladder: "บันได",
    pit: "จุดตก",
    flag: "ธง",
    lantern: "โคมดาว",
    banner: "ธงราว",
    drum: "กลอง",
    trophy: "ถ้วยรางวัล",
    buoy: "ทุ่น",
  };
const grades = ["normal", "good", "excellent", "gold"],
  levels = [1, 2, 3, 4, 5, "cursed", 6];
const variants = (id) =>
  id in tools
    ? { level: levels }
    : ["rod", "bag"].includes(id)
      ? { level: [1, 2, 3] }
      : id in products
        ? { grade: grades }
        : {};
const W = 0x97512f,
  D = 0x483343,
  Y = 0xffbb36,
  M = 0x94b9bb,
  G = 0x57a451,
  R = 0xe54637,
  B = 0x299491,
  C = 0xffedbc,
  P = 0x974fac;
function draw(
  id,
  { level: l = 1, grade },
  { box: b, rod: r, gem: g, oval: o, anchors: a },
) {
  const ix = (t) => Object.keys(t).indexOf(id),
    is = (s) => s.split(" ").includes(id),
    sides = [-1, 1],
    t = [M, 0xbf7243, 0xc9e0eb, Y, B, P, 0x52cede][levels.indexOf(l)];
  function loop(c, x, y, z, h, n = 8) {
    for (let j = 0; j < n; j++) {
      let q = (6.283 * j) / n;
      b(
        c,
        x + h * Math.cos(q),
        y + h * Math.sin(q),
        z,
        h * 0.31,
        (h * 6.5) / n,
        h * 0.31,
        0,
        0,
        q,
      );
    }
  }
  if (id in tools || id === "rod") {
    const h = {
      hoe: 1.16,
      can: 0.26,
      sickle: 0.41,
      axe: 0.8,
      hammer: 1,
      rod: 1.4 + l * 0.25,
    }[id];
    a.grip = [0, h * 0.26, 0];
    if (id === "can") {
      r(t, 0, 0.13, 0, 0.147, 0.16, 0.26, 10);
      loop(W, -0.154, 0.17, 0, 0.097);
      r(t, 0.21, 0.15, 0, 0.016, 0.043, 0.291, 7, 0, 0, -0.86);
      r(t, 0.325, 0.246, 0, 0.067, 0.018, 0.087, 8, 0, 0, -0.86);
    } else {
      r(W, 0, h / 2, 0, 0.021, 0.028, h);
      r(t, 0, h * 0.8, 0, 0.029, 0.03, 0.072);
      if (id === "hoe") b(t, 0.112, h, 0, 0.28, 0.038, 0.21, 0, 0, -0.24);
      if (id === "hammer") b(t, 0, h, 0, 0.44, 0.23, 0.23);
      if (id === "axe") {
        b(t, 0.048, h, 0, 0.23, 0.13, 0.068);
        r(t, 0.18, h, 0, 0.149, 0.071, 0.158, 4, 0, 0, -1.57);
      }
      if (id === "sickle")
        for (let j = 0; j < 7; j++)
          b(
            t,
            0.14 - 0.14 * Math.cos(j * 0.44),
            h + 0.14 * Math.sin(j * 0.44),
            0,
            0.066 - j * 0.006,
            0.083,
            0.019,
            0,
            0,
            -j * 0.44,
          );
      if (id === "rod") {
        r(C, 0.055, h * 0.76, 0, 0.005, 0.005, h * 0.48);
        o(R, 0.055, h * 0.52, 0, 0.042);
        o(M, 0.05, 0.44, 0, 0.095);
      }
    }
    for (let j = 0; j < levels.indexOf(l); j++)
      r(
        l === "cursed" ? R : Y,
        0,
        h * 0.31 + 0.015 * j,
        0,
        0.038,
        0.038,
        0.012,
        4,
      );
    return;
  }
  if (id in seeds) {
    let i = ix(seeds),
      w = 0.086 + 0.027 * (i % 4),
      h = 0.119 + 0.039 * Math.floor(i / 4),
      c = [Y, R, B, P, G][i % 5];
    b(C, 0, h / 2, 0, w, h, 0.031);
    b(c, 0, h * 0.84, 0, w + 0.007, 0.025, 0.036);
    for (let j = 0; j < 3; j++)
      o(W, (j - 1) * w * 0.23, h * 0.36, 0.018, 0.008, 0.015, 0.006);
    for (let j = 0; j <= i % 5; j++) {
      let q = j * 0.9 - (i % 5) * 0.45;
      g(
        c,
        0.054 * Math.sin(q),
        h + 0.054 * Math.cos(q),
        0,
        0.017,
        0.067,
        0.012,
        0,
        0,
        -q,
      );
    }
    return;
  }
  if (id in ore) {
    if (id === "flake")
      for (let k of [-1, 1])
        g(C, k * 0.143, 0.087, 0, 0.143, 0.067, 0.081, 0, 0, k * 0.41);
    const i = ix(ore),
      c = [D, 0xb7572b, M, Y, B, C, P][i],
      n = [1, 4, 2, 3, 5, 6, 7][i];
    o(D, 0, 0.064, 0, 0.12, 0.084, 0.093);
    for (let j = 0; j < n; j++) {
      let q = j * 2.4;
      g(
        c,
        0.08 * Math.cos(q),
        0.08 + i * 0.017,
        0.07 * Math.sin(q),
        0.065,
        0.068 + 0.02 * i + 0.028 * (j % 3),
        0.052,
        0.3 * Math.cos(q),
        0,
        -0.5 * Math.sin(q),
      );
    }
    return;
  }
  if (id in products) {
    let c = [C, B, P, Y][grades.indexOf(grade)];
    if (id === "egg") o(C, 0, 0.045, 0, 0.034, 0.048, 0.034);
    if (id === "cheese") {
      r(Y, 0, 0.06, 0, 0.144, 0.144, 0.12, 3);
      for (let j = 0; j < 3; j++)
        o(W, j * 0.044 - 0.044, 0.12, 0, 0.014, 0.004, 0.014);
    }
    if (id === "wool")
      for (let j = 0; j < 9; j++)
        o(
          C,
          0.11 * Math.sin(j * 2),
          0.13 + 0.072 * Math.sin(j),
          0.091 * Math.cos(j * 2),
          0.104,
        );
    if (id === "yarn") {
      o(R, 0, 0.107, 0, 0.116);
      for (let j = -2; j <= 2; j++)
        r(c, 0, 0.106 + j * 0.026, 0, 0.113, 0.113, 0.014, 9, 0, 0, 0.46);
    }
    if (is("milk mayo")) {
      let h = id === "milk" ? 0.29 : 0.135;
      r(C, 0, h / 2, 0, 0.077, 0.084, h, 9);
      r(c, 0, h + 0.02, 0, h > 0.2 ? 0.04 : 0.088, 0.078, 0.046);
      r(B, 0, h * 0.5, 0, 0.086, 0.086, 0.054);
    }
    g(c, 0, 0.05, id === "egg" ? 0.032 : 0.084, 0.018, 0.023, 0.009);
    return;
  }
  if (id in food) {
    meal(ix(food), id, b, r, o, g);
    return;
  }
  if (id in furniture) {
    fixture(id, b, r, o, g, a);
    return;
  }
  if (is("necklace bracelet ring earring key garland")) {
    let h = [0.155, 0.056, 0.023, 0.034, 0.046, 0.129][
      ["necklace", "bracelet", "ring", "earring", "key", "garland"].indexOf(id)
    ];
    loop(Y, 0, h, 0, h, 10);
    g(B, 0, 0, 0, h * 0.34, h * 0.53, h * 0.25);
    if (id === "key") {
      b(Y, 0, -0.092, 0, 0.022, 0.19, 0.024);
      b(Y, 0.024, -0.17, 0, 0.051, 0.022, 0.022);
    }
    if (id === "garland")
      for (let j = 0; j < 8; j++)
        o(
          j % 2 ? C : R,
          h * Math.sin(0.785 * j),
          h + h * Math.cos(0.785 * j),
          0,
          0.044,
        );
    return;
  }
  if (
    is(
      "medicine tonic oil bottle cure boost relief refresh seasoning paste tin",
    )
  ) {
    if (id === "oil") loop(Y, 0.084, 0.265, 0, 0.065);
    const i =
        "medicine tonic oil bottle cure boost relief refresh seasoning paste tin"
          .split(" ")
          .indexOf(id),
      h = [
        0.128, 0.2, 0.34, 0.42, 0.09, 0.153, 0.24, 0.352, 0.18, 0.093, 0.141,
      ][i],
      w = [
        0.038, 0.048, 0.068, 0.049, 0.063, 0.082, 0.035, 0.057, 0.026, 0.092,
        0.065,
      ][i],
      c = [R, B, Y, G, P][i % 5];
    r(c, 0, h / 2, 0, w, w, h, 8);
    r(C, 0, h * 0.48, 0, w * 1.03, w * 1.03, h * 0.34);
    if (i < 9) {
      r(c, 0, h * 1.13, 0, w * 0.4, w, h * 0.28);
      r(W, 0, h * 1.32, 0, w * 0.48, w * 0.48, h * 0.15);
    } else r(D, 0, h, 0, w * 1.08, w * 1.08, 0.025);
    return;
  }
  if (is("letter invite notice journal photo wrapping tape")) {
    const i = "letter invite notice journal photo wrapping tape"
        .split(" ")
        .indexOf(id),
      w = [0.19, 0.13, 0.21, 0.155, 0.098, 0.35, 0.106][i],
      h = [0.093, 0.18, 0.32, 0.22, 0.12, 0.29, 0.065][i];
    b(i === 3 ? W : C, 0, h / 2, 0, w, h, i === 3 ? 0.055 : 0.013);
    b([R, Y, B, Y, G, P, D][i], 0, h * 0.57, 0.012, w * 0.74, h * 0.51, 0.036);
    if (i === 6) for (let k of sides) o(C, k * 0.026, 0.034, 0.032, 0.012);
    return;
  }
  switch (id) {
    case "brush":
      b(W, 0, 0.069, 0, 0.185, 0.044, 0.086);
      for (let j = -4; j <= 4; j++)
        b(C, j * 0.019, 0.026, 0, 0.014, 0.052, 0.079);
      break;
    case "pail":
      r(M, 0, 0.154, 0, 0.171, 0.131, 0.308, 10);
      loop(D, 0, 0.29, 0, 0.159);
      break;
    case "shears":
      for (let k of sides) {
        loop(R, 0.059 * k, 0.047, 0, 0.05);
        b(M, -k * 0.026, 0.199, 0, 0.021, 0.281, 0.016, 0, 0, 0.36 * k);
      }
      break;
    case "basket":
      r(W, 0, 0.147, 0, 0.344, 0.226, 0.294, 10);
      loop(Y, 0, 0.28, 0, 0.296);
      break;
    case "bag":
      b(B, 0, 0.23, 0, 0.24 + 0.082 * l, 0.31 + l * 0.062, 0.197);
      b(W, 0, 0.175, 0.115, 0.26, 0.136, 0.08);
      loop(W, 0, 0.33 + l * 0.036, 0, 0.081);
      break;
    case "bell":
      r(Y, 0, 0.13, 0, 0.051, 0.147, 0.204, 10);
      o(W, 0, 0.031, 0, 0.042);
      loop(Y, 0, 0.265, 0, 0.044);
      break;
    case "ball":
      o(R, 0, 0.142, 0, 0.15);
      r(C, 0, 0.143, 0, 0.15, 0.15, 0.043, 10);
      break;
    case "flute":
      r(W, 0, 0.29, 0, 0.02, 0.021, 0.58);
      for (let j = 0; j < 6; j++) o(D, 0, 0.14 + j * 0.047, 0.02, 0.008);
      break;
    case "hay":
      b(Y, 0, 0.21, 0, 0.76, 0.42, 0.49);
      for (let k of sides) b(W, k * 0.231, 0.21, 0, 0.04, 0.44, 0.51);
      break;
    case "pellets":
    case "feed":
    case "flour": {
      let h = id === "feed" ? 0.31 : id === "flour" ? 0.206 : 0.104;
      o(id === "feed" ? W : C, 0, h, 0, h * 0.72, h, h * 0.59);
      r(R, 0, h * 1.89, 0, h * 0.45, h * 0.23, h * 0.35);
      break;
    }
    case "disc":
    case "coin": {
      let w = id === "disc" ? 0.164 : 0.031;
      r(w > 0.1 ? B : Y, 0, 0.01, 0, w, w, 0.02, 12);
      r(C, 0, 0.021, 0, w * 0.5, w * 0.5, 0.012);
      break;
    }
    case "saddle":
      o(W, 0, 0.24, 0, 0.32, 0.086, 0.42);
      for (let k of sides) b(D, k * 0.272, 0.153, 0, 0.067, 0.31, 0.33);
      break;
    case "gift":
      b(R, 0, 0.141, 0, 0.289, 0.282, 0.298);
      b(Y, 0, 0.146, 0, 0.06, 0.293, 0.31);
      for (let k of sides) loop(Y, k * 0.05, 0.331, 0, 0.049);
      break;
    case "goldseed":
    case "indigoseed":
      g(id === "goldseed" ? Y : P, 0, 0.066, 0, 0.04, 0.069, 0.042);
      for (let k of sides)
        g(
          G,
          k * 0.031,
          0.142,
          0,
          0.02,
          0.056,
          0.017,
          0,
          0,
          -k * (id === "goldseed" ? 0.72 : 0.32),
        );
      break;
    case "wood":
      r(W, 0, 0.1, 0, 0.094, 0.095, 0.71, 7, 0, 0, 1.57);
      break;
    case "boot":
      r(B, 0, 0.21, 0, 0.104, 0.082, 0.42);
      o(B, 0, 0.068, 0.088, 0.105, 0.076, 0.202);
      break;
    case "paddle":
      r(W, 0, 0.86, 0, 0.026, 0.026, 1.72);
      o(Y, 0, 0.26, 0, 0.132, 0.37, 0.039);
      break;
    case "gem":
      g(P, 0, 0.122, 0, 0.089, 0.181, 0.088);
      break;
    case "burnt":
      o(D, 0, 0.043, 0, 0.134, 0.065, 0.124);
      g(W, 0.04, 0.099, 0, 0.054);
      break;
    case "knife":
      b(M, 0, 0.115, 0, 0.076, 0.23, 0.014);
      b(W, -0.016, 0.303, 0, 0.04, 0.146, 0.034);
      break;
    case "pan":
      r(D, 0, 0.038, 0, 0.201, 0.163, 0.076, 12);
      b(W, 0.323, 0.078, 0, 0.31, 0.045, 0.054);
      break;
    case "pot":
      r(M, 0, 0.134, 0, 0.23, 0.222, 0.268, 10);
      for (let k of sides) b(D, 0.25 * k, 0.213, 0, 0.105, 0.037, 0.107);
      o(D, 0, 0.292, 0, 0.053);
      break;
    case "oven":
      b(M, 0, 0.211, 0, 0.63, 0.422, 0.46);
      b(D, 0, 0.184, 0.236, 0.51, 0.264, 0.028);
      for (let k of sides) o(R, k * 0.19, 0.362, 0.24, 0.038);
      break;
    case "blender":
      r(B, 0, 0.091, 0, 0.103, 0.141, 0.182);
      r(M, 0, 0.316, 0, 0.136, 0.078, 0.269);
      r(D, 0, 0.46, 0, 0.14, 0.14, 0.034);
      break;
    case "roller":
      for (let h of [0.51, 0.32])
        r(
          h > 0.4 ? W : Y,
          0,
          0.057,
          0,
          h > 0.4 ? 0.017 : 0.056,
          h > 0.4 ? 0.017 : 0.056,
          h,
          8,
          0,
          0,
          1.57,
        );
      break;
    default:
      throw Error(id);
  }
}
export const { names, options, list, make } = catalog(
  {
    ...tools,
    ...gear,
    ...seeds,
    ...products,
    ...ore,
    ...supplies,
    ...cookware,
    ...food,
    ...furniture,
  },
  variants,
  draw,
);
export { make as prop };
function meal(i, id, b, r, o, g) {
  const is = (s) => s.split(" ").includes(id),
    w = [
      0.153, 0.193, 0.225, 0.084, 0.072, 0.138, 0.195, 0.171, 0.191, 0.078,
      0.104, 0.124, 0.065, 0.056, 0.086, 0.07, 0.091, 0.104, 0.175, 0.204,
      0.131, 0.166, 0.187, 0.159, 0.149, 0.155, 0.242, 0.099, 0.169, 0.126,
      0.215, 0.174, 0.118, 0.256, 0.116, 0.085, 0.069, 0.147, 0.202, 0.095,
    ][i];
  if (id === "grill") b(W, 0, 0.059, 0, 0.753, 0.022, 0.024);
  if (id === "wrap")
    for (let k of [-1, 1]) g(G, k * 0.16, 0.048, 0, 0.141, 0.042, 0.103);
  if (is("chili soup porridge springegg curry"))
    b(W, w, 0.132, 0, 0.023, 0.277, 0.034, 0, 0, -0.77);
  if (id === "fritter") b(W, 0, 0.056, 0, 0.162, 0.03, 0.511);
  if (id === "pudding") o(R, 0, 0.227, 0, 0.054);
  if (id === "tart")
    for (let j = 0; j < 5; j++)
      g(
        G,
        Math.sin(j * 1.257) * 0.164,
        0.078,
        Math.cos(j * 1.257) * 0.164,
        0.057,
        0.051,
        0.122,
        0,
        j * 1.257,
      );
  if (id === "biscuit")
    for (let j = 0; j < 5; j++)
      o(
        Y,
        Math.sin(j * 1.257) * 0.069,
        0.052,
        Math.cos(j * 1.257) * 0.069,
        0.036,
        0.021,
        0.038,
      );
  if (is("warmmilk juice tea lemonade smoothie jam pickles")) {
    let h = {
      warmmilk: 0.17,
      juice: 0.262,
      tea: 0.101,
      lemonade: 0.274,
      smoothie: 0.31,
      jam: 0.121,
      pickles: 0.194,
    }[id];
    r(C, 0, h * 0.49, 0, w, w * 0.76, h, 9);
    r(
      { tea: P, warmmilk: C, juice: Y, pickles: G, lemonade: 0xe3d834 }[id] ??
        R,
      0,
      h * 0.65,
      0,
      w * 1.02,
      w * 0.94,
      h * 0.72,
      9,
    );
    if (is("tea warmmilk")) o(W, w, h * 0.52, 0, 0.052, 0.049, 0.022);
    else if (is("jam pickles")) r(B, 0, h, 0, w * 1.1, w * 1.1, 0.03);
    else {
      b(G, 0.04, h, 0, 0.013, 0.236, 0.013, 0, 0, -0.32);
      o(Y, -w, h, 0, 0.045, 0.042, 0.013);
    }
    return;
  }
  if (is("steamed grill roast nipa wrap skewer")) {
    if (id === "skewer") {
      b(W, 0, 0.036, 0, 0.502, 0.014, 0.014);
      for (let j = -2; j <= 2; j++)
        b(
          [G, Y, R, G, W][j + 2],
          j * 0.071,
          0.039,
          0,
          0.066,
          0.082,
          0.081,
          0.4 * j,
        );
      return;
    }
    if (is("wrap nipa")) {
      for (let j = -1; j <= 1; j++)
        b(
          j ? G : 0x84bc55,
          0,
          0.055,
          j * 0.072,
          w * 2,
          id === "wrap" ? 0.104 : 0.045,
          0.07,
          0,
          j * 0.12,
        );
      b(Y, 0, 0.068, 0, 0.025, 0.126, 0.256);
      return;
    }
    o(
      id === "roast" ? P : id === "grill" ? W : M,
      0,
      0.067,
      0,
      w,
      0.075,
      0.094,
    );
    if (id !== "roast") {
      g(W, w, 0.064, 0, 0.084, 0.026, 0.116);
      o(D, -w * 0.68, 0.112, 0.026, 0.013);
    }
    for (let j = -1; j <= 1; j++)
      b(C, j * 0.053, 0.135, 0, 0.014, 0.012, 0.084, 0, 0.44);
    return;
  }
  if (id === "icecream") {
    r(Y, 0, 0.102, 0, 0.086, 0.012, 0.204);
    o(C, 0, 0.24, 0, 0.101);
    o(R, 0.02, 0.334, 0, 0.029);
    return;
  }
  if (is("cake toast gratin")) {
    b(W, 0, w * 0.43, 0, 2 * w, w * 0.84, 1.64 * w);
    b(id === "cake" ? C : Y, 0, w * 0.91, 0, 2 * w, w * 0.22, w * 1.65);
    for (let j = -1; j <= 1; j++)
      o(id === "cake" ? R : G, w * 0.49 * j, w, 0, 0.036);
    return;
  }
  let h = is("hotpot noodles soup curry porridge chili stew")
    ? w * 0.79
    : is("muffin pudding springegg")
      ? w * 1.12
      : 0.028;
  r(
    id === "hotpot" ? D : is("tart pie muffin") ? W : B,
    0,
    h / 2,
    0,
    w,
    w * 0.68,
    h,
    10,
  );
  if (is("hotpot stew"))
    for (let k of [-1, 1]) b(W, w * k, h * 0.82, 0, 0.154, 0.042, 0.077);
  if (is("pancake pie tart pudding biscuit")) {
    for (let j = 0; j < (id === "pancake" ? 4 : 2); j++)
      r(
        j % 2 ? Y : W,
        0,
        h + 0.022 + j * 0.026,
        0,
        w * 0.89,
        w * 0.89,
        0.032,
        10,
      );
    o(
      id === "pudding" ? W : C,
      0,
      h + (id === "pancake" ? 0.116 : 0.076),
      0,
      w * 0.35,
      0.025,
      w * 0.34,
    );
    return;
  }
  if (is("springegg muffin rice omelet")) {
    o(
      id === "omelet" ? Y : id === "muffin" ? W : C,
      0,
      h,
      0,
      w * 0.98,
      id === "omelet" ? 0.038 : w * 0.82,
      w * 0.96,
    );
    o(
      id === "muffin" ? R : Y,
      0,
      h + (id === "omelet" ? 0.034 : w * 0.74),
      0,
      w * 0.4,
      0.02,
      w * 0.4,
    );
    return;
  }
  const c = is("soup porridge dumpling buns")
    ? C
    : is("salad stirfry")
      ? G
      : is("chili stew pasta")
        ? R
        : Y;
  r(c, 0, h, 0, w * 0.92, w * 0.92, 0.022, 9);
  for (let j = 0; j < 7; j++) {
    let x = w * 0.6 * Math.sin(j * 2.4),
      z = w * 0.6 * Math.cos(j * 2.4);
    if (is("chips noodles pasta stirfry"))
      b(j % 3 ? c : G, x, h + 0.038, z, 0.026, 0.029, w * 1.39, j * 0.07, j);
    else
      o(
        j % 3 || is("dumpling buns") ? c : G,
        x,
        h + 0.033,
        z,
        w * 0.356,
        w * (id === "buns" ? 0.61 : 0.25),
        w * 0.321,
      );
  }
  if (is("pasta noodles salad"))
    for (let k of [-1, 1])
      b(W, 0.105 + k * 0.017, h + 0.102, 0, 0.011, 0.301, 0.011, 0, 0, -0.56);
}
function fixture(id, b, r, o, g, a) {
  const is = (s) => s.split(" ").includes(id),
    K = [-1, 1];
  if (is("bed doublebed table bench chair counter trough")) {
    let [w, h, d] = {
      bed: [1.05, 0.49, 2],
      doublebed: [1.85, 0.53, 2.05],
      table: [1.44, 0.82, 0.86],
      bench: [1.84, 0.45, 0.43],
      chair: [0.53, 0.48, 0.54],
      counter: [2.36, 1.06, 0.72],
      trough: [1.62, 0.33, 0.69],
    }[id];
    b(W, 0, h, 0, w, 0.12, d);
    for (let k of K)
      for (let j of K)
        b(D, k * (w / 2 - 0.061), h / 2, j * (d / 2 - 0.06), 0.102, h, 0.103);
    if (is("bed doublebed")) {
      b(B, 0, h + 0.141, 0.21, w, 0.19, 1.55);
      b(C, 0, h + 0.16, -0.713, w * 0.89, 0.21, 0.452);
      b(W, 0, 0.59, -0.98, w, 1.18, 0.105);
      a.sleep = [0, h + 0.24, 0];
    }
    if (is("bench chair")) {
      b(W, 0, 0.717, -d / 2, w, 0.583, 0.08);
      a.seat = [0, h + 0.062, 0];
    }
    if (id === "counter") b(B, 0, 0.52, 0, w - 0.14, 1, d - 0.1);
    if (id === "trough")
      for (let k of K) b(W, 0, h + 0.113, k * 0.32, w, 0.292, 0.074);
    return;
  }
  if (
    is(
      "cupboard bookshelf chest fridge stove radio phone incubator churn press spinner fireplace",
    )
  ) {
    let [w, h, d, c] = {
      cupboard: [1.4, 1.85, 0.61, W],
      bookshelf: [1.94, 2.1, 0.362, W],
      chest: [0.933, 0.56, 0.546, W],
      fridge: [0.734, 1.77, 0.78, C],
      stove: [0.879, 0.872, 0.73, M],
      radio: [0.362, 0.23, 0.172, R],
      phone: [0.237, 0.137, 0.17, B],
      incubator: [0.661, 0.68, 0.531, Y],
      churn: [0.518, 0.96, 0.482, W],
      press: [0.78, 1.16, 0.65, D],
      spinner: [0.949, 0.746, 0.444, P],
      fireplace: [1.66, 1.365, 0.757, R],
    }[id];
    b(c, 0, h / 2, 0, w, h, d);
    b(D, 0, h * 0.476, d / 2, w * 0.817, h * 0.69, 0.04);
    if (id === "bookshelf") {
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 7; i++)
          b(
            [Y, B, C, R][(i + j) % 4],
            (i - 3) * 0.22,
            0.54 + j * 0.47,
            d * 0.65,
            0.19,
            0.37 - 0.041 * (i % 3),
            0.139,
          );
    } else if (id === "fireplace") {
      for (let k = -2; k <= 2; k++)
        g(k % 2 ? Y : R, k * 0.18, 0.48, 0.422, 0.178, 0.363, 0.101);
      b(W, 0, h, 0, 1.89, 0.102, 0.86);
    } else if (is("fridge cupboard chest")) {
      b(c, 0, h * 0.472, d * 0.52, w * 0.776, h * 0.661, 0.056);
      b(Y, -w * 0.22, h * 0.63, d * 0.6, 0.063, h * 0.247, 0.063);
    } else {
      for (let k of K)
        r(
          M,
          w * 0.212 * k,
          h * 0.52,
          d * 0.54,
          w * 0.14,
          w * 0.14,
          0.058,
          8,
          1.57,
        );
      if (id === "radio") r(D, 0, 0.395, 0, 0.005, 0.005, 0.45, 5, 0, 0, -0.67);
      if (id === "phone") b(D, 0, h, 0, 0.293, 0.066, 0.081);
      if (is("churn press spinner")) r(Y, 0, h + 0.162, 0, 0.067, 0.067, 0.35);
      if (id === "incubator") o(C, 0, h, 0, 0.294, 0.259, 0.247);
      if (id === "stove")
        for (let k of K) r(D, k * 0.216, h, 0, 0.164, 0.174, 0.049, 9);
    }
    return;
  }
  switch (id) {
    case "fence":
    case "ladder":
      for (let k of K)
        b(
          W,
          k * (id === "fence" ? 0.438 : 0.31),
          id === "fence" ? 0.47 : 1.5,
          0,
          0.11,
          id === "fence" ? 0.94 : 3,
          0.12,
        );
      for (let j = 0; j < (id === "fence" ? 2 : 9); j++)
        b(
          Y,
          0,
          0.266 + j * 0.316,
          0.062,
          id === "fence" ? 1 : 0.61,
          0.115,
          0.07,
        );
      break;
    case "stump":
      r(W, 0, 0.26, 0, 0.379, 0.52, 0.52, 9);
      r(Y, 0, 0.52, 0, 0.33, 0.33, 0.026, 9);
      for (let k of K) g(W, k * 0.412, 0.136, 0, 0.25, 0.209, 0.21);
      break;
    case "branch":
      r(W, 0, 0.037, 0, 0.039, 0.051, 0.91, 6, 0, 0, 1.57);
      r(W, 0.106, 0.041, 0.138, 0.019, 0.034, 0.42, 6, 1.57, 0, -0.681);
      break;
    case "stone":
      o(M, 0, 0.137, 0, 0.24, 0.165, 0.207);
      break;
    case "boulder":
      o(M, 0, 0.578, 0, 0.968, 0.76, 0.795);
      o(D, 0.68, 0.271, 0, 0.457, 0.399, 0.412);
      break;
    case "weed":
      for (let j = 0; j < 9; j++)
        g(G, 0, 0.141, 0, 0.068, 0.251, 0.042, 0.67, j);
      break;
    case "boat":
      for (let j = -3; j <= 3; j++) {
        let w = 1.35 - j * j * 0.113;
        b(W, 0, 0.113 + j * j * 0.022, j * 0.55, w, 0.182, 0.556);
        for (let k of K)
          b(
            B,
            w * 0.47 * k,
            0.281 + j * j * 0.022,
            j * 0.55,
            0.068,
            0.258,
            0.556,
          );
      }
      a.seat = [0, 0.26, 0];
      break;
    case "lamp":
    case "sign":
    case "mailbox":
    case "flag":
    case "banner": {
      let h = {
        lamp: 2.46,
        sign: 1.04,
        mailbox: 0.89,
        flag: 3.15,
        banner: 2.07,
      }[id];
      r(W, 0, h / 2, 0, 0.046, 0.063, h);
      if (id === "lamp") {
        o(Y, 0, h, 0, 0.223, 0.288, 0.223);
        r(D, 0, h + 0.27, 0, 0.052, 0.304, 0.18, 8);
      }
      if (id === "sign") {
        b(W, 0, h, 0, 1.083, 0.587, 0.107);
        g(Y, 0.302, h, 0.073, 0.169, 0.124, 0.038);
        b(Y, 0, h, 0.078, 0.573, 0.071, 0.051);
      }
      if (id === "mailbox") {
        b(R, 0, h, 0, 0.45, 0.338, 0.546);
        b(D, 0, h, 0.274, 0.362, 0.046, 0.021);
        b(Y, 0.25, h + 0.18, 0, 0.082, 0.309, 0.076);
      }
      if (id === "flag") b(R, 0.61, h - 0.323, 0, 1.22, 0.686, 0.061);
      if (id === "banner") {
        b(P, 0, h - 0.64, 0, 0.71, 1.423, 0.123);
        g(Y, 0, h - 0.64, 0.083, 0.242, 0.351, 0.048);
      }
      break;
    }
    case "calendar":
      b(C, 0, 0.235, 0, 0.371, 0.47, 0.037);
      b(R, 0, 0.434, 0, 0.39, 0.097, 0.051);
      for (let i = 0; i < 15; i++)
        b(
          B,
          ((i % 5) - 2) * 0.067,
          0.085 + Math.floor(i / 5) * 0.11,
          0.02,
          0.047,
          0.057,
          0.015,
        );
      break;
    case "pit":
      r(D, 0, 0.02, 0, 0.843, 0.818, 0.041, 11);
      for (let j = 0; j < 9; j++)
        o(
          M,
          0.81 * Math.sin(j * 0.698),
          0.061,
          0.81 * Math.cos(j * 0.698),
          0.157,
          0.129,
          0.184,
        );
      break;
    case "lantern":
      o(R, 0, 0.267, 0, 0.197, 0.282, 0.19);
      for (let h of [0.03, 0.489]) r(Y, 0, h, 0, 0.12, 0.12, 0.052);
      break;
    case "drum":
      r(R, 0, 0.328, 0, 0.438, 0.407, 0.656, 11);
      r(C, 0, 0.655, 0, 0.45, 0.45, 0.054, 11);
      break;
    case "trophy":
      r(D, 0, 0.05, 0, 0.164, 0.176, 0.1);
      r(Y, 0, 0.24, 0, 0.066, 0.092, 0.28);
      r(Y, 0, 0.445, 0, 0.193, 0.055, 0.226, 10);
      for (let k of K) o(Y, k * 0.17, 0.44, 0, 0.072, 0.089, 0.034);
      break;
    case "buoy":
      o(R, 0, 0.217, 0, 0.26, 0.244, 0.26);
      r(C, 0, 0.218, 0, 0.257, 0.257, 0.095, 10);
      r(W, 0, 0.58, 0, 0.017, 0.017, 0.438);
      break;
    default:
      throw Error(id);
  }
}
