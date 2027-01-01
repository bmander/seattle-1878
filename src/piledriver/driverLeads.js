import { chance } from "../maths.js";
import { chain, stick } from "../machinery/things.js";
import { shop } from "../machinery/workshop.js";
import { nuts } from "../mill/millParts.js";
import { A, B, BACK, both, CORD, CORD_POST, DR, HEAD, LADDER, ladderAt, LIFT, S } from "./driverDeck.js";
import { hammer, pile, scow } from "./driverPlan.js";
// The leads: two timbers between which the hammer runs, their braces and stays, the blocks at the
// head and at the foot, the hammer itself, and a pile. In b is what one sees from afar, in f what
// only shows from nearby.
const { cos, PI, sin } = Math;
const top = scow.tall, BAY = 2.08, STEP = 0.42; // metres from one girt to the next, and between two boards of the ladder
const span = (l, a, b) => (l > 0 ? [a, b] : [-b, -a]);

// A sheave with its groove, on a pin along l.
export function sheave(b, [s, l, z], r, wide = 0.1, paint = "cast") {
  b.turned(paint, [s, l - wide / 2, z], [s, l + wide / 2, z], [[0, r * 0.2], [0, r], [0.14, r], [0.36, r * 0.82], [0.64, r * 0.82], [0.86, r], [1, r], [1, r * 0.2]], 28);
  return b.turned("worn", [s, l - wide * 0.7, z], [s, l + wide * 0.7, z], [[0, r * 0.24], [1, r * 0.24]], 12, 1);
}
// A wooden block for a line, with an iron strap and a hook, its sheave across l. It hangs from its top.
export function tackle(b, [s, l, z], r = 0.12) {
  const oval = (k) => Array.from({ length: 20 }, (_, i) => { const w = (i * PI) / 10; return [s + r * 1.05 * k * cos(w), z + r * 1.4 * k * sin(w)]; });
  b.shade = 0.85;
  for (const q of both) b.cut("oak", "l", [l + q * r * 0.22, l + q * r * 0.6], oval(1), { bevel: 0.012 });
  sheave(b, [s, l, z], r * 0.8, r * 0.4);
  b.shade = 0.9;
  b.pipe("rust", [[s, l + r * 0.64, z - r * 0.6], [s, l + r * 0.64, z + r * 1.3], [s, l, z + r * 1.75], [s, l - r * 0.64, z + r * 1.3], [s, l - r * 0.64, z - r * 0.6]], 0.012, { bend: r * 0.5, n: 6 });
  b.turned("worn", [s, l - r * 0.72, z], [s, l + r * 0.72, z], [[0, 0.02], [1, 0.02]], 8, 1);
}

