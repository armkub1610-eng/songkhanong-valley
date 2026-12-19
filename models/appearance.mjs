export const people = {
  natee: "นที",
  maprang: "มะปราง",
  saeng: "แสง",
  or: "อ้อ",
  bua: "บัวผัน",
  phanadet: "เดช",
  pen: "เพ็ญ",
  son: "สน",
  kheng: "ลุงเข่ง",
  waree: "วารี",
  ploy: "พลอย",
  phop: "ภพ",
  lamiet: "ป้าละเมียด",
  phrae: "แพร",
  chit: "ชิด",
  chan: "พี่จันทร์",
  nueng: "หนึ่ง",
  dao: "ดาว",
  niam: "ยายเนียม",
  kuea: "เกื้อ",
  kaem: "แก้ม",
  tong: "ช่างโต้ง",
  som: "ส้ม",
  ladda: "ลัดดา",
  sombat: "ผู้ใหญ่สมบัติ",
  jet: "เจตน์",
  busaba: "บุษบา",
  nuan: "นวล",
  waew: "ครูแววดาว",
  piak: "เปี๊ยก",
  mai: "ไหม",
  tham: "หมอธาม",
  ing: "อิง",
  khun: "ขุน",
  pim: "พิม",
  chai: "ชัย",
  phakin: "ภาคิน",
  june: "จูน",
  boon: "บูรณ์",
  it: "อิฐ",
  pan: "ป่าน",
  arunee: "อรุณี",
  rung: "รุ้ง",
  hin: "หิน",
  kan: "กานต์",
  yaibua: "ยายบัว",
  king: "กิ่ง",
  yodfon: "หยดฝน",
  sampao: "เฮียสำเภา",
  khram: "คราม",
  monk: "หลวงตา",
  playera: "ผู้เล่นหนึ่ง",
  playerb: "ผู้เล่นสอง",
  baby: "ทารก",
  crawler: "วัยคลาน",
  toddler: "วัยเดิน",
};
export const partners =
  "maprang natee busaba phakin ploy tham ing it june jet".split(" ");
export const accessories = [
  "none",
  "hat",
  "glasses",
  "flower",
  "cap",
  "headphones",
  "bow",
  "band",
];
export const looks = Object.fromEntries(
  Object.keys(people).map((id, i) => {
    const hair = [0x2c2431, 0x5f372c, 0x473342, 0x943e24, 0x354255, 0x563225][
      i % 6
    ];
    return [
      id,
      {
        hair: ["niam", "yaibua", "kheng", "monk", "waew"].includes(id)
          ? 0xbebbb2
          : hair,
        skin: [0xe99564, 0xbd7044, 0xffcf99, 0x965335, 0xe2a36f][i % 5],
        color: [
          0x087f77, 0xc1404d, 0x3d67a1, 0x9871ac, 0xeaa52a, 0x4f894e, 0xec6d38,
          0x42588b, 0x92235e,
        ][(i * 5) % 9],
        style: i % 7,
        accessory:
          {
            june: "headphones",
            busaba: "flower",
            tham: "glasses",
            natee: "cap",
            tong: "hat",
            ing: "band",
            monk: "none",
          }[id] ?? accessories[Math.floor(i / 7) % 8],
        height: [1.61, 1.72, 1.8, 1.67][i % 4],
      },
    ];
  }),
);
