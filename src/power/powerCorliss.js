import * as T from "three";
import { engine, exhaust, main } from "./powerPlan.js";
import { FULL, G, LONG, REST, VALVES, freshPose, pose } from "./powerGear.js";
import { elbow, lagged, stopValve } from "../mill/millIron.js";
import { about, arms, belt, bench, both, flange, handWheel, nuts, oilCup, order, pedestal, ribbon, rounded, roundOf, sector, skirt, stander, three, wider } from "../mill/millParts.js";
import { bar, disc, rect } from "../machinery/workshop.js";
// A Corliss engine of 18 by 36 inches with a girder frame. The wrist plate on the side of the
// cylinder rocks four valves, the balls on their column say when the two for steam drop shut.
// It is drawn once, for the north side, and the south engine is its image in a mirror.
// Lengths across are given as y, from the line of the cylinder toward the middle of the
// house. How the rods move is in powerGear.js. No drawing of these engines is known.
const { PI, cos, sin, tan, min, max, abs, atan2, sqrt } = Math, TAU = 2 * PI;
const { crank: S0, axis: L0, z: Z, rod: ROD, wheel: { r: WR, wide: WIDE } } = engine, ARM = G.arm, MID = G.middle;
const [C0, C1] = engine.cylinder, BORE = engine.bore / 2, Y = (l) => L0 - l;
const BEAR = Y(engine.bearings[0]), OUTER = Y(engine.bearings[1]), WHEEL = Y(engine.wheel.l), ECC = Y(engine.eccentric), GOV = [engine.governor[0], Y(engine.governor[1])];
const SHAFT = 0.1, DISC = ARM + 0.135, SLIDE = 0.185; // the crank shaft, the crank disc, and from the middle to the guides
const BODY = "castGreen", WORK = "cast", TK = (0.05 * WR) / 1.8, LUGS = 40;
// Planes of the valve gear, from the cylinder outwards.
const at = { trip: 0.345, cam: 0.377, bell: 0.43, rods: 0.475, hook: 0.522, arm: 0.548, pots: 0.6, plate: 0.435 };
const STEAM = 1.62, PULLEY = { r: 0.13, to: 0.09, y: 0.875, z: 0.95 }, PEND = { at: [55.0, 1.76], y: 0.2, cord: 0.11 }, DRUM = [56.3, 0.17, 1.52], BLOCK = [54.2, 0.62], BARY = WHEEL + WIDE / 2 + 0.02;
const COCK = 0.385, COCKZ = 0.345, COCKROD = 0.485, TAP = { s: 57.56, y: 0.52, z: 0.08, long: 0.9 };
export const LEAVES = 72; // corners of the wheel

const P = (s, y, z) => [s, L0 - y, z], YY = (a, b) => order(L0 - a, L0 - b), OUT = [0, -1, 0], IN = [0, 1, 0];
const ty = (c, paint, s, z, y0, y1, profile, n = 0, ends = 0) => c.turned(paint, P(s, y0, z), P(s, y1, z), profile, n, ends);
const flat = (c, paint, y0, y1, outline, more) => c.cut(paint, "l", YY(y0, y1), outline, more);
const pins = (c, s, z, y0, y1, r) => ty(c, "steel", s, z, y0, y1, [[0, r], [0.9, r], [1, r * 0.8]], 12, 1);
const spot = (s, z, r, a) => [s + r * cos(a), z + r * sin(a)];
// An eye at the end of a rod, with its brass and the head of the pin.
function eye(c, s, z, y, r, wide = 0.013) {
  ty(c, "bright", s, z, y - wide, y + wide, [[0, r * 0.94], [0.1, r], [0.9, r], [1, r * 0.94]], 16, 1);
  ty(c, "bronze", s, z, y - wide - 0.002, y + wide + 0.002, [[0, r * 0.62], [1, r * 0.62]], 14, 1);
  ty(c, "steel", s, z, y + wide, y + wide + 0.012, [[0, r * 0.4], [1, r * 0.36]], 6, 3);
}
// A round rod along s with an eye at each end and lock nuts, by which its length is set.
function link(c, s, z, y, long, r, big = 0.024) {
  c.turned("bright", P(s + big * 0.8, y, z), P(s + long - big * 0.8, y, z), [[0, r * 0.8], [0.12, r * 0.86], [0.5, r * 1.15], [0.88, r * 0.86], [1, r * 0.8]], 10);
  for (const [x, w] of [[s, 1], [s + long, -1]]) {
    eye(c, x, z, y, big);
    c.turned("bronze", P(x + w * big * 0.7, y, z), P(x + w * big * 2.1, y, z), [[0, r * 1.7], [0.7, r * 1.5], [1, r * 1.1]], 10, 1);
    c.turned("worn", P(x + w * big * 2.1, y, z), P(x + w * (big * 2.1 + r * 1.3), y, z), [[0, r * 1.7], [1, r * 1.7]], 6, 1);
  }
}
// A strap round two brasses, held to the butt of a rod by gib and cotter. x is +1 where
// the rod goes on toward the cylinder.
function strapEnd(c, s, x, pin, hb, t, w, long, high) {
  const X = (d) => s + x * d, S = (a, b) => order(X(a), X(b)), H = hb + t, n = 8, q = 0.035, mid = -H * 1.06 + q;
  const outer = [[X(long), Z + H]], turn = (from, cz) => { for (let i = 0; i <= n; i++) { const a = from + (i * PI) / (2 * n); outer.push([X(mid + q * cos(a)), cz + q * sin(a)]); } };
  turn(PI / 2, Z + H - q);
  turn(PI, Z - H + q);
  flat(c, "bright", -w, w, [...outer, [X(long), Z - H], [X(long), Z - hb], [X(-hb), Z - hb], [X(-hb), Z + hb], [X(long), Z + hb]], { bevel: 0.004 });
  for (const e of both) { const g = 0.003, half = Array.from({ length: 11 }, (_, i) => { const a = -PI / 2 + (i * PI) / 10; return [X(e * (g + pin * cos(a) * 0.96)), Z + pin * sin(a)]; }); flat(c, "bronze", -w * 0.96, w * 0.96, [[X(e * g), Z - hb + 0.0005], [X(e * hb), Z - hb + 0.0005], [X(e * hb), Z + hb - 0.0005], [X(e * g), Z + hb - 0.0005], ...half.reverse()]); }
  ty(c, "bronze", s, Z, -w - 0.008, w + 0.008, [[0, pin * 0.9], [0, hb * 0.86], [0.06, hb * 0.92], [0.94, hb * 0.92], [1, hb * 0.86], [1, pin * 0.9]], 28);
  c.block("worn", S(hb + 0.001, hb + 0.012), YY(-w * 0.9, w * 0.9), about(Z, hb - 0.001), 0.001).block("steel", S(hb + 0.013, long + 0.015), YY(-w * 0.93, w * 0.93), about(Z, hb - 0.001), 0.008);
  // The gib hooks over the strap, the cotter is driven beside it.
  const m = hb + (long - hb) * 0.52, r = 0.0095, low = H + high * 0.55;
  c.block("bright", S(m - r, m + r), YY(-0.013, 0.013), about(Z, low), 0.002);
  for (const e of both) c.block("bright", S(m - r, m - r * 3.4), YY(-0.013, 0.013), order(Z + e * (H + 0.0005), Z + e * low), 0.002);
  flat(c, "worn", -0.0115, 0.0115, [[X(m + r), Z - H - high * 0.4], [X(m + r * 2.5), Z - H - high * 0.4], [X(m + r * 3.6), Z + H + high], [X(m + r), Z + H + high]], { bevel: 0.002 });
  nuts(c, [P(X(m + r * 1.8), w, Z + hb * 0.45)], OUT, 0.011, { washer: false, end: 0.9 });
}
// The castings of the cylinder are square with round corners, as seen from its end.
const square = (half, high, r, n = 5) => rounded([[L0 - half, Z - high], [L0 + half, Z - high], [L0 + half, Z + high], [L0 - half, Z + high]], r, n);

// The band wheel in its pit, in two halves. gone(i) tells how much is left of an arm.
export const RIM = [[0, WR - TK], [0.02, WR - TK * 2.1], [0.05, WR - TK * 2.1], [0.07, WR - TK * 1.1], [0.42, WR - TK * 1.5], [0.44, WR - TK * 3.3], [0.56, WR - TK * 3.3], [0.58, WR - TK * 1.5], [0.93, WR - TK * 1.1], [0.95, WR - TK * 2.1], [0.98, WR - TK * 2.1], [1, WR - TK]];
const HUB = SHAFT * 2.45, SPOKES = 8;
function hubAndArms(c, whole) {
  arms(c, BODY, P(S0, WHEEL, Z), OUT, [SHAFT * 1.9, WR - TK * 3], SPOKES, [WR * 0.056, WR * 0.038], [WR * 0.034, WR * 0.024], 0, 12, whole);
  ty(c, BODY, S0, Z, WHEEL - 0.17, WHEEL + 0.17, [[0, SHAFT], [0, HUB * 0.76], [0.03, HUB * 0.8], [0.13, HUB * 0.82], [0.2, HUB * 0.9], [0.3, HUB * 1.02], [0.7, HUB * 1.02], [0.8, HUB * 0.9], [0.87, HUB * 0.82], [0.97, HUB * 0.8], [1, HUB * 0.76], [1, SHAFT]], 30);
}