export function leads(b, f) {
  for (const l of both) {
    // Each lead is two timbers bolted together, with long scarfs under plates of iron.
    for (const [k, s0, s1] of [[0, S - 0.12, S + 0.003], [1, S + 0.007, S + 0.13]]) for (let i = 0, z = -0.9; z < top - 0.01; i++) {
      const up = Math.min(top, z + (i ? 4.88 : 3.1 + 1.9 * k));
      b.shade = 0.8 + 0.25 * chance(i, 5 + k + l);
      b.block("fir", [s0, s1], span(l, 0.3, 0.5), [z, up - 0.003], 0.012);
      if (up < top) {
        b.shade = 0.8;
        b.box("rust", [S - 0.1, S + 0.11], span(l, 0.5, 0.51), [up - 0.36, up + 0.36]);
        nuts(f, [-0.28, -0.1, 0.1, 0.28].flatMap((x) => [[S - 0.06, l * 0.51, up + x], [S + 0.07, l * 0.51, up + x]]), [0, l, 0], 0.016);
      }
      z = up;
    }
    // A strap of iron on the inside, where the hammer slides. It is bright from it, and greased.
    b.shade = 1;
    b.box("worn", [S - 0.04, S + 0.05], span(l, 0.292, 0.3), [-0.9, top]);
    f.studs("iron", Array.from({ length: 34 }, (_, i) => [S + 0.005 + 0.02 * (i % 2 ? 1 : -1), l * 0.292, 0.1 + 0.5 * i]), [0, -l, 0], 0.01, 0.2);
    nuts(f, Array.from({ length: 17 }, (_, i) => [S + (i % 2 ? 0.07 : -0.06), l * 0.5, 0.35 + 1.02 * i]), [0, l, 0], 0.015, { end: 0.8 });
    b.shade = 0.9;
    b.block("fir", [S - 0.62, S - 0.42], span(l, 0.31, 0.49), [0, top - 1.2], 0.012);
    b.block("rust", [S - 0.66, S - 0.38], span(l, 0.27, 0.53), [0, 0.03], 0.006);
    nuts(f, [[S - 0.64, l * 0.29], [S - 0.64, l * 0.51]].map(([s, y]) => [s, y, 0.03]), [0, 0, 1], 0.014);

    // The back legs, which are the sides of the ladder. Inside them a shorter pair of struts, and one to either
    // side. Each stands on a foot of oak.
    const { s: ls, l: ll, up, struts } = LADDER;
    b.shade = 0.85;
    stick(b, "fir", [up[0], l * up[1], up[2]], [ls, l * ll, 0.05], 0.2, 0.15, [0, 1, 0]);
    stick(b, "fir", [S - 0.56, l * 0.42, struts.z], [struts.s, l * 0.42, 0.05], 0.16, 0.14, [0, 1, 0]);
    stick(b, "fir", [S - 0.52, l * 0.42, 9.2], [S - 0.72, l * 2.75, 0.05], 0.16, 0.14, [1, 0, 0]);
    nuts(f, [[up[0], l * (up[1] + 0.08), up[2] - 0.2], [S - 0.5, l * 0.57, 9.0]], [0, l, 0], 0.022);
    b.shade = 0.7;
    b.block("oak", [ls - 0.24, ls + 0.24], span(l, ll - 0.16, ll + 0.16), [0, 0.09], 0.015);
    b.block("oak", [struts.s - 0.2, struts.s + 0.2], span(l, 0.28, 0.56), [0, 0.09], 0.015);
    b.block("oak", [S - 0.88, S - 0.56], span(l, 2.62, 2.92), [0, 0.09], 0.015);
    nuts(f, [[ls - 0.18, l * (ll + 0.12)], [ls + 0.18, l * (ll + 0.12)], [struts.s - 0.15, l * 0.52], [S - 0.84, l * 2.86], [S - 0.6, l * 2.86]].map(([s, y]) => [s, y, 0.09]), [0, 0, 1], 0.016);
    f.box("rust", [ls - 0.05, ls + 0.12], span(l, ll + 0.085, ll + 0.095), [0.09, 0.44]);

    // Iron rods from the head: to the sides, and far back to the stern, with a screw to set them up.
    for (const [foot, way] of [[[S - 0.72, l * 2.92, 0.13], 0.12], [[-A + 0.12, l * (B - 0.1), 0.13], 0.075]]) {
      const head = [S - 0.52, l * 0.42, top - 2], p = (k) => foot.map((x, i) => x + (head[i] - x) * k);
      b.shade = 0.9;
      b.rod("iron", foot, head, 0.011, 0.011, 5, 0);
      b.turned("rust", p(way), p(way + 0.028), [[0, 0.012], [0.12, 0.03], [0.3, 0.018], [0.7, 0.018], [0.88, 0.03], [1, 0.012]], 8);
      f.ring("rust", [foot[0], foot[1], foot[2] + 0.02], [1, 0, 0], 0.045, 0.012, 14, 6);
    }
  }
  // Boards spiked across the back legs make the ladder up to the head block. No two are quite alike.
  for (let z = 0.45, i = 0; z < LADDER.up[2] - 0.1; z += STEP, i++) {
    const [s, l] = ladderAt(z), over = l + 0.1 + 0.05 * chance(i, 9), to = s - 0.1;
    b.shade = 0.75 + 0.35 * chance(i, 10);
    stick(b, chance(i, 11) > 0.8 ? "weather" : "board", [to, -over, z + 0.02 * (chance(i, 12) - 0.5)], [to, over, z + 0.02 * (chance(i, 13) - 0.5)], 0.095, 0.035, [0, 0, 1]);
    for (const k of both) f.studs("rust", [[to - 0.02, k * l - 0.03, z + 0.02], [to - 0.02, k * l + 0.03, z - 0.02]], [-1, 0, 0], 0.01, 0.5);
  }
  // Stages between the leads and the ladder: a girt on either side and across, and a few loose planks for whoever guides a pile.
  for (const [i, z] of LADDER.stages.entries()) {
    const [s, l] = ladderAt(z), from = s - 0.16, to = S - 0.42;
    b.shade = 0.8 + 0.2 * chance(i, 15);
    for (const k of both) {
      stick(b, "fir", [from, k * (l + 0.13), z], [to, k * 0.55, z], 0.2, 0.07, [0, 0, 1]);
      nuts(f, [[from + 0.18, k * (l + 0.17), z], [to - 0.08, k * 0.59, z]], [0, k, 0], 0.02);
    }
    b.block("fir", [s - 0.02, s + 0.06], [-l - 0.1, l + 0.1], [z - 0.1, z + 0.1], 0.008);
    const n = Math.max(1, Math.round((to - s - 0.3) / 0.3) - (i < 2 ? 1 : 0));
    for (let k = 0; k < n; k++) { const a = s + 0.12 + 0.3 * k, out = 0.1 * chance(i, 20 + k); b.shade = 0.7 + 0.45 * chance(i * 7 + k, 16); b.block(chance(k, i + 17) > 0.6 ? "weather" : "board", [a, a + 0.26], [-l - 0.14 - out, l + 0.2 - out], [z + 0.1, z + 0.145], 0.006); }
  }

  // Girts behind the leads. Rods cross each other in every bay.
  for (let z = 0.55, i = 0; z < top - 1.3; z += BAY, i++) {
    b.shade = 0.75 + 0.3 * chance(i, 9);
    b.block("board", [S - 0.68, S - 0.62], [-0.56, 0.56], [z - 0.08, z + 0.08], 0.008);
    for (const l of both) {
      b.block("board", [S - 0.6, S - 0.12], span(l, 0.5, 0.54), [z - 0.07, z + 0.07], 0.008);
      nuts(f, [-0.06, 0.06].map((x) => [S - 0.68, l * 0.4 + x, z]), [-1, 0, 0], 0.013);
      nuts(f, [S - 0.52, S - 0.17].map((s) => [s, l * 0.54, z]), [0, l, 0], 0.013);
      if (z + BAY > top - 1.3) continue;
      const [z0, z1] = [z + 0.12, z + BAY - 0.12];
      b.rod("rust", [S - 0.55, l * 0.515, z0], [S - 0.15, l * 0.515, z1], 0.009, 0.009, 5, 0).rod("rust", [S - 0.15, l * 0.53, z0], [S - 0.55, l * 0.53, z1], 0.009, 0.009, 5, 0);
    }
  }

  // --- The head. ---
  b.shade = 0.9;
  for (const l of both) {
    b.block("oak", [S - 0.72, S + 0.3], span(l, 0.12, 0.2), [top - 0.62, top - 0.05], 0.014);
    nuts(f, [[S - 0.62, top - 0.18], [S + 0.2, top - 0.18], [S - 0.18, top - 0.52]].map(([s, z]) => [s, l * 0.2, z]), [0, l, 0], 0.02);
    b.block("oak", [S - 0.62, S - 0.42], span(l, 0.2, 0.5), [top - 0.62, top - 0.42], 0.012);
  }
  b.block("oak", [S - 0.3, S + 0.22], [-0.95, 0.62], [top - 0.05, top + 0.13], 0.018);
  nuts(f, [[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.14], [0.4, 0.14]].map(([l, s]) => [S + s, l, top + 0.13]), [0, 0, 1], 0.024);
  for (const s of [S - 0.42, S - 0.14]) sheave(b, [s, 0, HEAD[2]], 0.17, 0.12).rod("worn", [s, -0.23, HEAD[2]], [s, 0.23, HEAD[2]], 0.025, 0.025, 10);
  // Whoever goes up to grease them has a board to stand on.
  b.shade = 0.8;
  b.block("board", [S - 1.12, S - 0.7], [-0.75, 0.75], [top - 1.72, top - 1.675], 0.008);
  for (const l of both) stick(b, "board", [S - 0.62, l * 0.4, top - 2.25], [S - 1.08, l * 0.4, top - 1.73], 0.08, 0.05, [0, 1, 0]), b.box("board", [S - 1.12, S - 0.42], span(l, 0.37, 0.43), [top - 1.8, top - 1.72]);
  // A keg of tallow with its brush has stayed there.
  f.turned("oak", [S - 0.92, 0.45, top - 1.675], [S - 0.92, 0.45, top - 1.5], [[0, 0.07], [0.5, 0.08], [1, 0.07], [1, 0.06], [0.8, 0]], 12);

  // Two pieces of oak at the foot of the leads, on which a hammer that comes down on nothing lands.
  b.block("oak", [S - 0.14, S - 0.005], [-0.3, 0.3], [-0.12, 0.18], 0.012).block("oak", [S + 0.005, S + 0.14], [-0.3, 0.3], [-0.12, 0.18], 0.012);
}

