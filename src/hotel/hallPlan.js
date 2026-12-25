import { back, rear } from "./hotelPlan.js";
// The dining hall of the Hotel Denny behind the lobby, in the frame of hotelPlan.js.
//
// Measured, from the one photograph of the hall (seattle/fits/fit_denny_hall.py): the width, the
// south end with its two slanting walls, the trusses and how far apart they stand, the roof, the
// two dormers, the mantel, the windows and doors of the south half, the opening to the annex.
// From a photograph of the outside from the north: the windows of the north end, its chimney
// and the windows of the annex. From the map of 1893: the length and how deep the north end is.
// Guessed: all of the north end but its windows, the side windows nearest to it, the ceiling
// and the west wall of the annex, the floor boards.
const { hypot } = Math;

export const mid = 2.59, half = 7.45, face = 3.85; // the middle, half the width, and half of either end
export const south = 9.07, first = 11.75, apart = 6.12, north = 34.7; // the south wall, the first truss, from one to the next, the north wall
export const trusses = [0, 1, 2, 3].map((k) => first + k * apart), last = trusses[3];
export const eave = 5.45, gable = 6.55, ridge = 13.4, slope = (ridge - eave) / half; // where the roof meets the long walls, the top of the end walls, the ridge
export const thick = 0.35, sill = 1.5, head = 4.2; // of the walls, and of the windows of the south half
// The corners, with the room on the left of the way round. The first wall is the one to the lobby.
export const corners = [[mid - face, south], [mid + face, south], [mid + half, first], [mid + half, last], [mid + face, north], [mid - face, north], [mid - half, last], [mid - half, first]];
export const long = (i) => { const [a, b] = [corners[i], corners[(i + 1) % 8]]; return hypot(b[0] - a[0], b[1] - a[1]); };
// Openings of a wall as [x0, x1, z0, z1] along it, in the order of the corners.
const flip = (i, list) => list.map(([a, b, ...z]) => [long(i) - b, long(i) - a, ...z]);
const pair = [[0.95, 2], [2.9, 3.95]].map((x) => [...x, sill, head]), far = [apart * 3 - 2, apart * 3 - 0.95, sill, head];
const tall = [[0.62, 2.55], [3.32, 5.25]].map((x) => [...x, 1.05, 4.7]);
export const windows = {
  1: [[0.7, 1.33, sill, head], [1.7, 3.1, sill, head], [3.55, 4.28, sill, head]],
  2: [...pair, far], 3: flip(3, tall), 5: tall, 6: flip(6, [...pair, far]), 7: flip(7, [[3.7, 4.25, sill + 0.05, head]]),
};
export const doors = { 0: [[rear.x[0] - mid + face, rear.x[1] - mid + face, 0, rear.high]], 2: [[8.6, 10.1, 0, 2.45]], 7: flip(7, [[1.5, 3.1, 0, 2.85]]) };
export const opening = [18.7, 23.16, 3.3]; // to the annex, from south to north, and its height
// The round-headed windows of the north end: middle from that of the hall, half the width, sill, spring.
export const arches = [[-2.55, 0.95, 1.05, 5.3], [2.55, 0.95, 1.05, 5.3], [0, 0.78, 4.6, 5.55]];
// The dormers, one on each side in the middle bay: its middle, half its width, from the wall to
// the window, the height of its own eaves and of its ridge.
export const dormer = { y: trusses[1] + apart / 2, half: 2.02, back: 1, eave: 8.38, ridge: 10.25, sill: 6.62, head: 8, spring: 8.38, light: 0.58, outer: 1.87 };
// The trusses, from the middle outward.
export const truss = { beam: [6.6, 7], post: 3.9, foot: [7.15, 3.85], hole: [11.5, 0.4], slot: [4.45, 0.19, 7.02, 7.56], drop: [4.17, 5.75], rod: 4.87 };
// The mantels. Only that in the south is known.
export const mantel = { half: 1.89, breast: 1.77, out: 0.12, deep: 0.5, fire: 1.28, high: 1.72, frieze: 2.36, shelf: 2.75, floor: 3.12, rail: 3.7 };
// The annex on the west: inside walls and ceiling, and the middles of its windows.
export const annex = { x: [-14.4, mid - half - thick - 0.03], y: [16.3, 25.6], high: 3.75, south: [-13.7, -11.95, -10.2, -8.45].map((x) => [x, 0.55, 1.05, 3.3]), north: [-13.5, -11.7, -9.9, -8.1, -6.3].map((x) => [x, 0.55, 1.05, 3.4]) };

