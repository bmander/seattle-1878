import { psi } from "../engines/engines.js";
import { rolling } from "../later/fleet/rolling.js";
// The engines that stand about in the later years, fit to be driven. Each is the near and working
// likeness of one in src/later/fleet/rolling.js, with her wheels, domes, stack and cab at the same places.
// The network adds what a road gives: front, limits, line and cars.
//
// Where the figures come from:
// mogul: the Columbia & Puget Sound bought two moguls of the Utah & Northern in 1889, built by Brooks in
//   1881 (Wikipedia, List of White Pass and Yukon Route locomotives and cars). Lists of the Utah & Northern
//   give such engines cylinders of 14 by 18 inches, wheels of 41 or 42 and 45,800 pounds. We have read
//   those lists only as extracts in a search. The rest is an estimate.
// baldwin: No. 8 of the Columbia & Puget Sound. Baldwin's No. 7597 of May 1885 stands at Dawson City. The museum
//   there says that she began as No. 8 of this road, and so does the Wikipedia list named above, which has her sold to
//   the White Pass & Yukon in 1898. The museum gives cylinders of 15 by 18 inches, driving wheels of 36.5 and leading
//   wheels of 24, 100,000 pounds loaded and 150 pounds of steam (https://dawsonmuseum.ca/pages/klondike-mines-railway-locomotive-shelter,
//   read by us as an extract in a search). We take the weight to be that of engine and tender together, and 130
//   pounds of steam for her first years. The Pacific Northwest Railroad Archive says 1882 for Nos. 7 and 8 and "Grant 1885" for
//   No. 9. But No. 9 is the engine of 1882: letters of the owners, cited in the same list, have her bought second hand
//   in September 1887. So the two years seem to have changed places. We found neither the day on which No. 8 came
//   to Seattle nor a works number of No. 7. The form is measured in photograph WWAPC0106 of that archive, right
//   side, about 1890, and rounded out from WWAPC0101 and WWAPC0105, where No. 7 looks the same. The weights on wheels, grate, tank,
//   coal, paint, the inside of the cab and all that the shadow under her hides are estimates.
// consolidation: the photograph MOHAI imlsmohai 8532 shows her at Interbay about 1890. The Northern Pacific
//   later had two consolidations of this road, built in Rhode Island in 1888 (Wikipedia, Northern
//   Pacific Railway locomotives). That she is one of them is our guess. All figures are estimates.
// forney: the photograph MOHAI imlsmohai 8503. Her builder is not known to us. All figures are estimates.
// gilman: No. 2 "D. H. Gilman", after the photograph JMF21-05232.0 of the Pacific Northwest Railroad Archive, whose caption
//   gives the builder, the year and her later number, Northern Pacific 1146 of class C-30. Extracts of lists of that class
//   (Locobase 882 and a table of Northern Pacific engines, read in a search only) give Rhode Island works numbers 1779 and
//   1780 of 1887 for two of its four engines, cylinders of 17 by 24 inches, wheels of 63, 150 pounds, a grate of 18 square feet, and 27
//   tons on the drivers of 43 in all, taken here as short tons. Her lengths and heights are measured in that photograph from
//   her drivers of 63 inches, within some 10 cm near the wheels and up to 30 at the tender. Boiler water, tank, coal and the weight of the tender are estimates.
//   The photograph shows a pump for air brakes. It is drawn, but here she is braked by hand like the others.
// american: the figures of the express, see docs/express.md, which are estimates too.
const inch = 0.0254, gallon = 3.785, pound = 0.4536;
const coal = (bed, charge, catches) => ({ name: "coal", heat: 21000, bed, charge, catches, word: "shovelful", smoke: 1 });
const injectors = (rate) => [
  { kind: "injector", name: "Right injector", key: "I", rate },
  { kind: "injector", name: "Left injector", key: "J", rate },
];
// Her tender: tare is without coal and water, mass with both.
const tender = (model, tare, mass) => ({ model, length: rolling[model].long, gap: rolling[model].gap, tare, mass });