// The parts of the lines that never move to the side.
export function falls(b, f) {
  b.shade = 0.95;
  // The hammer line: from the drum straight up to the head, and over it. So it runs on every photograph.
  const r = 0.155, drop = BACK[2] - DR.z, far = Math.hypot(BACK[0] - DR.s, drop), lean = Math.atan2(drop, BACK[0] - DR.s) + Math.asin((r - DR.r) / far);
  const off = (at, q) => [at[0] - q * sin(lean), at[2] + q * cos(lean)], [ds, dz] = off([DR.s, 0, DR.z], DR.r), [hs, hz] = off(BACK, r);
  b.rod("rope", [ds, -0.05, dz], [hs, 0, hz], 0.019, 0.019, 6, 0);
  b.pipe("rope", [[hs, 0, hz], [BACK[0] - 0.06, 0, HEAD[2] + 0.145], [S - 0.14, 0, HEAD[2] + 0.145], [S - 0.02, 0, HEAD[2] + 0.09], [S + 0.02, 0, HEAD[2]]], 0.019, { bend: 0.05, n: 6 });
  // The pile line: from its block to the winch head on the starboard side, past the ladder.
  tackle(b, LIFT, 0.13);
  b.rod("rope", [LIFT[0] - 0.1, LIFT[1], LIFT[2] + 0.06], [DR.s - 0.11, -0.8, DR.z + 0.05], 0.016, 0.016, 6, 0);
  // Cords to the pins of the dogs come down behind the leads, over a block, and aft to the engineer.
  for (const l of both) f.pipe("rope", [[S - 0.05, l * 0.66, hammer.dogs - 0.05], [S - 0.4, l * 0.56, hammer.dogs - 0.1], [S - 0.4, 0.62, hammer.dogs - 0.7], [S - 0.48, 0.74, 2.75]], 0.006, { bend: 0.03, n: 4 });
  tackle(b, [S - 0.48, 0.76, 2.7], 0.05);
  const [cs, cl] = CORD, [ps, pl] = CORD_POST;
  b.rod("rope", [S - 0.53, 0.76, 2.66], [cs, cl, 2.2], 0.007, 0.007, 5, 0);
  // The post by the engine, with an arm for the cord.
  b.block("cast", [ps - 0.07, ps + 0.07], [pl - 0.07, pl + 0.07], [0, 0.02], 0.004).turned("iron", [ps, pl, 0], [ps, pl, 2.26], [[0, 0.03], [0.02, 0.022], [0.98, 0.018], [1, 0.026]], 10, 1);
  b.rod("iron", [ps, pl, 2.2], [cs, cl - 0.02, 2.23], 0.011, 0.011, 7).ring("iron", [cs, cl, 2.2], [1, 0, 0], 0.022, 0.006, 12, 5);
}

