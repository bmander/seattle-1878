import { scow } from "./driverPlan.js";
// Where everything stands on the deck of the scow, and how somebody walks about between it.
// The parts of the model take their places from here, so that nobody walks through a cask or
// bumps into nothing. The frame is that of the scow: s forward, l to the left, z up from the deck.
// The plan follows photographs of such scows at Seattle in 1874 and at Olympia about 1889: a long low
// house over boiler and engine, the winch in the open at its mouth, a ladder for the back legs of the
// leads, and a deck before it that is bare but for lines. docs/pile-driver.md says what is read from which.
const { ceil, hypot, max, min } = Math;
export const A = scow.long / 2, B = scow.wide / 2, S = scow.leads;
export const E = 2; // the middle of the engine, from which its parts are measured
export const UP = { s: E - 3.4, r: 0.52, foot: 0.16, top: 2.5 }; // the boiler
export const DR = { s: E + 0.5, z: 0.72, r: 0.19 }; // the drum, and the shaft with the winch heads
// The pinion on the crank shaft and the big wheel, which goes round once for three turns of the engine: their radii
// to the middle of the teeth. By these the two shafts lie apart. phase turns the wheel so that a tooth meets a gap.
export const GEAR = { small: 0.2, big: 0.6, teeth: 28, times: 3 };
export const CR = { s: DR.s - Math.sqrt((GEAR.small + GEAR.big) ** 2 - 0.1 ** 2), z: DR.z - 0.1, arm: 0.127 }; // the crank shaft
GEAR.phase = (4 * Math.atan2(DR.z - CR.z, DR.s - CR.s) - Math.PI / GEAR.teeth) / GEAR.times;
export const YOKE = E - 1.13; // the far end of the bars on which the crossheads slide
export const CY = { s: [E - 2.15, E - 1.72], l: 0.56 }; // the cylinders
export const HEAD = [S + 0.02, 0, scow.tall - 0.35]; // the block over the leads
export const BACK = [S - 0.42, 0, HEAD[2]]; // and the one behind it, to which the hammer line comes up from the drum
export const LIFT = [S - 0.02, -0.62, scow.tall - 0.55]; // the block of the pile line
export const PULL = [E - 0.12, 1.02, 0.33]; // the pivot of the friction lever. Its shaft goes across below the pinion
export const VALVE_AT = [E - 1.25, 0.86, 0.95]; // the pivot of the throttle lever
// The house: its walls, the height of the eaves and of the ridge, and the door astern. Before the engine it is
// open between two short walls. Over the boiler the roof has a gap, for the smoke box comes through it.
export const HOUSE = { s: [-4.6, 1.1], l: 2.38, eave: 2.2, ridge: 2.72, thick: 0.05, door: [-0.9, 0], mouth: 1.95, gap: { s: [UP.s - 0.72, CY.s[0] + 0.02], l: 0.72 } };
const INSIDE = HOUSE.l - HOUSE.thick;
export const roofAt = (l) => HOUSE.ridge - ((HOUSE.ridge - HOUSE.eave) * Math.abs(l)) / HOUSE.l; // the height of the boards of the roof
export const STOVE = [-4.22, -1.75]; // the stove of the crew, whose pipe is the second and thinner one
export const BIN = { s: [-3.8, -2.81], l: [-2.3, -0.48] }; // coal
export const BUTTS = [[-2.3, 1.92], [-1.47, 1.92]]; // casks of fresh water, the first of them open
export const PAIL = [-0.92, 2.05];
export const CHEST = { s: [0.02, 0.92], l: [1.72, 2.15] };
export const PUMP = [-5.1, -1.2]; // the pump for the bilge
export const HATCH = { s: [4.95, 5.65], l: [0.95, 1.65] };
export const KEDGE = [-5.5, -1.95]; // a spare anchor
export const COILS = [[3.9, -1.75, 0.4], [4.25, 1.75, 0.36]]; // lines coiled down before the winch, and how wide
export const STONE = [-5.5, 1.3]; // the grindstone
// The back legs of the leads. Boards across them make the ladder, and stages of plank tie them to the leads: how
// high these are, as the scow of 1874 has them. A second pair of legs stands inside the first.
export const LADDER = { s: 3.42, l: 0.62, up: [S - 0.52, 0.42, scow.tall - 1.25], stages: [3.8, 7.0, 9.75, 12.6, 14.5], struts: { s: 4.45, z: 9.3 } };
export const ladderAt = (z) => { const k = (z - 0.05) / (LADDER.up[2] - 0.05); return [LADDER.s + (LADDER.up[0] - LADDER.s) * k, LADDER.l + (LADDER.up[1] - LADDER.l) * k]; }; // the legs at a height: s, and l to either side
// What one works with, beside the engine and the boiler.
export const WOOD = { s: [UP.s - 0.8, UP.s - 0.05], l: [-2.3, -1.94] }; // split wood, along the wall over against the fire door
export const MAIN = [E - 2.45, -0.43, 1.42]; // the wheel of the stop valve
export const COCKS = [E - 1.82, 0.78, 0.3]; // the pivot of the lever for the drain cocks
export const CORD = [E - 0.65, 0.8, 1.62]; // the toggle at the end of the cord to the dogs, and the post that it hangs from
export const CORD_POST = [E - 0.65, 0.93];
export const HORN = 0.21; // the height of the horns on the side, where a line goes out
export const RINGS = [5.45, -2.72];
export const BENCH = [HOUSE.s[0] + 0.28, 0.46, 0.62]; // the bench in the house, where the books lie: its middle, its height, and where it begins
export const TALLY = { s: [-3.5, -2.83], l: INSIDE - 0.02, z: [1.45, 1.95] }; // who is on the payroll, on the port wall
export const CLOCK = [-3.78, INSIDE - 0.02, 1.7]; // on the same wall, by the door
export const SHELF = { s: [-1.15, -0.05], z: 1.32 }; // for oil and tallow, on the port wall beside the cylinders
export const CAN = [-0.55, INSIDE - 0.14, SHELF.z];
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
const sides = (a, b) => both.map((l) => [min(l * a, l * b), max(l * a, l * b)]); // the same to either side
const [aft, fore] = HOUSE.s, leg = ladderAt(1.9);
export const solids = [
  [UP.s - 0.58, UP.s + 0.58, -0.6, 0.6], [UP.s + 0.6, UP.s + 0.88, -0.97, -0.68], // the boiler and its pump
  [UP.s, CY.s[0], -0.24, 0.27], [CY.s[0] - 0.2, E + 1.12, -0.7, 0.7], [DR.s - 0.2, DR.s + 0.2, -1.02, 1.02], // the pipes, the engine, the winch
  ...sides(INSIDE, HOUSE.l).map((l) => [aft, fore, ...l]), ...sides(HOUSE.mouth, HOUSE.l).map((l) => [fore - HOUSE.thick, fore, ...l]), // the walls
  [aft, aft + HOUSE.thick, -HOUSE.l, HOUSE.door[0]], [aft, aft + HOUSE.thick, HOUSE.door[1], HOUSE.l],
  [aft, aft + 0.52, BENCH[2], INSIDE], [STOVE[0] - 0.24, STOVE[0] + 0.24, STOVE[1] - 0.3, STOVE[1] + 0.3],
  [...BIN.s, ...BIN.l],
  [CHEST.s[0] - 0.03, CHEST.s[1] + 0.03, CHEST.l[0] - 0.03, CHEST.l[1] + 0.03],
  [KEDGE[0] - 0.55, KEDGE[0] + 0.55, KEDGE[1] - 0.3, KEDGE[1] + 0.3], [STONE[0] - 0.33, STONE[0] + 0.33, STONE[1] - 0.2, STONE[1] + 0.2],
  ...sides(0.29, 0.53).map((l) => [S - 0.68, A + 0.3, ...l]),
  [...WOOD.s, ...WOOD.l], post(CORD_POST, 0.035), post(RINGS, 0.2),
  ...bitts.map(({ at: [s, l] }) => [s - 0.4, s + 0.4, l - 0.1, l + 0.1]),
  ...BUTTS.map((at) => post(at, 0.36)), post(PAIL, 0.14), post(PUMP, 0.13), ...COILS.map(([s, l, r]) => post([s, l], r)),
  post(PULL.slice(0, 2), 0.05), post(VALVE_AT.slice(0, 2), 0.05),
  // The legs of the leads, up to the height of a head, and the boards between the last two.
  [LADDER.s - 0.1, leg[0] + 0.1, -LADDER.l - 0.1, LADDER.l + 0.1],
  ...both.flatMap((l) => [[[LADDER.struts.s, l * 0.42], [LADDER.struts.s + 0.5, l * 0.42], 0.09], [[S - 0.72, l * 2.75], [S - 0.68, l * 2.28], 0.1]]),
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
