import * as T from "three";
import { randomSeries } from "../evening.js";
import { carMaterial } from "../engines/carModel.js";
import { dial, needle } from "../machinery/drawings.js";
import { barrel, bucket, coil, stick } from "../machinery/things.js";
import { engineMaterial, glowMaterial, plate, rect, shop } from "../machinery/workshop.js";
import { chance } from "../maths.js";
import { boom, CAP, each, hammer, pile, scow, stakes } from "./driverPlan.js";
import { bending } from "./pitching.js";
// The scow with its leads, hammer, boiler and hoisting engine, the piles that lie in the boom,
// hang alongside, stand in the leads and are driven, and the caps on the rows that are full.
// The scow has its own frame, see driverPlan.js. The piles stand in the axes of the town.
const { PI, atan2, cos, max, min, sin } = Math;
const both = [-1, 1];
const A = scow.long / 2, B = scow.wide / 2, S = scow.leads;
const UP = { s: -3.4, r: 0.52, foot: 0.16, top: 2.5 }; // the boiler
const DR = { s: 0.5, z: 0.72, r: 0.19 }; // the drum, and the shaft with the winch heads
const CR = { s: -0.75, z: 0.62, arm: 0.127 }; // the crank shaft
const CY = { s: [-2.15, -1.72], l: 0.56 }; // the cylinders
const HEAD = [S + 0.02, 0, scow.tall - 0.35]; // the block over the leads
const FOOT = [6.35, 0, 0.42]; // the sheave at the foot of them
const LIFT = [S - 0.02, -0.62, scow.tall - 0.55]; // the block of the pile line
const PULL = [-0.12, 1.02, 0.55]; // the pivot of the friction lever
export const spots = { stack: [UP.s, 0, 5.3], valve: [UP.s + 0.2, 0.2, UP.top + 0.3], whistle: [UP.s - 0.2, 0.15, UP.top + 0.5], drum: [DR.s, 0, DR.z], head: HEAD, plug: [UP.s, -0.6, 0.5] };