// The hammer: a block of cast iron, with lips that run on both sides of the leads.
export function monkey() {
  const b = shop(), h = hammer.long, half = 0.24;
  b.open = 8;
  b.cut("cast", "z", [0, h], [[S - half, -0.27], [S + half, -0.27], [S + half, 0.27], [S - half, 0.27]], { bevel: 0.022 });
  for (const s of both) {
    const at = S + s * half;
    b.moulding("cast", "s", at, s, [[-0.2, 0.14], [0.2, 0.14], [0.2, h - 0.2], [-0.2, h - 0.2]], 0.03, 0.016);
    for (const l of both) {
      b.block("cast", s > 0 ? [S + 0.14, S + 0.25] : [S - 0.25, S - 0.14], span(l, 0.26, 0.37), [0.06, h - 0.06], 0.014);
      b.box("worn", s > 0 ? [S + 0.134, S + 0.14] : [S - 0.14, S - 0.134], span(l, 0.29, 0.36), [0.08, h - 0.08]);
      nuts(b, [0.2, h / 2, h - 0.2].map((z) => [S + s * 0.25, l * 0.315, z]), [s, 0, 0], 0.016);
    }
  }
  // The face that strikes is bright, and dished by many blows. A staple on top takes the line, with a shackle and a thimble.
  b.turned("worn", [S, 0, -0.004], [S, 0, 0.02], [[0, 0.2], [1, 0.225]], 26, 2);
  b.pipe("worn", [[S, -0.1, h - 0.02], [S, -0.1, h + 0.13], [S, 0.1, h + 0.13], [S, 0.1, h - 0.02]], 0.026, { bend: 0.08 });
  for (const l of both) b.turned("cast", [S, l * 0.1, h], [S, l * 0.1, h + 0.03], [[0, 0.055], [0.6, 0.055], [1, 0.035]], 14);
  b.pipe("rust", [[S - 0.045, 0, h + 0.24], [S - 0.045, 0, h + 0.12], [S, 0, h + 0.09], [S + 0.045, 0, h + 0.12], [S + 0.045, 0, h + 0.24]], 0.014, { bend: 0.04, n: 8 });
  b.rod("worn", [S - 0.075, 0, h + 0.23], [S + 0.075, 0, h + 0.23], 0.013, 0.013, 8);
  // The end of the line goes round it and is seized to itself.
  b.shade = 0.8;
  for (let i = 0; i < 5; i++) b.ring("rope", [S, 0, h + 0.34 + 0.024 * i], [0, 0, 1], 0.026, 0.011, 9, 4);
  return b;
}

