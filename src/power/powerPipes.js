import { boilers, boiler as B, engine, exhaust, heater, main, well } from "./powerPlan.js";
import { about, bench, both, flange, handWheel, nuts, roundOf, three } from "../mill/millParts.js";
import { elbow, stopValve } from "../mill/millIron.js";
import { bar, disc, rect } from "../machinery/workshop.js";
import { FEED, dice, globeAt, rivets } from "./powerFront.js";
// Everything that carries steam, spent steam and water between the machines: the header over
// the domes, the main through the fire wall to both engines, the exhaust to the heater and up
// through the roof, and the feed from the pumps to the boilers. The points where the engines
// join are in powerPlan.js. How the pipes run between is ours. The exhaust and the suction lie
// in trenches under iron plates, as they would cross the floor where people walk.
const { PI, cos, sin, max, sqrt, hypot } = Math;
const [HS, HZ] = [B.header.s, B.header.z], MZ = main.z, LAG = main.r + 0.05, MS = main.s, [WALL0, WALL1] = [62.45, 62.85];
export const TURN = { s: 60.2, l: -0.55, z: 0.85 }; // the changeover valve of the exhaust
export const COLD = { s: 61.0, z: 2.1, l: [-3.42, 1.1] }, HOT = { s: 61.42, z: 2.11, r: 0.035, out: -6.35, high: 2.86 }; // feed before and after the heater, over the rail of the fire door
const RISE = [63.3, heater.at[1]], HIGH = 11.13 + 1.5; // the exhaust pipe, to so far over the roof
const E = [1, 0, 0], W = [-1, 0, 0], UPW = [0, 0, 1], DOWN = [0, 0, -1];

// A pipe in felt and canvas, with bands of tin round it.
export function lagged(c, points, r, { bend = 0.16, every = 0.6, n = r > 0.12 ? 16 : r > 0.07 ? 12 : 10 } = {}) {
  c.pipe("duck", points, r, { bend, n });
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], d = points[i + 1].map((x, j) => x - a[j]), long = hypot(...d), from = i ? bend : 0.03, to = long - (i < points.length - 2 ? bend : 0.03), m = max(1, Math.round((to - from) / every));
    if (to - from < 0.12) continue;
    for (let k = 0; k <= m; k++) { const x = from + ((to - from) * k) / m, at = (q) => a.map((y, j) => y + (d[j] / long) * q); c.turned("tin", at(x - 0.011), at(x + 0.011), [[0, r + 0.003], [1, r + 0.003]], n); }
  }
  return c;
}
// Plates over a trench, along s or l, each a little out of line.
export function trench(c, axis, at, [a, z], wide = 0.42) {
  const n = max(1, Math.round((z - a) / 0.8)), was = c.shade;
  for (let i = 0; i < n; i++) {
    const p = [a + ((z - a) * i) / n + 0.004, a + ((z - a) * (i + 1)) / n - 0.004], q = about(at, wide / 2), up = 0.01 + 0.004 * dice(i, at), put = (x, y) => (axis === "s" ? [x, y, up + 0.001] : [y, x, up + 0.001]);
    c.shade = 0.75 + 0.3 * dice(i + 3, at);
    c.block("worn", axis === "s" ? p : q, axis === "s" ? q : p, [0, up], 0.003);
    // A pattern cast on it, so that nobody slips.
    c.shade *= 1.2;
    for (let x = p[0] + 0.05, j = 0; x < p[1] - 0.07; x += 0.078, j++) for (let y = at - wide / 2 + 0.05, m = j; y < at + wide / 2 - 0.03; y += 0.078, m++) { const d = m % 2 ? 1 : -1, o = [[0.024, d * 0.024], [-d * 0.006, 0.006], [-0.024, -d * 0.024], [d * 0.006, -0.006]].map(([e, g]) => put(x + e, y + g)); c.face("worn", ...(axis === "s" ? o : o.reverse())); }
    for (const k of both) c.face("soot", ...disc(0, 0, 0.013, 8).map(([x, y]) => { const m = k > 0 ? p[1] - 0.06 : p[0] + 0.06, o = put(m + x, at + y); return [o[0], o[1], up + 0.0012]; }));
  }
  c.shade = was;
  return c;
}
// A strap round a pipe on a rod from above.
const hanger = (c, [s, l, z], r, top, axis) => {
  c.turned("iron", axis === "s" ? [s - 0.022, l, z] : [s, l - 0.022, z], axis === "s" ? [s + 0.022, l, z] : [s, l + 0.022, z], [[0, r + 0.002], [0, r + 0.007], [1, r + 0.007], [1, r + 0.002]], 20);
  c.rod("iron", [s, l, z + r], [s, l, top], 0.0085, 0.0085, 7).turned("worn", [s, l, z + r + 0.02], [s, l, z + r + 0.05], [[0, 0], [0, 0.019], [1, 0.019], [1, 0]], 6);
};
// Where a pipe goes through a wall.
const rose = (c, [s, l, z], r, way, axis = "s") => { const p = (x) => (axis === "s" ? [s + way * x, l, z] : [s, l + way * x, z]); c.turned("cast", p(0), p(0.022), [[0, r + 0.07], [0.6, r + 0.07], [1, r + 0.05], [1, r]], 26); };

