// The seasons: what grows is in May as it was painted, bare in January and dry in August, and
// no year that runs past makes the trees flicker.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { light } from "../src/daylight.js";
import { KINDS, calendar, foliage, season, seasonGLSL, sward, yearday } from "../src/season.js";
import { WALK, decimal, when } from "../src/time.js";

const on = (date) => yearday(decimal(date)), owns = [0, 0.25, 0.5, 0.75, 1];
assert.equal(Math.floor(yearday(WALK)), 120, "The walk is on the first of May");
assert.equal(Math.floor(on("1878-01-01")), 0);
assert(yearday(1893.5) < 365 && yearday(1861) >= 0);

for (const kind of KINDS) for (const own of owns) {
  const at = (date) => foliage(kind, on(date), own), what = `${kind} ${own}`;
  // The last days of April and the first of May are those in which the town was painted.
  for (const date of ["1878-05-01", "1889-05-01", "1890-05-02"]) {
    const { leaves, turned, bloom, age } = at(date);
    assert(leaves === 1 && turned === 0 && bloom === 0 && Math.abs(age) < 1e-9, `${what} is not as painted on ${date}`);
  }
  assert.equal(at("1878-07-15").leaves, 1, what);
  assert.equal(at("1878-01-15").leaves, calendar[kind].keep, `${what} in January`);
  assert.equal(at("1878-12-31").leaves, calendar[kind].keep, `${what} at the end of the year`);
  assert.equal(at("1878-08-20").turned, 0, `${what} turns too early`);
  assert(Array.from({ length: 60 }, (_, i) => foliage(kind, 270 + i, own)).some((q) => q.turned > 0.5 && q.leaves > 0.5), `${what} never shows its autumn`);
  assert(at("1878-10-25").leaves > 0.3, `${what} is bare too early`);
  // From one day to the next nothing jumps, nor at the turn of the year.
  for (let day = 0; day < 365; day++) {
    const a = foliage(kind, day, own), b = foliage(kind, (day + 1) % 365, own);
    assert(Math.abs(a.leaves - b.leaves) < 0.08, `The leaves of ${what} jump on day ${day}`);
    if (a.leaves || b.leaves) assert(Math.abs(a.turned - b.turned) < 0.08, `The colour of ${what} jumps on day ${day}`);
  }
}
assert(foliage("fruit", on("1878-04-12"), 0.5).bloom > 0.7 && foliage("maple", on("1878-04-12"), 0.5).bloom === 0, "Only the fruit trees bloom in April");

const may = sward(on("1878-05-01"));
assert(may.dry === 0 && may.dull === 0 && may.lush === 0, "The grass of May");
assert(sward(on("1878-08-25")).dry === 1 && sward(on("1878-12-25")).dry === 0);
assert(Math.abs(sward(364.99).dull - sward(0).dull) < 0.01, "The grass jumps at the new year");

// The number goes with the light to every shader, and rests on the evening of the walk.
assert.equal(light.season, season.uniforms.season);
const now = light.season.value;
when.set(WALK);
season.step();
assert.equal(now.y, 0, "The walk begins as it was painted");
when.set(decimal("1885-10-20"));
assert(season.step() && now.y === 1 && Math.floor(now.x) === Math.floor(on("1885-10-20")));
assert(!season.step(), "Nothing changes while the date stands");
assert(season.step(true) && now.y === 0, "Photographs keep the leaves of May");
season.step();

// A trip through the years. Count how often a maple loses its leaves within one second.
when.set(1860);
when.set(1893, { animate: true });
let last = 1, falls = [], t = 0;
for (let i = 0; i < 60 * 60 && when.now !== when.goal; i++, t += 1 / 60) {
  when.step(1 / 60);
  season.step();
  const shown = 1 + (foliage("maple", now.x).leaves - 1) * now.y;
  if (last >= 0.5 && shown < 0.5) falls.push(t);
  last = shown;
}
assert.equal(when.now, when.goal);
for (const from of falls) assert(falls.filter((f) => f >= from && f < from + 1).length <= 3, "The trees flicker");
when.set(WALK);

// Every kind has its line in the shader, and the plants of the bake carry marks it knows.
for (const kind of KINDS) assert(seasonGLSL.includes(`leaf=vec2(${calendar[kind].leaf.map((v) => v + ".").join(",")})`), kind);
assert.match(readFileSync("seattle/trees.py", "utf8"), new RegExp("KINDS = " + KINDS.map((k) => `'${k}'`).join(", ")));
const seen = {};
for (const name of readdirSync("public/coast").filter((f) => f.endsWith(".bin"))) {
  const bytes = gunzipSync(readFileSync("public/coast/" + name)), { parts } = JSON.parse(bytes.subarray(0, bytes.indexOf(10)));
  let at = bytes.indexOf(10) + 1;
  for (const { count: n, indices, owners } of parts) {
    for (let i = 0; i < n; i++) {
      const [k, mark, , w] = [6, 7, 8, 9].map((j) => bytes[at + j * n + i]), kind = k % 64;
      if (kind === 53) seen[KINDS[(w >> 3) & 3]] = (seen[KINDS[(w >> 3) & 3]] ?? 0) + 1;
      else if (kind >= 37 && kind <= 40 && mark) {
        assert(mark % 16 < 10, `Mark ${mark} in ${name}`);
        seen["m" + (mark % 16)] = (seen["m" + (mark % 16)] ?? 0) + 1;
      }
    }
    at += n * 10 + indices * 4 + (owners ? 2 * n : 0);
  }
}
for (const kind of [...KINDS, "m1", "m2", "m5", "m6"]) assert(seen[kind] > 50, `No ${kind} in the bake. Run python3 -m seattle.town.`);
console.log("Checked the calendars of", KINDS.length, "kinds of plants, the grass and", falls.length, "autumns of a trip through 33 years.");
