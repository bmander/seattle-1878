import { cross, mixed as sum, sub as less, unit } from "./workshop.js";
// What lies about where people work: barrels, buckets, coats, brooms, coils of rope, chains,
// cans. at() of a wall makes a place from x along it, y out from its face, and z up.
export { cross, less, sum, unit };
const { PI, cos, sin, abs, min, max, floor, hypot } = Math;
export const both = [-1, 1];
export const chance = (a, b = 0) => { const x = sin(a * 127.1 + b * 311.7) * 43758.5453; return x - floor(x); };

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
// Coils that hang from a pin, no two turns alike. A turn has n points,
// and what is coiled has so many sides.
export function coil(b, paint, at, x, z, r, turns, thick, y = 0.06, n = 13, sides = 4) {
  for (let i = 0; i < turns; i++) {
    const q = r * (0.94 + 0.14 * chance(i, x)), c = 0.05 * (chance(i, x + 3) - 0.5), spots = Array.from({ length: n + 1 }, (_, j) => { const w = (j * 2 * PI) / n; return at(x + c + q * 0.78 * sin(w) * (1 + 0.12 * cos(w)), y + i * thick * 1.5 + 0.01 * sin(w * 2 + i), z + q * (-1 + cos(w)) + 0.012 - (1 - cos(w)) * 0.12 * q); });
    b.shade = 0.75 + 0.3 * chance(i, z);
    b.pipe(paint, spots.slice(0, n), thick, { bend: 0, n: sides, closed: true });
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
export function shovel(b, at, x) {
  const a = at(x, 0.27, 0.36), c = at(x + 0.04, 0.115, 1.42);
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
