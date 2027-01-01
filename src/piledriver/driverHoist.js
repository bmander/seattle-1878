import { chance } from "../maths.js";
import { stick } from "../machinery/things.js";
import { shop } from "../machinery/workshop.js";
import { arms, flange, globe, nuts, oilCup, pedestal, roundOf, staves } from "../mill/millParts.js";
import { cog } from "../mill/millTools.js";
import { both, CR, CY, DR, E, GEAR, PULL, VALVE_AT, YOKE } from "./driverDeck.js";
// The hoisting engine: two cylinders on one crank shaft, a pinion, the big wheel, and the drum
// that runs loose until the friction takes hold of it. Static parts are drawn into b, and into f
// what only shows from nearby. Parts that move have a shop of their own, about their pivot.
const { cos, PI, sin } = Math;
const FRAME = 0.42; // metres from the middle to the frame on either side
export const SLIDE = { l: 0.34, arm: 0.035, phase: 2.0, long: CR.s - E + 1.25 }; // the eccentrics that work the valves, and how far they are ahead of the cranks
export const ROD = CR.s - E + 1.37; // the length of a connecting rod
const span = (l, a, b) => (l > 0 ? [a, b] : [-b, -a]);

export function frame(b, f) {
  // Skids of oak on the deck, tied across and bolted down.
  for (const l of both) {
    b.shade = 0.8;
    b.block("oak", [CY.s[0] - 0.2, E + 1.1], span(l, 0.31, 0.53), [0, 0.22], 0.015);
    nuts(f, [-2.2, -1.2, 0.05, 0.98].map((s) => [E + s, l * 0.51, 0.22]), [0, 0, 1], 0.018, { end: 1.2 });
    b.shade = 1;
    // The side frames: a box of cast iron with panels, and a foot along it.
    b.block("castGreen", [CY.s[0] - 0.1, E + 1.0], span(l, 0.32, 0.52), [0.22, 0.25], 0.008);
    b.block("castGreen", [CY.s[0] - 0.08, E + 0.97], span(l, FRAME - 0.06, FRAME + 0.06), [0.24, 0.42], 0.016);
    for (const [s0, s1] of [[-2.15, -1.45], [-1.38, -0.65], [-0.58, 0.15], [0.22, 0.9]]) b.moulding("castGreen", "l", l * (FRAME + 0.06), l, [[E + s0, 0.27], [E + s1, 0.27], [E + s1, 0.39], [E + s0, 0.39]], 0.014, 0.01);
    f.stripe("gold", "l", l * (FRAME + 0.0605), l, [[E - 2.12, 0.29], [E + 0.87, 0.29], [E + 0.87, 0.37], [E - 2.12, 0.37]], 0.004);
  }
  b.shade = 0.75;
  for (const s of [CY.s[0] - 0.05, E - 0.35, E + 0.95]) b.block("oak", [s - 0.09, s + 0.09], [-0.32, 0.32], [0, 0.18], 0.012);
  b.shade = 1;
  b.block("castGreen", [CY.s[0] + 0.02, CY.s[0] + 0.14], [-0.38, 0.38], [0.25, 0.4], 0.012).block("castGreen", [E + 0.76, E + 0.88], [-0.38, 0.38], [0.25, 0.4], 0.012);
  // A drip pan between the frames, with what has run into it.
  b.shade = 0.7;
  b.box("rust", [E - 1.05, E + 0.72], [-0.31, 0.31], [0.185, 0.19]).box("oiled", [E - 1.0, E + 0.68], [-0.27, 0.27], [0.19, 0.193]);
  b.shade = 1;
  for (const l of both) {
    pedestal(b, "castGreen", [CR.s, l * FRAME, CR.z], 0.036, 0.11, 0.42);
    pedestal(b, "castGreen", [DR.s, l * FRAME, DR.z], 0.041, 0.12, 0.42);
  }
  // The plate of the maker says nothing that we know, and so it is worn smooth.
  b.block("brass", [E - 0.42, E - 0.12], [0.481, 0.487], [0.285, 0.375], 0.002);
  f.studs("worn", [[-0.4, 0.3], [-0.14, 0.3], [-0.14, 0.36], [-0.4, 0.36]].map(([s, z]) => [E + s, 0.487, z]), [0, 1, 0], 0.006, 0.4);
}

