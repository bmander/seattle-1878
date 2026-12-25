// The routes of the street cars on the ground of a date, for the checks of src/streetcars/.
//   node test/streetcar-routes.mjs [year ...]    lists them with their grades and curves
import { bedOf, layRoute } from "../src/streetcars/route.js";
import { json } from "./kit/files.mjs";
import { laterGround } from "./kit/later.mjs";

export const { lines, cars } = json("data/later/streetcars.json");
export const tracks = new Map(json("data/later/ground/carlines.json").map((r) => [r.id, r]));

let made = null;
const ground = () => (made ??= laterGround());
export function heightOn(year) {
  const { town, plan } = ground();
  const bed = bedOf(plan, town.height);
  return (x, y) => bed(x, y, year);
}
export const routeOn = (id, year) => layRoute(lines.find((l) => l.id === id), tracks, year, heightOn(year));

if (process.argv[1]?.endsWith("streetcar-routes.mjs")) {
  for (const year of process.argv.slice(2).map(Number).concat(process.argv[2] ? [] : [1889.3, 1890.95, 1893])) for (const line of lines) {
    const route = routeOn(line.id, year);
    if (!route) { console.log(`${year} ${line.id}: not there`); continue; }
    let up = [0, 0], down = [0, 0], bend = [0, 0];
    for (let s = 5; s < route.length - 5; s++) {
      const g = route.grade(s), k = Math.abs(route.curve(s));
      if (g > up[0]) up = [g, s];
      if (g < down[0]) down = [g, s];
      if (k > bend[0]) bend = [k, s];
    }
    const say = ([g, s]) => `${(100 * g).toFixed(1)}% at ${s} m`;
    console.log(`${year} ${line.id}: ${Math.round(route.length)} m, steepest ${say(up)} and ${say(down)}, sharpest curve ${(1 / (bend[0] || 1e-9)).toFixed(0)} m at ${bend[1]} m`);
  }
}
