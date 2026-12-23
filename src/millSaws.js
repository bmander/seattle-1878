import * as T from "three";
import { arched, drawing, disc, rect, shop } from "./workshop.js";
import { lengths, thicknesses, widths } from "./millControls.js";
import { DECK, SEA, carriage, drives, edger, foot, inch, pile, planer, rolls, saw, sense, slip, swing } from "./millPlan.js";
// The line that turns logs into lumber: slip, deck, carriage, head saw, rolls, edger,
// swing saw and planer. What is known of the mill is that it had such things. Their
// build here is common practice of the 1870s, as far as we can tell, and an estimate.
const { PI, cos, sin, min, max, abs, hypot, atan2, round, floor, ceil } = Math;
const both = [-1, 1], TAU = 2 * PI;
const order = (a, b) => (a < b ? [a, b] : [b, a]);
const mix = (a, b, k) => a + (b - a) * k;
const clamp = (x, a, b) => min(b, max(a, x));
const OUT = 8, IN = 4; // how much of the sky things see, on the wharf and under the roof

const B = carriage.bed, L = saw.l, R = saw.lower.r, BLADE = L + saw.kerf / 2;
const RAIL = 0.2, WHEEL = 0.13; // top of the track, wheels of the carriage
const half = carriage.long / 2, [track0, track1] = carriage.track;
const ROPE = -0.4, DRUM = 0.21, drumAt = 18.9;
const ROLL = 0.11, SHAFT = rolls.z - ROLL; // the live rolls and the shaft beside them
const [r0, r1] = rolls.l;
const ARBOR = edger.s + 0.2; // the front of the saws stands at the place of the edger
const RUN = [41.3, 2.42]; // the lever of the trimmer that starts the piece on its way
const CANT = [18.36, 1.56]; // where the cant hook stands
const PLANE = 0.18; // the head of the planer turns a little behind the belt that comes down to it
const post = 1.95; // height of the rods on which the dogs slide
const swingArm = 2.5, [swingBack, swingOut] = [-0.17, 0.36]; // the hanging frame, and its lean when it rests and when it has crossed the board

// The line of the slip: how high a log rests at l.
export function slipLine(l) {
  const p = slip.path;
  let i = 1;
  while (i < p.length - 1 && l < p[i][0]) i++;
  const [a, za] = p[i - 1], [b, zb] = p[i];
  return za + ((zb - za) * (l - a)) / (b - a);
}
const HEAD = { l: 6.78, r: 0.29 };
HEAD.z = slipLine(HEAD.l) - 0.03 - HEAD.r;
const TAIL = { l: 17.5, z: -5.36, r: 0.15 };
// The way of a chain, up on the skids and back below them, as l and z.
const loop = (() => {
  const points = [[TAIL.l + 0.02, TAIL.z + TAIL.r], [15.0, -1.53]];
  for (let i = 0; i <= 8; i++) { const a = PI / 2 - 0.27 + (i * (PI - 0.1)) / 8; points.push([HEAD.l + HEAD.r * cos(a), HEAD.z + HEAD.r * sin(a)]); }
  points.push([15.02, -1.86], [TAIL.l - 0.1, TAIL.z - TAIL.r * 0.9], [TAIL.l + TAIL.r, TAIL.z], [TAIL.l + 0.02, TAIL.z + TAIL.r]);
  let run = 0;
  const at = points.map(([l, z], i) => ((run += i ? hypot(l - points[i - 1][0], z - points[i - 1][1]) : 0), run));
  return { points, at, long: run };
})();
const spot = { l: 0, z: 0, lean: 0 };
function onLoop(u) {
  u = ((u % loop.long) + loop.long) % loop.long;
  let i = 1;
  while (i < loop.at.length - 1 && u > loop.at[i]) i++;
  const [a, za] = loop.points[i - 1], [b, zb] = loop.points[i], k = (u - loop.at[i - 1]) / (loop.at[i] - loop.at[i - 1]);
  spot.l = mix(a, b, k);
  spot.z = mix(za, zb, k);
  spot.lean = atan2(zb - za, b - a);
  return spot;
}
const HOOKS = 10, LINK = 0.14, spacing = loop.long / HOOKS;

// A circular saw as an outline: the back of a tooth, its point, its gullet. The top
// goes toward -x.
function toothed(r, n, deep) {
  const ring = [];
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n, w = TAU / n;
    for (const [k, d] of [[0, 0], [0.1, 0.75], [0.24, 1], [0.44, 0.9], [0.62, 0.42]]) ring.push([(r - d * deep) * cos(a - k * w), (r - d * deep) * sin(a - k * w)]);
  }
  return ring;
}

const inHall = (at) => { const sh = shop(at); sh.open = IN; return sh; };
// A heavy timber between two points, with square ends. side is the way its width goes.
function timber(sh, paint, a, b, wide, high, side = [0, 1, 0]) {
  const d = b.map((x, i) => x - a[i]), n = hypot(...d), u = d.map((x) => x / n);
  const v = [u[1] * side[2] - u[2] * side[1], u[2] * side[0] - u[0] * side[2], u[0] * side[1] - u[1] * side[0]], m = hypot(...v), up = v.map((x) => x / m);
  const c = (p, i, j) => p.map((x, k) => x + side[k] * (i - 0.5) * wide + up[k] * (j - 0.5) * high), was = sh.along;
  sh.along ??= abs(u[2]) > 0.7 ? "z" : abs(u[1]) > 0.7 ? "l" : "s";
  for (const [i, j, k, l] of [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]]) sh.face(paint, c(a, i, j), c(b, i, j), c(b, k, l), c(a, k, l));
  sh.face(paint, c(a, 0, 0), c(a, 0, 1), c(a, 1, 1), c(a, 1, 0)).face(paint, c(b, 0, 0), c(b, 1, 0), c(b, 1, 1), c(b, 0, 1));
  sh.along = was;
  return sh;
}
// Hands wear a grip to a shape.
const grip = (sh, a, b, r, paint = "ash") => sh.turned(paint, a, b, [[0, r * 0.7], [0.08, r * 0.88], [0.4, r * 1.05], [0.75, r * 0.95], [0.92, r * 1.12], [1, r * 0.7]], 14, 1);
// A bearing: a base, a cap with its two bolts, an oil cup. The shaft runs along axis.
function bearing(sh, axis, [s, l, z], r, below = r + 0.05, wide = 0.12) {
  const w = r * 1.9 + 0.025, box = (x, y, h) => (axis === "s" ? [[s - y, s + y], [l - x, l + x], h] : [[s - x, s + x], [l - y, l + y], h]);
  sh.block("iron", ...box(w * 1.5, wide / 2, [z - below, z - below * 0.62]), 0.008).block("iron", ...box(w, wide / 2 - 0.006, [z - below * 0.64, z]), 0.006);
  const a = axis === "s" ? [s - wide / 2, l, z] : [s, l - wide / 2, z], b = axis === "s" ? [s + wide / 2, l, z] : [s, l + wide / 2, z];
  sh.turned("iron", a, b, [[0, r * 1.02], [0, r * 1.7], [1, r * 1.7], [1, r * 1.02]], 16);
  for (const x of both) { const p = axis === "s" ? [s, l + x * w * 0.8, z] : [s + x * w * 0.8, l, z]; sh.rod("worn", p, [p[0], p[1], z + r * 0.7], r * 0.28, r * 0.28, 6).rod("iron", [p[0], p[1], z - 0.012], [p[0], p[1], z + 0.014], r * 0.55, r * 0.55, 8); }
  sh.turned("brass", [s, l, z + r * 1.6], [s, l, z + r * 1.6 + 0.05], [[0, 0.008], [0.35, 0.008], [0.4, 0.017], [0.9, 0.019], [1, 0.012]], 10, 3);
}
// A pulley with a crowned rim and arms. It turns about its own middle.
function pulley(sh, axis, r, wide, { arms = 5, paint = "iron", hub = 0.05, at = [0, 0, 0] } = {}) {
  const put = (k, x, y) => (axis === "s" ? [at[0] + k, at[1] + x, at[2] + y] : [at[0] + x, at[1] + k, at[2] + y]);
  sh.turned("worn", put(-wide / 2, 0, 0), put(wide / 2, 0, 0), [[0, r - 0.016], [0, r - 0.004], [0.5, r], [1, r - 0.004], [1, r - 0.016]], 32);
  sh.turned(paint, put(-wide / 2, 0, 0), put(wide / 2, 0, 0), [[0, r - 0.016], [1, r - 0.016]], 32);
  sh.turned(paint, put(-wide * 0.42, 0, 0), put(wide * 0.42, 0, 0), [[0, 0], [0, hub], [1, hub], [1, 0]], 16);
  for (let i = 0; i < arms; i++) { const w = (i * TAU) / arms; sh.rod(paint, put(0, hub * 0.8 * cos(w), hub * 0.8 * sin(w)), put(0, (r - 0.012) * cos(w), (r - 0.012) * sin(w)), 0.017, 0.012, 6, 0); }
  sh.rod("worn", put(wide * 0.3, 0, hub * 0.8), put(wide * 0.3, 0, hub * 1.3), 0.008, 0.008, 5);
  return sh;
}
// Teeth on a rim. lean tips the wheel to a bevel, as a share of the radius.
function cog(sh, axis, r, wide, n, at = [0, 0, 0], lean = 0) {
  const put = (k, x, y) => (axis === "s" ? [at[0] + k, at[1] + x, at[2] + y] : [at[0] + x, at[1] + k, at[2] + y]);
  sh.turned("iron", put(-wide / 2, 0, 0), put(wide / 2, 0, 0), [[0, 0], [0, r * 0.88], [1, r * (0.88 - lean)], [1, 0]], 20);
  for (let i = 0; i < n; i++) {
    const w = (i * TAU) / n, h = (TAU / n) * 0.26, q = (k, x, y) => { const c = r * (1 - lean * k) * x; return put((k - 0.5) * wide, c * cos(w + y), c * sin(w + y)); };
    sh.face("worn", q(0, 1.06, -h * 0.6), q(1, 1.06, -h * 0.6), q(1, 1.06, h * 0.6), q(0, 1.06, h * 0.6));
    for (const x of both) sh.face("worn", q(0, 1.06, x * h * 0.6), q(1, 1.06, x * h * 0.6), q(1, 0.87, x * h), q(0, 0.87, x * h));
    for (const k of [0, 1]) sh.face("worn", q(k, 0.87, -h), q(k, 1.06, -h * 0.6), q(k, 1.06, h * 0.6), q(k, 0.87, h));
  }
  return sh;
}
// Boards side by side, none quite like the next.
function planks(sh, paint, [s0, s1], [l0, l1], [z0, z1], wide, axis = "s") {
  const long = axis === "s", from = long ? l0 : s0, to = long ? l1 : s1, n = max(1, round((to - from) / wide)), was = sh.shade;
  sh.along = axis;
  for (let i = 0; i < n; i++) {
    const a = mix(from, to, i / n), b = mix(from, to, (i + 1) / n) - 0.005;
    sh.shade = was * (0.78 + 0.42 * abs(sin(i * 57.3 + from * 9)));
    sh.box(paint, long ? [s0, s1] : [a, b], long ? [a, b] : [l0, l1], [z0, z1]);
  }
  sh.shade = was;
  sh.along = null;
  return sh;
}

