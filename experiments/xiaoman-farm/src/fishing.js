import * as T from "three";
import {
  V,
  batch,
  box,
  geometry,
  height,
  mat,
  mesh,
  oval,
  pond,
  pondDistance,
  surface,
  twig,
} from "./model.js";

const waterY = -0.095;
const finish = T.MathUtils.smootherstep;
const up = V(0, 1, 0);

function creel(parent, x, y, z) {
  const basket = new T.Group();
  parent.add(basket);
  basket.position.set(x, y, z);
  const wicker = mat(0xb59b68);
  const rim = mat(0x907246);
  const lining = mat(0x55442f);
  const profile = [
    [0, 0.074],
    [0.045, 0.087],
    [0.113, 0.082],
    [0.148, 0.057],
  ];
  const shell = new T.LatheGeometry(
    profile.map(([v, r]) => new T.Vector2(r, v)),
    20,
  );
  mesh(basket, shell, rim);
  twig(basket, lining, V(0, 0.133, 0), V(0, 0.135, 0), 0.057, 0.057, 20);
  for (let i = 0; i < 9; i++) {
    const h = 0.013 + i * 0.017;
    const radius =
      h < 0.045
        ? 0.074 + (0.013 * h) / 0.045
        : h < 0.113
          ? 0.087 - (h - 0.045) * 0.074
          : 0.082 - (h - 0.113) * 0.71;
    const ring = mesh(
      basket,
      new T.TorusGeometry(radius, 0.0045, 4, 24),
      wicker,
      0,
      h,
      0,
    );
    ring.rotation.x = Math.PI / 2;
  }
  for (let j = 0; j < 16; j++) {
    const angle = (j * Math.PI) / 8;
    const rib = profile.map(([h, r]) =>
      V(Math.cos(angle) * r, h, Math.sin(angle) * r),
    );
    for (let i = 1; i < rib.length; i++)
      twig(basket, wicker, rib[i - 1], rib[i], 0.0038, 0.0038, 4);
  }
  const handle = mesh(
    basket,
    new T.TorusGeometry(0.059, 0.006, 5, 16, Math.PI),
    rim,
    0,
    0.15,
    0,
  );
  handle.rotation.y = -0.5;
}

function fishingSpot(scene) {
  const dock = new T.Group();
  const cedar = surface("wood", 0xf1dfbb, 0.47, 0.91, 0.5);
  const endgrain = mat(0xaa9168);
  const bamboo = mat(0xb28b4d);
  const wrap = mat(0x554839);
  const deckY = Math.max(0.19, height(3.88, -1.12) + 0.095);
  for (const [x, z] of [
    [3.32, -1.35],
    [3.32, -0.94],
    [3.88, -1.14],
  ]) {
    twig(dock, cedar, V(x, -0.25, z), V(x, deckY + 0.025, z), 0.042, 0.037, 10);
  }
  for (const z of [-1.35, -0.96]) {
    box(dock, cedar, 3.61, deckY - 0.057, z, 0.68, 0.078, 0.057);
  }
  for (let i = 0; i < 6; i++) {
    const x = 3.32 + i * 0.112;
    const z = -1.15 + Math.sin(i * 3.1) * 0.005;
    box(
      dock,
      cedar,
      x,
      deckY,
      z,
      0.105,
      0.044,
      0.55 + Math.cos(i * 1.1) * 0.014,
    );
    for (const dz of [-0.192, 0.192])
      twig(
        dock,
        endgrain,
        V(x, deckY + 0.022, z + dz),
        V(x, deckY + 0.025, z + dz),
        0.009,
        0.009,
        6,
      );
  }
  creel(dock, 3.82, deckY + 0.023, -1.29);

  const pivot = V(3.65, deckY + 0.23, -1.12);
  const bracket = pivot.clone().addScaledVector(up, -0.028);
  twig(dock, endgrain, V(pivot.x, deckY, pivot.z), bracket, 0.027, 0.023);
  for (const side of [-1, 1]) {
    twig(
      dock,
      endgrain,
      bracket,
      V(pivot.x + side * 0.037, pivot.y + 0.045, pivot.z),
      0.016,
      0.011,
    );
  }
  batch(dock);
  scene.add(dock);

  const rod = new T.Group();
  const joints = [
    V(0, -0.096, 0.102),
    V(0, 0.093, -0.118),
    V(0, 0.3, -0.4),
    V(0, 0.468, -0.68),
    V(0, 0.552, -0.97),
    V(0, 0.562, -1.16),
  ];
  const radii = [0.028, 0.024, 0.019, 0.014, 0.009, 0.004];
  for (let j = 1; j < joints.length; j++) {
    const a = joints[j - 1],
      b = joints[j];
    twig(rod, j === 1 ? endgrain : bamboo, a, b, radii[j - 1], radii[j], 10);
    twig(
      rod,
      wrap,
      a.clone().lerp(b, 0.94),
      b,
      radii[j] + 0.002,
      radii[j] + 0.002,
      10,
    );
  }
  batch(rod);
  rod.position.copy(pivot);
  rod.rotation.order = "YXZ";
  scene.add(rod);
  return {
    rod,
    localTip: joints.at(-1),
    pivot,
    basket: V(3.82, deckY + 0.18, -1.29),
  };
}

