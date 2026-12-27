// The machines that lean at Second and Cherry, each in the years in which it was what one rode:
// its sizes, its weight, and what somebody can do with it. bicycle.js has the mechanics that
// they share, and docs/telegraph.md says where the numbers are from.
//
// Metres in the frame of the machine: s forward from the hub of the rear wheel, l to the left,
// and up from the street. For the masses z goes down from it, as in balance.js.
import { join, whipple } from "./balance.js";
const { atan2, PI, tan } = Math;
const inch = 0.0254;

const wheel = (r, m) => ({ r, m, xx: 0.48 * m * r * r, yy: 0.9 * m * r * r });
// How it stands and tips lengthwise: the machine as one body, and the boy on it as another, who holds
// on and turns with it, but goes up and down on his own legs and arms. x is ahead of the rear hub
// and h over the street, for each and for both. A frame is as flat as a lamina, so its inertia
// that way is the sum of the other two. Wheels do not turn with it.
function lengthwise({ base, wheels: [rear, front], frame, fork, boy }) {
  const flat = (b) => ({ m: b.m, x: b.x, h: -b.z, own: b.xx + b.zz }), parts = [flat(frame), flat(fork), { m: rear.m, x: 0, h: rear.r, own: 0 }, { m: front.m, x: base, h: front.r, own: 0 }];
  const m = parts.reduce((a, p) => a + p.m, 0), mean = (k) => parts.reduce((a, p) => a + p.m * p[k], 0) / m, x = mean("x"), h = mean("h");
  const own = parts.reduce((a, p) => a + p.own + p.m * ((p.x - x) ** 2 + (p.h - h) ** 2), 0), all = m + boy.m, up = -boy.z;
  const alone = { m, x, h, rider: 0, ahead: 0, over: 0, all: m, high: h, turns: own };
  return [{ ...alone, rider: boy.m, ahead: boy.x - x, over: up - h, all, high: (m * h + boy.m * up) / all, turns: own + boy.xx + ((m * boy.m) / all) * (up - h) ** 2 }, alone];
}
// What follows from the rest.
function made(q) {
  const { base, head, up, gear, wheels: [rear, front] } = q, tilt = atan2(head[0] - up[0], up[1] - head[1]);
  const sizes = { base, tilt, trail: head[0] + tan(tilt) * head[1] - base, fork: q.fork, rear, front };
  const balance = whipple({ ...sizes, body: join(q.boy, q.frame) }), alone = whipple({ ...sizes, body: q.frame }); // with the rider, and without
  const [ridden, loose] = lengthwise(q);
  return { ...q, ridden, loose, title: q.name[0].toUpperCase() + q.name.slice(1), feet: q.afoot ? "Stride" : "Pedals", tilt, balance, alone, turn: q.turn ?? PI * gear * inch };
}

