import { bar, disc, shop } from "../machinery/workshop.js";
import { DECK, SEA, slip } from "./millPlan.js";
import { bolts, quadrant, strap } from "./millHead.js";
import { IN, OUT, PI, TAU, abs, atan2, both, cos, floor, hypot, inHall, max, min, mix, order, sin, timber } from "./millTools.js";
// The way of the logs from the bay to the saw: the slip on the wharf with its two chains,
// the skids inside where logs wait, and the stop before the carriage. Fir timber, grey and
// rubbed by wet bark, with straps of iron, and forged work on it.

// The line of the slip: how high a log rests at l.
export function slipLine(l) {
  const p = slip.path;
  let i = 1;
  while (i < p.length - 1 && l < p[i][0]) i++;
  const [a, za] = p[i - 1], [b, zb] = p[i];
  return za + ((zb - za) * (l - a)) / (b - a);
}
export const HEAD = { l: 6.78, r: 0.29 };
HEAD.z = slipLine(HEAD.l) - 0.03 - HEAD.r;
const TAIL = { l: 17.5, z: -5.36, r: 0.15 };
// The way of a chain, up on the skids and back below them, as l and z.
export const loop = (() => {
  const points = [[TAIL.l + 0.02, TAIL.z + TAIL.r], [15.0, -1.505]];
  for (let i = 0; i <= 8; i++) { const a = PI / 2 - 0.27 + (i * (PI - 0.1)) / 8; points.push([HEAD.l + HEAD.r * cos(a), HEAD.z + HEAD.r * sin(a)]); }
  points.push([15.04, -2.03], [TAIL.l - 0.1, TAIL.z - TAIL.r * 0.9], [TAIL.l + TAIL.r, TAIL.z], [TAIL.l + 0.02, TAIL.z + TAIL.r]);
  let run = 0;
  const at = points.map(([l, z], i) => ((run += i ? hypot(l - points[i - 1][0], z - points[i - 1][1]) : 0), run));
  return { points, at, long: run };
})();
const spot = { l: 0, z: 0, lean: 0 };
export function onLoop(u) {
  u = ((u % loop.long) + loop.long) % loop.long;
  let i = 1;
  while (i < loop.at.length - 1 && u > loop.at[i]) i++;
  const [a, za] = loop.points[i - 1], [b, zb] = loop.points[i], k = (u - loop.at[i - 1]) / (loop.at[i] - loop.at[i - 1]);
  spot.l = mix(a, b, k);
  spot.z = mix(za, zb, k);
  spot.lean = atan2(zb - za, b - a);
  return spot;
}
export const HOOKS = 10, LINK = 0.14, spacing = loop.long / HOOKS;
export const stop = { l: 1.38, z: 0.67, long: 0.55, at: [slip.chains[0], slip.skids[1] - 0.45, slip.chains[1]], crank: slip.skids[2] + 0.36 };
const wild = (x) => abs(sin(x * 78.3 + 1.7) * 43.7) % 1;
const high = 0.27, scarf = 11.05; // where two sticks of a skid meet

// ---------------------------------------------------------------------------
// What stands still and shows from afar.
// Planks bolted across the piles, clear below the chains on their way back.
const PILES = [slip.skids[0] - 0.3, slip.s, slip.skids[2] + 0.3];
const PILE_BRACES = [0, 1].map((i) => [[PILES[i] - 0.2, 15.475, -3.36], [PILES[i + 1] + 0.2, 15.475, -4.5]]);

