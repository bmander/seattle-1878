import * as T from "three";
import { FORGE } from "./powerPaint.js";
import { inner } from "./powerPlan.js";
import { glowMaterial } from "../machinery/workshop.js";
import { PI, TAU, about, barrel, both, bricks, bucket, carWheel, chain, chance, coat, cos, crate, gearWheel, hammer, lowN, lowS, make, max, min, mix, mound, order, outOf, sand, shovel, sin, slab, spike, spool, staves, hoop, stick, stove, toned, tongs, vise, wad, wheelSet, workbench, abs, broom, unit, tin } from "./powerThings.js";
// The basement under the cars. The smith has the end toward the dynamos: the forge at the
// south wall with its bellows, the anvil, the tub, a bench and a rack of iron, and across the
// house the press that pushes wheels off their axles. West of him lies what a railway keeps:
// sand, rails, ties, wire, oil, stoves for the winter. The Sanborn map gives a blacksmith
// here and nothing more. All of this is ours.
const Z = [0, 0, 1], [FS, FL] = FORGE, WALL = inner.l[0], HEARTH = 0.76;
const [H0, H1, L0, L1] = [FS - 0.86, FS + 0.84, FL - 0.62, FL + 0.6];

function forge() {
  const b = make(5);
  bricks(b, [H0, H1], [L0, L1], [0, HEARTH - 0.05], { seed: 3, top: false });
  // The rim is of iron, the fire lies in a pot in the middle, with fine coal banked round it.
  b.shade = 0.9;
  for (const l of [[L0 - 0.02, L0 + 0.02], [L1 - 0.02, L1 + 0.02]]) b.block("rust", [H0 - 0.02, H1 + 0.02], l, [HEARTH - 0.09, HEARTH + 0.045], 0.006);
  for (const s of [[H0 - 0.02, H0 + 0.02], [H1 - 0.02, H1 + 0.02]]) b.block("rust", s, [L0, L1], [HEARTH - 0.09, HEARTH + 0.045], 0.006);
  b.shade = 0.7; b.box("soot", [H0, H1], [L0, L1], [HEARTH - 0.08, HEARTH]);
  b.turned("soot", [FS, FL, HEARTH + 0.002], [FS, FL, HEARTH + 0.11], [[0, 0.44], [0.55, 0.38], [1, 0.27], [0.8, 0.2], [0.35, 0.13]], 22);
  for (let i = 0; i < 150; i++) {
    const w = TAU * chance(i, 1), q = 0.21 + 0.28 * chance(i, 2) ** 0.8, x = FS + q * cos(w) * (1 + 0.5 * chance(i, 5)), y = FL + q * sin(w);
    let k = 0;
    if (abs(y - FL) < 0.55) b.lump(q < 0.26 ? "ashes" : "coal", [x, y, HEARTH + 0.02 + 0.1 * max(0, 1 - (q - 0.2) / 0.24)], 0.016 + 0.022 * chance(i, 3), () => chance(i + k++, 7));
  }
  b.shade = 0.9;
  // Two pieces of work lie with their ends in the fire.
  b.rod("rust", [FS + 0.05, FL + 0.04, HEARTH + 0.12], [FS + 0.2, L1 + 0.42, HEARTH + 0.13], 0.011, 0.011, 8).rod("rust", [FS - 0.08, FL + 0.02, HEARTH + 0.12], [FS - 0.5, L1 + 0.3, HEARTH + 0.12], 0.009, 0.009, 6);
  // An arch in the front for the ashes, with the poker and the rake beside it.
  b.shade = 0.35; b.face("soot", ...[[-0.2, 0.02], [0.2, 0.02], [0.2, 0.28], [0.14, 0.37], [0, 0.41], [-0.14, 0.37], [-0.2, 0.28]].map(([x, z]) => [FS - 0.3 + x, L1 + 0.0065, z])); b.shade = 0.9;
  mound(b, "ashes", [FS - 0.3, L1 + 0.13, 0], 0.24, 0.09, 26, 0.018, 4, 0.55);
  // A rail along the front, and the tongs over it that the smith wants next.
  const at = (x, y, z) => [x, L1 + 0.02 + y, z];
  for (const x of [H0 + 0.12, H1 - 0.12]) b.pipe("rust", [at(x, 0, HEARTH - 0.05), at(x, 0.09, HEARTH - 0.05)], 0.01, { n: 6 });
  b.rod("rust", at(H0 + 0.06, 0.09, HEARTH - 0.05), at(H1 - 0.06, 0.09, HEARTH - 0.05), 0.011, 0.011, 8);
  for (const [x, long, seed] of [[H1 - 0.24, 0.52, 1], [H1 - 0.36, 0.46, 2], [H1 - 0.49, 0.56, 3], [FS + 0.06, 0.5, 6]]) tongs(b, at, x, 0.085, HEARTH - 0.045, long, seed);
  return b;
}
// The hood of sheet iron, and its pipe that goes out through the wall beside the window.
function hood() {
  const b = make(5), [z0, z1, z2] = [1.72, 1.86, 2.4], c = [FS, FL - 0.1], low = [[H0 + 0.02, L0 - 0.02], [H1 - 0.02, L0 - 0.02], [H1 - 0.02, L1 - 0.08], [H0 + 0.02, L1 - 0.08]], r = 0.13;
  b.shade = 0.72;
  low.forEach((p, i) => {
    const q = low[(i + 1) % 4], up = (k) => [c[0] + Math.sign(k[0] - c[0]) * r * 0.95, c[1] + Math.sign(k[1] - c[1]) * r * 0.95, z2];
    b.shade = 0.6 + 0.12 * (i % 2);
    b.face("rust", [...p, z0], [...q, z0], [...q, z1], [...p, z1]).face("rust", [...p, z1], [...q, z1], up(q), up(p));
    b.rod("rust", [...p, z1], up(p), 0.008, 0.008, 5);
    b.rod("rust", [...p, z0], [...q, z0], 0.012, 0.012, 6);
    b.studs("rust", Array.from({ length: 9 }, (_, j) => [mix(p[0], q[0], (j + 0.5) / 9), mix(p[1], q[1], (j + 0.5) / 9), z1 + 0.012]).map((x) => [x[0], x[1], x[2] - 0.03]), i === 2 ? [0, 1, 0] : i === 0 ? [0, -1, 0] : [i === 1 ? 1 : -1, 0, 0], 0.007, 0.5);
  });
  b.shade = 0.5; b.box("rust", [H0 + 0.02, H1 - 0.02], [L0 - 0.022, L0 - 0.016], [HEARTH + 0.04, z0]); // the back plate
  b.shade = 0.8;
  for (const s of [H0 + 0.05, H1 - 0.05]) b.block("rust", about(s, 0.022), [L0 - 0.016, L0 + 0.012], [HEARTH, z0], 0.003);
  for (const s of [H0 + 0.06, H1 - 0.06]) b.rod("rust", [s, L1 - 0.09, z0 + 0.02], [s, L1 - 0.09, 3.24], 0.007, 0.007, 6);
  const out = FS + 1.75, high = 2.68;
  b.shade = 0.7; b.pipe("jacket", [[...c, z2 - 0.03], [...c, high], [out, c[1], high], [out, WALL - 0.02, high]], r, { bend: 0.24, n: 18 });
  for (const s of [FS + 0.55, FS + 1.15]) b.turned("jacket", [s - 0.02, c[1], high], [s + 0.02, c[1], high], [[0, r], [0.2, r + 0.006], [0.8, r + 0.006], [1, r]], 18);
  b.turned("jacket", [out, -8.1, high], [out, -8.06, high], [[0, r], [0.2, r + 0.006], [0.8, r + 0.006], [1, r]], 18);
  b.turned("tin", [out, WALL + 0.004, high], [out, WALL + 0.02, high], [[0, r + 0.12], [0.7, r + 0.11], [1, r]], 20);
  b.pipe("rust", [[FS + 0.86, c[1] - r - 0.01, high - 0.02], [FS + 0.86, c[1], high - r - 0.012], [FS + 0.86, c[1] + r + 0.01, high - 0.02], [FS + 0.86, c[1] + r + 0.01, 3.24]], 0.006, { bend: 0.1, n: 5 });
  b.shade = 0.9;
  return b;
}
// Coals that glow by their own light.
function coals() {
  const b = make(5, [FS, FL, HEARTH + 0.08]);
  for (let i = 0; i < 46; i++) { const w = TAU * chance(i, 21), q = 0.17 * Math.sqrt(chance(i, 22)); let k = 0; b.lump("coal", [FS + q * cos(w), FL + q * sin(w), HEARTH + 0.085 + 0.05 * (1 - q / 0.17)], 0.022 + 0.016 * chance(i, 23), () => chance(i + k++, 24)); }
  return b;
}
// --- The bellows: two lungs of leather between three boards, narrow at the nozzle. ---
const NOSE = H0 - 0.16, TAIL = NOSE - 1.7, MID = 0.98;
const pear = (k) => 0.05 + 0.5 * sin(min(1, k * 1.32) * PI * 0.5) ** 1.25 * (k > 0.76 ? Math.sqrt(max(0, 1 - ((k - 0.76) / 0.245) ** 2)) * 0.96 + 0.04 : 1);
const plan = () => { const side = Array.from({ length: 17 }, (_, i) => { const k = i / 16; return [mix(NOSE, TAIL, k), pear(k)]; }); return [...side.map(([s, w]) => [s, FL - w]), ...side.reverse().map(([s, w]) => [s, FL + w])]; };
// One lung from the middle board, up or down, open as far as high at the tail.
function lung(b, way, high) {
  const ring = plan(), folds = 6, up = (s) => ((NOSE - s) / (NOSE - TAIL)) * high, was = b.shade;
  const rows = Array.from({ length: folds * 2 + 1 }, (_, i) => [...ring, ring[0]].map(([s, l]) => { const dip = i % 2 ? 0.045 : 0; return [mix(s, (NOSE + TAIL) / 2, dip), mix(l, FL, dip * 1.6), MID + way * (0.02 + (up(s) * i) / (folds * 2))]; }));
  rows.slice(1).forEach((row, i) => { b.shade = i % 2 ? 0.8 : 1.15; for (let j = 1; j < row.length; j++) b.face("leather", rows[i][j - 1], rows[i][j], row[j], row[j - 1]); });
  b.shade = 0.9; b.along = "s";
  const lid = ring.map(([s, l]) => [s, l, MID + way * (0.02 + up(s))]), top = lid.map(([s, l, z]) => [s, l, z + way * 0.03]);
  // The boards are fans of planks about the middle line.
  const n = ring.length / 2;
  for (const face of [lid, top]) for (let j = 1; j < n; j++) b.face("oak", face[j - 1], face[j], face[2 * n - 1 - j], face[2 * n - j]);
  lid.forEach((p, j) => { const k = (j + 1) % lid.length; b.face("oak", p, lid[k], top[k], top[j]); });
  if (way > 0) { b.block("oak", [TAIL + 0.1, TAIL + 1.3], [FL - 0.045, FL + 0.045], [MID + 0.02, MID + 0.02], 0); for (const s of [TAIL + 0.35, TAIL + 0.85]) { const z = MID + 0.05 + up(s); b.block("board", about(s, 0.05), about(FL, 0.4), [z, z + 0.04], 0.006); } b.block("stone", [TAIL + 0.42, TAIL + 0.72], about(FL + 0.06, 0.1), [MID + 0.05 + up(TAIL + 0.35), MID + 0.21 + up(TAIL + 0.35)], 0.012); }
  b.along = null; b.shade = was;
  return b;
}
const OPEN = 0.5, upper = () => lung(make(5, [NOSE, FL, MID]), 1, OPEN);
const BEAM = [(NOSE + TAIL) / 2 + 0.1, FL + 0.78, 1.94]; // where the pole of the bellows swings
function bellows() {
  const b = make(5);
  b.shade = 0.85; b.along = "s"; b.cut("oak", "z", [MID - 0.022, MID + 0.022], plan().map(([s, l]) => [mix(s, (NOSE + TAIL) / 2, -0.02), mix(l, FL, -0.05)]), { bevel: 0.006 }); b.along = null;
  lung(b, -1, 0.27);
  // The nozzle, a block of wood shod with iron, into the back of the pot.
  b.shade = 0.8; b.block("oak", [NOSE - 0.1, NOSE + 0.12], about(FL, 0.085), [MID - 0.075, MID + 0.06], 0.012);
  b.pipe("rust", [[NOSE + 0.08, FL, MID - 0.01], [H0 + 0.1, FL, MID - 0.04], [FS - 0.36, FL, HEARTH + 0.05]], 0.034, { bend: 0.12, n: 12 });
  // The frame that carries the middle board.
  for (const s of [TAIL + 0.16, NOSE - 0.2]) {
    const w = s < NOSE - 0.5 ? 0.62 : 0.4;
    for (const k of both) b.block("board", about(s, 0.045), about(FL + k * w, 0.045), [0, MID - 0.03], 0.008);
    b.block("board", about(s, 0.04), about(FL, w + 0.12), [MID - 0.075, MID - 0.022], 0.006).block("board", about(s, 0.03), about(FL, w), [0.2, 0.3], 0.006);
  }
  for (const k of both) stick(b, "board", [TAIL + 0.16, FL + k * 0.62, 0.25], [NOSE - 0.2, FL + k * 0.4, 0.25], 0.09, 0.04, Z);
  // The post of the pole.
  b.block("board", about(BEAM[0], 0.05), about(BEAM[1], 0.05), [0, BEAM[2] + 0.12], 0.01); stick(b, "board", [BEAM[0], BEAM[1], 0.5], [BEAM[0], FL + 0.56, 0.24], 0.07, 0.04, [1, 0, 0]);
  b.rod("rust", [BEAM[0], BEAM[1] - 0.07, BEAM[2]], [BEAM[0], BEAM[1] + 0.1, BEAM[2]], 0.012, 0.012, 8);
  b.shade = 0.9;
  return b;
}
// Its pole with the grip over the smith's place and the chain to the lower board.
function pole() {
  const b = make(5, BEAM), l = BEAM[1] + 0.075;
  b.turned("ash", [BEAM[0] - 0.95, l, BEAM[2]], [BEAM[0] + 1.75, l, BEAM[2] + 0.02], [[0, 0.036], [0.35, 0.035], [1, 0.021]], 10, 1);
  b.turned("walnut", [BEAM[0] + 1.68, l, BEAM[2] + 0.02], [BEAM[0] + 1.68, l, BEAM[2] - 0.32], [[0, 0.004], [0.55, 0.004], [0.56, 0.016], [0.9, 0.018], [1, 0.01]], 9, 1);
  chain(b, [[BEAM[0] - 0.9, l, BEAM[2] - 0.03], [BEAM[0] - 0.9, FL + 0.5, 1.4], [BEAM[0] - 0.9, FL + 0.44, 0.86]], 0.022);
  return b;
}
// --- The anvil on its block of elm, with what lies on it. ---
const A = [FS + 0.15, FL + 1.75], AZ = 0.79;
function anvil() {
  const b = make(6), [s, l] = A, foot = 0.5, x = (k) => s + k;
  b.shade = 0.8; b.turned("oak", [s, l, 0], [s, l, foot], [[0, 0.34], [0.05, 0.345], [0.9, 0.31], [1, 0.3]], 22, 1);
  for (const z of [0.08, 0.42]) b.turned("rust", [s, l, z - 0.02], [s, l, z + 0.02], [[0, 0.33], [0.1, 0.348 - z * 0.05], [0.9, 0.348 - z * 0.05], [1, 0.33]], 22);
  b.shade = 0.95;
  // Foot, waist and body are three castings of one form, the horn tapers up toward its point.
  b.block("cast", [x(-0.17), x(0.17)], [l - 0.13, l + 0.13], [foot, foot + 0.045], 0.014);
  b.cut("cast", "l", [l - 0.062, l + 0.062], [[x(-0.15), foot + 0.04], [x(0.15), foot + 0.04], [x(0.085), foot + 0.1], [x(0.078), foot + 0.14], [x(0.13), foot + 0.19], [x(0.2), AZ - 0.072], [x(0.2), AZ - 0.02], [x(-0.27), AZ - 0.02], [x(-0.27), AZ - 0.07], [x(-0.15), foot + 0.19], [x(-0.078), foot + 0.14], [x(-0.085), foot + 0.1]], { bevel: 0.012 });
  b.block("bright", [x(-0.275), x(0.15)], [l - 0.064, l + 0.064], [AZ - 0.028, AZ], 0.004);
  b.block("worn", [x(0.15), x(0.215)], [l - 0.055, l + 0.055], [AZ - 0.04, AZ - 0.016], 0.004);
  b.turned("worn", [x(0.2), l, AZ - 0.066], [x(0.49), l, AZ - 0.024], [[0, 0.054], [0.3, 0.05], [0.6, 0.037], [0.85, 0.02], [1, 0.006]], 16, 1);
  b.shade = 0.3; b.box("soot", about(x(-0.21), 0.012), about(l + 0.02, 0.012), [AZ, AZ + 0.0008]).rod("soot", [x(-0.245), l - 0.03, AZ], [x(-0.245), l - 0.03, AZ + 0.0008], 0.008, 0.008, 8); b.shade = 0.95;
  // Straps hold it to the block. A bar that will be a hook lies over the face.
  for (const k of both) for (const e of both) b.pipe("rust", [[x(k * 0.13), l + e * 0.12, foot + 0.05], [x(k * 0.15), l + e * 0.18, foot + 0.045], [x(k * 0.17), l + e * 0.27, foot - 0.02], [x(k * 0.17), l + e * 0.325, foot - 0.1]], 0.008, { bend: 0.03, n: 5 });
  b.pipe("rust", [[x(-0.05), l + 0.4, AZ + 0.02], [x(-0.02), l + 0.05, AZ + 0.012], [x(0.0), l - 0.08, AZ + 0.012], [x(0.06), l - 0.11, AZ + 0.012]], 0.0105, { bend: 0.03, n: 7 });
  hammer(b, [x(-0.24), l + 0.24, AZ + 0.03], [x(-0.12), l - 0.03, AZ + 0.028], 1.1, [1, 0.45, 0]);
  // Swages and a set hammer stand on the block, scale lies round it.
  for (const [w, r] of [[2.4, 0.26], [2.9, 0.25], [4.0, 0.26]]) { const p = [s + r * cos(w), l + r * sin(w)]; b.block("worn", about(p[0], 0.022), about(p[1], 0.022), [foot, foot + 0.09], 0.005); }
  for (let i = 0; i < 70; i++) { const w = TAU * chance(i, 31), q = 0.35 + 0.6 * chance(i, 32) ** 2, r = 0.006 + 0.012 * chance(i, 33), p = (a) => [s + q * cos(w) + r * cos(a), l + q * sin(w) + r * sin(a), 0.004 + 0.004 * chance(i, a)]; b.shade = 0.5 + 0.7 * chance(i, 34); b.face("rust", p(0.3), p(2.2), p(3.9), p(5.3)); }
  b.shade = 0.9;
  return b;
}
// The tub to quench in, the swage block, the leg vise and the bench, and the racks behind.
function smith() {
  const b = make(5), at = lowS, out = outOf(at);
  const [ts, tl] = [H1 + 0.42, FL + 0.32], a = [ts, tl, 0.02], c = [ts, tl, 0.6];
  staves(b, "oak", a, c, [[0, 0.27], [1, 0.32]], 16, 0.6, 4); for (const k of [0.15, 0.8]) hoop(b, a, c, k, 0.273 + 0.05 * k, 0.03, 16);
  b.shade = 0.3; b.face("wet", ...Array.from({ length: 16 }, (_, i) => [ts + 0.305 * cos((i * PI) / 8), tl + 0.305 * sin((i * PI) / 8), 0.5])); b.shade = 0.9;
  b.pipe("rust", [[ts + 0.3, tl - 0.1, 0.66], [ts + 0.33, tl - 0.12, 0.6], [ts + 0.12, tl, 0.42]], 0.009, { bend: 0.02, n: 5 });
  // The swage block on its stand: grooves of every size round its edge, holes through it.
  const [w0, wl] = [FS - 1.55, FL + 2.0], R = 0.19, e = (k, r, side) => Array.from({ length: 5 }, (_, i) => { const w = PI - (i * PI) / 4, x = k + r * cos(w), y = R - r * sin(w); return [[x, -y], [y, x], [-x, y], [-y, -x]][side]; });
  const ring = [0, 1, 2, 3].flatMap((side) => [[-0.19, -0.19]].map(([x, y]) => [[x, y], [-y, x], [-x, -y], [y, -x]][side]).concat(...[[-0.11, 0.034], [-0.02, 0.026], [0.055, 0.02], [0.115, 0.015]].map(([k, r]) => e(k * (side % 2 ? 0.9 : 1), r * (0.7 + 0.2 * side), side))));
  b.shade = 0.9;
  for (const k of both) for (const q of both) b.pipe("rust", [[w0 + k * 0.24, wl + q * 0.24, 0], [w0 + k * 0.17, wl + q * 0.17, 0.62]], 0.016, { n: 6 });
  for (const z of [0.2, 0.62]) for (const k of both) { const r = 0.17 + (0.62 - z) * 0.11; b.block("rust", about(w0, r + 0.02), about(wl + k * r, 0.012), about(z, 0.02), 0.003).block("rust", about(w0 + k * r, 0.012), about(wl, r + 0.02), about(z, 0.02), 0.003); }
  b.cut("cast", "z", [0.64, 0.75], ring.map(([x, y]) => [w0 + x, wl + y]), { bevel: 0.006, holes: [[-0.07, -0.06, 0.033, 12], [0.06, -0.07, 0.024, 10], [-0.06, 0.06, 0.022, 4], [0.07, 0.05, 0.03, 4]].map(([x, y, r, n]) => Array.from({ length: n }, (_, i) => [w0 + x + r * cos((i * TAU) / n + 0.78), wl + y + r * sin((i * TAU) / n + 0.78)])) });
  // The bench by the window, with a post vise that stands on the floor.
  const [B0, B1] = [34.25, 36.95];
  workbench(b, at, B0, B1, 0.88, 0.68, { seed: 9 });
  const v = 34.9, y = 0.79; b.shade = 0.95;
  b.cut("cast", "s", about(v, 0.028), [[WALL + y, 0.02], [WALL + y + 0.05, 0.02], [WALL + y + 0.045, 0.5], [WALL + y + 0.06, 0.96], [WALL + y + 0.03, 1.06], [WALL + y - 0.004, 1.06], [WALL + y - 0.004, 0.5]], { bevel: 0.006 });
  b.cut("cast", "s", about(v, 0.026), [[WALL + y + 0.06, 0.36], [WALL + y + 0.1, 0.36], [WALL + y + 0.17, 0.75], [WALL + y + 0.12, 0.98], [WALL + y + 0.055, 1.06], [WALL + y + 0.034, 1.06], [WALL + y + 0.1, 0.72]], { bevel: 0.006 });
  for (const [q, d] of [[0.002, 0.034], [0.036, 0.03]]) slab(b, "worn", at, [v - 0.075, v + 0.075], [y + q, y + q + d], [1.02, 1.075], 0.004);
  b.rod("worn", at(v, y - 0.04, 0.84), at(v, y + 0.27, 0.84), 0.017, 0.017, 10).rod("bright", at(v - 0.16, y + 0.255, 0.8), at(v + 0.14, y + 0.255, 0.88), 0.009, 0.009, 7);
  slab(b, "rust", at, [v - 0.07, v + 0.07], [0.67, 0.71], [0.76, 0.84], 0.004);
  // On the bench: a drill brace, chisels, a box of bolts, a rag.
  vise(b, at, 36.4, 0.7, 0.88, 1.1);
  crate(b, [35.4, 35.8], [WALL + 0.12, WALL + 0.36], [0.88, 1.0], { rows: 1, lid: false, seed: 5 });
  for (let i = 0; i < 26; i++) { const p = [35.45 + 0.3 * chance(i, 1), WALL + 0.17 + 0.14 * chance(i, 2), 0.915 + 0.05 * chance(i, 3)], w = 6 * chance(i, 4); b.shade = 0.6 + 0.5 * chance(i, 6); b.rod("rust", p, [p[0] + 0.07 * cos(w), p[1] + 0.07 * sin(w), p[2] + 0.02 * chance(i, 5)], 0.007, 0.007, 5).rod("rust", p, [p[0] - 0.012 * cos(w), p[1] - 0.012 * sin(w), p[2]], 0.013, 0.013, 6); }
  b.shade = 0.9; wad(b, "duck", at(36.05, 0.4, 0.88), 0.09, 3, 0.45);
  for (let i = 0; i < 5; i++) b.rod("worn", at(35.15 + 0.05 * i, 0.3 + 0.03 * chance(i, 1), 0.89), at(35.13 + 0.06 * i, 0.53, 0.892), 0.008, 0.011, 6);
  hammer(b, at(35.55, 0.58, 0.9), at(35.88, 0.52, 0.906), 1);
  // The racks on the wall: tongs over a bar, swages, fullers and flatters on their handles.
  const x0 = 28.0, x1 = 30.2;
  b.shade = 0.85; b.rod("rust", at(x0, 0.13, 1.62), at(x1, 0.13, 1.62), 0.012, 0.012, 8);
  for (const x of [x0 + 0.05, (x0 + x1) / 2, x1 - 0.05]) b.pipe("rust", [at(x, 0, 1.6), at(x, 0.13, 1.6), at(x, 0.13, 1.625)], 0.01, { bend: 0.015, n: 5 });
  for (let i = 0; i < 13; i++) if (i !== 4 && i !== 9) tongs(b, at, x0 + 0.16 + i * 0.155 + 0.03 * chance(i, 8), 0.125, 1.62, 0.44 + 0.2 * chance(i, 9), i + 11);
  b.shade = 0.8; slab(b, "board", at, [32.35, 33.95], [0, 0.03], [1.36, 1.46], 0.004); slab(b, "board", at, [32.35, 33.95], [0.03, 0.14], [1.42, 1.45], 0.004);
  for (let i = 0; i < 9; i++) { const x = 32.46 + i * 0.172, long = 0.36 + 0.1 * chance(i, 2); if (i === 6) continue; b.shade = 0.7 + 0.4 * chance(i, 3); b.turned("ash", at(x, 0.09, 1.45 - long), at(x, 0.09, 1.5), [[0, 0.014], [0.5, 0.015], [1, 0.011]], 7, 1); const k = 0.026 + 0.012 * chance(i, 5); slab(b, "worn", at, [x - k, x + k], [0.09 - 0.055, 0.09 + 0.055], [1.455, 1.455 + 2 * k], 0.007); }
  b.shade = 0.9;
  for (const [x, long] of [[32.6, 0.8], [32.85, 0.72]]) { spike(b, at, x, 0.98, 0.06, 0.06); }
  // Two sledges and the leather apron, horseshoes over nothing: here no horses are shod.
  for (const x of [33.35, 33.62]) { const p = at(x, 0.24, 0.03), q = at(x + 0.03, 0.08, 0.92); b.turned("ash", p, q, [[0, 0.018], [1, 0.015]], 8, 1); slab(b, "worn", at, [x - 0.09, x + 0.09], [0.2, 0.27], [0.0, 0.07], 0.012); }
  coat(b, at, 37.35, 1.7, "leather", 0.8, 0.95, 4);
  return b;
}
// Iron in bars on arms along the wall, and what is left of others on the floor.
const RACK = [20.4, 26.0];
function rack() {
  const b = make(4), at = lowS;
  for (const s of [RACK[0] + 0.3, (RACK[0] + RACK[1]) / 2, RACK[1] - 0.3]) {
    b.shade = 0.75; slab(b, "board", at, [s - 0.06, s + 0.06], [0.0, 0.1], [0, 2.4], 0.01); slab(b, "board", at, [s - 0.06, s + 0.06], [0, 0.5], [0.0, 0.08], 0.008);
    for (const z of [0.5, 0.98, 1.46, 1.94]) { b.shade = 0.85; slab(b, "board", at, [s - 0.045, s + 0.045], [0.1, 0.46], [z - 0.07, z], 0.006); stick(b, "board", at(s, 0.1, z - 0.27), at(s, 0.36, z - 0.075), 0.06, 0.04, [1, 0, 0]); slab(b, "rust", at, [s - 0.012, s + 0.012], [0.44, 0.456], [z - 0.04, z + 0.08], 0); }
  }
  let k = 0;
  const forms = [["o", 0.016, 9], ["o", 0.011, 12], ["q", 0.028, 6], ["f", 0.07, 5]];
  [0.5, 0.98, 1.46, 1.94].forEach((z, i) => {
    const [form, w, n] = forms[i];
    for (let j = 0; j < n; j++, k++) {
      const long = 3.9 + 1.7 * chance(k, 1), s = RACK[0] - 0.1 + (5.8 - long) * chance(k, 2), y = 0.13 + (form === "f" ? 0.02 + 0.03 * (j % 2) : ((j % 9) * 0.3) / 9 + 0.01), h = z + (form === "f" ? 0.008 + 0.0125 * j : w * (form === "o" ? 1 : 0.5) + (j >= 9 ? w * 1.8 : 0));
      b.shade = 0.55 + 0.6 * chance(k, 3);
      if (form === "o") b.rod(chance(k, 4) < 0.25 ? "worn" : "rust", at(s, y, h), at(s + long, y + 0.02 * chance(k, 5), h), w, w, 7);
      else if (form === "q") b.box("rust", [s, s + long], [WALL + y + j * 0.012, WALL + y + j * 0.012 + w], [h - w / 2, h + w / 2]);
      else b.box("rust", [s, s + long], [WALL + y, WALL + y + 0.2], [h - 0.006, h + 0.006]);
    }
  });
  b.shade = 0.8; for (let i = 0; i < 16; i++) { const s = RACK[0] + 0.4 + 4.6 * chance(i, 41), y = 0.16 + 0.26 * chance(i, 42), long = 0.25 + 0.6 * chance(i, 43); b.shade = 0.5 + 0.5 * chance(i, 44); b.rod("rust", at(s, y, 0.1 + 0.03 * (i % 3)), at(s + long, y + 0.05, 0.1 + 0.03 * (i % 3)), 0.012, 0.012, 6); }
  // The coal for the forge in its box, with a shovel.
  const [c0, c1] = [26.35, 27.75];
  b.shade = 0.7; for (const y of [0.02, 0.9]) for (let i = 0; i < 3; i++) slab(b, "board", at, [c0, c1], [y, y + 0.035], [0.006 + i * 0.19, 0.19 + i * 0.19], 0.004);
  for (const x of [c0, c1 - 0.035]) for (let i = 0; i < 3; i++) slab(b, "board", at, [x, x + 0.035], [0.055, 0.9], [0.006 + i * 0.19, 0.19 + i * 0.19], 0.004);
  b.shade = 0.9; sand(b, [c0 + 0.03, c1 - 0.03], [WALL + 0.05, WALL + 0.9], [0.24, 0.66], 3, "coal", 0.8);
  for (let i = 0; i < 130; i++) { const u = chance(i, 51), v = chance(i, 52); let q = 0; b.lump("coal", [mix(c0 + 0.08, c1 - 0.08, u), WALL + 0.1 + 0.74 * v, 0.25 + 0.42 * min(1, sin(PI * (0.12 + 0.76 * u)) * (0.55 + 0.45 * sin(PI * (0.25 + 0.6 * v))))], 0.02 + 0.035 * chance(i, 53), () => chance(i + q++, 54)); }
  const sh = (x, y, z) => at(x, y + 0.86, z); shovel(b, sh, 26.62);
  return b;
}
// A tyre in the fire that will let it slip over its wheel: bricks, a ring of coke, and the wheel that waits.
const RING = [25.2, -5.35];
function tyres() {
  const b = make(5), [s, l] = RING, r = 0.42;
  for (let i = 0; i < 8; i++) { const w = (i * TAU) / 8, c = [s + r * cos(w), l + r * sin(w)]; b.shade = 0.6 + 0.4 * chance(i, 2); b.block("firebrick", about(c[0], 0.075), about(c[1], 0.075), [0, 0.11], 0.006); }
  for (let i = 0; i < 110; i++) { const w = TAU * chance(i, 61), q = r + 0.26 * (chance(i, 62) - 0.5); let k = 0; b.lump(chance(i, 64) < 0.2 ? "ashes" : "coal", [s + q * cos(w), l + q * sin(w), 0.02 + 0.045 * chance(i, 63)], 0.02 + 0.016 * chance(i, 65), () => chance(i + k++, 66)); }
  b.shade = 0.9; b.turned("rust", [s, l, 0.112], [s, l, 0.212], [[0, r - 0.04], [0, r + 0.02], [0.24, r + 0.025], [0.3, r], [1, r - 0.006], [1, r - 0.04], [0, r - 0.04]], 40);
  // Others lean on a post of the rack, new and worn.
  for (const [x, y, k, p] of [[23.2, -7.98, 0.26, "rust"], [22.9, -7.9, 0.3, "worn"], [22.55, -7.86, 0.3, "rust"]]) { const c = [x, y - k * 0.25, 0.42], n = unit([0.12, cos(k), sin(k)]); b.shade = 0.7 + 0.3 * chance(x); b.turned(p, c.map((q, i) => q - n[i] * 0.05), c.map((q, i) => q + n[i] * 0.05), [[0, 0.38], [0, 0.445], [0.24, 0.445], [0.3, 0.42], [1, 0.414], [1, 0.38], [0, 0.38]], 36); }
  // The wheel lies on two sticks beside it.
  b.shade = 0.8; for (const k of both) b.block("board", [s + 0.75, s + 1.75], about(l + k * 0.2, 0.04), [0, 0.08], 0.008);
  b.shade = 0.9; carWheel(b, [s + 1.25, l, 0.13], Z, 1, 0.4);
  // The iron with three hooks by which two men carry a hot tyre.
  b.pipe("rust", [[s - 0.85, l - 0.55, 0.012], [s - 0.85, l + 0.55, 0.012]], 0.011, { n: 6 }); for (const y of [-0.45, 0, 0.45]) b.pipe("rust", [[s - 0.85, l + y, 0.012], [s - 0.68, l + y, 0.012], [s - 0.66, l + y + 0.05, 0.012]], 0.009, { bend: 0.02, n: 5 });
  return b;
}
// The press that pushes a wheel off its axle, or on: a ram in its cylinder at one end, a post
// at the other, bars between them, and a pump that one man works with a lever.
const PRESS = { s: [32.6, 36.2], l: 6.3, z: 0.92 };
function press() {
  const b = make(5), { s: [s0, s1], l, z } = PRESS, bars = both.map((k) => z + k * 0.52);
  for (const s of [s0 + 0.32, s1 - 0.14]) { b.shade = 0.85; b.block("castGreen", about(s, 0.32), about(l, 0.26), [0, 0.1], 0.02); b.cut("castGreen", "s", about(s, 0.13), [[l - 0.24, 0.1], [l + 0.24, 0.1], [l + 0.12, bars[0] - 0.05], [l + 0.27, z - 0.2], [l + 0.27, z + 0.2], [l + 0.12, bars[1] - 0.05], [l + 0.12, bars[1] + 0.1], [l - 0.12, bars[1] + 0.1], [l - 0.12, bars[1] - 0.05], [l - 0.27, z + 0.2], [l - 0.27, z - 0.2], [l - 0.12, bars[0] - 0.05]], { bevel: 0.02 }); }
  for (const h of bars) { b.shade = 0.95; b.rod("worn", [s0 + 0.12, l, h], [s1 + 0.06, l, h], 0.042, 0.042, 14); for (const s of [s0 + 0.15, s0 + 0.5, s1 - 0.32, s1 + 0.03]) b.rod("cast", [s - 0.03, l, h], [s + 0.03, l, h], 0.085, 0.085, 6); }
  b.turned("castGreen", [s0 - 0.12, l, z], [s0 + 0.62, l, z], [[0, 0], [0, 0.15], [0.06, 0.2], [0.75, 0.2], [0.76, 0.23], [0.98, 0.23], [1, 0.1]], 26);
  b.turned("bright", [s0 + 0.6, l, z], [s0 + 0.86, l, z], [[0, 0.09], [1, 0.09]], 20, 1).turned("worn", [s0 + 0.86, l, z], [s0 + 0.93, l, z], [[0, 0.06], [1, 0.045]], 14, 1);
  // The pump beside it, its tank, its gauge.
  const p = l - 0.62; b.shade = 0.9; b.block("cast", about(s0 + 0.3, 0.2), about(p, 0.16), [0, 0.42], 0.02); b.turned("brass", [s0 + 0.3, p, 0.42], [s0 + 0.3, p, 0.62], [[0, 0.05], [0.6, 0.045], [0.65, 0.055], [1, 0.05]], 14, 1);
  b.rod("bright", [s0 + 0.3, p, 0.6], [s0 + 0.3, p, 0.78], 0.014, 0.014, 8); stick(b, "rust", [s0 + 0.16, p, 0.76], [s0 + 1.15, p, 0.92], 0.034, 0.016, [0, 1, 0]); b.rod("ash", [s0 + 1.05, p, 0.905], [s0 + 1.4, p, 0.96], 0.017, 0.014, 8).pipe("copper", [[s0 + 0.2, p, 0.5], [s0 + 0.1, p, 0.5], [s0 + 0.05, p + 0.2, 0.7], [s0 + 0.05, l - 0.18, z]], 0.012, { bend: 0.08, n: 8 });
  b.turned("brass", [s0 + 0.2, p - 0.165, 0.32], [s0 + 0.2, p - 0.2, 0.32], [[0, 0.06], [0.7, 0.062], [1, 0.05]], 18, 1);
  // The axle in it, hung from the upper bar by two hooks, one wheel half way off.
  const half = 0.717, mid = (s0 + 0.93 + s1 - 0.27) / 2, ax = (k) => [mid + k, l, z];
  b.shade = 0.9; b.turned("worn", ax(-1.0), ax(1.0), [[0, 0.03], [0.09, 0.031], [0.1, 0.047], [0.9, 0.047], [0.91, 0.031], [1, 0.03]], 14, 1);
  for (const [k, w] of [[-half - 0.16, -1], [half, 1]]) carWheel(b, ax(k), [1, 0, 0], w, 0.38); gearWheel(b, ax(0.32), [1, 0, 0], 0.23, 0.1, 46);
  for (const k of [-0.34, 0.08]) b.pipe("rust", [[mid + k, l - 0.05, bars[1] + 0.02], [mid + k, l, bars[1] + 0.055], [mid + k, l + 0.055, bars[1]], [mid + k, l + 0.055, z], [mid + k, l, z - 0.057], [mid + k, l - 0.055, z]], 0.009, { bend: 0.04, n: 6 });
  b.block("cast", [s1 - 0.52, s1 - 0.27], about(l, 0.12), [z - 0.25, z + 0.25], 0.015); // the yoke that the wheel is held by
  return b;
}
// North of the smith: heaps of what is worn out, shelves of boxes and brasses, a grindstone.
function scrap() {
  const b = make(4), at = lowN;
  const shoe = (p, i, w) => { const n = 5, r = 0.33, ring = [...Array.from({ length: n + 1 }, (_, j) => { const a = -0.42 + (0.84 * j) / n; return [r * sin(a), r * cos(a) - r]; }), ...Array.from({ length: n + 1 }, (_, j) => { const a = 0.42 - (0.84 * j) / n; return [(r + 0.035) * sin(a), (r + 0.035) * cos(a) - r]; })], c = cos(w), d = sin(w), t = 0.5 * (chance(i, 91) - 0.5); b.shade = 0.55 + 0.6 * chance(i, 92); const spot = ([x, y], k) => [p[0] + x * c - (k + y * t) * d, p[1] + x * d + (k + y * t) * c, p[2] + y + x * t * 0.8]; for (const k of [-0.035, 0.035]) b.face("rust", ...ring.map((q) => spot(q, k))); ring.forEach((q, j) => { const e = ring[(j + 1) % ring.length]; b.face(j < n ? "worn" : "rust", spot(q, -0.035), spot(e, -0.035), spot(e, 0.035), spot(q, 0.035)); }); };
  mound(b, "rust", [28.4, 7.75, 0], 0.72, 0.5, 74, 0.1, 5, 1, shoe);
  b.shade = 0.9;
  // Gears with worn teeth, thrown one on the other.
  for (let i = 0; i < 9; i++) { const w = TAU * chance(i, 71), q = i < 5 ? 0.42 : 0.16, r = i % 3 ? 0.21 : 0.1, lean = 0.35 * (chance(i, 72) - 0.3), n = unit([lean * cos(w), lean * sin(w), 1]); b.shade = 0.65 + 0.4 * chance(i, 73); gearWheel(b, [26.5 + q * cos(w), 7.75 + q * sin(w) * 0.9, 0.07 + (i > 4 ? 0.16 + 0.1 * (i - 5) : 0.02 * i)], n, r, 0.1, i % 3 ? 32 : 15, "rust"); }
  // Shelves with journal boxes and brasses.
  const S = [29.6, 31.9]; toned(b, 1, () => { for (const x of [S[0], (S[0] + S[1]) / 2, S[1]]) for (const y of [0.08, 0.5]) slab(b, "board", at, [x - 0.035, x + 0.035], [y - 0.035, y + 0.035], [0, 1.72], 0.006); for (const z of [0.3, 0.85, 1.4]) for (let i = 0; i < 3; i++) { b.shade = 0.7 + 0.25 * chance(i, z); slab(b, "board", at, [S[0] - 0.05, S[1] + 0.05], [0.04 + i * 0.17, 0.2 + i * 0.17], [z - 0.035, z], 0.005); } });
  for (let i = 0; i < 13; i++) { const x = S[0] + 0.18 + (i % 7) * 0.32, z = i < 7 ? 0.3 : 0.85; b.shade = 0.7 + 0.35 * chance(i, 81); slab(b, "cast", at, [x - 0.09, x + 0.09], [0.12, 0.4], [z, z + 0.23], 0.02); slab(b, "worn", at, [x - 0.07, x + 0.07], [0.4, 0.415], [z + 0.05, z + 0.17], 0.004); b.studs("worn", both.map((k) => at(x + k * 0.05, 0.415, z + 0.19)), outOf(at), 0.012); }
  for (let i = 0; i < 9; i++) { const x = S[0] + 0.16 + i * 0.25; b.shade = 0.8 + 0.3 * chance(i, 82); const h = 1.4, ring = Array.from({ length: 8 }, (_, j) => { const w = (j * PI) / 7; return [x + 0.075 * cos(w), h + 0.075 * sin(w)]; }), low = [...ring].reverse().map(([p, q]) => [x + (p - x) * 0.6, h + (q - h) * 0.6]); b.cut("bronze", "l", order(at(0, 0.12, 0)[1], at(0, 0.32, 0)[1]), [...ring, ...low], { bevel: 0.004 }); }
  // The grindstone in its trough, turned by a treadle.
  const [gs, gl, gz] = [30.2, 4.9, 0.72]; b.shade = 0.8;
  for (const k of both) { b.block("oak", about(gs, 0.5), about(gl + k * 0.17, 0.035), [0.56, 0.68], 0.008); for (const e of both) stick(b, "oak", [gs + e * 0.52, gl + k * 0.24, 0], [gs + e * 0.42, gl + k * 0.17, 0.62], 0.075, 0.05, [0, 1, 0]); }
  for (const e of both) b.block("oak", about(gs + e * 0.46, 0.03), about(gl, 0.17), [0.57, 0.67], 0.006);
  b.shade = 0.7; b.box("tin", about(gs, 0.36), about(gl, 0.09), [0.36, 0.38]).box("tin", about(gs, 0.36), [gl - 0.092, gl - 0.088], [0.36, 0.56]).box("tin", about(gs, 0.36), [gl + 0.088, gl + 0.092], [0.36, 0.56]); b.shade = 0.3; b.box("wet", about(gs, 0.355), about(gl, 0.086), [0.47, 0.472]);
  b.shade = 1.1; b.turned("stone", [gs, gl - 0.05, gz], [gs, gl + 0.05, gz], [[0, 0.02], [0, 0.29], [0.06, 0.3], [0.94, 0.3], [1, 0.29], [1, 0.02]], 34); b.shade = 0.9;
  b.rod("worn", [gs, gl - 0.25, gz], [gs, gl + 0.27, gz], 0.013, 0.013, 8).pipe("rust", [[gs, gl + 0.26, gz], [gs + 0.09, gl + 0.265, gz - 0.02], [gs + 0.09, gl + 0.3, gz - 0.02]], 0.01, { bend: 0.01, n: 6 }).rod("rust", [gs + 0.09, gl + 0.29, gz - 0.02], [gs + 0.2, gl + 0.29, 0.1], 0.007, 0.007, 6); stick(b, "oak", [gs - 0.45, gl + 0.29, 0.03], [gs + 0.5, gl + 0.29, 0.11], 0.1, 0.025, Z);
  for (const k of both) b.block("cast", about(gs, 0.045), about(gl + k * 0.17, 0.035), [0.68, 0.75], 0.008);
  return b;
}

