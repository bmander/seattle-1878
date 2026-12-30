// The large meshes of the town are drawn in pieces that lie together, so that what is
// behind the eye is left out, and without the triangles of what does not stand at the
// date. The whole mesh stays in the scene as it was, for picking, sounds, outlines and
// all who change its corners or its index. It only is not drawn itself: its pieces hang
// below it and follow its changes. A ray asks them where to look. Each piece has copies of its
// own corners, made when it first comes into view, and the page lets them go once they are on
// the graphics card. So the card holds only what has been in view, and counts it with 16 bits.
import * as T from "three";
import { ballAbout } from "./meshes.js";
import { lives } from "./lives.js";
import { passing } from "./passing.js";
import { EVER, gliding } from "./sift.js";
import { ROOTS, SEA, sea } from "./tide.js";
import { when } from "./time.js";

// Metres of the smallest square, triangles from which a square is divided, and the width
// from which a triangle lies with others of its size, so that it does not widen the rest.
const CELL = 16, MOST = 5000, WIDE = 40;

// The squares of a tree: groups of triangles, each in the order of the mesh, since of two
// faces in one plane the later one shows. The far relief is wide and mostly empty, so the
// triangles are divided and not the squares counted.
export function squares(position, index, most = MOST) {
  const n = index.length / 3, p = position.array, column = new Uint16Array(n), row = new Uint16Array(n);
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
  for (let k = 0; k < index.length; k++) {
    const x = p[3 * index[k]], z = p[3 * index[k] + 2];
    if (x < west) west = x;
    if (x > east) east = x;
    if (z < south) south = z;
    if (z > north) north = z;
  }
  let across = 1, w = 0;
  while (across * CELL < Math.max(east - west, north - south) + 1) across *= 2;
  const near = new Uint32Array(n), wide = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const a = 3 * index[3 * i], b = 3 * index[3 * i + 1], c = 3 * index[3 * i + 2];
    const xa = p[a], xb = p[b], xc = p[c], za = p[a + 2], zb = p[b + 2], zc = p[c + 2];
    const l = xa < xb ? (xa < xc ? xa : xc) : xb < xc ? xb : xc, r = xa > xb ? (xa > xc ? xa : xc) : xb > xc ? xb : xc;
    const s = za < zb ? (za < zc ? za : zc) : zb < zc ? zb : zc, t = za > zb ? (za > zc ? za : zc) : zb > zc ? zb : zc;
    column[i] = ((l + r) / 2 - west) / CELL;
    row[i] = ((s + t) / 2 - south) / CELL;
    if (r - l > WIDE || t - s > WIDE) wide[w++] = i;
    else near[i - w] = i;
  }
  const out = [];
  // Triangles of one square that is size cells wide, a power of two. They are counted in a grid of
  // 64 by 64, and what is still too much in one place of that goes through the same again.
  function divide(faces, size) {
    if (!faces.length) return;
    if (faces.length <= most || size === 1) return void out.push(faces);
    const wide = Math.min(64, size), shift = Math.log2(size / wide), mask = wide - 1;
    const counts = new Uint32Array(wide * wide), place = new Uint32Array(wide * wide), lists = [];
    for (let k = 0; k < faces.length; k++) counts[((column[faces[k]] >> shift) & mask) + wide * ((row[faces[k]] >> shift) & mask)]++;
    (function gather(i, j, size) {
      let sum = 0;
      for (let b = j; b < j + size; b++) for (let a = i; a < i + size; a++) sum += counts[a + wide * b];
      if (!sum) return;
      const half = size / 2;
      if (sum > most && size > 1) return void [j, j + half].forEach((b) => [i, i + half].forEach((a) => gather(a, b, half)));
      for (let b = j; b < j + size; b++) for (let a = i; a < i + size; a++) place[a + wide * b] = lists.length;
      lists.push(new Uint32Array(sum));
    })(0, 0, wide);
    const ends = new Uint32Array(lists.length);
    for (let k = 0; k < faces.length; k++) {
      const f = faces[k], q = place[((column[f] >> shift) & mask) + wide * ((row[f] >> shift) & mask)];
      lists[q][ends[q]++] = f;
    }
    for (const list of lists) divide(list, size / wide);
  }
  divide(near.slice(0, n - w), across);
  divide(wide.slice(0, w), across);
  return out;
}