// ---------------------------------------------------------------------------
// What stands still and shows from afar.
function slipBones() {
  const b = shop(), high = 0.27;
  // Skids: long timbers, worn hollow by the bark, with a strap of iron on top.
  const strip = (from, to, up, down) => {
    const top = [from, ...slip.path.slice(1, -1).map(([l]) => l).filter((l) => l < from - 0.01 && l > to + 0.01), to];
    return [...top.map((l) => [l, slipLine(l) - up]), ...top.reverse().map((l) => [l, slipLine(l) - down])];
  };
  b.along = "l";
  slip.skids.forEach((s, i) => {
    b.shade = [1.15, 0.95, 1.05][i];
    b.cut("board", "s", [s - 0.13, s + 0.13], strip(17.75, 6.5, 0.012, high), { bevel: 0.012 });
    b.open = IN;
    b.cut("board", "s", [s - 0.13, s + 0.13], strip(6.49, 1.46, 0.012, high - 0.03), { bevel: 0.012 });
    b.open = OUT;
    b.cut("worn", "s", [s - 0.038, s + 0.038], strip(17.74, 6.5, 0, 0.014)).cut("worn", "s", [s - 0.038, s + 0.038], strip(6.48, 1.47, 0, 0.014));
  });
  // Troughs for the chains.
  b.shade = 0.85;
  for (const s of slip.chains) {
    b.cut("board", "s", [s - 0.13, s + 0.13], strip(17.55, 7.12, 0.085, 0.27));
    for (const x of both) b.cut("board", "s", order(s + x * 0.13, s + x * 0.085), strip(17.5, 7.12, 0.045, 0.09));
  }
  b.along = null;
  b.shade = 1;
  // Bents on the wharf.
  const [a, , c] = slip.skids;
  for (const l of [13.5, 11.5, 9.5, 7.5]) {
    const top = slipLine(l) - high - 0.01, cap = max(DECK, top - 0.24);
    b.shade = 0.9 + 0.2 * abs(sin(l * 7));
    b.block("board", [a - 0.45, c + 0.45], [l - 0.12, l + 0.12], [cap, top], 0.012);
    if (cap < DECK + 0.2) continue;
    b.block("board", [a - 0.45, c + 0.45], [l - 0.13, l + 0.13], [DECK, DECK + 0.16], 0.012);
    for (const s of slip.skids) b.block("board", [s - 0.11, s + 0.11], [l - 0.11, l + 0.11], [DECK + 0.15, cap + 0.01], 0.012);
    if (cap - DECK > 0.8) for (const [s, t] of [[a, slip.s], [slip.s, c]]) timber(b, "board", [s + 0.1, l + 0.14, DECK + 0.2], [t - 0.1, l + 0.14, cap + 0.06], 0.05, 0.16).shade = 0.85;
  }
  // Out in the water it stands on piles.
  for (const l of [15.7, 17.25]) {
    const top = slipLine(l) - high;
    b.shade = 0.85;
    b.block("board", [a - 0.5, c + 0.5], [l - 0.14, l + 0.14], [top - 0.27, top], 0.014);
    for (const s of [a - 0.3, slip.s, c + 0.3]) b.rod("bark", [s, l, SEA - 2.2], [s, l, top - 0.25], 0.2, 0.165, 10);
  }
  // Under the deck where the logs wait.
  b.open = IN;
  for (const l of [6.0, 3.9, 1.72]) {
    const top = slipLine(l) - high + 0.02;
    b.shade = 0.95;
    b.block("board", [a - 0.4, c + 0.4], [l - 0.1, l + 0.1], [top - 0.2, top], 0.012);
    for (const s of slip.skids) b.block("board", [s - 0.1, s + 0.1], [l - 0.1, l + 0.1], [0, top - 0.19], 0.01);
  }
  b.shade = 1;
  return b;
}
function mainBones() {
  const b = inHall();
  // --- The track: straps of iron on long timbers. ---
  for (const l of carriage.rails) {
    b.block("board", [track0, track1], [l - 0.12, l + 0.12], [0, RAIL - 0.035], 0.012);
    b.block("worn", [track0, track1], [l - 0.028, l + 0.028], [RAIL - 0.036, RAIL], 0.006);
  }
  for (let s = track0 + 0.5, i = 0; s < track1; s += 1.32, i++) { b.shade = 0.8 + 0.3 * abs(sin(i * 31)); b.box("board", [s - 0.09, s + 0.09], [-1.72, 0.7], [0, 0.07]); }
  b.shade = 1;
  // Buffers, wound with rope.
  for (const [s, way] of [[track0, 1], [track1, -1]]) {
    b.block("board", order(s - way * 0.02, s + way * 0.2), [-1.55, 0.75], [0, 0.56], 0.014);
    for (const l of [-1.13, 0.33]) { b.block("board", order(s + way * 0.19, s + way * 0.36), [l - 0.11, l + 0.11], [0.32, 0.56], 0.03); timber(b, "board", [s + way * 0.06, l, 0.5], [s - way * 0.5, l, 0.02], 0.12, 0.14); }
  }
  // --- The husk that carries the head saw. ---
  const z = saw.lower.z, [h0, h1] = [20.02, 21.48];
  for (const l of [1.17, 2.78]) {
    b.shade = l < 2 ? 1.05 : 0.9;
    b.block("board", [h0, h1], [l - 0.1, l + 0.1], [0, 0.2], 0.014).block("board", [h0, h1], [l - 0.1, l + 0.1], [z - 0.26, z - 0.08], 0.014);
    for (const s of [h0 + 0.12, h1 - 0.12]) b.block("board", [s - 0.1, s + 0.1], [l - 0.095, l + 0.095], [0.18, z - 0.24], 0.01);
  }
  for (const s of [h0 + 0.12, h1 - 0.12]) b.block("board", [s - 0.09, s + 0.09], s < 21 ? [1.26, 2.69] : [1.26, 2.12], [0.02, 0.18], 0.012);
  b.shade = 0.9;
  // Boards over the mandrel, clear of the slabs that pass above.
  planks(b, "board", [h0 + 0.02, h1 - 0.02], [1.1, 1.62], [z + 0.125, z + 0.15], 0.17);
  planks(b, "board", [h0 + 0.02, h1 - 0.02], [1.9, 2.25], [z + 0.125, z + 0.15], 0.17);
  b.shade = 1;
  // The post of the upper saw, its arm and its braces.
  const u = saw.upper;
  b.block("board", [u.s - 0.11, u.s + 0.11], [2.03, 2.25], [0.2, 2.62], 0.014);
  b.block("board", [u.s - 0.1, u.s + 0.1], [1.04, 2.24], [u.z + 0.26, u.z + 0.46], 0.014);
  timber(b, "board", [u.s, 2.14, 2.5], [u.s, 2.82, 0.16], 0.14, 0.14, [1, 0, 0]);
  timber(b, "board", [u.s, 1.3, u.z + 0.44], [u.s, 2.1, 2.56], 0.1, 0.11, [1, 0, 0]);
  timber(b, "board", [u.s, 2.14, 2.2], [u.s + 0.42, 2.14, 0.64], 0.1, 0.12);
  // --- Frames of the live rolls. ---
  for (const [from, to] of [rolls.green, rolls.edged, rolls.dry]) {
    for (const l of [r0 - 0.075, r1 + 0.075]) b.block("board", [from - 0.2, to + 0.1], [l - 0.055, l + 0.055], [SHAFT - 0.2, SHAFT - 0.035], 0.01);
    const n = ceil((to - from) / 2.1);
    for (let i = 0; i <= n; i++) {
      const s = mix(from, to, i / n);
      b.shade = 0.85 + 0.25 * abs(sin(s * 13));
      for (const l of [r0 - 0.075, r1 + 0.075]) b.block("board", [s - 0.06, s + 0.06], [l - 0.05, l + 0.05], [0, SHAFT - 0.19], 0.008);
      b.block("board", [s - 0.045, s + 0.045], [r0 - 0.02, r1 + 0.02], [0.12, 0.24], 0.008);
    }
    b.shade = 1;
  }
  // --- The edger: two cheeks of iron on a timber bed, and a beam over them. ---
  const e0 = edger.s - 0.9, e1 = edger.s + 0.95, el = [r0 - 0.075, 2.5];
  for (const l of el) {
    b.block("board", [e0, e1], [l - 0.09, l + 0.09], [0, 0.22], 0.014);
    b.cut("green", "l", [l - 0.03, l + 0.03], [[e0 + 0.05, 0.22], [e1 - 0.05, 0.22], [e1 - 0.06, 0.64], [e1 - 0.12, 0.74], [ARBOR + 0.57, 0.84], [ARBOR + 0.52, 1.08], [ARBOR + 0.4, 1.17], [edger.s - 0.42, 1.17], [edger.s - 0.52, 1.05], [edger.s - 0.6, 0.8], [e0 + 0.12, 0.72], [e0 + 0.07, 0.62]], { holes: [disc(e0 + 0.42, 0.42, 0.12, 20), disc(e1 - 0.42, 0.42, 0.12, 20)], bevel: 0.01 });
  }
  b.block("green", [edger.s - 0.4, edger.s - 0.18], [el[0], el[1]], [1.12, 1.2], 0.012);
  // A hood over the saws.
  const hood = [];
  for (let i = 0; i <= 10; i++) { const w = 0.05 + (i / 10) * (PI - 0.1); hood.push([ARBOR + 0.34 * cos(w), 0.88 + 0.3 * sin(w)]); }
  b.cut("green", "l", [el[0] + 0.03, el[1] - 0.03], [...hood, ...hood.map(([s, y]) => [ARBOR + (s - ARBOR) * 0.95, 0.88 + (y - 0.88) * 0.95]).reverse()]);
  // --- The swing saw hangs from two beams under the roof. ---
  const d = drives.swing;
  for (const s of [d.s - 0.32, d.s + 0.62]) b.block("board", [s - 0.08, s + 0.08], [-1.3, 2.7], [d.z + 0.14, d.z + 0.34], 0.012);
  for (const l of [-1.12, 2.52]) b.block("board", [39.9, 44.25], [l - 0.09, l + 0.09], [d.z + 0.335, d.z + 0.53], 0.012);
  // --- The planer. ---
  const p0 = planer.s - 0.85, p1 = planer.s + 0.85, zp = rolls.z;
  for (const l of [r0 - 0.075, 2.45]) {
    b.cut("green", "l", [l - 0.04, l + 0.04], [[p0, 0], [p0 + 0.3, 0], [p0 + 0.42, 0.3], [p1 - 0.42, 0.3], [p1 - 0.3, 0], [p1, 0], [p1 - 0.04, zp + 0.02], [planer.s + 0.3, zp + 0.36], [planer.s - 0.3, zp + 0.36], [p0 + 0.04, zp + 0.02]], { bevel: 0.012 });
  }
  b.block("worn", [p0 + 0.06, p1 - 0.06], [r0 - 0.04, 2.41], [zp - 0.07, zp - 0.004], 0.006);
  const cap = [];
  for (let i = 0; i <= 12; i++) { const w = -0.25 + (i / 12) * (PI + 0.3); cap.push([planer.s + 0.24 * cos(w), zp + 0.17 + 0.22 * sin(w)]); }
  b.cut("green", "l", [r0 - 0.035, 2.41], [...cap, ...cap.map(([s, y]) => [planer.s + (s - planer.s) * 0.94, zp + 0.17 + (y - zp - 0.17) * 0.94]).reverse()]);
  // Shavings go down through the floor in a chute.
  timber(b, "board", [planer.s + 0.16, 2.44, zp + 0.3], [planer.s + 0.45, 2.44, 0], 0.18, 0.3);
  // --- Bearers under the ends of the lumber pile, and stakes about the slabs. ---
  for (const s of [-2.9, -2.0, 2.0, 2.9]) { b.shade = 0.8 + 0.3 * abs(sin(s * 5)); b.block("board", [pile.s + s - 0.06, pile.s + s + 0.06], [pile.l[0] - 0.1, pile.l[1] + 0.1], [0, 4 * inch - 0.003], 0.01); }
  const y = rolls.slabs;
  // To the south only. North of them the trap lies open, through which they go under the boiler.
  for (const s of [y.s - 2.6, y.s, y.s + 2.6]) b.block("board", [s - 0.045, s + 0.045], [y.l - 0.805, y.l - 0.715], [0, 1.25], 0.008);
  b.shade = 1;
  return b;
}

