// The years: dates and their words, whose each piece of the town is, and that the
// graphics card, picking and walking agree on what stands at a date.
import assert from "node:assert/strict";
import fs from "node:fs";
import { MeshBasicMaterial } from "three";
import { extend } from "../src/city.js";
import { photos, views } from "../src/survey/controls.js";
import { felling, lifeGLSL, lives, runs } from "../src/lives.js";
import { BEFORE, FRONTAGE } from "../src/mill.js";
import { slopeState } from "../src/beacon.js";
import { landmarks } from "../src/places.js";
import { FIRE, SUMMER as FIRST, LAST, MAPPED, WALK, alive, day, decimal, evening, events, lifeWords, month, span, taken, when, within } from "../src/time.js";
import { surface, unpackFirst } from "../src/first/surface.js";
import { step, words } from "../src/timeline.js";
import { parseView, viewHash } from "../src/viewHash.js";
import { json, meshes, read } from "./kit/files.mjs";

// Dates.
assert.equal(day(WALK), "1 May 1878");
assert.equal(day(FIRE), "6 June 1889");
assert.equal(month(1884.6), "August 1884");
assert.ok(Math.abs(decimal("1889-06-06") - FIRE) < 0.01);
assert.equal(within(1700), FIRST);
assert.ok(events.every((e, i) => !i || e.at > events[i - 1].at));
assert.equal(words(FIRE), "6 June 1889");
let year = WALK;
for (let i = 0; i < 12; i++) year = step(year, 1);
assert.ok(Math.abs(year - WALK - 1) < 1e-9);
assert.equal(step(LAST, 12), LAST);
assert.ok(evening(WALK) && !evening(1885) && !evening(1870));

// Lives. The last day is not part of one, so that nothing outlasts the fire.
assert.deepEqual(span({ built: [1870, 1874], gone: [FIRE, FIRE] }), [1872, FIRE]);
assert.deepEqual(span({ start: 1850, built: [null, 1860], gone: [MAPPED, null] }), [-Infinity, Infinity]);
// After the last map only what is known to be gone goes.
assert.deepEqual(span({ start: 1890, end: 1893.6, gone: [1893.5, null] }), [1890, Infinity]);
assert.deepEqual(span({ start: 1890, end: 1901, gone: [1893.5, 1903.9] }), [1890, 1901]);
assert.deepEqual(span({ start: 1890, gone: [1895, 1896] }), [1890, 1895.5]);
assert.deepEqual(span({ start: 1889, gone: [1890.95, null] }), [1889, Infinity], "What was last seen in 1890 and has no known end stays");
assert.deepEqual(span({ start: 1885, gone: [null, 1888] }), [1885, 1888]);
assert.ok(alive({ start: 1870, end: FIRE }, 1889.42) && !alive({ start: 1870, end: FIRE }, FIRE));
assert.equal(lifeWords({ start: 1872, built: [1865, 1874.9], gone: [FIRE, FIRE], end: FIRE }).gone, "Gone in the fire of 6 June 1889");
assert.equal(lifeWords({ start: 1872, end: MAPPED, built: [1865, 1874.9], gone: [MAPPED, null] }).gone, "Still there in 1893");
assert.equal(lifeWords({ start: 1872, built: [1865, 1874.9] }).built, "Built about 1872, between 1865 and 1874");

// The date travels with a link, unless it is that of the walk.
const pose = { x: -46, y: 0, yaw: 0, pitch: 0, zoom: 1 };
assert.ok(!viewHash(pose, 1.6).includes("year"));
assert.equal(parseView(viewHash(pose, 1.6, 1890.95)).year, 1890.95);
assert.equal(parseView(viewHash(pose, 1.6, 1890.95).replace("1890.95", "1700")).year, undefined);
let heard = 0;
const stop = when.on(() => heard++);
when.set(1885);
when.set(1885);
stop();
when.set(WALK);
assert.equal(heard, 1);

// The bake: an owner for every vertex, and a life for each owner.
const map = json("public/coast/index.gz");
const { owners, things, inventory } = map;
assert.equal(owners[0], "");
assert.ok(owners.length < 65536 && new Set(owners).size === owners.length);
const sites = new Map(inventory.concat(map.place.millPhases.early).map((s) => [s.id, s]));
for (const id of owners.slice(1)) assert.ok(sites.has(id) || things[id], id);
for (const site of sites.values()) {
  if (!site.parts) continue;
  assert.ok(site.life?.why && site.life.start < site.life.end, site.id);
  assert.ok(site.life.end <= FIRE || !site.life.gone.every((v) => v === FIRE), site.id);
}
for (const { life: [start, end] } of Object.values(things)) assert.ok(start === null || end === null || start < end);
assert.equal(runs(map.obstacleOwners).length, map.obstacles.length);
assert.equal(runs(map.rowOwners.walks).length, map.walks.length);
assert.equal(photos.filter((q) => Number.isFinite(map.cameras[q.letter]?.best)).length, photos.length);

