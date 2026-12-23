import { bar, disc } from "../machinery/workshop.js";
import { carriage, saw } from "./millPlan.js";
import { PI, TAU, abs, bearing, both, clamp, cos, floor, hypot, IN, inHall, max, min, mix, order, planks, round, sin, timber } from "./millTools.js";
// The head of the mill close up: the track and the carriage on it, the husk with the two
// head saws, and the stand of the sawyer. Common practice of the 1870s, as far as we can
// tell: a frame of heavy timber, bolted and strapped, and castings for all that turns.
const B = carriage.bed, L = saw.l, R = saw.lower.r, BLADE = L; // in the middle of the kerf that sawing.js takes
const half = carriage.long / 2, [track0, track1] = carriage.track, [flat, vee] = carriage.rails;
const RAIL = 0.2, WHEEL = 0.13, ROPE = -0.4, drumAt = 18.9; // ROPE is the middle of the drum
export const EYE = half - 0.39; // where the rope takes hold, from the middle of the carriage
export const HAUL = -0.8; // the line of the rope to the carriage, which passes beside the drum
const HUSK = 0.42; // top of the frames
export const post = 1.95; // height of the rods on which the dogs slide
export const LEAD = 0.06; // the way of a knee for one turn of its screw
export const setAt = [0, -1.62, 0.645]; // the set shaft
const SCREW = 0.63;
const ends = [20.02, 21.48], frames = [1.17, 2.78]; // of the husk
const wild = (x) => abs(sin(x * 91.7 + 3.1) * 43.7) % 1;

// ---------------------------------------------------------------------------
// Fastenings. A bolt has a square washer, a nut and what sticks out of it.
const out3 = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
export function bolts(sh, points, d, r = 0.012, plain = false) {
  const was = sh.shade;
  for (const p of points) {
    const a = plain ? p : out3(p, d, r * 0.5);
    sh.shade = was * 0.55;
    if (!plain) sh.turned("rust", p, a, [[0, r * 2.6], [1, r * 2.45]], 4, 3);
    sh.turned("rust", out3(a, d, r * 1.4), out3(a, d, r * 2.1), [[0, r * 0.95], [1, r * 0.75]], 5, 3);
    sh.shade = was;
    sh.turned("cast", a, out3(a, d, r * 1.5), [[0, r * 1.7], [1, r * 1.55]], 6, 3);
  }
  return sh;
}
// Pins of oak through a tenon, sawn off a little proud.
export const pegs = (sh, points, d) => { for (const p of points) sh.rod("ash", p, out3(p, d, 0.004), 0.013, 0.012, 7, 3); return sh; };
const spikes = (sh, points, d = [0, 0, 1]) => { const was = sh.shade; sh.shade = 0.55; sh.studs("rust", points, d, 0.012, 0.45); sh.shade = was; return sh; };
// A flat iron on a face, with bolts along it.
export function strap(sh, a, b, wide, side, d, n = 2, r = 0.01) {
  timber(sh, "iron", a, b, wide, 0.008, side);
  const long = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), e = min(0.045, long * 0.2) / long;
  return bolts(sh, Array.from({ length: n }, (_, i) => out3(a.map((x, k) => mix(x, b[k], mix(e, 1 - e, n > 1 ? i / (n - 1) : 0.5))), d, 0.004)), d, r, true);
}
// A rod with thread and nut at both ends, which pulls two timbers together.
const tie = (sh, a, b, r = 0.011) => { const d = b.map((x, i) => x - a[i]), n = hypot(...d), u = d.map((x) => x / n); sh.rod("iron", a, b, r, r, 8, 0); return bolts(bolts(sh, [b], u, r * 1.1), [a], u.map((x) => -x), r * 1.1); };
const oiler = (sh, [s, l, z], h = 0.055) => sh.turned("brass", [s, l, z], [s, l, z + h], [[0, 0.008], [0.3, 0.008], [0.36, 0.017], [0.8, 0.018], [0.84, 0.0195], [0.92, 0.0195], [1, 0.01]], 10, 3);
const knob = (sh, [s, l, z], axis, r = 0.05) => { sh.ring("cast", [s, l, z], axis, r, 0.007, 18, 5).turned("cast", out3([s, l, z], axis, -0.012), out3([s, l, z], axis, 0.012), [[0, 0.014], [1, 0.012]], 8, 1); for (let i = 0; i < 4; i++) { const w = i * PI / 2 + 0.4; sh.rod("cast", [s, l, z], axis[1] ? [s + r * cos(w), l, z + r * sin(w)] : [s, l + r * cos(w), z + r * sin(w)], 0.0055, 0.0045, 5, 0); } return sh; };

// ---------------------------------------------------------------------------
// The track. The wheels toward the saw run on an edge of iron and hold the line, those
// on the other side on a flat bar.
export function trackBones(b) {
  const far = track1 - track0;
  for (const l of carriage.rails) for (let i = 0; i < 4; i++) {
    b.shade = 0.85 + 0.35 * wild(i * 3 + l);
    b.block("board", [track0 + far * i / 4 + (i ? 0.002 : 0), track0 + far * (i + 1) / 4 - 0.002], [l - 0.12, l + 0.12], [0.004, RAIL - 0.035], 0.016);
  }
  b.shade = 1;
  b.block("iron", [track0, track1], [flat - 0.045, flat + 0.045], [RAIL - 0.036, RAIL - 0.006], 0.004).block("bright", [track0, track1], [flat - 0.032, flat + 0.032], [RAIL - 0.008, RAIL], 0.003);
  b.block("iron", [track0, track1], [vee - 0.055, vee + 0.055], [RAIL - 0.036, RAIL - 0.026], 0.003);
  b.cut("worn", "s", [track0, track1], [[vee - 0.03, RAIL - 0.027], [vee + 0.03, RAIL - 0.027], [vee + 0.004, RAIL], [vee - 0.004, RAIL]]);
  for (let s = track0 + 0.5, i = 0; s < track1; s += 1.32, i++) { b.shade = 0.65 + 0.5 * wild(i); b.block("board", [s - 0.1, s + 0.1], [-1.72 + 0.09 * wild(i + 9), 0.72], [0, 0.075], 0.014); }
  b.shade = 1;
  // Bumpers: a beam that leans on struts, with two noses wound with rope.
  for (const [s, way] of [[track0, 1], [track1 + 0.15, -1]]) {
    b.shade = 0.9;
    b.block("board", order(s - way * 0.02, s + way * 0.2), [-1.55, 0.75], [0.26, 0.56], 0.022);
    for (const l of [-1.13, 0.33]) {
      b.shade = 1.05;
      b.block("board", order(s - way * 0.012, s + way * 0.19), [l - 0.1, l + 0.1], [0, 0.27], 0.014).block("board", order(s + way * 0.19, s + way * 0.36), [l - 0.11, l + 0.11], [0.32, 0.56], 0.03);
      b.shade = 0.85;
      timber(b, "board", [s + way * 0.06, l, 0.5], [s - way * 0.5, l, 0.05], 0.12, 0.14);
    }
  }
  b.shade = 1;
}
export function trackTrim(b) {
  for (let s = track0 + 0.5, i = 0; s < track1; s += 0.66, i++) spikes(b, both.map((x) => [s + 0.03 * x, flat + x * 0.0385, RAIL - 0.006]).concat(both.map((x) => [s - 0.04 * x, vee + x * 0.044, RAIL - 0.026])));
  // Where two lengths meet: a plate under the rail, and four spikes.
  for (let i = 1; i < 6; i++) {
    const s = track0 + ((track1 - track0) * i) / 6 + 0.37;
    for (const l of carriage.rails) { b.block("cast", [s - 0.13, s + 0.13], [l - 0.09, l + 0.09], [RAIL - 0.036, RAIL - 0.024], 0.004); spikes(b, [-0.1, 0.1].flatMap((x) => both.map((y) => [s + x, l + y * 0.073, RAIL - 0.024]))); }
    b.box("soot", [s - 0.002, s + 0.002], [flat - 0.0325, flat + 0.0325], [RAIL - 0.007, RAIL + 0.0006]);
  }
  for (const [s, way] of [[track0, 1], [track1 + 0.15, -1]]) {
    for (const l of [-1.13, 0.33]) {
      bolts(b, [[s - way * 0.02, l - 0.16, 0.42], [s - way * 0.02, l + 0.16, 0.42]], [-way, 0, 0], 0.014);
      strap(b, [s + way * 0.198, l - 0.17, 0.44], [s + way * 0.198, l - 0.17, 0.08].map((x, k) => (k === 1 ? l - 0.17 : x)), 0.05, [0, 1, 0], [way, 0, 0], 2, 0.011);
      spikes(b, both.map((x) => [s - way * 0.4, l + x * 0.03, 0.165 + 0.055]), [-way * 0.6, 0, 0.8]);
      // Rope round the nose, laid close, its end tucked under.
      const nose = [[-0.12, 0.345], [-0.085, 0.31], [0.085, 0.31], [0.12, 0.345], [0.12, 0.535], [0.085, 0.57], [-0.085, 0.57], [-0.12, 0.535]];
      for (let i = 0; i < 5; i++) b.pipe("rope", nose.map(([x, y], k) => [s + way * (0.222 + i * 0.027 + 0.0018 * k), l + x, y]), 0.0135, { closed: true, bend: 0, n: 5 });
    }
  }
  // Sheaves at both ends of the track, in cheeks of cast iron.
  for (const s of [track0 + 0.42, track1 - 0.42]) {
    b.block("board", [s - 0.2, s + 0.2], [HAUL - 0.13, HAUL + 0.13], [0, 0.05], 0.01);
    for (const x of both) {
      b.cut("cast", "l", order(HAUL + x * 0.045, HAUL + x * 0.065), [[s - 0.13, 0.05], [s + 0.13, 0.05], [s + 0.045, 0.2], [s + 0.03, 0.235], [s, 0.248], [s - 0.03, 0.235], [s - 0.045, 0.2]], { bevel: 0.005 });
      b.block("cast", [s - 0.13, s + 0.13], order(HAUL + x * 0.06, HAUL + x * 0.115), [0.05, 0.062], 0.004);
      bolts(b, both.map((y) => [s + y * 0.1, HAUL + x * 0.09, 0.062]), [0, 0, 1], 0.01, true);
      b.turned("cast", [s, HAUL + x * 0.06, 0.2], [s, HAUL + x * 0.088, 0.2], [[0, 0.036], [0.8, 0.034], [1, 0.028]], 14, 3);
    }
  }
  // The drum between the rails, and the pit into which it dips.
  for (const x of both) { b.block("board", [drumAt - 0.32, drumAt + 0.32], order(ROPE + x * 0.29, ROPE + x * 0.45), [0, 0.09], 0.012); bearing(b, "l", [drumAt, ROPE + x * 0.32, 0.17], 0.03, 0.08, 0.08); bolts(b, both.map((y) => [drumAt + y * 0.26, ROPE + x * 0.37, 0.09]), [0, 0, 1], 0.013); }
  b.open = 1;
  b.face("soot", [drumAt - 0.24, ROPE - 0.28, 0.005], [drumAt + 0.24, ROPE - 0.28, 0.005], [drumAt + 0.24, ROPE + 0.28, 0.005], [drumAt - 0.24, ROPE + 0.28, 0.005]);
  b.open = IN;
  for (const x of both) b.block("board", [drumAt + x * 0.24 - 0.02, drumAt + x * 0.24 + 0.02], [ROPE - 0.285, ROPE + 0.285], [0, 0.025], 0.005);
}

