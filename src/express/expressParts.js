import { coupler } from "../engines/engineBody.js";
import { both, oilCan, stick } from "../machinery/things.js";
import { shop } from "../machinery/workshop.js";
import { chance } from "../maths.js";
import { spec } from "./expressPlan.js";
// What the engine of the Northern Pacific has and those of 1878 have not: a truck of four wheels in front,
// a pilot, a pump and pipes for the air, and coal that lies in a tender behind her. And what a hand takes
// along. Each is a drawing by itself, so that it can light up, move or go. Points are metres in her own
// frame: s forward from her rear end, l to the left, z up from the rail.
const { PI, abs, cos, sin } = Math;
const { look: { floor: F, back: BH, half: W, boiler: [C, R], smoke, cylinder, lead }, length: L } = spec;
export const SMALL = 0.38, GAUGE = 0.76; // the radius of the small wheels, and half the way from wheel to wheel
const at = (point, draw, open = 7) => { const b = shop(point); b.open = open; b.shade = 0.9; draw(b); return b; };
const order = (a, b) => (a < b ? [a, b] : [b, a]);
const BEAM = 8.66, HIGH = 1.0; // the front beam, and the height of its middle

// One pair of the small wheels, about its axle.
export const leader = (s) => at([s, 0, SMALL], (b) => {
  for (const side of both) b.wheel("iron", [s, side * GAUGE, SMALL], SMALL, side, { arms: 0 });
  b.rod("iron", [s, -GAUGE, SMALL], [s, GAUGE, SMALL], 0.06, 0.06, 10);
}, 5);
// What does not move, from the beam to the draw bar.
export const outside = () => at([0, 0, 0], (b) => {
  const mid = (lead[0] + lead[1]) / 2;
  // The truck: a bar on either side that rests on both boxes, and a bolster across.
  b.open = 5;
  for (const side of both) {
    const l = side * 0.6;
    b.cut("frame", "l", order(l - 0.035, l + 0.035), [[lead[1] - 0.2, SMALL + 0.08], [lead[1] + 0.25, SMALL + 0.08], [mid - 0.2, SMALL - 0.1], [mid + 0.2, SMALL - 0.1], [lead[0] - 0.25, SMALL + 0.08], [lead[0] + 0.2, SMALL + 0.08], [lead[0] + 0.2, SMALL + 0.2], [lead[1] - 0.2, SMALL + 0.2]], { bevel: 0.008 });
    for (const s of lead) b.block("iron", [s - 0.11, s + 0.11], order(l - 0.07, l + 0.07), [SMALL - 0.13, SMALL + 0.12], 0.015);
    b.spring("worn", [mid, l, SMALL + 0.28], 0.8, { sag: 0.07, leaves: 5 });
  }
  b.block("frame", [mid - 0.16, mid + 0.16], [-0.6, 0.6], [SMALL + 0.02, SMALL + 0.22], 0.015).turned("iron", [mid, 0, SMALL + 0.2], [mid, 0, 1.0], [[0, 0.2], [1, 0.24]], 18);
  // The frames run on to the beam.
  for (const side of both) b.block("frame", [cylinder + 0.4, BEAM - 0.1], order(side * 0.48, side * 0.6), [0.78, 0.95], 0.01);
  b.open = 8;
  b.block("red", [BEAM - 0.12, BEAM + 0.06], [-1.25, 1.25], [HIGH - 0.16, HIGH + 0.16], 0.014);
  b.block("frame", [smoke + 0.06, BEAM - 0.1], [-0.78, 0.78], [HIGH + 0.12, HIGH + 0.15], 0.005);
  b.studs("worn", [-1.1, -0.8, -0.5, 0.5, 0.8, 1.1].flatMap((l) => [[BEAM + 0.06, l, HIGH - 0.09], [BEAM + 0.06, l, HIGH + 0.09]]), [1, 0, 0], 0.02, 0.7);
  for (const side of both) {
    // Stays from the smokebox down to the beam, and a flag staff on either end of it.
    b.rod("worn", [smoke + 0.03, side * 0.36, C - 0.42], [BEAM - 0.03, side * 0.62, HIGH + 0.16], 0.02, 0.02, 8);
    b.turned("steel", [BEAM - 0.03, side * 1.14, HIGH + 0.16], [BEAM - 0.03, side * 1.14, HIGH + 0.74], [[0, 0.03], [0.06, 0.03], [0.08, 0.013], [0.93, 0.011], [0.94, 0.022], [1, 0]], 10);
  }
  coupler(b, BEAM + 0.05, 1, HIGH, 0.26);
  // The pilot. Slats fan out from under the beam to a toe near the rail.
  const n = 10, toe = (t) => [BEAM + 0.16 + (L - BEAM - 0.24) * (1 - abs(t)), 1.12 * t, 0.14], up = (t) => [BEAM + 0.1, 0.98 * t, HIGH - 0.12];
  for (let i = -n; i <= n; i++) { const t = i / n; b.shade = 0.85 + 0.2 * chance(i, 3); stick(b, "red", up(t), toe(t), 0.055, 0.045, [0, 1, 0]); }
  b.shade = 0.9;
  b.pipe("iron", Array.from({ length: 13 }, (_, i) => toe(-1 + i / 6)), 0.028, { bend: 0.03 });
  b.block("red", [BEAM + 0.05, BEAM + 0.13], [-1.04, 1.04], [HIGH - 0.2, HIGH - 0.1], 0.012);
  for (const side of both) b.rod("iron", [BEAM, side * 0.4, HIGH - 0.14], [toe(0.3)[0], side * 0.35, 0.17], 0.02, 0.02, 8);

  // The air pump on her left: the steam cylinder over the one for the air, and pipes.
  const [ps, pl, pz] = PUMP;
  b.turned("black", [ps, pl, pz - 0.44], [ps, pl, pz - 0.06], [[0, 0.1], [0.04, 0.15], [0.12, 0.15], [0.14, 0.13], [0.86, 0.13], [0.88, 0.15], [1, 0.15]], 24);
  b.turned("jacket", [ps, pl, pz + 0.08], [ps, pl, pz + 0.44], [[0, 0.14], [0.08, 0.14], [0.1, 0.125], [0.9, 0.125], [0.92, 0.14], [1, 0.14]], 24, 1);
  b.turned("brass", [ps, pl, pz + 0.44], [ps, pl, pz + 0.55], [[0, 0.07], [0.5, 0.06], [0.7, 0.03], [1, 0.02]], 16, 1);
  for (const x of both) b.rod("frame", [ps + x * 0.09, pl, pz - 0.08], [ps + x * 0.09, pl, pz + 0.1], 0.018, 0.018, 8);
  b.block("frame", [ps - 0.1, ps + 0.1], [R - 0.04, pl], [pz - 0.02, pz + 0.04], 0.01);
  b.pipe("copper", [[ps, pl + 0.05, pz + 0.5], [ps - 0.1, 0.62, pz + 0.66], [3.0, 0.52, pz + 0.66]], 0.016, { bend: 0.1 });
  b.pipe("worn", [[ps + 0.14, pl, pz + 0.3], [ps + 0.4, 0.68, pz + 0.3], [smoke - 0.4, R + 0.09, pz + 0.3], [smoke - 0.4, R - 0.05, pz + 0.3]], 0.02, { bend: 0.1 });
  b.pipe("worn", [[ps, pl + 0.13, pz - 0.36], [ps, 1.22, pz - 0.36], [ps, 1.22, 1.1], [1.3, 1.1, 1.05]], 0.02, { bend: 0.1 });
  // The reservoir lies across under the cab, and the train pipe goes back from it.
  b.turned("black", [1.15, -1.06, 1.05], [1.15, 1.06, 1.05], [[0, 0], [0, 0.1], [0.02, 0.17], [0.05, 0.19], [0.95, 0.19], [0.98, 0.17], [1, 0.1], [1, 0]], 26);
  for (const l of [-0.6, 0.6]) b.ring("worn", [1.15, l, 1.05], [0, 1, 0], 0.194, 0.01, 26, 4);
  b.pipe("worn", [[1.15, -0.3, 0.9], [0.2, -0.3, 0.86], [-0.2, -0.3, 0.7], [-0.6, -0.3, 0.9]], 0.022, { bend: 0.12 });
  // An iron apron over the draw bar, and the bar itself.
  b.box("worn", [-0.36, 0.34], [-0.62, 0.62], [F - 0.045, F - 0.03]).block("iron", [-0.5, 0.4], [-0.07, 0.07], [0.86, 0.94], 0.01);
});
export const PUMP = [3.9, 0.86, 2.2];

