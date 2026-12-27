import { shopSolids } from "./powerFurniture.js";
// Where everything stands in the power house of the electric cars at Fifth and Pine.
// Metres in the frame of the house: s east from its front on Fifth Street, l north of its
// middle, z above the floor of the engine room. The same axes as workshop.js.
//
// The Sanborn sheet of 1893 gives the walls and their thickness, the fire wall, the
// partitions, two engines of 225 horsepower, six dynamos of Thomson-Houston ("T.H."), two
// rows of wooden posts, five boilers with their settings and flues, two iron chimneys, the
// heater, the steam fire pump, the oil room and the offices. Which way the machines
// face, their sizes, the shaft between them and all the small things are ours. See
// docs/power-house.md.
export const inch = 0.0254, foot = 0.3048;

// The corner of the frame in the scene, the turn of its s axis, and the level of its floor.
export const SITE = { origin: [95.851, 457.128], angle: 0.00698, record: "LW0054" };
export const FLOOR = -26.55; // a little below Sixth Street, where the ground is lowest
export const UP = 3.6; // the car floor over it, level with the walk on Fifth
export const START = 1889.24, FULL = 1892.6; // the first cars ran on 31 March 1889. FULL is the date of ?station=
export const house = {
  long: 77.9, half: 9.2, wall: 0.41, thin: 0.31, // 16 inches below, 12 above
  eave: 8.75, rise: 3.0, // 28 feet, says the map, at the east end
  joists: 3.25, beams: 2.92, // the undersides of the floor over the engine room
};
export const inner = { s: [0.41, 77.49], l: [-8.79, 8.79] };
// Walls across the house. The first ends at the car floor, the second is the partition with
// windows over it, the fire wall goes up through the roof.
export const cross = { smithy: 37.9, windows: 37.9, fire: [62.45, 62.85] };
// Rows of wooden posts under the car floor and the repair shop.
export const posts = { l: [-3.07, 3.07], s: [4, 9, 14, 19, 24, 29, 34, 42.75, 47.9, 52.95, 58], wide: 0.3 };

// Openings in the walls, as [from, to] along the wall and [sill, head]. The doors for the
// cars are real holes in the shell of the house too (later/landmarks/consolidated-power.js).
export const doors = {
  cars: [{ l: 5.2, wide: 4.0, high: 4.4 }, { l: -0.4, wide: 4.0, high: 4.4 }], // in the west front, from UP
  office: { l: -7.1, wide: 1.1, high: 2.5 }, // in the west front, from UP
  drive: { s: [45.4, 48.6], high: 3.2 }, // from the repair shop north to the planked drive, from UP
  stoke: { l: [-4.6, -2.2], high: 2.7 }, // from Sixth Street into the boiler house, from 0
  fire: { l: [-8.6, -7.4], high: 2.25 }, // through the fire wall, an iron door
  smithy: { l: [-0.75, 0.75], high: 2.3 }, // from the dynamos to the smithy
  shop: { l: [3.4, 7.0], high: 3.7 }, // for cars, through the partition with windows, from UP
  walk: { l: [-0.6, 0.6], high: 2.2 }, // for people, beside it, from UP
  oil: { s: [47.2, 48.2], high: 1.8 }, // in the south wall, to the oil room under the walk of Pine Street
};
// Rows of windows: [middle, sill, head] along a wall, 1.05 wide. The lower ones on Pine
// begin where the street has fallen far enough. Those on the north look under the drive.
const every = (from, to, step) => Array.from({ length: Math.floor((to - from) / step + 1e-6) + 1 }, (_, i) => from + i * step);
export const WINDOW = 1.05;
export const windows = {
  south: { up: every(2.6, 60.5, 4.1).map((s) => [s, UP + 1.0, UP + 3.7]), low: every(31.3, 60.5, 4.1).map((s) => [s, s < 40 ? 2.35 : s < 50 ? 1.95 : 1.6, 3.05]), boilers: every(65.4, 75.8, 3.4).map((s) => [s, 4.0, 7.2]) },
  north: { up: every(2.6, 60.5, 4.1).filter((s) => s < 44.4 || s > 49.6).map((s) => [s, UP + 1.0, UP + 3.7]), low: every(39.5, 60.5, 4.1).map((s) => [s, 1.95, 3.05]), boilers: every(65.4, 75.8, 3.4).map((s) => [s, 4.0, 7.2]) },
  west: [[-7.1 + 1.45, UP + 1.0, UP + 3.4]],
  east: [[-6.6, 4.0, 7.2], [-3.4, 4.0, 7.2], [0, 4.0, 7.2], [3.4, 4.0, 7.2]],
};
// Rooms on the car floor.
export const offices = { s: [0.41, 16.4], l: [-8.79, -5.4], high: 3.0, rooms: [6.6, 11.6] }; // walls across at rooms
export const stores = { corner: { s: [53.7, 62.45], l: [-8.79, -4.3] }, landing: { s: [57.7, 62.45], l: [-0.6, 8.79] } }; // the two rooms at the fire wall
// Two tracks from the doors. The north one goes on through the partition into the shop.
export const tracks = { gauge: 1.067, l: [5.2, -0.4], s: [[0, 52.0], [0, 36.2]], pit: { track: 0, s: [22.5, 30.5], deep: 1.15, half: 0.42 } }; // three and a half feet between the rails, like the tracks in the street

