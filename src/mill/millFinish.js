import * as T from "three";
import { bar, disc, drawing, rect } from "../machinery/workshop.js";
import { lengths, widths } from "./millControls.js";
import { drives, edger, foot, inch, planer, rolls, sense, swing } from "./millPlan.js";
import { PI, TAU, abs, atan2, bearing, both, ceil, clamp, cog, cos, grip, hypot, inHall, max, mix, order, planks, pulley, sin, smooth, tall, timber, toothed } from "./millTools.js";
// What the boards go through after the head saw: live rolls, the gang edger, the swing
// cutoff saw and the planer. Common practice of the 1870s, as far as we can tell.
const ROLL = 0.11, SHAFT = rolls.z - ROLL; // the live rolls and the shaft beside them
const [r0, r1] = rolls.l, RAILS = [r0 - 0.075, r1 + 0.075]; // the timbers that carry them
export const ARBOR = edger.s + 0.2; // the front of the saws stands at the place of the edger
const RUN = [41.3, 2.42]; // the lever of the trimmer that starts the piece on its way
const PLANE = 0.18; // the head of the planer turns a little behind the belt that comes down to it
// The arbor swings clear over a timber 12 inches high, and the saw still comes through it.
const swingArm = 2.355, CROSS = 0.47, [swingBack, swingOut] = [-0.17, 0.36]; // the hanging frame, and its lean when it rests and when it has crossed the board
const CHEEKS = [0.936, 2.47]; // middles of the side frames of edger and planer, clear of the belts to the south
// The rolls that feed the edger, below and above the board, and those of the planer.
const FEED = [edger.s - 0.3, ARBOR + 0.42], UNDER = 0.1, OVER = 0.085;
const PRESS = [planer.s - 0.42, planer.s + 0.42], BED = 0.08, KNIFE = planer.s + PLANE;
const TRAIN = { r: 0.128, idle: 0.088, z: 0.55 }; // the gears that turn the lower rolls of the planer
const f7 = 7.4, f25 = 24.6, high = 0.105; // the board with the feet: from, to, and how high
const SCREW = planer.s - 0.14; // where the head of the planer hangs

// A bolt that goes through: a washer and its nut.
function bolt(sh, p, out, r = 0.013, paint = "iron") {
  const q = p.map((x, i) => x + out[i] * 0.004);
  return sh.turned(paint, p, q, [[0, r * 1.95], [1, r * 1.85]], 10, 3).studs(paint, [q], out, r, 1.1);
}
// A side frame as they were cast: a plate with a rib round its edge and round each hole.
// Holes are x0, x1, y0, y1, or x, y, r.
function sideFrame(sh, paint, l, side, ring, holes, lines = [], thick = 0.04) {
  const hole = (h, more = 0) => (h.length === 3 ? disc(h[0], h[1], h[2] + more, 18) : [[1, 3, 0], [0, 3, 1], [0, 2, 2], [1, 2, 3]].flatMap(([i, j, k]) => [0, 1, 2].map((n) => { const w = ((k + n / 2) * PI) / 2, q = 0.022 + more; return [h[i] + (i ? -0.022 : 0.022) + q * cos(w), h[j] + (j > 2 ? -0.022 : 0.022) + q * sin(w)]; })));
  sh.cut(paint, "l", [l - thick / 2, l + thick / 2], ring, { holes: holes.map((h) => hole(h)), bevel: 0.005 });
  sh.moulding(paint, "l", l + (side * thick) / 2, side, ring, 0.024, 0.013);
  for (const h of holes) sh.moulding(paint, "l", l + (side * thick) / 2, side, hole(h, 0.016), 0.016, 0.01);
  for (const line of lines) sh.stripe("gold", "l", l + side * (thick / 2 + 0.0012), side, rect(line[0], line[1], line[2], line[3], 0.03), 0.004);
  return sh;
}
// A box for a journal along l, against the face of a frame that looks to that side.
function boss(sh, paint, [s, l, z], side, r, long = 0.05, bolts = 4) {
  sh.turned(paint, [s, l, z], [s, l + side * long, z], [[0, r * 2.9], [0.2, r * 2.8], [0.26, r * 2], [0.9, r * 1.85], [1, r * 1.6], [1, r]], 20);
  if (bolts) sh.circle("iron", [s, l + side * long * 0.2, z], [0, side, 0], r * 2.4, bolts, r * 0.32, 1, PI / 4);
  return sh;
}
// A roll with flutes or ribs along it, from l0 to l1.
function fluted(sh, paint, s, z, r, [l0, l1], n, deep) {
  const ring = [];
  for (let i = 0; i < n; i++) for (const [k, d] of [[-0.3, 0], [0.3, 0], [0.42, 1], [0.58, 1]]) { const w = ((i + k) * TAU) / n; ring.push([s + (r - d * deep) * cos(w), z + (r - d * deep) * sin(w)]); }
  return sh.cut(paint, "l", [l0, l1], ring, { edge: "worn" });
}
// A bar of any profile between two angles about a middle: sheet iron, a belt on its pulley.
const bent = (x, y, r, thick, a, b, n = 14, tall = 1) => {
  const line = (q) => Array.from({ length: n + 1 }, (_, i) => { const w = mix(a, b, i / n); return [x + q * cos(w), y + q * tall * sin(w)]; });
  return [...line(r + thick), ...line(r).reverse()];
};
// A bracket on a frame that looks south, with a bearing for a shaft along s.
function arm(sh, paint, s, [l, z], face, r) {
  const y = z - r - 0.055;
  sh.cut(paint, "s", [s - 0.013, s + 0.013], [[face, y - 0.15], [face, y], [l - 0.075, y], [l - 0.075, y - 0.03], [l + 0.03, y - 0.05]], { bevel: 0.003 });
  sh.block(paint, [s - 0.045, s + 0.045], [l - 0.08, face], [y - 0.012, y + 0.006], 0.004);
  sh.block(paint, [s - 0.05, s + 0.05], [face - 0.014, face], [y - 0.16, y + 0.03], 0.004);
  for (const x of both) bolt(sh, [s + x * 0.032, face - 0.014, y - 0.1], [0, -1, 0], 0.009);
  bearing(sh, "s", [s, l, z], r, r + 0.05, 0.08);
}
// A small case with a lid, where one shaft turns the next.
function gearCase(sh, paint, [s0, s1], [l0, l1], [z0, z1]) {
  sh.block(paint, [s0, s1], [l0, l1], [z0, z1], 0.012).block(paint, [s0 - 0.01, s1 + 0.01], [l0 - 0.01, l1 + 0.01], [z1 - 0.03, z1 - 0.016], 0.004);
  sh.studs("iron", [[s0 + 0.02, l0 - 0.01], [s1 - 0.02, l0 - 0.01]].map(([s, l]) => [s, l + 0.012, z1]), [0, 0, 1], 0.009, 0.8);
  return sh;
}

// ---------------------------------------------------------------------------
// The live rolls. None stands in the way of the swing saw or its stop.
const row = ([from, to], n) => Array.from({ length: n }, (_, i) => mix(from + 0.12, to - 0.12, i / (n - 1)));
const wooden = row(rolls.dry, 9);
const rollAt = [...row(rolls.green, 11), ...row([rolls.edged[0], swing.s - 0.25], 8), ...row([swing.s + 0.3, rolls.edged[1]], 9), ...wooden];
const shafts = [[rolls.green[0], edger.s - 0.72], [rolls.edged[0] + 0.05, rolls.edged[1]], [rolls.dry[0], rolls.dry[1]]];
const beds = [rolls.green, rolls.edged, rolls.dry];
const legs = ([from, to]) => { const n = ceil((to - from) / 2.1); return Array.from({ length: n + 1 }, (_, i) => mix(from, to, i / n)); };

// What stands still and shows from afar.
function finishBones() {
  const b = inHall();
  for (const span of beds) {
    const [from, to] = span, at = legs(span);
    for (const [k, l] of RAILS.entries()) {
      // The rails are as long as sticks came, and meet over a leg in a scarf.
      for (let i = 0; i < at.length - 1; i += 2) {
        const a = i ? at[i] + 0.16 : from - 0.2, e = i + 2 < at.length - 1 ? at[i + 2] + 0.155 : to + 0.1;
        b.shade = 0.86 + 0.26 * abs(sin(i * 3.1 + k * 7 + from));
        b.cut("board", "l", [l - 0.055, l + 0.055], [[i ? a - 0.26 : a, SHAFT - 0.2], [i + 2 < at.length - 1 ? e - 0.26 : e, SHAFT - 0.2], [e, SHAFT - 0.035], [a, SHAFT - 0.035]], { bevel: 0.007 });
        if (i + 2 >= at.length - 1) break;
      }
    }
    at.forEach((s, i) => {
      b.shade = 0.85 + 0.25 * abs(sin(s * 13));
      for (const l of RAILS) b.box("board", [s - 0.06, s + 0.06], [l - 0.05, l + 0.05], [0, SHAFT - 0.19]);
      // One goes without its stretcher: there the odd ends come to lie.
      if (abs(s - 40.42) > 0.3) b.box("board", [s - 0.035, s + 0.035], [r0 - 0.03, r1 + 0.03], [0.14, 0.25]);
      b.shade *= 0.9;
      const way = i ? -1 : 1;
      if (i === 0 || i === at.length - 1) for (const l of RAILS) timber(b, "board", [s + way * 0.03, l, 0.12], [s + way * 0.36, l, SHAFT - 0.19], 0.06, 0.075);
    });
    b.shade = 1;
  }
  // --- The edger: two side frames of iron on sills, with a slot in each tower for the boxes of the rolls. ---
  const S = edger.s, [e0, e1] = [S - 0.9, S + 0.95], [f0, f1] = FEED;
  for (const l of CHEEKS) b.block("board", [e0 - 0.06, e1 + 0.05], [l - 0.09, l + 0.09], [0, 0.22], 0.014);
  b.shade = 0.88;
  for (const s of [e0 + 0.12, e1 - 0.13]) b.block("board", [s - 0.08, s + 0.08], [CHEEKS[0] + 0.08, CHEEKS[1] - 0.08], [0.03, 0.19], 0.012);
  b.shade = 1;
  const ring = [[e0, 0.22], [e0 + 0.36, 0.22], [e0 + 0.38, 0.3], [e0 + 0.47, 0.38], [e0 + 0.62, 0.42], [e1 - 0.45, 0.42], [e1 - 0.35, 0.38], [e1 - 0.3, 0.3], [e1 - 0.28, 0.22], [e1, 0.22], [e1 - 0.01, 0.28], [e1 - 0.07, 0.34], [e1 - 0.09, 0.55], [e1 - 0.05, 0.65], [e1 - 0.05, 0.7], [f1 + 0.145, 0.74], [f1 + 0.125, 1.26], [f1 - 0.125, 1.26], [f1 - 0.14, 1.06], [f1 - 0.2, 1.02], [f0 + 0.2, 1.02], [f0 + 0.14, 1.06], [f0 + 0.125, 1.26], [f0 - 0.125, 1.26], [f0 - 0.145, 0.74], [e0 + 0.16, 0.7], [e0 + 0.16, 0.65], [e0 + 0.1, 0.55], [e0 + 0.07, 0.34], [e0 + 0.01, 0.28]];
  const slots = FEED.map((s) => [s - 0.058, s + 0.058, 0.51, 1.2]);
  CHEEKS.forEach((l, i) => sideFrame(b, "castGreen", l, i ? 1 : -1, ring, [...slots, [f0 + 0.185, f0 + 0.32, 0.78, 0.94], [f1 - 0.27, f1 - 0.185, 0.78, 0.94], [e0 + 0.2, e0 + 0.36, 0.44, 0.6], [f1 + 0.1, f1 + 0.18, 0.44, 0.6]], [[f0 + 0.09, f1 - 0.09, 0.485, 0.752]]));
  // A beam across the front carries the gauge.
  b.cut("castGreen", "l", [CHEEKS[0] + 0.02, CHEEKS[1] - 0.02], [[S - 0.5, 1.1], [S - 0.4, 1.1], [S - 0.4, 1.115], [S - 0.435, 1.125], [S - 0.435, 1.165], [S - 0.4, 1.175], [S - 0.4, 1.19], [S - 0.5, 1.19], [S - 0.5, 1.175], [S - 0.465, 1.165], [S - 0.465, 1.125], [S - 0.5, 1.115]], { bevel: 0.003 });
  // A hood of sheet iron over the saws, high enough for the timbers that go below it.
  b.cut("castGreen", "l", [CHEEKS[0] - 0.02, CHEEKS[1] + 0.02], bent(ARBOR - 0.04, 1.03, 0.31, 0.006, 0, PI, 16, 0.62));
  for (const l of [CHEEKS[0] - 0.008, CHEEKS[1] + 0.008]) b.cut("castGreen", "l", [l - 0.004, l + 0.004], bent(ARBOR - 0.04, 1.03, 0, 0.308, 0, PI, 16, 0.62).slice(0, 17));
  // --- The swing saw hangs from two beams under the roof. ---
  const d = drives.swing;
  for (const s of [d.s - 0.32, d.s + 0.62]) b.block("board", [s - 0.08, s + 0.08], [-1.3, 2.7], [d.z + 0.14, d.z + 0.34], 0.012);
  for (const l of [-1.12, 2.52]) b.block("board", [39.9, 44.25], [l - 0.09, l + 0.09], [d.z + 0.335, d.z + 0.53], 0.012);
  // --- The planer: side frames with panels, a planed bed in three parts, posts for the head to slide on. ---
  const P = planer.s, [p0, p1] = [P - 0.8, P + 0.8], [q0, q1] = PRESS;
  const side = [[p0, 0], [p0 + 0.34, 0], [p0 + 0.36, 0.1], [p0 + 0.45, 0.25], [p0 + 0.62, 0.32], [p1 - 0.62, 0.32], [p1 - 0.45, 0.25], [p1 - 0.36, 0.1], [p1 - 0.34, 0], [p1, 0], [p1, 0.05], [p1 - 0.07, 0.1], [p1 - 0.09, 0.4], [p1 - 0.02, 0.6], [p1 - 0.02, 0.655], [p1 - 0.1, 0.692], [p0 + 0.1, 0.692], [p0 + 0.02, 0.655], [p0 + 0.02, 0.6], [p0 + 0.09, 0.4], [p0 + 0.07, 0.1], [p0, 0.05]];
  CHEEKS.forEach((l, i) => {
    sideFrame(b, "castGreen", l, i ? 1 : -1, side, [[q0 - 0.14, q0 + 0.12, 0.36, 0.55], [q0 + 0.2, KNIFE - 0.15, 0.4, 0.6], [q1 - 0.12, q1 + 0.14, 0.36, 0.55]]);
    for (const x of both) {
      const s = (z) => P + x * z;
      b.cut("castGreen", "l", [l - 0.018, l + 0.018], [[s(0.54), 0.685], [s(0.79), 0.685], [s(0.77), 0.72], [s(0.7), 0.86], [s(0.665), 1.02], [s(0.655), 1.2], [s(0.68), 1.32], [s(0.7), 1.365], [s(0.48), 1.365], [s(0.51), 1.32], [s(0.54), 1.24]], { bevel: 0.005 });
      b.block("castGreen", [s(0.54), s(0.562)].sort((p, q) => p - q), [l - 0.032, l + 0.032], [0.69, 1.3], 0.005);
      b.cut("castGreen", "l", [l - 0.032, l + 0.032], [[s(0.77), 0.72], [s(0.7), 0.86], [s(0.665), 1.02], [s(0.655), 1.2], [s(0.68), 1.32], [s(0.66), 1.32], [s(0.635), 1.2], [s(0.645), 1.02], [s(0.68), 0.855], [s(0.745), 0.72]], { bevel: 0.003 });
    }
    b.cut("castGreen", "l", [l - 0.026, l + 0.026], [[P - 0.7, 1.365], [P - 0.5, 1.365], [P - 0.42, 1.385], [P + 0.42, 1.385], [P + 0.5, 1.365], [P + 0.7, 1.365], [P + 0.7, 1.405], [P + 0.3, 1.43], [SCREW + 0.07, 1.44], [SCREW - 0.07, 1.44], [P - 0.4, 1.42], [P - 0.7, 1.405]], { bevel: 0.006 });
  });
  const inner = [CHEEKS[0] + 0.02, CHEEKS[1] - 0.02];
  // The lips of the bed turn down, so that no board catches.
  for (const [a, e, lip] of [[p0 - 0.04, q0 - 0.088, -1], [q0 + 0.088, q1 - 0.088, 0], [q1 + 0.088, p1 + 0.04, 1]]) {
    const top = [[a, 0.68], [e, 0.68], [e, 0.714], [a, 0.714]];
    if (lip < 0) top.splice(0, 1, [a, 0.68]), top.splice(3, 1, [a + 0.03, 0.714], [a + 0.008, 0.706], [a, 0.694]);
    if (lip > 0) top.splice(2, 1, [e, 0.694], [e - 0.008, 0.706], [e - 0.03, 0.714]);
    b.shade = 0.62;
    b.cut("bright", "l", inner, top);
    b.shade = 1;
    for (const s of [a + 0.05, e - 0.05]) b.block("castGreen", [s - 0.012, s + 0.012], inner, [0.6, 0.682], 0.004);
  }
  return b;
}