export function slipBones() {
  const b = shop();
  // Skids: long timbers, worn hollow by the bark, with a strap of iron on top.
  const strip = (from, to, up, down) => {
    const top = [from, ...slip.path.slice(1, -1).map(([l]) => l).filter((l) => l < from - 0.01 && l > to + 0.01), to];
    return [...top.map((l) => [l, slipLine(l) - up]), ...top.reverse().map((l) => [l, slipLine(l) - down])];
  };
  b.along = "l";
  slip.skids.forEach((s, i) => {
    b.shade = [0.72, 0.6, 0.66][i];
    b.along = [0, 0.959, -0.283];
    b.cut("weather", "s", [s - 0.13, s + 0.13], strip(17.75, scarf + 0.003, 0.012, high), { bevel: 0.022 });
    b.shade += 0.1;
    b.cut("weather", "s", [s - 0.13, s + 0.13], strip(scarf, 6.5, 0.012, high), { bevel: 0.022 });
    b.open = IN;
    b.along = "l";
    b.cut("board", "s", [s - 0.13, s + 0.13], strip(6.49, 1.46, 0.012, high - 0.03), { bevel: 0.02 });
    b.open = OUT;
    b.shade = 0.9;
    b.cut("worn", "s", [s - 0.042, s + 0.042], strip(17.74, 6.5, 0, 0.014), { bevel: 0.003 }).cut("worn", "s", [s - 0.042, s + 0.042], strip(6.48, 1.47, 0, 0.014), { bevel: 0.003 });
  });
  // Troughs for the chains: a bed plank shod with iron, and cheeks.
  b.along = [0, 0.959, -0.283];
  for (const s of slip.chains) {
    b.shade = 0.55;
    b.cut("weather", "s", [s - 0.13, s + 0.13], strip(17.2, 7.12, 0.088, 0.27));
    b.cut("worn", "s", [s - 0.045, s + 0.045], strip(17.18, 7.12, 0.084, 0.09));
    b.shade = 0.72;
    for (const x of both) b.cut("weather", "s", order(s + x * 0.13, s + x * 0.085), strip(17.18, 7.12, 0.042, 0.09), { bevel: 0.01 });
  }
  b.along = null;
  // Bents on the wharf.
  const [a, , c] = slip.skids;
  // Their caps stop short on both sides of a chain, which comes back there with its hooks.
  const cap3 = (from, to, l, wide, z, irons) => {
    const cuts = [from, ...slip.chains.flatMap((s) => [s - 0.075, s + 0.075]), to];
    for (let i = 0; i < 6; i += 2) b.block("weather", [cuts[i], cuts[i + 1]], [l - wide, l + wide], z, 0.02);
    b.shade = 0.55;
    if (irons) for (const s of slip.chains) b.block("rust", [s - 0.24, s + 0.24], [l - wide * 0.7, l + wide * 0.7], [z[1] - 0.004, z[1] + 0.008], 0.003);
  };
  for (const l of [13.5, 11.5, 9.5, 7.5]) {
    const top = slipLine(l) - high - 0.01, cap = max(DECK, top - 0.24);
    b.shade = 0.6 + 0.2 * wild(l);
    cap3(a - 0.45, c + 0.45, l, 0.12, [cap, top], true);
    if (cap < DECK + 0.2) continue;
    b.block("weather", [a - 0.45, c + 0.45], [l - 0.13, l + 0.13], [DECK, DECK + 0.16], 0.02);
    for (const s of slip.skids) { b.shade = 0.6 + 0.2 * wild(l + s); b.block("weather", [s - 0.11, s + 0.11], [l - 0.11, l + 0.11], [DECK + 0.15, cap + 0.01], 0.014); }
    for (const s of slip.chains) for (const x of both) { b.shade = 0.55 + 0.2 * wild(l * s + x); b.block("weather", order(s + x * 0.09, s + x * 0.22), [l - 0.08, l + 0.08], [DECK + 0.15, cap + 0.01], 0.01); }
    b.shade = 0.85;
    if (cap - DECK > 0.8) for (const [s, t] of [[a + 0.1, slip.s - 0.1], [c - 0.1, slip.s + 0.1]]) timber(b, "weather", [s, l + 0.137, DECK + 0.2], [t, l + 0.137, cap + 0.06], 0.05, 0.16);
  }
  // Out in the water it stands on piles, dark and overgrown below the line of the tide.
  for (const l of [15.7, 17.25]) {
    const top = slipLine(l) - high;
    b.shade = 0.7;
    cap3(a - 0.5, c + 0.5, l, 0.14, [top - 0.27, top]);
    for (const s of [a - 0.3, slip.s, c + 0.3]) { const wet = min(SEA + 1.1, top - 0.3); b.shade = 0.45; b.rod("bark", [s, l, SEA - 2.2], [s, l, wet], 0.21, 0.19, 10, 0); b.shade = 1.05; if (top - 0.25 > wet) b.rod("bark", [s, l, wet], [s, l, top - 0.25], 0.184, 0.168, 10, 0); }
  }
  for (const [from, to] of PILE_BRACES) { b.shade = 0.62 + 0.15 * wild(from[0]); timber(b, "weather", from, to, 0.08, 0.2); }
  // The beam under the head shaft and its posts, and a rail for the pike poles.
  const hz = DECK;
  const low = HEAD.z - 0.12;
  b.shade = 0.7;
  // It is in four pieces, with the sprockets, the cog wheel and the pulley in the gaps.
  for (const [s, e] of [[a - 0.45, slip.chains[0] - 0.09], [slip.chains[0] + 0.09, slip.chains[1] - 0.09], [slip.chains[1] + 0.09, c + 0.36], [c + 0.95, c + 1.5]]) b.block("weather", [s, e], [HEAD.l - 0.1, HEAD.l + 0.1], [HEAD.z - 0.36, low], 0.016);
  for (const s of [a - 0.3, a + 0.88, slip.chains[0] + 0.21, slip.s, slip.chains[1] - 0.21, slip.chains[1] + 0.21, c + 0.24, c + 1.1, c + 1.38]) { b.shade = 0.62 + 0.15 * wild(s); b.block("weather", [s - 0.09, s + 0.09], [HEAD.l - 0.09, HEAD.l + 0.09], [DECK + 0.05, HEAD.z - 0.35], 0.012); }
  b.shade = 0.66;
  b.block("weather", [a - 0.5, c + 1.6], [HEAD.l - 0.14, HEAD.l + 0.14], [DECK, DECK + 0.06], 0.01);
  for (const s of [17.42, 18.32]) { b.shade = 0.7; b.block("weather", [s - 0.05, s + 0.05], [14.11, 14.21], [hz, hz + 1.0], 0.012); timber(b, "weather", [s, 14.22, hz + 0.72], [s, 14.52, hz + 0.02], 0.06, 0.07, [1, 0, 0]); }
  b.shade = 0.8;
  b.block("weather", [17.28, 18.54], [14.095, 14.23], [hz + 0.985, hz + 1.06], 0.016);
  // Under the deck where the logs wait.
  b.open = IN;
  for (const l of [6.0, 3.9, 1.72]) {
    const top = slipLine(l) - high + 0.02;
    b.shade = 0.95;
    b.block("board", [a - 0.4, c + 0.4], [l - 0.1, l + 0.1], [top - 0.2, top], 0.018).block("board", [a - 0.4, c + 0.4], [l - 0.1, l + 0.1], [0, 0.1], 0.014);
    for (const s of slip.skids) { b.shade = 0.85 + 0.2 * wild(s + l); b.block("board", [s - 0.1, s + 0.1], [l - 0.095, l + 0.095], [0.095, top - 0.19], 0.012); }
  }
  // Struts against the push of the logs.
  b.shade = 0.8;
  for (const s of slip.skids) { timber(b, "board", [s, 3.0, 0.03], [s, 1.8, 0.5], 0.11, 0.13, [1, 0, 0]); timber(b, "board", [s, 5.1, 0.03], [s, 4.0, 0.55], 0.11, 0.13, [1, 0, 0]); }
  b.shade = 1;
  return b;
}

