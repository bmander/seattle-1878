// What stands wholly behind the walls near the eye need not be drawn. For every picture the
// large wall panels around the eye are laid into a small grid of depths, and boxes are held
// against it. A cell counts only where a single panel covers all of it, with the farthest
// depth in the cell, so that nothing is left out that shows, however fast one turns.
import * as T from "three";
import { trench, trenchedFrom } from "./clearing.js";
import { ABLAZE, ALARM, FIRE, yearAt } from "./time.js";
import { floats } from "./afloat.js";
import { lives } from "./lives.js";
import { doorway, gated } from "./studio/doorway.js";

const WIDE = 256, HIGH = 144, TILE = 8, AREA = 6, REACH = 260, MOST = 500, SQUARE = 32, SEA = -54.65;
const SEEN = [0, 1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 15];
// Boards, logs, bricks and roofs: what the shader never cuts holes into.
const SOLID = new Set([0, 1, 2, 3, 4, 5, 17, 18, 20, 22, 23, 24]);

// The flat panels of a mesh, from pairs of neighbouring triangles, as four corners each.
export function panels({ geometry }) {
  const { position: { array: p }, ink, owner } = geometry.attributes, index = geometry.index.array;
  const at = [], owners = [], areas = [], end = Math.min(index.length, geometry.drawRange.start + geometry.drawRange.count) - 5;
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), n = new T.Vector3();
  const near = (i, j) => Math.abs(p[3 * i] - p[3 * j]) + Math.abs(p[3 * i + 1] - p[3 * j + 1]) + Math.abs(p[3 * i + 2] - p[3 * j + 2]) < 1e-5;
  for (let t = 0; t < end; t += 3) {
    const kind = ink.array[4 * index[t]];
    // A ship is not always where its corners are, for it goes down with the tide.
    if (kind > 24 || kind !== ink.array[4 * index[t + 3]] || !SOLID.has(kind) || floats(owner.getX(index[t]))) continue;
    a.fromArray(p, 3 * index[t]), b.fromArray(p, 3 * index[t + 1]), d.fromArray(p, 3 * index[t + 2]);
    if (n.crossVectors(u.subVectors(b, a), v.subVectors(d, a)).length() < AREA) continue;
    // The corner of each that the other has not.
    const one = [index[t], index[t + 1], index[t + 2]], two = [index[t + 3], index[t + 4], index[t + 5]];
    const k = one.findIndex((i) => !two.some((j) => near(i, j))), l = two.findIndex((i) => !one.some((j) => near(i, j)));
    if (k < 0 || l < 0 || owner.getX(two[0]) !== owner.getX(one[0])) continue;
    const [i, j, m] = [one[k], one[(k + 1) % 3], one[(k + 2) % 3]];
    if (!two.some((q) => near(q, j)) || !two.some((q) => near(q, m))) continue;
    a.fromArray(p, 3 * i), b.fromArray(p, 3 * j), c.fromArray(p, 3 * two[l]), d.fromArray(p, 3 * m);
    n.crossVectors(u.subVectors(b, a), v.subVectors(d, a));
    const size = n.length();
    if (size < AREA || Math.min(a.y, b.y, c.y, d.y) < SEA + 0.01) continue;
    n.divideScalar(size);
    if (Math.abs(n.dot(u.subVectors(c, a))) > 0.002) continue;
    // Convex, that is, every corner turns the same way.
    const round = [a, b, c, d];
    if (!round.every((q, w) => {
      const r = round[(w + 1) % 4], s = round[(w + 2) % 4];
      return u.subVectors(r, q).cross(v.subVectors(s, r)).dot(n) > 1e-6;
    })) continue;
    for (const q of round) at.push(q.x, q.y, q.z);
    owners.push(owner.getX(one[0]));
    areas.push(size);
    t += 3;
  }
  return { at: new Float32Array(at), owners, areas };
}