// ---------------------------------------------------------------------------
// What one sees when standing near.
function slipTrim() {
  const b = shop(), [a, , c] = slip.skids;
  // Spikes in the straps, bolts through the caps.
  for (const s of slip.skids) for (let l = 14.8; l > 1.5; l -= 0.72) b.studs("iron", [[s, l, slipLine(l)]], [0, 0, 1], 0.011, 0.35);
  for (const l of [13.5, 11.5, 9.5, 7.5]) for (const s of slip.skids) b.studs("iron", [[s + 0.09, l + 0.12, slipLine(l) - 0.38]], [0, 1, 0], 0.018, 0.6);
  // Head shaft with its bearings on the last bent.
  b.block("board", [a - 0.45, c + 1.5], [HEAD.l - 0.1, HEAD.l + 0.1], [HEAD.z - 0.36, HEAD.z - 0.12], 0.012);
  for (const s of [a - 0.3, a + 0.35, slip.s, c - 0.4, c + 0.3, c + 1.4]) bearing(b, "s", [s, HEAD.l, HEAD.z], 0.045, 0.125, 0.13);
  for (const s of [a - 0.3, slip.s, c + 0.4, c + 1.38]) b.block("board", [s - 0.09, s + 0.09], [HEAD.l - 0.09, HEAD.l + 0.09], [DECK, HEAD.z - 0.35], 0.01);
  // Under the chains it is worn and wet where the logs come out of the bay.
  for (const s of [a - 0.3, slip.s, c + 0.3]) b.ring("worn", [s, 15.7, slipLine(15.7) - 0.8], [0, 0, 1], 0.19, 0.014, 14, 4);
  // --- Where the boom man stands: a post with the haul lever in its quadrant. ---
  const [hs, hl, hz] = slip.lever;
  b.block("board", [hs - 0.42, hs + 0.42], [hl - 0.16, hl + 0.16], [hz, hz + 0.09], 0.012);
  for (const x of both) b.block("iron", [hs - 0.2, hs + 0.2], order(hl + x * 0.035, hl + x * 0.055), [hz + 0.09, hz + 0.24], 0.006);
  const arc = (q, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const w = -0.42 + (0.84 * i) / n; return [hl + q * sin(w), hz + 0.16 + q * cos(w)]; });
  b.cut("iron", "s", [hs + 0.026, hs + 0.04], [...arc(0.42), ...arc(0.46).reverse()], { bevel: 0.003 });
  for (const x of both) b.pipe("iron", [[hs + 0.033, hl + x * 0.17, hz + 0.56], [hs + 0.033, hl + x * 0.2, hz + 0.09]], 0.011);
  // The rod that goes in along the wharf to the clutch.
  b.pipe("iron", [[hs, hl - 0.1, hz + 0.13], [hs, 7.1, hz + 0.13], [hs - 0.35, 6.9, HEAD.z - 0.1], [c + 1.2, 6.9, HEAD.z - 0.05]], 0.014, { bend: 0.2 });
  for (const l of [10.5, 8.7]) b.block("board", [hs - 0.06, hs + 0.06], [l - 0.05, l + 0.05], [hz, hz + 0.115], 0.006);
  // A rail to lean the pike poles on.
  for (const s of [17.42, 17.42 + 0.9]) b.block("board", [s - 0.045, s + 0.045], [14.02, 14.11], [hz, hz + 1.02], 0.008);
  b.block("board", [17.3, 18.45], [14.0, 14.12], [hz + 0.98, hz + 1.06], 0.01);
  // A coil of line.
  for (let i = 0; i < 5; i++) b.ring("rope", [17.9 + 0.01 * sin(i * 5), 13.6 + 0.012 * cos(i * 3), hz + 0.02 + i * 0.03], [0.03 * sin(i), 0.03 * cos(i), 1], 0.2 - 0.008 * i, 0.017, 26, 6);
  return b;
}
function sawTrim() {
  const b = inHall(), z = saw.lower.z, u = saw.upper;
  // A slot in the floor for the saw and for what it throws down.
  b.open = 1;
  b.face("soot", [19.72, 0.72, 0.004], [21.42, 0.72, 0.004], [21.42, 1.06, 0.004], [19.72, 1.06, 0.004]);
  b.open = IN;
  for (const l of [1.17, 2.8]) bearing(b, "l", [saw.s, l, z], 0.038, 0.085, 0.17);
  for (const l of [1.17, 2.78]) for (const s of [20.14, 21.36]) b.studs("iron", [[s, l + 0.1, 0.1], [s, l + 0.1, z - 0.17]], [0, 1, 0], 0.017, 0.6);
  // Bearings of the upper saw hang under its arm.
  for (const l of [1.2, 1.98]) {
    b.block("iron", [u.s - 0.07, u.s + 0.07], [l - 0.055, l + 0.055], [u.z - 0.02, u.z + 0.27], 0.012);
    b.turned("iron", [u.s, l - 0.07, u.z], [u.s, l + 0.07, u.z], [[0, 0.032], [0, 0.056], [1, 0.056], [1, 0.032]], 16);
    b.turned("brass", [u.s - 0.05, l, u.z + 0.05], [u.s - 0.085, l, u.z + 0.12], [[0, 0.008], [0.4, 0.008], [0.45, 0.017], [1, 0.015]], 10, 3);
  }
  // A guard of sheet iron over the upper saw, on the side of the sawyer.
  const g = [], G = u.r + 0.055;
  for (let i = 0; i <= 22; i++) { const w = -0.12 + ((PI + 0.24) * i) / 22; g.push([u.s + G * cos(w), u.z + 0.1 + G * sin(w)]); }
  b.shade = 0.9;
  b.cut("iron", "l", [L + 0.082, L + 0.088], g);
  b.cut("iron", "l", [L - 0.03, L + 0.086], [...g, ...g.map(([s, y]) => [u.s + (s - u.s) * 0.988, u.z + 0.1 + (y - u.z - 0.1) * 0.988]).reverse()]);
  b.circle("worn", [u.s, L + 0.088, u.z + 0.1], [0, 1, 0], G - 0.025, 20, 0.007, 0.6);
  for (const s of [-0.3, 0.3]) b.pipe("iron", [[u.s + s, L + 0.092, u.z + 0.42], [u.s + s * 0.3, L + 0.13, u.z + 0.34]], 0.01);
  b.shade = 1;
  // The splitter keeps the board off the back of the saw.
  const [k0, k1] = [saw.s + R + 0.04, saw.s + R + 0.2];
  b.cut("steel", "l", [BLADE - 0.0035, BLADE + 0.0035], [[k0 + 0.05, 0.3], [k1, 0.3], [k1 - 0.02, 1.02], [k1 - 0.07, 1.12], [k0 + 0.03, 0.9], [k0 - 0.015, 0.6]], { bevel: 0.002 });
  b.block("iron", [k0 + 0.03, k1 + 0.03], [L - 0.05, L + 0.06], [0.06, 0.32], 0.01);
  // Guide pins at the front of the lower saw.
  const front = saw.s - R + 0.05;
  for (const x of both) b.rod("brass", [front + 0.03, BLADE + x * 0.008, z + 0.07], [front + 0.03, BLADE + x * 0.075, z + 0.07], 0.012).rod("worn", [front + 0.03, BLADE + x * 0.075, z + 0.07], [front + 0.03, BLADE + x * 0.12, z + 0.07], 0.018, 0.018, 6);
  b.pipe("iron", [[front + 0.03, BLADE + 0.1, z + 0.07], [front + 0.03, BLADE + 0.14, z - 0.08], [front - 0.01, BLADE + 0.2, z - 0.16]], 0.017, { bend: 0.05 });
  b.pipe("iron", [[front + 0.03, BLADE - 0.1, z + 0.07], [front + 0.03, BLADE - 0.15, z - 0.12], [front + 0.03, BLADE - 0.02, z - 0.24], [front + 0.03, BLADE + 0.16, z - 0.18]], 0.015, { bend: 0.06 });
  // Rope of the carriage: sheaves at both ends of the track, a drum between the rails.
  for (const s of [track0 + 0.42, track1 - 0.42]) for (const x of both) b.block("iron", [s - 0.09, s + 0.09], order(ROPE + x * 0.05, ROPE + x * 0.075), [0.02, 0.28], 0.006);
  for (const x of both) { b.block("board", [drumAt - 0.2, drumAt + 0.2], order(ROPE + x * 0.3, ROPE + x * 0.44), [0, 0.1], 0.01); bearing(b, "l", [drumAt, ROPE + x * 0.37, 0.17], 0.03, 0.07, 0.1); }
  b.open = 1;
  b.face("soot", [drumAt - 0.24, ROPE - 0.28, 0.005], [drumAt + 0.24, ROPE - 0.28, 0.005], [drumAt + 0.24, ROPE + 0.28, 0.005], [drumAt - 0.24, ROPE + 0.28, 0.005]);
  b.open = IN;
  // Rope round the buffers.
  for (const [s, way] of [[track0, 1], [track1, -1]]) for (const l of [-1.13, 0.33]) for (let i = 0; i < 5; i++) b.pipe("rope", rect(l - 0.118, l + 0.118, 0.312, 0.568).map(([x, y]) => [s + way * (0.225 + i * 0.027), x, y]), 0.013, { closed: true, bend: 0.04, n: 5 });
  return b;
}
// The stand before the sawyer. What moves on it is made in controls().
const stand = { s: [18.12, 19.985], l: [1.66, 2.06], top: 0.74 };
function standTrim() {
  const b = inHall(), { s: [a, z], l: [c, d], top } = stand;
  planks(b, "board", [a, z], [c, d], [top - 0.05, top], 0.2);
  for (const s of [a + 0.09, z - 0.09]) for (const l of [c + 0.07, d - 0.07]) b.block("board", [s - 0.055, s + 0.055], [l - 0.055, l + 0.055], [0, top - 0.04], 0.008);
  for (const l of [c + 0.03, d - 0.03]) b.block("board", [a, z], [l - 0.025, l + 0.025], [top - 0.2, top - 0.045], 0.008);
  b.block("board", [a + 0.05, z - 0.05], [c + 0.05, d - 0.05], [0.16, 0.2], 0.006);
  b.studs("iron", [0.09, 0.62, 1.2, 1.71].map((x) => [a + x, d - 0.005, top - 0.12]), [0, 1, 0], 0.014, 0.6);
  // A stone and an oil can, for the teeth.
  b.block("worn", [18.98, 19.17], [1.92, 1.98], [top, top + 0.028], 0.008);
  const can = [19.87, 1.75, top];
  b.turned("copper", can, [can[0], can[1], can[2] + 0.13], [[0, 0.042], [0.05, 0.044], [0.42, 0.042], [0.62, 0.02], [0.7, 0.012], [1, 0.007]], 18, 1).pipe("copper", [[can[0], can[1], can[2] + 0.125], [can[0], can[1] + 0.03, can[2] + 0.16], [can[0], can[1] + 0.09, can[2] + 0.2]], 0.004, { bend: 0.03 });
  return b;
}
function rollTrim() {
  const b = inHall();
  for (const s of rollAt) for (const l of [r0 - 0.075, r1 + 0.075]) {
    b.block("iron", [s - 0.055, s + 0.055], [l - 0.045, l + 0.045], [SHAFT - 0.036, SHAFT], 0.006);
    b.turned("iron", [s, l - 0.04, SHAFT], [s, l + 0.04, SHAFT], [[0, 0.02], [0, 0.036], [1, 0.036], [1, 0.02]], 12);
  }
  // Brackets of the shaft that turns them.
  for (const [from, to] of shafts) for (let s = from + 0.35; s < to; s += 1.86) b.block("iron", [s - 0.03, s + 0.03], [drives.rolls.l - 0.045, r0 - 0.12], [SHAFT - 0.075, SHAFT - 0.03], 0.006).turned("iron", [s - 0.04, drives.rolls.l, SHAFT], [s + 0.04, drives.rolls.l, SHAFT], [[0, 0.02], [0, 0.042], [1, 0.042], [1, 0.02]], 12);
  const d = drives.rolls;
  for (const s of [d.s - 0.16, d.s + 0.36]) { b.block("board", [s - 0.06, s + 0.06], [d.l - 0.1, d.l + 0.1], [0, d.z - 0.09], 0.008); bearing(b, "s", [s, d.l, d.z], 0.024, 0.095, 0.08); }
  return b;
}
function millTrim() {
  const b = inHall(), el = [r0 - 0.075, 2.5];
  // --- Edger: bearings, table, bolts, the slide of the gauge. ---
  for (const l of el) { b.turned("iron", [ARBOR, l - 0.06, drives.edger.z], [ARBOR, l + 0.06, drives.edger.z], [[0, 0.03], [0, 0.075], [1, 0.075], [1, 0.03]], 18); b.circle("worn", [ARBOR, l + 0.06, drives.edger.z], [0, 1, 0], 0.055, 4, 0.01, 0.7); }
  for (const s of [edger.s - 0.9, edger.s + 0.9]) b.studs("iron", [[s + 0.05 * (s < edger.s ? 1 : -1), 2.59, 0.12]], [0, 1, 0], 0.016, 0.6);
  b.block("worn", [edger.s - 0.52, edger.s - 0.2], [1.0, 2.44], [rolls.z - 0.045, rolls.z - 0.012], 0.004).block("worn", [ARBOR + 0.32, ARBOR + 0.52], [1.0, 2.44], [rolls.z - 0.045, rolls.z - 0.012], 0.004);
  // A fence at the line of the fixed saw.
  b.block("worn", [edger.s - 1.5, edger.s - 0.2], [edger.guide - 0.045, edger.guide - 0.02], [rolls.z + 0.005, rolls.z + 0.06], 0.004);
  const d = drives.edger;
  for (const s of [d.s - 0.16]) { b.block("board", [s - 0.06, s + 0.06], [d.l - 0.1, d.l + 0.1], [0, d.z - 0.1], 0.008); bearing(b, "s", [s, d.l, d.z], 0.028, 0.1, 0.08); }
  // --- Swing saw: hangers. ---
  const w = drives.swing;
  for (const s of [w.s - 0.32, w.s + 0.62]) { b.block("iron", [s - 0.04, s + 0.04], [w.l - 0.06, w.l + 0.06], [w.z - 0.03, w.z + 0.15], 0.01); b.turned("iron", [s - 0.07, w.l, w.z], [s + 0.07, w.l, w.z], [[0, 0.03], [0, 0.06], [1, 0.06], [1, 0.03]], 16); }
  // The sheave over which the counterweight pulls it home.
  b.pipe("iron", [[w.s + 0.3, -0.62, w.z + 0.16], [w.s + 0.3, -0.62, 2.62]], 0.014);
  b.turned("iron", [w.s + 0.28, -0.62, 2.55], [w.s + 0.32, -0.62, 2.55], [[0, 0.05], [0, 0.075], [0.3, 0.062], [0.7, 0.062], [1, 0.075], [1, 0.05]], 18, 1);
  // Rail and foot rule for the length stop.
  b.block("worn", [swing.s + 0.35, rolls.edged[1]], [r1 + 0.145, r1 + 0.175], [rolls.z - 0.07, rolls.z - 0.02], 0.004);
  for (let s = swing.s + 0.5; s < rolls.edged[1]; s += 1.05) b.block("iron", [s - 0.02, s + 0.02], [r1 + 0.1, r1 + 0.16], [rolls.z - 0.16, rolls.z - 0.03], 0.004);
  for (const n of lengths) b.box("brass", [swing.s + n * foot - 0.006, swing.s + n * foot + 0.006], [r1 + 0.142, r1 + 0.178], [rolls.z - 0.022, rolls.z - 0.017]);
  // --- Planer: bolts, bearings of the cutter head, screws that lift the rolls. ---
  const zp = rolls.z;
  for (const l of [r0 - 0.075, 2.45]) {
    b.turned("iron", [planer.s + PLANE, l - 0.07, zp + 0.17], [planer.s + PLANE, l + 0.07, zp + 0.17], [[0, 0.03], [0, 0.075], [1, 0.075], [1, 0.03]], 18);
    for (const s of [-0.42, 0.42]) {
      b.block("iron", [planer.s + s - 0.05, planer.s + s + 0.05], [l - 0.05, l + 0.05], [zp + 0.02, zp + 0.3], 0.008).rod("steel", [planer.s + s, l, zp + 0.28], [planer.s + s, l, zp + 0.5], 0.013);
      b.ring("iron", [planer.s + s, l, zp + 0.48], [0, 0, 1], 0.055, 0.007, 18, 5).rod("iron", [planer.s + s - 0.055, l, zp + 0.48], [planer.s + s + 0.055, l, zp + 0.48], 0.006);
    }
    b.studs("worn", [-0.72, 0.72].flatMap((s) => [0.08, 0.5].map((y) => [planer.s + s, l + 0.04, y])), [0, 1, 0], 0.014, 0.6);
  }
  const p = drives.planer;
  b.block("board", [p.s + 0.3, p.s + 0.42], [p.l - 0.1, p.l + 0.1], [0, p.z - 0.1], 0.008);
  bearing(b, "s", [p.s + 0.36, p.l, p.z], 0.028, 0.1, 0.08);
  // Bevel wheels in a case bring the turning up to the cutter head.
  b.cut("green", "l", [p.l - 0.1, r0 - 0.115], [...arched(p.s + 0.1, p.s + 0.27, p.z - 0.12, zp + 0.42, 0.05)], { bevel: 0.012 }).circle("worn", [p.s + 0.185, p.l - 0.1, zp + 0.2], [0, -1, 0], 0.055, 5, 0.009, 0.8);
  return b;
}
// Where the live rolls lie. None stands in the way of the swing saw or its stop.
const row = ([from, to], n) => Array.from({ length: n }, (_, i) => mix(from + 0.12, to - 0.12, i / (n - 1)));
const rollAt = [...row(rolls.green, 11), ...row([rolls.edged[0], swing.s - 0.25], 8), ...row([swing.s + 0.3, rolls.edged[1]], 9), ...row(rolls.dry, 9)];
const shafts = [[rolls.green[0], edger.s - 0.72], [rolls.edged[0] + 0.05, rolls.edged[1]], [rolls.dry[0], rolls.dry[1]]];

