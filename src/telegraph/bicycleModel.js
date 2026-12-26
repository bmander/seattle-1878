import * as T from "three";
import { carMaterial } from "../engines/carModel.js";
import { clamp } from "../maths.js";
import { shop } from "../machinery/workshop.js";
import { BASE, CRANK, TURN, WHEEL } from "./bicycle.js";
// The Rudge Bicyclette, traced from the engraving in the Scientific American of June 25, 1887,
// page 404, with the sizes that the catalogue of the same year gives. The engraving has it from
// the right side, so what lies across it, such as the width of the bar, is ours. s runs forward
// from the hub of the rear wheel, l to the left, z up from the street.
const { atan2, cos, hypot, PI, sin } = Math;
const both = [-1, 1], TYRE = 0.0111, BRACKET = [0.414, 0.27];
const HEAD = [0.893, 0.79], UP = [0.815, 1.07]; // the lower and the upper end of the steering head
const BIG = 0.073, SMALL = 0.0405; // eighteen and ten teeth of an inch, for a gear of 54

function wheel(b, s, side) {
  const at = [s, 0, WHEEL], on = (a, r, l) => [s + r * cos(a), l, WHEEL + r * sin(a)];
  b.ring("rubber", at, [0, 1, 0], WHEEL - TYRE, TYRE, 56, 8);
  b.ring("black", at, [0, 1, 0], WHEEL - 0.026, 0.0085, 56, 6);
  b.turned("bright", [s, -0.044, WHEEL], [s, 0.044, WHEEL], [[0, 0.03], [0.06, 0.03], [0.07, 0.017], [0.93, 0.017], [0.94, 0.03], [1, 0.03]], 18, 1);
  for (let i = 0; i < 40; i++) { const a = (i * PI) / 20, e = i % 2 ? 1 : -1; b.rod("bright", on(a, 0.026, e * 0.038), on(a, WHEEL - 0.03, e * 0.004), 0.0012, 0.0012, 3, 0); }
  if (side) cog(b, s, WHEEL, SMALL, 10);
}
function cog(b, s, z, r, teeth) {
  const l = -0.062;
  b.ring("steel", [s, l, z], [0, 1, 0], r - 0.004, 0.0042, 28, 5);
  for (let i = 0; i < teeth; i++) { const a = (i * 2 * PI) / teeth; b.rod("steel", [s + (r - 0.004) * cos(a), l, z + (r - 0.004) * sin(a)], [s + (r + 0.005) * cos(a), l, z + (r + 0.005) * sin(a)], 0.004, 0.0022, 4); }
  for (let i = 0; i < 5; i++) { const a = (i * 2 * PI) / 5; b.rod("steel", [s, l, z], [s + (r - 0.004) * cos(a), l, z + (r - 0.004) * sin(a)], 0.006, 0.0045, 5, 0); }
}
// A guard over the tyre, between two angles.
function guard(b, s, from, to) {
  const n = 26, r = WHEEL + 0.024, rows = Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return Array.from({ length: 7 }, (_, j) => { const l = (j / 3 - 1) * 0.024, q = r - 0.012 * (l / 0.024) ** 2; return [s + q * cos(a), l, WHEEL + q * sin(a)]; });
  });
  b.surface("black", rows).surface("black", rows.map((row) => [...row].reverse().map(([x, l, z]) => { const k = 1 - 0.0016 / hypot(x - s, z - WHEEL); return [s + (x - s) * k, l, WHEEL + (z - WHEEL) * k]; })));
  for (const a of [from, to]) for (const e of both) if (sin(a) < 0.4) b.rod("black", [s, e * 0.06, WHEEL], [s + r * cos(a), e * 0.022, WHEEL + r * sin(a)], 0.003, 0.003, 5);
}
function frame() {
  const b = shop(), hub = WHEEL, yoke = [0.395, 0, 0.6], arc = (a, r = 0.437) => [r * cos(a), 0, hub + r * sin(a)], neck = [0.86, 0, 0.83];
  // The backbone from the head to the yoke, the hollow forks behind, and the curved tube that
  // goes about the wheel down to the bracket.
  b.rod("black", yoke, neck, 0.0222, 0.0222, 16);
  b.ball("black", yoke, 0.031, 12);
  for (const e of both) {
    b.pipe("black", [yoke, [0.365, e * 0.045, 0.583], [0.3, e * 0.052, 0.548], [0, e * 0.06, hub]], 0.0125, { bend: 0.03, n: 10 });
    b.turned("bright", [0, e * 0.052, hub], [0, e * 0.082, hub], [[0, 0.018], [0.4, 0.018], [0.45, 0.012], [1, 0.011]], 12, 1);
    b.rod("black", [0.85, e * 0.012, 0.795], [0.45, e * 0.028, 0.335], 0.005, 0.005, 7);
  }
  b.pipe("black", [yoke, arc(0.36), arc(0.16), arc(-0.04), [BRACKET[0] + 0.012, 0, BRACKET[1] + 0.02]], 0.0165, { bend: 0.08, n: 12 });
  b.turned("black", [BRACKET[0], -0.05, BRACKET[1]], [BRACKET[0], 0.05, BRACKET[1]], [[0, 0.024], [0.1, 0.03], [0.9, 0.03], [1, 0.024]], 18, 1);
  // The tube of the saddle with its stay, and the bright rod that lets it up and down.
  b.rod("black", yoke, [0.306, 0, 0.845], 0.0165, 0.0165, 14).rod("bright", [0.306, 0, 0.845], [0.281, 0, 0.915], 0.0115, 0.0115, 12).turned("bright", [0.311, 0, 0.83], [0.302, 0, 0.856], [[0, 0.021], [1, 0.021]], 14, 1);
  b.rod("black", [0.322, 0, 0.8], [0.555, 0, 0.695], 0.0075, 0.0075, 8);
  b.turned("black", [HEAD[0], 0, HEAD[1]], [UP[0] + 0.012, 0, UP[1] - 0.043], [[0, 0.03], [0.1, 0.024], [0.9, 0.024], [1, 0.03]], 18, 1);
  saddle(b);
  guard(b, 0, -0.2, 2.86);
  // The chain. Its links are an inch, wide and narrow by turns.
  const l = -0.062, dz = BRACKET[1] - hub, lean = atan2(dz, BRACKET[0]);
  for (const e of both) {
    const n = 17, from = [-e * SMALL * sin(lean), hub + e * SMALL * cos(lean)], to = [BRACKET[0] - e * BIG * sin(lean), BRACKET[1] + e * BIG * cos(lean)];
    for (let i = 0; i < n; i++) {
      const p = (k) => [from[0] + (to[0] - from[0]) * k, l, from[1] + (to[1] - from[1]) * k - (e < 0 ? 0.022 * 4 * k * (1 - k) : 0)], a = p((i + 0.06) / n), c = p((i + 0.94) / n);
      for (const w of both) b.rod("steel", [a[0], l + w * (i % 2 ? 0.0052 : 0.0034), a[2]], [c[0], l + w * (i % 2 ? 0.0052 : 0.0034), c[2]], 0.0032, 0.0032, 4);
    }
  }
  // A step on the left end of the axle, by which one gets on from behind.
  b.rod("bright", [0, 0.08, hub], [0, 0.125, hub], 0.0095, 0.0095, 10);
  return b;
}
// The leather on its springs, and the bag for the tools behind it.
function saddle(b) {
  const out = [[0.095, 0.02], [0.105, 0.075], [0.15, 0.105], [0.2, 0.098], [0.25, 0.06], [0.3, 0.033], [0.36, 0.022], [0.405, 0.018], [0.42, 0.006]];
  const skin = (down, back) => { const rows = out.map(([s, w]) => Array.from({ length: 11 }, (_, j) => { const u = back ? 1 - j / 5 : j / 5 - 1, q = Math.abs(u); return [s, w * u, 1.0 - down - 0.02 * sin((PI * (s - 0.09)) / 0.33) - 0.03 * q * q * q - (s > 0.28 ? 0.018 * q : 0) - (s > 0.37 ? 5 * (s - 0.37) ** 2 * 1.6 : 0) + (s < 0.13 ? 0.006 : 0)]; })); b.surface("leather", rows); };
  skin(0, false);
  skin(0.006, true);
  for (const e of both) {
    const coil = (s, z0, z1, r, n) => b.pipe("bright", Array.from({ length: n * 8 + 1 }, (_, i) => [s + r * cos((i * PI) / 4), e * 0.034 + r * sin((i * PI) / 4), z0 + ((z1 - z0) * i) / (n * 8)]), 0.0025, { bend: 0, n: 5 });
    coil(0.355, 0.905, 0.965, 0.011, 5);
    b.pipe("bright", [[0.37, e * 0.034, 0.903], [0.2, e * 0.034, 0.9], [0.165, e * 0.036, 0.905], [0.17, e * 0.045, 0.945], [0.215, e * 0.05, 0.935], [0.2, e * 0.055, 0.905], [0.145, e * 0.06, 0.925], [0.13, e * 0.06, 0.975]], 0.0038, { bend: 0.02, n: 6 });
  }
  b.block("bright", [0.262, 0.302], [-0.04, 0.04], [0.892, 0.91], 0.004);
  b.turned("leather", [0.105, -0.075, 0.925], [0.105, 0.075, 0.925], [[0, 0.02], [0.04, 0.036], [0.96, 0.036], [1, 0.02]], 16, 1);
  for (const l of [-0.035, 0.035]) b.ring("black", [0.105, l, 0.925], [0, 1, 0], 0.036, 0.003, 18, 5);
}
// All that turns with the bar.
function fork() {
  const b = shop([HEAD[0], 0, HEAD[1]]), hub = WHEEL, crown = [0.9, 0, 0.775];
  b.rod("black", crown, UP2, 0.0135, 0.0135, 12).turned("bright", [0.818, 0, 1.058], [0.806, 0, 1.1], [[0, 0.02], [0.5, 0.024], [1, 0.017]], 16, 1);
  b.ball("black", crown, 0.026, 12);
  for (const e of both) {
    b.pipe("black", [crown, [0.905, e * 0.045, 0.76], [0.935, e * 0.054, 0.66], [BASE, e * 0.06, hub]], 0.0125, { bend: 0.035, n: 10 });
    b.turned("bright", [BASE, e * 0.052, hub], [BASE, e * 0.076, hub], [[0, 0.018], [0.4, 0.018], [0.45, 0.012], [1, 0.011]], 12, 1);
    // The rests for the feet, when the pedals go round too fast.
    b.pipe("black", [[1.0, e * 0.062, 0.47], [0.968, e * 0.075, 0.5], [0.9, e * 0.09, 0.503], [0.868, e * 0.095, 0.47], [0.865, e * 0.1, 0.438]], 0.0062, { bend: 0.03, n: 7 });
    b.rod("rubber", [0.865, e * 0.075, 0.435], [0.865, e * 0.155, 0.435], 0.0125, 0.0125, 10);
    // The bar comes back to the hands, so that he sits upright, and ends in horn.
    b.pipe("bright", [[0.808, 0, 1.105], [0.812, e * 0.07, 1.108], [0.808, e * 0.19, 1.122], [0.775, e * 0.265, 1.13], [0.69, e * 0.292, 1.12]], 0.0115, { bend: 0.06, n: 12 });
    b.turned("mane", [0.702, e * 0.289, 1.121], [0.578, e * 0.302, 1.106], [[0, 0.013], [0.12, 0.0165], [0.5, 0.0155], [0.8, 0.02], [0.95, 0.018], [1, 0.006]], 14, 3);
  }
  // The lamp has a bracket, but no lamp hangs on it.
  b.pipe("black", [[0.815, 0, 1.06], [0.872, 0, 1.07], [0.876, 0, 1.0], [0.918, 0, 1.0], [0.92, 0, 1.045]], 0.0045, { bend: 0.006, n: 6 });
  guard(b, BASE, 1.96, 3.66);
  return b;
}
const UP2 = [0.806, 0, 1.105];
// The lever under the right hand, the rod before the head, and the spoon over the tyre.
function spoon() {
  const b = shop([HEAD[0], 0, HEAD[1]]);
  b.pipe("bright", [[0.822, -0.012, 1.085], [0.81, -0.09, 1.09], [0.775, -0.2, 1.098], [0.7, -0.262, 1.088]], 0.0055, { bend: 0.05, n: 7 });
  b.pipe("bright", [[0.845, 0, 1.085], [0.905, 0, 0.88], [0.925, 0, 0.812], [0.962, 0, 0.79]], 0.0052, { bend: 0.04, n: 8 });
  const rows = Array.from({ length: 9 }, (_, i) => { const a = 1.98 - i * 0.062, r = WHEEL + 0.012; return Array.from({ length: 5 }, (_, j) => { const u = j / 2 - 1, q = r + 0.006 * u * u * -1 + (i === 8 ? 0.008 : 0); return [BASE + q * cos(a), -0.017 * u, WHEEL + q * sin(a)]; }); });
  b.surface("bright", rows).surface("bright", rows.map((row) => [...row].reverse()));
  return b;
}
function cranks() {
  const [s, z] = BRACKET, b = shop([s, 0, z]);
  cog(b, s, z, BIG, 18);
  for (const e of both) b.rod("bright", [s, e * 0.05, z], [s, e * 0.085, z], 0.012, 0.012, 12).turned("bright", [s, e * 0.08, z], [s + e * CRANK, e * 0.084, z], [[0, 0.015], [0.1, 0.0105], [0.9, 0.0085], [1, 0.013]], 10, 1);
  return b;
}
function pedal(e) {
  const b = shop([0, 0, 0]), l = (x) => e * (0.092 + x);
  b.rod("bright", [0, l(-0.01), 0], [0, l(0.092), 0], 0.0065, 0.0065, 8);
  for (const x of [0.004, 0.084]) b.block("bright", [-0.042, 0.042], [l(x), l(x + 0.004)], [-0.012, 0.012], 0.001);
  for (const s of both) b.rod("rubber", [s * 0.034, l(0.004), 0], [s * 0.034, l(0.088), 0], 0.0105, 0.0105, 8);
  return b;
}

