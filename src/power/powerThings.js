import { inner, UP } from "./powerPlan.js";
import { arms, bench } from "../mill/millParts.js";
import { both, chance, cross, less, skin, slab, sum, unit } from "../machinery/things.js";
// What stands in a shop, with what lies about in any (machinery/things.js), and the ways to
// put it all on either floor and against any wall.
export * from "../machinery/things.js";
export const { PI, cos, sin, abs, min, max, floor, hypot, round, atan2, sqrt } = Math;
export const TAU = 2 * PI;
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
