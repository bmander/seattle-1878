// The routes of the street cars on the ground of a date, for the checks of src/streetcars/.
//   node test/streetcar-routes.mjs [year ...]    lists them with their grades and curves
import fs from "node:fs";
import zlib from "node:zlib";
import * as T from "three";
import { beacon } from "../src/beacon.js";
import { extend } from "../src/city.js";
import { nearRelief } from "../src/horizon.js";
import { outland } from "../src/outland.js";
import { decode } from "../src/scene.js";
import { layRoute } from "../src/streetcars/route.js";
import { makeTerrain } from "../src/terrain.js";
import { base } from "../src/later/ground/base.js";
import { pack } from "../src/later/ground/bake.js";
import { unpack } from "../src/later/ground/pack.js";
import { plan as draw } from "../src/later/ground/plan.js";

const gunzip = (path) => {
  const data = fs.readFileSync(path);
  return new Uint8Array(data[0] === 31 ? zlib.gunzipSync(data) : data);
};
const read = (path) => JSON.parse(fs.readFileSync(path, "utf8"));
export const { lines, cars } = read("data/later/streetcars.json");
export const tracks = new Map(read("data/later/ground/carlines.json").map((r) => [r.id, r]));

let made = null;
function ground() {
  if (made) return made;
  const bytes = gunzip("public/grounds.bin"), meta = JSON.parse(new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(10)))), scene = new T.Scene();
  decode(bytes, meta, scene, new T.MeshBasicMaterial());
  const city = JSON.parse(new TextDecoder().decode(gunzip("public/coast/index.gz")));
  const slope = beacon(gunzip("public/distance/beacon.gz"), new T.Scene(), "").ground;
  const outer = outland(nearRelief(gunzip("public/distance/shore.gz"), city), slope, city);
  const town = extend(Object.assign(makeTerrain(scene.getObjectByName("land"), meta.trees), { outland: outer }), city);
  const { records } = unpack(new Uint8Array(zlib.gunzipSync(pack("."))));
  return (made = { town, plan: draw(records, base(town, city)) });
}
export function heightOn(year) {
  const { town, plan } = ground();
  return (x, y) => {
    const found = plan.top(x, y, year);
    if (found) return { z: found.z, paved: true };
    const z = town.height(x, y);
    return Number.isFinite(z) ? { z, paved: false } : null;
  };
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
