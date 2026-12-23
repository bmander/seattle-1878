// The three locomotives of the walk. The README section "Drive the engines" tells
// what is known of each. Everything marked here as an estimate is ours.
const inch = 0.0254, gallon = 3.785, psi = 6.895; // kPa

const common = {
  gauge: 0.914,
  // Weights in kilograms. A brake holds by its share of the weight it bears on.
  shovel: 5.5,
};

// Coal burns slower than cordwood and lies longer before it catches.
const coal = { name: "coal", heat: 21000, bed: 85, charge: 5.5, catches: 26, word: "shovelful", smoke: 1 };
const wood = { name: "cordwood", heat: 14500, bed: 62, charge: 7.5, catches: 9, word: "armful", smoke: 0.65 };

export const engines = [
  {
    ...common,
    key: "bode",
    name: "Geo. C. Bode",
    title: "The lake engine",
    railroad: "Seattle Coal & Transportation Co.",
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
    gear: "Stephenson link", brake: "Hand lever to the driving wheels", tip: 2.4,
    cars: { kind: "coal", count: 6, length: 3.7, gap: 0.55, mass: 1700, load: true },
    whistle: { pitch: 622, bore: 0.8 }, bell: 1120,
    ends: ["the landing on Lake Union", "the head of the incline at Front Street"],
  },
  {
    ...common,
    key: "denny",
    name: "A. A. Denny",
    title: "The road engine",
    railroad: "Seattle & Walla Walla Railroad, No. 1",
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
    gear: "Walschaerts", brake: "Hand wheel to the rear truck", tip: 1.75,
    cars: { kind: "coal", count: 14, length: 3.7, gap: 0.55, mass: 1900, load: false },
    whistle: { pitch: 392, bore: 1.15 }, bell: 880,
    ends: ["the end of the coal wharf", "the foot of Beacon Hill"],
  },
  {
    ...common,
    key: "seattle",
    name: "Seattle",
    title: "The passenger engine",
    railroad: "Seattle & Walla Walla Railroad",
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
    gear: "Stephenson link", brake: "Hand wheel to the driving wheels", tip: 2.2,
    cars: { kind: "coach", count: 4, length: 10.4, gap: 0.7, mass: 6900, load: true },
    whistle: { pitch: 523, bore: 0.95 }, bell: 990,
    ends: ["the foot of Beacon Hill", "the end of the yard siding"],
  },
];
export const engineSpec = (key) => engines.find((e) => e.key === key);
