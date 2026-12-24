import * as T from "three";
import { board, dynamo, dynamos, panels } from "./powerPlan.js";
import { buildBoard } from "./powerBoard.js";
import { buildWires, riser } from "./powerWires.js";
import { powerMaterial } from "./powerPaint.js";
import { buildSpares } from "./powerSpares.js";
import { sparkMaterial, sparks } from "./powerSparks.js";
import { about, bench, both, fitter, nuts, order, pedestal, pulley, rounded, roundOf, skirt, three } from "./../mill/millParts.js";
import { drawing } from "../machinery/workshop.js";
// The six dynamos. The map of 1893 says no more than "T.H", for Thomson-Houston, and that
// there are six. Their pattern here is an estimate from the railway generators of that
// firm of about 1890: a closed frame of cast iron with two short field spools that lie
// level, a drum armature between their poles, carbon brushes on a rocker, 500 volts,
// compound wound. Each stands on rails, so that screws can draw the belt tight, and these
// on a frame of timber, that keeps the iron from the ground.
//
// One pattern is drawn twice, right and left handed, from the middle of the machine: x is
// s, y runs along the shaft from the pulley to the commutator, z is up. Every dynamo of
// one hand shares the shapes.
const { PI, cos, sin, min, max, abs, floor, hypot, atan2 } = Math;
const AX = dynamo.z, TAU = 2 * PI;
export const hand = (d) => Math.sign(d.commutator - d.body);
const PULLEY = -0.98, COM = [0.54, 0.7], COMR = 0.125, BEARINGS = [-0.72, 0.8], JOURNAL = 0.045;
const BRUSH = [2.42, 2.42 + PI], SWING = 0.42; // where the brushes stand round the commutator, and how far the rocker goes
const HEAD = { x: -0.34, z: [1.215, 1.445], half: 0.225 }; // the slate on the frame with the terminals
const POSTS = [0.15, 0, -0.15]; // the main terminals on it: to the bus, equalizer, to the earth
const PLATE = { x: -0.648, z: 0.93, wide: 0.25, high: 0.155 };
const FLEX = [-0.27, 0.6]; // x and y of the block where the bendable leads to the brushes begin

