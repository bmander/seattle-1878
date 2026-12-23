// Shapes that the machines of the mill have in common.
import { shop } from "../machinery/workshop.js";
export const { PI, cos, sin, min, max, abs, hypot, atan2, round, floor, ceil } = Math;
export const both = [-1, 1], TAU = 2 * PI;
export const order = (a, b) => (a < b ? [a, b] : [b, a]);
export const mix = (a, b, k) => a + (b - a) * k;
export const clamp = (x, a, b) => min(b, max(a, x));
export const OUT = 8, IN = 4; // how much of the sky things see, on the wharf and under the roof
// A circular saw as an outline: the back of a tooth, its point, its gullet. The top
// goes toward -x.
export function toothed(r, n, deep) {
  const ring = [];
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n, w = TAU / n;
    for (const [k, d] of [[0, 0], [0.1, 0.75], [0.24, 1], [0.44, 0.9], [0.62, 0.42]]) ring.push([(r - d * deep) * cos(a + k * w), (r - d * deep) * sin(a + k * w)]);
  }
  return ring.reverse();
}

export const inHall = (at) => { const sh = shop(at); sh.open = IN; return sh; };
// A heavy timber between two points, with square ends. side is the way its width goes.
export function timber(sh, paint, a, b, wide, high, side = [0, 1, 0]) {
  const d = b.map((x, i) => x - a[i]), n = hypot(...d), u = d.map((x) => x / n);
  const v = [u[1] * side[2] - u[2] * side[1], u[2] * side[0] - u[0] * side[2], u[0] * side[1] - u[1] * side[0]], m = hypot(...v), up = v.map((x) => x / m);
  const c = (p, i, j) => p.map((x, k) => x + side[k] * (i - 0.5) * wide + up[k] * (j - 0.5) * high), was = sh.along;
  sh.along ??= u;
  for (const [i, j, k, l] of [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]]) sh.face(paint, c(a, i, j), c(b, i, j), c(b, k, l), c(a, k, l));
  sh.face(paint, c(a, 0, 0), c(a, 0, 1), c(a, 1, 1), c(a, 1, 0)).face(paint, c(b, 0, 0), c(b, 1, 0), c(b, 1, 1), c(b, 0, 1));
  sh.along = was;
  return sh;
}
// Hands wear a grip to a shape.
export const grip = (sh, a, b, r, paint = "ash") => sh.turned(paint, a, b, [[0, r * 0.7], [0.08, r * 0.88], [0.4, r * 1.05], [0.75, r * 0.95], [0.92, r * 1.12], [1, r * 0.7]], 14, 1);
// A bearing: a base, a cap with its two bolts, an oil cup. The shaft runs along axis.
export function bearing(sh, axis, [s, l, z], r, below = r + 0.05, wide = 0.12) {
  const w = r * 1.9 + 0.025, box = (x, y, h) => (axis === "s" ? [[s - y, s + y], [l - x, l + x], h] : [[s - x, s + x], [l - y, l + y], h]);
  sh.block("iron", ...box(w * 1.5, wide / 2, [z - below, z - below * 0.62]), 0.008).block("iron", ...box(w, wide / 2 - 0.006, [z - below * 0.64, z]), 0.006);
  const a = axis === "s" ? [s - wide / 2, l, z] : [s, l - wide / 2, z], b = axis === "s" ? [s + wide / 2, l, z] : [s, l + wide / 2, z];
  sh.turned("iron", a, b, [[0, r * 1.02], [0, r * 1.7], [1, r * 1.7], [1, r * 1.02]], 16);
  for (const x of both) { const p = axis === "s" ? [s, l + x * w * 0.8, z] : [s + x * w * 0.8, l, z]; sh.rod("worn", p, [p[0], p[1], z + r * 0.7], r * 0.28, r * 0.28, 6).rod("iron", [p[0], p[1], z - 0.012], [p[0], p[1], z + 0.014], r * 0.55, r * 0.55, 8); }
  sh.turned("brass", [s, l, z + r * 1.6], [s, l, z + r * 1.6 + 0.05], [[0, 0.008], [0.35, 0.008], [0.4, 0.017], [0.9, 0.019], [1, 0.012]], 10, 3);
}
// A pulley with a crowned rim and arms. It turns about its own middle.
export function pulley(sh, axis, r, wide, { arms = 5, paint = "iron", hub = 0.05, at = [0, 0, 0] } = {}) {
  const put = (k, x, y) => (axis === "s" ? [at[0] + k, at[1] + x, at[2] + y] : [at[0] + x, at[1] + k, at[2] + y]);
  sh.turned("worn", put(-wide / 2, 0, 0), put(wide / 2, 0, 0), [[0, r - 0.016], [0, r - 0.004], [0.5, r], [1, r - 0.004], [1, r - 0.016]], 32);
  sh.turned(paint, put(-wide / 2, 0, 0), put(wide / 2, 0, 0), [[0, r - 0.016], [1, r - 0.016]], 32);
  sh.turned(paint, put(-wide * 0.42, 0, 0), put(wide * 0.42, 0, 0), [[0, 0], [0, hub], [1, hub], [1, 0]], 16);
  for (let i = 0; i < arms; i++) { const w = (i * TAU) / arms; sh.rod(paint, put(0, hub * 0.8 * cos(w), hub * 0.8 * sin(w)), put(0, (r - 0.012) * cos(w), (r - 0.012) * sin(w)), 0.017, 0.012, 6, 0); }
  sh.rod("worn", put(wide * 0.3, 0, hub * 0.8), put(wide * 0.3, 0, hub * 1.3), 0.008, 0.008, 5);
  return sh;
}
// Teeth on a rim. lean tips the wheel to a bevel, as a share of the radius.
export function cog(sh, axis, r, wide, n, at = [0, 0, 0], lean = 0) {
  const put = (k, x, y) => (axis === "s" ? [at[0] + k, at[1] + x, at[2] + y] : [at[0] + x, at[1] + k, at[2] + y]);
  sh.turned("iron", put(-wide / 2, 0, 0), put(wide / 2, 0, 0), [[0, 0], [0, r * 0.88], [1, r * (0.88 - lean)], [1, 0]], r < 0.06 ? 12 : 20);
  for (let i = 0; i < n; i++) {
    const w = (i * TAU) / n, h = (TAU / n) * 0.26, q = (k, x, y) => { const c = r * (1 - lean * k) * x; return put((k - 0.5) * wide, c * cos(w + y), c * sin(w + y)); };
    sh.face("worn", q(0, 1.06, -h * 0.6), q(1, 1.06, -h * 0.6), q(1, 1.06, h * 0.6), q(0, 1.06, h * 0.6));
    for (const x of both) sh.face("worn", q(0, 1.06, x * h * 0.6), q(1, 1.06, x * h * 0.6), q(1, 0.87, x * h), q(0, 0.87, x * h));
    for (const k of [0, 1]) sh.face("worn", q(k, 0.87, -h), q(k, 1.06, -h * 0.6), q(k, 1.06, h * 0.6), q(k, 0.87, h));
  }
  return sh;
}
// Boards side by side, none quite like the next.
export function planks(sh, paint, [s0, s1], [l0, l1], [z0, z1], wide, axis = "s") {
  const long = axis === "s", from = long ? l0 : s0, to = long ? l1 : s1, n = max(1, round((to - from) / wide)), was = sh.shade;
  sh.along = axis;
  for (let i = 0; i < n; i++) {
    const a = mix(from, to, i / n), b = mix(from, to, (i + 1) / n) - 0.005;
    sh.shade = was * (0.78 + 0.42 * abs(sin(i * 57.3 + from * 9)));
    sh.box(paint, long ? [s0, s1] : [a, b], long ? [a, b] : [l0, l1], [z0, z1]);
  }
  sh.shade = was;
  sh.along = null;
  return sh;
}
export const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const tall = (t) => { let a = 1e9, b = -1e9; const c = cos(t.turn), s = sin(t.turn); for (const [x, y] of t.poly) { const z = x * s + y * c; a = min(a, z); b = max(b, z); } return b - a; };