// ---------------------------------------------------------------------------
// What one sees when standing near.
function rollTrim() {
  const b = inHall(), way = drives.rolls.l;
  for (const s of rollAt) for (const [k, l] of RAILS.entries()) {
    // A box open at the top but for its cap, on a foot with two lag screws.
    b.box("cast", [s - 0.075, s + 0.075], [l - 0.04, l + 0.04], [SHAFT - 0.036, SHAFT - 0.022]);
    b.cut("cast", "l", [l - 0.036, l + 0.036], [[s - 0.045, SHAFT - 0.024], [s + 0.045, SHAFT - 0.024], [s + 0.038, SHAFT + 0.014], [s + 0.022, SHAFT + 0.034], [s - 0.022, SHAFT + 0.034], [s - 0.038, SHAFT + 0.014]]);
    if (k) b.studs("oiled", [[s, l, SHAFT + 0.034]], [0, 0, 1], 0.012, 0.6).studs("rust", both.map((x) => [s + x * 0.06, l, SHAFT - 0.022]), [0, 0, 1], 0.009, 0.9);
  }
  // Bolts of the scarfs, pins of the legs, and straps that tie leg to rail.
  for (const span of beds) legs(span).forEach((s, i, all) => {
    for (const [k, l] of RAILS.entries()) {
      const out = k ? 1 : -1, face = l + out * 0.055, joint = i && i % 2 === 0 && i < all.length - 1;
      if (joint) for (const x of [-0.06, 0.12]) bolt(b, [s + x, face, SHAFT - 0.12], [0, out, 0], 0.012, "rust");
      if (k) b.studs("ash", [[s - 0.034, l + out * 0.05, SHAFT - 0.225], [s + 0.034, l + out * 0.05, SHAFT - 0.27]], [0, out, 0], 0.012, 0.5);
      if (!joint) { b.box("rust", [s - 0.02, s + 0.02], order(face - out * 0.003, face + out * 0.004), [SHAFT - 0.33, SHAFT - 0.06]); b.studs("rust", [SHAFT - 0.09, SHAFT - 0.3].map((z) => [s, face + 0.004, z]), [0, out, 0], 0.011, 0.9); }
      // The tenon of the stretcher comes through, with its wedge.
      if (abs(s - 40.42) > 0.3) b.box("split", [s - 0.024, s + 0.024], order(l + out * 0.045, l + out * 0.062), [0.16, 0.23]);
    }
  });
  // The shaft that turns them, in hangers with a rib, and collars that keep it in place.
  for (const [from, to] of shafts) for (let s = from + 0.42, i = 0; s < to; s += 1.86, i++) {
    const face = RAILS[0] - 0.055;
    b.cut("cast", "s", [s - 0.01, s + 0.01], [[face, SHAFT - 0.17], [face, SHAFT - 0.05], [way + 0.03, SHAFT - 0.022], [way - 0.03, SHAFT - 0.022], [way - 0.03, SHAFT - 0.05], [way + 0.02, SHAFT - 0.07]]);
    b.box("cast", [s - 0.04, s + 0.04], [face - 0.01, face], [SHAFT - 0.185, SHAFT - 0.045]).box("cast", [s - 0.034, s + 0.034], [way - 0.034, way + 0.034], [SHAFT - 0.036, SHAFT - 0.004]);
    b.studs("rust", both.map((x) => [s + x * 0.026, face - 0.01, SHAFT - 0.15]), [0, -1, 0], 0.01, 0.9);
    b.turned("cast", [s - 0.036, way, SHAFT], [s + 0.036, way, SHAFT], [[0, 0.021], [0, 0.036], [1, 0.036], [1, 0.021]], 10).rod("bronze", [s, way, SHAFT + 0.03], [s, way, SHAFT + 0.06], 0.012, 0.011, 6, 2);
  }
  // Small rollers that stand up at the south side keep a board from running off.
  for (const s of [36.38, 39.35, 44.62, 48.55, 53.84, 57.84]) {
    const l = RAILS[0] + 0.007;
    b.pipe("cast", [[s - 0.09, RAILS[0], SHAFT - 0.034], [s - 0.09, RAILS[0], rolls.z + 0.03], [s - 0.03, l - 0.02, rolls.z + 0.03]], 0.011, { bend: 0.00001, n: 7 });
    b.block("cast", [s - 0.13, s - 0.05], [RAILS[0] - 0.035, RAILS[0] + 0.035], [SHAFT - 0.036, SHAFT - 0.022], 0.004).studs("rust", [[s - 0.115, RAILS[0], SHAFT - 0.022], [s - 0.066, RAILS[0] + 0.02, SHAFT - 0.022]], [0, 0, 1], 0.008, 0.9);
    b.rod("worn", [s, l, rolls.z - 0.03], [s, l, rolls.z + 0.13], 0.009, 0.009, 8).turned("bright", [s, l, rolls.z + 0.012], [s, l, rolls.z + 0.11], [[0, 0.01], [0, 0.03], [0.16, 0.024], [0.84, 0.024], [1, 0.03], [1, 0.01]], 12);
    b.cut("cast", "z", [rolls.z - 0.026, rolls.z - 0.014], bar([s - 0.09, RAILS[0]], [s, l], 0.017));
  }
  // Where the line shaft comes down to them: a stand of iron with two bearings.
  const d = drives.rolls;
  for (const s of [d.s - 0.16, d.s + 0.36]) {
    b.cut("castGreen", "s", [s - 0.016, s + 0.016], [[d.l - 0.14, 0.03], [d.l - 0.05, 0.03], [d.l - 0.02, 0.2], [d.l + 0.02, 0.2], [d.l + 0.05, 0.03], [d.l + 0.14, 0.03], [d.l + 0.06, d.z - 0.08], [d.l - 0.06, d.z - 0.08]], { bevel: 0.004 });
    b.block("castGreen", [s - 0.05, s + 0.05], [d.l - 0.16, d.l + 0.16], [0, 0.03], 0.006).studs("rust", both.map((x) => [s + 0.03, d.l + x * 0.135, 0.03]), [0, 0, 1], 0.013, 0.8);
    bearing(b, "s", [s, d.l, d.z], 0.024, 0.095, 0.08);
  }
  b.rod("cast", [d.s - 0.15, d.l, 0.24], [d.s + 0.35, d.l, 0.24], 0.014, 0.014, 8);
  return b;
}