// f is the fitter of a frame that stands in the axes of the house. The caller mirrors the frame.
export function corliss(f) {
  const { frame, jobs } = f, nodes = {}, spots = { frame: [0, 0, 0] };
  // A node about a pivot (s, y, z). What it carries is drawn where it stands with all angles
  // zero, and is made at once or when somebody comes near.
  const mover = (name, pivot, parent = null) => {
    const node = new T.Group(), p = three(P(...pivot)), up = parent ? spots[parent] : null;
    node.name = "n:" + name;
    spots[name] = p.clone();
    node.position.copy(p);
    if (up) node.position.sub(up);
    (parent ? nodes[parent] : frame).add(node);
    return (nodes[name] = node);
  };
  const hang = (name, make, open = 5) => {
    const p = spots[name], c = bench([p.x, -p.z, p.y], open);
    make(c);
    const mesh = c.mesh(f.material, "engine:" + name);
    mesh.position.set(0, 0, 0);
    mesh.userData.at = [p.x, -p.z, p.y];
    nodes[name].add(mesh);
    return mesh;
  };
  const later = (name, make, open) => jobs.push(() => f.fine.push(name in nodes ? hang(name, make, open) : f.put(still(make, open), "engine:" + name)));
  const still = (make, open = 5) => { const c = bench([0, 0, 0], open); make(c); return c; };
  const now = (name, make, open) => f.put(still(make, open), "engine:" + name);

  // ---- What stands. ----
  // Foundation: brick laid in cement, with dressed stone under everything that bears.
  const bricks = (c, s, y, z) => {
    const n = max(1, Math.round((z[1] - max(0, z[0])) / 0.072)), high = (z[1] - max(0, z[0])) / n;
    c.shade = 0.75;
    c.box("mortar", s, YY(...y), [z[0] - 0.02, z[1]]);
    const lay = (axis, k, way, from, to) => {
      for (let j = 0; j < n; j++) { const off = j % 2 ? 0 : 0.105; for (let x = from - off; x < to - 0.01; x += 0.21) { const a = max(from, x + 0.004), b = min(to, x + 0.206); if (b - a < 0.02) continue; c.shade = 0.72 + 0.4 * abs(sin(x * 71 + j * 13 + k)); const zz = [max(0, z[0]) + j * high + 0.004, max(0, z[0]) + (j + 1) * high - 0.004], d = order(k, k + way * 0.005); if (axis === "s") c.box("brick", [a, b], d, zz); else c.box("brick", d, [a, b], zz); } }
    };
    const l = YY(...y);
    lay("s", l[0], -1, ...s); lay("s", l[1], 1, ...s); lay("l", s[0], -1, ...l); lay("l", s[1], 1, ...l);
    c.shade = 1;
  };
  const slab = (c, s, y, z) => c.block("stone", s, YY(...y), z, 0.012);
  const PLINTH = 0.1, LEG = 0.26, PAD = 0.26, SOLE = 0.34;
  now("foot", (c) => {
    bricks(c, [51.7, 56.12], [-0.44, 0.54], [0, PLINTH - 0.03]);
    slab(c, [51.67, 56.15], [-0.47, 0.56], [PLINTH - 0.03, PLINTH]);
    bricks(c, [51.95, 52.85], [0.36, 0.84], [PLINTH, SOLE - 0.1]);
    slab(c, [51.92, 52.88], [0.34, 0.86], [SOLE - 0.1, SOLE]);
    slab(c, [53.98, 54.54], [-0.36, 0.44], [PLINTH, LEG]);
    slab(c, [54.08, 55.18], [0.585, 0.985], [-0.02, 0.12]); // for the governor and the rocker
    // Two piers under each end of the cylinder. The spent steam goes down between them.
    for (const e of both) for (const w of both) { const s = about(MID + e * 0.51, 0.16), y = order(w * 0.17, w * 0.46); bricks(c, s, y, [0, PAD - 0.08]); slab(c, [s[0] - 0.015, s[1] + 0.015], [y[0] - 0.01, y[1] + 0.01], [PAD - 0.08, PAD]); }
    // The outer bearing stands on a pier by itself, beyond the wheel.
    bricks(c, [51.98, 52.82], [OUTER - 0.27, OUTER + 0.27], [0, 0.42]);
    slab(c, [51.95, 52.85], [OUTER - 0.3, OUTER + 0.3], [0.42, 0.52]);
  });
  // The girder reaches from the main bearing past the crank to the guides. It is hollowed
  // on both sides, with a rib along its upper and lower edge.
  const ring = (s, yc, zc, w, h) => {
    const t = min(0.05, h * 0.3), e = 0.012, k = w * 0.42, side = [[k, 0], [k, h - t - 0.03], [k + 0.012, h - t - 0.008], [w - e, h - t], [w, h - t + e], [w, h - e], [w - e, h], [0, h]];
    const right = [...side.slice(1).map(([y, z]) => [y, -z]).reverse(), ...side], left = right.map(([y, z]) => [-y, -z]).slice(1, -1);
    return [...right, ...left, right[0]].map(([y, z]) => P(s, yc + y, zc + z));
  };
  now("frame", (c) => {
    pedestal(c, BODY, P(S0, BEAR, Z), SHAFT, 0.42, SOLE, true, true);
    pedestal(c, BODY, P(S0, OUTER, Z), SHAFT, 0.36, 0.52, true, true);
    const rows = [], smooth = (x) => x * x * (3 - 2 * x);
    for (let i = 0; i <= 16; i++) { const q = i / 16, s = S0 + 0.2 + (54.31 - S0 - 0.2) * q, b = smooth(min(1, max(0, (q - 0.08) / 0.84))); rows.push(ring(s, BEAR + (0.235 - BEAR) * b, Z - 0.03 + 0.03 * b, 0.115 - 0.015 * b, 0.17 + 0.09 * b + 0.05 * max(0, q - 0.85) / 0.15)); }
    c.surface(BODY, rows);
    // The frame at the end of the guides, with an opening for the rod, on its leg.
    const s = 54.27, out = rounded([[L0 - 0.33, Z - 0.3], [L0 + 0.23, Z - 0.3], [L0 + 0.23, Z + 0.3], [L0 - 0.33, Z + 0.3]], 0.07, 4), hole = rounded([[L0 - 0.13, Z - 0.21], [L0 + 0.13, Z - 0.21], [L0 + 0.13, Z + 0.21], [L0 - 0.13, Z + 0.21]], 0.05, 4);
    c.cut(BODY, "s", about(s, 0.02), wider(out, -0.004), { holes: [wider(hole, 0)] });
    c.cut(BODY, "s", about(s, 0.045), wider(out, 0), { holes: [wider(out, -0.03)], bevel: 0.004 });
    c.cut(BODY, "s", about(s, 0.036), wider(hole, 0.022), { holes: [wider(hole, 0)], bevel: 0.004 });
    const leg = [[-0.31, LEG + 0.02], [0.39, LEG + 0.02], [0.37, LEG + 0.08], [0.3, Z - 0.27], [-0.2, Z - 0.27], [-0.29, LEG + 0.08]].map(([y, z]) => [L0 - y, z]), gap = rounded([[-0.18, LEG + 0.075], [0.27, LEG + 0.075], [0.21, Z - 0.34], [-0.13, Z - 0.34]].map(([y, z]) => [L0 - y, z]), 0.035, 3);
    c.cut(BODY, "s", about(s, 0.03), leg, { holes: [wider(gap, 0)], bevel: 0.006 });
    skirt(c, BODY, "z", LEG, 1, rounded([[s - 0.13, L0 - 0.41], [s + 0.13, L0 - 0.41], [s + 0.13, L0 + 0.33], [s - 0.13, L0 + 0.33]], 0.035, 3), [[0, 0], [0, 0.026], [-0.008, 0.034], [-0.03, 0.038]]);
    // Upper and lower guide, planed where the shoes run, with a rib on the back.
    for (const w of both) {
      const face = Z + w * SLIDE, a = 54.25, b = 55.93;
      c.cut(BODY, "s", [a, b], [[-0.115, 0], [0.115, 0], [0.115, 0.05], [0.03, 0.062], [0.02, 0.105], [-0.02, 0.105], [-0.03, 0.062], [-0.115, 0.05]].map(([y, z]) => [L0 - y, face + w * z]), { bevel: 0.005 });
      c.box("bright", [54.36, 55.66], YY(-0.09, 0.09), order(face, face - w * 0.0008));
    }
    // A bell with four windows joins the guides to the back of the cylinder.
    c.turned(BODY, P(C0 - 0.1, 0, Z), P(C0 + 0.004, 0, Z), [[0, 0.262], [0, 0.285], [0.5, 0.292], [0.62, 0.302], [0.66, 0.325], [0.98, 0.325], [1, 0.32], [1, 0.2]], 40);
    c.turned(BODY, P(C0 - 0.1, 0, Z), P(C0 - 0.002, 0, Z), [[0, 0.262], [1, 0.255]], 40);
    for (const w of both) flat(c, BODY, -0.035, 0.035, [[55.72, Z + w * (SLIDE + 0.05)], [C0 - 0.05, Z + w * (SLIDE + 0.03)], [C0 - 0.05, Z + w * 0.292], [C0 - 0.12, Z + w * 0.298]], { bevel: 0.005 });
  });
  // The cylinder: a casting at each end that holds two valves, one across the top and one
  // across the bottom, and between them a jacket of Russia iron over hair felt.
  const lid = (c) => {
    c.turned(WORK, P(C1 + 0.047, 0, Z), P(C1 + 0.002, 0, Z), [[0, 0], [0, 0.268], [0.14, 0.284], [0.88, 0.284], [1, 0.276], [1, 0]], 40);
    c.turned("bright", P(C1 + 0.046, 0, Z), P(C1 + 0.1, 0, Z), [[0, 0.205], [0.12, 0.205], [0.18, 0.2], [0.2, 0.19], [0.26, 0.184], [0.42, 0.17], [0.62, 0.135], [0.76, 0.09], [0.8, 0.055], [0.82, 0.04], [0.97, 0.038], [1, 0.03], [1, 0]], 36);
  };
  now("cylinder", (c) => {
    const end = square(0.3, 0.46, 0.075, 5), felt = square(0.284, 0.43, 0.2, 7);
    for (const e of both) {
      const from = MID + e * 0.385, long = (e > 0 ? C1 : C0) - from;
      skirt(c, BODY, "s", from, e, end, [[-0.03, 0], [-0.006, 0.006], [0, 0.016], [0, abs(long) - 0.03], [-0.006, abs(long) - 0.022], [-0.018, abs(long) - 0.02]]);
      c.turned(BODY, P(from + long * 0.85, 0, Z), P(from + long, 0, Z), [[0, 0.3], [0.2, 0.312], [0.9, 0.312], [1, 0.306], [1, BORE]], 40);
      // Bosses, in which the valves turn.
      for (const w of both) for (const y of both) { const s = MID + e * G.valve[0], z = Z + w * G.valve[1]; ty(c, BODY, s, z, y * 0.27, y * 0.316, [[0, 0.112], [0.4, 0.106], [0.8, 0.103], [1, 0.1]], 28, 3); }
      for (const y of both) {
        flat(c, BODY, y * 0.24 - 0.055, y * 0.24 + 0.055, [[from + e * 0.03, PAD + 0.03], [from + e * 0.215, PAD + 0.03], [from + e * 0.195, Z - 0.42], [from + e * 0.05, Z - 0.42]], { bevel: 0.008 });
        skirt(c, BODY, "z", PAD, 1, rounded([[MID + e * 0.51 - 0.13, L0 - y * 0.24 - 0.085], [MID + e * 0.51 + 0.13, L0 - y * 0.24 - 0.085], [MID + e * 0.51 + 0.13, L0 - y * 0.24 + 0.085], [MID + e * 0.51 - 0.13, L0 - y * 0.24 + 0.085]], 0.03, 3), [[0, 0], [0, 0.024], [-0.008, 0.032], [-0.03, 0.036]]);
      }
    }
    c.shade = 1.15;
    skirt(c, "jacket", "s", MID - 0.39, 1, felt, [[0, 0], [0, 0.78]], false);
    c.shade = 1;
    for (const s of [-0.355, 0.355]) skirt(c, "brass", "s", MID + s - 0.017, 1, felt, [[0, 0], [0.0035, 0.001], [0.0035, 0.033], [0, 0.034]], false);
    // The neck for the steam on top, the one for the exhaust below.
    c.turned(BODY, P(MID, 0, Z + 0.42), P(MID, 0, STEAM - 0.18), [[0, 0.16], [0.1, 0.13], [0.3, 0.095], [0.6, 0.09], [0.66, 0.117], [1, 0.117]], 26, 3);
    c.turned(BODY, P(MID, 0, Z - 0.4), P(MID, 0, exhaust.z + 0.004), [[0, 0.21], [0.12, 0.18], [0.35, 0.148], [0.72, 0.145], [0.8, 0.16], [0.82, 0.215], [1, 0.215]], 30, 3);
  });
  const cover = now("cover", lid);
  cover.name = "engine:cover";

  // ---- What turns: the shaft with its crank, the eccentric and the wheel. ----
  mover("crank", [S0, 0, Z]);
  hang("crank", (c) => {
    ty(c, "bright", S0, Z, 0.09, OUTER + 0.26, [[0, SHAFT], [0.985, SHAFT], [1, SHAFT - 0.008]], 32, 3);
    for (const y of [OUTER - 0.215, OUTER + 0.215]) ty(c, "steel", S0, Z, y - 0.022, y + 0.022, [[0, SHAFT], [0, SHAFT * 1.36], [0.1, SHAFT * 1.4], [0.9, SHAFT * 1.4], [1, SHAFT * 1.36], [1, SHAFT]], 24);
    // The crank is a disc, turned on its face, with a weight opposite the pin.
    const d0 = 0.085, d1 = 0.2, ink = WORK;
    ty(c, ink, S0, Z, 0.36, d1 - 0.01, [[0, SHAFT], [0, SHAFT * 1.55], [0.3, SHAFT * 1.62], [0.8, SHAFT * 1.8], [1, SHAFT * 2.3]], 28);
    ty(c, ink, S0, Z, d1, d0, [[0, SHAFT], [0, DISC - 0.02], [0.13, DISC], [0.88, DISC], [1, DISC - 0.014], [1, DISC - 0.085]], 60);
    c.open = 2.6; c.shade = 0.75;
    ty(c, ink, S0, Z, d1, d0, [[1, DISC - 0.085], [0.62, DISC - 0.1], [0.5, DISC - 0.13], [0.5, 0.21], [0.62, 0.185], [0.9, 0.17]], 48);
    c.open = 5; c.shade = 1.1;
    ty(c, ink, S0, Z, d1, d0, [[0.9, 0.17], [1, 0.16], [1, 0]], 40);
    ty(c, "bright", S0, Z, d0 + 0.001, d0 - 0.001, [[0, DISC - 0.082], [1, DISC - 0.082], [1, DISC - 0.014], [0, DISC - 0.014]], 60);
    ty(c, "bright", S0, Z, d1, d0, [[0.14, DISC + 0.001], [0.86, DISC + 0.001]], 60);
    ty(c, "bright", S0, Z, d0, d0 - 0.012, [[0, SHAFT], [0.6, SHAFT], [1, SHAFT * 0.9]], 28, 3);
    c.block("worn", order(S0 - SHAFT * 0.72, S0 - SHAFT * 1.22), YY(d0 + 0.01, d0 - 0.015), about(Z, SHAFT * 0.17), 0.001);
    const crescent = [], big = DISC - 0.1;
    for (let i = 0; i <= 16; i++) { const w = PI - 0.9 + (1.8 * i) / 16; crescent.push(spot(S0, Z, big, w)); }
    for (let i = 16; i >= 0; i--) { const x = -1 + i / 8; crescent.push(spot(S0, Z, big * (1 - 0.42 * (1 - x * x)), PI + 0.9 * x)); }
    flat(c, ink, d0 - 0.005, d0 + 0.055, crescent, { bevel: 0.01 });
    flat(c, ink, d0 - 0.005, d0 + 0.055, bar([S0 + 0.13, Z], [S0 + ARM, Z], 0.135, 0.105, 10), { bevel: 0.01 });
    c.shade = 1;
    ty(c, "steel", S0 + ARM, Z, d0, -0.08, [[0, 0.056], [1, 0.056]], 22, 0);
    ty(c, "worn", S0 + ARM, Z, -0.068, -0.1, [[0, 0.066], [0.12, 0.072], [0.8, 0.07], [1, 0.06]], 24, 1);
    nuts(c, [P(S0 + ARM, -0.1, Z)], IN, 0.028, { end: 0.5 });
    // The eccentric, and a small pulley for the belt of the governor.
    const [es, ez] = spot(S0, Z, G.throw, G.lead), sheave = 0.21;
    ty(c, WORK, es, ez, ECC - 0.05, ECC + 0.05, [[0, 0], [0, sheave + 0.008], [0.15, sheave + 0.008], [0.16, sheave], [0.84, sheave], [0.85, sheave + 0.008], [1, sheave + 0.008], [1, 0]], 36);
    ty(c, WORK, S0, Z, ECC + 0.05, ECC + 0.1, [[0, SHAFT * 1.6], [0.8, SHAFT * 1.6], [1, SHAFT * 1.5], [1, SHAFT]], 22);
    c.studs("worn", [P(S0, ECC + 0.075, Z + SHAFT * 1.58)], [0, 0, 1], 0.014, 1.2);
    ty(c, WORK, S0, Z, PULLEY.y - 0.037, PULLEY.y + 0.037, [[0, SHAFT], [0, PULLEY.r - 0.006], [0.05, PULLEY.r - 0.002], [0.5, PULLEY.r], [0.95, PULLEY.r - 0.002], [1, PULLEY.r - 0.006], [1, SHAFT]], 32);
  });
  mover("wheel", [S0, 0, Z], "crank");
  mover("rim", [S0, 0, Z], "wheel");
  const w0 = WHEEL - WIDE / 2, w1 = WHEEL + WIDE / 2, wheelY = (k) => w0 + WIDE * k;
  hang("rim", (c) => {
    ty(c, "worn", S0, Z, w0, w1, [[0, WR - TK], [0, WR - 0.005], [0.5, WR], [1, WR - 0.005], [1, WR - TK]], LEAVES);
    ty(c, BODY, S0, Z, w0, w1, RIM, LEAVES);
    hubAndArms(c);
  });
  later("rim", (c) => {
    // The two halves are bolted at hub and rim, and links are shrunk into the edges.
    const p = (r, w, h, y) => P(S0 + r * cos(w) - h * sin(w), y, Z + r * sin(w) + h * cos(w));
    for (const w of [0, PI]) {
      const v = [-sin(w), 0, cos(w)], half = 0.045, box = (r0, r1, h, y0, y1, ink = BODY) => {
        const e = [[r0, -h], [r1, -h], [r1, h], [r0, h]];
        for (const y of [y0, y1]) c.face(ink, ...e.map(([r, x]) => p(r, w, x, y)));
        for (let i = 0; i < 4; i++) { const [r, x] = e[i], [r2, x2] = e[(i + 1) % 4]; c.face(ink, p(r, w, x, y0), p(r2, w, x2, y0), p(r2, w, x2, y1), p(r, w, x, y1)); }
      };
      box(WR - TK * 5, WR - TK * 1.05, half, WHEEL - WIDE * 0.42, WHEEL + WIDE * 0.42);
      box(HUB * 0.9, HUB * 1.5, half * 1.1, WHEEL - 0.15, WHEEL + 0.15);
      for (const h of both) {
        nuts(c, [-0.36, -0.22, -0.08, 0.08, 0.22, 0.36].map((y) => p(WR - TK * 3.5, w, h * half, WHEEL + y * WIDE)), v.map((x) => x * h), 0.019, { end: 0.8 });
        nuts(c, both.map((y) => p(HUB * 1.26, w, h * half * 1.1, WHEEL + y * 0.09)), v.map((x) => x * h), 0.022, { end: 0.8 });
      }
      box(HUB * 0.8, HUB * 1.52, 0.0012, WHEEL - 0.156, WHEEL + 0.156, "soot");
      box(WR - TK * 5.02, WR + 0.0006, 0.0012, w0 - 0.0006, w1 + 0.0006, "soot");
      for (const y of [w0, w1]) { const o = y === w0 ? -0.004 : 0.004; c.rod("worn", p(WR - TK * 1.5, w, -0.07, y), p(WR - TK * 1.5, w, 0.07, y), TK * 0.2, TK * 0.2, 6); for (const h of both) ty(c, "worn", ...[p(WR - TK * 1.5, w, h * 0.07, y)].flatMap((q) => [q[0], q[2]]), y - o, y + o, [[0, TK * 0.45], [1, TK * 0.45]], 12, 1); }
    }
    c.block("steel", about(S0, SHAFT * 0.28), YY(WHEEL - 0.21, WHEEL + 0.2), [Z + SHAFT * 0.9, Z + SHAFT * 1.28], 0.003);
    // Lugs along the edge on the side of the walk, for the barring lever.
    for (let i = 0; i < LUGS; i++) {
      const w = (i * TAU) / LUGS, q = (r, h, y) => p(r, w, h, w1 + y), r0 = WR - TK * 2.1, r1 = WR - TK * 0.4, h = 0.012;
      c.face("worn", q(r0, -h, 0.026), q(r1, -h, 0.03), q(r1, h, 0.03), q(r0, h, 0.026));
      for (const s of both) c.face(BODY, q(r0, s * h * 1.3, 0), q(r1, s * h * 1.3, 0), q(r1, s * h, 0.03), q(r0, s * h, 0.026));
      for (const [r, y] of [[r0, 0.026], [r1, 0.03]]) c.face(BODY, q(r, -h * 1.3, 0), q(r, h * 1.3, 0), q(r, h, y), q(r, -h, y));
    }
  });

  // ---- Connecting rod, crosshead and piston rod. ----
  mover("rod", [S0, 0, Z]);
  hang("rod", (c) => {
    c.turned("steel", P(S0 + 0.23, 0, Z), P(S0 + ROD - 0.15, 0, Z), [[0, 0.058], [0.02, 0.058], [0.04, 0.05], [0.06, 0.053], [0.4, 0.062], [0.72, 0.052], [0.94, 0.043], [0.965, 0.041], [0.985, 0.048], [1, 0.048]], 24, 1);
    c.shade = 0.88;
    strapEnd(c, S0, 1, 0.055, 0.077, 0.024, 0.05, 0.25, 0.05);
    strapEnd(c, S0 + ROD, -1, 0.042, 0.056, 0.017, 0.045, 0.18, 0.018);
    c.shade = 1;
    c.turned("steel", P(S0, 0, Z + 0.096), P(S0, 0, Z + 0.107), [[0, 0.024], [0.4, 0.024], [1, 0.014]], 14, 3);
    oilCup(c, P(S0, 0, Z + 0.104), 0.027);
    oilCup(c, P(S0 + ROD, 0, Z + 0.07), 0.013);
  });
  const X0 = S0 + ROD; // the pin of the crosshead as it is drawn
  mover("cross", [X0, 0, Z]);
  hang("cross", (c) => {
    c.shade = 0.85;
    for (const w of both) {
      flat(c, "bright", w * 0.053, w * 0.083, rounded([[X0 - 0.1, Z - 0.07], [X0 - 0.03, Z - 0.128], [X0 + 0.1, Z - 0.128], [X0 + 0.15, Z - 0.062], [X0 + 0.15, Z + 0.062], [X0 + 0.1, Z + 0.128], [X0 - 0.03, Z + 0.128], [X0 - 0.1, Z + 0.07]], 0.025, 3).map((p) => p.slice(0, 2)), { bevel: 0.006 });
      ty(c, "steel", X0, Z, w * 0.083, w * 0.1, [[0, 0.072], [0.4, 0.066], [1, 0.062], [1, 0.03]], 26);
      c.block("bright", about(X0, 0.17), YY(-0.092, 0.092), order(Z + w * 0.12, Z + w * 0.15), 0.006);
      flat(c, "bronze", -0.085, 0.085, [[X0 - 0.185, Z + w * 0.153], [X0 + 0.185, Z + w * 0.147], [X0 + 0.185, Z + w * (SLIDE - 0.0014)], [X0 - 0.185, Z + w * (SLIDE - 0.0014)]], { bevel: 0.002 });
      for (const e of both) {
        nuts(c, [P(X0 + e * 0.17, 0, Z + w * 0.134)], [e, 0, 0], 0.012, { washer: false, end: 1.6 });
        c.block("brass", order(X0 + e * 0.185, X0 + e * 0.192), YY(-0.07, 0.07), order(Z + w * 0.151, Z + w * (SLIDE - 0.004)), 0.001);
      }
    }
    c.shade = 1;
    // The pin. Its outer end is longer and leads the lever of the indicator.
    ty(c, "bright", X0, Z, -0.11, 0.115, [[0, 0.04], [1, 0.04]], 24, 1);
    nuts(c, [P(X0, -0.105, Z)], IN, 0.042, { high: 0.5, end: 0.3 });
    ty(c, "steel", X0, Z, 0.11, PEND.y + 0.02, [[0, 0.03], [0.12, 0.028], [0.2, 0.0125], [0.86, 0.0125], [0.87, 0.02], [1, 0.018]], 14, 3);
    c.turned("steel", P(X0 + 0.13, 0, Z), P(X0 + 0.27, 0, Z), [[0, 0.09], [0.12, 0.086], [0.25, 0.076], [0.7, 0.068], [0.72, 0.072], [0.95, 0.072], [1, 0.055]], 26, 1);
    c.cut("worn", "s", about(X0 + 0.2, 0.013), rect(L0 - 0.007, L0 + 0.007, Z - 0.1, Z + 0.105), { bevel: 0.002 });
    c.rod("steel", P(X0 + 0.2, 0, Z), P(X0 + MID - 55 + 0.02, 0, Z), 0.038, 0.038, 24);
  });

  // ---- Valve gear. ----
  mover("strap", [S0, ECC, Z]);
  hang("strap", (c) => {
    const r = 0.211, far = LONG.eccentric;
    for (const w of both) {
      flat(c, WORK, ECC - 0.036, ECC + 0.036, [...Array.from({ length: 15 }, (_, i) => { const a = -PI / 2 + (i * PI) / 14; return [S0 + w * (0.003 + (r + 0.034) * cos(a)), Z + (r + 0.034) * sin(a)]; }), ...Array.from({ length: 15 }, (_, i) => { const a = PI / 2 - (i * PI) / 14; return [S0 + w * (0.003 + r * cos(a)), Z + r * sin(a)]; })], { bevel: 0.005 });
      for (const e of both) { c.block(WORK, order(S0 + e * 0.004, S0 + e * 0.036), YY(ECC - 0.029, ECC + 0.029), order(Z + w * (r + 0.008), Z + w * (r + 0.08)), 0.006); nuts(c, [P(S0 + e * 0.036, ECC, Z + w * (r + 0.057))], [e, 0, 0], 0.015, { end: 0.7 }); }
    }
    c.block(WORK, [S0 + r + 0.02, S0 + r + 0.058], YY(ECC - 0.031, ECC + 0.031), about(Z, 0.09), 0.007);
    nuts(c, both.map((w) => P(S0 + r + 0.058, ECC, Z + w * 0.07)), [1, 0, 0], 0.0135, { end: 0.7 });
    c.shade = 0.85;
    flat(c, "steel", ECC - 0.013, ECC + 0.013, [[S0 + r + 0.02, Z - 0.075], [S0 + r + 0.2, Z - 0.036], [S0 + far * 0.55, Z - 0.034], [S0 + far - 0.05, Z - 0.019], [S0 + far - 0.05, Z + 0.019], [S0 + far * 0.55, Z + 0.034], [S0 + r + 0.2, Z + 0.036], [S0 + r + 0.02, Z + 0.075]], { bevel: 0.005 });
    c.shade = 1;
    c.block("bronze", [S0 + far - 0.075, S0 + far - 0.02], YY(ECC - 0.017, ECC + 0.017), about(Z, 0.026), 0.004);
    eye(c, S0 + far, Z, ECC, 0.034, 0.016);
    oilCup(c, P(S0, ECC, Z + r + 0.078), 0.02);
  });
  const [KS, KZ] = G.rock;
  mover("rocker", [KS, 0, KZ]);
  hang("rocker", (c) => {
    // It carries the motion from the plane of the eccentric to that of the wrist plate.
    ty(c, "bright", KS, KZ, 0.55, 0.99, [[0, 0.026], [1, 0.026]], 16, 1);
    for (const [y, r, long] of [[0.956, 0.021, G.eccArm], [0.566, 0.021, G.hookArm]]) {
      const w = y > 0.8 ? 1 : -1;
      flat(c, BODY, y - 0.013, y + 0.013, bar([KS, KZ], [KS, KZ + long], 0.034, r, 8), { bevel: 0.004 });
      ty(c, BODY, KS, KZ, y - 0.028, y + 0.028, [[0, 0.044], [0.1, 0.048], [0.9, 0.048], [1, 0.044]], 20, 1);
      pins(c, KS, KZ + long, y - w * 0.014, w > 0 ? ECC + 0.03 : at.hook - 0.032, 0.0125);
    }
  });
  mover("hook", [KS, at.hook, KZ + G.hookArm]);
  const HOOKZ = KZ + G.hookArm, hookMesh = hang("hook", (c) => {
    // The end of the rod is a gab that lies open side down over the pin, and beyond it is the handle.
    const e = KS + LONG.hook, z = HOOKZ, r = 0.0185;
    c.turned("bright", P(KS + 0.025, at.hook, z), P(e - 0.1, at.hook, z), [[0, 0.013], [0.1, 0.0145], [0.5, 0.0185], [0.92, 0.015], [1, 0.015]], 14, 1);
    eye(c, KS, z, at.hook, 0.03);
    const gab = [[e - 0.115, z - 0.014], [e - 0.055, z - 0.034], [e - r, z - 0.034], [e - r, z], ...[1, 2, 3, 4, 5].map((i) => spot(e, z, r, PI - (i * PI) / 6)), [e + r, z], [e + r, z - 0.03], [e + 0.045, z - 0.036], [e + 0.075, z - 0.014], [e + 0.16, z - 0.009], [e + 0.16, z + 0.011], [e + 0.075, z + 0.018], [e + 0.04, z + 0.04], [e - 0.055, z + 0.04], [e - 0.115, z + 0.016]];
    flat(c, "steel", at.hook - 0.013, at.hook + 0.013, gab, { bevel: 0.003 });
    c.turned("worn", P(e + 0.15, at.hook, z), P(e + 0.175, at.hook, z), [[0, 0.013], [0.3, 0.017], [1, 0.016]], 12, 1).turned("ash", P(e + 0.17, at.hook, z), P(e + 0.3, at.hook, z), [[0, 0.012], [0.12, 0.016], [0.5, 0.02], [0.84, 0.016], [0.93, 0.019], [1, 0.01]], 14, 1);
  });
  mover("plate", [MID, 0, Z]);
  hang("plate", (c) => {
    const o = at.plate, hole = (a, b, r0 = 0.088, r1 = 0.168) => { const n = 7, x = []; for (let i = 0; i <= n; i++) x.push(spot(MID, Z, r1, a + ((b - a) * i) / n)); for (let i = n; i >= 0; i--) x.push(spot(MID, Z, r0, a + 0.12 + ((b - a - 0.24) * i) / n)); return x; };
    const d = PI / 180;
    flat(c, "bright", o - 0.012, o + 0.012, disc(MID, Z, 0.216, 48), { holes: [hole(38 * d, 78 * d), hole(102 * d, 142 * d), hole(-77 * d, -38 * d), hole(-142 * d, -103 * d)], bevel: 0.003 });
    ty(c, "bright", MID, Z, o - 0.02, o + 0.02, [[0, 0.202], [0, 0.216], [0.1, 0.221], [0.9, 0.221], [1, 0.216], [1, 0.202]], 48);
    ty(c, "bright", MID, Z, o - 0.035, o + 0.03, [[0, 0.036], [0, 0.068], [0.1, 0.073], [0.9, 0.073], [1, 0.066], [1, 0.036]], 28);
    for (const [x, z] of VALVES) { const [s, h] = [MID + x * G.pinR * cos(G.pinAt), Z + z * G.pinR * sin(G.pinAt)]; ty(c, "bright", s, h, o - 0.016, o + 0.018, [[0, 0.026], [1, 0.024]], 16, 1); pins(c, s, h, o, at.rods + 0.022, 0.0115); }
    ty(c, "bright", MID, Z - G.hookR, o - 0.016, o + 0.05, [[0, 0.034], [0.6, 0.032], [1, 0.026]], 18, 1);
    pins(c, MID, Z - G.hookR, o, at.hook + 0.024, 0.0165);
    // A socket for the starting bar.
    c.turned("bright", P(MID, o + 0.026, Z + 0.12), P(MID, o + 0.026, Z + 0.24), [[0, 0.018], [0.1, 0.024], [0.9, 0.024], [1, 0.02]], 14, 1);
  });
  mover("wrist", [MID, 0, Z], "plate");
  // The starting bar leans out to the hand.
  const wristMesh = hang("wrist", (c) => {
    const y = at.plate + 0.026;
    c.pipe("steel", [P(MID, y, Z + 0.13), P(MID, y, Z + 0.25), P(MID, y + 0.17, Z + 0.4)], 0.0115, { bend: 0.06, n: 12 });
    c.turned("steel", P(MID, y + 0.16, Z + 0.39), P(MID, y + 0.265, Z + 0.483), [[0, 0.0115], [0.08, 0.017], [0.5, 0.0195], [0.9, 0.016], [1, 0.009]], 14, 1);
  });
  // Rods from the wrist plate, a double lever on each steam valve with the hook on it, a single
  // one on each exhaust valve, and the arms on the stems of the steam valves.
  VALVES.forEach(([x, z], i) => {
    const vs = MID + x * G.valve[0], vz = Z + z * G.valve[1];
    mover("valveRod" + i, [MID, at.rods, Z]);
    later("valveRod" + i, (c) => link(c, MID, Z, at.rods, LONG.valve, 0.0105));
    mover("lever" + i, [vs, 0, vz]);
    if (z < 0) {
      later("lever" + i, (c) => {
        flat(c, "bright", at.bell - 0.012, at.bell + 0.012, bar([vs, vz], [vs, vz - G.lever], 0.044, 0.022, 8), { bevel: 0.003 });
        ty(c, "bright", vs, vz, at.bell - 0.024, at.bell + 0.03, [[0, 0.046], [0.1, 0.05], [0.9, 0.05], [1, 0.044]], 20, 1);
        pins(c, vs, vz - G.lever, at.bell, at.rods + 0.022, 0.0115);
        ty(c, "steel", vs, vz, at.bell + 0.03, at.bell + 0.05, [[0, 0.022], [1, 0.018]], 14, 3);
        c.turned("worn", P(vs - 0.05, at.bell, vz + 0.012), P(vs + 0.05, at.bell, vz + 0.012), [[0, 0.008], [1, 0.006]], 6, 1);
      });
      return;
    }
    const [hr, ha] = G.latch, h = spot(0, 0, hr, ha), hx = vs + x * h[0], hz = vz + h[1];
    later("lever" + i, (c) => {
      flat(c, "bright", at.bell - 0.011, at.bell + 0.011, bar([vs, vz], [vs, vz + G.lever], 0.042, 0.021, 8), { bevel: 0.003 });
      flat(c, "bright", at.bell - 0.011, at.bell + 0.011, bar([vs, vz], [hx, hz], 0.04, 0.02, 8), { bevel: 0.003 });
      ty(c, "bronze", vs, vz, at.bell - 0.021, at.bell + 0.021, [[0, 0.044], [0.1, 0.052], [0.9, 0.052], [1, 0.044]], 22, 1);
      pins(c, vs, vz + G.lever, at.bell, at.rods + 0.022, 0.0115);
    });
    mover("claw" + i, [hx, 0, hz], "lever" + i);
    // The hook holds the block on the steam arm from below. Its tail runs on the trip cam.
    const block = spot(0, 0, G.pot.arm, G.pot.rest), bx = vs + x * block[0], bz = vz + block[1];
    later("claw" + i, (c) => {
      const o = at.rods + 0.018, w = 0.009, q = (a, b) => [hx + x * a, hz + b], down = bz - hz;
      flat(c, "steel", o - w, o + w, [q(-0.012, 0.012), q(0.014, 0.014), q(0.02, -0.01), q(bx * x - hx * x + 0.036, down + 0.012), q(bx * x - hx * x + 0.034, down - 0.03), q(bx * x - hx * x - 0.012, down - 0.03), q(bx * x - hx * x - 0.012, down - 0.0125), q(bx * x - hx * x + 0.017, down - 0.0125), q(bx * x - hx * x + 0.016, down + 0.016), q(-0.013, -0.012)], { bevel: 0.002 });
      ty(c, "steel", hx, hz, at.cam - 0.006, o + w + 0.008, [[0, 0.0095], [1, 0.0095]], 10, 1);
      const tail = spot(0, 0, 0.083, ha + 0.12);
      flat(c, "steel", at.cam - 0.007, at.cam + 0.007, bar([hx, hz], [vs + x * tail[0], vz + tail[1]], 0.013, 0.0085, 6), { bevel: 0.002 });
      // A leaf of spring draws it in.
      c.pipe("steel", [P(hx + x * 0.012, o + w + 0.004, hz + 0.004), P(hx + x * 0.03, o + w + 0.004, hz - 0.02), P(bx + x * 0.034, o + w + 0.002, bz + 0.01)], 0.0022, { bend: 0.01, n: 5 });
    });
    mover("arm" + i, [vs, 0, vz]);
    later("arm" + i, (c) => {
      const turn = (p) => [vs + x * (p[0] * cos(G.pot.rest) - p[1] * sin(G.pot.rest)), vz + p[0] * sin(G.pot.rest) + p[1] * cos(G.pot.rest)], end = turn([G.pot.arm, 0]);
      flat(c, "bright", at.arm - 0.011, at.arm + 0.011, bar([vs, vz], end, 0.042, 0.021, 8), { bevel: 0.003 });
      ty(c, "bright", vs, vz, at.arm - 0.018, at.arm + 0.022, [[0, 0.044], [0.1, 0.05], [0.9, 0.05], [1, 0.044]], 20, 1);
      ty(c, "steel", vs, vz, at.bell + 0.07, at.arm + 0.045, [[0, 0.021], [0.9, 0.021], [1, 0.017]], 14, 3);
      // The hardened die that the hook takes hold of.
      flat(c, "worn", at.rods + 0.01, at.arm - 0.01, [[0.12, 0.011], [0.15, 0.011], [0.15, -0.011], [0.12, -0.011]].map(turn), { bevel: 0.0015 });
      pins(c, ...end, at.arm, at.pots + 0.02, 0.0115);
      c.turned("worn", P(...((q) => [q[0], at.arm, q[1]])(turn([0.012, 0.055]))), P(...((q) => [q[0], at.arm, q[1]])(turn([0.012, -0.055]))), [[0, 0.008], [1, 0.006]], 6, 1);
    });
    const c = i ? G.cam.crank : G.cam.head;
    mover("cam" + i, [vs, 0, vz]);
    later("cam" + i, (b) => {
      const toe = [[0.062, ha - 0.35], [0.066, ha + 0.25], [0.088, ha + 0.4], [0.09, ha + 0.75], [0.062, ha + 0.95]].map(([r, a]) => { const p = spot(0, 0, r, a); return [vs + x * p[0], vz + p[1]]; }), rest = [];
      for (let k = 1; k < 18; k++) { const p = spot(0, 0, 0.062, ha + 0.95 + ((TAU - 1.3) * k) / 18); rest.push([vs + x * p[0], vz + p[1]]); }
      flat(b, "bronze", at.cam - 0.011, at.cam + 0.011, [...toe, ...rest], { bevel: 0.002 });
      flat(b, "bright", at.cam - 0.007, at.cam + 0.007, bar([vs, vz + 0.05], [vs, vz + c], 0.017, 0.0125, 6), { bevel: 0.002 });
      pins(b, vs, vz + c, at.cam, at.trip - 0.02, 0.0085);
    });
    mover("tripRod" + i, [G.trip.at[0], at.trip, G.trip.at[1]]);
    later("tripRod" + i, (b) => link(b, G.trip.at[0], G.trip.at[1], at.trip, i ? LONG.crankTrip : LONG.headTrip, 0.0068, 0.017));
    // The dash pot: a plunger with a leather in a cast pot. The air under it draws the valve shut.
    const ps = vs + x * G.pot.at;
    mover("potRod" + i, [ps, at.pots, G.pot.low]);
    later("potRod" + i, (b) => { const z = G.pot.low, far = z + LONG.pot; b.turned("bright", P(ps, at.pots, z + 0.02), P(ps, at.pots, far - 0.02), [[0, 0.0085], [0.5, 0.0115], [1, 0.0085]], 10); eye(b, ps, far, at.pots, 0.022, 0.011); nuts(b, [P(ps, at.pots, z + 0.05)], [0, 0, 1], 0.015, { washer: false, end: 0 }); });
    mover("plunger" + i, [ps, at.pots, G.pot.low]);
    later("plunger" + i, (b) => { const z = G.pot.low; b.turned("bright", P(ps, at.pots, z - 0.2), P(ps, at.pots, z - 0.015), [[0, 0.05], [0.8, 0.05], [0.86, 0.044], [0.88, 0.024], [1, 0.022]], 24, 1).ball("steel", P(ps, at.pots, z), 0.0165, 8); ty(b, "steel", ps, z, at.pots - 0.02, at.pots + 0.02, [[0, 0.007], [1, 0.007]], 8, 1); });
  });

  // ---- The governor on its column. ----
  const [gs, gy] = GOV, gb = G.balls, tip = gb.at[1], [ts, tz] = G.trip.at;
  mover("fork", [ts, 0, tz]);
  later("fork", (c) => {
    // A fork takes hold of the sleeve of the balls and turns a cross shaft. At its other end is
    // a double lever, which pushes one trip rod and pulls the other.
    ty(c, "bright", ts, tz, at.trip + 0.02, gy + 0.075, [[0, 0.0125], [1, 0.0125]], 12, 1);
    for (const w of both) { flat(c, "bright", gy + w * 0.052 - 0.007, gy + w * 0.052 + 0.007, bar([ts, tz], [ts - G.trip.fork, tz], 0.02, 0.013, 6), { bevel: 0.002 }); pins(c, ts - G.trip.fork, tz, gy + w * 0.06, gy + w * 0.034, 0.008); }
    flat(c, "bright", at.trip + 0.018, at.trip + 0.034, [[ts - 0.022, tz], [ts - 0.012, tz - G.trip.low], [ts, tz - G.trip.low - 0.013], [ts + 0.012, tz - G.trip.low], [ts + 0.022, tz], [ts + 0.012, tz + G.trip.high], [ts, tz + G.trip.high + 0.013], [ts - 0.012, tz + G.trip.high]], { bevel: 0.002 });
    ty(c, "bright", ts, tz, at.trip + 0.012, at.trip + 0.05, [[0, 0.024], [1, 0.024]], 16, 1);
    for (const z of [-G.trip.low, G.trip.high]) pins(c, ts, tz + z, at.trip + 0.03, at.trip - 0.02, 0.0085);
  });
  later("column", (c) => {
    skirt(c, BODY, "z", 0.12, 1, rounded([[gs - 0.15, L0 - gy - 0.15], [gs + 0.15, L0 - gy - 0.15], [gs + 0.15, L0 - gy + 0.15], [gs - 0.15, L0 - gy + 0.15]], 0.04, 4), [[0, 0], [0, 0.028], [-0.008, 0.036], [-0.03, 0.04]]);
    c.turned(BODY, P(gs, gy, 0.155), P(gs, gy, 1.27), [[0, 0.125], [0.03, 0.1], [0.07, 0.08], [0.1, 0.075], [0.11, 0.086], [0.13, 0.086], [0.14, 0.07], [0.36, 0.056], [0.6, 0.05], [0.61, 0.058], [0.82, 0.058], [0.83, 0.05], [0.9, 0.046], [0.92, 0.06], [0.97, 0.06], [0.98, 0.042], [1, 0.04]], 26, 3);
    nuts(c, both.flatMap((x) => both.map((y) => P(gs + x * 0.112, gy + y * 0.112, 0.16))), [0, 0, 1], 0.017);
    // The case of the bevel wheels, from which the shaft of the pulley looks out.
    ty(c, BODY, gs, PULLEY.z, gy - 0.075, PULLEY.y - 0.042, [[0, 0.03], [0.03, 0.06], [0.1, 0.074], [0.62, 0.074], [0.72, 0.05], [0.95, 0.036], [1, 0.032]], 24, 1);
    for (let i = 0; i < 6; i++) c.studs("worn", [P(gs + 0.056 * cos(i * PI / 3), gy - 0.069, PULLEY.z + 0.056 * sin(i * PI / 3))], IN, 0.008, 1);
    oilCup(c, P(gs, PULLEY.y - 0.062, PULLEY.z + 0.036), 0.012);
    // The bracket for the cross shaft, with a long bearing.
    ty(c, BODY, ts, tz, 0.44, 0.7, [[0, 0.016], [0, 0.026], [0.06, 0.03], [0.94, 0.03], [1, 0.026], [1, 0.016]], 18);
    c.cut(BODY, "l", YY(0.63, 0.672), [[ts - 0.028, tz], [ts - 0.05, tz - 0.12], [gs + 0.02, 1.16], [gs + 0.02, 1.24], [ts - 0.075, tz - 0.05], [ts - 0.01, tz + 0.028], [ts + 0.028, tz]], { bevel: 0.005 });
    c.block(BODY, [gs - 0.03, gs + 0.05], YY(0.63, gy), [1.155, 1.245], 0.008);
    oilCup(c, P(ts, 0.57, tz + 0.026), 0.012);
    // The spindle.
    c.rod("steel", P(gs, gy, 1.27), P(gs, gy, tip + 0.02), 0.013, 0.013, 12);
  });
  mover("govPulley", [gs, PULLEY.y, PULLEY.z]);
  later("govPulley", (c) => {
    for (const [y, ink] of [[PULLEY.y, "worn"]]) ty(c, ink, gs, PULLEY.z, y - 0.036, y + 0.036, [[0, 0.016], [0, PULLEY.to - 0.004], [0.5, PULLEY.to], [1, PULLEY.to - 0.004], [1, 0.016]], 26);
    for (let i = 0; i < 4; i++) c.studs("soot", [P(gs + 0.054 * cos((i * PI) / 2), PULLEY.y + 0.036, PULLEY.z + 0.054 * sin((i * PI) / 2))], OUT, 0.016, 0.05);
    ty(c, "steel", gs, PULLEY.z, PULLEY.y - 0.05, PULLEY.y + 0.05, [[0, 0.014], [1, 0.014]], 12, 1);
  });
  const ground = (name, make, parent = "spin") => {
    // Parts that are drawn about their own zero and hang in the spinning head.
    const node = new T.Group(), c = bench([0, 0, 0], 6);
    node.name = "n:" + name;
    make(c);
    const mesh = c.mesh(f.material, "engine:" + name);
    mesh.userData.at = [0, 0, 0];
    node.add(mesh);
    nodes[parent].add(node);
    nodes[name] = node;
    return mesh;
  };
  mover("spin", [gs, gy, tip]);
  const headMesh = hang("spin", (c) => {
    const p = (z) => P(gs, gy, tip + z);
    c.turned("brass", p(-0.03), p(0.12), [[0, 0.026], [0.08, 0.04], [0.36, 0.04], [0.42, 0.022], [0.62, 0.03], [0.8, 0.022], [0.92, 0.01], [1, 0.004]], 20, 1);
    c.block("steel", about(gs, gb.off + 0.014), YY(gy - 0.013, gy + 0.013), about(tip, 0.013), 0.002);
  });
  both.forEach((w, i) => {
    ground("ball" + i, (c) => {
      const q = gb.arm;
      c.rod("steel", [0, 0, 0], [0, 0, -q], 0.011, 0.011, 10).ball(WORK, [0, 0, -q], 0.07, 18).turned("brass", [0, 0, -q - 0.066], [0, 0, -q - 0.086], [[0, 0.02], [1, 0.012]], 12, 1);
      c.turned("bright", [0, 0, -q - 0.012], [0, 0, -q + 0.012], [[0, 0.0712], [1, 0.0712]], 24);
      c.turned("steel", [0, -0.017, -gb.hold], [0, 0.017, -gb.hold], [[0, 0.016], [1, 0.016]], 10, 1).turned("steel", [0, -0.017, 0], [0, 0.017, 0], [[0, 0.016], [1, 0.016]], 10, 1);
    });
    ground("ballLink" + i, (c) => c.rod("steel", [0, -0.011, 0], [0, -0.011, gb.link], 0.0075, 0.0075, 8).rod("steel", [0, 0.011, 0], [0, 0.011, gb.link], 0.0075, 0.0075, 8));
  });
  ground("sleeve", (c) => {
    const k = gb.skirt; // the groove for the fork lies so far under the links
    c.turned("brass", [0, 0, -k - 0.045], [0, 0, 0.03], [[0, 0.024], [0, 0.044], [0.12, 0.046], [0.125, 0.031], [0.26, 0.031], [0.265, 0.046], [0.38, 0.044], [0.42, 0.024], [0.78, 0.024], [0.82, 0.036], [0.98, 0.036], [1, 0.03], [1, 0.014]], 22);
    c.block("steel", about(0, gb.on + 0.012), about(0, 0.02), about(0, 0.011), 0.002);
  });
  mover("collar", [gs, gy, tip]); // does not turn with the balls, and has a slot for the pins of the fork
  later("collar", (c) => { for (const w of both) c.block("bronze", about(gs, 0.028), YY(gy + w * 0.03, gy + w * 0.042), about(tip, 0.013), 0.002); });

  // ---- Steam: the stop valve, its wheel, the pipe, the lubricator. ----
  const vy = Y(engine.hand[1]);
  mover("throttle", [MID, vy, STEAM]);
  const wheelMesh = hang("throttle", (c) => handWheel(c, "castRed", P(MID, vy, STEAM), OUT, 0.155, 6));
  // ---- Cylinder cocks: a lever on the floor, a rod, and a cock under each end. ----
  mover("cocks", [TAP.s, TAP.y, TAP.z]);
  const cockMesh = hang("cocks", (c) => stander(c, P(TAP.s, TAP.y, TAP.z), TAP.long, "l", { thick: 0.008, wide: 0.024 }));
  mover("cockRod", [MID, COCKROD, COCKZ]);
  later("cockRod", (c) => {
    const z = COCKZ;
    c.rod("bright", P(MID - COCK - 0.02, COCKROD, z), P(TAP.s + 0.02, COCKROD, z), 0.008, 0.008, 10);
    for (const x of [MID - COCK, MID + COCK]) eye(c, x, z, COCKROD, 0.016, 0.01);
    pins(c, TAP.s, z, COCKROD - 0.012, TAP.y + 0.018, 0.0075);
  });
  both.forEach((w, i) => {
    mover("cock" + i, [MID + w * COCK, 0, COCKZ]);
    later("cock" + i, (c) => { const s = MID + w * COCK; ty(c, "brass", s, COCKZ, 0.17, 0.468, [[0, 0.013], [0.12, 0.013], [0.14, 0.009], [1, 0.009]], 10, 1); flat(c, "bright", 0.444, 0.462, bar([s, COCKZ], [s, COCKZ - 0.045], 0.016, 0.012, 6), { bevel: 0.002 }); pins(c, s, COCKZ - 0.045, 0.45, COCKROD + 0.014, 0.0072); });
  });

  // ---- The indicator with its reducing lever. ----
  mover("pendulum", [PEND.at[0], PEND.y, PEND.at[1]]);
  later("pendulum", (c) => {
    // Its slot rides on the end of the crosshead pin. The cord is taken off near the top.
    const [s, z] = PEND.at, slot = [[s - 0.0135, z - 1.035], [s + 0.0135, z - 1.035], [s + 0.0135, Z + 0.04], [s - 0.0135, Z + 0.04]];
    flat(c, "ash", PEND.y - 0.008, PEND.y + 0.008, [[s - 0.03, z - 1.06], [s + 0.03, z - 1.06], [s + 0.03, Z + 0.07], [s + 0.017, Z + 0.13], [s + 0.017, z + 0.03], [s - 0.017, z + 0.03], [s - 0.017, Z + 0.13], [s - 0.03, Z + 0.07]], { holes: [slot], bevel: 0.002 });
    ty(c, "brass", s, z, PEND.y - 0.012, PEND.y + 0.014, [[0, 0.016], [1, 0.016]], 14, 1);
    pins(c, s, z - PEND.cord, PEND.y, PEND.y + 0.028, 0.004);
  });
  mover("cord", [PEND.at[0], PEND.y + 0.02, PEND.at[1]]);
  later("cord", (c) => { const [s, z] = PEND.at; c.along = "s"; c.rod("rope", P(s, PEND.y + 0.02, z), P(s + 1, PEND.y + 0.02, z), 0.0024, 0.0024, 5, 0); c.along = null; });
  mover("coil", [PEND.at[0], PEND.y + 0.02, PEND.at[1] - PEND.cord]);
  later("coil", (c) => { const [s, z] = [PEND.at[0], PEND.at[1] - PEND.cord]; for (let i = 0; i < 3; i++) c.ring("rope", P(s + 0.003 * (i - 1), PEND.y + 0.013 + i * 0.004, z - 0.034 - i * 0.003), OUT, 0.03 + i * 0.002, 0.0022, 14, 4); });
  const [ds, dy, dz] = DRUM;
  mover("drum", [ds + 0.078, dy + 0.012, dz]);
  const drumMesh = hang("drum", (c) => {
    const o = (z) => P(ds + 0.078, dy + 0.012, dz + z);
    c.turned("brass", o(-0.075), o(0.085), [[0, 0.036], [0.05, 0.04], [0.13, 0.04], [0.135, 0.033], [0.17, 0.033], [0.175, 0.038], [0.22, 0.038], [0.225, 0.034], [0.97, 0.034], [1, 0.031]], 24, 1);
    c.turned("white", o(-0.03), o(0.078), [[0, 0.0348], [1, 0.0348]], 24);
    for (const w of [0.2, 0.42]) c.block("steel", about(ds + 0.078 + 0.036 * cos(w), 0.0016), YY(dy + 0.012 + 0.036 * sin(w) - 0.002, dy + 0.012 + 0.036 * sin(w) + 0.002), [dz - 0.034, dz + 0.082], 0.0005);
  });
  mover("pencil", [ds, dy, dz + 0.115]);
  later("pencil", (c) => {
    // The parallel motion that makes the small lift of the piston larger.
    const p = (x, y, z) => P(ds + x, dy + y, dz + z);
    c.rod("steel", p(-0.024, 0, 0.118), p(0.045, 0.012, 0.128), 0.0022, 0.0018, 5).rod("steel", p(-0.022, 0, 0.1), p(-0.024, 0, 0.12), 0.0024, 0.0024, 5).rod("steel", p(0, 0, 0.09), p(0.006, 0, 0.123), 0.0022, 0.0022, 5).rod("ash", p(0.043, 0.008, 0.128), p(0.043, 0.022, 0.128), 0.002, 0.0016, 5);
  });

  // ---- The barring lever leans by the wheel until it is wanted. ----
  mover("bar", [BLOCK[0], BARY, BLOCK[1]]);
  const LONGBAR = 1.42, tipBar = 0.33, barMesh = hang("bar", (c) => {
    const [s, z] = BLOCK, a = s - tipBar;
    c.turned("worn", P(a, BARY, z), P(a + LONGBAR, BARY, z), [[0, 0.012], [0.03, 0.019], [0.5, 0.021], [0.93, 0.017], [1, 0.012]], 12, 1).block("worn", [a - 0.035, a + 0.03], YY(BARY - 0.013, BARY + 0.013), [z - 0.006, z + 0.016], 0.004);
  });

  // ---- The oil can on the guides. ----
  const CAN = [55.6, 0.0, Z + SLIDE + 0.105];
  mover("can", CAN);
  const canMesh = hang("can", (c) => {
    const [s, y, z] = CAN, p = (x, w, h) => P(s + x, y + w, z + h);
    c.turned("copper", p(0, 0, 0.004), p(0, 0, 0.18), [[0, 0.055], [0.04, 0.06], [0.36, 0.058], [0.56, 0.03], [0.68, 0.014], [0.7, 0.02], [0.78, 0.02], [0.8, 0.012], [1, 0.009]], 22, 1);
    c.pipe("copper", [p(-0.02, 0, 0.08), p(-0.1, 0, 0.17), p(-0.27, 0, 0.25)], 0.0055, { bend: 0.06, n: 8 }).pipe("copper", [p(0.045, 0, 0.035), p(0.11, 0, 0.055), p(0.1, 0, 0.145), p(0.018, 0, 0.155)], 0.006, { bend: 0.04, n: 8 });
  }, 6);

  // ---- Small things that stand, made when somebody comes near. ----
  later("valves", (c) => {
    // Bonnets on the side of the gear, plain covers at the back.
    for (const [x, z] of VALVES) {
      const s = MID + x * G.valve[0], h = Z + z * G.valve[1], steam = z > 0;
      ty(c, WORK, s, h, 0.314, steam ? 0.41 : 0.402, [[0, 0.09], [0.22, 0.09], [0.24, 0.07], [0.4, 0.058], [0.6, 0.046], [1, 0.04]], 26, 3);
      nuts(c, roundOf(c, P(s, 0.334, h), OUT, 0.074, 5, 0.3), OUT, 0.0115);
      if (steam) {
        // The levers ride on the neck of the bonnet. A gland closes it round the stem.
        ty(c, "bright", s, h, 0.36, 0.488, [[0, 0.032], [1, 0.032]], 18, 3);
        ty(c, "bronze", s, h, 0.486, 0.516, [[0, 0.038], [0.4, 0.038], [0.45, 0.028], [1, 0.026]], 6, 3);
      }
      ty(c, WORK, s, h, -0.314, -0.36, [[0, 0.09], [0.5, 0.09], [0.55, 0.06], [0.9, 0.05], [1, 0.035]], 24, 3);
      nuts(c, roundOf(c, P(s, -0.337, h), IN, 0.074, 5, 0.3), IN, 0.0115);
    }
    // The stud on which the wrist plate turns.
    ty(c, BODY, MID, Z, 0.28, 0.36, [[0, 0.12], [0.2, 0.115], [0.25, 0.09], [0.6, 0.075], [1, 0.07]], 28, 3);
    nuts(c, roundOf(c, P(MID, 0.297, Z), OUT, 0.103, 6), OUT, 0.0115);
    ty(c, "steel", MID, Z, 0.36, 0.475, [[0, 0.035], [1, 0.035]], 18, 3);
    ty(c, "worn", MID, Z, 0.47, 0.492, [[0, 0.05], [0.8, 0.05], [1, 0.044]], 20, 3);
    nuts(c, [P(MID, 0.49, Z)], OUT, 0.026, { washer: false, end: 0.4 });
    // Dash pots.
    for (const x of both) {
      const s = MID + x * (G.valve[0] + G.pot.at), y = at.pots;
      skirt(c, WORK, "z", 0, 1, rounded([[s - 0.115, L0 - y - 0.082], [s + 0.115, L0 - y - 0.082], [s + 0.115, L0 - y + 0.082], [s - 0.115, L0 - y + 0.082]], 0.03, 3), [[0, 0], [0, 0.022], [-0.006, 0.03], [-0.03, 0.034]]);
      c.turned(BODY, P(s, y, 0.03), P(s, y, 0.3), [[0, 0.078], [0.1, 0.07], [0.82, 0.068], [0.84, 0.077], [0.98, 0.077], [1, 0.072], [1, 0.052]], 28).turned("oiled", P(s, y, 0.3), P(s, y, 0.22), [[0, 0.052], [1, 0.052]], 24);
      nuts(c, both.map((w) => P(s + w * 0.094, y, 0.033)), [0, 0, 1], 0.012);
      nuts(c, roundOf(c, P(s, y, 0.3), [0, 0, 1], 0.063, 4, 0.7), [0, 0, 1], 0.007, { washer: false });
      c.turned("brass", P(s, y + 0.068, 0.08), P(s, y + 0.1, 0.08), [[0, 0.009], [0.5, 0.012], [1, 0.012]], 8, 3).ring("brass", P(s, y + 0.104, 0.08), OUT, 0.013, 0.0035, 12, 5);
    }
    // A post under the hook rod.
    c.turned(WORK, P(56.32, at.hook + 0.006, 0), P(56.32, at.hook + 0.006, 0.655), [[0, 0.05], [0.03, 0.05], [0.04, 0.024], [0.1, 0.012], [0.96, 0.01], [0.97, 0.013], [1, 0.013]], 12, 3);
    // The stand of the rocker.
    skirt(c, BODY, "z", 0.12, 1, rounded([[KS - 0.13, L0 - 0.92], [KS + 0.13, L0 - 0.92], [KS + 0.13, L0 - 0.61], [KS - 0.13, L0 - 0.61]], 0.03, 3), [[0, 0], [0, 0.022], [-0.006, 0.03], [-0.03, 0.034]]);
    for (const y of [0.655, 0.875]) flat(c, BODY, y - 0.02, y + 0.02, [[KS - 0.1, 0.15], [KS + 0.1, 0.15], [KS + 0.05, 0.3], [KS + 0.045, KZ], [KS - 0.045, KZ], [KS - 0.05, 0.3]], { bevel: 0.005 });
    ty(c, BODY, KS, KZ, 0.61, 0.92, [[0, 0.028], [0, 0.044], [0.06, 0.05], [0.94, 0.05], [1, 0.044], [1, 0.028]], 22);
    c.block(BODY, about(KS, 0.02), YY(0.66, 0.87), [0.15, KZ], 0.005);
    nuts(c, both.flatMap((x) => [0.64, 0.89].map((y) => P(KS + x * 0.112, y, 0.152))), [0, 0, 1], 0.0125);
    oilCup(c, P(KS, 0.765, KZ + 0.046), 0.015);
  });
  mover("prop", [56.32, at.hook + 0.006, 0.655]);
  later("prop", (c) => flat(c, "bright", at.hook, at.hook + 0.012, bar([56.32, 0.655], [56.32 + 0.064, 0.655], 0.012, 0.009, 6), { bevel: 0.002 }));
  later("steam", (c) => {
    const r = 0.06, top = P(MID, 0, main.z);
    stopValve(c, P(MID, 0, STEAM), [0, 0, 1], OUT, r, vy - 0.03);
    nuts(c, roundOf(c, P(MID, 0, STEAM - 0.2), [0, 0, 1], 0.097, 6), [0, 0, -1], 0.012, { washer: false });
    c.turned("cast", P(MID, 0, STEAM + 0.178), P(MID, 0, STEAM + 0.27), [[0, r * 1.95], [0.35, r * 1.95], [0.36, r * 1.3], [0.7, r * 1.06], [1, r * 1.02]], 22);
    lagged(c, [P(MID, 0, STEAM + 0.26), P(MID, 0, main.z - 0.075)], 0.084, { seam: [0, 1, 0] });
    // The flange that meets the one of the main.
    c.turned("cast", P(MID, 0, main.z - 0.08), top, [[0, 0.064], [0.2, 0.08], [0.55, 0.084], [0.58, 0.125], [1, 0.125]], 24, 3);
    nuts(c, roundOf(c, P(MID, 0, main.z - 0.033), [0, 0, 1], 0.105, 6), [0, 0, -1], 0.012, { washer: false });
    nuts(c, roundOf(c, P(MID, 0, exhaust.z + 0.046), [0, 0, 1], 0.185, 8, 0.2), [0, 0, 1], 0.014, { washer: false });
    // A stay with a brass eye for the long spindle of the valve.
    c.pipe("worn", [P(MID + 0.1, 0.26, Z + 0.45), P(MID + 0.1, vy - 0.2, Z + 0.48), P(MID + 0.1, vy - 0.12, STEAM - 0.1), P(MID + 0.016, vy - 0.12, STEAM - 0.014)], 0.009, { bend: 0.05, n: 8 });
    ty(c, "brass", MID, STEAM, vy - 0.15, vy - 0.09, [[0, 0.024], [1, 0.024]], 14, 1);
    // The sight feed lubricator: water from the steam sinks into its body, and drops of oil
    // rise through the glass into the pipe.
    const o = [MID - 0.0, 0.19, 2.06], q = (y, z) => P(o[0], o[1] + y, o[2] + z);
    c.rod("brass", P(MID, 0.05, 2.16), q(0, 0.1), 0.0085, 0.0085, 9).rod("brass", P(MID, 0.05, 1.98), q(0, -0.08), 0.0085, 0.0085, 9);
    for (const z of [2.16, 1.98]) ty(c, "brass", MID, z, 0.082, 0.1, [[0, 0.02], [1, 0.018]], 6, 1);
    c.turned("brass", q(0, 0.02), q(0, 0.17), [[0, 0.012], [0.08, 0.034], [0.2, 0.044], [0.7, 0.044], [0.84, 0.03], [0.9, 0.014], [1, 0.012]], 20, 1);
    c.turned("tin", q(0, -0.07), q(0, 0.02), [[0, 0.013], [1, 0.013]], 12).turned("oiled", q(0, -0.066), q(0, -0.02), [[0, 0.007], [1, 0.005]], 8, 1);
    for (const z of [-0.075, 0.018]) c.turned("brass", q(0, z - 0.012), q(0, z + 0.012), [[0, 0.02], [1, 0.02]], 6, 1);
    for (const w of both) c.rod("brass", P(o[0] + w * 0.019, o[1], o[2] - 0.075), P(o[0] + w * 0.019, o[1], o[2] + 0.018), 0.0025, 0.0025, 5);
    c.turned("brass", q(0, 0.17), q(0, 0.19), [[0, 0.02], [1, 0.02]], 6, 1).rod("brass", q(0.02, -0.075), q(0.06, -0.075), 0.005, 0.005, 6).ring("brass", q(0.062, -0.075), OUT, 0.014, 0.0035, 12, 5);
  });
  later("fittings", (c) => {
    // Bolts round the covers and flanges of the cylinder.
    nuts(c, roundOf(c, P(C0 - 0.03, 0, Z), [1, 0, 0], 0.31, 14, 0.2).filter((p) => abs(p[2] - Z) > 0.02), [-1, 0, 0], 0.0145, { end: 0.8 });
    // The stuffing box on the back cover, with its gland on two studs.
    c.turned(WORK, P(C0 - 0.002, 0, Z), P(C0 - 0.075, 0, Z), [[0, 0.25], [0.1, 0.25], [0.12, 0.13], [0.4, 0.105], [0.8, 0.1], [1, 0.096]], 30, 3);
    c.cut("bronze", "s", order(C0 - 0.1, C0 - 0.125), bar([L0, Z - 0.09], [L0, Z + 0.09], 0.034, 0.034, 8), { bevel: 0.004 });
    c.turned("bronze", P(C0 - 0.074, 0, Z), P(C0 - 0.15, 0, Z), [[0, 0.062], [0.3, 0.062], [0.32, 0.075], [0.7, 0.075], [0.8, 0.058], [1, 0.054], [1, 0.039]], 26);
    for (const w of both) { const m = P(C0 - 0.125, 0, Z + w * 0.095); c.rod("steel", P(C0 - 0.06, 0, m[2]), m, 0.009, 0.009, 8, 0); nuts(c, [m], [-1, 0, 0], 0.016, { end: 2 }); }
    // Screws in the brass bands.
    const felt = square(0.284, 0.43, 0.2, 7);
    for (const s of [-0.355, 0.355]) felt.forEach(([l, z, u, v], i) => { if (i % 5 === 2) c.turned("brass", [MID + s, l + u * 0.0035, z + v * 0.0035], [MID + s, l + u * 0.0055, z + v * 0.0055], [[0, 0.006], [1, 0.004]], 8, 3); });
    // Holding down bolts, with the washers that a mason beds in cement.
    const down = (list, r = 0.017) => nuts(c, list, [0, 0, 1], r, { end: 1.2 });
    for (const e of both) for (const y of both) down(both.map((w) => P(MID + e * 0.51 + w * 0.09, y * 0.24 + (w > 0 ? 0.062 : -0.062) * y, PAD + 0.03)), 0.014);
    down([[-1, -0.27], [1, -0.27], [-1, 0.36], [1, 0.36]].map(([w, y]) => P(54.27 + w * 0.085, y, LEG + 0.033)));
    // Bolts through the guides into the frame, and their oil cups.
    for (const w of both) nuts(c, [54.36, 55.0, 55.62].flatMap((s) => both.map((y) => P(s, y * 0.075, Z + w * (SLIDE + 0.055)))), [0, 0, w], 0.0125);
    for (const s of [54.75, 55.28]) oilCup(c, P(s, 0, Z + SLIDE + 0.103), 0.023);
    // The post of the reducing lever, on the upper guide.
    const [s, z] = PEND.at;
    c.turned(WORK, P(s, 0.06, Z + SLIDE + 0.055), P(s, 0.06, z + 0.03), [[0, 0.045], [0.02, 0.045], [0.03, 0.022], [0.1, 0.014], [0.95, 0.012], [0.96, 0.018], [1, 0.016]], 14, 3);
    ty(c, "steel", s, z, 0.06, PEND.y + 0.02, [[0, 0.013], [0.7, 0.013], [0.71, 0.008], [1, 0.008]], 10, 1);
    nuts(c, [P(s, PEND.y + 0.014, z)], OUT, 0.012, { washer: false });
    // Pipes from both ends of the cylinder to the cock under the indicator.
    const pz = Z + 0.53;
    for (const w of both) {
      const a = MID + w * 0.43, b = ds + w * 0.035;
      c.turned("brass", P(a, dy, Z + 0.45), P(a, dy, Z + 0.48), [[0, 0.02], [1, 0.02]], 6, 3).pipe("brass", [P(a, dy, Z + 0.45), P(a, dy, pz), P(b, dy, pz)], 0.0095, { bend: 0.035, n: 8 });
      c.turned("brass", P(b, dy, pz), P(b + w * 0.022, dy, pz), [[0, 0.018], [1, 0.018]], 6, 1);
    }
    c.turned("brass", P(ds, dy, pz - 0.028), P(ds, dy, dz - 0.09), [[0, 0.016], [0.1, 0.024], [0.5, 0.024], [0.55, 0.014], [0.8, 0.014], [0.82, 0.024], [1, 0.024]], 16, 1);
    ty(c, "brass", ds, pz, dy, dy + 0.055, [[0, 0.02], [0.4, 0.018], [0.8, 0.014], [1, 0.014]], 12, 3);
    c.rod("worn", P(ds, dy + 0.05, pz), P(ds + 0.05, dy + 0.055, pz + 0.03), 0.004, 0.004, 6);
    // The indicator itself: a small cylinder with a spring, and an arm that carries the drum.
    c.turned("brass", P(ds, dy, dz - 0.09), P(ds, dy, dz + 0.1), [[0, 0.019], [0.12, 0.024], [0.5, 0.024], [0.52, 0.028], [0.6, 0.028], [0.62, 0.022], [0.92, 0.022], [0.94, 0.026], [1, 0.024]], 18, 1).rod("steel", P(ds, dy, dz + 0.1), P(ds, dy, dz + 0.215), 0.0035, 0.0035, 6);
    c.block("brass", [ds, ds + 0.09], YY(dy - 0.002, dy + 0.024), [dz - 0.09, dz - 0.077], 0.003).rod("brass", P(ds + 0.02, dy, dz + 0.02), P(ds - 0.045, dy - 0.005, dz + 0.02), 0.003, 0.003, 6);
    // The little pulley that leads the cord to the drum.
    c.block("brass", [ds - 0.05, ds + 0.03], YY(dy + 0.03, dy + 0.038), [dz - 0.064, dz - 0.054], 0.002);
    // Cocks and drain pipes.
    for (const w of both) {
      const x = MID + w * COCK, y = 0.2;
      c.turned("brass", P(x, y, Z - 0.44), P(x, y, COCKZ - 0.03), [[0, 0.016], [0.2, 0.016], [0.22, 0.024], [0.4, 0.024], [0.45, 0.016], [0.7, 0.024], [0.95, 0.024], [1, 0.015]], 12, 1);
      c.pipe("copper", [P(x, y, COCKZ - 0.02), P(x, y, 0.12), P(x - w * 0.05, y + 0.12, 0.045), P(x - w * 0.05, y + 0.42, 0.04)], 0.0105, { bend: 0.06, n: 9 });
    }
    // The stand of the lever.
    const [ls, ll] = [TAP.s, TAP.y];
    c.block("iron", about(ls, 0.1), YY(ll - 0.04, ll + 0.04), [0, 0.02], 0.005).studs("worn", both.map((w) => P(ls + w * 0.08, ll, 0.02)), [0, 0, 1], 0.01);
    for (const w of both) flat(c, "iron", ll + w * 0.02 - 0.004, ll + w * 0.02 + 0.004, [[ls - 0.035, 0.018], [ls + 0.035, 0.018], [ls + 0.015, TAP.z + 0.015], [ls - 0.015, TAP.z + 0.015]]);
  });
  later("oily", (c) => {
    // A tray of zinc under the crank, and oil that got away from it.
    const tray = [S0 - DISC - 0.07, S0 + DISC + 0.07], y = [-0.3, 0.3], z = PLINTH + 0.003, tl = YY(...y);
    c.shade = 0.8;
    c.box("tin", tray, tl, [z, z + 0.005], "oiled");
    for (const x of tray) c.box("tin", about(x, 0.003), tl, [z, z + 0.06]).rod("tin", [x, tl[0], z + 0.06], [x, tl[1], z + 0.06], 0.005, 0.005, 6);
    for (const l of tl) c.box("tin", tray, about(l, 0.003), [z, z + 0.06]).rod("tin", [tray[0], l, z + 0.06], [tray[1], l, z + 0.06], 0.005, 0.005, 6);
    c.shade = 1;
    // A dished tray for the can, and a rag beside it.
    c.turned("tin", P(CAN[0], 0, CAN[2] - 0.002), P(CAN[0], 0, CAN[2] + 0.018), [[0, 0], [0, 0.075], [1, 0.085], [1, 0.081], [0.2, 0.072], [0.15, 0]], 22);
    c.surface("duck", Array.from({ length: 7 }, (_, i) => Array.from({ length: 9 }, (_, j) => { const u = i / 6, v = j / 8; return P(54.42 + 0.17 * u + 0.02 * sin(v * 7), -0.07 + 0.15 * v + 0.02 * sin(u * 9), Z + SLIDE + 0.07 + 0.045 * (1 - abs(2 * v - 1)) + 0.012 * abs(sin(u * 6 + v * 5))); })));
    // The block on which the barring lever turns.
    slab(c, about(BLOCK[0], 0.1), [BARY - 0.12, BARY + 0.1], [0, 0.12]);
    c.cut(WORK, "s", about(BLOCK[0], 0.05), [[-0.08, 0.12], [0.08, 0.12], [0.035, 0.3], [0.03, BLOCK[1] - 0.05], [-0.03, BLOCK[1] - 0.05], [-0.035, 0.3]].map(([y, h]) => [L0 - BARY - y, h]), { bevel: 0.006 });
    ty(c, WORK, BLOCK[0], BLOCK[1] - 0.045, BARY - 0.045, BARY + 0.045, [[0, 0.024], [1, 0.024]], 14, 1);
  });
  // A rail of brass tube on turned posts, on the side of the walk, round the end of the pit,
  // and behind the crank.
  later("rails", (c) => {
    const run = (points, closed = true) => {
      points.forEach(([s, y], i) => {
        c.turned("cast", P(s, y, 0), P(s, y, 0.09), [[0, 0.055], [0.15, 0.055], [0.2, 0.048], [0.5, 0.026], [1, 0.02]], 14).studs("worn", both.map((w) => P(s + w * 0.04, y, 0.014)), [0, 0, 1], 0.007);
        c.turned("bright", P(s, y, 0.08), P(s, y, 0.93), [[0, 0.0155], [0.5, 0.014], [1, 0.0135]], 12);
        for (const z of [0.5, 0.95]) c.ball("brass", P(s, y, z), 0.029, 9);
        c.turned("brass", P(s, y, 0.97), P(s, y, 1.01), [[0, 0.012], [0.4, 0.016], [1, 0.004]], 10);
        const next = points[i + 1];
        if (next) for (const z of [0.5, 0.95]) c.rod("brass", P(s, y, z), P(...next, z), 0.0135, 0.0135, 10, 0);
      });
    };
    const edge = Y(engine.pit.l[0]) + 0.05;
    run([[50.62, edge], [51.3, edge], [51.9, edge]]);
    run([[52.92, edge], [53.55, edge], [54.42, edge], [54.42, 1.62], [54.42, 1.22]]);
    run([[51.62, 0.3], [51.62, -0.58], [52.45, -0.58], [53.25, -0.58], [54.05, -0.58]]);
    // A ring on the corner post in which the barring lever stands.
    c.ring("worn", P(54.47, edge - 0.06, 0.97), [0, 0, 1], 0.032, 0.005, 16, 6).rod("worn", P(54.42, edge, 0.97), P(54.445, edge - 0.03, 0.97), 0.005, 0.005, 6);
  });

  f.grab("throttle", wheelMesh, P(MID, vy, STEAM), [0.36, 0.14, 0.36]);
  f.grab("wrist", wristMesh, P(MID, at.plate + 0.16, Z + 0.35), [0.16, 0.36, 0.27]);
  f.grab("hook", hookMesh, P(KS + LONG.hook + 0.17, at.hook, HOOKZ), [0.36, 0.12, 0.14]);
  f.grab("cocks", cockMesh, P(TAP.s, TAP.y, 0.6), [0.16, 0.16, 0.8]);
  f.grab("governor", headMesh, P(gs, gy, tip - 0.2), [0.62, 0.62, 0.62]);
  f.grab("bar", barMesh, P(BLOCK[0] + 0.45, BARY, BLOCK[1]), [1.1, 0.14, 0.14]);
  f.grab("oil", canMesh, P(CAN[0] - 0.05, 0, CAN[2] + 0.12), [0.34, 0.18, 0.26]);
  f.grab("card", drumMesh, P(ds + 0.02, dy, dz + 0.02), [0.22, 0.18, 0.3]);
  return { nodes, cover, lid };
}

