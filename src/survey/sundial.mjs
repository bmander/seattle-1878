// The sun of a photograph from its shadows, for seattle/tools/sundial.py. Somebody paints on the
// scan what lies in the shade of a thing and what lies in the sun beside it. From every painted
// spot the thing covers a piece of the sky. The sun stood in that piece for a spot in the shade,
// and outside of it for a spot in the sun. What is left of the sky after all spots is an hour,
// and a declination, which the sun has twice a year.
import { YEAR, declination, latitude, sunWith, way } from "../sun.js";
import { lives } from "../lives.js";
import { pointAt } from "./pointing.js";

const { min, max, abs, hypot, floor, ceil, round, sin, cos, asin, atan2, sqrt, log, PI } = Math, RAD = PI / 180;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = hypot(...a) || 1; return a.map((v) => v / n); };
const add = (a, b, t = 1) => a.map((v, i) => v + t * b[i]);
const inScene = ([x, y, z]) => [x, z, -y];

// ---- The sky where the sun can be: rows of a declination, columns of an hour.
const HIGH = declination(80.5 + YEAR / 4), DEC = 0.5, HOUR = 1 / 30, FROM = 3.5, TO = 20.5, LOW = 1;
const rows = floor((2 * HIGH) / DEC) + 1, columns = round((TO - FROM) / HOUR) + 1;
const decOf = (r) => -HIGH + (HIGH - ((rows - 1) * DEC) / 2) + r * DEC, hourOf = (c) => FROM + c * HOUR;
const toward = (dec, hour) => { const { alt, az } = sunWith(dec, hour); return way(alt, az); };
// The axis of the sky, and the points of its equator over the south and in the west.
const pole = way(latitude / RAD, 0), south = toward(0, 12), west = toward(0, 18);
const cells = new Float64Array(3 * rows * columns), up = new Uint8Array(rows * columns);
for (let r = 0, k = 0; r < rows; r++) for (let c = 0; c < columns; c++, k++) {
  cells.set(toward(decOf(r), hourOf(c)), 3 * k);
  up[k] = sunWith(decOf(r), hourOf(c)).alt > LOW;
}
export const sky = { rows, columns, decOf, hourOf, cells, up };

// Whether a triangle can throw no shadow on a place: it lies below, behind the face there, or off the
// band of the sky that the sun crosses. Most of a house goes that way.
const EDGE = sin((HIGH + 1) * RAD);
function idle(f, p, n) {
  const x = p[0], y = p[1], z = p[2], ax = f[0] - x, ay = f[1] - y, az = f[2] - z, bx = f[3] - x, by = f[4] - y, bz = f[5] - z, cx = f[6] - x, cy = f[7] - y, cz = f[8] - z;
  if (ay <= 0 && by <= 0 && cy <= 0) return true;
  if (n[0] * ax + n[1] * ay + n[2] * az <= 0 && n[0] * bx + n[1] * by + n[2] * bz <= 0 && n[0] * cx + n[1] * cy + n[2] * cz <= 0) return true;
  // Its middle, and how far it reaches from there in the sky.
  const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, mz = (az + bz + cz) / 3, far = sqrt(mx * mx + my * my + mz * mz);
  const wide = sqrt(max((ax - mx) ** 2 + (ay - my) ** 2 + (az - mz) ** 2, (bx - mx) ** 2 + (by - my) ** 2 + (bz - mz) ** 2, (cx - mx) ** 2 + (cy - my) ** 2 + (cz - mz) ** 2));
  return wide < far && abs(mx * pole[0] + my * pole[1] + mz * pole[2]) / far > EDGE + (1.6 * wide) / far;
}
// Marks the cells that a triangle covers, seen from a place. Its corners are given from there.
function cover(a, b, c, hit) {
  let p = cross(a, b), q = cross(b, c), r = cross(c, a);
  const side = dot(p, c);
  if (abs(side) < 1e-9) return;
  if (side < 0) [p, q, r] = [p, q, r].map((v) => v.map((x) => -x));
  // The part of the sky around it: from points along its edges, with room for how these bend.
  let low = 90, high = -90, first = 0, last = 0, start = null, bend = 0;
  const corners = [a, b, c].map(unit);
  for (let i = 0; i < 3; i++) {
    const from = corners[i], to = corners[(i + 1) % 3], long = 2 * asin(min(1, hypot(...add(to, from, -1)) / 2)), n = ceil(long / 0.2) || 1;
    bend = max(bend, long / n);
    for (let k = 0; k < n; k++) {
      const at = unit(from.map((v, j) => v + ((to[j] - v) * k) / n)), dec = asin(max(-1, min(1, dot(at, pole)))) / RAD, turn = atan2(dot(at, west), dot(at, south)) / RAD;
      low = min(low, dec), high = max(high, dec);
      start ??= turn;
      const off = ((turn - start + 540) % 360) - 180;
      first = min(first, off), last = max(last, off);
    }
  }
  const holds = (v) => dot(p, v) >= 0 && dot(q, v) >= 0 && dot(r, v) >= 0, minus = pole.map((v) => -v);
  if (holds(pole)) high = 90;
  if (holds(minus)) low = -90;
  const room = (bend * bend) / 4 / RAD, r0 = max(0, ceil((low - room - decOf(0)) / DEC)), r1 = min(rows - 1, floor((high + room - decOf(0)) / DEC));
  if (r0 > r1) return;
  const wide = holds(pole) || holds(minus) || last - first > 170, middle = 12 + start / 15;
  for (const day of wide ? [0] : [-24, 0, 24]) {
    const c0 = wide ? 0 : max(0, ceil((middle + (first - 2 * room) / 15 + day - FROM) / HOUR)), c1 = wide ? columns - 1 : min(columns - 1, floor((middle + (last + 2 * room) / 15 + day - FROM) / HOUR));
    for (let i = r0; i <= r1; i++) for (let k = i * columns + c0; k <= i * columns + c1; k++) {
      const x = cells[3 * k], y = cells[3 * k + 1], z = cells[3 * k + 2];
      if (p[0] * x + p[1] * y + p[2] * z >= 0 && q[0] * x + q[1] * y + q[2] * z >= 0 && r[0] * x + r[1] * y + r[2] * z >= 0) hit[k] = 1;
    }
  }
}

