import { shop } from "../machinery/workshop.js";
import { both, cartWheel, chain, cog, saddle, wireWheel } from "./bicycleParts.js";
import { bicycleOf } from "./bicycles.js";
// The machines before and after the Rudge. None is traced from one drawing: each has the build of
// its kind and the sizes in bicycles.js. s runs forward from the hub of the rear wheel, l to the
// left, z up from the street. A drawing gives the frame, what turns with the bar, the brake where
// it moves by itself, both wheels, and the cranks with their pedals where there are any.
const { cos, PI, sin } = Math;

// A pad of leather on a board or a spring, from s0 to s1.
function pad(b, s0, s1, z, wide = 0.085, nose = 0.04) {
  const row = (k, down, back) => { const s = s0 + (s1 - s0) * k, w = (wide + (nose - wide) * k ** 1.5) * (1 - (2 * k - 1) ** 8 * 0.7); return Array.from({ length: 9 }, (_, j) => { const u = (back ? -1 : 1) * (j / 4 - 1); return [s, w * u, z(k) - down - 0.022 * u * u]; }); };
  for (const [down, back] of [[0, false], [0.022, true]]) b.surface("leather", Array.from({ length: 11 }, (_, i) => row(i / 10, down, back)));
}
// A crank on each side with its pin, about an axle at s and z. l is how far out it runs.
function cranks([s, z], long, l) {
  const b = shop([s, 0, z]);
  for (const e of both) b.rod("bright", [s, e * (l - 0.03), z], [s, e * (l + 0.012), z], 0.013, 0.013, 12).turned("bright", [s, e * l, z], [s + e * long, e * (l + 0.004), z], [[0, 0.018], [0.1, 0.0115], [0.9, 0.0095], [1, 0.015]], 10, 1);
  return b;
}
const pedal = (l0, paint, r) => (e) => {
  const b = shop([0, 0, 0]), l = (x) => e * (l0 + x);
  b.rod("bright", [0, l(-0.01), 0], [0, l(0.1), 0], 0.0065, 0.0065, 8);
  // A spool of wood or brass at first, and later two bars of rubber.
  if (r) b.turned(paint, [0, l(0.006), 0], [0, l(0.096), 0], [[0, r * 1.25], [0.12, r], [0.5, r * 0.85], [0.88, r], [1, r * 1.25]], 14, 1);
  else {
    for (const x of [0.004, 0.084]) b.block("bright", [-0.042, 0.042], [l(x), l(x + 0.004)], [-0.012, 0.012], 0.001);
    for (const s of both) b.rod(paint, [s * 0.034, l(0.004), 0], [s * 0.034, l(0.088), 0], 0.0105, 0.0105, 8);
  }
  return b;
};
// A bar that comes back to the hands, with its grips. at is the head, out half of its width.
function bar(b, [s, z], back, out, { rise = 0.02, paint = "bright", grip = "mane", r = 0.0115 } = {}) {
  for (const e of both) {
    b.pipe(paint, [[s, 0, z], [s, e * out * 0.55, z + rise], [s - back * 0.3, e * out * 0.92, z + rise], [s - back * 0.75, e * out * 0.98, z + rise * 0.6]], r, { bend: 0.07, n: 12 });
    b.turned(grip, [s - back * 0.68, e * out * 0.97, z + rise * 0.7], [s - back, e * out, z + rise * 0.2], [[0, r * 1.15], [0.12, r * 1.45], [0.5, r * 1.35], [0.85, r * 1.7], [1, r * 0.7]], 14, 3);
  }
}