// --- What stands. ---
function frame(dir) {
  const b = bench([0, 0, 0], 5), P = (x, y, z) => [x, dir * y, z], Y = (a, c) => order(dir * a, dir * c);
  // One course of brick, laid flat round a bed of mortar.
  b.box("mortar", [-0.612, 0.612], Y(-0.79, 0.85), [0, 0.066]);
  const brick = (x, y, i) => { b.shade = 0.72 + 0.5 * abs(sin(i * 37.7 + 1)); b.box("brick", x, Y(...y), [0, 0.072 + 0.003 * sin(i * 5)]); };
  for (let i = 0; i < 6; i++) for (const [j, y] of [[0, [-0.8, -0.705]], [6, [0.765, 0.86]]]) brick([-0.62 + i * 0.2075, -0.62 + i * 0.2075 + 0.2], y, i + j);
  for (let i = 0; i < 7; i++) for (const x of both) brick(order(x * 0.62, x * 0.525), [-0.697 + i * 0.2085, -0.697 + i * 0.2085 + 0.2], i + 20 * x);
  // The timber under the rails, tarred and dry, halved into each other.
  for (const x of both) { b.shade = 0.8 + 0.1 * x; b.block("oak", about(x * 0.44, 0.09), Y(-0.79, 0.85), [0.072, 0.17], 0.01); }
  b.shade = 0.74;
  for (const y of [-0.5, 0.5]) b.block("oak", [-0.62, 0.62], Y(y - 0.075, y + 0.075), [0.09, 0.172], 0.01);
  b.shade = 1;
  // Two rails, planed on top, in which the bolts of the bed can slide.
  for (const y of [-0.5, 0.5]) {
    b.cut("cast", "s", [-0.625, 0.625], [[-0.07, 0.172], [0.07, 0.172], [0.07, 0.19], [0.045, 0.196], [0.045, 0.232], [0.012, 0.232], [0.012, 0.215], [-0.012, 0.215], [-0.012, 0.232], [-0.045, 0.232], [-0.045, 0.196], [-0.07, 0.19]].map(([q, z]) => [dir * y + q, z]), { bevel: 0.003 });
    // The screw that draws the machine back and the belt tight.
    b.block("cast", [-0.628, -0.592], Y(y - 0.045, y + 0.045), [0.232, 0.295], 0.006);
    b.rod("steel", P(-0.647, y, 0.266), P(-0.44, y, 0.266), 0.011, 0.011, 10).block("worn", [-0.653, -0.632], Y(y - 0.014, y + 0.014), [0.252, 0.28], 0.003);
    nuts(b, [P(-0.592, y, 0.266)], [1, 0, 0], 0.018, { washer: false, end: 0 });
    nuts(b, [-0.36, 0.42].map((x) => P(x, y + 0.105 * (y < 0 ? -1 : 1), 0.302)), [0, 0, 1], 0.017, { end: 0.9 });
  }
  // The bed.
  const bed = rounded([[-0.47, -0.785], [0.47, -0.785], [0.47, 0.862], [-0.47, 0.862]].map(([x, y]) => [x, dir * y]), 0.06, 4);
  skirt(b, "cast", "z", 0.232, 1, bed, [[0, 0], [0, 0.05], [-0.008, 0.062], [-0.03, 0.068]]);

  // The magnet: a closed frame, in two halves that part at the shaft.
  const ring = (x, z0, z1, r) => rounded([[-x, z0], [x, z0], [x, z1], [-x, z1]], r, 6).map(([p, q]) => [p, q]);
  b.cut("cast", "l", Y(-0.175, 0.175), ring(0.635, 0.3, 1.2, 0.13), { holes: [ring(0.505, 0.393, 1.075, 0.07)], bevel: 0.014 });
  for (const y of both) {
    b.stripe("gold", "l", y * 0.1756, y, rounded([[-0.612, 0.33], [0.612, 0.33], [0.612, 1.177], [-0.612, 1.177]], 0.108, 6).map(([p, q]) => [p, q]), 0.0045);
    b.stripe("gold", "l", y * 0.1756, y, rounded([[-0.528, 0.372], [0.528, 0.372], [0.528, 1.098], [-0.528, 1.098]], 0.09, 6).map(([p, q]) => [p, q]), 0.0028);
    for (const x of both) {
      // Lugs, with a bolt through both halves, and the joint between them.
      b.block("cast", about(x * 0.57, 0.045), order(y * 0.17, y * 0.226), [AX - 0.062, AX - 0.001], 0.008).block("cast", about(x * 0.57, 0.045), order(y * 0.17, y * 0.226), [AX + 0.001, AX + 0.062], 0.008);
      nuts(b, [[x * 0.57, y * 0.201, AX + 0.062]], [0, 0, 1], 0.017, { end: 1 });
      nuts(b, [[x * 0.57, y * 0.201, AX - 0.062]], [0, 0, -1], 0.017, { end: 0.4 });
      // Feet to the bed.
      b.block("cast", about(x * 0.545, 0.075), order(y * 0.17, y * 0.25), [0.299, 0.33], 0.008);
      nuts(b, [[x * 0.43, y * 0.215, 0.3]], [0, 0, 1], 0.018, { end: 0.8, washer: false });
    }
  }
  for (const x of both) b.box("soot", about(x * 0.571, 0.0655), [-0.1762, 0.1762], about(AX, 0.0012));
  // The poles, hollowed to the armature.
  const arc = Array.from({ length: 13 }, (_, i) => { const w = -1.02 + (i * 2.04) / 12; return [0.2125 * cos(w), AX + 0.2125 * sin(w)]; });
  for (const x of both) {
    b.cut("cast", "l", Y(-0.25, 0.25), [...arc, [0.135, AX + 0.232], [0.2, AX + 0.262], [0.252, AX + 0.262], [0.252, AX - 0.262], [0.2, AX - 0.262], [0.135, AX - 0.232]].map(([p, q]) => [x * p, q]), { bevel: 0.006 });
    spool(b, x, dir);
  }
  // Two pedestals with oil boxes. The foot of the outer one stands on the bed as well.
  for (const y of BEARINGS) pedestal(b, "cast", P(0, y, AX), JOURNAL, 0.115, 0.3, false, true);
  // The slate with the terminals, on two brackets.
  for (const y of both) {
    b.cut("cast", "l", about(y * 0.15, 0.014), [[HEAD.x + 0.012, 1.196], [HEAD.x + 0.13, 1.196], [HEAD.x + 0.13, 1.21], [HEAD.x + 0.036, 1.3], [HEAD.x + 0.036, 1.4], [HEAD.x + 0.012, 1.4]], { bevel: 0.003 });
    nuts(b, [[HEAD.x + 0.1, y * 0.15, 1.206]], [0, 0, 1], 0.011);
  }
  b.block("slate", [HEAD.x - 0.013, HEAD.x + 0.012], [-HEAD.half, HEAD.half], HEAD.z, 0.004);
  return b;
}
// A field spool: a former with flanges, the many turns of the shunt coil under their cord
// and shellac, and beside the yoke a few turns of heavy cable, that carry the whole current.
function spool(b, x, dir) {
  const at = (q) => [x * q, 0, AX], n = 24;
  b.turned("cast", at(0.25), at(0.508), [[0, 0.22], [1, 0.22]], 20);
  for (const [q, w] of [[0.253, 0.014], [0.417, 0.008], [0.492, 0.013]]) b.turned("rubber", at(q), at(q + w), [[0, 0.27], [0, 0.31], [0.5, 0.314], [1, 0.31], [1, 0.2]], n);
  const rows = 6, line = [[0, 0.286]];
  for (let i = 0; i < rows; i++) line.push([(i + 0.4) / rows, 0.2925], [(i + 1) / rows, 0.2868]);
  b.shade = 0.85;
  b.turned("winding", at(0.267), at(0.417), line, n);
  b.shade = 0.55;
  for (let i = 0; i < 3; i++) b.ring("winding", at(0.4375 + i * 0.0225), [1, 0, 0], 0.283, 0.0112, n, 3);
  b.turned("winding", at(0.425), at(0.492), [[0, 0.276], [1, 0.276]], n);
  b.shade = 1;
}

