import * as T from "three";
export function show(modules) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(440, 360);
  const camera = new T.OrthographicCamera(-1.36, 1.36, 1.11, -1.11, 0.01, 200);
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(0xffefd1, 2.25);
  sun.position.set(-4, 7, 4);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffe2ba, 1.85));
  const menu = document.querySelector("#category"),
    main = document.querySelector("main");
  const labels = {
    harvest: "ผลผลิตในมือ",
    flowers: "แปลงดอกไม้และพืช",
    animals: "สัตว์และภูตบัว",
    buildings: "อาคารริมน้ำ",
    props: "เครื่องมือและของใช้",
    nature: "ธรรมชาติ",
    characters: "ผู้คน",
  };
  for (const id of Object.keys(modules)) menu.add(new Option(labels[id], id));
  const initial = location.hash.slice(1);
  if (Object.hasOwn(modules, initial)) menu.value = initial;
  let cards = [];
  function render() {
    cards.forEach((c) => c.dispose());
    cards = [];
    main.replaceChildren();
    const mod = modules[menu.value];
    for (const id of mod.list()) {
      const el = document.createElement("article");
      main.append(el);
      el.innerHTML =
        '<canvas tabindex="0" width="440" height="360"></canvas><b>' +
        mod.names[id] +
        "</b><em>" +
        id +
        "</em>";
      const canvas = el.firstChild,
        ctx = canvas.getContext("2d");
      canvas.setAttribute("aria-label", mod.names[id]);
      let angle = 0.38,
        model,
        clip = "",
        last;
      const opts = {};
      function draw(t = 0) {
        if (mod.animate) mod.animate(model, clip || "idle", t);
        const { width: w, height: h, depth: d } = model.userData.size;
        const span = Math.max(w, d, h + 0.28 * d, Math.hypot(w, d) * 0.73);
        camera.zoom = 1.68 / span;
        camera.updateProjectionMatrix();
        camera.position.set(0, h / 2 + span * 1.6, span * 5);
        camera.lookAt(0, h / 2, 0);
        model.rotation.y = angle;
        scene.add(model);
        renderer.render(scene, camera);
        scene.remove(model);
        ctx.clearRect(0, 0, 440, 360);
        ctx.drawImage(renderer.domElement, 0, 0);
      }
      function update() {
        if (model) mod.dispose(model);
        model = mod.make(id, opts);
        draw();
      }
      for (const [key, values] of Object.entries({
        ...mod.options(id),
        ...(mod.clips ? { clip: ["", ...mod.clips] } : {}),
      })) {
        const sel = document.createElement("select");
        sel.setAttribute("aria-label", key);
        values.forEach((v) => sel.add(new Option(v || "หยุด", v)));
        sel.onchange = () => {
          const value = values[sel.selectedIndex];
          if (key === "clip") {
            clip = value;
            draw();
          } else {
            opts[key] = value;
            update();
          }
        };
        el.append(sel);
      }
      for (const [key, color] of Object.entries(mod.palette?.(id) ?? {})) {
        const label = document.createElement("label"),
          input = document.createElement("input");
        input.type = "color";
        input.value = "#" + color.toString(16).padStart(6, "0");
        input.oninput = () => {
          opts[key] = input.value;
          update();
        };
        label.append(key, input);
        el.append(label);
      }
      canvas.onpointerdown = (e) => {
        last = e.clientX;
        canvas.setPointerCapture(e.pointerId);
      };
      canvas.onpointermove = (e) => {
        if (canvas.hasPointerCapture(e.pointerId)) {
          angle += (e.clientX - last) * 0.025;
          last = e.clientX;
          draw();
        }
      };
      canvas.onkeydown = (e) => {
        if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
          angle += e.key === "ArrowRight" ? 0.3 : -0.3;
          draw();
        }
      };
      cards.push({
        reset() {
          angle = 0.38;
          draw();
        },
        tick(t) {
          if (clip) draw(t);
        },
        dispose() {
          mod.dispose(model);
        },
      });
      update();
    }
  }
  menu.onchange = () => {
    location.hash = menu.value;
    render();
  };
  document.querySelector("button").onclick = () =>
    cards.forEach((c) => c.reset());
  render();
  renderer.setAnimationLoop((t) => cards.forEach((c) => c.tick(t / 1000)));
}
