// Looks for mistakes in data/later/fleet.json: lives, sources, berths in a wharf or in
// one another, things that stand in houses, and models that cannot be built.
//   node test/check-fleet.mjs
import { draw } from "../src/crew/fleet.js";
import { existsSync, readFileSync } from "node:fs";
import { lakeAt } from "../src/lakes.js";
import { model, models } from "../src/later/fleet/models.js";
import { foot, radians, setOut } from "../src/later/fleet/place.js";
import { alive, FIRE, FIRST, LAST, MAPPED, span, WALK } from "../src/time.js";
import { shop } from "../src/machinery/workshop.js";

const read = (path) => JSON.parse(readFileSync(new URL("../"+path, import.meta.url)));
const { fleet } = read("data/later/fleet.json"), wrong = [];
const say = (id, words) => wrong.push(id + ": " + words);
const known = Number.isFinite;

// Do two outlines cross, or does one hold the other? For any simple rings.
function inside([x, y], ring) {
  let odd = false;
  ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; if (b > y !== d > y && x < a + ((y - b) / (d - b)) * (c - a)) odd = !odd; });
  return odd;
}
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function meet(p, q) {
  if (inside(p[0], q) || inside(q[0], p)) return true;
  return p.some((a, i) => { const b = p[(i + 1) % p.length]; return q.some((c, j) => { const d = q[(j + 1) % q.length]; return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0; }); });
}
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);

// --- Records ---
const ids = new Set(), things = [];
for (const r of fleet) {
  if (ids.has(r.id)) say(r.id, "twice");
  ids.add(r.id);
  for (const key of ["built", "gone"]) {
    const [a, b] = r[key] ?? [];
    if (!r[key] || (!known(a) && !known(b))) say(r.id, "no date in " + key);
    if (known(a) && known(b) && a > b) say(r.id, key + " runs backwards");
  }
  const [start, end] = span(r);
  if (!(start < end)) say(r.id, "gone before it came");
  if (known(r.start) && (r.start < r.built[0] || r.start > r.built[1])) say(r.id, "start outside built");
  if (known(r.end) && known(r.gone[0]) && r.end < r.gone[0] && r.end < MAPPED && r.gone[0] - r.end > 0.01) say(r.id, "end before gone");
  if (known(r.end) && known(r.gone[1]) && r.end > r.gone[1] + 0.01) say(r.id, "end after gone");
  if (alive(r, WALK)) say(r.id, "stands in the walk of 1878, which has its own");
  if (!r.why || !r.sources?.length) say(r.id, "no reason or source");
  for (const key of ["place", "shape", "date"]) if (!r.evidence?.[key]) say(r.id, "no evidence for " + key);
  if ((r.evidence?.place === "guess" || r.evidence?.shape === "guess") && !r.guessed) say(r.id, "does not call its guess one");
  const names = r.cars ?? [r.model], bad = names.find((name) => !models.includes(name));
  if (bad) { say(r.id, "no model " + bad); continue; }
  const put = r.cars ? setOut(r, (name) => model(name).spec) : [{ name: r.model, at: r.at, turn: radians(r.turn) }];
  for (const { name, at, turn: way, level } of put) {
    if (!at.every(known) || !known(way)) say(r.id, "no place");
    const { spec } = model(name, r.spec);
    if (name === "boats") continue;
    // A paddler is as wide as its boxes.
    const wide = spec.beam + 2 * (spec.guard ?? 0) + (spec.wheel && !spec.wheel.stern ? 1 : 0);
    things.push({ r, spec, at, start, end, high: level > -50, ring: foot(at, way, spec.long - 0.4, wide - 0.3) });
  }
}

