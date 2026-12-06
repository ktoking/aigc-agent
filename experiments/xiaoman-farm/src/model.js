import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

let seed = 81279;
export function rand(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return a + ((b - a) * seed) / 4294967296;
}
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const color = (c) => new T.Color(c);
export const mat = (c, opts = {}) =>
  new T.MeshStandardMaterial({ color: c, roughness: 0.92, ...opts });
const loader = new T.TextureLoader();
export function surface(name, tint, rx, ry, strength = 0.65) {
  function load(type) {
    const map = loader.load(
      import.meta.env.BASE_URL + "textures/" + name + "-" + type + ".webp",
    );
    map.colorSpace = type === "color" ? T.SRGBColorSpace : T.NoColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(rx, ry);
    map.anisotropy = 4;
    return map;
  }
  return mat(tint, {
    map: load("color"),
    normalMap: load("normal"),
    normalScale: new T.Vector2(strength, strength),
  });
}
export function mesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 16, 12);
export function box(p, m, x, y, z, w, h, d) {
  const a = mesh(p, cube, m, x, y, z);
  a.scale.set(w, h, d);
  return a;
}
export function oval(p, m, x, y, z, w, h, d) {
  const a = mesh(p, sphere, m, x, y, z);
  a.scale.set(w, h, d);
  return a;
}
export function beam(p, m, from, to, width, depth = width) {
  const a = from.clone().add(to).multiplyScalar(0.5);
  const b = box(p, m, a.x, a.y, a.z, width, from.distanceTo(to), depth);
  b.quaternion.setFromUnitVectors(V(0, 1, 0), to.clone().sub(from).normalize());
  return b;
}
export function twig(p, m, a, b, r1, r2, n = 8) {
  const mid = a.clone().lerp(b, 0.5);
  const o = mesh(
    p,
    new T.CylinderGeometry(r2, r1, a.distanceTo(b), n),
    m,
    mid.x,
    mid.y,
    mid.z,
  );
  o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  return o;
}
// Bake stationary parts into one draw per material, retaining the local origin for animation.
export function batch(root) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    grouped = new Map();
  root.traverse((o) => {
    if (o.isMesh) {
      const geom = o.geometry.index
        ? o.geometry.toNonIndexed()
        : o.geometry.clone();
      geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      const key =
        o.material.uuid + "|" + Object.keys(geom.attributes).sort().join(",");
      if (!grouped.has(key))
        grouped.set(key, { material: o.material, items: [] });
      grouped.get(key).items.push(geom);
    }
  });
  root.clear();
  for (const { material, items } of grouped.values()) {
    mesh(root, mergeGeometries(items), material);
    items.forEach((g) => g.dispose());
  }
  return root;
}
// A low-resolution map covers only the pasture. RG records signed blade lean,
// B records how much a spot has been grazed. Footprints spring back well before grass regrows.
const pastureSize = 64,
  pastureSpan = 4,
  pastureMinX = 0.65,
  pastureMinZ = -0.42;
const pastureBytes = new Uint8Array(pastureSize * pastureSize * 4);
const pastureState = new Float32Array(pastureSize * pastureSize * 3);
for (let i = 0; i < pastureBytes.length; i += 4) {
  pastureBytes[i] = pastureBytes[i + 1] = 128;
  pastureBytes[i + 3] = 255;
}
const pastureMap = new T.DataTexture(pastureBytes, pastureSize, pastureSize);
pastureMap.minFilter = pastureMap.magFilter = T.LinearFilter;
pastureMap.needsUpdate = true;

