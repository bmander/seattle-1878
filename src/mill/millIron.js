import * as T from "three";
import { DECK } from "./millPlan.js";
import { about, arms, band, belt, bench, both, flange, handWheel, nuts, oilCup, order, pedestal, ribbon, rounded, roundOf, sector, skirt, stander, staves, timber, wider } from "./millParts.js";
import { bar, disc, rect } from "../machinery/workshop.js";
// A horizontal engine with a side crank, as mills had them in the 1870s. The big one and
// the finishing engine are of one pattern in two sizes. Everything is laid out from the
// crankshaft, s0 along the engine and l0 the line of the cylinder. y runs from there
// toward the fly wheel and the valve chest, whichever side they are on.
const { PI, cos, sin, min, max, abs, atan2, sqrt } = Math;
const LEAD = (112 * PI) / 180; // how far the eccentric runs ahead of the crank

// A stop valve: a cast body between two flanges, a bonnet on studs, and a yoke that holds
// the thread of the spindle. way is the line of the pipe, axis looks toward the hand.
export function stopValve(sh, at, way, axis, r, reach, paint = "cast") {
  const p = (u, x, v = u, y = 0, w = u, z = 0) => at.map((a, i) => a + u[i] * x + v[i] * y + w[i] * z), across = [0, 1, 2].map((i) => way[(i + 1) % 3] * axis[(i + 2) % 3] - way[(i + 2) % 3] * axis[(i + 1) % 3]);
  sh.turned(paint, p(way, -r * 3), p(way, r * 3), [[0, r * 1.05], [0.005, r * 1.95], [0.085, r * 1.95], [0.09, r * 1.35], [0.17, r * 1.16], [0.26, r * 1.3], [0.38, r * 1.78], [0.5, r * 1.92], [0.62, r * 1.78], [0.74, r * 1.3], [0.83, r * 1.16], [0.91, r * 1.35], [0.915, r * 1.95], [0.995, r * 1.95], [1, r * 1.05]], 18);
  for (const k of both) nuts(sh, roundOf(sh, p(way, k * r * 2.48), way, r * 1.62, 6), way.map((x) => -k * x), r * 0.2, { washer: false });
  const neck = r * 2.25, top = min(reach * 0.62, r * 6.2);
  sh.turned(paint, at, p(axis, neck + r * 0.7), [[0, r * 1.35], [0.52, r * 1.35], [0.64, r * 1.5], [0.7, r * 1.85], [0.86, r * 1.85], [0.865, r * 1.75], [0.885, r * 1.75], [0.89, r * 1.85], [1, r * 1.8]], 18, 3);
  nuts(sh, roundOf(sh, p(axis, neck + r * 0.7), axis, r * 1.52, 6), axis, r * 0.2, { end: 0.9 });
  sh.turned(paint, p(axis, neck + r * 0.7), p(axis, neck + r * 1.5), [[0, r * 1.1], [0.3, r * 0.85], [1, r * 0.72]], 18, 3).turned("bronze", p(axis, neck + r * 1.5), p(axis, neck + r * 2.1), [[0, r * 0.8], [0.6, r * 0.8], [0.7, r * 0.55], [1, r * 0.5]], 6, 3);
  // The yoke.
  for (const k of both) sh.pipe(paint, [p(axis, neck + r * 0.72, across, k * r * 0.95), p(axis, neck + r * 1.5, across, k * r * 1.15), p(axis, top - r * 0.6, across, k * r * 0.95), p(axis, top, across, k * r * 0.4)], r * 0.17, { bend: r * 0.7, n: 7 });
  sh.turned("bronze", p(axis, top - r * 0.35), p(axis, top + r * 0.45), [[0, r * 0.4], [0.15, r * 0.52], [0.85, r * 0.52], [1, r * 0.4]], 14, 1);
  // Its thread shows where it comes out of the nut.
  const from = neck + r * 2.05, turns = 7, thread = [];
  for (let i = 0; i <= turns * 2; i++) thread.push([i / (turns * 2), r * (i % 2 ? 0.25 : 0.2)]);
  sh.turned("steel", p(axis, from), p(axis, top - r * 0.3), thread, 9);
  return sh.rod("steel", p(axis, top), p(axis, reach), r * 0.24, r * 0.24, 12);
}
// A cast elbow with a flange at both ends, for a corner of a pipe. u and v lead away from it.
export function elbow(sh, paint, at, u, v, r, long = r * 3) {
  const p = (d, x) => at.map((a, i) => a + d[i] * x);
  sh.pipe(paint, [p(u, long), at, p(v, long)], r * 1.22, { bend: long * 0.92, n: 16 });
  for (const d of [u, v]) {
    sh.turned(paint, p(d, long * 0.72), p(d, long + 0.03), [[0, r * 1.2], [0.4, r * 1.32], [0.48, r * 1.92], [0.725, r * 1.94], [0.727, r * 1.8], [0.765, r * 1.8], [0.767, r * 1.94], [1, r * 1.92], [1, r * 1.02]], 18);
    nuts(sh, roundOf(sh, p(d, long + 0.03), d, r * 1.64, 6), d, r * 0.14 + 0.003, { washer: false });
  }
  return sh;
}
// A steam pipe in hair felt and sewn canvas, with straps of tin. It is bare at the corners
// named in open. The seam runs along it, on the side of the vector seam.
export function lagged(sh, points, r, { bend = 0.16, seam = [0, 0, -1], every = 0.58, paint = "duck" } = {}) {
  sh.pipe(paint, points, r, { bend, n: 16 });
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1], d = b.map((x, j) => x - a[j]), long = Math.hypot(...d), u = d.map((x) => x / long), from = i ? bend : 0.03, to = long - (i < points.length - 2 ? bend : 0.03);
    if (to - from < 0.12) continue;
    const at = (x) => a.map((y, j) => y + u[j] * x), n = max(1, Math.round((to - from) / every)), k = seam[0] * u[0] + seam[1] * u[1] + seam[2] * u[2];
    for (let j = 0; j <= n; j++) {
      const x = from + ((to - from) * j) / n;
      sh.turned("tin", at(x - 0.011), at(x + 0.011), [[0, r + 0.0025], [1, r + 0.0025]], 14);
    }
    // The lap of the canvas.
    let side = seam.map((x, j) => x - k * u[j]), m = Math.hypot(...side);
    if (m < 0.3) { side = [0.6, 0.8, 0]; m = 1; }
    side = side.map((x) => x / m);
    const w = [0, 1, 2].map((j) => u[(j + 1) % 3] * side[(j + 2) % 3] - u[(j + 2) % 3] * side[(j + 1) % 3]), spot = (x, q, h) => at(x).map((y, j) => y + (side[j] * cos(q) + w[j] * sin(q)) * (r + h)), was = sh.shade;
    sh.shade = was * 0.82;
    sh.face(paint, spot(from, 0, 0.0016), spot(to, 0, 0.0016), spot(to, 0.32, 0.0008), spot(from, 0.32, 0.0008)).face(paint, spot(from, 0, 0.0016), spot(to, 0, 0.0016), spot(to, -0.02, -0.002), spot(from, -0.02, -0.002));
    sh.shade = was;
  }
  return sh;
}

