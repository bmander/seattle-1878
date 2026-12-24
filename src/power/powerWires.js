import * as T from "three";
import { UP, board, boiler, cross, dynamos, house, inner, lamps, lanterns, offices, panels, posts, roomOf } from "./powerPlan.js";
import { EARTH, PILOT, RACK, cleat, feederStud, lightStuds, studs } from "./powerBoard.js";
import { trusses } from "./powerWalls.js";
import { about, bench, both, order } from "../mill/millParts.js";
// The wires of the power house and what hangs on them. Three cables go from each dynamo up
// a board to the ceiling and over to the switchboard: one to the bus, one to the earth, and
// the equalizer. Two feeders leave the board, climb to the roof along the wall on Pine
// Street and go out over the front doors to Fifth. The lamps burn five in a row across the
// 500 volts, as was common in houses that had no other current. All of it is an estimate.
const { PI, cos, sin, min, max, abs, sign, round, floor, hypot } = Math;
const JOIST = house.joists, LOW = 2.885; // under the joists, and under the beams
const wayOf = (d) => Math.sign(d.commutator - d.body);
// Where the cables of a dynamo go up behind it: from its middle, x and y as in powerDynamos.js.
export const riser = { x: 0.76, y: [-0.1, -0.2, -0.3], z: 1.62 };
const THICK = 0.012, HIGH = JOIST - 0.045, FEED = JOIST - 0.105, LAMPS = JOIST - 0.012;
const WALL = -8.725, OUT = 7.79; // the feeders on the wall of Pine Street, and their height over the car floor
const CLIMB = 54.75; // between two joists, and clear of the counter in the store above

// --- Straight wire from corner to corner, with porcelain. ---
function wire(b, paint, points, r, { n = 6, bend = 0 } = {}) {
  if (bend) return b.pipe(paint, points, r, { n, bend });
  for (let i = 1; i < points.length; i++) if (hypot(...points[i].map((x, k) => x - points[i - 1][k])) > 1e-4) b.rod(paint, points[i - 1], points[i], r, r, n, 0);
  return b;
}
// A run across the house, that ducks under the two beams on its way.
function under(s, l0, l1, z, low = LOW) {
  const way = sign(l1 - l0), out = [[s, l0, z]];
  for (const b of way > 0 ? [-1, 1] : [1, -1]) {
    const beam = posts.l[b > 0 ? 1 : 0], a = beam - way * 0.215, c = beam + way * 0.215;
    if ((a - l0) * way > 0 && (l1 - c) * way > 0) out.push([s, a, z], [s, a, low], [s, c, low], [s, c, z]);
  }
  return [...out, [s, l1, z]];
}
// Small porcelain cleats along a level wire, on the wood above it.
function cleats(b, points, step = 1.25, r = 0.0035) {
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1], points[i]], long = hypot(q[0] - p[0], q[1] - p[1]);
    if (abs(q[2] - p[2]) > 0.01 || long < 0.35) continue;
    const n = max(1, round(long / step)), along = abs(q[0] - p[0]) > abs(q[1] - p[1]);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, s = p[0] + (q[0] - p[0]) * t, l = p[1] + (q[1] - p[1]) * t; b.box("porcelain", about(s, along ? 0.011 : 0.022), about(l, along ? 0.022 : 0.011), [p[2] - r - 0.006, p[2] + r + 0.007]); }
  }
}

