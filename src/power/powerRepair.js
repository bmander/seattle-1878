import { inner, stores, tracks, UP } from "./powerPlan.js";
import { apart, RAIL } from "./powerCars.js";
import { pulley } from "../mill/millParts.js";
import { PI, TAU, about, armature, barrel, both, broom, bucket, chain, chance, coat, coil, cos, crate, floor, gearWheel, hammer, handWheel, hat, lantern, less, lying, make, max, min, mix, oilCan, order, pail, paintPot, pin, round, sheet, shelf, shelves, sin, slab, spanner, spike, spool, stick, stove, sum, tin, toned, unit, upN, upS, vise, wad, wallE, wallS, wallW, wheelSet, wire, workbench } from "./powerThings.js";
// The repair shop behind the partition, and the two rooms at the fire wall. One truck is
// under the hoist, a body stands on horses and is being painted, and a motor lies open.
// The map says "repairing" and gives the walls. What stands between them is ours, after
// what such a shop had to do: motors burnt out, wheels wore flat and paint did not last.
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], z = (h) => UP + h;
const N = tracks.l[0], TRUCK = 50.25, BODY = [43.95, -4.4], LIFT = 0.25;

// --- What came off the track. ---
export const truckPart = apart("electric");
const truck = () => truckPart.truck();
const body = () => truckPart.body();
function horses() {
  const b = make(5), [s0, l0] = BODY, low = truckPart.o.floor - 0.14 + LIFT;
  for (const s of [s0 - 1.75, s0 + 1.75]) {
    b.shade = 0.8; b.block("fir", about(s, 0.07), about(l0, 1.0), [z(low - 0.11), z(low)], 0.008);
    for (const k of both) for (const e of both) stick(b, "fir", [s + e * 0.26, l0 + k * 0.86, z(0)], [s + e * 0.05, l0 + k * 0.78, z(low - 0.08)], 0.09, 0.045, X);
    for (const k of both) stick(b, "fir", [s - 0.19, l0 + k * 0.84, z(0.26)], [s + 0.19, l0 + k * 0.84, z(0.26)], 0.07, 0.03, Y);
  }
  // The painter's box with his pots, a ladder of two legs, and a plank with drips.
  const p = [BODY[0] + 3.0, BODY[1] + 1.95 - 0.45]; crate(b, about(p[0], 0.3), about(p[1], 0.22), [z(0), z(0.36)], { seed: 4 });
  b.shade = 0.9; paintPot(b, [p[0] - 0.15, p[1] + 0.05, z(0.376)], "wine", 0.075, 0.15, 1, 2); paintPot(b, [p[0] + 0.12, p[1] - 0.06, z(0.376)], "cream", 0.06, 0.12, 1, 5); paintPot(b, [p[0] + 0.02, p[1] + 0.15, z(0.376)], "gold", 0.035, 0.06, 0, 7);
  wad(b, "duck", [p[0] + 0.2, p[1] + 0.12, z(0.376)], 0.06, 2, 0.5);
  for (let i = 0; i < 40; i++) { const r = 0.004 + 0.014 * chance(i, 1) ** 2, c = [s0 - 3 + 6.4 * chance(i, 2), l0 + 1.12 + 0.4 * chance(i, 3)]; b.shade = 0.8; b.face(chance(i, 4) < 0.6 ? "wine" : "cream", ...[0, 1, 2, 3, 4, 5].map((j) => [c[0] + r * cos(j * 1.05), c[1] + r * (0.7 + 0.5 * chance(i, j)) * sin(j * 1.05), z(0.0025)])); }
  const [a, l] = [s0 - 2.9, l0 - 1.55]; b.shade = 0.85;
  for (const k of both) { stick(b, "ash", [a - 0.42, l + k * 0.24, z(0)], [a, l + k * 0.18, z(1.75)], 0.07, 0.03, X); stick(b, "ash", [a + 0.45, l + k * 0.22, z(0)], [a + 0.03, l + k * 0.18, z(1.72)], 0.045, 0.028, X); }
  for (let i = 0; i < 6; i++) { const k = (i + 1) / 7; b.box("ash", about(a - 0.42 + 0.42 * k, 0.05), about(l, 0.24 - 0.05 * k), [z(1.75 * k - 0.012), z(1.75 * k + 0.012)]); } b.block("ash", [a - 0.13, a + 0.09], about(l, 0.24), [z(1.75), z(1.78)], 0.005);
  b.rod("rope", [a - 0.2, l + 0.2, z(0.85)], [a + 0.24, l + 0.2, z(0.85)], 0.005, 0.005, 5);
  return b;
}
// The gantry over the truck: two frames of timber, an I beam, the hoist with its chains.
const GATE = { s: 50.95, l: [3.35, 7.05], high: 2.95 };
function gantry() {
  const b = make(5), { s, l: [l0, l1], high } = GATE;
  for (const l of [l0, l1]) {
    b.shade = 0.75; b.block("board", about(s, 0.72), about(l, 0.08), [z(0), z(0.12)], 0.012).block("board", about(s, 0.3), about(l, 0.09), [z(high - 0.18), z(high)], 0.012);
    for (const k of both) stick(b, "board", [s + k * 0.58, l, z(0.1)], [s + k * 0.17, l, z(high - 0.16)], 0.14, 0.12, Y); stick(b, "board", [s - 0.42, l, z(1.15)], [s + 0.42, l, z(1.15)], 0.12, 0.06, Y);
    const w = l < 5 ? 1 : -1; stick(b, "board", [s, l, z(high - 0.75)], [s, l + w * 0.62, z(high)], 0.1, 0.08, X);
    b.studs("rust", both.map((k) => [s + k * 0.2, l + w * 0.092, z(high - 0.09)]), [0, w, 0], 0.017, 0.7);
  }
  b.shade = 0.85; b.along = "l";
  b.cut("cast", "l", [l0 - 0.25, l1 + 0.25], [[-0.055, 0], [0.055, 0], [0.055, 0.014], [0.008, 0.026], [0.008, 0.154], [0.055, 0.166], [0.055, 0.18], [-0.055, 0.18], [-0.055, 0.166], [-0.008, 0.154], [-0.008, 0.026], [-0.055, 0.014]].map(([x, y]) => [s + x, z(high + y)])); b.along = null;
  // The trolley runs on the lower flange. Below it hangs the differential block.
  const c = N - 0.2, top = z(high);
  for (const x of both) { b.cut("castRed", "s", order(s + x * 0.068, s + x * 0.08), [[c - 0.13, top + 0.06], [c + 0.13, top + 0.06], [c + 0.05, top - 0.12], [c - 0.05, top - 0.12]], { bevel: 0.003 }); for (const k of both) b.turned("worn", [s + x * 0.012, c + k * 0.08, top + 0.055], [s + x * 0.066, c + k * 0.08, top + 0.055], [[0, 0.036], [0.7, 0.036], [0.75, 0.046], [1, 0.046]], 14, 1); }
  b.rod("worn", [s - 0.09, c, top - 0.09], [s + 0.09, c, top - 0.09], 0.012, 0.012, 8);
  const sheave = [s, c, top - 0.24]; b.turned("castRed", [s - 0.045, c, sheave[2]], [s + 0.045, c, sheave[2]], [[0, 0.03], [0, 0.112], [0.12, 0.118], [0.25, 0.098], [0.4, 0.118], [0.52, 0.112], [0.62, 0.104], [0.75, 0.088], [0.88, 0.104], [1, 0.1], [1, 0.03]], 24, 1);
  for (const x of both) b.cut("castRed", "s", order(s + x * 0.052, s + x * 0.062), [[c - 0.035, top - 0.08], [c + 0.035, top - 0.08], [c + 0.03, top - 0.29], [c - 0.03, top - 0.29]]);
  const low = z(1.72); b.turned("castRed", [s - 0.03, c, low + 0.16], [s + 0.03, c, low + 0.16], [[0, 0.02], [0, 0.082], [0.3, 0.084], [0.5, 0.068], [0.7, 0.084], [1, 0.082], [1, 0.02]], 20, 1);
  for (const x of both) b.cut("castRed", "s", order(s + x * 0.034, s + x * 0.044), [[c - 0.03, low + 0.2], [c + 0.03, low + 0.2], [c + 0.025, low + 0.05], [c - 0.025, low + 0.05]]);
  b.pipe("worn", [[s, c, low + 0.06], [s, c, low - 0.02], [s, c + 0.045, low - 0.06], [s, c, low - 0.11], [s, c - 0.05, low - 0.07]], 0.014, { bend: 0.04, n: 7 });
  chain(b, [[s - 0.02, c - 0.112, sheave[2]], [s, c - 0.082, low + 0.16]], 0.045, "worn"); chain(b, [[s + 0.022, c + 0.098, sheave[2]], [s, c + 0.082, low + 0.16]], 0.045, "worn");
  // The slack of the chain, that a hand pulls.
  chain(b, [[s - 0.02, c + 0.112, sheave[2]], [s - 0.05, c + 0.19, z(1.3)], [s - 0.02, c + 0.22, z(0.95)], [s + 0.03, c + 0.25, z(1.3)], [s + 0.022, c - 0.02, sheave[2] - 0.1]], 0.045, "worn");
  // In the sling: the armature of the rear motor, on its way up.
  const a = low - 0.62; b.shade = 0.9; armature(b, [s, c - 0.42, a], [s, c + 0.42, a], 0.15);
  for (const k of both) b.pipe("rope", [[s, c, low - 0.1], [s + 0.03, c + k * 0.33, a + 0.13], [s + 0.05, c + k * 0.345, a], [s, c + k * 0.35, a - 0.055], [s - 0.05, c + k * 0.345, a], [s - 0.03, c + k * 0.33, a + 0.13], [s, c, low - 0.1]], 0.009, { bend: 0.05, n: 5 });
  // Jacks under the truck, blocks at its wheels, and the gears that came off it.
  for (const [x, y] of [[TRUCK - 0.6, N - 1.35], [TRUCK - 0.95, N - 1.3]]) jack(b, [x, y, z(0)], 0.42);
  b.shade = 0.8; for (const x of both) for (const k of both) stick(b, "oak", [TRUCK + x * 1.35, N + k * 0.63, z(0.045)], [TRUCK + x * 1.35, N + k * 0.8, z(0.045)], 0.11, 0.08, Z);
  b.shade = 0.9; gearWheel(b, [TRUCK + 0.2, N + 1.62, z(0.25)], unit([0.1, 1, 0.22]), 0.24, 0.1, 44); gearWheel(b, [TRUCK - 0.25, N + 1.5, z(0.052)], Z, 0.08, 0.1, 14);
  for (let i = 0; i < 7; i++) { const p = [TRUCK - 0.75 + 0.09 * i, N + 1.45 + 0.1 * chance(i, 5), z(0.014)]; b.rod("worn", p, [p[0] + 0.04, p[1] + 0.13, p[2]], 0.011, 0.011, 6).rod("worn", p, [p[0] - 0.005, p[1] - 0.016, p[2]], 0.021, 0.021, 6); }
  return b;
}
// A bottle jack with a screw, and the bar through its head.
export function jack(b, [s, l, h], high = 0.4) {
  b.shade = 0.9;
  b.turned("cast", [s, l, h], [s, l, h + high * 0.72], [[0, high * 0.32], [0.06, high * 0.32], [0.1, high * 0.26], [0.7, high * 0.15], [0.9, high * 0.16], [1, high * 0.13]], 18, 1);
  b.turned("worn", [s, l, h + high * 0.72], [s, l, h + high], [[0, high * 0.07], [0.45, high * 0.07], [0.5, high * 0.12], [0.8, high * 0.12], [0.85, high * 0.08], [0.88, high * 0.14], [1, high * 0.13]], 14, 1);
  b.rod("rust", [s - high * 0.35, l - high * 0.5, h + high * 0.9], [s + high * 0.12, l + high * 0.17, h + high * 0.9], 0.011, 0.011, 7);
}
// Wheel sets that wait on two short rails at the end of the track.
function spares() {
  const b = make(5), at = upN;
  for (const l of [6.05, 6.05 + tracks.gauge]) { b.shade = 0.75; b.block("board", [53.0, 57.1], about(l, 0.08), [z(0), z(0.07)], 0.01).box("worn", [53.0, 57.1], about(l, 0.025), [z(0.07), z(0.095)]); }
  [[53.62, 1], [54.66, 0], [55.7, 1]].forEach(([s, g]) => wheelSet(b, [s, 6.05 + tracks.gauge / 2, z(0.095)], Y, 0.38, tracks.gauge / 2 - 0.004, { gear: g, tread: g ? "worn" : "rust" }));
  b.shade = 0.85; stick(b, "oak", [56.18, 6.0, z(0.11)], [56.18, 6.1, z(0.11)], 0.12, 0.09, Z); stick(b, "oak", [56.18, 7.43, z(0.11)], [56.18, 7.53, z(0.11)], 0.12, 0.09, Z);
  // Brake shoes in a crate, and shelves of bolts and oil on the wall.
  crate(b, [56.5, 57.3], [8.15, 8.7], [z(0), z(0.42)], { lid: false, seed: 8 }); for (let i = 0; i < 9; i++) { b.shade = 0.7 + 0.4 * chance(i, 3); b.block("cast", about(56.62 + 0.07 * i, 0.028), [8.24, 8.6], [z(0.2 + 0.05 * chance(i, 2)), z(0.38 + 0.05 * chance(i, 2))], 0.01); }
  broom(b, at, 57.45);
  shelf(b, at, 52.6, 54.6, 1.35, 0.26); for (let i = 0; i < 6; i++) { b.shade = 0.8; crate(b, about(52.8 + i * 0.32, 0.13), order(inner.l[1] - 0.24, inner.l[1] - 0.04), [z(1.35), z(1.47)], { rows: 1, lid: false, seed: i }); }
  b.shade = 0.9; pin(b, at, 53.0, 1.9, 0.16); pin(b, at, 54.1, 1.9, 0.16); coil(b, "rope", at, 53.0, 1.93, 0.2, 4, 0.011, 0.03); for (const [x, long] of [[53.5, 0.62], [53.68, 0.5], [53.84, 0.42]]) spanner(b, at, x, 2.2, long, 0.06);
  return b;
}