// A box for a shaft along s, on a timber below.
function pillow(sh, [s, l, z], r, low, wide = 0.055) {
  const ring = Array.from({ length: 9 }, (_, i) => { const w = 0.3 + ((PI - 0.6) * i) / 8; return [l + r * 1.75 * cos(w), z + r * 1.75 * sin(w)]; }), w = r * 2.1;
  sh.block("cast", [s - wide - 0.01, s + wide + 0.01], [l - w * 1.75, l + w * 1.75], [low, low + 0.022], 0.005);
  sh.cut("cast", "s", [s - wide, s + wide], [[l - w * 1.15, low + 0.02], [l + w * 1.15, low + 0.02], [l + w, z - 0.002], [l - w, z - 0.002]], { bevel: 0.005 });
  sh.cut("cast", "s", [s - wide + 0.004, s + wide - 0.004], [[l - w, z + 0.002], [l + w, z + 0.002], [l + w, z + r * 0.5], ...ring, [l - w, z + r * 0.5]], { bevel: 0.005 });
  bolts(sh, both.map((x) => [s, l + x * w * 0.82, z + r * 0.5]), [0, 0, 1], 0.012, true);
  bolts(sh, both.map((x) => [s, l + x * w * 1.45, low + 0.022]), [0, 0, 1], 0.012, true);
  sh.turned("brass", [s, l, z + r * 1.7], [s, l, z + r * 1.7 + 0.055], [[0, 0.009], [0.35, 0.009], [0.4, 0.018], [0.9, 0.019], [1, 0.011]], 10, 3);
}
// A staple of iron with its points in two timbers. a and b lie on the face, d looks out of it.
const staple = (sh, a, b, d) => { const up = (p) => p.map((x, k) => x + d[k] * 0.018), at = (p) => p.map((x, k) => x - d[k] * 0.02); sh.shade = 0.5; sh.pipe("rust", [at(a), up(a), up(b), at(b)], 0.009, { bend: 0, n: 4 }); sh.shade = 1; };

