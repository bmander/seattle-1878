import { DECK, counter, sense, slip } from "./millPlan.js";
import { about, bench, belt, both, coupling, nuts, oilCup, order, pedestal, pulley, rounded, timber } from "./millParts.js";
import { slipLine } from "./millSaws.js";
// What the countershaft drives besides the saw, under the floor: the drum that hauls the
// carriage, and the shaft of the log chains. The carriage goes back by two friction wheels
// that are pressed together, and forward, slower, by a belt that an idler draws tight.
// Nothing is known of how it was done here. Mills of the time had such gear.
const { PI, cos, sin, min, max } = Math;
const L = [0, 1, 0], S = [1, 0, 0];
// Where the drum and the pinion of the chains stand in millSaws.js.
const DRUM = { s: 18.9, l: -0.93, z: 0.17, r: 0.125, winds: 0.1 };
const HEAD = { l: 6.78, r: 0.29 }, PINION = { s: slip.skids[2] + 0.45, l: HEAD.l - 0.19, z: slipLine(HEAD.l) - 0.03 - HEAD.r - 0.42, r: 0.24, gear: 3.6 };
const LOW = -0.72, first = { s: DRUM.s + 0.54, wide: 0.31, press: 0.27, slow: 0.13 }, second = { press: 0.27, slow: 0.28, out: 0.35 };
const FROM = { l: -1.35, r: 0.16 }, PRESS = -0.5, SLOW = -0.3;
const north = { l: 5.75, r: 0.11, corner: 0.13 };

// A bevel wheel of cast iron. Its cone has its point where the two shafts meet, both wheels
// are alike, and turned by half a tooth against each other their teeth mesh all the way round.
// The flanks are true involutes, drawn on the back cone.
function bevel(sh, axis, tip, r, n, shaft, half = 0) {
  const put = (k, x, y) => (axis === "l" ? [tip[0] + x, tip[1] + k, tip[2] + y] : [tip[0] + k, tip[1] + x, tip[2] + y]), H = Math.SQRT1_2, m = (2 * r) / n;
  const rv = r / H, base = rv * cos(PI / 9), inv = (q) => { const a = Math.acos(min(1, base / q)); return Math.tan(a) - a; }, wide = (h) => (rv * (PI / (2 * n) * H * 0.97 + inv(rv) - inv(max(base, rv + h)))) / r;
  // One flank from the root to the tip: how high over the cone, and how far from the middle.
  const flank = [-1.2, -0.6, 0, 0.5, 0.9].map((q) => [q * m, wide(q * m) + (q < -1 ? 0.004 : 0)]), small = 0.68, last = flank.length - 1;
  const at = (w, q, h) => { const t = (r + h * H) * q; return put(-(r - h * H) * q, t * cos(w), t * sin(w)); }, deep = -1.2 * m, rim = deep - 0.015;
  for (let i = 0; i < n; i++) {
    const w = ((i + half) * 2 * PI) / n, next = w + (2 * PI) / n, p = (e, j, q) => at(w + e * flank[j][1], q, flank[j][0]), foot = flank[0][1];
    for (const e of both) for (let j = 0; j < last; j++) sh.face(j ? "worn" : "oiled", p(e, j, 1), p(e, j, small), p(e, j + 1, small), p(e, j + 1, 1));
    sh.face("steel", p(-1, last, 1), p(1, last, 1), p(1, last, small), p(-1, last, small));
    for (const q of [1, small]) for (let j = 0; j < last; j++) sh.face(q === 1 ? "worn" : "cast", p(-1, j, q), p(1, j, q), p(1, j + 1, q), p(-1, j + 1, q));
    // The bottom of the gap, and the rim that carries the teeth.
    sh.face("oiled", at(w + foot, 1, deep), at(next - foot, 1, deep), at(next - foot, small, deep), at(w + foot, small, deep));
    for (const [a, b] of [[w - foot, w + foot], [w + foot, next - foot]]) {
      for (const q of [1, small]) sh.face("cast", at(a, q, deep), at(b, q, deep), at(b, q, rim), at(a, q, rim));
      sh.face("cast", at(a, 1, rim), at(b, 1, rim), at(b, small, rim), at(a, small, rim));
    }
  }
  // A web with holes between rim and hub, and a hub with a set screw over the key.
  const ring = (R, k, a = 0, x = 0, y = 0) => Array.from({ length: k }, (_, i) => [x + R * cos(a + (i * 2 * PI) / k), y + R * sin(a + (i * 2 * PI) / k)]), across = axis === "l" ? [tip[0], tip[2]] : [tip[1], tip[2]], mid = -r * 0.86, hub = shaft * 1.5 + 0.004;
  const flat = (points) => points.map(([x, y]) => [x + across[0], y + across[1]]), web = (r + rim * H) * 0.81, R = (web + hub) / 2;
  sh.cut("cast", axis, about(tip[axis === "l" ? 1 : 0] + mid, 0.006), flat(ring(web, 26)), { holes: [0, 1, 2, 3, 4].map((i) => { const a = (i * 2 * PI) / 5; return flat(ring((web - hub) * 0.27, 8, a, R * cos(a), R * sin(a))); }) });
  sh.turned("cast", put(-r * 0.72, 0, 0), put(-r - 0.052, 0, 0), [[0, shaft], [0, hub * 0.94], [0.08, hub], [0.24, hub * 1.03], [0.3, hub * 1.2], [0.44, hub * 1.2], [0.52, hub * 1.03], [0.94, hub], [1, hub * 0.94], [1, shaft]], 20);
  sh.block("worn", ...[put(-r * 0.7, -0.2 * shaft, shaft * 0.8), put(-r - 0.062, 0.2 * shaft, shaft * 1.22)].reduce((a, b) => a.map((x, i) => order(x, b[i]))), 0.001);
  return nuts(sh, [put(-r - 0.032, 0, -hub)], [0, 0, -1], 0.011, { washer: false, end: 0.7 });
}