export function bicycleModel(scene) {
  const metal = carMaterial(), group = new T.Group(), steer = new T.Group(), axis = new T.Vector3(UP[0] - HEAD[0], UP[1] - HEAD[1], 0).normalize();
  group.name = "Bicycle";
  group.rotation.order = "YZX";
  scene.add(group);
  const put = (b, to) => { const mesh = b.mesh(metal, "bicycle"); to.add(mesh); return mesh; };
  put(frame(), group);
  steer.position.set(HEAD[0], HEAD[1], 0);
  group.add(steer);
  const inFork = (b) => { const mesh = put(b, steer); mesh.position.sub(steer.position); return mesh; };
  inFork(fork());
  const brake = inFork(spoon()), rear = shop([0, 0, WHEEL]), front = shop([BASE, 0, WHEEL]);
  wheel(rear, 0, true);
  wheel(front, BASE, false);
  const wheels = [put(rear, group), inFork(front)], crank = put(cranks(), group);
  const pedals = both.map((e) => { const mesh = put(pedal(e), crank); mesh.position.set(e * CRANK, 0, 0); return mesh; });
  let rolled = 0;
  return {
    group,
    // x and y are where the rear wheel stands, rear and front the ground under the wheels,
    // and lean is to the left. gone are the metres since the last time.
    put({ x, y, yaw, rear, front, lean = 0, turn = 0, gone = 0, spoon = 0 }) {
      rolled += gone;
      group.position.set(x, rear, -y);
      group.rotation.set(-lean, yaw, atan2(front - rear, BASE));
      steer.quaternion.setFromAxisAngle(axis, turn);
      for (const w of wheels) w.rotation.z = -rolled / WHEEL;
      crank.rotation.z = -(rolled / TURN) * 2 * PI;
      for (const p of pedals) p.rotation.z = -crank.rotation.z;
      const down = 0.011 * clamp(spoon);
      brake.position.set(axis.x * -down, axis.y * -down, 0);
      group.updateMatrixWorld(true);
    },
  };
}