// --- The hobby horse: a beam of ash between two light cart wheels, and a rest for the arms. ---
function draisine() {
  const { base, head, up, wheels: [{ r }] } = bicycleOf("draisine"), f = shop(), k = shop([head[0], 0, head[1]]);
  // The beam dips in the middle, where the rider sits.
  const top = (s) => 0.735 - 0.05 * sin((PI * (s + 0.12)) / 1.3) ** 2, line = Array.from({ length: 13 }, (_, i) => -0.12 + (1.3 * i) / 12);
  f.along = "s";
  f.cut("ash", "l", [-0.036, 0.036], [...line.map((s) => [s, top(s) - 0.062]), ...line.map((s) => [s, top(s)]).reverse()], { bevel: 0.008 });
  f.along = null;
  for (const e of both) {
    // Iron stays hold the axle under the beam.
    f.pipe("iron", [[-0.09, e * 0.03, 0.67], [0, e * 0.068, r], [0.17, e * 0.03, 0.665]], 0.0085, { bend: 0.02, n: 8 });
    f.rod("iron", [0, e * 0.052, r], [0, e * 0.085, r], 0.012, 0.012, 10);
    f.rod("iron", [0.79, e * 0.03, 0.69], [0.79, e * 0.14, 0.93], 0.006, 0.006, 7);
  }
  pad(f, 0.3, 0.66, (q) => 0.79 + 0.02 * (2 * q - 1) ** 2, 0.1, 0.055);
  for (const s of [0.36, 0.6]) f.rod("iron", [s, 0, 0.68], [s, 0, 0.78], 0.011, 0.011, 8);
  // The cushion for the forearms, on two stays.
  f.turned("leather", [0.79, -0.21, 0.945], [0.79, 0.21, 0.945], [[0, 0.012], [0.05, 0.03], [0.5, 0.036], [0.95, 0.03], [1, 0.012]], 14, 1);
  // The brake: a block behind the wheel, on a lever that a cord draws.
  f.rod("ash", [-0.1, 0, 0.69], [-0.27, 0, 0.6], 0.013, 0.012, 8).block("oak", [-0.29, -0.235], [-0.024, 0.024], [0.52, 0.62], 0.006);
  f.rod("rope", [-0.12, 0.02, 0.715], [0.76, 0.045, 0.75], 0.0025, 0.0025, 5);
  k.rod("iron", [head[0], 0, head[1] - 0.07], [up[0], 0, up[1]], 0.0125, 0.0125, 12).turned("brass", [head[0] - 0.002, 0, head[1] + 0.02], [head[0] - 0.006, 0, head[1] + 0.045], [[0, 0.03], [1, 0.022]], 16, 1);
  k.block("ash", [head[0] - 0.08, head[0] + 0.12], [-0.065, 0.065], [head[1] - 0.105, head[1] - 0.066], 0.008);
  for (const e of both) {
    k.rod("ash", [base - 0.005, e * 0.058, 0.62], [base, e * 0.066, r - 0.02], 0.016, 0.013, 10);
    k.rod("iron", [base, e * 0.052, r], [base, e * 0.085, r], 0.012, 0.012, 10);
  }
  bar(k, up, 0.16, 0.26, { rise: 0.01, paint: "ash", grip: "walnut", r: 0.013 });
  const wheels = [0, base].map((s) => cartWheel(shop([s, 0, r]), s, r, { spokes: 10, wide: 0.017 }));
  return { frame: f, fork: k, wheels };
}