// under is the shop of the countershaft, for what turns with it.
export function onCountershaft(b) {
  const at = (l) => [counter.s, l, counter.z], corner = north.l;
  pulley(b, "iron", at(FROM.l), L, FROM.r, 0.15, { n: 4, shaft: 0.06 });
  b.rod("steel", at(counter.l[1] - 0.02), at(corner - north.corner * 0.7), 0.045, 0.045, 16);
  coupling(b, at(counter.l[1]), L, 0.061);
  bevel(b, "l", at(corner), north.corner, 26, 0.045);
}

export function feeds(f) {
  const { put, later } = f, A = (l) => [first.s, l, LOW], B = (l) => [DRUM.s, l, LOW], D = (l) => [DRUM.s, l, DRUM.z];
  // --- To the carriage. ---
  let b = bench(A(0), 4);
  b.rod("steel", A(-1.72), A(0), 0.032, 0.032, 14);
  pulley(b, "iron", A(FROM.l), L, first.wide, 0.15, { shaft: 0.032 });
  pulley(b, "iron", A(SLOW), L, first.slow, 0.14, { shaft: 0.032, n: 4 });
  // Its face is of paper or leather, pressed hard between two iron plates.
  b.turned("leather", A(PRESS - 0.05), A(PRESS + 0.05), [[0, first.press - 0.03], [0.04, first.press], [0.96, first.press], [1, first.press - 0.03]], 32);
  b.turned("iron", A(PRESS - 0.062), A(PRESS + 0.062), [[0, 0], [0, first.press - 0.028], [1, first.press - 0.028], [1, 0]], 28).circle("worn", A(PRESS - 0.062), [0, -1, 0], 0.17, 6, 0.013);
  const driver = put(b, "feedShaft");
  b = bench(B(0), 4);
  b.rod("steel", B(-1.04), B(0), 0.032, 0.032, 14);
  pulley(b, "iron", B(PRESS), L, second.press - 0.002, 0.13, { shaft: 0.032 });
  pulley(b, "iron", B(SLOW), L, second.slow, 0.14, { shaft: 0.032 });
  pulley(b, "iron", B(DRUM.l), L, second.out, 0.12, { shaft: 0.032 });
  const driven = put(b, "feedDrum");
  b = bench(D(0));
  pulley(b, "iron", D(DRUM.l), L, DRUM.r, 0.12, { shaft: 0.028, n: 5, round: 28 });
  b.rod("worn", D(-0.99), D(-0.8), 0.028, 0.028, 12);
  const onDrum = put(b, "drumPulley");
  const long = belt(f, "feedBelt", { plane: "s", at: FROM.l, wide: 0.12, a: [counter.s, counter.z, FROM.r], b: [first.s, LOW, first.wide], turn: -sense.counter, sag: 0.1, thick: 0.006, joints: 4, shade: 1 });
  const slow = belt(f, "slowBelt", { plane: "s", at: SLOW, wide: 0.11, a: [first.s, LOW, first.slow], b: [DRUM.s, LOW, second.slow], turn: -sense.counter, sag: 0.012, thick: 0.006, joints: 2, shade: 1 });
  const rise = belt(f, "drumBelt", { plane: "s", at: DRUM.l, wide: 0.1, a: [DRUM.s, LOW, second.out], b: [DRUM.s, DRUM.z, DRUM.r], turn: 1, sag: 0, thick: 0.006, joints: 2 });
  // The idler that draws the slow belt tight.
  const pivot = [first.s - 0.1, SLOW, LOW - 0.62];
  b = bench(pivot, 4);
  b.cut("iron", "l", about(SLOW - 0.075, 0.008), [[pivot[0] - 0.02, pivot[2]], [pivot[0] + 0.02, pivot[2]], [pivot[0] - 0.13, pivot[2] + 0.27], [pivot[0] - 0.17, pivot[2] + 0.27]], { bevel: 0.002 });
  b.rod("iron", [pivot[0], SLOW - 0.12, pivot[2]], [pivot[0], SLOW + 0.12, pivot[2]], 0.014, 0.014, 10).turned("worn", [pivot[0] - 0.15, SLOW - 0.065, pivot[2] + 0.27], [pivot[0] - 0.15, SLOW + 0.065, pivot[2] + 0.27], [[0, 0], [0, 0.045], [0.5, 0.047], [1, 0.045], [1, 0]], 16);
  const idler = put(b, "feedIdler");
  later("feedStand", () => {
    const c = bench([0, 0, 0], 4), foot = LOW - 0.17;
    for (const [l, w, e] of [[-0.1, DRUM.s, first.s], [-0.74, DRUM.s, first.s], [-1.6, first.s, first.s]]) {
      timber(c, [w - 0.2, e + 0.2], about(l, 0.07), [foot - 0.17, foot], "board");
      for (const s of w === e ? [w] : [w - 0.12, e + 0.12]) timber(c, about(s, 0.07), about(l, 0.068), [DECK, foot - 0.17], "floor");
      for (const s of new Set([w, e])) pedestal(c, "iron", [s, l, LOW], 0.032, 0.09, foot);
    }
    for (const s of [DRUM.s - 0.2, first.s + 0.2]) timber(c, about(s, 0.08), [-1.7, 0.02], [DECK, DECK + 0.14], "floor");
    timber(c, about(pivot[0], 0.05), about(SLOW, 0.14), [DECK, pivot[2] - 0.045], "floor");
    // The arm of the idler turns between two ears.
    for (const w of both) c.cut("cast", "l", about(SLOW + w * 0.105, 0.009), [[pivot[0] - 0.045, pivot[2] - 0.045], [pivot[0] + 0.045, pivot[2] - 0.045], [pivot[0] + 0.02, pivot[2] + 0.012], [pivot[0] + 0.008, pivot[2] + 0.022], [pivot[0] - 0.008, pivot[2] + 0.022], [pivot[0] - 0.02, pivot[2] + 0.012]], { bevel: 0.002 });
    c.block("cast", about(pivot[0], 0.048), about(SLOW, 0.135), [pivot[2] - 0.046, pivot[2] - 0.034], 0.003);
    // The belt comes up through a slot in the floor between two strips of iron.
    c.open = 5;
    c.face("soot", [DRUM.s - 0.21, DRUM.l - 0.062, 0.0095], [DRUM.s + 0.21, DRUM.l - 0.062, 0.0095], [DRUM.s + 0.21, DRUM.l + 0.062, 0.0095], [DRUM.s - 0.21, DRUM.l + 0.062, 0.0095]);
    for (const x of both) c.box("worn", about(DRUM.s, 0.24), about(DRUM.l + x * 0.075, 0.012), [0.008, 0.013]);
    return c;
  });

  // --- To the log chains: a bevel wheel, a shaft along the mill, and a belt that slips
  // until an idler presses on it. ---
  const N = (s) => [s, north.l, counter.z];
  b = bench(N(counter.s), 4);
  bevel(b, "s", N(counter.s), north.corner, 26, 0.036, 0.5);
  b.rod("steel", N(PINION.s - 0.25), N(counter.s - north.corner * 0.7), 0.036, 0.036, 14);
  pulley(b, "iron", N(PINION.s), S, north.r, 0.14, { shaft: 0.036, n: 4 });
  for (const s of [21.4, 25.2]) coupling(b, N(s), S, 0.036);
  const cross = put(b, "chainShaft");
  const haul = belt(f, "chainBelt", { plane: "l", at: PINION.s, wide: 0.11, a: [north.l, counter.z, north.r], b: [PINION.l, PINION.z, PINION.r], turn: 1, sag: 0.02, thick: 0.006, joints: 3 });
  // Its lever hangs from the end of the rod that comes in from the boom man.
  const hang = [PINION.s - 0.09, 6.9, PINION.z + 0.37], d = [PINION.l - north.l, PINION.z - counter.z], far = Math.hypot(...d), u = d.map((x) => x / far), t = 0.62, out = north.r + (PINION.r - north.r) * t + 0.052;
  const press = [north.l + d[0] * t + u[1] * out, counter.z + d[1] * t - u[0] * out];
  b = bench(hang);
  const bow = PINION.l + PINION.r + 0.09;
  b.pipe("iron", [[hang[0], hang[1], hang[2]], [hang[0], bow, PINION.z + 0.06], [hang[0], bow - 0.05, PINION.z - 0.24], [hang[0], ...press]], 0.013, { bend: 0.12, n: 8 });
  b.rod("worn", [hang[0] - 0.02, ...press], [PINION.s + 0.075, ...press], 0.011, 0.011, 8).turned("worn", [PINION.s - 0.062, ...press], [PINION.s + 0.062, ...press], [[0, 0], [0, 0.043], [0.5, 0.046], [1, 0.043], [1, 0]], 16).rod("worn", [hang[0] - 0.03, hang[1], hang[2]], [hang[0] + 0.05, hang[1], hang[2]], 0.018, 0.018, 10);
  const lean = put(b, "chainIdler");
  later("chainStand", () => {
    const c = bench([0, 0, 0], 4), foot = counter.z - 0.17;
    for (const s of [PINION.s + 0.2, 21.1, 24.9, 28.5]) {
      timber(c, about(s, 0.07), about(north.l, 0.24), [foot - 0.17, foot], "board");
      for (const w of both) timber(c, about(s, 0.068), about(north.l + w * 0.16, 0.06), [DECK, foot - 0.17], "floor");
      // A plain bearing across the shaft: a sole with two bolts, a body, and a cap on brasses.
      const l = north.l, z = counter.z, Q = (pts) => pts.map(([x, y]) => [l + x, y]), high = foot + 0.022;
      c.cut("cast", "s", about(s, 0.05), rounded(Q([[-0.15, foot], [0.15, foot], [0.15, high], [-0.15, high]]), 0.008, 2).map((q) => q.slice(0, 2)), { bevel: 0.005 });
      c.cut("cast", "s", about(s, 0.034), Q([[-0.1, high], [0.1, high], [0.075, foot + 0.07], [0.07, z - 0.004], [-0.07, z - 0.004], [-0.075, foot + 0.07]]), { bevel: 0.005 });
      c.cut("cast", "s", about(s, 0.034), rounded(Q([[-0.095, z + 0.003], [0.095, z + 0.003], [0.095, z + 0.022], [0.06, z + 0.024], [0.042, z + 0.056], [-0.042, z + 0.056], [-0.06, z + 0.024], [-0.095, z + 0.022]]), 0.005, 1).map((q) => q.slice(0, 2)), { bevel: 0.004 });
      nuts(c, both.map((w) => [s, l + w * 0.127, high]), [0, 0, 1], 0.013, { washer: false }).studs("worn", both.map((w) => [s, l + w * 0.078, z + 0.022]), [0, 0, 1], 0.011, 0.9);
      c.turned("bronze", N(s - 0.052), N(s + 0.052), [[0, 0.036], [0, 0.05], [1, 0.05], [1, 0.036]], 16);
      oilCup(c, [s, l, z + 0.052], 0.012);
    }
    // The belt comes up through a slot in the floor here too. It leans, so the slot is longer than the belt is thick.
    const through = [0, 1].map((e) => { const v = u.map((x, i) => (i ? -u[0] : u[1]) * (e ? 1 : -1)), r0 = north.r, r1 = PINION.r, a = [north.l + v[0] * r0, counter.z + v[1] * r0], b = [PINION.l + v[0] * r1, PINION.z + v[1] * r1]; return a[0] + ((b[0] - a[0]) * -a[1]) / (b[1] - a[1]); });
    c.open = 5;
    for (const y of through) if (y < 6.38) { c.face("soot", [PINION.s - 0.066, y - 0.035, 0.0095], [PINION.s + 0.066, y - 0.035, 0.0095], [PINION.s + 0.066, y + 0.035, 0.0095], [PINION.s - 0.066, y + 0.035, 0.0095]); for (const x of both) c.box("worn", about(PINION.s, 0.085), about(y + x * 0.042, 0.007), [0.008, 0.013]); }
    c.open = 4;
    // One more bearing for the end of the countershaft.
    for (const l of [5.36]) {
      timber(c, about(counter.s, 0.3), about(l, 0.07), [foot - 0.17, foot], "board");
      for (const w of both) timber(c, about(counter.s + w * 0.22, 0.07), about(l, 0.065), [DECK, foot - 0.17], "floor");
      pedestal(c, "iron", [counter.s, l, counter.z], 0.045, 0.1, foot);
    }
    return c;
  });

  const mod = (x) => x % (2 * PI);
  return {
    show(mill, ease) {
      const turn = -sense.counter * mill.shaft.theta, { ctl } = mill, wound = mill.carriage.s / DRUM.winds;
      driver.rotation.z = mod((turn * FROM.r) / first.wide);
      long.show(mill.shaft.theta * FROM.r);
      onDrum.rotation.z = mod(wound);
      driven.rotation.z = mod((wound * DRUM.r) / second.out);
      rise.show(wound * DRUM.r);
      slow.show(((wound * DRUM.r) / second.out) * second.slow);
      idler.rotation.z += ((ctl.carriage > 0 ? 0 : 0.14) - idler.rotation.z) * ease;
      cross.rotation.x = mod(turn);
      haul.show((mill.slip.chain / HEAD.r) * PINION.gear * PINION.r);
      lean.rotation.x += ((ctl.haul ? 0 : -0.06) - lean.rotation.x) * ease;
    },
  };
}