// ---------------------------------------------------------------------------
export function buildSaws(kit) {
  const { metal, hot } = kit, group = new T.Group(), grabs = [], moving = {};
  group.name = "saws";
  kit.group.add(group);
  const label = (...a) => { const mesh = kit.label(...a); group.add(mesh); return mesh; };
  const put = (sh, name, parent = group) => { const mesh = sh.mesh(metal, name); parent.add(mesh); return (moving[name] = mesh); };
  const node = (s = 0, l = 0, z = 0, parent = group) => { const n = new T.Group(); n.position.set(s, z, -l); parent.add(n); return n; };
  // A box that a hand can take. at and size are s, l, z in the mill.
  const grab = (name, mesh, at, size) => {
    const box = new T.Mesh(new T.BoxGeometry(size[0], size[2], size[1]), metal);
    box.position.set(at[0], at[2], -at[1]).sub(mesh === group ? new T.Vector3() : mesh.position);
    box.visible = false;
    box.name = name;
    mesh.add(box);
    grabs.push(box);
  };
  const v3 = (s, l, z) => new T.Vector3(s, z, -l);
  const places = {
    saw: v3(saw.s - 0.5, L, B + 0.1), upper: v3(saw.upper.s, L, saw.upper.z), carriage: v3(carriage.home, 0, B), slip: v3(slip.s, HEAD.l, HEAD.z), feet: v3(slip.s, 15, -1.6),
    edger: v3(edger.s, 1.6, 0.9), swing: v3(swing.s, 1.4, 1), planer: v3(planer.s, 1.6, 0.9), rolls: v3(26.5, 1.5, 0.7),
  };

  // --- Slip. ---
  put(slipBones(), "slip");
  put(mainBones(), "frames");
  // The boom: long sticks, chained end to end, that keep the logs together.
  let sh = shop();
  const { s: [w0, w1], l: [d0, d1] } = slip.pond, fence = [[-1, 15.6], [w0 - 1.6, 17.5], [w0 - 1.6, d1 + 1.2], [w1 + 1.6, d1 + 1.2], [w1 + 1.6, 15.9]];
  for (let i = 1; i < fence.length; i++) {
    const [[a, c], [e, g]] = [fence[i - 1], fence[i]], far = hypot(e - a, g - c), n = max(1, round(far / 8.5));
    for (let j = 0; j < n; j++) {
      const at = (k) => [mix(a, e, k), mix(c, g, k), 0], gap = 0.22 / far;
      sh.shade = 0.8 + 0.35 * abs(sin(i * 5 + j * 3));
      sh.rod("bark", at(j / n + gap), at((j + 1) / n - gap), 0.21, 0.18, 9);
      const joint = at(j / n + gap * 2);
      sh.ring("iron", joint, [e - a, g - c, 0], 0.21, 0.016, 12, 4);
      sh.pipe("iron", [joint, [...at(j / n).slice(0, 2), 0.13], at(max(0, j / n - gap * 2))], 0.016, { bend: 0.1, n: 5 });
    }
  }
  sh.shade = 1;
  const boom = put(sh, "boom");
  // Head shaft: a sprocket for each chain, a cog wheel, and its pinion. The pinion's
  // shaft goes in under the floor.
  const cogAt = slip.skids[2] + 0.85, pin = { l: HEAD.l - 0.19, z: HEAD.z - 0.42 };
  sh = shop([0, HEAD.l, HEAD.z]);
  sh.rod("worn", [slip.skids[0] - 0.42, HEAD.l, HEAD.z], [slip.skids[2] + 1.5, HEAD.l, HEAD.z], 0.045);
  for (const s of slip.chains) {
    cog(sh, "s", HEAD.r - 0.015, 0.07, 13, [s, HEAD.l, HEAD.z]);
    sh.turned("iron", [s - 0.1, HEAD.l, HEAD.z], [s + 0.1, HEAD.l, HEAD.z], [[0, 0.05], [0, 0.085], [1, 0.085], [1, 0.05]], 16);
  }
  cog(sh, "s", 0.36, 0.09, 40, [cogAt, HEAD.l, HEAD.z]);
  const headShaft = put(sh, "headShaft");
  sh = shop([cogAt, pin.l, pin.z]);
  cog(sh, "s", 0.1, 0.11, 11, [cogAt, pin.l, pin.z]);
  sh.rod("worn", [cogAt - 0.6, pin.l, pin.z], [cogAt + 0.3, pin.l, pin.z], 0.03);
  pulley(sh, "s", 0.24, 0.14, { at: [cogAt - 0.4, pin.l, pin.z] });
  const pinion = put(sh, "pinion");
  // The runs of the chains. A mesh of links goes along by less than one pair of links
  // and starts again, which nobody can see.
  const runs = [];
  for (const [i, j] of [[0, 1], [1, 2], [loop.points.length - 5, loop.points.length - 4], [loop.points.length - 4, loop.points.length - 3]]) {
    const [a, za] = loop.points[i], [b, zb] = loop.points[j], far = hypot(b - a, zb - za), d = [(b - a) / far, (zb - za) / far], n = floor(far / LINK) + 1;
    const links = shop();
    for (const s of slip.chains) for (let k = 0; k < n; k++) {
      const flat = k % 2, m = 0.03, x = (k - 1) * LINK, e = LINK * 0.62;
      const p = (u, v) => [s + (flat ? v : v * 0.25), a + d[0] * (x + u) + (flat ? 0 : -d[1] * v), za + d[1] * (x + u) + (flat ? 0 : d[0] * v) - 0.012];
      links.pipe("worn", [p(-e, -m), p(e, -m), p(e, m), p(-e, m)], 0.0105, { closed: true, bend: 0.028, n: 4 });
    }
    runs.push({ mesh: put(links, "chain" + i), d });
  }
  const hooks = Array.from({ length: HOOKS }, (_, i) => {
    if (i) { const twin = moving.hook0.clone(false); group.add(twin); return twin; }
    const h = shop();
    // A dog of forged iron on the chain, its horn behind the log. Up the slip is -l here.
    for (const s of slip.chains) h.cut("iron", "s", [s - 0.022, s + 0.022], [[0.13, -0.02], [0.12, 0.05], [0.055, 0.075], [0.035, 0.2], [-0.01, 0.23], [-0.035, 0.2], [-0.03, 0.06], [-0.13, 0.03], [-0.14, -0.02]], { bevel: 0.005 });
    return put(h, "hook0");
  });

  // --- Log stop: horns on a shaft before the first log. They lie down to let it over. ---
  const stop = { l: 1.38, z: 0.67, long: 0.55 }, stopS = [slip.chains[0], slip.skids[1] - 0.45, slip.chains[1]];
  sh = inHall([0, stop.l, stop.z]);
  sh.rod("worn", [slip.skids[0] - 0.35, stop.l, stop.z], [slip.skids[2] + 0.4, stop.l, stop.z], 0.03);
  for (const s of stopS) sh.cut("iron", "s", [s - 0.035, s + 0.035], [[stop.l - 0.05, stop.z - 0.06], [stop.l + 0.06, stop.z - 0.05], [stop.l + 0.05, stop.z + 0.1], [stop.l + 0.02, stop.z + stop.long], [stop.l - 0.035, stop.z + stop.long + 0.02], [stop.l - 0.045, stop.z + 0.1]], { bevel: 0.008 });
  const horns = put(sh, "stop");

  // --- Carriage. Its parts are drawn about its middle. ---
  const car = node(carriage.home);
  sh = inHall();
  for (const [l0, l1] of [[-1.24, -1.08], [0.24, 0.4]]) sh.block("oak", [-half, half], [l0, l1], [0.37, 0.545], 0.012);
  for (const s of [-half + 0.09, -2.0, -0.95, 0.95, 2.0, half - 0.09]) sh.block("oak", [s - 0.08, s + 0.08], [-1.1, 0.26], [0.39, 0.53], 0.01);
  for (const [l, way] of [[-1.32, -1], [0.33, 1]]) for (const s of both) sh.block("iron", order(s * half, s * (half + 0.02)), way < 0 ? [-1.27, -1.05] : [0.21, 0.43], [0.36, 0.555], 0.008);
  for (const s of carriage.blocks) {
    // A head block: a girder of cast iron with a planed top.
    sh.block("iron", [s - 0.03, s + 0.03], [-1.76, 0.8], [0.56, 0.7], 0.004);
    sh.block("steel", [s - 0.09, s + 0.09], [-1.78, 0.83], [B - 0.03, B], 0.006).block("iron", [s - 0.085, s + 0.085], [-1.76, 0.72], [0.545, 0.57], 0.006);
    for (const l of [-1.4, -0.8, -0.2, 0.6]) for (const x of both) sh.face("iron", [s + x * 0.03, l, 0.57], [s + x * 0.08, l, 0.57], [s + x * 0.08, l, 0.69], [s + x * 0.03, l, 0.69]);
  }
  sh.shade = 0.9;
  for (const [a, c] of [[-half, -3.02], [-2.78, -0.12], [0.12, 2.78], [3.02, half]]) planks(sh, "floor", [a, c], [-1.86, -1.28], [0.55, 0.585], 0.145);
  sh.shade = 1;
  const bed = put(sh, "carriage", car);
  sh = inHall([0, 0, RAIL + WHEEL]);
  const zw = RAIL + WHEEL;
  sh.rod("worn", [0, -1.42, zw], [0, 0.62, zw], 0.026);
  for (const l of carriage.rails) {
    sh.turned("worn", [0, l - 0.05, zw], [0, l + 0.05, zw], [[0, WHEEL * 0.35], [0.05, WHEEL], [0.72, WHEEL], [0.74, WHEEL + 0.022], [0.98, WHEEL + 0.018], [1, WHEEL * 0.35]].map(([k, r]) => (l < 0 ? [1 - k, r] : [k, r])).sort((a, c) => a[0] - c[0]), 24, 1);
    sh.turned("iron", [0, l - 0.07, zw], [0, l + 0.07, zw], [[0, 0], [0, 0.045], [1, 0.045], [1, 0]], 12);
    for (const x of both) for (let i = 0; i < 5; i++) sh.rod("soot", [WHEEL * 0.62 * cos(i * TAU / 5), l + x * 0.0505, zw + WHEEL * 0.62 * sin(i * TAU / 5)], [WHEEL * 0.62 * cos(i * TAU / 5), l + x * 0.053, zw + WHEEL * 0.62 * sin(i * TAU / 5)], 0.026, 0.026, 8);
  }
  const wheels = [put(sh, "wheels", car)];
  for (const s of [-3.25, -1.45, 1.45, 3.25]) { const w = wheels.length < 5 && s > -3.25 ? wheels[0].clone(false) : wheels[0]; if (w !== wheels[0]) { car.add(w); wheels.push(w); } w.position.x = s; }
  // The knees all slide together, with the rods for the dogs. Face at l = 0.
  sh = inHall();
  for (const s of carriage.blocks) {
    sh.cut("iron", "s", [s - 0.035, s + 0.035], [[-0.6, B + 0.002], [-0.01, B + 0.002], [-0.01, 1.5], [-0.07, 1.5], [-0.115, 1.25], [-0.22, 0.98], [-0.42, 0.86], [-0.6, 0.83]], { holes: [[[-0.1, 0.84], [-0.1, 1.08], [-0.16, 0.96], [-0.26, 0.85]]], bevel: 0.006 });
    sh.block("steel", [s - 0.08, s + 0.08], [-0.022, 0], [B + 0.004, 1.5], 0.005).block("iron", [s - 0.095, s + 0.095], [-0.62, -0.02], [B + 0.002, B + 0.05], 0.008);
    for (const x of both) sh.block("iron", order(s + x * 0.09, s + x * 0.112), [-0.6, -0.04], [B - 0.045, B + 0.045], 0.005); // it grips the girder
    sh.rod("steel", [s + 0.13, -0.075, B + 0.04], [s + 0.13, -0.075, post], 0.016).block("iron", [s + 0.07, s + 0.16], [-0.12, -0.03], [B + 0.05, B + 0.11], 0.008).block("iron", [s + 0.03, s + 0.155], [-0.11, -0.03], [1.42, 1.47], 0.008).ball("worn", [s + 0.13, -0.075, post], 0.024, 6);
  }
  const knees = put(sh, "knees", car);
  // A dog: a sleeve with its lever, an arm, and a tooth that points down.
  const dogs = carriage.blocks.map((s, i) => {
    if (i) { const twin = moving.dog0.clone(false); car.add(twin); return twin; }
    const d = inHall();
    d.block("iron", [-0.032, 0.032], [-0.2, -0.035], [0.05, 0.14], 0.01);
    d.cut("steel", "s", [-0.014, 0.014], [[-0.06, 0.06], [0.05, 0.075], [0.09, 0.03], [0.105, -0.045], [0.122, -0.045], [0.135, 0.05], [0.1, 0.115], [-0.06, 0.13]], { bevel: 0.004 });
    d.pipe("worn", [[0.0, -0.19, 0.1], [0.0, -0.33, 0.17], [0.0, -0.46, 0.17]], 0.011, { bend: 0.05 });
    grip(d, [0, -0.44, 0.17], [0, -0.58, 0.17], 0.016);
    return put(d, "dog0", car);
  });
  // Set shaft with its pinions and the ratchet that moves it.
  const setAt = [0, -1.62, 0.645];
  sh = inHall(setAt);
  sh.rod("steel", [-3.25, setAt[1], setAt[2]], [3.25, setAt[1], setAt[2]], 0.026);
  for (const s of carriage.blocks) cog(sh, "s", 0.062, 0.05, 11, [s + 0.12, setAt[1], setAt[2]]);
  cog(sh, "s", 0.15, 0.03, 32, [1.5, setAt[1], setAt[2]]);
  const setShaft = put(sh, "setShaft", car);
  sh = inHall([1.5, setAt[1], setAt[2]]);
  sh.cut("steel", "s", [1.53, 1.545], [[setAt[1] - 0.03, setAt[2] - 0.04], [setAt[1] + 0.03, setAt[2] - 0.04], [setAt[1] + 0.014, setAt[2] + 0.72], [setAt[1] - 0.014, setAt[2] + 0.72]], { bevel: 0.002 }).block("worn", [1.49, 1.56], [setAt[1] - 0.03, setAt[1] + 0.03], [setAt[2] + 0.145, setAt[2] + 0.2], 0.005);
  grip(sh, [1.5375, setAt[1], setAt[2] + 0.7], [1.5375, setAt[1], setAt[2] + 0.92], 0.019);
  const ratchet = put(sh, "ratchet", car);
  sh = inHall();
  for (const s of [-3.1, -1.2, 0.4, 2.6]) sh.block("iron", [s - 0.03, s + 0.03], [-1.67, -1.57], [0.58, 0.69], 0.006);
  for (const s of [-3.25, -1.45, 1.45, 3.25]) for (const l of [-1.16, 0.32]) sh.block("iron", [s - 0.075, s + 0.075], [l - 0.045, l + 0.045], [0.27, 0.4], 0.01).studs("worn", [[s - 0.05, l + 0.05, 0.42], [s + 0.05, l + 0.05, 0.42]], [0, 1, 0], 0.012, 0.6);
  for (const s of [-half + 0.09, -2.0, 0.95, half - 0.09]) sh.studs("iron", [[s, 0.402, 0.46], [s + 0.05, 0.402, 0.41]], [0, 1, 0], 0.014, 0.6);
  for (const s of carriage.blocks) for (const x of both) sh.studs("worn", [[s + x * 0.06, 0.62, 0.57], [s + x * 0.06, -1.2, 0.57]], [0, 0, 1], 0.012, 0.8);
  // Eyes for the rope.
  for (const x of both) sh.pipe("iron", [[x * (half - 0.05), ROPE, 0.4], [x * (half - 0.02), ROPE, 0.3], [x * (half - 0.12), ROPE, 0.27], [x * (half - 0.15), ROPE, 0.38]], 0.014, { bend: 0.05 });
  const carTrim = put(sh, "carriageTrim", car);
  // Rope, one metre long as drawn, and the drum that winds it.
  const cord = (z) => { const r = inHall([0, ROPE, z]); r.rod("rope", [0, ROPE, z], [1, ROPE, z], 0.013, 0.013, 7, 0); return r; };
  const ropes = [put(cord(0.3), "rope0"), put(cord(0.3), "rope1")];
  sh = inHall();
  for (const [a, c, l] of [[track0 + 0.42, drumAt, ROPE - 0.06], [drumAt, track1 - 0.42, ROPE + 0.06]]) sh.pipe("rope", [[a, mix(l, ROPE, a < drumAt ? 1 : 0), a < drumAt ? 0.1 : 0.17 + DRUM - 0.02], [c, mix(l, ROPE, a < drumAt ? 0 : 1), a < drumAt ? 0.17 + DRUM - 0.02 : 0.1]], 0.013, { n: 6 });
  put(sh, "ropes");
  sh = inHall([drumAt, ROPE, 0.17]);
  sh.turned("oak", [drumAt, ROPE - 0.26, 0.17], [drumAt, ROPE + 0.26, 0.17], [[0, 0.03], [0, DRUM + 0.04], [0.06, DRUM + 0.04], [0.06, DRUM - 0.03], [0.94, DRUM - 0.03], [0.94, DRUM + 0.04], [1, DRUM + 0.04], [1, 0.03]], 28).rod("worn", [drumAt, ROPE - 0.42, 0.17], [drumAt, ROPE + 0.42, 0.17], 0.028);
  for (let i = 0; i < 9; i++) sh.ring("rope", [drumAt, ROPE - 0.14 + i * 0.034, 0.17], [0, 1, 0], DRUM - 0.022, 0.014, 24, 5);
  for (let i = 0; i < 6; i++) sh.studs("iron", both.map((x) => [drumAt + 0.13 * cos(i * TAU / 6), ROPE + x * 0.26, 0.17 + 0.13 * sin(i * TAU / 6)]), [0, 1, 0], 0.014, 0.6);
  const drum = put(sh, "drum");
  const sheaves = [track0 + 0.42, track1 - 0.42].map((s, i) => { const h = inHall([s, ROPE, 0.2]); h.turned("iron", [s, ROPE - 0.03, 0.2], [s, ROPE + 0.03, 0.2], [[0, 0], [0, 0.11], [0.35, 0.088], [0.65, 0.088], [1, 0.11], [1, 0]], 24).rod("worn", [s, ROPE - 0.09, 0.2], [s, ROPE + 0.09, 0.2], 0.016); return put(h, "sheave" + i); });

  // --- The head saws. ---
  // One drawn with its teeth, and one that is as the eye sees it when it runs.
  const blade = (r, n, collar, name, z) => {
    const spin = node(0, 0, 0), t = inHall(), k = inHall();
    const face = (sh2, outline) => sh2.cut("steel", "l", [-0.003, 0.003], outline, { edge: "worn" });
    face(t, toothed(r, n, r * 0.052));
    // Inserted teeth sit in their sockets, a shade brighter than the plate.
    if (r > 0.45) for (let i = 0; i < n; i++) { const a = ((i - 0.2) * TAU) / n, q = r * 0.955; t.circle("worn", [q * cos(a), 0.003, q * sin(a)], [0, 1, 0], 0, 1, r * 0.011, 0.12).circle("worn", [q * cos(a), -0.003, q * sin(a)], [0, -1, 0], 0, 1, r * 0.011, 0.12); }
    // Streaks: rings and a few sectors, a little lighter and darker.
    const rings = [collar, r * 0.3, r * 0.42, r * 0.55, r * 0.68, r * 0.8, r * 0.9, r * 0.962];
    for (const x of both) for (let i = 1; i < rings.length; i++) for (let j = 0; j < 48; j++) {
      k.shade = 0.8 + 0.018 * sin(i * 2.4) + 0.045 * sin(j * TAU / 48 * 2 + 1) + 0.025 * sin(j * TAU / 48 * 5);
      const p = (q, w) => [q * cos((w * TAU) / 48), x * 0.003, q * sin((w * TAU) / 48)], up = [0, x, 0];
      k.quad("steel", p(rings[i - 1], j), p(rings[i - 1], j + 1), p(rings[i], j + 1), p(rings[i], j), up, up, up, up);
    }
    for (const part of [t, k]) {
      part.shade = 1;
      part.turned("iron", [0, -0.032, 0], [0, 0.034, 0], [[0, 0], [0, collar * 0.5], [0.15, collar], [0.85, collar * 1.05], [1, collar * 0.9], [1, 0]], 28);
      part.rod("worn", [0, -0.075, 0], [0, -0.03, 0], collar * 0.42, collar * 0.42, 6);
      part.circle("worn", [0, -0.028, 0], [0, -1, 0], collar * 0.7, 2, 0.012, 0.8);
    }
    const still = put(t, name, spin), fast = put(k, name + "Fast", spin);
    const veil = new T.Mesh(new T.RingGeometry(r * 0.958, r, 64, 1), haze);
    veil.name = name + "Veil";
    spin.add(veil);
    fast.visible = veil.visible = false;
    spin.position.y = z;
    return { spin, still, fast, veil, slow: 0 };
  };
  const haze = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "void main(){gl_FragColor=vec4(.42,.37,.32,.42);}" });
  const lower = blade(R, 36, 0.082, "lowerSaw", saw.lower.z), upper = blade(saw.upper.r, 28, 0.062, "upperSaw", saw.upper.z);
  lower.spin.position.set(saw.s, saw.lower.z, -BLADE);
  upper.spin.position.set(saw.upper.s, saw.upper.z, -BLADE);
  // Mandrel with its pulleys: the wide one takes the belt from below the floor.
  // After the teeth have met iron: a stretch of them torn out, the plate bent, and the
  // pieces about. Made when it first happens.
  const TORN = 0.95, REST = 1.68; // half the width of the damage, and where it comes to rest: up, and toward the log
  const ruin = () => {
    const outline = toothed(R, 36, R * 0.052), n = outline.length, t = inHall(), deep = [0, 0.35, 0.5, 0.62, 0.74, 0.84, 0.92, 1];
    const point = (i, k) => {
      const [x, y] = outline[((i % n) + n) % n], a = atan2(y, x), off = abs(a) / TORN, hurt = max(0, 1 - off * off);
      const rim = off < 0.86 ? R * (0.925 - 0.035 * abs(sin(i * 2.3)) - (abs(i) < 6 ? 0.16 * (1 - abs(i) / 6) : 0)) : hypot(x, y);
      const q = rim * deep[k], far = max(0, q / R - 0.35) / 0.65;
      return [q * cos(a), 0.14 * hurt ** 1.5 * far ** 2 * (1 + 0.35 * sin(i * 0.55)) * (off < 1 ? 1 : 0), q * sin(a)];
    };
    const rise = (p, q, s) => { const u = p.map((x, i) => q[i] - x), v = p.map((x, i) => s[i] - x), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], d = hypot(...m) || 1; return m.map((x) => x / d); };
    for (let i = -n / 2; i < n / 2; i++) for (let k = 0; k < deep.length - 1; k++) for (const x of both) {
      const c = [point(i, k), point(i + 1, k), point(i + 1, k + 1), point(i, k + 1)];
      let up = rise(c[k ? 0 : 3], c[2], c[k ? 3 : 1]);
      if (up[1] * x < 0) up = up.map((v) => -v);
      for (const p of c) p[1] += x * 0.003;
      t.shade = k > 5 && abs(i) < 26 ? 0.62 : 1;
      t.quad("steel", ...c, up, up, up, up);
      if (k === deep.length - 2 && x > 0) { const e = c.slice(2).map(([a, b, d]) => [a, b - 0.006, d]); t.quad("worn", c[2], c[3], e[1], e[0], c[2].map((v, j) => (j === 1 ? 0 : v / R)), c[2].map((v, j) => (j === 1 ? 0 : v / R)), c[2].map((v, j) => (j === 1 ? 0 : v / R)), c[2].map((v, j) => (j === 1 ? 0 : v / R))); }
    }
    t.shade = 1;
    t.turned("iron", [0, -0.032, 0], [0, 0.034, 0], [[0, 0], [0, 0.041], [0.15, 0.082], [0.85, 0.086], [1, 0.074], [1, 0]], 28).rod("worn", [0, -0.075, 0], [0, -0.03, 0], 0.034, 0.034, 6);
    const broken = put(t, "brokenSaw", lower.spin);
    // Teeth, and splinters of the log, where they came down.
    const litter = (sh2, s, l, z, i) => {
      const w = i * 2.4, tooth = i % 3 !== 1, long = tooth ? 0.052 : 0.07 + 0.05 * abs(sin(i)), wide = tooth ? 0.034 : 0.016;
      const at2 = (x, y) => [s + x * cos(w) - y * sin(w), l + x * sin(w) + y * cos(w)];
      sh2.cut(tooth ? "steel" : "split", "z", [z + 0.001, z + (tooth ? 0.009 : 0.012)], [at2(-long / 2, -wide / 2), at2(long / 2, -wide / 6), at2(long / 2, wide / 6), at2(-long / 2, wide / 2)], { bevel: 0.001 });
    };
    const about = inHall();
    [[19.62, 1.77], [19.18, 1.98], [18.7, 1.98], [19.42, 1.71]].forEach(([s, l], i) => litter(about, s, l, stand.top, i));
    [[20.12, 1.22], [20.35, 1.45], [20.62, 1.18], [20.28, 1.1], [20.9, 1.36]].forEach(([s, l], i) => litter(about, s, l, 0.65, i + 3));
    [[19.35, 1.35], [19.7, 1.5], [19.05, 1.45], [18.75, 1.3], [19.5, 1.2], [18.4, 1.25], [19.9, 2.5], [20.4, 2.9], [18.9, -1.9], [20.2, -2.2], [19.6, -2.6]].forEach(([s, l], i) => litter(about, s, l, 0.008, i));
    const aboard = inHall();
    [[0.4, -1.5], [1.3, -1.7], [2.2, -1.42], [2.7, -1.62], [3.3, -1.5], [1.8, -1.36]].forEach(([s, l], i) => litter(aboard, s, l, 0.585, i));
    [[1.6, 0.31], [2.5, 0.34], [3.2, 0.29], [0.7, 0.33]].forEach(([s, l], i) => litter(aboard, s, l, 0.545, i + 1));
    return [broken, put(about, "tornTeeth"), put(aboard, "tornTeethAboard", car)];
  };
  let ruins = null;
  const zl = saw.lower.z, up = saw.upper, beltL = 1.76, small = 0.13;
  sh = inHall([saw.s, 0, zl]);
  sh.rod("worn", [saw.s, L + 0.03, zl], [saw.s, 2.92, zl], 0.037);
  pulley(sh, "l", saw.mandrel.pulley.r, 0.34, { at: [saw.s, saw.mandrel.pulley.l, zl], arms: 6, hub: 0.07 });
  pulley(sh, "l", small, 0.13, { at: [saw.s, beltL, zl], arms: 4 });
  const mandrel = put(sh, "mandrel");
  sh = inHall([up.s, 0, up.z]);
  sh.rod("worn", [up.s, L + 0.03, up.z], [up.s, 2.02, up.z], 0.028);
  pulley(sh, "l", small, 0.13, { at: [up.s, beltL, up.z], arms: 4 });
  const arbor = put(sh, "arbor");
  // The belt between them, and the idler that tightens it.
  const lean = atan2(up.z - zl, up.s - saw.s), belt = (r, bow) => {
    const ring = [], n = 8;
    for (let i = 0; i <= n; i++) { const w = lean - PI / 2 + (i * PI) / n; ring.push([up.s + r * cos(w), up.z + r * sin(w)]); }
    for (let i = 1; i < 8; i++) { const k = i / 8, q = r + bow * sin(k * PI); ring.push([mix(up.s, saw.s, k) - q * sin(lean), mix(up.z, zl, k) + q * cos(lean)]); }
    for (let i = 0; i <= n; i++) { const w = lean + PI / 2 + (i * PI) / n; ring.push([saw.s + r * cos(w), zl + r * sin(w)]); }
    for (let i = 1; i < 8; i++) { const k = i / 8, q = r + bow * 0.5 * sin(k * PI); ring.push([mix(saw.s, up.s, k) + q * sin(lean), mix(zl, up.z, k) - q * cos(lean)]); }
    return ring;
  };
  const straps = [["slack", 0.035], ["tight", -0.018]].map(([name, bow]) => { const t = inHall(); t.cut("leather", "l", [beltL - 0.05, beltL + 0.05], belt(small + 0.007, bow), { holes: [belt(small + 0.001, bow)] }); return put(t, name); });
  const tight = { s: 20.42, z: 1.62 }; // where the idler's frame hangs
  sh = inHall([tight.s, 0, tight.z]);
  timber(sh, "ash", [tight.s, beltL + 0.12, tight.z], [tight.s + 0.06, beltL + 0.12, 1.08], 0.035, 0.07);
  timber(sh, "ash", [tight.s, beltL - 0.12, tight.z], [tight.s + 0.06, beltL - 0.12, 1.08], 0.035, 0.07);
  sh.turned("iron", [tight.s + 0.06, beltL - 0.07, 1.12], [tight.s + 0.06, beltL + 0.07, 1.12], [[0, 0], [0, 0.06], [0.5, 0.064], [1, 0.06], [1, 0]], 20).rod("worn", [tight.s + 0.06, beltL - 0.15, 1.12], [tight.s + 0.06, beltL + 0.15, 1.12], 0.014).rod("worn", [tight.s, beltL - 0.16, tight.z], [tight.s, 2.1, tight.z], 0.017);
  const idler = put(sh, "idler");
  sh = inHall();
  sh.block("iron", [tight.s - 0.03, up.s - 0.1], [2.08, 2.12], [tight.z - 0.04, tight.z + 0.04], 0.006);
  const idlerArm = put(sh, "idlerArm");

  // --- The sawyer's levers. Forward is east. ---
  const top = stand.top;
  const lever = (name, s, l, long, axis, { grippy = 0.02, paint = "ash", wide = 0.022, back = false } = {}) => {
    const z = 0.3, t = inHall([s, l, z]), e = z + long;
    const o = axis === "l" ? (w) => [[s - w, z - 0.03], [s + w, z - 0.03], [s + w * 0.55, e - 0.16], [s - w * 0.55, e - 0.16]] : (w) => [[l - w, z - 0.03], [l + w, z - 0.03], [l + w * 0.55, e - 0.16], [l - w * 0.55, e - 0.16]];
    t.cut("steel", axis, axis === "l" ? [l - 0.007, l + 0.007] : [s - 0.007, s + 0.007], o(wide), { bevel: 0.002 });
    t.turned("brass", [s, l, e - 0.185], [s, l, e - 0.15], [[0, grippy * 0.8], [1, grippy]], 12, 1);
    grip(t, [s, l, e - 0.16], [s, l, e + 0.02], grippy, paint);
    if (back) t.pipe("steel", axis === "l" ? [[s + 0.03, l, e - 0.3], [s + 0.045, l, e - 0.14], [s + 0.038, l, e - 0.02]] : [[s, l + 0.03, e - 0.3], [s, l + 0.045, e - 0.14], [s, l + 0.038, e - 0.02]], 0.005, { bend: 0.05 });
    const mesh = put(t, name);
    grab(name, mesh, [s, l, e - 0.14], axis === "l" ? [0.1, 0.13, 0.36] : [0.13, 0.17, 0.4]);
    return mesh;
  };
  const hands = {
    load: lever("load", 18.3, 1.93, 0.82, "s"), dogs: lever("dogs", 18.56, 1.8, 0.82, "s", { back: true }), back: lever("back", 18.78, 1.8, 0.82, "s"),
    set: lever("set", 19.3, 1.8, 0.86, "s", { back: true }), carriage: lever("carriage", 19.56, 1.97, 1.0, "l", { grippy: 0.026, paint: "walnut", wide: 0.03, back: true }), upper: lever("upper", 19.93, 1.8, 0.82, "s", { back: true }),
  };
  // Slots and quadrants of the stand.
  sh = inHall();
  for (const { position: p } of [hands.load, hands.dogs, hands.back, hands.set, hands.upper]) { const s = p.x, l = -p.z, y = clamp(l, 1.81, 1.92); sh.block("iron", [s - 0.035, s + 0.035], [y - 0.15, y + 0.15], [top, top + 0.012], 0.004); sh.box("soot", [s - 0.012, s + 0.012], [y - 0.13, y + 0.13], [top + 0.0121, top + 0.013]); sh.block("iron", [s - 0.03, s + 0.03], [l - 0.04, l + 0.04], [0.2, 0.33], 0.006); }
  const notch = (q, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const w = -0.23 + (0.46 * i) / n; return [19.56 + q * sin(w), 0.3 + q * cos(w)]; });
  sh.cut("brass", "l", [1.985, 1.997], [...notch(0.52), ...notch(0.56).reverse()], { bevel: 0.002 });
  for (let i = 0; i <= 12; i++) { const w = -0.2 + (0.4 * i) / 12, q = i === 6 ? 0.045 : 0.026; sh.face("soot", [19.56 + 0.56 * sin(w - 0.006), 1.9975, 0.3 + 0.56 * cos(w - 0.006)], [19.56 + 0.56 * sin(w + 0.006), 1.9975, 0.3 + 0.56 * cos(w + 0.006)], [19.56 + (0.56 - q) * sin(w + 0.006), 1.9975, 0.3 + (0.56 - q) * cos(w + 0.006)], [19.56 + (0.56 - q) * sin(w - 0.006), 1.9975, 0.3 + (0.56 - q) * cos(w - 0.006)]); }
  for (const x of both) sh.block("iron", [19.56 + x * 0.115 - 0.012, 19.56 + x * 0.115 + 0.012], [1.98, 2.0], [top - 0.01, top + 0.05], 0.003);
  sh.box("soot", [19.43, 19.69], [1.955, 1.983], [top, top + 0.002]);
  // The rack for the cant hook.
  sh.block("board", [CANT[0] - 0.09, CANT[0] + 0.09], [CANT[1] - 0.08, stand.l[0] + 0.02], [0, 0.05], 0.008).pipe("iron", [[CANT[0] - 0.05, stand.l[0], 0.66], [CANT[0] - 0.05, CANT[1] - 0.045, 0.66], [CANT[0] + 0.05, CANT[1] - 0.045, 0.66]], 0.008, { bend: 0.03 });
  put(sh, "stand");
  // A dial with a hand, as its own small frame: x to the right, y up, z out of the face.
  const clock = (id, at, right, up3, size, steps, word) => {
    const face = drawing(256, 256, (c) => {
      c.translate(128, 128);
      c.fillStyle = "#e9dfc4"; c.beginPath(); c.arc(0, 0, 127, 0, TAU); c.fill();
      c.strokeStyle = c.fillStyle = "#231c16"; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 118, 0, TAU); c.stroke();
      c.textAlign = "center"; c.textBaseline = "middle";
      steps.forEach((v, i) => {
        const a = turnFor(steps, i) - PI / 2, whole = floor(v), text = whole === v ? `${v}` : whole ? `${whole}½` : "½";
        c.beginPath(); c.moveTo(cos(a) * 117, sin(a) * 117); c.lineTo(cos(a) * 102, sin(a) * 102); c.stroke();
        c.font = `bold ${steps.length > 10 ? 25 : 29}px Georgia, serif`; c.fillText(text, cos(a) * 83, sin(a) * 83);
      });
      c.font = "bold 17px Georgia, serif"; c.fillText(word, 0, 44);
    });
    const plate = label(face, at, right, up3, 2 * size, 2 * size), n = [right[1] * up3[2] - right[2] * up3[1], right[2] * up3[0] - right[0] * up3[2], right[0] * up3[1] - right[1] * up3[0]];
    const to3 = ([s, l, z]) => new T.Vector3(s, z, -l), rim = inHall(), back = (k) => at.map((x, i) => x + n[i] * k);
    rim.turned("brass", back(-0.035), back(0.012), [[0, 0], [0, size * 0.9], [0.4, size + 0.008], [0.9, size + 0.014], [1, size + 0.008], [1, size - 0.004], [0.75, size - 0.004]], 36);
    const case_ = put(rim, id + "Case"), frame = new T.Group();
    frame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(to3(right), to3(up3), to3(n)));
    frame.position.copy(to3(back(0.006)));
    group.add(frame);
    const h = inHall();
    h.cut("soot", "l", [-0.003, 0], [[-0.006, -size * 0.2], [0.006, -size * 0.2], [0.004, size * 0.62], [0, size * 0.72], [-0.004, size * 0.62]]).turned("brass", [0, 0.001, 0], [0, -0.012, 0], [[0, 0.013], [0.7, 0.011], [1, 0.006]], 12, 3);
    const hand = put(h, id + "Hand", frame);
    grab(id, case_, at, [2 * size + 0.05, 0.16, 2 * size + 0.06]);
    return { hand, plate, case_ };
  };
  const setDial = clock("thick", [19.04, 1.83, 0.95], [-1, 0, 0], [0, -0.55, 0.835], 0.125, thicknesses, "INCHES");
  sh = inHall();
  sh.pipe("iron", [[19.04, 1.8, top], [19.04, 1.8, 0.88], [19.04, 1.81, 0.94]], 0.016).turned("iron", [19.04, 1.8, top], [19.04, 1.8, top + 0.03], [[0, 0.05], [0.6, 0.045], [1, 0.02]], 16, 1);
  const dialFoot = put(sh, "dialFoot");
  // The cant hook: a stout pole, an iron point, and a hook that swings on a pin.
  sh = inHall();
  sh.turned("ash", [0, 0, 0.1], [0, 0, 1.42], [[0, 0.027], [0.3, 0.03], [0.75, 0.023], [1, 0.02]], 14, 1);
  sh.turned("iron", [0, 0, 0.16], [0, 0, -0.04], [[0, 0.0285], [0.55, 0.028], [0.75, 0.012], [1, 0.003]], 12, 1).turned("iron", [0, 0, 0.36], [0, 0, 0.42], [[0, 0.0315], [1, 0.0315]], 14, 1);
  sh.pipe("iron", [[0.036, 0, 0.39], [0.05, 0.16, 0.34], [0.04, 0.25, 0.16], [0.03, 0.17, 0.02], [0.02, 0.1, 0.03]], 0.011, { bend: 0.1 });
  const cant = put(sh, "cant");
  grab("turn", cant, [0, 0, 1.18], [0.11, 0.11, 0.44]);
  const canted = { s: CANT[0], l: CANT[1], z: 0.09, lean: 0 };

  // --- Hands on the wharf. ---
  const [hs, hl, hz] = slip.lever;
  sh = shop([hs, hl, hz + 0.16]);
  sh.cut("iron", "s", [hs - 0.01, hs + 0.01], [[hl - 0.03, hz + 0.1], [hl + 0.03, hz + 0.1], [hl + 0.017, hz + 0.98], [hl - 0.017, hz + 0.98]], { bevel: 0.003 });
  grip(sh, [hs, hl, hz + 0.95], [hs, hl, hz + 1.2], 0.023);
  sh.pipe("iron", [[hs, hl + 0.035, hz + 0.62], [hs, hl + 0.05, hz + 0.95], [hs, hl + 0.042, hz + 1.12]], 0.006, { bend: 0.05 });
  const haul = put(sh, "haul");
  grab("haul", haul, [hs, hl, hz + 0.88], [0.17, 0.2, 0.72]);
  // The trip line lifts the hooks of both chains behind the log at the foot.
  const trip = [17.52, 12.75];
  sh = shop([...trip, hz + 0.06]);
  sh.pipe("iron", [[...trip, hz + 0.06], [...trip, hz + 1.0]], 0.015);
  grip(sh, [...trip, hz + 0.98], [...trip, hz + 1.18], 0.021);
  sh.pipe("iron", [[trip[0], trip[1], hz + 0.62], [trip[0] - 0.07, trip[1], hz + 0.6], [trip[0] - 0.09, trip[1], hz + 0.68], [trip[0] - 0.05, trip[1], hz + 0.7]], 0.009, { bend: 0.03 });
  const tripper = put(sh, "tripper");
  grab("hook", tripper, [...trip, hz + 0.92], [0.2, 0.18, 0.56]);
  sh = shop();
  sh.block("board", [trip[0] - 0.13, trip[0] + 0.13], [trip[1] - 0.13, trip[1] + 0.13], [hz, hz + 0.06], 0.01).block("iron", [trip[0] - 0.05, trip[0] + 0.05], [trip[1] - 0.045, trip[1] + 0.045], [hz + 0.05, hz + 0.12], 0.008);
  for (const s of slip.chains) sh.pipe("iron", [[trip[0] - 0.02, trip[1], hz + 0.11], [16.95, 14.1, hz + 0.32], [s, 14.75, slipLine(14.75) - 0.14]], 0.006, { bend: 0.3, n: 5 });
  const tripFoot = put(sh, "tripFoot");
  // The pike pole: fir, five metres, with a point and a hook of iron.
  sh = shop([17.95, 14.0, hz]);
  const long = 4.6;
  sh.turned("ash", [17.95, 14, hz + 0.02], [17.95, 14, hz + long], [[0, 0.021], [0.5, 0.02], [1, 0.014]], 10, 1);
  sh.turned("iron", [17.95, 14, hz + long - 0.12], [17.95, 14, hz + long + 0.14], [[0, 0.019], [0.45, 0.018], [0.6, 0.008], [1, 0.001]], 10).pipe("iron", [[17.95, 14, hz + long], [17.99, 14.01, hz + long + 0.07], [18.05, 14.02, hz + long + 0.03]], 0.007, { bend: 0.04 });
  const pike = put(sh, "pike");
  grab("pick", pike, [17.95, 14, hz + 1.25], [0.24, 0.24, 1.3]);

  // --- Live rolls and their shafts. ---
  sh = inHall([0, 0, SHAFT]);
  sh.turned("worn", [0, r0 - 0.005, SHAFT], [0, r1 + 0.005, SHAFT], [[0, 0.02], [0, ROLL], [1, ROLL], [1, 0.02]], 20);
  for (const l of [r0 + 0.02, r1 - 0.02]) sh.turned("iron", [0, l - 0.022, SHAFT], [0, l + 0.022, SHAFT], [[0, ROLL], [0.1, ROLL + 0.0015], [0.9, ROLL + 0.0015], [1, ROLL]], 20);
  sh.rod("worn", [0, drives.rolls.l + 0.045, SHAFT], [0, r1 + 0.13, SHAFT], 0.02, 0.02, 10);
  cog(sh, "l", 0.056, 0.032, 12, [0, drives.rolls.l + 0.064, SHAFT], -0.3);
  for (const x of [r0 - 0.006, r1 + 0.006]) for (let i = 0; i < 4; i++) sh.rod("soot", [0.066 * cos(i * PI / 2), x - 0.0015, SHAFT + 0.066 * sin(i * PI / 2)], [0.066 * cos(i * PI / 2), x + 0.0015, SHAFT + 0.066 * sin(i * PI / 2)], 0.02, 0.02, 8);
  const live = rollAt.map((s, i) => { const m = i ? moving.roll.clone(false) : put(sh, "roll"); if (i) group.add(m); m.position.x = s; return m; });
  const lineShafts = shafts.map(([from, to], i) => {
    const t = inHall([0, drives.rolls.l, SHAFT]);
    t.rod("worn", [from, drives.rolls.l, SHAFT], [to, drives.rolls.l, SHAFT], 0.021, 0.021, 12);
    for (const s of rollAt) if (s > from && s < to) cog(t, "s", 0.056, 0.032, 12, [s - 0.062, drives.rolls.l, SHAFT], 0.3);
    if (i === 1) cog(t, "s", 0.056, 0.05, 13, [drives.rolls.s + 0.24, drives.rolls.l, SHAFT]);
    return put(t, "rollShaft" + i);
  });
  // The pulleys on which the belts from the line shaft come down.
  const driven = (name, extra) => { const d = drives[name], t = inHall([d.s, d.l, d.z]); pulley(t, "s", d.r, 0.16, { at: [d.s, d.l, d.z] }); extra(t, d); return put(t, name + "Pulley"); };
  const rollPulley = driven("rolls", (t, d) => { t.rod("worn", [d.s - 0.22, d.l, d.z], [d.s + 0.42, d.l, d.z], 0.024); cog(t, "s", 0.056, 0.05, 13, [d.s + 0.24, d.l, d.z]); });
  // The edger's stub also turns the shaft of the green rolls, with cogs on its west end.
  const edgePulley = driven("edger", (t, d) => { t.rod("worn", [d.s - 0.72, d.l, d.z], [ARBOR - 0.06, d.l, d.z], 0.028); cog(t, "s", 0.075, 0.045, 14, [ARBOR - 0.075, d.l, d.z], 0.3); });
  const planePulley = driven("planer", (t, d) => { t.rod("worn", [d.s - 0.12, d.l, d.z], [rolls.dry[0] + 0.02, d.l, d.z], 0.028); });

  // --- Edger: arbor, the fixed saw, the one that moves, and the feed rolls. ---
  const za = drives.edger.z, er = 0.265;
  sh = inHall([ARBOR, 0, za]);
  sh.rod("worn", [ARBOR, 0.8, za], [ARBOR, 2.62, za], 0.034);
  cog(sh, "l", 0.075, 0.045, 14, [ARBOR, drives.edger.l + 0.075, za], -0.3);
  const small2 = (t, l, s, z, r, n) => { t.cut("steel", "l", [l - 0.0025, l + 0.0025], toothed(r, n, r * 0.08).map(([x, y]) => [s + x, z + y]), { edge: "worn" }); t.turned("iron", [s, l - 0.035, z], [s, l + 0.035, z], [[0, 0.036], [0, 0.07], [1, 0.07], [1, 0.036]], 20); };
  small2(sh, edger.guide, ARBOR, za, er, 26);
  const edgeArbor = put(sh, "edgeArbor");
  sh = inHall([ARBOR, 0, za]);
  small2(sh, 0, ARBOR, za, er, 26);
  for (const x of both) sh.turned("iron", [ARBOR, x * 0.02, za], [ARBOR, x * 0.055, za], [[0, 0.06], [0.3, 0.085], [1, 0.085], [1, 0.036]], 20);
  const edgeSaw = put(sh, "edgeSaw");
  sh = inHall([edger.s - 0.3, 0, 0]);
  sh.turned("iron", [edger.s - 0.3, r0, 0], [edger.s - 0.3, 2.42, 0], [[0, 0.02], [0, 0.07], [1, 0.07], [1, 0.02]], 18).rod("worn", [edger.s - 0.3, r0 - 0.1, 0], [edger.s - 0.3, 2.53, 0], 0.02);
  for (let i = 0; i < 9; i++) { const w = (i * TAU) / 9; timber(sh, "worn", [edger.s - 0.3 + 0.07 * cos(w), r0 + 0.02, 0.07 * sin(w)], [edger.s - 0.3 + 0.07 * cos(w), 2.4, 0.07 * sin(w)], 0.012, 0.012, [cos(w), 0, sin(w)]); }
  const feeders = [put(sh, "feed0"), moving.feed0.clone(false)];
  group.add(feeders[1]);
  feeders[1].position.x += ARBOR + 0.42 - (edger.s - 0.3);
  // The feed lever on the cheek of the edger: down lets the rolls fall.
  const fe = [edger.s - 0.62, 2.6, 1.0];
  sh = inHall(fe);
  sh.cut("steel", "l", [2.594, 2.606], [[fe[0] - 0.03, fe[2] - 0.03], [fe[0] + 0.03, fe[2] - 0.03], [fe[0] + 0.016, fe[2] + 0.36], [fe[0] - 0.016, fe[2] + 0.36]], { bevel: 0.002 }).turned("brass", [fe[0], 2.585, fe[2]], [fe[0], 2.62, fe[2]], [[0, 0.03], [1, 0.024]], 14, 1);
  grip(sh, [fe[0], 2.6, fe[2] + 0.34], [fe[0], 2.6, fe[2] + 0.52], 0.02);
  const feedLever = put(sh, "feedLever");
  grab("edge", feedLever, [fe[0], 2.6, fe[2] + 0.32], [0.15, 0.15, 0.46]);
  sh = inHall();
  sh.block("green", [fe[0] - 0.05, fe[0] + 0.24], [2.52, 2.58], [fe[2] - 0.06, fe[2] + 0.06], 0.01);
  const feedFoot = put(sh, "feedFoot");
  // The gauge: a brass rule on the beam, and a pointer that shifts the saw as it slides.
  const gz = 1.2, gs = edger.s - 0.36;
  const rule = label(drawing(1024, 96, (c) => {
    c.fillStyle = "#b98f3f"; c.fillRect(0, 0, 1024, 96);
    c.fillStyle = c.strokeStyle = "#1d1610"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 3;
    const x = (v) => 1024 - ((v * inch + 0.04) / (24 * inch + 0.08)) * 1024; // read from the west, where south is on the right
    for (let v = 0; v <= 24; v++) { const wide = widths.includes(v); c.beginPath(); c.moveTo(x(v), 0); c.lineTo(x(v), wide ? 34 : 18); c.stroke(); if (wide && v !== 3) { c.font = "bold 40px Georgia, serif"; c.fillText(v, x(v), 64); } }
  }), [gs - 0.0855, edger.guide + 12 * inch, gz + 0.035], [0, -1, 0], [0.5, 0, 0.866], 24 * inch + 0.08, 0.062);
  sh = inHall();
  sh.cut("green", "l", [edger.guide - 0.05, edger.guide + 24 * inch + 0.05], [[gs - 0.12, gz - 0.01], [gs - 0.02, gz - 0.01], [gs - 0.02, gz + 0.07], [gs - 0.065, gz + 0.07], [gs - 0.105, gz + 0.0]], { bevel: 0.002 });
  sh.rod("steel", [gs + 0.03, edger.guide - 0.06, gz + 0.05], [gs + 0.03, 2.44, gz + 0.05], 0.013);
  const ruleBed = put(sh, "ruleBed");
  sh = inHall([gs, 0, gz]);
  sh.block("brass", [gs - 0.07, gs + 0.06], [-0.035, 0.035], [gz + 0.075, gz + 0.1], 0.006).block("brass", [gs + 0.0, gs + 0.06], [-0.035, 0.035], [gz + 0.02, gz + 0.09], 0.006);
  sh.cut("brass", "z", [gz + 0.076, gz + 0.082], [[gs - 0.07, -0.012], [gs - 0.07, 0.012], [gs - 0.115, 0]]).turned("brass", [gs + 0.02, 0, gz + 0.095], [gs + 0.02, 0, gz + 0.13], [[0, 0.012], [1, 0.01]], 10);
  sh.ball("walnut", [gs + 0.02, 0, gz + 0.155], 0.03, 9);
  const pointer = put(sh, "pointer");
  grab("width", pointer, [gs, 0, gz + 0.12], [0.24, 0.2, 0.2]);

  // --- Swing saw: a frame of ash, its saw below, a guard and a handle. ---
  const w = drives.swing, foot3 = w.z - swingArm, armS = [w.s + 0.12, w.s + 0.44];
  sh = inHall([w.s, w.l, w.z]);
  for (const s of armS) timber(sh, "ash", [s, w.l, w.z + 0.1], [s, w.l, foot3 - 0.07], 0.07, 0.1, [1, 0, 0]);
  for (const z of [w.z - 0.55, w.z - 1.5, foot3 + 0.3]) sh.block("ash", [armS[0], armS[1]], [w.l - 0.035, w.l + 0.035], [z - 0.045, z + 0.045], 0.006);
  timber(sh, "ash", [armS[0] + 0.03, w.l + 0.02, w.z - 1.45], [armS[1] - 0.03, w.l + 0.02, w.z - 0.6], 0.03, 0.06, [0, 1, 0]);
  for (const s of armS) sh.turned("iron", [s - 0.055, w.l, w.z], [s + 0.055, w.l, w.z], [[0, 0.028], [0, 0.07], [1, 0.07], [1, 0.028]], 16).turned("iron", [s - 0.055, w.l, foot3], [s + 0.055, w.l, foot3], [[0, 0.025], [0, 0.06], [1, 0.06], [1, 0.025]], 16);
  // Guard over the upper half of the saw.
  const ga = [];
  for (let i = 0; i <= 16; i++) { const v = 0.12 + ((PI - 0.24) * i) / 16; ga.push([w.l + 0.425 * cos(v), foot3 + 0.02 + 0.425 * sin(v)]); }
  sh.cut("iron", "s", [w.s - 0.05, w.s - 0.044], ga).cut("iron", "s", [w.s - 0.05, w.s + 0.05], [...ga, ...ga.map(([l, z]) => [w.l + (l - w.l) * 0.985, foot3 + 0.02 + (z - foot3 - 0.02) * 0.985]).reverse()]);
  sh.pipe("iron", [[w.s, w.l, foot3 + 0.44], [w.s + 0.06, w.l, foot3 + 0.52], [w.s + 0.12, w.l, foot3 + 0.52]], 0.012);
  // The handle toward the trimmer.
  sh.pipe("iron", [[armS[0], w.l + 0.05, foot3 + 0.34], [w.s - 0.02, w.l + 0.3, foot3 + 0.4], [w.s - 0.1, w.l + 0.56, foot3 + 0.36]], 0.014, { bend: 0.12 });
  grip(sh, [w.s - 0.09, w.l + 0.53, foot3 + 0.365], [w.s - 0.14, w.l + 0.7, foot3 + 0.33], 0.02);
  const hanging = put(sh, "swing");
  grab("pull", hanging, [w.s - 0.08, w.l + 0.52, foot3 + 0.35], [0.24, 0.5, 0.24]);
  // Inside the frame turn the saw, its pulley and the belt from above.
  sh = inHall([w.s, w.l, foot3]);
  sh.cut("steel", "s", [w.s - 0.003, w.s + 0.003], toothed(swing.r, 48, swing.r * 0.05).map(([x, y]) => [w.l + x, foot3 + y]), { edge: "worn" });
  sh.turned("iron", [w.s - 0.03, w.l, foot3], [w.s + 0.03, w.l, foot3], [[0, 0.03], [0.1, 0.06], [0.9, 0.06], [1, 0.03]], 20).rod("worn", [w.s - 0.05, w.l, foot3], [armS[1] + 0.07, w.l, foot3], 0.024);
  pulley(sh, "s", 0.08, 0.11, { at: [w.s + 0.28, w.l, foot3], arms: 0, hub: 0.066 });
  const crosscut = put(sh, "crosscut", hanging);
  crosscut.position.set(0, foot3 - w.z, 0);
  const swingPulley = driven("swing", (t, d) => { t.rod("worn", [d.s - 0.4, d.l, d.z], [d.s + 0.7, d.l, d.z], 0.027); pulley(t, "s", 0.17, 0.11, { at: [d.s + 0.28, d.l, d.z] }); });
  sh = inHall([w.s, w.l, w.z]);
  for (const x of both) timber(sh, "leather", [w.s + 0.28, w.l + x * 0.173, w.z], [w.s + 0.28, w.l + x * 0.083, foot3], 0.09, 0.006, [1, 0, 0]);
  const hangBelt = put(sh, "swingBelt", hanging);
  hangBelt.position.set(0, 0, 0);
  // Counterweight on its rope, behind.
  sh = inHall([w.s + 0.3, -0.62, 0]);
  sh.turned("iron", [w.s + 0.3, -0.62, -0.36], [w.s + 0.3, -0.62, -0.06], [[0, 0], [0, 0.07], [0.1, 0.085], [0.9, 0.085], [1, 0.07], [1, 0]], 18).pipe("rope", [[w.s + 0.3, -0.62, -0.06], [w.s + 0.3, -0.62, 0.01]], 0.01, { n: 6 });
  const weight = put(sh, "weight");
  sh = inHall([w.s + 0.3, 0, 0]);
  sh.rod("rope", [w.s + 0.3, 0, 0], [w.s + 0.3, 1, 0], 0.009, 0.009, 6, 0);
  const weightLine = put(sh, "weightLine"), weightDrop = weightLine.clone(false);
  group.add(weightDrop);
  // The length stop on its rail, and the lever that runs the rolls.
  sh = inHall();
  sh.block("iron", [-0.07, 0.03], [r1 + 0.125, r1 + 0.2], [rolls.z - 0.085, rolls.z - 0.005], 0.008).block("iron", [0.0, 0.03], [r1 - 0.42, r1 + 0.19], [rolls.z + 0.012, rolls.z + 0.1], 0.008).studs("brass", [[-0.03, r1 + 0.2, rolls.z - 0.045]], [0, 1, 0], 0.016, 0.8);
  timber(sh, "iron", [0.05, r1 + 0.1, rolls.z + 0.05], [-0.2, r1 + 0.1, rolls.z + 0.05], 0.02, 0.05);
  const halt = put(sh, "halt");
  const lengthDial = clock("length", [42.62, 2.42, 1.22], [-1, 0, 0], [0, -0.4, 0.9165], 0.15, lengths, "FEET");
  sh = inHall();
  sh.block("board", [42.56, 42.68], [2.32, 2.44], [0, 1.12], 0.01).block("iron", [42.58, 42.66], [2.34, 2.42], [1.1, 1.17], 0.008);
  sh.pipe("rope", [[42.68, 2.38, 0.95], [44, 2.32, 0.8], [rolls.edged[1], 2.26, 0.68]], 0.006, { n: 5 });
  sh.block("board", [RUN[0] - 0.06, RUN[0] + 0.06], [RUN[1] - 0.06, RUN[1] + 0.06], [0, 0.84], 0.01).block("iron", [RUN[0] - 0.05, RUN[0] + 0.05], [RUN[1] - 0.05, RUN[1] + 0.05], [0.83, 0.89], 0.008);
  const trimPosts = put(sh, "trimPosts");
  sh = inHall([...RUN, 0.86]);
  sh.cut("steel", "l", [RUN[1] - 0.006, RUN[1] + 0.006], [[RUN[0] - 0.025, 0.84], [RUN[0] + 0.025, 0.84], [RUN[0] + 0.013, 1.2], [RUN[0] - 0.013, 1.2]], { bevel: 0.002 });
  grip(sh, [...RUN, 1.18], [...RUN, 1.37], 0.021);
  const runLever = put(sh, "runLever");
  grab("run", runLever, [...RUN, 1.18], [0.16, 0.16, 0.44]);

  // --- Planer: the head with its two knives, and the rolls that press the board. ---
  const zh = rolls.z + 0.17, sh0 = planer.s + PLANE, spinHead = inHall([sh0, 0, zh]);
  spinHead.cut("steel", "l", [r0 - 0.02, 2.39], rect(sh0 - 0.055, sh0 + 0.055, zh - 0.055, zh + 0.055), { bevel: 0.008 }).rod("worn", [sh0, r0 - 0.16, zh], [sh0, 2.56, zh], 0.028);
  const cutter = put(spinHead, "cutter");
  sh = inHall([planer.s - 0.42, 0, 0]);
  sh.turned("iron", [planer.s - 0.42, r0, 0], [planer.s - 0.42, 2.39, 0], [[0, 0.02], [0, 0.065], [1, 0.065], [1, 0.02]], 18);
  const pressers = [put(sh, "press0"), moving.press0.clone(false)];
  group.add(pressers[1]);
  pressers[1].position.x += 0.84;

  // --- What the saws throw. ---
  const dust = sawdust(kit);
  group.add(dust.mesh);
  sh = inHall();
  // A heap one metre across, soft at the edges.
  const heapRows = Array.from({ length: 8 }, (_, i) => Array.from({ length: 21 }, (_, j) => { const a = (j * TAU) / 20, r = max(0.01, 1 - i / 7), k = 1 + 0.05 * sin(a * 2 + 1) + 0.03 * sin(a * 5 + i); return [0.5 * r * k * cos(a), 0.5 * r * k * sin(a), 0.5 * (1 - r ** 1.4) * (1 + 0.04 * sin(a * 3) * r)]; }));
  sh.shade = 1.75;
  sh.surface("rope", heapRows);
  sh.shade = 1;
  const heaps = [["heap0", saw.s - 0.62, L, 0.5], ["heap1", ARBOR - 0.1, 1.6, 0.8], ["heap2", swing.s, 1.45, 0.8], ["heap3", planer.s + 0.4, 2.62, 0.5]].map(([name, s, l, tall], i) => {
    const mesh = i ? moving.heap0.clone(false) : put(sh, "heap0");
    if (i) group.add(mesh);
    mesh.position.set(s, 0, -l);
    return { mesh, tall, size: i === 0 ? 0.35 : 0.12, most: i === 0 ? 0.95 : 0.7 };
  });

  // --- Far and near. ---
  const always = new Set([moving.slip, moving.frames, boom, bed, knees, lower.spin, upper.spin, car, horns, hanging, moving.stand, drum, dust.mesh]);
  const fine = [...group.children.filter((m) => !always.has(m)), ...wheels, ...dogs, setShaft, ratchet, carTrim];
  const lazy = [[slipTrim, "slipTrim"], [sawTrim, "sawTrim"], [standTrim, "standTrim"], [rollTrim, "rollTrim"], [millTrim, "millTrim"]];
  let near = null;
  const detail = (on) => {
    if (near !== on) for (const mesh of fine) mesh.visible = on;
    near = on;
    if (!on || !lazy.length) return false;
    const [make, name] = lazy.shift(), mesh = put(make(), name);
    mesh.updateMatrixWorld(true);
    fine.push(mesh);
    return true;
  };

  // --- Motion. ---
  let phase = 0, wanted = 0, hookedId = null, wasRolls = 0;
  const now = { thick: 0, length: 0, press: 0, lastKnee: null, ratch: 0, cant: 0, pike: 0, plane: 0, high: 0, halt: 0, tight: 0 };
  const flick = { set: 0, load: 0, hook: 0, pick: 0, edge: 0, run: 0 };
  function show(mill, time, dt) {
    const { ctl, carriage: c, saws, line } = mill, ease = 1 - Math.exp(-dt * 13), soft = 1 - Math.exp(-dt * 5);
    boom.position.y = SEA + 0.03 + 0.025 * sin(time * 0.7);
    // Chains. When a log is hooked, the hooks come up behind it.
    const run = mill.slip.chain, on = mill.slip.hooked;
    if (on) {
      if (hookedId !== on.id) {
        hookedId = on.id;
        // How far the nearest hook is from the back of the log.
        const r = reach(on), back = r * 0.95, at = alongLoop(on.at[1] + back * 0.96);
        const off = (((at - run - phase) % spacing) + spacing) % spacing;
        wanted = phase + (off > spacing / 2 ? off - spacing : off);
        flick.hook = 1;
      }
    } else hookedId = null;
    phase += (wanted - phase) * soft;
    const go = run + phase, step = ((go % (2 * LINK)) + 2 * LINK) % (2 * LINK);
    for (const { mesh, d } of runs) mesh.position.set(0, d[1] * step, -d[0] * step);
    for (let i = 0; i < HOOKS; i++) {
      const p = onLoop(go + i * spacing), h = hooks[i];
      h.position.set(0, p.z, -p.l);
      h.rotation.x = p.lean - PI; // drawn on its way toward -l
    }
    headShaft.rotation.x = -go / HEAD.r;
    pinion.rotation.x = (go / HEAD.r) * 3.6;
    // Log stop: it leans on the first log.
    const first = waiting(mill.timbers);
    const r = first ? reach(first) : 0.3, dl = slip.deck[0] + r - stop.l, dz = slipLine(slip.deck[0] + r) + r - stop.z, far = hypot(dl, dz);
    const lay = clamp(atan2(dz, dl) + Math.asin(min(0.98, (r + 0.035) / far)) - PI / 2, -0.8, 0.1);
    horns.rotation.x = mix(lay, 1.6, smooth(mill.loader ?? 0));

    // Carriage.
    const s = c.s;
    car.position.x = places.carriage.x = s;
    for (const wheel of wheels) wheel.rotation.z = -s / WHEEL;
    knees.position.z = -c.knee;
    setShaft.rotation.x = -c.knee / 0.062;
    const moved = now.lastKnee === null ? 0 : c.knee - now.lastKnee;
    now.lastKnee = c.knee;
    now.ratch += (clamp(abs(moved) / max(dt, 0.004) * 3, 0, 1) * sin(time * 14) - now.ratch) * ease;
    ratchet.rotation.x = 0.35 + 0.3 * now.ratch;
    const log = c.log, bite = c.dogs;
    for (let i = 0; i < 3; i++) {
      const x = carriage.blocks[i], there = log && abs(x + 0.13 - ((log.at?.[0] ?? s) - s)) < log.long / 2 - 0.03;
      const ahead = 0.036, h = there ? topAt(log, c.knee + ahead) : 1.45, d = dogs[i];
      const goal = there ? mix(min(h + 0.24, post - 0.12), h + 0.02, bite) : post - 0.32;
      d.position.set(x + 0.13, d.position.y + (goal - d.position.y) * (there ? 0.6 * ease + 0.4 : soft), -(c.knee + ahead - 0.118));
    }
    const west = track0 + 0.42, east = track1 - 0.42;
    ropes[0].position.x = west; ropes[0].scale.x = max(0.01, s - half + 0.1 - west);
    ropes[1].position.x = s + half - 0.1; ropes[1].scale.x = max(0.01, east - s - half + 0.1);
    drum.rotation.z = s / DRUM;
    for (const h of sheaves) h.rotation.z = -s / 0.088;

    // Saws.
    const torn = mill.wrecked?.where === "saw";
    if (torn) ruins ??= ruin();
    if (ruins) for (const m of ruins) m.visible = torn;
    // It slows evenly, and stops with the damage where one can see it.
    turnBlade(lower, torn ? sense.saw * -REST + sense.saw * saws.omega ** 2 / 28 : saws.theta, saws.turns, torn ? clamp(saws.turns / 4, 0, 1) : saws.wobble, time);
    if (torn) lower.still.visible = false, (ruins[0].visible = saws.turns <= 2.2);
    turnBlade(upper, saws.upper.theta, saws.upper.turns, saws.wobble * 0.4, time + 2);
    mandrel.rotation.z = -sense.saw * saws.theta;
    arbor.rotation.z = -sense.saw * saws.upper.theta;
    now.tight += ((ctl.upper ? 1 : 0) - now.tight) * soft;
    straps[0].visible = near !== false && now.tight < 0.5;
    straps[1].visible = near !== false && now.tight >= 0.5;
    idler.rotation.z = 0.2 * (now.tight - 1);

    // Levers. They go over quickly and come back slowly.
    for (const key in flick) flick[key] = max(0, flick[key] - dt * 2.2);
    if (moved > 1e-5 && !ctl.back) flick.set = 1;
    if ((mill.loader ?? 0) > 0.02) flick.load = 1;
    const to = (mesh, axis, value) => { mesh.rotation[axis] += (value - mesh.rotation[axis]) * ease; };
    to(hands.carriage, "z", -0.2 * ctl.carriage);
    to(hands.set, "x", 0.12 - 0.34 * flick.set);
    to(hands.load, "x", 0.12 - 0.34 * flick.load);
    to(hands.back, "x", ctl.back ? 0.32 : -0.12);
    to(hands.dogs, "x", ctl.dogs ? -0.24 : 0.2);
    to(hands.upper, "x", ctl.upper ? -0.31 : -0.13);
    now.thick += (turnFor(thicknesses, max(0, thicknesses.indexOf(ctl.thick))) - now.thick) * soft;
    setDial.hand.rotation.z = -now.thick;
    now.length += (turnFor(lengths, max(0, lengths.indexOf(ctl.length))) - now.length) * soft;
    lengthDial.hand.rotation.z = -now.length;
    to(haul, "x", ctl.haul ? -0.33 : 0.33);
    to(tripper, "z", 0.12 + 0.5 * flick.hook);
    now.pike += ((picking(mill.timbers) ? 1 : 0) - now.pike) * soft;
    pike.rotation.x = 0.0 + 0.62 * smooth(now.pike) - 0.06;
    pike.rotation.z = 0.05 + 0.16 * smooth(now.pike) + 0.05 * now.pike * sin(time * 1.4);
    // The cant hook goes to the log while it is turned.
    const thrown = c.balk && log && abs(log.to - log.from) < 0.76; // by the saw, and not by a hand
    now.cant += ((c.turning > 0.001 && !thrown ? 1 : 0) - now.cant) * soft;
    const k = smooth(now.cant);
    if (log && k > 0.001) {
      const x = clamp(17.8, (log.at?.[0] ?? s) - log.long * 0.4, (log.at?.[0] ?? s) + log.long * 0.4), r2 = reach(log);
      canted.s = x; canted.l = log.at[1] + r2 * 0.55; canted.z = log.at[2] + r2 * 0.92; canted.lean = -0.25 - 1.0 * sin(PI * clamp(c.turning, 0, 1));
    }
    cant.position.set(mix(CANT[0], canted.s, k), mix(0.09, canted.z, k) + 0.4 * sin(PI * k), -mix(CANT[1], canted.l, k));
    cant.rotation.set(canted.lean * k, 0, 0);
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
    edgeSaw.position.z = edge - 0.003;
    pointer.position.z = edge;
    now.press += ((busy ? 1 : 0) - now.press) * ease;
    const thick = busy ? tall(busy) : now.high ?? 0.05;
    if (busy) now.high = thick;
    for (const f of feeders) { f.position.y = rolls.z + 0.085 + mix(0.13, thick, now.press); f.rotation.z = lt * 0.7; }
    to(feedLever, "z", busy ? 0.75 : 0.08);
    // Swing saw, counterweight, stop.
    const out = mill.swing.out, a = mix(swingBack, swingOut, smooth(out));
    hanging.rotation.x = -a;
    crosscut.rotation.x = turn * 2.1;
    const ropeL = w.l + (w.z - 2.62) * sin(a), ropeZ = w.z - (w.z - 2.62) * cos(a), stretch = hypot(ropeL + 0.55, ropeZ - 2.62);
    weightLine.position.set(w.s + 0.3, 2.62, 0.55);
    weightLine.scale.z = stretch;
    weightLine.rotation.x = Math.asin(clamp((ropeZ - 2.62) / stretch, -1, 1));
      weight.position.y = 1.9 - 0.9 * (1.9 - stretch);
    weightDrop.position.set(w.s + 0.3, weight.position.y, 0.69);
    weightDrop.scale.z = max(0.05, 2.55 - weight.position.y);
    weightDrop.rotation.x = PI / 2;
    now.halt += (swing.s + (ctl.length ?? 16) * foot - now.halt) * (now.halt ? soft : 1);
    halt.position.x = now.halt;
    to(runLever, "z", flick.run > 0 || running(mill.timbers) ? -0.4 : 0.15);
    // Planer.
    const planed = mill.planers.busy, high = planed ? tall(planed) : 0.05;
    cutter.rotation.z = lt * 2.2;
    now.plane = (now.plane ?? 0.05) + (high - (now.plane ?? 0.05)) * ease;
    cutter.position.y = rolls.z + now.plane + 0.085;
    for (const f of pressers) { f.position.y = rolls.z + now.plane + 0.066; f.rotation.z = lt * 0.7; }

    // Dust. The teeth throw it down through the slot, and some goes over the top.
    if (near !== false) {
      const cut = saws.cutting;
      if (cut > 0.02) {
        const depth = saws.depth || 0.4;
        dust.throw(480 * cut * dt, saw.s - 0.62, L, B - 0.03, [0.25, 0, -2.6], 0.55);
        dust.throw(190 * cut * dt, saw.s - 0.35, L + 0.01, B + min(depth, 0.9) + 0.02, [-1.6, 0.25, 0.9], 0.6);
        grow(heaps[0], cut * dt * 0.012);
      }
      if (busy && line.turns > 0.2) { dust.throw(130 * dt, ARBOR + 0.2, edger.guide, 0.66, [0.9, 0, -1.2], 0.5); dust.throw(130 * dt, ARBOR + 0.2, edger.guide + width, 0.66, [0.9, 0, -1.2], 0.5); grow(heaps[1], dt * 0.012); }
      if (mill.swing.out > 0.05 && mill.swing.out < 0.98 && line.turns > 0.2) { dust.throw(190 * dt, swing.s, w.l + swingArm * sin(a) + 0.15, 0.72, [0, 0.9, -1.0], 0.5); grow(heaps[2], dt * 0.02); }
      if (planed && line.turns > 0.2) { dust.throw(80 * dt, planer.s + 0.22, 1.7, rolls.z + 0.12, [1.5, 0.6, 0.5], 0.9, 0.35); grow(heaps[3], dt * 0.012); }
      dust.show(dt);
    }
  }
  for (const h of heaps) h.mesh.scale.set(h.size, h.size * h.tall, h.size);
  const grow = (h, by) => { h.size = min(h.most, h.size + by * (1 - h.size / (h.most * 1.05))); h.mesh.scale.set(h.size, h.size * h.tall, h.size); };
  const alongLoop = (l) => { // the run of the chain at which it passes l on its way up
    let i = 1;
    while (i < 3 && l < loop.points[i][0]) i++;
    return mix(loop.at[i - 1], loop.at[i], (l - loop.points[i - 1][0]) / (loop.points[i][0] - loop.points[i - 1][0]));
  };
  const turnBlade = (b, theta, turns, wobble, time) => {
    const fast = turns > 2.2;
    b.still.visible = !fast;
    b.fast.visible = b.veil.visible = fast;
    if (fast) b.slow = (b.slow + 0.013) % TAU;
    b.spin.rotation.set(0.0, 0, -sense.saw * (fast ? b.slow * 5 : theta));
    // A hot plate loses its tension and wanders.
    b.spin.rotation.order = "YXZ";
    b.spin.rotation.y = wobble * 0.016 * sin(time * 21);
    b.spin.rotation.x = wobble * 0.016 * sin(time * 17 + 1);
  };
  return { show, detail, grabs, places, moving, hot };
}
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// A step of a dial as an angle, clockwise from the top. The scale is open below.
const turnFor = (steps, i) => (-0.4 + (0.8 * i) / (steps.length - 1)) * TAU;

