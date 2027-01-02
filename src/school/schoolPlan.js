// The halls, the stairs and the clock tower of the brick Central School, in metres. The frame is that of
// the record: x runs south along Sixth Street, y east toward Seventh, z up from the light course over
// the basement, where the floor of the porches lies. later/landmarks/central-school.js has the outside.
//
// Measured, off the Sanborn maps of 1893 and 1905: one wide hall from tower to tower on every floor, in
// line with the walls of both towers; a wall with an opening between the hall and either tower; the
// walls that part three rooms from each other on both sides of it; the straight stair along the west
// wall of the hall behind the clock tower, and the one along the east wall behind the south tower; most
// of the doors. The porches with their doors, the windows and everything of the towers that one sees
// from the street are those of the outside, which photographs give.
// Guessed: the heights of the upper floors, which follow the courses and the windows, and all that is
// above the third floor: the map only says that the tower has four. No drawing shows its stairs.
// docs/research/central-school-1889.md says it one by one.
import { beside, encloses, flight } from "../machinery/storeys.js";
const { PI, abs, cos, sin } = Math;

export const SITE = { record: "LH0008", at: [221.53, -278.69], turn: 268.99 };
export const FLOOR = 21.55;
export const angle = (SITE.turn * PI) / 180;
const ca = cos(angle), sa = sin(angle);
export const outside = (x, y) => [SITE.at[0] + x * ca - y * sa, SITE.at[1] + x * sa + y * ca];
export const inside = (X, Y) => { const a = X - SITE.at[0], b = Y - SITE.at[1]; return [a * ca + b * sa, b * ca - a * sa]; };
export const START = 1889.7; // it opened that autumn
export const STOOD = 1889.3; // and its walls stood before, see the record

// The three floors, the room behind the clocks, the loft under the spire and the board in its hatch.
export const levels = { first: 0, second: 4.6, third: 9.2, clock: 15.9, loft: 24.6, lookout: 31.6 };
const { first, second, third, clock, loft, lookout } = levels;
export const storeyAt = [first, second, third];
export const slab = 0.32;
export const ceilings = { first: second - slab, second: third - slab, third: 13.6, tower: clock - slab, south: 14.6 };

// --- The walls. The hall and both towers have the same two long walls. ---
export const V = [-3.15, 3.22], mid = (V[0] + V[1]) / 2;
export const north = { x: [-22.98, -16.5], face: -23.43, sides: [-3.65, 3.72] }; // the clock tower: its room, and the outer faces of its walls
export const south = { x: [16.42, 22.74], face: 23.19, sides: [-3.55, 3.64] };
export const hall = { x: [-16.06, 15.98] };
export const passage = { half: 1.6, high: 3.25 }; // the openings between the hall and the towers
export const arches = { x: [-5.96, 6.1], foot: 0.35, thick: 0.42 }; // where the walls of the pavilions cross the hall
// The doors under the porches, which stand open, and the steps down to the yard.
export const gates = [[north, -21.04], [south, 20.885]].flatMap(([tower, m]) => [0, 1].map((i) => ({ tower, side: i ? 1 : -1, x: [m - 0.92, m + 0.92], m, in: V[i], wall: tower.sides[i], out: tower.sides[i] + (i ? 0.9 : -0.9) })));
export const gate = { head: 2.66, light: [2.8, 4.1], leaf: 0.84 }; // and the panes over them
// Windows: the middle along the wall, half the width, sill and head. They lie where the outside has them.
const three = [-1.33, 0, 1.33].map((d) => mid + d), tall = [-1.3, 0, 1.3].map((d) => mid + d), half = 0.475, low = [1.4, 4.2], high = [5.95, 8.75], top = [10.47, 14.12];
export const windows = {
  north: [[three, low], [three, high], [tall, top]], south: [[three, low], [three, high], [tall, top]], // on the three floors
  flanks: [[], [-21.25], [-21.25]], southFlanks: [[], [20.95], [20.95]], half, rows: [low, high, top],
};

