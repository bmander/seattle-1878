import { chance } from "../maths.js";
import { coil, stick } from "../machinery/things.js";
import { shop } from "../machinery/workshop.js";
import { nuts } from "../mill/millParts.js";
import { A, B, HATCH, HORN, PUMP, UP, bitts, both } from "./driverDeck.js";
import { scow } from "./driverPlan.js";
// The scow itself: its planks, the rail, the bitts with their lines, and the skiff astern.
// Everything is drawn into b, and what only shows from nearby into f.
const { cos, max, min, PI, sin } = Math;
const RAKE = 1.1, WATER = -scow.high;
const end = (z) => A - RAKE * max(0, (-z - 0.07) / (scow.deep - 0.07)); // where the slanting ends are at a depth

export function hull(b, f) {
  b.shade = 0.5;
  b.cut("board", "l", [-B + 0.03, B - 0.03], [[-end(-0.07) + 0.03, -0.07], [-end(-scow.deep) + 0.03, -scow.deep], [end(-scow.deep) - 0.03, -scow.deep], [end(-0.07) - 0.03, -0.07]]);
  // Five strakes on each side, each in three lengths. Those in the water are tarred.
  const rows = [-0.07, -0.33, -0.59, -0.86, -1.13, -scow.deep];
  for (let k = 1; k < rows.length; k++) {
    const [z1, z0] = [rows[k - 1] - 0.004, rows[k] + 0.004], paint = k > 2 ? "soot" : "board";
    for (const l of both) {
      const cuts = [-7, -2.6 + 1.5 * (k % 2), 2.2 + 1.3 * (k % 3), 7];
      for (let i = 1; i < 4; i++) {
        const s = (x, z) => max(-end(z), min(end(z), x)), [s0, s1] = [cuts[i - 1] + 0.003, cuts[i] - 0.003];
        b.shade = 0.7 + 0.5 * chance(k * 5 + i, l);
        b.cut(paint, "l", [l * (B - 0.035), l * B], [[s(s0, z0), z0], [s(s1, z0), z0], [s(s1, z1), z1], [s(s0, z1), z1]], { bevel: 0.006 });
        for (const x of [s0 + 0.08, s1 - 0.08]) if (Math.abs(x) < 5.6) f.studs("rust", [[x, l * B, z0 + 0.07], [x, l * B, z1 - 0.07]], [0, l, 0], 0.013, 0.5);
      }
    }
    // The ends are planked across.
    for (const s of both) { b.shade = 0.7 + 0.5 * chance(k, s * 3); b.along = "l"; b.face(paint, [s * end(z0), -B, z0], [s * end(z0), B, z0], [s * end(z1), B, z1], [s * end(z1), -B, z1]); b.along = null; }
  }
  // Weed where the water stands, longer in one place than in another.
  b.shade = 0.8;
  for (const l of both) b.surface("olive", Array.from({ length: 41 }, (_, i) => { const s = -6.5 + (13 * i) / 40; return [[s, l * (B + 0.006), WATER - 0.12], [s, l * (B + 0.008), WATER + 0.03 + 0.07 * chance(i, l)]]; }));
  // Timbers up and down the sides, on which she rubs, and irons round the corners.
  for (const l of both) {
    for (let i = 0; i < 7; i++) {
      const s = -5.4 + 1.8 * i;
      b.shade = 0.55 + 0.35 * chance(i, l * 7);
      b.block("fir", [s - 0.08, s + 0.08], l > 0 ? [B, B + 0.05] : [-B - 0.05, -B], [-0.95, 0], 0.012);
      f.studs("rust", [-0.16, -0.5].map((z) => [s, l * (B + 0.05), z]), [0, l, 0], 0.02, 0.4);
    }
    for (const s of both) {
      b.shade = 0.8;
      b.box("rust", s > 0 ? [A - 0.42, A + 0.012] : [-A - 0.012, -A + 0.42], l > 0 ? [B - 0.02, B + 0.012] : [-B - 0.012, -B + 0.02], [-0.3, -0.2]);
      b.box("rust", s > 0 ? [A - 0.05, A + 0.012] : [-A - 0.012, -A + 0.05], l > 0 ? [B - 0.5, B + 0.012] : [-B - 0.012, -B + 0.5], [-0.1, -0.02]);
      f.studs("rust", [0.1, 0.22, 0.34].map((x) => [s * (A - x), l * (B + 0.012), -0.25]), [0, l, 0], 0.016, 0.5);
    }
  }
}