// Stairs from the landing room down to the engine room, along the fire wall, falling south.
export const stair = { s: [61.45, 62.45], l: [3.9, 7.9], steps: 18 };
export const hole = { s: [61.35, 62.45], l: [3.9, 7.9] }; // in the car floor
// A stile over the shaft between the two halves of the plant.
export const stile = { l: [-0.6, 0.6], s: [42.9, 46.1], top: 0.98, flat: [43.95, 45.05] };

// --- Machines. North and south are mirror images: way is +1 or -1, and l = way * the number.
export const ways = { north: 1, south: -1 };
// A Corliss engine: four valves, a wrist plate, dash pots. The cylinder is toward the
// boilers, the crank west of it, the wheel on the side toward the middle, as the valve gear.
export const engine = {
  crank: 52.4, axis: 7.2, z: 0.86, bore: 18 * inch, stroke: 36 * inch, rod: 2.6,
  cylinder: [55.98, 57.22], bearings: [6.6, 4.7], eccentric: 6.2,
  wheel: { l: 5.55, r: 1.52, wide: 0.66 }, pit: { s: [50.7, 54.1], l: [5.1, 6.0], z: -0.78 },
  governor: [54.3, 6.42], throttle: [56.6, 7.2, 1.62], hand: [56.6, 6.55, 1.62], // the wheel of the stop valve looks toward the middle
  rpm: 100, sense: 1, // the top of the wheel moves west, toward the shaft, as theta grows
};
// The line shaft, in two halves with a clutch in the middle, so that one engine can drive all six.
export const shaft = {
  s: 44.5, z: 0.78, l: [0.85, 8.5], r: 0.055, // each half. A thin quill runs through under the stile
  from: { l: 5.55, r: 0.62, wide: 0.7 }, // the belt from the engine
  to: { r: 0.72, wide: 0.34 }, // a pulley with a friction clutch for each dynamo
  bearings: [1.02, 2.45, 4.75, 6.75, 8.45], pit: { s: [43.6, 45.4], z: -0.12 },
};
// Six dynamos of 62 kilowatts, numbered from the north. pulley is the l of its belt, body the
// middle of the machine. The commutator is on the side away from the pulley.
export const dynamos = [8.2, 4.2, 1.72, -1.72, -4.2, -8.2].map((l, i) => {
  const way = l > 0 ? 1 : -1, first = i % 5 === 0; // the outer ones have their pulleys at the wall
  return { n: i + 1, side: way > 0 ? "north" : "south", way, pulley: l, body: l + (first ? -way : way) * 0.98, commutator: l + (first ? -way : way) * 1.62, s: 40.35 };
});
export const dynamo = { z: 0.72, r: 0.19, wide: 0.36, kW: 62, volts: 500, amps: 124 }; // z of the shaft, r of the pulley
export const ratios = { line: engine.wheel.r / shaft.from.r, dynamo: shaft.to.r / dynamo.r }; // turns for one of the engine, and for one of the shaft
// Levers of the clutches, three on each side of the stile, and one that joins the two halves.
export const clutches = { s: 46.35, l: [1.75, 1.45, 1.15, -1.15, -1.45, -1.75], join: [46.35, 0.82] };

// The switchboard faces west, toward the dynamos: six panels for them, two for the wires.
export const board = { s: 55.0, l: [-2.24, 2.24], z: [0.3, 2.5], panel: 0.56, back: 55.95 };
export const panels = Array.from({ length: 8 }, (_, i) => board.l[1] - board.panel * (i + 0.5)); // from the north: dynamos 1 to 6, then the feeders

