// The Seattle Cemetery: one can walk there in 1878, its graves lie on the block of the map and
// come year by year, and the houses and streets around stay off it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { opened } from "../src/first/woods.js";
import { chanceFrom } from "../src/later/build.js";
import { frame } from "../src/later/plan.js";
import { inside } from "../src/outskirts.js";
import { span } from "../src/time.js";
import { town1878 } from "./town1878.mjs";
import "./kit/page.mjs";

const { layout } = await import("../src/later/landmarks/cemetery.js");
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const [record] = json("data/later/records/landmarks-cemeteries.json"), ground = json("data/later/ground/cleared.json");
const ring = (id) => { const o = ground.find((r) => r.id === id).outline; return o.flatMap((x, i) => (i % 2 ? [] : [[x, o[i + 1]]])); };
const block = ring("C-seattle-cemetery"), life = span(record), q = frame(record);
assert.deepEqual(ring("C-denny-park"), block, "The park is the block of the cemetery");
assert.deepEqual(span(ground.find((r) => r.id === "C-seattle-cemetery")), life, "The ground and the graves have the same years");
assert.deepEqual(ground.find((r) => r.id === "C-seattle-cemetery").used, json("data/glover/ground_town.json").cleared.at(-1).flat(), "The part in use is the clearing of the walk");
assert.equal(span(ground.find((r) => r.id === "C-denny-park"))[0], life[1], "The park begins when the graves are gone");

const { graves, fenced } = layout({ rand: chanceFrom(record.id), w: q.w, d: q.d, life }), place = (u, v) => [q.x + u * q.c - v * q.s, q.y + u * q.s + v * q.c];
const by = (year) => graves.filter((g) => g.year <= year).length;
assert(graves.length === 221 && by(life[0]) === 20 && by(1878.33) > 90 && by(1878.33) < 160 && by(life[1] - 0.5) === 221, `${by(1878.33)} graves in May 1878`);
assert(graves.every(({ u, v }) => inside(...place(u, v), block) && inside(...place(u + 2.4, v), block)), "A grave outside the block");
for (const [i, a] of graves.entries()) for (const b of graves.slice(i + 1)) assert(Math.abs(a.u - b.u) > 2.3 || Math.abs(a.v - b.v) > 0.8, "Two graves in one place");
assert(fenced.length === 8);

// From Fourth and Cedar to the end of the lane, past no grave.
const { city, town } = town1878(), road = (name) => city.outskirts.roads.find((r) => r.name === name).points;
const line = [...road("Road to the cemetery"), ...road("Cemetery lane").slice(1)];
let [x, y] = line[0], metres = 0;
for (const [a, b] of line.slice(1)) {
  const far = Math.hypot(a - x, b - y);
  assert(town.clear(x, y, a, b), `The way is closed between ${[x, y]} and ${[a, b]}`);
  metres += far;
  [x, y] = [a, b];
}
for (const [a, b] of line.slice(1)) assert(opened(a, b) <= 1864.5, `Woods on the road at ${[a, b]}`);
const lane = road("Cemetery lane");
for (const { u, v } of graves) for (let i = 1; i < lane.length; i++) for (let t = 0; t <= 1; t += 0.05) {
  const [p, r] = [lane[i - 1], lane[i]], [a, b] = place(u + 1.2, v);
  assert(Math.hypot(p[0] + (r[0] - p[0]) * t - a, p[1] + (r[1] - p[1]) * t - b) > 2, "A grave in the lane");
}
// Of what was built later, no house and no street lies on the block, but for two small sheds of the maps.
const on = json("data/later/records/lake-union.json").filter((r) => r.at && !r.x && inside(...r.at, block)).map((r) => r.id);
assert.deepEqual(on, ["LU0781", "LU0782"]);
for (const r of json("data/later/ground/streets.json")) for (let i = 1; i < r.line.length; i++) for (let t = 0; t <= 1; t += 0.02)
  assert(!inside(r.line[i - 1][0] + (r.line[i][0] - r.line[i - 1][0]) * t, r.line[i - 1][1] + (r.line[i][1] - r.line[i - 1][1]) * t, block), r.id + " crosses the cemetery");
console.log(`Verified ${graves.length} graves, ${by(1878.33)} of them in May 1878, and ${Math.round(metres)} m of road to them.`);
