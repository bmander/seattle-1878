import { board, cross } from "./powerPlan.js";
import { pictures } from "./powerBoard.js";
import { about, abs, both, chance, cos, crate, hammer, make, oilCan, order, PI, sin, slab, spanner, spike, spool, stick, TAU, tin, wallW, workbench } from "./powerThings.js";
// What the dynamo tender and the electrician keep by them: a bench against the wall of the
// smithy with brushes, sandpaper and the magneto for trying a wire, tools over it, an
// armature in reserve on its stand, a desk with the log at the end of the board, and a
// chair. They stand clear of the ways and of the places where one works. All ours.
const FACE = cross.smithy + 0.12, west = wallW(FACE); // west(l, out, z)
const BENCH = { l: [-4.52, -3.32], deep: 0.44, high: 0.86 }, STAND = [3.45, 4.6];
const DESK = { s: [55.12, 55.68], l: [2.36, 2.96], high: 1.02 }, CHAIR = [57.45, 2.72];
export const spareSolids = [
  [FACE, FACE + 0.48, BENCH.l[0], BENCH.l[1]], [FACE, FACE + 0.52, ...STAND],
  [DESK.s[0] - 0.02, DESK.s[1] + 0.02, board.l[1], DESK.l[1] + 0.02], [CHAIR[0] - 0.24, CHAIR[0] + 0.24, CHAIR[1] - 0.24, CHAIR[1] + 0.24],
];