export function deck(b, f) {
  // Planks across, in two lengths, with pitch in the seams and two spikes to a beam.
  b.shade = 1;
  b.box("soot", [-A + 0.01, A - 0.01], [-B + 0.01, B - 0.01], [-0.07, -0.014]);
  for (let i = 0, s = -A; s < A - 0.01; s += 0.28, i++) {
    const joint = (i % 2 ? 1 : -1) * (0.6 + 1.1 * chance(i, 5));
    for (const [k, l0, l1] of [[0, -B, joint - 0.004], [1, joint + 0.004, B]]) {
      // Most of the walking is done in the middle, and there it is greyer.
      b.shade = 0.7 + 0.4 * chance(i, 3 + k);
      b.along = "l";
      b.box(chance(i, 8 + k) > 0.86 ? "board" : "weather", [s + 0.005, s + 0.275], [l0, l1], [-0.06, 0.004 * (chance(i, 11 + k) - 0.5)]);
    }
    for (const l of [-2.8, -1.4, 0, 1.4, 2.8, joint - 0.05, joint + 0.05]) f.studs("rust", [[s + 0.07, l, 0.001], [s + 0.21, l, 0.001]], [0, 0, 1], 0.009, 0.25);
  }
  b.along = null;
  // The rail, with gaps for the water to run off, and cleats on it.
  for (const l of both) for (let i = 0; i < 4; i++) {
    const s0 = -A + 3.5 * i, [l0, l1] = l > 0 ? [B - 0.11, B + 0.11] : [-B - 0.11, -B + 0.11];
    b.shade = 0.7 + 0.25 * chance(i, l);
    b.block("board", [s0 + (i ? 0.04 : -0.1), s0 + (i < 3 ? 3.46 : 3.6)], [l0, l1], [0, 0.13], 0.018);
    f.studs("rust", [0.3, 1.2, 2.3, 3.2].map((x) => [s0 + x, l * B, 0.13]), [0, 0, 1], 0.02, 0.35);
    if (i % 3 === 0) continue;
    const s = s0 + 1.75;
    b.shade = 0.9;
    b.block("cast", [s - 0.05, s + 0.05], [l * B - 0.03, l * B + 0.03], [0.13, 0.18], 0.01).pipe("cast", [[s - 0.16, l * B, 0.205], [s - 0.05, l * B, 0.185], [s + 0.05, l * B, 0.185], [s + 0.16, l * B, 0.205]], 0.018, { bend: 0.05 });
  }
  b.shade = 0.8;
  b.block("board", [-A - 0.1, -A + 0.1], [-B, B], [0, 0.13], 0.018);
  for (const l of both) b.block("board", [A - 0.1, A + 0.1], l > 0 ? [0.62, B] : [-B, -0.62], [0, 0.13], 0.018);
  // Sheet iron under the boiler and before its door, for what falls out of the fire.
  b.shade = 0.7;
  for (const [i, [s0, s1, l0, l1]] of [[UP.s - 0.85, UP.s, -1.55, 0.8], [UP.s - 0.01, UP.s + 0.85, -1.55, 0.8]].entries()) {
    b.box("rust", [s0, s1], [l0, l1], [0, 0.005 + 0.002 * i]);
    for (let l = l0 + 0.05; l < l1; l += 0.22) f.studs("iron", [[s0 + 0.03, l, 0.006], [s1 - 0.03, l, 0.006]], [0, 0, 1], 0.007, 0.4);
  }
  // A hatch into the hull, flush with the deck, with a ring to lift it by.
  const { s: [h0, h1], l: [k0, k1] } = HATCH;
  b.shade = 0.9;
  b.box("soot", [h0 - 0.02, h1 + 0.02], [k0 - 0.02, k1 + 0.02], [0, 0.003]);
  for (let i = 0; i < 3; i++) { b.shade = 0.75 + 0.3 * chance(i, 21); b.block("oak", [h0 + ((h1 - h0) * i) / 3 + 0.003, h0 + ((h1 - h0) * (i + 1)) / 3 - 0.003], [k0, k1], [0, 0.022], 0.004); }
  for (const l of [k0 + 0.12, k1 - 0.12]) { b.box("rust", [h0 + 0.03, h1 - 0.03], [l - 0.025, l + 0.025], [0.022, 0.028]); f.studs("rust", [0, 1, 2].map((i) => [h0 + 0.12 + i * 0.23, l, 0.028]), [0, 0, 1], 0.012, 0.5); }
  b.ring("rust", [h1 - 0.12, (k0 + k1) / 2 + 0.05, 0.034], [0, 0, 1], 0.055, 0.008, 14, 5);
}