// --- The heavy cables. ---
function cables() {
  const b = bench([0, 0, 0], 4);
  for (const d of dynamos) {
    const dir = wayOf(d), s = d.s + riser.x, ls = riser.y.map((y) => d.body + dir * y), mid = ls[1];
    // The board they climb: two planks on a batten, from the floor to the joists.
    for (const k of both) { b.shade = 0.8 + 0.1 * sin(d.n * 3 + k); b.block("fir", [s + 0.03, s + 0.056], order(mid + k * 0.002, mid + k * 0.17), [0, JOIST], 0.003); }
    b.shade = 0.75;
    for (const z of [0.5, 1.55, 2.6]) b.block("fir", [s + 0.056, s + 0.082], about(mid, 0.165), about(z, 0.045), 0.003);
    b.shade = 1;
    for (const z of [1.74, 2.36, 2.98]) for (const l of ls) cleat(b, [s, l, z], "s", 1, THICK);
    // From the inner cable to the outer one they turn toward the board farther and farther east, so
    // that none has to cross another.
    const order3 = [0, 1, 2].sort((i, j) => abs(ls[i]) - abs(ls[j])), inner3 = 3 - abs(d.n - (d.way > 0 ? 1 : 6)) - 1; // 0 for the dynamos next to the middle
    order3.forEach((i, rank) => {
      const l = ls[i], to = studs[d.n - 1][i], cs = RACK.s + 0.11 + inner3 * 0.115 + rank * 0.036, r = i === 1 ? 0.0095 : THICK;
      const path = [[s, l, riser.z], [s, l, HIGH], ...under(cs, l, to, HIGH), [cs, to, RACK.z + 0.13], [RACK.s, to, RACK.z + 0.07], [RACK.s, to, 1.4 - 0.03 * rank], [RACK.s - 0.12, to, 1.215], [board.s + 0.075, to, 1.215]];
      b.pipe("rubber", path, r, { bend: 0.055, n: 5 });
      for (let x = s + 0.7; x < cs - 0.3; x += 1.37) cleat(b, [x, l, HIGH], "z", 1, r, "s");
      const way = sign(to - l);
      for (let y = l + way * 0.4; (to - y) * way > 0.2; y += way * 1.2) if (abs(abs(y) - posts.l[1]) > 0.3) cleat(b, [cs, y, HIGH], "z", 1, r, "l");
      // A lug on the stud.
      b.block("copper", [board.s + 0.066, board.s + 0.082], about(to, 0.014), [1.2, 1.245], 0.002);
    });
  }
  return b;
}
// The two feeders, and the way of the wires of the upper lamps beside them.
function feeders() {
  const b = bench([0, 0, 0], 4), west = 0.16;
  feederStud.forEach(([s, l, z], i) => {
    const over = board.s + 0.12 + i * 0.06, cs = CLIMB + i * 0.06, turn = -8.25 - i * 0.07, wall = WALL, up = OUT - i * 0.09, r = 0.0145;
    b.pipe("rubber", [[s, l, z + 0.04], [s + 0.02, l, z + 0.2], [over, l, 2.3], ...under(over, l, turn, FEED, LOW - 0.005).map((p, k) => (k ? p : [over, l, FEED])), [cs, turn, FEED], [cs, wall, FEED], [cs, wall, up], [west, wall, up]], r, { bend: 0.09, n: 7 });
    for (let y = l - 0.35; y > turn + 0.1; y -= 1.3) if (abs(abs(y) - posts.l[1]) > 0.35) { b.turned("porcelain", [over, y, FEED - 0.02], [over, y, FEED + 0.105], [[0, 0.018], [0.15, 0.027], [0.3, 0.02], [0.45, 0.028], [1, 0.026]], 10, 1); }
    // Through the floor, and later through walls, in tubes of porcelain.
    b.turned("porcelain", [cs, wall, JOIST + 0.16], [cs, wall, UP + 0.12], [[0, r + 0.012], [0.9, r + 0.012], [0.91, r + 0.02], [1, r + 0.018]], 10, 1);
    for (const z of [UP + 1.1, UP + 2.5, UP + 3.7]) knob(b, [cs, wall, z], r, i);
    for (let x = cs - 1.1; x > 0.8; x -= 2.05) knob(b, [x, wall, up], r, i);
    b.turned("porcelain", [cross.windows - 0.13, wall, up], [cross.windows + 0.13, wall, up], [[0, r + 0.014], [0.08, r + 0.02], [0.12, r + 0.01], [0.88, r + 0.01], [0.92, r + 0.02], [1, r + 0.014]], 10, 1);
    b.turned("porcelain", [inner.s[0] + 0.05, wall, up], [west - 0.02, wall, up], [[0, r + 0.02], [0.12, r + 0.026], [0.16, r + 0.012], [1, r + 0.012]], 12, 1);
  });
  return b;
}
// A knob of porcelain on the wall of Pine Street, with a tie of wire round it.
function knob(b, [s, l, z], r) {
  b.turned("porcelain", [s, inner.l[0], z], [s, l + r + 0.012, z], [[0, 0.03], [0.35, 0.03], [0.55, 0.02], [0.7, 0.022], [0.82, 0.03], [1, 0.022]], 10, 3);
}

