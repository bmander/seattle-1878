import { walkFov } from "./viewHash.js";
import { photoLens, travel } from "./photoGeometry.js";
import { streetField } from "./streetField.js";
import { horizon, wharfSkyline } from "./horizon.js";
import { builtLater } from "./beacon.js";
import { makeTerrain } from "./terrain.js";
import * as T from "three";
import { gunzipSync } from "fflate";
import { vertex, fragment, finish } from "./shaders.js";

export const world = ([x, y, z]) => new T.Vector3(x, z, -y);
function batch(pos, attrs, indices, material) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(pos, 3));
  geometry.setAttribute("ink", new T.BufferAttribute(attrs, 4));
  if (indices) geometry.setIndex(new T.BufferAttribute(indices, 1));
  geometry.computeBoundingSphere();
  return new T.Mesh(geometry, material);
}

// File layout: metadata line, then byte planes of quantized positions, material,
// two window coordinates, ambient visibility and signed delta triangle indices.
export function decode(bytes, meta, scene, material) {
  let offset = bytes.indexOf(10) + 1;
  for (const { origin, step, count: n, indices: k, name } of meta.parts) {
    const pos = new Float32Array(3 * n),
      attrs = new Uint8Array(4 * n),
      idx = new Uint32Array(k);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) {
        const u = offset + 2 * j * n + i;
        pos[i * 3 + j] = origin[j] + (bytes[u] + 256 * bytes[u + n]) * step[j];
      }
      const a = pos[i * 3 + 1];
      pos[i * 3 + 1] = pos[i * 3 + 2];
      pos[i * 3 + 2] = -a;
      for (let j = 0; j < 4; j++) attrs[i * 4 + j] = bytes[offset + (6 + j) * n + i];
    }
    offset += n * 10;
    let index = 0;
    for (let i = 0; i < k; i++) {
      const j = offset + i;
      index += bytes[j] | (bytes[j + k] << 8) | (bytes[j + 2 * k] << 16) | (bytes[j + 3 * k] << 24);
      idx[i] = index;
    }
    offset += k * 4;
    const mesh = batch(pos, attrs, idx, material);
    mesh.name = name;
    if (meta.lift) mesh.userData.lift = meta.lift;
    scene.add(mesh);
  }
  if (offset !== bytes.length) throw new Error("Incomplete scene data");
}