// --- Boilers. Their fronts look east, to the coal. The first stands alone, four are in one setting.
export const boilers = [7.4, 3.25, 0.3, -2.65, -5.6].map((l, i) => ({ n: i + 1, l }));
export const boiler = {
  r: 0.84, long: [65.6, 71.7], z: 1.95, // the drum: 66 inches by 20 feet. Tubes go back through it
  front: 72.7, rear: 64.6, top: 3.05,
  settings: [{ s: [64.4, 72.7], l: [5.85, 8.79] }, { s: [64.4, 72.7], l: [-7.35, 5.0] }],
  door: { z: 0.95, w: 0.95, h: 0.4 }, ash: { z: 0.35, w: 0.95, h: 0.38 },
  glass: { l: 0.98, z: 1.95 }, // beside the front of each, toward the south: l - 0.98
  dome: { s: 67.6, z: 3.2 }, header: { s: 68.6, z: 3.95 }, // the steam main over the domes
  flue: { s: [72.75, 73.5], z: [3.0, 3.75] }, // the breeching over the fronts
  psi: 100, // the safety valves lift a little over it
};
export const chimneys = [{ at: [76.0, 7.4], r: 0.72, top: 27 }, { at: [70.9, 5.43], r: 0.4, top: 25 }]; // the map has sixty feet over the roof, photograph CT of 1892 two or three metres less
export const coal = { s: [74.2, 77.3], l: [-8.7, -6.7], high: 1.6 };
// The steam main comes through the fire wall and splits to both engines.
export const main = { z: 2.72, s: 60.6, r: 0.13, through: [62.65, 0] };
export const exhaust = { r: 0.13, s: 59.2, z: 0.22 }; // to the heater, and from there up through the roof
export const heater = { at: [61.2, 1.9], r: 0.5, high: 2.5 };
export const pumps = { feed: [{ at: [59.7, -2.0] }, { at: [59.7, -3.7] }], fire: { at: [61.5, -5.6] } }; // the first two are duplex pumps that lie along s
export const well = { at: [58.2, -8.2] };

// What a hand can take charge of. at is where one stands, look the yaw from s toward l and
// the pitch. spots are for the places that see to several things of a kind: one for each.
const E = 0, N = Math.PI / 2, W = Math.PI, S = -Math.PI / 2;
export const stations = [
  { id: "boilers", name: "Boilers", crew: "fireman", at: [74.75, 0.3, 0], look: [W, -0.02], spots: boilers.map(({ l }) => [74.75, l, 0]) },
  { id: "pumps", name: "Pumps and heater", crew: "water tender", at: [58.0, -2.4, 0], look: [-0.1, -0.35] },
  { id: "north", name: "North engine", crew: "engineer", at: [56.2, 5.15, 0], look: [N, -0.12] },
  { id: "south", name: "South engine", crew: "second engineer", at: [56.2, -5.15, 0], look: [S, -0.12] },
  { id: "shaft", name: "Line shaft", crew: "oiler", at: [47.35, 0, 0], look: [W, -0.3] },
  { id: "dynamos", name: "Dynamos", crew: "dynamo tender", at: [38.85, 2.7, 0], look: [E, -0.4], spots: dynamos.map(({ body }) => [38.85, body, 0]) },
  { id: "board", name: "Switchboard", crew: "electrician", at: [53.2, 0, 0], look: [E, -0.02] },
  { id: "barn", name: "Car starter", crew: "starter", at: [3.6, 2.4, UP], look: [W, -0.1] },
];

// Incandescent lamps, five in a row across the 500 volts of the cars, so all of them sink
// and swell with the wire. The fourth number is the strength.
export const lamps = [
  // the engine room
  [40.4, 5.7, 2.75], [40.4, 0, 2.8], [40.4, -5.7, 2.75], [46.6, 3.9, 2.8], [46.6, -3.9, 2.8], [53.3, 0, 2.85, 1.1], [56.4, 4.9, 2.7], [56.4, -4.9, 2.7], [60.1, -0.6, 2.8], [60.2, 5.2, 2.7],
  // the boiler house
  [75.0, 4.6, 4.3, 1.7], [75.0, -1.2, 4.3, 1.7], [75.0, -6.6, 4.3, 1.6], [63.6, -4.4, 3.3, 0.8], [63.6, 3.6, 3.3, 0.8],
  // the smithy
  [33.0, 0, 2.7, 1.5], [22.0, 0, 2.7, 1.5], [11.0, 0, 2.7, 1.4],
  // the car house, the offices and the shop
  [6.0, 2.4, 7.6, 2], [15.0, 2.4, 7.6, 2], [24.0, 2.4, 7.6, 2], [33.0, 0, 7.6, 2], [3.5, -7.1, 6.2, 0.7], [9.1, -7.1, 6.2, 0.7], [43.5, 1.5, 7.4, 2], [51.5, 1.5, 7.4, 2], [58.0, -6.5, 6.4, 0.7], [59.6, 4.6, 6.4, 0.7],
];