// --- The south side: benches, the drill, the lathe, the shaft over them and its motor. ---
const B = [38.35, 44.2], TOP = 0.9, DEEP = 0.7;
function fitters() {
  const b = make(6), at = upS;
  workbench(b, at, B[0], B[1], TOP, DEEP, { seed: 3 });
  for (const x of [39.35, 42.75]) vise(b, at, x, DEEP + 0.02, TOP, 1.15);
  // A controller of a car stands open between them, its handle beside it.
  const [c, y] = [41.0, 0.33]; b.shade = 0.9;
  slab(b, "cast", at, [c - 0.24, c + 0.24], [y - 0.2, y + 0.2], [TOP, TOP + 0.04], 0.012); b.turned("oak", at(c - 0.2, y, TOP + 0.2), at(c + 0.2, y, TOP + 0.2), [[0, 0.09], [1, 0.09]], 20, 1);
  for (let i = 0; i < 9; i++) { const x = c - 0.17 + i * 0.042; b.turned("copper", at(x - 0.012, y, TOP + 0.2), at(x + 0.012, y, TOP + 0.2), [[0, 0.095], [1, 0.095]], 20); b.pipe("copper", [at(x, y + 0.17, TOP + 0.05), at(x, y + 0.14, TOP + 0.24), at(x, y + 0.09, TOP + 0.235)], 0.006, { bend: 0.03, n: 5 }); }
  for (const k of both) slab(b, "cast", at, [c + k * 0.225 - 0.012, c + k * 0.225 + 0.012], [y - 0.05, y + 0.05], [TOP + 0.03, TOP + 0.24], 0.004);
  b.pipe("brass", [at(41.45, 0.35, TOP + 0.015), at(41.62, 0.42, TOP + 0.02), at(41.68, 0.44, TOP + 0.02)], 0.013, { n: 8 }).turned("walnut", at(41.68, 0.44, TOP), at(41.68, 0.44, TOP + 0.1), [[0, 0.02], [0.6, 0.024], [1, 0.012]], 12, 1);
  // Two trolley wheels with their harps, a file, a box of brushes, an oil can.
  for (const [x, w] of [[39.9, 0.3], [40.12, 1.2]]) { const p = at(x, 0.4, TOP + 0.022); b.turned("bronze", sum(p, Z, -0.02), sum(p, Z, 0.02), [[0, 0.01], [0, 0.058], [0.2, 0.058], [0.5, 0.042], [0.8, 0.058], [1, 0.058], [1, 0.01]], 16); for (const k of both) stick(b, "brass", sum(p, [cos(w), sin(w), 0], -0.03, Z, k * 0.026), sum(p, [cos(w), sin(w), 0], 0.17, Z, k * 0.02), 0.03, 0.006, Z); }
  for (const [x, w, long] of [[38.75, 0.25, 0.32], [38.95, -0.1, 0.28], [42.2, 0.2, 0.34]]) { const p = (k) => at(x + k * cos(w), 0.45 + k * sin(w), TOP + 0.012); stick(b, "worn", p(0), p(long), 0.024, 0.007, Z); b.turned("ash", p(-0.11), p(0), [[0, 0.008], [0.35, 0.016], [0.8, 0.013], [1, 0.009]], 7, 2); }
  oilCan(b, at(43.5, 0.3, TOP), 1.1, 2); oilCan(b, at(43.72, 0.38, TOP), 0.8, 0.6, "copper"); hammer(b, at(43.1, 0.55, TOP + 0.03), at(43.38, 0.4, TOP + 0.026), 0.9, Y); wad(b, "duck", at(38.6, 0.25, TOP), 0.09, 8, 0.5);
  crate(b, [43.75, 44.12], [inner.l[0] + 0.08, inner.l[0] + 0.32], [z(TOP), z(TOP + 0.12)], { rows: 1, lid: false, seed: 2 }); b.shade = 0.9; for (let i = 0; i < 12; i++) slab(b, "copper", at, [43.79 + 0.025 * i, 43.807 + 0.025 * i], [0.13, 0.27], [TOP + 0.02, TOP + 0.09 + 0.02 * chance(i)], 0);
  // Below: axle bearings, gear cases, a keg of nails.
  for (let i = 0; i < 4; i++) { b.shade = 0.8 + 0.2 * chance(i, 6); const x = 38.9 + i * 0.42; b.turned("bronze", at(x, 0.2, 0.3), at(x, 0.46, 0.3), [[0, 0.045], [0, 0.075], [1, 0.075], [1, 0.045]], 16); }
  for (const x of [41.6, 42.2]) { b.shade = 0.75; b.cut("cast", "l", order(at(0, 0.18, 0)[1], at(0, 0.32, 0)[1]), [...Array.from({ length: 12 }, (_, i) => { const w = -PI / 2 + (i * PI) / 11; return [x + 0.08 + 0.14 * cos(w), z(0.38) + 0.15 * sin(w)]; }), ...Array.from({ length: 8 }, (_, i) => { const w = PI / 2 + (i * PI) / 7; return [x - 0.14 + 0.09 * cos(w), z(0.33) + 0.1 * sin(w)]; })], { bevel: 0.01 }); }
  barrel(b, at(43.5, 0.3, 0.225), at(43.5, 0.3, 0.56), 0.13, { seed: 3, tone: 0.7 });
  // Tools on the wall between the windows, each on its nails, and a shelf over them.
  shelf(b, at, 40.3, 42.8, 2.0, 0.24); b.shade = 0.8; for (const [i, p] of ["tin", "copper", "tin", "brass", "tin"].entries()) tin(b, at(40.5 + i * 0.27, 0.12, 2.0), 0.05 + 0.02 * chance(i, 1), 0.14 + 0.08 * chance(i, 2), p); paintPot(b, at(42.1, 0.12, 2.0), "black", 0.055, 0.12, 0, 3); paintPot(b, at(42.4, 0.13, 2.0), "green", 0.06, 0.12, 0, 4);
  b.shade = 0.75; slab(b, "board", at, [40.35, 42.75], [0, 0.022], [1.08, 1.72], 0.003);
  for (let i = 0; i < 6; i++) spanner(b, at, 40.52 + i * 0.135, 1.62, 0.44 - i * 0.045, 0.045);
  for (let i = 0; i < 3; i++) { spike(b, at, 41.45 + i * 0.16, 1.5, 0.05, 0.02); hammer(b, at(41.45 + i * 0.16, 0.05, 1.18), at(41.45 + i * 0.16, 0.05, 1.53), 0.9, X); }
  for (let i = 0; i < 6; i++) { const x = 42.0 + i * 0.085; b.shade = 0.8 + 0.3 * chance(i, 5); b.rod("worn", at(x, 0.045, 1.18), at(x, 0.045, 1.42), 0.005, 0.007, 6).turned("walnut", at(x, 0.045, 1.41), at(x, 0.045, 1.52), [[0, 0.01], [0.3, 0.017], [0.8, 0.016], [1, 0.008]], 8, 1); } slab(b, "board", at, [41.93, 42.52], [0.022, 0.07], [1.36, 1.385], 0);
  // A brace and a hack saw.
  b.pipe("worn", [at(42.64, 0.05, 1.68), at(42.64, 0.05, 1.56), at(42.55, 0.05, 1.54), at(42.55, 0.05, 1.42), at(42.64, 0.05, 1.4), at(42.64, 0.05, 1.22)], 0.007, { bend: 0.015, n: 6 }).ball("walnut", at(42.64, 0.05, 1.69), 0.025, 6);
  // Iron in the corner: a chest of drawers for screws.
  const D = wallW(37.98, UP); b.shade = 0.85; slab(b, "oak", D, [-6.9, -5.7], [0, 0.42], [0.06, 0.98], 0.008); slab(b, "oak", D, [-6.94, -5.66], [0, 0.46], [0.98, 1.01], 0.006);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = -6.86 + j * 0.29, h = 0.1 + i * 0.145; b.shade = 0.75 + 0.3 * chance(i, j); slab(b, "oak", D, [x, x + 0.27], [0.42, 0.435], [h, h + 0.13], 0); b.ball("brass", D(x + 0.135, 0.447, h + 0.065), 0.012, 5); }
  return b;
}
// The ring of a belt over two pulleys, in the plane across s.
const strap = (b, s, wide, p, q, thick = 0.006) => {
  const ring = (more) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), w = Math.atan2(q[1] - p[1], q[0] - p[0]), t = Math.acos((p[2] - q[2]) / d), arc = ([x, y, r], from, to) => Array.from({ length: 11 }, (_, i) => { const a = mix(from, to, i / 10); return [x + (r + more) * cos(a), y + (r + more) * sin(a)]; }); return [...arc(p, w + t, w + TAU - t), ...arc(q, w - t, w + t)]; };
  b.along = Z; b.cut("belt", "s", about(s, wide / 2), ring(thick), { holes: [ring(0.0005)] }); b.along = null;
};
const LINE = { l: inner.l[0] + 0.45, h: 2.95, s: [44.75, 53.1] }, DRILL = 45.55, LATHE = [47.0, 49.75], MOTOR = [52.55, inner.l[0] + 0.72];
const cone = (b, s, [l, h], way, radii, wide = 0.075) => radii.forEach((r, i) => b.turned("worn", [s + way * i * wide, l, h], [s + way * (i + 1) * wide, l, h], [[0, 0.02], [0, r - 0.004], [0.1, r], [0.9, r], [1, r - 0.004], [1, 0.02]], 26));
function shafting() {
  const b = make(5), { l, h, s: [s0, s1] } = LINE, H = z(h), at = upS;
  b.shade = 0.9; b.rod("worn", [s0, l, H], [s1, l, H], 0.027, 0.027, 12);
  for (const s of [s0 + 0.2, 49.95, 53.0]) {
    // A bracket on a board that is bolted to the wall, with a drip pan under its box.
    b.shade = 0.75; slab(b, "board", at, [s - 0.11, s + 0.11], [0, 0.06], [h - 0.55, h + 0.25], 0.008); b.shade = 0.9;
    b.cut("cast", "s", about(s, 0.02), [[at(0, 0.06, 0)[1], H - 0.42], [at(0, 0.06, 0)[1], H + 0.1], [at(0, 0.1, 0)[1], H + 0.1], [l + 0.09, H - 0.05], [l + 0.09, H - 0.1], [l - 0.06, H - 0.12], [at(0, 0.12, 0)[1], H - 0.3]], { bevel: 0.004 });
    b.block("cast", about(s, 0.085), about(l, 0.055), [H - 0.05, H + 0.045], 0.012); b.turned("brass", [s, l, H + 0.04], [s, l, H + 0.1], [[0, 0.01], [0.4, 0.01], [0.45, 0.02], [1, 0.018]], 10, 3); b.box("tin", about(s, 0.09), about(l, 0.06), [H - 0.13, H - 0.12]);
  }
  for (const [s, r] of [[MOTOR[0], 0.27]]) pulley(b, "cast", [s, l, H], X, r, 0.12, { shaft: 0.027 });
  cone(b, DRILL + 0.21, [l, H], 1, [0.13, 0.1, 0.07]); cone(b, LATHE[0] + 0.32, [l, H], 1, [0.1, 0.135, 0.17]);
  strap(b, DRILL + 0.21 + 0.0375, 0.055, [l, H, 0.13], [l + 0.33, z(1.98), 0.07]); strap(b, LATHE[0] + 0.32 + 0.1125, 0.055, [l, H, 0.135], [l + 0.62, z(1.06), 0.105]); strap(b, MOTOR[0], 0.1, [l, H, 0.27], [MOTOR[1], z(0.62), 0.085]);
  // The shifters: a fork on a rod with a handle that hangs down.
  for (const s of [LATHE[0] + 0.85]) { b.pipe("ash", [[s, l + 0.2, H - 0.1], [s, l + 0.62, z(1.75)]], 0.014, { n: 7 }); b.block("ash", [s - 0.5, s + 0.12], about(l + 0.2, 0.025), [H - 0.12, H - 0.07], 0.005); }
  return b;
}
function drill() {
  const b = make(5), s = DRILL, l = inner.l[0] + 0.36, q = LINE.l + 0.33; // the column, and the spindle before it
  b.shade = 0.9; b.block("castGreen", about(s, 0.24), [l - 0.18, q + 0.24], [z(0), z(0.06)], 0.012); for (const k of [-0.1, 0.0, 0.1]) b.box("soot", about(s + k, 0.01), [l + 0.2, q + 0.22], [z(0.06), z(0.0605)]);
  b.turned("castGreen", [s, l, z(0.06)], [s, l, z(2.02)], [[0, 0.12], [0.02, 0.12], [0.04, 0.075], [0.97, 0.065], [1, 0.05]], 20, 1);
  // The table on its arm, a gear blank clamped on it.
  b.turned("castGreen", [s, l, z(0.74)], [s, l, z(0.92)], [[0, 0.09], [0.1, 0.098], [0.9, 0.098], [1, 0.09]], 18, 1).cut("castGreen", "s", about(s, 0.035), [[l + 0.07, z(0.76)], [q, z(0.84)], [q, z(0.9)], [l + 0.07, z(0.9)]], { bevel: 0.008 });
  b.turned("worn", [s, q, z(0.88)], [s, q, z(0.93)], [[0, 0.16], [0.2, 0.2], [0.9, 0.2], [1, 0.194]], 28, 1); b.turned("cast", [s, q, z(0.93)], [s, q, z(0.99)], [[0, 0.03], [0, 0.11], [1, 0.11], [1, 0.03]], 24, 1); for (const k of both) stick(b, "worn", [s + k * 0.17, q, z(0.955)], [s + k * 0.07, q, z(1.0)], 0.035, 0.014, Z);
  handWheel(b, "worn", [s - 0.14, l + 0.02, z(0.83)], [-1, 0, 0], 0.07, 4);
  // The head: two arms with the spindle, its rack and the wheel that feeds it.
  for (const h of [1.42, 1.86]) b.cut("castGreen", "s", about(s, 0.03), [[l, z(h - 0.09)], [q + 0.04, z(h - 0.035)], [q + 0.04, z(h + 0.035)], [l, z(h + 0.07)]], { bevel: 0.008 }).turned("castGreen", [s, q, z(h - 0.055)], [s, q, z(h + 0.055)], [[0, 0.04], [0.1, 0.046], [0.9, 0.046], [1, 0.04]], 16, 1);
  b.rod("bright", [s, q, z(1.16)], [s, q, z(1.93)], 0.018, 0.018, 12).turned("worn", [s, q, z(1.18)], [s, q, z(1.1)], [[0, 0.03], [0.6, 0.032], [1, 0.018]], 14, 1).turned("bright", [s, q, z(1.1)], [s, q, z(1.002)], [[0, 0.011], [0.86, 0.011], [1, 0]], 9); b.rod("worn", [s, q, z(1.48)], [s, q, z(1.78)], 0.026, 0.026, 12);
  b.rod("worn", [s, q + 0.03, z(1.63)], [s + 0.2, q + 0.03, z(1.63)], 0.012, 0.012, 8); handWheel(b, "worn", [s + 0.21, q + 0.03, z(1.63)], X, 0.12, 5);
  // Bevel wheels at the top, and the cone on its cross shaft.
  b.turned("cast", [s, q, z(1.9)], [s, q, z(1.945)], [[0, 0.09], [0.6, 0.085], [1, 0.055]], 22, 1).turned("cast", [s + 0.045, q, z(1.98)], [s + 0.09, q, z(1.98)], [[0, 0.03], [0.4, 0.06], [1, 0.064]], 18, 1);
  b.rod("worn", [s + 0.03, q, z(1.98)], [s + 0.5, q, z(1.98)], 0.015, 0.015, 9); cone(b, s + 0.21, [q, z(1.98)], 1, [0.07, 0.1, 0.13]); b.cut("castGreen", "s", about(s + 0.15, 0.015), [[l, z(1.86)], [q + 0.03, z(1.94)], [q + 0.03, z(2.01)], [l, z(2.0)]], { bevel: 0.003 }).cut("castGreen", "s", about(s + 0.47, 0.015), [[l - 0.03, z(1.86)], [q + 0.03, z(1.94)], [q + 0.03, z(2.01)], [l - 0.03, z(2.0)]], { bevel: 0.003 }); b.block("castGreen", [s, s + 0.485], [l - 0.04, l + 0.04], [z(1.88), z(1.96)], 0.008);
  b.shade = 0.55; for (let i = 0; i < 26; i++) { const w = TAU * chance(i, 1), r = 0.12 + 0.3 * chance(i, 2) ** 2, p = [s + r * cos(w), q + r * sin(w), z(i % 3 ? 0.062 : 0.004)]; wire(b, "bright", [p, sum(p, [cos(i), sin(i), 0.4], 0.02), sum(p, [0.03, 0.01, 0], 1)], 0.0018, 3); }
  // Drills in a block on the wall.
  const at = upS; b.shade = 0.9; slab(b, "oak", at, [s - 0.95, s - 0.5], [0, 0.12], [1.3, 1.36], 0.004); for (let i = 0; i < 9; i++) b.rod("bright", at(s - 0.91 + i * 0.045, 0.07, 1.36), at(s - 0.91 + i * 0.045, 0.07, 1.42 + 0.012 * i), 0.004 + 0.0012 * i, 0.004 + 0.0012 * i, 6);
  return b;
}
function lathe() {
  const b = make(5), [s0, s1] = LATHE, l = LINE.l + 0.62, W = 0.86, C = 1.06, P = (s, y, h) => [s, l + y, z(h)];
  // The bed: two shears with ribs between them on two pairs of legs.
  b.shade = 0.9; b.along = "s";
  for (const k of both) b.cut("castGreen", "s", [s0, s1], [[l + k * 0.085, z(W - 0.2)], [l + k * 0.125, z(W - 0.2)], [l + k * 0.125, z(W - 0.17)], [l + k * 0.105, z(W - 0.15)], [l + k * 0.105, z(W - 0.045)], [l + k * 0.135, z(W - 0.03)], [l + k * 0.135, z(W - 0.012)], [l + k * 0.105, z(W)], [l + k * 0.07, z(W - 0.012)], [l + k * 0.07, z(W - 0.04)], [l + k * 0.085, z(W - 0.05)]]);
  for (const k of both) b.box("bright", [s0 + 0.55, s1], order(l + k * 0.09, l + k * 0.12), [z(W - 0.004), z(W + 0.002)]); b.along = null;
  for (let i = 0; i < 6; i++) b.box("castGreen", about(mix(s0 + 0.1, s1 - 0.1, i / 5), 0.012), about(l, 0.09), [z(W - 0.19), z(W - 0.05)]);
  for (const s of [s0 + 0.2, s1 - 0.22]) for (const k of both) { b.cut("castGreen", "l", about(l + k * 0.14, 0.018), [[s - 0.2, z(0)], [s - 0.1, z(0)], [s - 0.045, z(W - 0.3)], [s + 0.045, z(W - 0.3)], [s + 0.1, z(0)], [s + 0.2, z(0)], [s + 0.13, z(W - 0.19)], [s - 0.13, z(W - 0.19)]], { bevel: 0.005 }); b.block("castGreen", about(s, 0.04), about(l, 0.13), [z(0.28), z(0.33)], 0.006); }
  // The head with its cone and back gear, the face plate, the tail with its centre.
  for (const s of [s0 + 0.06, s0 + 0.55]) b.cut("castGreen", "s", about(s, 0.035), [[l - 0.12, z(W)], [l + 0.12, z(W)], [l + 0.05, z(C + 0.05)], [l, z(C + 0.075)], [l - 0.05, z(C + 0.05)]], { bevel: 0.01 }); b.block("castGreen", [s0 + 0.03, s0 + 0.59], about(l, 0.11), [z(W), z(W + 0.045)], 0.008);
  b.rod("worn", P(s0 - 0.05, 0, C), P(s0 + 0.66, 0, C), 0.024, 0.024, 12); cone(b, s0 + 0.32, [l, z(C)], 1, [0.135, 0.105, 0.075].map((r) => r), 0.055); gearWheel(b, P(s0 + 0.485 + 0.012, 0, C), X, 0.1, 0.03, 36, "cast", 0.02);
  b.rod("worn", P(s0 + 0.06, -0.16, C), P(s0 + 0.55, -0.16, C), 0.014, 0.014, 8); gearWheel(b, P(s0 + 0.497, -0.16, C), X, 0.055, 0.03, 18, "cast", 0.014);
  b.turned("cast", P(s0 + 0.63, 0, C), P(s0 + 0.68, 0, C), [[0, 0.03], [0.4, 0.04], [0.42, 0.15], [1, 0.15]], 28, 1); b.shade = 0.3; for (let i = 0; i < 6; i++) { const w = (i * TAU) / 6; stick(b, "soot", P(s0 + 0.6805, 0.05 * cos(w), C + 0.05 * sin(w)), P(s0 + 0.6805, 0.12 * cos(w), C + 0.12 * sin(w)), 0.014, 0.001, X); } b.shade = 0.9;
  const t = s1 - 0.5; b.cut("castGreen", "l", about(l, 0.045), [[t - 0.12, z(W)], [t + 0.14, z(W)], [t + 0.1, z(C - 0.06)], [t + 0.12, z(C + 0.045)], [t - 0.12, z(C + 0.045)], [t - 0.08, z(C - 0.06)]], { bevel: 0.01 }); b.block("castGreen", [t - 0.13, t + 0.15], about(l, 0.13), [z(W), z(W + 0.03)], 0.006); b.rod("bright", P(t - 0.23, 0, C), P(t + 0.1, 0, C), 0.022, 0.022, 12).turned("bright", P(t - 0.29, 0, C), P(t - 0.23, 0, C), [[0, 0.001], [1, 0.014]], 10); handWheel(b, "worn", P(t + 0.17, 0, C), X, 0.085, 4);
  // An axle that is being trued runs between the centres, with a dog that carries it round.
  b.rod("bright", P(s0 + 0.7, 0, C), P(t - 0.285, 0, C), 0.036, 0.036, 18); b.turned("worn", P(s0 + 0.74, 0, C), P(s0 + 0.78, 0, C), [[0, 0.04], [0, 0.06], [1, 0.06], [1, 0.04]], 16).pipe("worn", [P(s0 + 0.76, 0.055, C), P(s0 + 0.76, 0.1, C), P(s0 + 0.67, 0.1, C)], 0.01, { bend: 0.02, n: 6 });
  // The carriage with its slides, tool and apron, the lead screw and the change wheels.
  const c = s0 + 1.35; b.block("cast", [c - 0.16, c + 0.16], about(l, 0.15), [z(W + 0.002), z(W + 0.035)], 0.006).block("cast", about(c, 0.055), [l - 0.13, l + 0.17], [z(W + 0.035), z(W + 0.065)], 0.005).block("worn", [c - 0.07, c + 0.07], [l + 0.05, l + 0.15], [z(W + 0.065), z(W + 0.1)], 0.005).block("worn", about(c, 0.03), [l + 0.07, l + 0.13], [z(W + 0.1), z(W + 0.19)], 0.005); stick(b, "bright", P(c, 0.15, C - 0.01), P(c, 0.034, C - 0.004), 0.016, 0.016, Z); b.studs("worn", [P(c, 0.1, W + 0.19)], Z, 0.014, 1.4);
  b.block("castGreen", [c - 0.15, c + 0.15], [l + 0.14, l + 0.17], [z(W - 0.19), z(W + 0.03)], 0.008); handWheel(b, "worn", P(c - 0.07, 0.21, W - 0.08), Y, 0.075, 4); handWheel(b, "worn", P(c, 0.22, W + 0.05), Y, 0.04, 3);
  b.rod("worn", P(s0 + 0.05, 0.155, W - 0.1), P(s1 - 0.05, 0.155, W - 0.1), 0.013, 0.013, 9); for (const s of [s0 + 0.12, s1 - 0.1]) b.block("castGreen", about(s, 0.03), [l + 0.12, l + 0.18], [z(W - 0.13), z(W - 0.07)], 0.006);
  for (const [y, h, r] of [[0, C, 0.05], [0.07, C - 0.12, 0.08], [0.155, W - 0.1, 0.075]]) gearWheel(b, P(s0 - 0.045, y, h), X, r, 0.022, max(14, round(r * 340)), "cast", 0.014);
  // Turnings in a heap below, a pan of soda water, the tools on a board behind.
  for (let i = 0; i < 40; i++) { const p = [c - 0.4 + 0.9 * chance(i, 1), l + 0.32 * (chance(i, 2) - 0.4), z(0.005)], w = 6 * chance(i, 3), q = 0.02 + 0.03 * chance(i, 4); b.shade = 0.6 + 0.5 * chance(i, 5); wire(b, "bright", [0, 1, 2, 3, 4].map((k) => [p[0] + k * 0.013 * cos(w) + q * 0.5 * cos(k * 1.9), p[1] + k * 0.013 * sin(w), p[2] + q * (0.5 + 0.5 * sin(k * 1.9))]), 0.0016, 3); }
  b.shade = 0.9; const at = upS; slab(b, "board", at, [48.45, 49.6], [0, 0.2], [1.22, 1.245], 0.003); for (let i = 0; i < 10; i++) { const x = 48.52 + i * 0.1; slab(b, i % 3 ? "worn" : "bright", at, [x, x + 0.018], [0.03, 0.17], [1.245, 1.263], 0); }
  return b;
}
// A bipolar motor on its slide rails, that would drive the shaft: two coils on a yoke.
function motor() {
  const b = make(5), [s, l] = MOTOR, H = z(0.62), m = s - 0.52, P = (x, y, h) => [m + x, l + y, h];
  b.shade = 0.8; for (const k of both) b.block("board", [m - 0.34, m + 0.62], about(l + k * 0.24, 0.06), [z(0), z(0.14)], 0.01);
  b.shade = 0.9; b.block("cast", [m - 0.3, m + 0.3], about(l, 0.3), [z(0.14), z(0.24)], 0.014); for (const k of both) { b.block("cast", [m - 0.13, m + 0.13], about(l + k * 0.21, 0.07), [z(0.24), z(1.0)], 0.02); b.turned("winding", P(0, k * 0.21, z(0.76)), P(0, k * 0.21, z(0.98)), [[0, 0.11], [0.04, 0.14], [0.96, 0.14], [1, 0.11]], 24, 1); for (const h of [0.75, 0.98]) b.turned("walnut", P(0, k * 0.21, z(h)), P(0, k * 0.21, z(h + 0.018)), [[0, 0.1], [0, 0.155], [1, 0.155], [1, 0.1]], 24); }
  b.block("cast", [m - 0.14, m + 0.14], about(l, 0.29), [z(1.0), z(1.14)], 0.03);
  armature(b, P(-0.34, 0, H), P(0.5, 0, H), 0.13); b.along = null; for (const x of [-0.3, 0.34]) { b.cut("cast", "s", about(m + x, 0.03), [[l - 0.13, z(0.24)], [l + 0.13, z(0.24)], [l + 0.06, H + 0.05], [l - 0.06, H + 0.05]], { bevel: 0.008 }); b.turned("brass", P(x, 0, H + 0.05), P(x, 0, H + 0.11), [[0, 0.01], [0.4, 0.01], [0.45, 0.02], [1, 0.018]], 10, 3); }
  pulley(b, "cast", [s, l, H], X, 0.085, 0.12, { shaft: 0.015, n: 4 });
  for (const k of both) b.block("copper", about(m + 0.37 - 0.02, 0.0) .map((x, i) => x + (i ? 0.03 : -0.03)), order(l + k * 0.085, l + k * 0.12), [H - 0.03, H + 0.03], 0.003);
  // The switch and the starting box on the wall, under glass since a coat got into it.
  const at = upS; b.shade = 0.9; slab(b, "slate", at, [53.12, 53.52], [0.01, 0.04], [1.25, 1.85], 0.004); for (const k of both) { slab(b, "copper", at, [53.32 + k * 0.07 - 0.01, 53.32 + k * 0.07 + 0.01], [0.04, 0.055], [1.5, 1.74], 0); for (const h of [1.52, 1.7]) slab(b, "copper", at, [53.32 + k * 0.07 - 0.016, 53.32 + k * 0.07 + 0.016], [0.04, 0.075], [h - 0.02, h + 0.02], 0.002); } b.rod("rubber", at(53.25, 0.075, 1.72), at(53.39, 0.075, 1.72), 0.009, 0.009, 7).rod("rubber", at(53.32, 0.075, 1.72), at(53.32, 0.16, 1.74), 0.012, 0.012, 8);
  for (let i = 0; i < 9; i++) { const w = PI * (0.1 + 0.1 * i); b.studs("copper", [at(53.32 + 0.12 * cos(w), 0.04, 1.32 + 0.1 * sin(w))], Y, 0.009, 0.7); } stick(b, "brass", at(53.32, 0.052, 1.31), at(53.23, 0.052, 1.39), 0.014, 0.006, Y);
  for (const k of both) b.pipe("rubber", [at(53.32 + k * 0.07, 0.03, 1.27), at(53.32 + k * 0.07, 0.02, 0.4), at(53.32 + k * 0.05, 0.02, 0.05), [m + 0.3, l + k * 0.32, z(0.04)], [m + 0.1, l + k * 0.32, z(0.3)]], 0.007, { bend: 0.05, n: 5 });
  return b;
}
// --- The north side: where motors are wound. ---
function winders() {
  const b = make(6), at = upN, [x0, x1] = [38.4, 44.3];
  workbench(b, at, x0, x1, 0.88, 0.62, { seed: 6, paint: "ash" });
  // Spools of cotton covered wire on a spindle over the bench, and big ones below it.
  b.shade = 0.9; for (const x of [40.55, 42.45]) { slab(b, "oak", at, [x - 0.02, x + 0.02], [0.29, 0.51], [0.88, 1.12], 0.004); } b.rod("worn", at(40.5, 0.4, 1.08), at(42.5, 0.4, 1.08), 0.008, 0.008, 7);
  for (let i = 0; i < 8; i++) { const x = 40.62 + i * 0.23; spool(b, at(x, 0.4, 1.08), at(x + 0.19, 0.4, 1.08), 0.095, i % 3 === 1 ? "copper" : i % 3 ? "duck" : "winding", { fill: 0.6 + 0.3 * chance(i, 3), n: 10, turns: 3 }); }
  for (const [x, r] of [[39.1, 0.2], [39.65, 0.18], [41.9, 0.19], [43.3, 0.2]]) spool(b, at(x, 0.32, 0.225 + r), at(x + 0.32, 0.32, 0.225 + r), r, chance(x) < 0.5 ? "duck" : "winding", { n: 14, turns: 4 });
  // Coils already formed, tied with tape, a pot of shellac on its lamp, shears, a mallet, mica.
  for (let i = 0; i < 6; i++) { const c = [38.75 + (i % 3) * 0.2, 0.3 + 0.03 * i, 0.9 + 0.024 * floor(i / 3)]; b.shade = 0.9 + 0.2 * chance(i, 5); b.pipe("winding", [[-0.12, -0.06], [0.12, -0.06], [0.16, 0], [0.12, 0.06], [-0.12, 0.06], [-0.16, 0]].map(([p, q]) => at(c[0] + q * 0.9, c[1] + p, c[2])), 0.011, { bend: 0, n: 4, closed: true }); }
  b.shade = 0.9; b.turned("copper", at(43.6, 0.3, 1.0), at(43.6, 0.3, 1.11), [[0, 0.06], [0.9, 0.065], [1, 0.07]], 16, 2); b.face("winding", ...Array.from({ length: 16 }, (_, i) => at(43.6 + 0.06 * cos((i * PI) / 8), 0.3 + 0.06 * sin((i * PI) / 8), 1.09))); for (let i = 0; i < 3; i++) { const w = i * 2.1; b.rod("rust", at(43.6 + 0.06 * cos(w), 0.3 + 0.06 * sin(w), 1.0), at(43.6 + 0.08 * cos(w), 0.3 + 0.08 * sin(w), 0.88), 0.005, 0.005, 5); } b.turned("brass", at(43.6, 0.3, 0.88), at(43.6, 0.3, 0.96), [[0, 0.03], [0.6, 0.034], [0.7, 0.012], [1, 0.01]], 12, 1); b.rod("ash", at(43.62, 0.32, 1.06), at(43.7, 0.38, 1.24), 0.008, 0.006, 6);
  hammer(b, at(42.75, 0.48, 0.905), at(43.0, 0.4, 0.92), 1.1, Y); b.shade = 0.8; for (let i = 0; i < 5; i++) lying(b, "tin", at(43.1 + 0.01 * i, 0.22, 0.8815 + 0.0008 * i), 0.2, 0.14, 0.1 * chance(i));
  for (const k of both) { stick(b, "worn", at(39.75, 0.45, 0.888), at(39.75 + k * 0.03, 0.58, 0.888), 0.014, 0.004, Z); b.ring("iron", at(39.75 - k * 0.025, 0.4, 0.888), Z, 0.022, 0.004, 10, 4); }
  for (const [x, p] of [[40.1, "duck"], [40.2, "white"], [40.32, "duck"]]) b.turned(p, at(x, 0.42, 0.88), at(x, 0.42, 0.905), [[0, 0.012], [0, 0.045], [1, 0.045], [1, 0.012]], 14);
  // Over the bench: coils of wire on pins under a shelf of cans, and the coat of the winder.
  shelf(b, at, 40.6, 42.4, 1.85, 0.22); for (let i = 0; i < 5; i++) tin(b, at(40.8 + 0.3 * i, 0.11, 1.85), 0.055, 0.12 + 0.07 * chance(i, 2), i % 2 ? "copper" : "tin", i % 2 ? 0.3 : 0.7);
  for (const [x, p, r] of [[40.85, "copper", 0.13], [41.4, "winding", 0.15], [42.0, "copper", 0.12]]) { pin(b, at, x, 1.52, 0.14); coil(b, p, at, x, 1.54, r, 4, 0.007, 0.03); }
  for (let i = 0; i < 4; i++) tin(b, at(42.62 + 0.15 * i, 0.12, 0.88), 0.055, 0.12 + 0.07 * chance(i, 2), i % 2 ? "copper" : "tin", i % 2 ? 0.3 : 0.7);
  coat(b, at, 38.32, 1.7, "drab", 0.9, 0.9, 2); hat(b, at, 38.7 + 0.02, 1.8, "soot", 1.2);
  // The armature being wound turns on two horses. A third of its coils are still off.
  const [s, l, h] = [40.95, 7.15, z(0.95)]; b.shade = 0.8;
  for (const k of both) { const x = s + k * 0.42; for (const e of both) stick(b, "oak", [x, l + e * 0.27, z(0)], [x, l + e * 0.05, h - 0.03], 0.08, 0.05, X); b.block("oak", about(x, 0.035), about(l, 0.1), [h - 0.07, h - 0.025], 0.006); b.block("oak", about(x, 0.025), about(l, 0.24), [z(0.24), z(0.31)], 0.006); } for (const e of both) b.block("oak", about(s, 0.42), about(l + e * 0.18, 0.02), [z(0.25), z(0.3)], 0.006);
  b.shade = 0.95; armature(b, [s - 0.5, l, h], [s + 0.5, l, h], 0.17, 0.62);
  for (let i = 0; i < 4; i++) b.pipe("duck", [[s - 0.12 + 0.01 * i, l + 0.16, h - 0.03], [s - 0.2 - 0.05 * i, l + 0.3, h - 0.3 - 0.06 * i], [s - 0.1, l + 0.34 + 0.03 * i, z(0.02)], [s + 0.2, l + 0.4 + 0.04 * i, z(0.006)]], 0.0035, { bend: 0.1, n: 4 });
  // The motor itself: its lower half on blocks with two poles and their coils, the upper leaned beside it.
  const [m, ml] = [43.45, 7.2], R = 0.3, shell = (c, from, axis = 0) => { const n = 14, pts = (r) => Array.from({ length: n + 1 }, (_, i) => { const w = from + (i * PI) / n; return [c[1] + r * cos(w), c[2] + r * sin(w)]; }); b.cut("cast", "s", [c[0] - 0.24, c[0] + 0.24], [...pts(R), ...pts(R - 0.055).reverse()], { bevel: 0.006 }); for (const k of both) b.block("cast", [c[0] - 0.24, c[0] + 0.24], order(c[1] + k * (R - 0.01), c[1] + k * (R + 0.05)), order(c[2], c[2] + (from < 0 ? -0.035 : 0.035)), 0.006); };
  b.shade = 0.75; for (const k of both) b.block("board", about(m + k * 0.17, 0.06), about(ml, 0.36), [z(0), z(0.1)], 0.01); b.shade = 0.9;
  shell([m, ml, z(0.44)], -PI); b.block("cast", about(m, 0.1), about(ml, 0.1), [z(0.185), z(0.26)], 0.01).block("winding", about(m, 0.17), about(ml, 0.155), [z(0.2), z(0.255)], 0.02); for (const k of both) b.block("winding", about(m, 0.16), order(ml + k * 0.245, ml + k * 0.18), [z(0.28), z(0.42)], 0.016);
  for (const k of both) b.turned("bronze", [m + k * 0.24, ml, z(0.44)], [m + k * 0.31, ml, z(0.44)], [[0, 0.03], [0, 0.055], [1, 0.05], [1, 0.03]], 14);
  const u = [m + 0.72, ml, z(0.0)]; b.cut("cast", "z", [u[2], u[2] + 0.48], [...Array.from({ length: 13 }, (_, i) => { const w = -PI / 2 + (i * PI) / 12; return [u[0] + 0.0 + R * cos(w), u[1] + R * sin(w)]; }), ...Array.from({ length: 13 }, (_, i) => { const w = PI / 2 - (i * PI) / 12; return [u[0] + (R - 0.055) * cos(w), u[1] + (R - 0.055) * sin(w)]; })], { bevel: 0.006 }); b.block("winding", [u[0] + 0.19, u[0] + 0.24], about(u[1], 0.12), [z(0.08), z(0.4)], 0.016);
  return b;
}
// The stove, a bench by it, water against fire.
const STOVE = [54.7, -3.35];
function warm() {
  const b = make(5), [s, l] = STOVE, roof = 8.75 + 3 * (1 - Math.abs(l) / 9.2);
  stove(b, [s, l, z(0)], { r: 0.29, high: 1.12, top: roof, pipe: 0.085, way: PI / 2 });
  b.shade = 0.8; b.turned("tin", [s, l, roof - 0.12], [s, l, roof - 0.1], [[0, 0.086], [0, 0.24], [1, 0.24], [1, 0.086]], 20);
  // A kettle, a scuttle, a bench made of a plank.
  b.shade = 0.9; b.turned("tin", [s - 0.02, l + 0.03, z(1.12)], [s - 0.02, l + 0.03, z(1.28)], [[0, 0.095], [0.15, 0.1], [0.6, 0.085], [0.85, 0.05], [0.95, 0.05], [1, 0.012]], 18, 1).pipe("tin", [[s + 0.06, l + 0.05, z(1.17)], [s + 0.13, l + 0.07, z(1.21)], [s + 0.15, l + 0.075, z(1.26)]], 0.013, { bend: 0.03, n: 7 }); b.pipe("rust", [[s - 0.1, l + 0.03, z(1.22)], [s - 0.07, l + 0.03, z(1.36)], [s + 0.04, l + 0.03, z(1.36)], [s + 0.06, l + 0.03, z(1.22)]], 0.005, { bend: 0.04, n: 5 });
  b.shade = 0.7; b.turned("black", [s + 0.62, l - 0.35, z(0.01)], [s + 0.62, l - 0.35, z(0.32)], [[0, 0.1], [0.05, 0.12], [1, 0.17]], 16, 2); for (let i = 0; i < 16; i++) { let k = 0; const w = 6 * chance(i, 1), r = 0.11 * chance(i, 2); b.lump("coal", [s + 0.62 + r * cos(w), l - 0.35 + r * sin(w), z(0.29)], 0.035, () => chance(i + k++, 3)); }
  b.shade = 0.85; b.block("fir", [51.9, 53.45], [-3.95, -3.65], [z(0.42), z(0.46)], 0.008); for (const x of [52.1, 53.25]) b.block("board", about(x, 0.025), [-3.92, -3.68], [z(0), z(0.42)], 0.006); pail(b, [52.2, -3.8, z(0.46)], 0.075, 0.13, 0.5); pail(b, [53.0, -3.75, z(0.46)], 0.068, 0.12, 1.5);
  return b;
}
// --- The store in the corner. ---
const C0 = stores.corner.s[0] + 0.06, C1 = stores.corner.s[1], CL = stores.corner.l;
function store() {
  const b = make(5), e = wallE(C1, UP), w = wallW(C0, UP), s = upS;
  // Along the fire wall: pigeon holes with bolts, then insulators, sockets and globes in rows.
  const [a, c] = [-8.65, -4.55]; shelves(b, e, [a, c], [0.1, 0.5, 0.9, 1.3, 1.65, 2.0], 0.36, { parts: 3, top: 2.35 });
  const bay = (c - a) / 4, put = (i, h, n, make1) => { for (let k = 0; k < n; k++) make1(e(a + i * bay + 0.1 + ((bay - 0.2) * (k + 0.5)) / n, 0.2 + 0.05 * (chance(k, h + i) - 0.5), h), k); };
  const knob = (p) => b.turned("porcelain", p, sum(p, Z, 0.075), [[0, 0.036], [0.3, 0.038], [0.42, 0.024], [0.58, 0.024], [0.7, 0.038], [0.95, 0.03], [1, 0.012]], 7, 1), bell = (p) => b.turned(chance(p[1], p[2]) < 0.5 ? "green" : "rubber", p, sum(p, Z, 0.12), [[0, 0.05], [0.35, 0.047], [0.4, 0.034], [0.55, 0.036], [0.8, 0.034], [1, 0.015]], 8, 1);
  const lamp = (p) => { b.turned("white", sum(p, Z, 0.045), sum(p, Z, 0.15), [[0, 0.012], [0.3, 0.025], [0.65, 0.032], [0.88, 0.022], [1, 0.004]], 7); b.turned("brass", p, sum(p, Z, 0.045), [[0, 0.013], [1, 0.014]], 6, 1); }, globe = (p) => b.turned("porcelain", p, sum(p, Z, 0.2), [[0, 0.05], [0.12, 0.05], [0.18, 0.07], [0.5, 0.1], [0.82, 0.07], [1, 0.035]], 12, 1);
  b.shade = 0.9; put(0, 1.3, 9, knob); put(0, 1.65, 9, knob); put(1, 1.3, 7, bell); put(1, 1.65, 7, bell); put(1, 2.0, 6, bell); put(2, 1.65, 9, lamp); put(2, 2.0, 9, lamp); put(3, 1.3, 4, globe); put(3, 1.65, 4, globe); put(2, 1.3, 8, lamp);
  for (const i of [0, 1, 2, 3]) for (const h of [0.5, 0.9]) for (let k = 0; k < 4; k++) { const x = a + i * bay + 0.05 + (k * (bay - 0.08)) / 4; b.shade = 0.75 + 0.3 * chance(k + i * 4, h); slab(b, "fir", e, [x, x + (bay - 0.08) / 4 - 0.015], [0.05, 0.345], [h, h + 0.24], 0.004); slab(b, "cream", e, [x + 0.05, x + 0.15], [0.345, 0.347], [h + 0.11, h + 0.17], 0); b.studs("rust", [e(x + 0.1, 0.345, h + 0.07)], [-1, 0, 0], 0.012, 1.4); }
  for (const i of [0, 1, 2, 3]) { b.shade = 0.7 + 0.3 * chance(i, 5); const p = e(a + (i + 0.5) * bay, 0.2, 0.1); if (i % 2) barrel(b, p, sum(p, Z, 0.32), 0.13, { seed: i }); else wad(b, i ? "rope" : "duck", p, 0.17, i, 0.9); }
  b.shade = 0.85; for (const i of [0, 3]) crate(b, order(C1 - 0.33, C1 - 0.05), about(a + (i + 0.5) * bay, 0.35), [z(2.0), z(2.24)], { rows: 1, seed: i });
  // Opposite: coils of wire on pegs and on the floor, spare lamps' cord, brooms.
  b.shade = 0.8; slab(b, "board", w, [-8.6, -4.7], [0, 0.03], [1.75, 1.87], 0.004);
  [["copper", 0.24, 0.011], ["rubber", 0.22, 0.012], ["copper", 0.2, 0.009], ["winding", 0.23, 0.01], ["rubber", 0.24, 0.014], ["tin", 0.2, 0.008]].forEach(([p, r, t], i) => { const x = -8.3 + i * 0.64; pin(b, w, x, 1.8, 0.2, 0.03); coil(b, p, w, x, 1.83, r, 4, t, 0.06); });
  for (const [x, r] of [[-8.2, 0.33], [-7.35, 0.3], [-6.5, 0.27]]) spool(b, w(x - 0.24, 0.42, r), w(x + 0.24, 0.42, r), r, chance(x) < 0.5 ? "copper" : "rubber", { cheek: "fir", fill: 0.75, n: 16, turns: 5 });
  // The counter under the windows with a scale, a book on a string, a box of fuses.
  workbench(b, s, 55.0, 61.4, 0.92, 0.5, { seed: 12, legs: 4 }); const T = 0.92;
  b.shade = 0.9; const k = 58.2; slab(b, "cast", s, [k - 0.2, k + 0.2], [0.17, 0.37], [T, T + 0.05], 0.012); b.rod("cast", s(k, 0.27, T + 0.05), s(k, 0.27, T + 0.26), 0.014, 0.011, 8); stick(b, "brass", s(k - 0.2, 0.27, T + 0.24), s(k + 0.2, 0.27, T + 0.27), 0.022, 0.012, Z); for (const q of both) { b.turned("brass", s(k + q * 0.2, 0.27, T + 0.12 + q * 0.015), s(k + q * 0.2, 0.27, T + 0.14 + q * 0.015), [[0, 0.03], [0.5, 0.075], [1, 0.085]], 16, 2); b.rod("brass", s(k + q * 0.2, 0.27, T + 0.13 + q * 0.015), s(k + q * 0.2, 0.27, T + 0.255 + q * 0.015), 0.004, 0.004, 5); }
  slab(b, "leather", s, [59.0, 59.32], [0.15, 0.39], [T, T + 0.035], 0.004); b.shade = 1; slab(b, "cream", s, [59.01, 59.31], [0.16, 0.38], [T + 0.035, T + 0.04], 0); b.shade = 0.9;
  crate(b, [56.0, 56.5], [CL[0] + 0.1, CL[0] + 0.4], [z(T), z(T + 0.14)], { rows: 1, lid: false, seed: 5 }); for (let i = 0; i < 14; i++) b.rod(i % 3 ? "porcelain" : "copper", s(56.04 + 0.032 * i, 0.15, T + 0.1), s(56.04 + 0.032 * i, 0.34, T + 0.1 + 0.02 * chance(i)), 0.012, 0.012, 7);
  for (let i = 0; i < 7; i++) { b.shade = 0.8 + 0.3 * chance(i, 8); b.block(i % 2 ? "ash" : "oak", [55.3, 57.0 + 0.5 * chance(i, 2)], about(CL[0] + 0.13 + 0.05 * i, 0.02), [z(0.23), z(0.27)], 0.004); }
  for (let i = 0; i < 3; i++) { b.shade = 0.8; b.turned("cast", s(60.0 + 0.36 * i, 0.28, 0.23), s(60.0 + 0.36 * i, 0.28, 0.35), [[0, 0.02], [0, 0.13], [0.2, 0.14], [0.8, 0.14], [1, 0.13], [1, 0.02]], 18); }
  return b;
}
// --- The landing of the stairs, where the night men wait. ---
const [Q0, Q1] = stores.landing.s, QL = stores.landing.l;
function landing() {
  const b = make(5), w = wallW(Q0 + 0.06, UP), e = wallE(Q1, UP), n = upN, p = wallS(QL[0] + 0.06, UP);
  // Lockers with doors of matched boards, one ajar.
  const [x0, x1] = [1.08, 2.88]; b.shade = 0.8; slab(b, "matched", w, [x0, x1], [0, 0.42], [0.06, 1.9], 0.004); slab(b, "matched", w, [x0 - 0.03, x1 + 0.03], [0, 0.46], [1.9, 1.94], 0.005); slab(b, "board", w, [x0 + 0.02, x1 - 0.02], [0.02, 0.4], [0, 0.06], 0);
  for (let i = 0; i < 4; i++) {
    const a = x0 + 0.02 + i * 0.443, c = a + 0.415; b.shade = 0.9 + 0.2 * chance(i, 2);
    if (i === 2) { toned(b, 0.25, () => sheet(b, "soot", w, [a, c], [0.12, 1.85], 0.4215)); b.shade = 0.95; stick(b, "matched", w(c, 0.43, 0.98), w(c - 0.2, 0.79, 0.98), 1.72, 0.02, unit(less(w(0, 1, 0), w(-1.8, 0, 0))));
      continue; }
    slab(b, "matched", w, [a, c], [0.42, 0.44], [0.12, 1.85], 0); b.shade = 0.6; for (let j = 1; j < 5; j++) sheet(b, "matched", w, [a + j * 0.083 - 0.002, a + j * 0.083 + 0.002], [0.13, 1.84], 0.4412); b.shade = 0.9; for (const h of [0.35, 1.62]) slab(b, "matched", w, [a + 0.01, c - 0.01], [0.44, 0.452], [h, h + 0.09], 0);
    b.ball("worn", w(c - 0.05, 0.465, 1.02), 0.016, 6); b.studs("brass", [w(a + 0.2, 0.441, 1.75)], X, 0.02, 0.2);
  }
  for (const [x, r] of [[1.4, 0.12], [2.0, 0.1]]) b.turned("tin", w(x, 0.2, 1.94), w(x, 0.2, 1.94 + r * 1.6), [[0, r], [1, r * 0.9]], 14, 1);
  // Coats and hats over the two cots, for the window toward the shop is between.
  slab(b, "board", w, [5.0, 6.3], [0, 0.03], [1.62, 1.74], 0.004); coat(b, w, 5.25, 1.66, "frame", 1.6, 0.9, 5); coat(b, w, 5.75, 1.66, "drab", 0.6, 0.86, 8); hat(b, w, 6.1, 1.72, "soot", 1.4, 0.1);
  for (const [l0, seed] of [[4.72, 1], [6.8, 2]]) cot(b, [Q0 + 0.1, l0], seed);
  // A wash basin on the wall over a pail, with a tap, a glass, a towel on a roller.
  const y = 1.7; b.shade = 0.9; slab(b, "oak", e, [y - 0.45, y + 0.45], [0, 0.46], [0.78, 0.82], 0.006); b.turned("porcelain", e(y, 0.24, 0.83), e(y, 0.24, 0.7), [[0, 0.2], [0.05, 0.19], [0.5, 0.16], [1, 0.06]], 26, 3); toned(b, 0.7, () => b.turned("porcelain", e(y, 0.24, 0.822), e(y, 0.24, 0.832), [[0, 0.188], [0.5, 0.215], [1, 0.205]], 26)); slab(b, "oak", e, [y - 0.45, y + 0.45], [0, 0.02], [0.82, 1.0], 0.004);
  for (const k of both) stick(b, "rust", e(y + k * 0.36, 0.01, 0.5), e(y + k * 0.36, 0.4, 0.775), 0.035, 0.008, Y); b.pipe("worn", [e(y, 0.02, 0.0), e(y, 0.05, 0.02), e(y, 0.05, 1.06), e(y, 0.1, 1.08)], 0.012, { bend: 0.03, n: 7 }).turned("brass", e(y, 0.05, 1.07), e(y, 0.2, 1.07), [[0, 0.014], [0.7, 0.014], [0.75, 0.018], [1, 0.012]], 10, 1).rod("brass", e(y - 0.035, 0.11, 1.115), e(y + 0.035, 0.11, 1.115), 0.006, 0.006, 6).rod("brass", e(y, 0.11, 1.07), e(y, 0.11, 1.115), 0.005, 0.005, 6).pipe("brass", [e(y, 0.2, 1.07), e(y, 0.215, 1.035)], 0.009, { n: 7 }); b.pipe("tin", [e(y, 0.24, 0.71), e(y, 0.24, 0.3)], 0.018, { n: 8 });
  bucket(b, e(y, 0.24, 0), { seed: 2, water: 0.4 }); b.shade = 0.9; slab(b, "walnut", e, [y - 0.19, y + 0.19], [0, 0.025], [1.3, 1.82], 0.006); toned(b, 0.75, () => sheet(b, "jacket", e, [y - 0.155, y + 0.155], [1.335, 1.785], 0.0262)); b.block("cream", ...[[y + 0.3, 0.2]].flatMap(([q, d]) => { const c = e(q, d, 0); return [about(c[0], 0.025), about(c[1], 0.04)]; }), [z(0.82), z(0.845)], 0.006);
  b.shade = 0.9; b.rod("ash", e(y + 0.6, 0.07, 1.4), e(y + 0.95, 0.07, 1.4), 0.018, 0.018, 9); for (const q of [0.59, 0.96]) slab(b, "oak", e, [y + q - 0.01, y + q + 0.01], [0, 0.09], [1.36, 1.44], 0.003); for (const k of both) b.surface("duck", [0, 0.4, 0.8].map((h) => Array.from({ length: 8 }, (_, i) => e(y + 0.63 + i * 0.041, 0.07 + k * (0.021 + 0.006 * sin(i * 2 + h * 5)), 1.4 - h * (1 + 0.02 * sin(i)))))); 
  // The table with a lamp that is not lit, cards, and two boxes to sit on, along the south wall of the room.
  const t = [59.3, 60.5]; b.shade = 0.85; slab(b, "oak", p, t, [0.03, 0.6], [0.7, 0.73], 0.006); for (const x of [t[0] + 0.06, t[1] - 0.06]) for (const q of [0.09, 0.54]) slab(b, "oak", p, [x - 0.03, x + 0.03], [q - 0.03, q + 0.03], [0, 0.7], 0.005);
  b.shade = 1; for (let i = 0; i < 9; i++) lying(b, i % 3 ? "white" : "cream", p(59.6 + 0.09 * (i % 5), 0.25 + 0.12 * chance(i, 1), 0.7312 + 0.0004 * i), 0.062, 0.09, 3 * chance(i, 2)); b.shade = 0.8; for (const [x, d] of [[59.45, 0.45], [60.3, 0.42]]) b.turned("tin", p(x, d, 0.73), p(x, d, 0.81), [[0, 0.036], [1, 0.04]], 12, 2);
  b.shade = 0.9; const c = p(60.15, 0.2, 0.73); b.turned("tin", c, sum(c, Z, 0.09), [[0, 0.075], [0.3, 0.078], [0.6, 0.05], [1, 0.03]], 16, 1).turned("jacket", sum(c, Z, 0.09), sum(c, Z, 0.33), [[0, 0.03], [0.2, 0.045], [0.45, 0.028], [1, 0.024]], 14).turned("porcelain", sum(c, Z, 0.17), sum(c, Z, 0.28), [[0, 0.13], [1, 0.045]], 20);
  crate(b, [59.45, 59.85], [QL[0] + 0.78, QL[0] + 1.12], [z(0), z(0.44)], { seed: 9 }); lantern(b, e, 0.75, 1.85, 0.1);
  return b;
}
// A folding cot with a tick of straw, a blanket and a pillow. It lies along l.
function cot(b, [s, l], seed) {
  const W = 0.72, L = 1.88, h = 0.42, sag = (x) => 0.05 * sin(PI * x); b.shade = 0.85;
  for (const x of [0.03, W - 0.03]) b.block("ash", about(s + x, 0.022), [l, l + L], [z(h - 0.05), z(h)], 0.006);
  for (const y of [0.22, L / 2, L - 0.22]) for (const k of both) stick(b, "ash", [s + W / 2 - k * (W / 2 - 0.03), l + y + k * 0.018, z(0)], [s + W / 2 + k * (W / 2 - 0.03), l + y + k * 0.018, z(h - 0.02)], 0.04, 0.024, Y);
  const cloth = (paint, l0, l1, up, tone, n = 10, m = 10, over = 0) => { b.shade = tone; b.surface(paint, Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => { const x = i / n, y = mix(l0, l1, j / m), edge = min(1, 7 * x, 7 * (1 - x)); return [s + 0.02 + (W - 0.04) * x, l + y, z(h) + up * edge ** 0.5 - sag(x) + 0.018 * sin(j * 1.7 + i * 0.9 + seed) * edge - over * (1 - edge)]; }))); };
  cloth("duck", 0.02, L - 0.02, 0.09, 0.8); cloth(seed > 1 ? "claret" : "drab", 0.5, L + 0.01, 0.115, seed > 1 ? 0.55 : 0.8, 12, 12, 0.1); cloth("cream", 0.06, 0.4, 0.19, 0.75, 8, 6);
}