// A generator of numbers that gives the same ones each time, and a normal draw from it.
function dice(seed) {
  let s = seed;
  const one = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  return () => sqrt(-2 * log(1 - one())) * cos(2 * PI * one());
}

// lay(draw) gives the strokes, { shade, points: [{ at, normal, loose }] } in the axes of the scene, where
// loose is how many metres a stroke may be off along the face it lies on, and the faces of the
// gnomon, triangles as nine numbers. Each try lays them out with the errors that draw() makes. It moves
// every stroke a little, and all of them together against the gnomon by about `metres`, as a model has an
// eave too short or a wall too far out. It keeps the suns that agree best, to within `slack` of the
// best. The better a try agrees, the more it counts. The answer has the share of the tries that
// each cell of the sky got, and for each stroke how much of it agrees.
export function solve(lay, { tries = 48, slack = 0.02, seed = 1, metres = 0, as = null } = {}) {
  const size = rows * columns, share = new Float64Array(size), draw = dice(seed), stamp = new Uint8Array(size);
  const none = () => 0, { strokes } = lay(none);
  // For every stroke the share of its spots that each cell explains.
  const explain = ({ strokes, faces }, draw, all) => strokes.map(({ shade, points }) => {
    const sum = new Float32Array(size), push = [draw(), draw(), draw()];
    for (const { at, normal, loose, beside = [] } of points) {
      stamp.fill(0);
      const off = add(add(all, push, loose), normal, -loose * dot(push, normal));
      // The shade of a thin thing counts if it falls a little beside the line as well.
      for (const spot of [at, ...beside]) {
        const p = add(spot, off);
        for (const f of faces) {
          if (idle(f, p, normal)) continue;
          const a = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], b = [f[3] - p[0], f[4] - p[1], f[5] - p[2]], c = [f[6] - p[0], f[7] - p[1], f[8] - p[2]];
          cover(a, b, c, stamp);
        }
      }
      for (let k = 0; k < size; k++) {
        const dark = stamp[k] || (normal[0] * cells[3 * k] + normal[1] * cells[3 * k + 1] + normal[2] * cells[3 * k + 2] <= 0);
        if (!!dark === shade) sum[k] += 1 / points.length;
      }
    }
    return sum;
  });
  // Shade and sun weigh the same, however many strokes each has.
  const total = (parts, without = -1) => {
    const sum = new Float32Array(size), counts = [0, 0];
    strokes.forEach(({ shade }, i) => i !== without && counts[+shade]++);
    parts.forEach((part, i) => {
      if (i === without) return;
      const weight = 1 / counts[+strokes[i].shade] / counts.filter(Boolean).length;
      for (let k = 0; k < size; k++) sum[k] += up[k] ? weight * part[k] : 0;
    });
    return sum;
  };
  const best = (sum) => {
    let top = 0;
    for (const v of sum) if (v > top) top = v;
    const list = [];
    for (let k = 0; k < size; k++) if (up[k] && sum[k] >= top - slack) list.push(k);
    return { top, list, sum };
  };
  const plain = explain(lay(none), none, [0, 0, 0]), sum = total(plain), whole = best(sum), made = [];
  for (let t = 0; t < tries; t++) made.push(best(total(explain(lay(draw), draw, [draw(), draw(), draw()].map((v) => v * metres)))));
  const top = max(...made.map((m) => m.top)), counts = made.map((m) => Math.exp((m.top - top) / 0.03)), all = counts.reduce((n, v) => n + v, 0);
  made.forEach(({ list }, t) => { for (const k of list) share[k] += counts[t] / list.length / all; });
  const middle = (list) => [list.reduce((n, k) => n + decOf(floor(k / columns)), 0) / list.length, list.reduce((n, k) => n + hourOf(k % columns), 0) / list.length];
  // The best suns may lie in several places of the sky, with suns between them that do not fit. Then
  // each place has its own middle, moved to the nearest sun in it. The largest comes first.
  const places = ({ top, list, sum }) => {
    const left = new Set(list), seen = new Uint8Array(size), found = [];
    for (const from of list) if (left.has(from)) {
      const way = [from], one = [];
      seen[from] = 1;
      for (const k of way) {
        if (left.delete(k)) one.push(k);
        for (const dr of [-1, 0, 1]) for (const dc of [-3, -2, -1, 0, 1, 2, 3]) {
          const c = (k % columns) + dc, next = k + dr * columns + dc;
          if (c >= 0 && c < columns && next >= 0 && next < size && up[next] && !seen[next] && sum[next] >= top - 0.05) seen[next] = 1, way.push(next);
        }
      }
      const [d, h] = middle(one), off = (k) => hypot((decOf(floor(k / columns)) - d) / DEC, (hourOf(k % columns) - h) / HOUR / 4), near = one.reduce((a, b) => (off(b) < off(a) ? b : a));
      found.push({ share: one.length / list.length, sun: off(near) < 1 ? [d, h] : [decOf(floor(near / columns)), hourOf(near % columns)] });
    }
    return found.sort((a, b) => b.share - a.share);
  };
  const spots = places(whole), [dec, hour] = as ?? spots[0].sun, at = max(0, min(rows - 1, round((dec - decOf(0)) / DEC))) * columns + round((hour - FROM) / HOUR);
  return {
    dec, hour, agrees: as ? sum[at] : whole.top, top, worth: all, share,
    others: as ? [] : spots.slice(1).filter((p) => p.share > 0.1).map((p) => p.sun),
    strokes: strokes.map((_, i) => ({ agrees: plain[i][at], without: strokes.length > 1 ? places(best(total(plain, i)))[0].sun : null })),
  };
}
// The value of a coordinate of the cells, below which these shares of the tries lie.
export function spread(share, of, levels) {
  const pairs = [];
  for (let k = 0; k < share.length; k++) if (share[k]) pairs.push([of(k), share[k]]);
  pairs.sort((a, b) => a[0] - b[0]);
  let sum = 0, i = 0;
  const all = pairs.reduce((n, p) => n + p[1], 0);
  return levels.map((level) => {
    while (i < pairs.length - 1 && sum + pairs[i][1] < level * all) sum += pairs[i++][1];
    return pairs[i]?.[0] ?? null;
  });
}
export const spreads = (share, levels) => ({ dec: spread(share, (k) => decOf(floor(k / columns)), levels), hour: spread(share, (k) => hourOf(k % columns), levels) });

