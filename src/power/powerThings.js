import { inner, UP } from "./powerPlan.js";
import { arms, bench } from "../mill/millParts.js";
// What lies about in a shop: barrels, buckets, coats, brooms, coils of rope, chains, cans,
// and the ways to put them against a wall. They are those of mill/millProps.js, which keeps
// them to itself. Here they stand on either floor and against any wall.
export const { PI, cos, sin, abs, min, max, floor, hypot, round, atan2, sqrt } = Math;
export const TAU = 2 * PI, both = [-1, 1];
export const chance = (a, b = 0) => { const x = sin(a * 127.1 + b * 311.7) * 43758.5453; return x - floor(x); };
export const mix = (a, b, k) => a + (b - a) * k;
export const order = (a, b) => (a < b ? [a, b] : [b, a]);
export const about = (x, half) => [x - half, x + half];
// A shop for things under a roof.
export const make = (open = 5, at = [0, 0, 0]) => bench(at, open);
// at() of a wall makes a place from x along it, y out from its face, and z over its floor.
export const wallN = (face, foot = 0) => (x, y, z) => [x, face - y, foot + z];
export const wallS = (face, foot = 0) => (x, y, z) => [x, face + y, foot + z];
export const wallE = (face, foot = 0) => (x, y, z) => [face - y, x, foot + z]; // the east wall of a room, seen from the west
export const wallW = (face, foot = 0) => (x, y, z) => [face + y, x, foot + z];
export const upN = wallN(inner.l[1], UP), upS = wallS(inner.l[0], UP), lowN = wallN(inner.l[1]), lowS = wallS(inner.l[0]);
export const outOf = (at) => less(at(0, 1, 0), at(0, 0, 0));
// A skin through rows of [point, paint, shade]. Paints flow into each other over it.
export function skin(b, rows) {
  const m = rows.length, k = rows[0].length, closed = rows[1][0][0].join() === rows[1][k - 1][0].join();
  const normal = rows.map((row, i) => row.map((_, j) => {
    const p = (a, c) => rows[min(m - 1, max(0, a))][closed ? (c + k - 1) % (k - 1) : min(k - 1, max(0, c))][0];
    const [u, v] = [[p(i, j - 1), p(i, j + 1)], [p(i - 1, j), p(i + 1, j)]].map(([x, y]) => y.map((q, a) => q - x[a]));
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], size = (hypot(...n) || 1) * (n[2] < 0 ? -1 : 1);
    return n.map((x) => x / size);
  }));
  for (let i = 1; i < m; i++) for (let j = 1; j < k; j++) for (const [a, c] of [[i - 1, j - 1], [i, j - 1], [i, j], [i - 1, j - 1], [i, j], [i - 1, j]]) {
    const [p, paint, tone] = rows[a][c];
    b.shade = tone;
    b.vertex(p, normal[a][c], paint);
  }
}
export const sum = (a, u, x, v = u, y = 0) => a.map((q, i) => q + u[i] * x + v[i] * y);
export const less = (a, b) => a.map((q, i) => q - b[i]);
export const unit = (a) => { const n = hypot(...a) || 1; return a.map((x) => x / n); };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const slab = (b, paint, at, x, y, z, bevel = 0.006) => { const p = at(x[0], y[0], z[0]), q = at(x[1], y[1], z[1]); const span = [0, 1, 2].map((i) => [min(p[i], q[i]), max(p[i], q[i])]), thin = span.some(([a, c]) => c - a < 0.031); if (bevel && !thin) b.block(paint, ...span, bevel); else b.box(paint, ...span); };
// A straight piece of wood or iron from one point to another. face is about where its broad side looks.
export function stick(b, paint, a, c, wide, thick, face, end = paint) {
  const d = unit(less(c, a)), u = unit(cross(d, face)), v = cross(u, d), w = b.along;
  b.along = d;
  const ring = (p) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => sum(p, u, (x * wide) / 2, v, (y * thick) / 2)), [p, q] = [ring(a), ring(c)];
  for (let i = 0; i < 4; i++) b.face(paint, p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]);
  b.face(end, ...p).face(end, ...q);
  b.along = w;
}
// Staves from a to c: rows of [share of the length, radius]. Every stave has its own colour.
export function staves(b, paint, a, c, rows, n = 14, tone = 0.9, seed = 1) {
  const [d, u, v] = b.frame(a, c), long = hypot(...less(c, a)), was = b.along;
  b.along = d;
  for (let j = 0; j < n; j++) {
    const [o, e] = [j + 0.02, j + 0.98].map((x) => { const w = (x * 2 * PI) / n; return sum([0, 0, 0], u, cos(w), v, sin(w)); });
    b.shade = tone * (0.75 + 0.5 * chance(j, seed));
    for (let i = 1; i < rows.length; i++) {
      const [[k0, r0], [k1, r1]] = [rows[i - 1], rows[i]], p = (k, r, q) => sum(a, d, k * long, q, r), lean = (q) => unit(sum(q, d, (r0 - r1) / max(0.01, (k1 - k0) * long)));
      b.quad(paint, p(k0, r0, o), p(k1, r1, o), p(k1, r1, e), p(k0, r0, e), lean(o), lean(o), lean(e), lean(e));
    }
  }
  b.along = was;
  b.shade = 0.9;
}
export const hoop = (b, a, c, k, r, wide = 0.03, n = 14) => { const d = unit(less(c, a)), m = sum(a, less(c, a), k); b.turned("iron", sum(m, d, -wide / 2), sum(m, d, wide / 2), [[0, r], [1, r]], n); };
export function barrel(b, a, c, r, { open: lid = 0, tone = 0.8, seed = 1, paint = "oak" } = {}) {
  const belly = [[0, 0.85], [0.18, 0.94], [0.36, 0.99], [0.5, 1], [0.64, 0.99], [0.82, 0.94], [1, 0.85]].map(([k, x]) => [k, x * r]);
  staves(b, paint, a, c, belly, 16, tone, seed);
  for (const [k, x] of [[0.03, 0.87], [0.15, 0.925], [0.33, 0.985], [0.67, 0.985], [0.85, 0.925], [0.97, 0.87]]) hoop(b, a, c, k, x * r + 0.003, 0.035, 16);
  const d = less(c, a), [, u, v] = b.frame(a, c);
  b.shade = tone * 0.8;
  for (const k of lid ? [0.03] : [0.03, 0.97]) b.face(paint, ...Array.from({ length: 16 }, (_, i) => sum(sum(a, d, k), u, 0.86 * r * cos((i * PI) / 8), v, 0.86 * r * sin((i * PI) / 8))));
  if (lid) { b.shade = 0.25; b.face("wet", ...Array.from({ length: 16 }, (_, i) => sum(sum(a, d, lid), u, 0.93 * r * cos((i * PI) / 8), v, 0.93 * r * sin((i * PI) / 8)))); }
  b.shade = 0.9;
}
export function bucket(b, [s, l, z], { r = 0.14, high = 0.26, paint = "ash", water = 0, turn = 0, up = 0, seed = 1 } = {}) {
  const a = [s, l, z], c = [s, l, z + high];
  staves(b, paint, a, c, [[0, r * 0.82], [1, r]], 12, 0.8, seed);
  hoop(b, a, c, 0.16, r * 0.855, 0.022, 12); hoop(b, a, c, 0.75, r * 0.965, 0.022, 12);
  const disc = (h, k, p) => b.face(p, ...Array.from({ length: 12 }, (_, i) => [s + k * cos((i * PI) / 6), l + k * sin((i * PI) / 6), z + h]));
  b.shade = 0.5; disc(0.02, r * 0.82, paint);
  if (water) { b.shade = 0.3; disc(high * water, r * 0.96, "wet"); }
  b.shade = 0.9;
  // The bail lies on the rim, or stands up when it hangs from something.
  const n = 8, bow = Array.from({ length: n + 1 }, (_, i) => { const w = (i * PI) / n, x = (r + 0.004) * cos(w), y = r * 1.05 * sin(w) * (up ? 0.12 : 1); return [s + x * cos(turn) - y * sin(turn), l + x * sin(turn) + y * cos(turn), z + high * 0.93 + (up ? r * 1.25 * sin(w) : 0.01 + 0.012 * sin(w))]; });
  for (let i = 1; i <= n; i++) b.rod("iron", bow[i - 1], bow[i], 0.0035, 0.0035, 4, 0);
}
export const tin = (b, [s, l, z], r, high, paint = "tin", neck = 0.3) => b.turned(paint, [s, l, z], [s, l, z + high], [[0, r], [0.62, r], [0.8, r * 0.72], [0.92, r * neck], [1, r * neck]], 12, 1);
export function oilCan(b, [s, l, z], k, way, paint = "tin") {
  b.shade = 0.7 + 0.3 * chance(s, l);
  b.turned(paint, [s, l, z], [s, l, z + 0.13 * k], [[0, 0.055 * k], [0.45, 0.055 * k], [0.95, 0.018 * k], [1, 0.018 * k]], 12, 1);
  b.rod(paint, [s, l, z + 0.12 * k], [s + 0.13 * k * cos(way), l + 0.13 * k * sin(way), z + 0.24 * k], 0.008 * k, 0.003 * k, 6);
  b.ring(paint, [s - 0.055 * k * cos(way), l - 0.055 * k * sin(way), z + 0.075 * k], [-sin(way), cos(way), 0], 0.032 * k, 0.004, 8, 4);
}
export const spike = (b, at, x, z, long = 0.13, y = 0.09) => b.rod("iron", at(x, y - 0.02, z - 0.004), at(x, y + long, z + 0.018), 0.007, 0.006, 5, 3);
export const pin = (b, at, x, z, long = 0.13, y = 0) => b.rod("ash", at(x, y, z), at(x, y + long, z + 0.03), 0.014, 0.012, 7, 3);
// Coils that hang from a pin, no two turns alike.
export function coil(b, paint, at, x, z, r, turns, thick, y = 0.06) {
  for (let i = 0; i < turns; i++) {
    const q = r * (0.94 + 0.14 * chance(i, x)), n = 13, c = 0.05 * (chance(i, x + 3) - 0.5), spots = Array.from({ length: n + 1 }, (_, j) => { const w = (j * 2 * PI) / n; return at(x + c + q * 0.78 * sin(w) * (1 + 0.12 * cos(w)), y + i * thick * 1.5 + 0.01 * sin(w * 2 + i), z + q * (-1 + cos(w)) + 0.012 - (1 - cos(w)) * 0.12 * q); });
    b.shade = 0.75 + 0.3 * chance(i, z);
    b.pipe(paint, spots.slice(0, n), thick, { bend: 0, n: 4, closed: true });
  }
  b.shade = 0.9;
}
export function chain(b, points, size = 0.03, paint = "rust") {
  // Points are close together. Every other link stands on edge.
  let last = points[0], k = 0, left = 0;
  for (let i = 1; i < points.length; i++) {
    const d = less(points[i], last), long = hypot(...d), e = unit(d);
    for (let x = left; x < long; x += size * 1.35) {
      const m = sum(last, e, x), side = unit(cross(e, abs(e[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1])), up = cross(side, e), f = k++ % 2 ? side : up;
      const ring = Array.from({ length: 6 }, (_, j) => sum(m, e, size * cos((j * PI) / 3), f, size * 0.55 * sin((j * PI) / 3)));
      b.shade = 0.6 + 0.4 * chance(k, i);
      ring.forEach((p, j) => b.rod(paint, p, ring[(j + 1) % 6], size * 0.17, size * 0.17, 3, 0));
      left = x + size * 1.35 - long;
    }
    last = points[i];
  }
  b.shade = 0.9;
}
export function shovel(b, at, x, seed = 0) {
  const a = at(x, 0.27, 0.36), c = at(x + 0.04, 0.115, 1.42), out = less(at(0, 1, 0), at(0, 0, 0));
  b.rod("ash", a, c, 0.017, 0.015, 7);
  b.rod("ash", sum(c, less(at(1, 0, 0), at(0, 0, 0)), -0.06), sum(c, less(at(1, 0, 0), at(0, 0, 0)), 0.06), 0.013, 0.013, 6);
  const rows = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => { const y = j / 5, w = (i / 5 - 0.5) * 0.25 * (1 - 0.12 * y ** 4); return at(x - 0.012 + w, 0.33 - 0.07 * y + 0.13 * w * w * 4, 0.012 + 0.36 * y); }));
  b.shade = 0.75; b.surface("worn", rows); b.shade = 0.9;
}
export function broom(b, at, x) {
  b.shade = 1; b.rod("ash", at(x, 0.24, 0.3), at(x - 0.05, 0.115, 1.55), 0.013, 0.012, 7);
  for (let i = 0; i < 15; i++) { const w = (i / 14 - 0.5) * 2, q = chance(i, x); b.shade = 0.6 + 0.5 * q; stick(b, "rope", at(x + 0.002 + w * 0.03, 0.238, 0.34), at(x + 0.02 + w * 0.13 + 0.02 * (q - 0.5), 0.25 + 0.06 * (q - 0.5), 0.012 + 0.03 * q), 0.022, 0.014, less(at(0, 1, 0), at(0, 0, 0))); }
  b.shade = 0.6; for (const z of [0.31, 0.25]) stick(b, "red", at(x - 0.055 - (0.31 - z) * 0.4, 0.24, z), at(x + 0.06 + (0.31 - z) * 0.4, 0.24, z), 0.012, 0.036, [0, 0, 1]);
  b.shade = 0.9;
}
// A coat hangs by its loop, a hat on the next nail. The shoulders slump and the cloth
// falls in folds, with the sleeves in front.
export function coat(b, at, x, z, paint, tone, long = 0.82, seed = 1) {
  spike(b, at, x, z + 0.01, 0.045);
  const n = 18, rows = [[0, 0.03, 0.02], [0.03, 0.062, 0.05], [0.08, 0.105, 0.075], [0.16, 0.148, 0.085], [0.3, 0.16, 0.085], [0.52, 0.165, 0.08], [0.76, 0.18, 0.08], [1, 0.192, 0.085]].map(([y, wide, deep]) => Array.from({ length: n + 1 }, (_, j) => {
    const w = (j / n) * PI, f = min(1, y * 2.2), fold = 1 + f * 0.24 * sin(j * 1.9 + seed) + f * 0.1 * sin(j * 0.8 + seed * 3);
    return [at(x - wide * cos(w) * (1 + 0.04 * f * sin(j + seed)) + 0.012 * sin(seed * 5) * y, 0.092 + deep * sin(w) ** 0.7 * fold, z - long * y - 0.02 * y * sin(j * 0.7 + seed)), paint, tone * (0.72 + 0.5 * fold - 0.2 * f) * (y < 0.05 ? 0.7 : 1)];
  }));
  skin(b, rows);
  for (const q of both) {
    const drop = 0.03 * chance(seed, q), p = [[0.112, 0.13, 0.115], [0.158, 0.27, 0.15], [0.17, 0.44, 0.165], [0.15 - 0.03 * chance(q, seed), 0.63 + drop, 0.17]].map(([a, d, y]) => at(x + q * a, y, z - d)), r = [0.05, 0.052, 0.046, 0.042];
    b.shade = tone * 1.05;
    for (let i = 1; i < 4; i++) b.rod(paint, p[i - 1], p[i], r[i - 1], r[i], 10, 0);
    b.shade = tone * 0.35; b.rod("soot", p[3], sum(p[3], less(p[3], p[2]), 0.02), 0.041, 0.038, 10, 3);
    // One half of the collar, folded down.
    b.shade = tone * 1.25;
    b.face(paint, at(x + q * 0.01, 0.15, z - 0.05), at(x + q * 0.055, 0.125, z - 0.02), at(x + q * 0.1, 0.165, z - 0.1), at(x + q * 0.04, 0.19, z - 0.15));
  }
  // The front edge, and what is left of the buttons.
  const edge = [0.16, 0.35, 0.55, 0.78, 0.99].map((y, i) => [x + 0.012 + 0.012 * sin(i * 1.7 + seed), 0.092 + 0.085 * 1.3 + 0.004, z - long * y]);
  b.shade = 0.8; b.studs("iron", edge.slice(0, 4).filter((_, i) => i !== seed % 4).map(([a, y, c]) => at(a + 0.02, y - 0.004, c)), less(at(0, 1, 0), at(0, 0, 0)), 0.009, 0.4);
  b.shade = 0.9;
}
export function hat(b, at, x, z, paint, tone, tall = 0.11) {
  spike(b, at, x, z, 0.05);
  const o = less(at(0, 1, -0.35), at(0, 0, 0)), c = at(x, 0.1, z - 0.06);
  b.shade = tone;
  b.turned(paint, c, sum(c, unit(o), tall), [[0, 0.155], [0.06, 0.15], [0.12, 0.09], [0.7, 0.084], [0.95, 0.07], [1, 0.045]], 16, 3);
  b.shade = tone * 0.5; b.turned("soot", sum(c, unit(o), tall * 0.14), sum(c, unit(o), tall * 0.34), [[0, 0.0905], [1, 0.0895]], 16);
  b.shade = 0.9;
}
export function pail(b, [s, l, z], r = 0.075, high = 0.13, turn = 0) {
  b.shade = 0.6 + 0.4 * chance(s, l);
  b.turned("tin", [s, l, z], [s, l, z + high], [[0, r * 0.94], [0.8, r], [0.8, r + 0.004], [0.9, r + 0.004], [1, r * 0.8]], 12, 1);
  b.rod("tin", [s, l, z + high], [s, l, z + high + 0.018], 0.012, 0.015, 7);
  const p = Array.from({ length: 7 }, (_, i) => { const w = (i * PI) / 6; return [s + r * cos(w) * cos(turn), l + r * cos(w) * sin(turn), z + high * 0.75 + r * 1.15 * sin(w)]; });
  for (let i = 1; i < 7; i++) b.rod("iron", p[i - 1], p[i], 0.0025, 0.0025, 4, 0);
}
// A hand lantern, not lit. It hangs from a nail by its bail.
export function lantern(b, at, x, z, y = 0.17) {
  const p = (h, dx = 0, dy = 0) => at(x + dx, y + dy, z + h);
  b.rod("iron", at(x, 0, z + 0.016), at(x, y + 0.02, z + 0.03), 0.006, 0.006, 5, 3);
  b.shade = 0.6;
  b.turned("tin", p(-0.44), p(-0.36), [[0, 0.07], [0.7, 0.075], [0.8, 0.05], [1, 0.045]], 12, 1);
  b.turned("tin", p(-0.21), p(-0.13), [[0, 0.05], [0.2, 0.055], [0.5, 0.03], [0.9, 0.035], [1, 0.01]], 12, 1);
  b.shade = 0.5; b.turned("jacket", p(-0.36), p(-0.21), [[0, 0.038], [0.4, 0.055], [1, 0.036]], 12);
  b.shade = 0.7;
  for (const q of both) { b.rod("tin", p(-0.4, q * 0.07), p(-0.19, q * 0.085), 0.006, 0.006, 5, 0).rod("tin", p(-0.19, q * 0.085), p(-0.15, q * 0.03), 0.006, 0.006, 5, 0); b.rod("iron", p(-0.2, q * 0.085), p(-0.05, q * 0.07), 0.003, 0.003, 4, 0).rod("iron", p(-0.05, q * 0.07), p(0.02), 0.003, 0.003, 4, 0); }
  b.shade = 0.9;
}
export function shelf(b, at, x0, x1, z, deep = 0.24, y = 0.0) {
  b.along = null; b.shade = 0.85;
  slab(b, "board", at, [x0, x1], [y, deep], [z - 0.028, z], 0.004);
  for (const x of [x0 + 0.12, x1 - 0.12]) { slab(b, "board", at, [x - 0.02, x + 0.02], [y, y + 0.03], [z - 0.26, z - 0.028], 0.004); stick(b, "board", at(x, y + 0.02, z - 0.23), at(x, deep - 0.04, z - 0.035), 0.036, 0.03, [0, 0, 1]); }
  b.shade = 0.9;
}
// Belting: a roll seen from its end, and a loop over two pins.
export function roll(b, at, x, z, r, y0, y1) {
  for (let i = 0, q = r; q > r * 0.35; q -= 0.028, i++) { b.shade = 0.7 + 0.45 * chance(i, x); b.turned("belt", at(x, y0 + 0.004 * chance(i, z), z), at(x, y1 - 0.006 * chance(z, i), z), [[0, q - 0.012], [0, q], [1, q], [1, q - 0.012]], 18); }
  b.shade = 0.9;
}
export function loop(b, at, x0, x1, z, drop, y, wide) {
  const pts = [], n = 24;
  for (let i = 0; i <= n; i++) { const w = (i / n) * 2 * PI; pts.push([(x0 + x1) / 2 + ((x1 - x0) / 2) * (cos(w) * (1 + 0.2 * max(0, -sin(w)))), sin(w) > 0 ? z + 0.02 * sin(w) : z + drop * sin(w)]); }
  b.shade = 0.85; b.along = "s";
  for (let i = 1; i <= n; i++) { const [p, q] = [pts[i - 1], pts[i]]; b.shade = 0.7 + 0.3 * chance(i, x0); b.face("belt", at(p[0], y, p[1]), at(q[0], y, q[1]), at(q[0], y + wide, q[1]), at(p[0], y + wide, p[1])); }
  b.along = null; b.shade = 0.9;
}
export const spanner = (b, at, x, z, long, y = 0.105) => {
  spike(b, at, x, z - 0.02, 0.05); b.shade = 0.8 + 0.3 * chance(x, z);
  const w = long * 0.13, flat = (p) => at(p[0], y, p[1]), k = 0.008;
  stick(b, "worn", flat([x, z - 0.02]), flat([x, z - long * 0.82]), w * 0.55, k, less(at(0, 1, 0), at(0, 0, 0)));
  for (const q of both) stick(b, "worn", flat([x + q * w * 0.3, z - long * 0.8]), flat([x + q * w * 0.62, z - long]), w * 0.5, k * 1.3, less(at(0, 1, 0), at(0, 0, 0)));
  b.ring("worn", flat([x, z - 0.012]), less(at(0, 1, 0), at(0, 0, 0)), 0.016, 0.006, 8, 4); b.shade = 0.9;
};
export const wedge = (b, [s, l, z], long, turn, paint = "ash") => {
  const p = (x, y, h) => [s + x * cos(turn) - y * sin(turn), l + x * sin(turn) + y * cos(turn), z + h], w = 0.035, h = 0.045, x = long / 2;
  b.shade = 0.7 + 0.5 * chance(s * 9, l * 7);
  const [a, c, d, e, f, g] = [p(-x, -w, 0), p(-x, w, 0), p(-x, w, h), p(-x, -w, h), p(x, w, 0.003), p(x, -w, 0.003)];
  b.face(paint, a, c, d, e).face(paint, e, d, f, g).face(paint, a, e, g).face(paint, c, f, d); b.shade = 0.9;
};
// Straps and lace leather, waste, rags: a soft heap on a shelf.
export const wad = (b, paint, [s, l, z], r, seed, flat = 0.6) => {
  const n = 12, p = (i, j) => { const w = (j * 2 * PI) / n, u = (i * PI) / 8, k = i ? j % n : 0, q = r * (0.86 + 0.28 * chance(i * 3 + k, seed)) * (1 + 0.1 * sin(w * 3 + seed)); return [[s + q * sin(u) * cos(w), l + q * sin(u) * sin(w), z + (i === 4 ? 0 : flat * q * cos(u))], paint, b.shade * (0.8 + 0.3 * chance(k, seed + i))]; };
  const was = b.shade; skin(b, [0, 1, 2, 3, 4].map((i) => { b.shade = was; return Array.from({ length: n + 1 }, (_, j) => p(i, j)); })); b.shade = was;
};