// --- Berths and streets ---
const together = (a, b) => Math.max(a.start, b.start, FIRST) < Math.min(a.end, b.end, LAST);
things.forEach((a, i) => {
  for (const b of things.slice(i + 1)) if (a.r !== b.r && together(a, b) && Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) < 120 && meet(a.ring, b.ring)) say(a.r.id, "lies in " + b.r.id);
});
for (const [year, from, to] of [[1888, 1880, FIRE], [1893, 1889.8, MAPPED]]) {
  // The wharf sheet of 1893 joins the town at a slant. Its docks lie where seattle/fits/fit_new_docks_1890.py puts them.
  const [cos, sin] = [Math.cos(radians(1.68)) * 0.971, Math.sin(radians(1.68)) * 0.971];
  const put = ([x, y]) => (year === 1893 && x > -720 && x < -512 && y > -640 && y < -390 ? [(x + 450) * cos - (y + 530) * sin - 450, (x + 450) * sin + (y + 530) * cos - 530] : [x, y]);
  const houses = read(`data/later/traced/${year}.json`).map((row) => ({ kind: row[0], ring: pairs(row[2]).map(put) }));
  // Trains on the coal trestle stand above the bunkers. Rings of kind s are often a
  // wharf's edge on the map, which the decks below give better.
  for (const t of things) if (!t.r.lake && !t.high && t.start < to && t.end > from) {
    const hit = houses.find(({ kind, ring }) => !(kind === "s" && t.spec.floats) && Math.hypot(ring[0][0] - t.at[0], ring[0][1] - t.at[1]) < 150 && meet(t.ring, ring));
    if (hit) say(t.r.id, `stands in a house of ${year} at ${hit.ring[0]}`);
  }
}
// The wharves and rails of the later ground, once they are there.
const part = (name) => existsSync(new URL(`../data/later/ground/${name}.json`, import.meta.url)) ? read(`data/later/ground/${name}.json`) : [];
const decks = part("waterfront").filter((q) => q.outline), rails = part("railways");
for (const d of decks) {
  const [start, end] = span(d), ring = pairs(d.outline);
  for (const t of things) if (t.spec.floats && together(t, { start, end }) && meet(t.ring, ring)) say(t.r.id, "lies in the deck " + d.id);
}
if (rails.length) for (const record of fleet) if (record.rail) {
  const { id, rail, line } = record;
  const q = rails.find((q) => q.id === rail);
  if (!q) { say(id, "no rail " + rail); continue; }
  if (!line.every(([x, y]) => q.line.some(([a, b]) => Math.hypot(a - x, b - y) < 0.2))) say(id, "does not follow its rail");
  if (span(record)[0] < span(q)[0] || Math.min(span(record)[1], LAST) > span(q)[1]) say(id, "stands on no rail in some of its years");
}
if (!decks.length || !rails.length) console.warn("Fleet: data/later/ground has no wharves or no rails yet, so berths and trains are not compared with them.");
const lake = lakeAt(read("data/grades.json").outskirts.lakes.waters);
for (const t of things) if (t.r.lake && !t.ring.every(([x, y]) => lake(x, y)?.name.toLowerCase().includes(t.r.lake))) say(t.r.id, "is not on its lake");

// --- Models ---
const LIMIT = { ships: 12000, wheels: 9000, coarse: 7500 };
let most = 0;
for (const name of models) {
  const { spec } = model(name);
  for (const fine of [true, false]) {
    const b = shop();
    try { spec.draw(b, name === "boats" ? { ...spec, boats: [[0, 0, 0]] } : spec, fine, () => {}); } catch (error) { say(name, error.message); continue; }
    const size = b.count / 3, limit = fine ? (spec.floats ? LIMIT.ships : LIMIT.wheels) : LIMIT.coarse;
    most = Math.max(most, size);
    if (size > limit) say(name, `${size} triangles`);
    if (b.pos.subarray(0, b.count * 3).some((x) => !known(x))) say(name, "a point without a place");
  }
  // As the crew hands it over.
  if (name !== "boats") {
    const made = draw({ name, fine: true }), points = made.position.length / 3;
    if (!points || made.normal.length !== 4 * points || made.look.length !== 4 * points || !made.sphere.every(Number.isFinite)) say(name, "is not whole for the page");
    for (const { text, at, right, up } of made.signs) if (![...at, ...right, ...up].every(Number.isFinite)) say(name, `no place for the words ${text}`);
  }
  if (!spec.look) if (name !== "boats" && name !== "scow") say(name, "does not say what it was drawn after");
}
// How much there is to draw, in the years of the maps.
const count = (year) => things.filter((t) => t.start <= year && year < t.end).length;
if (wrong.length) { console.error(wrong.join("\n")); process.exit(1); }
console.log(`Fleet: ${fleet.length} records, ${models.length} models of at most ${most} triangles. ` + [1865, 1875, 1884.6, 1888.3, 1890.95, 1893].map((y) => `${y}: ${count(y)}`).join(", "));
