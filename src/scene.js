import { walkFov } from "./viewHash.js";
import { descend, photoLens, travel } from "./survey/photoGeometry.js";
import { bendMap } from "./sheet.js";
import { roadStrips } from "./roads.js";
import { streetField } from "./streetField.js";
import { headlamp } from "./headlamp.js";
import { horizon, wharfSkyline } from "./horizon.js";
import { makeTerrain } from "./terrain.js";
import { standing } from "./outskirts.js";
import { clearing, early, trench } from "./clearing.js";
import { light } from "./daylight.js";
import { depthFirst } from "./depthFirst.js";
import * as T from "three";
import { gunzipSync } from "fflate";
import { cast, vertex, fragment, finish } from "./shaders.js";
import { felling, lives } from "./lives.js";
import { caster } from "./sunShade.js";
import { KINDS, season } from "./season.js";
import { rainfall } from "./rainfall.js";
import { sunTrail } from "./sunTrail.js";
import { when } from "./time.js";
import { off } from "./switches.js";

export const world = ([x, y, z]) => new T.Vector3(x, z, -y);
function batch(pos, attrs, indices, material, owners) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(pos, 3));
  geometry.setAttribute("ink", new T.BufferAttribute(attrs, 4));
  if (owners) geometry.setAttribute("owner", new T.BufferAttribute(owners, 1));
  if (indices) geometry.setIndex(new T.BufferAttribute(indices, 1));
  geometry.computeBoundingSphere();
  return new T.Mesh(geometry, material);
}

// File layout: metadata line, then byte planes of quantized positions, material,
// two window coordinates, ambient visibility and signed delta triangle indices.
// Parts of the town end with two planes of owners, each as its step from the one
// before. Those of the campus come from the index, as runs.
export function decode(bytes, meta, scene, material, runs = {}) {
  let offset = bytes.indexOf(10) + 1;
  for (const { origin, step, count: n, indices: k, name, owners } of meta.parts) {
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
    let own = null;
    if (owners) {
      own = new Uint16Array(n);
      for (let i = 0, now = 0; i < n; i++) own[i] = now += bytes[offset + i] | (bytes[offset + n + i] << 8);
      offset += 2 * n;
    } else if (runs[name]) {
      own = new Uint16Array(n);
      for (let i = 0, at = 0; i < runs[name].length; i += 2) own.fill(runs[name][i], at, (at += runs[name][i + 1]));
    }
    const mesh = batch(pos, attrs, idx, material, own);
    mesh.name = name;
    if (meta.lift) mesh.userData.lift = meta.lift;
    scene.add(mesh);
  }
  if (offset !== bytes.length) throw new Error("Incomplete scene data");
}

