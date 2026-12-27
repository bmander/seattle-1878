// What the bicycles of bicycles.js have in common. s runs forward from the hub of the rear
// wheel, l to the left, z up from the street.
import { shop } from "../machinery/workshop.js";
const { atan2, cos, hypot, PI, sin } = Math;
export const both = [-1, 1];

// Forty wires, each to the side of the hub, a rim of steel and a tyre of rubber.
export function wireWheel(b, s, WHEEL, { tyre: TYRE = 0.0111, spokes = 40, rubber = "rubber", rim = "black" } = {}) {
  const at = [s, 0, WHEEL], on = (a, r, l) => [s + r * cos(a), l, WHEEL + r * sin(a)];
  b.ring(rubber, at, [0, 1, 0], WHEEL - TYRE, TYRE, 56, 8);
  b.ring(rim, at, [0, 1, 0], WHEEL - 2 * TYRE - 0.0038, 0.0085, 56, 6);
  b.turned("bright", [s, -0.044, WHEEL], [s, 0.044, WHEEL], [[0, 0.03], [0.06, 0.03], [0.07, 0.017], [0.93, 0.017], [0.94, 0.03], [1, 0.03]], 18, 1);
  for (let i = 0; i < spokes; i++) { const a = (i * 2 * PI) / spokes, e = i % 2 ? 1 : -1; b.rod("bright", on(a, 0.026, e * 0.038), on(a, WHEEL - 2 * TYRE - 0.0078, e * 0.004), 0.0012, 0.0012, 3, 0); }
  return b;
}
// The wheel of a cartwright: a hub and spokes of wood, a felloe, and a tyre of iron.
export function cartWheel(b, s, r, { spokes = 12, wood = "ash", wide = 0.019 } = {}) {
  const at = (l) => [s, l, r], rim = (paint, r0, r1, w) => b.turned(paint, at(-w), at(w), [[0, r0], [0, r1], [1, r1], [1, r0], [0, r0]], 56);
  rim("worn", r - 0.007, r, wide);
  rim(wood, r - 0.045, r - 0.007, wide * 0.94);
  b.turned(wood, at(-0.052), at(0.052), [[0, 0.026], [0.14, 0.034], [0.35, 0.046], [0.65, 0.046], [0.86, 0.034], [1, 0.026]], 20, 1);
  for (const e of both) b.turned("iron", at(e * 0.04), at(e * 0.056), [[0, 0.036], [1, 0.03]], 18, 1);
  for (let i = 0; i < spokes; i++) { const a = ((i + 0.5) * 2 * PI) / spokes, on = (q, l = 0) => [s + q * cos(a), l, r + q * sin(a)]; b.rod(wood, on(0.04), on(r - 0.04), 0.0125, 0.0095, 8, 0); }
  return b;
}
const l = -0.062; // of the chain, on the right side
// A toothed wheel for it.
export function cog(b, s, z, r, teeth) {
  b.ring("steel", [s, l, z], [0, 1, 0], r - 0.004, 0.0042, 28, 5);
  for (let i = 0; i < teeth; i++) { const a = (i * 2 * PI) / teeth; b.rod("steel", [s + (r - 0.004) * cos(a), l, z + (r - 0.004) * sin(a)], [s + (r + 0.005) * cos(a), l, z + (r + 0.005) * sin(a)], 0.004, 0.0022, 4); }
  for (let i = 0; i < 5; i++) { const a = (i * 2 * PI) / 5; b.rod("steel", [s, l, z], [s + (r - 0.004) * cos(a), l, z + (r - 0.004) * sin(a)], 0.006, 0.0045, 5, 0); }
}
// The chain between two of them. Its links are an inch, wide and narrow by turns.
export function chain(b, [s0, z0, r0], [s1, z1, r1], n) {
  const lean = atan2(z1 - z0, s1 - s0);
  for (const e of both) {
    const from = [s0 - e * r0 * sin(lean), z0 + e * r0 * cos(lean)], to = [s1 - e * r1 * sin(lean), z1 + e * r1 * cos(lean)];
    for (let i = 0; i < n; i++) {
      const p = (k) => [from[0] + (to[0] - from[0]) * k, l, from[1] + (to[1] - from[1]) * k - (e < 0 ? 0.022 * 4 * k * (1 - k) : 0)], a = p((i + 0.06) / n), c = p((i + 0.94) / n);
      for (const w of both) b.rod("steel", [a[0], l + w * (i % 2 ? 0.0052 : 0.0034), a[2]], [c[0], l + w * (i % 2 ? 0.0052 : 0.0034), c[2]], 0.0032, 0.0032, 4);
    }
  }
}
// A guard over the tyre, between two angles.
export function guard(b, s, WHEEL, from, to) {
  const n = 26, r = WHEEL + 0.024, rows = Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return Array.from({ length: 7 }, (_, j) => { const l = (j / 3 - 1) * 0.024, q = r - 0.012 * (l / 0.024) ** 2; return [s + q * cos(a), l, WHEEL + q * sin(a)]; });
  });
  b.surface("black", rows).surface("black", rows.map((row) => [...row].reverse().map(([x, l, z]) => { const k = 1 - 0.0016 / hypot(x - s, z - WHEEL); return [s + (x - s) * k, l, WHEEL + (z - WHEEL) * k]; })));
  for (const a of [from, to]) for (const e of both) if (sin(a) < 0.4) b.rod("black", [s, e * 0.06, WHEEL], [s + r * cos(a), e * 0.022, WHEEL + r * sin(a)], 0.003, 0.003, 5);
}
// The leather on its springs, and the bag for the tools behind it.
export function saddle(b) {
  const out = [[0.095, 0.02], [0.105, 0.075], [0.15, 0.105], [0.2, 0.098], [0.25, 0.06], [0.3, 0.033], [0.36, 0.022], [0.405, 0.018], [0.42, 0.006]];
  const skin = (down, back) => { const rows = out.map(([s, w]) => Array.from({ length: 11 }, (_, j) => { const u = back ? 1 - j / 5 : j / 5 - 1, q = Math.abs(u); return [s, w * u, 1.0 - down - 0.02 * sin((PI * (s - 0.09)) / 0.33) - 0.03 * q * q * q - (s > 0.28 ? 0.018 * q : 0) - (s > 0.37 ? 5 * (s - 0.37) ** 2 * 1.6 : 0) + (s < 0.13 ? 0.006 : 0)]; })); b.surface("leather", rows); };
  skin(0, false);
  skin(0.006, true);
  for (const e of both) {
    const coil = (s, z0, z1, r, n) => b.pipe("bright", Array.from({ length: n * 8 + 1 }, (_, i) => [s + r * cos((i * PI) / 4), e * 0.034 + r * sin((i * PI) / 4), z0 + ((z1 - z0) * i) / (n * 8)]), 0.0025, { bend: 0, n: 5 });
    coil(0.355, 0.905, 0.965, 0.011, 5);
    b.pipe("bright", [[0.37, e * 0.034, 0.903], [0.2, e * 0.034, 0.9], [0.165, e * 0.036, 0.905], [0.17, e * 0.045, 0.945], [0.215, e * 0.05, 0.935], [0.2, e * 0.055, 0.905], [0.145, e * 0.06, 0.925], [0.13, e * 0.06, 0.975]], 0.0038, { bend: 0.02, n: 6 });
  }
  b.block("bright", [0.262, 0.302], [-0.04, 0.04], [0.892, 0.91], 0.004);
  b.turned("leather", [0.105, -0.075, 0.925], [0.105, 0.075, 0.925], [[0, 0.02], [0.04, 0.036], [0.96, 0.036], [1, 0.02]], 16, 1);
  for (const l of [-0.035, 0.035]) b.ring("black", [0.105, l, 0.925], [0, 1, 0], 0.036, 0.003, 18, 5);
}
// The pedal of one side, from l0 on: a spool of wood or brass at first, and later two bars of rubber.
export const pedal = (l0, paint, r) => (e) => {
  const b = shop([0, 0, 0]), l = (x) => e * (l0 + x);
  b.rod("bright", [0, l(-0.01), 0], [0, l(0.1), 0], 0.0065, 0.0065, 8);
  if (r) b.turned(paint, [0, l(0.006), 0], [0, l(0.096), 0], [[0, r * 1.25], [0.12, r], [0.5, r * 0.85], [0.88, r], [1, r * 1.25]], 14, 1);
  else {
    for (const x of [0.004, 0.084]) b.block("bright", [-0.042, 0.042], [l(x), l(x + 0.004)], [-0.012, 0.012], 0.001);
    for (const s of both) b.rod(paint, [s * 0.034, l(0.004), 0], [s * 0.034, l(0.088), 0], 0.0105, 0.0105, 8);
  }
  return b;
};
// The spoon of a brake, over the top of a tyre: from an angle on, so many radians for a step, gap
// over the tyre, wide to each side, and lower at its edges by sag.
export function shoe(b, s, r, { from, step, gap, wide, sag }) {
  const rows = Array.from({ length: 8 }, (_, i) => { const a = from - i * step, q = r + gap; return Array.from({ length: 5 }, (_, j) => { const u = j / 2 - 1; return [s + q * cos(a), -wide * u, r + q * sin(a) - sag * u * u]; }); });
  b.surface("bright", rows).surface("bright", rows.map((row) => [...row].reverse()));
}