// ---------------------------------------------------------------------------
// The carriage. A frame of oak, held by rods and corner irons, on eight wheels.
const girts = [-half + 0.09, -2.0, -0.95, 0.95, 2.0, half - 0.09], axles = [-3.25, -1.45, 1.45, 3.25];
const wing = [1.33, 1.71]; // what carries the set works
export function carriageBones() {
  const sh = inHall(), way = [[-half, -3.02], [-2.78, -0.12], [0.12, 1.4], [1.64, 2.78], [3.02, half]];
  sh.shade = 0.78;
  for (const [l0, l1] of [[-1.24, -1.08], [0.24, 0.4]]) sh.block("oak", [-half, half], [l0, l1], [0.37, 0.545], 0.016);
  for (const [i, s] of girts.entries()) { sh.shade = 0.62 + 0.25 * wild(i); sh.block("oak", [s - 0.08, s + 0.08], [-1.09, 0.25], [0.385, 0.53], 0.012).block("oak", [s - 0.05, s + 0.05], [-1.84, -1.23], [0.46, 0.549], 0.01); }
  sh.shade = 0.9;
  for (const s of wing) sh.block("oak", [s - 0.045, s + 0.045], [-1.84, -1.23], [0.46, 0.549], 0.01);
  sh.shade = 1;
  for (const s of carriage.blocks) {
    // A head block: a trough of cast iron with planed ways on top. In it lies the screw.
    // Its end tapers upward, as it passes over the shaft and the ends of the live rolls.
    sh.block("cast", [s - 0.1, s + 0.1], [-1.77, 0.53], [0.545, 0.566], 0.006);
    for (const x of both) {
      sh.cut("cast", "s", order(s + x * 0.05, s + x * 0.072), [[-1.5, 0.56], [0.535, 0.56], [0.635, 0.6925], [-1.5, 0.6925]], { bevel: 0.004 });
      sh.block("bright", order(s + x * 0.036, s + x * 0.096), [-1.78, 0.83], [B - 0.028, B], 0.005);
    }
    sh.block("cast", [s - 0.085, s + 0.085], [-1.765, -1.49], [0.56, 0.694], 0.008).block("cast", [s - 0.075, s + 0.075], [0.5, 0.525], [0.56, 0.672], 0.005);
  }
  sh.shade = 0.9;
  for (const [a, c] of way) planks(sh, "floor", [a, c], [-1.86, -1.28], [0.55, 0.585], 0.145);
  planks(sh, "floor", [1.4, 1.64], [-1.86, -1.79], [0.55, 0.585], 0.07); planks(sh, "floor", [1.4, 1.64], [-1.43, -1.28], [0.55, 0.585], 0.145);
  sh.shade = 1;
  return sh;
}
export function carriageTrim() {
  const sh = inHall(), S = -1.24, N = 0.4;
  // Rods across the frame beside the girts, irons on the corners, pins in the tenons.
  for (const s of [-3.42, -1.72, -0.68, 0.68, 1.72, 3.42]) tie(sh, [s, S, 0.445], [s, N, 0.445]);
  for (const s of girts) { pegs(sh, both.map((x) => [s + x * 0.035, N, 0.47]), [0, 1, 0]); bolts(sh, [[s, -1.5, 0.585], [s, -1.76, 0.585]], [0, 0, 1], 0.008, true); }
  for (const x of both) for (const [l, d] of [[S - 0.004, -1], [N + 0.004, 1]]) {
    strap(sh, [x * (half + 0.004), l - d * 0.17, 0.46], [x * (half + 0.004), l, 0.46], 0.07, [0, 0, 1], [x, 0, 0], 2);
    strap(sh, [x * (half + 0.008), l, 0.46], [x * (half - 0.3), l, 0.46], 0.07, [0, 0, 1], [0, d, 0], 3);
  }
  for (const s of carriage.blocks) {
    for (const x of both) {
      // Ribs of the trough, its bolts, the bosses of the set shaft and the bearing of the screw.
      for (const l of [-1.15, -0.75, -0.35, 0.05, 0.45]) sh.cut("cast", "l", [l - 0.006, l + 0.006], [[s + x * 0.071, 0.565], [s + x * 0.096, 0.565], [s + x * 0.09, 0.6], [s + x * 0.08, 0.692], [s + x * 0.071, 0.692]]);
      bolts(sh, [[s + x * 0.083, 0.32, 0.566], [s + x * 0.083, -1.12, 0.566]], [0, 0, 1], 0.011, true);
      sh.turned("cast", [s + x * 0.084, setAt[1], setAt[2]], [s + x * 0.118, setAt[1], setAt[2]], [[0, 0.042], [0.7, 0.04], [1, 0.034]], 16, 3);
    }
    sh.turned("cast", [s, 0.523, SCREW], [s, 0.54, SCREW], [[0, 0.036], [0.7, 0.034], [1, 0.026]], 14, 3).rod("bright", [s, 0.538, SCREW], [s, 0.547, SCREW], 0.015, 0.014, 10, 3);
    bolts(sh, both.map((x) => [s + x * 0.055, 0.525, SCREW]), [0, 1, 0], 0.008, true);
  }
  // Boxes of the axles, bolted up through the sills.
  for (const s of axles) for (const l of [-1.16, 0.32]) {
    const z = RAIL + WHEEL;
    sh.cut("cast", "l", [l - 0.05, l + 0.05], [[s - 0.11, 0.37], [s - 0.11, 0.352], [s - 0.056, 0.342], [s - 0.05, z - 0.03], [s - 0.03, z - 0.05], [s + 0.03, z - 0.05], [s + 0.05, z - 0.03], [s + 0.056, 0.342], [s + 0.11, 0.352], [s + 0.11, 0.37]], { bevel: 0.006 });
    bolts(sh, both.map((x) => [s + x * 0.085, l, 0.352]), [0, 0, -1], 0.01, true);
    bolts(sh, both.map((x) => [s + x * 0.085, l, 0.545]), [0, 0, 1], 0.01);
    sh.turned("oiled", [s, l - 0.054, z], [s, l + 0.054, z], [[0, 0.028], [0, 0.036], [1, 0.036], [1, 0.028]], 12);
  }
  // Bearings of the set shaft between the head blocks.
  for (const s of [-3.2, -1.45, 0.72, 2.45, 3.18]) sh.cut("cast", "s", [s - 0.022, s + 0.022], [[-1.71, 0.585], [-1.53, 0.585], [-1.53, 0.6], [-1.572, 0.615], [-1.58, 0.66], [-1.6, 0.685], [-1.64, 0.685], [-1.66, 0.66], [-1.668, 0.615], [-1.71, 0.6]], { bevel: 0.004 }), bolts(sh, [[s, -1.55, 0.6], [s, -1.69, 0.6]], [0, 0, 1], 0.008, true);
  // --- The set works: cheeks, the quadrant with its stops, and the pawl that holds. ---
  const [, l, z] = setAt, ray = (q, w) => [l - q * sin(w), z + q * cos(w)], foot = (y) => [[l - 0.18, 0.585], [l + 0.25, 0.585], [l + 0.25, 0.6], [l + 0.23, 0.68], [l + 0.19, 0.69], [l + 0.07, y], [l - 0.06, y], [l - 0.16, 0.6]];
  for (const s of [1.4, 1.62]) { sh.cut("cast", "s", [s - 0.009, s + 0.009], foot(0.71), { holes: [disc(l, z, 0.027, 14)], bevel: 0.003 }); sh.turned("cast", [s - 0.022, l, z], [s + 0.022, l, z], [[0, 0.028], [0, 0.043], [1, 0.043], [1, 0.028]], 14); }
  for (const s of [1.375, 1.645]) for (const x of [-0.13, 0.17]) { sh.block("cast", [s - 0.028, s + 0.028], [l + x - 0.03, l + x + 0.03], [0.585, 0.596], 0.003); bolts(sh, [[s, l + x, 0.596]], [0, 0, 1], 0.009, true); }
  const arc = Array.from({ length: 19 }, (_, i) => -0.12 + (i * 0.94) / 18);
  sh.cut("cast", "s", [1.6, 1.612], [...arc.map((w) => ray(0.455, w)), ...[...arc].reverse().map((w) => ray(0.405, w))], { bevel: 0.003 });
  for (const w of [-0.06, 0.35, 0.76]) timber(sh, "cast", [1.606, ...ray(0.04, w)], [1.606, ...ray(0.41, w)], 0.01, 0.026, [1, 0, 0]);
  sh.studs("soot", Array.from({ length: 11 }, (_, i) => [1.6, ...ray(0.43, -0.05 + i * 0.08)]), [-1, 0, 0], 0.0065, 0.06);
  for (const w of [0.03, 0.67]) sh.rod("bright", [1.585, ...ray(0.43, w)], [1.63, ...ray(0.43, w)], 0.0075, 0.0075, 7).ring("iron", [1.636, ...ray(0.43, w)], [0, 1, 0], 0.012, 0.0022, 10, 4);
  sh.rod("bright", [1.41, l + 0.2, 0.665], [1.61, l + 0.2, 0.665], 0.011, 0.011, 8).cut("bright", "s", [1.487, 1.513], [[l + 0.185, 0.65], [l + 0.215, 0.65], [l + 0.22, 0.675], [l + 0.135, 0.742], [l + 0.122, 0.736], [l + 0.128, 0.715]], { bevel: 0.003 });
  // A box with wedges and a dog hook, and the boards that hold it.
  sh.block("fir", [2.12, 2.52], [-1.44, -1.3], [0.585, 0.6], 0.003);
  for (const x of both) sh.block("fir", [2.12, 2.52], order(-1.37 + x * 0.058, -1.37 + x * 0.07), [0.6, 0.69], 0.003).block("fir", order(2.32 + x * 0.188, 2.32 + x * 0.2), [-1.428, -1.312], [0.6, 0.69], 0.003);
  for (let i = 0; i < 5; i++) { const s = 2.17 + i * 0.062, y = 0.603 + 0.016 * (i % 2), t = 0.012 * sin(i * 5); sh.shade = 0.8 + 0.4 * wild(i); sh.cut("oak", "z", [y, y + 0.026], [[s, -1.41 + t], [s + 0.045, -1.41], [s + 0.03, -1.33], [s + 0.012, -1.33 + t]], { bevel: 0.002 }); }
  sh.shade = 1;
  // Eyes for the rope, their shackles, and the ends spliced round a thimble. They stay
  // clear of the sheaves when the carriage comes to an end of the track.
  for (const x of both) {
    const at = (k) => x * (EYE + k);
    sh.block("cast", order(at(-0.02), x * (half - 0.02)), [HAUL - 0.04, HAUL + 0.04], [0.368, 0.386], 0.005);
    bolts(sh, [[x * (half - 0.13), HAUL, 0.368], [x * (half - 0.05), HAUL, 0.368]], [0, 0, -1], 0.009, true);
    sh.pipe("iron", [[at(0.015), HAUL - 0.035, 0.37], [at(0.015), HAUL - 0.03, 0.3], [at(0.015), HAUL + 0.03, 0.3], [at(0.015), HAUL + 0.035, 0.37]], 0.011, { bend: 0.035, n: 7 });
    sh.ring("rope", [at(0.03), HAUL, 0.302], [0, 1, 0.2], 0.032, 0.0125, 16, 6);
    sh.turned("rope", [at(0.055), HAUL, 0.3], [at(0.2), HAUL, 0.3], [[0, 0.016], [0.2, 0.021], [0.75, 0.018], [1, 0.014]], 8);
    for (const k of [0.08, 0.125, 0.17]) sh.ring("iron", [at(k), HAUL, 0.3], [1, 0, 0], 0.0215 - (k - 0.08) * 0.05, 0.0025, 10, 4);
  }
  return sh;
}
// An axle with its two wheels: one is grooved for the edge rail, one runs flat.
export function axle() {
  const zw = RAIL + WHEEL, sh = inHall([0, 0, zw]);
  sh.rod("worn", [0, flat - 0.075, zw], [0, vee + 0.075, zw], 0.026, 0.026, 12);
  for (const l of carriage.rails) {
    const spokes = Array.from({ length: 5 }, (_, i) => { const w = (i * TAU) / 5; return disc(0.071 * cos(w), zw + 0.071 * sin(w), 0.023, 7); });
    sh.cut("cast", "l", [l - 0.012, l + 0.012], disc(0, zw, 0.112, 26), { holes: spokes });
    const tread = l === vee ? [[0, 0.104], [0, 0.143], [0.08, 0.1455], [0.17, 0.144], [0.46, 0.13], [0.54, 0.13], [0.83, 0.144], [0.92, 0.1455], [1, 0.143], [1, 0.104], [0, 0.104]] : [[0, 0.104], [0, 0.128], [0.04, WHEEL], [0.96, WHEEL], [1, 0.128], [1, 0.104], [0, 0.104]];
    sh.turned("worn", [0, l - 0.05, zw], [0, l + 0.05, zw], tread, 26);
    sh.turned("cast", [0, l - 0.056, zw], [0, l + 0.056, zw], [[0, 0.026], [0, 0.042], [0.3, 0.048], [0.7, 0.048], [1, 0.042], [1, 0.026]], 16);
    sh.block("bright", [-0.006, 0.006], order(l + Math.sign(l) * 0.05, l + Math.sign(l) * 0.066), [zw + 0.012, zw + 0.033], 0.002);
  }
  return sh;
}
// The screw in a head block, which drives its knee.
export function screw() {
  const sh = inHall([0, 0, SCREW]), rows = [], n = 7;
  for (let i = 0; i <= ((0.51 + 1.49) / LEAD) * 2; i++) rows.push(Array.from({ length: n + 1 }, (_, j) => { const r = i % 2 ? 0.0165 : 0.0235, a = (j * TAU) / n; return [r * cos(a), min(0.51, -1.5 + (i / 2 + j / n) * LEAD), SCREW + r * sin(a)]; }));
  return sh.surface("worn", rows);
}
// The knees all slide together, with the rods for the dogs. Face at l = 0.
export function knees() {
  const sh = inHall(), back = [[-0.045, 1.5], [-0.075, 1.4], [-0.105, 1.25], [-0.15, 1.1], [-0.215, 0.98], [-0.31, 0.89], [-0.42, 0.835], [-0.6, 0.79]];
  for (const s of carriage.blocks) {
    // A web between a face, a foot and a rib that follows its back.
    sh.cut("cast", "s", [s - 0.011, s + 0.011], [[-0.6, B + 0.03], [-0.015, B + 0.03], [-0.015, 1.49], ...back], { holes: [[[-0.055, 0.83], [-0.055, 1.12], [-0.085, 1.1], [-0.13, 0.99], [-0.2, 0.895], [-0.28, 0.83]]] });
    const inner = back.map(([l, z], i) => { const [a, c] = [back[max(0, i - 1)], back[min(back.length - 1, i + 1)]], n = hypot(c[0] - a[0], c[1] - a[1]); return [l - ((c[1] - a[1]) / n) * 0.018, z + ((c[0] - a[0]) / n) * 0.018]; });
    sh.cut("cast", "s", [s - 0.052, s + 0.052], [...back, ...inner.reverse()], { bevel: 0.004 });
    // The face is planed, and scored where dogs and bark have gone over it.
    sh.block("cast", [s - 0.085, s + 0.085], [-0.034, -0.01], [B + 0.004, 1.5], 0.006);
    for (const x of both) sh.block("bright", order(s + x * 0.028, s + x * 0.082), [-0.013, 0], [B + 0.006, 1.498], 0.004);
    sh.block("cast", [s - 0.095, s + 0.095], [-0.62, -0.02], [B + 0.002, B + 0.034], 0.008).block("cast", [s - 0.031, s + 0.031], [-0.5, -0.12], [0.697, B + 0.01], 0.004); // the nut
    for (const x of both) {
      sh.block("cast", order(s + x * 0.099, s + x * 0.116), [-0.6, -0.04], [B - 0.03, B + 0.03], 0.005); // it grips the ways
      bolts(sh, [-0.53, -0.32, -0.11].map((l) => [s + x * 0.116, l, B]), [x, 0, 0], 0.008, true);
      bolts(sh, [[s + x * 0.055, -0.56, B + 0.034], [s + x * 0.055, -0.34, B + 0.034]], [0, 0, 1], 0.009, true);
    }
    // The rod of the dog in its socket, with a set screw.
    sh.block("cast", [s + 0.075, s + 0.15], [-0.115, -0.035], [B + 0.02, B + 0.06], 0.008).turned("cast", [s + 0.13, -0.075, B + 0.05], [s + 0.13, -0.075, B + 0.15], [[0, 0.036], [0.7, 0.031], [0.75, 0.034], [1, 0.03], [1, 0.016]], 14);
    bolts(sh, [[s + 0.13, -0.107, B + 0.12]], [0, -1, 0], 0.007, true);
    sh.rod("worn", [s + 0.13, -0.075, B + 0.04], [s + 0.13, -0.075, post], 0.016, 0.016, 12).turned("cast", [s + 0.13, -0.075, post - 0.012], [s + 0.13, -0.075, post + 0.03], [[0, 0.018], [0.1, 0.025], [0.7, 0.025], [1, 0.012]], 10, 1);
    sh.shade = 1.1;
    sh.block("cast", [s - 0.05, s + 0.05], [-0.075, -0.012], [1.44, 1.505], 0.012);
    sh.shade = 1;
  }
  return sh;
}
// A dog: a sleeve that slides on its rod and is locked by a cam, a bar, and a beak that
// bites down into the log. The rod stands at s = 0, l = 0.007.
export function dog() {
  const d = inHall(), l = 0.007;
  d.turned("cast", [0, l, 0.03], [0, l, 0.15], [[0, 0.018], [0, 0.031], [0.12, 0.036], [0.88, 0.036], [1, 0.031], [1, 0.018]], 16);
  d.block("cast", [-0.028, 0.028], [l - 0.085, l - 0.02], [0.055, 0.125], 0.008);
  for (const x of both) d.block("cast", order(x * 0.012, x * 0.024), [l - 0.13, l - 0.07], [0.062, 0.118], 0.004);
  d.rod("bright", [-0.034, l - 0.108, 0.09], [0.034, l - 0.108, 0.09], 0.009, 0.009, 8);
  // The beak: flat steel, set edgewise, drawn out to two points.
  for (const x of both) d.cut("bright", "s", order(x * 0.006, x * 0.024), [[l + 0.02, 0.062], [0.05, 0.068], [0.076, 0.04], [0.086, 0.0], [0.094, -0.05], [0.101, -0.05], [0.114, 0.005], [0.113, 0.06], [0.09, 0.106], [0.05, 0.124], [l + 0.02, 0.122]], { bevel: 0.003 });
  d.block("cast", [-0.026, 0.026], [l + 0.028, 0.06], [0.07, 0.118], 0.004);
  bolts(d, [[0.026, 0.045, 0.094]], [1, 0, 0], 0.007, true);
  // The lever turns on its pin with a cam, and has worn bright toward the hand.
  d.cut("cast", "s", [-0.01, 0.01], [...disc(l - 0.108, 0.09, 0.024, 12)], { bevel: 0.002 });
  d.pipe("cast", [[0, l - 0.115, 0.1], [0, -0.22, 0.15], [0, -0.34, 0.172], [0, -0.46, 0.17]], 0.0105, { bend: 0.06, n: 8 });
  d.turned("bronze", [0, -0.44, 0.17], [0, -0.458, 0.17], [[0, 0.013], [0.5, 0.0165], [1, 0.015]], 12, 1).turned("ash", [0, -0.456, 0.17], [0, -0.58, 0.17], [[0, 0.0135], [0.12, 0.0155], [0.45, 0.0185], [0.8, 0.0165], [0.94, 0.019], [1, 0.012]], 14, 1);
  // A leaf of spring under it holds it up.
  d.pipe("bright", [[0, l - 0.03, 0.05], [0, l - 0.1, 0.045], [0, -0.2, 0.125]], 0.004, { bend: 0.05, n: 5 });
  return d;
}
// The set shaft with its couplings and the ratchet wheel.
export function setShaft() {
  const [, l, z] = setAt, sh = inHall(setAt), n = 36;
  sh.rod("worn", [-3.25, l, z], [3.25, l, z], 0.0255, 0.0255, 14);
  for (const s of [-1.75, 1.12]) {
    sh.turned("cast", [s - 0.06, l, z], [s + 0.06, l, z], [[0, 0.026], [0, 0.038], [0.36, 0.038], [0.36, 0.058], [0.64, 0.058], [0.64, 0.038], [1, 0.038], [1, 0.026]], 18);
    for (const x of both) bolts(sh, Array.from({ length: 4 }, (_, i) => [s + x * 0.017, l + 0.047 * cos(i * PI / 2), z + 0.047 * sin(i * PI / 2)]), [x, 0, 0], 0.005, true);
  }
  for (const s of [-3.22, 3.22, 0.6, 0.84]) { sh.turned("cast", [s - 0.012, l, z], [s + 0.012, l, z], [[0, 0.026], [0, 0.038], [1, 0.038], [1, 0.026]], 14); sh.rod("iron", [s, l, z + 0.03], [s, l, z + 0.046], 0.006, 0.006, 5); }
  // Teeth of a ratchet: steep on one side.
  const rim = []; for (let i = 0; i < n; i++) { const a = (i * TAU) / n; rim.push([l + 0.15 * cos(a), z + 0.15 * sin(a)], [l + 0.137 * cos(a + 0.03), z + 0.137 * sin(a + 0.03)]); }
  const gaps = Array.from({ length: 5 }, (_, i) => { const w = (i * TAU) / 5, p = (q, v) => [l + q * cos(w + v), z + q * sin(w + v)]; return [p(0.055, 0.2), p(0.112, 0.12), p(0.116, 0.55), p(0.112, 1.05), p(0.055, 0.95)]; });
  sh.cut("cast", "s", [1.485, 1.515], rim, { holes: gaps, edge: "bright", bevel: 0 }).turned("cast", [1.462, l, z], [1.528, l, z], [[0, 0.026], [0, 0.046], [1, 0.046], [1, 0.026]], 18);
  return sh;
}
export function ratchet() {
  const [, l, z] = setAt, sh = inHall([1.5, l, z]), bent = (a, c) => a.map(([x, y]) => [l + x, z + y]).concat(c.map(([x, y]) => [l + x, z + y]));
  sh.cut("cast", "s", [1.534, 1.552], bent([...disc(0, 0, 0.045, 10).slice(3, 9)], [[0.024, 0.03], [0.02, 0.35], [0.0145, 0.72], [-0.0145, 0.72], [-0.02, 0.35], [-0.026, 0.03]].slice(0, 5)), { bevel: 0.003 });
  sh.turned("cast", [1.53, l, z], [1.58, l, z], [[0, 0.026], [0, 0.044], [0.8, 0.044], [1, 0.036], [1, 0.026]], 16);
  // The pawl that pushes, on its pin, with a spring behind it.
  sh.rod("bright", [1.488, l, z + 0.215], [1.566, l, z + 0.215], 0.01, 0.01, 8).cut("bright", "s", [1.488, 1.514], [[l - 0.016, z + 0.225], [l + 0.014, z + 0.232], [l + 0.036, z + 0.17], [l + 0.024, z + 0.147], [l + 0.008, z + 0.175]], { bevel: 0.002 });
  sh.pipe("bright", [[1.5, l - 0.02, z + 0.3], [1.5, l - 0.012, z + 0.25], [1.5, l + 0.02, z + 0.2]], 0.003, { bend: 0.03, n: 4 }).block("cast", [1.496, 1.54], [l - 0.022, l + 0.006], [z + 0.29, z + 0.312], 0.003);
  // The latch in front of the grip, and its rod down to the quadrant.
  sh.pipe("bright", [[1.543, l + 0.03, z + 0.86], [1.543, l + 0.045, z + 0.76], [1.543, l + 0.028, z + 0.66]], 0.005, { bend: 0.04, n: 6 }).rod("bright", [1.543, l + 0.028, z + 0.67], [1.543, l + 0.024, z + 0.44], 0.0045, 0.0045, 6).block("cast", [1.536, 1.598], [l + 0.016, l + 0.032], [z + 0.415, z + 0.44], 0.003);
  sh.turned("bronze", [1.543, l, z + 0.69], [1.543, l, z + 0.72], [[0, 0.016], [0.5, 0.0195], [1, 0.0185]], 12, 1).turned("ash", [1.543, l, z + 0.715], [1.543, l, z + 0.92], [[0, 0.0165], [0.1, 0.0185], [0.45, 0.022], [0.8, 0.019], [0.94, 0.022], [1, 0.014]], 14, 1);
  return sh;
}