// How far the wood reaches from its axis, how high it lies, and how high its top is
// above the floor on the line l.
const reach = (t) => { let r = 0; for (const [x, y] of t.poly) r = max(r, hypot(x, y)); return r; };
const tall = (t) => { let a = 1e9, b = -1e9; const c = cos(t.turn), s = sin(t.turn); for (const [x, y] of t.poly) { const z = x * s + y * c; a = min(a, z); b = max(b, z); } return b - a; };
export function topAt(t, l) {
  const c = cos(t.turn), s = sin(t.turn), p = t.poly, x = l - t.at[1];
  let top = -1e9, edge = 0, best = 1e9;
  for (let i = 0; i < p.length; i++) {
    const [a, b] = p[i], [d, e] = p[(i + 1) % p.length], x0 = a * c - b * s, z0 = a * s + b * c, x1 = d * c - e * s, z1 = d * s + e * c;
    if (abs(x0 - x) < best) { best = abs(x0 - x); edge = z0; }
    if ((x0 - x) * (x1 - x) <= 0 && abs(x1 - x0) > 1e-9) top = max(top, z0 + ((z1 - z0) * (x - x0)) / (x1 - x0));
  }
  return t.at[2] + (top > -1e8 ? top : edge);
}
const waiting = (timbers) => { let best = null; for (const t of timbers) if (t.where === "deck" && (!best || t.at[1] < best.at[1])) best = t; return best; };
const picking = (timbers) => { for (const t of timbers) if (t.where === "pond" && t.at[1] < slip.pond.l[0] - 0.02 && t.at[1] > slip.path[0][0] + 0.12) return true; return false; };
const running = (timbers) => { for (const t of timbers) if (t.where === "trim") return true; return false; };