function crucian() {
  const fish = new T.Group();
  const vertices = [],
    colors = [],
    faces = [];
  const dorsal = new T.Color(0x525e53),
    belly = new T.Color(0xd2be91),
    flank = new T.Color(0xa19a75);
  const tint = new T.Color();
  const sides = 16,
    rings = 15;
  for (let r = 0; r <= rings; r++) {
    const u = r / rings;
    const factor = 0.08 + Math.sin(Math.PI * u) ** 0.77 * (0.76 + 0.35 * u);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const v = Math.cos(a);
      vertices.push(
        -0.116 + 0.255 * u,
        0.067 * v * factor,
        0.033 * Math.sin(a) * factor,
      );
      tint.copy(flank).lerp(v > 0 ? dorsal : belly, Math.abs(v));
      tint.multiplyScalar(0.97 + 0.035 * Math.sin(a * 4.0 + r * 2.7));
      colors.push(tint.r, tint.g, tint.b);
      if (r < rings && j < sides) {
        const i = r * (sides + 1) + j;
        faces.push(
          i,
          i + 1,
          i + sides + 1,
          i + 1,
          i + sides + 2,
          i + sides + 1,
        );
      }
    }
  }
  mesh(
    fish,
    geometry(vertices, colors, faces),
    mat(0xffffff, { vertexColors: true, roughness: 0.45, metalness: 0.14 }),
  );
  const fins = mat(0x877d65, { side: T.DoubleSide });
  const fin = (points, indices) =>
    mesh(fish, geometry(points, null, indices), fins);
  fin(
    [
      -0.105, 0.019, 0, -0.187, 0.057, 0, -0.16, -0.002, 0, -0.183, -0.047, 0,
      -0.105, -0.016, 0,
    ],
    [0, 1, 2, 0, 2, 4, 2, 3, 4],
  );
  fin([-0.063, 0.046, 0, -0.027, 0.087, 0, 0.042, 0.06, 0], [0, 1, 2]);
  const eye = mat(0x292b24);
  for (const sign of [-1, 1])
    oval(fish, eye, 0.09, 0.018, sign * 0.026, 0.01, 0.01, 0.004);
  return batch(fish);
}

function pondDragonflies(scene) {
  const iris = mat(0x413e31),
    joint = mat(0x695e45);
  const wingMaterial = new T.MeshStandardMaterial({
    color: 0xe5e4cb,
    transparent: true,
    opacity: 0.43,
    side: T.DoubleSide,
    depthWrite: false,
    roughness: 0.36,
  });
  const wingPositions = [],
    wingFaces = [];
  // Each shared wing mesh contains a forewing and a broader hindwing.
  for (const [base, sweep, length, breadth] of [
    [0.01, 0.014, 0.1, 0.011],
    [-0.005, -0.023, 0.085, 0.014],
  ]) {
    const v = wingPositions.length / 3;
    wingPositions.push(
      base,
      0,
      0,
      base + sweep * 0.36 + breadth * 0.75,
      0.004,
      length * 0.49,
      base + sweep + breadth * 0.32,
      0,
      length * 0.97,
      base + sweep - breadth * 0.18,
      0,
      length,
      base + sweep * 0.74 - breadth,
      0.001,
      length * 0.7,
      base + sweep * 0.25 - breadth * 0.75,
      0,
      length * 0.24,
    );
    wingFaces.push(
      v,
      v + 1,
      v + 2,
      v,
      v + 2,
      v + 3,
      v,
      v + 3,
      v + 4,
      v,
      v + 4,
      v + 5,
    );
  }
  const wings = geometry(wingPositions, null, wingFaces);
  const insects = [
    { x: 1.46, z: -1.75, hue: 0xa97643, offset: 0 },
    { x: 2.82, z: -2.34, hue: 0x718c91, offset: 0.47 },
  ].map((site) => {
    const root = new T.Group(),
      body = new T.Group(),
      paint = mat(site.hue);
    const thorax = oval(body, paint, 0, 0, 0, 0.025, 0.014, 0.014);
    thorax.rotation.z = -0.08;
    twig(body, paint, V(-0.006, 0, 0), V(-0.099, -0.006, 0), 0.01, 0.0035, 7);
    for (let j = 1; j < 5; j++) {
      const x = -0.009 - j * 0.017,
        radius = 0.0097 - j * 0.00118;
      twig(
        body,
        joint,
        V(x, -0.004, 0),
        V(x + 0.003, -0.004, 0),
        radius,
        radius,
        7,
      );
    }
    for (const sign of [-1, 1])
      oval(body, iris, 0.025, 0.001, sign * 0.007, 0.01, 0.009, 0.008);
    batch(body);
    root.add(body);
    const left = new T.Mesh(wings, wingMaterial),
      right = new T.Mesh(wings, wingMaterial);
    right.scale.z = -1;
    root.add(left, right);
    scene.add(root);
    root.name = "pond-dragonfly";
    return { ...site, root, left, right };
  });
  return (time) => {
    for (const insect of insects) {
      const cycle = (time / 11.8 + insect.offset) % 1;
      const angle = finish(cycle, 0, 0.73) * Math.PI * 2 + insect.offset * 6;
      const fly = Math.sin(Math.PI * finish(cycle, 0, 0.73)) ** 2;
      const x = insect.x + 0.23 * Math.cos(angle),
        z = insect.z + 0.14 * Math.sin(angle);
      insect.root.position.set(
        x,
        Math.max(0.23, height(x, z) + 0.2) +
          0.11 * fly +
          0.013 * Math.sin(time * 3 + angle),
        z,
      );
      insect.root.rotation.y = Math.atan2(
        -0.14 * Math.cos(angle),
        -0.23 * Math.sin(angle),
      );
      insect.root.rotation.z = 0.052 * Math.sin(time * 2.1 + angle);
      const flutter =
        0.21 + 0.34 * Math.sin(time * (42 + insect.offset * 5) + angle);
      insect.left.rotation.x = flutter;
      insect.right.rotation.x = -flutter;
    }
  };
}