// --- The stairs, see machinery/storeys.js. ---
const N = [-1, 0], S = [1, 0], W = [0, -1];
export const stair = { wide: 1.55, x: [-14.85, -8.1], south: [8.1, 14.85], n: 26, tread: 0.27 };
const up = (x, way, y, z) => flight([x, y], way, stair.wide / 2, z, z + 4.6, stair.n, stair.tread), west = V[0] + stair.wide / 2, east = V[1] - stair.wide / 2;
export const tower = [-19.745, mid]; // its middle
const [tx, ty] = tower, quarter = (loft - clock) / 4, lane = 0.45, turn = 1;
export const rests = { corner: 12.55, north: [clock + quarter, clock + 3 * quarter], south: [clock + 2 * quarter] };
const around = (x, way, y, i) => flight([tx + x, ty + y], way, 0.4, clock + i * quarter, clock + (i + 1) * quarter, 11, 0.2);
export const flights = {
  north1: up(stair.x[0], S, west, first), north2: up(stair.x[0], S, west, second),
  south1: up(stair.south[1], N, east, first), south2: up(stair.south[1], N, east, second),
  // From the third floor of the tower along the two walls that have no windows, over the opening to the hall.
  wall: flight([-21.9, V[1] - 0.4], S, 0.4, third, rests.corner, 19, 0.25), over: flight([-16.95, 2.2], W, 0.45, rests.corner, clock, 19, 0.25),
  // Back and forth in the middle of the room of the clocks, and a ladder with treads into the spire.
  turn1: around(turn, N, lane, 0), turn2: around(-turn, S, -lane, 1), turn3: around(turn, N, lane, 2), turn4: around(-turn, S, -lane, 3),
  ladder: flight([tx, ty + 1.66], W, 0.35, loft, lookout, 20, 0.111),
  // The steps of the four porches, as the outside draws them.
  ...Object.fromEntries(gates.map(({ m, side, out }, i) => [`steps${i}`, flight([m, out + side * 3.51], [0, -side], 1.02, -1.8, 0, 10, 0.39)])),
};

// --- The roof of the clock tower from within, a hand under its tin: how far it reaches from the middle
// to either side along x and along y at a height. ---
export const spire = { foot: 22.4, top: 29.9, x: (z) => 3.4 - 0.3706 * (z - 22), y: (z) => 3.4 - 0.3106 * (z - 22), neck: [[30, 0.5, 0.96], [30.8, 0.42, 0.9], [31.95, 0.28, 0.88]] };
export const hatch = { x: [tx - 0.27, tx + 0.27], y: [ty - 0.85, ty + 0.15], z: 32.07, rail: 1 };
export const eyes = { at: [-0.85, 0.85], half: 0.62, z: [17.12, 17.85] }; // the low windows in each side of the stage of the clocks
export const dial = { z: 20.55, r: 1.2 };

// --- Where one can stand. ---
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const mids = (x0, x1, y0, y1) => rect(tx + x0, tx + x1, ty + y0, ty + y1);
export const wells = [rect(...stair.x, V[0], V[0] + stair.wide), rect(...stair.south, V[1] - stair.wide, V[1])];
export const holes = { clock: rect(-17.4, -16.5, -2.3, 1), loft: mids(-turn, turn, -0.85, -0.05) };
export const landings = {
  corner: [rests.corner, rect(-17.4, -16.5, 2.2, V[1])],
  turns: [...rests.north.map((z) => [z, mids(-1.85, -turn, -0.85, 0.85)]), ...rests.south.map((z) => [z, mids(turn, 1.85, -0.85, 0.85)])],
};
export const edge = { x: 1.85, y: 2.1 }; // of the loft, where the roof comes down to one's head
export const floors = [
  ...storeyAt.map((z, i) => [z, rect(north.x[0], south.x[1], ...V), i ? wells : []]),
  ...gates.map(({ x, in: a, out }) => [0, rect(...x, Math.min(a, out), Math.max(a, out))]),
  landings.corner, [clock, rect(...north.x, ...V), [holes.clock]], ...landings.turns,
  [loft, mids(-edge.x, edge.x, -edge.y, edge.y), [holes.loft]], [lookout, mids(-0.35, 0.35, -0.9, flights.ladder.from[1] - flights.ladder.run - ty)],
];

