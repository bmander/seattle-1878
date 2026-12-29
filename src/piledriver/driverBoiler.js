import { chance } from "../maths.js";
import { stick } from "../machinery/things.js";
import { flange, globe, handWheel, nuts, roundOf } from "../mill/millParts.js";
import { shop } from "../machinery/workshop.js";
import { A, B, both, BUTTS, CY, MAIN, UP } from "./driverDeck.js";
// The upright boiler with its fittings, its stack, and the small pump that feeds it. b is what one
// sees from afar, f what only shows from nearby.
const { cos, PI, sin } = Math;
const { s, r, foot, top } = UP, at = (z) => [s, 0, z];
export const VALVE = [s + 0.2, 0.2, top + 0.3], WHISTLE = [s - 0.2, 0.15, top + 0.5];
export const GAUGE = [s - 0.1, -r - 0.066, 1.98], GLASS = [s + 0.36, -0.48, 1.42]; // the dial, and the foot of the glass
export const FEED = [s + 0.74, -0.82]; // the pump
export const DAMPER = { s: s - 0.05, z: 3.25, pull: [s + 0.24, -0.45, 1.95] };
export const DOOR = [s + 0.25, -r - 0.125, 0.82]; // the hinge of the fire door
export const COCK = [FEED[0], FEED[1], 1.34]; // the little wheel that lets steam to the pump
export const MATCHES = [s - 0.45, -0.29, 1.395];
export const PULL = [s - 0.36, -0.44, 1.45]; // the grip on the cord of the whistle
const STACK = [2.9, 5.1];
const round = (w, q, z) => [s + q * cos(w), q * sin(w), z]; // on a circle about the boiler, from the bow to port
// Something flat upon the shell, from one angle to another.
const patch = (b, paint, [w0, w1], [z0, z1], q) => b.surface(paint, Array.from({ length: 9 }, (_, i) => { const w = w0 + ((w1 - w0) * i) / 8; return [round(w, q, z0), round(w, q, z1)]; }));

export function shell(b, f) {
  // It stands on a cast base, a little off the iron on the deck, on bricks.
  for (const [i, [x, y]] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].entries()) { b.shade = 0.8 + 0.1 * i; b.block("firebrick", [s + x * 0.48 - 0.1, s + x * 0.48 + 0.1], [y * 0.46 - 0.06, y * 0.46 + 0.06], [0.006, 0.05], 0.006); }
  b.shade = 0.9;
  b.block("cast", [s - 0.58, s + 0.58], [-0.6, 0.6], [0.05, 0.11], 0.02);
  b.turned("cast", at(0.11), at(0.5), [[0, r + 0.09], [0.12, r + 0.09], [0.2, r + 0.05], [0.9, r + 0.035], [0.92, r + 0.06], [1, r + 0.06], [1, r]], 40);
  nuts(f, [[-0.5, -0.52], [0.5, -0.52], [0.5, 0.52], [-0.5, 0.52]].map(([x, y]) => [s + x, y, 0.11]), [0, 0, 1], 0.018);
  // Three courses of plate, the ones above inside those below, and each with a seam at another place.
  const laps = [0.5, 1.14, 1.8, top];
  for (let i = 1; i < 4; i++) {
    const q = r - 0.006 * (i - 1), seam = 0.9 + 2.1 * i, [z0, z1] = [laps[i - 1], laps[i]];
    b.shade = 1.35 + 0.15 * chance(i, 4);
    b.turned("iron", at(z0 - 0.03), at(z1 + 0.03), [[0, q], [1, q]], 44);
    b.shade = 1.2;
    patch(b, "iron", [seam - 0.09, seam + 0.09], [z0, z1], q + 0.006);
    f.studs("iron", Array.from({ length: 13 }, (_, k) => k).flatMap((k) => [-0.045, 0.045].map((w) => round(seam + w, q + 0.006, z0 + 0.05 + ((z1 - z0 - 0.1) * k) / 12))), [cos(seam), sin(seam), 0], 0.012, 0.8);
    // Rivets all round, head by head, each looking outward.
    b.turned("iron", at(z1 - 0.045), at(z1 + 0.045), [[0, q + 0.001], [0, q + 0.008], [1, q + 0.008], [1, q - 0.005]], 44);
    for (let k = 0; k < 40; k++) { const w = (k * PI) / 20; f.studs("iron", both.map((d) => round(w + (d > 0 ? 0 : PI / 40), q + 0.008, z1 + d * 0.022)), [cos(w), sin(w), 0], 0.011, 0.8); }
  }
  // Hand holes with their dogs, by which the mud is washed out, and plugs.
  for (const [w, z] of [[0.7, 0.66], [2.6, 0.66], [-2.2, 0.66], [1.6, 1.5], [0.7, 2.25]]) {
    const n = [cos(w), sin(w), 0], p = round(w, r + 0.004, z), q = round(w, r + 0.03, z);
    f.turned("cast", p, q, [[0, 0.085], [0.6, 0.085], [1, 0.07]], 18, 3);
    f.turned("worn", q, round(w, r + 0.055, z), [[0, 0.022], [1, 0.018]], 6, 3);
    f.rod("cast", [q[0] - 0.07 * n[1], q[1] + 0.07 * n[0], z], [q[0] + 0.07 * n[1], q[1] - 0.07 * n[0], z], 0.012, 0.012, 6);
  }
  // The smoke box, drawn in to the stack.
  b.shade = 0.9;
  b.turned("iron", at(top), at(top + 0.42), [[0, r + 0.03], [0.06, r + 0.03], [0.1, r - 0.01], [0.3, r - 0.05], [0.8, 0.23], [0.95, 0.2], [0.96, 0.24], [1, 0.24], [1, 0.18]], 36);
  nuts(f, roundOf(f, at(top + 0.03), [0, 0, 1], r - 0.03, 16), [0, 0, 1], 0.012);
}