// Turns in a figure of eight round both posts, one over the other.
function eight(b, x, y, i) {
  b.shade = 0.75 + 0.3 * chance(i, x);
  const z = 0.12 + i * 0.045, r = 0.108, n = 24;
  b.pipe("rope", Array.from({ length: n }, (_, j) => { const w = (j * 2 * PI) / n; return [x + (0.22 + r) * cos(w), y + 0.125 * sin(2 * w), z + 0.012 * cos(w)]; }), 0.02, { bend: 0, n: 6, closed: true });
}
export function turns({ at: [x, y] }) {
  const b = shop();
  b.open = 7;
  for (let i = 1; i < 5; i++) eight(b, x, y, i);
  return b;
}
// What is in of a line lies coiled down on deck. That is where one takes hold of it. The way there from its bitts
// is drawn anew all the time, see driverModel.js.
export const tail = ({ at: [x, y] }, [s, l]) => { const d = Math.sign(s - x) || 1, e = Math.sign(y); return [[x + d * 0.22, y - e * 0.1, 0.3], [x + d * 0.24, y - e * 0.2, 0.05], [(x + s) / 2 + d * 0.1, (y + l) / 2, 0.02], [s + 0.24, l, 0.03]]; };
export function heap([s, l]) {
  const b = shop();
  b.open = 7;
  b.shade = 0.95;
  coil(b, "rope", (u, v, z) => [s + u, l + z, 0.02 + v], 0, 0, 0.26, 7, 0.017, 0.009, 18, 6);
  return b;
}
// The cask that rides over an anchor and holds the end of the line up. Its middle is at the water.
export function buoy(paint, band) {
  const b = shop();
  b.open = 8;
  b.turned("oak", [0, 0, -0.62], [0, 0, 0.42], [[0, 0.3], [0.15, 0.37], [0.5, 0.41], [0.85, 0.37], [1, 0.3]], 18, 1);
  b.turned(paint, [0, 0, 0.06], [0, 0, 0.3], [[0, 0.417], [0.4, 0.408], [1, 0.383]], 18);
  if (band) b.turned("white", [0, 0, 0.14], [0, 0, 0.21], [[0, 0.417], [1, 0.405]], 18);
  for (const z of [-0.42, 0.02, 0.33]) b.turned("rust", [0, 0, z], [0, 0, z + 0.04], [[0, z > 0.3 ? 0.386 : 0.415], [1, z > 0.3 ? 0.378 : 0.417]], 18);
  b.ring("rust", [0, 0, 0.5], [0, 1, 0], 0.085, 0.018, 14, 6);
  // A staff with a ball in its colour, to know it by from the deck.
  b.rod("ash", [0.12, 0, 0.4], [0.16, 0, 2.1], 0.024, 0.018, 8).ball(paint, [0.16, 0, 2.2], 0.17, 14);
  if (band) b.turned("white", [0.16, 0, 1.72], [0.16, 0, 1.94], [[0, 0.09], [1, 0.09]], 14, 3);
  return b;
}
// The outline of one pair of posts with the turns on it.
export function bittShape(one) {
  const b = turns(one), [x, y] = one.at;
  for (const d of both) b.rod("oak", [x + d * 0.22, y, 0], [x + d * 0.22, y, 0.64], 0.093, 0.093, 14);
  return b;
}