export const specs = {
  mogul: {
    key: "mogul", model: "mogul", gauge: "narrow",
    name: "Coal road mogul",
    maker: "Brooks Locomotive Works, Dunkirk",
    works: "Of the kind built in 1881",
    type: "2-6-0 with a tender",
    bore: 14 * inch, stroke: 18 * inch, drivers: 20.5 * inch,
    mass: 45800 * pound, adhesive: 17800, braked: 14500, length: 8.6,
    pressure: 130 * psi, grate: 1.0, boiler: 1700, tank: 1200 * gallon, fuelLoad: 2700, fuel: coal(90, 7, 30),
    feeds: injectors(0.85),
    brake: "Hand wheel to the tender", tip: 1.75,
    tender: tender("tender-narrow", 7300, 14500),
    whistle: { pitch: 415, bore: 1.1 }, bell: 900,
    cloth: "#402a1a",
    look: {
      road: true, tender: [0.525, 1.95],
      floor: 1.1, tall: 1.8, skirt: 0.29, back: 2.2, cab: [0.9, 2.85], half: 1.1, boiler: [1.62, 0.53, 5.75], wagon: [0.064, 3.71, 4.43], smoke: 6.65, waist: 3.0, board: 1.35, boards: 6.5,
      step: [0.32, 0.8], windows: [[1.06, 1.825], [1.955, 2.71]], open: 1, hood: 0.35, brow: 0.12, peep: [0.3, 1.2], dials: 1.31,
      stack: ["diamond", 6.25, 3.6, 0.2, 0.67, 0.36], dome: [3.6, 0.31, 0.636], sand: [4.85, 0.24, 0.5], sand_paint: "black", bell: 5.55, bell_size: 1.1, lamp: [6.65, 0.48, 0.28, 0.62], hung: true,
      axles: [5.0, 3.75, 2.5], main: 1, cylinder: 6.25, guides: [6.75], small: 0.32, fork: 1.0, unbraked: true,
      pilot: true, beam: 7.25,
      rim: "red", cab_paint: "walnut", dome_paint: "jacket", cylinder_paint: "jacket", chest_paint: "black", lamp_paint: "black",
      letters: "A. A. DENNY", number: "C. & P. S.|R. R.",
    },
  },
  baldwin: {
    key: "baldwin", model: "baldwin", gauge: "narrow",
    name: "Coal road No. 8",
    maker: "Baldwin Locomotive Works, Philadelphia",
    works: "No. 7597 of May 1885",
    type: "2-8-0 with a tender",
    bore: 15 * inch, stroke: 18 * inch, drivers: 18.25 * inch,
    mass: 28100, adhesive: 24500, braked: 17270, length: 8.95,
    pressure: 130 * psi, grate: 1.35, boiler: 2500, tank: 2000 * gallon, fuelLoad: 3600, fuel: coal(105, 9, 34),
    feeds: injectors(1.2),
    brake: "Hand wheel to the tender", tip: 1.75,
    tender: tender("tender-baldwin", 6100, 17270),
    whistle: { pitch: 370, bore: 1.2 }, bell: 820,
    cloth: "#2c3a22",
    look: {
      road: true, tender: [0.6, 2.0],
      floor: 1.26, tall: 1.79, back: 1.5, cab: [0.3, 1.96], half: 1.15, boiler: [1.7, 0.61, 5.99], wagon: [0.02, 3.3, 3.8], smoke: 7.57, waist: 3.3, board: 1.27, boards: 5.64,
      step: [0.34, 0.74], windows: [[0.44, 1.04], [1.19, 1.79]], panes: 2, square: true, leaf: 0.33, crown: 0.14, bracket: 0.32, rail: [0.65, 0.46], open: 0, hood: 0.8, brow: 0.16, peep: [0.32, 1.22], dials: 1.33,
      stack: ["cap", 6.42, 3.83, 0.165, 0.26, 0.2], dome: [3.47, 0.37, 0.96], sand: [5.41, 0.33, 0.8], sand_paint: "black", plain: true, bell: 4.42, bell_size: 1.15, lamp: [7.4, 0.36, 0.28, 0.68],
      axles: [5.19, 3.95, 2.98, 1.73], main: 1, cylinder: 6.35, guides: [7.16], small: 0.305, fork: 1.3, unbraked: true,
      pilot: true, beam: 7.94, tail: 0.12, brace: [[6.52, 1.73], [7.66, 1.08]],
      rim: "olive", cab_paint: "olive", dome_paint: "black", cylinder_paint: "jacket", chest_paint: "black", lamp_paint: "black", pilot_paint: "black",
      plate: "8", number: "BALDWIN|1885",
    },
  },
  forney: {
    key: "forney", model: "forney", gauge: "standard",
    name: "Lake Shore Forney",
    maker: "The builder is not known",
    works: "At work about 1890",
    type: "0-4-4 Forney tank",
    bore: 14 * inch, stroke: 20 * inch, drivers: 24.5 * inch,
    mass: 31000, adhesive: 20500, braked: 20500, length: 9.4,
    pressure: 135 * psi, grate: 1.15, boiler: 2100, tank: 1000 * gallon, fuelLoad: 1300, fuel: coal(95, 8, 32),
    feeds: injectors(1.0),
    brake: "Hand wheel to the driving wheels", tip: 2.2,
    whistle: { pitch: 440, bore: 1.05 }, bell: 860,
    cloth: "#23303a",
    look: {
      gauge: 1.5, road: true,
      floor: 1.33, skirt: 0.37, back: 4.3, cab: [2.65, 4.65], half: 1.275, boiler: [1.95, 0.6, 7.15], wagon: [0.072, 5.59, 6.2], smoke: 8.1, waist: 4.7, board: 1.68, boards: 7.95,
      door: [2.75, 3.22], windows: [[3.36, 3.87], [4.0, 4.51]], open: 1, hood: 0.35, brow: 0.12, peep: [0.3, 1.28], dials: 1.5,
      stack: ["straight", 7.65, 4.2, 0.205, 0.29, 0.24], dome: [5.65, 0.31, 0.63], sand: [6.5, 0.24, 0.5], sand_paint: "black", bell: 4.98, bell_size: 1.15, lamp: [8.0, 0.48, 0.28, 0.62],
      axles: [6.45, 4.8], main: 1, over: true, cylinder: 7.65, frame: 4.12, truck: [2.45, 1.05], small: 0.38, trail: 0.85,
      bunker: [0.45, 2.63], well: 0.75, tail: 0.4, beam: 8.65,
      rim: "iron", cab_paint: "black", bunker_paint: "black", dome_paint: "jacket", cylinder_paint: "jacket", chest_paint: "black", lamp_paint: "black",
      tank_letters: "S. L. S. & E.", number: "S. L. S. & E.|RY.",
    },
  },
  consolidation: {
    key: "consolidation", model: "consolidation", gauge: "standard",
    name: "S. V. White",
    maker: "Rhode Island Locomotive Works, Providence",
    works: "About 1888, as we suppose",
    type: "2-8-0 with a tender",
    bore: 20 * inch, stroke: 24 * inch, drivers: 24 * inch,
    mass: 47000, adhesive: 41000, braked: 29500, length: 10.9,
    pressure: 140 * psi, grate: 2.3, boiler: 4200, tank: 3000 * gallon, fuelLoad: 5500, fuel: coal(150, 14, 45),
    feeds: injectors(2.2),
    brake: "Hand wheel to the tender", tip: 2.2,
    tender: tender("tender-slse", 12600, 29500),
    whistle: { pitch: 311, bore: 1.3 }, bell: 700,
    cloth: "#3b1a20",
    look: {
      gauge: 1.5, road: true, tender: [0.825, 2.3],
      floor: 1.43, skirt: 0.32, back: 2.3, cab: [0.8, 3.15], half: 1.375, boiler: [2.12, 0.76, 7.15], wagon: [0.091, 4.39, 5.38], smoke: 8.45, waist: 3.3, board: 1.85, boards: 8.3,
      step: [0.32, 0.8], windows: [[0.96, 1.9], [2.06, 3.0]], open: 1, hood: 0.35, brow: 0.12, peep: [0.72, 1.26], dials: 1.66,
      stack: ["straight", 7.75, 4.35, 0.205, 0.29, 0.24], dome: [4.15, 0.31, 0.61], sand: [5.85, 0.24, 0.5], sand_paint: "black", bell: 6.7, bell_size: 1.2, lamp: [8.4, 0.48, 0.28, 0.62], hung: true,
      axles: [6.35, 4.88, 3.6, 2.32], main: 2, over: true, cylinder: 7.65, guides: [8.5], small: 0.4, fork: 1.3, unbraked: true,
      pilot: true, beam: 9.15,
      rim: "wine", cab_paint: "walnut", dome_paint: "jacket", cylinder_paint: "jacket", chest_paint: "black", lamp_paint: "black",
      letters: "S. V. WHITE", number: "S. L. S. & E.|RY.",
    },
  },
  gilman: {
    key: "gilman", model: "gilman", gauge: "standard",
    name: "D. H. Gilman",
    maker: "Rhode Island Locomotive Works, Providence",
    works: "No. 2 of the road, built in 1887",
    type: "4-4-0 with a tender",
    bore: 17 * inch, stroke: 24 * inch, drivers: 31.5 * inch,
    mass: 86000 * pound, adhesive: 54000 * pound, braked: 24000, length: 10.68,
    pressure: 150 * psi, grate: 1.67, boiler: 3100, tank: 2200 * gallon, fuelLoad: 4000, fuel: coal(120, 11, 40),
    feeds: injectors(1.7),
    brake: "Hand wheel to the tender", tip: 2.2,
    tender: tender("tender-gilman", 10400, 22700),
    whistle: { pitch: 349, bore: 1.2 }, bell: 720,
    cloth: "#1f2b24",
    look: {
      gauge: 1.5, road: true, tender: [0.8, 2.25],
      floor: 1.68, tall: 1.8, hem: 1.93, back: 1.7, cab: [0.3, 2.1], half: 1.32, boiler: [2.2, 0.72, 6.99], wagon: [0.02, 3.2, 3.7], smoke: 8.95, seam: 7.71, waist: 3.5, board: 1.93, boards: 7.03, board_edge: "cream",
      step: [0.3, 0.7], windows: [[0.42, 1.06], [1.22, 1.86]], sash: 1.9, open: 0, hood: 0.9, brow: 0.12, peep: [0.62, 1.18], dials: 1.46, low: 0.96,
      stack: ["capped", 7.33, 4.59, 0.262, 0.46, 0.28], plain_domes: true, dome: [2.68, 0.4, 1.2], sand: [5.02, 0.355, 0.75], sand_paint: "jacket", bell: 6.3, bell_size: 1.5, lamp: [8.45, 0.48, 0.28, 0.78], lamp_up: 0.1,
      axles: [3.85, 1.23], main: 0, cylinder: 7.33, lift: 0.17, guides: [8.25, 6.4], small: 0.381, unbraked: true, pump: [2.78, -1.18, 1.62, 2.72],
      pilot: true, beam: 8.95, staff: false, pilot_paint: "cream", slats: [9, 0.028], handrail: [0.5, 3.07, 7.2], maker: 7.42, beam_paint: "black", stays: [[7.66, 2.05], [8.6, 1.08]],
      rim: "iron", tyre: "white", bands: "jacket", cab_paint: "black", dome_paint: "jacket", cylinder_paint: "jacket", chest_paint: "black", heads: "iron", hoops: "steel", lamp_paint: "black",
      letters: "D. H. Gilman", letter_high: 0.35, caps: true, dome_number: "2", front_plate: "2", number: "RHODE|ISLAND",
    },
  },
  american: {
    key: "american", model: "american", gauge: "standard",
    name: "Northern Pacific American",
    maker: "The builder is not known",
    works: "Of the common kind of about 1880",
    type: "4-4-0 with a tender",
    bore: 17 * inch, stroke: 24 * inch, drivers: 31.5 * inch,
    mass: 37500, adhesive: 26000, braked: 27000, length: 10.2,
    pressure: 140 * psi, grate: 1.5, boiler: 3000, tank: 2800 * gallon, fuelLoad: 5000, fuel: coal(110, 11, 40),
    feeds: injectors(1.7),
    brake: "Hand wheel to the tender", tip: 2.2,
    tender: tender("tender-np", 11400, 27000),
    whistle: { pitch: 330, bore: 1.25 }, bell: 740,
    cloth: "#5a1d17",
    look: {
      gauge: 1.5, road: true, tender: [0.8, 2.25],
      floor: 1.43, skirt: 0.32, back: 2.3, cab: [0.85, 3.05], half: 1.35, boiler: [2.1, 0.66, 7.0], wagon: [0.079, 4.29, 5.22], smoke: 8.15, waist: 3.5, board: 1.83, boards: 8.0,
      step: [0.32, 0.8], windows: [[1.01, 1.9], [2.03, 2.91]], open: 1, hood: 0.35, brow: 0.12, peep: [0.52, 1.26], dials: 1.58, low: 0.96,
      stack: ["straight", 7.5, 4.35, 0.205, 0.29, 0.24], dome: [4.1, 0.31, 0.62], sand: [5.8, 0.24, 0.5], sand_paint: "black", bell: 6.7, bell_size: 1.15, lamp: [8.15, 0.48, 0.28, 0.62], hung: true,
      axles: [4.9, 2.45], main: 0, cylinder: 7.45, guides: [8.15, 6.55], small: 0.38, unbraked: true,
      pilot: true, beam: 8.65,
      rim: "red", cab_paint: "walnut", dome_paint: "jacket", cylinder_paint: "jacket", chest_paint: "black", lamp_paint: "black",
      letters: "N. P. R. R.", number: "N. P.|R. R.",
    },
  },
};
