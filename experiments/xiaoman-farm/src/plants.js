import * as T from "three";
import { boundaryTrees } from "./trees.js";
import {
  V,
  rand,
  color,
  mat,
  surface,
  mesh,
  twig,
  batch,
  geometry,
  windMaterial,
  onBed,
  pondDistance,
  height,
  beds,
} from "./model.js";

function meadow(scene) {
  const p = [],
    c = [],
    idx = [],
    flex = [];
  const rootGreen = color(0x405a49);
  const meadowGreen = color(0x587e62);
  const sunlitGreen = color(0x87a785);
  const paleGrass = color(0x909e87);
  const bankGreen = color(0x557b67);
  const stemColor = new T.Color();

  function blade(x, y, z, h, w, angle, lean, tone) {
    const first = p.length / 3;
    const acrossX = Math.cos(angle) * w;
    const acrossZ = Math.sin(angle) * w;
    const bendX = Math.sin(angle) * lean + h * 0.1;
    const bendZ = -Math.cos(angle) * lean;
    // Two broad lower sections and one tapered tip keep the clump legible at farm scale.
    const waistX = x + bendX * 0.26;
    const waistZ = z + bendZ * 0.26;
    p.push(
      x - acrossX,
      y,
      z - acrossZ,
      x + acrossX,
      y,
      z + acrossZ,
      waistX - acrossX * 0.72,
      y + h * 0.51,
      waistZ - acrossZ * 0.72,
      waistX + acrossX * 0.72,
      y + h * 0.51,
      waistZ + acrossZ * 0.72,
      x + bendX,
      y + h,
      z + bendZ,
    );
    stemColor.copy(rootGreen).lerp(tone, 0.49);
    c.push(
      rootGreen.r,
      rootGreen.g,
      rootGreen.b,
      rootGreen.r,
      rootGreen.g,
      rootGreen.b,
      stemColor.r,
      stemColor.g,
      stemColor.b,
      stemColor.r,
      stemColor.g,
      stemColor.b,
      tone.r,
      tone.g,
      tone.b,
    );
    flex.push(0, 0, h * 1.04, h * 1.04, h * 4);
    idx.push(
      first,
      first + 2,
      first + 1,
      first + 1,
      first + 2,
      first + 3,
      first + 2,
      first + 4,
      first + 3,
    );
  }
  function clear(x, z) {
    return (
      onBed(x, z, 0.022) ||
      (x > -3.22 && x < -0.48 && z > -3.04 && z < -1.2) ||
      (z > -1.28 &&
        z < -0.3 &&
        x > -2.38 &&
        x < 1.39 &&
        Math.abs(
          z - (-1.11 + (x + 2.1) * 0.205 + 0.13 * Math.sin((x + 2.1) * 1.44)),
        ) < 0.21)
    );
  }
  const flowers = [],
    fc = [],
    fi = [],
    fw = [];
  const white = color(0xf4edce),
    gold = color(0xebbf52);
  function bloom(x, z, y, s, tint) {
    const start = flowers.length / 3,
      phi = rand(0, 6.28);
    const sway = (y - height(x, z)) / 0.25;
    flowers.push(x, y + 0.006, z);
    fc.push(gold.r, gold.g, gold.b);
    fw.push(sway);
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5 + phi,
        r = k % 2 ? s * 0.46 : s;
      flowers.push(
        x + Math.cos(a) * r,
        y + (k % 2 ? 0.001 : 0.008),
        z + Math.sin(a) * r * 0.85,
      );
      fc.push(tint.r, tint.g, tint.b);
      fw.push(sway);
      fi.push(start, start + 1 + ((k + 1) % 10), start + 1 + k);
    }
  }
  const cloverShade = color(0x50735c);
  const cloverTip = color(0x83a382);
  function clover(x, y, z, radius, angle) {
    // Three folded leaflets sit on one stem just above the short pasture grass.
    const sway = (y - height(x, z)) / 0.25;
    for (let leaf = 0; leaf < 3; leaf++) {
      const a = angle + (leaf * Math.PI * 2) / 3;
      const dx = Math.cos(a) * radius,
        dz = Math.sin(a) * radius;
      const widthX = -dz * 0.52,
        widthZ = dx * 0.52;
      const first = flowers.length / 3;
      for (const [along, across, lift] of [
        [0, 0, 0],
        [0.5, 0.95, 0.18],
        [0.88, 0.69, 0.25],
        [0.99, 0, 0.16],
        [0.88, -0.69, 0.22],
        [0.5, -0.95, 0.15],
        [0.62, 0, 0.06],
      ]) {
        flowers.push(
          x + along * dx + across * widthX,
          y + lift * radius,
          z + along * dz + across * widthZ,
        );
        const tint = along > 0.8 ? cloverTip : cloverShade;
        fc.push(tint.r, tint.g, tint.b);
        fw.push(sway);
      }
      for (let edge = 0; edge < 6; edge++)
        fi.push(first + 6, first + ((edge + 1) % 6), first + edge);
    }
  }
  const tone = new T.Color();
  for (let j = 0; j < 20300; j++) {
    const x = rand(-4.29, 4.29);
    const z = rand(-3.61, 3.61);
    const rim = pondDistance(x, z);
    if (
      clear(x, z) ||
      rim < 1.015 ||
      (Math.abs(x) > 4.11 && Math.abs(z) > 3.46)
    )
      continue;

    const reed = rim < 1.14 && Math.sin(x * 5 - z) > -0.33;
    const growthPatch =
      0.5 + 0.5 * Math.sin(x * 1.8 + z * 1.1) * Math.sin(z * 2.9 - 0.3);
    const tuft = 0.5 + 0.5 * Math.cos(x * 5.1 - z * 2.5);
    const pasture = x > 1.05 && x < 3.85 && z > 0.15 && z < 3.1;
    const baseHeight = pasture ? 0.067 : 0.1;
    const heightRange = pasture ? 0.11 : 0.17;
    const tall = reed
      ? rand(0.26, 0.48)
      : baseHeight + heightRange * growthPatch + tuft * 0.044 + 0.08 * tuft ** 4;
    const y = height(x, z) - 0.009;
    const baseAngle = Math.sin(1.4 * x + 0.75 * z) * 1.7;
    const bladeCount = reed || tuft > 0.28 ? 4 : 3;
    for (let k = 0; k < bladeCount; k++) {
      // Give neighbouring leaves a shared direction, while fanning the tuft from its root.
      const angle =
        baseAngle + (Math.PI * 2 * k) / bladeCount + rand(-0.47, 0.47);
      tone
        .copy(reed ? bankGreen : meadowGreen)
        .lerp(sunlitGreen, 0.07 + growthPatch * 0.33 + rand(0, 0.25))
        .lerp(paleGrass, !reed ? 0.12 * (1 - growthPatch) ** 3 : 0);
      blade(
        x + rand(-0.021, 0.021),
        y,
        z + rand(-0.021, 0.021),
        tall * rand(0.68, 1.15),
        rand(0.009, 0.019),
        angle,
        tall * rand(0.25, 0.65),
        tone,
      );
    }
    if (pasture && !reed && j % 23 === 0 && tuft > 0.25) {
      clover(x, y + tall * 0.87, z, 0.036 + tuft * 0.023, j * 2.4);
    }
    if (!reed && growthPatch > 0.66 && tuft > 0.49 && rand() < 0.06) {
      const h = tall + rand(0.025, 0.065);
      blade(x, y, z, h, 0.005, 0, 0, meadowGreen);
      bloom(
        x + h * 0.1,
        z,
        y + h,
        rand(0.018, 0.031),
        rand() < 0.8 ? white : gold,
      );
    }
  }
  const gm = windMaterial(
    mat(0xffffff, { side: T.DoubleSide, vertexColors: true }),
    0.12,
    true,
  );
  const grass = mesh(scene, geometry(p, c, idx, flex), gm);
  grass.castShadow = false;
  const fm = windMaterial(
    mat(0xffffff, { side: T.DoubleSide, vertexColors: true }),
    0.12,
    true,
  );
  const heads = mesh(scene, geometry(flowers, fc, fi, fw), fm);
  heads.castShadow = false;
}
function orchardTree(scene, x, z, size) {
  const woodGroup = new T.Group(),
    bark = surface("wood", 0xd6c4ab, 1, 0.9, 0.78);
  const p = [],
    c = [],
    idx = [],
    flex = [];
  const baseShade = color(0x395849),
    sun = color(0x79a17d);
  const site = (a, b, d) => V(x + a * size, b * size, z + d * size);
  function leaves(center, n) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.28),
        v = rand(-1, 1),
        r = Math.cbrt(rand()) * 0.4 * size,
        rh = Math.sqrt(1 - v * v) * r;
      const xx = center.x + Math.cos(a) * rh,
        yy = center.y + v * r * 0.72,
        zz = center.z + Math.sin(a) * rh;
      const angle = rand(0, 6.28),
        l = rand(0.045, 0.091) * size,
        w = l * rand(0.28, 0.48),
        sl = rand(-0.055, 0.065) * size;
      const dx = Math.cos(angle) * l,
        dz = Math.sin(angle) * l,
        wx = -Math.sin(angle) * w,
        wz = Math.cos(angle) * w;
      const index = p.length / 3,
        c0 = baseShade
          .clone()
          .lerp(
            sun,
            Math.max(
              0,
              Math.min(1, rand(0.1, 0.64) + (yy / size - 1.9) * 0.26),
            ),
          );
      p.push(
        xx - dx,
        yy - sl,
        zz - dz,
        xx + wx,
        yy + 0.012,
        zz + wz,
        xx,
        yy + 0.029,
        zz,
        xx - wx,
        yy + 0.007,
        zz - wz,
        xx + dx,
        yy + sl,
        zz + dz,
      );
      for (let j = 0; j < 5; j++) {
        const cf = j === 4 ? 1.14 : j === 0 ? 0.8 : 1;
        c.push(c0.r * cf, c0.g * cf, c0.b * cf);
        flex.push((yy * 0.19 + 0.32) * (j === 4 ? 1.15 : 1));
      }
      idx.push(
        index,
        index + 1,
        index + 2,
        index,
        index + 2,
        index + 3,
        index + 2,
        index + 1,
        index + 4,
        index + 2,
        index + 4,
        index + 3,
      );
    }
  }
  function branch(start, dir, len, r, depth) {
    const end = start.clone().addScaledVector(dir, len);
    twig(woodGroup, bark, start, end, r, r * 0.64, depth > 2 ? 9 : 5);
    if (depth <= 1) {
      leaves(end, 72);
      return;
    }
    const children = depth === 4 ? 4 : 3;
    const phase = rand(0, 6.28);
    for (let j = 0; j < children; j++) {
      const a = phase + (j * 6.28) / children + rand(-0.4, 0.4);
      const next = V(
        Math.cos(a) * rand(0.62, 1.18),
        rand(0.18, 0.89),
        Math.sin(a) * rand(0.62, 1.18),
      )
        .addScaledVector(dir, 0.66)
        .normalize();
      branch(
        start.clone().lerp(end, rand(0.64, 1)),
        next,
        len * rand(0.57, 0.81),
        r * 0.6,
        depth - 1,
      );
    }
  }
  const root = site(0, 0, 0),
    fork = site(-0.09, 0.82, 0.04);
  twig(woodGroup, bark, root, fork, 0.15 * size, 0.11 * size, 11);
  for (let j = 0; j < 3; j++) {
    const a = j * 2.09 + 0.75;
    branch(
      fork,
      V(Math.cos(a) * 0.53, 1, Math.sin(a) * 0.53).normalize(),
      size * rand(0.66, 0.9),
      0.091 * size,
      4,
    );
  }
  batch(woodGroup);
  scene.add(woodGroup);
  const leaf = mesh(
    scene,
    geometry(p, c, idx, flex),
    windMaterial(
      mat(0xffffff, { side: T.DoubleSide, vertexColors: true }),
      0.095,
    ),
  );
  leaf.material.shadowSide = T.DoubleSide;
}
export function vegetation(scene) {
  meadow(scene);
  orchardTree(scene, 1.11, -2.76, 1.22);
  boundaryTrees(scene);
}
// Fold both sides of each leaf around its midrib. Outer leaves open as the plant matures.
function rosette() {
  const p = [],
    folded = [],
    c = [],
    idx = [];
  const outer = color(0x377243),
    inner = color(0xb6c769),
    vein = color(0xc3d393);
  for (let k = 0; k < 17; k++) {
    const f = k / 16,
      angle = k * 2.39996 + rand(-0.11, 0.11),
      dx = Math.cos(angle),
      dz = Math.sin(angle),
      len = 0.275 - 0.17 * f,
      wid = 0.086 - 0.052 * f;
    const base = p.length / 3;
    for (let y = 0; y <= 9; y++)
      for (let x = 0; x <= 6; x++) {
        const t = y / 9,
          u = x / 3 - 1,
          w = Math.pow(Math.sin(Math.PI * t), 0.75) * wid + 0.0012;
        const ripple =
          0.009 *
          Math.sin(t * 22 + k + u) *
          Math.pow(Math.abs(u), 2) *
          Math.sin(Math.PI * t);
        const lateral = w * u * (1 + 0.08 * Math.sin(t * 17 + k)),
          rad = len * t * (1 - 0.45 * f) + ripple;
        const up =
          0.016 +
          (0.11 + 0.16 * f) * Math.sin(t * 1.72) +
          0.036 * Math.sin(t * 5.6) * (1 - f) +
          Math.abs(u) * w * 0.52 +
          ripple;
        p.push(dx * rad - dz * lateral, up, dz * rad + dx * lateral);
        folded.push(
          dx * rad * 0.42 - dz * lateral * 0.37,
          up + rad * 0.83,
          dz * rad * 0.42 + dx * lateral * 0.37,
        );
        const tint = outer
          .clone()
          .lerp(inner, f * 0.94 + t * 0.065)
          .lerp(
            vein,
            x === 3
              ? 0.46 * (1 - t * 0.7)
              : 0.06 * (1 + Math.sin(t * 33 + Math.abs(u) * 5)),
          );
        c.push(tint.r, tint.g, tint.b);
        const j = base + y * 7 + x;
        if (y < 9 && x < 6) idx.push(j, j + 7, j + 1, j + 1, j + 7, j + 8);
      }
  }
  const shape = geometry(p, c, idx);
  shape.morphAttributes.position = [new T.Float32BufferAttribute(folded, 3)];
  return shape;
}
function radish() {
  const positions = [],
    colors = [],
    folded = [],
    triangles = [];
  const ivory = color(0xf0ddba),
    rose = color(0xba3652),
    crown = color(0x982740);
  // The lower taproot is under the furrow until the harvest lifts it.
  const profile = [
    [-0.211, 0.003],
    [-0.157, 0.012],
    [-0.103, 0.046],
    [-0.067, 0.079],
    [-0.023, 0.108],
    [0.028, 0.116],
    [0.066, 0.104],
    [0.091, 0.076],
    [0.107, 0.039],
    [0.109, 0.006],
  ];
  const sectors = 22;
  for (const [row, [y, radius]] of profile.entries()) {
    for (let i = 0; i < sectors; i++) {
      const angle = (i * Math.PI * 2) / sectors;
      const r = radius * (1 + 0.026 * Math.cos(angle * 3 + y * 8));
      const x = r * Math.cos(angle),
        z = r * Math.sin(angle);
      positions.push(x, y, z);
      folded.push(x * 0.16, y * 0.45 - 0.026, z * 0.16);
      const tint = ivory
        .clone()
        .lerp(
          rose,
          T.MathUtils.smoothstep(y + Math.sin(angle * 3) * 0.011, -0.1, 0.018),
        )
        .lerp(crown, T.MathUtils.smoothstep(y, 0.075, 0.11) * 0.32);
      colors.push(tint.r, tint.g, tint.b);
      if (row < profile.length - 1) {
        const a = row * sectors + i,
          b = row * sectors + ((i + 1) % sectors);
        triangles.push(a, a + sectors, b, b, a + sectors, b + sectors);
      }
    }
  }
  const leafGreen = color(0x668050),
    youngGreen = color(0x8c9a62),
    rib = color(0xa6ac79);
  for (let leaf = 0; leaf < 8; leaf++) {
    const f = leaf / 7,
      angle = leaf * 2.4,
      dx = Math.cos(angle),
      dz = Math.sin(angle);
    const length = 0.24 - 0.13 * f,
      width = 0.073 - 0.037 * f,
      tilt = 0.12 + 0.13 * f;
    const start = positions.length / 3;
    for (let row = 0; row <= 16; row++) {
      const t = row / 16;
      const margin =
        t < 0.22 ? 0.08 : 0.8 + 0.2 * Math.cos(t * 8 * Math.PI + 0.3);
      const breadth =
        0.002 + width * margin * Math.pow(Math.sin(t * Math.PI), 0.76);
      for (let col = 0; col < 5; col++) {
        const side = (col - 2) / 2,
          lateral = side * breadth;
        const arc = length * t;
        const y =
          0.101 +
          tilt * Math.sin(t * 1.61) +
          0.033 * (1 - f) * Math.sin(t * 4.65) +
          Math.abs(side) * breadth * 0.27;
        const x = dx * arc - dz * lateral,
          z = dz * arc + dx * lateral;
        positions.push(x, y, z);
        folded.push(x * 0.42, y - 0.075 + arc * 0.5, z * 0.42);
        const tint = leafGreen
          .clone()
          .lerp(youngGreen, 0.2 + f * 0.66)
          .lerp(rib, col === 2 ? 0.46 : 0.02);
        colors.push(tint.r, tint.g, tint.b);
        const a = start + row * 5 + col;
        if (row < 16 && col < 4)
          triangles.push(a, a + 5, a + 1, a + 1, a + 5, a + 6);
      }
    }
  }
  const shape = geometry(positions, colors, triangles);
  shape.morphAttributes.position = [new T.Float32BufferAttribute(folded, 3)];
  return shape;
}
export function crops(scene) {
  const material = mat(0xffffff, { side: T.DoubleSide, vertexColors: true });
  const varieties = [rosette(), radish()].map((shape) => {
    const plants = new T.InstancedMesh(shape, material, beds.length * 6);
    const leafPose = new T.Mesh(shape, material);
    // Allocate at full bed capacity before a variety's visible instance count changes.
    plants.setMorphAt(0, leafPose);
    plants.castShadow = plants.receiveShadow = true;
    plants.frustumCulled = false;
    scene.add(plants);
    return { plants, leafPose, visible: 0 };
  });
  const params = beds.flatMap(({ x, z }) =>
    Array.from({ length: 6 }, (_, i) => ({
      x: x + ((i % 2) - 0.5) * 0.57 + rand(-0.032, 0.032),
      z: z + (Math.floor(i / 2) - 1) * 0.46 + rand(-0.025, 0.025),
      rot: rand(0, 6.28),
      s: rand(0.83, 1.07),
    })),
  );
  const pose = new T.Object3D();
  return (states, time) => {
    for (const variety of varieties) variety.visible = 0;
    for (let i = 0; i < params.length; i++) {
      const b = states[Math.floor(i / 6)],
        p = params[i],
        stage = b.growth;
      const size = b.planted
        ? 0.075 + 0.925 * T.MathUtils.smoothstep(stage, 0, 1)
        : 0;
      const since = time - b.bounce - (i % 6) * 0.043;
      const spring =
        since > 0 && since < 1.8
          ? Math.sin(since * 15) * Math.exp(-since * 4.3) * 0.23
          : 0;
      const emerge = b.planted
        ? T.MathUtils.smoothstep(
            time - b.plantedAt - (i % 6) * 0.043 + 0.045,
            0,
            0.46,
          )
        : 1;
      const presence =
        b.harvestAge >= 0 ? Math.max(0, 1 - b.harvestAge * 2.65) : 1;
      const scale =
        (b.harvestAge >= 0 ? b.harvestSize : size) * p.s * emerge * presence;
      if (scale <= 0) continue;
      pose.position.set(p.x, 0.164 + (1 - presence) * 0.31, p.z);
      pose.scale.set(
        scale * (1 - spring * 0.62),
        scale * (1 + spring),
        scale * (1 - spring * 0.62),
      );
      const wave = 0.5 + 0.5 * Math.sin(p.x * 0.94 + p.z * 0.53 - time * 1.9);
      const lean = (0.01 + 0.06 * wave ** 3) * stage;
      pose.rotation.set(lean * 0.46, p.rot, -lean, "ZXY");
      pose.updateMatrix();
      const variety = varieties[b.kind === "radish" ? 1 : 0];
      const slot = variety.visible++;
      const { plants, leafPose } = variety;
      plants.setMatrixAt(slot, pose.matrix);
      leafPose.morphTargetInfluences[0] =
        b.harvestAge >= 0 ? 0 : 1 - T.MathUtils.smoothstep(stage, 0.1, 0.95);
      plants.setMorphAt(slot, leafPose);
    }
    for (const { plants, visible } of varieties) {
      plants.count = visible;
      if (visible > 0) {
        plants.instanceMatrix.needsUpdate = true;
        plants.morphTexture.needsUpdate = true;
      }
    }
  };
}