// What stands in the way: lines [x, y, x, y, from, to], from both sides.
export const walls = [];
export const rails = []; // [a, b, z] the rails that keep one from an edge, for the model
const wall = (a, b, from, to) => walls.push([...a, ...b, from, to]), ring = (path, from, to) => path.forEach((a, i) => wall(a, path[(i + 1) % path.length], from, to));
const fence = (a, b, z) => { rails.push([a, b, z]); wall(a, b, z - 0.1, z + 1); };
for (const [i, v] of V.entries()) {
  // The long walls, with the doors to the porches on the first floor.
  const open = gates.filter(({ in: a }) => a === v), [p, q] = open.map(({ x }) => x);
  for (const [a, b] of [[north.x[0], p[0]], [p[1], q[0]], [q[1], south.x[1]]]) wall([a, v], [b, v], -1, 4.3);
  wall([north.x[0], v], [south.x[1], v], 4.3, 15.5);
  for (const { x, out } of open) { for (const a of x) wall([a, v], [a, out], -1, 4); }
  // The ends of the walls across the hall.
  const s = i ? 1 : -1;
  for (const [a, b] of [[north.x[1], hall.x[0]], [hall.x[1], south.x[0]]]) ring(rect(a, b, ...[mid + s * passage.half, v].sort((g, h) => g - h)), 0, 15.5);
  for (const a of arches.x) ring(rect(a - arches.thick / 2, a + arches.thick / 2, ...[v - s * arches.foot, v].sort((g, h) => g - h)), 0, 15.5);
}
for (const x of [north.x[0], south.x[1]]) wall([x, V[0]], [x, V[1]], 0, 15.5);
ring(rect(...north.x, ...V), 15.5, 22);
// The rails: along the flights [name, side], to the left of the way up or to the right, and round the holes.
export const banisters = [["north1", 1], ["north2", 1], ["south1", 1], ["south2", 1], ["wall", -1], ["over", -1], ...[1, 2, 3, 4].flatMap((i) => [[`turn${i}`, 1], [`turn${i}`, -1]]), ["ladder", 1], ["ladder", -1]];
for (const [name, side] of [...banisters, ...gates.flatMap((_, i) => [[`steps${i}`, 1], [`steps${i}`, -1]])]) walls.push(...beside(flights[name], side));
for (const [z, here] of [[second, 0], [third, 1]]) for (const [[x0, x1], y, foot, wallY] of [[stair.x, V[0] + stair.wide, stair.x[0], V[0]], [stair.south, V[1] - stair.wide, stair.south[1], V[1]]]) {
  fence([x0, y], [x1, y], z);
  if (here) fence([foot, y], [foot, wallY], z);
}
fence([-17.4, 2.2], [-17.4, 2.42], rests.corner);
fence([-17.4, -2.3], [-17.4, 1], clock), fence([-17.4, 1], [-16.5, 1], clock);
for (const [z, [a, b, c, d]] of landings.turns) { const far = a[0] < tx ? [a, d] : [b, c]; fence(...far, z), fence(a, b, z), fence(d, c, z); }
{
  const [a, b, c, d] = holes.loft;
  fence(a, b, loft), fence(d, c, loft), fence(a, d, loft);
  ring(mids(-edge.x, edge.x, -edge.y, edge.y), loft - 0.1, loft + 2);
  // In the hatch: its rim and the railing of the platform.
  wall([tx - 0.35, ty - 0.9], [tx + 0.35, ty - 0.9], lookout - 1, lookout + 2);
  for (const s of [-1, 1]) wall([tx + s * 0.35, ty - 0.9], [tx + s * 0.35, ty], lookout - 1, lookout + 2);
}
export { encloses };

