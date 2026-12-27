// The lobby of the Hotel Denny in metres. x runs east along the front, y north into the
// building, z up from the floor. The origin lies under the column left of the stairs.
//
// Measured, from the four photographs that seattle/fits/fit_denny_interior.py puts together:
// the columns, the desk and its arches, the first three flights with their posts, the
// balcony, the arch over it, the well in the ceiling, the beams, the front door, the windows
// of the west half, the west fireplace. The east half is taken as its mirror image where no
// photograph shows it. docs/research/hotel-denny.md says how good each of them is.
// Guessed: the ends of the two corridors, the office behind the desk, the hall upstairs,
// where the lanterns stand and that a fire burns.
const { PI, cos, sin, min, max } = Math;

// The record of the later town, and where the origin lies in its frame.
export const SITE = { record: "LH0001", at: [-120.6, 617.6], turn: 15.8, shift: [-1.57, -15.9] };
export const BASE = 17.16; // the ground floor of the record, a step above the yard Y-hotel-denny
export const UP = 3.5; // from there to the floor of the lobby and the decks of the verandas
export const FLOOR = BASE + UP;
export const angle = (SITE.turn * PI) / 180;
const ca = cos(angle), sa = sin(angle), [su, sv] = SITE.shift;
export const outside = (x, y) => { const u = x + su, v = y + sv; return [SITE.at[0] + u * ca - v * sa, SITE.at[1] + u * sa + v * ca]; };
export const inside = (X, Y) => { const a = X - SITE.at[0], b = Y - SITE.at[1]; return [a * ca + b * sa - su, b * ca - a * sa - sv]; };
// The years in which one can go in: from the first of the record until James Moore bought the empty
// house on 6 March 1903 and had it furnished.
export const START = 1890.5, GONE = 1903.18;

export const MID = 2.55; // the middle of the front
export const mirror = (x) => 2 * MID - x;
export const west = -7.6, east = mirror(west); // the walls with the fireplaces
export const ends = [-17.5, 17.5]; // of the corridor, a guess
export const front = -5.82, door = -7.25; // the inside of the front wall, and of the pavilion
export const splay = [[-3.76, front], [-1.45, door]]; // the slanting wall between them, on the west
export const south = 0.1, north = 3.7, back = 8.77; // the sides of the corridor, and the wall to the dining hall
export const ceiling = 4.85, low = 4.7; // over the front rooms, and over the corridor and the stairs
export const beam = 3.87; // the underside of the beams on the columns
export const dado = 1.82;

export const columns = [[-3.83, 0], [0, 0], [5, 0], [8.91, 0], [0, -3.61], [5, -3.61]];
export const column = { plinth: 0.251, cap: 0.238, shaft: 0.2, abacus: 0.292, top: 3.643 };

// Openings of the front as [x0, x1, sill, head]. The door has a light on either side and
// three over it.
export const entry = { leaf: [1.3, 3.8, 0, 2.68], lights: [[0.28, 0.94], [4.16, 4.82]], sill: 1.07, head: 2.68, over: [3.03, 3.98] };
export const windows = { sill: 0.68, head: 3.63, splay: [0.52, 1.72], front: [-6.1, -4.7] }; // along the splay from the front wall
export const fireplace = { y: -3, half: 1, out: 0.36, shelf: 1.78, open: 0.5, high: 1.02 };

// The stairs: eleven risers north, three east to the balcony, four more east, ten back south.
export const riser = 0.176, tread = 0.275;
export const levels = [11, 14, 18, 28].map((n) => n * riser);
export const stairs = {
  west: -1.65, rail: 0.3, first: 3.42, // the wall, the open side and the first riser
  second: 0.3, third: 3.9, east: 6.53, // where the flights along the back begin, and the wall of the office
  line: 6.5, last: 4.79, // the open side of the back run and of the last flight
  posts: [[0.3, 6.46, 3.36], [1.14, 6.46, 3.8], [3.85, 6.5, 3.9], [4.79, 6.6, 4.66]], // to the tips
  newel: [0.81, 3.71, 0.18, 1.72],
  balcony: [[1.14, 6.5], [1.45, 5.68], [2.05, 5.38], [3, 5.38], [3.6, 5.68], [3.87, 6.5]],
};
export const breast = { x: [1.3, 3.9], brick: 1.94, pier: [3.95, 4.27], radius: 0.75, spring: 0.45, mid: 2.55 };
export const arch = { x: 2.57, half: 1.09, bar: 4.57, sill: 3.25 };
export const well = { x: [0.25, stairs.east], y: [3.98, back] };
export const rear = { x: [4.72, 6.4], high: 2.76 }; // the double door to the dining hall
export const upstairs = { floor: levels[3], ceiling: 8.3, south: 0.4 };

