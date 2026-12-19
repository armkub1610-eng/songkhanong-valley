import * as T from "three";
import { crop, names } from "./crops.mjs";
const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
renderer.setSize(460, 400);
const camera = new T.OrthographicCamera(-1.42, 1.42, 1.24, -1.24, 0.1, 30);
camera.position.set(0, 3, 9);
camera.lookAt(0, 0, 0);
const scene = new T.Scene(),
  sun = new T.DirectionalLight(0xfff4da, 2.25);
sun.position.set(-4, 7, 4);
scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffc0ae, 1.82));
const reset = [];
Object.entries(names).forEach(([id, name], i) => {
  if (i % 4 === 0)
    document
      .querySelector("main")
      .insertAdjacentHTML(
        "beforeend",
        "<h2>" +
          ["01　ฤดูใบไม้ผลิ", "02　ฤดูร้อน", "03　ฤดูใบไม้ร่วง"][i / 4] +
          "</h2>",
      );
  let item = crop(id),
    box = new T.Box3().setFromObject(item),
    center = box.getCenter(new T.Vector3()),
    size = box.getSize(new T.Vector3());
  item.position.copy(center).negate();
  let pivot = new T.Group();
  pivot.add(item);
  pivot.scale.setScalar(1.78 / Math.max(size.x, size.y, size.z));
  let el = document.createElement("article");
  el.innerHTML =
    '<canvas width="460" height="400" tabindex="0" aria-label="' +
    name +
    '"></canvas><b>' +
    name +
    "</b>";
  document.querySelector("main").append(el);
  let c = el.firstChild,
    ctx = c.getContext("2d");
  function draw() {
    scene.add(pivot);
    renderer.render(scene, camera);
    ctx.clearRect(0, 0, 460, 400);
    ctx.drawImage(renderer.domElement, 0, 0);
    scene.remove(pivot);
  }
  draw();
  reset.push(() => {
    pivot.rotation.y = 0;
    draw();
  });
  let last;
  c.onpointerdown = (e) => {
    last = e.clientX;
    c.setPointerCapture(e.pointerId);
  };
  c.onpointermove = (e) => {
    if (c.hasPointerCapture(e.pointerId)) {
      pivot.rotation.y += (e.clientX - last) * 0.024;
      last = e.clientX;
      draw();
    }
  };
  c.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      pivot.rotation.y += e.key === "ArrowLeft" ? -0.3 : 0.3;
      draw();
    }
  };
});
document.querySelector("button").onclick = () => reset.forEach((f) => f());
