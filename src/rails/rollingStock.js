import { wharfCars } from "../later/fleet/king-street-cars.js";
import { dockCars } from "../later/fleet/ocean-dock-cars.js";
import { rolling, under } from "../later/fleet/rolling.js";
import { specs } from "./engineSpecs.js";
// What a car of the later years is to an engine that pulls it: how long, and how heavy. The
// lengths are those of the drawings in src/later/fleet. The weights are estimates by
// kind for the wooden cars of the eighties: a box car or a flat of those years weighed ten or eleven
// tons and was marked for twelve to fifteen, a coach some twenty, a car of the narrow gauge about half as much.
const drawn = { ...rolling, ...wharfCars(under), ...dockCars(under) };

// Empty and full, in tonnes. A kind with one weight only takes no freight that one could unload.
const kinds = {
  box: [11, 25], stock: [10.5, 22], gondola: [10, 24], flat: [8.5, 23], tank: [12.5, 29], logs: [6, 24],
  coach: [21], combine: [20.5], baggage: [19], mail: [27], caboose: [10],
  narrowBox: [6, 15], narrowFlat: [4.8, 13], narrowCoal: [5.2, 14.5], narrowCoach: [9.5], narrowCaboose: [6.5],
};
const kindOf = {
  coach: "coach", "coach-slse": "coach", "coach-dd": "coach", "combine-slse": "combine", baggage: "baggage", "baggage-dd": "baggage", "mail-dd": "mail",
  caboose: "caboose", "coach-narrow": "narrowCoach", "caboose-narrow": "narrowCaboose",
  "box-slse": "box", "box-np": "box", "box-plain": "box", "box-narrow": "narrowBox", "gondola-slse": "gondola", "coal-narrow": "narrowCoal",
  flat: "flat", "flat-lumber": "flat", "flat-logs": "flat", "flat-goods": "flat", "flat-narrow": "narrowFlat", "log-trucks": "logs", "np-stock": "stock", "cps-dock-tank": "tank",
};
const GAP = 0.7; // metres between two cars, where the drawing does not say otherwise
// The tank cars are drawn shut, and stand on the dock among the laden ones. So they count as full.
const full = (name, o) => !!o.load || ["coal-narrow", "log-trucks", "cps-dock-tank"].includes(name);

const made = new Map();
// The figures of one model by its name, or null where that is nothing on rails. Metres and kilograms. tare is
// the car empty, laden the same car full, and mass what she weighs as she is drawn. Of a box car with its
// door shut nobody knows what is in it. It counts as empty.
export function stock(name) {
  if (!made.has(name)) made.set(name, figures(name));
  return made.get(name);
}
function figures(name) {
  const o = Object.hasOwn(drawn, name) ? drawn[name] : null;
  if (!o) return null;
  const size = { name, long: o.long, base: o.base, gap: o.gap ?? GAP, gauge: o.gauge, engine: false, tender: false, loadable: false };
  const engine = Object.values(specs).find((spec) => spec.model === name), hauled = Object.values(specs).find((spec) => spec.tender?.model === name)?.tender;
  if (engine) return { ...size, engine: true, tare: engine.mass - engine.boiler, laden: engine.mass, mass: engine.mass };
  if (hauled) return { ...size, tender: true, tare: hauled.tare, laden: hauled.mass, mass: hauled.mass };
  const [empty, most] = kinds[kindOf[name] ?? "box"].map((t) => t * 1000), laden = most ?? empty;
  return { ...size, loadable: !!most, tare: empty, laden, mass: full(name, o) ? laden : empty };
}
// All names that run on rails.
export const stocked = Object.keys(drawn);