// --- The velocipede: cranks on the axle of the front wheel, and a long spring for the saddle. ---
function velocipede() {
  const { base, head, up, crank, wheels: [{ r: R }, { r: F }] } = bicycleOf("velocipede"), f = shop(), k = shop([head[0], 0, head[1]]);
  // The backbone goes down from the head and parts before the rear wheel.
  f.pipe("wine", [[head[0], 0, head[1] + 0.04], [0.8, 0, 0.93], [0.56, 0, 0.8], [0.44, 0, 0.71]], 0.02, { bend: 0.12, n: 12 });
  f.ball("wine", [0.44, 0, 0.71], 0.027, 10);
  for (const e of both) {
    f.pipe("wine", [[0.44, 0, 0.71], [0.4, e * 0.05, 0.67], [0.22, e * 0.066, 0.53], [0, e * 0.072, R]], 0.0145, { bend: 0.05, n: 10 });
    f.turned("brass", [0, e * 0.056, R], [0, e * 0.094, R], [[0, 0.02], [0.5, 0.02], [0.55, 0.014], [1, 0.011]], 12, 1);
    // The ends of the spring stand on two stays over the rear axle.
    f.rod("iron", [0, e * 0.075, R + 0.01], [-0.02, e * 0.03, 0.93], 0.0065, 0.0065, 7);
  }
  f.pipe("steel", [[-0.03, 0, 0.93], [0.12, 0, 0.945], [0.45, 0, 0.94], [0.8, 0, 0.985], [0.9, 0, 1.02]], 0.011, { bend: 0.1, n: 8 });
  f.rod("iron", [-0.02, -0.036, 0.93], [-0.02, 0.036, 0.93], 0.009, 0.009, 8);
  pad(f, 0.24, 0.56, (q) => 0.985 + 0.03 * (2 * q - 1) ** 2, 0.095, 0.04);
  for (const s of [0.3, 0.5]) f.rod("iron", [s, 0, 0.94], [s, 0, 0.975], 0.012, 0.012, 8);
  f.turned("wine", [head[0] + 0.004, 0, head[1] - 0.02], [up[0] + 0.014, 0, up[1] - 0.07], [[0, 0.031], [0.12, 0.025], [0.88, 0.025], [1, 0.031]], 16, 1);
  // The shoe on the rear tyre and its cord.
  f.rod("iron", [0.36, 0, 0.7], [0.27, 0, 0.72], 0.008, 0.008, 7).block("brass", [0.2, 0.28], [-0.022, 0.022], [0.735, 0.752], 0.004).rod("rope", [0.3, 0.012, 0.745], [0.88, 0.02, 1.08], 0.0025, 0.0025, 5);
  k.rod("iron", [head[0] + 0.004, 0, head[1] - 0.02], [up[0], 0, up[1]], 0.0135, 0.0135, 12).turned("brass", [up[0] + 0.003, 0, up[1] - 0.012], [up[0] - 0.006, 0, up[1] + 0.03], [[0, 0.024], [0.6, 0.024], [1, 0.012]], 16, 1);
  for (const e of both) {
    k.pipe("wine", [[head[0] + 0.004, 0, head[1] - 0.012], [head[0] + 0.02, e * 0.055, head[1] - 0.025], [1.0, e * 0.066, 0.84], [base, e * 0.072, F]], 0.0145, { bend: 0.03, n: 10 });
    k.turned("brass", [base, e * 0.056, F], [base, e * 0.09, F], [[0, 0.022], [1, 0.019]], 14, 1);
    // Rests for the legs down a hill.
    k.pipe("iron", [[head[0] + 0.02, e * 0.05, head[1] - 0.03], [1.12, e * 0.07, 0.985], [1.2, e * 0.1, 0.975]], 0.0065, { bend: 0.04, n: 7 }).rod("iron", [1.2, e * 0.07, 0.975], [1.2, e * 0.17, 0.975], 0.0095, 0.0095, 8);
  }
  bar(k, [up[0] - 0.004, up[1] + 0.012], 0.17, 0.3, { rise: 0.012, paint: "iron", grip: "walnut", r: 0.0125 });
  return {
    frame: f, fork: k, wheels: [cartWheel(shop([0, 0, R]), 0, R, { wood: "wine" }), cartWheel(shop([base, 0, F]), base, F, { wood: "wine", spokes: 14 })],
    cranks: cranks([base, F], crank, 0.105), onFork: true, pedal: pedal(0.115, "brass", 0.02),
  };
}