// Lanterns as [x, y, z of the flame, strength], and where one hangs from, if it does.
export const lanterns = [[4.05, 9.5, 2.89, 1.3], [9.55, trusses[1], 2.1, 1.25, [9.75, trusses[1]]], [-4.37, trusses[2], 2.1, 1.25, [-4.57, trusses[2]]], [1.6, 34.25, 1.92, 1.2], [-10.95, 16.55, 1.2, 0.9]];
const middle = (i, x) => { const [a, b] = [corners[i], corners[(i + 1) % 8]], t = x / long(i); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
const inward = (i) => { const [a, b] = [corners[i], corners[(i + 1) % 8]], l = long(i); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
// Openings to the evening: middle, the way the light comes in, and the area.
export const openings = [
  ...arches.map(([x, w, low, spring]) => ({ at: [mid + x, north, (low + spring + w) / 2], way: [0, -1], area: 2 * w * (spring - low + 0.7 * w) })),
  ...Object.entries(windows).map(([k, list]) => { const i = +k, a = list.reduce((sum, [p, q, r, s]) => sum + (q - p) * (s - r), 0), m = list.reduce((sum, [p, q, r, s]) => sum + ((p + q) / 2) * (q - p) * (s - r), 0) / a; return { at: [...middle(i, m), (list[0][2] + list[0][3]) / 2], way: inward(i), area: a * 0.8 }; }),
  ...[-1, 1].map((s) => ({ at: [mid + s * (half - dormer.back), dormer.y, 7.5], way: [-s, 0], area: 6 })),
];
// Those of the annex, which light the hall only through the wide opening.
export const side = [[annex.y[0], 1, annex.south], [annex.y[1], -1, annex.north]].map(([y, w, list]) => ({ at: [list.reduce((sum, [x]) => sum + x / list.length, 0), y, 2.2], way: [0, w], area: 7 }));

// --- Where one can stand, as in hotelPlan.js. ---
const wall = (x0, x1, y0, y1, a = -1, b = 9) => [x0, x1, y0, y1, a, b], T = 0.2, W = mid - half, E = mid + half;
export const floors = [[W, E, south, north, 0], [rear.x[0], rear.x[1], back - 0.1, south, 0], [annex.x[0], W + 0.1, ...annex.y, 0]];
const block = (y0, y1) => wall(mid - mantel.half - 0.05, mid + mantel.half + 0.05, y0, y1, -1, 3.9);
export const solids = [
  wall(W - T, rear.x[0], back, south), wall(rear.x[1], E + T, back, south),
  wall(E, E + thick, first, last), wall(W - thick, W, first, opening[0]), wall(W - thick, W, opening[1], last), wall(mid - face, mid + face, north, north + T),
  ...trusses.flatMap((y) => [wall(W, mid - truss.foot[0], y - 0.15, y + 0.15), wall(mid + truss.foot[0], E, y - 0.15, y + 0.15)]),
  block(south, south + mantel.out + mantel.deep + 0.1), block(north - mantel.out - mantel.deep - 0.1, north),
  // The leaf of the door that stands before the mantel.
  wall(rear.x[0] - 0.06, rear.x[0] + 0.02, south, south + 0.86),
  wall(annex.x[0] - T, annex.x[0], ...annex.y), wall(annex.x[0], W, annex.y[0] - T, annex.y[0]), wall(annex.x[0], W, annex.y[1], annex.y[1] + T),
];
const run = (i) => [...corners[i], ...corners[(i + 1) % 8], -1, 9];
export const leaf = 2.06; // how far the other leaf stands open, a half turn is PI
export const lines = [run(1), run(3), run(5), run(7), [rear.x[1], south, rear.x[1] - 0.84 * Math.cos(leaf), south + 0.84 * Math.sin(leaf), -1, 3]];
export const reach = { x: [annex.x[0] - 0.3, E + 0.3], y: [back, north + 0.2] };
// Whether a place lies in the hall or its annex.
export const inHall = (x, y) => {
  if (x > annex.x[0] && x < W && y > annex.y[0] && y < annex.y[1]) return true;
  return y > south - 0.4 && corners.every((a, i) => { const b = corners[(i + 1) % 8]; return i === 0 || (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0; });
};
