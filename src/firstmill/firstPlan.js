// Where everything stands in Yesler's first mill, of 1853. Metres in the frame of the mill: s from the
// end toward First Avenue to the end over the bay, l to the left of whoever walks that way, which is toward
// Mill Street, and z above the floor.
//
// Known are a shed of about 19 by 8 metres, an engine of 12 horsepower by Hart and Brown of Massillon in Ohio,
// a boiler from Pittsburgh, and one circular saw of 48 inches. The logs came in from the bay, and the
// carriage ran east. No drawing of any of it was found. So every size but that of the saw and the shed
// is our estimate, see docs/first-mill.md.
export const inch = 0.0254, foot = 0.3048;
const TURN = 57.5; // that of the record
export const SITE = { origin: [-341, -541.5], angle: ((TURN - 270) * Math.PI) / 180, record: "FT0023" };
export const FLOOR = -50.4; // the beach under the north side reaches almost up to it
export const START = 1853.25, END = 1868.5; // as in the record
export const FULL = 1854.54; // the date of ?station=: in the summer of 1854 two shifts sawed day and night
export const house = { half: 4, long: 9.7, eave: 3.5, rise: 2.3, wall: 0.06 };
export const inner = { s: [-9.63, 9.63], l: [-3.93, 3.93] };
export const roofAt = (l, down = 0.07) => house.eave + house.rise * (1 - Math.abs(l) / house.half) - down;
export const door = { half: 1.3, high: 2.7 }; // toward the town. It has no leaf
export const gangway = { s: [-16.2, -9.6], half: 1.1 }; // planks from the slope to the door
// The south side is open over a breast of boards, and so is the end over the bay, where the logs come in.
export const open = { sill: 1.05, head: 3.1, bays: [[-9.2, -6.3], [-5.9, -3.2], [-2.8, -0.1], [0.3, 3.0], [3.4, 6.1], [6.5, 9.2]], bay: [-0.7, 3.8], high: 3.2 };

// --- The boiler, in its bricks along the north side, with the fire toward the town. ---
// A shell of 30 inches by 14 feet with two flues: the smoke goes back under it and comes forward through them.
export const boiler = { s: [-6.2, -1.75], l: [-3.9, -2.6], at: -3.25, r: 0.38, z: 1.42, top: 1.5, door: { z: 0.66, wide: 0.5, high: 0.36 }, drum: [-3.3, 2.2] };
export const stack = { at: [-6.12, -3.25], r: 0.2, high: 9.6 };
export const slabs = { s: [-9.35, -8.15], l: [-3.85, -2.55], high: 1.15 }; // what the saw leaves, cut to the length of the grate
export const barrel = { at: [-1.15, -3.35], r: 0.33, high: 0.95 }; // where the trough from the springs ends

// --- The engine: one cylinder that lies, a slide valve, a governor with two balls, and a heavy fly wheel. ---
export const engine = {
  bore: 8 * inch, stroke: 16 * inch, rpm: 100, hp: 12, rod: 0.95,
  l: -1.15, z: 0.84, crank: -3, cylinder: [-1.36, -0.84], // the middle of its shaft along s, and the bore
  wheel: { l: -0.28, r: 0.95, wide: 0.24 }, // it turns the saw with a belt
  chest: -0.9, throttle: [-1.1, -0.9, 1.78],
};
// --- The saw, and the carriage that brings the log to it. ---
export const saw = { s: 1, l: 0.6, z: 0.7, r: 24 * inch, kerf: 5 / 16 * inch, pulley: 0.17, teeth: 36 };
export const RATIO = engine.wheel.r / saw.pulley;
export const LOG = 12 * foot;
export const carriage = { home: 4.5, end: -1.65, half: 1.95, bed: 0.76, track: [0.95, 1.7], rail: 0.3, run: [-3.75, 6.6], blocks: [-1.25, 1.25] };
export const deck = { s: [2.65, 6.35], l: [2.5, 3.85], z: 0.9 };
export const slip = { s: [6.4, 15.2], l: 3.1, low: -4.1 }; // up which the logs come from the water
export const table = { s: [-4, 0.25], l: [0.06, 0.57], z: 0.68 }; // the rolls behind the saw
export const pile = { s: [-7.9, -4.2], l: [2.75, 3.75], high: 1.2 };

// Lanterns for the second shift: [s, l, z].
export const lanterns = [[-7.2, -1.9, 2.25], [-1.6, -2.2, 2.3], [2.2, -0.9, 2.3], [3.4, 2.1, 2.5]];

// The places that a link names, as ?station=firstsaw. look is [yaw from s, pitch].
const N = -Math.PI / 2, S = Math.PI / 2;
export const stations = [
  { id: "firstboiler", name: "Boiler of the first mill", at: [-7.45, -2.55, 0], look: [-0.42, 0.02] },
  { id: "firstengine", name: "Engine of the first mill", at: [-1.9, -2, 0], look: [S + 0.25, -0.5] },
  { id: "firstsaw", name: "Saw of the first mill", at: [2.55, -0.25, 0], look: [S + 1.05, -0.32] },
  { id: "firstlogs", name: "Logs of the first mill", at: [1.7, 2.33, 0], look: [-0.1, -0.35] },
  { id: "firstmill", name: "Inside the first mill", at: [-8.7, 0.2, 0], look: [-0.06, -0.1] },
];
export const COLD = "firstcold"; // the link that begins with a cold boiler
export { N, S };
// What a fire begins with, and what hangs or lies about for a hand.
export const wood = { s: [-7.95, -6.95], l: [-3.88, -3.48] }, matches = [-7.45, -3.8, 1.3];
export const bench = { s: [0.1, 1.5], l: [-3.9, -3.3], z: 0.82 }, can = [0.45, -3.55, 0.82], book = [-9.56, -2.1, 1.35], tally = { s: -9.57, l: [1.5, 2.94], z: [1.2, 1.78] };
// What one cannot walk through, as [s0, s1, l0, l1].
export const solids = [
  [-6.4, boiler.s[1], ...boiler.l], [...slabs.s, ...slabs.l], [barrel.at[0] - 0.35, barrel.at[0] + 0.35, -3.93, barrel.at[1] + 0.35],
  [-3.5, -0.55, -1.5, -0.1], [-4.02, -2.02, -0.5, -0.1], [-3, 1, -0.45, -0.1], // the engine, its wheel and the belt
  [0.4, 1.75, -0.5, 0.7], [...table.s, ...table.l], [...carriage.run, 0.55, 1.95],
  [...deck.s, ...deck.l], [6.3, 9.7, 2.5, 3.7], [...pile.s, ...pile.l], [...bench.s, ...bench.l],
];
export const stands = (year) => year >= START && year < END;
