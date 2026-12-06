import * as T from "three";
import {
  V,
  rand,
  mat,
  color,
  surface,
  mesh,
  box,
  oval,
  beam,
  twig,
  batch,
  geometry,
  beds,
  pond,
  pondDistance,
  pondRadius,
  height,
  windTime,
} from "./model.js";

const W = 4.32,
  D = 3.64;
const timber = surface("wood", 0xf9e8d1, 1.2, 0.7, 0.75),
  darkWood = mat(0x514435),
  endWood = mat(0x9c8964);
const stone = mat(0x898779),
  stoneLight = mat(0xaaa38c),
  dark = mat(0x333b35);
const roughRock = new T.IcosahedronGeometry(1, 0);
function rock(group, x, y, z, sx, sy, sz, m = stone) {
  const r = mesh(group, roughRock, m, x, y, z);
  r.scale.set(sx, sy, sz);
  r.rotation.y = rand(0, 6.28);
  return r;
}
function point(x, z) {
  const ax = Math.abs(x),
    az = Math.abs(z),
    r = 0.28;
  if (ax > W - r && az > D - r) {
    const u = ax - W + r,
      v = az - D + r,
      k = Math.max(u, v) / Math.hypot(u, v);
    x = Math.sign(x) * (W - r + u * k);
    z = Math.sign(z) * (D - r + v * k);
  }
  return [x, z];
}
function terrain(group) {
  const nx = 110,
    nz = 94,
    p = [],
    uv = [],
    idx = [],
    ring = [];
  function id(i, j) {
    return j * (nx + 1) + i;
  }
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const [x, z] = point(((i / nx) * 2 - 1) * W, ((j / nz) * 2 - 1) * D);
      p.push(x, height(x, z), z);
      uv.push(x / 3, z / 3);
      if (i < nx && j < nz)
        idx.push(
          id(i, j),
          id(i, j + 1),
          id(i + 1, j),
          id(i + 1, j),
          id(i, j + 1),
          id(i + 1, j + 1),
        );
    }
  const top = geometry(p, null, idx);
  top.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const s = surface("grass", 0xb2c7b3, 1.7, 1.7, 0.4);
  const groundSurface = mesh(group, top, s);
  for (let i = 0; i <= nx; i++) ring.push(id(i, 0));
  for (let j = 1; j <= nz; j++) ring.push(id(nx, j));
  for (let i = nx - 1; i >= 0; i--) ring.push(id(i, nz));
  for (let j = nz - 1; j >= 0; j--) ring.push(id(0, j));
  ring.push(ring[0]);
  const sides = [],
    suv = [],
    si = [],
    sc = [];
  let dist = 0;
  const strata = [
    [0, 1, 0x688047],
    [-0.062, 1.001, 0x777349],
    [-0.12, 0.999, 0xc4a47a],
    [-0.59, 0.994, 0xa58c71],
    [-0.73, 0.986, 0x89725a],
    [-0.78, 0.977, 0x6c5d50],
  ];
  ring.forEach((index, k) => {
    const [x, y, z] = p.slice(index * 3, index * 3 + 3);
    if (k) {
      const last = ring[k - 1] * 3;
      dist += Math.hypot(x - p[last], z - p[last + 2]);
    }
    strata.forEach(([level, scale, tint], l) => {
      sides.push(
        x * scale,
        y + level + (0.008 * Math.sin(x * 7 + z * 2) * l) / 5,
        z * scale,
      );
      suv.push(dist / 2.8, level / 1.6 + 0.9);
      const c = color(tint);
      sc.push(c.r, c.g, c.b);
      const a = k * strata.length + l;
      if (k < ring.length - 1 && l < strata.length - 1)
        si.push(
          a,
          a + strata.length,
          a + 1,
          a + 1,
          a + strata.length,
          a + strata.length + 1,
        );
    });
  });
  const edge = geometry(sides, sc, si);
  edge.setAttribute("uv", new T.Float32BufferAttribute(suv, 2));
  const earth = surface("earth", 0xffffff, 1, 1);
  earth.vertexColors = true;
  earth.side = T.DoubleSide;
  mesh(group, edge, earth);
  return groundSurface;
}
// A thin mineral wash brightens the sun-facing materials while the original
// photographs still supply stone joints, wood grain and kiln variation.
function cottageFinish(texture, pigment, coverage, repeatX, repeatY, relief) {
  const material = surface(texture, 0xffffff, repeatX, repeatY, relief);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.finishPigment = { value: color(pigment) };
    shader.uniforms.finishCoverage = { value: coverage };
    shader.fragmentShader =
      `uniform vec3 finishPigment;
      uniform float finishCoverage;
      ` +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
      float grain = sqrt(max(dot(diffuseColor.rgb, vec3(.213,.715,.072)),0.));
      vec3 pigment = finishPigment * (.55 + .94 * grain);
      diffuseColor.rgb = mix(diffuseColor.rgb, pigment, finishCoverage);`,
      );
  };
  return material;
}

function cottage(group) {
  const h = new T.Group();
  group.add(h);
  h.position.set(-1.78, 0.005, -2.08);
  h.rotation.y = -0.045;
  const wall = cottageFinish("wall", 0xfff2cc, 0.86, 1.12, 0.92, 0.46);
  const roof = cottageFinish("roof", 0xd29978, 0.71, 1.15, 0.87, 0.24);
  const ash = cottageFinish("wall", 0xb7ad94, 0.46, 1.4, 0.55, 0.64);
  const cedar = cottageFinish("wood", 0xb59a72, 0.75, 1.2, 0.7, 0.48);
  const sage = cottageFinish("wood", 0x92b7a6, 0.9, 0.6, 1, 0.58);
  const pale = mat(0xe7ddc1),
    iron = mat(0x525851);
  const glass = mat(0x96b7bc, { metalness: 0.08, roughness: 0.21 });
  const linen = mat(0xd6ceb1),
    sandstone = mat(0xccbca1);
  box(h, ash, 0, 0.13, 0, 2.46, 0.26, 1.67);
  box(h, wall, 0, 0.79, 0, 2.38, 1.32, 1.56);
  // Plastered gables and a timber ridge under the two tiled roof planes.
  const rise = 0.81,
    half = 0.98,
    ridge = 2.23,
    eave = ridge - rise;
  // Continuous rolls run down the pitch. Each course ends in a thicker,
  // lower-facing edge that shades the head of the following course.
  const tilePositions = [],
    tileColors = [],
    tileUV = [],
    tileIndices = [];
  const columns = 22,
    courses = 6,
    width = 2.82,
    slices = 10;
  for (let row = 0; row < courses; row++) {
    for (let column = 0; column < columns; column++) {
      const kiln =
        Math.sin(column * 7.31 + row * 2.91) * Math.cos(row * 0.81 - column);
      const base = tilePositions.length / 3;
      const reaches = [0, 0.84, 1, 1, 1];
      for (let strip = 0; strip < reaches.length; strip++) {
        const t = reaches[strip];
        const down = (row + t) / courses;
        for (let i = 0; i <= slices; i++) {
          const u = i / slices;
          const ridgeProfile = Math.pow(
            (1 + Math.cos((u - 0.23) * 2 * Math.PI)) / 2,
            1.65,
          );
          const x = ((column + u) / columns - 0.5) * width;
          const lip = strip === 4;
          const y =
            ridge -
            down * rise +
            0.025 +
            ridgeProfile * 0.038 +
            t * 0.014 -
            (lip ? 0.024 : 0);
          tilePositions.push(x, y, down * half + 0.014);
          const tone = (0.97 + kiln * 0.068) * (lip ? 0.77 : 1);
          tileColors.push(
            tone,
            tone * (1 - kiln * 0.018),
            tone * (1 - kiln * 0.026),
          );
          tileUV.push((column + u) / columns, 1 - down);
          if (i < slices && (strip < 2 || strip === 3)) {
            const start = base + strip * (slices + 1) + i,
              next = start + slices + 1;
            tileIndices.push(start, next, start + 1, start + 1, next, next + 1);
          }
        }
      }
    }
  }
  const pantiles = geometry(tilePositions, tileColors, tileIndices);
  pantiles.setAttribute("uv", new T.Float32BufferAttribute(tileUV, 2));
  roof.vertexColors = true;
  for (const sign of [-1, 1]) {
    const face = new T.Shape();
    face.moveTo(-0.78, 0);
    face.lineTo(0.78, 0);
    face.lineTo(0, 0.68);
    face.closePath();
    const g = new T.ShapeGeometry(face),
      m = mesh(h, g, pale, sign * 1.194, 1.44, 0);
    m.rotation.y = (sign * Math.PI) / 2;
    // Slatted attic vents sit flush with the limewashed gable ends.
    const vent = new T.Group();
    h.add(vent);
    vent.position.set(sign * 1.2, 1.7, 0);
    vent.rotation.y = m.rotation.y;
    box(vent, cedar, 0, 0, 0.01, 0.28, 0.27, 0.036);
    box(vent, iron, 0, 0, 0.031, 0.215, 0.207, 0.012);
    for (let slat = 0; slat < 4; slat++)
      box(
        vent,
        sage,
        0,
        -0.073 + slat * 0.048,
        0.046,
        0.21,
        0.03,
        0.024,
      ).rotation.x = 0.32;
    const slope = mesh(h, pantiles, roof);
    if (sign < 0) slope.rotation.y = Math.PI;
    box(h, cedar, 0, eave - 0.015, sign * 0.986, 2.84, 0.075, 0.075);
    for (const x of [-1.39, 1.39])
      beam(
        h,
        cedar,
        V(x, eave, sign * 0.99),
        V(x, ridge + 0.005, 0),
        0.079,
        0.095,
      );
  }
  for (let i = 0; i < 25; i++)
    twig(
      h,
      matCap,
      V(-1.42 + i * 0.115, ridge + 0.038, 0),
      V(-1.295 + i * 0.115, ridge + 0.04, 0),
      0.085,
      0.079,
      12,
    );
  for (const x of [-1.05, -0.73, -0.34, 0.05, 0.44, 0.84, 1.1])
    box(h, cedar, x, 1.38, 0.86, 0.069, 0.12, 0.3);
  box(h, ash, -0.68, 2.09, -0.21, 0.31, 0.92, 0.32);
  box(h, stone, -0.68, 2.56, -0.21, 0.39, 0.085, 0.4);
  box(h, dark, -0.68, 2.605, -0.21, 0.21, 0.012, 0.22);
  // Front door, lintel, hardware, framed glazing and louvered green shutters.
  box(h, cedar, -0.31, 0.64, 0.796, 0.57, 1.19, 0.085);
  box(h, sandstone, -0.31, 1.26, 0.812, 0.69, 0.095, 0.135);
  box(h, sage, -0.31, 0.64, 0.849, 0.46, 1.08, 0.045);
  box(h, cedar, -0.31, 0.945, 0.878, 0.355, 0.37, 0.022);
  box(h, glass, -0.31, 0.945, 0.893, 0.305, 0.316, 0.015);
  box(h, pale, -0.31, 0.945, 0.908, 0.018, 0.316, 0.015);
  box(h, pale, -0.31, 0.945, 0.909, 0.305, 0.018, 0.015);
  for (const y of [0.3, 0.65]) box(h, sage, -0.31, y, 0.885, 0.4, 0.041, 0.023);
  oval(h, iron, -0.16, 0.65, 0.899, 0.026, 0.026, 0.025);
  for (const y of [0.04, 0.11])
    box(h, stoneLight, -0.31, y, 0.98 - y, 0.71, 0.08, 0.37 - y);
  function window(parent, x, y, z, w = 0.5) {
    box(parent, cedar, x, y, z, w + 0.1, 0.64, 0.072);
    box(parent, glass, x, y, z + 0.04, w, 0.53, 0.032);
    // Pairs of half-drawn linen curtains catch the window light.
    for (const sign of [-1, 1])
      box(
        parent,
        linen,
        x + sign * w * 0.419,
        y,
        z + 0.062,
        w * 0.075,
        0.5,
        0.008,
      );
    box(parent, pale, x, y, z + 0.066, 0.032, 0.53, 0.025);
    box(parent, pale, x, y, z + 0.067, w, 0.035, 0.025);
    box(parent, sandstone, x, y - 0.32, z + 0.04, w + 0.19, 0.065, 0.15);
    for (const s of [-1, 1]) {
      const sx = x + s * (w * 0.5 + 0.135);
      box(parent, sage, sx, y, z, 0.17, 0.56, 0.05);
      for (let i = 0; i < 6; i++)
        box(
          parent,
          sage,
          sx,
          y - 0.22 + i * 0.085,
          z + 0.035,
          0.15,
          0.027,
          0.031,
        ).rotation.x = 0.2;
    }
  }
  window(h, 0.7, 0.83, 0.807, 0.45);
  window(h, -0.94, 0.9, 0.81, 0.22);
  const herbs = mat(0x627b4a),
    petals = mat(0xb97166);
  box(h, cedar, 0.7, 0.476, 0.945, 0.7, 0.105, 0.16);
  for (let i = 0; i < 14; i++) {
    const x = 0.4 + i * 0.045,
      yy = 0.545 + rand(0, 0.07);
    oval(h, herbs, x, yy, 0.95, 0.048, rand(0.04, 0.085), 0.042).rotation.z =
      rand(-0.75, 0.75);
    if (i % 3 === 0) oval(h, petals, x, yy + 0.05, 0.965, 0.025, 0.018, 0.025);
  }
  const side = new T.Group();
  h.add(side);
  side.rotation.y = Math.PI / 2;
  side.position.x = 1.2;
  window(side, 0, 0.79, 0, 0.46);
  const black = mat(0x56564b);
  box(h, black, 0.076, 1.06, 0.83, 0.095, 0.13, 0.11);
  box(h, mat(0xffdfa3), 0.076, 1.055, 0.89, 0.056, 0.08, 0.018);
  // Rain barrel with iron hoops, stave lid, and split logs against the wall.
  const bx = 1.4,
    bz = 0.4;
  twig(h, cedar, V(bx, 0.025, bz), V(bx, 0.51, bz), 0.2, 0.225, 18);
  for (const y of [0.11, 0.41, 0.518])
    twig(
      h,
      iron,
      V(bx, y, bz),
      V(bx, y + 0.023, bz),
      0.21 + y * 0.043,
      0.21 + y * 0.043,
      20,
    );
  twig(h, endWood, V(bx, 0.54, bz), V(bx, 0.545, bz), 0.2, 0.2, 18);
  for (let i = 0; i < 7; i++) {
    const yy = i < 4 ? 0.11 : 0.26,
      zz = -0.54 + (i % 4) * 0.14 + (i < 4 ? 0 : 0.065);
    twig(h, darkWood, V(1.16, yy, zz), V(1.56, yy, zz), 0.081, 0.09);
    twig(h, endWood, V(1.558, yy, zz), V(1.563, yy, zz), 0.073, 0.075);
  }
}
const matCap = mat(0xbd8b70);
function fence(p, a, b, count) {
  const posts = [];
  for (let i = 0; i <= count; i++) {
    const site = a.clone().lerp(b, i / count),
      hh = rand(0.64, 0.78);
    posts.push(site);
    const post = box(p, timber, site.x, hh / 2, site.z, 0.115, hh, 0.12);
    post.rotation.z = rand(-0.035, 0.035);
    const cap = box(p, endWood, site.x, hh, site.z, 0.112, 0.026, 0.122);
    cap.rotation.z = post.rotation.z;
  }
  for (let i = 0; i < count; i++)
    for (const y of [0.25, 0.51]) {
      const start = posts[i].clone(),
        end = posts[i + 1].clone();
      start.y = y;
      end.y = y + rand(-0.024, 0.024);
      beam(p, timber, start, end, 0.067, 0.098);
    }
}
function pondModel(scene, staticGroup) {
  const p = [pond.x, -0.095, pond.z],
    c = [0.15, 0.27, 0.22],
    idx = [];
  const n = 100,
    layers = 12;
  for (let j = 1; j <= layers; j++)
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n,
        r = ((pondRadius(a) * j) / layers) * 1.055;
      p.push(
        pond.x + Math.cos(a) * r * 1.31,
        -0.095,
        pond.z + Math.sin(a) * r * 1.02,
      );
      const k = j / layers;
      c.push(
        0.095 + k * k * 0.16,
        0.235 + k * k * 0.105,
        0.205 + k * k * 0.065,
      );
      const k1 = 1 + (j - 1) * n + i,
        k2 = 1 + (j - 1) * n + ((i + 1) % n);
      if (j === 1) idx.push(0, k2, k1);
      else idx.push(k1 - n, k2, k1, k1 - n, k2 - n, k2);
    }
  // Render the opposite bank from a mirrored orthographic camera. Only the ripples
  // need a full-rate update while the viewer is stationary.
  const reflected = new T.WebGLRenderTarget(512, 384, {
    type: T.HalfFloatType,
  });
  const mirror = new T.OrthographicCamera(),
    project = new T.Matrix4(),
    look = new T.Vector3();
  const water = new T.ShaderMaterial({
    vertexColors: true,
    uniforms: {
      uTime: windTime,
      mirrorMap: { value: reflected.texture },
      project: { value: project },
    },
    vertexShader: `
 uniform mat4 project;varying vec4 lookup;varying vec3 tint;varying vec2 site;
 void main(){tint=color;site=position.xz;lookup=project*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 uniform float uTime;uniform sampler2D mirrorMap;varying vec4 lookup;varying vec3 tint;varying vec2 site;
 void main(){float w=sin(site.y*39.+2.4*sin(site.x*7.+uTime*.61)+uTime*1.6);
 float drift=sin(site.x*22.+site.y*9.-uTime*.9);
 vec2 uv=lookup.xy/lookup.w*.5+.5+vec2(w,drift)*.0011;
 vec4 reflection=(texture2D(mirrorMap,uv)*2.+texture2D(mirrorMap,uv+vec2(.0018,.001))+texture2D(mirrorMap,uv-vec2(.0018,.001)))*.25;
 vec3 sky=mix(vec3(.41,.52,.48),reflection.rgb,reflection.a);
 vec3 bed=tint*vec3(.40,.56,.48);
 vec3 water=mix(bed,sky,.43)+.012*(w+drift);
 gl_FragColor=vec4(water,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const body = mesh(scene, geometry(p, c, idx), water);
  body.castShadow = false;
  const planeY = -0.095,
    clip = [new T.Plane(V(0, 1, 0), -planeY)],
    up = V(0, 0, 0),
    lastView = new T.Matrix4();
  let lastReflection = -10,
    lastZoom = -1;
  body.onBeforeRender = (renderer, world, camera) => {
    if (
      windTime.value - lastReflection < 0.24 &&
      lastView.equals(camera.matrixWorld) &&
      lastZoom === camera.zoom
    )
      return;
    lastReflection = windTime.value;
    lastView.copy(camera.matrixWorld);
    lastZoom = camera.zoom;
    mirror.position.copy(camera.position);
    mirror.position.y = 2 * planeY - camera.position.y;
    camera.getWorldDirection(look);
    look.y *= -1;
    look.add(mirror.position);
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    up.y *= -1;
    mirror.up.copy(up);
    mirror.lookAt(look);
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.updateMatrixWorld();
    project.multiplyMatrices(
      mirror.projectionMatrix,
      mirror.matrixWorldInverse,
    );
    const previous = renderer.getRenderTarget(),
      clips = renderer.clippingPlanes,
      shadows = renderer.shadowMap.autoUpdate;
    body.visible = false;
    renderer.clippingPlanes = clip;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(reflected);
    renderer.render(world, mirror);
    renderer.setRenderTarget(previous);
    renderer.clippingPlanes = clips;
    renderer.shadowMap.autoUpdate = shadows;
    body.visible = true;
  };
  const pad = mat(0x607641, { side: T.DoubleSide });
  for (let j = 0; j < 9; j++) {
    const radius = rand(0.045, 0.094),
      x = pond.x + rand(-0.86, -0.32),
      z = pond.z + rand(0.19, 0.58);
    const lily = mesh(
      staticGroup,
      new T.CircleGeometry(radius, 19, 0.2, 5.88),
      pad,
      x,
      -0.084,
      z,
    );
    lily.rotation.x = -Math.PI / 2;
    lily.rotation.z = rand(0, 6.28);
  }
  const reed = mat(0x808247),
    cattail = mat(0x6a5137);
  for (let i = 0; i < 19; i++) {
    const a = rand(2.7, 4.86),
      r = pondRadius(a) * 0.93,
      x = pond.x + Math.cos(a) * r * 1.31,
      z = pond.z + Math.sin(a) * r * 1.02;
    const top = V(
      x + rand(-0.045, 0.045),
      rand(0.2, 0.41),
      z + rand(-0.04, 0.04),
    );
    twig(staticGroup, reed, V(x, -0.12, z), top, 0.009, 0.006, 5);
    const end = top.clone();
    end.y += rand(0.068, 0.13);
    twig(staticGroup, cattail, top, end, 0.021, 0.018, 8);
  }
  for (let i = 0; i < 48; i++) {
    const a = rand(0, 6.28),
      r = pondRadius(a) * rand(0.98, 1.09),
      x = pond.x + Math.cos(a) * r * 1.31,
      z = pond.z + Math.sin(a) * r * 1.02;
    if (Math.sin(a * 3) > 0.1 || i < 10)
      rock(
        staticGroup,
        x,
        -0.067,
        z,
        rand(0.065, 0.18),
        rand(0.06, 0.13),
        rand(0.07, 0.18),
        i % 3 ? stone : stoneLight,
      );
  }
}
// Pick the roof silhouette too, so a tap on the eaves works from an oblique view.
function cottagePicker() {
  const outline = new T.Shape();
  outline.moveTo(-0.88, 0);
  outline.lineTo(0.88, 0);
  outline.lineTo(0.99, 1.43);
  outline.lineTo(0, 2.28);
  outline.lineTo(-0.99, 1.43);
  outline.closePath();
  const g = new T.ExtrudeGeometry(outline, {
    depth: 2.64,
    bevelEnabled: false,
  });
  g.translate(0, 0, -1.32);
  g.rotateY(Math.PI / 2);
  const pick = new T.Mesh(g);
  pick.name = "cottage";
  pick.position.set(-1.78, 0.005, -2.08);
  pick.rotation.y = -0.045;
  pick.updateMatrixWorld();
  return pick;
}
function shippingBox(scene) {
  const group = new T.Group();
  group.position.set(-0.84, 0.06, -0.91);
  group.rotation.y = -0.13;
  group.name = "shipping-box";
  scene.add(group);
  const cedar = cottageFinish("wood", 0xb18d62, 0.72, 1.1, 0.9, 0.52);
  const stain = cottageFinish("wood", 0x966e50, 0.7, 1.3, 0.72, 0.52);
  const brass = mat(0xa68c54, { metalness: 0.22, roughness: 0.66 });
  const paper = mat(0xe5d7b4),
    wax = mat(0xa55743),
    body = new T.Group();
  group.add(body);
  for (const x of [-0.22, 0.22])
    for (const z of [-0.155, 0.155])
      box(body, cedar, x, 0.195, z, 0.054, 0.38, 0.051);
  for (let i = 0; i < 3; i++) {
    const y = 0.124 + i * 0.093;
    for (const z of [-0.167, 0.167])
      box(body, stain, 0, y, z, 0.49, 0.087, 0.041);
    for (const x of [-0.236, 0.236])
      box(body, stain, x, y, 0, 0.036, 0.087, 0.32);
  }
  box(body, paper, 0, 0.237, 0.192, 0.175, 0.112, 0.008);
  oval(body, wax, 0, 0.236, 0.202, 0.018, 0.016, 0.005);
  for (const x of [-0.076, 0.076])
    beam(body, brass, V(x, 0.278, 0.199), V(0, 0.242, 0.199), 0.004);
  batch(body);
  const lid = new T.Group();
  group.add(lid);
  lid.position.set(0, 0.367, -0.19);
  for (let i = 0; i < 4; i++)
    box(lid, cedar, 0, 0.023, 0.053 + i * 0.098, 0.535, 0.046, 0.094);
  for (const x of [-0.176, 0.176])
    box(lid, brass, x, 0.05, 0.095, 0.024, 0.012, 0.18);
  batch(lid);
  const pick = new T.Mesh(new T.BoxGeometry(0.57, 0.44, 0.43));
  pick.name = "shipping";
  pick.position.copy(group.position);
  pick.position.y += 0.22;
  pick.rotation.copy(group.rotation);
  pick.updateMatrixWorld();
  let age = 5;
  return {
    pick,
    open() {
      age = 0;
    },
    update(dt) {
      if (age >= 1.5) return;
      age += dt;
      lid.rotation.x = -0.83 * Math.sin(Math.PI * Math.min(age / 1.5, 1)) ** 2;
    },
  };
}
export function landscape(scene) {
  const grp = new T.Group();
  const groundSurface = terrain(grp);
  cottage(grp);
  fence(grp, V(-3.98, 0, -3.3), V(3.9, 0, -3.3), 7);
  fence(grp, V(-4.0, 0, -3.3), V(-4.0, 0, 1.73), 5);
  fence(grp, V(4.03, 0, -3.27), V(4.03, 0, 2.8), 6);
  pondModel(scene, grp);
  const soil = surface("soil", 0xc09f7d, 1.45, 1.55, 0.72);
  const clod = mat(0x574537),
    crumb = mat(0x675141),
    plots = [];
  for (let i = 0; i < beds.length; i++) {
    const { x, z } = beds[i],
      ownSoil = soil.clone(),
      patch = new T.Group();
    patch.position.set(x, 0.032, z);
    box(patch, ownSoil, 0, 0.03, 0, 1.3, 0.095, 1.44);
    for (let k = -1; k <= 1; k++)
      oval(patch, ownSoil, k * 0.396, 0.078, 0, 0.181, 0.064, 0.705);
    for (const s of [-1, 1]) {
      box(patch, timber, s * 0.671, 0.078, 0, 0.049, 0.117, 1.54);
      box(patch, timber, 0, 0.077, s * 0.75, 1.39, 0.12, 0.047);
    }
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        box(patch, endWood, sx * 0.674, 0.086, sz * 0.75, 0.068, 0.16, 0.07);
    for (let k = 0; k < 45; k++) {
      const px = rand(-0.62, 0.62),
        pz = rand(-0.68, 0.68),
        r = rand(0.012, 0.027);
      rock(
        patch,
        px,
        0.098 + rand(0, 0.035),
        pz,
        r,
        r * 0.62,
        r * 0.93,
        k % 3 ? clod : crumb,
      );
    }
    batch(patch);
    scene.add(patch);
    plots.push({ patch, soil: ownSoil });
  }
  for (let i = 0; i < 12; i++) {
    const t = i / 11,
      x = -2.1 + t * 3.48,
      z = -1.11 + t * 0.72 + 0.13 * Math.sin(t * 5);
    rock(
      grp,
      x,
      0.038,
      z,
      rand(0.17, 0.28),
      0.045,
      rand(0.14, 0.21),
      i % 3 ? stoneLight : stone,
    );
  }
  for (let i = 0; i < 37; i++) {
    const x = rand(-4, 4),
      z = rand(-3.4, 3.45);
    if (pondDistance(x, z) > 1.06)
      rock(
        grp,
        x,
        height(x, z) + 0.014,
        z,
        rand(0.035, 0.1),
        rand(0.018, 0.043),
        rand(0.034, 0.095),
      );
  }
  batch(grp);
  scene.add(grp);
  const shipping = shippingBox(scene);
  return {
    plots,
    surface: groundSurface,
    shipping,
    hotspots: [shipping.pick, cottagePicker()],
  };
}
