import { shop } from "../machinery/workshop.js";
import { both, chain, cog, guard, saddle, wireWheel } from "./bicycleParts.js";
import { bicycleOf } from "./bicycles.js";
// The Rudge Bicyclette, traced from the engraving in the Scientific American of June 25, 1887,
// page 404, with the sizes that the catalogue of the same year gives. The engraving has it from
// the right side, so what lies across it, such as the width of the bar, is ours.
const { cos, PI, sin } = Math;
const { base: BASE, crank: CRANK, head: HEAD, up: UP, wheels: [{ r: WHEEL }] } = bicycleOf("safety");
const BRACKET = [0.414, 0.27];
const BIG = 0.073, SMALL = 0.0405; // eighteen and ten teeth of an inch, for a gear of 54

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
  guard(b, 0, WHEEL, -0.2, 2.86);
  chain(b, [0, hub, SMALL], [...BRACKET, BIG], 17);
  // A step on the left end of the axle, by which one gets on from behind.
  b.rod("bright", [0, 0.08, hub], [0, 0.125, hub], 0.0095, 0.0095, 10);
  return b;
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
  guard(b, BASE, WHEEL, 1.96, 3.66);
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


export function rudge() {
  const rear = wireWheel(shop([0, 0, WHEEL]), 0, WHEEL), front = wireWheel(shop([BASE, 0, WHEEL]), BASE, WHEEL);
  cog(rear, 0, WHEEL, SMALL, 10);
  return { frame: frame(), fork: fork(), brake: spoon(), wheels: [rear, front], cranks: cranks(), pedal };
}