function bench() {
  const b = make(5), T0 = BENCH.high, [l0, l1] = BENCH.l, on = (l, out, z = 0) => west(l, out, T0 + z);
  workbench(b, west, l0, l1, T0, BENCH.deep, { seed: 4 });
  // The magneto: a box of walnut with two gongs, a crank, and leads with points.
  const m = -3.62;
  slab(b, "walnut", west, about(m, 0.085), [0.1, 0.27], [T0, T0 + 0.17], 0.006);
  slab(b, "walnut", west, about(m, 0.095), [0.09, 0.28], [T0 + 0.17, T0 + 0.186], 0.005);
  for (const k of both) b.turned("brass", on(m + k * 0.042, 0.18, 0.186), on(m + k * 0.042, 0.18, 0.222), [[0, 0.004], [0.3, 0.004], [0.35, 0.034], [0.6, 0.032], [0.85, 0.02], [1, 0.004]], 16, 1);
  b.rod("steel", on(m, 0.18, 0.186), on(m, 0.18, 0.214), 0.002, 0.002, 5).ball("brass", on(m, 0.18, 0.216), 0.007, 6);
  b.rod("steel", on(m - 0.085, 0.18, 0.08), on(m - 0.12, 0.18, 0.08), 0.005, 0.005, 8).block("steel", ...box3(on(m - 0.118, 0.18, 0.05), 0.006, 0.004, 0.035), 0.002).turned("rubber", on(m - 0.12, 0.18, 0.02), on(m - 0.165, 0.18, 0.02), [[0, 0.009], [0.6, 0.012], [1, 0.008]], 10, 1);
  for (const k of both) {
    b.turned("brass", on(m + k * 0.045, 0.27, 0.13), on(m + k * 0.045, 0.292, 0.13), [[0, 0.009], [0.5, 0.009], [1, 0.005]], 10, 3);
    b.pipe(k > 0 ? "rubber" : "winding", [on(m + k * 0.045, 0.285, 0.128), on(m + k * 0.05, 0.31, 0.04), on(m + k * 0.09 + 0.02, 0.33, 0.004), on(m + k * 0.05 + 0.17, 0.36 + k * 0.03, 0.004), on(m + 0.2 + k * 0.02, 0.2 + k * 0.06, 0.004)], 0.0027, { bend: 0.05, n: 5 });
    b.turned("rubber", on(m + 0.2 + k * 0.02, 0.2 + k * 0.06, 0.007), on(m + 0.205 + k * 0.03, 0.11 + k * 0.06, 0.007), [[0, 0.004], [0.1, 0.0065], [1, 0.006]], 8, 1).rod("steel", on(m + 0.205 + k * 0.03, 0.11 + k * 0.06, 0.007), on(m + 0.207 + k * 0.033, 0.07 + k * 0.06, 0.006), 0.002, 0.0008, 5);
  }
  // A box of carbons, some of them already taken out.
  const c = -4.02, wood = (l, out, z) => slab(b, "fir", west, l, out, z, 0);
  wood(about(c, 0.115), [0.1, 0.24], [T0, T0 + 0.008]); wood(about(c, 0.115), [0.1, 0.107], [T0, T0 + 0.055]); wood(about(c, 0.115), [0.233, 0.24], [T0, T0 + 0.055]); wood([c - 0.115, c - 0.108], [0.1, 0.24], [T0, T0 + 0.055]); wood([c + 0.108, c + 0.115], [0.1, 0.24], [T0, T0 + 0.055]);
  const carbon = (l, out, z, turn = 0) => { b.shade = 0.8 + 0.5 * chance(l * 9, out * 7); const d = [cos(turn), sin(turn)]; stick(b, "coal", on(l - 0.03 * d[0], out - 0.03 * d[1], z + 0.009), on(l + 0.022 * d[0], out + 0.022 * d[1], z + 0.009), 0.033, 0.018, [0, 0, 1]); stick(b, "copper", on(l + 0.02 * d[0], out + 0.02 * d[1], z + 0.009), on(l + 0.03 * d[0], out + 0.03 * d[1], z + 0.009), 0.034, 0.019, [0, 0, 1]); };
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i + j < 4) carbon(c - 0.07 + i * 0.068, 0.128 + j * 0.041, 0.009 + (j === 0 ? 0.019 : 0));
  carbon(c + 0.16, 0.2, 0, 0.5); carbon(c + 0.17, 0.27, 0, -0.9); carbon(c - 0.03, 0.31, 0, 0.2);
  // The block with its sandpaper, a sheet of it, and waste.
  b.shade = 1;
  slab(b, "ash", west, about(-3.86, 0.05), [0.29, 0.35], [T0 + 0.002, T0 + 0.03], 0.004); b.shade = 0.8; slab(b, "rope", west, about(-3.86, 0.0505), [0.288, 0.352], [T0, T0 + 0.004], 0);
  b.shade = 0.75; b.face("rope", on(-4.32, 0.1, 0.002), on(-4.12, 0.12, 0.002), on(-4.13, 0.26, 0.004), on(-4.33, 0.24, 0.009)); b.shade = 1;
  for (let i = 0; i < 9; i++) { b.shade = 0.7 + 0.5 * chance(i, 5); const p = on(-4.42 + 0.05 * chance(i, 1), 0.34 + 0.06 * chance(i, 2), 0.012 + 0.012 * chance(i, 3)); b.ball("duck", p, 0.02 + 0.012 * chance(i, 4), 5); }
  b.shade = 1;
  // Brass cans for the oil, and a tin one under the bench.
  oilCan(b, on(-4.42, 0.17), 0.9, -0.5, "brass"); oilCan(b, on(-3.42, 0.34), 0.72, 2.6, "brass");
  tin(b, west(-4.25, 0.24, 0.235), 0.09, 0.28); crate(b, order(FACE + 0.1, FACE + 0.36), [-3.95, -3.5], [0.235, 0.42], { rows: 2, seed: 3 });
  // Over it a board with pins: screwdrivers, spanners, pliers, a pair of rubber gloves, wire.
  b.shade = 0.8; slab(b, "board", west, [l0 + 0.06, l1 - 0.06], [0, 0.022], [1.2, 1.74], 0.004); b.shade = 1;
  [[-4.4, 0.22], [-4.33, 0.26], [-4.25, 0.3]].forEach(([l, n]) => spanner(b, west, l, 1.68, n, 0.04));
  for (let i = 0; i < 4; i++) { const l = -4.14 + i * 0.062, long = 0.16 + i * 0.022; b.shade = 0.9; b.turned("oak", west(l, 0.045, 1.67), west(l, 0.045, 1.58), [[0, 0.008], [0.2, 0.0125], [0.8, 0.011], [1, 0.0065]], 9, 1).rod("steel", west(l, 0.045, 1.58), west(l, 0.045, 1.58 - long), 0.0032, 0.0032, 6); slab(b, "iron", west, [l - 0.02, l + 0.02], [0.022, 0.03], [1.565, 1.578], 0); }
  for (const [i, l] of [-3.86, -3.76].entries()) { spike(b, west, l, 1.64, 0.03, 0.03); for (const k of both) { b.pipe("steel", [west(l + k * 0.006, 0.045, 1.66), west(l + k * 0.012, 0.045, 1.625), west(l + k * (0.03 + i * 0.004), 0.045, 1.56), west(l + k * 0.022, 0.045, 1.49)], 0.0052, { bend: 0.02, n: 6 }); } }
  for (const k of both) { const l = -3.56 + k * 0.05; spike(b, west, l, 1.7, 0.03, 0.03); b.shade = 1.6; slab(b, "rubber", west, about(l, 0.04), [0.028, 0.048], [1.5, 1.69], 0.009); slab(b, "rubber", west, about(l, 0.044), [0.026, 0.05], [1.66, 1.692], 0.006); for (let i = 0; i < 4; i++) b.turned("rubber", west(l - 0.03 + i * 0.02, 0.038, 1.51), west(l - 0.032 + i * 0.0213, 0.04, 1.43 + 0.01 * abs(i - 1.6)), [[0, 0.0095], [0.85, 0.0088], [1, 0.005]], 7, 3); b.rod("rubber", west(l - k * 0.036, 0.04, 1.58), west(l - k * 0.058, 0.044, 1.525), 0.011, 0.009, 7, 3); b.shade = 1; }
  for (let i = 0; i < 4; i++) { b.ring(i % 2 ? "copper" : "winding", west(-3.95, 0.04 + i * 0.006, 1.37 - 0.003 * i), [1, 0, 0], 0.075 - 0.003 * (i % 3), 0.003, 22, 4); }
  spike(b, west, -3.95, 1.44, 0.04, 0.03);
  hammer(b, west(-4.36, 0.05, 1.25), west(-4.36, 0.05, 1.45), 0.75, [1, 0, 0]);
  return b;
}
const box3 = ([s, l, z], a, c, e) => [about(s, a), about(l, c), about(z, e)];