export function pipes(kit, f, { all }) {
  // --- From every dome a bend up and over into the header, which gives when the heat stretches it. ---
  let b = bench([0, 0, 0], 5);
  const ds = B.dome.s, top = 4.35, valve = 0.55;
  lagged(b, [[ds, 0, 3.62], [ds, 0, top], [ds, valve - 0.19, top]], 0.085, { bend: 0.2, every: 0.5 });
  lagged(b, [[ds, valve + 0.19, top], [ds, 1.0, top], [HS, 1.0, top], [HS, 1.0, HZ + 0.12]], 0.085, { bend: 0.2, every: 0.5 });
  // Seen from the floor these valves are far off, so they are drawn with less.
  b.turned("cast", [ds, valve - 0.2, top], [ds, valve + 0.2, top], [[0, 0.06], [0, 0.115], [0.09, 0.115], [0.1, 0.075], [0.2, 0.068], [0.35, 0.1], [0.65, 0.1], [0.8, 0.068], [0.9, 0.075], [0.91, 0.115], [1, 0.115], [1, 0.06]], 14).turned("cast", [ds, valve, top], [ds + 0.19, valve, top], [[0, 0.075], [0.6, 0.075], [0.66, 0.1], [0.9, 0.1], [0.92, 0.05], [1, 0.045]], 12, 3).rod("steel", [ds + 0.18, valve, top], [ds + 0.38, valve, top], 0.013, 0.013, 8);
  for (const k of both) b.cut("cast", "l", about(valve + k * 0.055, 0.008), rect(ds + 0.17, ds + 0.33, top - 0.012, top + 0.012));
  b.block("bronze", about(ds + 0.33, 0.015), about(valve, 0.068), about(top, 0.022), 0.005);
  b.turned("cast", [ds, 0, 3.56], [ds, 0, 3.64], [[0, 0.12], [0.45, 0.12], [0.5, 0.115], [0.55, 0.12], [1, 0.12], [1, 0.085]], 18);
  const bends = b;
  f.jobs.push(() => f.fine.push(all(bends, "steamBends")));

  b = bench([0, 0, 0], 5);
  const ends = [boilers[4].l + 0.8, boilers[0].l + 1.24];
  lagged(b, [[HS, ends[0] + 0.16, HZ], [HS, ends[1] - 0.16, HZ]], 0.155, { every: 0.75 });
  for (const [l, k] of [[ends[0], -1], [ends[1], 1]]) b.turned("cast", [HS, l - k * 0.17, HZ], [HS, l + k * 0.045, HZ], [[0, 0.15], [0.65, 0.15], [0.66, 0.19], [0.82, 0.19], [0.83, 0.183], [0.85, 0.19], [1, 0.185], [1, 0]], 22);
  // The main leaves it in the middle, takes a loop for the same reason, and goes down behind.
  lagged(b, [[HS - 0.1, 0, HZ], [66.5, 0, HZ], [66.5, 0, 4.85], [65.4, 0, 4.85], [65.4, 0, HZ], [64.05, 0, HZ], [64.05, 0, MZ], [MS, 0, MZ]], LAG, { bend: 0.32, every: 0.7 });
  // Through the wall it parts for the two engines.
  for (const w of both) {
    const stop = w * 1.35, axis = w * engine.axis, s = engine.throttle[0];
    lagged(b, [[MS, 0, MZ], [MS, stop - w * 0.41, MZ]], LAG, { every: 0.7 });
    lagged(b, [[MS, stop + w * 0.41, MZ], [MS, axis, MZ], [s + 0.36, axis, MZ]], LAG, { bend: 0.34, every: 0.7 });
    elbow(b, "cast", [s, axis, MZ], E, DOWN, main.r * 0.78, 0.31);
    stopValve(b, [MS, stop, MZ], [0, 1, 0], W, main.r, 0.62);
    handWheel(b, "castRed", [MS - 0.62, stop, MZ], W, 0.17, 5);
  }
  f.put(b, "steamMain");

  // --- The exhaust: up from the trench into a valve that sends it to the heater or past it. ---
  b = bench([0, 0, 0], 5);
  const { s: ts, l: tl } = TURN, r = exhaust.r, [hs, hl] = heater.at, hr = heater.r;
  b.turned("cast", [ts, tl, 0], [ts, tl, 1.14], [[0, r + 0.09], [0.03, r + 0.09], [0.035, r + 0.02], [0.2, r + 0.03], [0.28, r + 0.085], [0.72, r + 0.085], [0.8, r + 0.02], [0.93, r + 0.01], [0.935, r + 0.085], [1, r + 0.085], [1, 0]], 28);
  b.turned("cast", [ts, tl + 0.1, 0.55], [ts, tl + 0.36, 0.55], [[0, r + 0.04], [0.7, r + 0.01], [0.75, r + 0.085], [1, r + 0.085], [1, 0]], 24);
  lagged(b, [[ts, tl + 0.36, 0.55], [ts, hl, 0.55], [hs - hr - 0.06, hl, 0.55]], r + 0.03, { bend: 0.26, every: 0.6 });
  b.pipe("cast", [[ts, tl, 1.14], [ts, tl, 2.28], [RISE[0], tl, 2.28], [RISE[0], RISE[1], 2.28]], r, { bend: 0.24, n: 18 });
  b.pipe("cast", [[hs, hl, heater.high - 0.04], [hs, hl, 2.88], [RISE[0], hl, 2.88]], r, { bend: 0.24, n: 18 });
  b.turned("cast", [...RISE, 2.09], [...RISE, HIGH], [[0, 0], [0, r + 0.05], [0.004, r + 0.05], [0.004, r], [1, r], [1, r - 0.01]], 20);
  // The heater: a tall shell of plate between two cast heads, on a foot.
  const at = (z) => [hs, hl, z];
  b.turned("cast", at(0), at(0.42), [[0, hr + 0.06], [0.08, hr + 0.06], [0.1, hr - 0.02], [0.5, hr - 0.05], [0.8, hr - 0.02], [0.82, hr + 0.05], [0.91, hr + 0.05], [0.915, hr + 0.043], [0.93, hr + 0.05], [1, hr + 0.05], [1, hr]], 40);
  b.turned("jacket", at(0.4), at(2.16), [[0, hr], [1, hr]], 40);
  b.turned("cast", at(2.14), at(heater.high), [[0, hr], [0, hr + 0.05], [0.1, hr + 0.05], [0.12, hr + 0.043], [0.14, hr + 0.05], [0.25, hr + 0.05], [0.27, hr - 0.02], [0.55, hr * 0.78], [0.8, hr * 0.42], [0.82, 0.21], [1, 0.21], [1, 0]], 40);
  for (const z of [0.72, 1.28, 1.84]) b.turned("brass", at(z - 0.02), at(z + 0.02), [[0, hr], [0.1, hr + 0.005], [0.9, hr + 0.005], [1, hr]], 40);
  f.put(b, "exhaust");

  // --- The lever of that valve. ---
  const pivot = [ts - r - 0.12, tl, TURN.z];
  b = bench(pivot, 6);
  b.cut("bright", "s", about(pivot[0], 0.009), bar([tl, TURN.z], [tl, TURN.z + 0.42], 0.034, 0.016, 7), { bevel: 0.003 }).turned("worn", [pivot[0] - 0.02, tl, TURN.z], [pivot[0] + 0.015, tl, TURN.z], [[0, 0], [0, 0.026], [1, 0.026]], 6).turned("ash", [pivot[0], tl, TURN.z + 0.4], [pivot[0], tl, TURN.z + 0.58], [[0, 0.015], [0.12, 0.02], [0.5, 0.025], [0.86, 0.021], [1, 0.01]], 12, 1);
  const lever = f.put(b, "heaterLever");
  f.grab("heater", lever, [pivot[0], tl, TURN.z + 0.34], [0.16, 0.36, 0.56]);

  f.later("pipeWork", () => {
    const c = bench([0, 0, 0], 5);
    // Trestles carry the header over the boards.
    for (const l of [-4.15, -1.0, 2.35, 4.72, 6.4, 7.7]) {
      for (const k of both) c.cut("cast", "l", about(l, 0.016), bar([HS + k * 0.3, B.top + 0.05], [HS + k * 0.11, HZ - 0.14], 0.028, 0.022, 4), { bevel: 0.003 });
      c.block("cast", about(HS, 0.36), about(l, 0.05), [B.top + 0.03, B.top + 0.052], 0.005).block("cast", about(HS, 0.2), about(l, 0.022), about(3.45, 0.018), 0.004);
      c.turned("cast", [HS, l - 0.03, HZ], [HS, l + 0.03, HZ], [[0, 0.157], [0, 0.168], [1, 0.168], [1, 0.157]], 24);
    }
    for (const s of [67.0, 64.9]) for (const k of both) c.cut("cast", "s", about(s, 0.016), bar([k * 0.32, B.top + 0.05], [k * 0.12, HZ - 0.15], 0.028, 0.022, 4), { bevel: 0.003 });
    for (const s of [67.0, 64.9]) c.block("cast", about(s, 0.05), [-0.36, 0.36], [B.top + 0.03, B.top + 0.052], 0.005).turned("cast", [s - 0.03, 0, HZ], [s + 0.03, 0, HZ], [[0, LAG + 0.002], [0, LAG + 0.013], [1, LAG + 0.013], [1, LAG + 0.002]], 24);
    // Hangers under the car floor.
    hanger(c, [61.6, 0, MZ], LAG, 3.4, "s");
    for (const w of both) { for (const l of [2.35, 4.5, 6.4]) hanger(c, [MS, w * l, MZ], LAG, 3.4, "l"); for (const s of [59.4, 57.7]) hanger(c, [s, w * engine.axis, MZ], LAG, 3.4, "s"); }
    for (const l of [-3.0, -0.95, 0.6]) hanger(c, [COLD.s, l, COLD.z], HOT.r, 3.4, "l");
    for (const l of [-6.1, -4.6, -1.2, 0.6]) hanger(c, [HOT.s, l, HOT.z], HOT.r + 0.02, 3.4, "l");
    hanger(c, [61.9, hl, 2.88], r, 3.4, "s"); hanger(c, [61.5, tl, 2.28], r, 3.4, "s");
    for (const [s, way] of [[WALL0, -1], [WALL1, 1]]) { rose(c, [s, 0, MZ], LAG, way); rose(c, [s, tl, 2.28], r, way); rose(c, [s, hl, 2.88], r, way); rose(c, [s, HOT.out, HOT.high], HOT.r + 0.02, way); }
    // Where the condensed water of the main collects: a pocket, a strainer and a trap with a float.
    c.turned("cast", [64.05, 0, MZ - 0.12], [64.05, 0, 2.2], [[0, 0.1], [0.75, 0.1], [0.76, 0.15], [0.93, 0.15], [1, 0.1], [1, 0]], 20);
    const trap = [64.2, -1.18];
    c.pipe("iron", [[64.05, 0, 2.22], [64.05, 0, 2.12], [64.05, trap[1], 2.1], [trap[0], trap[1], 2.1], [trap[0], trap[1], 0.42]], 0.017, { bend: 0.06, n: 8 });
    c.turned("cast", [...trap, 0.12], [...trap, 0.42], [[0, 0.1], [0.05, 0.12], [0.7, 0.12], [0.72, 0.15], [0.82, 0.15], [0.84, 0.145], [0.86, 0.15], [0.95, 0.15], [1, 0.05], [1, 0]], 22, 2).circle("worn", [...trap, 0.405], UPW, 0.133, 6, 0.01, 0.8);
    for (let i = 0; i < 3; i++) { const a = (i * 2 * PI) / 3; c.rod("cast", [trap[0] + 0.09 * cos(a), trap[1] + 0.09 * sin(a), 0], [trap[0] + 0.08 * cos(a), trap[1] + 0.08 * sin(a), 0.14], 0.014, 0.018, 7); }
    c.pipe("iron", [[trap[0] - 0.11, trap[1], 0.2], [trap[0] - 0.24, trap[1], 0.2], [trap[0] - 0.24, trap[1], 0]], 0.014, { bend: 0.04, n: 7 });
    globeAt(c, [trap[0], trap[1], 1.35], UPW, W, 0.017, 0.1);
    // Flanges on the main where the lagging stops, and on the exhaust.
    for (const w of both) flange(c, "cast", [MS, w * 0.62, MZ], [0, 1, 0], main.r);
    for (const z of [4.4, 6.9, 9.4]) flange(c, "cast", [...RISE, z], UPW, r);
    for (const p of [[62.05, hl, 2.88], [61.1, tl, 2.28], [ts, tl, 1.75], [hs, hl, 2.66]]) flange(c, "cast", p, p[2] < 2 || p[2] === 2.66 ? UPW : E, r);
    flange(c, "cast", [RISE[0], 0.95, 2.28], [0, 1, 0], r);
    c.turned("cast", [...RISE, 2.12], [...RISE, 2.44], [[0, r], [0.05, r + 0.025], [0.95, r + 0.025], [1, r]], 20).turned("cast", [...RISE, 2.7], [...RISE, 3.06], [[0, r], [0.05, r + 0.025], [0.95, r + 0.025], [1, r]], 20);
    c.pipe("iron", [[...RISE, 2.1], [...RISE, 2.05], [RISE[0] - 0.36, RISE[1], 2.05], [RISE[0] - 0.36, RISE[1], 0]], 0.015, { bend: 0.05, n: 7 });
    // It is held to the fire wall, and leaves through a collar of tin.
    for (const z of [3.7, 6.2, 8.8]) c.block("iron", [WALL1, RISE[0]], about(RISE[1] + r + 0.012, 0.006), about(z, 0.03), 0.002).block("iron", [WALL1, RISE[0]], about(RISE[1] - r - 0.012, 0.006), about(z, 0.03), 0.002).turned("iron", [...RISE, z - 0.03], [...RISE, z + 0.03], [[0, r + 0.002], [0, r + 0.012], [1, r + 0.012], [1, r + 0.002]], 20);
    c.turned("tin", [...RISE, 11.0], [...RISE, 11.4], [[0, 0.46], [0.4, 0.24], [1, r + 0.01]], 22).turned("tin", [...RISE, HIGH - 0.12], [...RISE, HIGH], [[0, r + 0.002], [0.1, r + 0.02], [0.9, r + 0.02], [1, r + 0.002]], 20);
    // The stubs under the cylinders, and the trenches that lead from there.
    for (const w of both) {
      const p = [engine.throttle[0], w * engine.axis];
      c.turned("cast", [...p, -0.03], [...p, exhaust.z], [[0, r], [0.12, r], [0.12, r + 0.1], [0.2, r + 0.1], [0.22, r + 0.02], [0.85, r + 0.02], [0.87, r + 0.09], [1, r + 0.09], [1, r - 0.01], [0.3, r - 0.01]], 26);
      nuts(c, roundOf(c, [...p, exhaust.z - 0.032], DOWN, r + 0.06, 8), DOWN, 0.013, { washer: false });
      trench(c, "s", w * engine.axis, [56.95, 58.34]);
    }
    trench(c, "l", 58.55, [-7.41, tl - 0.21]); trench(c, "l", 58.55, [tl + 0.21, 7.41]); trench(c, "s", tl, [58.34, ts - 0.24]);
    // The heater: bolts of its heads, rivets, a glass and a cock to drain it.
    for (const [z, k] of [[0.42, 1], [2.25, 1]]) nuts(c, roundOf(c, at(z), [0, 0, k], hr + 0.022, 20), [0, 0, k], 0.014, { washer: false });
    for (const a of [0.9, 2.5]) for (let z = 0.5; z < 2.1; z += 0.075) for (const d of both) rivets(c, "iron", [[hs + hr * cos(a + d * 0.05), hl + hr * sin(a + d * 0.05), z + (d > 0 ? 0.037 : 0)]], [cos(a), sin(a), 0], 0.0115);
    c.turned("cast", [hs - hr - 0.09, hl, 0.55], [hs - hr + 0.03, hl, 0.55], [[0, r + 0.085], [0.35, r + 0.085], [0.4, r + 0.03], [1, r + 0.06]], 24);
    c.pipe("iron", [[hs - 0.2, hl - hr - 0.02, 0.47], [hs - 0.2, hl - hr - 0.12, 0.47], [hs - 0.2, hl - hr - 0.12, 0]], 0.017, { bend: 0.05, n: 8 });
    // Feed: cold in at the foot of the heater, hot out at its shoulder.
    c.pipe("iron", [[COLD.s, COLD.l[0], COLD.z], [COLD.s, COLD.l[1], COLD.z], [COLD.s, COLD.l[1], 0.62], [hs, COLD.l[1], 0.62], [hs, hl - hr + 0.03, 0.62]], HOT.r, { bend: 0.09, n: 12 });
    c.turned("cast", [hs, hl - hr - 0.05, 0.62], [hs, hl - hr + 0.02, 0.62], [[0, 0.07], [0.45, 0.07], [0.5, 0.05], [1, 0.07]], 14);
    const spot = sqrt(hr * hr - (HOT.s - hs) ** 2);
    c.turned("cast", [HOT.s, hl - spot - 0.05, HOT.z], [HOT.s, hl - spot + 0.04, HOT.z], [[0, 0.07], [0.45, 0.07], [0.5, 0.05], [1, 0.07]], 14);
    lagged(c, [[HOT.s, hl - spot - 0.05, HOT.z], [HOT.s, HOT.out, HOT.z], [HOT.s, HOT.out, HOT.high], [63.15, HOT.out, HOT.high], [63.15, B.settings[1].l[0] - 0.16, HOT.high], [63.15, B.settings[1].l[0] - 0.16, 2.42], [FEED.s, B.settings[1].l[0] - 0.16, 2.42], [FEED.s, B.settings[1].l[0] - 0.16, FEED.main], [FEED.s, B.settings[1].l[0] + 0.2, FEED.main]], HOT.r + 0.02, { bend: 0.12, every: 0.8 });
    c.pipe("iron", [[FEED.s, B.settings[1].l[0] + 0.2, FEED.main], [FEED.s, boilers[0].l + FEED.drop + 0.06, FEED.main]], HOT.r, { n: 12 });
    for (let l = -6.0; l < 8.4; l += 1.9) c.turned("cast", [FEED.s, l - 0.045, FEED.main], [FEED.s, l + 0.045, FEED.main], [[0, HOT.r], [0.05, HOT.r + 0.009], [0.95, HOT.r + 0.009], [1, HOT.r]], 12);
    for (const s of [65.7, 67.25, 69.2, 71.05]) c.block("iron", about(s, 0.02), [B.settings[1].l[0] - 0.24, B.settings[1].l[0]], [2.345, 2.36], 0.003).cut("iron", "s", about(s, 0.006), [[B.settings[1].l[0], 2.345], [B.settings[1].l[0] - 0.2, 2.345], [B.settings[1].l[0], 2.14]]);
    // Blow-off: from the back of each boiler under the floor, and out to the gutter of Pine Street.
    for (const { l } of boilers) {
      c.pipe("iron", [[B.rear + 0.05, l - 0.72, 0.3], [63.78, l - 0.72, 0.3], [63.78, l - 0.72, 0]], 0.032, { bend: 0.08, n: 10 });
      c.turned("cast", [B.rear - 0.012, l - 0.72, 0.3], [B.rear - 0.03, l - 0.72, 0.3], [[0, 0.075], [1, 0.07], [1, 0.03]], 14).turned("cast", [63.78, l - 0.72, 0.012], [63.78, l - 0.72, 0.03], [[0, 0.075], [1, 0.07], [1, 0.03]], 14);
    }
    trench(c, "l", 63.5, [-8.75, 7.2], 0.36);
    c.pipe("iron", [[63.6, -9.1, 0.42], [63.6, -9.36, 0.42], [63.6, -9.4, 0.3]], 0.05, { bend: 0.06, n: 12 }).turned("cast", [63.6, -9.2, 0.42], [63.6, -9.225, 0.42], [[0, 0.12], [0.6, 0.12], [1, 0.1], [1, 0.05]], 18);
    return c;
  });

  // --- The well: a curb of plank with a lid, and the pipe that goes down through it. ---
  f.later("well", () => {
    const c = bench([0, 0, 0], 5), [s, l] = well.at, a = 0.44, h = 0.13;
    for (const k of both) c.block("board", about(s, a), about(l + k * (a - 0.03), 0.03), [0, h], 0.006).block("board", about(s + k * (a - 0.03), 0.03), about(l, a - 0.062), [0, h], 0.006);
    for (let i = 0; i < 5; i++) { c.shade = 0.75 + 0.5 * dice(i, 4); const x = l - a + 0.01 + i * 0.172; if (i < 4) c.block("board", about(s, a + 0.02), [x, x + 0.166], [h, h + 0.032], 0.005); else c.block("board", [s - a - 0.02, s + 0.08], [x, x + 0.166], [h, h + 0.032], 0.005); }
    c.shade = 1;
    for (const k of both) c.block("iron", about(s + k * 0.3, 0.02), [l - 0.4, l + 0.24], [h + 0.032, h + 0.038], 0.002);
    c.ring("worn", [s, l - 0.22, h + 0.04], UPW, 0.05, 0.007, 18, 6);
    c.pipe("iron", [[s + 0.24, l + 0.335, -0.02], [s + 0.24, l + 0.335, 0.36], [s + 0.62, l + 0.335, 0.36], [s + 0.62, l + 0.335, 0]], 0.0635, { bend: 0.14, n: 16 });
    for (const [x, k] of [[0.62, 0.012]]) c.turned("cast", [s + x, l + 0.335, k], [s + x, l + 0.335, k + 0.03], [[0, 0.13], [0.7, 0.13], [1, 0.1], [1, 0.063]], 18);
    trench(c, "s", l + 0.335, [s + 0.75, 60.3], 0.34); trench(c, "l", 60.13, [l + 0.51, -6.25], 0.34);
    return c;
  });
  return {
    places: { exhaust: three([...RISE, HIGH]), heater: three([hs, hl, 1.4]), header: three([HS, 0, HZ]), well: three([...well.at, 0.2]), blowoff: three([63.6, -9.42, 0.28]) },
    show(power, time, dt, ease) { lever.rotation.x += ((power.ctl.heater ? -0.5 : 0.5) - lever.rotation.x) * ease * 0.7; },
  };
}