export function cylinders(b, f) {
  const [s0, s1] = CY.s, { z } = CR;
  for (const l of both) {
    const y = l * CY.l;
    // The barrel in a coat of walnut staves under two bands of brass, and its heads with their bolts.
    b.shade = 1;
    staves(b, "walnut", [s0 + 0.05, s1 - 0.05], [y, z], 0.1, 0.122, 18);
    for (const s of [s0 + 0.12, s1 - 0.12]) b.turned("brass", [s - 0.012, y, z], [s + 0.012, y, z], [[0, 0.1225], [0, 0.126], [1, 0.126], [1, 0.1225]], 26);
    for (const [s, k] of [[s0, 1], [s1, -1]]) {
      b.turned("castGreen", [s, y, z], [s + k * 0.05, y, z], [[0, 0.03], [0, 0.1], [0.06, 0.14], [0.9, 0.145], [1, 0.145], [1, 0.1]], 30, 0);
      nuts(f, roundOf(f, [s, y, z], [-k, 0, 0], 0.12, 8, 0.2), [-k, 0, 0], 0.011);
    }
    b.turned("castGreen", [s0 - 0.012, y, z], [s0 + 0.002, y, z], [[0, 0.05], [0.8, 0.06], [1, 0.09]], 18, 2);
    // The gland around the piston rod.
    b.turned("brass", [s1, y, z], [s1 + 0.05, y, z], [[0, 0.055], [0.3, 0.055], [0.35, 0.036], [1, 0.032], [1, 0.02]], 16);
    nuts(f, [[s1 + 0.018, y - 0.045, z], [s1 + 0.018, y + 0.045, z]], [1, 0, 0], 0.009, { end: 1.6 });
    // The valve chest on the inner side, its cover full of studs, and its own gland.
    b.block("castGreen", [s0 + 0.07, s1 - 0.07], span(l, 0.27, 0.45), [z - 0.1, z + 0.12], 0.012);
    b.block("castGreen", [s0 + 0.06, s1 - 0.06], span(l, 0.27, 0.45), [z + 0.12, z + 0.14], 0.005);
    nuts(f, [0.1, 0.21, 0.33].flatMap((x) => [0.29, 0.43].map((q) => [s0 + x, l * q, z + 0.14])), [0, 0, 1], 0.009);
    b.turned("brass", [s1 - 0.07, l * SLIDE.l, z], [s1 - 0.02, l * SLIDE.l, z], [[0, 0.03], [0.5, 0.03], [0.55, 0.02], [1, 0.018], [1, 0.012]], 14);
    // The feet to the frame, and cocks below, for the water before one starts.
    b.block("castGreen", [s0 + 0.05, s0 + 0.13], span(l, 0.36, 0.6), [0.4, z - 0.09], 0.01).block("castGreen", [s1 - 0.13, s1 - 0.05], span(l, 0.36, 0.6), [0.4, z - 0.09], 0.01);
    for (const s of [s0 + 0.035, s1 - 0.035]) f.rod("brass", [s, y, z - 0.14], [s, y, z - 0.21], 0.011, 0.009, 8).rod("brass", [s - 0.025, y, z - 0.18], [s + 0.03, y, z - 0.18], 0.006, 0.006, 6);
    // Two guide bars for the crosshead, held at the far end by a yoke from the frame.
    for (const k of both) b.block("bright", [s1 + 0.005, YOKE + 0.04], span(l, CY.l - 0.032, CY.l + 0.032), [z + k * 0.077 - 0.013, z + k * 0.077 + 0.013], 0.003);
    b.cut("castGreen", "s", [YOKE, YOKE + 0.05], [[l * 0.36, 0.42], [l * 0.65, 0.42], [l * 0.65, z + 0.115], [l * 0.47, z + 0.115], [l * 0.36, 0.55]], { bevel: 0.006, holes: [[[l * 0.522, z - 0.064], [l * 0.598, z - 0.064], [l * 0.598, z + 0.064], [l * 0.522, z + 0.064]]] });
    oilCup(f, [YOKE - 0.22, y, z + 0.09], 0.016);
    // An oiler on top of each cylinder.
    f.turned("brass", [(s0 + s1) / 2, y, z + 0.12], [(s0 + s1) / 2, y, z + 0.27], [[0, 0.014], [0.25, 0.014], [0.3, 0.034], [0.8, 0.036], [0.85, 0.02], [1, 0.012]], 14, 3).rod("brass", [(s0 + s1) / 2 - 0.035, y, z + 0.15], [(s0 + s1) / 2 + 0.035, y, z + 0.15], 0.006, 0.006, 6);
  }
  // Steam comes to both chests from the throttle valve in the middle.
  const s = s0 + 0.2, chest = 0.36;
  b.pipe("iron", [[s, -chest, z + 0.14], [s, -chest, 1.0], [s, chest, 1.0], [s, chest, z + 0.14]], 0.034, { bend: 0.09, n: 14 });
  for (const l of both) flange(b, "cast", [s, l * chest, z + 0.17], [0, 0, 1], 0.034), flange(b, "cast", [s, l * 0.17, 1.0], [0, 1, 0], 0.034);
  globe(b, [s, 0, 1.0], [0, 1, 0], [0, 0, 1], 0.034, 0.17);
  // Its spindle is turned by a rod from the lever.
  stick(b, "worn", [s, 0, 1.16], [s + 0.16, 0, 1.16], 0.025, 0.012, [0, 0, 1]);
  b.rod("worn", [s + 0.15, 0, 1.17], [VALVE_AT[0], VALVE_AT[1] - 0.03, VALVE_AT[2] + 0.06], 0.009, 0.009, 7);
  // And the exhaust joins behind them.
  b.pipe("iron", [[s0 + 0.12, -0.27, z], [s0 + 0.12, -0.12, z], [s0 + 0.05, 0.2, z]], 0.034, { bend: 0.08, n: 12 });
}