// An armature in reserve on two forked trestles, under a cloth at the commutator end, and what
// goes with it: a spool of wire, and a coil that waits to be wound in.
function spare() {
  const b = make(5), out = 0.27, z = 0.62, [l0, l1] = STAND, at = (l) => west(l, out, z), r = 0.193, n = 28;
  for (const l of [l0 + 0.14, l1 - 0.14]) {
    for (const k of both) stick(b, "oak", west(l, out + k * 0.19, 0), west(l, out + k * 0.05, z - 0.03), 0.07, 0.055, [0, 1, 0]);
    slab(b, "oak", west, about(l, 0.035), about(out, 0.17), [0.2, 0.26], 0.005);
    b.cut("oak", "l", about(l, 0.04), [[-0.1, z - 0.12], [0.1, z - 0.12], [0.1, z + 0.02], [0.05, z + 0.02], [0.04, z - 0.03], [0, z - 0.048], [-0.04, z - 0.03], [-0.05, z + 0.02], [-0.1, z + 0.02]].map(([x, h]) => [FACE + out + x, h]), { bevel: 0.004 });
  }
  slab(b, "oak", west, [l0 + 0.14, l1 - 0.14], about(out, 0.03), [0.205, 0.255], 0.005);
  b.turned("steel", at(l0 + 0.02), at(l1 - 0.02), [[0, 0.036], [0.06, 0.045], [0.94, 0.045], [1, 0.036]], 16, 1);
  const c0 = l0 + 0.3, c1 = c0 + 0.44, ring = (l, q, twist = 0) => Array.from({ length: n * 3 + 1 }, (_, i) => { const w = ((i % (n * 3)) * TAU) / (n * 3), x = q + 0.0035 * abs(sin((w * n) / 2)); return [FACE + out + x * cos(w + twist), l, z + x * sin(w + twist)]; });
  b.surface("winding", [ring(c0 - 0.11, 0.05, -0.9), ring(c0 - 0.12, 0.12, -0.6), ring(c0 - 0.08, 0.17, -0.3), ring(c0, r)]);
  b.surface("winding", [ring(c0, r), ring(c1, r)]);
  b.surface("winding", [ring(c1, r), ring(c1 + 0.06, 0.185, 0.2), ring(c1 + 0.12, 0.15, 0.5), ring(c1 + 0.16, 0.115, 0.8)]);
  for (const l of [c0 + 0.06, c0 + 0.22, c0 + 0.38]) b.turned("tin", at(l - 0.012), at(l + 0.012), [[0, r], [0, r + 0.007], [1, r + 0.007], [1, r]], 28);
  // A sheet of duck keeps the dust from the copper.
  b.shade = 0.8;
  const cloth = Array.from({ length: 7 }, (_, i) => Array.from({ length: 17 }, (_, j) => { const l = c1 + 0.12 + i * 0.04, w = -0.75 + (j / 16) * 4.6, hang = j < 3 ? (3 - j) * 0.04 : j > 13 ? (j - 13) * 0.05 : 0, q = 0.142 + 0.006 * sin(j * 2.3 + i) + 0.004 * chance(i, j), a = Math.min(PI + 0.05, Math.max(-0.05, w)); return [FACE + out + q * cos(a), l, z + q * sin(a) - hang - (w < 0 || w > PI ? 0.02 : 0)]; }));
  b.surface("duck", cloth);
  b.shade = 1;
  spool(b, west(l1 - 0.36, 0.17, 0.09), west(l1 - 0.36, 0.38, 0.09), 0.09);
  return b;
}
// The desk where the electrician writes up the volts and amperes every half hour.
function desk() {
  const b = make(5), { s: [s0, s1], l: [l0, l1], high } = DESK, top = (s) => high + ((s - s0) / (s1 - s0)) * 0.12;
  for (const s of [s0 + 0.035, s1 - 0.035]) for (const l of [l0 + 0.035, l1 - 0.035]) b.turned("oak", [s, l, 0], [s, l, high - 0.16], [[0, 0.016], [0.08, 0.024], [0.12, 0.018], [0.3, 0.028], [0.82, 0.03], [0.84, 0.024], [0.87, 0.032], [1, 0.032]], 12);
  for (const l of [l0 + 0.035, l1 - 0.035]) b.block("oak", [s0 + 0.04, s1 - 0.04], about(l, 0.012), [0.18, 0.22], 0.004);
  b.block("oak", about((s0 + s1) / 2, 0.012), [l0 + 0.04, l1 - 0.04], [0.182, 0.218], 0.004);
  b.cut("oak", "l", [l0, l1], [[s0, high - 0.18], [s1, high - 0.18], [s1, top(s1) - 0.012], [s0, top(s0) - 0.012]], { bevel: 0.004 });
  b.moulding("oak", "s", s0, -1, [[l0 + 0.05, high - 0.155], [l1 - 0.05, high - 0.155], [l1 - 0.05, high - 0.035], [l0 + 0.05, high - 0.035]], 0.012, 0.006);
  b.turned("brass", [s0, (l0 + l1) / 2, high - 0.095], [s0 - 0.022, (l0 + l1) / 2, high - 0.095], [[0, 0.006], [0.5, 0.006], [0.6, 0.012], [1, 0.009]], 12, 3);
  // The slanting lid, with a ledge that keeps the book from sliding down.
  b.cut("oak", "l", [l0 - 0.02, l1 + 0.02], [[s0 - 0.025, top(s0) - 0.012], [s1 - 0.1, top(s1 - 0.1) - 0.012], [s1 - 0.1, top(s1 - 0.1) + 0.008], [s0 - 0.025, top(s0) + 0.004]], { bevel: 0.003 });
  b.block("oak", [s1 - 0.1, s1 + 0.01], [l0 - 0.02, l1 + 0.02], [top(s1) - 0.02, top(s1) + 0.002], 0.003).block("oak", [s0 - 0.025, s0 - 0.01], [l0, l1], [top(s0) - 0.01, top(s0) + 0.022], 0.003);
  // The log lies open: boards, and two heaps of leaves.
  const m = (l0 + l1) / 2 - 0.03, n = [-(top(s1) - top(s0)) / (s1 - s0), 0, 1], up = (s, h) => [s + n[0] * h, top(s) + 0.006 + h];
  b.cut("claret", "l", about(m, 0.205), [up(s0 + 0.03, 0), up(s0 + 0.31, 0), up(s0 + 0.31, 0.005), up(s0 + 0.03, 0.005)].map(([s, z]) => [s, z]));
  for (const k of both) b.cut("cream", "l", order(m + k * 0.002, m + k * 0.196), [up(s0 + 0.036, 0.005), up(s0 + 0.304, 0.005), up(s0 + 0.304, 0.0145), up(s0 + 0.036, 0.0145)]);
  // Ink, a pen, and a ruler.
  const z = top(s1) + 0.002;
  b.turned("jacket", [s1 - 0.045, l0 + 0.1, z], [s1 - 0.045, l0 + 0.1, z + 0.042], [[0, 0.024], [0.6, 0.024], [0.75, 0.012], [1, 0.013]], 12, 1).turned("ash", [s1 - 0.02, l0 + 0.2, z + 0.004], [s1 - 0.06, l0 + 0.36, z + 0.005], [[0, 0.002], [0.1, 0.0042], [0.8, 0.0035], [1, 0.0012]], 7, 1);
  b.shade = 1.2; b.box("ash", [s1 - 0.085, s1 - 0.055], [l1 - 0.28, l1 - 0.02], [z, z + 0.005]); b.shade = 1;
  // A chair of ash with a round back, for the hours in which nothing happens.
  const [cs, cl] = CHAIR, h = 0.44, foot = (k, q, r, y) => [cs + k * r, cl + q * r, y];
  b.cut("ash", "z", [h - 0.03, h], Array.from({ length: 22 }, (_, i) => { const w = (i * TAU) / 22; return [cs + 0.205 * cos(w) * (1 + 0.05 * cos(2 * w)), cl + 0.2 * sin(w)]; }), { bevel: 0.01 });
  for (const k of both) for (const q of both) b.turned("ash", foot(k, q, 0.19, 0), foot(k, q, 0.135, h - 0.02), [[0, 0.012], [0.3, 0.018], [0.36, 0.013], [0.7, 0.02], [1, 0.014]], 9);
  for (const k of both) { b.rod("ash", foot(k, -1, 0.172, 0.15), foot(k, 1, 0.172, 0.15), 0.0085, 0.0085, 7); }
  b.rod("ash", [cs - 0.17, cl, 0.15], [cs + 0.17, cl, 0.15], 0.0085, 0.0085, 7);
  const bow = (w) => [cs + 0.17 + 0.09 * sin(w), cl + 0.19 * cos(w), h - 0.01 + 0.46 * sin(w)];
  b.pipe("ash", Array.from({ length: 13 }, (_, i) => bow((i * PI) / 12)), 0.0115, { bend: 0.01, n: 8 });
  for (let i = 1; i < 6; i++) { const y = -0.15 + i * 0.05, w = Math.acos(y / 0.19); b.rod("ash", [cs + 0.165, cl + y * 0.8, h - 0.01], bow(w), 0.0062, 0.005, 7, 0); }
  return b;
}
// Frames of the two sheets on the wall.
const SHEETS = [["rules", -5.62, 1.52, 0.36, 0.48], ["plan", -5.02, 1.52, 0.66, 0.5]]; // cell, l, height, wide, high
function frames() {
  const b = make(5);
  for (const [, l, z, wide, high] of SHEETS) {
    const ring = [[l - wide / 2 - 0.02, z - high / 2 - 0.02], [l + wide / 2 + 0.02, z - high / 2 - 0.02], [l + wide / 2 + 0.02, z + high / 2 + 0.02], [l - wide / 2 - 0.02, z + high / 2 + 0.02]];
    b.box("board", [FACE, FACE + 0.006], about(l, wide / 2 + 0.01), about(z, high / 2 + 0.01)).moulding("walnut", "s", FACE, 1, ring, 0.026, 0.018);
  }
  return b;
}

// texture: the sheet on which powerBoard.js has drawn the papers too.
export function buildSpares(kit, f, texture) {
  f.later("tenderBench", bench);
  f.later("spareArmature", spare);
  f.later("desk", desk);
  f.later("paperFrames", frames);
  const jobs = [() => {
    const { s: [s0, s1], l: [l0, l1], high } = DESK, tilt = 0.12 / (s1 - s0), k = Math.hypot(1, tilt), up = [1 / k, 0, tilt / k], m = (l0 + l1) / 2 - 0.03, s = s0 + 0.17;
    pictures(kit, texture, [
      ["page", [s - 0.0205 * tilt, m, high + 0.17 * tilt + 0.0212], [0, -1, 0], up, 0.388, 0.262],
      ...SHEETS.map(([cell, l, z, wide, tall]) => [cell, [FACE + 0.008, l, z], [0, 1, 0], [0, 0, 1], wide, tall]),
    ], "papers");
  }];
  return { places: {}, jobs, show() {} };
}