export function fittings(b, f) {
  // The fire door looks to the starboard side. This is its frame. The door itself is fireDoor().
  const face = -r - 0.09, door = face - 0.035;
  b.shade = 0.9;
  b.cut("cast", "l", [face, -r + 0.14], [[s - 0.27, 0.58], [s + 0.27, 0.58], [s + 0.27, 0.96], [s + 0.16, 1.05], [s - 0.16, 1.05], [s - 0.27, 0.96]], { bevel: 0.01 });
  for (const z of [0.72, 0.9]) b.rod("iron", [DOOR[0], door - 0.005, z - 0.04], [DOOR[0], door - 0.005, z + 0.04], 0.016, 0.016, 8);
  // The ash pit, with the bars over it, the pan pulled out a little, and what lies in it.
  b.block("soot", [s - 0.2, s + 0.2], [-r - 0.1, -r + 0.1], [0.14, 0.34], 0.01);
  b.shade = 0.7;
  for (const x of both) b.box("rust", x > 0 ? [s + 0.17, s + 0.176] : [s - 0.176, s - 0.17], [-r - 0.32, -r - 0.08], [0.12, 0.2]);
  b.box("rust", [s - 0.176, s + 0.176], [-r - 0.326, -r - 0.32], [0.12, 0.21]).box("rust", [s - 0.176, s + 0.176], [-r - 0.32, -r - 0.08], [0.115, 0.12]);
  b.shade = 0.9;
  b.surface("ashes", Array.from({ length: 6 }, (_, i) => Array.from({ length: 8 }, (_, j) => [s - 0.168 + 0.048 * j, -r - 0.315 + 0.045 * i, 0.135 + 0.03 * chance(i, j) + 0.008 * i])));
  for (let i = 0; i < 9; i++) f.rod("rust", [s - 0.16 + 0.04 * i, -r - 0.106, 0.355], [s - 0.16 + 0.04 * i, -r + 0.05, 0.355], 0.009, 0.009, 5);
  // A shelf around the shell, where the kettle of the crew keeps warm.
  b.shade = 0.8;
  b.block("rust", [s - 0.62, s - 0.4], [-0.34, 0.02], [1.38, 1.395], 0.003);
  f.turned("tin", [s - 0.55, -0.16, 1.395], [s - 0.55, -0.16, 1.58], [[0, 0.075], [0.75, 0.055], [0.8, 0.06], [0.9, 0.045], [1, 0.008]], 16, 1).pipe("tin", [[s - 0.55, -0.23, 1.44], [s - 0.55, -0.28, 1.5], [s - 0.55, -0.3, 1.56]], 0.011, { bend: 0.03, n: 7 });

  // The safety valve: its body, a lever over the spindle, and a ball that is set to ninety pounds.
  const [vs, vl] = VALVE, z = top + 0.33;
  b.shade = 1;
  b.turned("brass", [vs, vl, top + 0.1], [vs, vl, z - 0.03], [[0, 0.05], [0.12, 0.05], [0.14, 0.03], [0.45, 0.03], [0.6, 0.052], [0.9, 0.052], [1, 0.03]], 16, 3);
  b.block("brass", [vs + 0.03, vs + 0.055], [vl - 0.02, vl + 0.02], [top + 0.24, z + 0.03], 0.004).rod("worn", [vs, vl, z - 0.05], [vs, vl, z], 0.008, 0.008, 6);
  stick(b, "worn", [vs + 0.05, vl, z + 0.005], [vs - 0.62, vl, z + 0.025], 0.012, 0.026, [0, 1, 0]);
  b.turned("cast", [vs - 0.55, vl, z - 0.13], [vs - 0.55, vl, z + 0.02], [[0, 0.03], [0.1, 0.06], [0.5, 0.078], [0.88, 0.055], [0.9, 0.018], [1, 0.018]], 18, 1);
  for (let i = 0; i < 6; i++) f.box("soot", [vs - 0.2 - 0.05 * i, vs - 0.197 - 0.05 * i], [vl - 0.007, vl + 0.007], [z + 0.022, z + 0.03]);
  // The whistle, with its bell and the lever for the cord.
  const [ws, wl] = WHISTLE;
  b.turned("brass", [ws, wl, top + 0.1], [ws, wl, top + 0.33], [[0, 0.035], [0.1, 0.035], [0.12, 0.018], [0.6, 0.018], [0.75, 0.03], [0.85, 0.046], [1, 0.046]], 16, 3);
  b.turned("brass", [ws, wl, top + 0.355], [ws, wl, top + 0.56], [[0, 0.04], [0, 0.046], [0.82, 0.046], [0.94, 0.03], [0.95, 0.012], [1, 0.01]], 18, 1).rod("worn", [ws, wl, top + 0.33], [ws, wl, top + 0.36], 0.008, 0.008, 6);
  b.pipe("worn", [[ws, wl, top + 0.24], [ws - 0.12, wl - 0.02, top + 0.25], [ws - 0.2, wl - 0.04, top + 0.21]], 0.007, { bend: 0.03, n: 5 });
  f.pipe("rope", [[ws - 0.2, wl - 0.04, top + 0.21], [ws - 0.14, -0.2, top - 0.3], [PULL[0], -0.42, 1.75], [PULL[0], PULL[1], 1.5]], 0.005, { bend: 0.1, n: 4 });

  // The glass between its two cocks, with rods to guard it and a drain, and three cocks to try the water by.
  const [gs, gl, gz] = GLASS;
  for (const x of [gz, gz + 0.36]) {
    b.rod("brass", [s + 0.29, -0.38, x], [gs + 0.02, gl - 0.03, x], 0.014, 0.014, 10).ball("brass", [gs, gl, x], 0.024, 8);
    f.turned("brass", [gs, gl, x + (x > gz ? -0.05 : 0.02)], [gs, gl, x + (x > gz ? -0.02 : 0.05)], [[0, 0.017], [1, 0.017]], 6, 1);
    f.rod("brass", [gs + 0.02, gl, x], [gs + 0.08, gl, x], 0.007, 0.007, 6).rod("walnut", [gs + 0.08, gl, x - 0.03], [gs + 0.08, gl, x + 0.03], 0.009, 0.009, 6);
  }
  b.rod("jacket", [gs, gl, gz], [gs, gl, gz + 0.36], 0.009, 0.009, 8);
  for (const x of both) f.rod("brass", [gs + x * 0.026, gl - 0.022, gz], [gs + x * 0.026, gl - 0.022, gz + 0.36], 0.003, 0.003, 5);
  f.pipe("copper", [[gs, gl, gz - 0.02], [gs, gl, gz - 0.2], [gs + 0.03, gl - 0.02, gz - 0.7], [gs + 0.03, gl - 0.02, 0.1]], 0.007, { bend: 0.05, n: 6 });
  for (const [i, w] of [-0.62, -0.5, -0.38].entries()) {
    const n = [cos(w), sin(w), 0], x = 1.48 + 0.12 * i, p = round(w, r, x), q = round(w, r + 0.09, x);
    f.turned("brass", p, q, [[0, 0.02], [0.2, 0.012], [0.5, 0.012], [0.6, 0.018], [1, 0.012]], 10, 3).rod("walnut", [q[0] - 0.02 * n[0], q[1] - 0.02 * n[1], x + 0.012], [q[0] - 0.02 * n[0], q[1] - 0.02 * n[1], x + 0.07], 0.007, 0.009, 7).rod("brass", q, [q[0], q[1], x - 0.035], 0.008, 0.007, 7);
  }
  // The gauge on its bent pipe.
  const [ds, , dz] = GAUGE;
  b.pipe("brass", [[ds, -r + 0.04, 1.7], [ds, -r - 0.05, 1.7], [ds, -r - 0.05, 1.78], [ds - 0.03, -r - 0.05, 1.8], [ds, -r - 0.05, 1.83], [ds, -r - 0.05, 1.86]], 0.009, { bend: 0.025 });
  b.turned("brass", [ds, -r + 0.01, dz], [ds, -r - 0.075, dz], [[0, 0.1], [0.1, 0.13], [0.85, 0.13], [0.86, 0.142], [1, 0.138], [1, 0.122], [0.9, 0.12]], 32, 2);
}