// What the levers stand on, the brake, and the pawl that holds the drum.
export function levers(b, f) {
  const [ts, tl, tz] = VALVE_AT, [ps, pl, pz] = PULL;
  b.shade = 1;
  b.block("castGreen", [ts - 0.09, ts + 0.09], [0.5, tl + 0.08], [0.235, 0.265], 0.006);
  b.turned("castGreen", [ts, tl, 0.265], [ts, tl, tz - 0.02], [[0, 0.05], [0.05, 0.03], [0.5, 0.022], [0.95, 0.028], [1, 0.04]], 14, 3);
  // A quadrant with notches keeps the throttle where one leaves it.
  b.cut("brass", "l", [tl + 0.03, tl + 0.036], [...Array.from({ length: 13 }, (_, i) => { const w = 0.35 + (i * 2.2) / 12; return [ts + 0.2 * cos(w), tz + 0.2 * sin(w)]; }), ...Array.from({ length: 13 }, (_, i) => { const w = 2.55 - (i * 2.2) / 12; return [ts + 0.17 * cos(w), tz + 0.17 * sin(w)]; })]);
  for (const w of [0.4, 2.5]) b.rod("brass", [ts, tl + 0.033, tz], [ts + 0.18 * cos(w), tl + 0.033, tz + 0.18 * sin(w)], 0.007, 0.007, 6);
  nuts(f, [[-0.06, 0.05], [0.06, 0.05]].map(([x, y]) => [ts + x, tl + y, 0.265]), [0, 0, 1], 0.01);
  // The friction lever turns a shaft across the frame. An arm on it pushes the drum against the cone of the big wheel.
  b.block("oak", [ps - 0.16, ps + 0.16], [pl - 0.09, pl + 0.09], [0, 0.07], 0.012).block("cast", [ps - 0.05, ps + 0.05], [pl + 0.03, pl + 0.065], [0.07, pz + 0.05], 0.008);
  b.rod("worn", [ps, pl + 0.08, pz], [ps, -0.36, pz - 0.0], 0.02, 0.02, 10).rod("worn", [ps, -0.355, pz], [DR.s - 0.06, -0.355, DR.z], 0.016, 0.016, 8);
  b.turned("worn", [DR.s, -0.372, DR.z], [DR.s, -0.338, DR.z], [[0, 0.075], [1, 0.075]], 18, 1);
  nuts(f, [-0.12, 0.12].map((x) => [ps + x, pl, 0.07]), [0, 0, 1], 0.014);
  // The band brake on the drum with its pedal, for letting the hammer down gently, and the pawl over the ratchet.
  const wrap = Array.from({ length: 21 }, (_, i) => { const w = -0.5 + (i * 4.5) / 20; return [w, 0.318]; });
  b.surface("worn", wrap.map(([w, q]) => [-0.318, -0.262].map((l) => [DR.s + q * cos(w), l, DR.z + q * sin(w)])));
  const last = wrap.at(-1);
  stick(b, "worn", [DR.s + 0.318 * cos(last[0]), -0.29, DR.z + 0.318 * sin(last[0])], [E + 0.02, -0.29, 0.3], 0.05, 0.008, [1, 0, 0]);
  b.rod("worn", [E + 0.02, -0.29, 0.3], [E + 0.02, 0.98, 0.3], 0.014, 0.014, 8);
  stick(b, "worn", [E + 0.02, 0.96, 0.3], [E - 0.3, 0.96, 0.17], 0.03, 0.014, [0, 1, 0]);
  b.block("cast", [E - 0.42, E - 0.28], [0.9, 1.02], [0.155, 0.175], 0.006);
  for (let i = 0; i < 4; i++) f.box("iron", [E - 0.4 + 0.032 * i, E - 0.39 + 0.032 * i], [0.905, 1.015], [0.175, 0.18]);
  stick(b, "worn", [E + 0.86, 0.1, 0.42], [E + 0.73, 0.1, 0.8], 0.03, 0.022, [0, 1, 0]);
}