// Sawdust and shavings: points that fly, fall and are gone.
function sawdust(kit) {
  const N = 900, pos = new Float32Array(N * 3), size = new Float32Array(N), speed = new Float32Array(N * 3), left = new Float32Array(N);
  const geometry = new T.BufferGeometry(), at = new T.BufferAttribute(pos, 3), big = new T.BufferAttribute(size, 1);
  at.setUsage(T.DynamicDrawUsage); big.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", at);
  geometry.setAttribute("size", big);
  const mesh = new T.Points(geometry, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...kit.uniforms },
    vertexShader: "attribute float size;varying float far;void main(){vec4 p=modelViewMatrix*vec4(position,1.);far=-p.z;gl_Position=projectionMatrix*p;gl_PointSize=size*projectionMatrix[1][1]*600./max(.3,far);}",
    fragmentShader: "varying float far;void main(){vec2 p=gl_PointCoord-.5;float d=dot(p,p);if(d>.25)discard;gl_FragColor=vec4(.70,.51,.31,.75*smoothstep(.25,.05,d));}",
  }));
  mesh.frustumCulled = false;
  mesh.name = "dust";
  let next = 0, owed = 0, live = 0;
  return {
    mesh,
    throw(count, s, l, z, [vs, vl, vz], spread, large = 0) {
      owed += count;
      while (owed >= 1) {
        owed--;
        const i = next, j = i * 3, r = Math.random;
        next = (next + 1) % N;
        pos[j] = s + (r() - 0.5) * 0.05; pos[j + 1] = z; pos[j + 2] = -(l + (r() - 0.5) * 0.03);
        speed[j] = vs + (r() - 0.5) * spread * 2; speed[j + 1] = vz + (r() - 0.5) * spread * 2; speed[j + 2] = -(vl + (r() - 0.5) * spread * 1.4);
        size[i] = 0.003 + 0.006 * r() * r() + 0.02 * large * r();
        left[i] = 0.7 + 0.8 * r();
        live = 1;
      }
    },
    show(dt) {
      if (!live) return (mesh.visible = false);
      live = 0;
      mesh.visible = true;
      const drag = Math.exp(-dt * 2.4);
      for (let i = 0; i < N; i++) {
        if (left[i] <= 0) continue;
        const j = i * 3;
        live++;
        left[i] -= dt;
        speed[j] *= drag; speed[j + 2] *= drag;
        speed[j + 1] = speed[j + 1] * drag - 6.5 * dt;
        pos[j] += speed[j] * dt; pos[j + 1] += speed[j + 1] * dt; pos[j + 2] += speed[j + 2] * dt;
        if (pos[j + 1] < 0.01) { pos[j + 1] = 0.01; speed[j] = speed[j + 2] = 0; }
        if (left[i] <= 0) size[i] = 0;
      }
      at.needsUpdate = big.needsUpdate = true;
    },
  };
}