export function touchPasture(x, z, heading, travel, bite, dt) {
  const cos = Math.cos(heading),
    sin = Math.sin(heading);
  const gx = ((x - pastureMinX) * pastureSize) / pastureSpan - 0.5;
  const gz = ((z - pastureMinZ) * pastureSize) / pastureSpan - 0.5;
  const radius = bite ? 0.19 : 0.43;
  const gridRadius = Math.ceil((radius * pastureSize) / pastureSpan);
  const spread = pastureSpan / pastureSize;
  for (
    let j = Math.max(0, Math.floor(gz) - gridRadius);
    j <= Math.min(pastureSize - 1, Math.ceil(gz) + gridRadius);
    j++
  ) {
    for (
      let i = Math.max(0, Math.floor(gx) - gridRadius);
      i <= Math.min(pastureSize - 1, Math.ceil(gx) + gridRadius);
      i++
    ) {
      const dx = (i - gx) * spread,
        dz = (j - gz) * spread;
      const along = dx * cos - dz * sin,
        across = dx * sin + dz * cos;
      const distance = bite
        ? (dx * dx + dz * dz) / (radius * radius)
        : (along * along) / (radius * radius) +
          (across * across) / (0.31 * 0.31);
      if (distance >= 1) continue;
      const index = (j * pastureSize + i) * 3;
      const weight = (1 - distance) ** 2;
      if (bite) {
        pastureState[index + 2] = Math.min(
          1,
          pastureState[index + 2] + weight * dt * 2.1,
        );
      } else {
        const push = dt * (0.65 + travel * 10) * weight;
        pastureState[index] = T.MathUtils.clamp(
          pastureState[index] + (dx / radius + cos * travel * 0.57) * push,
          -1,
          1,
        );
        pastureState[index + 1] = T.MathUtils.clamp(
          pastureState[index + 1] + (dz / radius - sin * travel * 0.57) * push,
          -1,
          1,
        );
      }
    }
  }
}
let pastureElapsed = 0;
export function refreshPasture(dt) {
  pastureElapsed += dt;
  if (pastureElapsed < 1 / 24) return;
  const spring = Math.exp(-pastureElapsed * 1.8),
    regrow = Math.exp(-pastureElapsed / 48);
  let dirty = false;
  for (let i = 0, j = 0; i < pastureState.length; i += 3, j += 4) {
    const x = Math.round(128 + 127 * (pastureState[i] *= spring));
    const z = Math.round(128 + 127 * (pastureState[i + 1] *= spring));
    const crop = Math.round(255 * (pastureState[i + 2] *= regrow));
    dirty ||=
      x !== pastureBytes[j] ||
      z !== pastureBytes[j + 1] ||
      crop !== pastureBytes[j + 2];
    pastureBytes[j] = x;
    pastureBytes[j + 1] = z;
    pastureBytes[j + 2] = crop;
  }
  pastureElapsed = 0;
  if (dirty) pastureMap.needsUpdate = true;
}
export const windTime = { value: 0 };
export function windMaterial(material, factor, pasture = false) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = windTime;
    if (pasture) shader.uniforms.pastureMap = { value: pastureMap };
    shader.vertexShader =
      (pasture ? "uniform sampler2D pastureMap;\n" : "") +
      "uniform float windTime; attribute float sway;\n" +
      shader.vertexShader;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <beginnormal_vertex>",
        `
        #include <beginnormal_vertex>
        vec3 site = (modelMatrix * vec4(position, 1.0)).xyz;
        float phase = site.x * .94 + site.z * .53 - windTime * 1.9;
        float gust = pow(.5 + .5 * sin(phase + .23*sin(site.z*1.8 - windTime*.51)), 3.);
        ${
          pasture
            ? `vec3 contact = texture2D(pastureMap, (site.xz - vec2(${pastureMinX}, ${pastureMinZ})) / ${pastureSpan.toFixed(1)}).rgb;
        vec2 pushed = (contact.rg - vec2(128.0/255.0)) * 2.0;
        objectNormal.y -= .50 * sway * dot(objectNormal.xz, pushed);`
            : ""
        }
        float flex = (.18 + .82 * gust) * ${factor.toFixed(3)} * sway;
        // Tilt the lighting normal along with the leaf, so the gust catches the light.
        objectNormal.y -= flex * 2.8 * (objectNormal.x + .46 * objectNormal.z);
        `,
      )
      .replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        transformed.x += flex;
        transformed.z += flex * .46 + sway * .012 * sin(phase * 2.7 + site.z * 4.);
        transformed.y -= flex * .18;
        ${
          pasture
            ? `transformed.xz += pushed * sway * .19;
        transformed.y -= sway * (.16*contact.b + .085*length(pushed));`
            : ""
        }
        `,
      );
  };
  material.customProgramCacheKey = () => `${factor}:${pasture}`;
  return material;
}
export function geometry(pos, col, idx, sway) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  if (col) g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  if (sway) g.setAttribute("sway", new T.Float32BufferAttribute(sway, 1));
  if (idx) g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export const beds = Array.from({ length: 6 }, (_, i) => ({
  x: -2.85 + (i % 3) * 1.56,
  z: 0.52 + Math.floor(i / 3) * 1.77,
}));
export const pond = { x: 2.38, z: -1.45 };
export function pondRadius(a) {
  return 1 + 0.1 * Math.sin(3 * a + 0.7) + 0.055 * Math.sin(5 * a - 1);
}
export function pondDistance(x, z) {
  const dx = (x - pond.x) / 1.31,
    dz = (z - pond.z) / 1.02;
  return Math.hypot(dx, dz) / pondRadius(Math.atan2(dz, dx));
}
// Compact mounds leave the cottage threshold, vegetable beds and waterline level.
function mound(x, z, cx, cz, sx, sz, rise) {
  const u = (x - cx) / sx,
    v = (z - cz) / sz;
  const rim = Math.max(0, 1 - u * u - v * v);
  return rise * rim * rim;
}
export function height(x, z) {
  const d = pondDistance(x, z);
  return (
    0.023 * Math.sin(x * 2 + z) * Math.cos(z * 1.7) -
    0.3 * T.MathUtils.clamp((1.12 - d) * 4, 0, 1) +
    mound(x, z, 2.1, 1.92, 1.08, 1.43, 0.26) +
    mound(x, z, 3.11, 0.8, 0.85, 0.81, 0.17) +
    mound(x, z, -1.55, 3.42, 1.64, 0.35, 0.11) +
    mound(x, z, -3.8, -0.75, 0.42, 0.92, 0.14)
  );
}
export function onBed(x, z, margin = 0) {
  return beds.some(
    (b) =>
      Math.abs(x - b.x) < 0.66 + margin && Math.abs(z - b.z) < 0.74 + margin,
  );
}
