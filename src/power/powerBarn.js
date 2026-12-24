import { inner, tracks, UP } from "./powerPlan.js";
import { powerMaterial } from "./powerPaint.js";
import { drawing, plate } from "../machinery/workshop.js";
import { intervals } from "./powerControls.js";
import { trusses } from "./powerWalls.js";
import { RAIL, WIRE, wireAt } from "./powerCars.js";
import { papers, print } from "./powerOffices.js";
import { jack, truckPart } from "./powerRepair.js";
import { PI, TAU, about, abs, both, bucket, chance, coil, cos, crate, handWheel, lantern, lying, make, max, min, mix, oilCan, order, pail, pin, sand, shelf, shovel, sin, slab, spool, stick, stove, sum, tin, toned, unit, upN, upS, wad, wallW, wheelSet } from "./powerThings.js";
// The floor where the cars stand: rails and trolley wires, the place of the starter between
// the doors, and what the men keep along the walls. The map gives the walls, the two tracks
// and the pit are of the plan. All that stands here is ours, after the needs of such a house.
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], z = (h) => UP + h, HALF = tracks.gauge / 2, TIE = 4.57; // the underside of the tie beams

// --- Rails, stops, wires. ---
const STOP = tracks.s[0][1] - 0.2, REST = 32.4; // REST is the middle of the car that stands farthest in, as powerElectric.js has it
function rails() {
  const b = make(4);
  tracks.l.forEach((l, k) => {
    const [s0, s1] = tracks.s[k];
    for (const way of both) {
      // Straps of iron spiked to the planks, in lengths of thirty feet, and inside them a
      // thinner one that keeps the flange its way.
      const at = l + way * (HALF + 0.022);
      b.along = "s";
      for (let s = s0, i = 0; s < s1; s += 9.14, i++) {
        const e = min(s1, s + 9.134); b.shade = 0.9 + 0.2 * chance(i, k + way);
        b.box("worn", [s, e], about(at, 0.03), [z(0), z(RAIL)]);
        b.shade = 0.7; b.box("rust", [s, e], about(l + way * (HALF - 0.078), 0.014), [z(0), z(RAIL - 0.004)]);
      }
      b.along = null; b.shade = 0.8;
      for (let s = s0 + 0.3; s < s1; s += 1.22) b.studs("rust", [[s, at + way * 0.018, z(RAIL)], [s + 0.05, at - way * 0.018, z(RAIL)]], Z, 0.008, 0.25);
      // Where the last car rests, a scotch of oak lies before its wheel on each rail.
      const w = REST + truckPart.o.base / 2, r = truckPart.q.r, on = (x) => [w + x, z(RAIL + r - Math.sqrt(r * r - x * x) - 0.003)]; b.shade = 0.85; b.cut("oak", "l", about(at, 0.045), [[w + 0.12, z(RAIL)], [w + 0.46, z(RAIL)], [w + 0.46, z(0.1)], [w + 0.36, z(0.2)], on(0.3), on(0.24), on(0.17)], { bevel: 0.002 }); b.rod("oak", [w + 0.44, at, z(0.08)], [w + 0.8, at + way * 0.06, z(0.045)], 0.018, 0.015, 8);
      if (k) continue;
      // At the end of the rails in the shop a post with a brace and an iron shoe.
      const s = STOP; b.shade = 0.8; b.block("floor", about(s, 0.12), about(at, 0.11), [z(0), z(0.62)], 0.012); stick(b, "floor", [s + 0.62, at, z(0.03)], [s + 0.08, at, z(0.46)], 0.16, 0.12, Y); b.block("rust", [s - 0.14, s - 0.12], about(at, 0.08), [z(0.34), z(0.56)], 0.004); b.studs("rust", [[s - 0.14, at, z(0.4)], [s - 0.14, at, z(0.5)]], [-1, 0, 0], 0.018, 0.6);
    }
    if (!k) { b.shade = 0.75; b.block("floor", about(STOP + 0.02, 0.09), [l - HALF - 0.32, l + HALF + 0.32], [z(0.36), z(0.54)], 0.012); }
  });
  return b;
}
const LINE = 36.9;
function wires() {
  const b = make(3);
  for (const l of tracks.l) {
    // A trough of boards under the beams, against sparks and against a pole that jumps.
    b.shade = 0.75; b.along = "s"; b.box("board", [0.95, LINE], about(l, 0.17), [z(TIE - 0.03), z(TIE)]);
    for (const k of both) b.box("board", [0.95, LINE], order(l + k * 0.17, l + k * 0.148), [z(WIRE + 0.035), z(TIE - 0.03)]); b.along = null;
    // The wire, in hangers with a cap of rubber and an ear that holds it from above.
    const spots = [0.02, 0.3, 0.65, 2.3, ...trusses.filter((s) => s < LINE - 1), LINE - 0.35], h = (s) => z(wireAt(s) + 0.005);
    for (let i = 1; i < spots.length; i++) b.rod("copper", [spots[i - 1], l, h(spots[i - 1])], [spots[i], l, h(spots[i])], 0.0045, 0.0045, 5, 0);
    for (const s of spots.slice(3)) { b.shade = 0.9; b.turned("rubber", [s, l, z(TIE - 0.03)], [s, l, z(WIRE + 0.05)], [[0, 0.045], [0.4, 0.045], [0.7, 0.028], [1, 0.018]], 10, 1); b.box("bronze", about(s, 0.07), about(l, 0.004), [z(WIRE + 0.004), z(WIRE + 0.055)]); }
    // At the doors it lies close under the lintel, in an ear on a block of wood.
    b.shade = 0.7; b.box("bronze", about(0.2, 0.09), about(l, 0.005), [h(0.2), z(4.4)]);
    // At the end an anchor with two balls of insulator and a turnbuckle to the beam of the partition.
    const e = LINE - 0.35, p = (s) => [s, l, z(WIRE + 0.005 + (s - e) * 0.03)]; b.shade = 0.9; for (const s of [e + 0.1, e + 0.42]) b.turned("rubber", p(s), p(s + 0.13), [[0, 0.01], [0.2, 0.034], [0.8, 0.034], [1, 0.01]], 10, 1); b.rod("worn", p(e), p(37.8), 0.005, 0.005, 5, 0); b.rod("worn", p(e + 0.68), p(e + 0.9), 0.014, 0.014, 6);
  }
  // A cable brings them the current from the feeders on the wall of Pine, along a beam.
  const s = trusses.filter((t) => t < LINE - 1).at(-1) - 0.16, y = (l) => [s, l, z(TIE + 0.12)]; b.pipe("rubber", [[s, -8.72, 7.78], [s, -8.7, z(TIE + 0.1)], y(-8.4), y(tracks.l[0])], 0.011, { bend: 0.08, n: 6 });
  for (const l of tracks.l) b.pipe("rubber", [y(l), [s, l, z(TIE - 0.02)], [s + 0.05, l, z(WIRE + 0.03)]], 0.009, { bend: 0.03, n: 5 }); for (let l = -8; l < 5; l += 1.3) b.turned("porcelain", [s + 0.05, l, z(TIE + 0.12)], [s - 0.03, l, z(TIE + 0.12)], [[0, 0.026], [0.6, 0.026], [0.8, 0.018], [1, 0.024]], 9, 1);
  return b;
}