// What is added when somebody comes near: oil holes, terminals, leads.
function trim(dir) {
  const b = bench([0, 0, 0], 5), P = (x, y, z) => [x, dir * y, z], Y = (a, c) => order(dir * a, dir * c);
  // An eye to lift the upper half, and the rivets of the plate with the number.
  b.turned("cast", [0.06, 0, 1.196], [0.06, 0, 1.225], [[0, 0.034], [0.7, 0.028], [1, 0.016]], 16, 3).ring("worn", [0.06, 0, 1.262], [0, 1, 0], 0.034, 0.0095, 22, 8);
  b.block("brass", [PLATE.x + 0.013, PLATE.x + 0.004], about(0, PLATE.wide / 2 + 0.008), about(PLATE.z, PLATE.high / 2 + 0.008), 0.003);
  b.studs("brass", both.flatMap((y) => both.map((z) => [PLATE.x + 0.0035, y * (PLATE.wide / 2 - 0.006), PLATE.z + z * (PLATE.high / 2 - 0.006)])), [-1, 0, 0], 0.0045, 0.5);
  // Bolts that hold the cores to the yoke.
  for (const x of both) nuts(b, [[x * 0.635, 0.1, AX + 0.02], [x * 0.635, -0.1, AX + 0.02], [x * 0.635, 0.1, AX - 0.17], [x * 0.635, -0.1, AX - 0.17]], [x, 0, 0], 0.0165, { end: 0, washer: false, high: 0.75 });
  // The terminals: a copper block with a wing nut, and porcelain behind the slate.
  const zt = 1.385, back = HEAD.x + 0.012, front = HEAD.x - 0.013;
  POSTS.forEach((y, i) => {
    b.turned("copper", P(front, y, zt), P(front - 0.045, y, zt), [[0, 0.025], [0.12, 0.025], [0.14, 0.011], [0.3, 0.011], [0.32, 0.02], [0.62, 0.02], [0.64, 0.009], [1, 0.008]], 12, 3);
    for (const k of both) b.block("brass", [front - 0.034, front - 0.026], Y(y + k * 0.012, y + k * 0.034), about(zt + k * 0.004, 0.009), 0.003);
    b.turned("porcelain", P(back, y, zt), P(back + 0.022, y, zt), [[0, 0.024], [0.7, 0.024], [1, 0.015]], 14, 3);
    // The cable to the post behind the machine, with an eye soldered on.
    const [px, py] = [riser.x - 0.045, riser.y[i]];
    b.pipe("rubber", [P(back + 0.02, y, zt), P(back + 0.12, y, zt + 0.012), P(0.2, (y * 2 + py) / 3, 1.36 - i * 0.012), P(px - 0.16, py, 1.33), P(px, py, 1.46), P(px, py, riser.z)], i === 1 ? 0.0095 : 0.012, { bend: 0.1, n: 5 });
  });
  // Smaller ones for the field, with cotton covered wire to the spools.
  for (const k of both) {
    b.turned("brass", P(front, k * 0.19, 1.27), P(front - 0.03, k * 0.19, 1.27), [[0, 0.012], [0.2, 0.012], [0.25, 0.006], [0.45, 0.006], [0.5, 0.0105], [0.9, 0.0105], [1, 0.004]], 12, 3);
    b.pipe("winding", [P(back, k * 0.19, 1.27), P(back + 0.03, k * 0.2, 1.262), P(-0.33, k * 0.215, 1.19), P(-0.33, k * 0.215, 1.03), P(-0.33, k * 0.19, 0.985)], 0.0042, { bend: 0.03, n: 4 });
  }
  // From spool to spool, over the armature, in both kinds of wire.
  b.pipe("winding", [P(-0.262, -0.2, 0.95), P(-0.2, -0.268, 0.995), P(0.2, -0.268, 0.995), P(0.262, -0.2, 0.95)], 0.0042, { bend: 0.05, n: 4 });
  b.pipe("rubber", [P(-0.455, 0.2, 0.52), P(-0.455, 0.268, 0.43), P(-0.4, 0.3, 0.385), P(0.4, 0.3, 0.385), P(0.455, 0.268, 0.43), P(0.455, 0.2, 0.52)], 0.0105, { bend: 0.05, n: 5 });
  // The leads down to the brushes, clamped along the frame, to a block on the bed.
  const [fx, fy] = FLEX;
  POSTS.forEach((y, i) => {
    if (i === 1) return;
    const k = i ? 1 : 0, x = HEAD.x + 0.045 + k * 0.03, side = 0.196 + k * 0.024;
    b.pipe("rubber", [P(back + 0.018, y, zt - 0.006), P(x, y + 0.02, zt - 0.05), P(x, side, 1.24), P(x, side, 1.12), P(-0.38 - k * 0.03, 0.34 + k * 0.03, 1.05), P(-0.38 - k * 0.03, 0.42, 0.9), P(-0.36, 0.5 + k * 0.03, 0.4), P(fx - 0.05, fy, 0.365 + k * 0.045)], 0.0095, { bend: 0.06, n: 5 });
  });
  for (const x of [-0.31, -0.28]) b.block("porcelain", about(x, 0.012), Y(0.176, 0.23), about(1.15, 0.014), 0.004);
  b.block("slate", about(fx, 0.055), Y(fy - 0.035, fy + 0.035), [0.3, 0.43], 0.005);
  for (const z of [0.365, 0.41]) b.turned("copper", P(fx - 0.062, fy, z), P(fx + 0.066, fy, z), [[0, 0.007], [0.05, 0.012], [0.12, 0.012], [0.14, 0.006], [0.86, 0.006], [0.88, 0.013], [1, 0.009]], 12, 1);
  // Glass gauges for the oil in both bearings, and pans under them.
  for (const y of BEARINGS) {
    b.pipe("brass", [P(-0.075, y, 0.56), P(-0.15, y, 0.56), P(-0.15, y, 0.585)], 0.006, { bend: 0.01, n: 8 });
    b.turned("brass", P(-0.15, y, 0.578), P(-0.15, y, 0.594), [[0, 0.007], [0.2, 0.012], [1, 0.012]], 12, 1).turned("water", P(-0.15, y, 0.594), P(-0.15, y, 0.622), [[0, 0.0075], [1, 0.0075]], 10).turned("tin", P(-0.15, y, 0.622), P(-0.15, y, 0.648), [[0, 0.0085], [1, 0.0085]], 10, 3).turned("brass", P(-0.15, y, 0.646), P(-0.15, y, 0.66), [[0, 0.011], [1, 0.008]], 12, 1);
  }
  return b;
}

