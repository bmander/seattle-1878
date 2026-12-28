// What one points at in a photograph, the footprints of the map, and where one stands to see a building.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { approach, during } from "../src/approach.js";
import { country, waters } from "../src/atlas/names.js";
import { gridUp, northUp, toScene } from "../src/coords.js";
import { footprints, stands, wharves } from "../src/footprints.js";
import { lives } from "../src/lives.js";
import { inside } from "../src/outskirts.js";
import { prominent } from "../src/places.js";
import { whole } from "../src/spare.js";
import { gather, modelNames } from "../src/later/bundle.mjs";
import { loadSightings, sightingsOf } from "../src/survey/sightings.js";
import { views } from "../src/survey/controls.js";
import { projectPoint } from "../src/survey/photoGeometry.js";
import { farByte, pointAt, unpackPixels } from "../src/survey/pointing.js";
import { edges } from "../src/survey/silhouette.js";
import { WALK } from "../src/time.js";
import { headed, json, read } from "./kit/files.mjs";

{
  // Six by four pixels, with a house of 2 × 2 in the middle, 100 m away, before a sky.
  const wide = 6, high = 4, low = new Uint8Array(24), far = new Uint8Array(24);
  for (const k of [8, 9, 14, 15]) (low[k] = 1), (far[k] = farByte(100));
  const print = unpackPixels(Buffer.concat([Buffer.from(JSON.stringify({ wide, high, names: ["S1"] }) + "\n"), low, new Uint8Array(24), far]));
  assert.equal(print.at(0.42, 0.4).id, "S1");
  assert(Math.abs(print.at(0.42, 0.4).far / 100 - 1) < 0.03, "A distance keeps to a few hundredths");
  assert.deepEqual(print.at(0.05, 0.4), { id: null, far: 0 });
  assert.equal(print.at(0.05, 0.4, 2).id, "S1", "A near miss still counts");
  assert.equal(print.at(1.2, 0.4), null);
  assert.deepEqual(print.shape("S1").box, [2 / 6, 1 / 4, 4 / 6, 3 / 4]);
  assert.equal(print.shape("S2"), null);
  assert.throws(() => unpackPixels(Buffer.from('{"wide":2,"high":2,"names":[]}\n')));
  // A ring of pixels gives its outer edge alone.
  const cells = new Uint8Array(100);
  for (let y = 1; y < 9; y++) for (let x = 1; x < 9; x++) cells[y * 10 + x] = x < 3 || x > 6 || y < 3 || y > 6 ? 1 : 0;
  assert.equal(edges({ cells, left: 0, top: 0, across: 10, down: 10, wide: 10, high: 10 }).length, 1);
  const q = views[0], ahead = pointAt(q, 0.5, 0.5, 10);
  assert(Math.abs(Math.hypot(...ahead.map((v, i) => v - q.cam[i])) - 10) < 0.01, "The middle of a scan lies straight ahead");
  // A lens that was raised points below the middle of its scan.
  const raised = { ...q, centre: [0.5, 0.75] }, mark = projectPoint(raised, pointAt(raised, 0.3, 0.2, 40));
  assert(Math.hypot(mark[0] - 0.3, mark[1] - 0.2) < 1e-9, "The way to a mark and back");
  assert.deepEqual(pointAt(raised, 0.5, 0.75, 10), ahead);
}
const city = json("public/coast/index.gz"), { records } = gather("data/later/records/", modelNames());
lives.load(city);
const town = whole(footprints(city, records));
{
  // Every photograph has its pixels, and they agree with the list of what it shows.
  loadSightings(json("dist/survey/sightings.gz"));
  let asked = 0, met = 0;
  for (const [i, { letter }] of views.entries()) {
    const print = unpackPixels(read(`dist/survey/seen/${letter}.gz`));
    assert(print.wide * print.high > 5e4, letter);
    for (const id of print.names) assert(town.byId(id), `${id} in ${letter} is no building`);
    const clear = new Set(print.names);
    for (const id of new Set(town.rows.map((r) => r.id))) {
      if (!sightingsOf(id).some((s) => s.i === i)) continue;
      asked++;
      met += clear.has(id);
    }
  }
  assert(met / asked > 0.97, `Only ${met} of ${asked} buildings in the list can be clicked`);
  console.log(met, "of", asked, "clear views can be clicked in", views.length, "photographs");
}
{
  // The ground of the map: north is up, and it knows land from water, from the town out to the far shores.
  const { bytes: packed, meta: parts } = headed("dist/survey/seen/ground.gz"), start = packed.indexOf(10) + 1;
  assert.equal(packed.length, start + parts.reduce((n, p) => n + 3 * p.wide * p.high, 0));
  assert(Math.hypot(...gridUp(northUp([-7060, 430])).map((v, i) => v - [-7060, 430][i])) < 1e-6);
  const sceneAt = (lat, lng) => { const p = toScene({ lat, lng, alt: 0 }); return [p.x, -p.z]; }, [a, b] = [sceneAt(47.6, -122.33), sceneAt(47.61, -122.33)].map(northUp);
  assert(Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(b[1] - a[1] - 1112) < 1, "North is up");
  let at = start;
  for (const part of parts) (part.at = at), (at += 3 * part.wide * part.high);
  // The share of land at a place, and how much of the water there is flats, from 0 to 15.
  const square = (place) => {
    const [east, north] = northUp(place);
    for (const { x, y, wide, high, step, at } of [...parts].reverse()) {
      const i = Math.floor((east - x) / step), j = Math.floor((y + high * step - north) / step), k = at + j * wide + i;
      if (i >= 0 && j >= 0 && i < wide && j < high) return [packed[k] / 255, packed[k + 2 * wide * high] >> 4];
    }
  };
  for (const { name, at } of country) assert.equal(square(at)[0], 1, `${name} lies in the water`);
  for (const [name, ...at] of [["Seattle", 47.6019, -122.3325], ["the farm at Alki", 47.5775, -122.412], ["Bainbridge Island", 47.65, -122.54], ["Mercer Island", 47.565, -122.227]])
    assert.equal(square(sceneAt(...at))[0], 1, `${name} lies in the water`);
  for (const { name, at } of waters.filter(({ name }) => !/River/.test(name))) assert.equal(square(at)[0], 0, `${name} is dry`);
  // In Lake Washington the close relief ends and the coarse one begins, at x 10000. No bar may show there.
  for (let x = 9750; x < 10100; x += 8) for (let y = 300; y < 2600; y += 50) assert.equal(square([x, y])[0], 0, `Land in Lake Washington at ${x}, ${y}`);
  assert(square([-2500, -2000])[1] > 8 && square([-790, -120])[1] === 0, "The tide flats show, and the bay is deep");
  assert.equal(new Set(town.rows.map((r) => r.id)).size, town.rows.length, "An id stands for one building");
  for (const id of prominent) assert(town.byId(id)?.named, `${id} has no name for the map`);
  const hotel = town.byId("S141");
  assert.equal(town.at(hotel.shapes[0].reduce((s, p) => s + p[0] / 4, 0), hotel.shapes[0].reduce((s, p) => s + p[1] / 4, 0), WALK)?.id, "S141");
  assert(town.within(hotel.box, WALK).includes(hotel) && !town.within(hotel.box, 1890).includes(hotel));
  assert(wharves(city).every(({ shape, from, to }) => shape.length > 2 && shape.flat().every(Number.isFinite) && from < to));
}
{
  // A year in which it stood, as near as can be, and a place outdoors that looks at it.
  assert.equal(during({ from: 1870, to: 1880 }, 1875), 1875);
  assert.equal(during({ from: 1870, to: 1880 }, 1860), 1870.5);
  assert.equal(during({ from: 1870, to: 1880 }, 1890), 1879.5);
  const never = town.rows.filter((row) => !stands(row, during(row, WALK))).map((row) => row.id);
  assert.deepEqual(never, [], "Every building stood at some time");
  const roads = city.roads.map(([a, b]) => [a, b]);
  let n = 0;
  for (const row of town.rows.filter((_, i) => i % 23 === 0)) {
    const year = during(row, WALK);
    const place = approach(row, { town, roads, year, good: () => true });
    assert(place, "No place to see " + row.id);
    const { at: [x, y], look: [yaw], lens } = place;
    assert(!town.at(x, y, year), `One stands in a building to see ${row.id}`);
    assert(Math.abs(Math.atan2(row.at[1] - y, row.at[0] - x) - yaw) < 1e-9 && lens.least >= 58 && lens.least <= 84);
    n++;
  }
  assert.equal(approach(town.byId("S141"), { town, roads, year: WALK, good: () => false }), null);
  // Behind a house nobody stands when the other side is free.
  const box = (id, x) => ({ id, from: 0, to: 9999, at: [x, 0], box: [x - 5, -5, x + 5, 5], shapes: [[[x - 5, -5], [x + 5, -5], [x + 5, 5], [x - 5, 5]]] });
  const [a, b] = [box("a", 0), box("b", 12)], pair = { within: () => [a, b] };
  assert(approach(a, { town: pair, roads: [[[12, -50], [12, 50]]], year: 1, good: () => true }).at[0] < 12 && inside(1, 1, a.shapes[0]));
  console.log("Found where to stand for", n, "buildings");
}
{
  // The register has a page of its own, with every part that its script asks for.
  const page = readFileSync("dist/register.html", "utf8"), script = readFileSync("src/survey/register.js", "utf8");
  for (const [, id] of script.matchAll(/\$\("(\w+)"\)/g)) assert(page.includes(`id="${id}"`), `register.html has no ${id}`);
  const walk = readFileSync("dist/index.html", "utf8");
  for (const [, id] of ["index.js", "town.js"].map((f) => readFileSync("src/atlas/" + f, "utf8")).join("").matchAll(/\$\("(\w+)"\)/g))
    assert(walk.includes(`id="${id}"`), `index.html has no ${id}`);
  assert(existsSync("dist/survey/Seattle-1878.geojson"));
}