// Rebuild the tree crowns at the placements exported from Blender.
function woodland(trees, material, scene) {
  let seed = 1847;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  let pos = [],
    colors = [];
  const flush = () => {
    if (!pos.length) return;
    const mesh = batch(new Float32Array(pos), new Uint8Array(colors), null, material);
    mesh.name = "Woodland";
    scene.add(mesh);
    pos = [];
    colors = [];
  };
  const bin = ([k, x, y]) => Math.floor(x / 52) * 100 + Math.floor(y / 52);
  trees.sort((a, b) => bin(a) - bin(b));
  let tile = null;
  function face(a, b, c, m) {
    for (const p of [a, b, c]) {
      pos.push(p[0], p[2], -p[1]);
      colors.push(m, 0, 0, 19);
    }
  }
  for (const [kind, x, y, z, s, rot] of trees) {
    const next = bin([kind, x, y]);
    if (next !== tile) {
      flush();
      tile = next;
    }
    const brush = kind === "Brush",
      conifer = kind.startsWith("Fir") || kind === "Evergreen";
    const h = s * (conifer ? 20 : brush ? 1.3 : 10),
      w = s * (conifer ? 3.2 : brush ? 1 : 3.1);
    const ring = (a, r, v) => [x + r * Math.cos(a), y + r * Math.sin(a), z + v * h];
    if (kind === "Young") {
      // A low fir with its boughs down to the ground, in a few faces.
      const wide = s * 0.3 * 10;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 5; j++) {
          const a = rot + i * 1.9 + j * 1.257 + rand() * 0.2, base = 0.04 + 0.22 * i;
          const r = wide * (1 - base) * (0.8 + rand() * 0.5), low = base - 0.03 - rand() * 0.05;
          face(ring(a, 0, Math.min(1, base + 0.36)), ring(a - 0.55, r, low), ring(a + 0.55, r, low), rand() > 0.5 ? 38 : 40);
        }
      continue;
    }
    if (conifer) {
      const close = kind === "Evergreen",
        levels = close ? 27 : 15;
      for (let j = 0; j < 5; j++)
        face(
          ring(j * 1.257, w * 0.081, -0.04),
          ring((j + 1) * 1.257, w * 0.081, -0.04),
          ring(j, 0, 1.02),
          39,
        );
      for (let i = 0; i < levels; i++) {
        let u = i / levels,
          base = 0.174 + 0.84 * u;
        let r = w * (0.84 + rand() * 0.36) * Math.pow(1 - u, 0.83);
        for (let j = 0; j < 8; j++) {
          const a = rot + i * 1.782 + j * 0.785 + rand() * 0.09,
            le = r * (0.62 + rand() * 0.54);
          const lift = base + ((0.028 - 0.091 * (1 - u)) * le) / w + rand() * 0.035;
          const tip = ring(a, le, lift);
          const m = rand() > 0.56 ? 38 : 40;
          const apex = ring(a, 0, base + 0.056),
            root = ring(a, 0, base - 0.065);
          for (let side of [-1, 1]) {
            const leaf = ring(a + side * (0.19 + rand() * 0.33), le * 0.78, lift - rand() * 0.049);
            face(apex, tip, leaf, m);
            if (close) {
              face(leaf, root, tip, m);
              face(ring(a + side * 0.55, le * 0.46, lift - rand() * 0.041), leaf, apex, 38);
            }
          }
        }
      }
      continue;
    }
    const levels = brush ? 2 : 6,
      segs = brush ? 5 : 9;
    for (let i = 0; i < levels; i++) {
      let u = i / levels,
        base = brush ? u * 0.7 : 0.33 + 0.59 * u;
      let r = w * (0.64 + 0.4 * Math.sin(u * 3.14));
      for (let j = 0; j < segs; j++) {
        const a = rot + i * 2.2 + (j * 6.283) / segs,
          b = a + 6.283 / segs;
        if (!i && !brush)
          face(ring(a, w * 0.098, -0.04), ring(b, w * 0.098, -0.04), ring(b, 0, 0.86), 39);
        const m = rand() < 0.5 ? 38 : 37;
        const left = ring(a, r * (0.7 + rand() * 0.47), base - 0.06 * rand());
        const right = ring(b, r * (0.7 + rand() * 0.47), base - 0.06 * rand());
        const tip = ring((a + b) * 0.5, r * 0.27, base + (brush ? 0.64 : 0.21));
        face(left, right, tip, m);
      }
    }
  }
  flush();
}

const heights = { Fir: 20, Brush: 1.3 };
// What the clearing left behind. Stumps, felled trunks and dead firs, from foliage.py.
const WOOD = ["Stump", "Log", "Snag"];
function timber(rows, material, scene) {
  const pos = [], colors = [];
  for (const [kind, x, y, z, h, turn] of rows) {
    const r = kind === "Snag" ? h * 0.013 + 0.08 : 0.34 + 0.21 * (turn % 1), sides = kind === "Stump" ? 7 : 5;
    const top = kind === "Snag" ? 0.25 : kind === "Log" ? 0.7 : 1, foot = kind === "Log" ? 1 : 1.5;
    // A trunk along its own axis, laid down for a log.
    const spot = (i, w, v) => {
      const a = turn + (i * 2 * Math.PI) / sides, p = w * Math.cos(a), q = w * Math.sin(a);
      return kind === "Log"
        ? [x + v * Math.cos(turn) - p * Math.sin(turn), z + r * 0.7 + q, -y - v * Math.sin(turn) - p * Math.cos(turn)]
        : [x + p, z + v, -y - q];
    };
    const low = kind === "Log" ? -h / 2 : -0.3, high = kind === "Log" ? h / 2 : h;
    const jag = (i) => (kind === "Stump" ? h * 0.1 * (Math.cos(i * 0.9) - 1) : 0);
    for (let i = 0; i < sides; i++) {
      const a = spot(i, r * foot, low), b = spot(i + 1, r * foot, low),
        c = spot(i, r * top, high + jag(i)), d = spot(i + 1, r * top, high + jag(i + 1));
      pos.push(...a, ...b, ...d, ...a, ...d, ...c, ...c, ...d, ...spot(0, 0, high * (kind === "Stump" ? 0.93 : 1)));
      for (let k = 0; k < 9; k++) colors.push(k < 6 ? 39 : 22, 0, 0, 19);
    }
  }
  if (!pos.length) return;
  const mesh = batch(new Float32Array(pos), new Uint8Array(colors), null, material);
  mesh.name = "Stumps and logs";
  scene.add(mesh);
}
// Plants inside the walkable ground, as woodland() draws them.
function planting(rows, material, scene) {
  woodland(rows.map(([kind, x, y, z, h, turn]) =>
    [kind, x, y, z, h / (heights[kind] || 10), turn]), material, scene);
}