export function createFishing(scene, { onMessage, onCatch }) {
  const { rod, pivot, localTip, basket } = fishingSpot(scene);
  const flyDragonflies = pondDragonflies(scene);
  flyDragonflies(0);
  const float = new T.Group();
  const cork = mat(0xe5d8b4),
    vermilion = mat(0xb95138),
    charcoal = mat(0x554e3f);
  oval(float, cork, 0, 0.023, 0, 0.036, 0.061, 0.036);
  twig(float, vermilion, V(0, 0.035, 0), V(0, 0.079, 0), 0.034, 0.019, 14);
  twig(float, charcoal, V(0, 0.077, 0), V(0, 0.122, 0), 0.009, 0.006);
  twig(float, vermilion, V(0, 0.122, 0), V(0, 0.166, 0), 0.009, 0.006);
  batch(float);
  scene.add(float);

  const cordVertices = new Float32Array(25 * 3);
  const cordGeo = new T.BufferGeometry();
  const cordPositions = new T.BufferAttribute(cordVertices, 3).setUsage(
    T.DynamicDrawUsage,
  );
  cordGeo.setAttribute("position", cordPositions);
  const cord = new T.Line(
    cordGeo,
    new T.LineBasicMaterial({
      color: 0x6d735f,
      opacity: 0.8,
      transparent: true,
    }),
  );
  cord.frustumCulled = false;
  const fish = crucian();
  scene.add(cord, fish);

  const circle = new T.RingGeometry(0.95, 1, 50);
  const ripples = Array.from({ length: 5 }, () => {
    const ring = mesh(
      scene,
      circle,
      new T.MeshBasicMaterial({
        color: 0xe1e4cd,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.castShadow = ring.receiveShadow = false;
    ring.visible = false;
    return { ring, age: Infinity, strength: 0 };
  });
  let nextRipple = 0;
  function ripple(x, z, strength) {
    const wave = ripples[nextRipple];
    nextRipple = (nextRipple + 1) % ripples.length;
    wave.age = 0;
    wave.strength = strength;
    wave.ring.position.set(x, waterY + 0.011, z);
    wave.ring.visible = true;
  }

  const target = V(pond.x, waterY, pond.z),
    tip = new T.Vector3();
  const landAt = basket.clone().add(V(0, 0.055, 0));
  const launch = new T.Vector3(),
    reelStart = new T.Vector3();
  let phase = "idle",
    age = 0,
    biteAfter = 0,
    waveIn = 0;
  function state(next) {
    phase = next;
    age = 0;
  }
  function aim(x, z) {
    rod.rotation.y = Math.atan2(pivot.x - x, pivot.z - z);
  }
  function cancel() {
    state("idle");
    rod.rotation.x = 0;
    aim(pond.x, pond.z);
    cord.visible = float.visible = fish.visible = false;
    for (const wave of ripples) {
      wave.ring.visible = false;
      wave.age = Infinity;
    }
  }
  function click(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || pondDistance(x, z) >= 1)
      return false;
    if (phase === "idle") {
      const d = pondDistance(x, z);
      const inset = Math.min(1, 0.84 / Math.max(d, 0.01));
      target.set(
        pond.x + (x - pond.x) * inset,
        waterY,
        pond.z + (z - pond.z) * inset,
      );
      aim(target.x, target.z);
      rod.updateMatrixWorld(true);
      launch.copy(localTip).applyMatrix4(rod.matrixWorld);
      float.position.copy(launch);
      cord.visible = float.visible = true;
      biteAfter = 2.6 + Math.random() * 1.8;
      state("casting");
      onMessage("浮漂抛出去了，留意水面上的红尖。");
    } else if (phase === "bite") {
      reelStart.copy(float.position);
      state("reeling");
      fish.visible = true;
      ripple(target.x, target.z, 1);
      onCatch({ name: "鲫鱼" });
      onMessage("钓到一尾鲫鱼，收进鱼篓了。");
    } else if (phase === "waiting") {
      onMessage("浮漂还稳着，等它点头再收竿。");
    }
    return true;
  }
  function update(dt, time) {
    flyDragonflies(time);
    age += dt;
    for (const wave of ripples) {
      if (!wave.ring.visible) continue;
      wave.age += dt;
      const p = Math.min(1, wave.age / 1.45);
      wave.ring.scale.setScalar(0.041 + wave.strength * p * 0.27);
      wave.ring.material.opacity = 0.47 * (1 - p) ** 1.25;
      wave.ring.visible = p < 1;
    }
    if (phase === "idle") return;
    if (phase === "casting") {
      const t = Math.min(1, age / 0.81);
      rod.rotation.x = Math.sin(t * 2 * Math.PI) * (1 - t) * 0.4;
      float.position.lerpVectors(launch, target, finish(t, 0, 1));
      float.position.y += Math.sin(Math.PI * t) * 0.5;
      float.rotation.z = Math.sin(t * 2 * Math.PI) * 0.62;
      if (t === 1) {
        state("waiting");
        waveIn = 1.5;
        ripple(target.x, target.z, 1);
      }
    } else if (phase === "waiting" || phase === "bite") {
      if (phase === "waiting" && age >= biteAfter) {
        state("bite");
        waveIn = 0;
        onMessage("鱼咬钩了！再点一下池塘收竿。");
      } else if (phase === "bite" && age >= 7.5) {
        state("waiting");
        biteAfter = 2.8;
        onMessage("浮漂又立起来了，再等一会儿。");
      }
      const biting = phase === "bite";
      const dip = biting ? Math.pow(0.5 + 0.5 * Math.sin(age * 7), 2) : 0;
      float.position.set(
        target.x + 0.019 * Math.cos(time * 1.4),
        waterY + 0.007 * Math.sin(time * 2.8) - 0.082 * dip,
        target.z + 0.013 * Math.sin(time * 0.9),
      );
      float.rotation.z = 0.055 * Math.sin(time * 2.1) + dip * 0.55;
      rod.rotation.x = -0.03 * dip;
      waveIn -= dt;
      if (waveIn <= 0) {
        ripple(float.position.x, float.position.z, biting ? 1 : 0.56);
        waveIn = biting ? 0.68 : 1.9;
      }
    } else if (phase === "reeling") {
      const t = Math.min(1, age / 0.94);
      const f = finish(t, 0, 1);
      rod.rotation.x = 0.46 * Math.sin(Math.PI * t);
      float.position.lerpVectors(reelStart, landAt, f);
      float.position.y += 0.68 * Math.sin(Math.PI * t);
      fish.position.copy(float.position);
      fish.position.y -= 0.04;
      fish.rotation.set(
        0.22 * Math.sin(age * 23),
        Math.atan2(reelStart.z - landAt.z, landAt.x - reelStart.x),
        0.87 + Math.sin(age * 17) * 0.28,
      );
      fish.scale.setScalar(1 - 0.62 * finish(t, 0.76, 1));
      if (t === 1) {
        cancel();
        return;
      }
    }
    rod.updateMatrixWorld(true);
    tip.copy(localTip).applyMatrix4(rod.matrixWorld);
    for (let i = 0; i < cordPositions.count; i++) {
      const t = i / (cordPositions.count - 1);
      const sag = 4 * t * (1 - t) * (phase === "casting" ? 0.15 : 0.065);
      cordPositions.setXYZ(
        i,
        T.MathUtils.lerp(tip.x, float.position.x, t),
        T.MathUtils.lerp(tip.y, float.position.y + 0.04, t) - sag,
        T.MathUtils.lerp(tip.z, float.position.z, t),
      );
    }
    cordPositions.needsUpdate = true;
  }
  cancel();
  return {
    click,
    update,
    cancel,
    get phase() {
      return phase;
    },
  };
}
