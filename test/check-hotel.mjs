// Tests of the lobby and the dining hall of the Hotel Denny as places: the way on foot from
// Third Avenue over the porch into every corner and up the stairs, and the model.
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import * as T from "three";
import { beacon } from "../src/beacon.js";
import { extend } from "../src/city.js";
import { nearRelief } from "../src/horizon.js";
import * as hall from "../src/hotel/hallPlan.js";
import { distance, floors, hotelFloors, lines, solids, within } from "../src/hotel/hotelFloors.js";
import { arch, back, columns, desk, door, ends, FLOOR, front, GONE, inside, lanterns, levels, outside, porch, rear, SITE, START, UP, west } from "../src/hotel/hotelPlan.js";
import { base } from "../src/later/ground/base.js";
import { pack } from "../src/later/ground/bake.js";
import { unpack } from "../src/later/ground/pack.js";
import { plan as draw } from "../src/later/ground/plan.js";
import { walk } from "../src/later/ground/walk.js";
import { gather, modelNames } from "../src/later/bundle.mjs";
import { outland } from "../src/outland.js";
import { decode } from "../src/scene.js";
import { makeTerrain } from "../src/terrain.js";

const { abs, hypot, min, round } = Math, YEAR = 1893;
const pen = new Proxy({}, { get: (o, k) => o[k] ?? (k === "measureText" ? () => ({ width: 40, actualBoundingBoxAscent: 1, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 1 }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }) : () => pen), set: () => true });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => pen }) };

// --- The ground, the streets and the hotel of 1893, as the walk has them.
const gz = (p) => { const d = fs.readFileSync(p); return new Uint8Array(d[0] === 31 ? zlib.gunzipSync(d) : d); };
const bytes = gz("public/grounds.bin"), meta = JSON.parse(new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(10)))), scene = new T.Scene();
decode(bytes, meta, scene, new T.MeshBasicMaterial());
const city = JSON.parse(new TextDecoder().decode(gz("public/coast/index.gz"))), slope = beacon(gz("public/distance/beacon.gz"), new T.Scene(), "").ground;
const old = extend(Object.assign(makeTerrain(scene.getObjectByName("land"), meta.trees), { outland: outland(nearRelief(gz("public/distance/shore.gz"), city), slope, city) }), city);
const { records } = unpack(new Uint8Array(zlib.gunzipSync(pack(".")))), ground = base(old, city), plan = draw(records, ground);
const streets = walk(old, plan, ground, () => YEAR);
const { createLater } = await import("../src/later/index.js");
const viewer = { scene: new T.Scene(), far: new T.Scene(), material: { uniforms: { visibility: { value: 0 }, seaPass: { value: 0 } } } };
const near = gather("data/later/records/", modelNames()).records.filter(({ at }) => at && hypot(at[0] - SITE.at[0], at[1] - SITE.at[1]) < 110);
const record = near.find(({ id }) => id === SITE.record);
assert.deepEqual([record.at, record.turn, record.floor + UP], [SITE.at, SITE.turn, FLOOR], "The lobby lies where the record is");
assert.deepEqual([START, GONE], [record.start ?? 1890.5, record.end ?? 1893.5]);
const later = await createLater({ viewer, city, terrain: old, when: { now: YEAR, on: () => () => {} }, records: near, under: (x, y, year) => plan.top(x, y, year)?.z });
await later.ready;
const pose = { x: 0, y: 0, z: 0 };
let open = true;
const world = hotelFloors(pose, () => open).extend(later.extend(streets));