// --- The lamps, and what they hang from. ---
// The ceiling over a lamp, or the tie beams of the roof between which a plank is laid for it.
const TIE = 8.17, WEST = inner.s[0], EAST = cross.fire[0];
const ceiling = ([s, l, z]) => { const room = roomOf(s, l, z); return room === 1 || room === 3 ? JOIST : room >= 5 && room <= 7 ? UP + offices.high : null; };
const spans = [WEST, ...trusses.filter((s) => s < EAST), EAST], fires = [cross.fire[1], ...trusses.filter((s) => s > EAST), inner.s[1]];
const between = (s) => { const list = s > EAST ? fires : spans, i = list.findIndex((x) => x > s); return [list[max(0, i - 1)], list[max(1, i)]]; };
const isTie = (s) => trusses.some((x) => abs(x - s) < 0.01);
function hangings() {
  const b = bench([0, 0, 0], 4), cord = (s, l, from, z) => {
    b.rod("rubber", [s, l, z + 0.13], [s, l, from], 0.0028, 0.0028, 5, 0);
    b.turned("porcelain", [s, l, from], [s, l, from - 0.03], [[0, 0.034], [0.35, 0.034], [0.6, 0.026], [1, 0.01]], 12, 3);
  };
  for (const [s, l, z] of lamps) {
    const top = ceiling([s, l, z]);
    if (top) { cord(s, l, top, z); continue; }
    if (s > EAST && s < 65) {
      // From the fire wall, on an arm of pipe with a stay.
      const w = cross.fire[1], up = z + 0.62;
      b.pipe("iron", [[w, l, up], [s - 0.02, l, up], [s, l, up - 0.05]], 0.011, { bend: 0.04, n: 7 }).rod("iron", [w, l, up + 0.3], [s - 0.12, l, up + 0.01], 0.006, 0.006, 6, 0);
      for (const q of [up, up + 0.3]) b.turned("cast", [w, l, q], [w + 0.022, l, q], [[0, 0.045], [0.5, 0.045], [1, 0.018]], 12, 3);
      cord(s, l, up - 0.05, z);
      continue;
    }
    // A plank from tie to tie, unless the lamp hangs under a beam itself.
    const near = trusses.find((x) => abs(x - s) < 0.13);
    if (!near) {
      const [a, c] = between(s), ends = [isTie(a) ? a - 0.12 : a, isTie(c) ? c + 0.12 : c];
      b.shade = 0.85; b.block("fir", ends, about(l, 0.075), [TIE - 0.03, TIE - 0.001], 0.004); b.shade = 1;
      for (const e of [a, c]) if (!isTie(e)) b.block("fir", e === a ? [e, e + 0.05] : [e - 0.05, e], about(l, 0.12), [TIE - 0.13, TIE - 0.031], 0.004);
    }
    cord(s, l, near ? TIE : TIE - 0.03, z);
  }
  return b;
}
// The circuits: which five of the list burn in a row.
export const circuits = [[5, 3, 0, 1, 2], [4, 7, 8, 9, 6], [14, 13, 12, 11, 10], [15, 16, 17], [25, 24, 21, 20, 19], [26, 27, 18, 23, 22]];
function lampWires() {
  const b = bench([0, 0, 0], 4), r = 0.0035, run = (points, from = LAMPS) => { wire(b, "rubber", points, r, { n: 5 }); cleats(b, points); return from; };
  // From lamp to lamp under a ceiling: along the house, then across it, beside each lamp a hand's breadth.
  const go = ([s0, l0], [s1, l1], z, low) => (abs(l1 - l0) < 0.01 ? [[s0, l0, z], [s1, l1, z]] : [[s0, l0, z], [s1, l0, z], ...under(s1, l0, l1, z, low).slice(1)]);
  const spot = (i) => lamps[i], home = lightStuds.map(([s, l]) => [s, l]);
  for (const [s, l, z] of lightStuds) wire(b, "rubber", [[board.s + 0.03, l, z], [s, l, z], [s, l, LAMPS]], r, { n: 5 });
  // The engine room, both rows begin and end at the board.
  circuits.slice(0, 2).forEach((list, c) => {
    const lane = 0.03 * (c + 1);
    let at = [home[0][0], home[0][1]];
    list.forEach((i, k) => { const [s, l] = spot(i); run(go(at, [s - 0.02 + 0.0 * k, l], LAMPS - 0.0002 * k, LOW + 0.012)); at = [s + 0.02, l]; });
    const [hs, hl] = home[1];
    run([[at[0], at[1], LAMPS], ...under(at[0], at[1], hl - lane, LAMPS, LOW + 0.012).slice(1), [hs, hl - lane, LAMPS], [hs, hl, LAMPS]]);
  });
  // Through the wall to the smithy. There are only three lamps in that row, and two coils
  // of iron wire do the work of the others.
  const wall = cross.smithy, hole = (s0, s1, l, z) => b.turned("porcelain", [s0 - 0.03, l, z], [s1 + 0.03, l, z], [[0, 0.013], [1, 0.013]], 8, 1);
  for (const y of [0.0, 0.16]) { run([[home[0][0], home[0][1], LAMPS], [home[0][0], y + 0.03, LAMPS], [wall + 0.12, y + 0.03, LAMPS]].map((p, k) => (k && home[0][1] < 0 ? p : p))); run([[wall + 0.12, y + 0.03, LAMPS], [y ? 10.7 : 33.0, y + 0.03, LAMPS]]); hole(wall - 0.12, wall + 0.12, y + 0.03, LAMPS); }
  run([[33.0, 0.03, LAMPS], [22.0, 0.03, LAMPS], [11.0, 0.03, LAMPS]]);
  b.block("slate", [37.735, 37.78], about(-1, 0.16), about(2.72, 0.1), 0.004);
  for (const k of both) { b.turned("rust", [37.7, -1 + k * 0.06, 2.655], [37.7, -1 + k * 0.06, 2.785], Array.from({ length: 8 }, (_, i) => [[(i + 0.05) / 8, 0.02], [(i + 0.5) / 8, 0.027]]).flat(), 10); for (const z of [2.645, 2.795]) b.turned("porcelain", [37.735, -1 + k * 0.06, z], [37.675, -1 + k * 0.06, z], [[0, 0.018], [1, 0.014]], 8, 1); }
  wire(b, "rubber", [[37.7, -0.94, 2.8], [37.7, -0.94, LAMPS], [37.7, 0.03, LAMPS]], r, { n: 5 }); wire(b, "rubber", [[37.7, -1.06, 2.8], [37.7, -1.06, LAMPS - 0.02], [37.7, 0.19, LAMPS - 0.02]], r, { n: 5 });
  // Up beside the feeders to the roof, and along under the ties.
  const climb = CLIMB + 0.17, high = TIE - 0.02;
  for (const [k, l] of [[0, home[0][1]], [1, home[1][1]]]) { const s = climb + k * 0.03; run([[home[k][0], l, LAMPS], [s, l, LAMPS], ...under(s, l, WALL, LAMPS, LOW + 0.012).slice(1), [s, WALL, high]]); b.turned("porcelain", [s, WALL, JOIST + 0.16], [s, WALL, UP + 0.08], [[0, 0.011], [1, 0.011]], 8, 1); for (let z = UP + 0.6; z < 8; z += 1.1) b.box("porcelain", about(s, 0.02), [inner.l[0], WALL + 0.01], about(z, 0.011)); }
  // Beside the middle of a tie, where the rods and straps of the truss come through.
  const tie = 53.85, beside = (points) => points.map(([s, l, z]) => [isTie(s) ? s + 0.1 : s, l, z]), open = (list) => { const points = beside(list); wire(b, "rubber", points, r, { n: 5 }); for (let i = 1; i < points.length; i++) { const [p, q] = [points[i - 1], points[i]], [a, c] = order(p[0], q[0]); if (c - a > 0.3) for (const x of trusses) if (x > a - 0.05 && x < c + 0.05) b.box("porcelain", about(x, 0.012), about(p[1], 0.022), [p[2] - 0.011, TIE]); if (abs(q[1] - p[1]) > 1) { const n = round(abs(q[1] - p[1]) / 1.2); for (let k = 0; k < n; k++) b.box("porcelain", about(p[0], 0.022), about(p[1] + ((q[1] - p[1]) * (k + 0.5)) / n, 0.012), [p[2] - 0.011, TIE]); } } };
  // The shop and the car house.
  open([[climb, WALL, high], [climb, WALL + 0.3, high], [tie, WALL + 0.3, high], [tie, 1.5, high], [51.5, 1.5, high], [43.5, 1.5, high], [37.45, 1.5, high], [37.45, 0.07, high], [33.0, 0.07, high], [29.25, 0.07, high], [29.25, 2.4, high], [15.0, 2.4, high]]);
  open([[15.0, 2.4, high], [15.0, 2.62, high], [37.45, 2.62, high], [54.0, 2.62, high], [54.0, WALL + 0.34, high], [climb + 0.03, WALL + 0.34, high], [climb + 0.03, WALL, high]]);
  // The rooms: first the two at the fire wall, then along Pine Street to the offices, and the first car lamp.
  const [corner, landing, west, desk, front] = [26, 27, 18, 23, 22].map(spot), roof = UP + offices.high;
  open([[climb, WALL + 0.38, high], [57.95, WALL + 0.38, high], [57.95, landing[1], high], [landing[0], landing[1], high]]);
  for (const [s, l] of [[58.05, corner[1]], [landing[0], landing[1]]]) for (const k of [0, 0.03]) b.rod("rubber", [s, l + k, high], [s, l + k, roof], r, r, 5, 0);
  open([[landing[0], landing[1], high], [57.95, landing[1] + 0.1, high], [57.95, WALL + 0.42, high], [8.75, WALL + 0.42, high], [8.75, west[1], high], [west[0], west[1], high]]);
  open([[west[0], west[1], high], [4.65, west[1], high], [4.65, -5.55, high]]);
  wire(b, "rubber", [[4.75, -5.55, high], [4.75, -5.55, roof + 0.02], [4.75, front[1], roof + 0.02], [4.75, front[1], roof - 0.012]], r, { n: 5 });
  run([[4.75, front[1], roof - 0.012], [front[0], front[1], roof - 0.012]]); run([[front[0], front[1] + 0.03, roof - 0.012], [desk[0], desk[1] + 0.03, roof - 0.012]]);
  wire(b, "rubber", [[desk[0], desk[1], roof - 0.012], [desk[0], -8.2, roof - 0.012], [desk[0], -8.2, high]], r, { n: 5 });
  open([[desk[0], -8.2, high], [climb + 0.03, -8.2, high], [climb + 0.03, WALL, high]]);
  // The boiler house: through the fire wall, by the two arms, up the wall and out over the fires.
  const fire = cross.fire, z = JOIST - 0.1, face = fire[1] + 0.02;
  for (const [k, l] of [[0, 2.6], [1, 2.75]]) { run([[home[k][0], home[k][1], LAMPS], [home[k][0] + 0.35, home[k][1], LAMPS], ...under(home[k][0] + 0.35, home[k][1], l, LAMPS, LOW + 0.012).slice(1), [fire[0] - 0.04, l, LAMPS], [fire[0] - 0.04, l, z]]); hole(fire[0], fire[1], l, z); }
  const [a, c] = [spot(14), spot(13)], arm = a[2] + 0.62;
  wire(b, "rubber", [[face, 2.6, z], [face, 2.6, arm + 0.02], [face, a[1], arm + 0.02], [a[0], a[1], arm + 0.018]], r, { n: 5 });
  wire(b, "rubber", [[a[0], a[1] - 0.02, arm + 0.018], [face, a[1] - 0.02, arm + 0.02], [face, c[1], arm + 0.02], [c[0], c[1], arm + 0.018]], r, { n: 5 });
  wire(b, "rubber", [[c[0], c[1] - 0.02, arm + 0.018], [face, c[1] - 0.02, arm + 0.02], [face, -6.6, arm + 0.02], [face, -6.6, high]], r, { n: 5 });
  for (let y = 2.9; y > -6.4; y -= 1.15) b.box("porcelain", [fire[1], face + 0.012], about(y, 0.012), about(arm + 0.02, 0.022));
  for (let y = arm + 0.8; y < 8; y += 1.15) for (const l of [-6.6, 2.75]) b.box("porcelain", [fire[1], face + 0.012], about(l, 0.022), about(y, 0.012));
  open([[face, -6.6, high], [75.0, -6.6, high]]);
  open([[74.98, -6.6, high], [73.75, -6.55, high], [73.75, -1.2, high], [75.0, -1.2, high]]);
  open([[75.0, -1.15, high], [73.75, -1.15, high], [73.75, 4.6, high], [75.0, 4.6, high]]);
  open([[75.0, 4.65, high], [70.05, 4.65, high], [70.05, 2.75, high], [face, 2.75, high]]);
  wire(b, "rubber", [[face, 2.75, high], [face, 2.75, z]], r, { n: 5 });
  return b;
}
// One lamp: a socket with its key, a shade of tin. The light is at its zero.
function fixture() {
  const b = bench([0, 0, 0], 6), p = (z) => [0, 0, z];
  b.turned("brass", p(0.047), p(0.135), [[0, 0.0165], [0.36, 0.0175], [0.4, 0.021], [0.52, 0.021], [0.56, 0.0185], [0.82, 0.0165], [1, 0.005]], 10, 1);
  b.rod("brass", [0, 0.015, 0.088], [0, 0.034, 0.088], 0.003, 0.003, 6).block("rubber", about(0, 0.0095), [0.034, 0.039], about(0.088, 0.006), 0.002);
  // Green outside, white within.
  const cone = [[0, 0.021], [0.12, 0.027], [0.3, 0.05], [1, 0.166]];
  b.turned("green", p(0.108), p(0.03), cone, 20);
  b.shade = 1.5;
  b.turned("cream", p(0.1055), p(0.0275), cone.map(([k, r]) => [k, r - 0.0012]), 20);
  b.shade = 1;
  return b;
}
const PEAR = [[0, 0.013], [0.12, 0.0135], [0.24, 0.02], [0.42, 0.029], [0.6, 0.0315], [0.78, 0.0275], [0.92, 0.0165], [0.985, 0.006], [1, 0.0015]];
const pear = () => bench([0, 0, 0], 8).turned("white", [0, 0, 0.05], [0, 0, -0.078], PEAR, 10);
// The brass foot of the small lamps on the board, that stand up from their brackets.
function sockets() {
  const b = bench([0, 0, 0], 6);
  for (const [s, l, z] of small()) {
    b.pipe("brass", [[board.s, l, z - 0.075], [s, l, z - 0.075], [s, l, z - 0.045]], 0.0055, { bend: 0.02, n: 7 }).turned("brass", [board.s, l, z - 0.075], [board.s - 0.01, l, z - 0.075], [[0, 0.018], [0.6, 0.016], [1, 0.007]], 12, 3);
    b.turned("brass", [s, l, z - 0.066], [s, l, z - 0.03], [[0, 0.007], [0.2, 0.013], [0.9, 0.014], [1, 0.0125]], 12, 1);
  }
  return b;
}
const small = () => [...panels.slice(0, 6).map((l) => [PILOT[0], l, PILOT[1]]), ...EARTH];