// over() gives it another mesh for the first one.
export function hiding(mesh) {
  const depths = new Float32Array(WIDE * HIGH), tiles = new Float32Array((WIDE / TILE) * (HIGH / TILE)), left = new Float64Array(HIGH + 1), right = new Float64Array(HIGH + 1);
  let source = mesh.geometry;
  const version = () => `${source.index.version},${source.attributes.position.version},${source.drawRange.count}`;
  let made, walls, squares, list = [], from = null, day = NaN, dug, until, doors;
  function gather() {
    made = version();
    walls = panels(mesh);
    squares = new Map();
    from = null;
    until = new Map();
    doors = new Set(walls.owners.flatMap((_, i) => (gated(walls.at.subarray(12 * i, 12 * i + 12)) ? [i] : [])));
    for (let i = 0; i < walls.owners.length; i++) {
      const key = Math.floor(walls.at[12 * i] / SQUARE) * 10007 + Math.floor(walls.at[12 * i + 2] / SQUARE);
      if (!squares.has(key)) squares.set(key, []);
      squares.get(key).push(i);
    }
  }
  // The year in which a street cuts into a panel, asked only of those that matter.
  function cut(k) {
    if (!until.has(k)) {
      const year = trenchedFrom(walls.at.subarray(12 * k, 12 * k + 12));
      // What the great fire brought may be there from the alarm on, see burning.js.
      until.set(k, year > ABLAZE && year <= FIRE ? yearAt(ALARM) : year);
    }
    return until.get(k);
  }
  // The panels that look largest from about here.
  function choose(eye, year) {
    // The eye below the water sees nearly the same ones.
    if (from && day === year && Math.hypot(from.x - eye.x, from.z - eye.z) < 3) return;
    (from ??= new T.Vector3()).copy(eye);
    day = year;
    const rows = [], n = Math.ceil(REACH / SQUARE), a = Math.floor(eye.x / SQUARE), b = Math.floor(eye.z / SQUARE);
    for (let i = a - n; i <= a + n; i++) for (let j = b - n; j <= b + n; j++) for (const k of squares.get(i * 10007 + j) ?? []) {
      if (!lives.alive(walls.owners[k], year) || (doorway.gateOpen.value && doors.has(k))) continue;
      const o = 12 * k, x = (walls.at[o] + walls.at[o + 6]) / 2 - eye.x, y = (walls.at[o + 1] + walls.at[o + 7]) / 2 - eye.y, z = (walls.at[o + 2] + walls.at[o + 8]) / 2 - eye.z;
      const looks = walls.areas[k] / (x * x + y * y + z * z + 4);
      if (looks > 0.003 && year < cut(k)) rows.push([looks, k]);
    }
    list = rows.sort((p, q) => q[0] - p[0]).slice(0, MOST).map(([, k]) => k);
  }

  const e = new Float64Array(16), corners = [], kept = [];
  for (let i = 0; i < 6; i++) corners.push([0, 0, 0]), kept.push([0, 0, 0]);
  let near = 0.1;
  // Lays one panel into the grid. Depths are kept as one over the distance along the view.
  function lay(k) {
    const { at } = walls;
    let n = 0;
    for (let i = 0; i < 4; i++) {
      const o = 12 * k + 3 * i, x = at[o], y = at[o + 1], z = at[o + 2], q = corners[i];
      q[0] = e[0] * x + e[4] * y + e[8] * z + e[12];
      q[1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      q[2] = e[3] * x + e[7] * y + e[11] * z + e[15];
    }
    // Only what lies beyond the near plane is drawn.
    for (let i = 0; i < 4; i++) {
      const p = corners[i], q = corners[(i + 1) % 4];
      if (p[2] >= near) kept[n][0] = p[0], kept[n][1] = p[1], kept[n++][2] = p[2];
      if (p[2] >= near !== q[2] >= near) {
        const t = (near - p[2]) / (q[2] - p[2]);
        kept[n][0] = p[0] + t * (q[0] - p[0]), kept[n][1] = p[1] + t * (q[1] - p[1]), kept[n++][2] = near;
      }
    }
    if (n < 3) return;
    let low = Infinity, high = -Infinity, l = Infinity, r = -Infinity;
    for (let i = 0; i < n; i++) {
      const q = kept[i], w = 1 / q[2];
      q[0] = (q[0] * w * 0.5 + 0.5) * WIDE, q[1] = (q[1] * w * 0.5 + 0.5) * HIGH, q[2] = w;
      low = Math.min(low, q[1]), high = Math.max(high, q[1]), l = Math.min(l, q[0]), r = Math.max(r, q[0]);
    }
    const first = Math.max(0, Math.ceil(low + 0.01)), last = Math.min(HIGH, Math.floor(high - 0.01));
    if (last <= first || r <= 0 || l >= WIDE) return;
    // 1/w is flat over the picture: w0 + gx*x + gy*y.
    let gx = 0, gy = 0, best = 0;
    const [a] = kept;
    for (let i = 1; i + 1 < n; i++) {
      const b = kept[i], c = kept[i + 1], x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = c[0] - a[0], y2 = c[1] - a[1], size = x1 * y2 - x2 * y1;
      if (Math.abs(size) <= best) continue;
      best = Math.abs(size);
      gx = ((b[2] - a[2]) * y2 - (c[2] - a[2]) * y1) / size, gy = ((c[2] - a[2]) * x1 - (b[2] - a[2]) * x2) / size;
    }
    if (best < 1) return;
    const base = a[2] - gx * a[0] - gy * a[1] + Math.min(0, gx) + Math.min(0, gy);
    // Where each line between two rows enters and leaves the panel.
    for (let j = first; j <= last; j++) left[j] = Infinity, right[j] = -Infinity;
    for (let i = 0; i < n; i++) {
      const p = kept[i], q = kept[(i + 1) % n], [u, v] = p[1] < q[1] ? [p, q] : [q, p], way = (v[0] - u[0]) / (v[1] - u[1]);
      for (let j = Math.max(first, Math.ceil(u[1])); j <= Math.min(last, Math.floor(v[1])); j++) {
        const x = v[1] === u[1] ? u[0] : u[0] + (j - u[1]) * way;
        if (x < left[j]) left[j] = x;
        if (x > right[j]) right[j] = x;
      }
    }
    // Between two such lines a convex panel covers what it covers on both.
    for (let j = first; j < last; j++) {
      const s = Math.max(0, Math.ceil(Math.max(left[j], left[j + 1]) + 0.01)), t = Math.min(WIDE, Math.floor(Math.min(right[j], right[j + 1]) - 0.01));
      let w = base + gy * j + gx * s;
      for (let i = s, o = j * WIDE + s; i < t; i++, o++, w += gx) if (w > depths[o]) depths[o] = w;
    }
  }

  function look(camera, both, year) {
    // The town and the land behind it are seen by one eye, one after the other.
    if (made === version() && dug === trench.trenches.value && day === year && SEEN.every((k) => e[k] === both.elements[k])) return;
    if (made !== version()) gather();
    // Each digging makes a new map.
    if (dug !== trench.trenches.value) (dug = trench.trenches.value), (from = null), until.clear();
    choose(camera.position, year);
    depths.fill(0);
    e.set(both.elements);
    near = camera.near * 1.001;
    for (const k of list) lay(k);
    for (let j = 0; j < HIGH / TILE; j++) for (let i = 0; i < WIDE / TILE; i++) {
      let least = Infinity;
      for (let b = 0; b < TILE; b++) for (let o = (j * TILE + b) * WIDE + i * TILE, a = 0; a < TILE; a++, o++) if (depths[o] < least) least = depths[o];
      tiles[(j * WIDE) / TILE + i] = least;
    }
  }
  // Whether a box lies behind the panels in all of its picture.
  function hides({ min, max }) {
    let l = Infinity, r = -Infinity, low = Infinity, high = -Infinity, most = 0;
    for (let i = 0; i < 8; i++) {
      const x = i & 1 ? max.x : min.x, y = i & 2 ? max.y : min.y, z = i & 4 ? max.z : min.z;
      const w = e[3] * x + e[7] * y + e[11] * z + e[15];
      if (w <= near) return false;
      const k = 1 / w, u = (e[0] * x + e[4] * y + e[8] * z + e[12]) * k, v = (e[1] * x + e[5] * y + e[9] * z + e[13]) * k;
      if (u < l) l = u;
      if (u > r) r = u;
      if (v < low) low = v;
      if (v > high) high = v;
      if (k > most) most = k;
    }
    // Some surfaces come up to 0.6 percent toward the eye in depth.
    most *= 1.01;
    const a = Math.max(0, Math.floor((l * 0.5 + 0.5) * WIDE - 0.01)), b = Math.min(WIDE - 1, Math.floor((r * 0.5 + 0.5) * WIDE + 0.01));
    const c = Math.max(0, Math.floor((low * 0.5 + 0.5) * HIGH - 0.01)), d = Math.min(HIGH - 1, Math.floor((high * 0.5 + 0.5) * HIGH + 0.01));
    for (let j = Math.floor(c / TILE); j * TILE <= d; j++) for (let i = Math.floor(a / TILE); i * TILE <= b; i++) {
      if (tiles[(j * WIDE) / TILE + i] >= most) continue;
      for (let y = Math.max(c, j * TILE); y <= Math.min(d, j * TILE + TILE - 1); y++)
        for (let x = Math.max(a, i * TILE); x <= Math.min(b, i * TILE + TILE - 1); x++) if (depths[y * WIDE + x] < most) return false;
    }
    return true;
  }
  const over = (next) => ((source = (mesh = next).geometry), (made = undefined));
  return { look, hides, over, get panels() { return walls; }, get list() { return list; } };
}