// The sphere of computeBoundingSphere(), which makes a vector of every corner. The town has two
// million of them.
export function enclose(geometry) {
  const [x, y, z, far] = ballAbout(geometry.attributes.position.array);
  geometry.boundingSphere = new T.Sphere(new T.Vector3(x, y, z), far);
}

const box = new T.Box3(), frustum = new T.Frustum(), both = new T.Matrix4(), ray = new T.Ray();
const nowhere = new T.Sphere(new T.Vector3(), -Infinity);
// Leaves a mesh out of the next picture, but not from under the pointer.
export const showing = (mesh, seen) => ((mesh.boundingSphere = seen ? undefined : nowhere), seen);
export const leftOut = (mesh) => mesh.boundingSphere === nowhere;
// For what never moves once it is made. Three.js would work out the place of every mesh again in
// each pass of every picture, and the land and the houses are more than a thousand.
export function immobile(mesh) {
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  return mesh;
}

// Numbers the corners that some triangles of an index use, in the order in which they come. `own` has
// the old number of each and `links` the new ones of the triangles. The table is one of open places.
let keys = new Uint32Array(1 << 15), values = new Uint32Array(1 << 15);
export function numbered(faces, index) {
  const n = 3 * faces.length, own = new Uint32Array(n), links = new (n > 65535 ? Uint32Array : Uint16Array)(n);
  while (keys.length < 2 * n) (keys = new Uint32Array(2 * keys.length)), (values = new Uint32Array(keys.length));
  const shift = Math.clz32(keys.length) + 1, last = keys.length - 1;
  let count = 0, at = 0;
  keys.fill(0);
  for (const f of faces) for (let k = 3 * f; k < 3 * f + 3; k++) {
    const key = index[k] + 1;
    let i = Math.imul(key, 0x9e3779b1) >>> shift;
    while (keys[i] && keys[i] !== key) i = (i + 1) & last;
    if (!keys[i]) (keys[i] = key), (values[i] = count), (own[count++] = key - 1);
    links[at++] = values[i];
  }
  return { own: own.slice(0, count), links };
}
// The rows of some corners.
function rows({ array, itemSize: size }, own) {
  const list = new array.constructor(size * own.length);
  for (let i = 0, at = 0; i < own.length; i++) for (let k = size * own[i], end = k + size; k < end;) list[at++] = array[k++];
  return list;
}
// The numbers of the piece that was asked for last, for its lists are made one after another.
let latest = {};