function edgerTrim() {
  const b = inHall(), S = edger.s, [e0, e1] = [S - 0.9, S + 0.95], [f0, f1] = FEED, za = drives.edger.z, inner = [CHEEKS[0] + 0.022, CHEEKS[1] - 0.022];
  CHEEKS.forEach((l, i) => {
    const out = i ? 1 : -1, face = l + out * 0.02;
    // Boxes of the arbor, holding-down bolts, and a cap on each tower through which a stem slides.
    boss(b, "castGreen", [ARBOR, face, za], out, 0.034, i ? 0.075 : 0.05);
    b.turned("brass", [ARBOR, face + out * 0.035, za + 0.06], [ARBOR, face + out * 0.035, za + 0.115], [[0, 0.007], [0.35, 0.007], [0.4, 0.016], [0.9, 0.018], [1, 0.011]], 10, 3);
    for (const s of [e0 + 0.07, e0 + 0.27, e1 - 0.21, e1 - 0.05]) { b.block("castGreen", [s - 0.045, s + 0.045], [l - 0.045, l + 0.045], [0.218, 0.236], 0.004); bolt(b, [s, l + out * 0.032, 0.236], [0, 0, 1], 0.012); }
    for (const s of FEED) {
      b.block("castGreen", [s - 0.14, s + 0.14], [l - 0.036, l + 0.036], [1.255, 1.292], 0.006).turned("castGreen", [s, l, 1.29], [s, l, 1.312], [[0, 0.03], [0.8, 0.026], [1, 0.013]], 14);
      for (const x of both) bolt(b, [s + x * 0.1, l, 1.292], [0, 0, 1], 0.012);
      // Planed ways in which the box of the upper roll goes up and down.
      for (const x of both) b.block("worn", [s + x * 0.056, s + x * 0.064], [face, face + out * 0.016], [0.74, 1.2], 0.002);
      b.block("castGreen", [s - 0.057, s + 0.057], [l - 0.032, l + 0.032], [za - 0.06, za + 0.05], 0.006);
      boss(b, "castGreen", [s, l + out * 0.03, za], out, 0.022, 0.03, 0);
    }
    // Tie rods, nuts outside.
    for (const [s, z] of [[e0 + 0.18, 0.63], [f1 + 0.2, 0.62], [ARBOR - 0.1, 0.455], [ARBOR + 0.1, 0.455]]) bolt(b, [s, face, z], [0, out, 0], 0.014);
    // Foot of the beam.
    b.block("castGreen", [S - 0.505, S - 0.395], [l - out * 0.034, l - out * 0.018], [1.07, 1.22], 0.004);
  });
  for (const [s, z] of [[e0 + 0.18, 0.63], [f1 + 0.2, 0.62], [ARBOR - 0.1, 0.455], [ARBOR + 0.1, 0.455]]) b.rod("worn", [s, CHEEKS[0], z], [s, CHEEKS[1], z], 0.012, 0.012, 10, 0);
  // The table: planed plates on ribs, with a gap for each roll and an open throat below the saws.
  b.shade = 0.62;
  for (const [a, e] of [[e0 + 0.14, f0 - UNDER - 0.008], [f0 + UNDER + 0.008, ARBOR - 0.285], [f1 + UNDER + 0.008, e1 + 0.01]]) {
    b.cut("bright", "l", inner, [[a, 0.69], [e, 0.69], [e, 0.71], [e - 0.004, 0.714], [a + 0.012, 0.714], [a, 0.706]]);
    b.block("castGreen", [a + 0.03, a + 0.05], inner, [0.63, 0.691], 0.004);
    if (e - a > 0.15) { b.block("castGreen", [e - 0.05, e - 0.03], inner, [0.63, 0.691], 0.004); for (const l of [1.02, 1.5, 1.98, 2.38]) b.rod("soot", [(a + e) / 2, l, 0.7135], [(a + e) / 2, l, 0.7146], 0.01, 0.01, 8); }
  }
  b.shade = 1;
  // Planks between the last roll and the iron, worn round at the edge, and the straight guide.
  b.shade = 0.85;
  planks(b, "ash", [e0 - 0.17, e0 + 0.13], inner, [0.67, 0.712], 0.21);
  b.shade = 0.8;
  for (const s of [e0 - 0.13, e0 + 0.09]) b.block("board", [s - 0.035, s + 0.035], [RAILS[0] - 0.02, inner[1]], [SHAFT - 0.035, 0.672], 0.006);
  b.shade = 1;
  b.cut("bright", "s", [e0 - 0.17, f0 - UNDER - 0.012], [[inner[0], 0.714], [inner[0] + 0.05, 0.714], [inner[0] + 0.05, 0.72], [inner[0] + 0.012, 0.722], [inner[0] + 0.012, 0.778], [inner[0], 0.778]]);
  for (const s of [e0 - 0.05, e0 + 0.28, e0 + 0.45]) b.rod("soot", [s, inner[0] + 0.032, 0.7195], [s, inner[0] + 0.032, 0.7205], 0.008, 0.008, 8); // sunk, for a board lies on it
  // Hood: straps with rivets, hinges on the east side, a handle to throw it back.
  const top = (w, r = 0.316) => [ARBOR - 0.04 + r * cos(w), 1.03 + r * 0.62 * sin(w)];
  for (const l of [1.02, 1.7, 2.38]) {
    b.cut("cast", "l", [l - 0.02, l + 0.02], bent(ARBOR - 0.04, 1.03, 0.316, 0.005, 0.02, PI - 0.02, 14, 0.62));
    for (let i = 0; i < 7; i++) { const w = 0.3 + (i * (PI - 0.6)) / 6, [s, z] = top(w, 0.321); b.studs("cast", [[s, l, z]], [cos(w), 0, sin(w) * 1.4], 0.008, 0.5); }
  }
  const [hs, hz] = top(PI * 0.78, 0.32);
  b.pipe("worn", [[hs, 1.6, hz], [hs - 0.05, 1.6, hz + 0.05], [hs - 0.05, 1.8, hz + 0.05], [hs, 1.8, hz]], 0.008, { bend: 0.03, n: 7 });
  for (const l of [1.2, 2.2]) b.rod("cast", [top(0)[0] + 0.004, l - 0.05, 1.035], [top(0)[0] + 0.004, l + 0.05, 1.035], 0.012, 0.012, 10);
  // Brackets of the shaft that comes from the belt, and the case where it turns the green rolls.
  const d = drives.edger, face = CHEEKS[0] - 0.02;
  for (const s of [e0 + 0.31, d.s - 0.16, f1 + 0.13]) arm(b, "castGreen", s, [d.l, d.z], face, 0.028);
  gearCase(b, "castGreen", [d.s - 0.79, d.s - 0.66], [d.l - 0.075, d.l + 0.075], [d.z - 0.09, d.z + 0.075]);
  b.block("castGreen", [d.s - 0.78, d.s - 0.67], [d.l - 0.02, face + 0.02], [d.z - 0.11, d.z - 0.085], 0.004);
  // The gauge: the bed of the rule, the bar on which the slide runs, and a rack below it.
  const gz = 1.2, gs = S - 0.36;
  b.cut("castGreen", "l", [edger.guide - 0.05, edger.guide + 24 * inch + 0.05], [[gs - 0.12, gz - 0.01], [gs - 0.02, gz - 0.01], [gs - 0.02, gz + 0.07], [gs - 0.065, gz + 0.07], [gs - 0.105, gz + 0.0]], { bevel: 0.002 });
  b.rod("bright", [gs + 0.03, CHEEKS[0], gz + 0.05], [gs + 0.03, CHEEKS[1], gz + 0.05], 0.013, 0.013, 12);
  for (const l of CHEEKS) b.turned("castGreen", [gs + 0.03, l - 0.03, gz + 0.05], [gs + 0.03, l + 0.03, gz + 0.05], [[0, 0.013], [0, 0.024], [1, 0.024], [1, 0.013]], 12).block("castGreen", [gs - 0.02, gs + 0.045], [l - 0.022, l + 0.022], [gz - 0.02, gz + 0.034], 0.004);
  // A wire over small sheaves carries the slide's way down to the fork that moves the saw.
  const ws = gs - 0.032, n0 = inner[0] + 0.05, n1 = inner[1] - 0.04, wire = [[n0, gz + 0.085], [n1, gz + 0.085], [n1, 0.485], [n0, 0.485], [n0, 0.455], [n1 + 0.022, 0.455], [n1 + 0.022, gz + 0.115], [n0, gz + 0.115]];
  b.pipe("worn", wire.map(([l, z]) => [ws, l, z]), 0.0028, { closed: true, bend: 0.014, n: 4 });
  for (const [l, z, r] of [[n0, gz + 0.1, 0.017], [n1, gz + 0.092, 0.02], [n1, 0.475, 0.02], [n0, 0.47, 0.017]]) b.turned("bronze", [ws - 0.008, l, z], [ws + 0.008, l, z], [[0, 0], [0, r], [0.5, r - 0.006], [1, r], [1, 0]], 12);
  b.block("castGreen", [ws - 0.03, ws - 0.008], [n0 - 0.02, n0 + 0.02], [gz + 0.06, gz + 0.12], 0.003).block("castGreen", [ws - 0.05, ws - 0.01], [n1 - 0.02, n1 + 0.02], [1.18, gz + 0.12], 0.003);
  for (const l of [n0, n1]) b.block("castGreen", [ws - 0.03, ws - 0.008], [l < 2 ? inner[0] - 0.002 : n1 - 0.02, l < 2 ? n0 + 0.01 : inner[1] + 0.002], [0.445, 0.5], 0.003);
  // The quadrant of the feed lever, with its notches.
  const fe = [S - 0.62, 2.6, 1.0], q = [];
  for (let i = 0; i <= 12; i++) { const w = PI * 0.36 + (i / 12) * PI * 0.42; q.push([fe[0] + 0.2 * cos(w), fe[2] + 0.2 * sin(w)]); }
  for (let i = 12; i >= 0; i--) { const w = PI * 0.36 + (i / 12) * PI * 0.42; q.push([fe[0] + 0.165 * cos(w), fe[2] + 0.165 * sin(w)]); }
  b.cut("castGreen", "l", [2.575, 2.585], q).cut("castGreen", "l", [2.574, 2.586], bar([fe[0], fe[2]], [fe[0] + 0.185 * cos(PI * 0.4), fe[2] + 0.185 * sin(PI * 0.4)], 0.028, 0.014)).cut("castGreen", "l", [2.574, 2.586], bar([fe[0], fe[2]], [fe[0] + 0.185 * cos(PI * 0.75), fe[2] + 0.185 * sin(PI * 0.75)], 0.028, 0.014));
  b.cut("castGreen", "z", [fe[2] - 0.05, fe[2] + 0.05], [[f0 - 0.13, 2.488], [f0 - 0.066, 2.488], [f0 - 0.066, 2.503], [f0 - 0.13, 2.51], [fe[0] + 0.035, 2.587], [fe[0] - 0.035, 2.587], [fe[0] - 0.035, 2.572], [fe[0] + 0.02, 2.568]], { bevel: 0.003 });
  b.studs("iron", both.map((x) => [f0 - 0.095, 2.506, fe[2] + x * 0.032]), [0, 1, 0], 0.009, 0.9).rod("bright", [fe[0], 2.57, fe[2]], [fe[0], 2.625, fe[2]], 0.012, 0.012, 10);
  return b;
}