// ---- The town around a photograph as triangles, and rays into it.
// A tree of boxes over triangles of nine numbers. Each node is its box, then either where its two
// halves begin or, below zero, its triangles.
export function tree(faces, owners) {
  const n = owners.length, order = Uint32Array.from({ length: n }, (_, i) => i), nodes = [], mid = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) mid[3 * i + k] = (min(faces[9 * i + k], faces[9 * i + 3 + k], faces[9 * i + 6 + k]) + max(faces[9 * i + k], faces[9 * i + 3 + k], faces[9 * i + 6 + k])) / 2;
  const make = (from, to) => {
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], heart = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], at = nodes.length;
    for (let i = from; i < to; i++) for (let k = 0; k < 9; k++) {
      const v = faces[9 * order[i] + k], j = k % 3;
      if (v < box[j]) box[j] = v;
      if (v > box[3 + j]) box[3 + j] = v;
      if (k < 3) heart[j] = min(heart[j], mid[3 * order[i] + j]), heart[3 + j] = max(heart[3 + j], mid[3 * order[i] + j]);
    }
    nodes.push(...box, 0, 0);
    const wide = [0, 1, 2].map((k) => heart[3 + k] - heart[k]), axis = wide.indexOf(max(...wide)), cut = heart[axis] + wide[axis] / 2;
    let i = from;
    for (let j = from; j < to; j++) if (mid[3 * order[j] + axis] < cut) { const v = order[i]; order[i++] = order[j], order[j] = v; }
    if (to - from <= 6 || i === from || i === to) {
      // Triangles with one middle stay together.
      nodes[at + 6] = -1 - from, nodes[at + 7] = to;
      return at;
    }
    nodes[at + 6] = make(from, i);
    nodes[at + 7] = make(i, to);
    return at;
  };
  if (n) make(0, n);
  return { faces, owners, order, nodes: Float64Array.from(nodes) };
}
// The first thing on the way of a ray: its owner, the distance and the side of it that one sees.
export function cast({ faces: p, owners, order, nodes }, o, d, { any = false, only = null } = {}) {
  let far = Infinity, found = null;
  const stack = nodes.length ? [0] : [], turn = d.map((v) => 1 / (v || 1e-12));
  while (stack.length) {
    const at = stack.pop();
    let near = 0, end = far;
    for (let k = 0; k < 3; k++) {
      const a = (nodes[at + k] - o[k]) * turn[k], b = (nodes[at + 3 + k] - o[k]) * turn[k];
      near = max(near, min(a, b)), end = min(end, max(a, b));
    }
    if (near > end + 1e-6) continue;
    if (nodes[at + 6] >= 0) {
      stack.push(nodes[at + 6], nodes[at + 7]);
      continue;
    }
    for (let j = -1 - nodes[at + 6]; j < nodes[at + 7]; j++) {
      const f = order[j], a = 9 * f, b = a + 3, c = a + 6;
      const e0 = p[b] - p[a], e1 = p[b + 1] - p[a + 1], e2 = p[b + 2] - p[a + 2], f0 = p[c] - p[a], f1 = p[c + 1] - p[a + 1], f2 = p[c + 2] - p[a + 2];
      const h0 = d[1] * f2 - d[2] * f1, h1 = d[2] * f0 - d[0] * f2, h2 = d[0] * f1 - d[1] * f0, det = e0 * h0 + e1 * h1 + e2 * h2;
      if (abs(det) < 1e-12) continue;
      const s0 = o[0] - p[a], s1 = o[1] - p[a + 1], s2 = o[2] - p[a + 2], u = (s0 * h0 + s1 * h1 + s2 * h2) / det;
      if (u < 0 || u > 1) continue;
      const q0 = s1 * e2 - s2 * e1, q1 = s2 * e0 - s0 * e2, q2 = s0 * e1 - s1 * e0, v = (d[0] * q0 + d[1] * q1 + d[2] * q2) / det, t = (f0 * q0 + f1 * q1 + f2 * q2) / det;
      if (v < 0 || u + v > 1 || t < 1e-3 || t >= far || (only && !only(owners[f]))) continue;
      if (any) return true;
      far = t;
      found = { n: owners[f], far: t, normal: unit(cross([e0, e1, e2], [f0, f1, f2])) };
    }
  }
  if (found && dot(found.normal, d) > 0) found.normal = found.normal.map((v) => -v);
  return any ? false : found;
}
function gather(world, photo, reach) {
  const eye = inScene(photo.cam), year = photo.when.best, faces = [], owners = [];
  const near = (e) => e.life[0] <= year && year < e.life[1] && hypot(e.q.x - photo.cam[0], e.q.y - photo.cam[1]) < reach;
  for (const { position: p, corners, runs } of [...world.sheets(year), ...world.fine(near)]) for (const [n, from, to, x, y, z, wide] of runs) {
    if (hypot(x - eye[0], y - eye[1], z - eye[2]) - wide > reach || !world.stands(n, year)) continue;
    for (let i = from; i < to; i++) {
      for (let k = 0; k < 3; k++) { const c = 3 * corners[3 * i + k]; faces.push(p[c], p[c + 1], p[c + 2]); }
      owners.push(n);
    }
  }
  return { faces: Float64Array.from(faces), owners };
}
// Spots spread evenly over a stroke: a point, a line or the inside of a ring, in pixels.
export function dabs(ring, most = 24) {
  if (ring.length === 1) return ring;
  if (ring.length === 2) return Array.from({ length: 12 }, (_, i) => ring[0].map((v, k) => v + ((ring[1][k] - v) * (i + 0.5)) / 12));
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), [l, r, t, b] = [min(...xs), max(...xs), min(...ys), max(...ys)];
  const area = abs(ring.reduce((n, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return n + x * v - u * y; }, 0)) / 2, step = sqrt(area / most), out = [];
  for (let y = t + step / 2; y < b; y += step) for (let x = l + step / 2; x < r; x += step) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, c] = ring[i], [u, v] = ring[j];
      if (c > y !== v > y && x < ((u - a) * (y - c)) / (v - c) + a) inside = !inside;
    }
    if (inside) out.push([x, y]);
  }
  return out.length ? out : [[xs.reduce((n, v) => n + v, 0) / xs.length, ys.reduce((n, v) => n + v, 0) / ys.length]];
}
// The twelve faces of an upright post, or of a rail from one place to another.
function bar(a, b, wide) {
  const long = unit(add(b, a, -1)), side = unit(abs(long[1]) > 0.9 ? [1, 0, 0] : cross(long, [0, 1, 0])), other = cross(long, side), h = wide / 2;
  const at = (end, i, j) => add(add(end, side, i * h), other, j * h), ring = (end) => [at(end, -1, -1), at(end, 1, -1), at(end, 1, 1), at(end, -1, 1)];
  const [p, q] = [ring(a), ring(b)], quads = [p, q, ...[0, 1, 2, 3].map((i) => [p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]])];
  return quads.flatMap(([a, b, c, d]) => [[...a, ...b, ...c], [...a, ...c, ...d]]);
}