// --- What turns: the shaft, the pulley, and the drum with its winding. ---
const RIDGES = 28;
function armature(dir, burst) {
  const b = bench([0, 0, AX], 5), Y = (y) => [0, dir * y, AX], put = (y, r, w) => [r * cos(w), dir * y, AX + r * sin(w)];
  b.turned("steel", Y(-1.175), Y(0.885), [[0, 0.03], [0.004, 0.036], [0.42, 0.036], [0.42, 0.05], [0.94, 0.05], [0.94, JOURNAL], [0.997, JOURNAL], [1, 0.036]], 20, 1);
  pulley(b, "cast", Y(PULLEY), [0, 1, 0], dynamo.r, dynamo.wide, { n: 5, hub: 0.066, shaft: 0.036, round: 34 });
  b.turned("cast", Y(-0.625), Y(-0.6), [[0, 0.05], [0, 0.072], [1, 0.072], [1, 0.05]], 18);
  // The drum. Its conductors lie side by side along the iron, wound over with cord.
  const ridge = (w) => 0.0035 * abs(sin((w * RIDGES) / 2)), wound = burst ? "char" : "winding";
  const skin = (rows, paint) => b.surface(paint, rows.map(([y, r, twist = 0]) => Array.from({ length: RIDGES * 2 + 1 }, (_, i) => { const w = ((i % (RIDGES * 2)) * TAU) / (RIDGES * 2); return put(y, r + ridge(w) * (r / 0.195), w + twist); })));
  b.shade = burst ? 1 : 0.9;
  skin([[-0.27, 0.1935], [0.27, 0.1935]], wound);
  // At the ends the wires cross over to the other side, in a rounded heap.
  skin([[-0.27, 0.1935], [-0.31, 0.196, -0.09], [-0.36, 0.184, -0.25], [-0.395, 0.155, -0.48], [-0.41, 0.115, -0.75], [-0.405, 0.05, -1.1]], wound);
  skin([[0.27, 0.1935], [0.31, 0.197, 0.09], [0.36, 0.188, 0.24], [0.4, 0.168, 0.42], [0.43, 0.14, 0.62], [0.455, 0.118, 0.8]], wound);
  b.shade = 1;
  // Leads up to the bars of the commutator, laced with cord.
  skin([[0.455, 0.118, 0.8], [0.48, 0.112, 0.86], [0.505, 0.118, 0.9], [0.528, 0.132, 0.92]], burst ? "char" : "copper");
  b.shade = 0.8;
  for (const [y, r] of [[0.462, 0.1185], [0.474, 0.1165]]) b.ring("rope", Y(y), [0, 1, 0], r, 0.0045, 26, 4);
  // Bands of tinned wire against the pull of the turning.
  b.shade = 1;
  for (const y of burst ? [-0.2, 0.02] : [-0.2, -0.067, 0.067, 0.2]) b.turned("tin", Y(y - 0.0125), Y(y + 0.0125), [[0, 0.194], [0.04, 0.2], [0.96, 0.2], [1, 0.194]], 30);
  if (burst) {
    // The end has burst open: loops of wire stand off, with their cotton burnt away.
    const chance = (i) => { const v = sin(i * 127.1) * 43758.5; return v - floor(v); };
    for (let i = 0; i < 46; i++) {
      const w = TAU * chance(i), y = i % 3 ? 0.29 + 0.14 * chance(i + 50) : -0.29 - 0.1 * chance(i + 50), way = y > 0 ? 1 : -1, r = 0.16 + 0.03 * chance(i + 90), out = 0.03 + 0.065 * chance(i + 130), t = 0.15 + 0.4 * chance(i + 170);
      b.shade = 0.6 + 0.8 * chance(i + 7);
      const line = [put(y, r, w), put(y + way * 0.02, r + out * 0.8, w + t * 0.3), put(y + way * 0.05 * chance(i + 3), r + out, w + t * 0.7)];
      if (i % 4) line.push(put(y, r, w + t));
      b.pipe(i % 5 ? "char" : "copper", line, 0.0032, { bend: 0.03, n: 5 });
    }
    b.shade = 1;
  }
  return b;
}
// The commutator: bars of copper with mica between them. When it runs fast the eye no
// longer sees the bars, only their mean.
function commutator(dir, fast) {
  const b = bench([0, 0, AX], 6), Y = (y) => [0, dir * y, AX], n = 48;
  if (fast) b.turned("copper", Y(COM[0] - 0.012), Y(COM[1]), [[0, 0.128], [0, 0.138], [0.068, 0.138], [0.07, COMR], [1, COMR], [1, 0.1]], 48);
  else {
    const teeth = (r, deep) => Array.from({ length: n }, (_, i) => [[0.06, r - deep], [0.14, r], [0.92, r], [1, r - deep]].map(([k, q]) => { const w = ((i + k) * TAU) / n; return [q * cos(w), AX + q * sin(w)]; })).flat();
    b.cut("copper", "l", order(dir * COM[0], dir * COM[1]), teeth(COMR, 0.0024));
    b.cut("copper", "l", order(dir * (COM[0] - 0.012), dir * COM[0]), teeth(0.138, 0.003));
  }
  b.turned("rubber", Y(COM[1] - 0.002), Y(COM[1] + 0.01), [[0, 0.118], [0.6, 0.116], [1, 0.104], [1, 0.05]], 36);
  b.turned("worn", Y(COM[1] + 0.008), Y(COM[1] + 0.022), [[0, 0.092], [0.8, 0.09], [1, 0.082], [1, JOURNAL]], 30);
  return b;
}