// --- Parts of the scow that never move. ---
function hull() {
  const b = shop(), rake = 1.1;
  b.open = 7;
  b.cut("board", "l", [-B, B], [[-A, -0.07], [-A + rake, -scow.deep], [A - rake, -scow.deep], [A, -0.07]], { edge: "board" });
  // Heavy strakes, their seams, and the rail of the deck.
  for (const l of both) for (const z of [-0.35, -0.65, -0.95]) b.box("iron", [-A + 0.45 - z * 0.5, A - 0.45 + z * 0.5], [l * B - 0.004, l * B + 0.004], [z - 0.008, z + 0.008]);
  for (let i = 0, s = -A; s < A - 0.01; s += 0.28, i++) {
    b.shade = 0.72 + 0.4 * chance(i, 3);
    b.box("weather", [s + 0.004, s + 0.276], [-B, B], [-0.07, 0]);
  }
  b.shade = 0.8;
  for (const l of both) b.block("board", [-A, A], [l * B - 0.11, l * B + 0.11], [0, 0.13], 0.012);
  for (const s of both) b.block("board", [s * A - 0.1, s * A + 0.1], s > 0 ? [0.62, B] : [-B, B], [0, 0.13], 0.012);
  b.block("board", [A - 0.1, A + 0.1], [-B, -0.62], [0, 0.13], 0.012);
  // Bitts at the corners, with a few turns of the lines, and the lines on their way to the anchors.
  for (const s of both) for (const l of both) {
    const [x, y] = [s * (A - 0.7), l * (B - 0.42)];
    b.shade = 0.8;
    for (const d of both) b.rod("oak", [x + d * 0.22, y, -0.1], [x + d * 0.22, y, 0.62], 0.085, 0.085, 10);
    b.rod("oak", [x - 0.4, y, 0.4], [x + 0.4, y, 0.4], 0.05, 0.05, 8);
    b.shade = 0.9;
    for (let i = 0; i < 4; i++) b.ring("rope", [x + s * 0.22, y, 0.18 + i * 0.045], [0, 0, 1], 0.102, 0.02, 12, 5);
    const out = [x + s * 3.4, y + l * 8.2, -scow.high - 0.6];
    b.rod("rope", [x + s * 0.22, y + l * 0.1, 0.24], out, 0.02, 0.02, 5, 0);
    coil(b, "rope", (u, v, z) => [x - s * 0.75 + u, y - l * 0.25 + z, 0.02 + v], 0, 0, 0.24, 4, 0.02, 0.01);
  }
  return b;
}
function leads() {
  const b = shop();
  b.open = 8;
  const top = scow.tall;
  for (const l of both) {
    b.shade = 0.95;
    b.block("fir", [S - 0.12, S + 0.13], [l * 0.3, l * 0.5], [-0.9, top], 0.01);
    // A strap of iron on the inside, where the hammer slides.
    b.box("worn", [S - 0.03, S + 0.04], [l * 0.293, l * 0.3], [-0.9, top]);
    b.block("fir", [S - 0.62, S - 0.42], [l * 0.31, l * 0.49], [0, top - 1.2], 0.01);
    // The long braces down to the deck, and one to either side.
    b.shade = 0.85;
    stick(b, "fir", [S - 0.5, l * 0.42, top - 2.2], [1.7, l * 2.45, 0.05], 0.2, 0.2, [0, 1, 0]);
    stick(b, "fir", [S - 0.52, l * 0.42, 9.2], [S - 0.72, l * 2.75, 0.05], 0.16, 0.14, [1, 0, 0]);
    stick(b, "fir", [S - 0.55, l * 0.42, 6.1], [3.75, l * 1.72, 6.0], 0.13, 0.13, [0, 0, 1]);
    b.rod("iron", [S - 0.52, l * 0.42, top - 2], [S - 0.72, l * 2.8, 0.1], 0.011, 0.011, 5, 0);
  }
  stick(b, "fir", [3.75, -1.8, 6.05], [3.75, 1.8, 6.05], 0.13, 0.13, [0, 0, 1]);
  // Girts behind the leads. They are the ladder as well.
  for (let z = 0.55, i = 0; z < top - 1.3; z += 0.52, i++) {
    b.shade = 0.75 + 0.3 * chance(i, 9);
    if (i % 4) b.rod("ash", [S - 0.62, -0.42, z], [S - 0.62, 0.42, z], 0.022, 0.022, 6);
    else {
      b.block("board", [S - 0.68, S - 0.62], [-0.56, 0.56], [z - 0.08, z + 0.08], 0.006);
      for (const l of both) b.block("board", [S - 0.6, S - 0.12], [l * 0.5, l * 0.54], [z - 0.07, z + 0.07], 0.006);
    }
  }
  // The head block and its sheaves.
  b.shade = 0.9;
  for (const l of both) b.block("oak", [S - 0.72, S + 0.3], [l * 0.12, l * 0.2], [top - 0.62, top - 0.05], 0.01);
  b.block("oak", [S - 0.3, S + 0.22], [-0.95, 0.62], [top - 0.05, top + 0.13], 0.012);
  for (const s of [S - 0.42, S + 0.02 - 0.16]) b.rod("cast", [s, -0.05, HEAD[2]], [s, 0.05, HEAD[2]], 0.17, 0.17, 20).rod("worn", [s, -0.2, HEAD[2]], [s, 0.2, HEAD[2]], 0.025, 0.025, 8);
  b.block("oak", [LIFT[0] - 0.05, LIFT[0] + 0.05], [LIFT[1] - 0.12, LIFT[1] + 0.12], [LIFT[2] - 0.1, LIFT[2] + 0.28], 0.02);
  // The foot block, bolted to the deck.
  for (const l of both) b.block("cast", [FOOT[0] - 0.2, FOOT[0] + 0.2], [l * 0.07, l * 0.12], [0, FOOT[2] + 0.12], 0.01);
  b.rod("cast", [FOOT[0], -0.05, FOOT[2]], [FOOT[0], 0.05, FOOT[2]], 0.16, 0.16, 18).rod("worn", [FOOT[0], -0.16, FOOT[2]], [FOOT[0], 0.16, FOOT[2]], 0.022, 0.022, 8);
  // The part of the hammer line that never moves to the side: from the foot up behind the leads.
  b.rod("rope", [FOOT[0] + 0.16, 0, FOOT[2]], [S - 0.56, 0, HEAD[2]], 0.019, 0.019, 6, 0);
  b.rod("rope", [S - 0.42, 0, HEAD[2] + 0.17], [S - 0.14, 0, HEAD[2] + 0.17], 0.019, 0.019, 6, 0);
  b.rod("rope", [FOOT[0], 0, FOOT[2] - 0.16], [DR.s, 0.05, DR.z - DR.r], 0.019, 0.019, 6, 0);
  // Two wooden pieces at the foot, on which a hammer that comes down on nothing lands.
  b.block("oak", [S - 0.14, S + 0.14], [-0.3, 0.3], [-0.12, 0.18], 0.012);
  return b;
}
function boiler() {
  const b = shop(), { s, r, foot, top } = UP, at = (z) => [s, 0, z];
  b.open = 7;
  b.block("cast", [s - 0.62, s + 0.62], [-0.62, 0.62], [0, 0.1], 0.02);
  b.turned("cast", at(0.1), at(0.55), [[0, r + 0.09], [0.2, r + 0.05], [1, r + 0.03]], 36);
  b.shade = 1.5;
  b.turned("iron", at(foot + 0.35), at(top), [[0, r], [1, r]], 40);
  b.shade = 1;
  for (const z of [0.62, 1.5, top - 0.05]) b.turned("iron", at(z), at(z + 0.06), [[0, r + 0.009], [1, r + 0.009]], 40);
  for (const z of [0.65, 1.53, top - 0.02]) b.circle("iron", at(z), [0, 0, 1], r + 0.012, 34, 0.012, 0.9);
  b.turned("iron", at(top), at(top + 0.42), [[0, r + 0.03], [0.25, r - 0.02], [0.8, 0.22], [1, 0.19]], 32);
  b.turned("soot", at(top + 0.4), at(5.1), [[0, 0.18], [1, 0.17]], 24);
  // A cage of wire against the sparks, for the sake of all the wood about.
  b.turned("rust", at(5.1), at(5.62), [[0, 0.18], [0.35, 0.31], [0.75, 0.31], [1, 0.12]], 18);
  // The fire door looks to the starboard side, over the ash pan.
  b.block("cast", [s - 0.25, s + 0.25], [-r - 0.09, -r + 0.12], [0.62, 1.02], 0.012);
  b.block("cast", [s - 0.2, s + 0.2], [-r - 0.13, -r - 0.09], [0.66, 0.98], 0.014);
  for (const z of [0.72, 0.92]) b.rod("iron", [s + 0.19, -r - 0.14, z], [s + 0.28, -r - 0.11, z], 0.014, 0.014, 6);
  b.rod("worn", [s - 0.16, -r - 0.17, 0.78], [s - 0.16, -r - 0.17, 0.9], 0.012, 0.012, 6);
  b.block("soot", [s - 0.2, s + 0.2], [-r - 0.1, -r + 0.1], [0.14, 0.34], 0.01);
  // Safety valve with its lever and ball, whistle, and the steam pipe to the engine.
  b.rod("brass", [spots.valve[0], spots.valve[1], top + 0.2], spots.valve, 0.045, 0.035, 10);
  b.rod("worn", [spots.valve[0], spots.valve[1], top + 0.33], [spots.valve[0] - 0.55, spots.valve[1], top + 0.35], 0.012, 0.012, 6).ball("cast", [spots.valve[0] - 0.55, spots.valve[1], top + 0.3], 0.07);
  b.rod("brass", [spots.whistle[0], spots.whistle[1], top + 0.15], [spots.whistle[0], spots.whistle[1], top + 0.32], 0.02, 0.02, 8).turned("brass", [spots.whistle[0], spots.whistle[1], top + 0.34], [spots.whistle[0], spots.whistle[1], top + 0.54], [[0, 0.045], [0.9, 0.045], [1, 0.02]], 12, 1);
  b.pipe("copper", [[s + 0.2, -0.15, top + 0.15], [s + 0.2, -0.15, top + 0.6], [s + 0.95, -0.15, top + 0.6], [s + 0.95, -0.15, 1.0], [CY.s[0] + 0.2, -0.15, 1.0], [CY.s[0] + 0.2, 0, 1.0]], 0.036, { bend: 0.12 });
  // The exhaust goes back into the stack.
  b.pipe("iron", [[CY.s[0] + 0.05, 0.2, 0.62], [CY.s[0] - 0.25, 0.2, 0.62], [CY.s[0] - 0.25, 0.2, 3.35], [s + 0.16, 0.05, 3.35]], 0.045, { bend: 0.14 });
  // The feed pump, a small upright thing, and its pipe from the cask.
  b.block("cast", [s + 0.62, s + 0.86], [-0.95, -0.7], [0, 0.14], 0.012).rod("castGreen", [s + 0.74, -0.82, 0.14], [s + 0.74, -0.82, 0.42], 0.075, 0.075, 14).rod("castGreen", [s + 0.74, -0.82, 0.7], [s + 0.74, -0.82, 0.95], 0.085, 0.085, 14);
  for (const x of both) b.rod("worn", [s + 0.74 + x * 0.07, -0.82, 0.42], [s + 0.74 + x * 0.07, -0.82, 0.7], 0.01, 0.01, 6);
  b.pipe("copper", [[s + 0.74, -0.74, 0.25], [s + 0.6, -0.5, 0.25], [s + 0.42, -0.34, 0.6]], 0.016, { bend: 0.08 });
  b.pipe("iron", [[s + 0.7, -0.9, 0.2], [s + 0.7, -1.9, 0.05], [s - 1.2, -2.35, 0.05], [s - 1.55, -2.35, 0.2]], 0.02, { bend: 0.12 });
  // The glass between its two cocks, and the stem of the gauge.
  const [gs, gl] = [s + 0.36, -0.48];
  for (const z of [1.42, 1.78]) b.rod("brass", [s + 0.29, -0.38, z], [gs + 0.02, gl - 0.03, z], 0.014, 0.014, 8).ball("brass", [gs, gl, z], 0.024, 6);
  b.rod("jacket", [gs, gl, 1.42], [gs, gl, 1.78], 0.009, 0.009, 8);
  b.pipe("brass", [[s - 0.1, -r + 0.04, 1.75], [s - 0.1, -r - 0.05, 1.75], [s - 0.1, -r - 0.05, 1.86]], 0.011, { bend: 0.03 });
  b.rod("brass", [s - 0.1, -r + 0.01, 1.98], [s - 0.1, -r - 0.06, 1.98], 0.135, 0.135, 28);
  return b;
}
function engine() {
  const b = shop();
  b.open = 7;
  for (const l of both) {
    b.block("board", [CY.s[0] - 0.2, 1.05], [l * 0.42 - 0.1, l * 0.42 + 0.1], [0, 0.22], 0.012);
    b.block("castGreen", [CY.s[0] - 0.1, 0.95], [l * 0.42 - 0.075, l * 0.42 + 0.075], [0.22, 0.42], 0.016);
    // Cylinder, chest, slide bars, and the bearings of both shafts.
    b.turned("castGreen", [CY.s[0], l * CY.l, CR.z], [CY.s[1], l * CY.l, CR.z], [[0, 0.14], [0.06, 0.14], [0.06, 0.12], [0.94, 0.12], [0.94, 0.14], [1, 0.14]], 26, 1);
    b.block("castGreen", [CY.s[0] + 0.06, CY.s[1] - 0.06], [l * CY.l - 0.09, l * CY.l + 0.09], [CR.z + 0.1, CR.z + 0.25], 0.012);
    b.block("castGreen", [CY.s[0] + 0.04, CY.s[1] - 0.04], [l * 0.42 - 0.07, l * 0.42 + 0.07], [0.4, CR.z - 0.05], 0.01);
    for (const z of both) b.block("worn", [CY.s[1], CR.s - 0.36], [l * CY.l - 0.03, l * CY.l + 0.03], [CR.z + z * 0.075 - 0.011, CR.z + z * 0.075 + 0.011], 0.003);
    b.block("castGreen", [CR.s - 0.1, CR.s + 0.1], [l * 0.42 - 0.06, l * 0.42 + 0.06], [0.4, CR.z + 0.08], 0.014);
    b.block("castGreen", [DR.s - 0.12, DR.s + 0.12], [l * 0.42 - 0.06, l * 0.42 + 0.06], [0.4, DR.z + 0.09], 0.014);
  }
  b.block("castGreen", [CY.s[0] + 0.02, CY.s[0] + 0.14], [-0.4, 0.4], [0.24, 0.4], 0.012).block("castGreen", [0.7, 0.82], [-0.4, 0.4], [0.24, 0.4], 0.012);
  b.pipe("iron", [[CY.s[0] + 0.2, -CY.l, CR.z + 0.25], [CY.s[0] + 0.2, -CY.l, 1.0], [CY.s[0] + 0.2, CY.l, 1.0], [CY.s[0] + 0.2, CY.l, CR.z + 0.25]], 0.034, { bend: 0.1 });
  // A brass plate that says nothing, as on most of them.
  b.block("brass", [-0.42, -0.12], [0.495, 0.5], [0.28, 0.38], 0.002);
  return b;
}
function cargo() {
  const b = shop();
  b.open = 7;
  // A bin of coal behind the boiler, half a ton for the day, with the shovel standing in it.
  b.shade = 0.8;
  for (const [s, l] of [[[-5.8, -5.75], [-2.62, -0.9]], [[-4.86, -4.81], [-2.62, -0.9]], [[-5.8, -4.81], [-2.67, -2.62]], [[-5.8, -4.81], [-0.9, -0.85]]]) for (const k of [0, 1]) b.block("oak", s, l, [0.02 + 0.27 * k, 0.27 + 0.27 * k], 0.006);
  b.shade = 1;
  const high = (s, l) => 0.44 + 0.34 * (1 - ((l + 1.76) / 0.86) ** 2) * (1 - 0.5 * ((s + 5.3) / 0.5) ** 2);
  b.surface("coal", Array.from({ length: 7 }, (_, i) => Array.from({ length: 11 }, (_, j) => { const s = -5.75 + 0.89 * i / 6, l = -2.62 + 1.72 * j / 10; return [s, l, high(s, l) - 0.03]; })));
  const random = randomSeries(1878);
  for (let i = 0; i < 260; i++) { const s = -5.7 + 0.8 * random(), l = -2.57 + 1.62 * random(); b.lump("coal", [s, l, high(s, l) + random() * 0.02], 0.03 + 0.06 * random() ** 2, random); }
  for (let i = 0; i < 24; i++) b.lump("coal", [-4.74 + 0.4 * random() ** 2, -1.76 + 0.7 * (random() - 0.5), 0.02], 0.015 + random() * 0.025, random);
  b.rod("ash", [-5.05, -1.3, 0.62], [-4.75, -1.1, 1.45], 0.018, 0.016, 7).block("iron", [-5.2, -5.0], [-1.44, -1.22], [0.56, 0.6], 0.006);
  barrel(b, [UP.s - 1.55, 2.25, 0], [UP.s - 1.55, 2.25, 0.95], 0.36, { open: 0.86, tone: 0.8 });
  barrel(b, [UP.s - 0.72, 2.35, 0], [UP.s - 0.72, 2.35, 0.95], 0.36, { tone: 0.7, seed: 3 });
  bucket(b, [UP.s + 0.05, 1.95, 0], { water: 0.7 });
  // The tool chest, a maul, pike poles, and the iron rings for the heads.
  b.shade = 0.9;
  b.block("oak", [2.2, 3.1], [2.35, 2.8], [0, 0.42], 0.012).block("walnut", [2.17, 3.13], [2.32, 2.83], [0.42, 0.47], 0.01);
  for (const i of [0, 1, 2]) b.rod("ash", [-0.6 + i * 0.1, -2.62 + i * 0.09, 0.06 + 0.05 * i], [4.3 + i * 0.12, -2.66 + i * 0.08, 0.1], 0.024, 0.02, 6).rod("iron", [4.3 + i * 0.12, -2.66 + i * 0.08, 0.1], [4.5 + i * 0.12, -2.66 + i * 0.08, 0.1], 0.012, 0.004, 5);
  for (const i of [0, 1, 2]) b.ring("rust", [3.5 + 0.06 * i, 2.45 - 0.03 * i, 0.05 + i * 0.075], [0.06 * i, 0, 1], 0.19, 0.022, 20, 5);
  b.rod("ash", [5.2, 1.3, 0.05], [5.9, 1.7, 0.09], 0.02, 0.018, 7).rod("oak", [5.86, 1.6, 0.1], [5.98, 1.78, 0.1], 0.09, 0.09, 10);
  return b;
}
function monkey() {
  const b = shop(), h = hammer.long;
  b.open = 8;
  b.cut("cast", "z", [0, h], [[S - 0.24, -0.27], [S + 0.24, -0.27], [S + 0.24, 0.27], [S - 0.24, 0.27]], { bevel: 0.02 });
  // Lips that run on both sides of the leads, and the staple for the line.
  for (const l of both) for (const s of both) b.block("cast", [S + s * 0.14 - 0.0, S + s * 0.24], [l * 0.26, l * 0.36], [0.06, h - 0.06], 0.012);
  b.turned("worn", [S, 0, -0.004], [S, 0, 0.02], [[0, 0.2], [1, 0.22]], 24, 2);
  b.pipe("worn", [[S, -0.1, h - 0.02], [S, -0.1, h + 0.16], [S, 0.1, h + 0.16], [S, 0.1, h - 0.02]], 0.026, { bend: 0.09 });
  return b;
}
const log = (paint = "bark") => {
  const b = shop(), { butt, tip, long } = pile;
  b.open = 8;
  b.rod(paint, [0, 0, 0], [0, 0, -long], butt, tip, 12, 0);
  b.shade = 1.1;
  for (const [z, r, n] of [[0.001, butt, 1], [-long - 0.001, tip, -1]]) b.cut("split", "z", [z, z + n * 0.004], Array.from({ length: 12 }, (_, i) => [r * 0.97 * cos((i * PI) / 6), r * 0.97 * sin((i * PI) / 6)]));
  // Knots that the axe has left.
  b.shade = 0.8;
  for (let i = 0; i < 16; i++) { const z = -0.8 - 14 * chance(i, 2), w = 6.283 * chance(i, 7), r = butt + ((tip - butt) * -z) / long; b.rod("split", [(r - 0.02) * cos(w), (r - 0.02) * sin(w), z], [(r + 0.012) * cos(w), (r + 0.012) * sin(w), z], 0.03, 0.022, 6, 3); }
  return b;
};
// A rope of one metre, down from its upper end, that is made as long as it has to be.
const strand = (r = 0.019) => { const b = shop(); b.open = 8; b.rod("rope", [0, 0, 0], [0, 0, -1], r, r, 6, 0); return b; };
function lever(at, long, paint = "worn") {
  const b = shop(at), [s, l, z] = at;
  b.open = 8;
  b.rod(paint, [s, l, z - 0.12], [s, l, z + long], 0.017, 0.013, 8).rod("walnut", [s, l, z + long - 0.02], [s, l, z + long + 0.2], 0.021, 0.018, 10);
  return b;
}