// What is left after a wreck. frame is the fitter of the side where it happens.
export function ruin(f, what, hung) {
  const c = bench([0, 0, 0], 5);
  let seed = 11;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (what === "head") {
    c.open = 3;
    // Darker the deeper one looks into the bore.
    const deep = (x) => P(C0 + 0.06 + (C1 + 0.001 - C0 - 0.06) * x, 0, Z);
    for (const [x0, x1, light] of [[0, 0.4, 0.3], [0.4, 0.75, 0.45], [0.75, 1, 0.65]]) { c.shade = light; c.turned("worn", deep(x0), deep(x1), x0 ? [[0, BORE], [1, BORE]] : [[0, 0], [0, BORE], [1, BORE]], 36); }
    c.shade = 1;
    c.turned("worn", deep(1), P(C1 + 0.004, 0, Z), [[0, BORE], [1, BORE], [1, 0.285]], 36);
    c.open = 5;
    for (let i = 0; i < 12; i++) { const a = 0.26 + (i * PI) / 6, y = 0.258 * cos(a), z = Z + 0.258 * sin(a), long = 0.012 + 0.06 * abs(sin(i * 5.3)); c.rod("steel", P(C1 - 0.01, y, z), P(C1 + long, y + 0.012 * sin(i * 3), z), 0.0105, 0.0085, 7); }
    // Its bolts lie about, with a pool of water that came out behind it.
    for (let i = 0; i < 9; i++) { const s = 57.75 + 0.75 * chance(), y = 0.75 * (chance() - 0.35), a = TAU * chance(); c.rod("steel", P(s, y, 0.013), P(s + 0.07 * cos(a), y + 0.07 * sin(a), 0.013), 0.0105, 0.0105, 7).studs("worn", [P(s, y, 0.013)], [-cos(a), sin(a), 0.1], 0.018, 1); }
    const pool = Array.from({ length: 22 }, (_, i) => { const a = (i * TAU) / 22, r = 1 + 0.08 * sin(a * 3 + 1) + 0.05 * sin(a * 2); return P(57.95 + 0.52 * r * cos(a), 0.12 + 0.62 * r * sin(a), 0.004); });
    c.face("wet", ...pool);
    const off = bench(P(C1, 0, Z));
    hung.lid(off);
    const head = f.put(off, "engine:headOff");
    head.position.copy(three(P(58.02, 0.18, 0.115)));
    head.rotation.set(0.35, 0.4, PI / 2 - 0.3);
    f.fine.push(head);
    const p = bench(P(MID, 0, Z), 4);
    p.turned("iron", P(MID - 0.07, 0, Z), P(MID + 0.06, 0, Z), [[0, 0], [0, BORE - 0.004], [0.25, BORE - 0.002], [0.28, BORE - 0.01], [0.36, BORE - 0.01], [0.39, BORE - 0.002], [0.62, BORE - 0.002], [0.65, BORE - 0.01], [0.73, BORE - 0.01], [0.76, BORE - 0.002], [1, BORE - 0.004], [1, 0]], 36).turned("worn", P(MID + 0.059, 0, Z), P(MID + 0.11, 0, Z), [[0, 0.07], [0.9, 0.065], [1, 0.055], [1, 0]], 6, 3);
    const piston = f.put(p, "engine:piston");
    f.fine.push(piston);
    const mesh = f.put(c, "engine:bore");
    f.fine.push(mesh);
    return { parts: [head, piston, mesh], piston };
  }
  // A burst wheel. A third of the rim is gone, and the arms that held it.
  const y0 = WHEEL - WIDE / 2, y1 = WHEEL + WIDE / 2, section = [[y0, WR], [y1, WR], [y1, WR - TK * 2.1], [WHEEL + WIDE * 0.06, WR - TK * 1.5], [WHEEL + WIDE * 0.05, WR - TK * 3.3], [WHEEL - WIDE * 0.05, WR - TK * 3.3], [WHEEL - WIDE * 0.06, WR - TK * 1.5], [y0, WR - TK * 2.1]];
  const from = TAU / 3, to = (2 * TAU) / 3, b = bench(P(S0, 0, Z));
  sector(b, BODY, section, [to + 0.05, TAU + from - 0.08], 46, (x, y, h) => P(S0 + x, y, Z + h));
  hubAndArms(b, (i) => { const a = ((i + 0.5) * TAU) / SPOKES; return a > from && a < to ? 0.24 + 0.2 * (i % 2) : 1; });
  const broken = b.mesh(f.material, "engine:broken");
  broken.position.set(0, 0, 0);
  hung.crank.add(broken);
  f.fine.push(broken);
  // One piece leans out of the pit, one lies on the floor before it, a third stands behind the belt.
  const arc = (s, y, half, lean, sink, way = 1) => { const low = WR * cos(half), cl = cos(lean), sl = sin(lean); sector(c, BODY, section, [PI / 2 - half, PI / 2 + half], 10, (x, h, k) => { const e = k - low + TK * 2; return P(s + way * (x * cl - e * sl), y + (h - WHEEL) * 0.96, 0.012 - sink + e * cl + x * sl + WR * sin(half) * max(0, sl)); }); };
  arc(54.75, 1.62, 0.34, 0, 0);
  arc(53.35, 1.68, 0.3, 0.95, 0.7);
  arc(51.0, 1.62, 0.24, -0.6, 0.55, -1);
  for (const [s, y, long, turn] of [[54.62, 0.98, 0.62, 0.35], [55.25, 1.75, 0.42, 2.2], [53.95, 2.55, 0.5, -0.4]]) c.turned(BODY, P(s, y, 0.045), P(s + long * cos(turn), y + long * sin(turn) * 0.6, 0.05), [[0, 0.012], [0.02, 0.05], [0.5, 0.046], [0.97, 0.042], [1, 0.01]], 10, 1);
  for (let i = 0; i < 34; i++) c.lump(i % 3 ? "steel" : "iron", P(54.2 + 1.5 * chance(), 0.95 + 1.5 * chance(), 0.012), 0.012 + 0.034 * chance(), chance);
  const pieces = f.put(c, "engine:pieces");
  f.fine.push(pieces);
  return { parts: [pieces, broken] };
}

