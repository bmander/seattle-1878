// The framings of the photographs: every letter and mark in the data exists, and each frame is used.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { views } from "../src/survey/controls.js";
import { FRAMINGS, GROVE, SITES, SUBJECTS, markFraming, siteFraming, siteShown, subjectFraming } from "../src/survey/framings.js";

const json = (path) => JSON.parse(readFileSync(path));
const photo = new Map(views.map((q) => [q.letter, q]));
const has = (letter, i) => photo.get(letter)?.marks.some((m) => m.i === i);
const good = (frame, name) => assert(frame.length === 3 && frame.every(Number.isFinite) && frame[2] >= 1 && frame[0] >= 0 && frame[0] <= 1 && frame[1] >= 0 && frame[1] <= 1, `${name}: ${frame}`);

const seen = new Set();
for (const { marks, at } of FRAMINGS) {
  for (const i of marks) assert(views.some((q) => has(q.letter, i)), `No photograph has mark ${i}`);
  for (const letter of Object.keys(at)) {
    const shown = marks.filter((i) => has(letter, i));
    assert(shown.length, `${letter} has none of the marks ${marks}`);
    for (const i of shown) {
      assert(!seen.has(letter + i), `${letter} has two framings for mark ${i}`);
      seen.add(letter + i);
    }
  }
}
// A group with a fallback ends the search, so its marks may not come again.
for (const [n, { marks, other }] of FRAMINGS.entries())
  if (other) for (const later of FRAMINGS.slice(n + 1)) assert(!later.marks.some((i) => marks.includes(i)), `Marks ${marks} come again`);
for (const q of views) for (const m of q.marks) {
  const frame = markFraming(q, m);
  if (frame) good(frame, `${q.letter}, mark ${m.i}`);
}

const chimney = json("public/survey/chimney.json").views, roofs = json("public/survey/main-roofs.json").views;
assert.deepEqual(Object.keys(SUBJECTS.stack.at), Object.keys(chimney));
assert.deepEqual(Object.keys(SUBJECTS.roofs.at), Object.keys(roofs));
for (const [name, { at }] of Object.entries(SUBJECTS)) for (const letter of Object.keys(at)) {
  assert(photo.has(letter), `${name}: no photograph ${letter}`);
  good(subjectFraming(name, photo.get(letter), chimney[letter]), `${name} in ${letter}`);
}
good(GROVE, "The grove");

const { inventory } = JSON.parse(gunzipSync(readFileSync("public/coast/index.gz")));
for (const [id, at] of Object.entries(SITES)) {
  const site = inventory.find((s) => s.id === id);
  for (const letter of Object.keys(at)) assert(photo.has(letter) && siteShown(site, letter), `${id} is not shown in ${letter}`);
}
let sites = 0;
for (const site of inventory) for (const q of views) if (siteShown(site, q.letter)) {
  good(siteFraming(site, q), `${site.id} in ${q.letter}`);
  sites++;
}
console.log(`${seen.size} framings of marks, ${Object.keys(SUBJECTS).length} named subjects and ${sites} views of buildings without marks.`);
