import * as T from "three";
import { about, arms, belt, bench, both, fitter, flange, globe, handWheel, nuts, oilCup, order, pulley, rounded, skirt, three } from "../mill/millParts.js";
import { dynamo, dynamos, engine, roofAt } from "./lightPlan.js";
// The engine: a small one that runs fast, after the engines of Armington and Sims, which Edison's
// company sold with its dynamos. Its frame is one casting. The crank turns between two discs in a
// box, and outside of the bearings sit two wheels of four feet, each with a belt. In one of them are the
// weights and the springs of the governor. The piston valve lies beside the cylinder.
const { PI, cos, sin, sqrt, abs, asin } = Math;
const { l: EL, z: Z, crank: CS, rod: ROD, r: R, wide: W } = engine, RC = engine.stroke / 2, BR = engine.bore / 2, VL = EL - engine.valve;
const [C0, C1] = engine.cylinder;
const PIN = CS + ROD, TOP = 0.3; // the middle of the way of the cross head, and the top of the foundation

export function buildEngine(kit) {
  const f = fitter(kit), b = bench([0, 0, 0], 5);
  // --- A foundation of brick, and a sole plate. ---
  b.shade = 0.9; b.box("mortar", [CS - 0.62, 3.88], [EL - 0.56, EL + 0.42], [0, TOP - 0.03]);
  for (let j = 0; j < 4; j++) for (const [at, way] of [[EL - 0.56, -1], [EL + 0.42, 1]]) for (let i = 0; i < 15; i++) { b.shade = 0.6 + 0.4 * abs(sin(i * 9.7 + j * 3.1 + way)); const s = CS - 0.62 + i * 0.21 + (j % 2) * 0.1; b.box("brick", [s, Math.min(3.88, s + 0.203)], order(at, at + way * 0.012), [j * 0.068 + 0.003, (j + 1) * 0.068 - 0.003]); }
  b.shade = 1;
  const plan = rounded([[CS - 0.42, EL - 0.36], [2.0, EL - 0.36], [2.6, EL - 0.24], [3.75, EL - 0.24], [3.75, EL + 0.24], [2.6, EL + 0.24], [2.0, EL + 0.36], [CS - 0.42, EL + 0.36]], 0.08, 4);
  skirt(b, "castGreen", "z", TOP - 0.03, 1, plan, [[0, 0], [0, 0.05], [-0.012, 0.065], [-0.05, 0.075]]);
  nuts(b, [[CS - 0.34, EL - 0.28], [CS - 0.34, EL + 0.28], [2.05, EL - 0.29], [2.05, EL + 0.29], [3.6, EL - 0.2], [3.6, EL + 0.2]].map(([s, l]) => [s, l, TOP + 0.045]), [0, 0, 1], 0.03, { end: 1.2 });
  // --- The frame: two cheeks that carry the bearings, drawn together to the guides and the cylinder. ---
  const side = [[CS - 0.33, TOP + 0.04], [2.05, TOP + 0.04], [2.3, TOP + 0.2], [2.95, TOP + 0.26], [2.95, Z + 0.17], [2.35, Z + 0.17], [2.05, Z + 0.04], [CS + 0.3, Z + 0.02], [CS + 0.17, Z + 0.15], [CS - 0.17, Z + 0.15], [CS - 0.3, Z - 0.05]];
  for (const k of both) {
    b.cut("castGreen", "l", order(EL + k * 0.17, EL + k * 0.3), side, { bevel: 0.014 });
    b.stripe("gold", "l", EL + k * 0.3005, k, side.map(([s, z], i, all) => { const m = [2.05, 0.68]; return [s + (m[0] - s) * 0.05, z + (m[1] - z) * 0.09]; }), 0.006);
    // The bearing with its cap.
    b.turned("castGreen", [CS, EL + k * 0.15, Z], [CS, EL + k * 0.33, Z], [[0, 0.055], [0, 0.14], [0.08, 0.15], [0.92, 0.15], [1, 0.14], [1, 0.055]], 26);
    b.turned("bronze", [CS, EL + k * 0.145, Z], [CS, EL + k * 0.34, Z], [[0, 0.055], [0, 0.075], [1, 0.075], [1, 0.055]], 20);
    nuts(b, both.map((q) => [CS + q * 0.115, EL + k * 0.24, Z + 0.12]), [0, 0, 1], 0.021, { end: 1.1 });
    // The guides for the cross head.
    for (const q of both) b.block("bright", [2.32, 2.92], order(EL + k * 0.02, EL + k * 0.09), about(Z + q * 0.115, 0.012), 0.002);
  }
  b.block("castGreen", [CS - 0.36, CS + 0.36], about(EL, 0.18), [TOP + 0.03, Z - 0.24], 0.02); // the box that catches the oil
  b.block("castGreen", [2.28, 2.95], about(EL, 0.18), [Z - 0.2, Z - 0.128], 0.01); b.block("castGreen", [2.86, 2.95], about(EL, 0.18), [Z - 0.2, Z + 0.2], 0.01);
  // --- The cylinder, cased in walnut with bands of brass, and the valve chest beside it. ---
  b.turned("castGreen", [C0 - 0.12, EL, Z], [C1 + 0.1, EL, Z], [[0, 0.1], [0, BR + 0.075], [0.08, BR + 0.075], [0.09, BR + 0.03], [0.91, BR + 0.03], [0.92, BR + 0.075], [1, BR + 0.075], [1, 0.05]], 34);
  for (let i = 0; i < 22; i++) { const a = (i * 2 * PI) / 22, q = 0.021, p = (w, r) => [EL + r * cos(w), Z + r * sin(w)], w = PI / 22 - 0.006; b.shade = 0.85 + 0.25 * abs(sin(i * 5.3)); const [r0, r1] = [BR + 0.03, BR + 0.03 + q]; b.cut("walnut", "s", [C0 - 0.05, C1 + 0.045], [p(a - w, r0), p(a + w, r0), p(a + w, r1), p(a - w, r1)]); }
  b.shade = 1;
  for (const s of [C0 + 0.02, (C0 + C1) / 2, C1 - 0.02]) b.turned("brass", [s - 0.015, EL, Z], [s + 0.015, EL, Z], [[0, BR + 0.051], [0, BR + 0.055], [1, BR + 0.055], [1, BR + 0.051]], 34);
  nuts(b, Array.from({ length: 8 }, (_, i) => [C1 + 0.1, EL + (BR + 0.045) * cos((i * PI) / 4 + 0.3), Z + (BR + 0.045) * sin((i * PI) / 4 + 0.3)]), [1, 0, 0], 0.019, { end: 0.6 });
  b.block("castGreen", [C0 + 0.02, C1 - 0.03], [VL, EL - BR], about(Z, 0.09), 0.012);
  b.turned("castGreen", [C0 - 0.16, VL, Z], [C1 + 0.1, VL, Z], [[0, 0.03], [0, 0.1], [0.06, 0.1], [0.07, 0.082], [0.93, 0.082], [0.94, 0.1], [1, 0.1], [1, 0.03]], 26);
  nuts(b, Array.from({ length: 6 }, (_, i) => [C1 + 0.1, VL + 0.075 * cos((i * PI) / 3), Z + 0.075 * sin((i * PI) / 3)]), [1, 0, 0], 0.013, { end: 0.5 });
  b.block("castGreen", [3.1, 3.62], about(EL, 0.12), [TOP + 0.03, Z - BR - 0.02], 0.014);
  // --- The stop valve on the chest, and the spent steam up through the roof. ---
  const [ts, tl, tz] = engine.throttle;
  b.pipe("cast", [[ts, tl, tz + 0.16], [ts, tl, Z + 0.42], [ts + 0.14, VL, Z + 0.24], [ts + 0.24, VL, Z + 0.08]], 0.045, { bend: 0.09, n: 12 });
  flange(b, "cast", [ts, tl, tz + 0.15], [0, 0, 1], 0.05); globe(b, [ts, tl, tz], [0, 0, 1], [-0.35, -0.937, 0], 0.045, 0.27);
  b.pipe("rust", [[C1 - 0.02, VL, Z - 0.06], [C1 - 0.02, VL, 0.36], [C1 + 0.42, VL, 0.36], [C1 + 0.42, 2.9, 0.36], [C1 + 0.42, 2.9, 5.4]], 0.05, { bend: 0.12, n: 12 });
  b.turned("tin", [C1 + 0.42, 2.9, roofAt(2.9) - 0.03], [C1 + 0.42, 2.9, roofAt(2.9) + 0.02], [[0, 0.05], [0, 0.14], [1, 0.14]], 16);
  // Sight-feed cup on the pipe, and cups on the bearings.
  b.turned("brass", [ts, tl - 0.1, tz - 0.22], [ts, tl - 0.1, tz - 0.04], [[0, 0.012], [0.12, 0.03], [0.8, 0.034], [0.9, 0.02], [1, 0.01]], 14, 1);
  // --- The rail of brass that keeps skirts and sleeves away from the wheels. ---
  for (const s of [CS - 0.72, 2.15]) for (const l of [EL - 0.88]) b.turned("brass", [s, l, 0], [s, l, 0.92], [[0, 0.045], [0.02, 0.02], [0.96, 0.016], [0.98, 0.03], [1, 0.02]], 12, 1);
  b.rod("brass", [CS - 0.72, EL - 0.88, 0.88], [2.15, EL - 0.88, 0.88], 0.014, 0.014, 9);
  f.put(b, "engine");

  // --- What turns: the shaft, the crank between its discs, and the wheels. ---
  const t = bench([CS, EL, Z], 5);
  for (const k of both) {
    t.rod("bright", [CS, EL + k * 0.05, Z], [CS, EL + k * 0.78, Z], 0.053, 0.053, 20);
    t.cut("cast", "l", order(EL + k * 0.045, EL + k * 0.115), Array.from({ length: 32 }, (_, i) => { const a = (i * PI) / 16, heavy = cos(a) < -0.15 ? 0.235 : 0.215; return [CS + heavy * cos(a), Z + heavy * sin(a)]; }), { bevel: 0.008 });
  }
  t.rod("bright", [CS + RC, EL - 0.05, Z], [CS + RC, EL + 0.05, Z], 0.042, 0.042, 18);
  const wheels = engine.wheels;
  wheels.forEach((l, i) => {
    t.shade = 1;
    const y = [0, 1, 0], ring = (q, r) => [[l - W / 2, r]].length && [q, r]; void ring;
    t.turned("worn", [CS, l - W / 2, Z], [CS, l + W / 2, Z], [[0, R - 0.03], [0, R - 0.004], [0.5, R], [1, R - 0.004], [1, R - 0.03]], 56);
    t.turned("castGreen", [CS, l - W / 2, Z], [CS, l + W / 2, Z], [[0, R - 0.03], [0.06, R - 0.045], [0.4, R - 0.05], [0.5, R - 0.075], [0.6, R - 0.05], [0.94, R - 0.045], [1, R - 0.03]], 56);
    arms(t, "castGreen", [CS, l, Z], y, [0.09, R - 0.05], i ? 6 : 4, [0.052, 0.038], [0.028, 0.02], 0.12, 10);
    t.turned("castGreen", [CS, l - 0.1, Z], [CS, l + 0.1, Z], [[0, 0.053], [0, 0.095], [0.3, 0.11], [0.7, 0.11], [1, 0.095], [1, 0.053]], 22);
  });
  // The governor: two weights on arms that swing out against leaf springs, in the wheel at the right.
  const g = wheels[0], gl = [g - 0.07, g + 0.01];
  for (const k of both) {
    t.shade = 1;
    t.rod("cast", [CS + k * 0.33, g - 0.02, Z - k * 0.2], [CS + k * 0.33, g - 0.12, Z - k * 0.2], 0.03, 0.03, 12);
    t.pipe("steel", [[CS - k * 0.4, g - 0.09, Z - k * 0.32], [CS - k * 0.12, g - 0.09, Z - k * 0.42], [CS + k * 0.18, g - 0.09, Z - k * 0.4]], 0.009, { bend: 0.12, n: 7 });
  }
  void gl;
  const spin = f.put(t, "moves"); spin.name = "spin";
  // A weight on each arm.
  const weights = both.map((k) => {
    const at = [CS + k * 0.33, g - 0.09, Z - k * 0.2], c = bench([0, 0, 0], 5);
    c.block("cast", [-0.02, 0.02], [-0.02, 0.02], [0, 0.3], 0.006).turned("castRed", [0, -0.05, 0.3], [0, 0.03, 0.3], [[0, 0.085], [0.1, 0.095], [0.9, 0.095], [1, 0.085]], 22, 1);
    const mesh = c.mesh(kit.metal, "weight"); mesh.position.set(at[0] - CS, at[2] - Z, -(at[1] - EL)); spin.add(mesh);
    return { mesh, k };
  });
  f.grab("bar", null, [CS + 0.1, g - 0.05, Z + 0.35], [1.0, 0.36, 0.7]).userData.skin = spin;
  // The rod, the cross head with the piston rod, and the stem of the valve.
  const c = bench([0, 0, 0], 5);
  c.cut("bright", "l", [-0.032, 0.032], [[0.06, -0.028], [ROD - 0.05, -0.022], [ROD - 0.05, 0.022], [0.06, 0.028]], { bevel: 0.007 });
  for (const [s, r] of [[0, 0.075], [ROD, 0.05]]) c.turned("bright", [s, -0.042, 0], [s, 0.042, 0], [[0, 0.03], [0, r - 0.006], [0.12, r], [0.88, r], [1, r - 0.006], [1, 0.03]], 22);
  oilCup(c, [0, 0, 0.072], 0.014);
  const rod = f.put(c, "moves");
  const h = bench([PIN, EL, Z], 5);
  h.block("cast", about(PIN, 0.085), about(EL, 0.075), about(Z, 0.1), 0.01).rod("bright", [PIN, EL - 0.085, Z], [PIN, EL + 0.085, Z], 0.026, 0.026, 14).rod("bright", [PIN + 0.08, EL, Z], [PIN + 0.86, EL, Z], 0.021, 0.021, 14).turned("worn", [PIN + 0.08, EL, Z], [PIN + 0.14, EL, Z], [[0, 0.036], [1, 0.034]], 6, 3);
  const head = f.put(h, "moves");
  const v = bench([2.4, VL, Z], 5); v.rod("bright", [1.62, VL + 0.03, Z], [2.1, VL + 0.02, Z], 0.013, 0.013, 9).rod("bright", [2.1, VL, Z], [2.98, VL, Z], 0.012, 0.012, 9).turned("worn", [2.06, VL, Z], [2.16, VL, Z], [[0, 0.02], [0.2, 0.026], [0.8, 0.026], [1, 0.02]], 12, 1);
  const stem = f.put(v, "moves");
  // --- Handles. ---
  const part = (name, at, draw, size, spot = at) => { const c = bench(at, 5); draw(c); const mesh = f.put(c, "moves"); f.grab(name, mesh, spot, size); return mesh; };
  const wheelAt = [ts - 0.095, tl - 0.253, tz], way = [-0.35, -0.937, 0], hold = kit.pivot(...wheelAt), w = bench([0, 0, 0], 5);
  handWheel(w, "castRed", [0, 0, 0], [0, -1, 0], 0.12);
  const wheel = w.mesh(kit.metal, "throttleWheel"), turnTo = new T.Group(); turnTo.rotation.y = -Math.atan2(-way[0], -way[1]); hold.name = "moves"; hold.add(turnTo); turnTo.add(wheel);
  f.grab("throttle", null, wheelAt, [0.26, 0.16, 0.28]).userData.skin = wheel;
  const cock = part("cocks", [C1 + 0.06, VL - 0.1, Z - 0.17], (c) => { c.rod("worn", [C0 - 0.02, VL - 0.1, Z - 0.17], [C1 + 0.1, VL - 0.1, Z - 0.17], 0.009, 0.009, 7).rod("worn", [C0 - 0.02, VL - 0.1, Z - 0.17], [C0 - 0.05, VL - 0.13, Z + 0.06], 0.009, 0.008, 7).ball("brass", [C0 - 0.05, VL - 0.13, Z + 0.07], 0.022, 9); }, [0.12, 0.14, 0.3], [C0 - 0.04, VL - 0.12, Z]);
  part("cups", [2.1, EL, Z + 0.17], (c) => { for (const k of both) { c.turned("brass", [CS, EL + k * 0.24, Z + 0.15], [CS, EL + k * 0.24, Z + 0.26], [[0, 0.01], [0.2, 0.012], [0.3, 0.03], [0.8, 0.032], [0.86, 0.036], [0.92, 0.02], [1, 0.012]], 16, 3); } for (const s of [2.5, 2.8]) oilCup(c, [s, EL + 0.235, Z + 0.17], 0.02); }, [0.14, 0.62, 0.16], [CS, EL, Z + 0.21]);

  // --- The belts to the dynamos. ---
  const belts = dynamos.map((d) => belt(f, "belt" + d.n, { plane: "s", at: d.l, wide: 0.235, a: [CS, Z, R], b: [d.s, dynamo.z, dynamo.r], turn: 1, sag: 0.09, thick: 0.007, joints: 3 }));
  return {
    grabs: f.grabs,
    places: { engine: new T.Vector3(CS, Z, -EL), cylinder: new T.Vector3((C0 + C1) / 2, Z, -EL), cocks: [new T.Vector3(C0, Z - 0.2, -VL), new T.Vector3(C1, Z - 0.2, -VL)], exhaust: new T.Vector3(C1 + 0.42, 5.45, -2.9), belts: new T.Vector3(-0.8, 0.8, -EL) },
    show(works, time) {
      const { engine: e, ctl } = works, a = -e.theta + PI, x = CS - RC * cos(e.theta), y = Z + RC * sin(e.theta) * -1;
      // At nothing the piston stands nearest to the crank. The crank goes round from s toward z.
      const q = e.theta + PI, px = CS + RC * cos(q), pz = Z + RC * sin(q), lean = asin((Z - pz) / ROD), ps = px + sqrt(ROD * ROD - (Z - pz) ** 2);
      void a; void x; void y;
      spin.rotation.z = q;
      rod.position.set(px, pz, -EL); rod.rotation.z = lean;
      head.position.x = ps;
      stem.position.x = 2.4 + (0.028 + 0.03 * e.cut) * cos(q + 1.7);
      for (const { mesh, k } of weights) mesh.rotation.z = (k > 0 ? 0.9 : 0.9 + PI) - 0.42 * e.governor * 1;
      wheel.rotation.z = ctl.throttle * 6;
      cock.rotation.z = 0.32 * e.cocks;
      belts.forEach((w) => w.show(e.theta * R));
      void time;
    },
  };
}
