// The page of all photographs: what the build put into it, its groups, and how it cuts a photograph to a building.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { cut } from "../src/photographs/building.js";
import { groups } from "../src/photographs/sheet.js";
import { placeNames, takenFrom } from "../src/photographs/where.js";
import { loose, share } from "../src/photographs/years.js";
import { views } from "../src/survey/controls.js";
import { json } from "./kit/files.mjs";

const data = json("dist/survey/photographs.gz"), { photos, buildings, growth } = data;
assert.deepEqual(photos.map((p) => p.letter), views.map((q) => q.letter), "Every photograph of the walk, in its order");
for (const p of photos) {
  assert(existsSync(`dist/survey/sheet/${p.letter}.webp`), `No small picture of ${p.letter}: run python3 -m seattle.tools.contact_sheet`);
  assert(existsSync(`dist/survey/${p.j}.jpg`), p.letter);
  assert(p.title && p.date && p.why, `${p.letter} has no date or no reason for it`);
  assert(p.best >= 1859 && p.best < 1904, `${p.letter} is outside the timeline`);
  assert(placeNames.includes(p.place), `${p.letter} was taken in no part of town`);
}
// Each photograph is in one group.
for (const by of ["", "place", "precision"]) assert.deepEqual(groups(photos, by).flatMap(([, list]) => list.map((p) => p.letter)).sort(), photos.map((p) => p.letter).sort());
// Titles that begin with the place of the camera agree with the group.
for (const [hill, place] of [["Beacon Hill ·", "Beacon Hill"], ["First Hill ·", "First Hill"], ["Denny Hill ·", "Pike Street and Denny Hill"]])
  for (const p of photos.filter((p) => p.title.startsWith(hill))) assert.equal(p.place, place, `${p.letter}: ${p.title}`);
assert.equal(takenFrom([-303, -211]), "Front and Second Street");

const known = new Map(buildings.map((b) => [b.id, b]));
assert.equal(known.size, buildings.length);
assert(data.first.length > 4 && data.first.every((id) => known.has(id)));
for (const b of buildings) {
  assert(b.name && b.life.length > 1 && b.seen.length, b.id);
  assert.equal(new Set(b.seen.map(([i]) => i)).size, b.seen.length, `${b.id} is in a photograph twice`);
  for (const [i, l, t, r, bottom] of b.seen) {
    assert(photos[i] && l < r && t < bottom, `${b.id} has no box in ${photos[i]?.letter}`);
    // The photograph always covers the frame, and the building is in it.
    const w = 300, k = 230, { wide, high, x, y } = cut([l, t, r, bottom].map((v) => v / 1000), photos[i].aspect, w, k);
    assert(x <= 0.01 && y <= 0.01 && x + wide >= w - 0.01 && y + high >= k - 0.01, `${b.id} in ${photos[i].letter} leaves an empty edge`);
    const middle = [x + (wide * (l + r)) / 2000, y + (high * (t + bottom)) / 2000];
    assert(middle[0] >= 0 && middle[0] <= w && middle[1] >= 0 && middle[1] <= k, `${b.id} is outside its picture from ${photos[i].letter}`);
  }
}
assert(known.get("S370").seen.length > 20, "The university shows from all over town");
assert(growth.length === 91 && growth[0] < 100 && growth.at(-1) > 10000, "The town grows");
assert.equal(share(1859), 0);
assert.equal(share(1904), 1);
assert.equal(share(null, 1904), 1);
assert(loose({ taken: [1880, 1885] }) && loose({ taken: [null, 1885] }) && loose({}) && !loose({ taken: [1880, 1881] }));

const page = readFileSync("dist/photographs.html", "utf8"), sources = ["index", "sheet", "timeline", "building", "parts"].map((f) => readFileSync(`src/photographs/${f}.js`, "utf8"));
for (const [, id] of sources.join("").matchAll(/getElementById\("(\w+)"\)/g)) assert(page.includes(`id="${id}"`), `photographs.html has no ${id}`);
assert(/data-photographs="survey\/photographs\.gz\?v=/.test(page) && /src="photographs\.js\?v=/.test(page));
assert(!readFileSync("dist/photographs.js", "utf8").includes("WebGLRenderer"), "The page does not carry three.js");
assert(readFileSync("dist/index.html", "utf8").includes('href="photographs.html"'), "The walk leads to the page");
console.log(photos.length, "photographs and", buildings.length, "buildings on their page");
