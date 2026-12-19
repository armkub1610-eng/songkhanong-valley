// @ts-nocheck
/* eslint-disable */
// ฉากหลังของเกมต้นฉบับ: ฝั่งคลองตรงข้าม (บ้านเรือนริมน้ำ เรือพาย) และมุมห้องสมุดริมสวน
// ย้ายแบบกลไกจาก readable/game.mjs บรรทัด 26095–26244, 25411–25463 ด้วย scripts/port-legacy.mjs — ตัวเลขทุกตัวคงตามต้นฉบับ
// ชื่อตัวแปรภายในยังสั้นตามต้นฉบับ แก้เฉพาะเมื่อจำเป็น ชิ้นนี้เป็นตัวแทนชั่วคราวจนกว่า models/ จะเข้าสไตล์เดียวกัน
import * as THREE from 'three'
import { part, contactShadow, bakeGroup, mergeGeometries, leafGeometry, leafMaterial, withFarLod, WOOD_LIGHT, WOOD_DARK, LEAF_GREEN } from './kit'

/** ฝั่งคลองตรงข้าม — คืนเรือพาย (boat) และละอองน้ำ (splashes) ให้ผู้เรียกซ่อน/ใช้ภายหลัง */
/** ทางเลียบคลอง ศาลาบัว และเหมืองอยู่นอกสวน เห็นเป็นฉากหลังไกล จึงสร้างด้วยรูปทรงระดับ "ฉากไกล" (kit.withFarLod) */
export function buildRiverBackdrop(scene) {
  return withFarLod(() => buildRiverBackdropDetailed(scene))
}

function buildRiverBackdropDetailed(scene) {
const stopZ = (g) => 32 - 16 * g; // ต้นฉบับบรรทัด 26058
  const g = new THREE.Group(),
    A = new THREE.Group(),
    I = new THREE.Group(),
    C = new THREE.Group();
  (scene.add(g), g.add(I), I.add(C));
  const B = part.bind(null, A),
    Q = 9785128,
    E = 16767889;
  for (let o of [1]) {
    (B(8409142, o * 14, -0.45, 0, 13, 1, 100),
      B(8767548, o * 14, 0.11, 0, 13, 0.23, 100));
    for (let a = 0; a < 56; a++) {
      let S = a * 1.65 - 46,
        s = o * (9.6 + Math.sin(a * 2) * 1.2);
      if (
        (B(a % 2 ? 5089588 : 6797107, s, 0.8, S, 3, 1.8, 2.45, 1), a % 3 === 0)
      ) {
        const U = 4.6 + Math.sin(a) * 1.2;
        B(Q, s, U / 2, S, 0.37, U, 0.4, 2);
        for (let c = 0; c < 8; c++)
          B(
            c % 2 ? 3776054 : 7848746,
            s + 1.1 * Math.cos(0.785 * c),
            U,
            S + 1.1 * Math.sin(0.785 * c),
            0.84,
            0.26,
            3,
            1,
          ).rotation.set(0.3, Math.PI / 2 - c * 0.785, 0, "YXZ");
      }
      a % 2 === 0 && B(8307521, o * 7.1, -0.16, S, 0.72, 0.09, 0.67, 1);
    }
  }
  for (let o = 0; o < 5; o++) {
    const a = stopZ(o),
      S = [15295781, 14498119, 2987652, 15242523, 2719164][o];
    for (let s = 0; s < 9; s++)
      B(
        s % 2 ? Q : 12748364,
        -6.94,
        0.12,
        a - 1.56 + s * 0.39,
        4.7,
        0.26,
        0.37,
      );
    for (let s of [-1, 1])
      (B(Q, -4.7, 0.34, a + s * 1.61, 0.24, 1.77, 0.24),
        B(E, -4.7, 1.2, a + s * 1.61, 0.29, 0.19, 0.29));
    (B(S, -5.1, 1.68, a - 1.53, 1.08, 0.63, 0.12),
      B(Q, -5.6, 1, a - 1.53, 0.094, 2.5, 0.1));
  }
  for (let o = 0; o < 146; o++) {
    const a = o * 0.61 - 44,
      S = (o % 2 ? -1 : 1) * (7.11 + 0.32 * Math.cos(o * 1.3));
    if (!(S < 0 && Math.abs(a - Math.round(a / 16) * 16) < 2.3)) {
      for (let s = -2; s < 3; s++)
        B(
          s % 2 ? 7977771 : 11130427,
          S,
          0.24,
          a + s * 0.057,
          0.092,
          0.94 + Math.sin(o) * 0.27,
          0.093,
          2,
        ).rotation.z = s * 0.325;
      if (o % 3 === 0) {
        const s = S * 0.905;
        B(5548115, s, -0.177, a, 0.77, 0.1, 0.69, 1);
        for (let U = 0; U < 6; U++)
          B(
            o % 2 ? 16754117 : 16776163,
            s + 0.104 * Math.sin(U),
            -0.071,
            a + 0.104 * Math.cos(U),
            0.18,
            0.224,
            0.178,
            1,
          );
        B(16761399, s, 0.035, a, 0.14, 0.13, 0.16, 1);
      }
    }
  }
  for (let o = 0; o < 16; o++) {
    let a = 5 * o - 40;
    B(Q, 13, 1.44, a, 4, 3.7, 4.3);
    for (let S of [-1, 1])
      ((B(
        o % 2 ? 11162162 : 4359302,
        13,
        3.92,
        a + S * 1.25,
        5.25,
        0.24,
        2.95,
      ).rotation.x = 0.48 * S),
        B(4630674, 10.96, 2.14, a + S, 0.15, 1.25, 1.19));
  }
  for (let o = 0; o < 22; o++)
    B(7378349, o * 2 - 22, 1, -52, 2.3, 4 + 7 * Math.abs(Math.cos(o)), 3);
  const i = mergeGeometries(
      A.children.map((o) => {
        const a = o;
        a.updateMatrix();
        const S = a.geometry.clone().applyMatrix4(a.matrix),
          s = [];
        for (let U = 0; U < S.attributes.position.count; U++)
          s.push(...a.material.color.toArray());
        return (S.setAttribute("color", new THREE.Float32BufferAttribute(s, 3)), S);
      }),
    ),
    D = new THREE.Mesh(i, new THREE.MeshLambertMaterial({ vertexColors: !0 }));
  (D.position.set(10, 0, -38), scene.add(D));
  for (let o = -7; o <= 7; o++) {
    let a = 0.68 - 0.011 * o * o;
    part(I, Q, 0, 0, o * 0.295, a * 2, 0.13, 0.32);
    for (let S of [-1, 1])
      ((part(
        I,
        8929311,
        a * S,
        0.2 + o * o * 0.002,
        o * 0.295,
        0.105,
        0.54,
        0.34,
      ).rotation.y = -S * o * 0.076),
        (part(
          I,
          14782016,
          a * S,
          0.47 + o * o * 0.002,
          o * 0.295,
          0.135,
          0.06,
          0.35,
        ).rotation.y = -S * o * 0.076));
  }
  for (let o of [-1.36, 0.33, 1.42])
    part(I, 14390604, 0, 0.39, o, 1.12, 0.12, 0.32);
  (part(C, Q, 0, 0, 0, 0.077, 2.2, 0.077, 2),
    part(C, E, 0, -1, 0, 0.28, 0.68, 0.08, 1),
    C.position.set(0.67, 1, 0.2),
    (C.rotation.z = 0.52));
  const t = Array.from({ length: 16 }, (o, a) =>
    part(g, 13039853, 0, 0, 0, 0.064, 0.02, 0.33, 1),
  );
return { boat: g, splashes: t }
}