// The iron over the drivers in the cab, the stand of the brake valve, and what holds the gauge for the air.
export const VALVE = [2.12, -0.8, 2.42], AIR = [2.2, -0.29, 2.84], TURNCOCK = [2.17, -0.13, 2.3], HOOK = [0.7, W - 0.1, F + 1.74];
export const within = () => at([0, 0, 0], (b) => {
  for (const side of both) b.block("black", [BH, 2.94], order(side * 0.6, side * 1.0), [F, F + 0.15], 0.03);
  const [s, l, z] = VALVE, [gs, gl, gz] = AIR;
  b.turned("brass", [s, l, z - 0.17], [s, l, z], [[0, 0.03], [0.1, 0.046], [0.3, 0.05], [0.5, 0.064], [0.78, 0.064], [0.84, 0.075], [1, 0.075]], 22, 1);
  b.pipe("copper", [[s, l, z - 0.16], [s + 0.02, l - 0.02, z - 0.4], [s + 0.02, l - 0.02, F]], 0.016, { bend: 0.06 }).pipe("copper", [[s, l + 0.05, z - 0.11], [s + 0.04, -0.52, z - 0.02], [gs + 0.02, gl, gz - 0.2], [gs + 0.02, gl, gz - 0.07]], 0.008, { bend: 0.05 });
  b.block("iron", [s, BH + 0.06], [l + 0.03, l + 0.09], [z - 0.13, z - 0.09], 0.005);
  b.turned("brass", [gs + 0.05, gl, gz], [gs - 0.016, gl, gz], [[0, 0], [0, 0.07], [0.8, 0.084], [0.92, 0.09], [1, 0.084], [1, 0.076]], 28);
  b.turned("brass", [BH, TURNCOCK[1], TURNCOCK[2]], [TURNCOCK[0] + 0.02, TURNCOCK[1], TURNCOCK[2]], [[0, 0.028], [0.4, 0.026], [0.5, 0.016], [1, 0.013]], 12);
  b.pipe("iron", [[HOOK[0], W - 0.045, HOOK[2] + 0.06], [HOOK[0], HOOK[1], HOOK[2] + 0.06], [HOOK[0], HOOK[1], HOOK[2] + 0.02]], 0.007, { bend: 0.03 });
}, 3);
// The handle turns about the upright.
export const handle = () => at(VALVE, (b) => {
  const [s, l, z] = VALVE;
  b.turned("brass", [s, l, z], [s, l, z + 0.05], [[0, 0.03], [0.7, 0.026], [1, 0.012]], 14, 1).rod("brass", [s, l, z + 0.025], [s - 0.15, l, z + 0.035], 0.012, 0.01, 8).turned("walnut", [s - 0.13, l, z + 0.034], [s - 0.25, l, z + 0.04], [[0, 0.012], [0.3, 0.02], [0.8, 0.019], [1, 0.01]], 12, 1);
}, 4);
export const turncock = () => at(TURNCOCK, (b) => {
  const [s, l, z] = TURNCOCK;
  b.ring("brass", [s, l, z], [1, 0, 0], 0.036, 0.007, 20, 6);
  for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; b.rod("brass", [s, l, z], [s, l + 0.034 * cos(a), z + 0.034 * sin(a)], 0.005, 0.005, 5); }
}, 4);
export const airHand = () => at([AIR[0] - 0.02, AIR[1], AIR[2]], (b) => { const [s, l, z] = [AIR[0] - 0.02, AIR[1], AIR[2]]; b.face("soot", [s, l + 0.004, z - 0.02], [s, l - 0.004, z - 0.02], [s, l, z + 0.058]).turned("soot", [s + 0.002, l, z], [s - 0.004, l, z], [[0, 0.007], [1, 0.005]], 10); }, 4);
export const cap = () => at(HOOK, (b) => {
  const [s, l, z] = HOOK, y = l - 0.03;
  b.turned("inBlue", [s, y, z - 0.1], [s, y, z + 0.02], [[0, 0.1], [0.3, 0.102], [0.55, 0.115], [0.8, 0.11], [1, 0.05], [1, 0]], 20, 1);
  b.cut("leather", "z", [z - 0.104, z - 0.094], [[s - 0.08, y - 0.06], [s + 0.08, y - 0.06], [s + 0.05, y - 0.15], [s - 0.05, y - 0.15]], { bevel: 0.002 });
}, 4);
// A brass cup with a lid, large enough for the spout. The running gear is drawn to another scale, so it is given one.
export const cup = (point, k = 1) => at(point, (b) => {
  const [s, l, z] = point;
  b.turned("brass", [s, l, z], [s, l, z + 0.12 * k], [[0, 0.018 * k], [0.16, 0.018 * k], [0.26, 0.044 * k], [0.72, 0.046 * k], [0.76, 0.052 * k], [0.84, 0.05 * k], [0.96, 0.02 * k], [1, 0]], 16);
});