// --- What stands in the halls. ---
// Doors of the rooms, as the map of 1893 and that of 1905 have them: x of the middle. Two are moved a little to
// clear the stairs as they are built here.
export const doors = { west: [-7.2, -0.7, 9, 13.2], east: [-8.9, -0.7, 7.25], half: 0.52, high: 2.45, light: 0.62 };
// Radiators for the steam, under the windows at both ends: [x of the wall, y, way into the room, half their length, floor].
export const radiators = storeyAt.flatMap((z) => [[north.x[0], mid, 1, 1.2, z], [south.x[1], mid, -1, 1.2, z]]).map(([x, y, way, half, z]) => ({ at: [x, y], way, half, z }));
for (const { at: [x, y], way, half, z } of radiators) { const e = x + way * 0.3; wall([e, y - half], [e, y + half], z, z + 1); for (const v of [y - half, y + half]) wall([x, v], [e, v], z, z + 1); }
// Benches along the walls of the hall: the middle, the wall's y and the way one looks.
export const bench = { half: 0.9, deep: 0.42 };
export const benches = [[3.4, V[0], 1], [-3.6, V[1], -1]];
for (const z of storeyAt) for (const [x, y, s] of benches) { const { half, deep } = bench, e = y + s * deep; wall([x - half, e], [x + half, e], z, z + 1), wall([x - half, y], [x - half, e], z, z + 1), wall([x + half, y], [x + half, e], z, z + 1); }
export const hose = { x: 0.75, y: V[1] }; // beside the door where the map has its hydrant

// --- The light. Windows as their middle, the way in and the area. ---
const ends3 = [low, high, top].map(([a, b], i) => [north, south].flatMap((t) => {
  const way = t === north ? 1 : -1, area = 3 * 2 * half * (b - a), z = (a + b) / 2, flank = t === north ? -21.25 : 20.95;
  return [{ at: [t.face, mid, z], way: [way, 0], area }, ...[0, 1].map((k) => (i ? { at: [flank, t.sides[k], z], way: [0, k ? -1 : 1], area: 2 * half * (b - a) } : { at: [t === north ? -21.04 : 20.885, t.sides[k], 2], way: [0, k ? -1 : 1], area: 4.5 }))];
}));
const eye = (eyes.z[0] + eyes.z[1]) / 2, pair = 4 * eyes.half * (eyes.z[1] - eyes.z[0]);
export const openings = {
  halls: ends3,
  tower: [{ at: [north.face, mid, eye], way: [1, 0], area: pair }, { at: [-16.06, mid, eye], way: [-1, 0], area: pair }, { at: [tx, north.sides[0], eye], way: [0, 1], area: pair }, { at: [tx, north.sides[1], eye], way: [0, -1], area: pair }],
  spire: [{ at: [tx, ty - 0.35, hatch.z], way: [0, 0, -1], area: 0.55 }],
};
// Lamps as [x, y, z of the flame, strength]: gas, a guess.
export const lamps = {
  halls: storeyAt.flatMap((z, i) => { const h = z + [3, 3, 3.1][i]; return [[-19.745, mid, h + (i === 2 ? 0.6 : 0), 1.2], [-11, mid + 0.5, h, 1.3], [0, mid, h, 1.2], [11, mid - 0.5, h, 1.3], [19.6, mid, h, 1.2]]; }),
  tower: [[tx + 2.5, ty - 2.9, clock + 2, 1.1], [tx - 1.3, ty + 0.2, loft + 1.75, 0.8]],
};
export const reach = { x: [-23.5, 23.3], y: [-8.5, 8.6] };
export const near = (x, y) => x > reach.x[0] && x < reach.x[1] && y > reach.y[0] && y < reach.y[1];