export const desk = { y: 3.617, thick: 0.35, piers: [6.53, 8.51, 10.51], wide: 0.35, counter: 0.9, spring: 2.83, crown: 3.65, side: [3.97, 5.55], back: 8.77 };

// The way in, as the advertisement of 1903 and the drawing of the architect show it: a broad
// flight under the porch, between low walls, up to the deck of the verandas.
const [pu, pv] = [(u) => u - su, (v) => v - sv];
export const porch = { x: [pu(-2.4), pu(4.4)], y: [pv(-31.5), pv(-25.4)], deck: pv(-25.4), n: 20, tread: 0.285, wall: 0.42 };
export const flight = { x: [porch.x[0] + porch.wall, porch.x[1] - porch.wall], y: [porch.deck - porch.n * porch.tread, porch.deck] };
export const verandas = [[pu(-31), pu(-2.4)], [pu(4.4), pu(21.6)]].map((x) => ({ x, y: [pv(-25.4), pv(-22)] }));
export const drums = [-3.9, 5.9].map((u) => [pu(u), pv(-22.8), 1.8]); // the two round turrets of the pavilion

// Light: lanterns of the watchman as [x, y, z of the flame, strength], and his fire.
// The last number, where there is one, is the y of the wall that one hangs on.
export const lanterns = [[8.68, 3.79, 1.36, 1], [0.81, 3.71, 1.85, 1], [-7.35, -3.7, 1.92, 0.9], [12.45, -2.3, 1.92, 0.9], [-12.4, 3.45, 2.3, 0.8, 3.69], [2.9, 8.45, 2.6, 0.7], [14.6, 3.45, 2.3, 0.8, 3.69]];
export const things = { bench: [-5.6, -4.3], stack: [-13.6, 0.55], chair: [0.95, 5.15] };
export const fire = [breast.mid, 6.62, 0.32];
// Every opening to the evening: middle, the way the light comes in, and its area.
const slant = (() => { const [[x0, y0], [x1, y1]] = splay, l = Math.hypot(x1 - x0, y1 - y0), d = [(x1 - x0) / l, (y1 - y0) / l], m = (windows.splay[0] + windows.splay[1]) / 2; return { at: [x0 + d[0] * m, y0 + d[1] * m], way: [-d[1], d[0]] }; })();
const z = (windows.sill + windows.head) / 2, tall = windows.head - windows.sill;
export const openings = [
  { at: [MID, door, 2.7], way: [0, 1], area: 6 },
  { at: [...slant.at, z], way: slant.way, area: 1.2 * tall }, { at: [mirror(slant.at[0]), slant.at[1], z], way: [-slant.way[0], slant.way[1]], area: 1.2 * tall },
  ...[(windows.front[0] + windows.front[1]) / 2].flatMap((x) => [x, mirror(x)]).map((x) => ({ at: [x, front, z], way: [0, 1], area: 1.4 * tall })),
];