// A pile in its bark, from its butt down. Fine ones have more knots, and strips where the bark is off.
export function trunk(fine = false) {
  const b = shop(), { butt, tip, long } = pile, n = fine ? 18 : 12, at = (z) => butt + ((tip - butt) * -z) / long;
  b.open = 8;
  if (fine) {
    const rows = Array.from({ length: 25 }, (_, i) => { const z = (-long * i) / 24; return Array.from({ length: n + 1 }, (_, j) => { const w = ((j % n) * 2 * PI) / n, r = at(z) * (1 + 0.035 * (chance(i, j % n) - 0.5) + 0.02 * sin(2 * w + i)); return [r * cos(w), r * sin(w), z]; }); });
    b.along = "z"; b.surface("bark", rows); b.along = null;
    // Here and there a chain has torn the bark off.
    b.shade = 0.9;
    for (let i = 0; i < 9; i++) { const z = -1 - 13.4 * chance(i, 41), w = 6.283 * chance(i, 42), q = 0.3 + 0.7 * chance(i, 43); b.surface("split", [0, 1, 2, 3, 4].map((k) => [-1, 0, 1].map((j) => { const x = z - (q * k) / 4, a = w + 0.24 * j * sin((k * PI) / 4), r = at(x) * 1.022; return [r * cos(a), r * sin(a), x]; }))); }
  } else b.rod("bark", [0, 0, 0], [0, 0, -long], butt, tip, n, 0);
  b.shade = 1.1;
  for (const [z, r, k] of [[0.001, butt, 1], [-long - 0.001, tip, -1]]) b.cut("split", "z", [z, z + k * 0.004], Array.from({ length: n }, (_, i) => [r * 0.97 * cos((i * 2 * PI) / n), r * 0.97 * sin((i * 2 * PI) / n)]));
  if (fine) { b.shade = 0.7; for (const k of [0.8, 0.55, 0.3]) b.ring("split", [0, 0, 0.004], [0, 0, 1], butt * k, 0.003, 18, 3); }
  // Knots that the axe has left.
  b.shade = 0.8;
  for (let i = 0; i < (fine ? 34 : 16); i++) { const z = -0.8 - 14 * chance(i, 2), w = 6.283 * chance(i, 7), r = at(z); b.rod("split", [(r - 0.02) * cos(w), (r - 0.02) * sin(w), z], [(r + 0.012) * cos(w), (r + 0.012) * sin(w), z], 0.03, 0.022, fine ? 8 : 6, 3); }
  return b;
}
// The chain with which a pile hangs at the end of its line, seen from the butt, and where the line takes it.
export const SLING = [0, -pile.butt - 0.06, -0.1];
export function sling() {
  const b = shop();
  b.open = 8;
  chain(b, Array.from({ length: 17 }, (_, i) => { const w = (i * PI) / 8; return [(pile.butt + 0.02) * cos(w), (pile.butt + 0.02) * sin(w), -0.62 + 0.1 * cos(w)]; }), 0.03);
  chain(b, [[0, -pile.butt - 0.04, -0.58], SLING], 0.03);
  return b;
}