// --- A kerosene lantern of the common kind: two tubes that lead warm air back to the flame. ---
function lantern() {
  const b = bench([0, 0, 0], 6), p = (z) => [0, 0, z];
  b.shade = 0.75;
  b.turned("tin", p(-0.145), p(-0.055), [[0, 0.076], [0.6, 0.076], [0.8, 0.062], [1, 0.034]], 14, 1).turned("tin", p(-0.056), p(-0.03), [[0, 0.036], [0.5, 0.042], [1, 0.012]], 10, 3);
  b.turned("tin", p(0.104), p(0.175), [[0, 0.046], [0.3, 0.046], [0.5, 0.026], [0.74, 0.03], [0.84, 0.036], [1, 0.012]], 12, 1);
  b.rod("tin", [0.058, 0.045, -0.095], [0.064, 0.049, -0.095], 0.012, 0.012, 9);
  for (const k of both) {
    b.pipe("tin", [[0, k * 0.06, -0.085], [0, k * 0.1, -0.07], [0, k * 0.1, 0.09], [0, k * 0.07, 0.15], [0, k * 0.022, 0.158]], 0.0075, { bend: 0.012, n: 5 });
    // Wires that guard the glass, and the bail.
    b.ring("iron", p(0.012 + k * 0.03), [0, 0, 1], 0.063, 0.0016, 14, 3);
    for (let i = 1; i <= 5; i++) { const q = (j) => { const w = (j * PI) / 10; return [0, k * 0.105 * cos(w), 0.075 + 0.2 * sin(w)]; }; b.rod("iron", q(i - 1), q(i), 0.0022, 0.0022, 4, 0); }
  }
  return b;
}
const HANG = 0.275; // from the flame to the top of the bail
const chimney = () => bench([0, 0, 0], 8).turned("white", [0, 0, -0.045], [0, 0, 0.108], [[0, 0.034], [0.2, 0.05], [0.42, 0.054], [0.7, 0.046], [1, 0.036]], 14);
// What each of them hangs from.
function hooks() {
  const b = bench([0, 0, 0], 5), hook = (s, l, z) => b.pipe("iron", [[s, l, z + 0.05], [s, l, z + 0.02], [s, l + 0.012, z - 0.006], [s, l - 0.012, z - 0.006], [s, l - 0.014, z + 0.012]], 0.0032, { bend: 0.01, n: 5 });
  const plate = (s0, way, l, z) => { b.block("iron", order(s0, s0 + way * 0.008), about(l, 0.022), about(z, 0.07), 0.002); b.studs("worn", both.map((k) => [s0 + way * 0.008, l, z + k * 0.05]), [way, 0, 0], 0.008); };
  for (const [s, l, z] of lanterns) {
    const top = z + HANG;
    hook(s, l, top);
    if (s < 3) {
      // Over the car starter's place, on an arm from the front wall with a brace of round iron.
      const w = inner.s[0];
      plate(w, 1, l, top + 0.055); plate(w, 1, l, top - 0.4);
      b.block("iron", [w, s + 0.03], about(l, 0.006), [top + 0.045, top + 0.07], 0.002).pipe("iron", [[w + 0.004, l, top - 0.4], [w + 0.55, l, top - 0.16], [s - 0.5, l, top + 0.045]], 0.008, { bend: 0.5, n: 6 });
    } else if (s > 73) {
      // From the front of the breeching.
      const w = boiler.flue.s[1], up = max(top + 0.07, boiler.flue.z[0] + 0.12);
      plate(w, 1, l, up); b.block("iron", [w, s + 0.02], about(l, 0.012), about(up, 0.004), 0.0015);
      b.rod("iron", [s, l, up], [s, l, top + 0.045], 0.0035, 0.0035, 5);
    } else if (s > cross.fire[1]) {
      // On a bracket at the south wall of the boiler house.
      const y = inner.l[0], up = top + 0.055;
      b.block("iron", about(s, 0.022), [y, y + 0.008], about(up - 0.06, 0.12), 0.002).block("iron", about(s, 0.012), [y, l + 0.03], about(up, 0.004), 0.0015);
      b.rod("iron", [s, y + 0.004, up - 0.16], [s, l - 0.12, up - 0.004], 0.005, 0.005, 6).rod("iron", [s, l, up], [s, l, top + 0.045], 0.0035, 0.0035, 5);
    } else if (abs(s - board.s) < 1 && l > 2 && l < 3) {
      // On the end of the switchboard.
      const y = board.l[1] + 0.063, up = top + 0.06;
      b.block("iron", about(board.s + 0.02, 0.022), [y, y + 0.006], about(up - 0.04, 0.09), 0.002);
      b.pipe("iron", [[board.s + 0.02, y + 0.004, up], [board.s + 0.02, l - 0.1, up], [s, l, up]], 0.0065, { bend: 0.06, n: 6 }).rod("iron", [board.s + 0.02, y + 0.004, up - 0.11], [board.s + 0.02, l - 0.12, up - 0.004], 0.005, 0.005, 6);
      b.rod("iron", [s, l, up], [s, l, top + 0.045], 0.0035, 0.0035, 5);
    } else {
      // A long hook from the joists, or from the beam where there is one.
      const beam = posts.l.some((y) => abs(y - l) < 0.15), up = z > UP ? UP + offices.high : beam ? house.beams : JOIST;
      b.rod("iron", [s, l, up], [s, l, top + 0.045], 0.0035, 0.0035, 5).turned("iron", [s, l, up], [s, l, up - 0.008], [[0, 0.014], [1, 0.012]], 8, 3);
    }
  }
  return b;
}