// --- Where one can stand. ---
// Floors as [x0, x1, y0, y1, height].
const steps = [];
for (let k = 0; k < 10; k++) steps.push([stairs.west, k < 3 ? 0.55 : stairs.rail, stairs.first + k * tread, stairs.first + (k + 1) * tread, (k + 1) * riser]);
steps.push([stairs.west, stairs.second, stairs.first + 10 * tread, back, levels[0]]);
for (let k = 0; k < 2; k++) steps.push([stairs.second + k * tread, stairs.second + (k + 1) * tread, stairs.line, back, levels[0] + (k + 1) * riser]);
steps.push([stairs.second + 2 * tread, stairs.third, stairs.balcony[2][1], back, levels[1]]);
for (let k = 0; k < 3; k++) steps.push([stairs.third + k * tread, stairs.third + (k + 1) * tread, stairs.line, back, levels[1] + (k + 1) * riser]);
steps.push([stairs.third + 3 * tread, stairs.east, stairs.line, back, levels[2]]);
export const outer = [];
for (let k = 0; k < porch.n; k++) outer.push([...flight.x, flight.y[0] + k * porch.tread, flight.y[0] + (k + 1) * porch.tread, -UP + (k + 1) * (UP / porch.n)]);
outer.push([...porch.x, porch.deck, door - 0.2, 0], ...verandas.map(({ x, y }) => [...x, ...y, 0]));
export const floors = [
  [ends[0], ends[1], south, north, 0], [west, east, front, north, 0], [...[splay[0][0], mirror(splay[0][0])], door, front, 0],
  [entry.leaf[0], entry.leaf[1], door - 0.25, door, 0], [stairs.rail, stairs.east, north - 0.3, back, 0],
  ...steps, ...outer,
];
// What stands in the way, as [x0, x1, y0, y1, from, to]. Its foot and its top say on which floor.
const wall = (x0, x1, y0, y1, a = -1, b = 9) => [x0, x1, y0, y1, a, b], T = 0.2;
const { balcony, newel } = stairs;
export const solids = [
  ...columns.map(([x, y]) => wall(x - 0.25, x + 0.25, y - 0.25, y + 0.25)),
  // The lobby and its corridor.
  wall(west - T, west, front - T, south), wall(east, east + T, front - T, south), wall(ends[0], west, south - T, south), wall(east, ends[1], south - T, south),
  wall(west, west + fireplace.out, fireplace.y - fireplace.half, fireplace.y + fireplace.half), wall(east - fireplace.out, east, fireplace.y - fireplace.half, fireplace.y + fireplace.half),
  wall(ends[0] - T, ends[0], south, north), wall(ends[1], ends[1] + T, south, north), wall(ends[0], stairs.west, north, north + T), wall(desk.piers[2] + desk.wide, ends[1], north, north + T),
  wall(west, splay[0][0], front - T, front), wall(mirror(splay[0][0]), east, front - T, front),
  wall(splay[1][0] - 0.3, entry.leaf[0], door - T, door), wall(entry.leaf[1], mirror(splay[1][0]) + 0.3, door - T, door),
  // The desk with the office behind it.
  wall(desk.piers[0], desk.piers[2] + desk.wide, desk.y - 0.08, back),
  // The stairs.
  wall(stairs.west - T, stairs.west, north, back), wall(stairs.west, rear.x[0], back, back + T), wall(rear.x[1], stairs.east, back, back + T),
  wall(newel[0] - 0.22, newel[0] + 0.22, newel[1] - 0.22, newel[1] + 0.22, -1, 2), wall(0.5, 0.62, newel[1], 4.4, -1, 1.4), wall(0.26, 0.34, 4.3, 6.55, -1, 3.2),
  wall(stairs.rail, breast.pier[1], stairs.line, back, -1, 1.7), wall(breast.x[0] - 0.1, breast.x[1] + 0.1, stairs.line - 0.35, stairs.line, -1, 1.1),
  wall(stairs.second, balcony[0][0], stairs.line - 0.08, stairs.line, 1.8, 3.4), wall(balcony[5][0], stairs.last, stairs.line - 0.08, stairs.line, 2.3, 4.2),
  // Boards across the last flight, for nothing is known of the floor above.
  wall(stairs.last - 0.1, stairs.east, stairs.line, stairs.line + 0.16, 3, 4.4),
  // The open leaves of the front door, and what stands about.
  wall(1.12, 1.32, door, -6), wall(3.78, 3.98, door, -6),
  wall(things.bench[0] - 1.5, things.bench[0] + 1.6, things.bench[1] - 0.45, things.bench[1] + 0.45), wall(things.stack[0] - 1.9, things.stack[0] + 2.05, south, things.stack[1] + 0.27),
  wall(things.chair[0] - 0.3, things.chair[0] + 0.2, things.chair[1] - 0.2, things.chair[1] + 0.2, -1, 1),
  // The porch and the verandas.
  ...[0, 1].map((k) => wall(porch.x[k] - (k ? porch.wall : 0), porch.x[k] + (k ? 0 : porch.wall), porch.y[0], porch.deck, -4, -0.2)),
  ...[-1, 1].map((k) => { const x = k < 0 ? porch.x[0] + 0.45 : porch.x[1] - 0.45; return wall(x - 0.45, x + 0.45, porch.y[0], porch.y[0] + 0.9, -5, 5); }),
  ...[porch.x[0], porch.x[1]].map((x) => wall(x - 0.1, x + 0.1, porch.y[0], porch.deck, -0.3, 1)),
  ...drums.map(([x, y, r]) => wall(x - r * 0.95, x + r * 0.95, y - r * 0.93, y + r, -1, 9)),
];
// The bow of the balcony and the slanting walls, as lines [x, y, x, y, from, to] with the free side on their left.
export const lines = [
  ...balcony.slice(1).map((q, i) => [...q, ...balcony[i], 1.8, 3.6]),
  [splay[1][0], splay[1][1], splay[0][0], splay[0][1], -1, 5].map((v, i, a) => a[[2, 3, 0, 1, 4, 5][i]]),
  [mirror(splay[1][0]), splay[1][1], mirror(splay[0][0]), splay[0][1], -1, 5],
];
export const reach = { x: [min(ends[0], verandas[0].x[0]), max(ends[1], verandas[1].x[1])], y: [flight.y[0] - 0.3, back + 0.2] };
