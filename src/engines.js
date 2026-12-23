// The three locomotives of the walk. The README section "Drive the engines" tells
// what is known of each. Everything marked here as an estimate is ours.
export const psi = 6.895, MPH = 2.23694, YARD = 0.9144; // kPa in a pound, miles an hour in a metre a second, metres
const inch = 0.0254, gallon = 3.785;
// The bell swings as the sine of the seconds times this, for the eye and the ear.
export const bellSwing = 5.2;

// Coal burns slower than cordwood and lies longer before it catches.
const coal = { name: "coal", heat: 21000, bed: 85, charge: 5.5, catches: 26, word: "shovelful", smoke: 1 };
const wood = { name: "cordwood", heat: 14500, bed: 62, charge: 7.5, catches: 9, word: "armful", smoke: 0.65 };

// The cars. Trucks from the middle of a car, axles from the middle of a truck.
const coalCar = { kind: "coal", length: 3.7, gap: 0.55, trucks: [0], axles: [-0.85, 0.85] };
const coach = { kind: "coach", length: 10.4, gap: 0.7, trucks: [-3.2, 3.2], axles: [-0.55, 0.55] };

// Lengths in metres, weights in kilograms. A brake holds by its share of the weight
// that it bears on. look is the build that engineModel.js draws, s forward from the
// rear coupler and z up from the rail. cloth is the cover of the rule book.
export const engines = [
  {
    key: "bode",
    name: "Geo. C. Bode",
    title: "The lake engine",
    maker: "Baldwin Locomotive Works, Philadelphia",
    works: "No. 3603, May 1874",
    type: "0-6-0 saddle tank",
    place: "Behind Pike and Fifth, with six cars of Newcastle coal for the bunkers",
    summary: "The simplest of the three to handle, with the hardest road. Wood fire, link motion, and pumps that feed only while she runs.",
    line: "lake", front: 1217, limits: [16, 1862],
    wet: [[1290, 1545, 0.09]], // dew under the firs, on the climb to Fifth
    bore: 8 * inch, stroke: 12 * inch, drivers: 15 * inch, // 30 inch wheels
    mass: 9600, adhesive: 9600, braked: 9600, length: 5.5,
    pressure: 130 * psi, grate: 0.46, boiler: 780, tank: 400 * gallon, fuelLoad: 700, fuel: wood,
    feeds: [
      { kind: "pump", name: "Right pump", key: "I", stroke: 0.24 },
      { kind: "pump", name: "Left pump", key: "J", stroke: 0.24 },
    ],
    brake: "Hand lever to the driving wheels", lever: true, tip: 2.4,
    cars: { ...coalCar, count: 6, mass: 1700, load: true },
    whistle: { pitch: 622, bore: 0.8 }, bell: 1120,
    ends: ["the landing on Lake Union", "the head of the incline at Front Street"],
    cloth: "#4b1d14",
    look: {
      floor: 0.98, back: 2.2, cab: [0.7, 2.62], half: 1.02, boiler: [1.62, 0.43, 4.45], smoke: 5.02,
      stack: ["balloon", 4.74, 3.62], dome: 3.35, bell: 4.12, axles: [3.75, 2.95, 2.15], cylinder: 4.7,
      saddle: true, rim: "red", cab_paint: "walnut",
      letters: "GEO. C. BODE", number: "BALDWIN LOCOMOTIVE WORKS|No. 3603|PHILADELPHIA · 1874",
    },
  },
  {
    key: "denny",
    name: "A. A. Denny",
    title: "The road engine",
    maker: "Mason Machine Works, Taunton",
    works: "Built 1875 as the Stockton",
    type: "0-6-4 Mason bogie tank",
    place: "On the high track of the King Street coal wharf, with fourteen empties for the mines",
    summary: "The strongest and the longest run, two kilometres out to Beacon Hill. She is top-heavy, and there is a train in the way at first.",
    line: "mines", front: 300, limits: [5, 2024], wet: [],
    bore: 12 * inch, stroke: 16 * inch, drivers: 18 * inch,
    mass: 19050, adhesive: 12700, braked: 6300, length: 8.7,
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
      floor: 1.15, back: 3.35, cab: [1.6, 3.8], half: 1.06, boiler: [1.88, 0.52, 7.0], smoke: 7.75,
      stack: ["diamond", 7.38, 3.95], dome: 4.75, bell: 6.65, sand: 5.85, axles: [6.3, 5.4, 4.5], cylinder: 7.36,
      truck: [2.05, 1.1], bunker: [0.32, 1.6], rim: "wine", cab_paint: "wine", pilot: true,
      letters: "A. A. DENNY", number: "WM. MASON|TAUNTON · MASS.|1875", walschaerts: true,
    },
  },
  {
    key: "seattle",
    name: "Seattle",
    title: "The passenger engine",
    maker: "Baldwin Locomotive Works, Philadelphia",
    works: "No. 4108, May 1877",
    type: "0-4-0 side tank",
    place: "On the first trestle over the flats, bound for King Street with four coaches",
    summary: "Light, quick on her feet and nearly new. Level track all the way. Bring her into the siding gently: there are people aboard.",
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
      stack: ["diamond", 4.68, 3.55], dome: 3.3, bell: 4.05, sand: 2.95, axles: [3.7, 2.15], cylinder: 4.72,
      side: [2.68, 4.3], rim: "green", cab_paint: "green",
      letters: "SEATTLE", number: "BALDWIN LOCOMOTIVE WORKS|No. 4108|PHILADELPHIA · 1877",
    },
  },
];
