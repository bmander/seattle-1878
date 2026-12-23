import { edger, plan, planer, saw, swing } from "./millPlan.js";
import { shop } from "../machinery/workshop.js";
import { wear } from "./millHouse.js";
// What people leave about in a mill: sawdust and chips where they fall and where the
// broom has pushed them, and the tools along the walls. Nothing here is known of the mill of
// 1878. It is what such mills had, kept within reach of the wall so that the ways stay free.
const { PI, cos, sin, abs, min, max, floor, hypot } = Math;
const { length: L, half, bays } = plan, bay = L / bays, IN = half - 0.12;
const chance = (a, b = 0) => { const x = sin(a * 127.1 + b * 311.7) * 43758.5453; return x - floor(x); };
const both = [-1, 1];

// A skin through rows of [point, paint, shade]. Paints flow into each other over it.
function skin(b, rows) {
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
const GROUND = 0.0095; // just over the planks
// Chips and shavings that lie flat, or nearly.
function chips(b, n, seed, spot, big = 1) {
  for (let i = 0; i < n; i++) {
    const [s, l, z = 0] = spot(chance(i, seed), chance(i, seed + 1), chance(i, seed + 2)), w = PI * chance(i, seed + 3), r = big * (0.006 + 0.022 * chance(i, seed + 4) ** 2.5), q = r * (0.25 + 0.5 * chance(i, seed + 5)), h = GROUND + z + 0.002, up = 0.008 * chance(i, seed + 6);
    b.shade = 0.55 + 0.6 * chance(i, seed + 7);
    const at = (x, y, k) => [s + x * cos(w) - y * sin(w), l + x * sin(w) + y * cos(w), h + k * up];
    b.face(chance(i, seed + 8) < 0.6 ? "fir" : "split", at(-r, -q, 0), at(r, -q * 0.6, 1), at(r * 0.9, q, 1), at(-r * 0.8, q * 0.8, 0));
  }
}
// A soft bump in the outline of a heap, the same at both ends of the circle.
const lobes = (w, s) => 0.1 * sin(w * 2 + s * 3.1) + 0.07 * sin(w * 3 + s * 5.3) + 0.05 * sin(w * 5 + s * 1.7) + 0.035 * sin(w * 8 + s * 2.3);
// What drops from a saw: a cone with a round top and a foot that thins out over the
// floor. Against something straight, as a post, only a sector of it is built.
function heap(b, s, l, a, c, high, { turn = 0, paint = "sawdust", tone = 0.62, from = 0, round = 2 * PI, few = 1 } = {}) {
  const q = [0, 0.16, 0.32, 0.48, 0.64, 0.8, 1], n = max(8, Math.round((few ? 20 : 14) * round / (2 * PI))), seed = s * 1.3 + l;
  const spot = (r, w) => { const k = r * (0.8 + lobes(w, seed) + (r === 1 ? 0.1 * sin(w * 11 + seed) : 0)), x = a * k * cos(w), y = c * k * sin(w); return [s + x * cos(turn) - y * sin(turn), l + x * sin(turn) + y * cos(turn)]; };
  skin(b, q.map((r, i) => Array.from({ length: n + 1 }, (_, j) => {
    const j0 = round > 6.28 ? j % n : j, w = from + (round * j0) / n, [x, y] = spot(r, w), rough = 0.88 + 0.24 * chance(i * 3 + 1, i ? j0 + seed : 0);
    // Slopes at the angle of rest, with slips in it.
    const z = GROUND - 0.004 * (r === 1) + high * (1 - r) ** 1.15 * (1 - 0.28 * Math.exp(-r * 9)) * (i ? rough : 1);
    return [[x, y, z], i === q.length - 1 ? "board" : paint, i === q.length - 1 ? 0.95 + 0.4 * wear(x, y) : tone * (0.82 + 0.3 * chance(i, j0 + seed)) * (i > 4 ? 0.78 : 1)];
  })));
  if (few) chips(b, Math.round(26 * few * (a + c)), seed + 5, (u, v, k) => { const w = from + round * u, r = 0.7 + 0.75 * v * v; const [x, y] = spot(r, w); return [x, y, r < 1 ? high * (1 - r) : 0]; });
}
// What the broom leaves along a wall: a bank that leans on the boards and runs out.
// at(x, y) is the place x along the wall and y away from it.
function bank(b, at, from, to, deep, high, seed, tone = 0.5) {
  const n = Math.round((to - from) / 0.13), q = [0, 0.16, 0.34, 0.54, 0.76, 1];
  const rows = q.map((y, i) => Array.from({ length: n + 1 }, (_, j) => {
    const x = j / n, w = x * 9 + seed, end = min(1, 5 * x, 5 * (1 - x)) ** 0.6, d = deep * end * (0.74 + 0.16 * sin(w * 1.3) + 0.1 * sin(w * 3.1 + 1) + (i > 3 ? 0.3 * (chance(j, seed) - 0.5) : 0)) + 0.02, h = high * end * (0.7 + 0.22 * sin(w * 0.9 + 2) + 0.1 * sin(w * 2.7));
    const [s, l] = at(from + (to - from) * x + 0.03 * (chance(i, j + seed) - 0.5), d * y);
    const z = GROUND - 0.004 * (y === 1) + h * (1 - y) ** 1.35 * (0.9 + 0.2 * chance(i + 7, j + seed));
    return [[s, l, z], i === q.length - 1 ? "board" : "sawdust", i === q.length - 1 ? 0.95 : tone * (i === q.length - 2 ? 0.72 : 1) * (0.8 + 0.3 * chance(i + 3, j + seed)) * (0.8 + 0.25 * sin(x * 7 + seed) ** 2)];
  }));
  skin(b, rows);
  chips(b, Math.round(30 * (to - from)), seed + 9, (u, v, k) => { const [s, l] = at(from + (to - from) * u, deep * (0.15 + 1.25 * v ** 1.4)); return [s, l, 0.4 * high * max(0, 0.7 - 1.4 * v)]; });
}
const SILL = 0.098; // along the long walls runs a sill, and the dust lies against that
const north = (x, y) => [x, IN - SILL - y], south = (x, y) => [x, -IN + SILL + y], west = (x, y) => [0.12 + y, x], east = (x, y) => [L - 0.12 - y, x];

// Drifts of sawdust and chips where they fall and where the broom leaves them.
function drifts() {
  const b = shop();
  b.open = 6;
  heap(b, saw.s + 0.85, saw.l - 0.72, 1.35, 0.34, 0.13, { few: 1.4 });
  heap(b, saw.s - 1.0, saw.l + 0.5, 0.8, 0.36, 0.12);
  heap(b, saw.s + 0.25, saw.l - 0.35, 0.55, 0.3, 0.2, { few: 0 });
  heap(b, 23.4, 3.0, 1.1, 0.24, 0.07);
  heap(b, 26.2, 3.04, 1.5, 0.2, 0.05);
  heap(b, edger.s + 0.2, edger.l[0] - 0.3, 0.9, 0.3, 0.12);
  heap(b, edger.s + 0.62, edger.l[1] + 0.32, 0.65, 0.24, 0.09);
  heap(b, edger.s, 1.5, 0.75, 0.7, 0.2, { few: 0 });
  heap(b, swing.s + 1.5, swing.l + 1.0, 0.45, 0.26, 0.09);
  heap(b, swing.s, swing.l - 0.85, 0.62, 0.3, 0.12);
  heap(b, planer.s, planer.l[0] - 0.5, 1.05, 0.46, 0.22, { tone: 0.74, few: 1.6 });
  heap(b, planer.s + 0.8, planer.l[1] + 0.25, 0.5, 0.24, 0.1, { tone: 0.74, few: 1.6 });
  // The planer throws shavings, that curl.
  for (let i = 0; i < 70; i++) {
    const side = i % 3 ? 0 : 1, s = planer.s + (side ? 0.8 : 0) + 1.5 * (chance(i, 41) - 0.5), l = side ? planer.l[1] + 0.12 + 0.45 * chance(i, 42) ** 1.5 : planer.l[0] - 0.15 - 0.95 * chance(i, 42) ** 1.4, w = PI * chance(i, 43), r = 0.008 + 0.012 * chance(i, 44), long = 0.02 + 0.04 * chance(i, 45), from = 6 * chance(i, 46);
    const near = hypot((s - planer.s - (side ? 0.8 : 0)) / (side ? 0.5 : 1.05), (l - (side ? planer.l[1] + 0.25 : planer.l[0] - 0.5)) / (side ? 0.24 : 0.46)), z = GROUND + (side ? 0.1 : 0.22) * 0.9 * max(0, 1 - near) + r, at = (k, q) => { const a = from + k * 0.95, x = (r + 0.0012 * k) * cos(a); return [s + x * cos(w) - q * sin(w), l + x * sin(w) + q * cos(w), z + r * sin(a)]; };
    for (let k = 0; k < 5; k++) { b.shade = 0.75 + 0.35 * chance(i, k); b.face("fir", at(k, 0), at(k + 1, 0), at(k + 1, long), at(k, long)); }
  }
  // Swept against the walls and into the corners behind the posts.
  for (const [side, from, to, deep, high] of [[north, 18.3, 20.9, 0.3, 0.125], [north, 36.1, 38.9, 0.32, 0.13], [north, 46.1, 48.4, 0.26, 0.11], [north, 58.0, 61.4, 0.32, 0.13], [south, 9.1, 11.9, 0.26, 0.11], [south, 31.8, 34.3, 0.28, 0.12], [south, 53.4, 55.0, 0.3, 0.13], [west, -5.6, -3.9, 0.34, 0.16], [east, -6.2, -4.6, 0.4, 0.22], [east, 5.0, 6.25, 0.3, 0.12]])
    bank(b, side, from, to, deep, high, from + to);
  // Bark off the logs, by the deck and along the track.
  for (let i = 0; i < 150; i++) {
    const s = 8.8 + 14 * chance(i, 1), l = chance(i, 2) < 0.5 ? -2.05 - 1.5 * chance(i, 3) ** 2.4 : 1.0 + 0.4 * chance(i, 4), w = chance(i, 5) * PI, r = 0.012 + 0.06 * chance(i, 6) ** 2, q = r * (0.2 + 0.3 * chance(i, 7));
    b.shade = 0.6 + 0.6 * chance(i, 8);
    const at = (x, y, z) => [s + x * cos(w) - y * sin(w), l + x * sin(w) + y * cos(w), GROUND + z];
    b.face("bark", at(-r, -q, 0.002), at(r * 0.8, -q * 0.7, 0.004), at(0, 0, 0.012)).face("bark", at(r * 0.8, -q * 0.7, 0.004), at(r, q, 0.002), at(0, 0, 0.012)).face("bark", at(r, q, 0.002), at(-r * 0.7, q * 0.8, 0.002), at(0, 0, 0.012));
  }
  return b;
}

// --- Things. at() of a wall makes a place from x along it, y out from its boards and z up. ---
const wall = { north: (x, y, z) => [x, IN - y, z], south: (x, y, z) => [x, -IN + y, z], west: (x, y, z) => [0.12 + y, x, z], east: (x, y, z) => [L - 0.12 - y, x, z] };
const sum = (a, u, x, v = u, y = 0) => a.map((q, i) => q + u[i] * x + v[i] * y);
const less = (a, b) => a.map((q, i) => q - b[i]);
const unit = (a) => { const n = hypot(...a) || 1; return a.map((x) => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const slab = (b, paint, at, x, y, z, bevel = 0.006) => { const p = at(x[0], y[0], z[0]), q = at(x[1], y[1], z[1]); const span = [0, 1, 2].map((i) => [min(p[i], q[i]), max(p[i], q[i])]), thin = span.some(([a, c]) => c - a < 0.031); if (bevel && !thin) b.block(paint, ...span, bevel); else b.box(paint, ...span); };
// A straight piece of wood or iron from one point to another. face is about where its broad side looks.
function stick(b, paint, a, c, wide, thick, face, end = paint) {
  const d = unit(less(c, a)), u = unit(cross(d, face)), v = cross(u, d), w = b.along;
  b.along = d;
  const ring = (p) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => sum(p, u, (x * wide) / 2, v, (y * thick) / 2)), [p, q] = [ring(a), ring(c)];
  for (let i = 0; i < 4; i++) b.face(paint, p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]);
  b.face(end, ...p).face(end, ...q);
  b.along = w;
}
// Staves from a to c: rows of [share of the length, radius]. Every stave has its own colour.
function staves(b, paint, a, c, rows, n = 14, tone = 0.9, seed = 1) {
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
const hoop = (b, a, c, k, r, wide = 0.03, n = 14) => { const d = unit(less(c, a)), m = sum(a, less(c, a), k); b.turned("iron", sum(m, d, -wide / 2), sum(m, d, wide / 2), [[0, r], [1, r]], n); };
function barrel(b, a, c, r, { open: lid = 0, tone = 0.8, seed = 1, paint = "oak" } = {}) {
  const belly = [[0, 0.85], [0.18, 0.94], [0.36, 0.99], [0.5, 1], [0.64, 0.99], [0.82, 0.94], [1, 0.85]].map(([k, x]) => [k, x * r]);
  staves(b, paint, a, c, belly, 16, tone, seed);
  for (const [k, x] of [[0.03, 0.87], [0.15, 0.925], [0.33, 0.985], [0.67, 0.985], [0.85, 0.925], [0.97, 0.87]]) hoop(b, a, c, k, x * r + 0.003, 0.035, 16);
  const d = less(c, a), [, u, v] = b.frame(a, c);
  b.shade = tone * 0.8;
  for (const k of lid ? [0.03] : [0.03, 0.97]) b.face(paint, ...Array.from({ length: 16 }, (_, i) => sum(sum(a, d, k), u, 0.86 * r * cos((i * PI) / 8), v, 0.86 * r * sin((i * PI) / 8))));
  if (lid) { b.shade = 0.25; b.face("wet", ...Array.from({ length: 16 }, (_, i) => sum(sum(a, d, lid), u, 0.93 * r * cos((i * PI) / 8), v, 0.93 * r * sin((i * PI) / 8)))); }
  b.shade = 0.9;
}
function bucket(b, [s, l, z], { r = 0.14, high = 0.26, paint = "ash", water = 0, turn = 0, up = 0, seed = 1 } = {}) {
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
const tin = (b, [s, l, z], r, high, paint = "tin", neck = 0.3) => b.turned(paint, [s, l, z], [s, l, z + high], [[0, r], [0.62, r], [0.8, r * 0.72], [0.92, r * neck], [1, r * neck]], 12, 1);
function oilCan(b, [s, l, z], k, way, paint = "tin") {
  b.shade = 0.7 + 0.3 * chance(s, l);
  b.turned(paint, [s, l, z], [s, l, z + 0.13 * k], [[0, 0.055 * k], [0.45, 0.055 * k], [0.95, 0.018 * k], [1, 0.018 * k]], 12, 1);
  b.rod(paint, [s, l, z + 0.12 * k], [s + 0.13 * k * cos(way), l + 0.13 * k * sin(way), z + 0.24 * k], 0.008 * k, 0.003 * k, 6);
  b.ring(paint, [s - 0.055 * k * cos(way), l - 0.055 * k * sin(way), z + 0.075 * k], [-sin(way), cos(way), 0], 0.032 * k, 0.004, 8, 4);
}
// A circular saw in the plane of u and v, its teeth hooked one way, with eye and pin holes.
function disc(b, at, u, v, r, teeth, paint = "blade", tone = 0.8) {
  const n = cross(unit(u), unit(v)), [e, f] = [unit(u), unit(v)], spot = (w, q, k) => sum(sum(at, e, q * cos(w), f, q * sin(w)), n, k), step = (2 * PI) / teeth, root = r * (1 - 1.05 / teeth), eye = r * 0.07 + 0.012;
  for (const [k, way] of [[-0.0035, -1], [0.0035, 1]]) {
    const out = n.map((x) => x * way);
    for (let i = 0; i < teeth; i++) {
      const [a, c] = [i * step, (i + 1) * step];
      // It was heated once in the cut, and the plate has turned blue there.
      b.shade = tone;
      b.quad(paint, spot(a, eye, k), spot(a, root, k), spot(c, root, k), spot(c, eye, k), out, out, out, out);
      b.tri(paint, spot(a, root, k), spot(a + step * 0.12, r, k), spot(a + step * 0.8, root, k), out);
      if (way > 0) { b.shade = tone * 1.15; b.face(paint, spot(a, root, -0.0035), spot(a + step * 0.12, r, -0.0035), spot(a + step * 0.12, r, k), spot(a, root, k)).face(paint, spot(a + step * 0.12, r, -0.0035), spot(a + step * 0.8, root, -0.0035), spot(a + step * 0.8, root, k), spot(a + step * 0.12, r, k)); }
    }
    b.shade = 0.5;
    for (const w of [0.6, 0.6 + PI]) b.face("soot", ...Array.from({ length: 6 }, (_, i) => sum(spot(w, eye * 1.9, k + way * 0.0012), e, 0.012 * cos((i * PI) / 3), f, 0.012 * sin((i * PI) / 3))));
  }
  b.shade = 0.9;
}
const spike = (b, at, x, z, long = 0.13, y = 0.09) => b.rod("iron", at(x, y - 0.02, z - 0.004), at(x, y + long, z + 0.018), 0.007, 0.006, 5, 3);
const pin = (b, at, x, z, long = 0.13, y = 0) => b.rod("ash", at(x, y, z), at(x, y + long, z + 0.03), 0.014, 0.012, 7, 3);
// Coils that hang from a pin, no two turns alike.
function coil(b, paint, at, x, z, r, turns, thick, y = 0.06) {
  for (let i = 0; i < turns; i++) {
    const q = r * (0.94 + 0.14 * chance(i, x)), n = 18, c = 0.05 * (chance(i, x + 3) - 0.5), spots = Array.from({ length: n + 1 }, (_, j) => { const w = (j * 2 * PI) / n; return at(x + c + q * 0.78 * sin(w) * (1 + 0.12 * cos(w)), y + i * thick * 1.5 + 0.01 * sin(w * 2 + i), z + q * (-1 + cos(w)) + 0.012 - (1 - cos(w)) * 0.12 * q); });
    b.shade = 0.75 + 0.3 * chance(i, z);
    b.pipe(paint, spots.slice(0, n), thick, { bend: 0, n: 5, closed: true });
  }
  b.shade = 0.9;
}
function chain(b, points, size = 0.03, paint = "rust") {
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
// Tools with long handles. a is the foot and c the head.
function peavey(b, a, c, face, spiked = true) {
  const d = unit(less(c, a)), long = hypot(...less(c, a)), p = (x, y = 0) => sum(sum(a, d, x), unit(face), y);
  b.shade = 0.75 + 0.35 * chance(a[0] * 7, a[1]);
  b.rod("ash", p(0.24), p(long), 0.031, 0.018, 8, 3);
  b.shade = 0.9;
  b.turned("iron", p(0), p(0.3), [[0, spiked ? 0.002 : 0.031], [0.42, spiked ? 0.024 : 0.034], [1, 0.036], [1, 0.03]], 8, 1);
  b.rod("iron", p(0.4), p(0.44), 0.036, 0.036, 8);
  const hook = [p(0.42, 0.035), p(0.34, 0.12), p(0.2, 0.17), p(0.06, 0.13), p(0.02, 0.08)];
  for (let i = 1; i < 5; i++) b.rod("iron", hook[i - 1], hook[i], 0.011 - 0.001 * i, 0.01 - 0.0018 * i, 5, 0);
}
function pike(b, a, c, tone = 1) {
  const d = unit(less(c, a)), long = hypot(...less(c, a)), p = (x) => sum(a, d, x);
  b.shade = tone;
  b.rod("ash", p(0), p(long - 0.1), 0.017, 0.021, 7);
  b.shade = 0.9;
  b.turned("iron", p(long - 0.22), p(long + 0.08), [[0, 0.023], [0.5, 0.022], [0.62, 0.008], [1, 0.001]], 7);
  b.rod("iron", p(long - 0.05), sum(p(long - 0.02), [0, 0, -1], 0.05), 0.006, 0.002, 5);
}
function shovel(b, at, x, seed = 0) {
  const a = at(x, 0.27, 0.36), c = at(x + 0.04, 0.115, 1.42), out = less(at(0, 1, 0), at(0, 0, 0));
  b.rod("ash", a, c, 0.017, 0.015, 7);
  b.rod("ash", sum(c, less(at(1, 0, 0), at(0, 0, 0)), -0.06), sum(c, less(at(1, 0, 0), at(0, 0, 0)), 0.06), 0.013, 0.013, 6);
  const rows = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => { const y = j / 5, w = (i / 5 - 0.5) * 0.25 * (1 - 0.12 * y ** 4); return at(x - 0.012 + w, 0.33 - 0.07 * y + 0.13 * w * w * 4, 0.012 + 0.36 * y); }));
  b.shade = 0.75; b.surface("worn", rows); b.shade = 0.9;
}
function broom(b, at, x) {
  b.shade = 1; b.rod("ash", at(x, 0.24, 0.3), at(x - 0.05, 0.115, 1.55), 0.013, 0.012, 7);
  for (let i = 0; i < 15; i++) { const w = (i / 14 - 0.5) * 2, q = chance(i, x); b.shade = 0.6 + 0.5 * q; stick(b, "rope", at(x + 0.002 + w * 0.03, 0.238, 0.34), at(x + 0.02 + w * 0.13 + 0.02 * (q - 0.5), 0.25 + 0.06 * (q - 0.5), 0.012 + 0.03 * q), 0.022, 0.014, less(at(0, 1, 0), at(0, 0, 0))); }
  b.shade = 0.6; for (const z of [0.31, 0.25]) stick(b, "red", at(x - 0.055 - (0.31 - z) * 0.4, 0.24, z), at(x + 0.06 + (0.31 - z) * 0.4, 0.24, z), 0.012, 0.036, [0, 0, 1]);
  b.shade = 0.9;
}
// A coat hangs by its loop, a hat on the next nail. The shoulders slump and the cloth
// falls in folds, with the sleeves in front.
function coat(b, at, x, z, paint, tone, long = 0.82, seed = 1) {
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
function hat(b, at, x, z, paint, tone, tall = 0.11) {
  spike(b, at, x, z, 0.05);
  const o = less(at(0, 1, -0.35), at(0, 0, 0)), c = at(x, 0.1, z - 0.06);
  b.shade = tone;
  b.turned(paint, c, sum(c, unit(o), tall), [[0, 0.155], [0.06, 0.15], [0.12, 0.09], [0.7, 0.084], [0.95, 0.07], [1, 0.045]], 16, 3);
  b.shade = tone * 0.5; b.turned("soot", sum(c, unit(o), tall * 0.14), sum(c, unit(o), tall * 0.34), [[0, 0.0905], [1, 0.0895]], 16);
  b.shade = 0.9;
}
function pail(b, [s, l, z], r = 0.075, high = 0.13, turn = 0) {
  b.shade = 0.6 + 0.4 * chance(s, l);
  b.turned("tin", [s, l, z], [s, l, z + high], [[0, r * 0.94], [0.8, r], [0.8, r + 0.004], [0.9, r + 0.004], [1, r * 0.8]], 12, 1);
  b.rod("tin", [s, l, z + high], [s, l, z + high + 0.018], 0.012, 0.015, 7);
  const p = Array.from({ length: 7 }, (_, i) => { const w = (i * PI) / 6; return [s + r * cos(w) * cos(turn), l + r * cos(w) * sin(turn), z + high * 0.75 + r * 1.15 * sin(w)]; });
  for (let i = 1; i < 7; i++) b.rod("iron", p[i - 1], p[i], 0.0025, 0.0025, 4, 0);
}
// A hand lantern, not lit. It hangs from a nail by its bail.
function lantern(b, at, x, z, y = 0.17) {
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
function shelf(b, at, x0, x1, z, deep = 0.24, y = 0.0) {
  b.along = null; b.shade = 0.85;
  slab(b, "board", at, [x0, x1], [y, deep], [z - 0.028, z], 0.004);
  for (const x of [x0 + 0.12, x1 - 0.12]) { slab(b, "board", at, [x - 0.02, x + 0.02], [y, y + 0.03], [z - 0.26, z - 0.028], 0.004); stick(b, "board", at(x, y + 0.02, z - 0.23), at(x, deep - 0.04, z - 0.035), 0.036, 0.03, [0, 0, 1]); }
  b.shade = 0.9;
}
// Belting: a roll seen from its end, and a loop over two pins.
function roll(b, at, x, z, r, y0, y1) {
  for (let i = 0, q = r; q > r * 0.35; q -= 0.028, i++) { b.shade = 0.7 + 0.45 * chance(i, x); b.turned("belt", at(x, y0 + 0.004 * chance(i, z), z), at(x, y1 - 0.006 * chance(z, i), z), [[0, q - 0.012], [0, q], [1, q], [1, q - 0.012]], 18); }
  b.shade = 0.9;
}
function loop(b, at, x0, x1, z, drop, y, wide) {
  const pts = [], n = 24;
  for (let i = 0; i <= n; i++) { const w = (i / n) * 2 * PI; pts.push([(x0 + x1) / 2 + ((x1 - x0) / 2) * (cos(w) * (1 + 0.2 * max(0, -sin(w)))), sin(w) > 0 ? z + 0.02 * sin(w) : z + drop * sin(w)]); }
  b.shade = 0.85; b.along = "s";
  for (let i = 1; i <= n; i++) { const [p, q] = [pts[i - 1], pts[i]]; b.shade = 0.7 + 0.3 * chance(i, x0); b.face("belt", at(p[0], y, p[1]), at(q[0], y, q[1]), at(q[0], y + wide, q[1]), at(p[0], y + wide, p[1])); }
  b.along = null; b.shade = 0.9;
}
const spanner = (b, at, x, z, long, y = 0.105) => {
  spike(b, at, x, z - 0.02, 0.05); b.shade = 0.8 + 0.3 * chance(x, z);
  const w = long * 0.13, flat = (p) => at(p[0], y, p[1]), k = 0.008;
  stick(b, "worn", flat([x, z - 0.02]), flat([x, z - long * 0.82]), w * 0.55, k, less(at(0, 1, 0), at(0, 0, 0)));
  for (const q of both) stick(b, "worn", flat([x + q * w * 0.3, z - long * 0.8]), flat([x + q * w * 0.62, z - long]), w * 0.5, k * 1.3, less(at(0, 1, 0), at(0, 0, 0)));
  b.ring("worn", flat([x, z - 0.012]), less(at(0, 1, 0), at(0, 0, 0)), 0.016, 0.006, 8, 4); b.shade = 0.9;
};
const wedge = (b, [s, l, z], long, turn, paint = "ash") => {
  const p = (x, y, h) => [s + x * cos(turn) - y * sin(turn), l + x * sin(turn) + y * cos(turn), z + h], w = 0.035, h = 0.045, x = long / 2;
  b.shade = 0.7 + 0.5 * chance(s * 9, l * 7);
  const [a, c, d, e, f, g] = [p(-x, -w, 0), p(-x, w, 0), p(-x, w, h), p(-x, -w, h), p(x, w, 0.003), p(x, -w, 0.003)];
  b.face(paint, a, c, d, e).face(paint, e, d, f, g).face(paint, a, e, g).face(paint, c, f, d); b.shade = 0.9;
};
// Straps and lace leather, waste, rags: a soft heap on a shelf.
const wad = (b, paint, [s, l, z], r, seed, flat = 0.6) => {
  const n = 12, p = (i, j) => { const w = (j * 2 * PI) / n, u = (i * PI) / 8, k = i ? j % n : 0, q = r * (0.86 + 0.28 * chance(i * 3 + k, seed)) * (1 + 0.1 * sin(w * 3 + seed)); return [[s + q * sin(u) * cos(w), l + q * sin(u) * sin(w), z + (i === 4 ? 0 : flat * q * cos(u))], paint, b.shade * (0.8 + 0.3 * chance(k, seed + i))]; };
  const was = b.shade; skin(b, [0, 1, 2, 3, 4].map((i) => { b.shade = was; return Array.from({ length: n + 1 }, (_, j) => p(i, j)); })); b.shade = was;
};

// The saw filer keeps the north-west corner: a bench under the window, saws on the wall.
function filer() {
  const b = shop(), at = wall.north, X = [1, 0, 0], Z = [0, 0, 1], out = [0, -1, 0];
  b.open = 6;
  // Saws on pins, large to small, and two that wait on the floor.
  for (const [x, z, r, teeth] of [[1.12, 1.56, 0.7, 30], [2.4, 1.86, 0.45, 32], [3.32, 1.62, 0.3, 28]]) { pin(b, at, x, z - 0.012, 0.17, 0.0); disc(b, at(x, 0.115, z), [cos(x), 0, sin(x)], [-sin(x), 0, cos(x)], r, teeth, "blade", 0.62 + 0.25 * chance(x)); }
  const lean = unit([0, 0.17, 0.98]);
  disc(b, sum(at(2.62, 0.32, 0.012), lean, 0.52), X, lean, 0.52, 26, "blade", 0.5);
  disc(b, sum(at(3.5, 0.3, 0.012), lean, 0.38), X, lean, 0.38, 30, "blade", 0.85);
  for (const [x, w] of [[2.62, 0.4], [3.5, 0.3]]) { b.shade = 0.7; slab(b, "ash", at, [x - w / 2, x + w / 2], [0.34, 0.36], [0, 0.03], 0.004); }
  // A long saw for two hands above them.
  const teeth = [], z = 2.42, x0 = 0.75, x1 = 2.55, N = 36;
  for (let i = 0; i <= N; i++) { const x = x0 + ((x1 - x0) * i) / N, low = z - 0.03 * sin((PI * i) / N); teeth.push([x, low]); if (i < N) teeth.push([x + ((x1 - x0) * 0.5) / N, low - 0.022]); }
  b.cut("blade", "l", [IN - 0.103, IN - 0.105], [...teeth, [x1, z + 0.09], [(x0 + x1) / 2, z + 0.13], [x0, z + 0.09]]);
  for (const x of [x0 + 0.03, x1 - 0.03]) b.rod("ash", at(x, 0.104, z + 0.02), at(x, 0.104, z + 0.3), 0.016, 0.019, 8);
  for (const x of [1.2, 2.1]) spike(b, at, x, z + 0.09, 0.04);
  // The bench: two planks on trestles, a back against the boards, a shelf of odds and ends below.
  const [B0, B1, T] = [5.0, 8.2, 0.86];
  b.shade = 0.8;
  slab(b, "oak", at, [B0, B1], [0.095, 0.225], [T - 0.055, T], 0.008); b.shade = 0.92; slab(b, "oak", at, [B0 + 0.03, B1 - 0.02], [0.229, 0.37], [T - 0.055, T - 0.002], 0.01);
  b.shade = 0.75; slab(b, "board", at, [B0, B1], [0.35, 0.372], [T - 0.18, T - 0.057], 0.005); slab(b, "board", at, [B0 + 0.1, B1 - 0.1], [0.1, 0.33], [0.24, 0.265], 0.004);
  for (const x of [B0 + 0.12, 6.6, B1 - 0.12]) { b.shade = 0.8; slab(b, "board", at, [x - 0.045, x + 0.045], [0.27, 0.349], [0, T - 0.057], 0.008); slab(b, "board", at, [x - 0.045, x + 0.045], [0.1, 0.17], [0, T - 0.057], 0.008); }
  // An iron vice at the right end.
  const v = 7.72; b.shade = 0.9;
  slab(b, "cast", at, [v - 0.05, v + 0.05], [0.2, 0.32], [T, T + 0.05], 0.01); slab(b, "cast", at, [v - 0.032, v + 0.032], [0.225, 0.285], [T + 0.04, T + 0.13], 0.012);
  slab(b, "worn", at, [v - 0.065, v + 0.065], [0.255, 0.287], [T + 0.125, T + 0.16], 0.006); slab(b, "worn", at, [v - 0.065, v + 0.065], [0.293, 0.325], [T + 0.125, T + 0.16], 0.006); slab(b, "cast", at, [v - 0.028, v + 0.028], [0.295, 0.345], [T + 0.02, T + 0.13], 0.012);
  b.rod("worn", at(v, 0.34, T + 0.075), at(v, 0.42, T + 0.075), 0.014, 0.014, 9).rod("bright", at(v - 0.075, 0.41, T + 0.1), at(v + 0.075, 0.41, T + 0.05), 0.0055, 0.0055, 6).ball("bright", at(v - 0.075, 0.41, T + 0.1), 0.01, 5).ball("bright", at(v + 0.075, 0.41, T + 0.05), 0.01, 5);
  // The clamp: two long jaws hold a small saw while its teeth are filed.
  const c = 6.3; b.shade = 0.95;
  for (const [y, h] of [[0.2, 0], [0.245, 0.01]]) slab(b, "ash", at, [c - 0.26, c + 0.26], [y - 0.012, y + 0.012], [T, T + 0.19 + h], 0.006);
  disc(b, at(c, 0.223, T + 0.17), X, Z, 0.21, 28, "bright", 0.8);
  b.rod("iron", at(c - 0.2, 0.18, T + 0.1), at(c - 0.2, 0.275, T + 0.1), 0.007, 0.007, 6).studs("worn", [at(c - 0.2, 0.262, T + 0.1), at(c + 0.2, 0.262, T + 0.1)], out, 0.016);
  // Files in a rack by the window, handles up, and more on the bench.
  b.shade = 0.8; slab(b, "board", at, [4.72, 5.6], [0, 0.03], [1.42, 1.56], 0.004); slab(b, "board", at, [4.72, 5.6], [0.03, 0.09], [1.46, 1.48], 0.004);
  for (let i = 0; i < 9; i++) if (i !== 5) { const x = 4.79 + i * 0.092, long = 0.16 + 0.14 * chance(i, 2); b.shade = 0.9; stick(b, "worn", at(x, 0.062, 1.47 - long), at(x, 0.062, 1.5), 0.012 + 0.012 * chance(i, 4), 0.005, out); b.shade = 0.7 + 0.5 * chance(i, 5); b.turned("ash", at(x, 0.062, 1.485), at(x, 0.062, 1.6), [[0, 0.01], [0.25, 0.014], [0.7, 0.017], [1, 0.008]], 7, 3); }
  for (const [x, y, w, long] of [[6.78, 0.25, 0.15, 0.3], [6.95, 0.29, -0.3, 0.26], [5.3, 0.27, 0.1, 0.34]]) { const p = (k) => at(x + k * cos(w), y + k * sin(w), T + 0.012); stick(b, "worn", p(0), p(long), 0.022, 0.006, Z); b.turned("ash", p(-0.11), p(0), [[0, 0.008], [0.35, 0.016], [0.8, 0.013], [1, 0.009]], 7, 2); }
  // Swages, a hammer, a tooth gauge of tin, an oil can.
  for (const [x, y, w] of [[7.1, 0.2, 0.4], [7.2, 0.26, 1.2], [7.02, 0.14, 2.2]]) { const d = [cos(w) * 0.06, sin(w) * 0.06]; b.rod("bright", at(x - d[0], y - d[1], T + 0.017), at(x + d[0], y + d[1], T + 0.017), 0.016, 0.012, 8); }
  b.rod("ash", at(5.55, 0.17, T + 0.022), at(5.86, 0.2, T + 0.018), 0.013, 0.011, 7); stick(b, "worn", at(5.875, 0.145, T + 0.02), at(5.86, 0.255, T + 0.02), 0.035, 0.035, Z);
  b.shade = 0.7; b.cut("tin", "z", [T + 0.001, T + 0.003], [[5.1, IN - 0.14], [5.22, IN - 0.14], [5.22, IN - 0.2], [5.15, IN - 0.2], [5.15, IN - 0.24], [5.1, IN - 0.24]]);
  oilCan(b, at(7.98, 0.17, T), 1, -2.4);
  // Under the bench: a box of teeth and scraps, a keg, a folded sack.
  b.shade = 0.7; for (const [y0, y1] of [[0.12, 0.135], [0.3, 0.315]]) slab(b, "fir", at, [5.3, 5.8], [y0, y1], [0.265, 0.42], 0.003); for (const x of [5.3, 5.785]) slab(b, "fir", at, [x, x + 0.015], [0.135, 0.3], [0.265, 0.42], 0.003);
  for (let i = 0; i < 12; i++) b.lump("rust", at(5.36 + 0.38 * chance(i, 1), 0.16 + 0.12 * chance(i, 2), 0.33 + 0.05 * chance(i, 3)), 0.03, () => chance(i, 9.1 * (i + 2)));
  wad(b, "duck", at(7.2, 0.22, 0.27), 0.16, 4, 0.7);
  barrel(b, at(5.95, 0.215, 0.265), at(5.95, 0.215, 0.56), 0.1, { seed: 5 });
  // Slates of wood for the sill of the window, a cup and a candle end.
  b.shade = 0.9; slab(b, "board", at, [5.72, 7.56], [0, 0.135], [1.39, 1.408], 0.004);
  b.shade = 0.8; b.turned("tin", at(7.3, 0.08, 1.408), at(7.3, 0.08, 1.49), [[0, 0.034], [1, 0.038]], 10, 2).ring("tin", at(7.255, 0.08, 1.45), [0, 1, 0], 0.02, 0.003, 7, 4); b.rod("cream", at(6.0, 0.08, 1.413), at(6.0, 0.08, 1.46), 0.012, 0.011, 8); b.turned("tin", at(6.0, 0.08, 1.408), at(6.0, 0.08, 1.418), [[0, 0.045], [1, 0.05]], 10, 1);
  lantern(b, at, 8.45, 2.05);
  // Filings lie under the vice, shavings under the bench.
  heap(b, ...at(7.7, 0.25, 0).slice(0, 2), 0.3, 0.1, 0.02, { few: 2, tone: 0.5 });
  // The grindstone runs in its trough along the west gable. Its crank is worn bright.
  const w = wall.west, m = 3.55, H = 0.66;
  b.shade = 0.75;
  for (const y of [0.05, 0.31]) { slab(b, "oak", w, [m - 0.52, m + 0.52], [y - 0.02, y + 0.02], [0.32, 0.56], 0.008); for (const q of both) stick(b, "oak", w(m + q * 0.52, y, 0), w(m + q * 0.38, y, H + (0.02)), 0.075, 0.045, [1, 0, 0]); slab(b, "oak", w, [m - 0.4, m + 0.4], [y - 0.022, y + 0.022], [H - 0.03, H + 0.035], 0.006); }
  for (const q of both) slab(b, "oak", w, [m + q * 0.5 - 0.018, m + q * 0.5 + 0.018], [0.07, 0.29], [0.32, 0.56], 0.006);
  slab(b, "oak", w, [m - 0.5, m + 0.5], [0.07, 0.29], [0.32, 0.35], 0); b.shade = 0.22; { const y = [0.07, 0.29], z1 = 0.47; b.face("wet", w(m - 0.48, y[0], z1), w(m + 0.48, y[0], z1), w(m + 0.48, y[1], z1), w(m - 0.48, y[1], z1)); }
  // Stones wear out of round where one leans on them.
  const cs = 26, rim = Array.from({ length: cs }, (_, i) => { const a = (i * 2 * PI) / cs, r = 0.292 + 0.006 * sin(a * 2 + 1) + 0.003 * sin(a * 5); return [m + r * cos(a), H + 0.04 + r * sin(a)]; });
  b.shade = 1.15; b.cut("stone", "s", [0.12 + 0.135, 0.12 + 0.225], rim, { bevel: 0.012 });
  b.shade = 0.9; b.rod("worn", w(m, 0.02, H + 0.04), w(m, 0.35, H + 0.04), 0.016, 0.016, 9); for (const y of [0.13, 0.23]) b.rod("iron", w(m, y - 0.006, H + 0.04), w(m, y + 0.006, H + 0.04), 0.07, 0.07, 10);
  stick(b, "iron", w(m, 0.345, H + 0.04), w(m + 0.14, 0.345, H - 0.12), 0.035, 0.012, [1, 0, 0]); b.turned("ash", w(m + 0.135, 0.35, H - 0.115), w(m + 0.135, 0.46, H - 0.115), [[0, 0.014], [0.5, 0.018], [1, 0.013]], 8, 1);
  // A can with a hole in it drips on the stone.
  b.pipe("iron", [w(m - 0.3, 0.02, 1.32), w(m - 0.3, 0.18, 1.34), w(m - 0.02, 0.18, 1.34)], 0.007, { bend: 0.03, n: 5 }); b.shade = 0.6; b.turned("tin", w(m, 0.18, 1.2), w(m, 0.18, 1.34), [[0, 0.004], [0.08, 0.05], [1, 0.05]], 10);
  // A bucket under it, and lumber that somebody means to use.
  bucket(b, w(4.5, 0.19, 0), { water: 0.5, seed: 9 });
  for (const [x, wide, high, y] of [[5.35, 0.24, 3.1, 0.3], [5.6, 0.2, 2.7, 0.26], [5.86, 0.29, 3.3, 0.31], [5.52, 0.15, 2.2, 0.35]]) { b.shade = 0.6 + 0.4 * chance(x, high); stick(b, x > 5.7 ? "grey" : "fir", w(x, y, 0.012), w(x + 0.05, 0.03 + (y - 0.26) * 0.5, high), wide, 0.026, [1, 0, 0], "split"); }
  return b;
}

// Opposite the log deck: what moves logs. Then the bench where the crew eats.
function loggers() {
  const b = shop(), at = wall.south, out = [0, 1, 0];
  b.open = 6;
  // Pike poles lie on brackets as long as the bay.
  for (const x of [13.75, 15.4, 17.1]) { b.shade = 0.8; slab(b, "ash", at, [x - 0.03, x + 0.03], [0.09, 0.31], [2.02, 2.07], 0.006); stick(b, "ash", at(x, 0.095, 1.86), at(x, 0.27, 2.02), 0.05, 0.035, [0, 0, 1]); slab(b, "ash", at, [x - 0.03, x + 0.03], [0.285, 0.31], [2.07, 2.13], 0.005); }
  for (const [y, z, x0, x1, t] of [[0.125, 2.092, 13.55, 17.6, 0.9], [0.18, 2.092, 13.62, 17.2, 0.7], [0.235, 2.092, 13.5, 17.45, 1.05], [0.155, 2.133, 13.75, 17.5, 0.8]]) pike(b, at(x0, y, z), at(x1, y, z), t);
  // Peavies and cant hooks stand in a rack, one pulled out and leaned beside it.
  b.shade = 0.85; slab(b, "oak", at, [14.0, 15.9], [0.09, 0.125], [1.1, 1.2], 0.006); slab(b, "oak", at, [14.0, 15.9], [0.24, 0.265], [1.12, 1.18], 0.006); slab(b, "oak", at, [14.0, 15.9], [0.1, 0.35], [0.03, 0.06], 0.006);
  for (let i = 0; i <= 8; i++) slab(b, "oak", at, [14.01 + i * 0.2325, 14.04 + i * 0.2325], [0.125, 0.24], [1.125, 1.175], 0);
  for (const [i, spiked, long] of [[0, 1, 1.5], [1, 1, 1.42], [3, 0, 1.3], [4, 1, 1.55], [5, 0, 1.28], [7, 1, 1.46]]) { const x = 14.14 + i * 0.2325; peavey(b, at(x, 0.225, 0.062), at(x + 0.03 * (chance(i, 3) - 0.5), 0.17, 0.062 + long), [i % 2 ? 1 : -1, 0.25, 0], !!spiked); }
  peavey(b, at(16.28, 0.32, 0.012), at(16.14, 0.12, 1.45), [1, 0.3, 0]);
  // Rope, chain and dogs.
  pin(b, at, 16.75, 1.62, 0.2, 0.09); coil(b, "rope", at, 16.75, 1.655, 0.24, 5, 0.012, 0.12);
  pin(b, at, 13.68, 1.62, 0.17, 0.09);
  { const n = 16; for (const [dy, k] of [[0.14, 0.62]]) chain(b, Array.from({ length: n + 1 }, (_, i) => { const u = i / n - 0.5; return at(13.68 + 0.1 * sin(u * PI) * (1 - 0.4 * abs(u)), dy + 0.01 * sin(i), 1.65 - k * (1 - (2 * u) ** 2) ** 0.8); }), 0.031); }
  for (const [x, z] of [[17.15, 0.02], [17.25, 0.05]]) { b.shade = 0.8; b.pipe("rust", [at(x - 0.02, 0.28, z), at(x, 0.3, z), at(x + 0.03, 0.12, z), at(x + 0.07, 0.12, z)], 0.011, { bend: 0.01, n: 5 }); }
  for (const [x, y, w] of [[13.55, 0.27, 0.3], [13.66, 0.2, 1.4], [13.6, 0.31, 2.5], [13.82, 0.29, 0.1]]) wedge(b, at(x, y, 0.009), 0.2, w, chance(x) < 0.5 ? "ash" : "rust");
  // The bench under the window, its seat worn, and the dinner pails on it.
  b.shade = 0.9; slab(b, "oak", at, [18.95, 20.95], [0.1, 0.36], [0.4, 0.44], 0.012); b.shade = 0.75;
  for (const x of [19.12, 20.78]) { slab(b, "board", at, [x - 0.02, x + 0.02], [0.13, 0.33], [0, 0.4], 0.006); } slab(b, "board", at, [19.14, 20.76], [0.22, 0.24], [0.28, 0.38], 0.004);
  pail(b, at(19.2, 0.2, 0.44), 0.078, 0.14, 0.4); pail(b, at(19.42, 0.25, 0.44), 0.066, 0.12, 1.2); pail(b, at(20.75, 0.21, 0.44), 0.08, 0.13, 2); b.shade = 0.7; b.turned("tin", at(19.58, 0.18, 0.44), at(19.58, 0.18, 0.515), [[0, 0.033], [1, 0.037]], 10, 2);
  wad(b, "claret", at(20.45, 0.22, 0.44), 0.09, 2, 0.5);
  // Coats and hats on nails to both sides of it.
  coat(b, at, 18.2, 1.66, "olive", 0.5, 0.86, 1); hat(b, at, 18.62, 1.72, "soot", 1.3); coat(b, at, 21.15, 1.64, "frame", 1.5, 0.78, 3); hat(b, at, 21.55, 1.7, "leather", 0.5, 0.095);
  coat(b, at, 21.75, 1.58, "cream", 0.3, 0.9, 5);
  // Boots under the bench? No: somebody still needs them. A broom and a shovel by the post instead.
  broom(b, at, 12.92); shovel(b, at, 12.55);
  // By the deck, inside its frame: water against fire, wedges and a sledge.
  barrel(b, [9.38, 5.86, 0.012], [9.38, 5.86, 0.9], 0.3, { open: 0.9, tone: 0.7, seed: 3, paint: "grey" });
  bucket(b, [9.36, 5.3, 0.01], { paint: "claret", seed: 2, turn: 0.6 }); bucket(b, [9.42, 4.94, 0.01], { paint: "claret", water: 0.7, seed: 4, turn: 2.1 });
  for (const [s, l, w] of [[9.3, 3.9, 0.4], [9.45, 3.75, 1.7], [9.32, 3.6, 2.6], [9.5, 3.98, 1.1], [9.4, 3.82, 0.1]]) wedge(b, [s, l, 0.009 + (s === 9.4 ? 0.045 : 0)], 0.24, w);
  b.shade = 0.9; b.rod("ash", [9.25, 3.1, 0.03], [9.45, 2.3, 0.07], 0.016, 0.018, 8); b.rod("worn", [9.36, 2.27, 0.06], [9.53, 2.31, 0.06], 0.045, 0.045, 8);
  // An old ladder on the west gable.
  const w = wall.west; b.shade = 0.85;
  for (const x of [-2.75, -2.33]) stick(b, "ash", w(x, 0.33, 0.01), w(x + 0.03, 0.06, 3.35), 0.075, 0.035, [1, 0, 0]);
  for (let i = 0; i < 10; i++) { const k = (i + 0.7) / 10.4, y = 0.33 - 0.27 * k, z = 3.35 * k; b.shade = 0.75 + 0.3 * chance(i, 3); b.rod("ash", w(-2.79 + 0.03 * k, y, z), w(-2.29 + 0.03 * k, y, z), 0.015, 0.015, 7); }
  return b;
}

// Along the south wall by the engines: belting, oil, the clock.
function engineers() {
  const b = shop(), at = wall.south, out = [0, 1, 0], Z = [0, 0, 1];
  b.open = 6;
  // Belts, new ones in rolls and mended ones over pins.
  for (const [x, z, r] of [[36.15, 1.98, 0.2], [39.05, 2.12, 0.15]]) { pin(b, at, x, z + 0.02, 0.28, 0.0); roll(b, at, x, z - r * 0.32, r, 0.1, 0.24); }
  for (const x of [38.88, 39.35]) pin(b, at, x, 1.78, 0.26, 0.09); loop(b, at, 38.86, 39.37, 1.81, 0.85, 0.11, 0.12); loop(b, at, 38.93, 39.3, 1.82, 0.62, 0.14, 0.09);
  // The table where they are laced: a slab of wood to punch on, awl, punch, mallet, lace.
  const T = 0.84; b.shade = 0.85; slab(b, "oak", at, [36.7, 38.55], [0.095, 0.355], [T - 0.05, T], 0.01); b.shade = 0.7; slab(b, "board", at, [36.75, 38.5], [0.325, 0.347], [T - 0.16, T - 0.051], 0.005);
  for (const x of [36.85, 38.4]) { slab(b, "board", at, [x - 0.04, x + 0.04], [0.25, 0.32], [0, T - 0.051], 0.008); stick(b, "board", at(x, 0.12, T - 0.4), at(x, 0.27, 0.16), 0.06, 0.03, [1, 0, 0]); }
  b.shade = 1.05; slab(b, "ash", at, [37.3, 37.62], [0.13, 0.32], [T, T + 0.05], 0.012);
  b.shade = 0.9; b.along = "s"; const lay = [[36.8, T + 0.004], [37.25, T + 0.006], [37.34, T + 0.056], [37.58, T + 0.057], [37.68, T + 0.01], [37.95, T + 0.005]]; for (let i = 1; i < lay.length; i++) b.face("belt", at(lay[i - 1][0], 0.165, lay[i - 1][1]), at(lay[i][0], 0.165, lay[i][1]), at(lay[i][0], 0.285, lay[i][1]), at(lay[i - 1][0], 0.285, lay[i - 1][1])); b.along = null;
  b.shade = 0.6; for (let i = 0; i < 5; i++) for (const x of [37.42, 37.46]) b.studs("soot", [at(x, 0.18 + i * 0.022, T + 0.058)], Z, 0.004, 0.2);
  b.shade = 1; b.rod("ash", at(38.0, 0.18, T + 0.035), at(38.26, 0.24, T + 0.02), 0.012, 0.014, 7); b.rod("ash", at(38.02, 0.13, T + 0.042), at(37.985, 0.24, T + 0.042), 0.04, 0.042, 10);
  b.turned("walnut", at(37.75, 0.32, T + 0.014), at(37.84, 0.32, T + 0.014), [[0, 0.01], [0.5, 0.015], [1, 0.007]], 7, 1).rod("bright", at(37.84, 0.32, T + 0.014), at(37.92, 0.32, T + 0.012), 0.003, 0.001, 5); b.rod("worn", at(37.7, 0.12, T + 0.01), at(37.84, 0.14, T + 0.01), 0.009, 0.007, 7);
  for (let i = 0; i < 4; i++) b.ring("leather", at(38.4 + 0.012 * i, 0.22, T + 0.008 + 0.009 * i), [0.1 * i, 0, 1], 0.06 - 0.004 * i, 0.005, 14, 4);
  // A side of leather rolled up on the floor.
  b.shade = 0.9; roll(b, (x, y, z) => at(37.35 + y, 0.215 + (x - 1), z), 1, 0.135, 0.12, 0, 0.6);
  // The oil: a keg on its cradle with a tap over a pan, cans and waste on the shelf above.
  const k = 42.55; b.shade = 0.8;
  for (const x of [k + 0.12, k + 0.52]) { slab(b, "board", at, [x - 0.035, x + 0.035], [0.02 + 0.09, 0.35], [0, 0.34], 0.006); for (const y of [0.13, 0.33]) stick(b, "board", at(x, y, 0.34), at(x, y + (y < 0.2 ? -0.02 : 0.02), 0.4), 0.05, 0.03, [1, 0, 0]); }
  barrel(b, at(k, 0.225, 0.485), at(k + 0.66, 0.225, 0.485), 0.155, { tone: 0.55, seed: 8 });
  b.rod("brass", at(k + 0.63, 0.225, 0.4), at(k + 0.74, 0.225, 0.4), 0.012, 0.011, 8).rod("brass", at(k + 0.725, 0.225, 0.41), at(k + 0.725, 0.225, 0.355), 0.011, 0.009, 8).rod("brass", at(k + 0.7, 0.225, 0.4), at(k + 0.7, 0.225, 0.44), 0.006, 0.006, 6); stick(b, "brass", at(k + 0.665, 0.225, 0.445), at(k + 0.735, 0.225, 0.445), 0.014, 0.008, Z);
  b.shade = 0.6; b.turned("tin", at(k + 0.74, 0.225, 0.01), at(k + 0.74, 0.225, 0.07), [[0, 0.1], [1, 0.12]], 14, 2); b.shade = 0.8; b.face("oiled", ...Array.from({ length: 14 }, (_, i) => at(k + 0.74 + 0.113 * cos((i * PI) / 7), 0.225 + 0.113 * sin((i * PI) / 7), 0.045)));
  shelf(b, at, 42.3, 43.75, 1.32, 0.27, 0);
  for (const [x, q, w] of [[42.45, 1, 0.5], [42.62, 0.8, 1.2], [42.82, 1.25, 0.2]]) oilCan(b, at(x, 0.15, 1.32), q, w, chance(x) < 0.4 ? "brass" : "tin");
  b.shade = 0.6; tin(b, at(43.05, 0.14, 1.32), 0.07, 0.19); tin(b, at(43.22, 0.13, 1.32), 0.05, 0.15, "copper");
  b.shade = 0.75; b.turned("tin", at(43.38, 0.16, 1.32), at(43.38, 0.16, 1.47), [[0, 0.008], [0.35, 0.012], [0.45, 0.016], [1, 0.075]], 12); // a funnel on its spout
  wad(b, "duck", at(43.58, 0.15, 1.32), 0.085, 7, 0.8); wad(b, "rope", at(43.66, 0.19, 1.32), 0.05, 3, 0.9);
  for (const [x, long] of [[42.35, 0.5], [42.24, 0.4], [42.15, 0.32]]) spanner(b, at, x - 0.15, 1.68, long, 0.1);
  coat(b, at, 43.92, 1.66, "frame", 1.15, 0.8, 7);
  // Two large barrels lie behind the finishing engine, on skids.
  b.shade = 0.75; for (const l of [-5.68, -6.04]) b.block("board", [47.0, 47.92], [l - 0.05, l + 0.05], [0, 0.12], 0.01); barrel(b, [47.03, -5.86, 0.36], [47.86, -5.86, 0.36], 0.27, { tone: 0.6, seed: 6 });
  b.rod("brass", [47.83, -5.86, 0.2], [47.93, -5.86, 0.2], 0.014, 0.012, 8).rod("brass", [47.915, -5.86, 0.21], [47.915, -5.86, 0.15], 0.012, 0.01, 8); b.shade = 0.9; b.rod("ash", [47.45, -5.86, 0.615], [47.45, -5.86, 0.66], 0.025, 0.021, 8);
  // The clock. It says what it said when it stopped.
  const x = 40.75, z = 2.0, y = 0.02, ring = (r, n = 8, t = PI / 8) => Array.from({ length: n }, (_, i) => [x + r * cos((i * 2 * PI) / n + t), z + r * sin((i * 2 * PI) / n + t)]);
  b.shade = 1.15; b.cut("walnut", "l", [-IN + 0.002, -IN + 0.1], ring(0.215), { bevel: 0.022 }); b.cut("walnut", "l", [-IN + 0.002, -IN + 0.085], [[x - 0.1, z - 0.16], [x + 0.1, z - 0.16], [x + 0.1, z - 0.34], [x + 0.05, z - 0.4], [x - 0.05, z - 0.4], [x - 0.1, z - 0.34]], { bevel: 0.012 });
  b.shade = 0.95; b.face("cream", ...ring(0.15, 24, 0).map(([a, c]) => at(a, 0.102, c))); b.shade = 0.9; b.ring("brass", at(x, 0.102, z), out, 0.153, 0.008, 28, 5);
  const mark = (a, r0, r1, w, h = 0.1035) => { const p = (r, q) => at(x - r * sin(a) - q * cos(a), h, z + r * cos(a) - q * sin(a)); b.face("soot", p(r0, -w), p(r0, w), p(r1, w * 0.7), p(r1, -w * 0.7)); };
  b.shade = 0.6; for (let i = 0; i < 12; i++) mark((i * PI) / 6, 0.112, 0.138, i % 3 ? 0.0028 : 0.005); mark((PI / 6) * 7.65, -0.02, 0.078, 0.005, 0.105); mark((PI / 30) * 39, -0.025, 0.12, 0.0035, 0.1065);
  b.shade = 0.3; b.face("soot", ...Array.from({ length: 14 }, (_, i) => at(x + 0.055 * cos((i * PI) / 7), 0.0865, z - 0.29 + 0.055 * sin((i * PI) / 7)))); b.shade = 0.9; b.rod("brass", at(x + 0.012, 0.087, z - 0.3), at(x + 0.012, 0.092, z - 0.3), 0.032, 0.032, 12); b.ring("brass", at(x, 0.087, z - 0.29), out, 0.057, 0.005, 16, 4);
  // By the post near the wheel: buckets against fire, and what sweeps up.
  shelf(b, at, 31.28, 32.2, 0.96, 0.32); for (const [q, i] of [[31.44, 1], [31.76, 2], [32.06, 3]]) bucket(b, at(q, 0.165, 0.96), { r: 0.13, high: 0.24, paint: "claret", water: i === 2 ? 0 : 0.8, seed: i, turn: i * 1.3 });
  broom(b, at, 35.02); shovel(b, at, 34.72); lantern(b, at, 35.15, 2.15);
  return b;
}

// Where the lumber leaves: stencils and crayon for the marks, a barrow, spare iron.
function shippers() {
  const b = shop(), at = wall.north, so = wall.south, out = [0, -1, 0], Z = [0, 0, 1];
  b.open = 6;
  shelf(b, at, 54.75, 56.1, 1.3, 0.25);
  // Figures cut in tin. Paint has built up about them.
  const arc = (x, z, r, q, from, to, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const w = from + ((to - from) * i) / n; return [x + r * cos(w), z + q * sin(w)]; });
  const cuts = {
    1: [[[0, -0.045], [0, -0.005]], [[0, 0.005], [0, 0.05]], [[-0.02, 0.028], [-0.009, 0.042]], [[-0.017, -0.05], [0.017, -0.05]]], 2: [[...arc(0, 0.026, 0.02, 0.022, 2.9, -0.5), [-0.018, -0.036]], [[-0.022, -0.049], [0.024, -0.049]]],
    0: [arc(0, 0, 0.021, 0.048, 1.75, 4.55, 8), arc(0, 0, 0.021, 0.048, 1.4, -1.4, 8)], 8: [arc(0, 0.026, 0.017, 0.022, 1.85, 4.45), arc(0, 0.026, 0.017, 0.022, 1.3, -1.3), arc(0, -0.025, 0.02, 0.025, 1.8, 4.5), arc(0, -0.025, 0.02, 0.025, 1.35, -1.35)],
  };
  for (const [x, z, text, turn] of [[54.62, 1.86, "12", 0.06], [55.05, 1.9, "10", -0.05], [55.4, 1.84, "8", 0.1], [55.75, 1.88, "2", -0.03], [56.12, 1.86, "18", 0.04]]) {
    const w = 0.08 + text.length * 0.08, p = (a, c, y) => at(x + a * cos(turn) - c * sin(turn), y, z + a * sin(turn) + c * cos(turn)), quad = (paint, a, c, wide, high, y) => b.face(paint, p(a - wide / 2, c - high / 2, y), p(a + wide / 2, c - high / 2, y), p(a + wide / 2, c + high / 2, y), p(a - wide / 2, c + high / 2, y));
    b.shade = 0.65; quad("tin", 0, 0, w, 0.19, 0.03); b.shade = 0.3; b.face("red", ...arc(0.004, -0.004, w * 0.42, 0.072, 0, 5.7, 11).map(([a, c], i) => p(a * (0.9 + 0.2 * chance(i, x)), c * (0.9 + 0.2 * chance(x, i)), 0.0312)));
    b.shade = 0.5; [...text].forEach((c, i) => { const o = (i - (text.length - 1) / 2) * 0.066; for (const line of cuts[c]) for (let k = 1; k < line.length; k++) {
      let [q, r] = [line[k - 1], line[k]]; const more = 0.0022 / hypot(r[0] - q[0], r[1] - q[1]); [q, r] = [[0, 1].map((i) => q[i] - (r[i] - q[i]) * more), [0, 1].map((i) => r[i] + (r[i] - q[i]) * more)]; const g = hypot(r[0] - q[0], r[1] - q[1]) / 0.0065, [u, v] = [(q[1] - r[1]) / g, (r[0] - q[0]) / g];
      b.face("soot", p(o + q[0] + u, q[1] + v, 0.0326), p(o + r[0] + u, r[1] + v, 0.0326), p(o + r[0] - u, r[1] - v, 0.0326), p(o + q[0] - u, q[1] - v, 0.0326));
    } });
    spike(b, at, x, z + 0.085, 0.03, 0.02);
  }
  // A pot of paint with its brush, crayons in a box and loose, a rule and a lamp.
  b.shade = 0.6; b.turned("tin", at(54.95, 0.13, 1.3), at(54.95, 0.13, 1.42), [[0, 0.055], [0.93, 0.055], [0.95, 0.059], [1, 0.058]], 12, 2); b.shade = 0.8; b.face("red", ...Array.from({ length: 12 }, (_, i) => at(54.95 + 0.053 * cos((i * PI) / 6), 0.13 + 0.053 * sin((i * PI) / 6), 1.385)));
  b.rod("ash", at(54.96, 0.12, 1.36), at(55.02, 0.05, 1.55), 0.009, 0.007, 7);
  b.shade = 0.8; for (const [y0, y1] of [[0.08, 0.09], [0.19, 0.2]]) slab(b, "fir", at, [55.2, 55.42], [y0, y1], [1.3, 1.36], 0); for (const x of [55.2, 55.41]) slab(b, "fir", at, [x, x + 0.01], [0.09, 0.19], [1.3, 1.36], 0);
  for (let i = 0; i < 6; i++) { const y = 0.105 + 0.015 * i; b.shade = 0.8 + 0.4 * chance(i, 2); b.rod(i === 3 ? "soot" : "red", at(55.225 + 0.02 * chance(i), y, 1.345 + 0.008 * chance(i, 4)), at(55.35 + 0.05 * chance(i, 1), y, 1.35), 0.0075, 0.0075, 6); }
  b.rod("red", at(55.52, 0.16, 1.308), at(55.6, 0.2, 1.308), 0.0075, 0.006, 6); b.shade = 1.2; stick(b, "oak", at(55.55, 0.09, 1.304), at(56.0, 0.12, 1.304), 0.03, 0.006, Z);
  lantern(b, at, 56.75, 2.05); hat(b, at, 57.1, 1.75, "rope", 0.6, 0.12);
  // A spare roll on two chocks, and two cog wheels against the wall.
  for (const x of [44.78, 45.42]) wedge(b, at(x, 0.25, 0.008), 0.16, PI / 2);
  b.shade = 0.8; b.turned("worn", at(44.6, 0.215, 0.115), at(45.6, 0.215, 0.115), [[0, 0.03], [0.0, 0.094], [0.01, 0.1], [0.99, 0.1], [1, 0.094], [1, 0.03]], 18); b.rod("rust", at(44.52, 0.215, 0.115), at(45.7, 0.215, 0.115), 0.022, 0.022, 9);
  for (const [x, r, n, paint] of [[45.9, 0.21, 26, "rust"], [44.72, 0.13, 18, "cast"]]) {
    const y = x > 45 ? 0.12 : 0.13, z = x > 45 ? r + 0.016 : 1.02, ring = []; for (let i = 0; i < n; i++) for (const [k, q] of [[0.02, 0.9], [0.28, 1], [0.55, 1], [0.8, 0.9]]) { const w = ((i + k) * 2 * PI) / n; ring.push([x + r * q * cos(w), z + r * q * sin(w)]); }
    const hole = (r0, r1, w0, w1) => [...[0, 1, 2, 3].map((i) => [r1, w0 + ((w1 - w0) * i) / 3]), ...[2, 1, 0].map((i) => [r0, w0 + ((w1 - w0) * i) / 2])].map(([q, w]) => [x + q * cos(w), z + q * sin(w)]);
    b.shade = 0.85; b.cut(paint, "l", [IN - y, IN - y - 0.045], ring, { bevel: 0.003, holes: x > 45 ? Array.from({ length: 4 }, (_, i) => hole(r * 0.36, r * 0.74, (i * PI) / 2 + 0.2, ((i + 1) * PI) / 2 - 0.2)) : [] });
    b.rod(paint, at(x, y + 0.03, z), at(x, y + 0.075, z), r * 0.28, r * 0.25, 14); b.shade = 0.5; b.rod("soot", at(x, y + 0.0751, z), at(x, y + 0.0765, z), r * 0.12, r * 0.12, 10);
    if (x < 45) pin(b, at, x, z + 0.0, 0.24, 0.0);
  }
  // Across the hall: the barrow stands on its nose against the wall.
  const m = 56.1, T = (x, y, z) => so(m + x, 0.02 + y, z); b.shade = 0.85;
  for (const q of both) { stick(b, "ash", T(q * 0.13, 0.17, 0.22), T(q * 0.29, 0.19, 1.62), 0.05, 0.035, [1, 0, 0]); b.rod("walnut", T(q * 0.288, 0.19, 1.55), T(q * 0.305, 0.192, 1.7), 0.018, 0.016, 8); stick(b, "ash", T(q * 0.235, 0.18, 1.1), T(q * 0.25, 0.345, 1.02), 0.045, 0.035, [0, 0, 1]); }
  b.shade = 0.7; for (const [x, w] of [[-0.17, 0.165], [0.0, 0.165], [0.17, 0.165]]) stick(b, "board", T(x * 0.8, 0.14, 0.5), T(x * 1.05, 0.155, 1.12), w, 0.02, out);
  for (const [z, w] of [[0.6, 0.4], [1.02, 0.5]]) stick(b, "ash", T(-w / 2, 0.165, z), T(w / 2, 0.165, z), 0.05, 0.03, out);
  b.shade = 0.8; stick(b, "board", T(-0.2, 0.1, 0.49), T(0.2, 0.1, 0.49), 0.2, 0.02, Z);
  b.ring("iron", T(0, 0.17, 0.21), [1, 0, 0], 0.18, 0.012, 20, 5); b.cut("oak", "s", [m - 0.022, m + 0.022], Array.from({ length: 20 }, (_, i) => [-IN + 0.19 + 0.172 * cos((i * PI) / 10), 0.21 + 0.172 * sin((i * PI) / 10)]), { bevel: 0.004 }); b.rod("iron", T(-0.17, 0.17, 0.21), T(0.17, 0.17, 0.21), 0.012, 0.012, 7);
  // Rope for the slings, a sack, a keg of nails by the east door.
  pin(b, so, 57.05, 1.72, 0.2, 0.0); coil(b, "rope", so, 57.05, 1.755, 0.26, 6, 0.014, 0.05);
  const e = wall.east; barrel(b, e(3.02, 0.19, 0.01), e(3.02, 0.19, 0.42), 0.155, { open: 0.62, seed: 11, paint: "ash", tone: 0.7 });
  b.shade = 0.7; for (let i = 0; i < 26; i++) { const a = chance(i, 1) * 6.28, q = 0.12 * chance(i, 2), [s, l] = e(3.02, 0.19, 0); const w = chance(i, 3) * 3; stick(b, "worn", [s + q * cos(a) - 0.04 * cos(w), l + q * sin(a) - 0.04 * sin(w), 0.272], [s + q * cos(a) + 0.04 * cos(w), l + q * sin(a) + 0.04 * sin(w), 0.278 + 0.02 * chance(i, 5)], 0.005, 0.005, Z); }
  broom(b, e, 2.62);
  return b;
}
export const props = [[drifts, "drifts"], [filer, "propsFiler"], [loggers, "propsLogs"], [engineers, "propsOil"], [shippers, "propsYard"]];
