import { pictureSize, walkFov, enlarged } from "./lens.js";
import { readMeshes } from "./meshes.js";
import { photoLens, travel } from "./survey/photoGeometry.js";
import { roadStrips } from "./roads.js";
import { streets } from "./streetField.js";
import { whole as atOnce } from "./spare.js";
import { headlamp } from "./headlamp.js";
import { horizon, wharfSkyline } from "./horizon.js";
import { makeTerrain } from "./terrain.js";
import { standing } from "./outskirts.js";
import { enclose, immobile, leftOut } from "./chunks.js";
import { GONE } from "./first/woods.js";
import { clearing, early, trench } from "./clearing.js";
import { iris, lookout } from "./iris.js";
import { light } from "./daylight.js";
import { depthFirst } from "./depthFirst.js";
import { stretch, surfaceOf, townFirst } from "./townFirst.js";
import { easel } from "./easel.js";
import * as T from "three";
import { cast, vertex, fragment, finish } from "./shaders.js";
import { felling, lives } from "./lives.js";
import { doorway } from "./studio/doorway.js";
import { caster } from "./sunShade.js";
import { KINDS, season } from "./season.js";
import { rainfall } from "./rainfall.js";
import { sunTrail } from "./sunTrail.js";
import { when } from "./time.js";
import { sea, tide as water } from "./tide.js";
import { afloat, launch } from "./afloat.js";
import { off, on } from "./switches.js";

export const world = ([x, y, z]) => new T.Vector3(x, z, -y);
function batch(pos, attrs, indices, material, owners, ball) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(pos, 3));
  geometry.setAttribute("ink", new T.BufferAttribute(attrs, 4));
  if (owners) geometry.setAttribute("owner", new T.BufferAttribute(owners, 1));
  if (indices) geometry.setIndex(new T.BufferAttribute(indices, 1));
  if (ball) geometry.boundingSphere = new T.Sphere(new T.Vector3(...ball), ball[3]);
  else enclose(geometry);
  return immobile(new T.Mesh(geometry, material));
}

// Makes the meshes of a file of the bake, or of what readMeshes() in meshes.js has read of it.
// The owners of the campus come from the index, as runs.
export function decode(file, meta, scene, material, runs = {}) {
  const { parts } = file.parts ? file : readMeshes(file);
  for (const { name, pos, attrs, index, own, ball } of parts) {
    let owners = own;
    if (!own && runs[name]) {
      owners = new Uint16Array(pos.length / 3);
      for (let i = 0, at = 0; i < runs[name].length; i += 2) owners.fill(runs[name][i], at, (at += runs[name][i + 1]));
    }
    const mesh = batch(pos, attrs, index, material, owners, ball);
    mesh.name = name;
    if (meta.lift) mesh.userData.lift = meta.lift;
    scene.add(mesh);
  }
}