export function split(mesh, { owners = true, most } = {}) {
  const { geometry } = mesh, { position, owner } = geometry.attributes, source = geometry.index;
  if (leftOut(mesh)) return;
  const pieces = squares(position, source.array, most).map((faces) => {
    const g = new T.BufferGeometry();
    // Until it is in view it only shows what kinds of corners it has.
    for (const [name, attribute] of Object.entries(geometry.attributes)) g.setAttribute(name, attribute);
    g.setIndex(new T.BufferAttribute(new Uint16Array(0), 1));
    g.index.count = 3 * faces.length;
    g.boundingBox = new T.Box3();
    g.boundingSphere = new T.Sphere();
    const m = new T.Mesh(g, [mesh.material].flat()[0]);
    m.name = mesh.name + " part";
    m.renderOrder = mesh.renderOrder;
    m.layers.mask = mesh.layers.mask;
    m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false;
    // Whoever looks for what is under the pointer finds the whole mesh.
    m.raycast = () => {};
    mesh.add(m);
    const piece = { m, g, faces, shape: -1, index: -1, position: -1, order: -1, ranges: "", from: EVER, to: -EVER };
    // For who hands it to the card before it is drawn.
    m.userData.shape = () => shape(piece);
    return piece;
  });
  const attributes = Object.entries(geometry.attributes), version = () => attributes.reduce((sum, [, a]) => sum + a.version, source.version);
  function numbers(piece) {
    const now = version();
    if (latest.piece !== piece || latest.version !== now) latest = { piece, version: now, ...numbered(piece.faces, source.array) };
    return latest;
  }
  // Gives a piece its own corners, and again when those of the whole mesh have changed.
  function shape(piece) {
    const now = version(), { g } = piece;
    if (piece.shape === now) return;
    if (piece.shape >= 0) g.dispose();
    piece.shape = now;
    piece.index = -1;
    const { own, links } = numbers(piece);
    for (const [name, a] of attributes) g.setAttribute(name, passing(new T.BufferAttribute(rows(a, own), a.itemSize, a.normalized), () => rows(a, numbers(piece).own)));
    g.setIndex(new T.BufferAttribute(new links.constructor(0), 1));
    g.index.count = links.length;
    passing(g.index, () => sorted(piece, piece.year ?? Math.fround(when.now), ranges()).array);
  }
  mesh.boundingSphere = nowhere;
  geometry.addEventListener("dispose", () => pieces.forEach(({ g }) => g.dispose()));
  // The parts of the index that are drawn, as [start, end] in triangles, and the material of each.
  const ranges = () => {
    const { start, count } = geometry.drawRange, end = Math.min(source.count, start + count);
    if (!Array.isArray(mesh.material)) return [[start / 3, end / 3, 0]];
    return geometry.groups.map((q) => [Math.max(start, q.start) / 3, Math.min(end, q.start + q.count) / 3, q.materialIndex]).filter(([a, b]) => b > a);
  };
  function bound(piece) {
    // The church changes its corners by its index alone.
    if (piece.position === position.version && piece.order === source.version) return;
    const p = position.array, index = source.array;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (const f of piece.faces) for (let k = 3 * f; k < 3 * f + 3; k++) {
      const v = 3 * index[k], x = p[v], y = p[v + 1], z = p[v + 2];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    box.min.set(x0, y0, z0);
    box.max.set(x1, y1, z1);
    piece.g.boundingBox.copy(box);
    box.getBoundingSphere(piece.g.boundingSphere);
    piece.position = position.version;
    piece.order = source.version;
  }
  // Finds just what a ray finds in the whole mesh, in the same order, but looks only at the
  // pieces that it meets. The base has more than a million triangles.
  const few = new T.Mesh(new T.BufferGeometry());
  few.matrixAutoUpdate = few.matrixWorldAutoUpdate = false;
  few.geometry.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);
  mesh.raycast = (caster, hits) => {
    ray.copy(caster.ray).applyMatrix4(both.copy(mesh.matrixWorld).invert());
    const met = pieces.filter((piece) => {
      bound(piece);
      // A flat piece must not be missed by a rounding.
      return ray.intersectsBox(box.copy(piece.g.boundingBox).expandByScalar(0.01));
    });
    if (!met.length) return;
    few.matrixWorld.copy(mesh.matrixWorld);
    for (const [name, attribute] of Object.entries(geometry.attributes)) few.geometry.setAttribute(name, attribute);
    const most = met.reduce((sum, { faces }) => sum + faces.length, 0), many = Array.isArray(mesh.material);
    for (const [a, b, look] of ranges()) {
      const list = new Uint32Array(most), found = [];
      let n = 0;
      for (const { faces } of met) for (const f of faces) if (f >= a && f < b) list[n++] = f;
      const faces = list.subarray(0, n).sort(), index = new Uint32Array(3 * n);
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) index[3 * i + k] = source.array[3 * faces[i] + k];
      few.geometry.setIndex(new T.BufferAttribute(index, 1));
      few.material = many ? mesh.material[look] : mesh.material;
      few.raycast(caster, found);
      for (const hit of found) {
        hit.faceIndex = faces[hit.faceIndex];
        hit.object = mesh;
        if (many) hit.face.materialIndex = look;
        hits.push(hit);
      }
    }
  };
  // The index of a piece: what is drawn and stands, then what is drawn and does not.
  // As sift(), but in one go. It runs while one turns, and with sift() it takes twice as long.
  function sorted(piece, year, spans) {
    const { faces } = piece, { links } = numbers(piece), array = new links.constructor(links.length), from = source.array;
    const table = owners && owner ? lives.uniforms.lives.value.image.data : null;
    const rest = [];
    let at = 0, start = -EVER, end = EVER;
    const put = (i) => {
      for (let k = 3 * i; k < 3 * i + 3; k++) array[at++] = links[k];
    };
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      if (!spans.some(([a, b]) => f >= a && f < b)) continue;
      const o = table ? owner.array[from[3 * f]] : 0;
      if (!o) {
        put(i);
        continue;
      }
      const a = table[2 * o], b = table[2 * o + 1];
      if (a <= year) start = Math.max(start, a);
      else end = Math.min(end, a);
      if (b <= year) start = Math.max(start, b);
      else end = Math.min(end, b);
      if (year >= a && year < b) put(i);
      else rest.push(i);
    }
    const alive = at;
    rest.forEach(put);
    return { array, from: start, to: end, alive, all: at };
  }
  function fill(piece, year, spans, key) {
    const { array, ...found } = sorted(piece, year, spans), { index } = piece.g;
    index.array = array;
    index.needsUpdate = true;
    Object.assign(piece, found, { year, index: source.version, ranges: key });
  }
  // Who looks for what is in view asks for the places before the first picture.
  pieces.forEach(bound);
  mesh.userData.cull = (frustum) => {
    const year = Math.fround(when.now), spans = ranges(), key = spans.join(), now = version();
    for (const piece of pieces) {
      bound(piece);
      if (!(piece.m.visible = frustum.intersectsBox(piece.g.boundingBox))) continue;
      if (piece.shape !== now) shape(piece);
      const changed = piece.index !== source.version || piece.ranges !== key, other = !(year >= piece.from && year < piece.to);
      if (changed || (other && !gliding())) fill(piece, year, spans, key);
      const count = year >= piece.from && year < piece.to ? piece.alive : piece.all;
      piece.g.setDrawRange(0, count);
      piece.m.visible = count > 0;
    }
  };
  return pieces;
}