// The stack, with its damper, stays, and a cage against sparks for the sake of all the wood about.
export function stack(b, f) {
  const [z0, z1] = STACK, n = 3;
  for (let i = 0; i < n; i++) {
    const [a, c] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n], q = 0.183 - 0.004 * i;
    b.shade = 0.9 + 0.5 * chance(i, 14);
    b.turned("soot", at(a), at(c + 0.03), [[0, q], [1, q]], 26);
    b.turned("iron", at(c - 0.02), at(c + 0.03), [[0, q], [0, q + 0.004], [1, q + 0.004], [1, q - 0.004]], 26);
    f.circle("iron", at(c + 0.005), [0, 0, 1], q + 0.006, 22, 0.008, 0.8);
    f.studs("iron", Array.from({ length: 12 }, (_, k) => [s + q, 0, a + 0.05 + 0.055 * k]), [1, 0, 0], 0.008, 0.8);
  }
  b.shade = 1;
  b.turned("rust", at(z0 + 0.32), at(z0 + 0.38), [[0, 0.183], [0, 0.192], [1, 0.192], [1, 0.183]], 26);
  // The cage: a cone below, wire around, and a lid that lets the smoke out at the sides.
  b.turned("rust", at(z1), at(z1 + 0.16), [[0, 0.18], [1, 0.31]], 24).turned("rust", at(z1 + 0.46), at(z1 + 0.56), [[0, 0.315], [0.2, 0.315], [1, 0.06], [1, 0]], 24);
  for (let i = 0; i < 6; i++) b.ring("rust", at(z1 + 0.18 + 0.05 * i), [0, 0, 1], 0.31, 0.006, 24, 4);
  for (let i = 0; i < 24; i++) { const w = (i * PI) / 12; b.rod("rust", round(w, 0.31, z1 + 0.15), round(w, 0.31, z1 + 0.47), 0.005, 0.005, 4, 0); }
  // A band with eyes, and three stays: two to the stern, and one to the braces of the leads.
  b.turned("rust", at(4.62), at(4.68), [[0, 0.176], [0, 0.186], [1, 0.186], [1, 0.176]], 24);
  for (const [w, end] of [[-2.28, [-A + 1.05, -B + 0.12, 0.13]], [2.13, [-A + 1.7, B - 0.12, 0.13]], [0, [3.72, 0, 6]]]) {
    const p = round(w, 0.2, 4.65);
    b.rod("iron", p, end, 0.006, 0.006, 4, 0);
    f.ring("rust", p, [0, 0, 1], 0.025, 0.007, 10, 5);
  }
}