/** มุมห้องสมุดริมสวน — คืน { reader, room, piles } */
export function buildLibraryCorner(scene, buildBase, buildVillager) {
  const g = new THREE.Group(),
    A = part.bind(null, g);
  scene.add(g);
  for (let Q of [-9.45, -6.61]) A(8671531, Q, 1.4, -10.7, 0.13, 3, 0.14);
  for (let Q of [-1, 1])
    A(4224629, -8, 3, -10.7 + Q * 0.82, 3.62, 0.19, 1.82).rotation.x = 0.4 * Q;
  for (let Q of [0.25, 0.87, 1.49, 2.11])
    A(8472357, -8, Q, -11.24, 3, 0.11, 0.53);
  for (let Q = 0; Q < 39; Q++)
    A(
      [12988738, 16763465, 2322321, 3904624][Q % 4],
      -9.24 + (Q % 13) * 0.2,
      0.55 + Math.floor(Q / 13) * 0.62,
      -11.24,
      0.17,
      0.43 + 0.12 * Math.sin(Q),
      0.36,
    );
  bakeGroup(g);
  const I = buildBase(2);
  (I.g.position.set(-8, 0, -9.4),
    part(I.g, 4482454, 0, 0.78, 0, 0.72, 0.72, 0.58, 2));
  for (let Q of [-1, 1]) {
    const E = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.016, 7, 18), new THREE.MeshBasicMaterial({ color: 3221050 }));
    (E.position.set(Q * 0.152, 0.236, 0.425), I.head.add(E));
  }
  const C = new THREE.Group();
  (scene.add(C),
    part(C, 9984312, 6, 1.64, -11, 3.2, 3.24, 3.8),
    part(C, 13850154, 6, 3.42, -11, 3.8, 0.32, 4.4),
    part(C, 16768118, 6, 2, -9.05, 1.7, 1, 0.12));
  const B = [
    [-2, 5.8],
    [-3.55, 5.8],
    [-5.1, 5.8],
  ].map(([Q, E], i) => {
    const D = new THREE.Group();
    (scene.add(D), D.position.set(Q, 0.12, E));
    for (let t = 0; t < 6; t++)
      part(
        D,
        [9933194, 9918515, 6857006][i],
        0.29 * Math.sin(t),
        0.13,
        0.29 * Math.cos(t),
        0.38,
        i === 2 ? 0.81 : 0.44,
        0.43,
        i === 0 ? 1 : 2,
      );
    return D;
  });
  return { reader: I, room: C, piles: B };
return { reader: I, room: C, piles: B }
}