export function* engine(f, kit, q) {
  const { s0, l0, z, side, k, bore, stroke, rod, cyl: [c0, c1], chest, ecc, bearings, wheel, floor = 0, bed, edge = 0.44 * q.k, gov, valve, paint, trim } = q;
  const arm = stroke / 2, Y = (y) => l0 + side * y, YY = (a, b) => order(Y(a), Y(b)), lag = bore / 2 + 0.085 * k, mid = (c0 + c1) / 2, shaft = 0.085 * k, R = arm + 0.13 * k;
  const out = [0, -side, 0], into = [0, side, 0], slide = 0.165 * k, throwE = 0.055 * k, sheave = shaft + throwE + 0.03 * k, stemAt = c0 - 0.62 * k - 0.05, reach = stemAt - s0;
  const pinBack = s0 + rod - arm, pinAhead = s0 + rod + arm;

  yield;
  // --- What stands still and shows from afar. ---
  let b = bench();
  // Bed of cast iron on two sleepers, a box with ribs, open where the crank goes round.
  const deep = 0.3 * k, base = bed - deep, e0 = s0 - 0.45 * k, e1 = s0 + arm + 0.2 * k, e2 = c1 + 0.12 * k, in0 = 0.185 * k, low = -0.32 * k;
  const plan = rounded([[e0, Y(in0)], [e1, Y(in0)], [e1, Y(low)], [e2, Y(low)], [e2, Y(edge)], [e0, Y(edge)]], 0.045 * k, 4);
  const scaled = (list) => list.map((p) => p.map((x) => x * k));
  skirt(b, paint, "z", base, 1, plan, scaled([[0.03, 0], [0.03, 0.026], [0.026, 0.032], [0.004, 0.036], [-0.012, 0.046], [-0.02, 0.064], [-0.02, 0.226], [-0.014, 0.246], [0, 0.257], [0.013, 0.26], [0.016, 0.265], [0.016, 0.296], [0.012, 0.3045], [0.004, 0.307], [-0.008, 0.306], [-0.015, 0.3]]));
  const mean = (0.33 * k + edge) / 2 - 0.05 * k, sleepers = [[-0.39 * k, -0.02 * k], [mean - 0.17 * k, edge + 0.09 * k]];
  for (const y of sleepers) timber(b, [s0 - 0.6 * k, c1 + 0.25 * k], YY(...y), [floor - 0.02, base], "floor");
  // The timbers go down through the floor to the wharf.
  b.shade = 0.8;
  for (const s of [s0 - 0.2 * k, s0 + 1.5 * k, c0 + 0.1 * k, c1 - 0.1 * k]) for (const y of sleepers) timber(b, about(s, 0.15), about(Y((y[0] + y[1]) / 2), 0.15), [DECK, floor - 0.02], "floor");
  for (const s of [s0 - 0.2 * k, c1 - 0.1 * k]) timber(b, about(s, 0.12), YY(-0.5 * k, 0.62 * k), [DECK + 0.02, DECK + 0.3], "floor");
  b.shade = 1;
  yield;
  // Cylinder: flanges, feet, the chest beside it.
  b.turned("cast", [c0, l0, z], [c1, l0, z], [[0.03, lag - 0.02], [0.97, lag - 0.02]], 36);
  for (const [s, w] of [[c0, -1], [c1, 1]]) {
    // At the back only a flange, with the cover on it.
    if (w < 0) b.turned(paint, [s - 0.05 * k, l0, z], [s - 0.003 * k, l0, z], [[0, 0], [0, lag * 0.5], [0.3, lag * 0.56], [0.36, lag * 0.66], [0.36, lag - 0.028 * k], [0.5, lag - 0.018 * k], [1, lag - 0.018 * k]], 40);
    b.turned("worn", [s - w * 0.004 * k, l0, z], [s, l0, z], [[0, lag - 0.03 * k], [1, lag - 0.03 * k]], 40);
    b.turned(paint, [s, l0, z], [s - w * 0.062 * k, l0, z], [[0, w < 0 ? lag * 0.6 : bore / 2 + 0.003], [0, lag + 0.004 * k], [0.08, lag + 0.012 * k], [0.62, lag + 0.012 * k], [0.72, lag + 0.004 * k], [1, lag - 0.02 * k]], 40);
    // The foot spreads to a sole with four bolts.
    const m = s - w * 0.085 * k, f0 = [[0.25, 0.02], [0.235, 0.045], [0.212, 0.075], [0.2, 0.12], [0.2, 0.24]].map(([y, h]) => [y * k, bed + h * k]);
    // Hollowed on top, so that it stays outside the bore.
    const saddle = [0.65, 0.3, 0, -0.3, -0.65].map((x) => { const y = x * 0.2 * k, r = bore / 2 + 0.03 * k; return [Y(y), z - sqrt(r * r - y * y)]; });
    b.cut(paint, "s", about(m, 0.05 * k), [...f0.map(([y, h]) => [Y(y), h]), ...saddle, ...[...f0].reverse().map(([y, h]) => [Y(-y), h])], { bevel: 0.006 * k });
    skirt(b, paint, "z", bed - 0.002, 1, rounded([[m - 0.085 * k, Y(-0.29 * k)], [m + 0.085 * k, Y(-0.29 * k)], [m + 0.085 * k, Y(0.29 * k)], [m - 0.085 * k, Y(0.29 * k)]], 0.03 * k, 3), scaled([[0, 0], [0, 0.022], [-0.006, 0.028], [-0.024, 0.03]]));
  }
  yield;
  // The chest is a casting of its own, bolted to the side. Its flange is planed.
  const [a0, a1] = chest.s, [h0, h1] = chest.z, [n0, n1] = chest.y, face = Y(n1), thick = n1 - n0, box = rounded([[a0, h0], [a1, h0], [a1, h1], [a0, h1]], 0.035 * k, 4);
  skirt(b, paint, "l", Y(n0), side, box, [[0.012 * k, -0.03 * k], [0.012 * k, 0.02 * k], [0, 0.032 * k], [-0.012 * k, 0.055 * k], [-0.012 * k, thick - 0.02 * k], [0, thick], [0.01 * k, thick + 0.006 * k], [0.01 * k, thick + 0.0295 * k]], false);
  // Ports at both ends lead from the chest into the cylinder.
  for (const x of [a0 + 0.12 * k, a1 - 0.12 * k]) b.block(paint, about(x, 0.075 * k), YY(bore / 2 + 0.02 * k, n0), about(z, 0.13 * k), 0.02 * k);
  f.put(b, q.id + "Bed");
  yield;
  // Stuffing box, guides and what carries them.
  b = bench();
  b.turned(paint, [c0 - 0.045 * k, l0, z], [c0 - 0.115 * k, l0, z], [[0, 0.15 * k], [0.15, 0.118 * k], [0.4, 0.1 * k], [0.8, 0.098 * k], [0.8, 0.104 * k], [1, 0.104 * k]], 28, 3);
  // The gland, an oval of bronze on two studs, presses the packing round the rod.
  b.cut("bronze", "s", order(c0 - 0.145 * k, c0 - 0.17 * k), bar([l0, z - 0.095 * k], [l0, z + 0.095 * k], 0.034 * k, 0.034 * k, 8), { bevel: 0.004 * k });
  b.turned("bronze", [c0 - 0.114 * k, l0, z], [c0 - 0.2 * k, l0, z], [[0, 0.06 * k], [0.32, 0.06 * k], [0.34, 0.072 * k], [0.7, 0.072 * k], [0.8, 0.055 * k], [1, 0.05 * k], [1, 0.034 * k]], 26);
  const g0 = pinBack - 0.125 * k, g1 = c0 - 0.045 * k;
  for (const w of both) {
    const face = z + w * slide;
    b.shade = 0.74;
    // Below its end the bar is cut back, where the rod swings by. The shoe runs over the edge.
    const top = z + w * (slide + 0.05 * k);
    b.cut("steel", "l", about(l0, 0.062 * k), [[g0, face + w * 0.014 * k], [g0 + 0.055 * k, face], [g1, face], [g1, top], [g0, top]], { bevel: 0.005 * k });
    b.shade = 1;
    // Where the shoes slide it is as bright as a mirror.
    b.box("bright", [g0 + 0.06 * k, pinAhead + 0.13 * k], about(l0, 0.044 * k), order(face, face - w * 0.0006));
    // Lugs of the cylinder cover carry the ends.
    b.cut(paint, "l", about(l0, 0.052 * k), [[c0 - 0.044 * k, z + w * (slide + 0.05 * k)], [g1 - 0.12 * k, z + w * (slide + 0.05 * k)], [g1 - 0.12 * k, z + w * (slide + 0.066 * k)], [g1 - 0.05 * k, z + w * (slide + 0.085 * k)], [c0 - 0.044 * k, z + w * (slide + 0.105 * k)]], { bevel: 0.006 * k });
  }
  yield;
  const gates = [g0 + 0.03 * k, (g0 + g1) / 2 + 0.02 * k];
  for (const s of gates) {
    // Arched frames, through which crosshead and rod pass: a web with a rib all round.
    const h = slide + 0.05 * k, x = 0.155 * k, wall = [[Y(-0.21 * k), bed + 0.01 * k], [Y(0.21 * k), bed + 0.01 * k], [Y(0.2 * k), bed + 0.06 * k], [Y(x + 0.045 * k), z - h], [Y(x + 0.04 * k), z + h - 0.04 * k], [Y(x - 0.02 * k), z + h + 0.055 * k], [Y(-x + 0.02 * k), z + h + 0.055 * k], [Y(-x - 0.04 * k), z + h - 0.04 * k], [Y(-x - 0.045 * k), z - h], [Y(-0.2 * k), bed + 0.06 * k]];
    const outer = rounded(wall, 0.05 * k, 3), hole = rounded([[Y(-x), z - h + 0.002], [Y(x), z - h + 0.002], [Y(x), z + h - 0.002], [Y(-x), z + h - 0.002]], 0.05 * k, 4), room = z - h - bed - 0.075 * k, holes = [wider(hole, 0)];
    if (room > 0.03 * k) holes.push(rect(...YY(-0.13 * k, 0.13 * k), bed + 0.045 * k, bed + 0.045 * k + room, min(0.03 * k, room * 0.45)));
    b.cut(paint, "s", about(s, 0.013 * k), wider(outer, -0.004 * k), { holes });
    b.cut(paint, "s", about(s, 0.031 * k), wider(outer, 0), { holes: [wider(outer, -0.017 * k)] });
    b.cut(paint, "s", about(s, 0.024 * k), wider(hole, 0.012 * k), { holes: [wider(hole, 0)] });
    skirt(b, paint, "z", bed - 0.002, 1, rounded([[s - 0.05 * k, Y(-0.285 * k)], [s + 0.05 * k, Y(-0.285 * k)], [s + 0.05 * k, Y(0.285 * k)], [s - 0.05 * k, Y(0.285 * k)]], 0.022 * k, 3), scaled([[0, 0], [0, 0.016], [-0.005, 0.021], [-0.018, 0.023]]));
    for (const w of both) b.block(paint, about(s, 0.036 * k), about(l0, 0.07 * k), order(z + w * (slide + 0.049 * k), z + w * (h + 0.022 * k)), 0.005 * k);
  }
  yield;
  pedestal(b, paint, [s0, Y(bearings[0]), z], shaft, 0.2 * k, bed - 0.002, true, true);
  timber(b, about(s0, 0.4 * k), about(Y(bearings[1]), 0.17 * k), [floor - 0.02, z - 0.35 * k], "floor");
  b.shade = 0.8;
  for (const w of both) timber(b, about(s0 + w * 0.2 * k, 0.13), about(Y(bearings[1]), 0.14), [DECK, floor], "floor");
  b.shade = 1;
  pedestal(b, paint, [s0, Y(bearings[1]), z], shaft, 0.18 * k, z - 0.342 * k, true, true);
  // It stands in a tray of tin.
  const pan = rounded([[s0 - 0.36 * k, Y(bearings[1] - 0.145 * k)], [s0 + 0.36 * k, Y(bearings[1] - 0.145 * k)], [s0 + 0.36 * k, Y(bearings[1] + 0.145 * k)], [s0 - 0.36 * k, Y(bearings[1] + 0.145 * k)]], 0.02 * k, 2);
  skirt(b, "tin", "z", z - 0.35 * k, 1, pan, scaled([[0, 0], [0.006, 0.026], [0.002, 0.028], [-0.004, 0.006]]));
  f.put(b, q.id + "Guides");

  const lid = (c) => c.turned(paint, [c1 + 0.045 * k, l0, z], [c1 + 0.003 * k, l0, z], [[0, 0], [0, lag - 0.016 * k], [0.12, lag - 0.004 * k], [0.86, lag - 0.004 * k], [1, lag - 0.012 * k], [1, 0]], 40).turned("worn", [c1 + 0.003 * k, l0, z], [c1, l0, z], [[0, lag - 0.026 * k], [1, lag - 0.026 * k]], 40);
  // The turned middle of the cover, with a bead and a boss in the centre.
  const dome = (c) => c.turned("bright", [c1 + 0.044 * k, l0, z], [c1 + 0.105 * k, l0, z], [[0, lag * 0.7], [0.12, lag * 0.7], [0.18, lag * 0.685], [0.2, lag * 0.655], [0.24, lag * 0.65], [0.26, lag * 0.63], [0.4, lag * 0.585], [0.6, lag * 0.47], [0.74, lag * 0.32], [0.79, lag * 0.2], [0.8, lag * 0.15], [0.97, lag * 0.145], [1, lag * 0.12], [1, 0]], 36).turned("worn", [c1 + 0.105 * k, l0, z], [c1 + 0.13 * k, l0, z], [[0, lag * 0.07], [0.8, lag * 0.07], [1, lag * 0.06]], 4, 3);
  const cover = f.put(lid(bench()), q.id + "Head");
  f.later(q.id + "HeadBolts", () => { const c = dome(bench()); return nuts(c, roundOf(c, [c1 + 0.045 * k, l0, z], [1, 0, 0], lag - 0.045 * k, 12, 0.26), [1, 0, 0], 0.0165 * k, { end: 0.8 }); }, cover);
  // Wood and brass around the cylinder.
  b = bench();
  staves(b, "walnut", [c0 + 0.058 * k, c1 - 0.058 * k], [l0, z], lag - 0.012, lag, Math.round(30 * k ** 0.3));
  const straps = [0.12, 0.5, 0.88].map((t) => c0 + (c1 - c0) * t);
  for (const s of straps) band(b, "brass", s, [l0, z], lag + 0.001, 0.036 * k + 0.004, 0.004);
  f.put(b, q.id + "Lagging");

  yield;
  // --- What turns: shaft, crank disc and the great wheel. ---
  b = bench([s0, l0, z]);
  b.turned("bright", [s0, Y(0.08 * k), z], [s0, Y(bearings[1] + 0.2 * k), z], [[0, shaft], [0.985, shaft], [1, shaft - 0.008 * k]], 32, 3);
  // A collar keeps it in its place.
  b.turned("steel", [s0, Y(bearings[1] - 0.155 * k), z], [s0, Y(bearings[1] - 0.105 * k), z], [[0, shaft], [0, shaft * 1.4], [1, shaft * 1.36], [1, shaft]], 24);
  nuts(b, [[s0, Y(bearings[1] - 0.13 * k), z + shaft * 1.38]], [0, 0, 1], 0.012 * k, { washer: false });
  // The disc: turned on the face, with a weight opposite the pin.
  const d0 = 0.065 * k, d1 = 0.155 * k;
  b.turned(paint, [s0, Y(d1), z], [s0, Y(d0), z], [[0, shaft], [0, R - 0.02 * k], [0.13, R], [0.88, R], [1, R - 0.014 * k], [1, R - 0.075 * k]], 56);
  // The face is hollow between rim and boss, and dark down there with old oil.
  b.open = 2.6;
  b.shade = 0.75;
  b.turned(paint, [s0, Y(d1), z], [s0, Y(d0), z], [[1, R - 0.075 * k], [0.62, R - 0.088 * k], [0.5, R - 0.115 * k], [0.5, 0.18 * k], [0.62, 0.155 * k], [0.9, 0.142 * k]], 44);
  b.open = 5;
  b.shade = 1.12;
  b.turned(paint, [s0, Y(d1), z], [s0, Y(d0), z], [[0.9, 0.142 * k], [1, 0.134 * k], [1, 0]], 40);
  b.turned("bright", [s0, Y(d0 + 0.001), z], [s0, Y(d0 - 0.001), z], [[0, R - 0.072 * k], [1, R - 0.072 * k], [1, R - 0.014 * k], [0, R - 0.014 * k]], 56);
  b.turned("bright", [s0, Y(d1), z], [s0, Y(d0), z], [[0.14, R + 0.001], [0.86, R + 0.001]], 56);
  b.turned("bright", [s0, Y(d0), z], [s0, Y(d0 - 0.012 * k), z], [[0, shaft], [0.6, shaft], [1, shaft * 0.9]], 28, 3);
  // The key between them, half in the shaft and half in the disc.
  b.block("worn", order(s0 - shaft * 0.72, s0 - shaft * 1.22), order(Y(d0 + 0.01 * k), Y(d0 - 0.0145 * k)), about(z, shaft * 0.17), 0.001);
  const crescent = [];
  for (let i = 0; i <= 14; i++) { const w = PI - 0.85 + (1.7 * i) / 14; crescent.push([s0 + (R - 0.085 * k) * cos(w), z + (R - 0.085 * k) * sin(w)]); }
  for (let i = 14; i >= 0; i--) { const x = -1 + i / 7, w = PI + 0.85 * x, r = (R - 0.09 * k) * (1 - 0.42 * (1 - x * x)); crescent.push([s0 + r * cos(w), z + r * sin(w)]); }
  b.cut(paint, "l", order(Y(d0 + 0.046 * k), Y(d0 - 0.005 * k)), crescent, { bevel: 0.01 * k });
  b.cut(paint, "l", order(Y(d0 + 0.046 * k), Y(d0 - 0.005 * k)), bar([s0 + 0.12 * k, z], [s0 + arm, z], 0.115 * k, 0.095 * k, 10), { bevel: 0.01 * k });
  b.shade = 1;
  b.rod("steel", [s0 + arm, Y(d0), z], [s0 + arm, Y(-0.075 * k), z], 0.045 * k, 0.045 * k, 20);
  b.turned("worn", [s0 + arm, Y(-0.062 * k), z], [s0 + arm, Y(-0.09 * k), z], [[0, 0.055 * k], [0.12, 0.06 * k], [0.8, 0.058 * k], [1, 0.05 * k]], 24, 1);
  // The eccentric, and a small pulley for the governor.
  const ea = [s0 + throwE * cos(LEAD), z + throwE * sin(LEAD)];
  b.turned("cast", [ea[0], Y(ecc - 0.045 * k), ea[1]], [ea[0], Y(ecc + 0.045 * k), ea[1]], [[0, 0], [0, sheave + 0.008 * k], [0.15, sheave + 0.008 * k], [0.16, sheave], [0.84, sheave], [0.85, sheave + 0.008 * k], [1, sheave + 0.008 * k], [1, 0]], 32);
  b.turned("cast", [s0, Y(ecc + 0.045 * k), z], [s0, Y(ecc + 0.085 * k), z], [[0, shaft * 1.6], [1, shaft * 1.6], [1, shaft]], 20);
  const gp = gov.pulley;
  b.turned("cast", [s0, Y(gp.y - 0.042 * k), z], [s0, Y(gp.y + 0.042 * k), z], [[0, shaft], [0, gp.r * 0.9], [0.05, gp.r - 0.002], [0.5, gp.r], [0.95, gp.r - 0.002], [1, gp.r * 0.9], [1, shaft]], 30);
  nuts(b, [[s0 + arm, Y(-0.09 * k), z]], out, 0.024 * k, { end: 0.5 });
  const turning = f.put(b, q.id + "Wheel");
  // The wheel itself is a piece of its own, which can break.
  const onShaft = (c, name, parent) => { const mesh = f.put(c, name); parent.add(mesh); mesh.position.set(0, 0, 0); return mesh; };
  b = bench([s0, l0, z]);
  const w0 = wheel.y - wheel.wide / 2, w1 = wheel.y + wheel.wide / 2, wr = wheel.r, at = (y) => [s0, Y(y), z], tk = 0.05 * (wr / 1.8);
  b.turned("worn", at(w0), at(w1), [[0, wr - tk], [0, wr - 0.004], [0.5, wr], [1, wr - 0.004], [1, wr - tk]], q.round);
  b.turned(trim, at(w0), at(w1), [[0, wr - tk], [0.02, wr - tk * 2.1], [0.05, wr - tk * 2.1], [0.07, wr - tk * 1.1], [0.42, wr - tk * 1.5], [0.44, wr - tk * 3.3], [0.56, wr - tk * 3.3], [0.58, wr - tk * 1.5], [0.93, wr - tk * 1.1], [0.95, wr - tk * 2.1], [0.98, wr - tk * 2.1], [1, wr - tk]], q.round);
  arms(b, trim, at(wheel.y), [0, 1, 0], [shaft * 1.9, wr - tk * 3], q.arms, [wr * 0.05, wr * 0.034], [wr * 0.03, wr * 0.021], 0, 12);
  const hub = shaft * 2.35, hubShape = [[0, shaft], [0, hub * 0.76], [0.03, hub * 0.8], [0.13, hub * 0.82], [0.2, hub * 0.9], [0.3, hub * 1.02], [0.7, hub * 1.02], [0.8, hub * 0.9], [0.87, hub * 0.82], [0.97, hub * 0.8], [1, hub * 0.76], [1, shaft]];
  b.turned(trim, at(wheel.y - 0.16 * wr / 1.8), at(wheel.y + 0.16 * wr / 1.8), hubShape, 28);
  const rim = onShaft(b, q.id + "Rim", turning);

  // Bolts, keys and lugs of the wheel, for who comes near.
  f.jobs.push(() => {
    const c = bench([s0, l0, z]), spot = (r, w, y) => [s0 + r * cos(w), Y(y), z + r * sin(w)];
    // Two halves, joined at hub and rim.
    for (const w of [0, PI]) {
      const u = [cos(w), 0, sin(w)], v = [-sin(w), 0, cos(w)], add = (o, y) => [o[0], o[1] + side * y, o[2]], box = (r0, r1, half, y0, y1, ink = trim) => {
        const p = (r, h, y) => { const o = spot(r, w, y); return [o[0] + v[0] * h, o[1], o[2] + v[2] * h]; };
        const e = [[r0, -half], [r1, -half], [r1, half], [r0, half]];
        for (const y of [y0, y1]) c.face(ink, ...e.map(([r, h]) => p(r, h, y)));
        for (let i = 0; i < 4; i++) { const [r, h] = e[i], [r2, h2] = e[(i + 1) % 4]; c.face(ink, p(r, h, y0), p(r2, h2, y0), p(r2, h2, y1), p(r, h, y1)); }
      };
      const half = 0.05 * wr / 1.8;
      box(wr - tk * 4.6, wr - tk * 1.05, half, wheel.y - wheel.wide * 0.4, wheel.y + wheel.wide * 0.4);
      box(hub * 0.9, hub * 1.45, half * 1.1, wheel.y - 0.14 * wr / 1.8, wheel.y + 0.14 * wr / 1.8);
      for (const h of both) {
        const face = v.map((x) => x * h);
        nuts(c, [-0.3, -0.12, 0.12, 0.3].map((y) => spot(wr - tk * 3.3, w, wheel.y + y * wheel.wide).map((x, i) => x + face[i] * half)), face, 0.019 * wr / 1.8, { end: 0.8 });
        nuts(c, both.map((y) => spot(hub * 1.24, w, wheel.y + y * 0.085 * wr / 1.8).map((x, i) => x + face[i] * half * 1.1)), face, 0.022 * wr / 1.8, { end: 0.8 });
      }
      // The joint itself, and links shrunk hot into both edges of the rim, which hold it shut.
      box(hub * 0.8, hub * 1.47, 0.0012, wheel.y - 0.145 * wr / 1.8, wheel.y + 0.145 * wr / 1.8, "soot");
      box(wr - tk * 4.62, wr + 0.0006, 0.0012, w0 - 0.0006, w1 + 0.0006, "soot");
      for (const x of [w0, w1]) for (const h of both) {
        const o = spot(wr - tk * 1.45, w, x), at2 = (d) => o.map((y, i) => y + v[i] * d);
        c.rod("worn", at2(0), at2(h * 0.075 * wr / 1.8), tk * 0.2, tk * 0.2, 6).turned("worn", add(at2(h * 0.075 * wr / 1.8), x === w0 ? -0.004 : 0.004), add(at2(h * 0.075 * wr / 1.8), x === w0 ? 0.004 : -0.004), [[0, tk * 0.42], [1, tk * 0.42]], 12, 1);
      }
    }
    c.block("steel", about(s0, shaft * 0.28), YY(wheel.y - 0.21 * wr / 1.8, wheel.y + 0.19 * wr / 1.8), [z + shaft * 0.9, z + shaft * 1.28], 0.003);
    if (q.lugs) {
      // Cast into the edge of the rim, for the bar that turns it by hand.
      const edge = Y(q.lugs.far ? w1 : w0), way = q.lugs.far ? side : -side;
      for (let i = 0; i < q.lugs.n; i++) {
        const w = (i * 2 * PI) / q.lugs.n, p = (r, dw, y) => [s0 + r * cos(w + dw), edge + way * y, z + r * sin(w + dw)], r0 = wr - tk * 2.1, r1 = wr - tk * 0.4, h = 0.011;
        c.face("worn", p(r0, -h, 0.026), p(r1, -h, 0.03), p(r1, h, 0.03), p(r0, h, 0.026));
        for (const s of both) c.face(trim, p(r0, s * h * 1.3, 0), p(r1, s * h * 1.3, 0), p(r1, s * h, 0.03), p(r0, s * h, 0.026));
        c.face(trim, p(r0, -h * 1.3, 0), p(r0, h * 1.3, 0), p(r0, h, 0.026), p(r0, -h, 0.026)).face(trim, p(r1, -h * 1.3, 0), p(r1, h * 1.3, 0), p(r1, h, 0.03), p(r1, -h, 0.03));
      }
    }
    f.fine.push(onShaft(c, q.id + "RimBolts", rim));
  });

  yield;
  // --- Connecting rod, crosshead and piston rod. ---
  b = bench([s0, l0, z]);
  b.turned("steel", [s0 + 0.2 * k, l0, z], [s0 + rod - 0.13 * k, l0, z], [[0, 0.05 * k], [0.02, 0.05 * k], [0.04, 0.043 * k], [0.06, 0.046 * k], [0.36, 0.057 * k], [0.7, 0.047 * k], [0.94, 0.038 * k], [0.965, 0.036 * k], [0.985, 0.042 * k], [1, 0.042 * k]], 24, 1);
  b.shade = 0.88;
  // Both ends: a strap round two brasses, held to the butt of the rod by gib and cotter.
  const strapEnd = (s, x, pr, hb, t, w, long, high) => {
    const X = (d) => s + x * d, S = (a, b) => order(X(a), X(b)), H = hb + t;
    const loop = rounded([[X(long), z - H], [X(-H * 1.06), z - H], [X(-H * 1.06), z + H], [X(long), z + H]], 0.03 * k, 5).map(([p, q]) => [p, q]).filter(([p]) => (p - X(long)) * x < -0.002 * k);
    // The strap is drawn as an outline that runs round outside and back inside.
    const ends = loop.sort((a, b) => atan2(a[1] - z, (a[0] - X(0.02 * k)) * x) - atan2(b[1] - z, (b[0] - X(0.02 * k)) * x));
    b.cut("bright", "l", about(l0, w), [[X(long), z + H], ...ends.filter((p) => p[1] > z).sort((a, b) => (b[0] - a[0]) * x || a[1] - b[1]), ...ends.filter((p) => p[1] < z).sort((a, b) => (a[0] - b[0]) * x || a[1] - b[1]), [X(long), z - H], [X(long), z - hb], [X(-hb), z - hb], [X(-hb), z + hb], [X(long), z + hb]], { bevel: 0.0035 * k });
    // Two brasses with a joint between them.
    for (const e of both) { const g = 0.0025 * k, half = Array.from({ length: 11 }, (_, i) => { const a = -PI / 2 + (i * PI) / 10; return [X(e * (g + pr * cos(a) * 0.96)), z + pr * sin(a)]; }); b.cut("bronze", "l", about(l0, w * 0.96), [[X(e * g), z - hb + 0.0005], [X(e * hb), z - hb + 0.0005], [X(e * hb), z + hb - 0.0005], [X(e * g), z + hb - 0.0005], ...half.reverse()]); }
    b.turned("bronze", [s, l0 - w - 0.008 * k, z], [s, l0 + w + 0.008 * k, z], [[0, pr * 0.9], [0, hb * 0.86], [0.06, hb * 0.92], [0.94, hb * 0.92], [1, hb * 0.86], [1, pr * 0.9]], 30);
    b.block("worn", S(hb + 0.001, hb + 0.011 * k), about(l0, w * 0.9), [z - hb + 0.001, z + hb - 0.001], 0.001).block("steel", S(hb + 0.012 * k, long + 0.015 * k), about(l0, w * 0.93), [z - hb + 0.001, z + hb - 0.001], 0.008 * k);
    // The gib hooks over the strap, the cotter is driven beside it and pinned by a set screw.
    const at = hb + (long - hb) * 0.52, r = 0.0085 * k, top = H + high, low = H + high * 0.55;
    b.block("bright", S(at - r, at + r), about(l0, 0.012 * k), [z - low, z + low], 0.002 * k);
    for (const e of both) b.block("bright", S(at - r, at - r * 3.4), about(l0, 0.012 * k), order(z + e * (H + 0.0005), z + e * low), 0.002 * k);
    b.cut("worn", "l", about(l0, 0.0105 * k), [[X(at + r), z - H - high * 0.4], [X(at + r * 2.5), z - H - high * 0.4], [X(at + r * 3.6), z + top], [X(at + r), z + top]], { bevel: 0.002 * k });
    nuts(b, [[X(at + r * 1.8), Y(-w), z + hb * 0.45]], out, 0.0095 * k, { washer: false, end: 0.9 });
  };
  strapEnd(s0, 1, 0.045 * k, 0.066 * k, 0.021 * k, 0.045 * k, 0.215 * k, 0.045 * k);
  strapEnd(s0 + rod, -1, 0.034 * k, 0.046 * k, 0.0145 * k, 0.042 * k, 0.155 * k, 0.016 * k);
  b.turned("steel", [s0, l0, z + 0.084 * k], [s0, l0, z + 0.093 * k], [[0, 0.02 * k], [0.4, 0.02 * k], [1, 0.012 * k]], 14, 3);
  oilCup(b, [s0, l0, z + 0.09 * k], 0.024 * k);
  oilCup(b, [s0 + rod, l0, z + 0.058 * k], 0.0115 * k);
  const rodMesh = f.put(b, q.id + "Rod");
  const pin = s0 + rod;
  b = bench([pin, l0, z]);
  b.shade = 0.8;
  // The crosshead: two cheeks with a boss for the pin, a socket for the piston rod, and a
  // shoe of bronze above and below, set out by wedges.
  for (const w of both) {
    b.cut("bright", "l", about(l0 + w * 0.066 * k, 0.014 * k), rounded([[pin - 0.085 * k, z - 0.062 * k], [pin - 0.02 * k, z - 0.112 * k], [pin + 0.1 * k, z - 0.112 * k], [pin + 0.15 * k, z - 0.055 * k], [pin + 0.15 * k, z + 0.055 * k], [pin + 0.1 * k, z + 0.112 * k], [pin - 0.02 * k, z + 0.112 * k], [pin - 0.085 * k, z + 0.062 * k]], 0.022 * k, 3).map((p) => p.slice(0, 2)), { bevel: 0.005 * k });
    b.turned("steel", [pin, l0 + w * 0.079 * k, z], [pin, l0 + w * 0.092 * k, z], [[0, 0.064 * k], [0.4, 0.058 * k], [1, 0.054 * k], [1, 0.03 * k]], 26);
    b.block("bright", [pin - 0.15 * k, pin + 0.15 * k], about(l0, 0.082 * k), order(z + w * 0.105 * k, z + w * 0.133 * k), 0.005 * k);
    b.cut("bronze", "l", about(l0, 0.074 * k), [[pin - 0.165 * k, z + w * 0.136 * k], [pin + 0.165 * k, z + w * 0.131 * k], [pin + 0.165 * k, z + w * (slide - 0.0012)], [pin - 0.165 * k, z + w * (slide - 0.0012)]], { bevel: 0.002 * k });
    // Guides at the sides of the bar keep the shoe on it.
    for (const e of both) b.block("steel", [pin - 0.13 * k, pin + 0.13 * k], about(l0 + e * 0.072 * k, 0.0075 * k), order(z + w * 0.12 * k, z + w * (slide + 0.018 * k)), 0.002 * k);
    // Set screws of the wedge, and wipers of felt in brass before and behind.
    for (const e of both) {
      nuts(b, [[pin + e * 0.15 * k, l0, z + w * 0.119 * k]], [e, 0, 0], 0.0105 * k, { washer: false, end: 1.6 });
      b.block("brass", order(pin + e * 0.165 * k, pin + e * 0.171 * k), about(l0, 0.06 * k), order(z + w * 0.134 * k, z + w * (slide - 0.004 * k)), 0.001).block("duck", order(pin + e * 0.166 * k, pin + e * 0.17 * k), about(l0, 0.056 * k), order(z + w * 0.15 * k, z + w * (slide - 0.0011)), 0.0005);
    }
  }
  // The pin, with a head on the inside and nut and cotter outside.
  b.shade = 1;
  b.rod("bright", [pin, Y(0.104 * k), z], [pin, Y(-0.096 * k), z], 0.034 * k, 0.034 * k, 24);
  nuts(b, [[pin, Y(-0.092 * k), z]], out, 0.038 * k, { high: 0.5, end: 0.3 });
  b.turned("steel", [pin + 0.13 * k, l0, z], [pin + 0.27 * k, l0, z], [[0, 0.085 * k], [0.12, 0.08 * k], [0.25, 0.07 * k], [0.7, 0.062 * k], [0.72, 0.066 * k], [0.95, 0.066 * k], [1, 0.05 * k]], 26, 1);
  b.cut("worn", "s", about(pin + 0.2 * k, 0.012 * k), [[l0 - 0.006 * k, z - 0.092 * k], [l0 + 0.006 * k, z - 0.092 * k], [l0 + 0.006 * k, z + 0.098 * k], [l0 - 0.006 * k, z + 0.098 * k]], { bevel: 0.002 * k });
  b.rod("steel", [pin + 0.2 * k, l0, z], [pin + (c0 - s0) - (rod - arm) + 0.08 * k, l0, z], 0.033 * k, 0.033 * k, 24);
  const head = f.put(b, q.id + "Crosshead");

  yield;
  // --- Valve gear: strap and rod of the eccentric, and the valve rod in its guide. ---
  b = bench([s0, l0, z]);
  const ye = Y(ecc);
  for (const w of both) b.cut("cast", "l", about(ye, 0.036 * k), [...Array.from({ length: 13 }, (_, i) => { const a = -PI / 2 + (i * PI) / 12; return [s0 + w * (0.004 + (sheave + 0.036 * k) * cos(a)), z + (sheave + 0.036 * k) * sin(a)]; }), ...Array.from({ length: 13 }, (_, i) => { const a = PI / 2 - (i * PI) / 12; return [s0 + w * (0.004 + sheave * cos(a)), z + sheave * sin(a)]; })], { bevel: 0.005 * k });
  for (const w of both) for (const e of both) {
    // The ears of both halves, a liner between them.
    b.block("cast", order(s0 + e * 0.004 * k, s0 + e * 0.034 * k), about(ye, 0.028 * k), order(z + w * (sheave + 0.008 * k), z + w * (sheave + 0.078 * k)), 0.006 * k);
    nuts(b, [[s0 + e * 0.034 * k, ye, z + w * (sheave + 0.055 * k)]], [e, 0, 0], 0.015 * k, { end: 0.7 });
  }
  b.block("cast", [s0 + sheave + 0.02 * k, s0 + sheave + 0.055 * k], about(ye, 0.03 * k), about(z, 0.085 * k), 0.007 * k);
  nuts(b, both.map((w) => [s0 + sheave + 0.055 * k, ye, z + w * 0.066 * k]), [1, 0, 0], 0.0125 * k, { end: 0.7 });
  b.shade = 0.78;
  b.cut("steel", "l", about(ye, 0.013 * k), [[s0 + sheave + 0.02 * k, z - 0.07 * k], [s0 + sheave + 0.16 * k, z - 0.034 * k], [s0 + reach - 0.05 * k, z - 0.018 * k], [s0 + reach - 0.05 * k, z + 0.018 * k], [s0 + sheave + 0.16 * k, z + 0.034 * k], [s0 + sheave + 0.02 * k, z + 0.07 * k]], { bevel: 0.004 * k });
  b.cut("steel", "l", about(ye, 0.02 * k), disc(s0 + reach, z, 0.036 * k, 16), { bevel: 0.004 * k });
  oilCup(b, [s0, ye, z + sheave + 0.075 * k], 0.018 * k);
  const strap = f.put(b, q.id + "Eccentric"), sp = s0 + reach;
  b = bench([sp, l0, z]);
  for (const w of both) b.cut("steel", "l", about(ye + w * 0.031 * k, 0.009 * k), bar([sp, z], [sp + 0.11 * k, z], 0.032 * k, 0.03 * k), { bevel: 0.003 * k });
  b.block("steel", [sp + 0.085 * k, sp + 0.15 * k], about(ye, 0.04 * k), about(z, 0.03 * k), 0.005 * k).rod("worn", [sp, ye - 0.05 * k, z], [sp, ye + 0.05 * k, z], 0.015 * k, 0.015 * k, 12);
  b.rod("steel", [sp + 0.14 * k, ye, z], [chest.s[0] + 0.1 * k, ye, z], 0.017 * k, 0.017 * k, 14);
  // By the lock nut the stroke of the valve is set to the crank.
  nuts(b, [[sp + 0.15 * k, ye, z]], [1, 0, 0], 0.028 * k, { washer: false, end: 0, high: 0.8 });
  const stem = f.put(b, q.id + "ValveRod");
  f.later(q.id + "Guide", () => {
    const c = bench(), s = sp + 0.32 * k;
    // The guide of the valve rod stands on the edge of the bed.
    const flank = min(edge - 0.035 * k, 0.42 * k), g2 = ecc * 1;
    c.cut(paint, "s", about(s, 0.016 * k), [[Y(flank - 0.15 * k), bed + 0.012 * k], [Y(flank), bed + 0.012 * k], [Y(g2 + 0.03 * k), z - 0.09 * k], [Y(g2 + 0.052 * k), z - 0.04 * k], [Y(g2 + 0.052 * k), z + 0.03 * k], [Y(g2 - 0.052 * k), z + 0.03 * k], [Y(g2 - 0.052 * k), z - 0.03 * k], [Y(flank - 0.09 * k), bed + 0.1 * k]], { bevel: 0.004 * k });
    c.cut(paint, "l", about(Y(flank - 0.05 * k), 0.009 * k), [[s - 0.045 * k, bed + 0.01 * k], [s + 0.045 * k, bed + 0.01 * k], [s + 0.012 * k, bed + 0.14 * k], [s - 0.012 * k, bed + 0.14 * k]], { bevel: 0.003 * k });
    skirt(c, paint, "z", bed - 0.002, 1, rounded([[s - 0.055 * k, Y(flank - 0.165 * k)], [s + 0.055 * k, Y(flank - 0.165 * k)], [s + 0.055 * k, Y(flank + 0.005 * k)], [s - 0.055 * k, Y(flank + 0.005 * k)]], 0.015 * k, 2), scaled([[0, 0], [0, 0.016], [-0.006, 0.02]]));
    nuts(c, both.map((w) => [s + w * 0.037 * k, Y(flank - 0.125 * k), bed + 0.018 * k]), [0, 0, 1], 0.0125 * k);
    c.turned("bronze", [s - 0.045 * k, ye, z], [s + 0.045 * k, ye, z], [[0, 0.0175 * k], [0, 0.03 * k], [0.1, 0.034 * k], [0.25, 0.034 * k], [0.26, 0.045 * k], [0.74, 0.045 * k], [0.75, 0.034 * k], [0.9, 0.034 * k], [1, 0.03 * k], [1, 0.0175 * k]], 20);
    // Where the valve rod goes into the chest: a boss, packing, and a gland on two studs.
    c.turned(paint, [a0 + 0.02 * k, ye, z], [a0 - 0.05 * k, ye, z], [[0, 0.085 * k], [0.25, 0.07 * k], [0.5, 0.058 * k], [1, 0.055 * k]], 22, 3).cut("bronze", "s", order(a0 - 0.066 * k, a0 - 0.084 * k), bar([ye - 0.052 * k, z], [ye + 0.052 * k, z], 0.021 * k, 0.021 * k, 7), { bevel: 0.003 * k });
    c.turned("bronze", [a0 - 0.05 * k, ye, z], [a0 - 0.105 * k, ye, z], [[0, 0.032 * k], [0.6, 0.032 * k], [0.62, 0.036 * k], [0.9, 0.03 * k], [1, 0.0175 * k]], 18);
    nuts(c, both.map((w) => [a0 - 0.084 * k, ye + w * 0.052 * k, z]), [-1, 0, 0], 0.0115 * k, { end: 1.8 });
    for (const w of both) c.rod("steel", [a0 - 0.04 * k, ye + w * 0.052 * k, z], [a0 - 0.07 * k, ye + w * 0.052 * k, z], 0.006 * k, 0.006 * k, 6, 0);
    // At the other end a cap over the tail of the rod.
    c.turned(paint, [a1 - 0.02 * k, ye, z], [a1 + 0.065 * k, ye, z], [[0, 0.08 * k], [0.3, 0.062 * k], [0.55, 0.052 * k], [0.8, 0.046 * k], [0.95, 0.032 * k], [1, 0]], 22);
    // Covers, flanges and all their bolts.
    nuts(c, roundOf(c, [c0 - 0.05 * k, l0, z], [-1, 0, 0], lag - 0.062 * k, 12, 0.26), [-1, 0, 0], 0.0155 * k, { end: 0.8 });
    for (const w of both) { const m = [c0 - 0.17 * k, l0, z + w * 0.095 * k]; c.rod("steel", [c0 - 0.1 * k, l0, m[2]], m, 0.01 * k, 0.01 * k, 8, 0); nuts(c, [m], [-1, 0, 0], 0.0175 * k, { end: 2.4 }); }
    const f0 = Y(n1 + 0.0305 * k), f1 = Y(n1 + 0.0555 * k), e = 0.027 * k;
    // The cover of the chest, planed at the rim, with a raised field that stiffens it.
    skirt(c, paint, "l", f0, side, box, [[0.01 * k, 0], [0.01 * k, 0.02 * k], [0.005 * k, 0.025 * k]]);
    const field = rounded([[a0 + 0.075 * k, h0 + 0.075 * k], [a1 - 0.075 * k, h0 + 0.075 * k], [a1 - 0.075 * k, h1 - 0.075 * k], [a0 + 0.075 * k, h1 - 0.075 * k]], 0.045 * k, 4);
    skirt(c, paint, "l", f1, side, field, [[0.008 * k, -0.001], [0.002 * k, 0.004 * k], [-0.004 * k, 0.014 * k], [-0.01 * k, 0.017 * k], [-0.024 * k, 0.017 * k], [-0.034 * k, 0.012 * k], [-0.04 * k, 0.004 * k]]);
    c.block(paint, [a0 + 0.12 * k, a1 - 0.12 * k], YY(n1 + 0.055 * k, n1 + 0.071 * k), about((h0 + h1) / 2, 0.014 * k), 0.005 * k).block(paint, about((a0 + a1) / 2, 0.014 * k), YY(n1 + 0.055 * k, n1 + 0.071 * k), [h0 + 0.12 * k, h1 - 0.12 * k], 0.005 * k);
    const pts = [], n = Math.round((a1 - a0) / (0.13 * k)), m2 = Math.round((h1 - h0) / (0.14 * k));
    for (let i = 0; i <= n; i++) for (const x of [h0 + e, h1 - e]) pts.push([a0 + e + ((a1 - a0 - 2 * e) * i) / n, f1, x]);
    for (let i = 1; i < m2; i++) for (const x of [a0 + e, a1 - e]) pts.push([x, f1, h0 + e + ((h1 - h0 - 2 * e) * i) / m2]);
    nuts(c, pts, into, 0.0135 * k, { end: 0.7, washer: !q.small });
    // A plug to look at the valve through, and a drain cock at the bottom of the chest.
    c.turned("brass", [a0 + 0.1 * k, Y(n0 + thick * 0.45), h1 - 0.014 * k], [a0 + 0.1 * k, Y(n0 + thick * 0.45), h1 + 0.02 * k], [[0, 0.03 * k], [0.3, 0.03 * k], [0.35, 0.02 * k], [1, 0.019 * k]], 6, 3);
    // Bolts that hold the bed down go through ears of the base into the sleepers.
    const ear = (x, y, w) => {
      const o = [x, Y(y + w * 0.035 * k)];
      c.cut(paint, "z", [base, base + 0.034 * k], [[x - 0.048 * k, Y(y - w * 0.03 * k)], [x + 0.048 * k, Y(y - w * 0.03 * k)], ...Array.from({ length: 5 }, (_, i) => { const a = (i * PI) / 4; return [x + 0.04 * k * cos(a), Y(y + w * (0.035 * k + 0.036 * k * sin(a)))]; })], { bevel: 0.004 * k });
      nuts(c, [[...o, base + 0.034 * k]], [0, 0, 1], 0.021 * k, { end: 1.1 });
    };
    const panel = scaled([[0, 0], [-0.0015, 0.011], [-0.008, 0.015]]), along = (from, to, most) => { const n = Math.max(1, Math.round((to - from) / most)); return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n); };
    for (const [y, w, list] of [[edge, 1, along(e0 + 0.12 * k, e2 - 0.12 * k, 0.8 * k)], [low, -1, along(e1 + 0.12 * k, e2 - 0.12 * k, 0.8 * k)]]) {
      for (const x of list) {
        ear(x, y, w);
        c.cut(paint, "s", about(x, 0.011 * k), [[Y(y - w * 0.024 * k), base + 0.03 * k], [Y(y + w * 0.02 * k), base + 0.03 * k], [Y(y + w * 0.004 * k), base + 0.075 * k], [Y(y - w * 0.004 * k), base + 0.15 * k], [Y(y + w * 0.006 * k), base + 0.262 * k], [Y(y - w * 0.024 * k), base + 0.262 * k]], { bevel: 0.003 * k });
      }
      // Between the ribs the side is stiffened by raised fields.
      for (let i = 1; i < list.length; i++) skirt(c, paint, "l", Y(y - w * 0.02 * k), side * w, rounded([[list[i - 1] + 0.055 * k, base + 0.082 * k], [list[i] - 0.055 * k, base + 0.082 * k], [list[i] - 0.055 * k, base + 0.215 * k], [list[i - 1] + 0.055 * k, base + 0.215 * k]], 0.03 * k, 3), panel);
    }
    skirt(c, paint, "s", e2 - 0.02 * k, 1, rounded([[Y(low + 0.07 * k), base + 0.082 * k], [Y(edge - 0.07 * k), base + 0.082 * k], [Y(edge - 0.07 * k), base + 0.215 * k], [Y(low + 0.07 * k), base + 0.215 * k]], 0.03 * k, 3), panel);
    // The sleepers are spiked to the floor beams with drift bolts, and held by iron straps at their ends.
    for (const y of sleepers) {
      const [y0, y1] = y.map(Y).sort((a, b) => a - b), x0 = s0 - 0.6 * k;
      for (const [x, w] of [[x0, 1], [c1 + 0.25 * k, -1]]) {
        const p = x + w * 0.07;
        if (w > 0 && y === sleepers[1]) c.studs("worn", [[p, (y0 + y1) / 2, base]], [0, 0, 1], 0.014, 0.4); else c.studs("worn", both.map((v) => [p, (y0 + y1) / 2 + v * (y1 - y0) * 0.24, base]), [0, 0, 1], 0.014, 0.4);
        // A strap round the end keeps it from splitting.
        c.box("iron", order(x - w * 0.0025, x + w * 0.004), [y0 + 0.02, y1 - 0.02], [base - 0.075, base - 0.035]);
        for (const [q, v] of [[y0, -1], [y1, 1]]) c.box("iron", order(x + w * 0.012, x + w * 0.2), order(q + v * 0.0028, q - v * 0.002), [base - 0.075, base - 0.035]).studs("worn", [0.07, 0.16].map((d) => [x + w * d, q + v * 0.0028, base - 0.055]), [0, v, 0], 0.007, 0.5);
      }
    }
    // Bolts of guides and feet.
    for (const x of gates) {
      nuts(c, both.map((w) => [x, l0 + w * 0.042 * k, z + slide + 0.104 * k]), [0, 0, 1], 0.0135 * k);
      nuts(c, both.flatMap((w) => both.map((v) => [x + v * 0.031 * k, Y(w * 0.25 * k), bed + 0.021 * k])), [0, 0, 1], 0.0125 * k);
    }
    for (const w of both) nuts(c, [g1 - 0.03 * k, g1 - 0.085 * k].map((x, i) => [x, l0 + (i ? -1 : 1) * 0.025 * k, z + w * (slide + (i ? 0.074 : 0.094) * k)]), [0, 0, w], 0.0125 * k, { washer: false });
    for (const [x, w] of [[c0, -1], [c1, 1]]) nuts(c, both.flatMap((h) => both.map((v) => [x - w * 0.085 * k + v * 0.045 * k, Y(h * 0.262 * k), bed + 0.028 * k])), [0, 0, 1], 0.0145 * k);
    for (const x of [g0 + 0.09 * k, g1 - 0.17 * k]) oilCup(c, [x, l0, z + slide + 0.05 * k], 0.021 * k);
    oilCup(c, [s, ye, z + 0.042 * k], 0.013 * k);
    // Screws in the bands, and the clasp that draws each of them tight.
    for (const x of straps) {
      const n = 8, r = lag + 0.0045;
      for (let i = 0; i < n; i++) { const a = 0.2 + (i * 2 * PI) / n, d = [0, cos(a), sin(a)]; c.turned("brass", [x, l0 + r * d[1], z + r * d[2]], [x, l0 + (r + 0.002) * d[1], z + (r + 0.002) * d[2]], [[0, 0.0055], [1, 0.0035]], 8, 3); }
      const a = PI / 2 + side * 0.55, d = [0, cos(a), sin(a)], v = [0, -sin(a), cos(a)], p = (h, y) => [x, l0 + (lag + h) * d[1] + y * v[1], z + (lag + h) * d[2] + y * v[2]];
      for (const e of both) c.rod("brass", p(0, e * 0.012), p(0.022, e * 0.012), 0.012 * k ** 0.5, 0.012 * k ** 0.5, 8);
      c.rod("worn", p(0.014, -0.026), p(0.014, 0.024), 0.0035, 0.0035, 6);
      nuts(c, [p(0.014, 0.018)], v, 0.0065, { washer: false, end: 0.6 });
    }
    // A tray of zinc under the crank, and oil that got away from it.
    const tray = [s0 - R - 0.05, s0 + R + 0.02], tl = YY(-0.25 * k, 0.135 * k), tz = base + 0.004;
    c.shade = 0.8;
    c.box("tin", tray, tl, [tz, tz + 0.006], "oiled");
    for (const x of tray) c.box("tin", about(x, 0.003), tl, [tz - 0.004, tz + 0.045]).rod("tin", [x, tl[0], tz + 0.045], [x, tl[1], tz + 0.045], 0.005, 0.005, 6);
    for (const y of tl) c.box("tin", tray, about(y, 0.003), [tz - 0.004, tz + 0.045]).rod("tin", [tray[0], y, tz + 0.045], [tray[1], y, tz + 0.045], 0.005, 0.005, 6);
    c.shade = 1;
    return c;
  });

  yield;
  // --- Steam: governor, stop valve, oiler, drains, exhaust. ---
  const gy = Y(gov.y), top = chest.z[1], [gs, gz] = [gov.s, gov.z], sk = gov.k;
  f.later(q.id + "Steam", () => {
    const c = bench(), r = 0.052 * k + 0.006, vy = Y(valve.y), low = top + 0.115 * sk;
    c.turned(paint, [gs, gy, top - 0.02 * k], [gs, gy, top + 0.25 * sk], [[0, 0.112 * sk], [0.12, 0.112 * sk], [0.13, 0.108 * sk], [0.145, 0.074 * sk], [0.2, 0.062 * sk], [0.3, 0.07 * sk], [0.4, 0.09 * sk], [0.5, 0.098 * sk], [0.6, 0.095 * sk], [0.72, 0.07 * sk], [0.82, 0.062 * sk], [0.86, 0.07 * sk], [0.87, 0.094 * sk], [1, 0.094 * sk]], 22, 3);
    nuts(c, roundOf(c, [gs, gy, top - 0.02 * k + 0.13 * (0.25 * sk + 0.02 * k)], [0, 0, 1], 0.09 * sk, 6), [0, 0, 1], 0.0125 * sk, { end: 0.8 });
    nuts(c, roundOf(c, [gs, gy, top + 0.25 * sk], [0, 0, 1], 0.074 * sk, 6), [0, 0, 1], 0.0105 * sk, { washer: false });
    // The steam comes down through a cast elbow, and along to the governor.
    const ex = Math.sign(gs - valve.s);
    c.turned("cast", [gs - ex * 0.08 * sk, gy, low], [valve.s, vy, low], [[0, r], [1, r]], 22);
    elbow(c, "cast", [valve.s, vy, low], [ex, 0, 0], [0, 0, 1], r, min(r * 3, (valve.z - r * 3 - low) * 0.9));
    c.turned("cast", [valve.s, vy, low + r * 2], [valve.s, vy, valve.z - r * 2.7], [[0, r], [1, r]], 22);
    c.turned("cast", [gs - ex * 0.075 * sk, gy, low], [gs - ex * 0.135 * sk, gy, low], [[0, r * 1.15], [0.3, r * 1.25], [0.45, r * 1.85], [0.62, r * 1.9], [0.63, r * 1.75], [0.68, r * 1.75], [0.69, r * 1.9], [0.98, r * 1.85], [1, r]], 24);
    nuts(c, roundOf(c, [gs - ex * 0.135 * sk, gy, low], [-ex, 0, 0], r * 1.58, 6), [-ex, 0, 0], r * 0.17, { washer: false });
    stopValve(c, [valve.s, vy, valve.z], [0, 0, 1], valve.out ? out : into, r * 0.95, valve.reach);
    // On top of the cylinder a cup for tallow, with a cock under it.
    const cup = [c0 + (c1 - c0) * 0.32, l0, z + lag - 0.006], w = 0.35 + 0.65 * k, tall = (h) => [cup[0], cup[1], cup[2] + h * w];
    c.turned("brass", cup, tall(0.05), [[0, 0.028 * w], [0.25, 0.028 * w], [0.27, 0.014 * w], [1, 0.012 * w]], 16).turned("brass", [cup[0], l0 - 0.028 * w, cup[2] + 0.05 * w], [cup[0], l0 + 0.028 * w, cup[2] + 0.05 * w], [[0, 0.012 * w], [0.15, 0.017 * w], [0.85, 0.019 * w], [1, 0.012 * w]], 12, 1);
    c.turned("brass", tall(0.062), tall(0.15), [[0, 0.011 * w], [0.12, 0.014 * w], [0.25, 0.034 * w], [0.4, 0.044 * w], [0.85, 0.046 * w], [0.88, 0.05 * w], [0.98, 0.05 * w], [1, 0.044 * w]], 16).turned("brass", tall(0.146), tall(0.185), [[0, 0.043 * w], [0.35, 0.036 * w], [0.6, 0.014 * w], [0.7, 0.012 * w], [0.8, 0.016 * w], [1, 0.006 * w]], 18, 3);
    c.pipe("worn", [[cup[0], l0 + side * -0.026 * w, cup[2] + 0.05 * w], [cup[0], l0 - side * 0.05 * w, cup[2] + 0.052 * w], [cup[0] - 0.07 * w, l0 - side * 0.054 * w, cup[2] + 0.062 * w]], 0.0055 * w, { bend: 0.015, n: 7 });
    // Displacement oiler on the pipe above the valve.
    const o = [valve.s + 0.1 * k + 0.03, vy, valve.z + 0.3 * k];
    c.rod("brass", [valve.s, vy, o[2]], o, 0.009, 0.009, 10);
    c.turned("brass", [o[0], vy, o[2] - 0.085], [o[0], vy, o[2] + 0.1], [[0, 0.008], [0.1, 0.012], [0.16, 0.012], [0.22, 0.026], [0.4, 0.036], [0.58, 0.036], [0.76, 0.024], [0.8, 0.014], [0.9, 0.014], [0.91, 0.02], [1, 0.016]], 18, 3);
    c.rod("steel", [o[0] - 0.026, vy, o[2] + 0.105], [o[0] + 0.026, vy, o[2] + 0.105], 0.005, 0.005, 8);
    // Drain pipes from both ends of the cylinder.
    const cy = q.cocks.y;
    for (const x of [c0 + 0.09 * k, c1 - 0.09 * k]) {
      c.turned("cast", [x, l0, z - lag + 0.03 * k], [x, l0, z - lag - 0.012 * k], [[0, 0.045 * k], [0.7, 0.04 * k], [1, 0.03 * k]], 14, 3);
      c.turned("brass", [x, l0, z - lag + 0.03 * k], [x, l0, z - lag - 0.045 * k], [[0, 0.022 * k], [0.5, 0.024 * k], [0.6, 0.034 * k], [1, 0.034 * k]], 14, 3);
      c.pipe("copper", [[x, l0, z - lag - 0.03 * k], [x, Y(Math.sign(cy) * 0.12 * k), z - lag - 0.035 * k], [x, Y(cy), bed + 0.035 * k], [x, Y(cy + Math.sign(cy) * 0.1 * k), floor + 0.1]], 0.012 * k + 0.002, { bend: 0.05 * k, n: 10 });
      c.turned("brass", [x, Y(cy - Math.sign(cy) * 0.09 * k), bed + 0.045 * k], [x, Y(cy + Math.sign(cy) * 0.02 * k), bed + 0.028 * k], [[0, 0.018 * k], [0.2, 0.028 * k], [0.8, 0.028 * k], [1, 0.018 * k]], 12, 1);
    }
    q.steamMore?.(c, { Y, lag, r });
    return c;
  });

  // The governor itself: a frame, and two balls on hinged arms that fly out.
  b = bench();
  const g = (x) => x * sk, sz = gz + g(0.06), tip = gz + g(0.52), column = [gs, gy];
  b.turned(paint, [...column, top + 0.248 * sk], [...column, sz + g(0.06)], [[0, g(0.05)], [0.2, g(0.034)], [0.7, g(0.034)], [0.72, g(0.05)], [1, g(0.046)]], 18, 3);
  b.rod("iron", [gs, Y(gov.y - 0.02), sz], [gs, Y(gp.y + 0.13 * k), sz], g(0.014), g(0.014), 12);
  b.rod("steel", [...column, sz], [...column, tip + g(0.05)], g(0.011), g(0.011), 10);
  // The bevel gears run in a round case. An arm with a rib carries the far end of their shaft.
  const seat = gp.y - 0.04 * k - 0.028 * sk, my = (d) => Y(gov.y + d), reachY = seat - gov.y;
  b.turned(paint, [gs, my(-g(0.055)), sz], [gs, my(g(0.06)), sz], [[0, g(0.02)], [0.04, g(0.045)], [0.16, g(0.058)], [0.8, g(0.058)], [0.94, g(0.05)], [1, g(0.03)]], 22);
  for (let i = 0; i < 5; i++) { const a = 0.5 + (i * 2 * PI) / 5; b.studs("worn", [[gs + g(0.043) * cos(a), my(-g(0.05)), sz + g(0.043) * sin(a)]], out, g(0.008), 1); }
  b.cut(paint, "s", about(gs, g(0.011)), [[my(g(0.02)), sz - g(0.17)], [my(g(0.02)), sz - g(0.1)], [my(reachY * 0.55), sz - g(0.06)], [Y(seat - g(0.022)), sz - g(0.02)], [Y(seat + g(0.022)), sz - g(0.02)], [Y(seat + g(0.022)), sz - g(0.05)], [my(reachY * 0.6), sz - g(0.1)]], { bevel: g(0.003) });
  b.turned(paint, [gs, Y(seat - g(0.026)), sz], [gs, Y(seat + g(0.026)), sz], [[0, g(0.014)], [0, g(0.03)], [0.1, g(0.034)], [0.9, g(0.034)], [1, g(0.03)], [1, g(0.014)]], 18);
  oilCup(b, [gs, Y(seat), sz + g(0.03)], g(0.012));
  const stand = f.put(b, q.id + "GovernorFrame");
  b = bench([gs, Y(gp.y), sz]);
  for (const dy of [0, 0.095 * k]) b.turned(dy ? "iron" : "worn", [gs, Y(gp.y + dy - 0.04 * k), sz], [gs, Y(gp.y + dy + 0.04 * k), sz], [[0, g(0.014)], [0, gp.to - 0.004], [0.5, gp.to], [1, gp.to - 0.004], [1, g(0.014)]], 22);
  for (let i = 0; i < 4; i++) b.studs("soot", [[gs + gp.to * 0.6 * cos((i * PI) / 2), Y(gp.y + 0.136 * k), sz + gp.to * 0.6 * sin((i * PI) / 2)]], into, gp.to * 0.17, 0.05);
  const spindle = f.put(b, q.id + "GovernorPulley");
  const spin = new T.Group();
  spin.position.set(gs, tip, -gy);
  f.frame.add(spin);
  // The links take hold a little above the balls, so that the sleeve comes to rest on the frame and not in it.
  const L = g(0.24), ballR = g(0.052), HOLD = 0.75, fall = L * 0.824;
  b = bench([gs, gy, tip]);
  b.turned("brass", [...column, tip - g(0.02)], [...column, tip + g(0.085)], [[0, g(0.02)], [0.1, g(0.03)], [0.4, g(0.03)], [0.45, g(0.016)], [0.7, g(0.024)], [0.88, g(0.016)], [1, g(0.004)]], 18, 1);
  b.block("steel", about(gs, g(0.042)), about(gy, g(0.01)), about(tip, g(0.01)), 0.002);
  const cap = f.put(b, q.id + "GovernorCap");
  spin.add(cap);
  cap.position.set(0, 0, 0);
  const armsOut = both.map((w) => {
    const c = bench([0, 0, 0]);
    c.rod("steel", [0, 0, 0], [0, 0, -L], g(0.009), g(0.009), 8).ball(q.ball, [0, 0, -L], ballR, 14).turned("steel", [0, -g(0.013), -L * HOLD], [0, g(0.013), -L * HOLD], [[0, g(0.013)], [1, g(0.013)]], 8, 1).turned("brass", [0, 0, -L - ballR * 0.9], [0, 0, -L - ballR * 1.25], [[0, g(0.016)], [1, g(0.01)]], 10, 1);
    const upper = f.put(c, q.id + "GovernorArm" + w);
    spin.add(upper);
    upper.position.set(w * g(0.035), 0, 0);
    const l = bench([0, 0, 0]);
    l.rod("steel", [0, 0, 0], [0, 0, fall], g(0.007), g(0.007), 7);
    const lower = f.put(l, q.id + "GovernorLink" + w);
    spin.add(lower);
    return { w, upper, lower };
  });
  b = bench([0, 0, 0]);
  b.turned("brass", [0, 0, -g(0.045)], [0, 0, g(0.03)], [[0, g(0.03)], [0.25, g(0.03)], [0.3, g(0.018)], [0.6, g(0.018)], [0.65, g(0.028)], [1, g(0.028)]], 18, 1).block("steel", about(0, g(0.036)), about(0, g(0.008)), about(0, g(0.008)), 0.002);
  const sleeve = f.put(b, q.id + "GovernorSleeve");
  spin.add(sleeve);
  const govBelt = belt(f, q.id + "GovernorBelt", { plane: "s", at: Y(gp.y), wide: 0.062 * k, a: [s0, z, gp.r], b: [gs, sz, gp.to], turn: 1, sag: 0.035, thick: 0.004, joints: 2, shade: 1.2 });

  // Shop around the valve: its hand wheel turns three times from shut to open.
  const vw = [valve.s, Y(valve.y + (valve.out ? -1 : 1) * valve.reach), valve.z], look = valve.out ? out : into;
  b = bench(vw);
  handWheel(b, "castRed", vw, look, valve.wheel, 5);
  const tap = f.put(b, q.id + "Stop");
  f.grab(q.names.throttle, tap, vw, [valve.wheel * 2.3, 0.14, valve.wheel * 2.3]);
  // The small governor looks after itself.
  if (!q.small) f.grab(q.names.governor, stand, [gs, gy, tip - g(0.16)], [g(0.4), g(0.4), g(0.52)]);

  // Cylinder cocks: a lever on the floor, a rod to both.
  const [ls, ll] = q.cocks.lever, lz = floor + 0.09;
  b = bench([ls, ll, lz]);
  stander(b, [ls, ll, lz], q.cocks.high, "l", { thick: 0.007, wide: 0.022 });
  const lever = f.put(b, q.id + "Cocks");
  f.grab(q.names.cocks, lever, [ls, ll, lz + q.cocks.high * 0.62], [0.13, 0.13, q.cocks.high * 0.86]);
  f.later(q.id + "CocksStand", () => {
    const c = bench();
    c.block("iron", about(ls, 0.09), about(ll, 0.035), [floor, floor + 0.022], 0.005).studs("worn", both.map((w) => [ls + w * 0.07, ll, floor + 0.022]), [0, 0, 1], 0.009);
    for (const w of both) c.cut("iron", "l", about(ll + w * 0.019, 0.004), [[ls - 0.03, floor + 0.02], [ls + 0.03, floor + 0.02], [ls + 0.014, lz + 0.012], [ls - 0.014, lz + 0.012]]);
    return c;
  });
  const link = bench([ls, ll, lz + 0.2]), cy = Y(q.cocks.y - Math.sign(q.cocks.y) * 0.035 * k), cz = bed + 0.07 * k;
  link.pipe("steel", [[ls, ll, lz + 0.2], [ls + (c0 - ls) * 0.4, ll, lz + 0.2], [c0 + 0.02 * k, cy, cz], [c1 - 0.05 * k, cy, cz]], 0.008, { bend: 0.06, n: 8 });
  for (const x of [c0 + 0.09 * k, c1 - 0.09 * k]) link.block("worn", about(x, 0.009), about(cy, 0.012), [cz - 0.035 * k, cz + 0.012], 0.002);
  const pull = f.put(link, q.id + "CocksRod");

  yield;
  // --- What is left after a wreck. Made when it happens. ---
  const ruins = {};
  let piston = null;
  const wreck = (what) => {
    const node = new T.Group(), keep = (mesh) => { node.add(mesh); f.fine.push(mesh); return mesh; }, c = bench();
    f.frame.add(node);
    if (what === "head") {
      // The open bore, the studs that held the cover, and the piston inside.
      const B = bore / 2, flat = [c1 + 0.2 * k + 0.12, l0, floor];
      c.open = 3;
      // Darker the deeper one looks.
      const deep = (x) => [c0 + 0.06 * k + (c1 + 0.001 - c0 - 0.06 * k) * x, l0, z];
      for (const [x0, x1, light] of [[0, 0.4, 0.3], [0.4, 0.75, 0.45], [0.75, 1, 0.65]]) { c.shade = light; c.turned("worn", deep(x0), deep(x1), x0 ? [[0, B], [1, B]] : [[0, 0], [0, B], [1, B]], 36); }
      c.shade = 1;
      c.turned("worn", deep(1), [c1 + 0.003, l0, z], [[0, B], [1, B], [1, B + 0.02 * k]], 36);
      c.open = 5;
      for (let i = 0; i < 12; i++) { const a = 0.26 + (i * PI) / 6, y = l0 + (lag - 0.045 * k) * cos(a), h = z + (lag - 0.045 * k) * sin(a), long = 0.012 + 0.055 * k * abs(sin(i * 5.3)); c.rod("steel", [c1 - 0.01, y, h], [c1 + long, y + 0.012 * sin(i * 3), h], 0.0085 * k + 0.002, 0.007 * k, 7); }
      keep(f.put(c, q.id + "Bore"));
      // The cover on the floor, one edge on the sleepers.
      const l = keep(f.put(dome(lid(bench([c1, l0, z]))), q.id + "HeadOff")), up = lag * 0.36;
      l.position.set(flat[0] + lag * 0.92, floor + up + 0.03 * k, -l0);
      l.rotation.set(0, 0, PI / 2 - 0.36);
      // Where there is no room behind the engine it rolled round to the side.
      if (q.headOff) { l.position.set(q.headOff[0], floor + up + 0.01, -q.headOff[1]); l.rotation.set(-0.36, 0, PI / 2); }
      const d = bench();
      // Bolts that would lie in the foot of the exhaust pipe, or under the barrels, are left out.
      for (const i of q.headOff ? [0, 1, 3, 4, 6, 8] : [0, 1, 3, 4, 5, 6, 8]) { const a = i * 2.4, r = lag * (0.75 + 0.5 * abs(sin(i * 7))), s = flat[0] + lag * 0.9 + r * cos(a), y = Y(r * 1.2 * sin(a)); if (s < c1 + 0.27 * k) continue; d.rod("steel", [s, y, floor + 0.012], [s + 0.05 * k * sin(i * 9), y + 0.06 * k * cos(i * 5), floor + 0.014], 0.009 * k + 0.002, 0.009 * k + 0.002, 7).studs("worn", [[s, y, floor + 0.012]], [sin(i * 9), cos(i * 5), 0.1], 0.016 * k, 1); }
      keep(f.put(d, q.id + "Studs"));
      const p = bench([s0 + rod + (c0 - s0) - (rod - arm) + 0.08 * k, l0, z]), [ps] = p.at;
      p.open = 4;
      p.turned("iron", [ps - 0.07 * k, l0, z], [ps + 0.05 * k, l0, z], [[0, 0], [0, B - 0.004], [0.25, B - 0.002], [0.28, B - 0.01], [0.36, B - 0.01], [0.39, B - 0.002], [0.62, B - 0.002], [0.65, B - 0.01], [0.73, B - 0.01], [0.76, B - 0.002], [1, B - 0.004], [1, 0]], 36).turned("worn", [ps + 0.049 * k, l0, z], [ps + 0.1 * k, l0, z], [[0, 0.07 * k], [0.9, 0.065 * k], [1, 0.055 * k], [1, 0]], 6, 3).circle("worn", [ps + 0.05 * k, l0, z], [1, 0, 0], B * 0.68, 6, 0.013 * k, 0.8);
      piston = keep(f.put(p, q.id + "Piston"));
      piston.userData.from = ps - pin;
    } else if (what === "wheel") {
      // A third of the rim is gone, and two of the spokes with it.
      const T0 = (2 * PI) / 3, T1 = (4 * PI) / 3, y0 = w0, y1 = w1, section = [[y0, wr], [y1, wr], [y1, wr - tk * 2.1], [wheel.y + wheel.wide * 0.06, wr - tk * 1.5], [wheel.y + wheel.wide * 0.05, wr - tk * 3.3], [wheel.y - wheel.wide * 0.05, wr - tk * 3.3], [wheel.y - wheel.wide * 0.06, wr - tk * 1.5], [y0, wr - tk * 2.1]];
      const lost = (i) => { const a = ((i + 0.5) * 2 * PI) / q.arms; return a > T0 && a < T1; }, r = bench([s0, l0, z]);
      sector(r, trim, section, [T1 + 0.05, 2 * PI + T0 - 0.08], Math.round(q.round * 0.66), (x, y, h) => [s0 + x, Y(y), z + h]);
      arms(r, trim, at(wheel.y), [0, 1, 0], [shaft * 1.9, wr - tk * 3], q.arms, [wr * 0.052, wr * 0.036], [wr * 0.03, wr * 0.021], 0, 12, (i) => (lost(i) ? 0.24 + 0.2 * (i % 2) : 1));
      r.turned(trim, at(wheel.y - 0.16 * wr / 1.8), at(wheel.y + 0.16 * wr / 1.8), hubShape, 28);
      const broken = onShaft(r, q.id + "RimBroken", turning);
      node.userData.broken = broken;
      // The pieces lie beside the pit, where nobody walks. Arcs rest on both ends.
      const { s: ds, way, y: dy = wheel.y } = q.debris, g = floor + 0.012;
      for (const [far, half, lean, off] of [[0.95 * wr, 0.36, 0, 0], [1.72 * wr, 0.2, 0.32, 0.02]]) {
        const c2 = wr * cos(half), m = ds + way * far, cl = cos(lean), sl = sin(lean);
        sector(c, trim, section, [PI / 2 - half, PI / 2 + half], 10, (x, y, h) => { const e = h - c2 + tk * 2; return [m + way * (x * cl - e * sl), Y(dy + off + (y - wheel.y) * 0.96), g + e * cl + x * sl + wr * sin(half) * sl]; });
      }
      // One spoke in two, crumbs of iron, and planks that split when it all came down.
      const spokes = [[0.35, -0.3, 0.42, 0.4], [1.3, 0.1, 0.62, -0.5]];
      for (const [far, across, long, turn] of spokes) c.turned(trim, [ds + way * far * wr, Y(dy + across * wheel.wide), g + 0.03 * wr], [ds + way * (far * wr + long * wr * cos(turn)), Y(dy + across * wheel.wide + long * wheel.wide * 0.7 * sin(turn)), g + 0.03 * wr], [[0, 0.01], [0.02, wr * 0.03], [0.5, wr * 0.028], [0.97, wr * 0.024], [1, 0.008]], 10, 1);
      let seed = 11;
      const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 26; i++) c.lump(i % 3 ? "steel" : "iron", [ds + way * wr * (0.05 + 1.9 * chance()), Y(dy + (chance() - 0.5) * wheel.wide * 1.05), g + 0.01], 0.012 + 0.03 * chance() * wr / 1.8, chance);
      const hole = [], edge = ds + way * 0.02;
      for (let i = 0; i < 9; i++) hole.push([edge + way * (i % 8 ? (0.12 + 0.17 * chance()) * wr / 1.2 : 0), Y(dy + wheel.wide * (-0.42 + 0.105 * i)), floor + 0.01]);
      c.open = 1;
      c.face("soot", ...hole);
      c.open = 5;
      for (let i = 0; i < 15; i++) {
        const y = Y(dy + wheel.wide * (chance() - 0.5) * 0.95), a = edge + way * (0.05 + 0.32 * chance()) * wr / 1.2, long = 0.12 + 0.24 * chance(), w = 0.012 + 0.025 * chance(), high = 0.04 + 0.18 * chance(), tip = [a - way * long, y + (chance() - 0.5) * 0.09, floor + high];
        for (const h of [0, 0.02]) c.face(i % 3 ? "split" : "oak", [a, y - w, floor + h], [a, y + w, floor + h], [tip[0], tip[1], tip[2] + h * 0.5]);
        for (const e of both) c.face("split", [a, y + e * w, floor], [a, y + e * w, floor + 0.02], [tip[0], tip[1], tip[2] + 0.01], tip);
      }
      q.fallen(c, ribbon);
      keep(f.put(c, q.id + "Pieces"));
    }
    f.frame.updateMatrixWorld(true);
    return node;
  };
  const ruined = (what) => {
    if (what) ruins[what] ??= wreck(what);
    for (const key in ruins) { const node = ruins[key]; node.visible = key === what; if (node.userData.broken) node.userData.broken.visible = key === what; }
    cover.visible = what !== "head";
    rim.visible = what !== "wheel";
  };

  let was = null, mine = 0; // where the belt of the governor lies: 0 on its pulley, 1 beside it
  const cosE = cos(LEAD), sinE = sin(LEAD);
  const nodes = { turning, rim, rodMesh, head, strap, stem, tap, lever };
  return {
    nodes, Y, lag, R, spotAt: { cylinder: [c0, l0, z], wheel: [s0, Y(wheel.y), z], cocks: [c0 + 0.09 * k, c1 - 0.09 * k].map((x) => [x, Y(q.cocks.y + Math.sign(q.cocks.y) * 0.1 * k), floor + 0.12]), governor: [gs, gy, tip] },
    show(state, ctl, ease, what = null) {
      if (what !== was) ruined((was = what));
      const a = state.theta, u = arm * cos(a), v = arm * sin(a);
      turning.rotation.z = a;
      rodMesh.position.set(s0 + u, z + v, -l0);
      const ahead = sqrt(rod * rod - v * v);
      rodMesh.rotation.z = atan2(-v, ahead);
      head.position.x = s0 + u + ahead;
      if (what === "head") piston.position.x = head.position.x + piston.userData.from;
      const eu = throwE * (cos(a) * cosE - sin(a) * sinE), ev = throwE * (sin(a) * cosE + cos(a) * sinE), er = sqrt(reach * reach - ev * ev);
      strap.position.set(s0 + eu, z + ev, -l0);
      strap.rotation.z = atan2(-ev, er);
      stem.position.x = s0 + eu + er;
      // The balls fly out with the speed and draw the sleeve up.
      const on = ctl[q.names.governor] ?? 1, lift = state.governor?.lift ?? 0, w = 0.36 + 0.6 * lift, x = g(0.035) + L * HOLD * sin(w), low = L * HOLD * cos(w);
      mine += ((on ? 0 : 1) - mine) * ease * 0.4;
      spin.rotation.y = state.governor?.theta ?? 0;
      const drop = sqrt(max(0, fall * fall - (x - g(0.03)) ** 2));
      for (const o of armsOut) {
        o.upper.rotation.z = o.w * w;
        o.lower.position.set(o.w * g(0.03), -low - drop + g(0.0), 0);
        o.lower.rotation.z = -o.w * atan2(x - g(0.03), drop);
      }
      sleeve.position.y = -low - drop;
      spindle.rotation.z = (a * gp.r) / gp.to;
      govBelt.show(a * gp.r, side * 0.095 * k * mine);
      const t = ctl[q.names.throttle] ?? 0;
      tap.rotation.z += (t * 14 * (valve.out ? side : -side) - tap.rotation.z) * ease;
      lever.rotation.z += ((ctl[q.names.cocks] ? -0.3 : 0.22) - lever.rotation.z) * ease;
      pull.position.x = ls - 0.2 * sin(lever.rotation.z);
    },
  };
}