export function lines(b, f) {
  for (const { s, l, at: [x, y] } of bitts) {
    // Two posts through the deck with a bar across, caps of iron, and a few turns of the line.
    b.shade = 0.8;
    for (const d of both) {
      b.turned("oak", [x + d * 0.22, y, -0.1], [x + d * 0.22, y, 0.62], [[0, 0.09], [0.3, 0.09], [0.45, 0.078], [0.62, 0.078], [0.72, 0.092], [0.96, 0.092], [1, 0.08]], 14);
      b.turned("rust", [x + d * 0.22, y, 0.57], [x + d * 0.22, y, 0.63], [[0, 0.095], [0.7, 0.095], [1, 0.07]], 14, 3);
      // Red to port and green to starboard, like the casks over the anchors. Those of the quarters have a white band.
      b.turned(l > 0 ? "red" : "green", [x + d * 0.22, y, 0.48], [x + d * 0.22, y, 0.57], [[0, 0.0935], [1, 0.0935]], 14);
      if (s < 0) b.turned("white", [x + d * 0.22, y, 0.505], [x + d * 0.22, y, 0.54], [[0, 0.0945], [1, 0.0945]], 14);
      b.box("board", [x + d * 0.22 - 0.14, x + d * 0.22 + 0.14], [y - 0.14, y + 0.14], [0, 0.03]);
      f.studs("rust", [[-0.11, -0.11], [0.11, -0.11], [0.11, 0.11], [-0.11, 0.11]].map(([u, v]) => [x + d * 0.22 + u, y + v, 0.03]), [0, 0, 1], 0.013, 0.5);
    }
    // One turn stays on them, whether she lies fast or not. The others are turns().
    eight(b, x, y, 0);
    b.shade = 0.9;
    // From there it goes out between two horns of iron on the side. What is beyond them moves, see driverModel.js.
    b.rod("rope", [x, y + l * 0.1, 0.2], [x, l * B, HORN], 0.017, 0.017, 6, 0);
    b.block("cast", [x - 0.16, x + 0.16], [l * B - 0.06, l * B + 0.06], [0.13, 0.155], 0.008);
    for (const d of both) b.pipe("cast", [[x + d * 0.13, l * B, 0.15], [x + d * 0.12, l * B, 0.26], [x + d * 0.045, l * B, 0.29]], 0.024, { bend: 0.06, n: 8 });
  }
  // The pump for the bilge: a bored log with an iron band, a spout and a brake to swing.
  const [ps, pl] = PUMP;
  b.shade = 0.8;
  b.turned("oak", [ps, pl, 0], [ps, pl, 0.95], [[0, 0.11], [1, 0.095]], 8, 1);
  for (const z of [0.12, 0.5, 0.86]) b.turned("rust", [ps, pl, z], [ps, pl, z + 0.04], [[0, 0.115], [1, 0.113]], 8);
  b.rod("oak", [ps, pl - 0.08, 0.62], [ps, pl - 0.3, 0.56], 0.045, 0.04, 8).rod("soot", [ps, pl - 0.3, 0.56], [ps, pl - 0.303, 0.56], 0.028, 0.028, 8);
  b.block("rust", [ps - 0.02, ps + 0.02], [pl - 0.025, pl + 0.025], [0.95, 1.16], 0.004);
  b.pipe("rust", [[ps - 0.42, pl, 1.32], [ps - 0.1, pl, 1.16], [ps + 0.14, pl, 1.1]], 0.014, { bend: 0.1 }).rod("ash", [ps - 0.44, pl - 0.13, 1.33], [ps - 0.44, pl + 0.13, 1.33], 0.018, 0.018, 8).rod("worn", [ps + 0.13, pl, 1.1], [ps + 0.02, pl, 0.9], 0.008, 0.008, 6);
}