const l = N, S = inner.l[0];
export const repairSolids = [
  [BODY[0] - 3.55, BODY[0] + 3.55, BODY[1] - 1.12, BODY[1] + 1.12], [46.6, 47.3, -3.15, -2.65], [40.55, 41.55, -6.2, -5.7],
  [TRUCK - 1.5, TRUCK + 1.5, l - 1.6, l + 1.75], [GATE.s - 0.72, GATE.s + 0.72, GATE.l[0] - 0.1, GATE.l[0] + 0.1], [GATE.s - 0.72, GATE.s + 0.72, GATE.l[1] - 0.1, GATE.l[1] + 0.1],
  [52.95, 57.15, 5.75, 7.8], [56.45, 57.35, 8.1, 8.79],
  [B[0], B[1], S, S + DEEP + 0.05], [37.98, 38.45, -6.95, -5.65], [DRILL - 0.25, DRILL + 0.5, S, S + 1.05], [LATHE[0] - 0.1, LATHE[1] + 0.1, S + 0.8, S + 1.35], [51.7, 52.8, S, S + 1.1],
  [38.4, 44.3, 8.12, 8.79], [40.4, 41.5, 6.85, 7.45], [43.1, 44.55, 6.8, 7.55],
  [STOVE[0] - 0.42, STOVE[0] + 0.8, STOVE[1] - 0.6, STOVE[1] + 0.42], [51.85, 53.5, -4.0, -3.6],
  [C1 - 0.4, C1, CL[0], -4.5], [C0, C0 + 0.75, CL[0], -6.1], [55.0, 61.4, CL[0], CL[0] + 0.55],
  [Q0, Q0 + 0.52, 1.02, 2.94], [Q0, Q0 + 0.88, 4.65, 8.72], [Q1 - 0.5, Q1, 1.2, 2.2], [59.3, 60.5, QL[0], QL[0] + 0.66], [59.4, 59.9, QL[0] + 0.7, QL[0] + 1.15],
];
export function buildRepair(f) {
  f.later("body on horses", body), f.jobs.push(() => { const m = f.fine.find((x) => x.name === "body on horses"); m.position.set(BODY[0], UP + LIFT, -BODY[1]); });
  f.later("truck", truck), f.jobs.push(() => { const m = f.fine.find((x) => x.name === "truck"); m.position.set(TRUCK, UP + RAIL, -N); });
  for (const [name, make1] of [["horses", horses], ["gantry", gantry], ["fitters", fitters], ["shafting", shafting], ["drill", drill], ["lathe", lathe], ["shop motor", motor], ["winders", winders], ["wheel sets", spares], ["shop stove", warm], ["store", store], ["landing", landing]]) f.later(name, make1);
}
