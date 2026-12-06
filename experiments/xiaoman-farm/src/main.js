import "./style.css";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  createIcons,
  Wheat,
  BookOpen,
  Scan,
  Sprout,
  Sun,
  Wind,
  ShoppingBasket,
  Rotate3d,
  Droplets,
  Scissors,
  Leaf,
  Footprints,
  Fish,
  Mail,
} from "lucide/dist/esm/lucide/src/lucide.js";
import { V, beds, rand, windTime, height, pondDistance } from "./model.js";
import { createFishing } from "./fishing.js";
import { createJournal } from "./journal.js";
import { landscape } from "./land.js";
import { vegetation, crops } from "./plants.js";
import { flock, inPasture } from "./sheep.js";

const $ = (id) => document.getElementById(id);
const actions = [
  { id: "seed", name: "播种", icon: "sprout", hint: "轻点一块空地，种下菜苗" },
  {
    id: "water",
    name: "浇水",
    icon: "droplets",
    hint: "轻点已播种的菜地，浇透泥土",
  },
  {
    id: "harvest",
    name: "收割",
    icon: "scissors",
    hint: "轻点长满青菜的田地，收进菜篮",
  },
  { id: "feed", name: "喂羊", icon: "leaf", hint: "轻点一只羊，喂它一把草料" },
  {
    id: "herd",
    name: "赶羊",
    icon: "footprints",
    hint: "点草坡呼唤羊群，沿草地拖动可引它们前行",
  },
  {
    id: "fish",
    name: "钓鱼",
    icon: "fish",
    hint: "点池塘抛竿，浮漂下沉时再点水面收竿",
  },
];
for (const [i, a] of actions.entries()) {
  const button = document.createElement("button");
  button.className = "tool";
  button.dataset.tool = a.id;
  button.title = a.name + "（" + (i + 1) + "）";
  button.innerHTML =
    '<i data-lucide="' + a.icon + '"></i><span>' + a.name + "</span>";
  $("tools").append(button);
}
createIcons({
  icons: {
    Wheat,
    BookOpen,
    Scan,
    Sprout,
    Sun,
    Wind,
    ShoppingBasket,
    Rotate3d,
    Droplets,
    Scissors,
    Leaf,
    Footprints,
    Fish,
    Mail,
  },
});
const instructions = (msg) => {
  $("status").textContent = msg;
};
let tool = "seed",
  auto = false;
let fishing, journal;
function select(id) {
  if (tool === "fish" && id !== "fish") fishing?.cancel();
  tool = id;
  document
    .querySelectorAll(".tool")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.tool === id)),
    );
  journal?.render();
  instructions(actions.find((a) => a.id === id).hint);
  $("tip").hidden = true;
}
$("tools").onclick = (e) => {
  const btn = e.target.closest("button");
  if (btn) select(btn.dataset.tool);
};
$("guide").onclick = () => {
  journal?.close();
  $("guidePanel").hidden = !$("guidePanel").hidden;
};
document.querySelector(".close").onclick = () =>
  ($("guidePanel").hidden = true);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    $("guidePanel").hidden = true;
    journal?.close();
  }
  if (/^[1-6]$/.test(e.key)) select(actions[+e.key - 1].id);
});
select(tool);