// ---------------------------------------------------------------------------
// What one sees when standing near.
export function slipTrim() {
  const b = shop(), [a, , c] = slip.skids, nail = (list, out, r = 0.011) => { b.shade = 0.6; b.studs("rust", list, out, r, 0.35); b.shade = 1; };
  for (const s of slip.skids) {
    // Spikes in the strap, left and right, and staples from the skid into the caps.
    for (let l = 15.4, i = 0; l > 1.5; l -= 0.55, i++) nail([[s + (i % 2 ? 0.022 : -0.022), l, slipLine(l) + 0.0005]], [0, 0, 1]);
    for (const l of [13.5, 11.5, 9.5, 7.5]) staple(b, [s + 0.13, l + 0.07, slipLine(l) - 0.14], [s + 0.13, l - 0.07, slipLine(l) - 0.17], [1, 0, 0]);
    // The scarf: a plate on both sides, bolted through.
    for (const x of both) {
      const f = s + x * 0.131, z = (l) => slipLine(l) - 0.14;
      strap(b, [f, scarf + 0.42, z(scarf + 0.42)], [f, scarf - 0.42, z(scarf - 0.42)], 0.1, [0, 0.283, 0.959], [x, 0, 0], 4, 0.013);
      if (x > 0) for (const l of [6.0, 3.9, 1.72]) staple(b, [s + 0.1, l + 0.03, slipLine(l) - 0.4], [s + 0.1, l - 0.03, slipLine(l) - 0.56], [1, 0, 0]);
    }
    // A worn shoe over the end, where the logs roll down to the carriage.
    b.shade = 0.8;
    b.block("worn", [s - 0.07, s + 0.07], [1.446, 1.458], [slipLine(1.5) - 0.17, slipLine(1.5) - 0.014], 0.003).block("worn", [s - 0.07, s + 0.07], [1.446, 1.78], [slipLine(1.6) - 0.013, slipLine(1.6) + 0.0015], 0.0015);
    b.shade = 1;
  }
  // Cleats beside the skids, spiked to the caps, and bolts through the heads of the posts.
  for (const l of [11.5, 9.5, 7.5]) for (const s of slip.skids) {
    const top = slipLine(l) - high - 0.01;
    for (const x of both) { b.shade = 0.6 + 0.25 * wild(s + x + l); b.block("weather", order(s + x * 0.135, s + x * 0.33), [l - 0.05, l + 0.05], [top - 0.002, top + 0.09], 0.012); }
    b.shade = 1;
    if (top - 0.24 > DECK + 0.3) bolts(b, [[s, l + 0.11, top - 0.31]], [0, 1, 0], 0.013);
    nail([[s, l + 0.12, top - 0.07], [s + 0.05, l + 0.12, top - 0.16]], [0, 1, 0]);
  }
  for (const l of [11.5, 9.5, 7.5]) { const top = slipLine(l) - high - 0.01; bolts(b, [[c + 0.45, l, (max(DECK, top - 0.24) + top) / 2]], [1, 0, 0], 0.013); }
  // Boxes of the head shaft, on their beam.
  const low = HEAD.z - 0.12;
  for (const s of [a - 0.3, a + 0.35, slip.s, c - 0.4, c + 0.3, c + 1.4]) pillow(b, [s, HEAD.l, HEAD.z], 0.045, low);
  // The shaft of the pinion hangs from the same beam.
  for (const s of [c + 0.295, c + 1.1]) {
    const [l, z] = [HEAD.l - 0.19, HEAD.z - 0.42];
    b.cut("cast", "s", [s - 0.025, s + 0.025], [[HEAD.l - 0.1, HEAD.z - 0.14], [HEAD.l - 0.116, HEAD.z - 0.14], [l - 0.052, z + 0.02], [l - 0.045, z - 0.035], [l, z - 0.058], [l + 0.045, z - 0.035], [HEAD.l - 0.1, HEAD.z - 0.35]], { bevel: 0.005 });
    b.turned("cast", [s - 0.045, l, z], [s + 0.045, l, z], [[0, 0.03], [0, 0.05], [1, 0.05], [1, 0.03]], 14);
    b.block("cast", [s - 0.06, s + 0.06], [HEAD.l - 0.112, HEAD.l - 0.099], [HEAD.z - 0.34, HEAD.z - 0.14], 0.003); bolts(b, both.map((x) => [s + x * 0.043, HEAD.l - 0.112, HEAD.z - 0.19]), [0, -1, 0], 0.01, true);
  }
  // Slots in the wharf, through which the chains go back to the water with their hooks.
  for (const s of slip.chains) {
    b.box("soot", [s - 0.09, s + 0.09], [13.32, 14.6], [DECK, DECK + 0.004]);
    b.shade = 0.7;
    for (const x of both) b.block("weather", order(s + x * 0.09, s + x * 0.17), [13.24, 14.58], [DECK, DECK + 0.05], 0.01);
    b.block("weather", [s - 0.17, s + 0.17], [13.2, 13.3], [DECK, DECK + 0.054], 0.01);
    nail([13.5, 14.0, 14.45].flatMap((l) => both.map((x) => [s + x * 0.13, l, DECK + 0.05])), [0, 0, 1]);
  }
  // Hoops round the piles.
  b.shade = 0.6;
  for (const s of [a - 0.3, slip.s, c + 0.3]) b.ring("rust", [s, 15.7, slipLine(15.7) - 0.8], [0, 0, 1], 0.181, 0.012, 14, 4);
  b.shade = 1;
  for (const [from, to] of PILE_BRACES) for (const k of [0.052, 0.948]) bolts(b, [-0.03, 0.03].map((x) => [mix(from[0], to[0], k) + x * 1.4, 15.435, mix(from[2], to[2], k) + x]), [0, -1, 0], 0.014, true);
  // Drift bolts down through the cap into the piles, and barnacles where the tide leaves them dry.
  nail(PILES.flatMap((s) => [[s - 0.05, 15.64, slipLine(15.7) - high], [s + 0.06, 15.76, slipLine(15.7) - high]]), [0, 0, 1], 0.02);
  PILES.forEach((s, k) => {
    for (let i = 0; i < 96; i++) {
      const knot = floor(i / 6) + 20 * k, w = TAU * wild(knot * 1.3) + 0.7 * (wild(i + 90 * k) - 0.5), up = SEA + 0.06 + 0.86 * wild(knot + 7) + 0.16 * (wild(i + 70 * k + 3) - 0.5), r = (0.21 - 0.02 * ((up - SEA + 2.2) / 3.3)) * 0.955;
      b.shade = 0.42 + 0.3 * wild(i + 300);
      b.studs("stone", [[s + r * cos(w), 15.7 + r * sin(w), up]], [cos(w), sin(w), 0], 0.006 + 0.008 * wild(i + 500), 0.75);
    }
  });
  b.shade = 1;
  // Bark and slivers that the chains have rubbed off, on the wharf and under the deck.
  for (let i = 0; i < 46; i++) {
    const s = 9.9 + 6.8 * wild(i), out = i < 34, l = out ? 7.3 + 6.6 * wild(i + 50) : 1.9 + 4 * wild(i + 50), w = 6.3 * wild(i + 100), long = 0.05 + 0.12 * wild(i + 150) ** 2, wide = 0.018 + 0.03 * wild(i + 200), z = out ? DECK : 0;
    if ((out ? [13.5, 11.5, 9.5, 7.5] : [1.72, 3.9, 6]).some((x) => abs(l - x) < 0.25)) continue;
    const p = (x, y) => [s + x * cos(w) - y * sin(w), l + x * sin(w) + y * cos(w)];
    b.open = out ? OUT : IN;
    b.shade = 0.7 + 0.8 * wild(i + 250);
    b.cut(i % 5 ? "bark" : "split", "z", [z + 0.001, z + 0.008 + 0.01 * wild(i + 9)], [p(-long, -wide * 0.5), p(-long * 0.2, -wide), p(long * 0.8, -wide * 0.7), p(long, wide * 0.2), p(long * 0.1, wide), p(-long * 0.8, wide * 0.6)], { bevel: 0.003 });
  }
  b.open = OUT;
  b.shade = 1;
  // --- Where the boom man stands: the haul lever between cheeks, beside its quadrant. ---
  const [hs, hl, hz] = slip.lever;
  b.block("weather", [hs - 0.42, hs + 0.42], [hl - 0.2, hl + 0.2], [hz, hz + 0.09], 0.016);
  bolts(b, both.flatMap((x) => both.map((y) => [hs + x * 0.34, hl + y * 0.13, hz + 0.09])), [0, 0, 1], 0.012);
  for (const x of both) {
    b.cut("cast", "s", order(hs + x * 0.032, hs + x * 0.048), [[hl - 0.13, hz + 0.095], [hl + 0.13, hz + 0.095], [hl + 0.05, hz + 0.18], [hl + 0.025, hz + 0.21], [hl - 0.025, hz + 0.21], [hl - 0.05, hz + 0.18]], { bevel: 0.004 });
    b.block("cast", order(hs + x * 0.04, hs + x * 0.11), [hl - 0.13, hl + 0.13], [hz + 0.09, hz + 0.104], 0.003); bolts(b, both.map((y) => [hs + x * 0.082, hl + y * 0.09, hz + 0.104]), [0, 0, 1], 0.01, true);
  }
  b.rod("bright", [hs - 0.07, hl, hz + 0.16], [hs + 0.07, hl, hz + 0.16], 0.014, 0.014, 10);
  quadrant(b, hs, hl, hz + 0.16, 0.48, [-0.33, 0.33], hz + 0.09, true);
  // The rod that goes in along the wharf to the clutch, through staples on bearers.
  b.shade = 0.7;
  b.pipe("rust", [[hs, hl - 0.13, hz + 0.16], [hs, 7.1, hz + 0.13], [hs - 0.35, 6.9, HEAD.z - 0.1], [c + 1.2, 6.9, HEAD.z - 0.05]], 0.013, { bend: 0.2 });
  b.shade = 1;
  for (const l of [10.5, 8.7]) { b.block("weather", [hs - 0.07, hs + 0.07], [l - 0.06, l + 0.06], [hz, hz + 0.115], 0.01); staple(b, [hs - 0.03, l, hz + 0.14], [hs + 0.03, l, hz + 0.14], [0, 0, 1]); }
  // Bolts and pegs of the rail for the pike poles.
  bolts(b, [17.42, 18.32].map((s) => [s, 14.16, hz + 1.06]), [0, 0, 1], 0.012);
  for (const s of [17.6, 17.8, 18.35, 18.49]) b.turned("ash", [s, 14.105, hz + 1.025], [s, 13.99, hz + 1.035], [[0, 0.012], [0.8, 0.011], [1, 0.007]], 8, 3);
  // A peavey stands in the rail.
  b.turned("ash", [18.42, 13.86, hz + 0.3], [18.42, 14.108, hz + 1.62], [[0, 0.03], [0.3, 0.03], [0.8, 0.023], [0.97, 0.024], [1, 0.012]], 12, 1).turned("cast", [18.42, 13.835, hz], [18.42, 13.87, hz + 0.42], [[0, 0.004], [0.2, 0.02], [0.45, 0.032], [1, 0.033]], 12, 3);
  b.pipe("cast", [[18.4, 13.87, hz + 0.36], [18.28, 13.87, hz + 0.33], [18.21, 13.865, hz + 0.18], [18.28, 13.86, hz + 0.05], [18.33, 13.86, hz + 0.07]], 0.0105, { bend: 0.09, n: 7 });
  // A coil of line, laid down turn upon turn, its end thrown across.
  const line = Array.from({ length: 5 * 18 }, (_, i) => { const w = (i * TAU) / 18, k = i / 18; return [17.88 + (0.2 - 0.011 * k + 0.006 * sin(i * 0.7)) * cos(w), 13.55 + (0.2 - 0.011 * k + 0.006 * cos(i * 0.9)) * sin(w), hz + 0.017 + 0.028 * k]; });
  b.pipe("rope", [...line, [17.9, 13.62, hz + 0.16], [17.8, 13.4, hz + 0.15], [17.76, 13.28, hz + 0.06], [17.7, 13.2, hz + 0.017], [17.55, 13.12, hz + 0.017]], 0.0155, { bend: 1e-5, n: 6 });
  // Boxes of the stop, bracketed to the ends of the skids.
  b.open = IN;
  for (const s of slip.skids) {
    const { l, z } = stop;
    b.cut("cast", "s", [s - 0.03, s + 0.03], [[1.446, z - 0.07], [1.446, z + 0.075], [l + 0.03, z + 0.052], [l, z + 0.056], [l - 0.035, z + 0.04], [l - 0.052, z], [l - 0.035, z - 0.04], [l, z - 0.056]], { bevel: 0.005 }).turned("cast", [s - 0.05, l, z], [s + 0.05, l, z], [[0, 0.031], [0, 0.049], [1, 0.049], [1, 0.031]], 14);
    b.block("cast", [s - 0.1, s + 0.1], [1.438, 1.4465], [z - 0.075, z + 0.07], 0.003); bolts(b, both.flatMap((x) => both.map((y) => [s + x * 0.072, 1.438, z + y * 0.045])), [0, -1, 0], 0.009, true);
  }
  // The plate in the floor through which the stop is worked.
  b.block("cast", [stop.crank - 0.02, stop.crank + 0.075], [stop.l - 0.16, stop.l + 0.16], [0, 0.01], 0.003).box("soot", [stop.crank + 0.008, stop.crank + 0.05], [stop.l - 0.12, stop.l + 0.12], [0.0095, 0.0108]);
  return b;
}