export function piping(b, f) {
  // Steam from the top of the boiler over a stop valve, down and along to the engine.
  const p = [s + 0.2, -0.15], q = [s + 0.95, -0.15], end = CY.s[0] + 0.2;
  b.shade = 1;
  b.pipe("copper", [[...p, top + 0.12], [...p, top + 0.6], [...q, top + 0.6], [...q, 1.0], [end, -0.15, 1.0], [end, 0, 1.0]], 0.036, { bend: 0.12, n: 14 });
  flange(b, "cast", [...p, top + 0.2], [0, 0, 1], 0.036);
  flange(b, "cast", [...q, 1.9], [0, 0, 1], 0.036);
  globe(b, [q[0], q[1], MAIN[2]], [0, 0, 1], [0, -1, 0], 0.036, 0.29);
  // Rags wound about the upright, that nobody burns a hand.
  for (let i = 15; i < 25; i++) { b.shade = 0.7 + 0.4 * chance(i, 51); b.turned("duck", [...q, 1.12 + i * 0.03], [...q, 1.155 + i * 0.03], [[0, 0.046], [0.5, 0.053], [1, 0.047]], 12); }
  // The exhaust goes back into the stack, to make the fire draw.
  b.shade = 1;
  const x = CY.s[0] - 0.25;
  b.pipe("iron", [[CY.s[0] + 0.05, 0.2, 0.62], [x, 0.2, 0.62], [x, 0.2, 3.35], [s + 0.16, 0.05, 3.35]], 0.045, { bend: 0.14, n: 14 });
  for (const z of [1.3, 2.7]) flange(b, "cast", [x, 0.2, z], [0, 0, 1], 0.045);
  stick(b, "rust", [s + r - 0.02, 0.2, 2.2], [x, 0.2, 2.2], 0.03, 0.008, [0, 1, 0]);

  // The feed pump: a steam cylinder above, water below, a fly wheel at its side, on a cast foot.
  const [ps, pl] = FEED;
  b.block("cast", [ps - 0.13, ps + 0.13], [pl - 0.13, pl + 0.13], [0.006, 0.06], 0.012);
  b.turned("castGreen", [ps, pl, 0.06], [ps, pl, 0.42], [[0, 0.1], [0.1, 0.1], [0.12, 0.07], [0.85, 0.07], [0.87, 0.092], [1, 0.092]], 18, 3);
  b.turned("castGreen", [ps, pl, 0.7], [ps, pl, 0.97], [[0, 0.1], [0.1, 0.1], [0.12, 0.082], [0.86, 0.082], [0.88, 0.1], [0.97, 0.1], [1, 0.08]], 18, 1);
  nuts(f, roundOf(f, [ps, pl, 0.97], [0, 0, 1], 0.078, 6), [0, 0, 1], 0.011);
  for (const k of both) b.rod("worn", [ps + k * 0.075, pl, 0.42], [ps + k * 0.075, pl, 0.7], 0.01, 0.01, 7);
  b.rod("steel", [ps, pl, 0.42], [ps, pl, 0.7], 0.012, 0.012, 8).block("worn", [ps - 0.03, ps + 0.03], [pl - 0.03, pl + 0.03], [0.53, 0.59], 0.005);
  b.rod("worn", [ps, pl - 0.19, 0.56], [ps, pl, 0.56], 0.014, 0.014, 8);
  // Its pipes: water in from the cask and on into the boiler over a check valve, and steam from above.
  b.pipe("copper", [[ps, pl + 0.08, 0.25], [s + 0.6, -0.5, 0.25], [s + 0.42, -0.34, 0.6]], 0.016, { bend: 0.08 });
  f.turned("brass", [s + 0.6, -0.5, 0.25], [s + 0.6, -0.5, 0.34], [[0, 0.03], [0.5, 0.034], [0.8, 0.02], [1, 0.02]], 10, 1);
  const [cs, cl] = BUTTS[0], low = 0.03, x0 = ps + 0.06;
  b.pipe("iron", [[x0, pl + 0.06, 0.2], [x0, pl + 0.24, 0.2], [x0, pl + 0.24, low], [x0, cl - 0.62, low], [cs, cl - 0.62, low], [cs, cl - 0.4, low], [cs, cl - 0.4, 1.03], [cs, cl - 0.16, 1.03], [cs, cl - 0.16, 0.5]], 0.02, { bend: 0.07 });
  b.pipe("copper", [[ps, pl, 0.97], [ps, pl, 1.2], [s + 0.44, -0.36, 1.2]], 0.011, { bend: 0.06 }).turned("brass", [ps, pl, 1.14], [ps, pl, 1.26], [[0, 0.018], [0.3, 0.03], [0.7, 0.03], [1, 0.014]], 12, 1).rod("steel", [ps, pl, 1.25], [ps, pl, 1.36], 0.007, 0.007, 7);
}