// --- The high wheel: a backbone that follows it down to the small one. ---
function ordinary() {
  const { base, head, up, crank, wheels: [{ r: R }, { r: F }] } = bicycleOf("ordinary"), f = shop(), k = shop([head[0], 0, head[1]]), tyre = 0.0111;
  const about = (a, r) => [base + r * cos(a), 0, F + r * sin(a)];
  f.pipe("black", [[head[0] - 0.008, 0, head[1] + 0.055], [head[0] - 0.09, 0, head[1] + 0.02], ...[1.92, 2.15, 2.4, 2.65, 2.9, 3.1].map((a) => about(a, F + 0.05)), [0.08, 0, 0.42]], 0.0165, { bend: 0.09, n: 12 });
  f.ball("black", [0.08, 0, 0.42], 0.021, 10);
  for (const e of both) {
    f.pipe("black", [[0.08, 0, 0.42], [0.06, e * 0.036, 0.385], [0, e * 0.044, R]], 0.0095, { bend: 0.02, n: 9 });
    f.turned("bright", [0, e * 0.034, R], [0, e * 0.062, R], [[0, 0.015], [0.5, 0.015], [0.55, 0.01], [1, 0.009]], 12, 1);
  }
  // The step to the left, by which one gets on.
  const foot = about(2.78, F + 0.05);
  f.rod("bright", foot, [foot[0], 0.075, foot[2]], 0.0085, 0.0085, 8).block("bright", [foot[0] - 0.022, foot[0] + 0.022], [0.05, 0.085], [foot[2] + 0.004, foot[2] + 0.012], 0.002);
  // The saddle on a flat spring along the backbone.
  f.pipe("steel", [[head[0] - 0.05, 0, head[1] + 0.075], [head[0] - 0.2, 0, head[1] + 0.05], [head[0] - 0.36, 0, head[1] - 0.03], [head[0] - 0.4, 0, head[1] - 0.16]], 0.0085, { bend: 0.07, n: 8 });
  pad(f, head[0] - 0.42, head[0] - 0.13, (q) => head[1] + 0.055 + 0.03 * (1 - q) ** 2 + 0.015 * q, 0.088, 0.03);
  k.rod("black", [head[0], 0, head[1] - 0.005], [up[0], 0, up[1]], 0.018, 0.016, 14).ball("black", [head[0], 0, head[1]], 0.026, 12).turned("bright", [up[0], 0, up[1] - 0.02], [up[0] - 0.001, 0, up[1] + 0.012], [[0, 0.021], [0.7, 0.021], [1, 0.012]], 16, 1);
  for (const e of both) {
    k.pipe("black", [[head[0], 0, head[1]], [head[0] + 0.004, e * 0.034, head[1] - 0.016], [head[0] + 0.012, e * 0.044, head[1] - 0.1], [base, e * 0.058, F]], 0.0125, { bend: 0.024, n: 10 });
    k.turned("bright", [base, e * 0.05, F], [base, e * 0.076, F], [[0, 0.02], [1, 0.017]], 14, 1);
  }
  bar(k, [up[0], up[1] - 0.006], 0.09, 0.36, { rise: -0.02 });
  // The spoon and its lever, before the head.
  const s = shop([head[0], 0, head[1]]);
  s.pipe("bright", [[up[0] + 0.03, 0, up[1] - 0.02], [head[0] + 0.05, 0, head[1] + 0.03], [head[0] + 0.07, 0, head[1] - 0.005]], 0.006, { bend: 0.02, n: 7 });
  const rows = Array.from({ length: 8 }, (_, i) => { const a = 1.56 - i * 0.022, r = F + 0.013; return Array.from({ length: 5 }, (_, j) => { const u = j / 2 - 1; return [base + r * cos(a), -0.015 * u, F + r * sin(a) - 0.005 * u * u]; }); });
  s.surface("bright", rows).surface("bright", rows.map((row) => [...row].reverse()));
  s.pipe("bright", [[up[0] + 0.03, 0, up[1] - 0.02], [up[0] + 0.028, -0.12, up[1] - 0.026], [up[0] - 0.01, -0.3, up[1] - 0.04]], 0.005, { bend: 0.04, n: 7 });
  return {
    frame: f, fork: k, brake: s, wheels: [wireWheel(shop([0, 0, R]), 0, R, { tyre, spokes: 18 }), wireWheel(shop([base, 0, F]), base, F, { tyre, spokes: 56 })],
    cranks: cranks([base, F], crank, 0.088), onFork: true, pedal: pedal(0.098, "rubber"),
  };
}