// One side: the nodes of a frame, and how they follow the state.
export function runner(nodes, { way, gov }) {
  const o = freshPose(), g = G.balls, S = 0.066; // S: how far the cord runs from the pin for a turn of the drum
  const restTurn = new T.Quaternion().setFromEuler(new T.Euler(0.03, 0, -PI / 2 + 0.02, "XYZ")), work = new T.Quaternion(), z = new T.Vector3(0, 0, 1);
  const edge = Y(engine.pit.l[0]) + 0.05, restAt = three(P(54.47, edge - 0.06, 1.1)), workAt = three(P(BLOCK[0], BARY, BLOCK[1]));
  const canAt = nodes.can.position.clone(), round = [[0, 0, 0], [-0.2, 0.1, 0.5], [S0 - canAt.x + 0.35, BEAR, 0.42], [S0 - canAt.x + 0.72, 0, 0.45], [54.95 - canAt.x + 0.3, 0.72, -0.2], [-0.2, 0.05, 0.5], [0, 0, 0]];
  let slack = 0, lift = 0, hooked = 0, idle = 1, oiling = 1, oil = null, work01 = 0;
  const valveNodes = [0, 1, 2, 3].map((i) => [nodes["valveRod" + i], nodes["lever" + i], VALVES[i][0] * VALVES[i][1]]), pair = [0, 1].map((i) => ({ x: i ? -1 : 1, claw: nodes["claw" + i], arm: nodes["arm" + i], cam: nodes["cam" + i], trip: nodes["tripRod" + i], pot: nodes["potRod" + i], plunger: nodes["plunger" + i], ball: nodes["ball" + i], link: nodes["ballLink" + i], cock: nodes["cock" + i] }));
  return {
    pose: o,
    show(e, ctl, ease, dt, broken) {
      const { throttle, cocks, governor } = ctl;
      lift += ((1 - e.hook) * 0.062 - lift) * min(1, ease * 1.5);
      pose(o, e, e.hook > 0.95 && lift < 0.004 ? 0 : lift);
      nodes.crank.rotation.z = e.theta;
      nodes.rod.position.x = o.pin[0]; nodes.rod.position.y = o.pin[1]; nodes.rod.rotation.z = o.rod;
      nodes.cross.position.x = o.cross;
      nodes.strap.position.x = o.ecc[0]; nodes.strap.position.y = o.ecc[1]; nodes.strap.rotation.z = o.strap;
      nodes.rocker.rotation.z = o.rock - PI / 2;
      nodes.hook.position.x = o.hook[0]; nodes.hook.position.y = o.hook[1]; nodes.hook.rotation.z = o.hang;
      nodes.prop.rotation.z = 1.5 * min(1, lift / 0.05);
      nodes.plate.rotation.z = -o.phi;
      for (let i = 0; i < 4; i++) { const [rod, lever, x] = valveNodes[i]; rod.position.x = o.from[i][0]; rod.position.y = o.from[i][1]; rod.rotation.z = o.lean[i]; lever.rotation.z = x * o.lever[i]; }
      for (let i = 0; i < 2; i++) {
        const p = pair[i];
        p.arm.rotation.z = p.x * o.arm[i];
        // Knocked off the hook stands out, and slips back over the block when the lever returns.
        const apart = o.lever[i] - o.arm[i], out = o.free[i] ? 0.42 : min(0.42, max(0, (o.arm[i] - o.lever[i]) * 1.6));
        p.claw.rotation.z += (p.x * (apart > 0.02 ? 0.42 : out) - p.claw.rotation.z) * min(1, ease * 3);
        p.cam.rotation.z = o.cam[i];
        p.trip.position.x = o.trip[i][0]; p.trip.position.y = o.trip[i][1]; p.trip.rotation.z = o.reach[i];
        p.pot.position.y = p.plunger.position.y = o.drop[i];
        p.pot.rotation.z = o.stem[i] - PI / 2;
        const w = i ? -1 : 1;
        p.ball.position.x = w * g.off; p.ball.rotation.z = w * o.fly;
        p.link.position.x = w * g.on; p.link.position.y = -o.low - o.link;
        p.link.rotation.z = -w * atan2(g.off + g.hold * sin(o.fly) - g.on, o.link);
      }
      nodes.sleeve.position.y = -o.low - o.link;
      nodes.collar.position.y = o.collar;
      nodes.fork.rotation.z = o.fork;
      nodes.spin.rotation.y = -(e.spindle ?? e.theta * 2.2) * 0.65;
      slack += ((governor ? 0 : 1) - slack) * min(1, ease * 0.5);
      nodes.govPulley.rotation.z += governor ? ((e.turns * TAU * dt) % TAU) * (PULLEY.r / PULLEY.to) : 0;
      gov.show(e.theta * PULLEY.r, way * -0.07 * slack, slack);
      nodes.throttle.rotation.z += (-throttle * 14 - nodes.throttle.rotation.z) * ease;
      // The lever of the cocks, its rod, and the plugs that it turns.
      const turn = (e.cocks ?? cocks) * 1.5 - 0.75, x = 0.045 * sin(turn), h = COCKZ - 0.045 * cos(turn);
      nodes.cockRod.position.x = MID + x; nodes.cockRod.position.y = h;
      nodes.cocks.rotation.z = -atan2(x, h - TAP.z);
      for (const p of pair) p.cock.rotation.z = turn;
      // The reducing lever follows the crosshead. Only while a card is drawn is the cord on the drum.
      const swing = atan2(o.cross - PEND.at[0], PEND.at[1] - Z), taking = e.pencil ? 1 : 0;
      nodes.pendulum.rotation.z = swing;
      hooked = taking;
      const cx = PEND.at[0] + PEND.cord * sin(swing), cz = PEND.at[1] - PEND.cord * cos(swing), gx = DRUM[0] + 0.045 - cx, gz = DRUM[2] - 0.05 - cz, far = sqrt(gx * gx + gz * gz);
      nodes.cord.visible = hooked > 0;
      nodes.coil.visible = !hooked;
      nodes.cord.position.x = nodes.coil.position.x = cx; nodes.cord.position.y = nodes.coil.position.y = cz;
      nodes.cord.rotation.z = atan2(gz, gx);
      nodes.cord.scale.x = far;
      nodes.drum.rotation.y = hooked ? (far - 1.27) / 0.04 : 0;
      nodes.pencil.position.y = DRUM[2] + 0.115 + (hooked ? 0.028 * min(1, max(0, (e.ends ? e.ends[0] - 101 : 300) / 700)) : 0);
      // The bar follows one lug up, and drops back while the next goes by.
      const b = e.bar ?? 0;
      work01 += (b - work01) * min(1, dt * 7);
      const ratio = TAU / LUGS, t = (((e.theta / ratio) % 1) + 1) % 1, stroke = t < 0.6 ? t / 0.6 : 0.5 + 0.5 * cos((PI * (t - 0.6)) / 0.4);
      work.setFromAxisAngle(z, 0.36 - 0.5 * stroke);
      nodes.bar.position.lerpVectors(restAt, workAt, work01);
      nodes.bar.quaternion.slerpQuaternions(restTurn, work, work01);
      // The can goes round by itself when somebody has taken it.
      if (oil !== null && e.oil > oil + 0.015 && oiling >= 1) oiling = 0;
      oil = e.oil;
      if (oiling < 1) oiling = min(1, oiling + dt / 3.4);
      const u = oiling * (round.length - 1), i = min(round.length - 2, Math.floor(u)), q = u - i, s = q * q * (3 - 2 * q), a = round[i], d = round[i + 1];
      nodes.can.position.set(canAt.x + a[0] + (d[0] - a[0]) * s, canAt.y + a[2] + (d[2] - a[2]) * s, canAt.z + a[1] + (d[1] - a[1]) * s);
      nodes.can.rotation.z = 0.5 * sqrt(sin(PI * oiling) + 1e-9);
      if (broken?.piston) broken.piston.position.x = o.cross + MID - 55;
    },
  };
}
// The clip that holds the last card, on a band round the steam pipe.
const clip = (s, y, z) => {
  const c = bench([0, 0, 0], 6);
  c.turned("worn", P(MID, 0, z - 0.012), P(MID, 0, z + 0.012), [[0, 0.086], [0, 0.092], [1, 0.092], [1, 0.086]], 22);
  c.rod("worn", P(MID - 0.06, 0.07, z), P(s + 0.05, y - 0.012, z), 0.006, 0.006, 8);
  c.block("oak", about(s, 0.095), YY(y - 0.014, y - 0.002), about(z, 0.057), 0.003);
  c.block("brass", about(s, 0.02), YY(y - 0.002, y + 0.004), [z + 0.04, z + 0.066], 0.002).rod("brass", P(s - 0.02, y + 0.004, z + 0.052), P(s + 0.02, y + 0.004, z + 0.052), 0.0045, 0.0045, 8);
  return c;
};
export const marks = { clip, mid: MID, card: [MID - 0.17, 0.12, 2.02], plate: [MID + 0.495, 0.3015, Z], pulley: PULLEY, gov: GOV };
export { P, Y, WHEEL };
