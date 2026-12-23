import { DECK, counter, sense, slip } from "./millPlan.js";
import { about, bench, belt, both, oilCup, pedestal, pulley, timber } from "./millParts.js";
import { slipLine } from "./millSaws.js";
// What the countershaft drives besides the saw, under the floor: the drum that hauls the
// carriage, and the shaft of the log chains. The carriage goes back by two friction wheels
// that are pressed together, and forward, slower, by a belt that an idler draws tight.
// Nothing is known of how it was done here. Mills of the time had such gear.
const { PI, cos, sin } = Math;
const L = [0, 1, 0], S = [1, 0, 0];
// Where the drum and the pinion of the chains stand in millSaws.js.
const DRUM = { s: 18.9, l: -0.93, z: 0.17, r: 0.15, winds: 0.21 };
const HEAD = { l: 6.78, r: 0.29 }, PINION = { s: slip.skids[2] + 0.45, l: HEAD.l - 0.19, z: slipLine(HEAD.l) - 0.03 - HEAD.r - 0.42, r: 0.24, gear: 3.6 };
const LOW = -0.72, first = { s: DRUM.s + 0.54, wide: 0.31, press: 0.27, slow: 0.13 }, second = { press: 0.27, slow: 0.28, out: 0.2 };
const FROM = { l: -1.35, r: 0.16 }, PRESS = -0.5, SLOW = -0.3;
const north = { l: 5.75, r: 0.11, corner: 0.15 };

// A bevel wheel with its point at the corner where the shafts meet.
function bevel(sh, put, r, n) {
  const at = (w, k, d) => put(-(r - k * 0.06), (r - k * 0.06 + d) * cos(w), (r - k * 0.06 + d) * sin(w)), m = 24;
  for (let i = 0; i < m; i++) {
    const a = (i * 2 * PI) / m, b = ((i + 1) * 2 * PI) / m, hub = (w, x) => put(-r - x, r * 0.5 * cos(w), r * 0.5 * sin(w));
    sh.face("iron", at(a, 0, -0.012), at(b, 0, -0.012), at(b, 1, -0.012), at(a, 1, -0.012)).face("iron", at(a, 0, -0.012), at(b, 0, -0.012), hub(b, 0.02), hub(a, 0.02)).face("iron", hub(a, 0.02), hub(b, 0.02), hub(b, 0.09), hub(a, 0.09)).face("iron", at(a, 1, -0.012), at(b, 1, -0.012), put(-r + 0.03, 0, 0));
    sh.face("iron", hub(a, 0.09), hub(b, 0.09), put(-r - 0.09, 0, 0));
  }
  for (let i = 0; i < n; i++) {
    const w = (i * 2 * PI) / n, h = (0.5 * PI) / n;
    sh.face("worn", at(w - h * 0.6, 0, 0.006), at(w + h * 0.6, 0, 0.006), at(w + h * 0.6, 1, 0.004), at(w - h * 0.6, 1, 0.004));
    for (const x of both) sh.face("worn", at(w + x * h, 0, -0.013), at(w + x * h * 0.6, 0, 0.006), at(w + x * h * 0.6, 1, 0.004), at(w + x * h, 1, -0.013));
    sh.face("worn", at(w - h, 0, -0.013), at(w + h, 0, -0.013), at(w + h * 0.6, 0, 0.006), at(w - h * 0.6, 0, 0.006));
  }
}

// under is the shop of the countershaft, for what turns with it.
export function onCountershaft(b) {
  const at = (l) => [counter.s, l, counter.z], corner = north.l;
  pulley(b, "iron", at(FROM.l), L, FROM.r, 0.15, { n: 4, shaft: 0.06 });
  b.rod("steel", at(counter.l[1] - 0.02), at(corner - north.corner - 0.05), 0.045, 0.045, 16);
  b.turned("iron", at(counter.l[1] - 0.12), at(counter.l[1] + 0.12), [[0, 0.06], [0, 0.11], [0.4, 0.11], [0.42, 0.14], [0.58, 0.14], [0.6, 0.11], [1, 0.11], [1, 0.05]], 18);
  bevel(b, (k, x, y) => [counter.s + x, corner + k, counter.z + y], north.corner, 26);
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
      for (const s of w === e ? [w] : [w - 0.12, e + 0.12]) timber(c, about(s, 0.07), about(l, 0.068), [DECK, foot - 0.17], "bark");
      for (const s of new Set([w, e])) pedestal(c, "iron", [s, l, LOW], 0.032, 0.09, foot);
    }
    for (const s of [DRUM.s - 0.2, first.s + 0.2]) timber(c, about(s, 0.08), [-1.7, 0.02], [DECK, DECK + 0.14], "bark");
    timber(c, about(pivot[0], 0.05), about(SLOW, 0.14), [DECK, pivot[2] - 0.015], "bark");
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
  bevel(b, (k, x, y) => [counter.s + k, north.l + x, counter.z + y], north.corner, 26);
  b.rod("steel", N(PINION.s - 0.25), N(counter.s - north.corner - 0.05), 0.036, 0.036, 14);
  pulley(b, "iron", N(PINION.s), S, north.r, 0.14, { shaft: 0.036, n: 4 });
  for (const s of [21.4, 25.2]) b.turned("iron", N(s - 0.09), N(s + 0.09), [[0, 0.036], [0, 0.075], [0.4, 0.075], [0.42, 0.1], [0.58, 0.1], [0.6, 0.075], [1, 0.075], [1, 0.036]], 16);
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
      for (const w of both) timber(c, about(s, 0.068), about(north.l + w * 0.16, 0.06), [DECK, foot - 0.17], "bark");
      c.cut("iron", "s", about(s, 0.045), [[north.l - 0.13, foot], [north.l + 0.13, foot], [north.l + 0.06, counter.z + 0.05], [north.l - 0.06, counter.z + 0.05]], { bevel: 0.006 }).turned("brass", N(s - 0.055), N(s + 0.055), [[0, 0.036], [0, 0.05], [1, 0.05], [1, 0.036]], 16);
      oilCup(c, [s, north.l, counter.z + 0.045], 0.012);
    }
    // One more bearing for the end of the countershaft.
    for (const l of [5.36]) {
      timber(c, about(counter.s, 0.3), about(l, 0.07), [foot - 0.17, foot], "board");
      for (const w of both) timber(c, about(counter.s + w * 0.22, 0.07), about(l, 0.065), [DECK, foot - 0.17], "bark");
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