// The photographs of the later town: a date, a picture and marks where the camera has them.
const more = views.filter((q) => q.later);
assert.equal(views.length, photos.length + more.length);
assert.equal(new Set(views.map((q) => q.letter)).size, views.length);
assert.ok(more.length > 40);
for (const q of more) {
  const { best, taken, why } = map.cameras[q.letter] ?? {};
  assert.ok(best >= FIRST && best <= LAST && why, q.letter);
  assert.ok(best >= taken[0] && best <= taken[1], q.letter + " is dated outside its range");
  assert.ok(q.dated && q.title && q.notes, q.letter);
  for (const file of [q.j, "thumb/" + q.letter]) assert.ok(fs.statSync(`public/survey/${file}.jpg`).size > 2000, file);
  assert.ok(q.rms < 30, q.letter + " fits its marks badly");
}

lives.load(map);
felling.load(map);
let owned = 0, panes = 0, all = 0;
const material = new MeshBasicMaterial(), shown = {};
for (const name of ["base", ...map.tiles]) {
  const [group, meta] = meshes(`public/coast/${name}.bin`, material);
  for (const mesh of group.children) {
    const { owner, ink } = mesh.geometry.attributes, index = mesh.geometry.index.array;
    assert.ok(owner && owner.array instanceof Uint16Array, name);
    all += owner.count;
    for (let i = 0; i < owner.count; i++) {
      assert.ok(owner.array[i] < owners.length);
      if (owner.array[i]) owned++;
    }
    // The numbers in the tiles belong to the names in the index: a tree is where its name says.
    for (let i = 0, p = mesh.geometry.attributes.position; i < owner.count; i++) {
      const id = owners[owner.array[i]];
      if (!id.startsWith("tree@")) continue;
      const [x, y] = things[id].at, far = Math.hypot(p.getX(i) + mesh.position.x - x, -p.getZ(i) - mesh.position.z - y);
      assert.ok(far < 60, `${id} is drawn ${far.toFixed(0)} m away. index.gz and the tiles are not of one bake`);
    }
    // Glass goes with its house. It has the number of the streets, but stands upright.
    const at = mesh.geometry.attributes.position;
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = index.slice(i, i + 3);
      if (ink.getX(a) % 64 !== 46 || owner.array[a]) continue;
      const u = [at.getX(b) - at.getX(a), at.getY(b) - at.getY(a), at.getZ(b) - at.getZ(a)], v = [at.getX(c) - at.getX(a), at.getY(c) - at.getY(a), at.getZ(c) - at.getZ(a)];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (Math.abs(n[1]) < 0.45 * Math.hypot(...n)) panes++;
    }
    // Triangles come and go whole.
    for (let i = 0; i < index.length; i += 3)
      if (owner.array[index[i]] !== owner.array[index[i + 1]] || owner.array[index[i]] !== owner.array[index[i + 2]])
        assert.fail(`A triangle of ${name} has two owners`);
    for (const at of [1865, WALK, 1885, 1889.42, FIRE, 1893]) {
      let n = 0;
      for (let i = 0; i < owner.count; i++) if (owner.array[i] && lives.alive(owner.array[i], at)) n++;
      shown[at] = (shown[at] ?? 0) + n;
    }
  }
  assert.equal((meta.signs ?? []).length, (meta.signOwners ?? meta.signs ?? []).length);
}
assert.equal(panes, 0, `${panes} panes of glass belong to no house`);
assert.ok(owned > 0.8 * all);
assert.ok(shown[1865] < 0.3 * shown[WALK] && shown[FIRE] < 0.8 * shown[1889.42]);

// The table on the graphics card holds the very numbers that alive() asks.
const table = lives.uniforms.lives.value;
assert.equal(table.image.data.length, 2 * table.image.width * table.image.height);
for (const id of ["S063", "S000", "wharf:yesler"]) {
  const i = lives.number(id), [start, end] = lives.span(i);
  assert.ok(i && lives.alive(i, end - 0.02) && !lives.alive(i, end) && !lives.alive(i, start - 0.02), id);
}
assert.ok(lifeGLSL.includes("texelFetch"));
assert.ok(lives.alive(0, 1500) && lives.alive(65535));
// A photograph shows the town of its date, whichever camera looks. No second set of dates.
for (const site of inventory) {
  if (!site.life) continue;
  const i = lives.number(site.id);
  for (const { best } of Object.values(map.cameras))
    assert.equal(lives.alive(i, best), alive(site.life, best), site.id + " at " + best);
}
assert.ok(!/view|photo/.test(lifeGLSL));
// What is measured in a photograph stands on its date. In these the point belongs to another
// building, as the register says: the first Brown Church, a roof on Cherry and the later mill.
// I shows the grocery after its stair was gone, which is LE0015 on the same walls. U has only
// the west peak of S165, which is that of YT0187 too, the same house made longer. The points of
// S266 and S267 in U are those of UN0027 and UN0015, the same houses measured in U.
// S246 and S272 in X are LE0024 and LE0017, an older form of the one and a shed on the ground of the other.
// S378 in X, Y and AB is LE0027, the same house measured in them. It stands until the model of 1878 takes over.
// S1720 and S1721 in AU are BE0218 and VC0013, the same houses in the shape that BC shows from close by.
const others = new Set(["S266 U", "S267 U", "S165 U", "S001 AZ", "S001 BA", "S216 R", "S380 AC", "S095 I", "S246 X", "S272 X", "S378 X", "S378 Y", "S378 AB", "S1720 AU", "S1721 AU"]);
for (const site of sites.values())
  for (const letter of site.life ? Object.keys(site.matches ?? {}) : [])
    assert.equal(lives.alive(lives.number(site.id), map.cameras[letter].best), !others.has(site.id + " " + letter), `${site.id} in ${letter}`);
