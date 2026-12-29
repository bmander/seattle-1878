import { psi } from "../engines/engines.js";
import { Line } from "../engines/rails.js";
import { rolling } from "../later/fleet/rolling.js";
import { mix } from "../maths.js";
// The engine that one drives and its road. The train is the one on record beside the depot, see
// expressDates.js: an engine of the ordinary kind, a tender, a baggage car and two coaches. The figures
// are estimates for an American type of about 1880, see docs/express.md. No drawing here.
const { hypot, min } = Math;
const inch = 0.0254, gallon = 3.785;

// The road of the Northern Pacific along Railroad Avenue, then that of the Lake Shore to Smith Cove.
export const ROAD = ["T-cps-avenue", "T-slse-front", "T-slse-north", "T-slse-cove"];
const FLUSH = 0.8; // metres within which a rail lies in the deck and not on its own level, as in the fleet
const BIT = 4; // metres
// records are those of data/later/ground/railways.json. ground(x, y) is the deck or the street, or nothing.
function road(records, ground = () => null) {
  const list = [];
  const parts = ROAD.map((id) => {
    const { line, level } = records.find((r) => r.id === id);
    return line.map(([x, y], i) => [x, y, Array.isArray(level) ? level[i] : level]);
  });
  parts[0].reverse();
  for (const part of parts) {
    // Each goes on from where the last one ends. What lies before that is a road of its own.
    const last = list.at(-1);
    let from = 0;
    if (last) {
      const far = ([x, y]) => hypot(x - last[0], y - last[1]);
      for (let i = 1, least = Infinity; i < part.length; i++) if (far(part[i]) < least) { least = far(part[i]); from = i; }
      if (far(part[0]) < 1) from = 1;
      else if (part[from][1] <= last[1] + 1) from++;
    }
    list.push(...part.slice(from));
  }
  // Points close enough for the grade. Corners stay where the rails have them.
  const out = [list[0]];
  for (let i = 1; i < list.length; i++) {
    const [a, b] = [list[i - 1], list[i]], n = Math.max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / BIT));
    for (let k = 1; k <= n; k++) out.push(mix(a, b, k / n));
  }
  const high = out.map(([x, y, level]) => { const z = ground(x, y); return Number.isFinite(z) && Math.abs(z - level) < FLUSH ? z : level; });
  return new Line(out.map(([x, y], i) => {
    // A step in the planks is no step in a rail.
    let sum = 0, n = 0;
    for (let j = i - 3; j <= i + 3; j++) if (high[j] !== undefined) { sum += high[j]; n++; }
    return [x, y, sum / n];
  }));
}
// How far along a line the nearest point to a place is.
function nearest(line, [x, y]) {
  let best = 0, least = Infinity;
  for (let i = 1; i < line.points.length; i++) {
    const [a, b] = [line.points[i - 1], line.points[i]], u = b[0] - a[0], v = b[1] - a[1], k = Math.max(0, min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v)));
    const d = hypot(a[0] + k * u - x, a[1] + k * v - y);
    if (d < least) { least = d; best = line.arc[i - 1] + k * (line.arc[i] - line.arc[i - 1]); }
  }
  return best;
}
const FRONT = [-469.8, -424]; // where the pilot stands on record, beside the depot
const COVE = [-1019, 2506]; // where it stops on the trestle at Smith Cove
export const STAND = 22; // metres short of it that will do. The road ends soon after it

// The cars as the fleet has them, from the engine back: [model, length, from its middle to a truck, the gap before it].
export const cars = ["tender-np", "baggage", "coach", "coach"].map((name) => { const { long, base, gap = 0.7 } = rolling[name]; return [name, long, base / 2, gap]; });
// For the reckoning they are four of one length.
const long = cars.reduce((sum, [, l, , gap]) => sum + l + gap, 0), gap = 0.7;

const coal = { name: "coal", heat: 21000, bed: 110, charge: 11, catches: 40, word: "shovelful", smoke: 1 };
export const spec = {
  key: "express", name: "Northern Pacific", type: "4-4-0 with a tender",
  bore: 17 * inch, stroke: 24 * inch, drivers: 30 * inch,
  mass: 37500, adhesive: 26000, braked: 26000, length: 10.2, wet: [],
  pressure: 140 * psi, grate: 1.5, boiler: 3000, tank: 2800 * gallon, fuelLoad: 5000, fuel: coal,
  feeds: [
    { kind: "injector", name: "Right injector", key: "", rate: 1.7 },
    { kind: "injector", name: "Left injector", key: "", rate: 1.7 },
  ],
  brake: "Hand wheel to the tender", tip: 2.2, ends: ["the depot", "Smith Cove"],
  cars: { kind: "coach", length: long / cars.length - gap, gap, trucks: [-5.4, 5.4], axles: [-1.1, 1.1], count: cars.length, mass: 21000, load: true },
  whistle: { pitch: 330, bore: 1.25 }, bell: 740,
  cloth: "#5a1d17",
  look: {
    gauge: 1.5, // she has no bunker: the coal lies behind her, and what a hand carries is drawn in expressParts.js
    floor: 1.45, back: 2.25, cab: [0.55, 3.0], half: 1.3, boiler: [2.13, 0.58, 7.0], smoke: 8.15, waist: 3.35, board: 1.68, boards: 8.2,
    door: [0.66, 1.2], windows: [[1.38, 1.98], [2.14, 2.76]], open: 0, hood: 0.5,
    stack: ["straight", 7.5, 4.35, 0.19, 0.27, 0.24], dome: [4.1, 0.31, 0.72], sand: [5.8, 0.24, 0.52], bell: 6.65, bell_size: 1.15, lamp: [7.9, 0.5, 0.26, 0.6],
    axles: [4.85, 2.6], main: 0, cylinder: 7.45, lead: [8.2, 6.6],
    rim: "red", cab_paint: "walnut", dome_paint: "jacket", cylinder_paint: "jacket", chest_paint: "black", lamp_paint: "black",
    letters: "N. P. R. R.", number: "N. P.|R. R.",
  },
};
// The road with where she stands on it: home beside the depot, and the cove at the other end.
export function laid(records, ground) {
  const line = road(records, ground), home = nearest(line, FRONT), cove = nearest(line, COVE), train = spec.length + spec.cars.count * (spec.cars.length + gap);
  return { line, home, cove, spec: { ...spec, front: home, limits: [home - train - 30, cove + 60] } };
}
// Where the whistle is wanted: two long and two short before the streets that cross on the level.
export const STREETS = [[-483, -262, "Seneca Street"], [-500, 190, "Bell Street"]];
