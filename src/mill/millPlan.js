import plan from "../../data/mill_plan.json" with { type: "json" };
// Where everything stands in Yesler's mill. Metres in the frame of the mill: s east
// along the ridge from its west end, l north of the ridge, z above the mill floor.
// The same axes as workshop.js, so s, l, z here go straight into a shop. The house, the
// floors and what one walks around come from mill_plan.json, which mill.py bakes.
// Nothing is known of the machines but their kinds. See docs/mill.md.
export { plan };
export const inch = 0.0254, foot = 0.3048;
export const { floor: FLOOR, deck: DECK, sea: SEA } = plan;

// One boiler, fired with what the saws leave over.
export const boiler = {
  shell: { s: [44.9, 49.7], l: -10.14, z: 0.05, r: 0.66 }, // the drum in its brickwork
  setting: { s: [44.6, 50.0], l: [-11.85, -8.45], z: [DECK, 0.42] },
  front: 50.0, // the iron front with its doors looks east
  door: { l: -10.14, z: -0.92, w: 0.62, h: 0.42 },
  chimney: { s: 43.17, l: -10.14 }, // mill.py builds it from point 104
  dome: { s: 47.3, z: 1.35 },
  gauge: [50.12, -10.14, 0.62], glass: [50.16, -9.35, 0.2],
  whistle: [46.2, -10.14, 1.5], // its cord runs to the front and to the main engine
  pump: { at: [51.0, -8.3, DECK] }, // a steam donkey pump that feeds the boiler
  pile: { s: [50.7, 53.0], l: [-12.3, -11.5] },
};

// The big engine: one horizontal cylinder with a side crank. It drives the saws, the
// carriage and the log chain. axis is the centre line of cylinder and crank.
export const main = {
  crank: 38.5, axis: -4.6, z: 0.78, bore: 16 * inch, stroke: 30 * inch, rod: 1.9,
  cylinder: [41.65, 42.75], chest: { s: [41.75, 42.65], l: [-4.34, -4.02], z: [0.5, 1.06] }, // on the north side, toward the engineer
  eccentric: -4.1, bearings: [-4.28, -2.72],
  wheel: { l: -3.42, r: 1.8, wide: 0.72 }, // the fly wheel, which is also the band wheel. As wide as both pulleys below, so that the belt can shift
  governor: [42.2, -4.18, 1.32],
  rpm: 55,
};
// The countershaft under the floor, and what it turns.
export const counter = {
  s: 29.0, z: -0.92, l: [-4.02, 2.72],
  from: { l: -3.25, r: 0.6 }, // the main belt comes from the fly wheel. Beside it runs a loose pulley.
  loose: { l: -3.6, r: 0.6 },
  to: { l: 2.45, r: 0.63 }, // and a second belt goes on to the mandrel of the saw
};
// The finishing engine: cylinder across the hall, crankshaft along it, for the line
// shaft under the roof that turns edger, rolls, swing saw and planer.
export const small = {
  crank: -3.0, axis: 47.3, z: 0.62, bore: 9 * inch, stroke: 14 * inch, rod: 0.9,
  cylinder: [-5.35, -4.7], bearings: [47.06, 46.0],
  wheel: { s: 46.45, r: 0.9, wide: 0.26 }, rpm: 86.25,
};
export const line = { l: -0.6, z: 3.45, s: [32.6, 53.0], from: { s: 46.45, r: 0.42 }, to: { edger: 0.42, planer: 0.42, rolls: 0.12, swing: 0.4 } }; // to: radius of the pulley for each machine

// Where the belts from the line shaft meet the machines: middles of pulleys that turn about an axis along s.
export const drives = {
  edger: { s: 33.4, l: 0.75, z: 0.62, r: 0.16 }, planer: { s: 51.3, l: 0.75, z: 0.55, r: 0.16 },
  rolls: { s: 35.6, l: 0.75, z: 0.5, r: 0.2 }, swing: { s: 42, l: 1.1, z: 3.45, r: 0.18 },
};
// Which way things turn as their theta grows: the sign of a right-handed turn about +l for the
// main engine, countershaft and lower saw (rotation.z = -sense * theta in the scene), and about +s
// for the finishing engine, the line shaft and what it drives (rotation.x = sense * theta).
// Both engines run over: the top of the wheel moves away from the cylinder. All belts are open,
// so the top of the lower saw moves west and its teeth come down into a log from the west.
export const sense = { main: -1, counter: -1, saw: -1, small: -1, line: -1 };