// So does the tower of the White Church, which got its spire in 1876.
const spire = sites.get("S218").life.then[0].from;
for (const q of views)
  for (const { i } of q.marks)
    if (i === 262 || i === 332) assert.equal(map.cameras[q.letter].best < spire, i === 262, "The White Church in " + q.letter);
// The buildings that somebody saw in a photograph, or missed there, agree with the date at which it opens.
const seen = JSON.parse(fs.readFileSync("data/chronology/seen.json"));
assert.ok(Object.keys(seen).length > 25);
for (const [letter, row] of Object.entries(seen)) {
  const { best } = map.cameras[letter], dated = (id) => sites.get(id)?.life;
  for (const id of row.there ?? []) if (dated(id)) assert.ok(lives.alive(lives.number(id), best), `${id} stands in ${letter}`);
  for (const id of [...row["not yet"] ?? [], ...row.gone ?? []])
    if (dated(id)) assert.ok(!lives.alive(lives.number(id), best), `${id} is missing in ${letter}`);
}
for (const [letter, { taken: [a, b], best }] of Object.entries(map.cameras)) if (a < LAST) assert.ok(a <= best && best <= b, letter);
// The date in the title of a photograph.
assert.equal(taken(map.cameras.J), "September 1881");
assert.equal(taken(map.cameras.CU), "6 June 1889");
assert.equal(taken(map.cameras.AZ), "1869");
assert.equal(taken(map.cameras.BA), "1870–1872");
assert.equal(taken({ taken: [null, 1880] }), "By 1879");
// All trees of one year share an owner.
assert.equal(lives.until(1881.25), lives.until(1881.25));
assert.equal(lives.until(Infinity), 0);
const tree = map.felled.foliage[0];
assert.equal(felling.year(map.foliage[tree[0]][1], map.foliage[tree[0]][2]), tree[1]);
const before = felling.version;
felling.add((x) => (x > 9000 ? 1886 : null));
assert.ok(felling.version > before && felling.year(9001, 0) === 1886);

// Walls and decks follow the date without being built again.
const town = extend({ height: () => 0, valid: () => true }, map);
const middle = (id) => sites.get(id).parts[0];
const [x, y] = middle("S063");
when.set(WALK);
assert.ok(!town.valid(x, y));
const early = sites.get("S063").life.start - 1;
when.set(early);
assert.ok(town.valid(x, y) || town.height(x, y) < -51, "The lot of S063 is free before its time");
let blocked = {};
// Before the wharves and the planks there is the first ground.
const walked = surface(unpackFirst(read("dist/first/land.gz"))).extend(town);
for (const at of [1862, WALK, FIRE, 1893]) {
  when.set(at);
  blocked[at] = inventory.filter((s) => s.parts && !walked.valid(...s.parts[0])).length;
}
assert.ok(blocked[1862] < blocked[WALK] / 3 && blocked[FIRE] < blocked[WALK], JSON.stringify(blocked));
when.set(WALK);
// The hall of Yesler's mill has a floor to walk on while the mill stands.
const [millX, millY] = middle("S099");
for (const [at, there] of [[1862, false], [WALK, true], [1879.5, true], [1885, false]]) {
  when.set(at);
  assert.equal(town.millFloor(millX, millY) !== null, there, "The floor of the mill in " + at);
}
when.set(WALK);

// The gables on Mill Street leave on the day that the shops come.
for (const { life } of map.place.millPhases.early) assert.equal(life.end, FRONTAGE);
for (const id of map.place.millPhases.laterIds) assert.equal(sites.get(id).life.start, FRONTAGE);
assert.ok(BEFORE < FRONTAGE);
assert.deepEqual([1860, 1875, WALK, 1881, 1890].map((at) => slopeState(at)), ["empty", "early", "1878", "shore", "logged"]);
// The numbers on the opening go with their buildings.
for (const { name, site } of landmarks) if (site) assert.ok(sites.get(site)?.life && alive(sites.get(site).life, WALK), name + " stands in the walk");
assert.deepEqual(landmarks.filter(({ site }) => !site || alive(sites.get(site).life, 1890.95)).map(({ name }) => name),
  ["Territorial University", "Dexter Horton Home", "Front Street", "Pioneer Place"]);
console.log(`Verified ${owners.length} owners of ${owned} vertices, and the years ${FIRST} to ${LAST}.`);