// turn is the way for one turn of the pedals in metres. gear says the same in inches, as the
// wheel that would go as far. most is what somebody can do standing up, ease what they can keep
// up, both as force on the ground in N and power in watts. hold is what the legs hold back at a walk,
// and spoon what the brake gives, in N. rolls and grip are shares of the weight, and stiff is
// what a wheel bears for a metre that it gives, with its tyre and the street, in N,
// and strong the load in N at which it folds. Both are estimates. An ash spoke of an inch buckles
// at some 15000 N, and the one below never bears all. Wire spokes only pull, and those wheels fold sooner. drives and
// brakes name the wheel. eye is that of the rider, ahead of the rear hub and over the street,
// and stood the same with the feet down, where that is another. leans is
// its angle at a wall, and rest the end of the left grip, which touches it: ahead, up, and to the
// left. name is what one takes, and brake the words for that lever. afoot is for one without
// pedals, and gentle the most of the brake that guide.js dares to give.
export const bicycles = [
  // Baron Drais rode the first in 1817, and Denis Johnson made them in London in 1819.
  {
    id: "draisine", from: -Infinity, name: "hobby horse", afoot: true,
    brake: "A cord pulls a block of wood against the rear tyre",
    base: 1.15, head: [1.1, 0.72], up: [1.06, 0.98], wheels: [wheel(0.343, 4), wheel(0.343, 4)],
    boy: { m: 55, x: 0.52, z: -1.0, xx: 4.2, zz: 1.6, xz: 0.3 }, frame: { m: 12, x: 0.55, z: -0.62, xx: 0.5, zz: 1.6, xz: 0 }, fork: { m: 3, x: 1.1, z: -0.62, xx: 0.15, zz: 0.05, xz: 0 },
    turn: 2.6, most: { force: 85, power: 190 }, ease: { force: 48, power: 95 }, hold: 55, spoon: 45, drives: "rear", brakes: "rear", rolls: 0.028, stiff: 1.1e5, strong: 18000, grip: 0.36,
    eye: [0.1, 1.5], leans: 0.16, rest: [0.88, 0.978, 0.261],
  },
  // Pickering of New York sold it in the winter of 1868 to 1869, when all the East rode.
  {
    id: "velocipede", from: 1869.1, name: "velocipede",
    brake: "The bar twists and draws a cord, which presses a shoe on the rear tyre",
    base: 1.1, head: [0.955, 0.96], up: [0.91, 1.16], crank: 5.5 * inch, gear: 36, wheels: [wheel(16 * inch, 6), wheel(18 * inch, 7)],
    boy: { m: 55, x: 0.44, z: -1.14, xx: 4.5, zz: 1.7, xz: 0.4 }, frame: { m: 14, x: 0.45, z: -0.66, xx: 0.6, zz: 1.3, xz: 0 }, fork: { m: 5, x: 1.0, z: -0.84, xx: 0.3, zz: 0.08, xz: 0 },
    most: { force: 140, power: 250 }, ease: { force: 78, power: 105 }, hold: 70, spoon: 50, drives: "front", brakes: "rear", rolls: 0.028, stiff: 1.2e5, strong: 20000, grip: 0.33,
    eye: [0.1, 1.64], leans: 0.16, rest: [0.71, 1.167, 0.299],
  },
  // The first bicycle in the Territory came to Seattle on 14 November 1879.
  {
    id: "ordinary", from: 1879.87, name: "high wheel", gentle: 0.4,
    brake: "The lever at the right hand presses a spoon on the front tyre. With the feet as well it throws the rider over the bar",
    base: 0.8, head: [0.755, 1.37], up: [0.747, 1.5], crank: 5.5 * inch, gear: 52, wheels: [wheel(9 * inch, 1.6), wheel(26 * inch, 7)],
    boy: { m: 55, x: 0.53, z: -1.58, xx: 4.6, zz: 1.7, xz: 0.3 }, frame: { m: 7, x: 0.3, z: -0.85, xx: 0.7, zz: 0.4, xz: 0.3 }, fork: { m: 5, x: 0.78, z: -1.05, xx: 0.5, zz: 0.06, xz: 0 },
    most: { force: 100, power: 260 }, ease: { force: 58, power: 110 }, hold: 50, spoon: 105, drives: "front", brakes: "front", rolls: 0.017, stiff: 0.8e5, strong: 6500, grip: 0.39,
    eye: [0.32, 2.18], stood: [-0.1, 1.84], leans: 0.1, rest: [0.62, 1.486, 0.364],
  },
  // The Rudge Bicyclette, as Stoddard, Lovering & Co. of Boston sold it for $140. From their
  // catalogue are the wheels of thirty inches, tyres of seven eighths, forty spokes to a wheel,
  // cranks of up to six inches, the spoon brake, and that the pedals turn with the wheel. base,
  // head and up are those of the engraving there.
  {
    id: "safety", from: 1887, name: "bicycle",
    brake: "The lever at the right hand presses a spoon on the front tyre",
    base: 1.03, head: [0.893, 0.79], up: [0.815, 1.07], crank: 6 * inch, gear: 54,
    wheels: [{ r: 15 * inch, m: 3.6, xx: 0.2, yy: 0.38 }, { r: 15 * inch, m: 3.2, xx: 0.18, yy: 0.35 }],
    boy: { m: 55, x: 0.3, z: -1.16, xx: 4.6, zz: 1.7, xz: 0.6 }, frame: { m: 12.8, x: 0.38, z: -0.6, xx: 0.9, zz: 0.9, xz: 0 }, fork: { m: 3.4, x: 0.86, z: -0.86, xx: 0.17, zz: 0.06, xz: -0.03 },
    most: { force: 100, power: 260 }, ease: { force: 58, power: 110 }, hold: 50, spoon: 80, drives: "rear", brakes: "front", rolls: 0.02, stiff: 0.9e5, strong: 8500, grip: 0.39,
    eye: [-0.04, 1.66], leans: 0.16, rest: [0.57, 1.099, 0.294],
  },
  // Two years after Dunlop's tyre came to America everybody made this one.
  {
    id: "pneumatic", from: 1892, name: "bicycle",
    brake: "The lever at the right hand presses a spoon on the front tyre",
    base: 1.12, head: [0.965, 0.66], up: [0.88, 0.93], crank: 6.5 * inch, gear: 60, wheels: [wheel(14 * inch, 2.4), wheel(14 * inch, 2)],
    boy: { m: 55, x: 0.33, z: -1.12, xx: 4.5, zz: 1.7, xz: 0.6 }, frame: { m: 11, x: 0.42, z: -0.58, xx: 0.7, zz: 0.9, xz: 0 }, fork: { m: 2.6, x: 0.95, z: -0.78, xx: 0.14, zz: 0.05, xz: 0 },
    most: { force: 92, power: 270 }, ease: { force: 54, power: 115 }, hold: 45, spoon: 80, drives: "rear", brakes: "front", rolls: 0.01, stiff: 0.6e5, strong: 7500, grip: 0.5,
    eye: [0, 1.62], leans: 0.16, rest: [0.65, 1.017, 0.297],
  },
].map(made);

export const bicycleOf = (id) => bicycles.find((q) => q.id === id);
export const bicycleAt = (year) => bicycles.findLast((q) => year >= q.from);