// Oil lanterns that burn whether the wire is alive or not. By them a dead plant is started.
export const lanterns = [[55.4, 2.62, 2.2], [56.0, -4.4, 2.35], [46.9, -2.95, 2.2], [40.0, 3.2, 2.4], [74.0, 1.75, 2.75], [74.0, -4.1, 2.75], [60.9, -0.9, 2.3], [2.2, 2.4, 6.0], [36.0, 1.2, 2.3], [6.0, 0.5, 2.4], [14.2, -7.4, 5.9], [67.0, -8.35, 2.5]];

// The rooms, by number: 0 outside, 1 engine room, 2 boiler house, 3 smithy, 4 car house, 5
// offices, 6 the corner store, 7 the landing of the stairs, 8 repair shop. Light keeps to its
// room. powerPaint.js has the same in the language of the shaders.
export const FLOORS = 3.42; // between the ceiling below and the floor above
export function roomOf(s, l, z) {
  if (s < 0.2 || s > 77.7 || Math.abs(l) > 9 || z > house.eave + house.rise * (1 - Math.abs(l) / house.half) + 0.2) return 0;
  if (s > 62.65) return 2;
  if (z < FLOORS) return s < cross.smithy ? 3 : 1;
  if (s < offices.s[1] && l < offices.l[1]) return 5;
  if (s > stores.corner.s[0] && l < stores.corner.l[1]) return 6;
  if (s > stores.landing.s[0] && l > stores.landing.l[0]) return 7;
  return s < cross.windows ? 4 : 8;
}