// Reads the strokes of a photograph, see docs/sundial.md for the form, and finds the sun.
export function read(photo, size, dial, world) {
  const reach = dial.reach ?? 400, there = gather(world, photo, reach), eye = inScene(photo.cam), year = photo.when.best;
  const known = tree(there.faces, there.owners), [wide, high] = size, metre = (2 * Math.tan((photo.fov * RAD) / 2)) / wide, slips = { pixels: 1, tilt: 0.02, metres: dial.gnomon?.length === 0 ? 0 : 0.1, ...dial.error };
  const ray = ([u, v]) => unit(inScene(add(pointAt(photo, u / wide, v / high, 1), photo.cam, -1)));
  // The ground is asked for once at each metre, and is even in between.
  const heights = new Map(), spot = (i, j) => { const k = i * 1e5 + j; return heights.get(k) ?? heights.set(k, world.level(i, -j, year) ?? -Infinity).get(k); };
  const natural = (x, z) => {
    const i = floor(x), j = floor(z), a = x - i, b = z - j;
    return (spot(i, j) * (1 - a) + spot(i + 1, j) * a) * (1 - b) + (spot(i, j + 1) * (1 - a) + spot(i + 1, j + 1) * a) * b;
  };
  const flat = (at, normal) => ({ normal, height: (x, z) => at[1] - (normal[0] * (x - at[0]) + normal[2] * (z - at[2])) / normal[1] });
  // Where a ray comes down on the ground.
  function down(d, { height }) {
    let a = 0;
    for (let b = 0.5; b < reach * 2; b *= 1.02) {
      const under = (t) => { const p = add(eye, d, t); return p[1] - height(p[0], p[2]); };
      if (under(b) < 0) {
        for (let i = 0; i < 40; i++) { const m = (a + b) / 2; under(m) < 0 ? (b = m) : (a = m); }
        return a;
      }
      a = b;
    }
    return null;
  }
  // The posts, and the ground: that of the scene, a level, a plane, or what posts of one height
  // stand on. How high they are is all the same, as the sun does not depend on it.
  function stand(draw) {
    const err = ([u, v]) => ray([u + draw() * slips.pixels / 2, v + draw() * slips.pixels / 2]), rays = (dial.posts ?? []).map(({ foot, top }) => [err(foot), err(top)]), steep = (d) => d[1] / hypot(d[0], d[2]);
    let ground, feet;
    if (dial.level?.posts) {
      feet = rays.map(([d, e]) => add(eye, d, dial.level.posts / (steep(e) - steep(d)) / hypot(d[0], d[2])));
      const heart = [0, 1, 2].map((k) => feet.reduce((n, p) => n + p[k], 0) / feet.length), ends = add(feet.at(-1), feet[0], -1), along = unit([ends[0], 0, ends[2]]);
      const run = feet.map((p) => dot(add(p, heart, -1), along)), rise = feet.reduce((n, p, i) => n + run[i] * (p[1] - heart[1]), 0) / run.reduce((n, v) => n + v * v, 0);
      // Across the row the ground is level, or tilts by a few parts in a hundred.
      const tilt = draw() * slips.tilt, [gx, gz] = [rise * along[0] - tilt * along[2], rise * along[2] + tilt * along[0]];
      ground = flat(heart, unit([-gx, 1, -gz]));
      ground.rise = rise;
    } else {
      if (typeof dial.level === "number") ground = flat([0, dial.level, 0], [0, 1, 0]);
      // A place on it, and how much it rises for each metre along x and along y.
      else if (dial.level) ground = flat(inScene(dial.level.at), unit([-dial.level.rise[0], 1, dial.level.rise[1]]));
      else ground = { normal: [0, 1, 0], height: natural };
      feet = rays.map(([d]) => add(eye, d, down(d, ground)));
    }
    const posts = feet.map((a, i) => {
      // The point of the upper ray that is nearest to being straight over the foot.
      const e = rays[i][1], t = ((a[0] - eye[0]) * e[0] + (a[2] - eye[2]) * e[2]) / (e[0] ** 2 + e[2] ** 2), b = [a[0], eye[1] + t * e[1], a[2]];
      return { foot: a, top: b, high: b[1] - a[1], off: hypot(eye[0] + t * e[0] - a[0], eye[2] + t * e[2] - a[2]), far: t };
    });
    const own = [...posts.flatMap(({ foot, top }, i) => bar(foot, top, dial.posts[i].wide ?? 0.12)), ...(dial.rails ?? []).flatMap(({ from, to, wide = 0.12 }) => bar(posts[from].top, posts[to].top, wide))];
    return { ground, posts, own };
  }
  const first = stand(() => 0), names = new Map(), name = (n) => names.get(n) ?? names.set(n, world.name(n) ?? (n ? lives.id(n) : "") ?? "").get(n);
  const list = [["shade", dial.shade], ["sun", dial.sun]].flatMap(([kind, all]) => (all ?? []).map((stroke) => ({ kind, ...(Array.isArray(stroke) ? { at: stroke } : stroke) })));
  // The spots of a stroke. A little before the face, or it would shade itself.
  const set = (d, far, normal, spot) => ({ at: add(add(eye, d, far), normal, 0.03), normal, loose: slips.pixels * metre * far, spot, far });
  const onGround = (at, ground, thin = false) => dabs(at).flatMap((spot) => {
    const d = ray(spot), far = down(d, ground);
    if (!far) return [];
    const made = set(d, far, ground.normal, spot);
    if (thin && at.length === 2) {
      const [x, y] = unit([at[1][0] - at[0][0], at[1][1] - at[0][1]]);
      made.beside = [-1.5, 1.5].flatMap((k) => { const e = ray([spot[0] - k * slips.pixels * y, spot[1] + k * slips.pixels * x]), t = down(e, ground); return t ? [set(e, t, ground.normal, spot).at] : []; });
    }
    return [made];
  });
  const told = [], drawn = list.map(({ kind, at, on, plane }) => {
    // The face at one spot of the scan, which goes on to where the model has a wall too short.
    const face = plane && cast(known, eye, ray(plane)), foot = face && add(eye, ray(plane), face.far);
    const where = {}, points = face ? dabs(at).flatMap((spot) => {
      const d = ray(spot), far = dot(add(foot, eye, -1), face.normal) / dot(d, face.normal);
      return far > 0 && far < reach ? [set(d, far, face.normal, spot)] : [];
    }) : on === "ground" ? onGround(at, first.ground, kind === "shade") : dabs(at).flatMap((spot) => {
      const d = ray(spot), hit = cast(known, eye, d, on ? { only: (n) => name(n) === on } : {}), seen = hit ? name(hit.n) || "ground" : "nothing";
      where[seen] = (where[seen] ?? 0) + 1;
      return hit ? [set(d, hit.far, hit.normal, spot)] : [];
    });
    if (face) where["the plane of " + (name(face.n) || "the ground")] = points.length;
    else if (on === "ground") where.ground = points.length;
    told.push({ kind, on: where, far: points.length ? points.reduce((n, p) => n + p.far, 0) / points.length : null });
    return { shade: kind === "shade", points, on, at };
  }).filter((s) => s.points.length);
  // The gnomon: buildings of the model, or all that stands there. The ground itself is none.
  const faces = [], places = drawn.flatMap((s) => s.points.map((p) => p.at)), wanted = dial.gnomon && new Set(dial.gnomon);
  const { faces: p, owners } = there, within = dial.shadows ?? 80;
  for (let i = 0; i < owners.length; i++) if (name(owners[i]) && (!wanted || wanted.has(name(owners[i])))) {
    const a = 9 * i, long = (j, k) => [0, 1, 2].map((n) => p[a + 3 * j + n] - p[a + 3 * k + n]);
    // Sills and the bars of windows are too small for a shade that one could see.
    if (hypot(...cross(long(1, 0), long(2, 0))) < 0.05) continue;
    if (places.some((q) => hypot(q[0] - p[a], q[1] - p[a + 1], q[2] - p[a + 2]) < within)) faces.push(Array.from(p.subarray(a, a + 9)));
  }
  const { own, posts } = first, ground = (d) => down(d, first.ground), level = first.ground.normal;
  if (!(faces.length + own.length) || !drawn.length) throw Error("There is " + (drawn.length ? "no gnomon" : "nothing painted") + " that the model knows");
  const found = solve((draw) => {
    if (!own.length) return { strokes: drawn, faces };
    const made = stand(draw);
    return { strokes: drawn.map((s) => s.on === "ground" ? { ...s, points: onGround(s.at, made.ground, s.shade) } : s), faces: [...made.own, ...faces] };
  }, { ...dial, metres: slips.metres });
  // What the gnomon shades under that sun, on a grid over a piece of the scan.
  function shaded([l, t, r, b], across) {
    const step = (r - l) / across, down = round((b - t) / step), out = new Uint8Array(across * down), sun = toward(found.dec, found.hour);
    const all = tree(Float64Array.from([...faces, ...own].flat()), [...faces, ...own].map(() => 0));
    for (let j = 0, k = 0; j < down; j++) for (let i = 0; i < across; i++, k++) {
      const d = ray([l + (i + 0.5) * step, t + (j + 0.5) * step]);
      let hit = cast(known, eye, d);
      const g = ground(d);
      if (g && (!hit || g < hit.far)) hit = { far: g, normal: level };
      if (hit) out[k] = dot(hit.normal, sun) <= 0 || cast(all, add(add(eye, d, hit.far), hit.normal, 0.03), sun, { any: true }) ? 2 : 1;
    }
    return { across, down, cells: [...out] };
  }
  return { ...found, share: [...found.share], sky: { rows, columns, dec: [decOf(0), DEC], hour: [FROM, HOUR] }, sun: sunWith(found.dec, found.hour), told, posts: posts.map(({ high, off, far }) => ({ high, off, far })), rise: first.ground.rise ?? null,
    spreads: spreads(found.share, [0.05, 0.16, 0.5, 0.84, 0.95]), shaded: dial.piece ? shaded(dial.piece, 220) : null };
}