// ---------------------------------------------------------------------------
// A link of round iron, bent and welded, about a middle: e along u, m along v.
function oval(sh, paint, at, u, v, e, m, r) {
  const n = 5, k = 5, row = [];
  const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  for (let i = 0; i < 2 * k; i++) {
    const a = ((i % k) / (k - 1) - 0.5) * PI + (i < k ? 0 : PI), side = i < k ? 1 : -1, x = side * (e - m) + m * cos(a), y = m * sin(a);
    const c = at.map((p, j) => p + u[j] * x + v[j] * y), o = u.map((p, j) => p * cos(a) + v[j] * sin(a));
    row.push(Array.from({ length: n + 1 }, (_, j) => { const b = (j * TAU) / n + 0.3, d = o.map((p, h) => p * cos(b) + w[h] * sin(b)); return [c.map((p, h) => p + d[h] * r), d]; }));
  }
  for (let i = 0; i < 2 * k; i++) for (let j = 0; j < n; j++) { const p = row[i], q = row[(i + 1) % (2 * k)]; sh.quad(paint, p[j][0], q[j][0], q[j + 1][0], p[j + 1][0], p[j][1], q[j][1], q[j + 1][1], p[j + 1][1]); }
}
// One straight run of both chains. It slides along by less than one pair of links and
// starts again, which nobody can see.
export function chainRun(i, j) {
  const [a, za] = loop.points[i], [b, zb] = loop.points[j], far = hypot(b - a, zb - za), d = [(b - a) / far, (zb - za) / far], n = floor(far / LINK) + 1;
  const sh = shop();
  for (const s of slip.chains) for (let k = 0; k < n; k++) {
    // Links lie flat and stand on edge by turns, leaning a little in their play.
    const flat = k % 2, x = (k - 1) * LINK, t = flat ? 0.16 : PI / 2 - 0.3;
    sh.shade = flat ? 0.95 : 0.8;
    oval(sh, "worn", [s, a + d[0] * x, za + d[1] * x - 0.014], [0, d[0], d[1]], [cos(t), -d[1] * sin(t), d[0] * sin(t)], LINK / 2 + 0.0125, 0.031, 0.0115);
  }
  return { mesh: sh, d };
}
// A dog of forged iron on both chains, its horn behind the log. Up the slip is -l here.
export function hook() {
  const h = shop();
  for (const s of slip.chains) {
    for (const x of both) h.cut("cast", "s", order(s + x * 0.016, s + x * 0.03), bar([-0.12, 0.004], [0.115, 0.004], 0.026, 0.026, 5));
    h.cut("cast", "s", [s - 0.015, s + 0.015], [[0.1, -0.015], [0.102, 0.03], [0.06, 0.07], [0.042, 0.12], [0.036, 0.185], [0.012, 0.222], [-0.018, 0.232], [-0.036, 0.205], [-0.03, 0.16], [-0.036, 0.09], [-0.06, 0.045], [-0.115, 0.028], [-0.12, -0.015]], { bevel: 0.005 });
    // Its point has been drawn out again and again, and is bright.
    h.block("worn", [s - 0.02, s + 0.02], [-0.038, -0.028], [0.09, 0.215], 0.004);
    for (const l of [-0.115, 0.108]) h.rod("worn", [s - 0.04, l, 0.004], [s + 0.04, l, 0.004], 0.0105, 0.0105, 6);
  }
  return h;
}
// A cast spur wheel along s: teeth that taper, a rim, arms, and a hub.
export function gear(sh, [s, l, z], r, wide, n, arms, hub) {
  const ring = [], w = TAU / n;
  for (let i = 0; i < n; i++) for (const [k, q] of [[-0.27, 0.93], [-0.2, 1], [-0.12, 1.06], [0.12, 1.06], [0.2, 1], [0.27, 0.93]]) ring.push([l + r * q * cos((i + k) * w), z + r * q * sin((i + k) * w)]);
  const p = (q, v) => [l + q * cos(v), z + q * sin(v)], rim = r * 0.8, gaps = Array.from({ length: arms }, (_, i) => { const a = (i * TAU) / arms, t = TAU / arms, e = 0.02 / rim, g = 0.026 / (hub * 1.25); return [p(hub * 1.25, a + g), ...[0, 1, 2, 3, 4].map((k) => p(rim, mix(a + e, a + t - e, k / 4))), p(hub * 1.25, a + t - g)]; });
  sh.cut("cast", "s", [s - wide / 2, s + wide / 2], ring, { holes: arms ? [disc(l, z, rim, 30)] : [], edge: "worn" });
  if (arms) sh.cut("cast", "s", [s - wide * 0.16, s + wide * 0.16], disc(l, z, rim + 0.004, 30), { holes: gaps });
  sh.turned("cast", [s - wide * 0.7, l, z], [s + wide * 0.7, l, z], [[0, 0], [0, hub * 0.92], [0.12, hub], [0.88, hub], [1, hub * 0.92], [1, 0]], 18);
  return sh;
}
export function headShaft(at) {
  const sh = shop([0, HEAD.l, HEAD.z]), o = (s) => [s, HEAD.l, HEAD.z];
  sh.rod("worn", o(slip.skids[0] - 0.42), o(slip.skids[2] + 1.5), 0.045);
  for (const s of slip.chains) {
    gear(sh, o(s), HEAD.r - 0.012, 0.045, 13, 5, 0.085);
    for (const x of both) sh.turned("cast", o(s + x * 0.03), o(s + x * 0.045), [[0, 0.2], [0, 0.25], [1, 0.244], [1, 0.2], [0, 0.2]], 26);
  }
  gear(sh, o(at), 0.36, 0.09, 40, 6, 0.085);
  // Collars that keep it in its boxes.
  for (const s of [slip.skids[0] - 0.2, slip.skids[2] + 1.28, slip.skids[2] + 0.42]) sh.turned("cast", o(s - 0.022), o(s + 0.022), [[0, 0.045], [0, 0.066], [1, 0.066], [1, 0.045]], 16).rod("cast", [s, HEAD.l, HEAD.z + 0.06], [s, HEAD.l, HEAD.z + 0.082], 0.01, 0.01, 6);
  return sh;
}

