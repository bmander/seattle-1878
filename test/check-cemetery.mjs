// The Seattle Cemetery: it lies where the register of 1884 draws it, its graves are in their lots
// and come year by year, one can walk to them in 1878, and no later street or house stands there early.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { opened } from "../src/first/woods.js";
import { gather, modelNames } from "../src/later/bundle.mjs";
import { chanceFrom } from "../src/later/build.js";
import { frame } from "../src/later/plan.js";
import { inside } from "../src/outskirts.js";
import { span } from "../src/time.js";
import { town1878 } from "./town1878.mjs";
import "./kit/page.mjs";

const { SIDE, fromDrive, layout, lotAt, lots } = await import("../src/later/landmarks/cemetery.js");
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const [record, shed] = json("data/later/records/landmarks-cemeteries.json"), ground = json("data/later/ground/cleared.json"), streets = json("data/later/ground/streets.json");
const find = (id) => ground.find((r) => r.id === id), pairs = (o) => o.flatMap((x, i) => (i % 2 ? [] : [[x, o[i + 1]]]));
const cemetery = pairs(find("C-seattle-cemetery").outline), park = pairs(find("C-denny-park").outline), life = span(record), q = frame(record);
const place = (u, v) => [q.x + u * q.c - v * q.s, q.y + u * q.s + v * q.c], e = SIDE / 2;

const kept = gather(undefined, modelNames?.()).records.filter((r) => r.district === "landmarks-cemeteries");
assert.deepEqual(kept.map((r) => r.id), ["CM0001", "CM0002"], "A record is not drawn");

// The measures of the register, and its south fence on the centre line of Depot Street.
[[-e, -e], [e, -e], [e, e], [-e, e]].forEach((p, i) => assert(Math.hypot(place(...p)[0] - cemetery[i][0], place(...p)[1] - cemetery[i][1]) < 0.2, "The graves and the ground part"));
assert(Math.abs(SIDE - 466.62 * 0.3048) < 0.02);
const off = (r, [x, y]) => Math.min(...r.line.slice(1).map(([c, d], i) => { const [a, b] = r.line[i]; return Math.abs((c - a) * (y - b) - (d - b) * (x - a)) / Math.hypot(c - a, d - b); }));
const depot = streets.find((r) => r.id === "R-depot-5");
for (const p of cemetery.slice(0, 2)) assert(off(depot, p) < 2, `The south side is ${off(depot, p)} m from the middle of Depot Street`);
assert.deepEqual(find("C-denny-park").used, json("data/glover/ground_town.json").cleared.at(-1).flat(), "The part in use is the clearing of the walk");
for (const r of [find("C-seattle-cemetery"), shed]) assert.equal(span(r)[1], life[1], "All of it goes on one day");
assert.equal(span(find("C-denny-park"))[0], life[1], "The park begins when the graves are gone");

// The lots of the plat, by some of its numbers.
for (const [n, east, north] of [[1, 1, 1], [14, -1, 1], [15, -1, 1], [98, -1, 1], [99, -1, -1], [126, -1, -1], [183, -1, -1], [196, 1, -1]]) {
  const [u, v] = lotAt(n);
  assert(Math.sign(u) === east && Math.sign(v) === north && (n > 97 && n < 100 ? Math.abs(v) < 8 : true), "Lot " + n);
}
assert.deepEqual(new Set(Array.from({ length: 196 }, (_, i) => lotAt(i + 1).join())).size, 196);
const graves = layout({ rand: chanceFrom(record.id), life }), by = (year) => graves.filter((g) => g.year <= year).length;
assert.equal(graves.length, Object.values(lots).reduce((sum, [a, b = 0]) => sum + a + b, 0));
assert(graves.length === 209 && by(life[0]) === 20 && by(1878.33) > 90 && by(1878.33) < 150 && by(life[1] - 0.5) === 209, `${by(1878.33)} graves in May 1878`);
for (const g of graves) {
  const [u, v] = lotAt(g.lot);
  assert(Math.abs(g.u + 1.2 - u) < 3.6 && Math.abs(g.v - v) < 3.6, "A grave outside lot " + g.lot);
  assert(fromDrive(g.u + 1.2, g.v) > 2, "A grave in the drive at lot " + g.lot);
}
for (const [i, a] of graves.entries()) for (const b of graves.slice(i + 1)) assert(Math.abs(a.u - b.u) > 2.3 || Math.abs(a.v - b.v) > 0.8, "Two graves in one place");

// From Fourth and Cedar through the gate and around.
const { city, town } = town1878(), road = (name) => city.outskirts.roads.filter((r) => r.name.startsWith(name)).map((r) => r.points);
const [way] = road("Road to the cemetery"), lanes = road("Cemetery lane");
assert.equal(lanes.length, 3);
let metres = 0;
for (const line of [way, ...lanes]) for (let i = 1; i < line.length; i++) {
  assert(town.clear(...line[i - 1], ...line[i]), `The way is closed between ${line[i - 1]} and ${line[i]}`);
  if (line === way) metres += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
}
for (const [x, y] of [...way.slice(1), ...lanes.flat()]) assert(opened(x, y) <= 1864.5, `Woods on the road at ${[x, y]}`);
for (const g of graves) if (g.lot !== 60) assert(opened(...place(g.u, g.v)) <= Math.max(1864.5, g.year), "Woods on a grave of lot " + g.lot);

// While it lasts no street crosses it and no house stands on it. Then the park keeps the block.
const crosses = (r, ring) => r.line?.slice(1).some(([c, d], i) => Array.from({ length: 51 }, (_, k) => k / 50).some((t) => inside(r.line[i][0] + (c - r.line[i][0]) * t, r.line[i][1] + (d - r.line[i][1]) * t, ring)));
for (const r of streets) {
  if (crosses(r, cemetery)) assert(span(r)[0] >= life[1], r.id + " runs through the graves");
  assert(!crosses(r, park), r.id + " crosses the park");
}
const years = json("data/later/years.json");
for (const r of json("data/later/records/lake-union.json")) if (r.at && !r.x && inside(...r.at, cemetery)) assert((years[r.id]?.[0] ?? span(r)[0]) >= life[1], r.id + " stands among the graves");
console.log(`Verified ${graves.length} graves in ${Object.keys(lots).length} lots, ${by(1878.33)} of them in May 1878, and ${Math.round(metres)} m of road to them.`);
