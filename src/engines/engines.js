// The locomotives of the walk. docs/engines.md tells
// what is known of each. Everything marked here as an estimate is ours.
export const psi = 6.895, MPH = 2.23694, YARD = 0.9144; // kPa in a pound, miles an hour in a metre a second, metres
const inch = 0.0254, gallon = 3.785;
// The bell swings as the sine of the seconds times this, for the eye and the ear.
export const bellSwing = 5.2;

// Coal burns slower than cordwood and lies longer before it catches.
const coal = { name: "coal", heat: 21000, bed: 85, charge: 5.5, catches: 26, word: "shovelful", smoke: 1 };
const wood = { name: "cordwood", heat: 14500, bed: 62, charge: 7.5, catches: 9, word: "armful", smoke: 0.65 };

// The cars. Trucks from the middle of a car, axles from the middle of a truck.
export const coalCar = { kind: "coal", length: 3.7, gap: 0.55, trucks: [0], axles: [-0.85, 0.85] };
export const coach = { kind: "coach", length: 10.4, gap: 0.7, trucks: [-3.2, 3.2], axles: [-0.55, 0.55] };

// Lengths in metres, weights in kilograms. A brake holds by its share of the weight
// that it bears on. look is the build that engineModel.js draws, s forward from the
// rear coupler and z up from the rail. cloth is the cover of the rule book. day is where a link to her goes
// if she is not there at the date of the walk.
export const engines = [
  {
    key: "bode",
    name: "Geo. C. Bode",
    maker: "Baldwin Locomotive Works, Philadelphia",
    works: "No. 3603, May 1874",
    type: "0-6-0 saddle tank",
    line: "lake", day: "1877-10-18", front: 1759.25, way: -1, limits: [2.5, 1898], cold: true, byHand: true, // on Pike, at the foot of Denny Hill, looking home
    wet: [[1326, 1581, 0.09]], // dew under the firs, on the climb to Fifth
    bore: 8 * inch, stroke: 12 * inch, drivers: 15 * inch, // 30 inch wheels
    mass: 9600, adhesive: 9600, braked: 9600, length: 5.5,
    pressure: 130 * psi, grate: 0.46, boiler: 780, tank: 400 * gallon, fuelLoad: 700, fuel: wood,
    feeds: [
      { kind: "pump", name: "Right pump", key: "I", stroke: 0.24 },
      { kind: "pump", name: "Left pump", key: "J", stroke: 0.24 },
    ],
    brake: "Hand lever to the driving wheels", lever: true, tip: 2.4,
    cars: { ...coalCar, count: 6, mass: 1400, tare: 800, load: false },
    whistle: { pitch: 622, bore: 0.8 }, bell: 1120,
    ends: ["the landing on Lake Union", "the head of the incline at Front Street"],
    cloth: "#4b1d14",
    look: {
      // Scaled by the 30 inch wheels from the photograph of her right side when she was new. What it does not
      // show is a guess: see docs/engines.md.
      floor: 0.47, deck: 0.675, back: 1.66, cab: [0.37, 1.7], half: 0.72, boiler: [1.1, 0.32, 4.4], smoke: 4.86,
      sunk: [0.385, 0.52, 1.32], step: [0.1, 0.3], windows: [[0.53, 0.99], [1.16, 1.54]], open: 0, sash: 1.75, lights: [[0.16, 0.34, 1.39], [0.46, 0.62, 1.03]],
      rise: 0.045, eave: 0.045, hood: 0.06, brow: 0.045, frieze: 0.21, eye: [0.84, -0.14], near: 0.12, table: [0.7, 1.24, 0.42], woodbox: [0.42, 0.74, -0.66, -0.02],
      stack: ["diamond", 4.65, 3.12, 0.125, 0.38, 0.195, [0.64, 0.81]], dome: [2.26, 0.27, 0.45], tower: [0.1, 2.75], sand: [3.55, 0.25, 0.6], bell: 2.96, bell_high: 0.53,
      saddle: { r: 0.5, z: 1.21, low: 1.08, from: 1.76, to: 4.4, fill: 4.18, line: [1.85, 4.23, 1.15] },
      axles: [3.9, 3.0, 2.18], main: 1, arms: 10, cylinder: 4.62, rod: 0.8, combo: 3.5, over: true, guide: "one", guards: 0.46, braked: [2.18],
      board: 0.96, boards: 4.6, frame: 1.66, tail: 0.27,
      rim: "red", cab_paint: "walnut", tank_paint: "green", dome_paint: "jacket", cylinder_paint: "green", chest_lid: "black", heads: "iron",
      letters: "Geo. C. Bode.", tank_letters: "SEATTLE COAL & TRANS. Cº",
    },
  },
  {
    key: "denny",
    name: "A. A. Denny",
    maker: "Mason Machine Works, Taunton",
    works: "Built 1875 as the Stockton",
    type: "0-6-4 Mason bogie tank",
    line: "mines", front: 300, limits: [5, 2024], wet: [],
    bore: 12 * inch, stroke: 16 * inch, drivers: 18 * inch,
    mass: 19050, adhesive: 12700, braked: 6300, length: 10.4,
    pressure: 130 * psi, grate: 0.92, boiler: 1650, tank: 700 * gallon, fuelLoad: 1100, fuel: coal,
    feeds: [
      { kind: "injector", name: "Injector", key: "I", rate: 0.55 },
      { kind: "pump", name: "Pump", key: "J", stroke: 0.62 },
    ],
    brake: "Hand wheel to the rear truck", tip: 1.75,
    cars: { ...coalCar, count: 14, mass: 1900, load: false },
    whistle: { pitch: 392, bore: 1.15 }, bell: 880,
    ends: ["the end of the coal wharf", "the foot of Beacon Hill"],
    cloth: "#1c2f45",
    look: {
      // Scaled from the broadside photograph by the 36 inch wheels.
      floor: 1.15, back: 4.05, cab: [2.0, 4.5], half: 1.06, boiler: [1.8, 0.5, 8.0], smoke: 9.2, waist: 5.0,
      door: [2.6, 3.12], windows: [[2.16, 2.42], [3.3, 3.72], [3.88, 4.32]], open: 1, hood: 0.85, bunker: [0.22, 2.0],
      stack: ["diamond", 8.6, 4.15, 0.285, 0.66, 0.37], dome: [5.6, 0.34, 0.86], sand: [6.62, 0.27, 0.6],
      bell: 7.22, bell_size: 1.2, lamp: [9.6, 0.48, 0.24, 0.62], bands: "jacket",
      axles: [7.7, 6.65, 5.6], main: 2, cylinder: 8.6, truck: [2.3, 1.15], pilot: true,
      walschaerts: 6.68, // where the link hangs
      rim: "wine", cab_paint: "wine", trim: "claret", bunker_paint: "wine", lamp_paint: "wine", dome_paint: "jacket", cylinder_paint: "jacket", chest_paint: "wine",
      letters: "A. A. DENNY", numeral: "1", number: "WM. MASON|TAUNTON · MASS.|1875",
    },
  },
  {
    key: "seattle",
    name: "Seattle",
    maker: "Baldwin Locomotive Works, Philadelphia",
    works: "No. 4108, May 1877",
    type: "0-4-0 side tank",
    line: "town", front: 1420, limits: [40, 1701],
    wet: [[30, 1500, 0.06]], // spray on the trestle
    bore: 9 * inch, stroke: 14 * inch, drivers: 16.5 * inch,
    mass: 11800, adhesive: 11800, braked: 11800, length: 5.6,
    pressure: 130 * psi, grate: 0.56, boiler: 900, tank: 480 * gallon, fuelLoad: 500, fuel: coal,
    feeds: [
      { kind: "injector", name: "Right injector", key: "I", rate: 0.34 },
      { kind: "injector", name: "Left injector", key: "J", rate: 0.34 },
    ],
    brake: "Hand wheel to the driving wheels", tip: 2.2,
    cars: { ...coach, count: 4, mass: 6900, load: true },
    whistle: { pitch: 523, bore: 0.95 }, bell: 990,
    ends: ["the foot of Beacon Hill", "the end of the yard siding"],
    cloth: "#1d3a28",
    look: {
      floor: 0.98, back: 2.2, cab: [0.72, 2.62], half: 1.04, boiler: [1.64, 0.45, 4.35], smoke: 4.98,
      door: [0.8, 1.26], windows: [[1.4, 1.86], [1.98, 2.46]], open: 0, hood: 0.22, bunker: [0.3, 0.72],
      stack: ["diamond", 4.66, 3.6, 0.17, 0.43, 0.25], dome: [2.99, 0.21, 0.6], sand: [3.6, 0.17, 0.44], bell: 4.08, lamp: [5.06, 0.32, 0.18, 0.4],
      axles: [3.7, 2.15], main: 1, cylinder: 4.72, side: [2.68, 4.08],
      rim: "green", cab_paint: "green", trim: "olive", tank_paint: "green", bunker_paint: "green", lamp_paint: "green", dome_paint: "jacket", cylinder_paint: "green",
      letters: "SEATTLE", number: "BALDWIN LOCOMOTIVE WORKS|No. 4108|PHILADELPHIA · 1877",
    },
  },
  {
    // The first of them all. She has the lake railway to herself in its first years, see OPENED in src/time.js.
    key: "ant",
    name: "Ant",
    maker: "Fulton Iron Works, San Francisco",
    works: "September 1871",
    type: "0-4-0 side tank",
    line: "lake", day: "1872-06-14", front: 60.4, limits: [2.5, 1898], wet: [], // on the landing, each car at its chute, looking to Pike
    bore: 6 * inch, stroke: 12 * inch, drivers: 10 * inch,
    mass: 6350, adhesive: 6350, braked: 6350, length: 4.42, // seven short tons
    pressure: 130 * psi, grate: 0.34, boiler: 520, tank: 220 * gallon, fuelLoad: 420, fuel: wood,
    feeds: [
      { kind: "pump", name: "Right pump", key: "I", stroke: 0.14 },
      { kind: "pump", name: "Left pump", key: "J", stroke: 0.14 },
    ],
    brake: "Hand lever to the driving wheels", lever: true, tip: 2.2,
    cars: { ...coalCar, count: 3, mass: 1400, tare: 800, load: true },
    whistle: { pitch: 740, bore: 0.7 }, bell: 1320,
    ends: ["the landing on Lake Union", "the head of the incline at Front Street"],
    cloth: "#3a3326",
    look: {
      // Stack, cab and dome after the photograph of the opening. The crowd hides the rest of her there. Wheels, cylinders,
      // tanks and pipes follow a picture of some fifty years later, that is most likely of her: see docs/engines.md.
      floor: 0.47, deck: 0.7, back: 1.56, tall: 1.83, rise: 0.13, cab: [0.34, 1.64], half: 0.68, boiler: [1.05, 0.32, 3.55], smoke: 3.97, wagon: [0.04, 2.0, 2.1],
      sunk: [0.355, 0.5, 1.26, 1.3], wells: [0.42, 0.58], step: [0.08, 0.28], windows: [[0.5, 0.86], [1.0, 1.36]], open: 0, sash: 1.74, lights: [[0.39, 0.62, 1.28]],
      eave: 0.045, hood: 0.05, brow: 0.05, lip: 0.11, vent: [1.2, -0.28, 0.06, 0.12], eye: [0.8, -0.14], near: 0.12, table: [0.66, 1.18, 0.4], woodbox: [0.39, 0.69, -0.62, -0.02],
      stack: ["funnel", 3.74, 2.8, 0.185, 0.285, 0.11, [0.719, 0.855], 0.09], dome: [2.7, 0.22, 0.55], low_dome: true, plain_dome: true, bell: 3.4, bell_size: 0.62,
      side: [1.66, 3.15], side_low: 0.93, side_high: 0.43, chest: [3.56, 1.02], axles: [3.115, 1.6], main: 1, holes: 5, cylinder: 3.78, slope: 0.235, rod: 1.27, rails: [0.2, 0.5],
      boards: 0, frame: 0.46, tail: 0.24,
      rim: "red", cab_paint: "walnut", tank_paint: "green", dome_paint: "jacket", cylinder_paint: "black", chest_lid: "black", heads: "iron",
    },
  },
];

// She and her tender as one machine, as the locomotive reckons with her. body is the length without the tender.
export function withTender(spec) {
  const { tender } = spec;
  return { ...spec, body: spec.length, length: spec.length + (tender ? tender.gap + tender.length : 0), mass: spec.mass + (tender?.mass ?? 0) };
}