// --- The stop: horns on a shaft before the first log. They lie down to let it over. ---
export function horns() {
  const { l, z, long } = stop, sh = inHall([0, l, z]);
  sh.rod("worn", [slip.skids[0] - 0.35, l, z], [slip.skids[2] + 0.42, l, z], 0.03, 0.03, 12);
  for (const s of stop.at) {
    // A cast arm of cross shape, shod with a plate where the bark comes against it.
    sh.cut("cast", "s", [s - 0.012, s + 0.012], [[l - 0.05, z + 0.03], [l + 0.05, z + 0.03], [l + 0.044, z + 0.1], [l + 0.022, z + long - 0.02], [l + 0.008, z + long + 0.012], [l - 0.022, z + long + 0.018], [l - 0.036, z + long - 0.01], [l - 0.048, z + 0.1]], { bevel: 0.003 });
    timber(sh, "cast", [s, l - 0.012, z + 0.04], [s, l - 0.01, z + long - 0.02], 0.062, 0.016, [1, 0, 0]);
    sh.cut("worn", "s", [s - 0.04, s + 0.04], [[l + 0.045, z + 0.1], [l + 0.053, z + 0.1], [l + 0.032, z + long - 0.03], [l + 0.012, z + long + 0.02], [l - 0.02, z + long + 0.028], [l - 0.02, z + long + 0.017], [l + 0.006, z + long + 0.01], [l + 0.022, z + long - 0.03]], { bevel: 0.002 });
    sh.turned("cast", [s - 0.06, l, z], [s + 0.06, l, z], [[0, 0.031], [0, 0.05], [0.15, 0.056], [0.85, 0.056], [1, 0.05], [1, 0.031]], 16);
    for (const x of both) sh.rod("cast", [s + x * 0.036, l - 0.05, z], [s + x * 0.036, l - 0.074, z], 0.009, 0.009, 6);
  }
  // The crank at its end, toward the sawyer.
  const s = stop.crank;
  sh.cut("cast", "s", [s - 0.012, s + 0.012], bar([l, z], [l, z - 0.15], 0.05, 0.026, 8), { bevel: 0.004 }).rod("bright", [s - 0.01, l, z - 0.15], [s + 0.05, l, z - 0.15], 0.011, 0.011, 8);
  return sh;
}
// The rod from the crank down through the floor. It hangs on the pin.
export function stopRod() {
  const sh = inHall();
  sh.shade = 0.7;
  sh.rod("rust", [0.029, 0, -0.02], [0.029, 0, -0.95], 0.009, 0.009, 7);
  sh.shade = 1;
  return sh.turned("cast", [0.017, 0, 0], [0.041, 0, 0], [[0, 0.012], [0, 0.022], [1, 0.022], [1, 0.012]], 12).block("cast", [0.018, 0.04], [-0.012, 0.012], [-0.09, -0.015], 0.003);
}