// --- Parts that turn or slide. ---
export function crankShaft() {
  const at = (l) => [CR.s, l, CR.z], b = shop(at(0));
  b.open = 7;
  b.rod("worn", at(-0.54), at(0.54), 0.035, 0.035, 14);
  for (const l of both) {
    const way = l > 0 ? 0 : PI / 2, p = (q, w, y) => [CR.s + q * cos(way + w), y, CR.z + q * sin(way + w)], y = (k) => l * k;
    // A disc with a heavy side over against its pin.
    b.turned("castGreen", at(y(0.485)), at(y(0.525)), [[0, 0.04], [0, 0.17], [0.15, 0.18], [0.85, 0.18], [1, 0.17], [1, 0.06], [1, 0]], 32);
    b.cut("castGreen", "l", [y(0.525), y(0.538)], [...Array.from({ length: 9 }, (_, i) => { const q = p(0.165, PI - 0.9 + (i * 1.8) / 8, 0); return [q[0], q[2]]; }), ...[0.75, 0, -0.75].map((w) => { const q = p(0.085, PI + w, 0); return [q[0], q[2]]; })], { bevel: 0.004 });
    b.rod("worn", p(CR.arm, 0, y(0.52)), p(CR.arm, 0, y(0.625)), 0.025, 0.025, 12).turned("worn", p(CR.arm, 0, y(0.605)), p(CR.arm, 0, y(0.625)), [[0, 0.025], [0.1, 0.038], [1, 0.034]], 12, 3);
    // The eccentric for the valve, bright from its strap.
    const e = (k) => p(SLIDE.arm, SLIDE.phase, y(SLIDE.l + k));
    b.turned("bright", e(-0.02), e(0.02), [[0, 0.036], [0, 0.085], [0.2, 0.085], [0.25, 0.078], [0.75, 0.078], [0.8, 0.085], [1, 0.085], [1, 0.036]], 26);
  }
  cog(b, "l", GEAR.small, 0.11, GEAR.teeth, at(0.255));
  return b;
}
export function mainShaft() {
  const at = (l) => [DR.s, l, DR.z], b = shop(at(0));
  b.open = 7;
  b.rod("worn", at(-1.0), at(1.0), 0.04, 0.04, 16);
  // The big wheel, its teeth in a ring, on six arms, with the cone for the friction on its inner side.
  b.turned("cast", at(0.2), at(0.31), [[0, 0.52], [0, 0.585], [1, 0.585], [1, 0.52], [0.7, 0.51], [0.3, 0.51], [0, 0.52]], 56);
  const teeth = GEAR.teeth * GEAR.times;
  for (let i = 0; i < teeth; i++) {
    const w = (i * 2 * PI) / teeth, q = (r, a, l) => [DR.s + r * cos(w + a), l, DR.z + r * sin(w + a)];
    b.shade = 0.9 + 0.2 * chance(i, 6);
    b.face("worn", q(0.612, -0.008, 0.2), q(0.612, 0.008, 0.2), q(0.612, 0.008, 0.31), q(0.612, -0.008, 0.31));
    for (const k of both) b.face("worn", q(0.612, k * 0.008, 0.2), q(0.612, k * 0.008, 0.31), q(0.583, k * 0.016, 0.31), q(0.583, k * 0.016, 0.2)), b.face("worn", q(0.583, -0.016, k > 0 ? 0.31 : 0.2), q(0.612, -0.008, k > 0 ? 0.31 : 0.2), q(0.612, 0.008, k > 0 ? 0.31 : 0.2), q(0.583, 0.016, k > 0 ? 0.31 : 0.2));
  }
  b.shade = 1;
  arms(b, "cast", at(0.255), [0, 1, 0], [0.07, 0.515], 6, [0.045, 0.032], [0.03, 0.022]);
  b.turned("cast", at(0.17), at(0.335), [[0, 0.04], [0, 0.09], [0.2, 0.1], [0.8, 0.1], [1, 0.09], [1, 0.04]], 22);
  b.turned("oak", at(0.165), at(0.2), [[0, 0.24], [0, 0.26], [1, 0.29], [1, 0.24]], 36);
  // The winch heads outside the frame, worn bright by the lines.
  for (const l of both) b.turned("worn", at(l * 0.6), at(l * 0.98), [[0, 0.04], [0, 0.165], [0.06, 0.172], [0.12, 0.165], [0.22, 0.125], [0.5, 0.108], [0.8, 0.128], [0.9, 0.17], [0.95, 0.182], [1, 0.175], [1, 0.05], [1, 0]], 30);
  // Three turns of the pile line lie on the one to starboard.
  for (let i = 0; i < 3; i++) { b.shade = 0.8 + 0.1 * i; b.ring("rope", at(-0.74 - i * 0.034), [0, 1, 0.02], 0.128, 0.016, 24, 6); }
  return b;
}
export function drum() {
  const at = (l) => [DR.s, l, DR.z], b = shop(at(0));
  b.open = 7;
  b.turned("cast", at(-0.32), at(0.16), [[0, 0.05], [0, 0.31], [0.06, 0.31], [0.09, 0.3], [0.1, DR.r - 0.03], [0.9, DR.r - 0.03], [0.91, 0.3], [0.94, 0.31], [1, 0.31], [1, 0.05]], 40);
  // Six holes in each flange lighten it, and by the bolt in one of them the line is fast.
  for (const [l, k] of [[-0.3205, -1], [0.1605, 1]]) for (let i = 0; i < 6; i++) { const w = (i * PI) / 3, c = [DR.s + 0.2 * cos(w), l, DR.z + 0.2 * sin(w)]; b.turned("soot", c, [c[0], l + k * 0.001, c[2]], [[0, 0.045], [1, 0.045]], 14, 1).ring("cast", c, [0, 1, 0], 0.047, 0.006, 16, 5); }
  // The ratchet by the big wheel.
  b.cut("cast", "l", [0.09, 0.125], Array.from({ length: 24 }, (_, i) => { const w = (i * PI) / 12; return [[DR.s + 0.315 * cos(w), DR.z + 0.315 * sin(w)], [DR.s + 0.345 * cos(w + 0.03), DR.z + 0.345 * sin(w + 0.03)]]; }).flat(), { bevel: 0 });
  for (let i = 0; i < 9; i++) { b.shade = 0.75 + 0.35 * chance(i, 1); b.ring("rope", at(-0.255 + i * 0.041), [0, 1, 0.02], DR.r - 0.008, 0.0205, 30, 6); }
  return b;
}
// The connecting rod from its pin, the crosshead with the piston rod, and the same for a valve.
export function rod() {
  const b = shop();
  b.open = 7;
  b.turned("worn", [-0.05, 0, 0], [-ROD + 0.04, 0, 0], [[0, 0.017], [0.5, 0.023], [1, 0.017]], 12);
  // A strap with its gib and cotter at the big end, and an eye at the small one.
  b.block("bright", [-0.085, 0.052], [-0.028, 0.028], [-0.052, 0.052], 0.01).turned("bronze", [0, -0.034, 0], [0, 0.034, 0], [[0, 0.026], [0, 0.04], [1, 0.04], [1, 0.026]], 18);
  b.box("worn", [-0.074, -0.058], [-0.012, 0.012], [-0.075, 0.08]);
  b.turned("bright", [-ROD, -0.026, 0], [-ROD, 0.026, 0], [[0, 0.02], [0, 0.036], [1, 0.036], [1, 0.02]], 16);
  oilCup(b, [0, 0, 0.05], 0.013);
  return b;
}
export function crosshead(steam = 0.62) {
  const b = shop();
  b.open = 7;
  b.block("cast", [-0.065, 0.065], [-0.042, 0.042], [-0.062, 0.062], 0.008).block("bronze", [-0.07, 0.07], [-0.03, 0.03], [0.054, 0.0635], 0.002).block("bronze", [-0.07, 0.07], [-0.03, 0.03], [-0.0635, -0.054], 0.002);
  b.rod("steel", [-0.06, 0, 0], [-steam, 0, 0], 0.017, 0.017, 12).turned("cast", [-0.1, 0, 0], [-0.06, 0, 0], [[0, 0.024], [1, 0.032]], 14, 2);
  b.turned("worn", [0, -0.052, 0], [0, 0.052, 0], [[0, 0.02], [1, 0.02]], 12, 1);
  return b;
}
export function valveRod() {
  const b = shop(), { long } = SLIDE;
  b.open = 7;
  b.turned("bronze", [0, -0.017, 0], [0, 0.017, 0], [[0, 0.086], [0, 0.104], [1, 0.104], [1, 0.086]], 26);
  for (const z of both) b.block("bronze", [-0.02, 0.02], [-0.014, 0.014], z > 0 ? [0.1, 0.13] : [-0.13, -0.1], 0.004);
  stick(b, "worn", [-0.1, 0, 0], [-long, 0, 0], 0.034, 0.012, [0, 1, 0]);
  return b.rod("worn", [-long, -0.02, 0], [-long, 0.02, 0], 0.018, 0.018, 10);
}
export function valveStem() {
  const b = shop();
  b.open = 7;
  return b.block("worn", [-0.05, 0.022], [-0.017, 0.017], [-0.022, 0.022], 0.005).rod("steel", [-0.05, 0, 0], [-0.62, 0, 0], 0.01, 0.01, 9);
}
// A lever in an iron socket, with a grip of walnut that hands have polished.
export function lever(at, long, paint = "worn", latch = false) {
  const b = shop(at), [s, l, z] = at;
  b.open = 8;
  b.turned("cast", [s, l - 0.028, z], [s, l + 0.028, z], [[0, 0.036], [1, 0.036]], 16, 1);
  stick(b, paint, [s, l, z - 0.06], [s, l, z + long], 0.036, 0.016, [0, 1, 0]);
  b.turned("walnut", [s, l, z + long - 0.02], [s, l, z + long + 0.2], [[0, 0.014], [0.06, 0.021], [0.4, 0.023], [0.75, 0.02], [0.9, 0.025], [1, 0.014]], 14, 1);
  b.turned("brass", [s, l, z + long - 0.04], [s, l, z + long], [[0, 0.021], [1, 0.022]], 12, 1);
  if (latch) b.pipe("worn", [[s + 0.03, l, z + long + 0.12], [s + 0.045, l, z + long - 0.02], [s + 0.024, l, z + long - 0.08], [s + 0.024, l, z + 0.2]], 0.005, { bend: 0.03, n: 5 });
  return b;
}