function trimTrim() {
  const b = inHall(), w = drives.swing;
  // --- Hangers of the swing saw: boxes bolted up to the beams, and a loose pulley beside the fast one. ---
  for (const s of [w.s - 0.32, w.s + 0.62]) {
    b.cut("cast", "s", [s - 0.012, s + 0.012], [[w.l - 0.16, w.z + 0.125], [w.l - 0.06, w.z - 0.02], [w.l - 0.03, w.z - 0.07], [w.l + 0.03, w.z - 0.07], [w.l + 0.06, w.z - 0.02], [w.l + 0.16, w.z + 0.125]], { bevel: 0.003 });
    b.block("cast", [s - 0.05, s + 0.05], [w.l - 0.18, w.l + 0.18], [w.z + 0.12, w.z + 0.14], 0.005);
    for (const x of both) for (const y of both) b.studs("iron", [[s + y * 0.032, w.l + x * 0.15, w.z + 0.12]], [0, 0, -1], 0.012, 1);
    b.turned("cast", [s - 0.075, w.l, w.z], [s + 0.075, w.l, w.z], [[0, 0.028], [0, 0.046], [0.3, 0.052], [0.7, 0.052], [1, 0.046], [1, 0.028]], 18).turned("brass", [s + 0.04, w.l, w.z + 0.045], [s + 0.04, w.l, w.z + 0.095], [[0, 0.007], [0.35, 0.007], [0.4, 0.016], [1, 0.013]], 9, 3);
    b.rod("oiled", [s, w.l, w.z - 0.07], [s, w.l, w.z - 0.1], 0.02, 0.026, 10); // a cup for what drips
  }
  // The sheave over which the counterweight pulls it home, in a strap from the beam.
  const x0 = w.s + 0.12, x1 = w.s + 0.54;
  b.pipe("cast", [[x1, -0.8, w.z + 0.3], [x1, -0.8, 2.95], [x0, -0.66, 2.74], [x0, -0.62, 2.66]], 0.015, { bend: 0.09, n: 8 });
  b.block("cast", [x1 - 0.022, x1 + 0.0], [-0.85, -0.75], [w.z + 0.15, w.z + 0.33], 0.003);
  for (const y of both) b.cut("cast", "s", [x0 + y * 0.026 - 0.003, x0 + y * 0.026 + 0.003], bar([-0.62, 2.55], [-0.62, 2.665], 0.028, 0.02)).studs("iron", [[x0 + y * 0.03, -0.62, 2.55]], [y, 0, 0], 0.012, 0.8);
  b.block("cast", [x0 - 0.03, x0 + 0.03], [-0.642, -0.598], [2.642, 2.68], 0.004);
  b.turned("cast", [x0 - 0.02, -0.62, 2.55], [x0 + 0.02, -0.62, 2.55], [[0, 0], [0, 0.074], [0.2, 0.074], [0.5, 0.062], [0.8, 0.074], [1, 0.074], [1, 0]], 20);
  // --- Rail of the length stop: a flat bar with a hole for the pin at each foot, on brackets. ---
  const [t0, t1] = [swing.s + 0.35, rolls.edged[1]], lb = r1 + 0.16;
  b.block("worn", [t0, t1], [lb - 0.013, lb + 0.013], [rolls.z - 0.075, rolls.z - 0.022], 0.004);
  for (let s = swing.s + 0.5; s < t1; s += 1.05) {
    b.cut("cast", "s", [s - 0.012, s + 0.012], [[r1 + 0.13, SHAFT - 0.16], [r1 + 0.13, SHAFT - 0.045], [lb - 0.016, rolls.z - 0.03], [lb - 0.011, rolls.z - 0.075], [lb - 0.02, SHAFT - 0.06]]);
    b.block("cast", [s - 0.03, s + 0.03], [r1 + 0.13, r1 + 0.138], [SHAFT - 0.17, SHAFT - 0.05], 0.003).studs("iron", [[s, r1 + 0.138, SHAFT - 0.145]], [0, 1, 0], 0.011, 0.9);
  }
  for (const n of lengths) { const s = swing.s + n * foot; b.box("brass", [s - 0.005, s + 0.005], [lb - 0.0135, lb + 0.0135], [rolls.z - 0.04, rolls.z - 0.0215]); b.rod("soot", [s - 0.035, lb + 0.0128, rolls.z - 0.05], [s - 0.035, lb + 0.0136, rolls.z - 0.05], 0.007, 0.007, 8); }
  // The board on which the feet are painted.
  b.block("board", [swing.s + f7 * foot - 0.03, swing.s + f25 * foot + 0.03], [RAILS[1] + 0.082, RAILS[1] + 0.0915], [SHAFT - 0.126 - high / 2 - 0.012, SHAFT - 0.126 + high / 2 + 0.012], 0.003);
  for (let v = 8.2; v < 25; v += 3.96) b.box("board", [swing.s + v * foot - 0.03, swing.s + v * foot + 0.03], [RAILS[1] + 0.053, RAILS[1] + 0.083], [SHAFT - 0.18, SHAFT - 0.075]);
  // --- What the odd ends fall against: a crib under the rolls. ---
  for (const [z0, z1, k] of [[0.02, 0.17, 0.9], [0.18, 0.33, 1.1], [0.34, 0.4, 0.8]]) {
    b.shade = k;
    b.block("board", [40.3, 42.33], [r0 - 0.018, r0 + 0.006], [z0, z1], 0.004).block("board", [42.305, 42.33], [r0 + 0.01, r1 - 0.02], [z0, z1], 0.004);
  }
  b.shade = 1;
  // --- The stands of the trimmer: a column with the dial of the length stop, and a lever. ---
  const col = ([s, l], z, r) => {
    b.turned("castGreen", [s, l, 0], [s, l, z], [[0, r * 2.5], [0.02, r * 2.45], [0.03, r * 1.7], [0.07, r * 1.25], [0.1, r * 1.3], [0.13, r * 1.02], [0.9, r * 0.8], [0.92, r * 1.15], [0.95, r * 1.2], [1, r * 0.95]], 18, 3);
    b.circle("iron", [s, l, 0.02 * z], [0, 0, 1], r * 2.05, 4, 0.011, 1, PI / 4);
  };
  col([42.62, 2.38], 1.1, 0.045);
  b.block("castGreen", [42.585, 42.66], [2.345, 2.42], [1.09, 1.2], 0.01);
  // A drum on the column winds the cord that draws the stop along.
  b.turned("ash", [42.62, 2.3, 0.95], [42.62, 2.46, 0.95], [[0, 0], [0, 0.05], [0.12, 0.05], [0.16, 0.034], [0.84, 0.034], [0.88, 0.05], [1, 0.05], [1, 0]], 16);
  for (let i = 0; i < 6; i++) b.ring("rope", [42.62, 2.34 + i * 0.012, 0.95], [0, 1, 0], 0.037, 0.006, 14, 4);
  b.pipe("rope", [[42.64, 2.38, 0.986], [44, 2.32, 0.82], [t1 - 0.06, lb + 0.05, 0.69]], 0.006, { n: 5 });
  b.turned("cast", [t1 - 0.05, lb + 0.03, 0.665], [t1 - 0.05, lb + 0.07, 0.665], [[0, 0], [0, 0.036], [0.5, 0.026], [1, 0.036], [1, 0]], 14).block("cast", [t1 - 0.09, t1], [lb - 0.02, lb + 0.03], [0.64, 0.69], 0.004);
  col(RUN, 0.83, 0.042);
  const [s, l] = RUN, q = [];
  for (let i = 0; i <= 10; i++) { const a = PI * 0.3 + (i / 10) * PI * 0.4; q.push([s + 0.17 * cos(a), 0.86 + 0.17 * sin(a)]); }
  b.cut("castGreen", "l", [l - 0.026, l - 0.014], [[s - 0.045, 0.82], [s + 0.045, 0.82], ...q], { holes: [bent(s, 0.86, 0.09, 0.045, PI * 0.38, PI * 0.62, 5)], bevel: 0.002 });
  b.block("castGreen", [s - 0.045, s + 0.045], [l - 0.03, l + 0.03], [0.8, 0.845], 0.006).turned("bright", [s, l - 0.03, 0.86], [s, l + 0.02, 0.86], [[0, 0.016], [1, 0.014]], 12, 1);
  return b;
}

function planerTrim() {
  const b = inHall(), P = planer.s, [q0, q1] = PRESS, p = drives.planer, face = CHEEKS[0] - 0.02;
  CHEEKS.forEach((l, i) => {
    const out = i ? 1 : -1;
    for (const s of PRESS) boss(b, "castGreen", [s, l + out * 0.02, rolls.z - BED], out, 0.024, i ? 0.01 : 0.026, 0);
    for (const s of [P - 0.72, P - 0.52, P + 0.52, P + 0.72]) bolt(b, [s, l + out * 0.036, 0.0], [0, 0, 1], 0.013);
    for (const s of [P - 0.58, P + 0.58]) {
      // Ways of planed iron on the posts, their feet, and the nuts on top.
      b.block("castGreen", [P + Math.sign(s - P) * 0.53, P + Math.sign(s - P) * 0.8], [l - 0.042, l + 0.042], [0.69, 0.718], 0.005).block("worn", s < P ? [s + 0.038, s + 0.047] : [s - 0.047, s - 0.038], [l - 0.018, l + 0.018], [0.73, 1.35], 0.002);
      b.studs("iron", both.map((x) => [s + Math.sign(s - P) * (0.09 + x * 0.06), l + out * 0.03, 0.718]), [0, 0, 1], 0.01, 1);
      bolt(b, [s + Math.sign(s - P) * 0.08, l, 1.405], [0, 0, 1], 0.012);
    }
    // The screw by which the head hangs, with its bevel wheels under the cross shaft.
    const thread = Array.from({ length: 37 }, (_, k) => [k / 36, k % 2 ? 0.0155 : 0.0125]);
    b.turned("worn", [SCREW, l, 0.8], [SCREW, l, 1.36], thread, 8, 1).turned("castGreen", [SCREW, l, 1.435], [SCREW, l, 1.458], [[0, 0.03], [1, 0.024]], 14, 3);
    cog(b, "l", 0.034, 0.016, 10, [SCREW, l + 0.034, 1.485], -0.25);
    b.turned("worn", [SCREW, l, 1.452], [SCREW, l, 1.468], [[0, 0.034], [1, 0.022]], 12, 3);
    for (const x of both) b.block("castGreen", [SCREW + x * 0.055 - 0.012, SCREW + x * 0.055 + 0.012], [l - 0.024, l + 0.024], [1.42, 1.475], 0.004);
    b.block("castGreen", [SCREW - 0.066, SCREW + 0.066], [l - 0.024, l - 0.008], [1.46, 1.512], 0.005);
    // The scale of thicknesses on the west post, read against the head.
    if (i) for (let k = 0; k <= 12; k++) b.box("brass", [P - 0.545 - (k % 2 ? 0.014 : 0.026), P - 0.541], [l + 0.0295, l + 0.0312], [rolls.z + 0.15 + k * inch - 0.001, rolls.z + 0.15 + k * inch + 0.001]);
  });
  // The cross shaft over the head, and the wheel by which one man sets it.
  const [c0, c1] = CHEEKS, wheel = c1 + 0.1;
  b.rod("worn", [SCREW, c0 - 0.03, 1.485], [SCREW, wheel + 0.02, 1.485], 0.013, 0.013, 12);
  b.ring("worn", [SCREW, wheel, 1.485], [0, 1, 0], 0.125, 0.0095, 28, 7).turned("castGreen", [SCREW, wheel - 0.02, 1.485], [SCREW, wheel + 0.02, 1.485], [[0, 0.013], [0, 0.028], [1, 0.026], [1, 0.013]], 14);
  for (let i = 0; i < 5; i++) { const a = 0.4 + (i * TAU) / 5; b.pipe("castGreen", [[SCREW + 0.02 * cos(a), wheel, 1.485 + 0.02 * sin(a)], [SCREW + 0.07 * cos(a + 0.18), wheel - 0.004, 1.485 + 0.07 * sin(a + 0.18)], [SCREW + 0.12 * cos(a), wheel, 1.485 + 0.12 * sin(a)]], 0.007, { n: 6 }); }
  grip(b, [SCREW + 0.125 * cos(0.4), wheel, 1.485 + 0.125 * sin(0.4)], [SCREW + 0.125 * cos(0.4), wheel + 0.09, 1.485 + 0.125 * sin(0.4)], 0.014);
  // Ties that hold the two sides together.
  for (const [s, z] of [[P + 0.61, 1.34], [P - 0.66, 0.5], [P + 0.66, 0.5]]) { b.rod("worn", [s, c0, z], [s, c1, z], 0.013, 0.013, 10, 0); for (const [l, out] of [[c0 - (z > 1 ? 0.026 : 0.02), -1], [c1 + (z > 1 ? 0.026 : 0.02), 1]]) bolt(b, [s, l, z], [0, out, 0], 0.014); }
  for (const s of [q0 - 0.2, P + 0.0, q1 + 0.2]) for (const l of [1.05, 1.7, 2.35]) b.rod("soot", [s, l, 0.7135], [s, l, 0.7146], 0.009, 0.009, 8);
  // --- South side: brackets of the driven shaft, and a case where it turns the feed and the knives. ---
  for (const s of [p.s - 0.33, p.s + 0.42]) arm(b, "castGreen", s, [p.l, p.z], face, 0.028);
  gearCase(b, "castGreen", [KNIFE - 0.075, KNIFE + 0.075], [p.l - 0.085, face], [p.z - 0.1, p.z + 0.12]);
  b.rod("worn", [KNIFE, p.l, p.z + 0.1], [KNIFE, p.l, 1.37], 0.016, 0.016, 12).turned("castGreen", [KNIFE, p.l, p.z + 0.115], [KNIFE, p.l, p.z + 0.15], [[0, 0.04], [0.5, 0.034], [1, 0.03], [1, 0.016]], 14);
  b.cut("castGreen", "z", [1.362, 1.384], [[KNIFE - 0.05, c0], [KNIFE - 0.035, p.l - 0.01], [KNIFE - 0.02, p.l - 0.035], [KNIFE + 0.02, p.l - 0.035], [KNIFE + 0.035, p.l - 0.01], [KNIFE + 0.05, c0]], { bevel: 0.003 });
  gearCase(b, "castGreen", [rolls.dry[0] - 0.05, rolls.dry[0] + 0.08], [p.l - 0.07, p.l + 0.07], [p.z - 0.06, SHAFT + 0.07]);
  // --- North side: the studs on which the gears run, and a chute of boards for the shavings. ---
  const n = c1 + 0.02;
  boss(b, "castGreen", [KNIFE, n, TRAIN.z], 1, 0.018, 0.012, 0);
  const x0 = KNIFE - 0.145, x1 = KNIFE + 0.145, y0 = 2.535, y1 = 2.62;
  b.shade = 0.95;
  for (const [a, e] of [[x0, x0 + 0.014], [x1 - 0.014, x1]]) b.cut("ash", "s", [a, e], [[y0, 0.0], [y1, 0], [y1, 0.76], [y0, 0.76]]);
  b.box("ash", [x0 + 0.014, x1 - 0.014], [y0, y0 + 0.01], [0, 0.76]).box("ash", [x0 + 0.014, x1 - 0.014], [y1 - 0.01, y1], [0.17, 0.76]);
  b.shade = 0.75;
  timber(b, "ash", [KNIFE, y0 + 0.012, 0.2], [KNIFE, y1 - 0.004, 0.02], 0.262, 0.012, [1, 0, 0]);
  b.shade = 1;
  for (const z of [0.4, 0.68]) { b.box("rust", [x0 - 0.002, x1 + 0.002], [y1, y1 + 0.003], [z - 0.015, z + 0.015]); b.studs("iron", [x0 + 0.03, KNIFE, x1 - 0.03].map((s) => [s, y1 + 0.003, z]), [0, 1, 0], 0.006, 0.6); }
  return b;
}