// --- The place of the starter. A board on two posts, and a sloping desk before it. ---
const FACE = 2.1, W = [1.98, 2.82], SLATE = [2.255, 1.55, 0.5, 0.42], DIAL = [2.2, 1.965, 0.155], GONG = [2.63, 1.985], PHONE = 2.665, LEVERS = { send: [2.1, 1], recall: [2.27, 0] }, DESK = 1.02;
const board = (l, y, h) => [FACE + y, l, z(h)];
function stand() {
  const b = make(4);
  for (const l of [W[0] + 0.035, W[1] - 0.035]) { b.shade = 0.8; b.block("oak", [FACE - 0.1, FACE - 0.03], about(l, 0.035), [z(0), z(2.24)], 0.006); b.block("oak", [FACE - 0.14, FACE + 0.5], about(l, 0.04), [z(0), z(0.06)], 0.008); b.block("oak", [FACE + 0.4, FACE + 0.46], about(l, 0.03), [z(0.06), z(DESK - 0.1)], 0.005); b.block("oak", [FACE - 0.03, FACE + 0.4], about(l, 0.015), [z(0.42), z(0.48)], 0.004); }
  b.along = "l"; for (let i = 0; i < 6; i++) { b.shade = 0.7 + 0.2 * chance(i, 2); b.block("oak", [FACE - 0.03, FACE], W, [z(1.06 + i * 0.19), z(1.248 + i * 0.19)], 0.003); } b.shade = 0.85; b.block("walnut", [FACE - 0.05, FACE + 0.06], [W[0] - 0.03, W[1] + 0.03], [z(2.2), z(2.235)], 0.008); b.along = null;
  // The desk slopes toward the one who writes. Below it a shelf with the day's sheets.
  b.shade = 0.85; b.cut("oak", "l", W, [[FACE, z(DESK - 0.1)], [FACE + 0.5, z(DESK - 0.1)], [FACE + 0.5, z(DESK - 0.02)], [FACE + 0.14, z(DESK + 0.055)], [FACE, z(DESK + 0.055)]], { bevel: 0.006 }); b.block("oak", [FACE + 0.485, FACE + 0.5], W, [z(DESK - 0.02), z(DESK + 0.002)], 0.003);
  b.shade = 0.7; b.block("board", [FACE - 0.03, FACE + 0.44], [W[0] + 0.05, W[1] - 0.05], [z(0.48), z(0.505)], 0.003); for (let i = 0; i < 5; i++) { b.shade = 0.9; b.box(i % 2 ? "cream" : "rope", about(FACE + 0.2, 0.13 - 0.01 * chance(i)), about(2.25 + 0.02 * chance(i, 2), 0.1), [z(0.505 + i * 0.012), z(0.515 + i * 0.012)]); } b.shade = 0.8; tin(b, [FACE + 0.15, 2.58, z(0.505)], 0.05, 0.16);
  const slope = (s, l, h = 0) => [FACE + s, l, z(DESK + 0.055 - (max(0, s - 0.14) * 0.075) / 0.36 + h)];
  b.shade = 1; const page = (paint, s, l, w, d, t, h) => b.face(paint, ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => slope(s + (p * d * cos(t) - q * w * sin(t)) / 2, l + (p * d * sin(t) + q * w * cos(t)) / 2, h))); page("cream", 0.32, 2.56, 0.21, 0.27, 0.06, 0.002); page("white", 0.33, 2.55, 0.2, 0.26, -0.04, 0.003); b.shade = 0.4; for (let i = 0; i < 9; i++) page("blue", 0.23 + i * 0.022, 2.54 + 0.01 * chance(i), 0.15 - 0.05 * chance(i, 3), 0.003, -0.04, 0.0036);
  b.shade = 0.9; b.rod("red", slope(0.2, 2.69, 0.007), slope(0.36, 2.72, 0.007), 0.004, 0.004, 6); b.turned("jacket", slope(0.07, 2.76), slope(0.07, 2.76, 0.05), [[0, 0.028], [0.55, 0.029], [0.7, 0.013], [1, 0.016]], 12, 1);
  // A watch lies open on its lid, for the clock of the house is behind his back.
  b.turned("gold", slope(0.07, 2.52, 0), slope(0.07, 2.52, 0.012), [[0, 0.02], [0.4, 0.026], [1, 0.024]], 18, 1); b.turned("white", slope(0.07, 2.52, 0.012), slope(0.07, 2.52, 0.0125), [[0, 0.02], [1, 0.02]], 16, 3); b.ring("gold", slope(0.108, 2.52, 0.008), Z, 0.009, 0.002, 10, 4);
  // The frame of the slate, a rag on a string, the bed of the dial, the plate of the gong.
  const [m, h, w, t] = SLATE; b.shade = 0.8; for (const k of both) { b.block("oak", [FACE, FACE + 0.02], about(m, w / 2 + 0.022), about(z(h) + k * (t / 2 + 0.01), 0.012), 0.004); b.block("oak", [FACE, FACE + 0.02], about(m + k * (w / 2 + 0.01), 0.012), about(z(h), t / 2), 0.004); }
  b.shade = 0.7; for (const l of [2.13, 2.36]) b.rod("white", board(l, 0.026, 1.335), board(l + 0.05, 0.026, 1.336), 0.006, 0.006, 6);
  b.shade = 0.9; b.turned("walnut", board(DIAL[0], 0, DIAL[1]), board(DIAL[0], 0.022, DIAL[1]), [[0, DIAL[2] + 0.012], [0.6, DIAL[2] + 0.012], [1, DIAL[2] - 0.002]], 32, 2); b.rod("brass", board(DIAL[0], 0.02, DIAL[1]), board(DIAL[0], 0.034, DIAL[1]), 0.008, 0.008, 9);
  b.turned("walnut", board(GONG[0], 0, GONG[1]), board(GONG[0], 0.02, GONG[1]), [[0, 0.075], [1, 0.07]], 20, 1).rod("iron", board(GONG[0], 0.02, GONG[1]), board(GONG[0], 0.075, GONG[1]), 0.009, 0.009, 8);
  // The quadrants of the two levers. Wires go from them through the board to a bell on the street.
  for (const [l] of Object.values(LEVERS)) { for (const k of both) b.cut("cast", "l", about(l + k * 0.017, 0.004), [[FACE + 0.22, z(DESK + 0.03)], ...Array.from({ length: 9 }, (_, i) => { const a = PI * (0.85 - 0.0875 * i); return [FACE + 0.3 + 0.075 * cos(a), z(DESK + 0.03 + 0.075 * sin(a))]; }), [FACE + 0.38, z(DESK + 0.01)]], { bevel: 0.001 }); b.rod("bright", [FACE + 0.3, l - 0.028, z(DESK + 0.04)], [FACE + 0.3, l + 0.028, z(DESK + 0.04)], 0.007, 0.007, 8); b.pipe("rust", [[FACE + 0.24, l, z(DESK + 0.05)], [FACE + 0.1, l, z(DESK + 0.075)], [FACE - 0.01, l, z(DESK + 0.075)]], 0.0025, { n: 4 }); }
  return b;
}
// The telephone as it hung on walls about 1890: on top the box with the crank and two bells,
// below it the transmitter on its arm of iron, the shelf to write on and the box of the cells.
function telephone() {
  const b = make(4), p = (x, y, h) => board(PHONE + x, y, h); b.shade = 0.9;
  b.block("walnut", [FACE, FACE + 0.014], about(PHONE, 0.095), [z(1.13), z(1.83)], 0.004);
  b.block("walnut", [FACE + 0.014, FACE + 0.13], about(PHONE, 0.082), [z(1.55), z(1.77)], 0.006); b.block("walnut", [FACE + 0.13, FACE + 0.142], about(PHONE, 0.074), [z(1.56), z(1.76)], 0.005); b.ball("brass", p(0.058, 0.146, 1.66), 0.007, 5);
  for (const k of both) { b.turned("bright", p(k * 0.043, 0.142, 1.725), p(k * 0.043, 0.172, 1.725), [[0, 0.036], [0.35, 0.035], [0.75, 0.022], [1, 0.004]], 18); b.studs("brass", [p(k * 0.043, 0.17, 1.725)], X, 0.006, 0.8); }
  // The crank on the right side, the hook with the receiver on the left.
  b.rod("worn", p(0.082, 0.075, 1.63), p(0.11, 0.075, 1.63), 0.006, 0.006, 7).rod("worn", p(0.106, 0.075, 1.63), p(0.106, 0.075, 1.575), 0.005, 0.004, 6).turned("rubber", p(0.106, 0.075, 1.575), p(0.132, 0.075, 1.575), [[0, 0.008], [0.4, 0.011], [1, 0.008]], 8, 1);
  b.pipe("brass", [p(-0.082, 0.07, 1.6), p(-0.11, 0.07, 1.6), p(-0.116, 0.095, 1.605)], 0.004, { bend: 0.01, n: 5 }); b.pipe("brass", [p(-0.082, 0.07, 1.6), p(-0.11, 0.07, 1.6), p(-0.116, 0.045, 1.605)], 0.004, { bend: 0.01, n: 5 });
  b.turned("rubber", p(-0.112, 0.07, 1.63), p(-0.112, 0.07, 1.46), [[0, 0.012], [0.04, 0.02], [0.12, 0.014], [0.7, 0.015], [0.78, 0.018], [0.86, 0.03], [0.95, 0.032], [1, 0.024]], 14, 1);
  b.pipe("green", [p(-0.112, 0.07, 1.63), p(-0.125, 0.085, 1.655), p(-0.14, 0.09, 1.5), p(-0.12, 0.08, 1.35), p(-0.06, 0.05, 1.32), p(-0.03, 0.03, 1.4)], 0.0035, { bend: 0.04, n: 5 });
  b.pipe("cast", [p(0, 0.01, 1.47), p(0, 0.07, 1.47), p(0, 0.13, 1.5)], 0.011, { bend: 0.03, n: 7 }); b.block("walnut", [FACE + 0.125, FACE + 0.165], about(PHONE, 0.045), [z(1.44), z(1.54)], 0.005); b.turned("rubber", p(0, 0.165, 1.49), p(0, 0.195, 1.49), [[0, 0.014], [0.3, 0.016], [1, 0.034]], 16); b.turned("soot", p(0, 0.166, 1.49), p(0, 0.168, 1.49), [[0, 0.015], [1, 0.015]], 10, 3);
  b.block("walnut", [FACE + 0.014, FACE + 0.15], about(PHONE, 0.082), [z(1.14), z(1.33)], 0.006); b.cut("walnut", "l", about(PHONE, 0.09), [[FACE + 0.014, z(1.375)], [FACE + 0.014, z(1.335)], [FACE + 0.17, z(1.332)], [FACE + 0.17, z(1.342)]], { bevel: 0.003 });
  return b;
}
const CLAP = [FACE + 0.155, PHONE, z(1.655)];
function phoneClapper() { const b = make(4); b.at = CLAP; b.rod("bright", CLAP, sum(CLAP, Z, 0.06), 0.0022, 0.0022, 5).ball("bright", sum(CLAP, Z, 0.066), 0.0075, 6); return b; }
function gongBowl() { const b = make(4), p = (y) => board(GONG[0], y, GONG[1]); b.turned("brass", p(0.05), p(0.088), [[0, 0.112], [0.12, 0.115], [0.35, 0.108], [0.75, 0.07], [1, 0.012]], 36).studs("worn", [p(0.087)], X, 0.012, 0.7); toned(b, 0.35, () => b.turned("brass", p(0.05), p(0.084), [[0, 0.11], [0.35, 0.104], [1, 0.02]], 24)); return b; }
const HAMMER = [FACE + 0.03, GONG[0] + 0.075, z(GONG[1] - 0.115)];
function gongHammer() {
  const b = make(4), o = HAMMER; b.at = o; b.shade = 0.9;
  b.rod("worn", sum(o, X, -0.028), sum(o, X, 0.045), 0.006, 0.006, 8).pipe("worn", [sum(o, X, 0.035), sum(o, [0.035, 0.05, 0.02], 1), sum(o, [0.035, 0.062, 0.075], 1)], 0.0045, { bend: 0.02, n: 6 }).turned("bright", sum(o, [0.035, 0.066, 0.07], 1), sum(o, [0.035, 0.044, 0.088], 1), [[0, 0.009], [0.2, 0.012], [0.8, 0.012], [1, 0.008]], 10, 1);
  b.rod("worn", sum(o, X, 0.035), sum(o, [0.035, 0.085, -0.012], 1), 0.0045, 0.0045, 6);
  return b;
}
// The lanyard hangs from the other arm of the hammer, with a knot and a wooden toggle.
const CORD = sum(HAMMER, [0.04, 0.085, -0.012], 1);
function lanyard() { const t = CORD, b = make(4); b.at = t; b.shade = 0.9; b.rod("rope", t, sum(t, Z, -0.07), 0.005, 0.005, 6, 0).ball("rope", sum(t, Z, -0.07), 0.011, 6).turned("ash", sum(t, Z, -0.075), sum(t, Z, -0.165), [[0, 0.008], [0.2, 0.016], [0.7, 0.014], [1, 0.007]], 10, 1); return b; }
const lever = (l) => () => { const o = [FACE + 0.3, l, z(DESK + 0.04)], b = make(4); b.at = o; b.shade = 0.95; stick(b, "bright", o, sum(o, Z, 0.17), 0.018, 0.007, Y); b.turned("brass", sum(o, Z, 0.16), sum(o, Z, 0.25), [[0, 0.009], [0.15, 0.013], [0.5, 0.0155], [0.85, 0.012], [1, 0.006]], 12, 1); b.turned("worn", sum(o, Y, -0.012), sum(o, Y, 0.012), [[0, 0.016], [1, 0.016]], 12, 1); return b; };
function dialHand() { const o = board(DIAL[0], 0.027, DIAL[1]), b = make(4); b.at = o; b.shade = 0.9; b.along = "z"; b.cut("black", "s", [o[0], o[0] + 0.003], [[-0.006, -0.035], [0.006, -0.035], [0.005, 0.07], [0.014, 0.075], [0, 0.112], [-0.014, 0.075], [-0.005, 0.07]].map(([l, h]) => [o[1] + l, o[2] + h])); b.along = null; b.turned("brass", o, sum(o, X, 0.01), [[0, 0.013], [1, 0.009]], 12, 1).rod("brass", sum(o, [0.002, 0, 0.095], 1), sum(o, [0.022, 0, 0.095], 1), 0.005, 0.007, 7); return b; }
const turnOf = (v) => { const i = intervals.indexOf(v), n = intervals.length; return ((i < 0 ? n / 2 : i) - (n - 1) / 2) * 0.74; };
const face = () => drawing(256, 256, (c, n) => {
  c.fillStyle = "#cfc5a8"; c.fillRect(0, 0, n, n); c.strokeStyle = "#241c14"; c.lineWidth = 2; for (const r of [118, 112]) { c.beginPath(); c.arc(128, 128, r, 0, TAU); c.stroke(); }
  for (const v of intervals) { const a = turnOf(v) - PI / 2; c.beginPath(); c.arc(128 + 106 * cos(a), 128 + 106 * sin(a), 3.4, 0, TAU); c.fillStyle = "#241c14"; c.fill(); print(c, String(v), 128 + 84 * cos(a), 128 + 84 * sin(a), 27); }
  print(c, "MINUTES", 128, 190, 17); print(c, "BETWEEN CARS", 128, 208, 14);
});
// What the starter writes. He wipes a line and writes it again when a car goes or comes.
export function starter(f, kit) {
  f.put(stand(), "starter's stand");
  const phone = f.put(telephone(), "telephone"), clap = f.put(phoneClapper(), "clapper of the telephone", phone), bowl = f.put(gongBowl(), "gong"), beat = f.put(gongHammer(), "hammer of the gong"), cord = f.put(lanyard(), "lanyard"), hand = f.put(dialHand(), "hand of the headway"), arms = Object.fromEntries(Object.entries(LEVERS).map(([id, [l]]) => [id, f.put(lever(l)(), "lever " + id)]));
  const texture = drawing(512, 430, () => {}), c = texture.image.getContext("2d"), wall = (at, w, h, map, name) => { const m = plate(powerMaterial(kit.uniforms, map), at, Y, Z, w, h); m.name = name; kit.group.add(m); return m; };
  const [m, h, w, t] = SLATE, slate = wall(board(m, 0.006, h), w, t, texture, "slate"), dial = wall(board(DIAL[0], 0.0235, DIAL[1]), 0.001, 0.001, face(), "dial of the headway");
  // The dial is round: a disc cut from its picture.
  { const g = dial.geometry, n = 36, pos = [], normal = [], uv = [], r = DIAL[2] - 0.008; for (let i = 0; i < n; i++) for (const [q, k] of [[0, 0], [1, i], [1, i + 1]]) { const a = (k * TAU) / n, p = board(DIAL[0] + q * r * cos(a), 0.0235, DIAL[1] + q * r * sin(a)); pos.push(p[0], p[2], -p[1]); normal.push(1, 0, 0); uv.push(0.5 + q * 0.47 * cos(a), 0.5 + q * 0.47 * sin(a)); } for (const [key, a, size] of [["position", pos, 3], ["normal", normal, 3], ["uv", uv, 2]]) g.setAttribute(key, new g.attributes.position.constructor(new Float32Array(a), size)); g.computeBoundingSphere(); }
  f.grab("slate", slate, board(m, 0.02, h), [0.04, w, t]); f.grab("interval", hand, board(DIAL[0], 0.03, DIAL[1]), [0.05, 0.27, 0.27]); f.grab("telephone", phone, board(PHONE, 0.1, 1.49), [0.21, 0.24, 0.68]); f.grab("gong", bowl, board(GONG[0], 0.06, GONG[1]), [0.1, 0.25, 0.23]);
  for (const [id, [l]] of Object.entries(LEVERS)) f.grab(id, arms[id], [FACE + 0.33, l, z(DESK + 0.17)], [0.17, 0.13, 0.24]);
  const write = (out, home, every, coming, leaving) => {
    c.fillStyle = "#23282a"; c.fillRect(0, 0, 512, 430);
    for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(200,205,200,${0.012 + 0.02 * chance(i, home.length)})`; c.beginPath(); c.ellipse(512 * chance(i, 1), 430 * chance(i, 2), 40 + 90 * chance(i, 3), 12 + 22 * chance(i, 4), chance(i, 5) - 0.5, 0, TAU); c.fill(); }
    const chalk = { ink: "#d9dcd4", bold: false, face: "'Segoe Print', 'Bradley Hand', Georgia, serif" }, left = { ...chalk, align: "left" };
    print(c, "CARS", 256, 34, 40, chalk); c.strokeStyle = "rgba(217,220,212,.7)"; c.lineWidth = 2.5; for (const y of [62, 232, 330]) { c.beginPath(); c.moveTo(20, y); c.lineTo(492, y + 2); c.stroke(); }
    print(c, `Out  ${out.length || 0}`, 24, 94, 44, left); print(c, `In  ${home.length || 0}`, 24, 264, 44, left);
    const row = (list, y, n) => { for (let i = 0; i < list.length; i++) print(c, String(list[i]), 176 + (i % n) * 68, y + 46 * Math.floor(i / n), 42, { ...chalk, most: 60 }); };
    if (Array.isArray(out)) row(out, 94, 5); row(home, 264, 5);
    print(c, `Every ${every} minutes`, 24, 364, 42, left); if (leaving || coming) print(c, leaving ? `No. ${leaving} goes out` : "One is called in", 24, 406, 32, left);
    texture.needsUpdate = true;
  };
  let told = "", sent = 0, called = 0;
  return (power, dt) => {
    const { barn, line, ctl, clock } = power, out = line.out, leaving = barn.cars.find((q) => q.going === "out")?.no ?? 0, coming = line.coming?.length ?? 0;
    // A sum that changes with every number is enough to see that something is new.
    let sign = `${ctl.interval} ${leaving} ${coming} ${line.cars}`; for (const q of barn.cars) sign += "," + q.no; if (out) for (const q of out) sign += "." + q.no;
    if (sign !== told) { told = sign; write(out ? out.map((q) => q.no).sort((a, d) => a - d) : { length: line.cars }, barn.cars.map((q) => q.no).sort((a, d) => a - d), ctl.interval, coming, leaving); }
    hand.rotation.x = -turnOf(ctl.interval);
    clap.rotation.x = barn.ringing && (clock % 3) < 1.9 ? 0.2 * Math.sign(sin(clock * 95)) : 0.05;
    const g = max(barn.gong ?? 0, ctl.gong ? 1 : 0), beatNow = g > 0.05 ? max(0, sin(clock * TAU * 2.6)) : 0; beat.rotation.x = -0.26 + 0.42 * g * beatNow; cord.position.y = CORD[2] - 0.085 * sin(beat.rotation.x) - 0.02 * g;
    sent += ((leaving ? 1 : 0) - sent) * min(1, dt * 7); called += ((coming ? 1 : 0) - called) * min(1, dt * 7);
    arms.send.rotation.z = 0.42 - 0.84 * sent; arms.recall.rotation.z = 0.42 - 0.84 * called;
  };
}

// --- Along the north wall. The buckets, brooms and coats between are in powerTrim.js. ---
function northWall() {
  const b = make(4), at = upN, L = inner.l[1];
  // The lamps of the cars: a bench with cans of oil and a shelf of lanterns, red and green.
  b.shade = 0.8; slab(b, "board", at, [3.55, 5.75], [0.02, 0.5], [0.78, 0.82], 0.006); for (const x of [3.65, 5.65]) for (const y of [0.07, 0.45]) slab(b, "board", at, [x - 0.03, x + 0.03], [y - 0.03, y + 0.03], [0, 0.78], 0.005); slab(b, "board", at, [3.6, 5.7], [0.05, 0.46], [0.22, 0.245], 0.004);
  shelf(b, at, 3.6, 5.7, 1.55, 0.26);
  for (let i = 0; i < 6; i++) { const p = at(3.78 + i * 0.34, 0.14, 1.55); b.shade = 0.8; b.turned("tin", p, sum(p, Z, 0.28), [[0, 0.07], [0.25, 0.075], [0.3, 0.05], [0.7, 0.05], [0.72, 0.062], [0.9, 0.035], [1, 0.02]], 12, 1); b.shade = 1; b.turned(["red", "green", "jacket"][i % 3], sum(p, Z, 0.085), sum(p, Z, 0.2), [[0, 0.045], [0.45, 0.062], [1, 0.042]], 12); b.shade = 0.8; b.pipe("iron", [sum(p, [-0.055, 0, 0.2], 1), sum(p, [-0.05, 0, 0.34], 1), sum(p, [0.05, 0, 0.34], 1), sum(p, [0.055, 0, 0.2], 1)], 0.003, { bend: 0.03, n: 4 }); }
  oilCan(b, at(3.9, 0.25, 0.82), 1.3, -0.6); oilCan(b, at(4.2, 0.32, 0.82), 0.9, 2.4, "copper"); b.shade = 0.8; b.turned("tin", at(4.75, 0.24, 0.82), at(4.75, 0.24, 1.2), [[0, 0.13], [0.72, 0.13], [0.86, 0.05], [0.9, 0.03], [1, 0.034]], 18, 1); b.pipe("tin", [at(4.75, 0.33, 1.1), at(4.75, 0.4, 1.2), at(4.75, 0.32, 1.22)], 0.007, { bend: 0.03, n: 5 }); b.turned("tin", at(5.1, 0.28, 0.82), at(5.1, 0.28, 0.98), [[0, 0.012], [0.35, 0.014], [0.45, 0.07], [1, 0.08]], 14); wad(b, "duck", at(5.4, 0.25, 0.82), 0.09, 3, 0.5);
  for (const [x, r, h, p] of [[4.0, 0.15, 0.4, "green"], [4.45, 0.15, 0.4, "red"], [5.1, 0.13, 0.34, "tin"]]) { b.shade = 0.7; b.turned(p, at(x, 0.26, 0.245), at(x, 0.26, 0.245 + h), [[0, r], [0.8, r], [0.92, 0.05], [0.94, 0.03], [1, 0.032]], 16, 1); }
  // Two bins of sand, one dry and one from the beach, with a scoop, a sieve and the buckets for the cars.
  crate(b, [7.75, 9.05], [L - 0.68, L - 0.04], [z(0), z(0.72)], { paint: "board", rows: 4, lid: false, tone: 0.75, seed: 4 }); sand(b, [7.77, 9.03], [L - 0.66, L - 0.06], [z(0.4), z(0.8)], 3); b.shade = 0.75; stick(b, "board", [7.72, L - 0.05, z(0.98)], [9.08, L - 0.05, z(0.98)], 0.5, 0.025, [0, -1, 0]);
  for (const [s, k] of [[9.35, 1], [9.68, 2], [7.45, 3]]) bucket(b, [s, L - 0.3 - 0.1 * chance(k), z(0)], { r: 0.13, high: 0.24, seed: k, paint: "ash", turn: k }); shovel(b, at, 9.95, 4); b.shade = 0.9; b.turned("tin", [8.3, L - 0.42, z(0.76)], [8.42, L - 0.36, z(0.72)], [[0, 0.05], [1, 0.06]], 12, 2);
  // Bars to throw the switches in the street, hooks for the poles, long brushes.
  b.shade = 0.75; slab(b, "board", at, [15.75, 18.15], [0, 0.03], [1.62, 1.74], 0.004); for (let i = 0; i < 5; i++) { const x = 15.9 + i * 0.16; pin(b, at, x - 0.03, 1.66, 0.1, 0.03); b.shade = 0.8 + 0.2 * chance(i); b.rod(i % 2 ? "rust" : "worn", at(x, 0.08, 1.72), at(x + 0.02, 0.1, 0.5), 0.011, 0.012, 7); b.rod("worn", at(x + 0.02, 0.1, 0.5), at(x + 0.02, 0.1, 0.42), 0.02, 0.006, 6); }
  for (let i = 0; i < 3; i++) { const x = 16.85 + i * 0.22; b.shade = 0.9; b.rod("ash", at(x, 0.3, 0.02), at(x + 0.05, 0.09, 2.6), 0.017, 0.015, 7); b.pipe("iron", [at(x + 0.05, 0.09, 2.58), at(x + 0.05, 0.08, 2.72), at(x + 0.09, 0.08, 2.74), at(x + 0.1, 0.08, 2.68)], 0.006, { bend: 0.02, n: 5 }); }
  for (let i = 0; i < 2; i++) { const x = 17.65 + i * 0.3; b.shade = 0.9; b.rod("ash", at(x, 0.09, 0.06), at(x, 0.09, 2.2), 0.014, 0.014, 7); slab(b, "oak", at, [x - 0.1, x + 0.1], [0.06, 0.13], [2.18, 2.22], 0.005); for (let j = 0; j < 14; j++) { b.shade = 0.6 + 0.5 * chance(j, i); const q = at(x - 0.085 + 0.013 * j, 0.09, 2.22); stick(b, "rope", q, sum(q, [0.01 * (chance(j) - 0.5), 0, 0.09], 1), 0.013, 0.05, Y); } }
  // The tap with its hose on the wall, where the cars are washed, and a trough of planks.
  const h = 21.75; b.shade = 0.8; b.pipe("worn", [at(h, 0.05, 0), at(h, 0.05, 1.05), at(h, 0.14, 1.05)], 0.016, { bend: 0.03, n: 7 }).turned("brass", at(h, 0.12, 1.05), at(h, 0.24, 1.05), [[0, 0.018], [0.4, 0.024], [0.6, 0.017], [1, 0.02]], 10, 1); handWheel(b, "red", at(h, 0.17, 1.12), Z, 0.04, 3); b.rod("brass", at(h, 0.17, 1.06), at(h, 0.17, 1.12), 0.006, 0.006, 6);
  slab(b, "oak", at, [h - 0.5, h - 0.44], [0, 0.22], [1.25, 1.31], 0.004); coil(b, "rubber", at, h - 0.47, 1.33, 0.27, 6, 0.017, 0.05); b.pipe("rubber", [at(h, 0.24, 1.05), at(h, 0.31, 0.9), at(h - 0.12, 0.28, 0.72), at(h - 0.36, 0.2, 0.8)], 0.017, { bend: 0.09, n: 6 }); b.pipe("rubber", [at(h - 0.5, 0.2, 0.78), at(h - 0.62, 0.25, 0.5), at(h - 0.52, 0.42, 0.02), at(h - 0.1, 0.62, 0.02)], 0.017, { bend: 0.12, n: 6 }).turned("brass", at(h - 0.1, 0.62, 0.02), at(h + 0.14, 0.68, 0.022), [[0, 0.02], [0.2, 0.021], [1, 0.009]], 10, 1);
  bucket(b, at(h + 0.45, 0.35, 0), { seed: 8, water: 0.75 }); wad(b, "rope", at(h + 0.75, 0.3, 0), 0.08, 5, 0.8);
  // Spare trolley poles on brackets under the sills, with their harps and wheels.
  for (const x of [23.6, 25.6, 27.6]) { b.shade = 0.8; slab(b, "board", at, [x - 0.03, x + 0.03], [0, 0.05], [0.2, 0.88], 0.005); for (const y of [0.35, 0.68]) { b.shade = 0.9; b.pipe("iron", [at(x, 0.04, y), at(x, 0.36, y), at(x, 0.38, y + 0.07)], 0.013, { bend: 0.03, n: 6 }); } }
  for (let i = 0; i < 6; i++) { const y = 0.09 + 0.085 * (i % 3) + 0.02 * chance(i), q = i < 3 ? 0.39 : 0.72, x = 23.2 + 0.5 * chance(i, 7); b.shade = 0.8 + 0.3 * chance(i, 2); b.turned("worn", at(x, y, q), at(x + 3.66, y, q), [[0, 0.024], [0.4, 0.022], [1, 0.014]], 8, 1); if (i !== 4) { const e = x + 3.66; for (const k of both) slab(b, "brass", at, [e - 0.02, e + 0.13], [y + k * 0.02 - 0.003, y + k * 0.02 + 0.003], [q - 0.014, q + 0.014], 0); b.turned("bronze", at(e + 0.1, y - 0.016, q), at(e + 0.1, y + 0.016, q), [[0, 0.05], [0.2, 0.05], [0.5, 0.036], [0.8, 0.05], [1, 0.05]], 14, 1); } }
  // Jacks and blocks for a car that has left the rails, and a crow bar.
  for (const [s, y, k] of [[31.0, 0.35, 0.46], [31.4, 0.3, 0.46], [31.75, 0.4, 0.38]]) jack(b, [s, L - y, z(0)], k); for (let i = 0; i < 5; i++) { b.shade = 0.7 + 0.3 * chance(i, 5); b.block("oak", [32.1 + 0.05 * (i % 2), 32.75 - 0.04 * chance(i)], order(L - 0.12 - (i % 2) * 0.22, L - 0.31 - (i % 2) * 0.22), [z(0.1 * (i >> 1)), z(0.1 * (i >> 1) + 0.095)], 0.008); }
  for (const x of [32.95, 33.12]) b.rod("rust", at(x, 0.4, 0), at(x + 0.1, 0.05, 1.45), 0.014, 0.012, 7); lantern(b, at, 33.5, 1.9, 0.12);
  return b;
}
// --- The free floor south of the tracks. ---
const STOVE = [19.35, -6.95], SIDING = [22.9, 25.6], TOWER = [28.35, -6.4], PLOUGH = [32.9, -6.3];
function waiting() {
  const b = make(4), E = wallW(16.4 + 0.045, UP), roof = 8.75 + 3 * (1 - abs(STOVE[1]) / 9.2);
  // The bench of the motormen along the wall of the offices, their stove, a table with a game.
  const [a, c] = [-8.45, -5.75]; b.shade = 0.85; for (let i = 0; i < 4; i++) slab(b, "ash", E, [a, c], [0.07 + i * 0.105, 0.17 + i * 0.105], [0.43, 0.46], 0.006); for (let i = 0; i < 2; i++) slab(b, "ash", E, [a, c], [0.025 + 0.02 * (1 - i), 0.05 + 0.02 * (1 - i)], [0.6 + i * 0.17, 0.7 + i * 0.17], 0.005); for (const x of [a + 0.12, (a + c) / 2, c - 0.12]) { for (const y of [0.1, 0.44]) slab(b, "ash", E, [x - 0.03, x + 0.03], [y - 0.03, y + 0.03], [0, 0.43], 0.005); slab(b, "ash", E, [x - 0.025, x + 0.025], [0.02, 0.055], [0.43, 0.9], 0.004); }
  pail(b, E(-8.2, 0.25, 0.46), 0.075, 0.13, 0.4); pail(b, E(-6.3, 0.22, 0.46), 0.07, 0.12, 1.4); b.shade = 0.9; for (let i = 0; i < 4; i++) lying(b, i % 2 ? "cream" : "white", E(-7.1 + 0.02 * i, 0.26, 0.462 + 0.0008 * i), 0.3, 0.42, 0.1 * i);
  stove(b, [...STOVE, z(0)], { r: 0.29, high: 1.12, top: roof, pipe: 0.085, way: PI }); b.shade = 0.75; b.turned("tin", [...STOVE, roof - 0.12], [...STOVE, roof - 0.1], [[0, 0.086], [0, 0.24], [1, 0.24], [1, 0.086]], 18);
  b.shade = 0.7; const d = [STOVE[0] + 0.1, STOVE[1] - 0.72]; b.turned("black", [...d, z(0)], [...d, z(0.34)], [[0, 0.1], [0.05, 0.13], [1, 0.18]], 16, 2); for (let i = 0; i < 16; i++) { let k = 0; const w = 6 * chance(i, 1), r = 0.12 * chance(i, 2); b.lump("coal", [d[0] + r * cos(w), d[1] + r * sin(w), z(0.31)], 0.035, () => chance(i + k++, 3)); }
  crate(b, about(18.05, 0.24), about(-6.0, 0.22), [z(0), z(0.5)], { seed: 6 }); crate(b, about(18.75, 0.18), about(-5.75, 0.16), [z(0), z(0.4)], { seed: 7 });
  // Draughts, on a board that someone has ruled with a pencil.
  b.shade = 0.9; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) lying(b, (i + j) % 2 ? "soot" : "ash", [18.05 + (i - 3.5) * 0.042, -6.0 + (j - 3.5) * 0.042, z(0.518)], 0.042, 0.042); for (let i = 0; i < 13; i++) { const p = [18.05 + (Math.floor(8 * chance(i, 1)) - 3.5) * 0.042, -6.0 + (Math.floor(8 * chance(i, 2)) - 3.5) * 0.042, z(0.518)]; b.turned(i % 2 ? "red" : "black", p, sum(p, Z, 0.009), [[0, 0.016], [1, 0.016]], 9, 3); }
  // The signs for the dashes of the cars stand in a rack like plates. The words are on their picture.
  b.shade = 0.8; const S = upS, [r0, r1] = RACK; for (const h of [0.35, 1.2]) { slab(b, "board", S, [r0, r1], [0.03, 0.34], [h - 0.03, h], 0.004); slab(b, "board", S, [r0, r1], [0.34, 0.36], [h - 0.03, h + 0.06], 0.004); } for (const x of [r0 + 0.02, r1 - 0.02]) slab(b, "board", S, [x - 0.02, x + 0.02], [0.02, 0.36], [0, 1.75], 0.005); for (const { at: [x, y, h], size: [w, t] } of signs()) { b.shade = 0.7; stick(b, "board", S(x, y - 0.0125, h - t / 2), S(x, y - 0.0125 - LEAN * t, h + t / 2), w, 0.02, Y); }
  return b;
}
const RACK = [20.5, 22.35], LEAN = 0.24, NAMES = ["LAKE UNION", "FREMONT", "GREEN LAKE", "SECOND STREET", "BALL GAME TO-DAY", "SPECIAL CAR"];
const signs = () => NAMES.map((text, i) => ({ text, at: [RACK[0] + 0.5 + (i % 2) * 0.86, 0.3 - 0.11 * Math.floor((i % 4) / 2), (i < 4 ? 1.2 : 0.35) + 0.12 + 0.24 * Math.floor((i % 4) / 2) * 0.85], size: [0.82, 0.22], i }));
function siding() {
  const b = make(4), l = -7.1;
  // Spare wheels on a piece of track: iron rusts on the tread where no rail rubs it.
  for (const k of both) { const y = l + k * (HALF + 0.022); b.shade = 0.75; b.block("board", SIDING, about(y, 0.08), [z(0), z(0.07)], 0.01).box("rust", SIDING, about(y, 0.03), [z(0.07), z(0.095)]); } for (const s of [SIDING[0] + 0.25, SIDING[1] - 0.25]) b.block("board", about(s, 0.07), [l - 0.95, l + 0.95], [z(0), z(0.05)], 0.008);
  [[23.45, 0, "rust"], [24.4, 1, "rust"], [25.1 + 0.05, 0, "worn"]].forEach(([s, g, t]) => wheelSet(b, [s, l, z(0.095)], Y, 0.38, HALF - 0.004, { gear: g, tread: t }));
  for (const k of both) stick(b, "oak", [25.57, l + k * 0.72 - 0.05, z(0.11)], [25.57, l + k * 0.72 + 0.05, z(0.11)], 0.1, 0.07, Z);
  return b;
}
// The wagon with the tower, from which the wire in the street is mended. It is pulled out by hand
// to the doors, and a hired team does the rest.
function tower() {
  const b = make(4), [s, l] = TOWER, F = 0.95, wheel = (p, r) => {
    const n = 12; b.shade = 0.8; b.turned("worn", sum(p, Y, -0.022), sum(p, Y, 0.022), [[0, r - 0.012], [0, r], [1, r], [1, r - 0.012]], 26); b.turned("green", sum(p, Y, -0.02), sum(p, Y, 0.02), [[0, r - 0.06], [0, r - 0.012], [1, r - 0.012], [1, r - 0.06], [0, r - 0.06]], 26); b.turned("green", sum(p, Y, -0.09), sum(p, Y, 0.09), [[0, 0.035], [0.25, 0.055], [0.5, 0.07], [0.75, 0.055], [1, 0.035]], 12, 1); for (let i = 0; i < n; i++) { const w = (i * TAU) / n; b.rod("green", sum(p, [0.05 * cos(w), 0, 0.05 * sin(w)], 1), sum(p, [(r - 0.05) * cos(w), 0, (r - 0.05) * sin(w)], 1), 0.018, 0.013, 6, 0); }
  };
  for (const k of both) { wheel([s - 1.05, l + k * 0.72, z(0.42)], 0.42); wheel([s + 1.0, l + k * 0.72, z(0.53)], 0.53); } b.shade = 0.8; for (const [x, h] of [[-1.05, 0.42], [1.0, 0.53]]) { b.rod("iron", [s + x, l - 0.8, z(h)], [s + x, l + 0.8, z(h)], 0.02, 0.02, 8); b.block("green", about(s + x, 0.06), about(l, 0.58), [z(h + 0.02), z(h + 0.13)], 0.01); b.block("green", about(s + x, 0.09), about(l, 0.5), [z(h + 0.13), z(F - 0.12)], 0.008); }
  b.shade = 0.85; for (const k of both) b.block("green", [s - 1.55, s + 1.5], about(l + k * 0.4, 0.05), [z(F - 0.12), z(F - 0.02)], 0.01); for (let i = 0; i < 6; i++) { b.shade = 0.75 + 0.3 * chance(i, 4); b.block("board", [s - 1.6, s + 1.55], [l - 0.62 + i * 0.207, l - 0.418 + i * 0.207], [z(F - 0.02), z(F + 0.015)], 0.004); } for (const k of both) { b.shade = 0.9; b.block("green", [s - 1.6, s + 1.55], about(l + k * 0.62, 0.014), [z(F + 0.015), z(F + 0.24)], 0.005); }
  // The tower: four legs with rungs, a second part that slides up in the first, and a platform.
  const T = 2.55; for (const x of both) for (const y of both) { b.shade = 0.85; stick(b, "ash", [s + x * 0.72, l + y * 0.5, z(F)], [s + x * 0.55, l + y * 0.42, z(T)], 0.075, 0.06, Y); b.block("ash", about(s + x * 0.47, 0.025), about(l + y * 0.37, 0.025), [z(1.5), z(T + 0.5)], 0.004); }
  for (const x of both) for (let i = 0; i < 6; i++) { const h = F + 0.28 + i * 0.25, q = (h - F) / (T - F), e = s + x * mix(0.72, 0.55, q); b.rod("ash", [e, l - 0.47, z(h)], [e, l + 0.47, z(h)], 0.014, 0.014, 6, 0); } for (const y of both) { const e = l + y * 0.46; stick(b, "ash", [s - 0.68, e, z(F + 0.12)], [s + 0.58, e, z(T - 0.1)], 0.05, 0.02, Y); stick(b, "ash", [s + 0.68, e, z(F + 0.12)], [s - 0.58, e, z(T - 0.1)], 0.05, 0.02, Y); }
  b.block("ash", about(s, 0.6), about(l, 0.5), [z(T), z(T + 0.06)], 0.006); for (let i = 0; i < 6; i++) { b.shade = 0.8 + 0.2 * chance(i, 9); b.block("board", [s - 0.72 + i * 0.24, s - 0.485 + i * 0.24], about(l, 0.56), [z(T + 0.5), z(T + 0.53)], 0.004); } for (const y of both) b.rod("rope", [s - 0.7, l + y * 0.54, z(T + 0.72)], [s + 0.7, l + y * 0.54, z(T + 0.72)], 0.008, 0.008, 5, 0); for (const x of both) for (const y of both) b.rod("iron", [s + x * 0.69, l + y * 0.54, z(T + 0.53)], [s + x * 0.69, l + y * 0.54, z(T + 0.74)], 0.008, 0.008, 6);
  // The pole lies down on the floor, on the wagon wire, rope, a block and the box of tools.
  b.shade = 0.8; b.turned("ash", [s - 1.2, l, z(0.5)], [s - 3.05, l, z(0.06)], [[0, 0.045], [0.6, 0.038], [1, 0.03]], 9, 1); spool(b, [s + 1.18, l - 0.22, z(F + 0.24)], [s + 1.18, l + 0.22, z(F + 0.24)], 0.22, "copper", { cheek: "fir", n: 16, turns: 6 }); crate(b, about(s - 1.2, 0.2), about(l + 0.1, 0.35), [z(F + 0.015), z(F + 0.27)], { seed: 5, rows: 1 }); wad(b, "rope", [s - 0.2, l - 0.1, z(F + 0.015)], 0.17, 7, 0.8);
  return b;
}
// The scraper for snow, a plough of planks that is hung before a car. It lies here all summer,
// and most winters. That the house had one is a guess.
function plough() {
  const b = make(4), [s, l] = PLOUGH;
  for (const k of both) { b.shade = 0.75; b.along = unit([1.6, k * 0.95, 0]); const p = (x, h, o = 0) => [s - 0.95 + 1.75 * x, l + k * (0.05 + 1.0 * x) + k * o, z(0.12 + h)]; b.surface("board", [0, 0.2, 0.42, 0.62].map((h, j) => [0, 0.33, 0.66, 1].map((x) => p(x, h, [0.06, 0, 0.01, 0.09][j])))); b.surface("board", [0.62, 0.42, 0.2, 0].map((h, j) => [0, 0.33, 0.66, 1].map((x) => p(x, h, [0.05, -0.03, -0.04, 0.02][j])))); b.along = null; b.shade = 0.9; stick(b, "worn", p(0, 0.02, 0.066), p(1, 0.02, 0.066), 0.12, 0.012, [0.5, -k * 0.87, 0]); for (const x of [0.12, 0.4, 0.68, 0.95]) b.studs("rust", [p(x, 0.3, 0.012)], [-0.5, k * 0.87, 0], 0.016, 0.5); stick(b, "oak", p(0.9, 0.3, -0.05), [s + 1.35, l + k * 0.42, z(0.42)], 0.1, 0.07, Z); }
  b.shade = 0.8; b.block("oak", about(s + 0.15, 0.05), about(l, 0.62), [z(0.36), z(0.46)], 0.008); b.block("oak", [s - 0.7, s + 1.4], about(l, 0.06), [z(0.34), z(0.45)], 0.008); for (const x of [-0.5, 0.75]) b.block("board", about(s + x, 0.06), about(l, 0.55 + 0.4 * (x > 0)), [z(0), z(0.12)], 0.008); b.ring("rust", [s + 1.43, l, z(0.4)], Y, 0.05, 0.012, 12, 6);
  // In the corner behind: a barrel of grease, cross arms, ties of wire, brake shoes in a box.
  crate(b, [35.3, 36.3], [-8.7, -8.1], [z(0), z(0.55)], { lid: false, seed: 21 }); for (let i = 0; i < 8; i++) { b.shade = 0.7 + 0.4 * chance(i, 3); b.block("cast", about(35.42 + 0.1 * i, 0.035), [-8.6, -8.2], [z(0.3), z(0.5 + 0.06 * chance(i, 2))], 0.01); } b.shade = 0.75; b.turned("oak", [37.0, -8.3, z(0)], [37.0, -8.3, z(0.82)], [[0, 0.25], [0.1, 0.27], [0.5, 0.3], [0.9, 0.27], [1, 0.25]], 18, 2); for (const h of [0.08, 0.27, 0.55, 0.74]) b.turned("iron", [37.0, -8.3, z(h - 0.018)], [37.0, -8.3, z(h + 0.018)], [[0, 0.268 + 0.03 * (h > 0.2 && h < 0.6)], [1, 0.27 + 0.03 * (h > 0.2 && h < 0.6)]], 18); for (let i = 0; i < 9; i++) { b.shade = 0.7 + 0.3 * chance(i, 6); b.block("fir", [33.2 + 0.08 * chance(i), 34.95], about(-8.62 + 0.11 * (i % 4), 0.05), [z(0.1 * (i >> 2)), z(0.1 * (i >> 2) + 0.095)], 0.005); }
  return b;
}
const L = inner.l[1], A = inner.l[0];
export const barnSolids = [
  [1.95, 2.62, W[0] - 0.02, W[1] + 0.02], [tracks.s[0][1] - 0.35, tracks.s[0][1] + 0.45, tracks.l[0] - HALF - 0.35, tracks.l[0] + HALF + 0.35],
  [3.5, 5.8, L - 0.52, L], [7.3, 10.05, L - 0.72, L], [15.75, 18.15, L - 0.32, L], [21.0, 22.65, L - 0.5, L], [23.2, 27.75, L - 0.42, L], [30.75, 33.25, L - 0.62, L],
  [16.4, 16.95, -8.5, -5.7], [STOVE[0] - 0.4, STOVE[0] + 0.4, STOVE[1] - 0.92, STOVE[1] + 0.4], [17.8, 18.95, -6.25, -5.58], [RACK[0], RACK[1], A, A + 0.4],
  [SIDING[0], SIDING[1] + 0.1, -8.1, -6.1], [TOWER[0] - 1.62, TOWER[0] + 1.6, TOWER[1] - 0.85, TOWER[1] + 0.85], [TOWER[0] - 3.05, TOWER[0] - 1.62, TOWER[1] - 0.05, TOWER[1] + 0.05], [PLOUGH[0] - 1.0, PLOUGH[0] + 1.5, PLOUGH[1] - 1.15, PLOUGH[1] + 1.15], [33.15, 37.3, A, -8.0],
];
export function buildBarn(f, kit) {
  f.put(rails(), "rails"); f.put(wires(), "trolley wires");
  const show = starter(f, kit);
  f.later("north wall of the cars", northWall); f.later("bench of the motormen", waiting); f.later("spare wheels", siding); f.later("tower wagon", tower); f.later("snow scraper", plough);
  f.jobs.push(() => papers(kit, "signs for the cars", 512, 768, signs().map(({ text, at: [x, y, h], size, i }) => ({ cell: [0, i * 128, 512, 128], at: upS(x, y + 0.002, h), right: [-1, 0, 0], up: unit([0, -LEAN, 1]), size, draw(c, w, t) { c.fillStyle = ["#7d1f19", "#1e3a2a", "#1f2f45"][i % 3]; c.fillRect(0, 0, w, t); c.strokeStyle = "#c9a24b"; c.lineWidth = 4; c.strokeRect(8, 8, w - 16, t - 16); print(c, text, w / 2, t * 0.53, 62, { ink: "#dcc58a", most: w - 60 }); } }))));
  return show;
}