// --- The rocker with the brushes. ---
const studR = 0.178;
// Thin springs and tails: straight from bend to bend.
const bent = (b, paint, points, r) => { for (let i = 1; i < points.length; i++) b.rod(paint, points[i - 1], points[i], r, r, 5, 0); };
function rocker(dir) {
  const b = bench([0, 0, AX], 6), Y = (y) => [0, dir * y, AX], put = (r, w, y, t = 0) => [r * cos(w) - t * sin(w), dir * y, AX + r * sin(w) + t * cos(w)];
  // A ring in two halves that clamps on the shoulder of the bearing.
  const y0 = 0.727, y1 = 0.752;
  b.turned("cast", Y(y0), Y(y1), [[0, 0.075], [0, 0.103], [0.15, 0.106], [0.85, 0.106], [1, 0.103], [1, 0.075]], 36);
  const slab = (paint, w, r0, r1, t0, t1, ya, yb, bevel = 0.003) => b.cut(paint, "l", order(dir * ya, dir * yb), [[r0, -t0], [r1, -t1], [r1, t1], [r0, t0]].map(([r, t]) => { const p = put(r, w, 0, t); return [p[0], p[2]]; }), { bevel });
  for (const w of BRUSH) {
    slab("cast", w, 0.098, studR + 0.022, 0.026, 0.019, y0, y1, 0.005);
    // The stud, kept from the iron by a bush of hard rubber.
    b.turned("rubber", put(studR, w, y0 - 0.012), put(studR, w, y1 + 0.012), [[0, 0.016], [1, 0.016]], 14, 1);
    b.rod("brass", put(studR, w, COM[0] + 0.004), put(studR, w, y1 + 0.03), 0.0085, 0.0085, 12);
    nuts(b, [put(studR, w, y1 + 0.012)], [0, dir, 0], 0.013, { paint: "brass", washer: false, end: 0 });
    for (let i = 0; i < 3; i++) {
      // Three holders side by side: a clamp, a box, the carbon, a spring that presses it down.
      const y = COM[0] + 0.03 + i * 0.05, a = y - 0.018, c = y + 0.018;
      const box = (paint, r0, r1, t0, t1, ya = a, yb = c, bevel = 0) => b.cut(paint, "l", order(dir * ya, dir * yb), [[r0, t0], [r1, t0], [r1, t1], [r0, t1]].map(([r, t]) => { const p = put(r, w, 0, t); return [p[0], p[2]]; }), { bevel });
      b.turned("brass", put(studR, w, a + 0.004), put(studR, w, c - 0.004), [[0, 0.0145], [1, 0.0145]], 14, 1);
      box("brass", 0.136, 0.172, 0.012, 0.0165); box("brass", 0.136, 0.172, 0.0355, 0.04);
      box("brass", 0.136, 0.172, 0.0165, 0.0355, a, a + 0.003); box("brass", 0.136, 0.172, 0.0165, 0.0355, c - 0.003, c);
      box("coal", COMR + 0.0005, 0.186, 0.017, 0.035, a + 0.004, c - 0.004);
      bent(b, "steel", [put(studR, w, y, 0.012), put(studR + 0.022, w, y, 0.006), put(studR + 0.028, w, y, 0.016), put(studR + 0.022, w, y, 0.025), put(0.187, w, y, 0.028)], 0.0026);
      bent(b, "copper", [put(0.183, w, y + 0.008, 0.033), put(0.19, w, y + 0.01, 0.044), put(0.178, w, y + 0.012, 0.051), put(0.16, w, y + 0.012, 0.049), put(0.15, w, y + 0.01, 0.04)], 0.002);
    }
  }
  // The handle, on the side of the tender, and the screw that holds the ring fast.
  const h = 2.05;
  slab("cast", h, 0.098, 0.16, 0.02, 0.012, y0 + 0.003, y1 - 0.003, 0.004);
  b.rod("steel", put(0.15, h, 0.7395), put(0.24, h, 0.7395), 0.0085, 0.0075, 12);
  b.turned("rubber", put(0.225, h, 0.7395), put(0.355, h, 0.7395), [[0, 0.011], [0.06, 0.015], [0.4, 0.018], [0.8, 0.0165], [0.94, 0.0185], [1, 0.012]], 16, 1);
  b.rod("worn", put(0.103, 1.2, 0.7395), put(0.135, 1.2, 0.7395), 0.007, 0.007, 8).turned("brass", put(0.135, 1.2, 0.7395), put(0.147, 1.2, 0.7395), [[0, 0.016], [1, 0.016]], 12, 1);
  return b;
}
// A bendable lead, one long: laid from the block to a brush stud in show().
function lead() {
  const b = bench([0, 0, 0], 5), n = 12;
  b.pipe("rubber", Array.from({ length: n + 1 }, (_, i) => [i / n, 0, -0.34 * (1 - (2 * i / n - 1) ** 2) * 0.55]), 0.0075, { bend: 0, n: 7 });
  return b;
}
// The cups of both bearings, one piece for the hand.
function cups(dir) {
  const b = bench([0, 0, 0], 6), top = AX + JOURNAL * 2.47;
  for (const y of BEARINGS) for (const k of both) {
    const l = dir * y + k * 0.018, s = k * 0.012 - 0.002;
    if (k < 0) b.turned("brass", [s, l, top], [s, l, top + 0.082], [[0, 0.009], [0.2, 0.009], [0.27, 0.019], [0.34, 0.023], [0.36, 0.0255], [0.78, 0.0255], [0.8, 0.028], [0.87, 0.028], [0.93, 0.014], [1, 0.008]], 18, 3);
    else b.turned("brass", [s, l + 0.018, top], [s, l + 0.018, top + 0.022], [[0, 0.008], [0.6, 0.008], [0.65, 0.011], [1, 0.009]], 10, 3);
  }
  return b;
}
// The cap over the bearing by the pulley, where one lays the hand.
function capOf(dir) {
  const y = dir * BEARINGS[0], b = bench([0, 0, 0], 5), r = JOURNAL;
  const top = Array.from({ length: 11 }, (_, i) => { const a = (i * PI) / 10; return [r * 1.42 * cos(a), AX + r * 0.98 + r * 1.03 * sin(a)]; });
  return b.cut("cast", "l", about(y, 0.0452), top, { bevel: 0.004 });
}
// The key that sends current from outside through the field: a small knife with a knob.
function flashKey(dir) {
  const b = bench([HEAD.x, 0, 1.262], 6), x = HEAD.x - 0.013, z = 1.262;
  b.block("brass", [x - 0.022, x], about(-0.045, 0.011), about(z, 0.013), 0.003).block("brass", [x - 0.022, x], about(0.045, 0.011), about(z, 0.013), 0.003);
  b.block("copper", [x - 0.019, x - 0.013], [-0.05, 0.075], about(z, 0.0065), 0.0015);
  return b.turned("rubber", [x - 0.016, 0.07, z], [x - 0.016, 0.125, z], [[0, 0.007], [0.2, 0.011], [0.8, 0.0125], [1, 0.007]], 12, 1);
}
// What hangs out of a burnt machine.
function wreckage(dir) {
  const b = bench([0, 0, 0], 5), P = (x, y, z) => [x, dir * y, z], chance = (i) => { const v = sin(i * 91.3) * 24634.6; return v - floor(v); };
  for (let i = 0; i < 15; i++) {
    const x = -0.2 + 0.4 * chance(i), y = i % 4 ? 0.33 + 0.12 * chance(i + 9) : -0.33 - 0.1 * chance(i + 9), low = 0.315 + 0.02 * chance(i + 3), out = (x < 0 ? -1 : 1) * (0.05 + 0.16 * chance(i + 20));
    b.shade = 0.7 + 0.9 * chance(i + 31);
    b.pipe(i % 3 ? "char" : "copper", [P(x * 0.8, y, 0.62), P(x + out * 0.5, y + 0.02, 0.56 - 0.1 * chance(i + 40)), P(x + out, y + 0.03 * chance(i), 0.42), P(x + out * 1.1, y + 0.05, low), P(x + out * 1.1 + 0.07 * (chance(i + 60) - 0.4), y + 0.09 * chance(i + 70), low)], 0.003, { bend: 0.05, n: 5 });
  }
  // Cotton and shellac, burnt to flakes, and drops of copper on the bed.
  for (let i = 0; i < 40; i++) { b.shade = 0.6 + chance(i + 5); b.lump(i % 6 ? "char" : "copper", P(-0.4 + 0.8 * chance(i + 11), 0.28 + 0.36 * chance(i + 13) * (i % 3 ? 1 : -1.6), 0.306), 0.006 + 0.012 * chance(i + 17), () => chance((i += 0.013) * 7)); }
  // Smoke has blackened the poles and the frame over them.
  b.shade = 1;
  for (const y of both) b.cut("char", "l", about(y * 0.1764, 0.0004), Array.from({ length: 20 }, (_, i) => { const w = (i * TAU) / 20; return [0.33 * cos(w) * (0.85 + 0.2 * chance(i + 80)), 1.135 + 0.055 * sin(w)]; }));
  return b;
}