export function createViewer(canvas, compressed, shore, ranges, probe, slope, city) {
  const strandBounds = city.strand.bounds;
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: "low-power",
    alpha: false,
    antialias: false,
  });
  const ctx = renderer.getContext(),
    gpu = ctx.getExtension("WEBGL_debug_renderer_info");
  const software =
    gpu && /swiftshader|llvmpipe/i.test(ctx.getParameter(gpu.UNMASKED_RENDERER_WEBGL));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.25, 650);
  const bytes = compressed[0] === 31 ? gunzipSync(compressed) : compressed,
    meta = JSON.parse(new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(10))));
  const palette = Array.from(
    { length: 48 },
    (_, i) => new T.Vector3(...(meta.palette[i]?.slice(1) || [0, 0, 0])),
  );
  const mirror = new T.PerspectiveCamera();
  const tide = new T.WebGLRenderTarget(1, 1);
  const material = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      seaPass: { value: 0 },
      pine: { value: null },
      hardwood: { value: null },
      reflection: { value: null },
      reflectionVP: { value: new T.Matrix4() },
      seaTime: { value: 0 },
      streetField: { value: streetField() },
      outskirts: { value: null },
      reach: { value: null },
      hillCut: { value: false },
      earlyMill: { value: false },
      acrossLivery: { value: false },
      schoolCut: { value: false },
      plummerCut: { value: false },
      yardLater: { value: false },
      view: { value: 0 },
      yardStore: { value: false },
      bankAO: { value: false },
      streetCut: { value: 0 },
      visibility: { value: 0 },
      grocery: { value: false },
      cutaway: { value: false },
      palette: { value: palette },
    },
    side: T.DoubleSide,
  });
  decode(bytes, meta, scene, material);
  // Campus trees that the wharf panoramas do not show, from trees.json.
  const cut = new Map(city.campusCuts.map(([x, y, s]) => [`${x},${y}`, s]));
  const kept = meta.trees.map(([k, x, y, z, s, ...r]) => [k, x, y, z, s * (cut.get(`${x},${y}`) ?? 1), ...r]).filter((q) => q[4] > 0);
  const terrain = makeTerrain(scene.getObjectByName("land"), kept);
  // Keep the planted campus locations and lower the old background firs
  // that obscure the school and the isolated tree in Peterson’s panorama.
  for (const tree of terrain.woods) {
    const [kind,x,y,z,s]=tree;
    if (kind==="Fir") tree[4]=Math.max(.2,(wharfSkyline(city.peterson,x,y,z+20*s)-z)/20);
  }
  woodland(terrain.woods, material, scene);
  const campus = [...scene.children];
  const close = ([, x, y]) => x > city.xs[0] - 60 && x < 185 && y > city.ys[0] && y < city.ys.at(-1) + 40;
  const plants = city.foliage.filter(([kind]) => !WOOD.includes(kind));
  planting(plants.filter(close), material, scene);
  timber(city.foliage.filter(([kind]) => WOOD.includes(kind)), material, scene);
  const { render: landscape, slopes, cover, ground } = horizon(
    shore, ranges, probe, material.uniforms, slope, city, plants.filter(p => !close(p)));
  scene.add(...cover);
  terrain.outland = ground;
  let shared = false;
  function renderWorld(eye) {
    landscape(renderer, eye, shared);
    renderer.autoClear = false;
    renderer.render(scene, eye);
    renderer.autoClear = true;
  }
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: software ? 0 : Math.min(4, renderer.capabilities.maxSamples),
  });
  target.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const motionTarget = new T.WebGLRenderTarget(1, 1);
  const pass = new T.Scene(),
    screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    capture: { value: target.texture },
    sceneDepth: { value: target.depthTexture },
    invProjection: { value: camera.projectionMatrixInverse },
    shadeContacts: { value: true },
    pixel: { value: new T.Vector2() },
    amount: { value: 1 },
  };
  pass.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        depthTest: false,
        depthWrite: false,
        vertexShader: "varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: finish,
      }),
    ),
  );
  const stops = [...meta.cams, [[-46, 13, 8], [-2, 0, 8.6], 38]];
  const sky = new T.Color(0.776, 0.804, 0.963);
  const poses = stops.map(([from, at, lens]) => {
    const focus = world(at),
      delta = world(from).sub(focus),
      sphere = new T.Spherical().setFromVector3(delta);
    return { focus, theta: sphere.theta, phi: sphere.phi, radius: sphere.radius, lens };
  });
  function resize() {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1,
      ar = w / h;
    const scale = Math.min(devicePixelRatio, 1460 / w, 1080 / h, Math.sqrt(1350000 / (w * h)));
    const X = Math.max(1, Math.round(w * scale)),
      Y = Math.max(1, Math.round(h * scale));
    renderer.setSize(X, Y, false);
    target.setSize(X, Y);
    const tideScale = Math.min(0.54, Math.sqrt((software ? 64000 : 225000) / (X * Y)));
    tide.setSize(Math.ceil(X * tideScale), Math.ceil(Y * tideScale));
    camera.aspect = ar;
    const ratio = Math.min(1, Math.sqrt((software ? 137000 : 510000) / (X * Y)));
    motionTarget.setSize(Math.ceil(X * ratio), Math.ceil(Y * ratio));
    uniforms.pixel.value.set(1 / X, 1 / Y);
  }
  function draw(pose, effect, moving = false, flight = null, cameras = null) {
    // Scale the automatic walking lens, including the Denny Hill transition.
    // Survey frames use their own calibrated projection and crop.
    camera.zoom = pose.walk && !pose.photo ? (pose.zoom ?? 1) : 1;
    camera.clearViewOffset();
    camera.aspect = canvas.clientWidth / (canvas.clientHeight || 1);
    const panorama =
      pose.y > 88 ||
      [74, 79, 22, 75, 13, 14, 16, 12, 20, 27, 56, 90, 23, 25, 44, 47, 58, 18, 28, 30, 35, 17, 76, 10, 57, 42].includes(
        pose.photo?.j,
      );

    slopes(pose.photo);
    material.uniforms.visibility.value = pose.photo
      ? panorama
        ? 1
        : 0
      : pose.overhead ? 1 : T.MathUtils.smoothstep(pose.y, 88, 244);
    material.uniforms.acrossLivery.value = pose.photo?.j === 18 && material.uniforms.earlyMill.value;
    material.uniforms.hillCut.value =
      [1, 21].includes(pose.photo?.j) && document.getElementById("cutaway").checked;
    material.uniforms.grocery.value =
      pose.photo?.j === 27 && document.getElementById("cutaway").checked;
    material.uniforms.schoolCut.value =
      !!pose.photo?.crop?.schoolCut && document.getElementById("cutaway").checked;
    material.uniforms.plummerCut.value = pose.photo?.letter === "AX" && document.getElementById("cutaway").checked;
    material.uniforms.yardLater.value = builtLater(pose.photo);
    material.uniforms.view.value = !pose.photo ? 0 : pose.photo.letter === "W" ? 1 : 2;
    material.uniforms.yardStore.value = pose.photo?.letter === "AQ";
    material.uniforms.bankAO.value = pose.photo?.letter === "AO";
    material.uniforms.streetCut.value = document.getElementById("cutaway").checked
      ? pose.photo?.crop?.blockCut ?? ({36: 33, 4: 57, 40: pose.photo?.crop?.stableCut ? 251 : 207, 66: 18}[pose.photo?.j] || 0) : 0;
    camera.far = panorama ? 2250 : 1800;
    material.uniforms.cutaway.value =
      pose.photo?.j === 56 && document.getElementById("cutaway").checked;
    if (pose.photo) {
      const q = pose.photo;
      photoLens(camera,q,q.box);
      // AB is inside the campus cupola. Clip just the nearby railing and posts.
      const cut = document.getElementById("cutaway").checked;
      // Earlier stations can be inside later structures. Keep the full
      // scene available by clearing the photo viewer cutaway checkbox.
      // AR is inside the Moore house. AZ and BA look past the later wharf.
      // Its crossbeam intersects AZ below the peak at 44 m. The closest
      // measured feature in either photo is more than 230 m away.
      const near = {10: 6, 5: 32, 13: 68, 14: 68};
      // F and S look over open water. Preserve depth precision for
      // window casings and fences several hundred metres up the hill.
      // AP looks past the houses on Commercial and Jackson that Glover draws at
      // its camera. B is older than the high stores on Front and was taken behind
      // them. G and R were taken in upper rooms of the shops. AR is older than the shed below it.
      camera.near = q.letter === "AP" ? 36 : q.letter === "B" ? 40 : q.letter === "F" || q.letter === "S" ? 4 : q.letter === "G" ? 1.2 : q.letter === "R" ? 6 : cut ? near[q.j] ?? (material.uniforms.schoolCut.value ? 18 : 0.15) : 0.15;
    } else if (pose.walk) {
      camera.near = 0.075;
      camera.position.set(pose.x, pose.z + 1.67, -pose.y);
      camera.rotation.set(pose.pitch, pose.yaw - Math.PI / 2, 0, "YXZ");
      camera.fov = walkFov(pose, camera.aspect);
    } else {
      camera.near = 0.25;
      const { focus, phi, theta, radius, lens } = pose;
      camera.position.setFromSphericalCoords(radius, phi, theta).add(focus);
      camera.lookAt(focus);
      const frame = Math.max(28.8, 32 / Math.max(0.15, camera.aspect));
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(frame / (2 * lens)));
    }
    // Beyond the town's own ground, and in photographs from the far side of
    // the flats, the woods of the relief stand before the town. There the two
    // passes share one range of depth.
    const beyond = pose.walk && !pose.photo && terrain.outland.beyond(pose.x, pose.y);
    shared = beyond || camera.position.z > -city.place.gasworks.ys[0];
    if (shared) {
      camera.near = beyond ? 0.3 : 1.2;
      camera.far = 205000;
    }
    const clearCupola = pose.photo?.j === 10 && document.getElementById("cutaway").checked;
    const atStrand = strandBounds && pose.x >= strandBounds[0] && pose.x <= strandBounds[1] &&
      pose.y >= strandBounds[2] && pose.y <= strandBounds[3];
    for (const m of campus)
      m.visible =
        (panorama || (pose.x > -330 && pose.y > -325) || atStrand) && !(clearCupola && m.name === "Woodland");
    camera.updateProjectionMatrix();
    if(flight) travel(camera,flight);
    cameras?.draw(!pose.walk || !!pose.photo || !!flight);
    const surface = moving ? motionTarget : target;
    uniforms.capture.value = surface.texture;
    uniforms.shadeContacts.value = !moving;
    uniforms.sceneDepth.value = moving ? null : target.depthTexture;
    // Mirror the eye and its pitch about the water line. Project back from
    // world coordinates so the reflected geometry stays attached to its piles.
    const u = material.uniforms;
    u.seaPass.value = 0;
    u.seaTime.value = performance.now() * 0.00037;
    if (!flight && pose.walk && !pose.photo && ((pose.x < -370 && pose.y < -282) || (atStrand && pose.x < -345))) {
      mirror.copy(camera);
      mirror.layers.disable(1);
      mirror.position.y = 2 * -54.65 - camera.position.y;
      mirror.rotation.set(-pose.pitch, pose.yaw - Math.PI / 2, 0, "YXZ");
      mirror.updateMatrixWorld();
      u.reflectionVP.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
      u.reflection.value = null;
      u.seaPass.value = -1;
      renderer.setRenderTarget(tide);
      renderer.setClearColor(sky);
      renderWorld(mirror);
      u.reflection.value = tide.texture;
      u.seaPass.value = 1;
    }
    renderer.setRenderTarget(surface);
    renderer.setClearColor(sky);
    renderWorld(camera);
    renderer.setRenderTarget(null);
    uniforms.amount.value = pose.photo ? 0 : effect;
    renderer.render(pass, screen);
  }
  return { material, poses, draw, resize, scene, camera, renderer, terrain, software };
}