// --- Floors for the feet, each [s0, s1, l0, l1, z]. The first that holds a place counts.
const steps = [];
for (let i = 0; i < stair.steps; i++) { // from the top, north, to the bottom
  const run = (stair.l[1] - stair.l[0]) / stair.steps;
  steps.push([stair.s[0], stair.s[1], stair.l[1] - (i + 1) * run, stair.l[1] - i * run, UP * (1 - (i + 1) / stair.steps)]);
}
const over = [];
for (const [a, b] of [[stile.s[0], stile.flat[0]], [stile.s[1], stile.flat[1]]]) for (let i = 0; i < 4; i++) {
  const p = a + ((b - a) * i) / 4, q = a + ((b - a) * (i + 1)) / 4;
  over.push([Math.min(p, q), Math.max(p, q), ...stile.l, (stile.top * (i + 1)) / 5]);
}
export const floors = {
  low: [
    [...stile.flat, ...stile.l, stile.top], ...over, ...steps,
    [inner.s[0], cross.smithy, ...inner.l, 0], [cross.smithy, inner.s[1], ...inner.l, 0],
    [inner.s[1], 78.6, ...doors.stoke.l, 0.2], // the sill to Sixth Street
  ],
  up: [[inner.s[0] - 1.0, cross.fire[0], ...inner.l, UP]],
};
// The stone step before the office door, where the walk has fallen below the floor.
export const step = { s: [-0.85, 0], l: [doors.office.l - 0.85, doors.office.l + 0.85], z: UP - 0.34 };
// What one cannot walk through, each [s0, s1, l0, l1], on either floor. Whoever draws a thing keeps this true.
const post = (s) => posts.l.map((l) => [s - 0.17, s + 0.17, l - 0.17, l + 0.17]);
const both = ([a, b, c, d]) => [[a, b, c, d], [a, b, -d, -c]];
export const solids = {
  low: [
    ...posts.s.flatMap(post),
    [cross.smithy - 0.12, cross.smithy + 0.12, inner.l[0], doors.smithy.l[0]], [cross.smithy - 0.12, cross.smithy + 0.12, doors.smithy.l[1], inner.l[1]],
    [...cross.fire, doors.fire.l[1], inner.l[1]], [...cross.fire, inner.l[0], doors.fire.l[0]],
    ...both([50.6, 54.5, 5.05, 6.1]), ...both([51.7, 55.2, 6.1, 6.35]), ...both([51.7, 58.0, 6.35, 7.85]), ...both([51.9, 52.9, 4.4, 5.1]), // wheels, engines, outer bearings
    ...both([44.5, 51.6, 5.03, 6.07]), // the belts of the engines
    ...both([43.7, 45.3, 0.72, 8.79]), // the line shaft
    ...dynamos.flatMap(({ pulley, body }) => [[39.7, 41.2, body - 0.86, body + 0.86], [40.1, 44.5, pulley - 0.22, pulley + 0.22]]),
    ...both([45.4, 46.5, 0.6, 1.95]), // the levers of the clutches
    [board.s - 0.1, board.back, board.l[0] - 0.07, board.l[1] + 0.07], [heater.at[0] - 0.6, heater.at[0] + 0.6, heater.at[1] - 0.6, heater.at[1] + 0.6],
    [58.9, 60.6, -2.4, -1.6], [58.9, 60.6, -4.1, -3.3], [60.45, 62.45, -6.1, -5.1],
    [59.85, 60.5, -0.85, 2.1], [60.6, 61.0, -3.25, -2.5], [57.75, 58.95, -8.65, -7.7], [57.65, 58.35, -3.1, -2.75], // the pipes at the heater and the pumps, the well, the hydrant
    [38.02, 38.5, -4.52, -3.32], [38.02, 38.54, 3.45, 4.6], [55.1, 55.7, 2.24, 2.98], [57.21, 57.69, 2.48, 2.96], // the bench of the dynamo tender, a spare armature, the desk of the log and its chair
    [stair.s[0] - 0.08, stair.s[0], 4.6, 8.79], [stair.s[0], stair.s[1], 7.9, 8.79], // the string of the stairs, and the closet under them
    ...boiler.settings.map(({ s, l }) => [...s, ...l]), [75.2, 76.8, 6.6, 8.2], [...coal.s, ...coal.l],
    [76.97, 77.5, 0.8, 2.8], [76.75, 77.5, 4.95, 6.3], [76.55, 76.9, 2.75, 3.12], [75.5, 77.3, -6.5, -5.75], [63.9, 64.4, -1.35, -1.0], // bench, ash cans, bucket and barrow of the firemen, a steam trap
    ...shopSolids.low,
  ],
  up: [
    [offices.s[0], offices.s[1], offices.l[1] - 0.06, offices.l[1] + 0.06], [offices.s[1] - 0.06, offices.s[1] + 0.06, ...offices.l], // doors: see doorways
    [cross.windows - 0.08, cross.windows + 0.08, inner.l[0], doors.walk.l[0]], [cross.windows - 0.08, cross.windows + 0.08, doors.walk.l[1], doors.shop.l[0]], [cross.windows - 0.08, cross.windows + 0.08, doors.shop.l[1], inner.l[1]],
    [stores.corner.s[0], 57.2, -4.36, -4.24], [58.4, stores.corner.s[1], -4.36, -4.24], [stores.corner.s[0] - 0.06, stores.corner.s[0] + 0.06, ...stores.corner.l],
    [stores.landing.s[0] - 0.06, stores.landing.s[0] + 0.06, 0.9, 8.79], [...stores.landing.s, -0.66, -0.54], // its door is at l -0.6 to 0.9
    ...offices.rooms.map((s) => [s - 0.06, s + 0.06, ...offices.l]), [inner.s[0], 1.05, -5.4, -4.92], // the walls between the offices, and the jog round the west window
    [0.41, 1.5, -6.7, -6.53], [37.9, 39.15, 0.55, 0.78], [3.6, 3.76, -6.45, -5.46], [8.56, 8.72, -6.45, -5.46], [13.28, 13.45, -6.45, -5.46], // doors that stand open
    [tracks.pit.s[0], tracks.pit.s[1], tracks.l[0] - tracks.pit.half, tracks.l[0] + tracks.pit.half], // the pit
    [hole.s[0] - 0.08, hole.s[0], hole.l[0] - 0.1, hole.l[1]], [...hole.s, hole.l[0] - 0.1, hole.l[0]], // the rail round the stairs
    ...shopSolids.up,
  ],
};
// The leaves of the car doors, when they are swung in: one list for each track.
export const leaves = doors.cars.map(({ l, wide }) => [-1, 1].map((k) => [inner.s[0], 2.4, l + k * wide / 2 - 0.05, l + k * wide / 2 + 0.05]));
// Openings in the solids of the car floor.
export const doorways = { up: [[3.6, 4.6, -5.6, -5.2], [8.6, 9.6, -5.6, -5.2], [13.4, 14.4, -5.6, -5.2]], low: [] };
// The lower side of each engine belt runs below the floor from the pit of the wheel almost to
// the shaft. A trench for it, as wide as the pit, mirrored like the engines.
export const beltPit = { s: [45.9, 50.7], l: [5.1, 6.0], z: -0.78 };