// ---------------------------------------------------------------------------
// The husk, which carries the head saws: two frames of heavy timber tied together, and
// between them the post from which the upper saw hangs.
export function huskBones(b) {
  const u = saw.upper, [a, c] = ends;
  for (const l of frames) {
    b.shade = l < 2 ? 1.05 : 0.9;
    b.block("board", [a - 0.03, c + 0.02], [l - 0.105, l + 0.105], [0, 0.155], 0.018).block("board", [a, c], [l - 0.1, l + 0.1], [0.265, HUSK], 0.018);
    for (const [i, s] of [a + 0.12, 20.6, c - 0.12].entries()) { b.shade = 0.8 + 0.3 * wild(i + l); b.block("board", [s - 0.1, s + 0.1], [l - 0.092, l + 0.092], [0.15, 0.27], 0.01); }
  }
  b.shade = 0.95;
  b.block("board", [a + 0.03, a + 0.21], [1.26, 2.69], [0.004, 0.17], 0.014).block("board", [c - 0.21, c - 0.03], [1.26, 2.12], [0.004, 0.17], 0.014).block("board", [u.s - 0.13, u.s + 0.13], [1.26, 2.27], [0.004, 0.2], 0.016);
  // Boards beside the belt, on posts, clear of the slabs that pass above.
  for (const [l, k] of [[1.51, 0], [2.03, 1]]) for (const s of [a + 0.12, c - 0.12]) { b.shade = 0.85 + 0.2 * k; b.block("board", [s - 0.055, s + 0.055], [l - 0.05, l + 0.05], [0.165, 0.626], 0.008); }
  b.shade = 0.9;
  planks(b, "board", [a + 0.02, c - 0.02], [1.36, 1.67], [0.625, 0.65], 0.155);
  planks(b, "board", [a + 0.02, u.s - 0.115], [1.93, 2.25], [0.625, 0.65], 0.16); planks(b, "board", [u.s + 0.115, c - 0.02], [1.93, 2.25], [0.625, 0.65], 0.16);
  b.shade = 1.05;
  // The post of the upper saw, its arm and its braces.
  b.block("board", [u.s - 0.11, u.s + 0.11], [2.03, 2.25], [0.19, 2.62], 0.02);
  b.shade = 0.95;
  b.block("board", [u.s - 0.1, u.s + 0.1], [1.04, 2.035], [u.z + 0.26, u.z + 0.46], 0.018);
  b.shade = 0.85;
  timber(b, "board", [u.s, 2.2, 2.46], [u.s, 2.87, 0.15], 0.13, 0.12, [1, 0, 0]);
  timber(b, "board", [u.s, 1.3, u.z + 0.44], [u.s, 2.06, 2.5], 0.1, 0.11, [1, 0, 0]);
  timber(b, "board", [u.s + 0.08, 2.14, 2.1], [u.s + 0.42, 2.14, 0.64], 0.1, 0.12);
  b.shade = 1;
  // The bent sheet over the upper saw shows from afar. Its bands and ribs are in sawTrim.
  b.shade = 1.25;
  const G = u.r + 0.055, gz = u.z + 0.1, g = [], at = (q, w) => [u.s + q * cos(w), gz + q * sin(w)];
  for (let i = 0; i <= 28; i++) g.push(at(G, -0.12 + ((PI + 0.24) * i) / 28));
  b.cut("cast", "l", [L + 0.082, L + 0.086], [...g, ...Array.from({ length: 9 }, (_, i) => at(0.1, PI + 0.2 - ((PI + 0.4) * i) / 8))]);
  b.cut("cast", "l", [L - 0.03, L + 0.086], [...g, ...g.map(([s, y]) => [u.s + (s - u.s) * 0.993, gz + (y - gz) * 0.993]).reverse()]);
  b.shade = 1;
}
// A box for a mandrel: sole, body, and a cap that is screwed down on the journal.
function mandrelBox(sh, [s, l, z], r, low) {
  const w = 0.066, wide = 0.075, ring = (q, from, to, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const v = mix(from, to, i / n); return [s + q * cos(v), z + q * sin(v)]; });
  sh.block("cast", [s - 0.19, s + 0.19], [l - wide - 0.012, l + wide + 0.012], [low, low + 0.024], 0.006);
  sh.cut("cast", "l", [l - wide, l + wide], [[s - 0.12, low + 0.022], [s + 0.12, low + 0.022], [s + 0.098, z - 0.02], [s + 0.098, z - 0.003], [s - 0.098, z - 0.003], [s - 0.098, z - 0.02]], { bevel: 0.006 });
  sh.shade = 1.12;
  sh.cut("cast", "l", [l - wide + 0.004, l + wide - 0.004], [[s - 0.095, z + 0.001], [s + 0.095, z + 0.001], [s + 0.095, z + 0.02], ...ring(w, 0.33, PI - 0.33), [s - 0.095, z + 0.02]], { bevel: 0.006 });
  sh.shade = 1;
  for (const y of both) {
    // White metal shows at the ends, and the oil that creeps out of it.
    sh.turned("bronze", [s, l + y * (wide - 0.002), z], [s, l + y * (wide + 0.007), z], [[0, r + 0.014], [0.7, r + 0.012], [1, r + 0.002]], 18, 3);
    bolts(sh, both.map((x) => [s + x * 0.08, l + y * 0.045, z + 0.02]), [0, 0, 1], 0.0085, true);
    bolts(sh, both.map((x) => [s + x * 0.158, l + y * 0.05, low + 0.024]), [0, 0, 1], 0.011, true);
    sh.block("cast", order(s + y * 0.172, s + y * 0.19), [l - 0.03, l + 0.03], [low + 0.02, low + 0.062], 0.004).rod("iron", [s + y * 0.115, l, low + 0.045], [s + y * 0.205, l, low + 0.045], 0.007, 0.007, 7);
    bolts(sh, [[s + y * 0.19, l, low + 0.045]], [y, 0, 0], 0.007, true);
  }
  // A box of tallow on the cap, with a lid.
  sh.block("cast", [s - 0.03, s + 0.03], [l - 0.038, l + 0.038], [z + w - 0.006, z + w + 0.022], 0.004).block("tin", [s - 0.034, s + 0.034], [l - 0.042, l + 0.042], [z + w + 0.022, z + w + 0.027], 0.0015).rod("iron", [s - 0.034, l - 0.03, z + w + 0.026], [s - 0.034, l + 0.03, z + w + 0.026], 0.004, 0.004, 6);
}
export function sawTrim() {
  const b = inHall(), z = saw.lower.z, u = saw.upper, [h0, h1] = ends;
  trackTrim(b);
  // A slot in the floor for the saw and for what it throws down.
  b.open = 1;
  b.face("soot", [19.72, 0.72, 0.004], [21.42, 0.72, 0.004], [21.42, 1.06, 0.004], [19.72, 1.06, 0.004]);
  b.open = IN;
  b.block("board", [19.69, 19.73], [0.7, 1.06], [0, 0.02], 0.005);
  // --- Joints of the husk: pins, long bolts, rods across, corner irons. ---
  for (const l of frames) for (const y of l < 2 ? [1] : both) {
    const f = l + y * 0.1, d = [0, y, 0];
    pegs(b, [h0 + 0.12, 20.6, h1 - 0.12].flatMap((s) => both.map((x) => [s + x * 0.045, f, 0.31])), d);
    if (y > 0) for (const s of [h0 + 0.06, h1 - 0.06]) strap(b, [s, f + 0.007, 0.02], [s, f + 0.007, 0.4], 0.055, [1, 0, 0], d, 4, 0.0105);
  }
  for (const l of frames) for (const s of [20.34, 20.86, 21.2]) if (l > 2 || s < 21) bolts(b.rod("iron", [s, l, 0.15], [s, l, 0.27], 0.011, 0.011, 8, 0), [[s, l + (abs(s - 20.6) < 0.27 ? 0.075 : 0), HUSK]], [0, 0, 1], 0.012);
  for (const s of [h0 + 0.27]) tie(b, [s, frames[0] - 0.095, 0.21], [s, frames[1] + 0.095, 0.21], 0.012);
  for (const x of [h0 - 0.03]) bolts(b, frames.map((l) => [x, l, 0.08]), [-1, 0, 0], 0.014);
  for (const l of [1.17, 2.8]) mandrelBox(b, [saw.s, l, z], 0.038, HUSK);
  spikes(b, [h0 + 0.12, h1 - 0.12].flatMap((s) => [1.44, 1.59, 2.0, 2.12].map((l) => [s, l, 0.65])));
  // --- The upper frame: irons round post and arm, a rod from the top of the post. ---
  for (const x of both) {
    const s = u.s + x * 0.111;
    strap(b, [s, 1.62, u.z + 0.36], [s, 2.24, u.z + 0.36], 0.06, [0, 0, 1], [x, 0, 0], 4, 0.0105);
    strap(b, [s + x * 0.008, 2.14, u.z + 0.12], [s + x * 0.008, 2.14, u.z + 0.62], 0.06, [0, 1, 0], [x, 0, 0], 4, 0.0105);
    pegs(b, [[s, 2.14, 0.32], [s, 2.1, 2.42]], [x, 0, 0]);
    // Brackets that hold the guard.
    b.block("iron", order(u.s + x * 0.03, u.s + x * 0.07), [L + 0.086, 1.32], [u.z + 0.459, u.z + 0.468], 0.002).block("iron", order(u.s + x * 0.03, u.s + x * 0.07), [L + 0.088, L + 0.096], [u.z + 0.35, u.z + 0.465], 0.002);
    bolts(b, [1.1, 1.27].map((l) => [u.s + x * 0.05, l, u.z + 0.468]), [0, 0, 1], 0.009, true); bolts(b, [[u.s + x * 0.05, L + 0.096, u.z + 0.395]], [0, 1, 0], 0.008, true);
  }
  bolts(b, [[u.s, 2.25, 2.3], [u.s, 2.25, 1.0]], [0, 1, 0], 0.014);
  b.block("iron", [u.s - 0.115, u.s + 0.115], [2.025, 2.255], [2.62, 2.628], 0.002);
  for (const l of [1.2, 1.92]) {
    // Hangers of the upper mandrel, and the plate on the arm through which their bolts go.
    const side = [[-0.13, 0.262], [-0.13, 0.238], [-0.07, 0.215], [-0.05, 0.12], [-0.056, 0.03], [-0.045, -0.035], [0, -0.058], [0.045, -0.035], [0.056, 0.03], [0.05, 0.12], [0.07, 0.215], [0.13, 0.238], [0.13, 0.262]];
    b.cut("cast", "l", [l - 0.022, l + 0.022], side.map(([x, y]) => [u.s + x, u.z + y]), { holes: [arch(u.s, u.z + 0.075, 0.026, 0.12)], bevel: 0.005 });
    b.block("cast", [u.s - 0.13, u.s + 0.13], [l - 0.055, l + 0.055], [u.z + 0.238, u.z + 0.2595], 0.004);
    b.turned("cast", [u.s, l - 0.062, u.z], [u.s, l + 0.062, u.z], [[0, 0.03], [0, 0.05], [0.12, 0.056], [0.88, 0.056], [1, 0.05], [1, 0.03]], 18).turned("bronze", [u.s, l - 0.068, u.z], [u.s, l + 0.068, u.z], [[0, 0.03], [0, 0.041], [1, 0.041], [1, 0.03]], 14);
    bolts(b, both.map((x) => [u.s + x * 0.095, l, u.z + 0.238]), [0, 0, -1], 0.011, true);
    if (l > 1.5) bolts(b, both.map((x) => [u.s + x * 0.075, l, u.z + 0.46]), [0, 0, 1], 0.011);
    b.pipe("brass", [[u.s - 0.045, l, u.z + 0.03], [u.s - 0.085, l, u.z + 0.05], [u.s - 0.085, l, u.z + 0.08]], 0.005, { bend: 0.02, n: 6 }); oiler(b, [u.s - 0.085, l, u.z + 0.075]);
  }
  // The arm that holds the pin of the idler, bolted to the post, and the eye of its rod.
  const { at: [is, iz], eye } = IDLER, face = u.s - 0.11;
  b.cut("cast", "l", [2.085, 2.11], [[is - 0.032, iz - 0.03], [is, iz - 0.042], [face, iz - 0.12], [face, iz + 0.075], [is, iz + 0.04], [is - 0.032, iz + 0.028]], { bevel: 0.004 }).block("cast", [face - 0.014, face], [2.05, 2.19], [iz - 0.14, iz + 0.1], 0.004);
  b.turned("cast", [is, 2.055, iz], [is, 2.135, iz], [[0, 0.018], [0, 0.034], [1, 0.034], [1, 0.018]], 14);
  bolts(b, [-0.105, 0.065].map((x) => [face - 0.014, 2.15, iz + x]), [-1, 0, 0], 0.012, true);
  b.ring("cast", eye, [1, 0, 0.75], 0.02, 0.006, 14, 6).rod("cast", [eye[0] - 0.02, eye[1], eye[2] - 0.022], [eye[0], eye[1], eye[2] - 0.022], 0.008, 0.008, 7);
  // --- The guard: sheet iron bent over the upper saw, edged with half round, ribs outside. ---
  const G = u.r + 0.055, gz = u.z + 0.1, g = [], at = (q, w) => [u.s + q * cos(w), gz + q * sin(w)];
  for (let i = 0; i <= 28; i++) g.push(at(G, -0.12 + ((PI + 0.24) * i) / 28));
  b.shade = 1;
  for (const l of [L - 0.028, L + 0.085]) b.pipe("iron", g.map(([s, y]) => [s, l, y]), 0.0075, { bend: 1e-5, n: 6 });
  b.studs("iron", Array.from({ length: 23 }, (_, i) => at(G - 0.022, -0.06 + ((PI + 0.12) * i) / 22)).map(([s, y]) => [s, L + 0.086, y]), [0, 1, 0], 0.0065, 0.5);
  for (const w of [0.42, 1.18, PI - 1.18, PI - 0.42]) {
    const [p, q] = [at(0.115, w), at(G - 0.008, w)];
    timber(b, "iron", [p[0], L + 0.09, p[1]], [q[0], L + 0.09, q[1]], 0.007, 0.032, [0, 1, 0]);
    b.studs("iron", [0.15, 0.3, 0.45].map((k) => { const [s, y] = at(k, w); return [s, L + 0.0935, y]; }), [0, 1, 0], 0.0065, 0.5);
    const mid = at(G + 0.003, w), t = [-sin(w), cos(w)];
    b.face("iron", ...[[-1, -0.028], [1, -0.028], [1, 0.085], [-1, 0.085]].map(([x, l]) => [mid[0] + t[0] * x * 0.016, L + l, mid[1] + t[1] * x * 0.016]));
  }
  // --- The splitter behind the saw keeps the cut open. It stands in a foot that slides. ---
  const k0 = saw.s + R + 0.04, foot = [k0 + 0.1, 0.16];
  b.cut("blade", "l", [BLADE - 0.0032, BLADE + 0.0032], [[k0 + 0.05, 0.22], [k0 + 0.16, 0.22], [k0 + 0.165, 0.7], [k0 + 0.15, 1.0], [k0 + 0.11, 1.11], [k0 + 0.07, 1.1], [k0 + 0.035, 0.94], [k0, 0.72], [k0 - 0.008, 0.52], [k0 + 0.01, 0.34]], { bevel: 0.0025, edge: "bright" });
  for (const x of both) b.cut("cast", "l", order(BLADE + x * 0.004, BLADE + x * 0.022), [[k0 + 0.02, 0.1], [k0 + 0.19, 0.1], [k0 + 0.185, 0.29], [k0 + 0.16, 0.325], [k0 + 0.06, 0.325], [k0 + 0.03, 0.29]], { bevel: 0.004 });
  bolts(b, [[k0 + 0.075, BLADE + 0.022, 0.27], [k0 + 0.14, BLADE + 0.022, 0.27], [k0 + 0.105, BLADE + 0.022, 0.18]], [0, 1, 0], 0.01, true);
  b.block("cast", [k0 - 0.02, k0 + 0.24], [L - 0.1, 1.06], [0.07, 0.1], 0.006).block("board", [k0 - 0.05, k0 + 0.27], [L - 0.14, 1.06], [0, 0.07], 0.01);
  bolts(b, both.map((x) => [foot[0] + x * 0.1, 1.01, 0.1]), [0, 0, 1], 0.011, true);
  // --- The guide: a pin of wood on each side of the plate, below the log, in a yoke. ---
  const G0 = 19.885, gy = 0.44;
  b.cut("cast", "z", [gy - 0.018, gy + 0.018], [[20.02, 1.075], [20.02, 1.165], [19.88, 1.1], [19.8, 1.06], [19.758, 0.99], [19.752, 0.83], [19.775, 0.782], [19.83, 0.768], [19.915, 0.768], [19.915, 0.806], [19.835, 0.812], [19.81, 0.85], [19.812, 0.97], [19.85, 1.03], [19.92, 1.045]], { bevel: 0.006 });
  b.block("cast", [19.998, 20.02], [1.07, 1.27], [0.29, 0.41], 0.005).cut("cast", "l", [1.11, 1.128], [[20.0, 0.3], [20.0, 0.43], [19.86, 0.43]], { bevel: 0.003 });
  bolts(b, [[19.998, 1.22, 0.32], [19.998, 1.22, 0.385]], [-1, 0, 0], 0.011, true);
  for (const x of both) {
    const l = x < 0 ? 0.787 : 1.058;
    b.turned("cast", [G0, l - 0.024, gy], [G0, l + 0.024, gy], [[0, 0.017], [0, 0.029], [1, 0.029], [1, 0.017]], 14);
    b.turned("ash", [G0, BLADE + x * 0.006, gy], [G0, l + x * 0.02, gy], [[0, 0.012], [0.04, 0.0145], [1, 0.0145]], 12, 1);
    b.rod("iron", [G0, l, gy + 0.026], [G0, l, gy + 0.05], 0.006, 0.006, 6).block("iron", [G0 - 0.014, G0 + 0.014], [l - 0.003, l + 0.003], [gy + 0.046, gy + 0.062], 0.002);
  }
  b.rod("bright", [G0, 1.07, gy], [G0, 1.4, gy], 0.008, 0.008, 8); knob(b, [G0, 1.4, gy], [0, 1, 0], 0.058);
  b.block("cast", [G0 - 0.012, G0 + 0.012], [1.29, 1.31], [0.0, gy + 0.014], 0.003).block("cast", [G0 - 0.035, G0 + 0.035], [1.265, 1.335], [0, 0.012], 0.003);
  return b;
}
const arch = (x, y, r, high) => [[x - r * 0.8, y], [x + r * 0.8, y], [x + r, y + high * 0.75], [x + r * 0.5, y + high], [x - r * 0.5, y + high], [x - r, y + high * 0.75]];