// The brass plate of each machine.
const serif = "Georgia, 'Times New Roman', serif";
function numberPlate(n) {
  return drawing(400, 248, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#c39a4c"); g.addColorStop(0.5, "#dcb566"); g.addColorStop(1, "#b48a40");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = "#2a1d0c";
    c.lineWidth = 5;
    c.strokeRect(13, 13, w - 26, h - 26);
    c.lineWidth = 1.5;
    c.strokeRect(21, 21, w - 42, h - 42);
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const [text, y, size] of [[`No. ${n}`, 74, 66], [`${dynamo.kW} KILOWATTS`, 142, 39], [`${dynamo.volts} VOLTS`, 194, 39]]) { c.font = `bold ${size}px ${serif}`; c.fillText(text, w / 2, y, w - 70); }
  });
}

// A material of its own for one thing, in which some paints can be changed.
export function ownPaint(kit, paints) {
  const material = powerMaterial(kit.uniforms), palette = material.uniforms.palette.value.map((v) => v.clone());
  material.uniforms.palette = { value: palette };
  const found = paints.map((paint) => { const m = bench([0, 0, 0]).box(paint, [0, 1], [0, 1], [0, 1]).mesh(material), i = m.geometry.attributes.look.array[0]; m.geometry.dispose(); return { paint: palette[i], plain: palette[i].clone() }; });
  const blacks = found.map(({ plain }) => new T.Vector4(0.016, 0.013, 0.012, 2 * floor(plain.w / 2) + 0.06));
  return { material, char(i, share) { found[i].paint.lerpVectors(found[i].plain, blacks[i], share); } };
}