// --- What one takes along, where it lies. ---
const SHELF = C - 0.24 - 0.145 - 0.045;
export const CAN = [BH - 0.12, -0.13, SHELF], TIN = [BH - 0.1, 0.13, SHELF], WOOD = { s: [0.08, 0.5], l: [0.62, 1.12] }, COAL = [-0.5, 0, 1.78];
export const canHere = () => at(CAN, (b) => oilCan(b, CAN, 1.1, 2.6, "copper"), 4);
export const tinHere = () => at(TIN, (b) => {
  const [s, l, z] = TIN;
  b.block("tin", [s - 0.035, s + 0.035], [l - 0.05, l + 0.05], [z, z + 0.06], 0.004);
  for (let i = 0; i < 12; i++) { const x = l - 0.04 + 0.0072 * i, y = s + 0.02 * (chance(i, 1) - 0.5); b.rod("ash", [y, x, z + 0.03], [y, x, z + 0.083], 0.002, 0.002, 4).ball("red", [y, x, z + 0.084], 0.0035, 4); }
}, 4);
export const woodHere = () => at([0, 0, 0], (b) => {
  const { s: [s0, s1], l: [l0, l1] } = WOOD;
  for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - (row >> 1); i++) {
    const s = s0 + 0.04 + 0.072 * (i + (row % 2) / 2), z = F - 0.02 + 0.066 * row;
    b.shade = 0.7 + 0.5 * chance(i, row);
    b.rod(chance(row, i) > 0.7 ? "bark" : "split", [s, l0 + 0.04 * chance(i, 2), z], [s + 0.01, l1 - 0.04 * chance(i, 3), z], 0.034, 0.031, 6);
  }
}, 5);
// The coal at the gate of the tender, between its two water legs.
export const heap = () => at([0, 0, 0], (b) => {
  const high = (s, l) => 1.42 + 0.95 * ((-0.32 - s) / 0.9) * (1 - 0.18 * (l / 0.8) ** 2) + 0.05 * (chance(s * 9, l * 7) - 0.5);
  b.surface("coal", Array.from({ length: 9 }, (_, i) => Array.from({ length: 11 }, (_, j) => { const s = -0.3 - 0.9 * (i / 8), l = -0.8 + 0.16 * j; return [s, l, high(s, l)]; })));
  for (let i = 0; i < 230; i++) { const s = -0.34 - 0.84 * chance(i, 1), l = 1.5 * (chance(i, 2) - 0.5); b.shade = 0.8 + 0.4 * chance(i, 3); let n = 0; b.lump("coal", [s, l, high(s, l) + 0.01], 0.035 + 0.06 * chance(i, 4) ** 2, () => chance(i, 5 + n++)); }
  for (let i = 0; i < 24; i++) { let n = 0; b.lump("coal", [-0.25 + 0.5 * chance(i, 6) ** 2, 0.9 * (chance(i, 7) - 0.5), F - 0.02], 0.014 + 0.02 * chance(i, 8), () => chance(i, 30 + n++)); }
  b.shade = 0.8;
  // Boards across the gate hold the foot of it.
  for (const z of [1.1, 1.27]) b.block("board", [-0.31, -0.27], [-0.82, 0.82], [z, z + 0.15], 0.006);
}, 6);
export const shovel = () => at([0, 0, 0], (b) => {
  const foot = [-0.5, -0.36, 1.82], grip = [0.12, -0.52, 2.35];
  b.rod("ash", foot, grip, 0.018, 0.016, 9).rod("ash", [grip[0], grip[1] - 0.06, grip[2] + 0.01], [grip[0], grip[1] + 0.06, grip[2] + 0.01], 0.016, 0.016, 8);
  stick(b, "worn", [foot[0] + 0.05, foot[1] - 0.01, foot[2] + 0.04], [foot[0] - 0.26, foot[1] + 0.07, foot[2] - 0.1], 0.25, 0.007, [0, 0, 1]);
}, 6);