// The mirror of the bay is small, broken by waves and fades with the distance. The joinery
// of the tiles shows in it from close by only, and stumps, mountains and all that is far not at all.
function mirrored(name) {
  if (/^(Woodland|Plants|Stumps and logs|Ranges|Lake .*)$/.test(name)) return 0;
  if (/^-?\d+_-?\d+_\d$/.test(name)) return 45;
  // The houses along the shore and the hills around show from afar.
  return /^(outer|Sound|Seam|Tide flats|Hidden by flats|Beacon Hill and south flats|Fir cover)$/.test(name) ? Infinity : 400;
}

// Chooses the pieces of a scene anew for every eye, so also for the one below the water.
// On foot what is behind the walls is left out too, see hidden.js. Photographs cut walls away.
export function culled(scene, { walls = null, afoot = () => false, mirror = () => false } = {}) {
  let through = false, reach = Infinity, eye;
  // The shaders let ships and floats down with the tide, and piles go on into the ground below the water. What
  // reaches the high tide may show down to there.
  const deep = new T.Box3(), low = (box) => {
    if (sea.drop > -0.01 || box.min.y > SEA + 0.5 || box.min.y < ROOTS) return box;
    deep.copy(box).min.y = ROOTS;
    return deep;
  };
  const view = { intersectsBox: (given) => {
    const box = low(given);
    return (reach === Infinity || box.distanceToPoint(eye) < reach) && frustum.intersectsBox(box) && !(through && walls.hides(box));
  } };
  scene.onBeforeRender = (_renderer, _scene, camera) => {
    // The pass of the depths has chosen for this very picture, see depthFirst.js.
    if (scene.userData.chosen === camera) return;
    frustum.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    // The later ground comes a little toward the eye in depth, see shader.js there.
    frustum.planes[4].constant += 0.01 * camera.far;
    const below = mirror();
    (through = afoot(camera)), (eye = camera.position);
    if (through) walls.look(camera, both, Math.fround(when.now));
    scene.traverseVisible((m) => {
      if (!m.userData.cull) return;
      reach = below ? mirrored(m.name) : Infinity;
      m.userData.cull(view);
    });
  };
}
const WHOLE = new Set(["Woodland", "Plants", "Hidden by hills", "Hidden by flats", "Tide flats", "Sound", "Ranges", "Fir cover", "Lake Union"]);
// Splits all that is large in a scene, one mesh after another for
// spare.js. The hills that only hide have no dates.
export function* splitLarge(root) {
  const large = [];
  root.traverse((m) => {
    if (m.isMesh && !m.geometry.isInstancedBufferGeometry && m.geometry.index?.count / 3 > 1.6 * MOST) large.push(m);
  });
  for (const m of large) split(m, { owners: m.name !== "Hidden by hills" }), yield;
  // Smaller ones stay whole, and only go when they are hidden.
  root.traverse((m) => {
    if (!m.isMesh || !m.frustumCulled || m.userData.cull || m.boundingSphere || !WHOLE.has(m.name)) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    m.userData.cull = (view) => showing(m, view.intersectsBox(m.geometry.boundingBox));
  });
}