// Rebuild the tree crowns at the placements exported from Blender.
function* woodland(trees, material, scene, near = false) {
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
      colors.push(m + known, mark, rank, 19);
    }
  }
  let known = 0;
  for (const tree of trees) {
    const [kind, x, y, z, s, rot] = tree, { wide } = tree;
    known = tree.shown ? SHOWN : 0;
    const next = bin([kind, x, y]);
    if (next !== tile) {
      flush();
      yield;
      tile = next;
    }
    rows.push([x, y, pos.length / 3]);
    const brush = kind === "Brush",
      conifer = kind.startsWith("Fir") || kind === "Evergreen";
    const h = s * (conifer ? 20 : brush ? 1.3 : 10),
      w = wide ? wide / 2 : s * (conifer ? 3.2 : brush ? 1 : 3.1);
    const ring = (a, r, v) => [x + r * Math.cos(a), y + r * Math.sin(a), z + v * h];
    if (kind === "Fir young") {
      // A low fir with its boughs down to the ground.
      const tiers = near ? 8 : 5, boughs = near ? 8 : 6;
      for (let i = 0; i < tiers; i++)
        for (let j = 0; j < boughs; j++) {
          const a = rot + i * 1.9 + (j * 6.283) / boughs + rand() * 0.2, base = 0.06 + (0.92 / tiers) * i;
          const r = (wide ? 0.55 * wide : 0.3 * h) * (1.04 - base) * (0.75 + rand() * 0.45), low = base - 0.04 - rand() * 0.05;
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
function timber(rows, material, scene, owner = "stumps") {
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
      for (let k = 0; k < 9; k++) colors.push((k < 6 ? 39 : 22) + (owner ? 0 : SHOWN), 0, 0, owner || k < 6 ? 19 : 18);
    }
    own.push([x, y, (pos.length - from) / 3]);
  }
  if (!pos.length) return;
  // With an index chunks.js can divide them.
  const index = Uint32Array.from({ length: pos.length / 3 }, (_, i) => i);
  const mesh = batch(new Float32Array(pos), new Uint8Array(colors), index, material);
  felling.own(mesh.geometry, own, true, owner ? lives.number(owner) : 0);
  mesh.name = "Stumps and logs";
  scene.add(mesh);
}
// Firs with every bough. Other plants as middle_distance.py bakes them: a trunk, and
// leaves on planes that cross in it and stay in place as one walks past.
// A row may end with a mark of the first forest and with the width of the crown, where a
// photograph gives one.
// shown holds the rows of planting.json. They have their own years, so the shader leaves them on the
// ground from before the streets were graded and on that of the later town. Of all other plants
// it hides what stands on the first and what is low on the second.
const SHOWN = 128;
function* planting(rows, material, scene, near = false, shown = new Set()) {
  const firs = rows.filter(([kind]) => kind === "Fir" || kind === "Young");
  if (firs.length) yield* woodland(firs.map((row) => {
    const [kind, x, y, z, h, turn, , wide] = row;
    return Object.assign([kind === "Young" ? "Fir young" : kind, x, y, z, h / 20, turn], { wide, shown: shown.has(row) });
  }), material, scene, near);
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
    for (const row of square) {
      const [kind, x, y, z, h, turn, , wide] = row, known = shown.has(row) ? SHOWN : 0;
      const foot = z - 0.18, first = pos.length / 3;
      const look = Math.floor(Math.abs(x * 17 + y * 31)) % 8, vary = Math.abs(x * 3.7 + y * 1.3) % 1;
      // As trees.look() marks the plants of the bake.
      const marks = 8 * Math.max(0, KINDS.indexOf(kind.toLowerCase())) + 32 * Math.floor((Math.abs(x * 3.71 + y * 1.93) % 1) * 4);
      if (h > 2.7) {
        const r = Math.min(0.29, h * 0.015), top = foot + h * 0.36;
        for (let j = 0; j < 5; j++) {
          const [a, b] = [j, j + 1].map((q) => turn + q * 1.2566);
          const low = point(x + r * Math.cos(a), y + r * Math.sin(a), foot, 39 + known, 0, 0, 26);
          index.push(low, point(x + r * Math.cos(b), y + r * Math.sin(b), foot, 39 + known, 0, 0, 26), point(x, y, top, 39 + known, 0, 0, 26));
        }
      }
      const planes = h > 9 ? 4 : 3, half = wide ? 0.55 * wide : h * (0.5 + 0.1 * vary) * (kind === "Brush" ? 1.2 : 1);
      for (let j = 0; j < planes; j++) {
        const a = turn + (j * Math.PI) / planes, u = Math.cos(a) * half, v = Math.sin(a) * half;
        const top = foot + h * (1 - 0.05 * j), m = 53 + known, ao = ((look + 3 * j) % 8) + marks;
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
    if (version !== felling.version || first !== when.now < GONE) {
      at = "";
      first = when.now < GONE;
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
      atOnce(planting(first ? cells.get(key) : cells.get(key).filter((row) => !row[6]), material, square, true));
      built.set(key, square);
      group.add(square);
    }
  };
  return Object.assign(thicket, { add });
}

// What the town is painted with. Its pictures and tables come later.
export function* paint(canvas) {
  const scene = new T.Scene(), { renderer, software, target, trial, send, fill, left, ready, rest } = easel(canvas, off("chip"));
  yield;
  const field = yield* streets();
  const material = new T.ShaderMaterial({
    name: "Town",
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
      ...doorway,
      ...water,
      ...afloat,
      seaPass: { value: 0 },
      crowns: { value: null },
      reflection: { value: null },
      reflectionVP: { value: new T.Matrix4() },
      seaTime: { value: 0 },
      streetField: { value: field.streetField },
      lanes: { value: field.lanes },
      stretches: { value: field.stretches },
      roads: { value: null },
      outskirts: { value: null },
      reach: { value: [0, 0, 1, 1] },
      earlyMill: { value: false },
      schoolCut: { value: false },
      lowBank: { value: false },
      view: { value: 0 },
      streetCut: { value: 0 },
      visibility: { value: 0 },
      grocery: { value: false },
      palette: { value: Array.from({ length: 48 }, () => new T.Vector3()) },
    },
    side: T.DoubleSide,
  });
  material.shade = new T.ShaderMaterial({ name: "Town shadows", vertexShader: vertex, fragmentShader: cast, uniforms: material.uniforms, side: T.DoubleSide, colorWrite: false });
  const depths = off("depth") ? null : depthFirst(scene, material);
  const pass = new T.Scene(), uniforms = {
    capture: { value: target.texture },
    daylight: sunTrail.uniforms.daylight,
    ...iris.uniforms,
    sceneDepth: { value: target.depthTexture },
    stretch,
    invProjection: { value: new T.Matrix4() },
    shadeContacts: { value: true },
    pixel: { value: new T.Vector2() },
    amount: { value: 1 },
  };
  pass.add(whole(uniforms, finish));
  // The corners of the town, for its programs.
  const corners = batch(new Float32Array(9), new Uint8Array(12), new Uint32Array(3), material, new Uint16Array(3));
  send([corners, ...depths ? [new T.Mesh(corners.geometry, depths.look)] : []]);
  send([whole({ ...uniforms, capture: { value: trial.texture }, sceneDepth: { value: trial.depthTexture } }, finish)], { surface: null });
  return { renderer, software, target, send, fill, left, ready, rest, scene, material, depths, pass, uniforms };
}
// A pass over the whole picture.
const whole = (uniforms, fragmentShader) => new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
  uniforms, fragmentShader, depthTest: false, depthWrite: false,
  vertexShader: "varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}",
}));
// Makes the walk in steps for spare.js, so that the page goes on while it does.
export function* createViewer(canvas, painted, campus, shore, ranges, probe, roads, slope, city, flats, point) {
  const { renderer, software, target, send, fill, left, ready, rest, scene, material, depths, pass, uniforms } = painted, strandBounds = city.strand.bounds;
  lives.load(city);
  felling.load(city);
  const camera = new T.PerspectiveCamera(45, 1, 0.25, 650);
  // The card makes the programs of the land while the page goes on with the rest of it.
  function ahead(world) {
    const land = [];
    world.traverse((mesh) => mesh.material && land.push(mesh));
    send(land);
  }
  uniforms.invProjection.value = camera.projectionMatrixInverse;
  const { meta } = campus;
  material.uniforms.palette.value.forEach((colour, i) => colour.set(...(meta.palette[i]?.slice(1) || [0, 0, 0])));
  yield;
  const mirror = new T.PerspectiveCamera();
  const tide = surfaceOf(0, on("order"));
  material.uniforms.roads.value = roadStrips(roads, renderer);
  yield;
  decode(campus, meta, scene, material, city.campusOwners);
  ahead(scene);
  yield;
  // Campus trees that the wharf panoramas do not show, from trees.json.
  const cut = new Map(city.campusCuts.map(([x, y, s]) => [`${x},${y}`, s]));
  const kept = meta.trees.map(([k, x, y, z, s, ...r]) => [k, x, y, z, s * (cut.get(`${x},${y}`) ?? 1), ...r]).filter((q) => q[4] > 0);
  const terrain = makeTerrain(scene.getObjectByName("land"), kept);
  terrain.woods = standing(terrain.woods, city);
  yield;
  // Keep the planted campus locations and lower the old background firs
  // that obscure the school and the isolated tree in Peterson’s panorama.
  for (const tree of terrain.woods) {
    const [kind,x,y,z,s]=tree;
    if (kind==="Fir") tree[4]=Math.max(.2,(wharfSkyline(city.peterson,x,y,z+20*s)-z)/20);
  }
  yield;
  yield* woodland(terrain.woods, material, scene);
  ahead(scene);
  yield;
  const grown = [...scene.children];
  const close = ([, x, y]) => x > city.xs[0] - 60 && x < 185 && y > city.ys[0] && y < city.ys.at(-1) + 40;
  const plants = city.foliage.filter(([kind]) => !WOOD.includes(kind));
  yield* planting(plants.filter(close), material, scene, false, new Set(city.foliage.slice(0, city.sown?.length ?? 0)));
  yield;
  // Those of a record have years of their own.
  const seen = city.sown?.length ?? 0;
  timber(city.foliage.slice(seen).filter(([kind]) => WOOD.includes(kind)), material, scene);
  timber(city.foliage.slice(0, seen).filter(([kind]) => WOOD.includes(kind)), material, scene, null);
  yield;
  const { scene: far, render: landscape, slopes, cover, ground, stand, stock, plant } = yield* horizon(
    shore, ranges, probe, material.uniforms, slope, city, plants.filter(p => !close(p)), flats, point);
  yield;
  scene.add(...cover);
  ahead(scene);
  ahead(far);
  terrain.outland = ground;
  launch(city, ground.bed);
  const thicket = nearWood(stock, stand, material, scene);
  const shadows = caster(scene, light, software);
  // Changes with whatever may cast a shadow: the tiles, the later town and the date.
  const standingNow = () => scene.children.reduce((sum, m) => sum + (m.visible ? m.id * 7 + m.children.length : 0), 0) + ":" + when.now + ":" + season.uniforms.season.value.y;
  let shared = false;
  const near = on("order") ? townFirst(renderer, scene) : null;
  if (near) send(near.looks);
  function renderWorld(eye, read = true) {
    stretch.value = 1;
    // With one range of depth the woods stand before the town, and little of them is hidden.
    if (near && !shared) {
      stretch.value = near.stretch;
      // The mirror of the bay is too small to gain by depths that go first.
      near(eye, (eye) => landscape(renderer, eye, false), eye === camera && depths ? (eye) => depths(renderer, eye) : null, { blend: off("samples"), read });
      return;
    }
    // Three.js blends the samples of the edges at the end of every pass. Only the last needs it.
    const surface = renderer.getRenderTarget(), { samples } = surface;
    if (!off("samples")) surface.samples = 0;
    landscape(renderer, eye, shared);
    if (!shared) renderer.clearDepth();
    renderer.autoClear = false;
    // The mirror of the bay is too small to gain by it.
    if (eye === camera) depths?.(renderer, eye);
    surface.samples = samples;
    renderer.render(scene, eye);
    renderer.autoClear = true;
  }
  const motionTarget = surfaceOf(0, !!near);
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const watch = lookout(whole);
  send([watch.mesh], { wait: true });
  const rain = rainfall(shadows.roof, uniforms.pixel);
  const sky = new T.Color(0.776, 0.804, 0.963), own = new T.Color();
  function resize() {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1,
      ar = w / h;
    const [X, Y] = pictureSize(w, h, devicePixelRatio);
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
  const onStrand = ({ x, y }) => strandBounds && x >= strandBounds[0] && x <= strandBounds[1] && y >= strandBounds[2] && y <= strandBounds[3];
  // Sets the camera and all that goes by it. The later town builds what is near the eye.
  function aim(pose, flight = null, cameras = null) {
    // Scale the walking lens.
    // Survey frames use their own calibrated projection and crop.
    camera.zoom = !pose.photo ? enlarged(pose) : 1;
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
    thicket(!pose.photo ? pose : null);
    material.uniforms.visibility.value = pose.photo
      ? panorama
        ? 1
        : 0
      : T.MathUtils.smoothstep(pose.y, 88, 244);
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
    if (pose.photo) {
      const q = pose.photo;
      photoLens(camera,q,q.box);
      const cut = document.getElementById("cutaway").checked;
      // F, S and AS look over open water. Preserve depth precision for
      // window casings and fences several hundred metres up the hill.
      camera.near = ["F", "S", "AS"].includes(q.letter) ? 4 : !cut ? 0.15 : q.near ?? (material.uniforms.schoolCut.value ? 18 : 0.15);
    } else {
      camera.near = 0.075;
      // Through a telescope the eye is where its glass is, and one stands behind it.
      if (pose.glass) {
        camera.position.set(...pose.glass.at);
        // It has to get there through the room.
        if (!flight) camera.near = pose.glass.near ?? camera.near;
      }
      else camera.position.set(pose.x, pose.z + 1.67, -pose.y);
      camera.rotation.set(pose.pitch, pose.yaw - Math.PI / 2, pose.roll ?? 0, "YXZ");
      camera.fov = walkFov(camera.aspect);
    }
    // Beyond the town's own ground, and in photographs from the far side of
    // the flats, the woods of the relief stand before the town. There the two
    // passes share one range of depth.
    const beyond = !pose.photo && terrain.outland.beyond(pose.x, pose.y);
    shared = beyond || camera.position.z > -city.place.gasworks.ys[0];
    if (shared) {
      camera.near = beyond ? 0.3 : 1.2;
      camera.far = 205000;
    }
    const clearCupola = pose.photo?.j === 10 && document.getElementById("cutaway").checked;
    for (const m of grown)
      m.visible =
        (panorama || (pose.x > -330 && pose.y > -325) || onStrand(pose)) && !(clearCupola && m.name === "Woodland");
    camera.updateProjectionMatrix();
    if (flight) travel(camera, flight);
    cameras?.draw(!!pose.photo || !!flight || !!pose.glass);
    (view.later ?? view.streets)?.update?.(pose, camera);
  }
  // moving: false, or true, or the share of the usual size in motion.
  function draw(pose, effect, moving = false, flight = null, cameras = null) {
    aim(pose, flight, cameras);
    const surface = moving ? motionTarget : target;
    if (moving) sizeMotion(+moving);
    uniforms.capture.value = surface.texture;
    uniforms.shadeContacts.value = !moving;
    uniforms.sceneDepth.value = moving ? null : target.depthTexture;
    // Mirror the eye and its pitch about the water line. Project back from
    // world coordinates so the reflected geometry stays attached to its piles.
    const u = material.uniforms, standing = standingNow();
    u.seaPass.value = 0;
    camera.updateMatrixWorld();
    shadows.update(renderer, camera, standing, { moving: !!moving || view.hurried, live: view.live, photo: !!pose.photo && !flight });
    const air = light.other.value ? own.setRGB(...light.skyLow.value) : sky;
    if (!view.calm) u.seaTime.value = performance.now() * 0.00037;
    if (!flight && !pose.photo && ((pose.x < -370 && pose.y < -282) || (onStrand(pose) && pose.x < -345))) {
      mirror.copy(camera);
      mirror.layers.disable(1);
      mirror.position.y = 2 * sea.level - camera.position.y;
      mirror.rotation.set(-pose.pitch, pose.yaw - Math.PI / 2, -(pose.roll ?? 0), "YXZ");
      mirror.updateMatrixWorld();
      u.reflectionVP.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
      u.reflection.value = null;
      u.seaPass.value = -1;
      renderer.setRenderTarget(tide);
      renderer.setClearColor(air);
      renderWorld(mirror, false);
      u.reflection.value = tide.texture;
      u.seaPass.value = 1;
    }
    renderer.setRenderTarget(surface);
    renderer.setClearColor(air);
    // In motion only the iris asks for depths. Rain and snow fall nearer than the hills.
    renderWorld(camera, !moving || light.night.value > 0);
    if (!flight && !pose.photo) pose.glass?.veil?.(renderer, camera);
    uniforms.amount.value = pose.photo ? 0 : effect;
    show();
    if (!flight) watch.look(renderer, camera, !!pose.photo, surface.depthTexture, !!moving);
    wetted = rain.any && !pose.photo ? surface.depthTexture : null;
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
  // Sends all shaders to the graphics card ahead of time. Otherwise each is made when its
  // first mesh comes into view, and the walk stands still meanwhile.
  // Materials that no mesh has yet come as a list.
  // With seen, what is not in the picture of the camera waits until view.rest() is called.
  const met = new WeakSet();
  function prepare(more = [], seen = false) {
    const all = [], inView = [], frustum = new T.Frustum(), ball = new T.Sphere();
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const shows = (mesh) => {
      if (leftOut(mesh)) return false; // Its pieces show instead of it.
      for (let m = mesh; m; m = m.parent) if (!m.visible) return false;
      const { boundingSphere } = mesh.geometry;
      return !mesh.frustumCulled || !(boundingSphere?.radius >= 0) || frustum.intersectsSphere(ball.copy(boundingSphere).applyMatrix4(mesh.matrixWorld));
    };
    for (const world of [far, scene]) {
      if (seen) world.updateMatrixWorld();
      world.traverse((mesh) => {
        if (!mesh.material) return;
        if (!met.has(mesh)) met.add(mesh), all.push(mesh);
        if (seen && shows(mesh)) inView.push(mesh);
      });
    }
    const [now, later] = seen ? [all.filter(shows), all.filter((mesh) => !shows(mesh))] : [all, []];
    send(now);
    // Their corners, too, but not before the large meshes are in pieces.
    if (seen) fill(inView);
    send(more.map((look) => new T.Mesh(new T.BufferGeometry(), look)));
    // By night, and on a dull day, nothing has a shadow.
    if (shadows.any) send(now.filter((mesh) => mesh.material.shade).map((mesh) => new T.Mesh(mesh.geometry, mesh.material.shade)), { surface: shadows.surface });
    send(later, { wait: true });
    send(rain.scene.children, { surface: null, wait: !rain.any });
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
  // Firs of the first forest, as [x, y, z, height, the year in which it was cut]. What is lower
  // than 5 m is the brush under them, which shows from near by only.
  function forest(rows) {
    for (const [x, y, z, h, end] of rows) {
      felling.until(x, y, end);
      thicket.add([h < 5 ? "Brush" : "Fir", x, y, z, h, (Math.abs(x) * 7.3) % 6, true]);
    }
    const cells = new Map();
    for (const [x, y, z, h] of rows) {
      if (h < 5) continue;
      const key = Math.floor(x / 200) + "," + Math.floor(y / 200);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(x, z, -y, h);
    }
    cells.forEach(plant);
  }
  // The buildings of data/later/index.js join as view.later once they are made. Until then
  // view.streets are what there is of the streets around them.
  // calm: only the light has moved on, and the waves of a still picture stay where they are.
  // live and hurried are for the shadows: machines at work, and hours or years that run past.
  const view = { live: false, hurried: false, calm: false, forest, headlight, material, aim, draw, fall, get falling() { return !!wetted; }, prepare, left, ready, rest, resize, scene, far, camera, renderer, terrain, software, first: null, streets: null, later: null };
  return view;
}