// Rebuild the tree crowns at the placements exported from Blender.
function woodland(trees, material, scene, near = false) {
  let seed = 1847;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  let pos = [],
    colors = [],
    rows = [];
  const flush = () => {
    if (!pos.length) return;
    const mesh = batch(new Float32Array(pos), new Uint8Array(colors), null, material);
    felling.own(mesh.geometry, rows.map(([x, y, first], i) => [x, y, (rows[i + 1]?.[2] ?? pos.length / 3) - first]), !near);
    rows = [];
    mesh.name = "Woodland";
    scene.add(mesh);
    pos = [];
    colors = [];
  };
  const bin = ([k, x, y]) => Math.floor(x / 52) * 100 + Math.floor(y / 52);
  trees.sort((a, b) => bin(a) - bin(b));
  let tile = null;
  // mark and rank tell what the season does to a leaf, see inLeaf() in season.js.
  function face(a, b, c, m, mark = 0, rank = 0) {
    for (const p of [a, b, c]) {
      pos.push(p[0], p[2], -p[1]);
      colors.push(m, mark, rank, 19);
    }
  }
  for (const [kind, x, y, z, s, rot] of trees) {
    const next = bin([kind, x, y]);
    if (next !== tile) {
      flush();
      tile = next;
    }
    rows.push([x, y, pos.length / 3]);
    const brush = kind === "Brush",
      conifer = kind.startsWith("Fir") || kind === "Evergreen";
    const h = s * (conifer ? 20 : brush ? 1.3 : 10),
      w = s * (conifer ? 3.2 : brush ? 1 : 3.1);
    const ring = (a, r, v) => [x + r * Math.cos(a), y + r * Math.sin(a), z + v * h];
    if (kind === "Fir young") {
      // A low fir with its boughs down to the ground.
      const tiers = near ? 8 : 5, boughs = near ? 8 : 6;
      for (let i = 0; i < tiers; i++)
        for (let j = 0; j < boughs; j++) {
          const a = rot + i * 1.9 + (j * 6.283) / boughs + rand() * 0.2, base = 0.06 + (0.92 / tiers) * i;
          const r = 0.3 * h * (1.04 - base) * (0.75 + rand() * 0.45), low = base - 0.04 - rand() * 0.05;
          const tip = ring(a, r, low), top = ring(a, 0, Math.min(1, base + 1.36 / tiers)), m = rand() > 0.5 ? 38 : 40;
          face(top, ring(a - 2.9 / boughs, r * 0.72, low + 0.01), tip, m);
          face(top, tip, ring(a + 2.9 / boughs, r * 0.72, low + 0.01), m);
        }
      continue;
    }
    if (conifer) {
      const close = kind === "Evergreen",
        tall = near && h > 9,
        levels = close ? 27 : tall ? 22 : 15,
        boughs = tall ? 11 : 8;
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
        for (let j = 0; j < boughs; j++) {
          const a = rot + i * 1.782 + (j * 6.283) / boughs + rand() * 0.09,
            le = r * (0.62 + rand() * 0.54);
          const lift = base + ((0.028 - 0.091 * (1 - u)) * le) / w + rand() * 0.035;
          const tip = ring(a, le, lift);
          const m = rand() > 0.56 ? 38 : 40;
          const apex = ring(a, 0, base + 0.056),
            root = ring(a, 0, base - 0.065);
          for (let side of [-1, 1]) {
            const leaf = ring(a + side * (0.19 + rand() * 0.33) * (tall ? 0.6 : 1), le * 0.78, lift - rand() * 0.049);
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
    const sort = Math.max(0, KINDS.indexOf(kind.toLowerCase())), own = 16 * Math.floor((Math.abs(x * 3.71 + y * 1.93) % 1) * 16);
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
        const rank = Math.floor((Math.abs(a * 5.3 + i * 0.37 + x) % 1) * 255);
        face(left, right, tip, m, 1 + sort + own, rank);
        // The twigs that held it, once the crown is thin.
        const low = Math.max(0, base - 0.16), foot = brush ? 0.02 : 0.034 * (1 - 0.6 * u);
        for (const end of [left, ring((a + b) / 2, r * 0.9, base + 0.1), right])
          face(ring(a, w * foot, low), ring(a + 2, w * foot, low), end, 39, 6 + sort + own);
      }
    }
  }
  flush();
}

// What the clearing left behind. Stumps, felled trunks and dead firs, from foliage.py.
const WOOD = ["Stump", "Log", "Snag"];
function timber(rows, material, scene) {
  const pos = [], colors = [], own = [];
  for (const [kind, x, y, z, h, turn] of rows) {
    const from = pos.length, r = kind === "Snag" ? h * 0.013 + 0.08 : 0.34 + 0.21 * (turn % 1), sides = kind === "Stump" ? 7 : 5;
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
    own.push([x, y, (pos.length - from) / 3]);
  }
  if (!pos.length) return;
  // With an index chunks.js can divide them.
  const index = Uint32Array.from({ length: pos.length / 3 }, (_, i) => i);
  const mesh = batch(new Float32Array(pos), new Uint8Array(colors), index, material);
  felling.own(mesh.geometry, own, true, lives.number("stumps"));
  mesh.name = "Stumps and logs";
  scene.add(mesh);
}
// Firs with every bough. Other plants as middle_distance.py bakes them: a trunk, and
// leaves on planes that cross in it and stay in place as one walks past.
function planting(rows, material, scene, near = false) {
  const firs = rows.filter(([kind]) => kind === "Fir" || kind === "Young");
  if (firs.length) woodland(firs.map(([kind, x, y, z, h, turn]) => [kind === "Young" ? "Fir young" : kind, x, y, z, h / 20, turn]), material, scene, near);
  const squares = new Map();
  for (const row of rows) {
    if (row[0] === "Fir" || row[0] === "Young") continue;
    const key = Math.floor(row[1] / 52) + "," + Math.floor(row[2] / 52);
    if (!squares.has(key)) squares.set(key, []);
    squares.get(key).push(row);
  }
  for (const square of squares.values()) {
    const pos = [], inks = [], index = [], rows = [];
    const point = (x, y, z, ...ink) => (pos.push(x, z, -y), inks.push(...ink), pos.length / 3 - 1);
    for (const [kind, x, y, z, h, turn] of square) {
      const foot = z - 0.18, first = pos.length / 3;
      const look = Math.floor(Math.abs(x * 17 + y * 31)) % 8, vary = Math.abs(x * 3.7 + y * 1.3) % 1;
      // As trees.look() marks the plants of the bake.
      const marks = 8 * Math.max(0, KINDS.indexOf(kind.toLowerCase())) + 32 * Math.floor((Math.abs(x * 3.71 + y * 1.93) % 1) * 4);
      if (h > 2.7) {
        const r = Math.min(0.29, h * 0.015), top = foot + h * 0.36;
        for (let j = 0; j < 5; j++) {
          const [a, b] = [j, j + 1].map((q) => turn + q * 1.2566);
          const low = point(x + r * Math.cos(a), y + r * Math.sin(a), foot, 39, 0, 0, 26);
          index.push(low, point(x + r * Math.cos(b), y + r * Math.sin(b), foot, 39, 0, 0, 26), point(x, y, top, 39, 0, 0, 26));
        }
      }
      const planes = h > 9 ? 4 : 3, half = h * (0.5 + 0.1 * vary) * (kind === "Brush" ? 1.2 : 1);
      for (let j = 0; j < planes; j++) {
        const a = turn + (j * Math.PI) / planes, u = Math.cos(a) * half, v = Math.sin(a) * half;
        const top = foot + h * (1 - 0.05 * j), m = 53, ao = ((look + 3 * j) % 8) + marks;
        const p = point(x - u, y - v, foot, m, 0, 0, ao);
        point(x + u, y + v, foot, m, 255, 0, ao);
        point(x + u, y + v, top, m, 255, 255, ao);
        point(x - u, y - v, top, m, 0, 255, ao);
        index.push(p, p + 1, p + 2, p, p + 2, p + 3);
      }
      rows.push([x, y, pos.length / 3 - first]);
    }
    const mesh = batch(new Float32Array(pos), new Uint8Array(inks), new Uint32Array(index), material);
    felling.own(mesh.geometry, rows, !near);
    mesh.name = "Plants";
    scene.add(mesh);
  }
}

// Trees that are cards at a distance stand solid within 50 m of the walk. They
// are built by squares of 25 m, so that a tree keeps its shape as one passes.
function nearWood(stock, stand, material, scene) {
  const size = 25, cells = new Map(), group = new T.Group(), built = new Map();
  const add = (row) => {
    const key = Math.floor(row[1] / size) + "," + Math.floor(row[2] / size);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(row);
  };
  stock.forEach(add);
  group.name = "Near trees";
  scene.add(group);
  let at = "", version = 0, first = false;
  // Rows of the first forest have a mark, and are left out once it is long gone.
  const thicket = (eye) => {
    group.visible = !!eye;
    if (!eye) return stand.value.set(0, 0, 0, 0);
    const i = Math.floor(eye.x / size), j = Math.floor(eye.y / size);
    stand.value.set((i - 2) * size, (j - 2) * size, (i + 3) * size, (j + 3) * size);
    if (version !== felling.version || first !== when.now < 1871) {
      at = "";
      first = when.now < 1871;
      version = felling.version;
      for (const [key, square] of built) {
        for (const mesh of square.children) mesh.geometry.dispose();
        group.remove(square);
        built.delete(key);
      }
    }
    if (at === i + "," + j) return;
    at = i + "," + j;
    const wanted = new Set();
    for (let a = i - 2; a <= i + 2; a++) for (let b = j - 2; b <= j + 2; b++) if (cells.has(a + "," + b)) wanted.add(a + "," + b);
    for (const [key, square] of built) {
      if (wanted.has(key)) continue;
      for (const mesh of square.children) mesh.geometry.dispose();
      group.remove(square);
      built.delete(key);
    }
    for (const key of wanted) {
      if (built.has(key)) continue;
      const square = new T.Group();
      planting(first ? cells.get(key) : cells.get(key).filter((row) => !row[6]), material, square, true);
      built.set(key, square);
      group.add(square);
    }
  };
  return Object.assign(thicket, { add });
}

export function createViewer(canvas, compressed, shore, ranges, probe, roads, slope, city) {
  const strandBounds = city.strand.bounds;
  lives.load(city);
  felling.load(city);
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: off("chip") ? "low-power" : "high-performance",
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
  const field = streetField();
  const material = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    defines: off("shader") ? { THOROUGH: 1 } : {},
    uniforms: {
      ...headlamp,
      ...light,
      ...lives.uniforms,
      ...clearing,
      ...trench,
      ...early,
      seaPass: { value: 0 },
      pine: { value: null },
      hardwood: { value: null },
      boughs: { value: null },
      reflection: { value: null },
      reflectionVP: { value: new T.Matrix4() },
      seaTime: { value: 0 },
      streetField: { value: field.streetField },
      lanes: { value: field.lanes },
      stretches: { value: field.stretches },
      roads: { value: roadStrips(roads, renderer) },
      outskirts: { value: null },
      reach: { value: null },
      earlyMill: { value: false },
      schoolCut: { value: false },
      lowBank: { value: false },
      view: { value: 0 },
      streetCut: { value: 0 },
      visibility: { value: 0 },
      grocery: { value: false },
      palette: { value: palette },
    },
    side: T.DoubleSide,
  });
  decode(bytes, meta, scene, material, city.campusOwners);
  // Campus trees that the wharf panoramas do not show, from trees.json.
  const cut = new Map(city.campusCuts.map(([x, y, s]) => [`${x},${y}`, s]));
  const kept = meta.trees.map(([k, x, y, z, s, ...r]) => [k, x, y, z, s * (cut.get(`${x},${y}`) ?? 1), ...r]).filter((q) => q[4] > 0);
  const terrain = makeTerrain(scene.getObjectByName("land"), kept);
  terrain.woods = standing(terrain.woods, city);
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
  const { scene: far, render: landscape, slopes, cover, ground, stand, stock, plant } = horizon(
    shore, ranges, probe, material.uniforms, slope, city, plants.filter(p => !close(p)));
  scene.add(...cover);
  terrain.outland = ground;
  const thicket = nearWood(stock, stand, material, scene);
  const depths = off("depth") ? null : depthFirst(scene, material);
  material.shade = new T.ShaderMaterial({ name: "Town shadows", vertexShader: vertex, fragmentShader: cast, uniforms: material.uniforms, side: T.DoubleSide, colorWrite: false });
  const shadows = caster(scene, light, software);
  // Changes with whatever may cast a shadow: the tiles, the later town and the date.
  const standingNow = () => scene.children.reduce((sum, m) => sum + (m.visible ? m.id * 7 + m.children.length : 0), 0) + ":" + when.now + ":" + season.uniforms.season.value.y;
  let shared = false;
  function renderWorld(eye) {
    // Three.js blends the samples of the edges at the end of every pass. Only the last needs it.
    const surface = renderer.getRenderTarget(), { samples } = surface;
    if (!off("samples")) surface.samples = 0;
    landscape(renderer, eye, shared);
    renderer.autoClear = false;
    // The mirror of the bay is too small to gain by it.
    if (eye === camera) depths?.(renderer, eye);
    surface.samples = samples;
    renderer.render(scene, eye);
    renderer.autoClear = true;
  }
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: software ? 0 : Math.min(4, renderer.capabilities.maxSamples),
  });
  target.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const motionTarget = new T.WebGLRenderTarget(1, 1);
  motionTarget.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const pass = new T.Scene(),
    screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    capture: { value: target.texture },
    daylight: sunTrail.uniforms.daylight,
    sceneDepth: { value: target.depthTexture },
    invProjection: { value: camera.projectionMatrixInverse },
    shadeContacts: { value: true },
    pixel: { value: new T.Vector2() },
    amount: { value: 1 },
    // The opening from the point of view of the print. See overlook.js and sheet.js.
    develop: { value: 1 },
    bend: { value: 0 },
    bendMap: { value: bendMap() },
    sheet: { value: new T.Vector4(0, 0, 1, 1) },
    margin: { value: 1 },
  };
  // A pass over the whole picture.
  const whole = (uniforms, fragmentShader) => new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms, fragmentShader, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}",
  }));
  pass.add(whole(uniforms, finish));
  const rain = rainfall(shadows.roof, uniforms.pixel);
  const stops = [...meta.cams, [[-46, 13, 8], [-2, 0, 8.6], 38]];
  const sky = new T.Color(0.776, 0.804, 0.963), own = new T.Color();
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
    uniforms.pixel.value.set(1 / X, 1 / Y);
  }
  // The picture in motion, or a share of its area when the frames run late. See pace.js.
  function sizeMotion(share) {
    const { width: X, height: Y } = target, ratio = Math.min(1, Math.sqrt(((software ? 137000 : 510000) * share) / (X * Y)));
    motionTarget.setSize(Math.ceil(X * ratio), Math.ceil(Y * ratio));
  }
  // The depths of the last picture if it rains or snows in it, and whether still holds it.
  let wetted = null, stored = false;
  const still = new T.WebGLRenderTarget(1, 1, { depthBuffer: false }), copy = new T.Scene();
  copy.add(whole({ still: { value: still.texture } }, "uniform sampler2D still;void main(){gl_FragColor=texelFetch(still,ivec2(gl_FragCoord.xy),0);}"));
  function show() {
    stored = false;
    renderer.setRenderTarget(null);
    renderer.render(pass, screen);
  }
  // moving: false, or true, or the share of the usual size in motion.
  function draw(pose, effect, moving = false, flight = null, cameras = null) {
    // Scale the automatic walking lens, including the Denny Hill transition.
    // Survey frames use their own calibrated projection and crop.
    camera.zoom = pose.walk && !pose.photo ? (pose.zoom ?? 1) : 1;
    camera.clearViewOffset();
    camera.aspect = canvas.clientWidth / (canvas.clientHeight || 1);
    // Every photograph shows the town of its date, see lives.js. Only ships, which come
    // and go within a year, ask for the view.
    const shot = pose.photo?.later ? null : pose.photo;
    const panorama =
      pose.y > 88 || pose.photo?.later ||
      [74, 79, 22, 75, 13, 14, 16, 12, 20, 27, 56, 90, 23, 25, 44, 47, 58, 18, 28, 30, 35, 17, 76, 10, 57, 42].includes(
        pose.photo?.j,
      );

    clearing.today.value = when.now;
    view.first?.update(when.now);
    slopes(when.now);
    thicket(pose.walk && !pose.photo && !pose.overhead ? pose : null);
    material.uniforms.visibility.value = pose.photo
      ? panorama
        ? 1
        : 0
      : pose.overhead ? 1 : T.MathUtils.smoothstep(pose.y, 88, 244);
    material.uniforms.grocery.value =
      pose.photo?.j === 27 && document.getElementById("cutaway").checked;
    material.uniforms.schoolCut.value =
      !!pose.photo?.crop?.schoolCut && document.getElementById("cutaway").checked;
    material.uniforms.view.value = !shot ? 0 : shot.letter === "W" ? 1 : 2;
    // AO of about 1876 has a lower walk at the bank than M of 1877 or later. On foot the
    // boards keep the level on which one walks.
    material.uniforms.lowBank.value = !!pose.photo && when.now < 1877;
    material.uniforms.streetCut.value = document.getElementById("cutaway").checked
      ? pose.photo?.crop?.blockCut ?? ({40: pose.photo?.crop?.stableCut ? 251 : 0, 66: 18}[pose.photo?.j] || 0) : 0;
    camera.far = panorama ? 2250 : 1800;
    if (pose.overlook) {
      photoLens(camera, pose.overlook, pose.overlook.box);
    } else if (pose.photo) {
      const q = pose.photo;
      photoLens(camera,q,q.box);
      const cut = document.getElementById("cutaway").checked;
      // F and S look over open water. Preserve depth precision for
      // window casings and fences several hundred metres up the hill.
      camera.near = ["F", "S"].includes(q.letter) ? 4 : !cut ? 0.15 : q.near ?? (material.uniforms.schoolCut.value ? 18 : 0.15);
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
    // From the height of the print the town and the relief share their depths.
    const aloft = pose.overlook ? 1 : flight?.overlook ? 1 - flight.t : 0;
    if (aloft) {
      shared = true;
      camera.near = Math.max(.3, 200 * aloft ** 5);
      camera.far = 205000;
      material.uniforms.visibility.value = Math.max(material.uniforms.visibility.value, T.MathUtils.smoothstep(aloft, .1, .5));
    }
    const clearCupola = pose.photo?.j === 10 && document.getElementById("cutaway").checked;
    const atStrand = strandBounds && pose.x >= strandBounds[0] && pose.x <= strandBounds[1] &&
      pose.y >= strandBounds[2] && pose.y <= strandBounds[3];
    for (const m of campus)
      m.visible =
        (panorama || aloft || (pose.x > -330 && pose.y > -325) || atStrand) && !(clearCupola && m.name === "Woodland");
    camera.updateProjectionMatrix();
    if (flight) (flight.overlook ? descend : travel)(camera, flight);
    // The bend to the print eases off on the way down.
    uniforms.bend.value = aloft && 1 - T.MathUtils.smoothstep(1 - aloft, 0, .45);
    uniforms.margin.value = pose.overlook?.margin ?? 1;
    if (pose.overlook) uniforms.sheet.value.set(...pose.overlook.frame);
    cameras?.draw(!pose.walk || !!pose.photo || !!flight);
    view.later?.update?.(pose, camera);
    // Leave the still picture at its full sharpness, as long as it is bent.
    const surface = moving && (software || !uniforms.bend.value) ? motionTarget : target;
    if (moving) sizeMotion(+moving);
    uniforms.capture.value = surface.texture;
    uniforms.shadeContacts.value = !moving;
    uniforms.sceneDepth.value = moving ? null : target.depthTexture;
    // Mirror the eye and its pitch about the water line. Project back from
    // world coordinates so the reflected geometry stays attached to its piles.
    const u = material.uniforms, standing = standingNow();
    u.seaPass.value = 0;
    camera.updateMatrixWorld();
    shadows.update(renderer, camera, standing, { moving: !!moving || view.hurried, live: view.live });
    const air = light.other.value ? own.setRGB(...light.skyLow.value) : sky;
    if (!view.calm) u.seaTime.value = performance.now() * 0.00037;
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
      renderer.setClearColor(air);
      renderWorld(mirror);
      u.reflection.value = tide.texture;
      u.seaPass.value = 1;
    }
    renderer.setRenderTarget(surface);
    renderer.setClearColor(air);
    renderWorld(camera);
    uniforms.amount.value = pose.photo ? 0 : effect;
    show();
    // From the height of the print and on the way down one sees the rain only as a veil.
    wetted = rain.any && !aloft && !pose.photo && !pose.overhead ? surface.depthTexture : null;
    if (!wetted) return;
    shadows.overhead(renderer, camera, standing, view.hurried);
    rain.draw(renderer, camera, wetted);
  }
  // The same picture again with the rain a little lower. The finished picture is kept for as
  // long as only the rain moves, for its last pass costs more than all the drops.
  function fall() {
    if (!stored) {
      still.setSize(target.width, target.height);
      renderer.setRenderTarget(still);
      renderer.render(pass, screen);
      stored = true;
    }
    renderer.setRenderTarget(null);
    renderer.render(copy, screen);
    rain.draw(renderer, camera, wetted);
  }
  // The same picture again, further along the way from the print.
  function develop(share) {
    uniforms.develop.value = share;
    show();
  }
  // Sends all shaders to the graphics card ahead of time. Otherwise each is made when its
  // first mesh comes into view, and the walk stands still meanwhile.
  // Materials that no mesh has yet come as a list.
  function prepare(more = []) {
    // The town has many meshes of one material, and one of them will do.
    const looks = new Set(), all = new T.Scene();
    for (const world of [far, scene]) world.traverse((mesh) => {
      const own = [mesh.material ?? []].flat();
      if (own.every((look) => looks.has(look))) return;
      own.forEach((look) => looks.add(look));
      all.children.push(Object.create(mesh, { children: { value: [] } }));
    });
    const none = new T.BufferGeometry();
    for (const look of [material.shade, ...more]) all.children.push(new T.Mesh(none, look));
    // The kind of surface is a part of the program.
    renderer.setRenderTarget(target);
    renderer.compile(all, camera);
    renderer.setRenderTarget(null);
    renderer.compile(rain.scene, camera);
  }
  // The lamp of the engine in use: a point and a direction in the scene. None puts it out.
  // Without it the town keeps its old program, and so the same picture to the last bit.
  function headlight(at, way, power = 1) {
    const lit = !!at && power > 0;
    // An oil flame counts for little by day.
    if (lit) headlamp.headlight.value.set(at.x, at.y, at.z, power * (0.04 + 0.96 * light.lampLight.value));
    else headlamp.headlight.value.w = 0;
    if (lit && way) headlamp.headway.value.copy(way).normalize();
    if (lit === "HEADLAMP" in material.defines) return;
    if (lit) material.defines.HEADLAMP = 1;
    else delete material.defines.HEADLAMP;
    material.needsUpdate = true;
  }
  // Firs of the first forest, as [x, y, z, height, the year in which it was cut].
  function forest(rows) {
    for (const [x, y, z, h, end] of rows) {
      felling.until(x, y, end);
      thicket.add(["Fir", x, y, z, h, (Math.abs(x) * 7.3) % 6, true]);
    }
    const cells = new Map();
    for (const [x, y, z, h] of rows) {
      const key = Math.floor(x / 200) + "," + Math.floor(y / 200);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(x, z, -y, h);
    }
    cells.forEach(plant);
  }
  // The buildings of data/later/index.js join as view.later once they are made.
  // felling.add takes a rule for trees that later buildings and clearings remove.
  // calm: only the light has moved on, and the waves of a still picture stay where they are.
  // live and hurried are for the shadows: machines at work, and hours or years that run past.
  const view = { live: false, hurried: false, calm: false, fell: felling.add, forest, headlight, material, poses, draw, fall, get falling() { return !!wetted; }, develop, prepare, resize, scene, far, camera, renderer, terrain, software, first: null, later: null };
  return view;
}