// --- The whole of it. ---
export function driverModel(scene) {
  const metal = carMaterial(), hot = engineMaterial({ ...metal.uniforms, lift: { value: 1 } });
  const group = new T.Group(), scowGroup = new T.Group(), grabs = [];
  group.name = "Pile driver";
  group.add(scowGroup);
  scene.add(group);
  const three = ([s, l, z]) => new T.Vector3(s, z, -l);
  const put = (b, to = scowGroup) => { const mesh = b.mesh(metal, "piledriver"); to.add(mesh); return mesh; };
  // The box by which a hand finds a control. It belongs to the thing it moves with.
  function grab(name, node, at, size) {
    const box = new T.Mesh(new T.BoxGeometry(size[0], size[2], size[1]), metal);
    box.position.copy(three(at)).sub(node.position);
    box.visible = false;
    box.name = name;
    node.add(box);
    grabs.push(box);
  }
  put(hull());
  const frame = put(leads()), kettle = put(boiler()), bed = put(engine()), stores = put(cargo());

  // Shafts. The drum turns with the hammer line, the rest with the engine.
  const crank = new T.Group(), shaft = new T.Group();
  crank.position.copy(three([CR.s, 0, CR.z]));
  shaft.position.copy(three([DR.s, 0, DR.z]));
  scowGroup.add(crank, shaft);
  {
    const b = shop([CR.s, 0, CR.z]);
    b.open = 7;
    b.rod("worn", [CR.s, -0.5, CR.z], [CR.s, 0.5, CR.z], 0.035, 0.035, 12);
    for (const l of both) {
      const [x, z] = l > 0 ? [CR.arm, 0] : [0, CR.arm];
      b.rod("castGreen", [CR.s, l * 0.485, CR.z], [CR.s, l * 0.525, CR.z], 0.18, 0.18, 26).rod("worn", [CR.s + x, l * 0.52, CR.z + z], [CR.s + x, l * 0.62, CR.z + z], 0.025, 0.025, 10);
    }
    b.rod("worn", [CR.s, 0.2, CR.z], [CR.s, 0.32, CR.z], 0.12, 0.12, 22);
    for (let i = 0; i < 16; i++) { const w = (i * PI) / 8; b.block("worn", [CR.s + 0.12 * cos(w) - 0.012, CR.s + 0.12 * cos(w) + 0.012], [0.2, 0.32], [CR.z + 0.12 * sin(w) - 0.012, CR.z + 0.12 * sin(w) + 0.012], 0.003); }
    put(b, crank).position.set(0, 0, 0);
  }
  const drum = new T.Group();
  shaft.add(drum);
  {
    const b = shop([DR.s, 0, DR.z]), at = (l) => [DR.s, l, DR.z];
    b.open = 7;
    b.rod("worn", at(-1.0), at(1.0), 0.04, 0.04, 12);
    // The big wheel that the pinion drives, and the winch heads outside the frame.
    b.turned("cast", at(0.2), at(0.31), [[0, 0.5], [0, 0.6], [1, 0.6], [1, 0.5]], 48);
    b.turned("cast", at(0.21), at(0.3), [[0, 0.08], [0, 0.1], [1, 0.1], [1, 0.08]], 20);
    for (let i = 0; i < 6; i++) { const w = (i * PI) / 3; stick(b, "cast", [DR.s + 0.08 * cos(w), 0.255, DR.z + 0.08 * sin(w)], [DR.s + 0.52 * cos(w), 0.255, DR.z + 0.52 * sin(w)], 0.07, 0.05, [0, 1, 0]); }
    for (let i = 0; i < 72; i++) { const w = (i * PI) / 36; b.block("cast", [DR.s + 0.605 * cos(w) - 0.01, DR.s + 0.605 * cos(w) + 0.01], [0.2, 0.31], [DR.z + 0.605 * sin(w) - 0.01, DR.z + 0.605 * sin(w) + 0.01], 0.002); }
    for (const l of both) b.turned("worn", at(l * 0.62), at(l * 0.98), [[0, 0.17], [0.12, 0.13], [0.5, 0.11], [0.85, 0.135], [1, 0.18]], 24, 1);
    put(b, shaft).position.set(0, 0, 0);
    const d = shop([DR.s, 0, DR.z]);
    d.open = 7;
    d.turned("cast", at(-0.32), at(0.16), [[0, 0.31], [0.06, 0.31], [0.06, DR.r - 0.03], [0.94, DR.r - 0.03], [0.94, 0.31], [1, 0.31]], 30, 1);
    for (let i = 0; i < 10; i++) d.shade = 0.8 + 0.3 * chance(i, 1), d.ring("rope", at(-0.27 + i * 0.041), [0, 1, 0.02], DR.r - 0.008, 0.02, 24, 5);
    for (let i = 0; i < 3; i++) d.shade = 1, d.block("worn", [DR.s + 0.2 * cos(i * 2.09) - 0.02, DR.s + 0.2 * cos(i * 2.09) + 0.02], [-0.335, -0.32], [DR.z + 0.2 * sin(i * 2.09) - 0.02, DR.z + 0.2 * sin(i * 2.09) + 0.02], 0.004);
    put(d, drum).position.set(0, 0, 0);
  }
  const rods = both.map((l) => {
    const b = shop(), long = 0.62;
    b.open = 7;
    b.rod("worn", [0, 0, 0], [-long, 0, 0], 0.018, 0.022, 8).rod("worn", [0, -0.03, 0], [0, 0.03, 0], 0.045, 0.045, 12);
    const mesh = put(b), c = shop();
    c.open = 7;
    c.block("worn", [-0.06, 0.06], [-0.045, 0.045], [-0.06, 0.06], 0.008).rod("steel", [-0.06, 0, 0], [-0.62, 0, 0], 0.017, 0.017, 8);
    return { mesh, head: put(c), l, long };
  });
  // The hammer, its line, the line of the piles and the pins of the dogs.
  const ram = put(monkey()), line = put(strand()), lift = put(strand(0.016));
  const dogs = both.map((l) => { const b = shop([S, l * 0.4, hammer.dogs - 0.05]); b.open = 8; b.rod("worn", [S, l * 0.62, hammer.dogs - 0.05], [S, l * 0.2, hammer.dogs - 0.05], 0.028, 0.028, 8).block("worn", [S - 0.05, S + 0.05], [l * 0.6, l * 0.64], [hammer.dogs - 0.12, hammer.dogs + 0.02], 0.006); return { mesh: put(b), l }; });
  const friction = put(lever(PULL, 1.05)), throttle = put(lever([-1.25, 0.86, 0.95], 0.35));
  const swing = put((() => { const b = shop([UP.s - 0.05, -0.2, 3.25]); b.open = 8; b.rod("iron", [UP.s - 0.05, -0.12, 3.25], [UP.s - 0.05, -0.3, 3.25], 0.012, 0.012, 6).rod("iron", [UP.s - 0.05, -0.3, 3.25], [UP.s + 0.25, -0.3, 3.25], 0.012, 0.012, 6).rod("iron", [UP.s + 0.24, -0.3, 3.25], [UP.s + 0.24, -0.45, 1.95], 0.005, 0.005, 4).ring("iron", [UP.s + 0.24, -0.45, 1.9], [0, 1, 0], 0.045, 0.007, 12, 5); return b; })());
  // The gauge with its needle, and the water in the glass.
  const face = plate(engineMaterial(metal.uniforms, dial(90)), [UP.s - 0.1, -UP.r - 0.066, 1.98], [1, 0, 0], [0, 0, 1], 0.24, 0.24);
  const hand = put((() => { const c = [UP.s - 0.1, -UP.r - 0.07, 1.98], b = shop(c); b.cut("black", "l", [c[1], c[1] - 0.002], rect(c[0] - 0.004, c[0] + 0.004, c[2] - 0.03, c[2] + 0.088)); return b; })());
  const water = put((() => { const c = [UP.s + 0.36, -0.48, 1.42], b = shop(c); b.open = 8; b.rod("water", c, [c[0], c[1], c[2] + 0.36], 0.0125, 0.0125, 8); return b; })());
  const fire = new T.Mesh(new T.PlaneGeometry(0.34, 0.16), glowMaterial([1, 0.32, 0.07], 1.4));
  fire.position.copy(three([UP.s, -UP.r - 0.105, 0.24]));
  scowGroup.add(face, fire);
  fire.rotation.y = 0;

  const G = [["coal", stores, [-5.3, -1.75, 0.5], [0.9, 1.75, 1]], ["damper", swing, [UP.s + 0.24, -0.45, 1.95], [0.14, 0.12, 0.4]], ["feed", kettle, [UP.s + 0.74, -0.82, 0.55], [0.3, 0.34, 1]],
    ["whistle", kettle, [spots.whistle[0], spots.whistle[1], UP.top + 0.35], [0.2, 0.2, 0.5]], ["gauge", kettle, [UP.s - 0.1, -UP.r - 0.03, 1.98], [0.28, 0.1, 0.28]], ["glass", kettle, [UP.s + 0.36, -0.48, 1.6], [0.1, 0.12, 0.46]],
    ["throttle", throttle, [-1.25, 0.86, 1.25], [0.2, 0.16, 0.7]], ["friction", friction, [PULL[0], PULL[1], 1.15], [0.2, 0.16, 1.2]]];
  for (const [name, node, at, size] of G) grab(name, node, at, size);

  // --- Piles. ---
  const trunk = log().mesh(metal, "piledriver").geometry, ware = new T.Group();
  group.add(ware);
  const many = (geometry, count) => { const mesh = new T.InstancedMesh(geometry, metal, count); mesh.name = "piledriver"; mesh.frustumCulled = false; ware.add(mesh); return mesh; };
  const standing = many(trunk, stakes.length), float = many(trunk, 14), inLeads = new T.Mesh(trunk, metal), slung = [0, 1, 2, 3].map(() => new T.Mesh(trunk, metal));
  inLeads.name = "piledriver";
  ware.add(inLeads);
  slung.forEach((mesh, i) => {
    mesh.name = "piledriver";
    // Butt to the bow, half under water.
    mesh.position.copy(three([A + 0.25 - 0.3 * chance(i, 2), -B - 0.24 - 0.37 * i, -scow.high - 0.02]));
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(-1, -0.004, 0));
    scowGroup.add(mesh);
  });
  const band = put((() => { const b = shop(); b.open = 8; b.turned("worn", [0, 0, -0.1], [0, 0, 0.025], [[0, pile.butt + 0.006], [0, pile.butt + 0.026], [1, pile.butt + 0.026], [1, pile.butt + 0.004]], 22); return b; })(), ware);
  // Slings that hold the piles alongside.
  const slings = put((() => { const b = shop(); b.open = 7; for (const s of [-4.4, 4.2]) b.pipe("rope", [[s, -B + 0.2, 0.16], [s, -B - 0.12, 0.1], [s, -B - 0.25, -0.55], [s, -B - 1.2, -0.98], [s, -B - 1.55, -0.6]], 0.016, { bend: 0.1 }); return b; })());
  const frameLogs = put((() => {
    const b = shop(), [x0, x1] = boom.x, [y0, y1] = boom.y;
    b.open = 8;
    b.rod("bark", [x0 - 0.6, y0, 0], [x1 + 0.4, y0, 0], 0.24, 0.17, 10).rod("bark", [x0 - 0.3, y1, 0], [x1 + 0.7, y1, 0], 0.18, 0.23, 10);
    b.rod("bark", [x0, y0 - 0.5, 0.02], [x0, y1 + 0.6, 0.02], 0.2, 0.16, 10).rod("bark", [x1, y0 - 0.6, 0.02], [x1, y1 + 0.4, 0.02], 0.17, 0.2, 10);
    return b;
  })(), ware);
  // The stake with its flag, for the next pile.
  const flag = put((() => { const b = shop(); b.open = 8; b.rod("fir", [0, 0, -8], [0, 0, 1.9], 0.035, 0.025, 7); b.shade = 1.5; b.face("red", [0, 0.02, 1.86], [-0.52, 0.06, 1.8], [-0.5, 0.02, 1.5], [0, 0.02, 1.46]); return b; })(), ware);
  // A twelve inch cap on every row that is full, notched to the piles and bolted.
  const caps = many((() => {
    const b = shop(), wide = 3.2 * (each - 1) + 1.2;
    b.open = 8;
    b.block("fir", [-wide + 0.6, 0.6], [-0.155, 0.155], [0, 0.31], 0.01);
    for (let i = 0; i < each; i++) b.rod("rust", [-3.2 * i, 0, 0.3], [-3.2 * i, 0, 0.33], 0.035, 0.03, 8);
    return b.mesh(metal).geometry;
  })(), stakes.length / each);

  const down = new T.Vector3(0, -1, 0), to = new T.Vector3(), from = new T.Vector3(), turn = new T.Quaternion(), one = new T.Vector3(1, 1, 1), matrix = new T.Matrix4(), way = new T.Vector3();
  // A strand from one point to another, both in the frame of the scow.
  function rope(mesh, a, c) {
    from.copy(a);
    way.copy(c).sub(a);
    const long = way.length();
    mesh.position.copy(from);
    mesh.quaternion.setFromUnitVectors(down, way.divideScalar(long || 1));
    mesh.scale.set(1, long, 1);
  }
  const headOf = three(HEAD), liftFrom = three(LIFT), eye = new T.Vector3(), foot = new T.Vector3();
  let theta = null, reeled = 0, told = "";
  return {
    group, scow: scowGroup, grabs, hot,
    parts: { frame, bed, standing, float, caps, flag },
    spot: (name, out = new T.Vector3()) => out.copy(three(spots[name])).applyMatrix4(scowGroup.matrixWorld),
    // The heads of the driven piles, so many of them, and where the sea stands.
    stand(count, heads, sea) {
      const key = `${count} ${heads.slice(0, count).map((z) => z.toFixed(2)).join()}`;
      if (key !== told) {
        told = key;
        turn.identity();
        for (let i = 0; i < count; i++) {
          const { x, y, bent } = stakes[i], full = count >= (bent + 1) * each;
          standing.setMatrixAt(i, matrix.compose(to.set(x + 0.07 * (chance(i, 4) - 0.5), full ? CAP : heads[i], -y + 0.07 * (chance(i, 6) - 0.5)), turn.setFromAxisAngle(way.set(0, 1, 0), 6.28 * chance(i, 8)), one));
        }
        standing.count = count;
        standing.instanceMatrix.needsUpdate = true;
        const rows = Math.floor(count / each);
        for (let k = 0; k < rows; k++) caps.setMatrixAt(k, matrix.makeTranslation(stakes[k * each].x, CAP, -stakes[k * each].y));
        caps.count = rows;
        caps.instanceMatrix.needsUpdate = true;
      }
      frameLogs.position.y = sea;
      const next = stakes[count];
      flag.visible = !!next;
      if (next) flag.position.set(next.x, sea, -next.y);
    },
    // What still lies in the boom. Every one rides a little for itself.
    raft(count, sea, clock) {
      float.count = min(count, 14);
      for (let i = 0; i < float.count; i++) {
        const y = boom.y[1] - 0.55 - 0.6 * i, x = boom.x[1] - 0.8 - 1.0 * chance(i, 12), flip = i % 2;
        to.set(flip ? x - pile.long - 0.2 : x, sea - 0.03 + 0.02 * sin(clock * 0.9 + i * 1.7), -y);
        way.set(flip ? 1 : -1, 0.004, 0.012 * (chance(i, 5) - 0.5)).normalize();
        float.setMatrixAt(i, matrix.compose(to, turn.setFromUnitVectors(down, way), one));
      }
      float.instanceMatrix.needsUpdate = true;
    },
    // Everything on the scow as the works have it.
    show(d, clock, dt) {
      const { hammer: h, engine: e, boiler, ctl, pile: q } = d, calm = 0.004;
      scowGroup.position.set(d.x, d.deck + 0.012 * sin(clock * 0.8), -d.y);
      scowGroup.rotation.set(calm * sin(clock * 0.61 + 1), calm * 0.5 * sin(clock * 0.23), calm * 0.6 * sin(clock * 0.47));
      scowGroup.updateMatrixWorld(true);
      ram.position.y = h.z;
      rope(line, headOf, from.set(S, h.z + hammer.long + 0.15, 0).clone());
      // The drum follows the hammer, the wheels follow the engine.
      const gone = theta === null ? 0 : e.theta - theta;
      theta = e.theta;
      crank.rotation.z = -e.theta;
      shaft.rotation.z = e.theta / 5;
      reeled = -(h.z / DR.r);
      drum.rotation.z = reeled - shaft.rotation.z;
      for (const { mesh, head, l, long } of rods) {
        const w = e.theta + (l > 0 ? 0 : -PI / 2), cs = CR.arm * cos(w), cz = -CR.arm * sin(w), s = cs - Math.sqrt(long * long - cz * cz);
        mesh.position.copy(three([CR.s + cs, l * CY.l, CR.z + cz]));
        mesh.rotation.z = atan2(cz, cs - s);
        head.position.copy(three([CR.s + s, l * CY.l, CR.z]));
      }
      friction.rotation.z = ctl.friction ? 0.42 : -0.12;
      throttle.rotation.z = 0.5 - ctl.throttle * 1.0;
      swing.rotation.z = ctl.damper ? 0 : 0.5;
      hand.rotation.z = -needle(boiler.pressure);
      water.scale.y = max(0.01, min(1, boiler.water));
      fire.material.uniforms.power.value = 0.2 + 1.7 * boiler.fire.glow * min(1, boiler.fire.fuel * 2);
      fire.material.uniforms.time.value = clock;
      for (const { mesh, l } of dogs) mesh.position.z = -(l * 0.4 + (ctl.dogs ? 0 : l * 0.22));
      slung.forEach((mesh, i) => { mesh.visible = i < d.slung; });
      slings.visible = d.slung > 0;

      // The pile that goes up, or stands.
      inLeads.visible = !!q;
      band.visible = !!q?.ring;
      if (q) {
        const deck = scowGroup.position.y;
        if (q.stands) {
          inLeads.position.set(q.x, d.ground + pile.long - q.d, -q.y);
          inLeads.quaternion.identity();
          rope(lift, liftFrom, foot.set(q.x - d.x, inLeads.position.y - deck - 0.9, d.y - q.y + pile.butt));
          lift.visible = !q.blows && !q.passed;
        } else {
          const { head, along } = bending(q.up, d.water - deck);
          to.copy(three(head)).applyMatrix4(scowGroup.matrixWorld);
          inLeads.position.copy(to);
          inLeads.quaternion.setFromUnitVectors(down, three(along).normalize());
          rope(lift, liftFrom, three(head));
          lift.visible = true;
        }
        band.position.copy(inLeads.position);
      } else {
        lift.visible = true;
        rope(lift, liftFrom, foot.set(S - 0.2, 1.1, 0.85));
      }
      group.updateMatrixWorld(true);
      return gone;
    },
    eye: ([s, l], tall) => eye.set(s, tall, -l).applyMatrix4(scowGroup.matrixWorld),
  };
}