export function buildDynamos(kit) {
  const f = fitter(kit), { grabs } = f, places = {}, jobs = [];
  const shapes = {}, geometry = (key, make) => (shapes[key] ??= make().mesh(kit.metal).geometry);
  const mesh = (key, make, parent, name, at = [0, 0, 0], material = kit.metal) => {
    const m = new T.Mesh(geometry(key, make), material);
    m.name = name;
    m.position.set(at[0], at[2], -at[1]);
    parent.add(m);
    return m;
  };
  const hold = (name, node, at, size) => {
    const m = new T.Mesh(new T.BoxGeometry(size[0], size[2], size[1]), node.material);
    m.position.set(at[0] - node.position.x, at[2] - node.position.y, -at[1] - node.position.z);
    m.visible = false;
    m.name = name;
    node.add(m);
    grabs.push(m);
  };
  const flex = new T.InstancedMesh(lead().mesh(kit.metal).geometry, kit.metal, dynamos.length * 2), loose = new T.Group();
  loose.name = "moves";
  flex.name = "leads";
  flex.frustumCulled = false;
  loose.add(flex);
  kit.group.add(loose);
  const hands = [-1, 1];
  const machines = dynamos.map((d) => {
    const dir = hand(d), node = new T.Group(), moves = new T.Group(), n = d.n, k = "" + dir;
    node.position.set(d.s, 0, -d.body);
    node.name = "dynamo" + n;
    moves.name = "moves";
    kit.group.add(node);
    node.add(moves);
    mesh("frame" + k, () => frame(dir), node, "frame" + n);
    const paint = ownPaint(kit, ["copper", "winding"]);
    const drum = mesh("drum" + k, () => armature(dir), moves, "armature" + n, [0, 0, AX], paint.material);
    const copper = mesh("bars" + k, () => commutator(dir), moves, "commutator" + n, [0, 0, AX], paint.material);
    const rock = mesh("rocker" + k, () => rocker(dir), moves, "rocker" + n, [0, 0, AX]);
    const oil = mesh("cups" + k, () => cups(dir), node, "cups" + n), cap = mesh("cap" + k, () => capOf(dir), node, "cap" + n), key = mesh("key" + k, () => flashKey(dir), node, "flash" + n, [HEAD.x, 0, 1.262]);
    // Two bearings are one thing to the oil can, and the one by the pulley is the warm one.
    const Y = (y) => dir * y, mid = (COM[0] + COM[1]) / 2;
    hold("sand" + n, copper, [0, Y(mid - 0.02), AX], [0.27, 0.13, 0.27]);
    hold("brushes" + n, rock, [0.335 * cos(2.05), Y(0.745), AX + 0.335 * sin(2.05)], [0.1, 0.05, 0.1]);
    hold("oilDynamo" + n, oil, [0, Y(BEARINGS[1] + 0.015), 0.835], [0.11, 0.08, 0.1]);
    hold("bearing" + n, cap, [0, Y(BEARINGS[0]), 0.8], [0.22, 0.13, 0.22]);
    hold("flash" + n, key, [HEAD.x - 0.03, 0, 1.262], [0.09, 0.3, 0.1]);
    const glow = sparkMaterial([1.1, 1.25, 1.7]), stars = [];
    for (const w of BRUSH) for (let i = 0; i < 9; i++) { const q = w - 0.02 + 0.32 * ((i % 3) / 3) * (i % 2 ? 1 : -0.4), r = COMR + 0.004; stars.push([r * cos(q), r * sin(q), -Y(COM[0] + 0.03 + floor(i / 3) * 0.05 + 0.012 * sin(i * 2.1)), 0.02 + 0.016 * abs(sin(i * 3.3))]); }
    const spark = sparks(stars, glow, "sparks" + n);
    rock.add(spark);
    places["dynamo" + n] = three([d.s, d.body, AX]);
    places["brushes" + n] = three([d.s + 0.14 * cos(BRUSH[0]), d.commutator, AX + 0.14 * sin(BRUSH[0])]);
    jobs.push(() => { kit.label(numberPlate(n), [d.s + PLATE.x, d.body, PLATE.z], [0, -1, 0], [0, 0, 1], PLATE.wide, PLATE.high).name = "plate" + n; });
    return { d, dir, k, node, moves, drum, copper, rock, paint, glow, spark, burnt: false, wreck: null, fast: false, char: -1, black: -1 };
  });
  jobs.push(...hands.map((dir) => () => { for (const m of machines) if (m.dir === dir) mesh("trim" + dir, () => trim(dir), m.node, "trim" + m.d.n); }));
  jobs.push(...hands.flatMap((dir) => [() => geometry("fast" + dir, () => commutator(dir, true)), () => geometry("burst" + dir, () => armature(dir, true)), () => geometry("wreck" + dir, () => wreckage(dir))]));

  const switchboard = buildBoard(kit, f), parts = [switchboard, buildWires(kit, f), buildSpares(kit, f, switchboard.texture)];
  for (const p of parts) Object.assign(places, p.places);
  jobs.push(...parts.flatMap((p) => p.jobs));

  const place = new T.Matrix4(), turn = new T.Quaternion(), at = new T.Vector3(), size = new T.Vector3(1, 1, 1), up = new T.Vector3(0, 0, 1);
  return {
    places, grabs,
    detail(near) {
      if (!near || !(jobs.length || f.jobs.length)) return false;
      (jobs.shift() ?? f.jobs.shift())();
      return true;
    },
    show(power, time, dt) {
      const broken = power.wrecked?.what === "armature" ? power.wrecked.where : 0;
      machines.forEach((m, i) => {
        const x = power.dynamos[i], { dir, k } = m, burnt = broken === m.d.n;
        m.drum.rotation.z = m.copper.rotation.z = x.theta;
        const rocked = (m.rock.rotation.z = SWING * max(-1, min(1, x.rocker ?? power.ctl["brushes" + m.d.n] ?? 0)));
        if (burnt !== m.burnt) {
          m.burnt = burnt;
          m.drum.geometry = burnt ? geometry("burst" + k, () => armature(dir, true)) : geometry("drum" + k, () => armature(dir));
          if (burnt) m.wreck ??= mesh("wreck" + k, () => wreckage(dir), m.moves, "wreck" + m.d.n);
          if (m.wreck) m.wreck.visible = burnt;
        }
        const fast = abs(x.turns ?? 0) > 3.5;
        if (fast !== m.fast) { m.fast = fast; m.copper.geometry = fast ? geometry("fast" + k, () => commutator(dir, true)) : geometry("bars" + k, () => commutator(dir)); }
        // The sparks blacken the copper, and a burnt machine is black all over.
        const black = burnt ? 1 : 0.92 * min(1, x.black ?? 0), smoke = burnt ? 1 : 0.55 * min(1, max(0, (x.heat ?? 0) - 0.6) / 0.6);
        if (abs(black - m.black) > 0.004) m.paint.char(0, (m.black = black));
        if (abs(smoke - m.char) > 0.004) m.paint.char(1, min(1, (m.char = smoke)));
        const s = x.spark ?? 0;
        m.spark.visible = s > 0.015;
        if (m.spark.visible) { m.glow.uniforms.power.value = min(1.6, 0.25 + 1.7 * s); m.glow.uniforms.beat.value = x.theta * 3.1 + time * 23; }
        // The bendable leads follow the studs of the brushes.
        for (let j = 0; j < 2; j++) {
          const w = BRUSH[j] + rocked, z0 = 0.365 + (1 - j) * 0.045, fx = FLEX[0] + 0.062, ex = studR * cos(w), ez = AX + studR * sin(w), long = hypot(ex - fx, ez - z0);
          place.compose(at.set(m.d.s + fx, z0, -(m.d.body + dir * FLEX[1])), turn.setFromAxisAngle(up, atan2(ez - z0, ex - fx)), size.set(long, 1, 1));
          flex.setMatrixAt(i * 2 + j, place);
        }
      });
      flex.instanceMatrix.needsUpdate = true;
      for (const p of parts) p.show(power, time, dt);
    },
  };
}