// --- What shines: a loop of carbon in each bulb, the flames, and a little glow round both. ---
// aim holds the corner and the size of a glow, and the number of the lamp's level.
const LEVELS = 10; // 0 the lamps of the house, 1 to 6 the pilots, 7 and 8 the lamps to the earth, 9 the oil
function shining() {
  const pos = [], aim = [];
  const halo = ([s, l, z], level, size) => { for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { pos.push(s, z, -l); aim.push(a, c, level, size); } };
  const thread = (points, level, r) => { for (let i = 1; i < points.length; i++) { const [p, q] = [points[i - 1], points[i]]; for (const [u, v] of [[1, 0], [0, 1], [0.7, 0.7]]) for (const [e, k] of [[p, -1], [q, -1], [q, 1], [p, -1], [q, 1], [p, 1]]) { const side = abs(q[2] - p[2]) > 0.5 * hypot(q[0] - p[0], q[1] - p[1]) ? [u, v, 0] : [0, u, v]; pos.push(e[0] + side[0] * k * r, e[2] + side[2] * k * r, -(e[1] + side[1] * k * r)); aim.push(0, 0, level, 0); } } };
  const loop = ([s, l, z], level, k = 1, turn = 0) => { const at = (y, h) => [s + y * sin(turn), l + y * cos(turn), z + h * k]; thread([at(0.007, 0.03), at(0.009, 0.005), at(0.013, -0.018), at(0.0105, -0.038), at(0, -0.047), at(-0.0105, -0.038), at(-0.013, -0.018), at(-0.009, 0.005), at(-0.007, 0.03)], level, 0.0011); };
  lamps.forEach((p, i) => { loop(p, 0, 1, i); halo([p[0], p[1], p[2] - 0.012], 0, 0.13); });
  small().forEach((p, i) => { loop([p[0], p[1], p[2] + 0.004], i + 1, -0.62, 0.6 + i); halo([p[0], p[1], p[2] + 0.012], i + 1, 0.07); });
  lanterns.forEach(([s, l, z]) => { for (const [dx, h] of [[-0.006, 0.032], [0, 0.045], [0.006, 0.03]]) thread([[s, l + dx, z - 0.024], [s, l + dx * 1.5, z], [s, l + dx * 0.4, z + h - 0.01]], 9, 0.0052); halo([s, l, z + 0.004], 9, 0.11); });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("aim", new T.BufferAttribute(new Float32Array(aim), 4));
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    uniforms: { levels: { value: new Float32Array(LEVELS) } },
    vertexShader: `attribute vec4 aim;uniform float levels[${LEVELS}];varying vec2 st;varying vec3 color;varying float round;
void main(){
 int k=int(aim.z+.5);
 float v=levels[k],r=min(1.,v);
 // As in lightLamps of powerPaint.js: the light falls much faster than the volts, and turns red.
 color=k==${LEVELS - 1}?vec3(1.,.5,.15)*v:vec3(1.,.14+.49*r,.02+.28*r*r)*pow(v,3.6);
 round=step(.0001,aim.w);
 st=aim.xy;
 vec4 p=modelViewMatrix*vec4(position,1.);
 p.xy+=aim.xy*aim.w;
 p.z+=round*.035;
 gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 st;varying vec3 color;varying float round;
void main(){
 float d=length(st),near=max(0.,1.-d);
 float w=mix(5.,.62*exp(-d*d*26.)+.1*near*near,round);
 gl_FragColor=vec4(pow(color*w,vec3(1./2.2))*mix(1.,smoothstep(1.,.6,d),round),0.);}`,
  });
  const mesh = new T.Mesh(g, material);
  mesh.name = "filaments";
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return { mesh, levels: material.uniforms.levels.value };
}

