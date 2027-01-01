// Where everything stands in the first electric station of Seattle, the shed on Jackson Street of
// March 1886. Metres in the frame of the shed: s from the door on Jackson Street to the back, l to the
// left of whoever walks in, which is down Jackson Street to the east, z above the floor.
//
// Known are a shed, foundations for one boiler and one engine, and two dynamos from Edison's works for
// 600 lamps of sixteen candles. Everything here is our estimate, after what Edison's people put into
// such places from 1883 to 1886. The engine is the one of 9 1/2 by 12 inches by Armington and Sims in
// Edison's catalogue of 1883: 275 turns, 48 horsepower at 80 pounds of steam, and wheels with a face of 10 1/2
// inches. See docs/electric-light.md.
export const inch = 0.0254, foot = 0.3048;
// The shed faces the street, which runs 32.5 degrees south of the grid of the map. TURN is that of the record.
const TURN = 147.5;
export const SITE = { origin: [-490.45, -856.4], angle: ((TURN - 270) * Math.PI) / 180, record: "LV0001" };
export const FLOOR = -50.35;
export const START = 1886.1, LIT = 1886.22, END = 1887.9; // the shed stands, the first evening, and its end. As in the record
export const FULL = 1886.8151; // the date of ?station=, with everybody on the wires, on a night without a moon
export const house = { half: 3.5, long: 7, eave: 3.9, rise: 2, wall: 0.07 };
export const inner = { s: [-6.93, 6.93], l: [-3.43, 3.43] };
export const roofAt = (l, down = 0.07) => house.eave + house.rise * (1 - Math.abs(l) / house.half) - down;
export const door = { half: 1.55, high: 3 };
export const apron = { s: [-7.75, -6.9], half: 1.5, z: -0.17 }; // planks before the door, half a step down
// The windows on both sides, as the landmark has them: their middles along s, the width, the sill and the head.
export const windows = { s: [-14 / 3, 0, 14 / 3], wide: 0.72, sill: 1.35, head: 2.15 };

// --- The boiler, in its bricks along the west wall, with the fire toward the door. ---
export const boiler = { s: [2.1, 6.45], l: [-3.3, -1.5], at: -2.4, r: 0.61, z: 1.5, top: 1.72, door: { z: 0.72, wide: 0.62, high: 0.4 }, drum: [4.0, 2.55] };
export const stack = [6.3, -1.95];
export const coal = { s: [-0.75, 0.75], l: [-3.4, -2.55], high: 0.62 };
export const barrel = { at: [2.5, -1.12], r: 0.3, high: 0.85 }; // of water for the injector

// --- The engine: its crank between two wheels, and each wheel drives a dynamo by a belt. ---
export const engine = {
  bore: 9.5 * inch, stroke: 12 * inch, rpm: 285, hp: 60, rod: 0.92,
  l: 1.2, z: 0.86, crank: 1.35, cylinder: [3.06, 3.62], // the middle of its shaft along s, and the bore
  wheels: [0.62, 1.78], r: 0.61, wide: 0.27, // their middles along l
  valve: 0.34, // the chest with the piston valve lies this far to the right of the cylinder
  throttle: [2.98, 0.6, 1.78],
};
// --- The dynamos: Edison's upright pattern, two tall magnets with the armature between their feet. ---
// way: to which side of its pulley the machine lies.
export const dynamo = { amps: 255, volts: 110, lamps: 300, r: 0.16, z: 0.5, bed: 0.2, rpm: 1060, high: 1.66, half: 0.43 };
export const dynamos = [{ n: 1, s: -2.55, l: engine.wheels[0], way: -1 }, { n: 2, s: -2.55, l: engine.wheels[1], way: 1 }];
export const along = { body: 0.66, brush: 1.2, bearing: [0.2, 1.36] }; // from the middle of the pulley along the shaft
// --- The switchboard on the west wall, between two windows. x runs from left to right as one reads it. ---
export const board = { s: -2.33, half: 0.98, z: [0.92, 2.42], face: -3.33 };
export const over = (x) => board.s - x; // who looks west has the north, the door, to the right
// Lamps: [s, l, z] of the eleven bulbs, and two oil lanterns for the nights without current.
export const bulbs = [[-6, 0, 2.55], [-4.4, -1.15, 2.5], [-4.4, 1.15, 2.5], [-3.3, -2.55, 2.62], [-1.35, -2.55, 2.62], [-0.9, 1.2, 2.55], [0.9, -1.9, 2.5], [1.4, 0.1, 2.5], [2.6, 2.3, 2.5], [3.9, 0.2, 2.5], [5.9, 1.2, 2.6]];
export const lanterns = [[1.7, -1.3, 1.95], [-5.9, -3.2, 1.9]];

// --- The platform on the ridge, where the wires leave the shed. From here one sees the town. ---
export const lookout = { s: [-6.75, -5.25], half: 0.78, z: 6.18 };
// On its left rail are the pulls for the wires, from left to right, and the speaking tube. As in the landmark.
export const rail = { l: -0.73, z: lookout.z + 0.98, pulls: [-5.6, -5.88, -6.16], tube: -6.5 };

// The places that a link names, as ?station=lightboard. look is [yaw from s, pitch]. Where one stands for each
// thing is in lightControls.js.
const W = -Math.PI / 2, E = Math.PI / 2;
// From the roof one looks over the left rail, to the Commercial House at the corner and up the street beside it.
export const OUT = Math.PI + 1.2;
export const stations = [
  { id: "lightboiler", name: "Boiler", at: [0.3, -1.5, 0], look: [-0.36, -0.22] },
  { id: "lightengine", name: "Engine", at: [2.1, -0.35, 0], look: [E - 0.25, -0.3] },
  { id: "lightdynamos", name: "Dynamos", at: [-3.75, 0.2, 0], look: [0.12, -0.42] },
  { id: "lightboard", name: "Switchboard", at: [-2.33, -1.65, 0], look: [W, -0.03] },
  { id: "lookout", name: "On the roof", at: [-5.55, 0.45, lookout.z], look: [OUT, -0.2] },
  { id: "lightdoor", name: "Inside the door", at: [-6.1, 0.3, 0], look: [-0.06, -0.08] },
];
export const COLD = "lightcold"; // the link that begins with a cold boiler, before the boiler
// What a fire begins with, and what hangs or lies about for a hand.
export const wood = { s: [0.86, 1.4], l: [-3.38, -2.98] }, matches = [1.24, -3.3, 1.34];
export const can = [6.2, 2.62, 0.84], book = [-3.74, -3.3, 1.18], tally = { s: -6.8, l: [2.0, 3.1], z: [1.2, 1.78] };
// What one cannot walk through, as [s0, s1, l0, l1].
export const solids = [
  [...boiler.s, ...boiler.l], [...coal.s, ...coal.l], [barrel.at[0] - 0.3, barrel.at[0] + 0.3, barrel.at[1] - 0.3, barrel.at[1] + 0.3],
  [engine.crank - 0.62, 3.95, engine.wheels[0] - 0.2, engine.wheels[1] + 0.2],
  [-3.15, -1.95, -0.92, 3.32], // both dynamos
  ...engine.wheels.map((l) => [-2, 0.8, l - 0.17, l + 0.17]), // the belts
  [board.s - board.half, board.s + board.half, -3.43, -3.2],
  [5.6, 6.9, 1.9, 3.4], // the bench with the tools
];
export const stands = (year) => year >= START && year < END;