// Everywhere one gets by steps of 15 cm from a place, as [x, y, z] from the lobby floor. Behind
// the lobby only what lies about the dining hall counts, so that one gets there through its door.
const G = 0.15, box = [-45, 45, -42, 37];
function reach([x, y, z]) {
  const seen = new Set(), queue = [], add = (i, j, h) => { const k = `${i},${j},${round((h - FLOOR) / 1.6)}`; if (!seen.has(k)) { seen.add(k); queue.push([i, j, h]); } };
  add(round(x / G), round(y / G), z);
  for (const [i, j, h] of queue)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const s = (i + a) * G, l = (j + b) * G;
      if (s < box[0] || s > box[1] || l < box[2] || l > box[3] || (l > 12 && (s < -17 || s > 13))) continue;
      pose.z = h;
      const [p, q] = outside(i * G, j * G), [X, Y] = outside(s, l);
      if (world.clear(p, q, X, Y)) add(i + a, j + b, world.height(X, Y));
    }
  return queue.map(([i, j, h]) => [i * G, j * G, h - FLOOR]);
}
const gap = (list, [x, y, z]) => list.reduce((least, [a, b, c]) => (abs(c - z) < 0.3 ? min(least, hypot(a - x, b - y)) : least), 99);
{
  // From the drive before the porch.
  const from = [porch.x[0] + 3.4, porch.y[0] - 2], list = reach([...from, streets.height(...outside(...from))]);
  const places = {
    drive: [from[0], from[1], -UP], hall: [2.5, 2, 0], "west fireplace": [west + 1.2, -3, 0], "east fireplace": [2 * 2.55 - west - 1.2, -3, 0],
    "west end": [ends[0] + 1, 2, 0], "east end": [ends[1] - 1, 2, 0], hearth: [2.6, 5.2, 0], desk: [9, desk.y - 0.6, 0], "dining room door": [5.6, back - 1, 0],
    "dining hall": [hall.mid, 20, 0], "its mantel": [hall.mid, 10.6, 0], "its north mantel": [hall.mid, hall.north - 1.4, 0], "its northwest corner": [hall.mid - 4, hall.north - 1, 0], "its northeast corner": [hall.mid + 4, hall.north - 1, 0],
    "its southwest corner": [hall.mid - 4.2, 10, 0], annex: [-8, 21, 0], "west end of the annex": [hall.annex.x[0] + 0.8, 24.6, 0],
    "first landing": [-0.7, 7.6, levels[0]], balcony: [2.5, 6.2, levels[1]], "second landing": [5.7, 7.6, levels[2]],
  };
  for (const [name, p] of Object.entries(places)) assert(gap(list, p) < 0.5, `No way on foot to the ${name}, only to ${gap(list, p).toFixed(2)} m`);
  // One stays on the floors that are built.
  for (const [x, y, z] of list) {
    assert(z < levels[2] + 0.05, `Above the second landing at ${[x, y, z]}`);
    if (y > front && y < back && x > ends[0] && x < ends[1]) assert(z > -0.05, `Below the floor at ${[x, y, z]}`);
    if (y > hall.south + 0.3 && x > -17 && x < 13 && z > -2) assert(hall.inHall(x, y) && abs(z) < 0.01, `Out of the dining hall at ${[x, y, z]}`);
    else if (y > 4.2 && z > -0.05) assert(x < desk.piers[0] + 0.1 || z > 1 || y > back - 0.2, `In the office at ${[x, y, z]}`);
    for (const [a, b] of columns) assert(z > 1 || hypot(x - a, y - b) > 0.3, `In a column at ${[x, y, z]}`);
  }
  const indoors = list.filter(([x, y, z]) => within(...outside(x, y), FLOOR + z + 1.6)), inner = indoors.length, dining = indoors.filter(([, y]) => y > hall.south).length;
  assert(inner - dining > 8000 && dining > 17000, `Only ${inner - dining} places in the lobby and ${dining} in the dining hall`);
  // The hill comes near enough to the street that one gets there from outside.
  const street = list.some(([x, y]) => (abs(x) > 40 || y < -41) && y < 12);
  assert(street, "No way from the drive to the streets");
  console.log(`Verified the walk through the hotel, ${inner - dining} places in the lobby, ${dining} in the dining hall and ${list.length - inner} around the porch`);
}
{
  const go = (a, b, z = 0) => { pose.z = FLOOR + z; return world.clear(...outside(...a), ...outside(...b)); };
  assert(go([2.5, door - 1.2], [2.5, door + 1.5]), "The door is open");
  assert(!go([0, door - 1], [0, door + 1.5]) && !go([-5.4, front + 1], [-5.4, front - 1]), "One walks through the front");
  assert(!go([9, 3], [9, 5]) && !go([1.8, 5.5], [1.8, 7]), "One walks through the desk or the hearth");
  assert(!go([5.7, 7], [5.7, 5.8], levels[2]), "Boards close the last flight");
  assert(!go([2.5, 6.2], [2.5, 5], levels[1]), "One falls from the balcony");
  // The door to the dining hall is open. Its walls, mantels and windows are not.
  const m = (rear.x[0] + rear.x[1]) / 2, y = hall.trusses[1];
  assert(go([m, back - 0.5], [m, hall.south + 0.6]) && go([m, hall.south + 0.6], [m, back - 0.5]), "The door to the dining hall is open");
  assert(go([hall.mid - hall.half + 0.5, 21], [hall.mid - hall.half - 1, 21]), "The annex is open");
  for (const [a, b] of [[[hall.mid + hall.half - 0.4, 14.2], [hall.mid + hall.half + 0.8, 14.2]], [[hall.mid - hall.half + 0.4, 14.2], [hall.mid - hall.half - 0.8, 14.2]], [[8, 11], [9, 10]], [[-2.8, 11], [-3.8, 10]], [[-2.8, 33], [-3.8, 34]], [[8, 33], [9, 34]], [[hall.mid + 2.6, hall.north - 0.4], [hall.mid + 2.6, hall.north + 0.8]], [[hall.mid, 10.4], [hall.mid, 9.4]], [[hall.mid + hall.half - 0.2, y - 0.6], [hall.mid + hall.half - 0.2, y + 0.6]]])
    assert(!go(a, b), `One walks through the dining hall's wall from ${a} to ${b}`);
  // Before the hotel is open there is only the hill.
  open = false;
  pose.z = FLOOR;
  assert.equal(world.height(...outside(2.5, 2)), later.extend(streets).height(...outside(2.5, 2)));
  open = true;
  assert.equal(distance(...outside(2.5, 0), FLOOR + 1.6), 0);
  assert.equal(distance(...outside(hall.mid, 25), FLOOR + 1.6), 0);
  const [p, q] = inside(...outside(3, -4));
  assert(hypot(p - 3, q + 4) < 1e-9);
}
{
  // The plan agrees with itself.
  for (const [a, b, c, d, z] of floors) assert(a < b && c < d && Number.isFinite(z), `Floor ${[a, b, c, d, z]}`);
  for (const s of solids) assert(s.length === 6 && s.every(Number.isFinite) && s[4] < s[5] && s[0] !== s[1] && s[2] !== s[3], `Solid ${s}`);
  for (const l of lines) assert(l.length === 6 && l.every(Number.isFinite) && l[4] < l[5], `Line ${l}`);
  for (const [x, y, z] of [...lanterns, ...hall.lanterns]) assert(within(...outside(x, y), FLOOR + z) && z > 0.3, `A lantern outside at ${[x, y, z]}`);
  // The hall leans on the map and on two photographs, so its parts must still meet.
  assert(hall.corners.length === 8 && hall.last < hall.north && hall.ridge > hall.truss.hole[0] && hall.annex.high > hall.opening[2] && hall.dormer.ridge < hall.ridge);
  for (const [i, list] of [...Object.entries(hall.windows), ...Object.entries(hall.doors)]) for (const [a, b, c, d] of list) assert(a > 0 && b < hall.long(+i) && a < b && c < d && d < hall.eave, `An opening beyond wall ${i}`);
  assert(columns.length === 6 && arch.sill > levels[1]);
}
{
  const { hotelModel } = await import("../src/hotel/hotelModel.js");
  const model = hotelModel(new T.Scene());
  let steps = 0;
  while (model.grow()) assert(++steps < 5000, "The model never ends");
  assert(model.ready);
  let faces = 0;
  model.group.traverse((o) => {
    const g = o.geometry;
    if (!g) return;
    faces += ((g.index?.count ?? g.attributes.position.count) / 3) * (o.count ?? 1);
    assert(g.attributes.position.array.every(Number.isFinite), `${o.name} has a hole in its numbers`);
  });
  assert(faces > 20000 && faces < 400000, `${faces} triangles`);
  console.log(`Verified the model of the lobby and the dining hall, ${Math.round(faces / 1000)} thousand triangles in ${steps} steps`);
}
