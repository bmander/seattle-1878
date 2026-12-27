// Where the old maps and views show a building, for the Maps tab of its panel.
import assert from "node:assert/strict";
import { footprints } from "../src/footprints.js";
import { gather, modelNames } from "../src/later/bundle.mjs";
import { lives } from "../src/lives.js";
import { whole } from "../src/spare.js";
import { covered, cut, mapsOf, oldMaps, pixel } from "../src/survey/oldMaps.js";
import { check, finish, log } from "./kit/check.mjs";
import { json } from "./kit/files.mjs";

const data = json("dist/survey/maps.gz"), city = json("public/coast/index.gz"), { records } = gather("data/later/records/", modelNames());
lives.load(city);
const town = whole(footprints(city, records)), names = (id) => mapsOf(town.byId(id), data).map((f) => [f.map.id, f.when]);
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

await check("the views go through the corners that tie them", () => {
  const off = json("data/koch/ties.json").map(({ at, px }) => apart(pixel(data, "koch", at), px));
  // The plate of koch.py is a little stiff, so it passes some corners by.
  assert(Math.max(...off) < 60 && middle(off) < 6, `Koch: ${middle(off)} and at most ${Math.max(...off)} pixels`);
  // The university, and the front of the Occidental, as glover.py gives them.
  for (const [id, at, px] of [["glover", [0, 0], [5069, 3109]], ["glover", [-264, -616], [6889, 3583]], ["koch", [0, 0], [7260, 4798]], ["koch", [-264, -616], [8413, 5667]]])
    assert(apart(pixel(data, id, at), px) < 1.5, `${id} at ${at}: ${pixel(data, id, at)}`);
});
await check("the buildings found on a view lie near their place", () => {
  for (const [id, most] of [["glover", 60], ["koch", 80]]) {
    const off = Object.entries(data[id].known).filter(([name]) => town.byId(name)).map(([name, px]) => apart(pixel(data, id, town.byId(name).at), px));
    log(id, off.length, middle(off));
    assert(off.length > 800 && middle(off) < most, `${id}: ${off.length} buildings, ${middle(off)} pixels off`);
  }
});
await check("the ground of the plans", () => {
  // Pioneer Place is on all of them, the bay on none, and Fremont on the last alone.
  const of = (at) => ["1884", "1888", "1893", "1908"].filter((id) => covered(data.sheets, id, at));
  assert.deepEqual(of([-264, -616]), ["1884", "1888", "1893", "1908"]);
  assert.deepEqual(of([-2000, -600]), []);
  assert.deepEqual(of([0, 90000]), []);
  for (const { id, view } of oldMaps) assert(view || data.sheets[id].rows.every((row) => row.length % 2 === 0 && row.every((v, i) => !i || v > row[i - 1])), id);
});
await check("the maps of a building", () => {
  assert.deepEqual(names("S141"), [["glover", "own"], ["1884", "after"], ["1888", "after"], ["koch", "after"], ["1893", "after"], ["1908", "after"]]);
  assert.deepEqual(names("LP0001").slice(0, 3).map(([, when]) => when), ["before", "before", "before"]);
  assert.equal(mapsOf(town.byId("S141"), data)[0].known, true);
  let without = 0;
  for (const row of town.rows) {
    const list = mapsOf(row, data);
    without += !list.length;
    for (const found of list) if (found.map.view) for (const wider of [false, true]) {
      const { box: [x, y, w, h], ring } = cut(found, 1.6, wider), [across, down] = found.map.view;
      assert(x >= 0 && y >= 0 && x + w <= across && y + h <= down, `${row.id} is cut beyond ${found.map.id}`);
      assert(ring.every((v) => v >= -0.05 && v <= 1.05), `The ring around ${row.id} on ${found.map.id} is at ${ring}`);
    }
  }
  log(without, "of", town.rows.length, "buildings are on no map");
  assert(without < town.rows.length / 100, `${without} buildings are on no map`);
});
finish("Old maps");
