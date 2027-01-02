import * as T from "three";
import { about, arms, band, belt, bench, both, fitter, flange, globe, handWheel, nuts, oilCup, order, pedestal, pulley, rounded, skirt, staves, three } from "../mill/millParts.js";
import { barrel, boiler, engine, roofAt, saw } from "./firstPlan.js";
// The engine: a plain one that lies, of the kind that the shops of Ohio sold with a sawmill about 1850. A bed of
// cast iron on two timbers, a cylinder lagged with wood, a cross head between four bars, one crank at the end
// of the shaft, a slide valve that an eccentric moves, a governor with two balls, a pump for the boiler,
// and a fly wheel that weighs as much as all the rest and carries the belt of the saw. Sizes
// and looks are ours.
const { PI, cos, sin, sqrt, asin, abs } = Math;
const { l: EL, z: Z, crank: CS, rod: ROD, chest: VL } = engine, RC = engine.stroke / 2, BR = engine.bore / 2, { l: WL, r: R, wide: W } = engine.wheel;
const [C0, C1] = engine.cylinder, BED = 0.28, TOP = 0.5, PIN = CS + ROD; // the top of the timbers and of the bed, and the middle of the way of the cross head
const GS = -1.62, GL = VL + 0.02; // the governor

export function buildEngine(kit) {
  const f = fitter(kit), b = bench([0, 0, 0], 5);
  // --- Two hewn timbers, and the bed bolted to them. ---
  for (const k of both) { b.shade = 0.7; b.block("fir", [CS - 0.42, -0.62], about(EL + k * 0.2, 0.13), [0.002, BED], 0.014); }
  b.shade = 1;
  for (const k of both) {
    b.cut("castGreen", "l", order(EL + k * 0.16, EL + k * 0.24), [[CS - 0.3, BED], [C1 + 0.14, BED], [C1 + 0.14, TOP], [C0 - 0.2, TOP], [-2.2, TOP - 0.05], [-2.5, TOP - 0.05], [CS + 0.2, TOP], [CS - 0.3, TOP]], { bevel: 0.01 });
    nuts(b, [CS - 0.2, -2.3, -1.5, C1].map((s) => [s, EL + k * 0.28, BED + 0.022]), [0, 0, 1], 0.024, { end: 1.2 });
    b.block("castGreen", [CS - 0.3, C1 + 0.14], order(EL + k * 0.16, EL + k * 0.33), [BED, BED + 0.022], 0.006);
  }
  for (const s of [CS - 0.27, -1.9, C1 + 0.1]) b.block("castGreen", about(s, 0.03), about(EL, 0.18), [BED, TOP - 0.06], 0.008);
  // The crank turns in the open, and its bearing stands beside it. The far end of the shaft has one on the floor.
  const base = bed([CS - 0.24, CS + 0.24], [EL + 0.14, -0.66], 0.03); skirt(b, "castGreen", "z", BED, 1, base, [[0, 0], [0, 0.2], [-0.01, 0.22]]);
  pedestal(b, "castGreen", [CS, -0.79, Z], 0.05, 0.17, TOP, true, true);
  b.shade = 0.7; b.block("fir", about(CS, 0.3), [-0.12, 0.02], [0.002, 0.24], 0.012); b.shade = 1;
  pedestal(b, "castGreen", [CS, -0.045, Z], 0.045, 0.11, 0.24, true, true);
  // --- The guides: four bars, and the stools that hold them. ---
  for (const k of both) for (const q of both) b.block("bright", [PIN - 0.36, C0 - 0.12], order(EL + k * 0.055, EL + k * 0.1), about(Z + q * 0.1, 0.014), 0.002);
  for (const s of [PIN - 0.33, C0 - 0.16]) for (const k of both) b.block("castGreen", about(s, 0.026), order(EL + k * 0.1, EL + k * 0.155), [TOP - 0.06, Z + 0.14], 0.006);
  // --- The cylinder in its coat of staves, with the chest of the valve at its far side. ---
  b.turned("castGreen", [C0 - 0.05, EL, Z], [C1 + 0.05, EL, Z], [[0, 0.03], [0, BR + 0.07], [0.07, BR + 0.07], [0.08, BR + 0.02], [0.92, BR + 0.02], [0.93, BR + 0.07], [1, BR + 0.07], [1, 0.05]], 34);
  b.turned("castGreen", [C0 - 0.11, EL, Z], [C0 - 0.05, EL, Z], [[0, 0.02], [0, 0.05], [0.9, 0.055], [1, 0.07]], 20);
  staves(b, "walnut", [C0 + 0.003, C1 - 0.003], [EL, Z], BR + 0.025, BR + 0.05, 20);
  for (const s of [C0 + 0.05, C1 - 0.05]) band(b, "brass", s, [EL, Z], BR + 0.052, 0.026, 0.003);
  nuts(b, Array.from({ length: 8 }, (_, i) => [C1 + 0.05, EL + (BR + 0.045) * cos((i * PI) / 4 + 0.3), Z + (BR + 0.045) * sin((i * PI) / 4 + 0.3)]), [1, 0, 0], 0.017, { end: 0.7 });
  for (const s of [C0 + 0.06, C1 - 0.06]) b.block("castGreen", about(s, 0.04), about(EL, 0.17), [TOP - 0.02, Z - BR - 0.01], 0.01);
  b.block("castGreen", [C0 + 0.07, C1 - 0.07], [EL + BR, VL - 0.07], about(Z, 0.08), 0.01).block("castGreen", [C0 + 0.04, C1 - 0.04], about(VL, 0.072), about(Z, 0.105), 0.012);
  nuts(b, [C0 + 0.08, (C0 + C1) / 2, C1 - 0.08].flatMap((s) => both.map((k) => [s, VL + 0.072, Z + k * 0.082])), [0, 1, 0], 0.014);
  // --- Steam down through the throttle and the valve of the governor, and the spent steam up through the roof. ---
  const [ts, tl, tz] = engine.throttle;
  globe(b, [ts, tl, tz], [0, 0, 1], [0, -1, 0], 0.033, 0.24);
  b.rod("rust", [ts, tl, tz - 0.08], [ts, tl, Z + 0.1], 0.034, 0.034, 14, 0);
  flange(b, "cast", [ts, tl, Z + 0.13], [0, 0, 1], 0.034); flange(b, "cast", [ts, tl, tz - 0.11], [0, 0, 1], 0.034);
  b.turned("cast", [ts, tl, 1.3], [ts, tl, 1.48], [[0, 0.036], [0.12, 0.05], [0.3, 0.066], [0.7, 0.066], [0.88, 0.05], [1, 0.036]], 18).rod("worn", [ts - 0.06, tl, 1.39], [ts - 0.16, tl, 1.39], 0.01, 0.01, 8);
  b.pipe("rust", [[C1 - 0.12, VL, Z - 0.1], [C1 - 0.12, VL, 0.62], [C1 + 0.22, VL, 0.62], [C1 + 0.22, VL, roofAt(VL) + 0.05]], 0.042, { bend: 0.1, n: 12 });
  b.turned("tin", [C1 + 0.22, VL, roofAt(VL) - 0.03], [C1 + 0.22, VL, roofAt(VL) + 0.02], [[0, 0.043], [0, 0.13], [1, 0.13]], 16);
  // --- The stand of the governor, and its small shaft with a pulley. ---
  b.turned("castGreen", [GS, GL, TOP - 0.06], [GS, GL, 1.14], [[0, 0.085], [0.03, 0.085], [0.06, 0.04], [0.5, 0.028], [0.94, 0.036], [0.96, 0.05], [1, 0.05]], 18, 3);
  b.block("castGreen", about(GS, 0.1), [EL + 0.2, GL + 0.08], [TOP - 0.1, TOP - 0.05], 0.008);
  b.rod("worn", [GS, GL + 0.02, 0.86], [GS, GL + 0.2, 0.86], 0.012, 0.012, 9).turned("castGreen", [GS, GL + 0.03, 0.86], [GS, GL + 0.1, 0.86], [[0, 0.03], [1, 0.026]], 12, 1);
  // --- The pump at the near side: a barrel for the plunger, and a box with two valves. ---
  const PL = EL - 0.36, PZ = Z - 0.02, P0 = -1.72;
  b.turned("castGreen", [P0, PL, PZ], [P0 + 0.5, PL, PZ], [[0, 0.018], [0, 0.046], [0.1, 0.05], [0.12, 0.034], [0.9, 0.034], [1, 0.02]], 16, 3).turned("castGreen", [P0 + 0.4, PL, PZ - 0.13], [P0 + 0.4, PL, PZ + 0.13], [[0, 0.026], [0.1, 0.044], [0.3, 0.03], [0.7, 0.03], [0.9, 0.044], [1, 0.02]], 16, 1);
  b.block("castGreen", about(P0 + 0.25, 0.1), [PL - 0.03, EL - 0.16], [TOP - 0.05, TOP], 0.006).block("castGreen", about(P0 + 0.25, 0.03), about(PL, 0.022), [TOP - 0.01, PZ - 0.03], 0.005);
  const [bs, bl] = barrel.at, cock = [P0 + 0.4, PL, 0.38];
  b.pipe("rust", [[bs - 0.1, bl, 0.6], [bs - 0.1, bl + 0.42, 0.6], [bs - 0.1, bl + 0.42, 0.03], [bs - 0.1, PL - 0.1, 0.03], [P0 + 0.4, PL - 0.1, 0.03], [P0 + 0.4, PL, 0.1], [P0 + 0.4, PL, PZ - 0.12]], 0.016, { bend: 0.05, n: 8 });
  globe(b, cock, [0, 0, 1], [0, -1, 0], 0.017, 0.13);
  b.pipe("rust", [[P0 + 0.4, PL, PZ + 0.12], [P0 + 0.4, PL, 1.1], [P0 + 0.12, PL, 1.1], [P0 + 0.12, PL - 0.05, 0.05], [P0 + 0.12, boiler.l[1] + 0.06, 0.05], [P0 + 0.12, boiler.l[1] + 0.06, 0.95], [P0 - 0.1, boiler.l[1] + 0.06, 0.95], [P0 - 0.1, boiler.l[1] - 0.06, 0.95]], 0.016, { bend: 0.05, n: 8 });
  f.put(b, "engine");

  // --- What turns: the shaft with its crank, the eccentric, a small pulley, and the wheel. ---
  const t = bench([CS, EL, Z], 5), at = (x, z) => [CS + x, Z + z];
  t.rod("bright", [CS, EL + 0.07, Z], [CS, 0.03, Z], 0.048, 0.045, 20);
  // The crank points to the pin, and its heel is heavy.
  t.cut("cast", "l", [EL + 0.055, EL + 0.125], Array.from({ length: 30 }, (_, i) => { const a = (i * PI) / 15, c = cos(a), w = c > 0 ? 0.08 - 0.022 * c : 0.1, long = c > 0 ? RC + 0.058 : 0.13; return at(c > 0 ? (RC * (c > 0.35 ? 1 : c / 0.35)) + (long - RC) * c : long * c, w * sin(a)); }), { bevel: 0.008 });
  t.rod("bright", [CS + RC, EL - 0.055, Z], [CS + RC, EL + 0.06, Z], 0.034, 0.034, 18).turned("worn", [CS + RC, EL - 0.07, Z], [CS + RC, EL - 0.05, Z], [[0, 0.03], [0.3, 0.044], [1, 0.044]], 16, 2);
  t.turned("worn", [CS + 0.03 * cos(1.9), VL - 0.022, Z + 0.03 * sin(1.9)], [CS + 0.03 * cos(1.9), VL + 0.022, Z + 0.03 * sin(1.9)], [[0, 0.05], [0, 0.088], [1, 0.088], [1, 0.05]], 28);
  pulley(t, "castGreen", [CS, GL + 0.17, Z], [0, 1, 0], 0.075, 0.06, { n: 4, shaft: 0.047, hub: 0.06 });
  t.turned("worn", [CS, WL - W / 2, Z], [CS, WL + W / 2, Z], [[0, R - 0.06], [0, R - 0.004], [0.5, R], [1, R - 0.004], [1, R - 0.06]], 64);
  t.turned("castGreen", [CS, WL - W / 2, Z], [CS, WL + W / 2, Z], [[0, R - 0.06], [0.05, R - 0.085], [0.38, R - 0.095], [0.5, R - 0.12], [0.62, R - 0.095], [0.95, R - 0.085], [1, R - 0.06]], 64);
  arms(t, "castGreen", [CS, WL, Z], [0, 1, 0], [0.1, R - 0.1], 6, [0.056, 0.042], [0.03, 0.024], 0, 10);
  t.turned("castGreen", [CS, WL - 0.12, Z], [CS, WL + 0.12, Z], [[0, 0.048], [0, 0.1], [0.25, 0.12], [0.75, 0.12], [1, 0.1], [1, 0.048]], 22);
  t.rod("worn", [CS, WL - 0.15, Z + 0.05], [CS, WL + 0.15, Z + 0.05], 0.011, 0.011, 4);
  const spin = f.put(t, "moves");
  f.grab("bar", null, [CS - 0.55, WL, Z + 0.3], [0.9, 0.3, 1.0]).userData.skin = spin;
  const c = bench([0, 0, 0], 5);
  c.turned("bright", [0.06, 0, 0], [ROD - 0.05, 0, 0], [[0, 0.024], [0.5, 0.033], [1, 0.022]], 14);
  // Straps with a wedge at both ends.
  for (const [s, r, k] of [[0, 0.06, 1], [ROD, 0.046, -1]]) c.block("bright", about(s + k * 0.012, r + 0.012), about(0, 0.03), about(0, r), 0.006).turned("bronze", [s, -0.036, 0], [s, 0.036, 0], [[0, 0.03], [0, r - 0.008], [1, r - 0.008], [1, 0.03]], 20).block("steel", about(s + k * (r + 0.008), 0.008), about(0, 0.012), about(0, r + 0.035), 0.002);
  oilCup(c, [0, 0, 0.056], 0.013);
  const rod = f.put(c, "moves");
  const h = bench([PIN, EL, Z], 5);
  h.block("cast", about(PIN, 0.08), about(EL, 0.052), about(Z, 0.084), 0.008).rod("bright", [PIN, EL - 0.07, Z], [PIN, EL + 0.07, Z], 0.024, 0.024, 14).rod("bright", [PIN + 0.07, EL, Z], [PIN + 0.96, EL, Z], 0.017, 0.017, 14).turned("worn", [PIN + 0.07, EL, Z], [PIN + 0.13, EL, Z], [[0, 0.032], [1, 0.03]], 6, 3);
  for (const k of both) h.block("bronze", about(PIN, 0.085), order(EL + k * 0.05, EL + k * 0.105), about(Z, 0.083), 0.004);
  // The arm that takes the plunger of the pump along.
  h.pipe("worn", [[PIN, EL - 0.1, Z - 0.02], [PIN, PL, PZ]], 0.014, { n: 8 }).rod("bright", [PIN - 0.02, PL, PZ], [PIN + 0.62, PL, PZ], 0.015, 0.015, 12);
  const head = f.put(h, "moves");
  // The rod of the eccentric, and the stem of the valve.
  const e = bench([0, 0, 0], 5);
  e.turned("bronze", [0, -0.02, 0], [0, 0.02, 0], [[0, 0.088], [0, 0.108], [1, 0.108], [1, 0.088]], 26).rod("worn", [0.1, 0, 0], [1.2, 0, 0], 0.014, 0.011, 9);
  const strap = f.put(e, "moves"), v = bench([-1.75, VL, Z], 5);
  v.block("worn", about(-1.75, 0.03), about(VL, 0.02), about(Z, 0.024), 0.004).rod("bright", [-1.73, VL, Z], [-1.24, VL, Z], 0.01, 0.01, 9);
  const stem = f.put(v, "moves");

  // --- The governor: two balls on arms, a sleeve that they lift, and the pulley that turns them. ---
  const spindle = kit.pivot(GS, GL, 1.14), s0 = bench([0, 0, 0], 5), LONG = 0.23, head0 = 0.3;
  spindle.name = "moves";
  s0.rod("bright", [0, 0, 0], [0, 0, head0 + 0.03], 0.011, 0.011, 9).turned("brass", [0, 0, head0 - 0.02], [0, 0, head0 + 0.07], [[0, 0.02], [0.4, 0.026], [0.8, 0.016], [1, 0.004]], 14, 1);
  spindle.add(s0.mesh(kit.metal, "spindle"));
  const swing = both.map((k) => {
    const arm = bench([0, 0, 0], 5), node = new T.Group();
    arm.rod("bright", [0, 0, 0], [0, 0, -LONG], 0.0075, 0.0075, 8).ball("brass", [0, 0, -LONG], 0.048, 14);
    node.position.set(k * 0.022, head0, 0); node.add(arm.mesh(kit.metal, "ball")); spindle.add(node);
    return { node, k };
  });
  const sl = bench([0, 0, 0], 5); sl.turned("brass", [0, 0, -0.03], [0, 0, 0.03], [[0, 0.03], [0.2, 0.03], [0.3, 0.02], [0.7, 0.02], [0.8, 0.03], [1, 0.03]], 14, 1);
  const sleeve = sl.mesh(kit.metal, "sleeve"); spindle.add(sleeve);
  // The lever from the sleeve to the valve in the pipe.
  const lv = bench([0, 0, 0], 5), reach = ts - 0.16 - GS; lv.rod("worn", [0, 0, 0], [reach, 0, 0], 0.007, 0.007, 7);
  const lift = kit.pivot(ts - 0.16, GL, 1.39), beam = bench([0, 0, 0], 5); lift.name = "moves";
  beam.rod("worn", [0, 0, 0], [-reach, 0, 0], 0.008, 0.007, 7); lift.add(beam.mesh(kit.metal, "lift")); void lv;
  const gp = bench([GS, GL + 0.17, 0.86], 5); pulley(gp, "castGreen", [GS, GL + 0.17, 0.86], [0, 1, 0], 0.09, 0.055, { n: 4, shaft: 0.013, hub: 0.03 });
  const small = f.put(gp, "moves");

  // --- Handles. ---
  const part = (name, at, draw, size, spot = at) => { const c = bench(at, 5); draw(c); const mesh = f.put(c, "moves"); f.grab(name, mesh, spot, size); return mesh; };
  const wheel = part("throttle", [ts, tl - 0.24, tz], (c) => handWheel(c, "castRed", [ts, tl - 0.24, tz], [0, -1, 0], 0.095), [0.24, 0.2, 0.24]);
  const feed = part("pump", [cock[0], cock[1] - 0.13, cock[2]], (c) => handWheel(c, "brass", [cock[0], cock[1] - 0.13, cock[2]], [0, -1, 0], 0.04), [0.2, 0.18, 0.24]);
  const HS = C0 - 0.22, HL = EL - 0.27;
  const drips = part("cocks", [HS, HL, 0.56], (c) => c.rod("worn", [HS, HL, 0.56], [HS, HL, 0.86], 0.009, 0.008, 7).ball("brass", [HS, HL, 0.875], 0.02, 9), [0.14, 0.12, 0.36], [HS, HL, 0.74]);
  const low = bench([C0, EL - 0.05, Z - BR - 0.06], 5); low.rod("worn", [HS, EL - 0.05, 0.62], [C1 + 0.02, EL - 0.05, 0.62], 0.007, 0.007, 7).rod("worn", [HS, EL - 0.05, 0.62], [HS, HL, 0.6], 0.007, 0.007, 7);
  for (const s of [C0 + 0.01, C1 - 0.01]) low.turned("brass", [s, EL - 0.05, 0.66], [s, EL - 0.05, 0.57], [[0, 0.014], [0.5, 0.018], [1, 0.008]], 9, 1);
  const pull = f.put(low, "moves");
  part("cups", [PIN, EL, Z + 0.12], (c) => { for (const s of [PIN - 0.2, PIN + 0.24]) for (const k of both) oilCup(c, [s, EL + k * 0.078, Z + 0.113], 0.018); }, [0.7, 0.3, 0.16], [PIN, EL, Z + 0.15]);

  const main = belt(f, "belt", { plane: "s", at: WL, wide: 0.2, a: [CS, Z, R], b: [saw.s, saw.z, saw.pulley], turn: -1, sag: 0.11, thick: 0.008, joints: 4 });
  const thin = belt(f, "belt", { plane: "s", at: GL + 0.17, wide: 0.04, a: [CS, Z, 0.075], b: [GS, 0.86, 0.09], turn: -1, sag: 0.02, thick: 0.004, joints: 2 });
  return {
    grabs: f.grabs,
    places: { engine: new T.Vector3(CS, Z, -EL), cylinder: new T.Vector3((C0 + C1) / 2, Z, -EL), cocks: [new T.Vector3(C0, 0.56, -EL), new T.Vector3(C1, 0.56, -EL)], exhaust: new T.Vector3(C1 + 0.22, 6.55, -VL) },
    show(works) {
      const { engine: e, ctl } = works, q = PI - e.theta, px = CS + RC * cos(q), pz = Z + RC * sin(q);
      // At nothing the piston stands nearest to the crank. She runs over, so that the saw comes down on the log.
      spin.rotation.z = q;
      rod.position.set(px, pz, -EL); rod.rotation.z = asin((Z - pz) / ROD);
      head.position.x = px + sqrt(ROD * ROD - (Z - pz) ** 2);
      const ex = CS + 0.03 * cos(q + 1.9), ez = Z + 0.03 * sin(q + 1.9), es = ex + sqrt(1.2 * 1.2 - (Z - ez) ** 2);
      strap.position.set(ex, ez, -VL); strap.rotation.z = asin((Z - ez) / 1.2); stem.position.x = es + 0.02;
      const g = e.governor, a = 0.42 + 0.62 * g.lift;
      spindle.rotation.y = g.theta;
      for (const { node, k } of swing) node.rotation.z = k * a;
      sleeve.position.y = head0 - 1.15 * LONG * cos(a) + 0.02;
      lift.rotation.z = -0.5 * (g.lift - 0.5);
      small.rotation.z = -g.theta * 0.38;
      wheel.rotation.z = ctl.throttle * 6; feed.rotation.z = ctl.pump * 5;
      drips.rotation.z = ctl.cocks ? -0.4 : 0.15; pull.position.x = C0 + (ctl.cocks ? 0.02 : 0);
      main.show(e.theta * R); thin.show(e.theta * 0.075);
      void abs; void three;
    },
  };
}
const bed = ([a, c], [d, e], r) => rounded([[a, d], [c, d], [c, e], [a, e]], r, 3);