// Logs come out of the water sideways, on skids, drawn by two endless chains.
export const slip = {
  // The line on which a log rests, as l and z, from the pond to the deck beside the saw.
  path: [[17.6, -5.3], [15.0, -1.5], [6.6, 0.98], [1.62, 0.8]],
  s: 13.29, skids: [10.3, 13.29, 16.28], chains: [11.4, 15.2],
  deck: [1.62, 6.4], // where logs wait. The nearest rests against the stop at 1.62.
  pond: { s: [-4, 30], l: [18.5, 40] },
  lever: [17.35, 12.15, DECK],
};
// The carriage runs along s, south of the saw. The saw takes the north side of the log,
// and boards fall north, onto the rolls.
export const saw = {
  s: 20.6, l: 0.9, kerf: 0.0079,
  lower: { z: 0.5, r: 0.76 }, upper: { s: 21.0, z: 1.7, r: 0.5 }, // in one plane, and just clear of each other
  mandrel: { l: [0.86, 2.75], pulley: { l: 2.45, r: 0.23 } }, // the upper saw is turned from the lower mandrel
  gear: 7.636, // turns of the saw for one of the engine
};
export const carriage = {
  track: [8.3, 29.6], rails: [-1.35, 0.55], long: 7.5, home: 12.6, end: 25.6, // middle of the carriage
  bed: 0.72, blocks: [-2.9, 0, 2.9], // head blocks along it. Logs rest on them at bed.
  knee: [-1.25, 0.86], // reach of the knees across, toward the saw
};
export const rolls = { l: [1.0, 2.05], z: 0.72, green: [21.7, 32.3], edged: [34.5, 50.3], dry: [52.3, 60.2], slabs: { s: 26, l: 5.35 } };
export const edger = { s: 33.4, l: [0.6, 2.5], z: 0.72, guide: 1.05 }; // the fixed saw. The other stands off by the width.
export const aside = { s: 41.3, l: 2.66, z: 0.07, most: 4 }; // where the edger's leftovers lie on two bearers: east end, south edge, height, and how many
export const swing = { s: 42.0, l: 1.5, hang: 3.5, r: 0.38 }; // the cutoff saw hangs from the roof
export const planer = { s: 51.3, l: [0.6, 2.5] };
export const pile = { s: 56.4, l: [3.4, 5.4] };

// What a hand can take charge of. at is where one stands, look the yaw from east and the pitch.
export const stations = [
  { id: "fire", name: "Boiler", crew: "fireman", at: [52.25, -10.0, DECK], look: [Math.PI, -0.16] },
  { id: "engine", name: "Main engine", crew: "engineer", at: [42.3, -5.85, 0], look: [2.5, -0.28] },
  { id: "logs", name: "Log slip", crew: "boom man", at: [18.9, 12.7, DECK], look: [2.9, -0.4] },
  { id: "saw", name: "Head saw", crew: "sawyer", at: [19.05, 2.85, 0], look: [-1.42, -0.52] },
  { id: "finish", name: "Finishing engine", crew: "second engineer", at: [48.75, -3.9, 0], look: [Math.PI, -0.35] },
  { id: "edger", name: "Edger", crew: "edgerman", at: [32.7, 3.35, 0], look: [-1.45, -0.42] },
  { id: "trim", name: "Swing saw", crew: "trimmer", at: [41.2, 3.2, 0], look: [-1.0, -0.45] },
];
// Oil lamps under the roof and on the wharf, for the eye and the shader. The fourth
// number is for a lamp that is weaker than the others.
export const lamps = [[6, 0, 3.3], [17.6, 2.6, 3.1], [23.5, 2.6, 3.1], [33.4, 2.9, 3.0], [41.0, -2.3, 3.1], [44.0, 2.6, 3.1], [55.5, 2.8, 3.1], [49.3, -2.2, 3.1], [51.4, -10.9, 0.5], [39.6, -5.75, 3.1, 0.55]];