// The skiff that brings one out rides astern, where no pile is ever in the way.
export function skiff(b, f) {
  const mid = -10.2, side = 1.3, half = 1.9, water = WATER;
  // The shape at a place between the stern (-1) and the stem (1): half its width, its floor, its gunwale.
  const wide = (x) => 0.6 * (x < 0 ? 1 - 0.22 * x * x : (1 - x ** 2.4) ** 0.8), floor = (x) => water - 0.1 + 0.16 * max(0, x) ** 3, top = (x) => water + 0.34 + 0.14 * x * x;
  const at = (x, k, l) => { const w = wide(x) * (0.62 + 0.38 * k), z = floor(x) + (top(x) - floor(x)) * k; return [mid + half * x, side + l * w, z]; };
  const steps = Array.from({ length: 15 }, (_, i) => -1 + (2 * i) / 14);
  for (const l of both) {
    // Four lapped strakes to a side, painted once.
    for (let k = 0; k < 4; k++) { b.shade = 0.75 + 0.12 * (k % 2); b.along = "s"; b.surface(k === 3 ? "castGreen" : "weather", steps.map((x) => [at(x, k / 4, l), at(x, (k + 1) / 4 + 0.02, l)].map(([s, y, z], j) => [s, y + l * (j ? 0.012 : 0), z]))); }
    b.along = null; b.shade = 0.8;
    b.pipe("oak", steps.map((x) => at(x, 1.02, l)), 0.018, { bend: 0, n: 6 });
    for (let i = 1; i < 13; i += 2) f.pipe("ash", [0.05, 0.4, 0.7, 1].map((k) => { const [s, y, z] = at(steps[i], k, l); return [s, y - l * 0.012, z]; }), 0.012, { bend: 0, n: 5 });
    // An oar on each side, its blade aft, and the pins for it.
    b.shade = 1;
    b.rod("ash", [mid - 1.2, side + l * 0.2, water + 0.27], [mid + 1.1, side + l * 0.26, water + 0.27], 0.02, 0.022, 8);
    b.box("ash", [mid - 1.72, mid - 1.2], [side + l * 0.2 - 0.06, side + l * 0.2 + 0.06], [water + 0.262, water + 0.278]);
    const [rs, rl, rz] = at(0.05, 1, l); for (const d of both) f.rod("ash", [rs + d * 0.05, rl, rz], [rs + d * 0.05, rl, rz + 0.1], 0.01, 0.009, 6);
  }
  b.shade = 0.7;
  b.face("weather", ...[[1, -1], [0, -1], [0, 1], [1, 1]].map(([k, l]) => at(-1, k, l)));
  b.surface("board", steps.map((x) => [-1, 1].map((l) => [mid + half * x, side + l * wide(x) * 0.72, max(water + 0.035, floor(x) + 0.03)])));
  for (const x of [-0.62, 0.02, 0.55]) { const w = wide(x) * 0.93; b.shade = 0.9; b.block("fir", [mid + half * x - 0.11, mid + half * x + 0.11], [side - w, side + w], [water + 0.2, water + 0.235], 0.006); }
  b.rod("oak", [mid + half - 0.02, side, water + 0.02], [mid + half + 0.02, side, water + 0.52], 0.03, 0.028, 8);
  // Her painter hangs slack to the bitts.
  b.shade = 0.9;
  const from = [mid + half, side, water + 0.42], to = [-A + 0.48, B - 0.42, 0.5];
  b.pipe("rope", Array.from({ length: 9 }, (_, i) => { const k = i / 8, p = from.map((x, j) => x + (to[j] - x) * k); p[2] -= 0.5 * sin(k * PI) * (1 - 0.6 * k); return p; }), 0.011, { bend: 0, n: 5 });
  stick(b, "oak", [mid - half + 0.05, side - 0.2, water + 0.36], [mid - half + 0.05, side + 0.2, water + 0.36], 0.05, 0.03, [0, 0, 1]);
}
