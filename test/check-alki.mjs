// Alki Point: its ground and its forest, its names, and the way there on foot from the town.
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import { BOUNDS, SHORE, marsh, point, trees } from "../src/alki/ground.js";
import { across, nearestCorner, region } from "../src/placeName.js";
import { felled } from "../src/clearing.js";
import { base, SEA } from "../src/later/ground/base.js";
import { pack } from "../src/later/ground/bake.js";
import { unpack } from "../src/later/ground/pack.js";
import { plan as draw } from "../src/later/ground/plan.js";
import { walk } from "../src/later/ground/walk.js";
import { town1878 } from "./town1878.mjs";

const { city, town } = town1878(), land = point(new Uint8Array(zlib.gunzipSync(fs.readFileSync("public/distance/alki.gz"))));
const at = (x, y) => town.outland.height(x, y) - SEA;
{
  // The high-water line of the survey parts the land from the bay.
  let wrong = 0;
  for (const [x, y] of SHORE) if (land.inside(x, y) && Math.abs(at(x, y)) > 1.6) wrong++;
  assert(wrong <= 2, `${wrong} points of the shore are far from high water`);
  for (const [x, y] of [[-6600, 520], [-7000, 560], [-6100, 480], [-7420, 200]]) assert(at(x, y) < -1.5, `${x}, ${y} is water`);
  for (const [x, y] of [[-7217, 466], [-6905, 368], [-6632, 337], [-7000, 335]]) assert(at(x, y) > 1.7 && town.valid(x, y), `One can stand at ${x}, ${y}`);
  // The two shoals that the coarse relief had are gone.
  for (const [x, y] of [[-3900, 1500], [-7600, -1200]]) assert(at(x, y) < -1, `A shoal at ${x}, ${y}`);
  // It joins the relief without a step.
  const [l, r, b, t] = BOUNDS;
  let step = 0;
  for (let y = b + 20; y < t; y += 20) step = Math.max(step, Math.abs(at(r - 0.5, y) - at(r + 0.5, y)));
  for (let x = l + 20; x < r; x += 20) step = Math.max(step, Math.abs(at(x, b - 0.5) - at(x, b + 0.5)));
  assert(step < 1.5, `A step of ${step.toFixed(2)} m at the edge`);
}
{
  const wood = trees(land), stand = (year) => wood.filter((t) => t[4] > year).length;
  for (const [x, y, z] of wood) assert(z > SEA + 1 && marsh(x, y) < 0.9, `A tree in the water at ${x}, ${y}`);
  assert(stand(1851.6) > stand(1854) && stand(1854) > stand(1875) && stand(1875) > stand(1900) && stand(1900) > 1500, "The forest goes back");
}
{
  assert.deepEqual([1851.9, 1878.33, 1894.5].map((year) => region({ x: -7200, y: 455 }, town, year)), ["Alki Point", "Alki Point", "Alki Point"]);
  assert.equal(across(-4500, 300, 1880), "Duwamish Head");
  assert.equal(across(-4500, 300, 1891), "West Seattle");
  assert.equal(across(-335, -590, 1891), null);
  assert.deepEqual(nearestCorner({ x: -7200, y: 455 }, 1878.33), { way: "7 km south-west of", name: "Pioneer Place" });
}

const { records } = unpack(new Uint8Array(zlib.gunzipSync(pack(".")))), ground = base(town, city), plan = draw(records, ground);
let year = 1903.45;
const world = walk(town, plan, ground, () => year), line = (id) => records.find((r) => r.id === id).line;
// Goes along a line in steps of half a metre and tells where one cannot.
function along(points) {
  let far = 0, z = null;
  const stops = [];
  for (let i = 1; i < points.length; i++) {
    const [[a, b], [c, d]] = [points[i - 1], points[i]], n = Math.ceil(Math.hypot(c - a, d - b) * 2);
    for (let k = 0; k < n; k++, far += 0.5) {
      const x = a + ((c - a) * k) / n, y = b + ((d - b) * k) / n, h = world.height(x, y);
      if (!world.valid(x, y) || (z !== null && Math.abs(h - z) > 0.6)) stops.push(`${x.toFixed(0)}, ${y.toFixed(0)}: ${world.valid(x, y) ? (h - z).toFixed(2) + " m" : "closed"}`);
      z = h;
    }
  }
  return { far, stops };
}
{
  // Over the flats by the bridge of 1902, along the shore, up to the town and down to the beach.
  const bridge = [...line("R-spokane-1"), ...line("R-spokane-2"), ...line("R-spokane-3").slice(1), ...line("R-spokane-4").slice(1)], road = line("R-alki-road");
  for (const [name, points] of [["Grant Street", line("R-grant-4").slice(0, 5).concat([[-1452, -3897]])], ["the bridge and the shore", bridge], ["the road to Alki", road]]) {
    const { far, stops } = along(points);
    console.log(`${name}: ${Math.round(far)} m, ${stops.length} stops${stops.length ? ": " + stops.slice(0, 6).join("; ") : ""}`);
    assert(stops.length === 0, `One is stopped on ${name}`);
  }
  assert(Math.hypot(road[0][0] + 4821, road[0][1] - 463) < 1, "The road begins at the end of Maple Street");
  // The bridge was not there the year before.
  year = 1901.5;
  assert(!world.valid(-3000, -2930), "No bridge in 1901");
  year = 1880;
  assert(felled(-6000, 336, year) === undefined || !world.surface(-6000, 336), "No road in 1880");
}
console.log("Verified the ground, the forest and the names of Alki Point, and the way there on foot in 1903.");