function createFarm() {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 90);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.setClearColor(0x000000, 0);
  $("view").append(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.085;
  controls.minPolarAngle = 0.34;
  controls.maxPolarAngle = 1.16;
  controls.minZoom = 0.65;
  controls.maxZoom = 2.7;
  controls.rotateSpeed = 0.68;
  controls.touches.ONE = T.TOUCH.ROTATE;
  controls.touches.TWO = T.TOUCH.DOLLY_PAN;
  function home() {
    controls.reset();
    controls.target.set(0, 0.48, 0);
    camera.position.set(6.4, 7.95, 10.65);
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    controls.update();
  }
  home();
  controls.saveState();
  $("home").onclick = home;
  scene.add(new T.HemisphereLight(0xf2f5eb, 0xc2b59a, 1.72));
  const sun = new T.DirectionalLight(0xffead0, 2.65);
  sun.position.set(-5, 9, 3.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -6.6,
    right: 6.6,
    top: 6.3,
    bottom: -6.3,
    near: 0.2,
    far: 26,
  });
  sun.shadow.normalBias = 0.014;
  sun.shadow.bias = -0.00017;
  scene.add(sun);
  const sky = new T.DirectionalLight(0xe0e9f0, 0.58);
  sky.position.set(3, 3, -6);
  scene.add(sky);
  const floor = new T.Mesh(
    new T.PlaneGeometry(150, 150),
    new T.ShadowMaterial({ opacity: 0.205, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.799;
  floor.receiveShadow = true;
  scene.add(floor);
  // Broad contact shadow anchors the exposed soil block to the pale backdrop.
  const stencil = document.createElement("canvas");
  stencil.width = stencil.height = 256;
  const ctx = stencil.getContext("2d");
  ctx.filter = "blur(9px)";
  ctx.fillStyle = "rgba(47,52,36,.36)";
  ctx.fillRect(22, 25, 214, 207);
  const contact = new T.Mesh(
    new T.PlaneGeometry(10.25, 8.85),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(stencil),
      transparent: true,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0.19, -0.794, -0.1);
  scene.add(contact);
  const land = landscape(scene);
  vegetation(scene);
  const renderCrops = crops(scene),
    animals = flock(scene);
  const markerMat = new T.MeshBasicMaterial({
    color: 0xffe5a3,
    transparent: true,
    opacity: 0.77,
    depthWrite: false,
  });
  const border = new T.Group();
  scene.add(border);
  border.visible = false;
  for (const s of [-1, 1]) {
    for (const [x, z, w, d] of [
      [s * 0.7, 0, 0.022, 1.54],
      [0, s * 0.77, 1.41, 0.022],
    ]) {
      const m = new T.Mesh(new T.BoxGeometry(w, 0.013, d), markerMat);
      m.position.set(x, 0.179, z);
      border.add(m);
    }
  }
  const halo = new T.Mesh(
    new T.RingGeometry(0.21, 0.234, 48),
    new T.MeshBasicMaterial({
      color: 0xfff0af,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.visible = false;
  scene.add(halo);
  // A small pool of instanced water droplets follows a gravity arc into each bed.
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshStandardMaterial({
      color: 0x9bcacd,
      roughness: 0.19,
      transparent: true,
      opacity: 0.86,
    }),
    160,
  );
  drops.frustumCulled = false;
  drops.count = 0;
  scene.add(drops);
  const motes = [],
    dummy = new T.Object3D();
  function shower(x, z) {
    for (let i = 0; i < 48; i++)
      motes.push({
        x: x - 0.43,
        y: 1.11,
        z: z - 0.12,
        vx: rand(0.22, 1.52),
        vz: rand(-0.97, 1.48),
        vy: rand(0.05, 0.6),
        age: -i * 0.012,
        life: rand(0.53, 0.66),
      });
    if (motes.length > 160) motes.splice(0, motes.length - 160);
  }
  const initialGrowth = [0, 0.76, 0, 1, 0.26, 0];
  let time = 0,
    lastSave = 0,
    autoAt = 0,
    ringTime = -4;
  const storageKey = "xiaoman-farm:v1";
  const states = initialGrowth.map((g, i) => ({
    planted: g > 0,
    kind: "greens",
    growth: g,
    watered: g >= 1 || i === 1,
    bounce: -2,
    plantedAt: -2,
    harvestAge: -1,
    harvestSize: 0,
    waterPulse: 0,
  }));
  let previous;
  try {
    previous = JSON.parse(localStorage.getItem(storageKey));
    const save = previous;
    if (save?.plots?.length === 6) {
      save.plots.forEach((o, i) => {
        if (typeof o.planted === "boolean" && Number.isFinite(o.growth))
          Object.assign(states[i], {
            planted: o.planted,
            kind: o.kind === "radish" ? "radish" : "greens",
            growth: T.MathUtils.clamp(o.growth, 0, 1),
            watered: o.watered === true,
          });
      });
    }
  } catch {
    /* A new farm also works when browser storage is unavailable. */
  }
  journal = createJournal(previous, {
    changed: save,
    radishesGrowing: () => states.some((b) => b.planted && b.kind === "radish"),
    onShip: () => {
      land.shipping.open();
      select("seed");
      instructions("交货完成，收到两包樱桃萝卜种子。点空地就能播种。");
    },
    onMorning: (day) => {
      fishing?.cancel();
      states.forEach((b) => {
        if (b.planted && b.watered) b.growth = 1;
      });
      const light = $("morning");
      light.classList.remove("sunrise");
      void light.offsetWidth;
      light.classList.add("sunrise");
      instructions("春日第 " + day + " 天。屋旁的交货箱收到了新委托。");
    },
  });
  fishing = createFishing(scene, {
    onMessage: instructions,
    onCatch: () => {
      journal.state.fish++;
      journal.render();
      save();
    },
  });
  function save() {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          plots: states.map(({ planted, growth, watered, kind }) => ({
            kind,
            planted,
            growth,
            watered,
          })),
          harvest: journal.state.greens,
          journal: journal.state,
        }),
      );
    } catch {}
  }
  function actBed(i, id, automatic = false) {
    const s = states[i],
      b = beds[i];
    if (id === "seed") {
      if (s.planted)
        return s.growth >= 1 ? "这畦菜已成熟，可以收割" : "这块地已经播过种了";
      Object.assign(s, {
        kind: automatic ? "greens" : journal.useSpecialSeed(),
        planted: true,
        growth: 0.11,
        watered: false,
        bounce: time,
        plantedAt: time,
        harvestAge: -1,
        waterPulse: 0,
      });
      save();
      return s.kind === "radish"
        ? "樱桃萝卜种好了，给新苗浇点水吧"
        : "种好了，给新苗浇点水吧";
    }
    if (!s.planted) return "这是一块空地，可以先播种";
    if (id === "water") {
      if (s.growth >= 1) return "这畦菜已成熟，可以收割";
      const already = s.watered;
      s.watered = true;
      s.waterPulse = 1;
      s.bounce = time - 0.22;
      shower(b.x, b.z);
      save();
      return already
        ? "土壤很湿润，菜叶正在舒展"
        : "水浇好了，菜叶正在慢慢舒展";
    }
    if (s.growth < 1)
      return s.watered
        ? "菜苗还在生长，再让它晒会儿太阳"
        : "小苗需要水，浇水后会继续长大";
    Object.assign(s, {
      planted: false,
      harvestSize: 1,
      harvestAge: 0,
      bounce: -2,
      growth: 0,
      watered: false,
    });
    journal.state[s.kind === "radish" ? "radishes" : "greens"] += 6;
    journal.render();
    save();
    return s.kind === "radish"
      ? "收获 6 颗樱桃萝卜，已放入菜篮"
      : "收获 6 株青菜，已放入菜篮";
  }
  function feed(s) {
    if (s.fedUntil > time) return "这只羊吃饱了，正在散步";
    animals.feed(s, time);
    return "它低下头，吃起了草料";
  }
  $("auto").onclick = () => {
    auto = !auto;
    $("auto").setAttribute("aria-pressed", String(auto));
    autoAt = time + 1.3;
    instructions(
      auto
        ? "自动照料已开启，小助手开始巡视农场"
        : actions.find((a) => a.id === tool).hint,
    );
  };
  // The local caretaker uses the same actions and growth rules as the player.
  function assist() {
    const jobs = [
      ["water", (s) => s.planted && !s.watered && s.growth < 1],
      ["harvest", (s) => s.planted && s.growth >= 1],
      ["seed", (s) => !s.planted],
    ];
    for (const [action, predicate] of jobs) {
      const i = states.findIndex(predicate);
      if (i !== -1) {
        const message = actBed(i, action, true);
        if (tool !== "fish") instructions("自动照料 · " + message);
        return;
      }
    }
    const hungry = animals.sheep.find((s) => s.fedUntil < time);
    if (hungry) {
      const msg = feed(hungry);
      if (tool !== "fish") instructions("自动照料 · " + msg);
    }
  }
  const ray = new T.Raycaster(),
    mouse = new T.Vector2(),
    ground = new T.Plane(V(0, 1, 0), -0.11),
    waterPlane = new T.Plane(V(0, 1, 0), 0.095),
    at = V(0, 0, 0),
    canvas = renderer.domElement;
  const screenPoint = (x, y) => {
    const r = canvas.getBoundingClientRect();
    mouse.set(
      ((x - r.left) / r.width) * 2 - 1,
      1 - ((y - r.top) / r.height) * 2,
    );
    ray.setFromCamera(mouse, camera);
  };
  function pick(x, y) {
    screenPoint(x, y);
    const hotspot = ray.intersectObjects(land.hotspots, false)[0];
    const place = hotspot ? { place: hotspot.object.name } : {};
    const limit = hotspot?.distance ?? Infinity;
    if (tool === "fish") {
      if (!ray.ray.intersectPlane(waterPlane, at)) return place;
      const water = pondDistance(at.x, at.z) < 1;
      if (
        fishing.phase === "idle" &&
        hotspot &&
        (!water || ray.ray.origin.distanceTo(at) > limit)
      )
        return place;
      return { x: at.x, z: at.z, water };
    }
    if (tool === "herd") {
      const surface = ray.intersectObject(land.surface, false)[0];
      return surface && surface.distance < limit
        ? { x: surface.point.x, z: surface.point.z }
        : place;
    }
    if (tool === "feed") {
      const hit = ray.intersectObjects(
        animals.sheep.map((s) => s.root),
        true,
      )[0];
      if (!hit || hit.distance > limit) return place;
      let obj = hit.object;
      while (obj && obj.parent !== scene) obj = obj.parent;
      return { animal: animals.sheep.find((s) => s.root === obj) };
    }
    if (
      !ray.ray.intersectPlane(ground, at) ||
      ray.ray.origin.distanceTo(at) > limit
    )
      return place;
    const b = beds.findIndex(
      (p) => Math.abs(at.x - p.x) < 0.73 && Math.abs(at.z - p.z) < 0.8,
    );
    return b >= 0 ? { b, x: at.x, z: at.z } : place;
  }
  function describe(s) {
    if (!s.planted) return "空地 · 可播种";
    const name = s.kind === "radish" ? "樱桃萝卜" : "青菜";
    return (
      name +
      " · " +
      (s.growth >= 1
        ? "可收割"
        : s.watered
          ? "生长 " + Math.round(s.growth * 100) + "%"
          : "待浇水")
    );
  }
  function hover(e) {
    const hit = pick(e.clientX, e.clientY);
    border.visible = false;
    const el = $("tip");
    let txt = "";
    if (["seed", "water", "harvest"].includes(tool) && hit.b >= 0) {
      border.position.set(beds[hit.b].x, 0, beds[hit.b].z);
      border.visible = true;
      txt = describe(states[hit.b]);
    }
    if (tool === "feed" && hit.animal)
      txt = hit.animal.fedUntil > time ? "这只羊吃饱了" : "喂它一把草料";
    if (tool === "herd" && inPasture(hit.x, hit.z)) txt = "呼唤羊群";
    if (hit.water)
      txt =
        fishing.phase === "bite"
          ? "收竿"
          : fishing.phase === "idle"
            ? "抛竿"
            : "等漂";
    if (hit.place) txt = hit.place === "cottage" ? "回小屋" : "打开交货箱";
    canvas.style.cursor = txt ? "pointer" : "grab";
    el.hidden = !txt;
    if (txt) {
      el.textContent = txt;
      el.style.left =
        T.MathUtils.clamp(e.clientX, 70, window.innerWidth - 70) + "px";
      el.style.top = Math.max(37, e.clientY - 16) + "px";
    }
  }
  function lead(x, z) {
    animals.call(x, z);
    halo.position.set(x, height(x, z) + 0.18, z);
    ringTime = time;
  }
  function click(e) {
    const hit = pick(e.clientX, e.clientY);
    if (hit.place) {
      journal.open();
      if (hit.place === "cottage") $("nextDay").focus({ preventScroll: true });
      return;
    }
    if (tool === "fish") {
      if (!hit.water || !fishing.click(hit.x, hit.z))
        instructions("轻点池塘的水面抛竿或收线");
      return;
    }
    if (tool === "herd") {
      if (!inPasture(hit.x, hit.z))
        return instructions("轻点池塘前方的牧草地，羊群会向你靠近");
      lead(hit.x, hit.z);
      return instructions("羊群听到了呼唤，正向这里走来");
    }
    if (tool === "feed")
      return instructions(
        hit.animal ? feed(hit.animal) : "轻点一只羊，就能喂它草料",
      );
    instructions(
      hit.b >= 0
        ? actBed(hit.b, tool)
        : actions.find((a) => a.id === tool).hint,
    );
  }
  const pointers = new Set();
  let start = null,
    drag = false;
  let shepherd = null,
    lastLead = -1;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (shepherd !== null) {
        shepherd = null;
        controls.enableRotate = true;
      } else if (tool === "herd" && e.isPrimary && e.button === 0) {
        const h = pick(e.clientX, e.clientY);
        if (inPasture(h.x, h.z)) {
          shepherd = e.pointerId;
          controls.enableRotate = false;
        }
      }
    },
    true,
  );
  canvas.addEventListener("pointerdown", (e) => {
    pointers.add(e.pointerId);
    if (pointers.size === 1) {
      start = [e.clientX, e.clientY];
      drag = false;
    } else drag = true;
    $("tip").hidden = true;
    border.visible = false;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (pointers.size) {
      if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5)
        drag = true;
      if (drag && shepherd === e.pointerId && time - lastLead > 0.16) {
        const h = pick(e.clientX, e.clientY);
        if (inPasture(h.x, h.z)) {
          lead(h.x, h.z);
          lastLead = time;
          instructions("羊群跟着你走上了草坡");
        }
      }
    } else if (e.pointerType === "mouse") hover(e);
  });
  canvas.addEventListener("pointerup", (e) => {
    if (
      pointers.has(e.pointerId) &&
      pointers.size === 1 &&
      !drag &&
      e.button === 0
    )
      click(e);
    if (shepherd === e.pointerId) {
      shepherd = null;
      controls.enableRotate = true;
    }
    pointers.delete(e.pointerId);
    if (!pointers.size) start = null;
  });
  canvas.addEventListener("pointercancel", (e) => {
    if (shepherd === e.pointerId) {
      shepherd = null;
      controls.enableRotate = true;
    }
    pointers.delete(e.pointerId);
    drag = true;
  });
  canvas.addEventListener("pointerleave", () => {
    $("tip").hidden = true;
    border.visible = false;
  });
  function resize() {
    const w = $("view").clientWidth,
      h = $("view").clientHeight;
    const span = Math.max(9.22, (12.4 * h) / w);
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, w < 700 ? 1.65 : 1.7),
    );
    renderer.setSize(w, h, false);
    camera.left = (-span * w) / h / 2;
    camera.right = -camera.left;
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe($("view"));
  const dry = new T.Color(0xc09f7d),
    wet = new T.Color(0x847463);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    time += dt;
    windTime.value = time;
    states.forEach((s, i) => {
      if (s.planted && s.watered && s.growth < 1)
        s.growth = Math.min(1, s.growth + dt / 19);
      if (s.harvestAge >= 0) {
        s.harvestAge += dt;
        if (s.harvestAge > 0.4) s.harvestAge = -1;
      }
      s.waterPulse = Math.max(0, s.waterPulse - dt * 0.11);
      land.plots[i].soil.color
        .copy(dry)
        .lerp(wet, s.watered ? 0.5 + 0.5 * s.waterPulse : 0);
    });
    animals.update(dt, time);
    land.shipping.update(dt);
    fishing.update(dt, time);
    renderCrops(states, time);
    if (auto && time >= autoAt) {
      assist();
      autoAt = time + 4.6;
    }
    let count = 0;
    for (let i = motes.length - 1; i >= 0; i--) {
      const d = motes[i];
      d.age += dt;
      const a = d.age,
        y = d.y + d.vy * a - 2.65 * a * a;
      if (a > d.life || y < 0.16) {
        motes.splice(i, 1);
        continue;
      }
      if (a < 0) continue;
      dummy.position.set(d.x + d.vx * a, y, d.z + d.vz * a);
      dummy.scale.set(0.017, 0.038, 0.017);
      dummy.rotation.z = 0.29;
      dummy.updateMatrix();
      drops.setMatrixAt(count++, dummy.matrix);
    }
    drops.count = count;
    if (count) drops.instanceMatrix.needsUpdate = true;
    const rt = time - ringTime;
    halo.visible = rt < 1.5;
    if (halo.visible) {
      halo.scale.setScalar(1 + rt * 2);
      halo.material.opacity = 1 - rt / 1.5;
    }
    if (time - lastSave > 3) {
      save();
      lastSave = time;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  window.addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      save();
      renderer.setAnimationLoop(null);
    } else {
      last = performance.now();
      renderer.setAnimationLoop(frame);
    }
  });
  renderer.setAnimationLoop(frame);
  return {
    ready: () => {
      if (document.hidden) frame(performance.now());
      $("loading").hidden = true;
    },
  };
}
try {
  let farm;
  const failed = [];
  T.DefaultLoadingManager.onError = (url) => failed.push(url);
  T.DefaultLoadingManager.onLoad = () => {
    farm.ready();
    if (failed.length) instructions("部分材质加载失败，请刷新重试");
  };
  farm = createFarm();
} catch (err) {
  console.error(err);
  $("loading").textContent =
    "三维场景启动失败，请使用支持 WebGL 2 的浏览器并启用硬件加速。";
}