export function buildWires(kit, f) {
  const { put, later } = f, place = new T.Matrix4(), size = new T.Vector3(), at = new T.Vector3(), turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  const many = (make, list, name, material = kit.metal) => {
    const geometry = make().mesh(kit.metal).geometry;
    if (material === kit.glass) geometry.deleteAttribute("look"); // panes throw no shadow
    const mesh = new T.InstancedMesh(geometry, material, list.length);
    list.forEach(([s, l, z, k = 1, w = 0], i) => mesh.setMatrixAt(i, place.compose(at.set(s, z, -l), turn.setFromAxisAngle(up, w), size.set(abs(k), k, abs(k)))));
    mesh.name = name;
    mesh.frustumCulled = false;
    if (material === kit.glass) mesh.renderOrder = 1;
    kit.group.add(mesh);
    return mesh;
  };
  many(fixture, lamps.map(([s, l, z], i) => [s, l, z, 1, i * 2.4]), "lamps");
  many(pear, [...lamps.map(([s, l, z]) => [s, l, z]), ...small().map(([s, l, z]) => [s, l, z, -0.62])], "bulbs", kit.glass);
  many(lantern, lanterns.map(([s, l, z], i) => [s, l, z, 1, i * 0.9]), "lanterns");
  many(chimney, lanterns.map(([s, l, z]) => [s, l, z]), "globes", kit.glass);
  const { mesh, levels } = shining();
  kit.group.add(mesh);
  put(hangings(), "cords");
  later("cables", cables);
  later("feeders", feeders);
  later("lampWires", lampWires);
  later("hooks", hooks);
  later("sockets", sockets);
  return {
    places: {}, jobs: [],
    show(power, time) {
      const v = max(0, power.lamps ?? 0);
      levels[0] = v;
      for (let i = 0; i < 6; i++) levels[1 + i] = max(0, power.dynamos[i].volts) / 500;
      // Two lamps in a row between the wires, their middle on the earth. A fault makes one bright and the other dark.
      const { volts, ground = 0 } = power.board, half = (0.72 * max(0, volts)) / 500;
      levels[7] = half * (1 + 0.45 * ground);
      levels[8] = half * (1 - 0.8 * ground);
      levels[9] = 0.85 + 0.08 * sin(time * 7.3) + 0.05 * sin(time * 15.7);
    },
  };
}
