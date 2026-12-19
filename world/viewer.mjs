import * as T from "three";
import { zones, interiors, festivals, valley } from "./map.mjs";
import { buildZone, overlay } from "./build.mjs";
import { clear } from "./layout.mjs";
import { mine, list } from "./mines.mjs";
const [pick, season] = document.querySelectorAll("select"),
  c = document.querySelector("canvas"),
  nav = document.querySelector("nav");
if (document.querySelector("[name=overview]")) {
  document.querySelector("header").innerHTML =
    '<a href="index.html">ดูพื้นที่</a> ทรงคนอง Valley • เส้นทางชุมชน';
  c.width = 1200;
  c.height = 740;
  const ctx = c.getContext("2d"),
    xy = (q) => [600 + q.center[0] * 360, 455 + q.center[1] * 172];
  ctx.lineWidth = 12;
  ctx.strokeStyle = "#dfae5c";
  for (let q of valley)
    for (let e of q.exits) {
      ctx.beginPath();
      ctx.moveTo(...xy(q));
      ctx.lineTo(...xy(valley.find((o) => o.id === e.to)));
      ctx.stroke();
    }
  ctx.strokeStyle = "#359fae";
  ctx.lineWidth = 32;
  ctx.beginPath();
  ctx.moveTo(722, 0);
  ctx.bezierCurveTo(933, 155, 519, 410, 832, 740);
  ctx.stroke();
  valley.forEach((q, i) => {
    let [x, y] = xy(q);
    ctx.fillStyle = "#145951";
    ctx.beginPath();
    ctx.roundRect(x - 112, y - 32, 224, 64, 21);
    ctx.fill();
    ctx.font = "bold 25px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffefbf";
    ctx.fillText(q.nameTh, x, y + 9);
    let a = document.createElement("a");
    a.href = "index.html#" + q.id;
    a.textContent = q.nameTh;
    nav.append(a);
  });
} else {
  const all = [
    ...zones,
    ...interiors.flatMap((z) => [z, ...z.upgrades]),
    ...festivals.map((f) => ({
      ...overlay(
        zones.find((z) => z.id === f.zone),
        f,
      ),
      nameTh: f.nameTh,
    })),
    ...list().flatMap((id) =>
      Array.from({ length: 30 }, (_, i) => mine(id, { floor: i + 1 })),
    ),
  ];
  all.forEach((z, i) =>
    pick.add(new Option(z.nameTh + " " + (z.floor ?? z.level ?? ""), i)),
  );
  pick.value = Math.max(
    0,
    zones.findIndex((z) => z.id === location.hash.slice(1)),
  );
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 300),
    gl = new T.WebGLRenderer({
      canvas: c,
      antialias: true,
      preserveDrawingBuffer: true,
    });
  gl.setClearColor(0xf9f4e4);
  const sun = new T.DirectionalLight(0xfff1cd, 2.2);
  sun.position.set(-8, 14, 6);
  scene.add(sun, new T.HemisphereLight(0xfff9e6, 0xbda780, 2));
  const dot = new T.Mesh(
    new T.SphereGeometry(0.406),
    new T.MeshBasicMaterial({ color: 0xfa315f, depthTest: false }),
  );
  dot.renderOrder = 9;
  scene.add(dot);
  const fields = ["colliders", "exits", "npcSpots", "waypoints", "tillable"],
    checks = fields.map((f, i) => {
      let label = document.createElement("label");
      label.innerHTML =
        "<input type=checkbox> " +
        ["กันชน", "ทางออก", "จุดยืน", "เส้นทาง", "แปลงไถ"][i];
      nav.append(label);
      label.firstChild.onchange = load;
      return label.firstChild;
    });
  const marks = new T.Group();
  scene.add(marks);
  let z,
    g,
    walk = false;
  function render() {
    const ratio = c.clientWidth / c.clientHeight,
      h = walk ? 10 : Math.max(z.size[1], z.size[0] / ratio) * 0.54,
      x = walk ? dot.position.x : 0,
      y = walk ? dot.position.z : 0;
    Object.assign(cam, {
      left: -h * ratio,
      right: h * ratio,
      top: h,
      bottom: -h,
    });
    cam.position.set(x, 120, y + 0.001);
    cam.lookAt(x, 0, y);
    cam.updateProjectionMatrix();
    gl.render(scene, cam);
  }
  function load() {
    g?.dispose();
    z = all[pick.value];
    g = buildZone(z, { season: season.value });
    scene.add(g);
    dot.position.fromArray(z.spawnPoints.entry);
    dot.position.y = 1;
    for (let m of marks.children) {
      m.geometry.dispose();
      m.material.dispose();
    }
    marks.clear();
    fields.forEach((key, i) => {
      if (!checks[i].checked) return;
      for (let o of z[key]) {
        let [x, y, w, d] =
          o.rect ??
          o.area ??
          (o.origin
            ? [0, 0, o.columns, o.rows]
            : [
                o.pos[0],
                o.pos[2],
                i === 3 ? 0.46 : 0.89,
                i === 3 ? 0.46 : 0.89,
              ]);
        let m = new T.Mesh(
          new T.BoxGeometry(w, 0.02, d),
          new T.MeshBasicMaterial({
            color: [0xff3344, 0x255fee, 0xfced32, 0xffffff, 0x30df81][i],
            depthTest: false,
            transparent: true,
            opacity: 0.72,
          }),
        );
        m.position.set(x, 1, y);
        marks.add(m);
      }
    });
    gl.setSize(c.clientWidth, c.clientHeight, false);
    render();
  }
  pick.onchange = season.onchange = window.onresize = load;
  document.querySelector("button").onclick = () => {
    walk = !walk;
    render();
  };
  function move(dx, dy) {
    let p = dot.position.clone();
    p.x += dx;
    p.z += dy;
    if (clear(z, p.toArray())) dot.position.copy(p);
    render();
  }
  window.onkeydown = (e) => {
    let i = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].indexOf(e.key);
    if (i >= 0) {
      e.preventDefault();
      move(
        ...[
          [0, -0.33],
          [0.33, 0],
          [0, 0.33],
          [-0.33, 0],
        ][i],
      );
    }
  };
  c.onpointermove = (e) => {
    if (e.buttons) {
      let x = e.offsetX - c.clientWidth / 2,
        y = e.offsetY - c.clientHeight / 2,
        d = Math.hypot(x, y) || 1;
      move((0.23 * x) / d, (0.23 * y) / d);
    }
  };
  load();
}