// --- The west part: what the railway keeps under its cars. ---
// A rail lying along s: head, web and foot.
export function rail(b, [s0, s1], l, z, paint = "rust", k = 1, over = 1) {
  const p = [[-0.045, 0], [0.045, 0], [0.045, 0.008], [0.007, 0.018], [0.007, 0.062], [0.024, 0.07], [0.024, 0.086], [0.018, 0.092], [-0.018, 0.092], [-0.024, 0.086], [-0.024, 0.07], [-0.007, 0.062], [-0.007, 0.018], [-0.045, 0.008]].map(([x, y]) => [l + x * k, z + (over > 0 ? y : 0.092 - y) * k]);
  b.along = "s"; b.cut(paint, "s", [s0, s1], p); b.along = null;
}
function rails() {
  const b = make(4);
  // Old rails, foot and head by turns, on three sleepers.
  for (const s of [10.3, 14.4, 18.4]) { b.shade = 0.7; b.block("board", about(s, 0.1), [7.35, 8.65], [0, 0.14], 0.01); }
  let k = 0;
  for (let row = 0; row < 5; row++) for (let i = 0; i < 12 - row * 2; i++, k++) { const l = 7.5 + row * 0.092 + i * 0.092, long = 8.1 + 0.9 * chance(k, 1); b.shade = 0.5 + 0.65 * chance(k, 2); rail(b, [9.6 + 0.5 * chance(k, 3), 9.6 + 0.4 * chance(k, 3) + long], l, 0.14 + row * 0.094, "rust", 1, i % 2 ? -1 : 1); }
  // Spare ties, laid crosswise so that they dry.
  k = 0;
  for (let row = 0; row < 6; row++) for (let i = 0; i < 6; i++, k++) {
    if (row === 5 && i > 3) continue;
    const y = 0.02 + row * 0.165, a = i * 0.42 + 0.02 * chance(k, 1), j = 0.02 * chance(k, 2); b.shade = 0.55 + 0.5 * chance(k, 3);
    if (row % 2) b.block(chance(k, 4) < 0.5 ? "board" : "weather", [5.2 + a, 5.4 + a], [5.95 + j, 8.35 + j], [y, y + 0.155], 0.012); else b.block(chance(k, 4) < 0.5 ? "board" : "weather", [5.15 + j, 7.55 + j], [5.98 + a, 6.18 + a], [y, y + 0.155], 0.012);
  }
  // Wheel sets on two timbers, with chocks.
  for (const l of [5.55, 5.55 + 1.435]) { b.shade = 0.75; b.block("board", [18.9, 22.3], about(l, 0.07), [0, 0.1], 0.01); }
  [19.45, 20.5, 21.6].forEach((s, i) => { wheelSet(b, [s, 5.55 + 0.7175, 0.1], [0, 1, 0], 0.38, 0.7135, { gear: i !== 1, tread: i ? "rust" : "worn" }); });
  b.shade = 0.8; for (const l of [5.55, 6.985]) stick(b, "oak", [22.03, l - 0.05, 0.13], [22.03, l + 0.05, 0.13], 0.1, 0.07, Z);
  return b;
}
function cellar() {
  const b = make(4), at = lowS;
  // Sand for the rails, dumped damp and dried at the stove, whose iron skirt holds a hill of it.
  const S = [13.7, 17.2], L = [WALL + 0.02, -6.7];
  for (let i = 0; i < 5; i++) { b.shade = 0.65 + 0.4 * chance(i, 1); b.box("board", S, [L[1] - 0.04, L[1]], [0.005 + i * 0.185, 0.185 + i * 0.185]); for (const s of [S[0], S[1] - 0.04]) { b.shade = 0.6 + 0.4 * chance(i, s); b.box("board", [s, s + 0.04], [L[0], L[1] - 0.04], [0.005 + i * 0.185, 0.185 + i * 0.185]); } }
  b.shade = 0.8; for (const s of [S[0] + 0.02, (S[0] + S[1]) / 2, S[1] - 0.02]) b.block("board", about(s, 0.045), [L[1], L[1] + 0.09], [0, 1.02], 0.008);
  sand(b, [S[0] + 0.03, S[1] - 0.03], [L[0], L[1] - 0.03], [0.4, 1.1], 2, "rope", 0.62);
  shovel(b, (x, y, z) => [x, L[1] + 0.05 + y, z], 14.6);
  const D = [12.3, -7.55]; b.shade = 0.9; stove(b, [...D, 0], { r: 0.26, high: 1.05, way: PI / 2, pipe: 0.08, line: [[...D, 2.62], [D[0], WALL - 0.02, 2.62]] });
  b.shade = 0.75; b.turned("rust", [...D, 0.62], [...D, 1.12], [[0, 0.3], [1, 0.72], [1, 0.705], [0.06, 0.29]], 26); b.shade = 0.7; b.turned("rope", [...D, 0.95], [...D, 1.4], [[0, 0.56], [0.18, 0.6], [0.6, 0.33], [1, 0.1]], 24);
  for (let i = 0; i < 4; i++) { const w = PI / 4 + (i * PI) / 2; b.rod("rust", [D[0] + 0.62 * cos(w), D[1] + 0.62 * sin(w), 0], [D[0] + 0.62 * cos(w), D[1] + 0.62 * sin(w), 1.03], 0.014, 0.014, 6); }
  // Dry sand in buckets, and a sieve on its box.
  bucket(b, [11.2, -7.0, 0], { seed: 3, turn: 0.4 }); bucket(b, [11.0, -7.5, 0], { seed: 6, turn: 1.4 }); b.shade = 0.7; for (const l of [-7.02, -7.5]) b.turned("rope", [l < -7.2 ? 11.0 : 11.2, l, 0.17], [l < -7.2 ? 11.0 : 11.2, l, 0.25], [[0, 0.125], [0.4, 0.1], [1, 0.01]], 12);
  // Stoves of the cars, taken out in spring and put back in the fall.
  b.shade = 0.9; [[8.3, -8.25], [8.85, -8.3], [9.4, -8.22], [9.95, -8.3], [8.55, -7.6], [9.15, -7.62]].forEach(([s, l], i) => stove(b, [s, l, 0], { r: 0.15, high: 0.72, top: i < 4 ? 0.95 : 0.8, pipe: 0.045, way: PI / 2 + 0.4 * (chance(i, 4) - 0.5), mat: false }));
  // Barrels of oil on skids, one with a tap, and kegs of spikes.
  for (const l of [WALL + 0.35, WALL + 0.95]) { b.shade = 0.7; b.block("board", [4.5, 7.7], about(l, 0.06), [0, 0.12], 0.01); }
  [4.85, 5.5, 6.15, 6.8, 7.4].forEach((s, i) => barrel(b, [s, WALL + 0.14, 0.12 + 0.29], [s, WALL + 1.06, 0.12 + 0.29], 0.29, { tone: 0.5 + 0.3 * chance(i, 2), seed: i }));
  [5.17, 5.82, 6.47].forEach((s, i) => barrel(b, [s, WALL + 0.14, 0.12 + 0.29 + 0.49], [s, WALL + 1.06, 0.12 + 0.29 + 0.49], 0.29, { tone: 0.55 + 0.3 * chance(i, 6), seed: i + 9 }));
  b.rod("brass", at(4.85, 1.06, 0.25), at(4.85, 1.17, 0.25), 0.013, 0.012, 8).rod("brass", at(4.85, 1.15, 0.26), at(4.85, 1.15, 0.19), 0.012, 0.01, 8); b.shade = 0.6; b.turned("tin", at(4.85, 1.15, 0), at(4.85, 1.15, 0.09), [[0, 0.12], [1, 0.14]], 14, 2); b.shade = 0.9;
  for (let i = 0; i < 7; i++) { const [s, l, z] = i < 5 ? [1.1 + (i % 3) * 0.42, -3.9 - (i > 2 ? 0.42 : 0), 0] : [1.3 + (i - 5) * 0.42, -4.05, 0.44]; barrel(b, [s, l, z], [s, l, z + 0.44], 0.17, { tone: 0.8, seed: i + 20, paint: "ash", open: i === 4 ? 0.8 : 0 }); }
  return b;
}
function lumber() {
  const b = make(4);
  // Boards for the cars and planks for the floor, piled with sticks between the courses.
  let k = 0;
  for (let row = 0; row < 8; row++) {
    const z = 0.16 + row * 0.082;
    for (const s of [1.0, 2.7, 4.0]) { b.shade = 0.7; b.box("fir", about(s, 0.025), [WALL + 0.12, WALL + 1.62], [z - 0.022, z]); }
    for (let i = 0; i < 6; i++, k++) { if (row > 6 && i > 2) continue; const a = 0.55 + 0.25 * chance(k, 1), l = WALL + 0.14 + i * 0.25; b.shade = 0.65 + 0.5 * chance(k, 2); b.block(chance(k, 3) < 0.3 ? "ash" : "fir", [a, a + 3.5 + 0.25 * chance(k, 4)], [l, l + 0.235], [z, z + 0.058], 0.005); }
  }
  for (const s of [1.0, 2.7, 4.0]) b.block("board", about(s, 0.07), [WALL + 0.1, WALL + 1.64], [0, 0.138], 0.01);
  // Crates as they came from the makers, one open with straw in it.
  crate(b, [1.0, 2.1], [4.0, 4.85], [0, 0.72], { seed: 2 }); crate(b, [1.1, 1.95], [4.05, 4.75], [0.74, 1.3], { seed: 5, tone: 0.95 }); crate(b, [2.35, 3.1], [4.1, 4.8], [0, 0.55], { seed: 7, lid: false });
  sand(b, [2.38, 3.07], [4.13, 4.77], [0.28, 0.5], 5, "rope", 1.1); b.shade = 0.9; for (let i = 0; i < 3; i++) b.turned("porcelain", [2.52 + i * 0.2, 4.4 + 0.1 * (i % 2), 0.44], [2.52 + i * 0.2, 4.4 + 0.1 * (i % 2), 0.56], [[0, 0.03], [0.3, 0.05], [0.5, 0.035], [0.7, 0.05], [1, 0.03]], 12, 1);
  // Reels with trolley wire and with feeder.
  spool(b, [18.9, -6.2, 0.56], [18.9, -5.4, 0.56], 0.56, "copper", { cheek: "fir", fill: 0.72, n: 22, turns: 13 }); b.shade = 0.8; for (const k2 of both) stick(b, "oak", [18.9 + k2 * 0.42, -6.15, 0.04], [18.9 + k2 * 0.42, -5.45, 0.04], 0.12, 0.08, Z);
  b.shade = 0.9; spool(b, [9.6, 4.1, 0.5], [9.6, 4.8, 0.5], 0.5, "black", { cheek: "weather", fill: 0.7, n: 20, turns: 8 }); b.shade = 0.8; for (const k2 of both) stick(b, "oak", [9.6 + k2 * 0.37, 4.12, 0.04], [9.6 + k2 * 0.37, 4.78, 0.04], 0.1, 0.08, Z);
  // Poles for the street lie along the north wall, over the ties, and a ladder hangs by the rails.
  const at = lowN; b.shade = 0.85; for (const s of [11.2, 14.6, 17.8]) { slab(b, "board", at, [s - 0.05, s + 0.05], [0, 0.42], [1.48, 1.58], 0.008); stick(b, "board", at(s, 0.03, 1.14), at(s, 0.34, 1.48), 0.07, 0.05, [1, 0, 0]); }
  for (let i = 0; i < 5; i++) { b.shade = 0.7 + 0.4 * chance(i, 6); b.rod(i % 2 ? "ash" : "fir", at(10.2 + 0.4 * chance(i, 7), 0.08 + 0.085 * i, 1.62), at(18.3 + 0.7 * chance(i, 8), 0.08 + 0.085 * i, 1.618), 0.038, 0.034, 8); }
  broom(b, (x, y, z) => [x, WALL + y, z], 10.5);
  // Old seats of cars, one upside down on the other.
  for (const [z, up] of [[0, 1], [0.92, -1]]) for (let i = 0; i < 5; i++) { b.shade = 0.75 + 0.3 * chance(i, z); const h = (x) => (up > 0 ? z + x : z - x); b.box("ash", [2.0, 4.3], [7.55 + i * 0.075, 7.61 + i * 0.075], order(h(0.42), h(0.445))); if (i < 3) b.box("ash", [2.0, 4.3], [7.95 + i * 0.012, 7.968 + i * 0.012], order(h(0.52 + i * 0.09), h(0.59 + i * 0.09))); if (i < 3) b.box("walnut", about(2.1 + i * 1.05, 0.02), [7.56, 7.94], order(h(0), h(0.42))); }
  b.shade = 0.9;
  return b;
}