// ---------------------------------------------------------------------------
// The head saws. Teeth are inserted: each sits in a round socket with a shank that holds
// it, and before it lies a deep gullet for the dust. The top goes toward -x, so a tooth
// looks toward growing angles. k counts from its point, one for the next tooth.
const tooth = [[0, 0], [0.045, 0.3], [0.05, 0.62], [0.1, 0.9], [0.19, 1], [0.29, 0.93], [0.37, 0.72], [0.42, 0.5], [0.55, 0.3], [0.75, 0.17], [0.94, 0.045]];
export const STEPS = tooth.length;
export function sawTeeth(r, n, deep = r * 0.068) {
  const ring = [];
  for (let i = 0; i < n; i++) for (const [k, d] of tooth) { const a = ((i + k) * TAU) / n; ring.push([(r - d * deep) * cos(a), (r - d * deep) * sin(a)]); }
  return ring;
}
// The plate between two radii: ground across in rings, blued by heat here and there, and
// streaked with pitch. fast takes away what the eye cannot follow.
function plate(sh, r, from, to, fast) {
  const m = 60, rows = fast ? 5 : 14, was = sh.shade;
  const look = (q, w) => {
    const x = q / r, ring = 0.06 * sin(x * 24) + 0.045 * sin(x * 43 + 1) - 0.32 * max(0, 1 - (x - from / r) / 0.1) + 0.14 * max(0, (x - 0.82) / 0.18);
    const pitch = max(0, sin(w * 2 + 14 * x + 1.3 * sin(w * 3)) - 0.3) * max(0, sin(x * 31 + 2 * sin(w)) - 0.2) * 0.5 + 0.05 * sin(w * 5 + x * 4) + 0.04 * sin(w * 13 - x * 20);
    return clamp(0.88 + ring - pitch * (fast ? 0.25 : 1), 0.25, 1.4);
  };
  for (const x of both) for (let i = 0; i < rows; i++) for (let j = 0; j < m; j++) {
    const corner = (a, c) => { const q = mix(from, to, a / rows), w = (c * TAU) / m; sh.shade = look(q, w); sh.vertex([q * cos(w), x * 0.003, q * sin(w)], [0, x, 0], "blade"); };
    for (const [a, c] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) corner(a, c);
  }
  sh.shade = was;
}
// Collar, two lug pins, washer and nut on the side of the log.
export function collars(sh, r) {
  sh.turned("cast", [0, 0.003, 0], [0, 0.036, 0], [[0, r * 1.05], [0.35, r * 1.05], [0.6, r * 0.96], [0.62, r * 0.7], [1, r * 0.62], [1, 0]], 30);
  sh.turned("cast", [0, -0.003, 0], [0, -0.03, 0], [[0, r], [0.4, r], [0.62, r * 0.93], [0.7, r * 0.74], [1, r * 0.7], [1, 0]], 30);
  sh.turned("bright", [0, -0.0285, 0], [0, -0.0345, 0], [[0, r * 0.62], [0.8, r * 0.62], [1, r * 0.58]], 20, 3);
  sh.turned("cast", [0, -0.034, 0], [0, -0.062, 0], [[0, r * 0.46], [0.12, r * 0.49], [0.85, r * 0.49], [1, r * 0.42]], 6, 3).rod("bright", [0, -0.06, 0], [0, -0.076, 0], r * 0.27, r * 0.24, 14, 3);
  for (const x of both) sh.turned("bright", [x * r * 0.8, -0.012, 0], [x * r * 0.8, -0.03, 0], [[0, r * 0.12], [0.8, r * 0.12], [1, r * 0.09]], 10, 3);
}
export function sawStill(r, n, collar) {
  const t = inHall(), deep = r * 0.068, root = r - deep - 0.012, w = TAU / n;
  plate(t, r, collar, root, false);
  t.shade = 1.02;
  t.cut("blade", "l", [-0.003, 0.003], sawTeeth(r, n), { holes: [disc(0, 0, root, 60)], edge: "bright" });
  for (let i = 0; i < n; i++) {
    const p = (k, d) => { const a = (i + k) * w, q = r - d * deep; return [q * cos(a), q * sin(a)]; };
    // The shank, a sickle of spring steel, and the bit, which is wider than the plate.
    t.shade = 1.25;
    t.cut("bright", "l", [-0.0034, 0.0034], [p(0.055, 0.6), p(0.105, 0.9), p(0.19, 1), p(0.29, 0.93), p(0.37, 0.72), p(0.33, 1.02), p(0.2, 1.22), p(0.04, 1.12), p(-0.03, 0.75)]);
    t.shade = 1.1;
    t.cut("bright", "l", [-0.0039, 0.0039], [p(0.004, -0.02), p(0.046, 0.3), p(0.052, 0.62), p(-0.03, 0.75), p(-0.13, 0.42), p(-0.16, 0.12)], { bevel: 0.0006 });
  }
  t.shade = 1;
  collars(t, collar);
  return t;
}
export function sawFast(r, collar) {
  const k = inHall();
  plate(k, r, collar, r * 0.93, true);
  for (const x of both) { k.shade = 0.7; k.turned("blade", [0, x * 0.003, 0], [0, x * 0.0035, 0], [[0, r * 0.93], [1, r * 0.965]], 60); }
  k.shade = 1;
  collars(k, collar);
  return k;
}