// ---------------------------------------------------------------------------
export function* buildFinish({ group, moving, label, put, grab, clock, turnFor }) {
  put(finishBones(), "finishFrames");
  const twin = (name) => { const m = moving[name].clone(false); group.add(m); return m; };
  // Two spokes in one: a bar right across the axle of a roll.
  const spoke = (u, q, w) => [[-q, -w], [q, -w], [q, w], [-q, w]].map(([x, y]) => [x * cos(u) - y * sin(u), SHAFT + x * sin(u) + y * cos(u)]);
  yield;
  // --- Live rolls and their shafts. Iron ones for wet lumber, wooden ones behind the planer. ---
  const ends = (t) => {
    t.rod("worn", [0, drives.rolls.l + 0.045, SHAFT], [0, r1 + 0.125, SHAFT], 0.02, 0.02, 8);
    cog(t, "l", 0.056, 0.032, 12, [0, drives.rolls.l + 0.064, SHAFT], -0.3);
    t.turned("cast", [0, r0 - 0.028, SHAFT], [0, r0 - 0.014, SHAFT], [[0, 0.032], [1, 0.032], [1, 0.02]], 10);
  };
  let sh = inHall([0, 0, SHAFT]);
  const [a0, a1] = [r0 - 0.005, r1 + 0.005], at = (l) => [0, l, SHAFT];
  // Rusty at the ends, bright where the lumber runs, and there worn down by a hair.
  const thin = ROLL - 0.0008;
  for (const [l, m, r, q, paint, shade] of [[a0, a0 + 0.07, ROLL, ROLL, "rust", 0.8], [a0 + 0.07, a0 + 0.17, ROLL, thin, "worn", 0.75], [a0 + 0.17, a1 - 0.17, thin, thin, "bright", 0.5], [a1 - 0.17, a1 - 0.07, thin, ROLL, "worn", 0.75], [a1 - 0.07, a1, ROLL, ROLL, "rust", 0.8]]) { sh.shade = shade; sh.rod(paint, at(l), at(m), r, q, 20, 0); }
  sh.shade = 1;
  {
    const [l, out] = [a1, 1];
    sh.turned("cast", at(l - out * 0.034), at(l + out * 0.01), [[0.77, ROLL], [0.77, 0.096], [0, 0.092], [0, 0.036], [1, 0.032], [1, 0.02]], 20);
    for (let i = 0; i < 2; i++) sh.cut("cast", "l", [l - out * (0.024 - i * 0.001), l - out * (0.003 + i * 0.001)], spoke((i * PI) / 2 + 0.4, 0.095, 0.0105));
  }
  sh.turned("cast", at(a0 + 0.012), at(a0), [[1, ROLL], [0, 0.094], [0, 0.03]], 20);
  ends(sh);
  put(sh, "roll");
  sh = inHall([0, 0, SHAFT]);
  sh.rod("ash", at(a0), at(a1), ROLL - 0.001, ROLL - 0.001, 20, 0);
  for (const [l, out] of [[a0, -1], [a1, 1]]) {
    sh.turned("rust", at(l - out * 0.03), at(l), [[0, ROLL - 0.001], [0, ROLL], [1, ROLL], [1, ROLL - 0.006]], 20);
    sh.turned("split", at(l - out * 0.004), at(l - out * 0.003), [[0, ROLL - 0.004], [1, 0]], 20);
    // The gudgeon has wings that are let into the wood.
    for (let i = 0; i < 2; i++) sh.cut("cast", "l", order(l - out * 0.012, l + out * (0.003 + i * 0.001)), spoke((i * PI) / 2 + 0.3, 0.07, 0.006));
    sh.turned("cast", at(l - out * 0.004), at(l + out * 0.008), [[0, 0.034], [1, 0.03], [1, 0.02]], 12);
  }
  ends(sh);
  put(sh, "rollWood");
  const seen = new Set();
  const live = rollAt.map((s) => { const name = wooden.includes(s) ? "rollWood" : "roll", m = seen.has(name) ? twin(name) : moving[name]; seen.add(name); m.position.x = s; return m; });
  const lineShafts = shafts.map(([from, to], i) => {
    const way = drives.rolls.l, t = inHall([0, way, SHAFT]);
    t.rod("worn", [from, way, SHAFT], [to, way, SHAFT], 0.021, 0.021, 12);
    for (const s of rollAt) if (s > from && s < to) cog(t, "s", 0.056, 0.032, 12, [s - 0.062, way, SHAFT], 0.3).turned("cast", [s - 0.1, way, SHAFT], [s - 0.078, way, SHAFT], [[0, 0.021], [0, 0.033], [1, 0.033], [1, 0.021]], 9);
    if (i === 1) cog(t, "s", 0.056, 0.05, 13, [drives.rolls.s + 0.24, way, SHAFT]);
    // Lengths of shaft are joined by a pair of flanges.
    for (let s = from + 3.95; s < to - 1; s += 4.4) if (rollAt.every((x) => abs(s - x + 0.08) > 0.1)) t.turned("cast", [s - 0.05, way, SHAFT], [s + 0.05, way, SHAFT], [[0, 0.021], [0, 0.032], [0.38, 0.034], [0.4, 0.055], [0.6, 0.055], [0.62, 0.034], [1, 0.032], [1, 0.021]], 16).circle("iron", [s + 0.01, way, SHAFT], [1, 0, 0], 0.044, 4, 0.007, 1);
    return put(t, "rollShaft" + i);
  });
  // The pulleys on which the belts from the line shaft come down.
  const driven = (name, extra) => { const d = drives[name], t = inHall([d.s, d.l, d.z]); pulley(t, "s", d.r, 0.16, { at: [d.s, d.l, d.z], paint: "castRed" }); extra(t, d); return put(t, name + "Pulley"); };
  const collar = (t, s, l, z, r) => t.turned("cast", [s - 0.012, l, z], [s + 0.012, l, z], [[0, r], [0, r * 1.6], [1, r * 1.6], [1, r]], 12);
  const rollPulley = driven("rolls", (t, d) => { t.rod("worn", [d.s - 0.24, d.l, d.z], [d.s + 0.44, d.l, d.z], 0.024); cog(t, "s", 0.056, 0.05, 13, [d.s + 0.24, d.l, d.z]); collar(t, d.s + 0.3, d.l, d.z, 0.024); collar(t, d.s - 0.215, d.l, d.z, 0.024); });
  // The shaft at the edger turns its arbor and both lower rolls by bevel wheels, and in a case the green rolls.
  const PINION = 0.05, WHEEL = 0.083;
  const edgePulley = driven("edger", (t, d) => {
    t.rod("worn", [d.s - 0.72, d.l, d.z], [FEED[1] + 0.2, d.l, d.z], 0.028);
    cog(t, "s", 0.075, 0.045, 14, [ARBOR - 0.075, d.l, d.z], 0.3);
    for (const s of FEED) cog(t, "s", PINION, 0.034, 10, [s - WHEEL + 0.004, d.l, d.z], 0.35);
    collar(t, d.s - 0.52, d.l, d.z, 0.028); collar(t, FEED[1] + 0.19, d.l, d.z, 0.028);
  });
  // Beside the fast pulley of the planer runs a loose one, for when it stands.
  const planePulley = driven("planer", (t, d) => { t.rod("worn", [d.s - 0.42, d.l, d.z], [rolls.dry[0] + 0.02, d.l, d.z], 0.028); pulley(t, "s", d.r - 0.003, 0.15, { at: [d.s - 0.168, d.l, d.z], paint: "castRed" }); collar(t, d.s - 0.265, d.l, d.z, 0.028); });

  yield;
  // --- Edger: arbor, the fixed saw, the one that moves, and the feed rolls. ---
  const za = drives.edger.z, er = 0.265;
  sh = inHall([ARBOR, 0, za]);
  sh.rod("worn", [ARBOR, 0.8, za], [ARBOR, 2.6, za], 0.034, 0.034, 20);
  sh.block("worn", [ARBOR - 0.007, ARBOR + 0.007], [1.12, 2.41], [za + 0.03, za + 0.04], 0.002); // the key on which the other saw slides
  cog(sh, "l", 0.075, 0.045, 14, [ARBOR, drives.edger.l + 0.075, za], -0.3);
  const disk = (t, l) => t.cut("blade", "l", [l - 0.0025, l + 0.0025], toothed(er, 26, er * 0.08).map(([x, y]) => [ARBOR + x, za + y]), { edge: "bright" });
  disk(sh, edger.guide);
  sh.turned("castRed", [ARBOR, edger.guide - 0.055, za], [ARBOR, edger.guide - 0.002, za], [[0, 0.036], [0, 0.05], [0.55, 0.052], [0.6, 0.084], [1, 0.088]], 24).turned("castRed", [ARBOR, edger.guide + 0.0025, za], [ARBOR, edger.guide + 0.012, za], [[0, 0.088], [0.7, 0.085], [1, 0.08], [1, 0.034]], 24);
  sh.circle("worn", [ARBOR, edger.guide + 0.012, za], [0, 1, 0], 0.062, 6, 0.008, 0.7).circle("worn", [ARBOR, edger.guide - 0.023, za], [0, -1, 0], 0.067, 6, 0.008, 1);
  const edgeArbor = put(sh, "edgeArbor");
  sh = inHall([ARBOR, 0, za]);
  disk(sh, 0);
  sh.turned("castRed", [ARBOR, -0.024, za], [ARBOR, -0.0025, za], [[0, 0.036], [0, 0.08], [0.4, 0.086], [1, 0.088]], 24);
  sh.turned("castRed", [ARBOR, 0.0025, za], [ARBOR, 0.12, za], [[0, 0.088], [0.12, 0.085], [0.16, 0.054], [0.5, 0.052], [0.5, 0.044], [0.78, 0.044], [0.78, 0.066], [0.98, 0.066], [1, 0.062], [1, 0.036]], 24);
  sh.circle("worn", [ARBOR, 0.0165, za], [0, 1, 0], 0.068, 6, 0.008, 0.8).studs("worn", [[ARBOR, 0.105, za + 0.066]], [0, 0, 1], 0.009, 1);
  const edgeSaw = put(sh, "edgeSaw");
  // The fork that shifts it, on two bars below.
  sh = inHall();
  sh.block("castGreen", [ARBOR - 0.135, ARBOR + 0.135], [0.05, 0.11], [0.445, 0.466], 0.004);
  for (const x of both) sh.turned("castGreen", [ARBOR + x * 0.1, 0.035, 0.455], [ARBOR + x * 0.1, 0.125, 0.455], [[0, 0.013], [0, 0.022], [1, 0.022], [1, 0.013]], 12);
  sh.cut("castGreen", "l", [0.067, 0.089], [[ARBOR - 0.075, 0.46], [ARBOR + 0.075, 0.46], [ARBOR + 0.07, 0.63], [ARBOR + 0.06, 0.655], [ARBOR + 0.047, 0.63], ...bent(ARBOR, za, 0, 0.047, 0, -PI, 8).slice(0, 9), [ARBOR - 0.047, 0.63], [ARBOR - 0.06, 0.655], [ARBOR - 0.07, 0.63]], { bevel: 0.003 });
  timber(sh, "castGreen", [ARBOR - 0.12, 0.08, 0.455], [edger.s - 0.405, 0.08, 0.455], 0.03, 0.012);
  const fork = put(sh, "edgeFork");
  // Lower rolls, that drive, and upper ones that press by the weights on their stems.
  const f0 = FEED[0];
  sh = inHall([f0, 0, za]);
  fluted(sh, "bright", f0, za, UNDER - 0.001, [r0 - 0.03, CHEEKS[1] - 0.03], 20, 0.007);
  sh.rod("worn", [f0, 0.79, za], [f0, 2.55, za], 0.024, 0.024, 12);
  cog(sh, "l", WHEEL, 0.026, 17, [f0, drives.edger.l + PINION + 0.006, za], -0.22);
  put(sh, "feedUnder");
  sh = inHall([f0, 0, 0]);
  fluted(sh, "bright", f0, 0, OVER, [r0, 2.42], 16, 0.01);
  sh.rod("worn", [f0, CHEEKS[0] - 0.05, 0], [f0, 2.53, 0], 0.022, 0.022, 12);
  put(sh, "feed0");
  sh = inHall([f0, 0, 0]);
  for (const [i, l] of CHEEKS.entries()) {
    const out = i ? 1 : -1;
    sh.block("castGreen", [f0 - 0.054, f0 + 0.054], [l - 0.036, l + 0.036], [-0.05, 0.056], 0.006);
    for (const y of both) sh.block("castGreen", [f0 - 0.071, f0 + 0.071], [l + y * 0.0375, l + y * 0.047], [-0.042, 0.048], 0.003);
    boss(sh, "castGreen", [f0, l + out * 0.046, 0], out, 0.0225, 0.02, 0);
    sh.rod("bright", [f0, l, 0.05], [f0, l, 0.665], 0.0115, 0.0115, 10).turned("castGreen", [f0, l, 0.485], [f0, l, 0.51], [[0, 0.012], [0, 0.046], [1, 0.046], [1, 0.012]], 16);
    // Slotted weights and a nut over them.
    for (let k = 0; k < 4; k++) { const z = 0.512 + k * 0.029, r = k < 3 ? 0.06 : 0.047; sh.turned("iron", [f0, l, z], [f0, l, z + 0.0285], [[0, r - 0.003], [0.06, r], [1, r], [1, 0.012]], 18).box("soot", [f0 - 0.004, f0 + 0.004], [l + 0.016, l + r + 0.0006], [z + 0.003, z + 0.0289]); }
    sh.studs("iron", [[f0, l, 0.632]], [0, 0, 1], 0.02, 0.9);
  }
  put(sh, "feedBox");
  const pair = (name) => { const b = twin(name); b.position.x += FEED[1] - f0; return [moving[name], b]; };
  const feeders = pair("feed0"), feedBoxes = pair("feedBox"), unders = pair("feedUnder");
  // The feed lever on the side frame: down lets the rolls fall.
  const fe = [edger.s - 0.62, 2.6, 1.0];
  sh = inHall(fe);
  sh.cut("bright", "l", [2.594, 2.606], [[fe[0] - 0.024, fe[2] - 0.05], [fe[0] + 0.024, fe[2] - 0.05], [fe[0] + 0.03, fe[2]], [fe[0] + 0.016, fe[2] + 0.36], [fe[0] - 0.016, fe[2] + 0.36], [fe[0] - 0.03, fe[2]]], { bevel: 0.002 }).turned("brass", [fe[0], 2.585, fe[2]], [fe[0], 2.62, fe[2]], [[0, 0.03], [1, 0.024]], 14, 1);
  sh.block("worn", [fe[0] - 0.014, fe[0] + 0.014], [2.572, 2.594], [fe[2] + 0.17, fe[2] + 0.23], 0.003).pipe("worn", [[fe[0], 2.61, fe[2] + 0.2], [fe[0] - 0.022, 2.612, fe[2] + 0.34], [fe[0] - 0.034, 2.612, fe[2] + 0.42]], 0.005, { n: 6 });
  sh.turned("brass", [fe[0], 2.6, fe[2] + 0.335], [fe[0], 2.6, fe[2] + 0.36], [[0, 0.019], [1, 0.017]], 14, 1);
  grip(sh, [fe[0], 2.6, fe[2] + 0.34], [fe[0], 2.6, fe[2] + 0.52], 0.02);
  const feedLever = put(sh, "feedLever");
  grab("edge", feedLever, [fe[0], 2.6, fe[2] + 0.32], [0.15, 0.15, 0.46]);
  // The gauge: a brass rule on the beam, and a pointer that shifts the saw as it slides.
  const gz = 1.2, gs = edger.s - 0.36;
  label(drawing(1024, 96, (c) => {
    c.fillStyle = "#b98f3f"; c.fillRect(0, 0, 1024, 96);
    c.fillStyle = c.strokeStyle = "#1d1610"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 3;
    const x = (v) => 1024 - ((v * inch + 0.04) / (24 * inch + 0.08)) * 1024; // read from the west, where south is on the right
    for (let v = 0; v <= 24; v++) { const wide = widths.includes(v); c.beginPath(); c.moveTo(x(v), 0); c.lineTo(x(v), wide ? 34 : 18); c.stroke(); if (wide && v !== 3) { c.font = "bold 40px Georgia, serif"; c.fillText(v, x(v), 64); } }
  }), [gs - 0.0855, edger.guide + 12 * inch, gz + 0.035], [0, -1, 0], [0.5, 0, 0.866], 24 * inch + 0.08, 0.062);
  sh = inHall([gs, 0, gz]);
  sh.block("brass", [gs - 0.07, gs + 0.06], [-0.035, 0.035], [gz + 0.075, gz + 0.1], 0.006).block("brass", [gs + 0.0, gs + 0.06], [-0.035, 0.035], [gz + 0.02, gz + 0.09], 0.006);
  sh.cut("brass", "z", [gz + 0.076, gz + 0.082], [[gs - 0.07, -0.012], [gs - 0.07, 0.012], [gs - 0.115, 0]]).turned("brass", [gs + 0.02, 0, gz + 0.095], [gs + 0.02, 0, gz + 0.13], [[0, 0.018], [0.3, 0.012], [1, 0.01]], 12);
  sh.ball("walnut", [gs + 0.02, 0, gz + 0.155], 0.03, 9);
  // A thumb screw holds it where it is set.
  sh.rod("brass", [gs + 0.06, 0, gz + 0.05], [gs + 0.085, 0, gz + 0.05], 0.007, 0.007, 8).cut("brass", "s", [gs + 0.083, gs + 0.089], bar([-0.014, gz + 0.05], [0.014, gz + 0.05], 0.009)).studs("worn", both.map((x) => [gs - 0.045, x * 0.024, gz + 0.1]), [0, 0, 1], 0.005, 0.5);
  const pointer = put(sh, "pointer");
  grab("width", pointer, [gs, 0, gz + 0.12], [0.24, 0.2, 0.2]);

  yield;
  // --- Swing saw: a frame of ash in iron straps, its saw below, a guard and a handle. ---
  const w = drives.swing, foot3 = w.z - swingArm, armS = [w.s + 0.12, w.s + 0.44];
  sh = inHall([w.s, w.l, w.z]);
  for (const s of armS) {
    sh.shade = s === armS[0] ? 1 : 0.9;
    sh.block("ash", [s - 0.034, s + 0.034], [w.l - 0.05, w.l + 0.05], [foot3 + 0.06, w.z - 0.05], 0.01);
    sh.shade = 1;
    // Straps on both faces of the leg hold the eye above and the box of the arbor below.
    for (const [z, way, r] of [[w.z, -1, 0.05], [foot3, 1, 0.045]]) {
      for (const x of both) sh.cut("cast", "s", [s + x * 0.034, s + x * 0.041], bar([w.l, z], [w.l, z + way * 0.34], r + 0.006, 0.03)).studs("iron", [0.13, 0.22, 0.31].map((y) => [s + x * 0.041, w.l, z + way * y]), [x, 0, 0], 0.011, 0.9);
      sh.turned("cast", [s - 0.05, w.l, z], [s + 0.05, w.l, z], [[0, 0.026], [0, r - 0.004], [0.1, r], [0.9, r], [1, r - 0.004], [1, 0.026]], 18);
      sh.block("cast", [s - 0.034, s + 0.034], [w.l - 0.032, w.l + 0.032], [z + way * 0.03, z + way * 0.062], 0.004);
    }
    sh.turned("brass", [s, w.l, foot3 + 0.04], [s, w.l, foot3 + 0.06], [[0, 0.01], [1, 0.008]], 8, 3);
  }
  // Rails with their tenons through the legs, and tie rods crossed behind the belt.
  for (const z of [w.z - 0.4, w.z - 0.83, w.z - 1.5, foot3 + 0.5]) {
    sh.shade = 0.92;
    sh.block("ash", armS, [w.l - 0.033, w.l + 0.033], [z - 0.045, z + 0.045], 0.007);
    sh.shade = 1.1;
    for (const [s, out] of [[armS[0], -1], [armS[1], 1]]) sh.block("split", [s + out * 0.03, s + out * 0.043], [w.l - 0.013, w.l + 0.013], [z - 0.034, z + 0.034], 0.002);
    sh.shade = 1;
  }
  for (const [x, y] of [[0, 1], [1, 0]]) { const l = w.l - 0.043 - x * 0.012; sh.rod("cast", [armS[x], l, w.z - 0.86], [armS[y], l, w.z - 1.47], 0.007, 0.007, 7, 0); for (const [s, z] of [[armS[x], w.z - 0.86], [armS[y], w.z - 1.47]]) sh.rod("cast", [s, w.l - 0.03, z], [s, l - 0.012, z], 0.012, 0.012, 8); }
  // The eye for the cord of the counterweight.
  sh.rod("rust", [w.s + 0.12, w.l + 0.036, w.z - 0.83], [w.s + 0.12, w.l - 0.05, w.z - 0.83], 0.007, 0.007, 8).ring("rust", [w.s + 0.12, w.l - 0.062, w.z - 0.83], [1, 0, 0], 0.015, 0.005, 12, 5);
  // Guard over the upper half of the saw: sheet iron with a beaded edge, on a bracket from the leg.
  const gc = foot3 + 0.02, gr = CROSS + 0.045, ga = bent(w.l, gc, 0, gr, 0.1, PI - 0.1, 18).slice(0, 19);
  sh.cut("cast", "s", [w.s - 0.052, w.s - 0.047], ga).cut("cast", "s", [w.s - 0.052, w.s + 0.05], bent(w.l, gc, gr - 0.005, 0.005, 0.1, PI - 0.1, 18));
  sh.pipe("cast", ga.map(([l, z]) => [w.s + 0.05, w.l + (l - w.l) * 0.995, gc + (z - gc) * 0.995]), 0.006, { bend: 0.004, n: 5 });
  sh.pipe("cast", [[w.s - 0.05, ga[0][0], ga[0][1]], [w.s - 0.05, ga.at(-1)[0], ga.at(-1)[1]]], 0.006, { n: 5 });
  sh.studs("cast", Array.from({ length: 11 }, (_, i) => { const v = 0.22 + ((PI - 0.44) * i) / 10; return [w.s - 0.052, w.l + (gr - 0.025) * cos(v), gc + (gr - 0.025) * sin(v)]; }), [-1, 0, 0], 0.007, 0.5);
  sh.cut("cast", "l", [w.l - 0.018, w.l + 0.018], [[-0.052, -0.001], [0.05, -0.001], [0.087, -0.075], [0.087, 0.075], [0.05, 0.007], [-0.052, 0.007]].map(([x, y]) => [w.s + x, gc + gr + y]));
  // The handle toward the trimmer.
  sh.pipe("worn", [[armS[0], w.l + 0.05, foot3 + 0.4], [w.s + 0.0, w.l + 0.42, foot3 + 0.44], [w.s - 0.1, w.l + 0.6, foot3 + 0.27]], 0.014, { bend: 0.12 });
  sh.block("cast", [armS[0] - 0.045, armS[0] + 0.02], [w.l + 0.048, w.l + 0.058], [foot3 + 0.35, foot3 + 0.45], 0.003).studs("iron", [foot3 + 0.365, foot3 + 0.435].map((z) => [armS[0], w.l + 0.058, z]), [0, 1, 0], 0.01, 0.9);
  sh.turned("brass", [w.s - 0.089, w.l + 0.58, foot3 + 0.289], [w.s - 0.1, w.l + 0.6, foot3 + 0.27], [[0, 0.02], [1, 0.018]], 12, 1);
  grip(sh, [w.s - 0.094, w.l + 0.589, foot3 + 0.28], [w.s - 0.16, w.l + 0.71, foot3 + 0.168], 0.02);
  const hanging = put(sh, "swing");
  grab("pull", hanging, [w.s - 0.08, w.l + 0.55, foot3 + 0.28], [0.24, 0.5, 0.3]);
  // Inside the frame turn the saw, its pulley and the belt from above. Its teeth are for
  // cutting across: small points, all alike to either side.
  sh = inHall([w.s, w.l, foot3]);
  const teeth = Array.from({ length: 144 }, (_, i) => { const u = (i * TAU) / 144, q = CROSS * (i % 2 ? 0.962 : 1); return [w.l + q * cos(u), foot3 + q * sin(u)]; });
  sh.cut("blade", "s", [w.s - 0.003, w.s + 0.003], teeth, { edge: "bright" });
  sh.turned("castRed", [w.s - 0.026, w.l, foot3], [w.s + 0.026, w.l, foot3], [[0, 0.03], [0.1, 0.058], [0.4, 0.062], [0.6, 0.062], [0.9, 0.058], [1, 0.03]], 24).rod("bright", [w.s - 0.05, w.l, foot3], [armS[1] + 0.075, w.l, foot3], 0.024, 0.024, 14);
  sh.studs("iron", [[w.s - 0.027, w.l, foot3]], [-1, 0, 0], 0.036, 0.6).circle("worn", [w.s - 0.021, w.l, foot3], [-1, 0, 0], 0.048, 2, 0.006, 0.8);
  pulley(sh, "s", 0.07, 0.11, { at: [w.s + 0.28, w.l, foot3], arms: 0, hub: 0.056 });
  for (const s of [w.s + 0.19, w.s + 0.37]) collar(sh, s, w.l, foot3, 0.024);
  const crosscut = put(sh, "crosscut", hanging);
  crosscut.position.set(0, foot3 - w.z, 0);
  const swingPulley = driven("swing", (t, d) => { t.rod("worn", [d.s - 0.42, d.l, d.z], [d.s + 0.72, d.l, d.z], 0.027); pulley(t, "s", 0.17, 0.11, { at: [d.s + 0.28, d.l, d.z], paint: "castRed" }); pulley(t, "s", d.r - 0.004, 0.13, { at: [d.s - 0.155, d.l, d.z], paint: "castRed" }); });
  sh = inHall([w.s, w.l, w.z]);
  for (const x of both) timber(sh, "belt", [w.s + 0.28, w.l + x * 0.173, w.z], [w.s + 0.28, w.l + x * 0.073, foot3], 0.09, 0.006, [1, 0, 0]);
  sh.cut("belt", "s", [w.s + 0.235, w.s + 0.325], bent(w.l, w.z, 0.1705, 0.006, 0, PI, 14)).cut("belt", "s", [w.s + 0.235, w.s + 0.325], bent(w.l, foot3, 0.0705, 0.006, PI, TAU, 10));
  const hangBelt = put(sh, "swingBelt", hanging);
  hangBelt.position.set(0, 0, 0);
  // Counterweight on its rope, behind.
  sh = inHall([w.s + 0.12, -0.69, 0]);
  sh.turned("iron", [w.s + 0.12, -0.69, -0.36], [w.s + 0.12, -0.69, -0.06], [[0, 0], [0, 0.072], [0.05, 0.085], [0.32, 0.085], [0.32, 0.077], [0.34, 0.077], [0.34, 0.085], [0.65, 0.085], [0.65, 0.077], [0.67, 0.077], [0.67, 0.085], [0.95, 0.085], [1, 0.072], [1, 0]], 22).ring("rust", [w.s + 0.12, -0.69, -0.04], [1, 0, 0], 0.02, 0.006, 14, 5).pipe("rope", [[w.s + 0.12, -0.69, -0.02], [w.s + 0.12, -0.69, 0.01]], 0.01, { n: 6 });
  const weight = put(sh, "weight");
  sh = inHall([w.s + 0.12, 0, 0]);
  sh.rod("rope", [w.s + 0.12, 0, 0], [w.s + 0.12, 1, 0], 0.009, 0.009, 6, 0);
  const weightLine = put(sh, "weightLine"), weightDrop = weightLine.clone(false);
  group.add(weightDrop);
  // The length stop on its rail: a shoe with a pin, and the arm across the rolls.
  sh = inHall();
  const lb = r1 + 0.16;
  sh.cut("castRed", "s", [-0.09, 0.03], [[lb - 0.03, rolls.z - 0.09], [lb - 0.018, rolls.z - 0.09], [lb - 0.018, rolls.z - 0.018], [lb + 0.018, rolls.z - 0.018], [lb + 0.018, rolls.z - 0.09], [lb + 0.03, rolls.z - 0.09], [lb + 0.03, rolls.z + 0.004], [lb - 0.03, rolls.z + 0.004]], { bevel: 0.003 });
  for (const x of [-0.024, 0.045]) sh.cut("castRed", "s", [x, x + 0.02], [[lb - 0.03, rolls.z - 0.01], [lb + 0.03, rolls.z - 0.01], [lb + 0.022, rolls.z + 0.062], [lb + 0.012, rolls.z + 0.076], [lb - 0.012, rolls.z + 0.076], [lb - 0.022, rolls.z + 0.062]], { bevel: 0.002 });
  sh.block("castRed", [0.02, 0.065], [lb - 0.03, lb + 0.03], [rolls.z - 0.012, rolls.z + 0.004], 0.002).rod("bright", [-0.034, lb, rolls.z + 0.055], [0.075, lb, rolls.z + 0.055], 0.009, 0.009, 10);
  sh.rod("bright", [-0.035, lb + 0.03, rolls.z - 0.05], [-0.035, lb + 0.052, rolls.z - 0.05], 0.007, 0.007, 8).ring("bright", [-0.035, lb + 0.066, rolls.z - 0.05], [1, 0, 0], 0.016, 0.0035, 14, 5);
  const halt = put(sh, "halt");
  // The arm tips up on its pin, or what has been cut could not go on.
  sh = inHall([0, lb, rolls.z + 0.055]);
  sh.block("castRed", [0.0, 0.03], [r1 - 0.42, lb + 0.022], [rolls.z + 0.012, rolls.z + 0.098], 0.006).block("castRed", [0.028, 0.042], [r1 - 0.4, lb], [rolls.z + 0.045, rolls.z + 0.067], 0.004).block("worn", [-0.004, 0.001], [r1 - 0.415, r1 - 0.12], [rolls.z + 0.016, rolls.z + 0.094], 0.002);
  const haltArm = put(sh, "haltArm", halt);
  haltArm.position.set(0.004, rolls.z + 0.055, -lb);
  // Feet along the rail, painted on a board so that they can be read from the lever.
  label(drawing(4096, 80, (c) => {
    c.fillStyle = "#cfc2a2"; c.fillRect(0, 0, 4096, 80); c.fillStyle = c.strokeStyle = "#2a211a"; c.textAlign = "center"; c.textBaseline = "middle";
    const x = (v) => 4096 - ((v - f7) / (f25 - f7)) * 4096; // read from the north, where east is on the left
    for (let v = 15; v <= 49; v++) { const n = v / 2; c.lineWidth = v % 2 ? 2 : 4; c.beginPath(); c.moveTo(x(n), 0); c.lineTo(x(n), v % 2 ? 12 : 22); c.stroke(); if (v % 2 === 0) { c.font = `bold ${lengths.includes(n) ? 50 : 34}px Georgia, serif`; c.fillText(n, x(n), 52); } }
  }), [swing.s + ((f7 + f25) / 2) * foot, RAILS[1] + 0.0932, SHAFT - 0.126], [-1, 0, 0], [0, 0, 1], (f25 - f7) * foot, high);
  const lengthDial = clock("length", [42.62, 2.42, 1.22], [-1, 0, 0], [0, -0.4, 0.9165], 0.15, lengths, "FEET");
  sh = inHall([...RUN, 0.86]);
  sh.cut("bright", "l", [RUN[1] - 0.006, RUN[1] + 0.006], [[RUN[0] - 0.022, 0.82], [RUN[0] + 0.022, 0.82], [RUN[0] + 0.028, 0.86], [RUN[0] + 0.013, 1.2], [RUN[0] - 0.013, 1.2], [RUN[0] - 0.028, 0.86]], { bevel: 0.002 });
  sh.turned("brass", [...RUN, 1.17], [...RUN, 1.195], [[0, 0.02], [1, 0.018]], 14, 1);
  grip(sh, [...RUN, 1.18], [...RUN, 1.37], 0.021);
  const runLever = put(sh, "runLever");
  grab("run", runLever, [...RUN, 1.18], [0.16, 0.16, 0.44]);

  yield;
  // --- Planer. Its head slides on four posts as a whole, so that it clears whatever comes:
  // rolls, knives and hood. z counts from the top of the board. ---
  sh = inHall([KNIFE, 0, 0]);
  sh.cut("bright", "l", [r0, 2.39], rect(KNIFE - 0.05, KNIFE + 0.05, -0.05, 0.05), { bevel: 0.006 }).rod("bright", [KNIFE, drives.planer.l - 0.03, 0], [KNIFE, 2.485, 0], 0.028, 0.028, 14);
  for (const y of both) {
    // Two knives, each under its row of bolts, with the edge ground to a bevel.
    const k = (x, z) => [KNIFE + y * x, y * z];
    sh.cut("blade", "l", [r0 + 0.01, 2.38], [k(-0.03, 0.05), k(0.05, 0.05), k(0.0625, 0.058), k(-0.03, 0.058)], { edge: "bright" });
    sh.studs("iron", Array.from({ length: 9 }, (_, i) => [KNIFE + y * 0.004, mix(r0 + 0.08, 2.31, i / 8), y * 0.058]), [0, 0, y], 0.012, 0.8);
  }
  const cutter = put(sh, "cutter"), [q0, q1] = PRESS, P = planer.s;
  sh = inHall([q0, 0, 0]);
  fluted(sh, "bright", q0, 0, 0.066, [r0, 2.4], 18, 0.006);
  sh.rod("worn", [q0, CHEEKS[0] - 0.03, 0], [q0, CHEEKS[1] + 0.026, 0], 0.024, 0.024, 12);
  put(sh, "press0");
  sh = inHall([q1, 0, 0]);
  sh.rod("bright", [q1, r0, 0], [q1, 2.4, 0], 0.066, 0.066, 24).rod("worn", [q1, CHEEKS[0] - 0.03, 0], [q1, CHEEKS[1] + 0.026, 0], 0.024, 0.024, 12);
  const pressers = [moving.press0, put(sh, "press1")];
  // The head: two side plates with their boxes, chip breaker, pressure bar, hood and spout.
  sh = inHall();
  CHEEKS.forEach((l, i) => {
    const out = i ? 1 : -1;
    sh.cut("castGreen", "l", [l - 0.02, l + 0.02], [[P - 0.535, 0.002], [P + 0.535, 0.002], [P + 0.535, 0.12], [q1 + 0.05, 0.135], [KNIFE + 0.12, 0.14], [KNIFE + 0.07, 0.165], [KNIFE - 0.07, 0.165], [KNIFE - 0.12, 0.14], [q0 - 0.05, 0.135], [P - 0.535, 0.12]], { bevel: 0.005 });
    for (const s of [P - 0.535, P + 0.535]) sh.block("castGreen", [s - 0.012, s + 0.012], [l - 0.036, l + 0.036], [0.002, 0.12], 0.004);
    for (const s of PRESS) {
      boss(sh, "castGreen", [s, l + out * 0.018, 0.066], out, 0.024, i ? 0.01 : 0.024, i ? 0 : 2);
      // A coil spring over each box holds the roll to the board.
      const coil = Array.from({ length: 28 }, (_, k) => { const u = (k * TAU) / 7; return [s + 0.021 * cos(u), l + 0.021 * sin(u), 0.142 + k * 0.0028]; });
      sh.pipe("oiled", coil, 0.0045, { bend: 0.00001, n: 5 }).rod("bright", [s, l, 0.13], [s, l, 0.25], 0.008, 0.008, 8).turned("castGreen", [s, l, 0.218], [s, l, 0.228], [[0, 0.009], [0, 0.03], [1, 0.028], [1, 0.009]], 12).studs("iron", [[s, l, 0.228]], [0, 0, 1], 0.014, 0.9);
    }
    boss(sh, "castGreen", [KNIFE, l + out * 0.018, 0.085], out, 0.03, i ? 0.01 : 0.03, i ? 0 : 4);
    if (!i) sh.turned("brass", [KNIFE, l, 0.16], [KNIFE, l, 0.215], [[0, 0.007], [0.35, 0.007], [0.4, 0.017], [0.9, 0.019], [1, 0.012]], 10, 3);
    // The nut of the screw.
    sh.block("castGreen", [SCREW - 0.04, SCREW + 0.04], [l - 0.032, l + 0.032], [0.115, 0.2], 0.006).turned("bronze", [SCREW, l, 0.2], [SCREW, l, 0.214], [[0, 0.027], [1, 0.024], [1, 0.015]], 12);
    if (i) sh.cut("brass", "l", [l + 0.036, l + 0.039], [[P - 0.545, 0.142], [P - 0.53, 0.134], [P - 0.53, 0.15]]).block("brass", [P - 0.547, P - 0.523], [l + 0.03, l + 0.037], [0.1, 0.15], 0.002);
  });
  const across = [CHEEKS[0] + 0.018, CHEEKS[1] - 0.018];
  sh.cut("castGreen", "l", across, [[KNIFE - 0.195, 0.16], [KNIFE - 0.205, 0.09], [KNIFE - 0.18, 0.012], [KNIFE - 0.15, 0.003], [KNIFE - 0.098, 0.003], [KNIFE - 0.106, 0.028], [KNIFE - 0.15, 0.09], [KNIFE - 0.16, 0.16]], { bevel: 0.003 });
  sh.cut("castGreen", "l", across, [[KNIFE + 0.098, 0.003], [KNIFE + 0.14, 0.003], [KNIFE + 0.15, 0.018], [KNIFE + 0.14, 0.12], [KNIFE + 0.12, 0.12], [KNIFE + 0.106, 0.028]], { bevel: 0.002 });
  sh.studs("iron", [1.15, 1.5, 1.85, 2.2].map((l) => [KNIFE + 0.145, l, 0.07]), [1, 0, 0], 0.012, 0.9);
  sh.cut("tin", "l", across, bent(KNIFE, 0.13, 0.175, 0.005, -0.05, PI + 0.05, 16, 0.86));
  for (const l of [across[0] + 0.03, 1.7, across[1] - 0.03]) { sh.cut("cast", "l", [l - 0.014, l + 0.014], bent(KNIFE, 0.13, 0.18, 0.004, -0.04, PI + 0.04, 14, 0.86)); for (let k = 0; k < 6; k++) { const u = 0.25 + (k * (PI - 0.5)) / 5; sh.studs("cast", [[KNIFE + 0.184 * cos(u), l, 0.13 + 0.184 * 0.86 * sin(u)]], [cos(u), 0, sin(u)], 0.007, 0.5); } }
  sh.cut("tin", "l", [across[0], across[0] + 0.004], bent(KNIFE, 0.13, 0, 0.177, 0, PI, 16, 0.86).slice(0, 17));
  // The spout goes out over the north side and down into the chute, as deep as the head can rise.
  const [x0, x1, y0, y1] = [KNIFE - 0.115, KNIFE + 0.115, 2.548, 2.606];
  sh.cut("tin", "s", [x0, x1], [[2.4, 0.172], [y0, 0.172], [y0, -0.29], [y1, -0.29], [y1, 0.22], [2.54, 0.276], [2.4, 0.276]]);
  sh.block("cast", [x0 - 0.003, x1 + 0.003], [y0 - 0.002, y1 + 0.003], [0.15, 0.17], 0.002);
  // South of it stands the case in which the upright shaft turns the knives.
  gearCase(sh, "castGreen", [KNIFE - 0.07, KNIFE + 0.07], [drives.planer.l - 0.07, CHEEKS[0] - 0.05], [0.02, 0.17]);
  sh.turned("castGreen", [KNIFE, drives.planer.l, 0.168], [KNIFE, drives.planer.l, 0.2], [[0, 0.036], [0.6, 0.028], [1, 0.026], [1, 0.016]], 14);
  const planeHead = put(sh, "planeHead");
  // Below the bed two rolls that drive, geared together on the north side.
  const zb = rolls.z - BED, gl = CHEEKS[1] + 0.048;
  const wheelOf = (t, s, z, r, n) => {
    cog(t, "l", r, 0.022, n, [s, gl, z]);
    t.shade = 0.6;
    t.turned("oiled", [s, gl + 0.0108, z], [s, gl + 0.0112, z], [[0, r * 0.76], [1, r * 0.3]], 20);
    t.shade = 1;
    t.turned("cast", [s, gl - 0.013, z], [s, gl + 0.016, z], [[0, r * 0.32], [1, r * 0.3], [1, 0]], 18);
    for (let i = 0; i < 5; i++) { const u = (i * TAU) / 5 + 0.5; timber(t, "cast", [s + r * 0.26 * cos(u), gl + 0.0105, z + r * 0.26 * sin(u)], [s + r * 0.77 * cos(u), gl + 0.0105, z + r * 0.77 * sin(u)], 0.006, r * 0.14); }
  };
  sh = inHall([q0, 0, zb]);
  sh.rod("bright", [q0, across[0] + 0.01, zb], [q0, across[1] - 0.01, zb], BED - 0.001, BED - 0.001, 24).rod("worn", [q0, CHEEKS[0] - 0.05, zb], [q0, gl + 0.02, zb], 0.024, 0.024, 12);
  wheelOf(sh, q0, zb, TRAIN.r, 26);
  put(sh, "bedRoll");
  const bedRolls = [moving.bedRoll, twin("bedRoll")];
  bedRolls[1].position.x += q1 - q0;
  sh = inHall([KNIFE, 0, TRAIN.z]);
  wheelOf(sh, KNIFE, TRAIN.z, TRAIN.r, 26);
  sh.rod("bright", [KNIFE, CHEEKS[0] - 0.03, TRAIN.z], [KNIFE, gl + 0.015, TRAIN.z], 0.018, 0.018, 12);
  const bedGear = put(sh, "bedGear");
  // Two small ones to the west, so that both rolls go the same way.
  const west = atan2(zb - TRAIN.z, q0 - KNIFE), east = atan2(zb - TRAIN.z, q1 - KNIFE);
  const [i0, i1] = [TRAIN.r + TRAIN.idle, TRAIN.r + TRAIN.idle * 3 - 0.001].map((k) => [KNIFE + k * cos(west), TRAIN.z + k * sin(west)]);
  sh = inHall([i0[0], 0, i0[1]]);
  wheelOf(sh, ...i0, TRAIN.idle, 18);
  sh.rod("bright", [i0[0], CHEEKS[1], i0[1]], [i0[0], gl + 0.02, i0[1]], 0.014, 0.014, 10);
  put(sh, "bedIdle");
  const idles = [moving.bedIdle, twin("bedIdle")];
  idles[1].position.x += i1[0] - i0[0];
  idles[1].position.y += i1[1] - i0[1];
  // The turn of a wheel of n2 teeth in the direction way from one of n1 that has turned by t1, so that tooth meets gap.
  const meets = (n1, t1, way, n2) => way + PI - (PI - (way - t1) * n1) / n2;

  const always = [moving.finishFrames, hanging], lazy = [[rollTrim, "rollTrim"], [edgerTrim, "edgerTrim"], [trimTrim, "trimTrim"], [planerTrim, "planerTrim"]];
  const now = { length: 0, plane: 0.05, halt: 0, aside: 0, feed: [0.13, 0.13] };
  let wasRolls = 0;
  function show(mill, dt, flick) {
    const { ctl, line } = mill, ease = 1 - Math.exp(-dt * 13), soft = 1 - Math.exp(-dt * 5);
    const to = (mesh, axis, value) => { mesh.rotation[axis] += (value - mesh.rotation[axis]) * ease; };
    now.length += (turnFor(lengths, max(0, lengths.indexOf(ctl.length))) - now.length) * soft;
    lengthDial.hand.rotation.z = -now.length;
    // Rolls.
    const lt = line.theta, turn = sense.line * lt;
    rollPulley.rotation.x = turn * 0.5;
    edgePulley.rotation.x = turn;
    planePulley.rotation.x = turn;
    swingPulley.rotation.x = turn;
    lineShafts[0].rotation.x = -turn * 0.5;
    lineShafts[1].rotation.x = lineShafts[2].rotation.x = -turn * 0.5;
    if (lt !== wasRolls) for (const m of live) m.rotation.z = -lt * 0.5;
    wasRolls = lt;
    // Edger: the moving saw and its pointer, and the rolls that hold the board down.
    const width = mill.edgers.width, busy = mill.edgers.busy, edge = -edger.guide - width;
    edgeArbor.rotation.z = edgeSaw.rotation.z = lt * 1.6;
    // What runs through whole goes beside the fixed saw. The other is drawn aside for it.
    const over = (s0, s1) => mill.timbers.find((t) => !t.way && t.where !== "table" && t.at[0] - t.long / 2 < s1 && t.at[0] + t.long / 2 > s0 && passing(t));
    const whole = over(edger.s - 1.5, ARBOR + 0.3);
    let aside = 0;
    if (whole && !whole.split && whole.plain) { const x = whole.poly.map((p) => p[0] + whole.at[1]), a = edger.guide + width; if (a > Math.min(...x) - 0.03 && a < max(...x) + 0.04) aside = max(...x) + 0.04 - a; }
    now.aside += (aside - now.aside) * (aside ? ease : soft);
    edgeSaw.position.z = fork.position.z = edge - now.aside - 0.003;
    pointer.position.z = edge - now.aside;
    // Each upper roll lies on what is under it, and hangs clear when there is nothing.
    feeders.forEach((f, i) => {
      const t = over(FEED[i] - 0.2, FEED[i] + 0.12) ?? busy;
      now.feed[i] += ((t ? tall(t) : 0.13) - now.feed[i]) * ease;
      f.position.y = feedBoxes[i].position.y = rolls.z + OVER + now.feed[i];
      f.rotation.z = lt * 0.7;
    });
    for (const f of unders) f.rotation.z = (-lt * 0.7 * OVER) / UNDER;
    to(feedLever, "z", busy ? 0.75 : 0.08);
    // Swing saw, counterweight, stop.
    const out = mill.swing.out, a = mix(swingBack, swingOut, smooth(out));
    hanging.rotation.x = a;
    crosscut.rotation.x = turn * 2.1;
    const ropeL = w.l + (w.z - 2.62) * sin(a), ropeZ = w.z - (w.z - 2.62) * cos(a), stretch = hypot(ropeL + 0.55, ropeZ - 2.62);
    weightLine.position.set(w.s + 0.12, 2.62, 0.55);
    weightLine.scale.z = stretch;
    weightLine.rotation.x = Math.asin(clamp((ropeZ - 2.62) / stretch, -1, 1));
    weight.position.y = 1.9 - 0.9 * (1.9 - stretch);
    weightDrop.position.set(w.s + 0.12, weight.position.y - 0.03, 0.69);
    weightDrop.scale.z = max(0.05, 2.58 - weight.position.y);
    weightDrop.rotation.x = PI / 2;
    now.halt += (swing.s + (ctl.length ?? 16) * foot - now.halt) * (now.halt ? soft : 1);
    halt.position.x = now.halt;
    // The arm of the stop goes up as soon as the saw is in the board, and while anything passes.
    const free = mill.timbers.some((t) => !t.way && passing(t) && ((t.stage === "length" && out > 0.3) || (t.at[0] + t.long / 2 > now.halt + 0.008 && t.at[0] - t.long / 2 < now.halt + 0.07)));
    to(haltArm, "x", free ? -1.75 : 0);
    to(runLever, "z", flick.run > 0 || running(mill.timbers) ? -0.4 : 0.15);
    // Planer. The head rises for boards that go by undressed, and clears them.
    const planed = mill.planers.busy;
    let high = planed ? tall(planed) : 0.05;
    if (!planed) for (const t of mill.timbers) if (t.stage === "out" && t.where === "rolls" && abs(t.at[0] - planer.s) < t.long / 2 + 0.75) high = max(high, tall(t) + 0.02);
    cutter.rotation.z = -lt * 2.2; // against the feed, as knives do
    now.plane += (high - now.plane) * ease;
    planeHead.position.y = rolls.z + now.plane;
    cutter.position.y = rolls.z + now.plane + 0.085;
    for (const f of pressers) { f.position.y = rolls.z + now.plane + 0.066; f.rotation.z = lt * 0.7; }
    const slow = (lt * 0.7 * 0.066) / BED;
    bedGear.rotation.z = slow;
    idles[0].rotation.z = meets(26, slow, west, 18);
    idles[1].rotation.z = meets(18, idles[0].rotation.z, west, 18);
    bedRolls[0].rotation.z = meets(18, idles[1].rotation.z, west, 26);
    bedRolls[1].rotation.z = meets(26, slow, east, 26);
  }
  // What the saws throw, and where it lies.
  function dust(mill, dt, dust, heaps, grow) {
    const { line } = mill, { busy, width } = mill.edgers, planed = mill.planers.busy, a = mix(swingBack, swingOut, smooth(mill.swing.out));
      if (busy && line.turns > 0.2) { dust.throw(130 * dt, ARBOR + 0.2, edger.guide, 0.66, [0.9, 0, -1.2], 0.5); dust.throw(130 * dt, ARBOR + 0.2, edger.guide + width, 0.66, [0.9, 0, -1.2], 0.5); grow(heaps[1], dt * 0.012); }
      if (mill.swing.out > 0.05 && mill.swing.out < 0.98 && line.turns > 0.2) { dust.throw(190 * dt, swing.s, w.l + swingArm * sin(a) + 0.15, 0.72, [0, 0.9, -1.0], 0.5); grow(heaps[2], dt * 0.02); }
      if (planed && line.turns > 0.2) { dust.throw(80 * dt, planer.s + 0.22, 1.7, rolls.z + 0.12, [1.5, 0.6, 0.5], 0.9, 0.35); grow(heaps[3], dt * 0.012); }
  }
  return { always, lazy, show, dust };
}
// On the rolls between the edger and the pile.
const passing = (t) => t.stage === "edging" || t.stage === "bay" || t.stage === "square" || t.stage === "length" || t.stage === "out";
const running = (timbers) => { for (const t of timbers) if (t.where === "trim") return true; return false; };
