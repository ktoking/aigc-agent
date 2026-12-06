import * as T from "three";
import {
  V,
  mat,
  rand,
  mesh,
  oval,
  box,
  twig,
  batch,
  color,
  pondDistance,
  height,
  touchPasture,
  refreshPasture,
} from "./model.js";

const hoof = mat(0x494039),
  face = mat(0xa69682),
  nose = mat(0x625752),
  iris = mat(0x302c24);
const innerEar = mat(0xb39285),
  white = mat(0xe2dcc3),
  straw = mat(0xb99954);
const mouthGrass = mat(0x788353);
function fleece() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 256;
  const ctx = tile.getContext("2d");
  ctx.fillStyle = "#aaa";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6800; i++) {
    const x = rand(0, 256),
      y = rand(0, 256),
      r = rand(0.9, 4.2),
      shade = Math.floor(rand(90, 190));
    ctx.strokeStyle = "rgb(" + shade + "," + shade + "," + shade + ")";
    ctx.lineWidth = rand(0.5, 1.9);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, rand(2.2, 5.7));
    ctx.stroke();
  }
  const map = new T.CanvasTexture(tile);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(1.8, 1.3);
  return mat(0xffffff, { bumpMap: map, bumpScale: 0.025, vertexColors: true });
}
const wool = fleece();
function coat(group, x, y, z, sx, sy, sz) {
  const g = new T.SphereGeometry(1, 64, 44),
    p = g.attributes.position,
    cs = [];
  const cream = color(0xe8dfca),
    shade = color(0x9d8f79);
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i),
      b = p.getY(i),
      d = p.getZ(i);
    const locks =
      Math.sin(23 * a + 1.7 * Math.cos(13 * d)) *
      Math.sin(18 * b + 1.5 * Math.sin(12 * a)) *
      Math.cos(19 * d + 0.7 * Math.sin(13 * b));
    const curl =
        0.035 * locks +
        0.013 * Math.sin(a * 42 + b * 33) * Math.cos(d * 39 - b * 18),
      volume = 1 + curl;
    const taper = 1 - 0.19 * Math.max(a, 0) + 0.05 * Math.cos(a * 4.8);
    const shoulder =
      0.12 * Math.exp(-Math.pow((a - 0.45) * 3.1, 2)) -
      0.055 * Math.exp(-a * a * 12);
    p.setXYZ(
      i,
      a * sx * volume,
      sy * (b * volume * taper + shoulder - 0.065 * a),
      sz * d * volume * taper,
    );
    const cc = shade.clone().lerp(cream, 0.63 + b * 0.19 + locks * 0.055);
    cs.push(cc.r, cc.g, cc.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(cs, 3));
  g.computeVertexNormals();
  mesh(group, g, wool, x, y, z);
}
function animal(scene, i, x, z, angle) {
  const root = new T.Group();
  root.name = "sheep-" + i;
  scene.add(root);
  root.position.set(x, height(x, z), z);
  root.rotation.y = angle;
  root.scale.setScalar([1, 0.91, 0.8][i]);
  const body = new T.Group(),
    head = new T.Group(),
    legs = [];
  root.add(body);
  body.add(head);
  const torso = new T.Group();
  body.add(torso);
  coat(torso, -0.045, 0.5, 0, 0.435, 0.272, 0.253);
  coat(torso, -0.386, 0.421, 0, 0.115, 0.187, 0.093);
  batch(torso);
  head.position.set(0.255, 0.557, 0);
  oval(head, face, 0.119, 0.012, 0, 0.188, 0.145, 0.122).rotation.z = -0.37;
  oval(head, face, 0.242, -0.072, 0, 0.143, 0.098, 0.094).rotation.z = -0.49;
  oval(head, nose, 0.346, -0.122, 0, 0.053, 0.048, 0.071).rotation.z = -0.28;
  coat(head, 0.086, 0.105, 0, 0.141, 0.095, 0.125);
  for (const side of [-1, 1]) {
    const ear = oval(
      head,
      face,
      0.055,
      0.039,
      side * 0.145,
      0.066,
      0.033,
      0.112,
    );
    ear.rotation.x = side * 0.35;
    ear.rotation.y = side * -0.5;
    const inside = oval(
      head,
      innerEar,
      0.062,
      0.048,
      side * 0.167,
      0.045,
      0.02,
      0.072,
    );
    inside.rotation.copy(ear.rotation);
    oval(head, iris, 0.205, 0.017, side * 0.096, 0.024, 0.021, 0.01);
    oval(head, white, 0.211, 0.024, side * 0.104, 0.006, 0.006, 0.003);
    oval(head, hoof, 0.371, -0.113, side * 0.041, 0.012, 0.01, 0.012);
  }
  batch(head);
  const jaw = new T.Group(),
    mouthful = new T.Group();
  head.add(jaw);
  jaw.position.set(0.223, -0.104, 0);
  oval(jaw, face, 0.059, -0.026, 0, 0.099, 0.047, 0.077).rotation.z = -0.27;
  jaw.add(mouthful);
  for (let blade = 0; blade < 4; blade++) {
    const spread = (blade - 1.5) * 0.028;
    twig(
      mouthful,
      mouthGrass,
      V(0.105, -0.037, spread * 0.22),
      V(0.17, -0.073 - Math.abs(spread) * 0.5, spread),
      0.009,
      0.002,
      4,
    );
  }
  batch(mouthful);
  mouthful.visible = false;
  for (const a of [-1, 1])
    for (const s of [-1, 1]) {
      const leg = new T.Group();
      leg.position.set(a * 0.256, 0.398, s * 0.142);
      body.add(leg);
      const knee = V(a < 0 ? -0.045 : 0.012, -0.156, 0),
        ankle = V(a < 0 ? -0.006 : 0.02, -0.324, 0);
      twig(leg, white, V(0, 0, 0), knee, 0.064, 0.043, 10);
      twig(leg, face, knee, ankle, 0.042, 0.028, 10);
      oval(leg, hoof, ankle.x + 0.018, -0.348, 0, 0.054, 0.043, 0.037);
      batch(leg);
      legs.push(leg);
    }
  return {
    root,
    head,
    body,
    jaw,
    mouthful,
    legs,
    id: i,
    angle,
    tx: x,
    tz: z,
    rest: 3 + i,
    pace: 0,
    phase: i * 1.8,
    mode: "graze",
    fedUntil: -1,
    speed: 0,
    order: 0,
  };
}
const clamp = T.MathUtils.clamp;
export function inPasture(x, z) {
  return (
    x >= 1.15 &&
    x <= 3.83 &&
    z >= -0.05 &&
    z <= 3.19 &&
    pondDistance(x, z) > 1.3
  );
}
function destination(s, x, z, mode) {
  s.tx = clamp(x, 1.22, 3.73);
  s.tz = clamp(z, 0.12, 3.12);
  if (!inPasture(s.tx, s.tz)) s.tz = Math.max(s.tz, 0.55);
  s.mode = mode;
  s.rest = 0;
  s.order = 5;
}
export function flock(scene) {
  const sheep = [
    animal(scene, 0, 2.63, 1.86, -0.4),
    animal(scene, 1, 1.79, 0.7, -1.07),
    animal(scene, 2, 3.14, 0.62, -2.65),
  ];
  const hay = new T.Group();
  scene.add(hay);
  for (let i = 0; i < 32; i++) {
    const stalk = box(
      hay,
      straw,
      rand(-0.125, 0.125),
      rand(0.03, 0.095),
      rand(-0.12, 0.12),
      0.014,
      0.012,
      rand(0.14, 0.28),
    );
    stalk.rotation.y = rand(0, 6);
  }
  batch(hay);
  hay.visible = false;
  let hayTime = -20;
  const muzzle = new T.Vector3();
  function feed(s, t) {
    hay.position.copy(s.root.position);
    hay.position.x += Math.cos(s.angle) * 0.38;
    hay.position.z -= Math.sin(s.angle) * 0.38;
    hay.position.y = height(hay.position.x, hay.position.z);
    hay.visible = true;
    hayTime = t;
    s.fedUntil = t + 22;
    s.rest = 3;
    s.mode = "feed";
    s.tx = s.root.position.x;
    s.tz = s.root.position.z;
  }
  function call(x, z) {
    sheep.forEach((s, i) => {
      const a = i * 2.094 + 0.5;
      destination(s, x + Math.cos(a) * 0.45, z + Math.sin(a) * 0.45, "herd");
    });
  }
  function update(dt, t) {
    if (t - hayTime > 3) hay.visible = false;
    for (const s of sheep) {
      const p = s.root.position,
        dx = s.tx - p.x,
        dz = s.tz - p.z,
        dist = Math.hypot(dx, dz);
      s.order -= dt;
      let moving = dist > 0.13 && s.rest <= 0;
      if (moving) {
        let vx = dx / dist,
          vz = dz / dist;
        for (const o of sheep) {
          if (o === s) continue;
          const xx = p.x - o.root.position.x,
            zz = p.z - o.root.position.z,
            d = Math.hypot(xx, zz);
          if (d < 0.68 && d > 0.001) {
            const force = (0.68 - d) * 2.2;
            vx += (xx / d) * force;
            vz += (zz / d) * force;
          }
        }
        const want = Math.atan2(-vz, vx),
          diff = Math.atan2(Math.sin(want - s.angle), Math.cos(want - s.angle));
        s.angle += clamp(diff, -dt * 2.9, dt * 2.9);
        s.root.rotation.y = s.angle;
        s.speed = T.MathUtils.damp(
          s.speed,
          s.mode === "herd" ? 0.85 : 0.32,
          4,
          dt,
        );
        const step = s.speed * dt * Math.max(0.18, Math.cos(diff)),
          xx = p.x + Math.cos(s.angle) * step,
          zz = p.z - Math.sin(s.angle) * step;
        if (inPasture(xx, zz)) {
          p.x = xx;
          p.z = zz;
        } else if (s.order < 0) {
          s.tx = p.x;
          s.tz = p.z;
        }
        if (s.order < -5) {
          s.tx = p.x;
          s.tz = p.z;
        }
      } else {
        if (s.rest <= 0) {
          s.mode = "graze";
          s.rest = rand(2.5, 8);
        }
        s.rest -= dt;
        s.speed = T.MathUtils.damp(s.speed, 0, 7, dt);
        if (s.rest <= 0)
          destination(s, rand(1.4, 3.65), rand(0.45, 3.04), "wander");
      }
      s.pace += dt * s.speed * 14;
      for (let j = 0; j < 4; j++)
        s.legs[j].rotation.z =
          Math.sin(s.pace + (j === 0 || j === 3 ? 0 : Math.PI)) *
          0.49 *
          Math.min(1, s.speed * 2.8);
      const west = Math.cos(s.angle),
        north = -Math.sin(s.angle);
      p.y = height(p.x, p.z);
      // Fit the torso to both slopes so the planted hooves follow the bank.
      const rise =
        height(p.x + west * 0.24, p.z + north * 0.24) -
        height(p.x - west * 0.24, p.z - north * 0.24);
      const roll =
        height(p.x - north * 0.16, p.z + west * 0.16) -
        height(p.x + north * 0.16, p.z - west * 0.16);
      s.body.rotation.z = Math.atan2(rise, 0.48);
      s.body.rotation.x = -Math.atan2(roll, 0.32);
      s.body.position.y =
        0.003 * Math.sin(t * 2 + s.phase) +
        s.speed * 0.009 * Math.cos(s.pace * 2);

      // Alternating bite and chewing bouts keep the lips in the grass long enough to crop it.
      const eatingHay = s.mode === "feed";
      const forage = 0.5 + 0.5 * Math.sin(t * 1.16 + s.phase + 1.1);
      const grazing = !moving && (eatingHay || forage > 0.2);
      const bite = 0.5 + 0.5 * Math.sin(t * 8.5 + s.phase);
      const tilt = grazing
        ? -0.99 - 0.08 * bite
        : moving
          ? 0.032 * Math.sin(s.pace)
          : -0.23;
      s.head.rotation.z = T.MathUtils.damp(s.head.rotation.z, tilt, 5.5, dt);
      s.head.position.y = 0.557 + Math.min(0, s.head.rotation.z) * 0.112;
      s.head.rotation.y = grazing
        ? 0.2 * Math.sin(t * 1.9 + s.phase)
        : 0.11 * Math.sin(t * 0.8 + s.phase);
      s.jaw.rotation.z = moving ? 0 : -0.15 * bite;
      s.jaw.position.z = moving ? 0 : 0.012 * Math.sin(t * 8.5 + s.phase);
      s.head.localToWorld(muzzle.set(0.354, -0.148, 0));
      const grassContact =
        grazing && !eatingHay && muzzle.y - height(muzzle.x, muzzle.z) < 0.175;
      if (grassContact)
        touchPasture(
          muzzle.x,
          muzzle.z,
          s.angle,
          0,
          true,
          dt * (0.4 + 0.6 * bite),
        );
      s.mouthful.visible = grassContact && bite > 0.42;
      touchPasture(p.x, p.z, s.angle, s.speed, false, dt);
    }
    refreshPasture(dt);
  }
  return { sheep, feed, call, update };
}
