import { scow } from "./driverPlan.js";
// Where everything stands on the deck of the scow, and how somebody walks about between it.
// The parts of the model take their places from here, so that nobody walks through a cask or
// bumps into nothing. The frame is that of the scow: s forward, l to the left, z up from the deck.
const { ceil, hypot, max, min } = Math;
export const A = scow.long / 2, B = scow.wide / 2, S = scow.leads;
export const UP = { s: -3.4, r: 0.52, foot: 0.16, top: 2.5 }; // the boiler
export const DR = { s: 0.5, z: 0.72, r: 0.19 }; // the drum, and the shaft with the winch heads
// The pinion on the crank shaft and the big wheel, which goes round once for three turns of the engine: their radii
// to the middle of the teeth. By these the two shafts lie apart. phase turns the wheel so that a tooth meets a gap.
export const GEAR = { small: 0.2, big: 0.6, teeth: 28, times: 3 };
export const CR = { s: DR.s - Math.sqrt((GEAR.small + GEAR.big) ** 2 - 0.1 ** 2), z: DR.z - 0.1, arm: 0.127 }; // the crank shaft
GEAR.phase = (4 * Math.atan2(DR.z - CR.z, DR.s - CR.s) - Math.PI / GEAR.teeth) / GEAR.times;
export const YOKE = -1.13; // the far end of the bars on which the crossheads slide
export const CY = { s: [-2.15, -1.72], l: 0.56 }; // the cylinders
export const HEAD = [S + 0.02, 0, scow.tall - 0.35]; // the block over the leads
export const FOOT = [6.35, 0, 0.42]; // the sheave at the foot of them
export const LIFT = [S - 0.02, -0.62, scow.tall - 0.55]; // the block of the pile line
export const FALL = [6.42, -0.8, 0.2]; // and the one on deck, from where that line goes to the winch
export const PULL = [-0.12, 1.02, 0.33]; // the pivot of the friction lever. Its shaft goes across below the pinion
export const VALVE_AT = [-1.25, 0.86, 0.95]; // the pivot of the throttle lever
export const BIN = { s: [-5.8, -4.81], l: [-2.67, -0.85] }; // coal
export const BUTTS = [[-4.95, 2.1], [-4.12, 2.1]]; // casks of fresh water, the first of them open
export const PAIL = [-3.35, 1.95];
export const HUT = { s: [-6.78, -5.35], l: [0.35, 2.1], high: [1.95, 2.35] }; // the shelter, open toward the bow
export const CHEST = { s: [2.2, 3.1], l: [2.35, 2.8] };
export const PUMP = [2.9, -1.35]; // the pump for the bilge
export const HATCH = { s: [3.55, 4.25], l: [0.85, 1.55] };
export const KEDGE = [4.6, -1.95]; // a spare anchor
export const COIL = [0.9, -2.05]; // a new line, coiled down
export const STONE = [-2.3, 2.5]; // the grindstone
export const BRACE = { s: 1.7, l: 2.45, up: [S - 0.5, 0.42, scow.tall - 2.2] }; // the long braces, and where they end
// What one works with, beside the engine and the boiler.
export const WOOD = { s: [-4.25, -3.5], l: [-2.95, -2.55] }; // split wood, by the rail over against the fire door
export const MAIN = [-2.45, -0.43, 1.42]; // the wheel of the stop valve
export const COCKS = [-1.82, 0.78, 0.3]; // the pivot of the lever for the drain cocks
export const CORD = [-0.65, 0.8, 1.62]; // the toggle at the end of the cord to the dogs, and the post that it hangs from
export const CORD_POST = [-0.65, 0.93];
export const BELL = [5.75, 1.35, 1.32], BELL_AT = [4.7, 1.45]; // the bell for the hands on its post, and where one stands for it
export const HORN = 0.21; // the height of the horns on the side, where a line goes out
export const RINGS = [5.45, -2.72];
export const BENCH = [HUT.s[0] + 0.25, 0.46]; // the bench in the shelter, where the books lie
export const TALLY = { s: [-6.12, -5.45], l: HUT.l[0] - 0.03, z: [1.45, 1.95] }; // who is on the payroll
export const CLOCK = [-6.45, HUT.l[0] - 0.03, 1.7]; // on the same wall, by the stern
export const CAN = [HUT.s[1] - 0.42, HUT.l[1] - 0.13, 1.32];
export const bitts = [1, -1].flatMap((s) => [1, -1].map((l) => ({ s, l, at: [s * (A - 0.7), l * (B - 0.42)] })));

// The bitts of a line by its name, as mooring.js has it, and where one stands to haul on it.
export const bittsOf = (id) => bitts.find((q) => q.s === (id[1] === "b" ? 1 : -1) && q.l === (id[0] === "p" ? 1 : -1));
const STAND = { pq: [-5.35, 2.8], pb: [5.05, 2.05], sb: [5.75, -1.7], sq: [-6.35, -1.75] };
export const standBy = (id) => STAND[id];
export const HEAPS = { pq: [-5.5, 2.45], pb: [5.5, 2.3], sb: [5.6, -2.15], sq: [-6.35, -2.2] }; // what is in of each line, coiled down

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
  [...WOOD.s, ...WOOD.l], post(BELL.slice(0, 2), 0.06), post(CORD_POST, 0.035), post(RINGS, 0.2),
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

// The way on the deck from one spot to another round all that stands there, as a list of spots, or
// null. It goes over a grid, and leaves out what a straight line does as well.
const GRID = 0.18, across = Math.floor((B - EDGE) / GRID), along = Math.floor((A - EDGE) / GRID), wide = 2 * across + 1;
let free = null;
const spotAt = (k) => [(Math.floor(k / wide) - along) * GRID, ((k % wide) - across) * GRID];
const clear = (a, b) => { const n = ceil(hypot(b[0] - a[0], b[1] - a[1]) / 0.07); for (let i = 0; i <= n; i++) if (within(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n) > 0.004) return false; return true; };
export function way(from, to) {
  if (clear(from, to)) return [to];
  const count = (2 * along + 1) * wide;
  free ??= Uint8Array.from({ length: count }, (_, k) => +(within(...spotAt(k)) < 0.004));
  const close = (at) => { let best = -1, least = Infinity; for (let k = 0; k < count; k++) if (free[k]) { const [s, l] = spotAt(k), d = hypot(s - at[0], l - at[1]); if (d < least) { least = d; best = k; } } return best; };
  // Backward from the goal, so that the way reads from where one stands.
  const start = close(from), end = close(to), cost = new Float64Array(count).fill(Infinity), next = new Int32Array(count).fill(-1), todo = [end];
  cost[end] = 0;
  while (todo.length) {
    const k = todo.shift(), i = Math.floor(k / wide), j = k % wide;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const n = k + a * wide + b, far = cost[k] + hypot(a, b);
      if (i + a < 0 || i + a > 2 * along || j + b < 0 || j + b >= wide || !free[n] || far >= cost[n] - 1e-9) continue;
      cost[n] = far; next[n] = k; todo.push(n);
    }
  }
  if (cost[start] === Infinity) return null;
  const spots = [];
  for (let k = start; k >= 0; k = next[k]) spots.push(spotAt(k));
  if (within(...to) < 0.005) spots.push(to);
  const out = [];
  let here = from;
  for (let i = 0; i < spots.length;) {
    let j = i;
    while (j + 1 < spots.length && clear(here, spots[j + 1])) j++;
    out.push(here = spots[j]);
    i = j + 1;
  }
  return out;
}
