import * as T from "three";
import {
  V,
  batch,
  color,
  geometry,
  height,
  mat,
  mesh,
  rand,
  surface,
  twig,
  windMaterial,
} from "./model.js";

// The flowering crabapple has a low spreading scaffold; the birch carries
// narrow, hanging sprays on two pale leaders. Leaf and flower colors share
// one buffer and each tree's twigs are baked together after construction.
export function boundaryTrees(scene) {
  const limbs = new T.Group();
  const bark = surface("wood", 0xc1b2a2, 0.42, 1.7, 0.55);
  const silverBark = mat(0xd9d3bd);
  const barkScar = mat(0x6d6656);
  const positions = [],
    colors = [],
    indices = [],
    sway = [];

  function vertex(point, tone, lift = 1, flex = 0.6) {
    positions.push(point.x, point.y, point.z);
    colors.push(tone.r * lift, tone.g * lift, tone.b * lift);
    sway.push(flex);
  }

  const appleDark = color(0x44634c);
  const appleLight = color(0x7d9e77);
  const birchDark = color(0x526e5e);
  const birchLight = color(0x90ad90);
  const petalShadow = color(0xcda79b);
  const petalLight = color(0xf1e6d4);
  const pollen = color(0xc1a060);

  function leaf(origin, angle, length, width, drop, birch) {
    const along = V(Math.cos(angle), 0, Math.sin(angle));
    const across = V(-along.z, rand(-0.3, 0.45), along.x);
    const tone = (birch ? birchDark : appleDark)
      .clone()
      .lerp(
        birch ? birchLight : appleLight,
        T.MathUtils.clamp(rand(0.12, 0.85) + 0.14 * (origin.y - 1.3), 0, 1),
      );
    const first = positions.length / 3;
    const flex = 0.33 + origin.y * 0.2;
    // A cupped blade with a visible central ridge and a fine pointed end.
    const outline = [
      [0, 0, 0, 0.85],
      [0.28, 0.85, 0.03, 0.93],
      [0.65, 1, 0, 1.02],
      [1, 0, -0.04, 1.06],
      [0.66, -0.91, 0, 0.91],
      [0.28, -0.8, 0.03, 0.9],
      [0.45, 0, 0.13, 1.07],
    ];
    for (const [f, side, fold, shade] of outline) {
      const point = origin
        .clone()
        .addScaledVector(along, f * length)
        .addScaledVector(across, side * width);
      point.y += drop * f + length * fold;
      vertex(point, tone, shade, flex * (0.86 + 0.22 * f));
    }
    for (let i = 0; i < 6; i++)
      indices.push(first + 6, first + ((i + 1) % 6), first + i);
  }

  function blossom(center, radius) {
    const flex = 0.36 + center.y * 0.2;
    const phase = rand(0, Math.PI * 2),
      tilt = rand(-0.42, 0.45);
    const tint = petalShadow.clone().lerp(petalLight, rand(0.34, 0.96));
    const first = positions.length / 3;
    vertex(center, pollen, 1, flex);
    // Five shallow, rounded petals with a warmer center.
    for (let i = 0; i < 25; i++) {
      const a = phase + (i * Math.PI * 2) / 25;
      const r = radius * [0.47, 0.91, 1, 0.92, 0.55][i % 5];
      const point = center
        .clone()
        .add(
          V(Math.cos(a) * r, r * (0.24 + tilt * Math.sin(a)), Math.sin(a) * r),
        );
      vertex(point, tint, 0.96 + (r / radius) * 0.08, flex);
      indices.push(first, first + 1 + ((i + 1) % 25), first + 1 + i);
    }
  }

  function spray(start, end, birch) {
    const mid = start.clone().lerp(end, 0.48);
    mid.y += birch ? 0.068 : -0.026;
    const radius = birch ? 0.009 : 0.012;
    twig(limbs, bark, start, mid, radius, radius * 0.62, 5);
    twig(limbs, bark, mid, end, radius * 0.62, 0.003, 4);
    const heading = Math.atan2(end.z - start.z, end.x - start.x);
    const pairs = birch ? 10 : 8;
    for (let k = 0; k < pairs; k++) {
      const t = 0.08 + (0.9 * k) / (pairs - 1);
      const joint = (t < 0.48 ? start : mid)
        .clone()
        .lerp(t < 0.48 ? mid : end, t < 0.48 ? t / 0.48 : (t - 0.48) / 0.52);
      for (const sign of [-1, 1]) {
        const a = heading + sign * rand(0.45, 1.43);
        const len = birch ? rand(0.072, 0.126) : rand(0.076, 0.135);
        leaf(
          joint,
          a,
          len,
          len * (birch ? 0.28 : 0.35),
          rand(-0.052, 0.016),
          birch,
        );
      }
    }
    if (!birch && rand() < 0.72) {
      const spur = end.clone().add(V(0, 0.055, 0));
      twig(limbs, bark, end, spur, 0.003, 0.002, 4);
      for (let i = 0; i < 3; i++) {
        const a = heading + i * 2.094;
        const flower = spur
          .clone()
          .add(V(0.035 * Math.cos(a), i * 0.008, 0.035 * Math.sin(a)));
        blossom(flower, rand(0.032, 0.049));
      }
    }
  }

  function silverLimb(start, end, bottom, top) {
    twig(limbs, silverBark, start, end, bottom, top, 9);
    const up = end.clone().sub(start).normalize();
    const right = V(1, 0, 0).cross(up).normalize();
    const forward = up.clone().cross(right);
    const count = Math.ceil(start.distanceTo(end) * 13);
    for (let k = 0; k < count; k++) {
      const t = rand(0.03, 0.95),
        angle = rand(0, Math.PI * 2);
      const radius = T.MathUtils.lerp(bottom, top, t) * 1.015;
      const center = start.clone().lerp(end, t);
      const onBark = (a) =>
        center
          .clone()
          .addScaledVector(right, Math.cos(a) * radius)
          .addScaledVector(forward, Math.sin(a) * radius);
      twig(
        limbs,
        barkScar,
        onBark(angle),
        onBark(angle + rand(0.24, 0.53)),
        0.0043,
        0.0021,
        4,
      );
    }
  }

  function crabapple(x, z) {
    const root = V(x, height(x, z), z),
      fork = root.clone().add(V(-0.09, 0.58, 0.02));
    const bend = root
      .clone()
      .lerp(fork, 0.5)
      .add(V(0.055, 0, -0.025));
    twig(limbs, bark, root, bend, 0.081, 0.061, 9);
    twig(limbs, bark, bend, fork, 0.061, 0.051, 9);
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4 + 0.2;
      const high = j === 2;
      const elbow = fork
        .clone()
        .add(V(Math.cos(a) * 0.19, high ? 0.44 : 0.31, Math.sin(a) * 0.2));
      const arm = elbow
        .clone()
        .add(V(Math.cos(a) * 0.17, high ? 0.37 : 0.24, Math.sin(a) * 0.17));
      twig(limbs, bark, fork, elbow, 0.041, 0.029, 8);
      twig(limbs, bark, elbow, arm, 0.03, 0.019, 7);
      for (let k = 0; k < 3; k++) {
        const aa = a + (k - 1) * 1.12 + rand(-0.26, 0.26);
        const from = elbow.clone().lerp(arm, 0.32 + k * 0.32);
        const crown = from
          .clone()
          .add(V(Math.cos(aa) * 0.2, rand(0.19, 0.29), Math.sin(aa) * 0.2));
        twig(limbs, bark, from, crown, 0.02, 0.011, 6);
        for (let m = 0; m < 5; m++) {
          const direction = aa + (m - 2) * 0.7;
          const reach = rand(0.17, 0.33);
          const tip = crown
            .clone()
            .add(
              V(
                Math.cos(direction) * reach,
                rand(0.1, 0.26),
                Math.sin(direction) * reach,
              ),
            );
          spray(from.clone().lerp(crown, 0.57 + m * 0.1), tip, false);
        }
      }
    }
  }

  function birchTree(x, z) {
    const base = V(x, height(x, z), z);
    for (const [lean, crownHeight] of [
      [-0.12, 2.13],
      [0.19, 1.73],
    ]) {
      const joints = [
        base.clone(),
        base.clone().add(V(lean * 0.31, 0.64, -0.025)),
        base.clone().add(V(lean * 1.18, crownHeight * 0.68, 0.04)),
        base.clone().add(V(lean * 1.8, crownHeight, -0.04)),
      ];
      for (let k = 0; k < 3; k++)
        silverLimb(
          joints[k],
          joints[k + 1],
          [0.053, 0.039, 0.02][k],
          [0.039, 0.02, 0.006][k],
        );
      for (let k = 0; k < 11; k++) {
        const t = (k + 0.7) / 12;
        const onLeader =
          t < 0.6
            ? joints[1].clone().lerp(joints[2], t / 0.6)
            : joints[2].clone().lerp(joints[3], (t - 0.6) / 0.4);
        const a = k * 2.4 + lean * 5;
        const reach = (0.47 - 0.25 * t) * rand(0.8, 1.12);
        const tip = onLeader
          .clone()
          .add(
            V(Math.cos(a) * reach, 0.17 + rand(0, 0.17), Math.sin(a) * reach),
          );
        twig(limbs, bark, onLeader, tip, 0.015 - 0.006 * t, 0.006, 6);
        for (let m = 0; m < 5; m++) {
          const aa = a + (m - 2) * 0.54;
          const total = reach * rand(0.68, 0.99);
          const start = onLeader.clone().lerp(tip, 0.43 + m * 0.13);
          const end = start
            .clone()
            .add(
              V(Math.cos(aa) * total, rand(-0.18, 0.1), Math.sin(aa) * total),
            );
          spray(start, end, true);
        }
      }
    }
  }

  crabapple(-3.62, -1.28);
  birchTree(3.4, -2.91);
  batch(limbs);
  scene.add(limbs);
  const crown = mesh(
    scene,
    geometry(positions, colors, indices, sway),
    windMaterial(
      mat(0xffffff, { vertexColors: true, side: T.DoubleSide }),
      0.082,
    ),
  );
  crown.material.shadowSide = T.DoubleSide;
}