export const smithySolids = [
  [H0 - 0.04, H1 + 0.04, WALL, L1 + 0.14], [TAIL - 0.05, H0, WALL, FL + 0.9], [A[0] - 0.42, A[0] + 0.45, A[1] - 0.35, A[1] + 0.35],
  [H1 + 0.08, H1 + 0.76, FL, FL + 0.66], [FS - 1.8, FS - 1.3, FL + 1.75, FL + 2.25], [34.2, 37.0, WALL, WALL + 0.98], [33.2, 33.8, WALL, WALL + 0.35],
  [RACK[0] - 0.1, RACK[1] + 0.2, WALL, WALL + 0.55], [26.35, 27.75, WALL, WALL + 1.2], [22.2, 23.5, -8.3, -7.7], [RING[0] - 0.95, RING[0] + 1.85, RING[1] - 0.6, RING[1] + 0.6],
  [PRESS.s[0] - 0.15, PRESS.s[1] + 0.15, PRESS.l - 0.85, PRESS.l + 0.45], [27.6, 29.2, 6.95, 8.79], [25.9, 27.2, 7.05, 8.79], [29.5, 32.0, 8.2, 8.79], [29.6, 30.8, 4.6, 5.3],
  [9.5, 19.0, 7.35, 8.79], [5.1, 7.8, 5.95, 8.4], [18.8, 22.4, 5.3, 7.3],
  [13.7, 17.2, WALL, -6.55], [11.6, 13.05, -8.79, -6.8], [10.8, 11.4, -7.7, -6.8], [8.05, 10.2, WALL, -7.35], [4.5, 7.8, WALL, WALL + 1.25],
  [0.5, 4.4, WALL, WALL + 1.66], [0.9, 2.2, -4.55, -3.7], [0.95, 3.15, 3.95, 4.9], [18.3, 19.5, -6.25, -5.35], [9.05, 10.15, 4.05, 4.85], [1.95, 4.35, 7.5, 8.05],
];
// Puts the smithy into the house. show moves the bellows and lets the coals breathe.
export function buildSmithy(f, kit) {
  f.put(forge(), "forge"); f.put(hood(), "hood"); f.put(bellows(), "bellows");
  const lungs = f.put(upper(), "upper lung"), beam = f.put(pole(), "pole of the bellows");
  const glow = glowMaterial([2.6, 0.62, 0.1], 1), coal = f.put(coals(), "coals", f.frame, glow), g = coal.geometry, p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.array[i * 3] * 2.1; uv[i * 2 + 1] = p.array[i * 3 + 2] * 2.1; }
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  for (const [name, make1] of [["anvil", anvil], ["smith", smith], ["iron rack", rack], ["tyres", tyres], ["wheel press", press], ["scrap", scrap], ["old rails", rails], ["cellar", cellar], ["lumber", lumber]]) f.later(name, make1);
  return (time) => {
    // The smith's boy leans on the pole now and then. The upper lung sinks slowly by its stone.
    const k = (time * 0.31) % 1, fill = k < 0.35 ? k / 0.35 : 1 - (k - 0.35) / 0.65, breath = fill * fill * (3 - 2 * fill);
    lungs.scale.y = 0.45 + 0.5 * breath;
    beam.rotation.z = 0.05 * (k < 0.35 ? sin((k / 0.35) * PI) : 0);
    glow.uniforms.time.value = time * 0.12;
    glow.uniforms.power.value = 0.75 + 0.35 * (1 - breath) + 0.1 * sin(time * 2.1);
  };
}