// --- What a hand moves, each about its own pivot. ---
// The fire door with its straps, a latch, and a slide for air.
export function fireDoor() {
  const b = shop(DOOR), face = -r - 0.09, door = face - 0.035;
  b.open = 7;
  b.shade = 0.9;
  b.cut("cast", "l", [door, face], [[s - 0.21, 0.64], [s + 0.21, 0.64], [s + 0.21, 0.92], [s + 0.13, 0.99], [s - 0.13, 0.99], [s - 0.21, 0.92]], { bevel: 0.012 });
  b.moulding("cast", "l", door, -1, [[s - 0.17, 0.68], [s + 0.17, 0.68], [s + 0.17, 0.9], [s - 0.17, 0.9]], 0.018, 0.01);
  for (const z of [0.72, 0.9]) b.block("iron", [s - 0.1, s + 0.24], [door - 0.012, door], [z - 0.02, z + 0.02], 0.004);
  b.pipe("worn", [[s - 0.17, door, 0.76], [s - 0.17, door - 0.07, 0.78], [s - 0.17, door - 0.07, 0.88], [s - 0.17, door, 0.9]], 0.011, { bend: 0.03, n: 8 });
  return b.studs("iron", [0.78, 0.84].flatMap((z) => [-0.06, 0, 0.06].map((x) => [s + x + 0.03, door, z])), [0, -1, 0], 0.014, 0.3);
}
// Split wood on the bars, seen through the open door.
export function laid() {
  const b = shop();
  b.open = 5;
  for (let i = 0; i < 7; i++) { b.shade = 0.8 + 0.4 * chance(i, 6); b.rod(i % 3 ? "split" : "bark", [s - 0.17 + 0.05 * i, -r - 0.096, 0.66 + 0.02 * (i % 2)], [s - 0.11 + 0.035 * i, -r - 0.096, 0.8 + 0.05 * chance(i, 7)], 0.013, 0.011, 6); }
  return b;
}
export function pumpWheel() {
  const [ps, pl] = FEED, b = shop([ps, pl - 0.16, 0.56]);
  b.open = 7;
  b.ring("castGreen", [ps, pl - 0.16, 0.56], [0, 1, 0], 0.17, 0.018, 30, 8);
  for (let i = 0; i < 4; i++) { const w = 0.4 + (i * PI) / 2; b.rod("castGreen", [ps, pl - 0.16, 0.56], [ps + 0.16 * cos(w), pl - 0.16, 0.56 + 0.16 * sin(w)], 0.012, 0.01, 6, 0); }
  // A handle on the rim, for when there is no steam.
  return b.rod("worn", [ps + 0.15, pl - 0.17, 0.62], [ps + 0.15, pl - 0.21, 0.62], 0.01, 0.01, 7).turned("walnut", [ps + 0.15, pl - 0.21, 0.62], [ps + 0.15, pl - 0.32, 0.62], [[0, 0.014], [0.3, 0.02], [0.8, 0.02], [1, 0.013]], 10, 1);
}
export const valveWheel = (at, axis, size) => { const b = shop(at); b.open = 7; handWheel(b, "castRed", at, axis, size, 5); return b; };
export const whistlePull = () => { const b = shop(PULL); b.open = 7; return b.turned("walnut", [PULL[0], PULL[1], 1.38], [PULL[0], PULL[1], 1.51], [[0, 0.01], [0.2, 0.021], [0.7, 0.021], [1, 0.01]], 10, 1); };
// A tin of matches on the shelf by the kettle.
export function matches() {
  const [a, l, z] = MATCHES, b = shop(MATCHES);
  b.open = 7;
  b.block("red", [a - 0.045, a + 0.045], [l - 0.028, l + 0.028], [z, z + 0.045], 0.004).box("cream", [a - 0.03, a + 0.03], [l - 0.0285, l - 0.028], [z + 0.01, z + 0.036]);
  for (let i = 0; i < 4; i++) b.rod("ash", [a - 0.025 + 0.016 * i, l + 0.01, z + 0.03], [a - 0.03 + 0.02 * i, l + 0.006 * i, z + 0.075], 0.0022, 0.0022, 4).ball("red", [a - 0.03 + 0.02 * i, l + 0.006 * i, z + 0.076], 0.004, 5);
  return b;
}
