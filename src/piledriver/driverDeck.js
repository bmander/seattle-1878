import { scow } from "./driverPlan.js";
// Where everything stands on the deck of the scow, and how somebody walks about between it.
// The parts of the model take their places from here, so that nobody walks through a cask or
// bumps into nothing. The frame is that of the scow: s forward, l to the left, z up from the deck.
const { ceil, hypot, max, min } = Math;
export const A = scow.long / 2, B = scow.wide / 2, S = scow.leads;
export const UP = { s: -3.4, r: 0.52, foot: 0.16, top: 2.5 }; // the boiler
export const DR = { s: 0.5, z: 0.72, r: 0.19 }; // the drum, and the shaft with the winch heads
export const CR = { s: -0.75, z: 0.62, arm: 0.127 }; // the crank shaft
export const CY = { s: [-2.15, -1.72], l: 0.56 }; // the cylinders
export const HEAD = [S + 0.02, 0, scow.tall - 0.35]; // the block over the leads
export const FOOT = [6.35, 0, 0.42]; // the sheave at the foot of them
export const LIFT = [S - 0.02, -0.62, scow.tall - 0.55]; // the block of the pile line
export const FALL = [6.42, -0.8, 0.2]; // and the one on deck, from where that line goes to the winch
export const PULL = [-0.12, 1.02, 0.55]; // the pivot of the friction lever
export const VALVE_AT = [-1.25, 0.86, 0.95]; // the pivot of the throttle lever
export const BIN = { s: [-5.8, -4.81], l: [-2.67, -0.85] }; // coal
export const BUTTS = [[-4.95, 2.25], [-4.12, 2.35]]; // casks of fresh water, the first of them open
export const PAIL = [-3.35, 1.95];
export const HUT = { s: [-6.78, -5.35], l: [0.35, 2.1], high: [1.95, 2.35] }; // the shelter, open toward the bow
export const CHEST = { s: [2.2, 3.1], l: [2.35, 2.8] };
export const PUMP = [2.9, -1.35]; // the pump for the bilge
export const HATCH = { s: [3.55, 4.25], l: [0.85, 1.55] };
export const KEDGE = [4.6, -1.95]; // a spare anchor
export const COIL = [0.9, -2.05]; // a new line, coiled down
export const STONE = [-2.3, 2.5]; // the grindstone
export const BRACE = { s: 1.7, l: 2.45, up: [S - 0.5, 0.42, scow.tall - 2.2] }; // the long braces, and where they end
export const bitts = [1, -1].flatMap((s) => [1, -1].map((l) => ({ s, l, at: [s * (A - 0.7), l * (B - 0.42)] })));

// --- What is in the way. ---
// Rectangles [s0, s1, l0, l1], and beams [a, b, r] between two points. What reaches no higher
// than a knee, like the lines that run over the deck, one steps over.
export const both = [-1, 1];
const post = (at, r) => [at, at, r];
export const solids = [
  [UP.s - 0.58, UP.s + 0.58, -0.6, 0.6], [UP.s + 0.6, UP.s + 0.88, -0.97, -0.68], // the boiler and its pump
  [UP.s, CY.s[0], -0.24, 0.27], [CY.s[0] - 0.2, 1.12, -0.7, 0.7], [DR.s - 0.2, DR.s + 0.2, -1.02, 1.02], // the pipes, the engine, the winch
  [...BIN.s, ...BIN.l],
  [HUT.s[0], HUT.s[0] + 0.48, ...HUT.l], ...[HUT.l[0], HUT.l[1] - 0.07].map((l) => [...HUT.s, l, l + 0.07]), // the bench and the walls
  [CHEST.s[0] - 0.03, CHEST.s[1] + 0.03, CHEST.l[0] - 0.03, CHEST.l[1] + 0.03],
  [KEDGE[0] - 0.55, KEDGE[0] + 0.55, KEDGE[1] - 0.3, KEDGE[1] + 0.3], [STONE[0] - 0.33, STONE[0] + 0.33, STONE[1] - 0.2, STONE[1] + 0.2],
  [FOOT[0] - 0.24, FOOT[0] + 0.24, -0.15, 0.15],
  ...both.flatMap((l) => [[S - 0.68, A + 0.3, min(l * 0.29, l * 0.53), max(l * 0.29, l * 0.53)]]),
  ...bitts.map(({ at: [s, l] }) => [s - 0.4, s + 0.4, l - 0.1, l + 0.1]),
  ...BUTTS.map((at) => post(at, 0.36)), post(PAIL, 0.14), post(PUMP, 0.13), post(COIL, 0.36),
  post(PULL.slice(0, 2), 0.05), post(VALVE_AT.slice(0, 2), 0.05), post(FALL.slice(0, 2), 0.1),
  // The braces of the leads, up to the height of a head.
  ...both.flatMap((l) => [[[BRACE.s, l * BRACE.l], [BRACE.s + 0.62, l * (BRACE.l - 0.24)], 0.11], [[S - 0.72, l * 2.75], [S - 0.68, l * 2.28], 0.1]]),
];
const BODY = 0.23, EDGE = 0.24; // metres: half of somebody, and how near one goes to the side
const PACE = 2; // metres in a second: the deck is wet, and full of lines
function nearest(q, s, l) {
  if (q.length === 4) return [max(q[0], min(q[1], s)), max(q[2], min(q[3], l)), 0];
  const [[a, b], [c, d], r] = q, u = c - a, v = d - b, k = max(0, min(1, ((s - a) * u + (l - b) * v) / (u * u + v * v || 1)));
  return [a + k * u, b + k * v, r];
}
// How far somebody at (s, l) stands in the nearest thing, or 0.
export const within = (s, l) => solids.reduce((deep, q) => { const [a, b, r] = nearest(q, s, l); return max(deep, BODY + r - hypot(s - a, l - b)); }, 0);
// From where one is, a little way on. One slides along whatever is in the way, and where that
// does not help one stays.
function onward([s, l], ds, dl) {
  let x = s + ds, y = l + dl;
  for (let i = 0; i < 4; i++) {
    x = max(EDGE - A, min(A - EDGE, x));
    y = max(EDGE - B, min(B - EDGE, y));
    for (const q of solids) {
      const [a, b, r] = nearest(q, x, y), far = hypot(x - a, y - b), room = BODY + r;
      if (far >= room || !far) continue;
      x = a + ((x - a) / far) * room;
      y = b + ((y - b) / far) * room;
    }
  }
  return within(x, y) > 0.004 || Math.abs(x) > A - EDGE + 0.004 || Math.abs(y) > B - EDGE + 0.004 ? [s, l] : [x, y];
}
// A step on the deck. f and r are the way forward and to the right, and a is where the eye looks,
// from the bow to the left.
export function stroll(seat, [f, r], a, dt) {
  const d = (min(dt, 0.5) * PACE) / max(1, hypot(f, r)), ds = d * (f * Math.cos(a) + r * Math.sin(a)), dl = d * (f * Math.sin(a) - r * Math.cos(a));
  const n = ceil(hypot(ds, dl) / 0.08);
  for (let i = 0; i < n; i++) seat = onward(seat, ds / n, dl / n);
  return seat;
}