// --- Things of shops, that the mill does not have. ---
// A flat thing on a wall or a floor: its corners in the measures of at.
export const sheet = (b, paint, at, x, z, y) => b.face(paint, at(x[0], y, z[0]), at(x[1], y, z[0]), at(x[1], y, z[1]), at(x[0], y, z[1]));
export const lying = (b, paint, [s, l, z], long, wide, turn = 0) => { const p = (x, y) => [s + x * cos(turn) - y * sin(turn), l + x * sin(turn) + y * cos(turn), z]; return b.face(paint, p(-long / 2, -wide / 2), p(long / 2, -wide / 2), p(long / 2, wide / 2), p(-long / 2, wide / 2)); };
const tone = (b, shade, draw) => { const was = b.shade; b.shade = shade; draw(); b.shade = was; };
export { tone as toned };
// Courses of brick around a block of mortar, with a flat top of brick on edge.
export function bricks(b, s, l, z, { long = 0.215, high = 0.076, paint = "brick", top = true, seed = 1 } = {}) {
  b.box("mortar", s, l, z);
  const joint = 0.009, e = 0.004, was = b.shade;
  const wall = (put, from, to) => {
    const n = max(1, round((z[1] - z[0]) / high)), h = (z[1] - z[0]) / n, m = max(1, round((to - from) / long)), w = (to - from) / m;
    for (let i = 0; i < n; i++) for (let j = 0; j <= m; j++) {
      const a = max(from, from + (j - (i % 2) / 2) * w), c = min(to, from + (j + 1 - (i % 2) / 2) * w);
      if (c - a < 0.02) continue;
      b.shade = was * (0.72 + 0.5 * chance(i * 7 + j, seed));
      b.face(paint, put(a + joint / 2, z[0] + i * h + joint / 2), put(c - joint / 2, z[0] + i * h + joint / 2), put(c - joint / 2, z[0] + (i + 1) * h - joint / 2), put(a + joint / 2, z[0] + (i + 1) * h - joint / 2));
    }
  };
  for (const [k, l0] of [[-1, l[0]], [1, l[1]]]) wall((x, y) => [x, l0 + k * e, y], ...s);
  for (const [k, s0] of [[-1, s[0]], [1, s[1]]]) wall((x, y) => [s0 + k * e, x, y], ...l);
  if (top) {
    const n = round((s[1] - s[0]) / 0.11), m = max(1, round((l[1] - l[0]) / 0.225));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const [a, c] = [i, i + 1].map((x) => mix(...s, x / n)), [d, f] = [j, j + 1].map((x) => mix(...l, x / m));
      b.shade = was * (0.62 + 0.4 * chance(i, j + seed));
      b.face(paint, [a + 0.004, d + 0.004, z[1] + e], [c - 0.004, d + 0.004, z[1] + e], [c - 0.004, f - 0.004, z[1] + e], [a + 0.004, f - 0.004, z[1] + e]);
    }
  }
  b.shade = was;
}
// A crate of boards, with battens at its corners.
export function crate(b, s, l, z, { paint = "fir", rows = 0, lid = true, tone: t = 0.8, seed = 1 } = {}) {
  const n = rows || max(2, round((z[1] - z[0]) / 0.14)), h = (z[1] - z[0]) / n, was = b.shade;
  for (let i = 0; i < n; i++) {
    const y = [z[0] + i * h + 0.004, z[0] + (i + 1) * h - 0.004];
    [[s, [l[0], l[0] + 0.018]], [s, [l[1] - 0.018, l[1]]], [[s[0], s[0] + 0.018], l], [[s[1] - 0.018, s[1]], l]].forEach(([p, q], k) => { b.shade = t * (0.75 + 0.45 * chance(i * 5 + k, seed)); b.box(paint, p, q, y); });
  }
  b.shade = t * 0.9;
  for (const x of both) for (const y of both) { const p = x < 0 ? s[0] : s[1], q = y < 0 ? l[0] : l[1]; b.box(paint, order(p - x * 0.05, p + x * 0.016), order(q, q + y * 0.016), z).box(paint, order(p, p + x * 0.016), order(q - y * 0.05, q), z); }
  if (lid) { const m = max(2, round((l[1] - l[0]) / 0.16)); for (let j = 0; j < m; j++) { b.shade = t * (0.8 + 0.4 * chance(j, seed + 3)); b.box(paint, s, [mix(...l, j / m) + 0.003, mix(...l, (j + 1) / m) - 0.003], [z[1], z[1] + 0.016]); } }
  else b.shade = t * 0.4, b.box(paint, s, l, [z[0], z[0] + 0.02]);
  b.shade = was;
}
// A work bench against a wall: planks on legs, a board before them, a shelf below.
export function workbench(b, at, x0, x1, T, deep, { paint = "oak", shelf: low = 0.22, legs = 0, y = 0.02, seed = 1 } = {}) {
  const n = 3, k = legs || max(2, round((x1 - x0) / 1.5) + 1), was = b.shade;
  for (let i = 0; i < n; i++) { b.shade = 0.75 + 0.3 * chance(i, seed); slab(b, paint, at, [x0 + 0.02 * chance(i, seed + 1), x1 - 0.02 * chance(i, seed + 2)], [y + (deep * i) / n + 0.002, y + (deep * (i + 1)) / n - 0.002], [T - 0.06, T], 0.008); }
  b.shade = 0.72;
  slab(b, "board", at, [x0 + 0.02, x1 - 0.02], [y + deep - 0.05, y + deep - 0.025], [T - 0.2, T - 0.062], 0.005);
  for (let i = 0; i < k; i++) {
    const x = mix(x0 + 0.1, x1 - 0.1, i / (k - 1));
    for (const q of [y + 0.09, y + deep - 0.1]) slab(b, "board", at, [x - 0.05, x + 0.05], [q - 0.045, q + 0.045], [0, T - 0.062], 0.008);
    slab(b, "board", at, [x - 0.02, x + 0.02], [y + 0.12, y + deep - 0.13], [low - 0.1, low - 0.026], 0.004);
  }
  if (low) for (let i = 0; i < 2; i++) { b.shade = 0.65 + 0.2 * chance(i, seed + 4); slab(b, "board", at, [x0 + 0.06, x1 - 0.06], [y + 0.06 + ((deep - 0.2) * i) / 2, y + 0.054 + ((deep - 0.2) * (i + 1)) / 2], [low - 0.026, low], 0.004); }
  b.shade = was;
}
// A vise on the edge of a bench. y is where that edge is.
export function vise(b, at, x, y, T, k = 1) {
  b.shade = 0.9;
  const box = (paint, u, v, w, e = 0.008) => slab(b, paint, at, [x + u[0] * k, x + u[1] * k], [y + v[0] * k, y + v[1] * k], [T + w[0] * k, T + w[1] * k], e);
  box("cast", [-0.075, 0.075], [-0.2, 0.0], [0, 0.03]), box("cast", [-0.045, 0.045], [-0.15, -0.045], [0.02, 0.135], 0.014), box("worn", [-0.08, 0.08], [-0.075, -0.043], [0.13, 0.175]);
  box("cast", [-0.04, 0.04], [-0.02, 0.05], [-0.02, 0.135], 0.014), box("worn", [-0.08, 0.08], [-0.026, 0.006], [0.13, 0.175]), box("cast", [-0.028, 0.028], [-0.1, 0.0], [0.03, 0.085], 0.006);
  b.rod("worn", at(x, y + 0.04 * k, T + 0.055 * k), at(x, y + 0.13 * k, T + 0.055 * k), 0.016 * k, 0.018 * k, 10);
  const [p, q] = [at(x - 0.1 * k, y + 0.115 * k, T + 0.02 * k), at(x + 0.1 * k, y + 0.115 * k, T + 0.09 * k)];
  b.rod("bright", p, q, 0.007 * k, 0.007 * k, 7).ball("bright", p, 0.012 * k, 5).ball("bright", q, 0.012 * k, 5);
}
// Boards on brackets or between sides, for things to stand on: a set of shelves.
export function shelves(b, at, [x0, x1], heights, deep, { paint = "board", back = true, y = 0, parts = 0, top = null } = {}) {
  const high = top ?? heights.at(-1) + 0.35;
  b.shade = 0.78;
  for (const x of [x0 + 0.014, x1 - 0.014, ...Array.from({ length: parts }, (_, i) => mix(x0, x1, (i + 1) / (parts + 1)))]) slab(b, paint, at, [x - 0.014, x + 0.014], [y, y + deep], [0, high], 0);
  heights.forEach((z, i) => { b.shade = 0.7 + 0.25 * chance(i, x0); slab(b, paint, at, [x0 + 0.028, x1 - 0.028], [y, y + deep - 0.004], [z - 0.026, z], 0); });
  b.shade = 0.85; slab(b, paint, at, [x0 - 0.02, x1 + 0.02], [y, y + deep + 0.02], [high, high + 0.028], 0);
  if (back) { b.shade = 0.5; slab(b, paint, at, [x0, x1], [y, y + 0.012], [0, high], 0); }
  b.shade = 0.9;
}
// Lumps thrown on a heap that lies at the slope of rest.
export function mound(b, paint, [s, l, z], r, high, n, size, seed = 1, wide = 1, lump = null) {
  tone(b, 0.55, () => skin(b, [1, 0.7, 0.35, 0].map((q, i) => Array.from({ length: 15 }, (_, j) => { const w = ((j % 14) * TAU) / 14, k = i === 3 ? 0 : q * r * (0.84 + 0.2 * chance(j % 14, seed + i)); return [[s + k * cos(w), l + k * wide * sin(w), z + 0.004 + high * 0.9 * (1 - q) ** 1.1], paint, 0.55 + 0.25 * chance(j % 14, i)]; }))));
  for (let i = 0; i < n; i++) {
    const q = sqrt(chance(i, seed + 1)) * 1.04, w = TAU * chance(i, seed + 2), p = [s + r * q * cos(w), l + r * wide * q * sin(w), z + size * 0.35 + high * 0.9 * max(0, 1 - q) ** 1.1];
    if (lump) lump(p, i, w); else { let k = 0; b.lump(paint, p, size * (0.6 + 0.8 * chance(i, seed + 3)), () => chance(i + k++, seed + 4)); }
  }
}
// Sand, or anything that has no lumps: a smooth heap in a box.
export function sand(b, s, l, [z0, z1], seed = 1, paint = "rope", t = 0.75) {
  const n = 12, m = 8;
  skin(b, Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => { const x = i / n, y = j / m, h = sin(PI * (0.12 + 0.76 * x)) * (0.55 + 0.45 * sin(PI * (0.25 + 0.6 * y))) + 0.05 * chance(i, j + seed); return [[mix(...s, x), mix(...l, y), mix(z0, z1, min(1, h))], paint, t * (0.85 + 0.25 * chance(i + 3, j + seed))]; })));
}
// A wheel of a car on its axle: the tread with its flange inward, spokes and hub. way is the
// direction outward along the axle.
export function carWheel(b, at, axis, way, r, { paint = "rust", tread = "worn", n = 7 } = {}) {
  const p = (x) => at.map((q, i) => q + axis[i] * way * x);
  b.turned(tread, p(-0.04), p(0.04), [[0, r * 0.86], [0, r + 0.025], [0.25, r + 0.024], [0.32, r], [1, r - 0.006], [1, r * 0.86]], 20);
  b.turned(paint, p(-0.04), p(0.04), [[0, r * 0.86], [0.45, r * 0.84], [1, r * 0.86]], 16);
  arms(b, paint, at, axis, [r * 0.13, r * 0.86], n, [r * 0.075, r * 0.06], [0.02, 0.016], 0.12, 4);
  b.turned(paint, p(-0.055), p(0.075), [[0, 0.03], [0, r * 0.19], [0.9, r * 0.18], [1, r * 0.16], [1, 0.03]], 10);
}
export function wheelSet(b, [s, l, z], axis, r = 0.38, half = 0.5335, { gear = false, paint = "rust", tread = "worn" } = {}) {
  const p = (x) => [s + axis[0] * x, l + axis[1] * x, z + r];
  b.shade = 0.85; b.turned("worn", p(-half - 0.24), p(half + 0.24), [[0, 0.03], [0.09, 0.031], [0.1, 0.045], [0.5, 0.043], [0.9, 0.045], [0.91, 0.031], [1, 0.03]], 14, 1);
  for (const k of both) carWheel(b, p(k * half), axis, k, r, { paint, tread });
  if (gear) gearWheel(b, p(half * 0.55), axis, 0.24, 0.1, 50);
  b.shade = 0.9;
}
// Thin wire through points, without rounding or ends: for what there is a lot of.
export function wire(b, paint, points, r, n = 4) {
  let last = null;
  const flat = points.map((p) => p);
  flat.forEach((p, i) => {
    const d = unit(less(flat[min(flat.length - 1, i + 1)], flat[max(0, i - 1)])), u = unit(cross(d, abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(d, u);
    const ring = Array.from({ length: n + 1 }, (_, j) => { const w = (j * TAU) / n, o = sum([0, 0, 0], u, cos(w), v, sin(w)); return [sum(p, o, r), o]; });
    if (last) for (let j = 0; j < n; j++) b.quad(paint, last[j][0], ring[j][0], ring[j + 1][0], last[j + 1][0], last[j][1], ring[j][1], ring[j + 1][1], last[j + 1][1]);
    last = ring;
  });
  return b;
}
// A hand wheel with straight arms.
export function handWheel(b, paint, at, axis, r, n = 4) {
  const [, u, v] = b.frame([0, 0, 0], axis);
  b.ring(paint, at, axis, r, r * 0.12, 20, 5);
  for (let i = 0; i < n; i++) { const w = (i * TAU) / n; b.rod(paint, sum(at, axis, -r * 0.08), sum(at, u, r * 0.95 * cos(w), v, r * 0.95 * sin(w)), r * 0.09, r * 0.07, 5, 0); }
  return b.turned(paint, sum(at, axis, -r * 0.3), sum(at, axis, r * 0.2), [[0, r * 0.16], [0.7, r * 0.22], [1, r * 0.14]], 10, 1);
}
// A cut gear with a web. n teeth.
export function gearWheel(b, at, axis, r, wide, n, paint = "cast", hole = 0.045) {
  const f = b.frame([0, 0, 0], axis), P = (k, x, y) => at.map((q, i) => q + f[0][i] * k + f[1][i] * x + f[2][i] * y), h = wide / 2, was = b.shade;
  b.turned(paint, P(-h, 0, 0), P(h, 0, 0), [[0, r * 0.8], [0, r * 0.93], [1, r * 0.93], [1, r * 0.8], [0.7, r * 0.78], [0.66, r * 0.4], [0.95, r * 0.34], [1, hole], [0, hole], [0.05, r * 0.34], [0.34, r * 0.4], [0.3, r * 0.78], [0, r * 0.8]], r < 0.12 ? 10 : 17);
  for (let i = 0; i < n; i++) {
    const w = (i * TAU) / n, e = (TAU / n) * 0.27, q = (k, x, y) => P(k * h, r * x * cos(w + y), r * x * sin(w + y));
    b.shade = was * (0.85 + 0.2 * chance(i, r));
    b.face("worn", q(-1, 1.04, -e * 0.6), q(1, 1.04, -e * 0.6), q(1, 1.04, e * 0.6), q(-1, 1.04, e * 0.6));
    for (const x of both) b.face("worn", q(-1, 1.04, x * e * 0.6), q(1, 1.04, x * e * 0.6), q(1, 0.92, x * e), q(-1, 0.92, x * e));
    for (const k of both) b.face("worn", q(k, 0.92, -e), q(k, 1.04, -e * 0.6), q(k, 1.04, e * 0.6), q(k, 0.92, e));
  }
  b.shade = was;
}
// The armature of a motor: shaft, the core under its winding with bands of wire, the
// crossings at the ends, and the commutator. full is how many of its coils are on.
export function armature(b, a, c, r, full = 1) {
  const d = unit(less(c, a)), long = hypot(...less(c, a)), p = (k) => sum(a, d, k * long), [, u, v] = b.frame(a, c), was = b.shade, n = 36;
  b.turned("steel", p(0), p(1), [[0, r * 0.16], [0.08, r * 0.16], [0.081, r * 0.24], [0.9, r * 0.24], [0.901, r * 0.16], [1, r * 0.15]], 14, 1);
  b.shade = was * 0.8; b.turned("soot", p(0.24), p(0.68), [[0, r * 0.3], [0, r * 0.93], [1, r * 0.93], [1, r * 0.3]], n);
  for (let i = 0; i < n; i++) {
    if (i >= full * n) continue;
    const w = ((i + 0.5) * TAU) / n, q = (k, x, y = 0) => sum(p(k), u, r * x * cos(w + y), v, r * x * sin(w + y));
    b.shade = was * (0.8 + 0.4 * chance(i, 3)); b.along = d;
    wire(b, "winding", [q(0.77, 0.62, 0.25), q(0.72, 0.86, 0.12), q(0.67, 0.965), q(0.25, 0.965), q(0.2, 0.84, -0.12), q(0.165, 0.45, -0.3)], r * 0.086, 4);
  }
  b.along = null; b.shade = was;
  if (full >= 1) for (const k of [0.3, 0.46, 0.62]) b.turned("brass", p(k - 0.012), p(k + 0.012), [[0, r * 1.03], [0.2, r * 1.055], [0.8, r * 1.055], [1, r * 1.03]], 30);
  // The commutator: bars of copper with mica between them.
  b.shade = was * 0.4; b.turned("soot", p(0.78), p(0.895), [[0, r * 0.3], [0, r * 0.565], [1, r * 0.565], [1, r * 0.3]], 24); b.shade = was;
  for (let i = 0; i < 24; i++) {
    const g = (x, k, y) => sum(p(k), u, r * y * cos((x * TAU) / 24), v, r * y * sin((x * TAU) / 24)), rise = 0.8;
    b.shade = was * (0.85 + 0.25 * chance(i, 8));
    b.face("copper", g(i + 0.06, 0.785, 0.585), g(i + 0.94, 0.785, 0.585), g(i + 0.94, 0.89, 0.585), g(i + 0.06, 0.89, 0.585)).face("copper", g(i + 0.06, 0.785, 0.585), g(i + 0.94, 0.785, 0.585), g(i + 0.94, 0.785, rise), g(i + 0.06, 0.785, rise));
  }
  b.shade = was;
}
// A bobbin of wire, or a reel of cable when it is big. a and c are the middles of its cheeks.
export function spool(b, a, c, r, paint = "copper", { cheek = "oak", fill = 0.8, n = 16, turns = 0 } = {}) {
  const d = unit(less(c, a)), long = hypot(...less(c, a)), t = min(0.05, long * 0.12), was = b.shade;
  for (const [p, k] of [[a, 1], [c, -1]]) { const q = sum(p, d, k * t); b.turned(cheek, p, q, r < 0.12 ? [[0, r * 0.14], [0, r], [1, r], [1, r * 0.14]] : [[0, r * 0.14], [0, r * 0.97], [0.2, r], [0.8, r], [1, r * 0.97], [1, r * 0.14]], n); b.turned("soot", p, sum(p, d, k * 0.001), [[0, r * 0.14], [1, 0]], 10); }
  const m = turns || max(4, round(long / 0.03));
  // The wire lies in turns, that show as ridges.
  const rows = [], [p, q] = [sum(a, d, t), sum(c, d, -t)];
  for (let i = 0; i <= m; i++) { if (i) rows.push([(i - 0.5) / m, r * fill]); if (i < m) rows.push([(i + 0.02) / m, r * fill * 0.965]); }
  b.turned(paint, p, q, [[0, r * fill * 0.96], ...rows, [1, r * fill * 0.96]], n);
  b.shade = was;
}
// A stove with a round belly, on legs over a sheet of zinc, and its pipe up to top.
export function stove(b, [s, l, z], { r = 0.24, high = 0.95, top, pipe = 0.075, way = 0, mat = true, line = null } = {}) {
  const p = (k) => [s, l, z + k * high], was = b.shade, face = [cos(way), sin(way), 0], side = [-sin(way), cos(way), 0], on = (o, x, h) => [s + face[0] * o + side[0] * x, l + face[1] * o + side[1] * x, z + h];
  if (mat) { b.shade = 0.7; b.box("tin", about(s, r * 2.1), about(l, r * 2.1), [z, z + 0.006]); }
  b.shade = 0.9;
  for (let i = 0; i < 4; i++) { const w = way + PI / 4 + (i * PI) / 2; b.pipe("cast", [[s + r * 0.6 * cos(w), l + r * 0.6 * sin(w), z + 0.2 * high], [s + r * 0.95 * cos(w), l + r * 0.95 * sin(w), z + 0.12 * high], [s + r * 1.05 * cos(w), l + r * 1.05 * sin(w), z + 0.008]], 0.016, { bend: r < 0.2 ? 0 : 0.03, n: 6 - 2 * (r < 0.2) }); }
  b.turned("cast", p(0.14), p(1), [[0, r * 0.5], [0.02, r * 0.82], [0.2, r * 0.8], [0.21, r * 0.98], [0.25, r * 0.98], [0.26, r * 0.8], [0.36, r * 0.92], [0.5, r], [0.64, r * 0.93], [0.76, r * 0.74], [0.77, r * 0.86], [0.8, r * 0.86], [0.81, r * 0.7], [0.92, r * 0.72], [0.93, r * 0.88], [0.98, r * 0.86], [1, r * 0.5]], r < 0.2 ? 14 : 28, 1);
  // The fire door over the ash door, with their hinges and knobs.
  for (const [h, w, k, o] of [[0.55, 0.1, 0.11, 1.0], [0.25, 0.09, 0.055, 0.84]]) {
    const rows = [-1, -0.33, 0.33, 1].map((x) => [-1, 1].map((y) => { const a = x * w * 0.5 / r; return on(r * o * cos(a) + 0.012, r * o * sin(a), h * high + y * k * high * 0.5); }));
    b.shade = 0.7; b.surface("cast", rows); b.shade = 0.9;
    if (r > 0.2) b.ball("brass", on(r * o + 0.03, w * 0.38, h * high), 0.011, 6);
    b.rod("worn", on(r * o * 0.98 + 0.006, -w * 0.55, h * high - 0.05), on(r * o * 0.98 + 0.006, -w * 0.55, h * high + 0.05), 0.008, 0.008, 6);
  }
  if (line) b.pipe("jacket", [p(0.97), ...line], pipe, { bend: pipe * 1.8, n: 14 });
  else if (top) {
    b.shade = 0.75; b.rod("jacket", p(0.97), [s, l, top], pipe, pipe, r < 0.2 ? 10 : 16, 0);
    for (let h = z + high + 0.55; h < top - 0.2; h += 0.62) b.turned("jacket", [s, l, h - 0.02], [s, l, h + 0.02], [[0, pipe], [0.2, pipe + 0.005], [0.8, pipe + 0.005], [1, pipe]], 16);
    if (r > 0.2) b.pipe("worn", [on(pipe, 0, high + 0.32), on(pipe + 0.05, 0, high + 0.32), on(pipe + 0.05, 0, high + 0.27)], 0.004, { bend: 0.01, n: 5 });
  }
  b.shade = was;
}
// A pot of paint with its brush in it or across it.
export function paintPot(b, [s, l, z], paint, r = 0.06, high = 0.13, brush = 1, seed = 1) {
  const was = b.shade;
  b.shade = 0.6; b.turned("tin", [s, l, z], [s, l, z + high], [[0, r], [0.93, r], [0.95, r * 1.06], [1, r * 1.05]], 14, 2);
  b.shade = 0.9; b.face(paint, ...Array.from({ length: 14 }, (_, i) => [s + r * 0.98 * cos((i * PI) / 7), l + r * 0.98 * sin((i * PI) / 7), z + high * 0.8]));
  // It has run down on one side.
  const w = 6 * chance(seed, 3);
  for (let i = 0; i < 4; i++) { const a = w + i * 0.22, e = r + 0.002, q = z + high * (0.7 - 0.6 * chance(i, seed)); b.face(paint, [s + e * 1.04 * cos(a), l + e * 1.04 * sin(a), z + high], [s + e * 1.04 * cos(a + 0.2), l + e * 1.04 * sin(a + 0.2), z + high], [s + e * cos(a + 0.16), l + e * sin(a + 0.16), q], [s + e * cos(a + 0.05), l + e * sin(a + 0.05), q]); }
  if (brush) { const p = [s + r * 0.2 * cos(w + 2), l + r * 0.2 * sin(w + 2), z + high * 0.6], q = [s + r * 2.4 * cos(w + 1), l + r * 2.4 * sin(w + 1), z + high * 2]; b.turned("ash", p, q, [[0, 0.012], [0.35, 0.013], [0.5, 0.008], [0.8, 0.011], [1, 0.006]], 8, 1); }
  b.shade = was;
}
// A hammer: its head at the end of the handle. up is where the back of the head looks.
export function hammer(b, a, c, k = 1, side = [0, 1, 0]) {
  const d = unit(less(c, a));
  b.turned("ash", a, c, [[0, 0.015 * k], [0.3, 0.017 * k], [0.8, 0.011 * k], [1, 0.012 * k]], 8, 1);
  const o = sum(c, d, -0.012 * k), e = unit(side);
  b.turned("worn", sum(o, e, -0.06 * k), sum(o, e, 0.06 * k), [[0, 0.02 * k], [0.12, 0.024 * k], [0.3, 0.017 * k], [0.42, 0.022 * k], [0.6, 0.022 * k], [0.72, 0.014 * k], [1, 0.006 * k]], 8, 1);
}
// Tongs that hang by their jaws over a bar, seen from the front. x across, down from z.
export function tongs(b, at, x, y, z, long, seed = 1, paint = "rust") {
  const w = 0.028 + 0.02 * chance(seed, 1), j = 0.1;
  b.shade = 0.7 + 0.5 * chance(seed, 2);
  for (const k of both) wire(b, paint, [at(x + k * 0.012, y + 0.03, z + 0.02), at(x - k * 0.024, y + 0.012 + k * 0.006, z - j * 0.55), at(x + k * 0.004, y + 0.012 + k * 0.006, z - j), at(x + k * w, y + 0.012, z - j - (long - j) * 0.45), at(x + k * w * 0.8, y + 0.012, z - long)], 0.0072, 5);
  b.rod("worn", at(x, y - 0.004, z - j), at(x, y + 0.028, z - j), 0.011, 0.011, 8); b.shade = 0.9;
}