// ---------------------------------------------------------------------------
// The stand before the sawyer: a bench of heavy timber. The levers rise through it from
// rocking shafts below, each beside a cast quadrant, and rods go down through the floor.
export const stand = { s: [18.12, 19.985], l: [1.66, 2.06], top: 0.74 };
export const PIVOT = 0.3;
// name: s, l, how far it leans (least and most), and whether its quadrant has notches.
export const levers = { load: [18.3, 1.93, [-0.22, 0.12]], dogs: [18.56, 1.8, [-0.24, 0.2], 1], back: [18.78, 1.8, [-0.12, 0.32]], set: [19.3, 1.8, [-0.22, 0.12], 1], upper: [19.93, 1.8, [-0.31, -0.13], 1] };
export function standTrim() {
  const b = inHall(), { s: [a, z], l: [c, d], top } = stand;
  planks(b, "board", [a, z], [c, d], [top - 0.05, top], 0.2);
  for (const s of [a + 0.09, z - 0.09]) for (const l of [c + 0.07, d - 0.07]) b.block("board", [s - 0.055, s + 0.055], [l - 0.055, l + 0.055], [0.05, top - 0.04], 0.012);
  for (const l of [c + 0.03, d - 0.03]) { b.shade = 0.9; b.block("board", [a, z], [l - 0.025, l + 0.025], [top - 0.17, top - 0.045], 0.01); }
  for (const s of [a + 0.09, z - 0.09]) { b.block("board", [s - 0.065, s + 0.065], [c - 0.02, d + 0.03], [0, 0.075], 0.014).block("board", [s - 0.045, s + 0.045], [c + 0.1, d - 0.1], [0.1, 0.2], 0.01); }
  b.shade = 1;
  // Two rails below, for the rocking shafts.
  for (const l of [1.8, 1.945]) b.block("board", [a + 0.05, z - 0.05], [l - 0.06, l + 0.06], [0.13, 0.222], 0.012);
  bolts(b, [a + 0.09, z - 0.09].map((s) => [s, d - 0.005, top - 0.11]), [0, 1, 0], 0.012);
  bolts(b, [a + 0.7, a + 1.3].map((s) => [s, d - 0.005, top - 0.11]), [0, 1, 0], 0.01);
  pegs(b, [a + 0.09, z - 0.09].flatMap((s) => both.map((x) => [s + x * 0.03, d - 0.015, 0.5 + 0.02 * x])), [0, 1, 0]);
  spikes(b, [a + 0.05, a + 0.5, a + 0.98, a + 1.36, z - 0.05].flatMap((s) => [c + 0.06, d - 0.05].map((l) => [s, l, top])));
  // Elbows and boots have rubbed the edge: a strip of iron nailed on it.
  b.block("worn", [a + 0.02, z - 0.02], [d - 0.012, d + 0.004], [top - 0.03, top + 0.003], 0.003);
  spikes(b, Array.from({ length: 8 }, (_, i) => [a + 0.12 + i * 0.235, d + 0.004, top - 0.014]), [0, 1, 0]);
  for (const [s, l, [lo, hi], notched] of Object.values(levers)) {
    quadrant(b, s, l, PIVOT, 0.55, [lo, hi], top, notched);
    // Bearings of its shaft, and the rod down through the floor.
    for (const x of both) { b.block("cast", order(s + x * 0.04, s + x * 0.064), [l - 0.038, l + 0.038], [0.22, 0.234], 0.003).cut("cast", "s", order(s + x * 0.043, s + x * 0.061), [[l - 0.03, 0.23], [l + 0.03, 0.23], [l + 0.026, 0.305], [l + 0.012, 0.324], [l - 0.012, 0.324], [l - 0.026, 0.305]], { bevel: 0.003 }); }
    b.rod("bright", [s - 0.075, l, PIVOT], [s + 0.075, l, PIVOT], 0.0115, 0.0115, 10);
    link(b, s, l - 0.115);
  }
  const [cs, cl] = [19.56, 1.97];
  for (const x of both) b.block("cast", [cs - 0.04, cs + 0.04], order(cl + x * 0.028, cl + x * 0.044), [0.22, 0.324], 0.006);
  b.rod("bright", [cs, cl - 0.055, PIVOT], [cs, cl + 0.055, PIVOT], 0.0125, 0.0125, 10);
  link(b, cs + 0.13, cl);
  // A stone and an oil can, for the teeth, a rag, and the sawyer's rule.
  b.block("stone", [18.98, 19.17], [1.95, 2.01], [top, top + 0.028], 0.006);
  const can = [19.8, 1.98, top];
  b.turned("copper", can, [can[0], can[1], can[2] + 0.13], [[0, 0.042], [0.04, 0.045], [0.08, 0.042], [0.38, 0.041], [0.42, 0.044], [0.46, 0.04], [0.62, 0.02], [0.7, 0.012], [1, 0.007]], 20, 1).pipe("copper", [[can[0], can[1], can[2] + 0.125], [can[0] + 0.03, can[1], can[2] + 0.16], [can[0] + 0.09, can[1], can[2] + 0.2]], 0.004, { bend: 0.03 }).pipe("copper", [[can[0] - 0.02, can[1], can[2] + 0.085], [can[0] - 0.07, can[1], can[2] + 0.09], [can[0] - 0.075, can[1], can[2] + 0.03], [can[0] - 0.041, can[1], can[2] + 0.02]], 0.0035, { bend: 0.03, n: 6 });
  return b;
}
// A cast quadrant beside a lever, on a foot, with a plate and a slot below the lever. A
// lean grows toward -l. pivot is the height of the lever's pin, q the radius of the rim.
export function quadrant(b, s, l, pivot, q, [lo, hi], top, notched) {
  const at = (r, w) => [l - r * sin(w), pivot + r * cos(w)], w0 = lo - 0.075, w1 = hi + 0.075, n = 14, k = s + 0.013, arc = [];
  for (let i = 0; i <= n; i++) {
    const w = mix(w0, w1, i / n), step = (w1 - w0) / n;
    if (notched && i < n && i % 2) { arc.push(at(q, w), at(q - 0.014, w + step * 0.1), at(q - 0.014, w + step * 0.8), at(q, w + step * 0.9)); } else arc.push(at(q, w));
  }
  const a = at(q - 0.04, w1)[0], c = at(q - 0.04, w0)[0], l0 = a + 0.016, l1 = c - 0.016;
  b.cut("cast", "s", [k, k + 0.011], [...arc, at(q - 0.04, w1), [a + 0.005, top], [a + 0.028, top], at(q - 0.038, mix(w1, w0, 0.18)), at(q - 0.036, (w0 + w1) / 2), at(q - 0.038, mix(w1, w0, 0.82)), [c - 0.028, top], [c - 0.005, top], at(q - 0.04, w0)], { bevel: 0.0025 });
  for (const y of [l0, l1]) { b.block("cast", [k + 0.008, k + 0.045], [y - 0.017, y + 0.017], [top, top + 0.01], 0.003); bolts(b, [[k + 0.028, y, top + 0.01]], [0, 0, 1], 0.0065, true); }
  if (pivot < top) b.block("iron", [s - 0.026, s + 0.012], [l0 - 0.025, l1 + 0.025], [top, top + 0.004], 0.001).box("soot", [s - 0.012, s + 0.01], [l0 - 0.01, l1 + 0.01], [top + 0.0036, top + 0.0045]);
}
// A rod from the arm of a lever, down through an iron plate in the floor.
function link(b, s, l) {
  b.rod("iron", [s, l, 0.0], [s, l, PIVOT + 0.075], 0.0075, 0.0075, 8).turned("cast", [s, l, PIVOT + 0.045], [s, l, PIVOT + 0.062], [[0, 0.015], [1, 0.015]], 6, 1).turned("cast", [s, l, PIVOT - 0.062], [s, l, PIVOT - 0.045], [[0, 0.015], [1, 0.015]], 6, 1);
  b.block("cast", [s - 0.045, s + 0.045], [l - 0.045, l + 0.045], [0, 0.008], 0.003).box("soot", [s - 0.016, s + 0.016], [l - 0.022, l + 0.022], [0.0075, 0.0085]);
}
// The moving part of a lever: a hub, a forged arm that tapers, a grip, and for some a
// latch with its rod and bolt. arm is the short one, to which the rod below is pinned.
export function leverShape(t, [s, l], long, axis, { grippy, paint, wide, back, z = PIVOT, q = 0.55 }) {
  const e = z + long, across = axis === "l", put = (x, y, h) => (across ? [s + x, l + y, h] : [s + y, l + x, h]); // x the way it swings
  const o = (x, h) => (across ? [s + x, h] : [l + x, h]), at = across ? l : s;
  t.cut("worn", axis, [at - 0.0065, at + 0.0065], [o(-wide * 1.25, z), o(wide * 1.25, z), o(wide, z + 0.1), o(wide * 0.62, e - 0.2), o(wide * 0.62, e - 0.16), o(-wide * 0.62, e - 0.16), o(-wide * 0.62, e - 0.2), o(-wide, z + 0.1)], { bevel: 0.0025 });
  t.turned("cast", put(0, -0.021, z), put(0, 0.021, z), [[0, 0.012], [0, 0.033], [0.12, 0.036], [0.88, 0.036], [1, 0.033], [1, 0.012]], 16);
  const way = across ? 1 : -1, arm = across ? 0.13 : 0.115;
  t.cut("cast", axis, [at - 0.006, at + 0.006], bar(o(0, z), o(way * arm, z), 0.022, 0.017, 6), { holes: [disc(...o(way * arm, z), 0.0085, 8)], bevel: 0.002 });
  t.turned("bronze", put(0, 0, e - 0.19), put(0, 0, e - 0.15), [[0, grippy * 0.72], [0.15, grippy * 0.95], [0.5, grippy * 0.9], [0.85, grippy * 1.02], [1, grippy * 0.96]], 14, 1);
  t.turned(paint, put(0, 0, e - 0.155), put(0, 0, e + 0.02), [[0, grippy * 0.8], [0.06, grippy * 0.92], [0.4, grippy * 1.08], [0.72, grippy * 0.94], [0.88, grippy * 1.12], [0.95, grippy * 1.02], [1, grippy * 0.6]], 16, 1).turned("bronze", put(0, 0, e + 0.0195), put(0, 0, e + 0.023), [[0, 0.007], [1, 0.005]], 8, 3);
  if (!back) return t;
  t.pipe("bright", [put(0.036, 0, e - 0.01), put(0.05, 0, e - 0.1), put(0.03, 0, e - 0.2), put(0.014, 0.0095, e - 0.21)], 0.0048, { bend: 0.035, n: 7 });
  t.rod("bright", put(0.014, 0.0095, e - 0.205), put(0.014, 0.0095, z + q + 0.015), 0.0042, 0.0042, 6, 0);
  t.block("cast", ...(across ? [[s + 0.006, s + 0.022], [l + 0.006, l + 0.026]] : [[s + 0.007, s + 0.025], [l + 0.006, l + 0.022]]), [z + q + 0.002, z + q + 0.032], 0.003);
  for (const h of [e - 0.26, z + q + 0.05]) t.block("cast", ...(across ? [[s - 0.004, s + 0.024], [l + 0.004, l + 0.017]] : [[s + 0.004, s + 0.017], [l - 0.004, l + 0.024]]), [h, h + 0.014], 0.002);
  return t;
}
// The drum of the feed: staves on cast ends, and the rope wound on it.
export function drumShape() {
  // Small enough to stay below the axles, which pass over it.
  const DRUM = 0.1, z = 0.17, sh = inHall([drumAt, ROPE, z]), at = (y) => [drumAt, ROPE + y, z];
  for (const x of both) {
    sh.turned("cast", at(x * 0.225), at(x * 0.262), [[0, DRUM - 0.03], [0, DRUM + 0.018], [0.3, DRUM + 0.024], [1, DRUM + 0.022], [1, DRUM - 0.012]], 28);
    sh.cut("cast", "l", order(ROPE + x * 0.235, ROPE + x * 0.25), disc(drumAt, z, DRUM - 0.008, 24), { holes: Array.from({ length: 5 }, (_, i) => { const w = (i * TAU) / 5; return disc(drumAt + 0.066 * cos(w), z + 0.066 * sin(w), 0.016, 9); }) });
    sh.turned("cast", at(x * 0.22), at(x * 0.272), [[0, 0.03], [0, 0.046], [1, 0.042], [1, 0.03]], 16);
  }
  for (let i = 0; i < 14; i++) { const w = (i * TAU) / 14, q = DRUM - 0.03; sh.shade = 0.8 + 0.4 * wild(i); timber(sh, "oak", [drumAt + q * cos(w), ROPE - 0.226, z + q * sin(w)], [drumAt + q * cos(w), ROPE + 0.226, z + q * sin(w)], 0.02, 0.036, [cos(w), 0, sin(w)]); }
  sh.shade = 1;
  sh.rod("worn", at(-0.42), at(0.42), 0.028, 0.028, 12);
  // Turns lie on it side by side, and their ends go through the staves.
  sh.pipe("rope", Array.from({ length: 13 * 12 + 1 }, (_, i) => { const w = (i * TAU) / 12; return [drumAt + (DRUM - 0.007) * cos(w), ROPE - 0.18 + (0.36 * i) / 156, z + (DRUM - 0.007) * sin(w)]; }), 0.0133, { bend: 1e-5, n: 5 });
  return sh;
}
export function sheaveShape(s) {
  const h = inHall([s, HAUL, 0.2]), o = (y) => [s, HAUL + y, 0.2];
  for (const x of both) h.turned("cast", o(x * 0.03), o(x * 0.008), [[0, 0.076], [0, 0.112], [0.3, 0.112], [1, 0.09]], 28);
  h.turned("bright", o(-0.0084), o(0.0084), [[0, 0.09], [0.5, 0.087], [1, 0.09]], 28);
  h.cut("cast", "l", [HAUL - 0.01, HAUL + 0.01], disc(s, 0.2, 0.084, 24), { holes: Array.from({ length: 5 }, (_, i) => disc(s + 0.054 * cos((i * TAU) / 5), 0.2 + 0.054 * sin((i * TAU) / 5), 0.017, 8)) });
  return h.turned("cast", o(-0.034), o(0.034), [[0, 0], [0, 0.03], [1, 0.03], [1, 0]], 14).rod("bright", o(-0.098), o(0.098), 0.015, 0.015, 10);
}
// The idler that tightens the belt of the upper saw: a frame of ash that hangs from a pin,
// with a roller below. A rod takes it to the bench of the sawyer, through an eye there.
export const IDLER = { at: [20.42, 1.62], roll: [0.204, -0.461], pin: [0.245, -0.535], eye: [19.995, 1.91, 0.69] };
export function idlerShape(l) {
  const { at: [s, z], roll: [x, y], pin: [u, v] } = IDLER, sh = inHall([s, 0, z]), n = hypot(u, v), out = l + 0.12;
  for (const k of both) {
    const f = l + k * 0.12, way = [u / n, 0, v / n], p = (q) => [s + way[0] * q, f, z + way[2] * q];
    timber(sh, "ash", p(-0.07), p(n + 0.05), 0.034, 0.07);
    for (const q of [0, hypot(x, y)]) { timber(sh, "cast", out3(p(q - 0.045), [0, k, 0], 0.019), out3(p(q + 0.045), [0, k, 0], 0.019), 0.006, 0.058); bolts(sh, [out3(p(q), [0, k, 0], 0.022)], [0, k, 0], 0.012); }
  }
  const mid = (q) => [s + (x * q) / hypot(x, y), 0, z + (y * q) / hypot(x, y)], c = mid(0.25);
  sh.rod("ash", [c[0], l - 0.1, c[2]], [c[0], l + 0.1, c[2]], 0.017, 0.017, 10, 0);
  sh.turned("worn", [s + x, l - 0.075, z + y], [s + x, l + 0.075, z + y], [[0, 0.046], [0, 0.0615], [0.5, 0.0635], [1, 0.0615], [1, 0.046]], 26).turned("cast", [s + x, l - 0.066, z + y], [s + x, l + 0.066, z + y], [[0, 0], [0, 0.047], [1, 0.047], [1, 0]], 20);
  sh.rod("bright", [s + x, l - 0.105, z + y], [s + x, l + 0.105, z + y], 0.013, 0.013, 9).rod("worn", [s, l - 0.16, z], [s, 2.12, z], 0.017, 0.017, 10);
  return sh.rod("bright", [s + u, out, z + v], [s + u, out + 0.055, z + v], 0.008, 0.008, 8);
}
// Drawn from its pin toward the eye, which lies toward -s.
export function idlerRodShape() {
  const sh = inHall();
  return sh.rod("iron", [-0.68, 0, 0], [-0.02, 0, 0], 0.0075, 0.0075, 8).turned("cast", [0, -0.012, 0], [0, 0.012, 0], [[0, 0.0085], [0, 0.02], [1, 0.02], [1, 0.0085]], 14).turned("bronze", [-0.71, 0, 0], [-0.665, 0, 0], [[0, 0.007], [0.3, 0.016], [0.8, 0.017], [1, 0.009]], 10, 1);
}