// --- The safety of 1892: a diamond of tubes, and air in the tyres. ---
function pneumatic() {
  const { base, head, up, crank, wheels: [{ r }] } = bicycleOf("pneumatic"), f = shop(), k = shop([head[0], 0, head[1]]);
  const bracket = [0.44, 0, 0.29], seat = [0.29, 0, 0.75], under = [head[0] - 0.012, 0, head[1] + 0.045], over = [up[0] + 0.022, 0, up[1] - 0.07];
  for (const [a, c, q] of [[seat, over, 0.0135], [bracket, under, 0.0155], [bracket, seat, 0.0145], [under, over, 0.018]]) f.rod("black", a, c, q, q, 14);
  for (const [at, q] of [[seat, 0.021], [under, 0.022], [over, 0.022]]) f.ball("black", at, q, 10);
  f.turned("black", [bracket[0], -0.048, bracket[2]], [bracket[0], 0.048, bracket[2]], [[0, 0.024], [0.1, 0.028], [0.9, 0.028], [1, 0.024]], 18, 1);
  for (const e of both) {
    f.pipe("black", [[bracket[0] - 0.02, e * 0.028, bracket[2]], [0.34, e * 0.042, 0.303], [0, e * 0.058, r]], 0.0095, { bend: 0.04, n: 9 });
    f.pipe("black", [[seat[0] - 0.005, e * 0.018, seat[2]], [0.25, e * 0.036, 0.69], [0, e * 0.058, r]], 0.0085, { bend: 0.04, n: 9 });
    f.turned("bright", [0, e * 0.05, r], [0, e * 0.076, r], [[0, 0.016], [0.5, 0.016], [0.55, 0.01], [1, 0.009]], 12, 1);
  }
  f.rod("bright", seat, [0.268, 0, 0.87], 0.0115, 0.0115, 12);
  // saddle() sits where the Rudge has it, a little higher than here.
  const own = shop();
  saddle(own);
  const big = 0.078, small = 0.037;
  chain(f, [0, r, small], [bracket[0], bracket[2], big], 18);
  k.rod("black", [head[0], 0, head[1]], [up[0], 0, up[1]], 0.0125, 0.0125, 12).ball("black", [head[0] + 0.002, 0, head[1] - 0.004], 0.024, 12).turned("bright", [up[0] + 0.009, 0, up[1] - 0.03], [up[0] - 0.002, 0, up[1] + 0.012], [[0, 0.02], [0.7, 0.021], [1, 0.013]], 16, 1);
  for (const e of both) {
    k.pipe("black", [[head[0], 0, head[1]], [head[0] + 0.012, e * 0.046, head[1] - 0.014], [head[0] + 0.06, e * 0.052, 0.53], [base, e * 0.058, r]], 0.0115, { bend: 0.035, n: 10 });
    k.turned("bright", [base, e * 0.05, r], [base, e * 0.076, r], [[0, 0.016], [0.5, 0.016], [0.55, 0.01], [1, 0.009]], 12, 1);
    // Rests for the feet, on the fork.
    k.rod("bright", [head[0] + 0.05, e * 0.055, 0.55], [head[0] + 0.05, e * 0.115, 0.55], 0.0075, 0.0075, 8);
  }
  bar(k, [up[0] - 0.004, up[1] + 0.09], 0.2, 0.3, { rise: 0.03, grip: "mane" });
  k.rod("bright", [up[0], 0, up[1]], [up[0] - 0.004, 0, up[1] + 0.095], 0.0115, 0.0115, 12);
  const s = shop([head[0], 0, head[1]]);
  s.pipe("bright", [[up[0] + 0.03, 0, up[1] + 0.075], [up[0] + 0.045, 0, up[1] - 0.03], [head[0] + 0.045, 0, head[1] + 0.09]], 0.0055, { bend: 0.03, n: 7 });
  s.pipe("bright", [[up[0] + 0.03, 0, up[1] + 0.075], [up[0] + 0.012, -0.13, up[1] + 0.085], [up[0] - 0.09, -0.262, up[1] + 0.082]], 0.005, { bend: 0.05, n: 7 });
  s.pipe("bright", [[head[0] + 0.045, 0, head[1] + 0.09], [head[0] + 0.052, 0, head[1] + 0.055]], 0.007, { bend: 0, n: 7 });
  const rows = Array.from({ length: 8 }, (_, i) => { const a = 1.95 - i * 0.045, q = r + 0.014; return Array.from({ length: 5 }, (_, j) => { const u = j / 2 - 1; return [base + q * cos(a), -0.02 * u, r + q * sin(a) - 0.006 * u * u]; }); });
  s.surface("bright", rows).surface("bright", rows.map((row) => [...row].reverse()));
  const drive = cranks([bracket[0], bracket[2]], crank, 0.082);
  cog(drive, bracket[0], bracket[2], big, 19);
  const tyre = { tyre: 0.0215, spokes: 36, rubber: "ashes", rim: "bright" }, rear = wireWheel(shop([0, 0, r]), 0, r, tyre);
  cog(rear, 0, r, small, 9);
  return {
    frame: f, seat: own, sits: -0.045, fork: k, brake: s, wheels: [rear, wireWheel(shop([base, 0, r]), base, r, tyre)],
    cranks: drive, pedal: pedal(0.092, "rubber"),
  };
}

export const others = { draisine, velocipede, ordinary, pneumatic };
