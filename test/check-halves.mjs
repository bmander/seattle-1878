// The town of 1878 in two files: together they are the bake, and the first alone has all that
// stands in later years. And the page asks for the second when somebody goes back.
import assert from "node:assert/strict";
import * as T from "three";
import { asked } from "../src/asked.js";
import { prepareMethodist, stream, townOf } from "../src/city.js";
import { eveningScore, townSounds } from "../src/evening.js";
import { joined, numberOf, ownersOf } from "../src/halves.js";
import { burnTown } from "../src/later/fire.mjs";
import { lives } from "../src/lives.js";
import { readMeshes } from "../src/meshes.js";
import { LOWER, prepareMill } from "../src/mill.js";
import { rest } from "../src/rest.js";
import { whole } from "../src/spare.js";
import { pickedSite } from "../src/survey/fitWalk.js";
import { sites } from "../src/survey/fitGeometry.js";
import { unpack } from "../src/tables.js";
import { WALK, when } from "../src/time.js";
import { GROWN, REBUILT, START } from "../src/years.js";
import { check, finish } from "./kit/check.mjs";
import { headed, json, meshes, read } from "./kit/files.mjs";

const city = unpack(read("dist/coast/index.gz")), { tileYears, ...index } = city;
lives.load(city);
const table = lives.years, until = (o) => table[2 * o + 1];
// Enough of a page for the boards with the names of shops.
const pen = new Proxy({}, { get: () => () => {}, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen }), querySelector: () => null, getElementById: () => ({ checked: false }) };
const material = new T.MeshBasicMaterial(), bake = meshes("public/coast/base.bin")[0], names = ["base", "outer"], church = city.inventory.find((s) => s.id === "S218").life.then[0].from;
const late = read("dist/coast/base.bin"), gone = read("dist/coast/gone.bin");
const make = (more, info = city) => whole(townOf(late, more, info, material));
const part = make(null), all = make(gone);
const equal = (a, b) => a.constructor === b.constructor && Buffer.from(a.buffer, a.byteOffset, a.byteLength).equals(Buffer.from(b.buffer, b.byteOffset, b.byteLength));

const same = (one, two, name) => {
  assert.deepEqual(Object.keys(one.attributes), Object.keys(two.attributes));
  for (const key of Object.keys(one.attributes)) assert(equal(one.attributes[key].array, two.attributes[key].array), `${name} ${key}`);
  assert(equal(one.index.array, two.index.array), `${name} index`);
  assert.deepEqual([one.boundingSphere, one.drawRange], [two.boundingSphere, two.drawRange]);
};
await check("both files together are the bake", () => {
  const [[one], [two, { parts }]] = ["base", "gone"].map((name) => meshes(`dist/coast/${name}.bin`));
  names.forEach((name, i) => same(bake.getObjectByName(name).geometry, joined(one.children[i], two.children[i], parts[i]).geometry, name));
  // And so are the meshes of the walk, with the shops of the mill last. See prepareMill().
  const [town] = meshes("public/coast/base.bin"), mill = prepareMill(town, city.place);
  mill(0), all.set(1889, 0);
  prepareMethodist(town.getObjectByName("base").geometry, { ...city.methodist, from: church })(1889);
  for (const name of names) same(town.getObjectByName(name).geometry, all.mesh(name).geometry, name);
  const boards = (g) => g.children.map((m) => m.userData.sign).filter(Boolean).sort();
  assert.deepEqual(boards(all.group), headed("public/coast/base.bin").meta.signs.map(([title]) => title).sort());
});
await check("the town becomes whole from a file that was read once and has been in use", () => {
  const once = readMeshes(late), first = whole(townOf(once, null, city, material)), fresh = make(gone);
  first.set(1886, LOWER);
  const second = whole(townOf(once, gone, city, material));
  for (const town of [fresh, second]) town.set(1886, LOWER);
  for (const name of names) same(fresh.mesh(name).geometry, second.mesh(name).geometry, name);
});
await check("the first file has all that stands later, in order and under its old numbers", () => {
  for (const name of names) {
    const a = bake.getObjectByName(name).geometry, mesh = part.mesh(name), b = mesh.geometry, want = [];
    for (let i = 0; i < a.index.count; i += 3) if (until(a.attributes.owner.array[a.index.array[i]]) > REBUILT) want.push(a.index.array[i], a.index.array[i + 1], a.index.array[i + 2]);
    assert(b.index.count > 1000 && b.index.count < 0.45 * a.index.count);
    const have = Array.from(b.index.array, (v) => numberOf(mesh, v));
    if (name === "base") want.sort((x, y) => x - y), have.sort((x, y) => x - y);
    assert.deepEqual(have, want);
    for (let v = 0; v < b.attributes.position.count; v += 7) {
      const n = numberOf(mesh, v);
      for (const key of Object.keys(b.attributes)) assert.equal(b.attributes[key].getX(v), a.attributes[key].getX(n));
    }
  }
  // In the whole one a corner keeps its number.
  assert.equal(numberOf(all.mesh("base"), 12345), 12345);
});
await check("a building is found by its corners in both", () => {
  let found = 0;
  for (const [id, { tiles: { base: range } }] of Object.entries(sites)) {
    if (!range) continue;
    const mesh = part.mesh("base"), first = mesh.userData.numbers.findIndex((n) => n >= range[0] && n < range[1]);
    assert.equal(pickedSite({ face: { a: range[0] }, object: all.mesh("base") }), id);
    if (first >= 0) found++, assert.equal(pickedSite({ face: { a: first }, object: mesh }), id);
  }
  console.log(`${found} of the fitted buildings stand in the first file.`);
});
await check("the church and the shops of the mill are whole again", () => {
  const { spire, pinnacles } = city.methodist, { owner } = bake.getObjectByName("base").geometry.attributes;
  // The first file does without the two forms of the tower only because it burnt.
  for (const [corner] of [spire, pinnacles]) assert(until(owner.getX(corner)) <= REBUILT);
  part.set(GROWN, 0), part.set(1880, 3);
  const list = () => all.mesh("base").geometry.index.array.slice();
  all.set(church - 0.1, 0);
  const before = list();
  all.set(church + 0.1, 0);
  assert(!equal(before, list()), "The spire goes up");
});
await check("each tile is asked for while something of it stands", () => {
  // A zero has no sign there. The build adds the hours of the great fire.
  assert.deepEqual(index, JSON.parse(JSON.stringify(burnTown(json("public/coast/index.gz")))), "The index is that of the bake otherwise");
  const some = Object.keys(tileYears).filter((_, i) => i % 9 === 4);
  for (const id of some) {
    const owners = new Set();
    for (const { index, own } of ownersOf(read(`public/coast/${id}.bin`))) for (const v of index) owners.add(own[v]);
    const [a, b] = tileYears[id], years = [...owners].map((o) => [table[2 * o], until(o)]);
    assert(years.every(([from, to]) => from >= (a ?? -Infinity) && to <= (b ?? Infinity)), id);
  }
  assert(Object.values(tileYears).filter(([, b]) => b !== null && b <= GROWN).length > 300);
});
await check("the walk leaves out the tiles of other years, but not on a trip there", () => {
  const asks = [], { fetch } = globalThis;
  globalThis.fetch = (url) => (asks.push(url.match(/coast\/(.*)\.bin/)[1]), new Promise(() => {}));
  try {
    const at = (year, go) => {
      when.set(year);
      const s = stream({ scene: new T.Scene(), material: { uniforms: { earlyMill: {} } } }, city, () => {}, make(null), new T.Group());
      if (go) when.set(go, { animate: true });
      s.update({ x: -352, y: -600, yaw: 0 });
      return s.tiles.filter((t) => t.want).length;
    };
    const old = at(WALK), now = at(GROWN), trip = at(GROWN, WALK);
    assert(old > 20 && now > 3 && now < 0.6 * old && trip === old, `${old}, ${now} and ${trip} tiles`);
  } finally { globalThis.fetch = fetch; when.set(WALK); }
});
await check("the rest comes once, when somebody goes back", async () => {
  let year = GROWN, asks = 0, shown = 0;
  const town = rest({ needed: () => year < REBUILT, fetch: async () => (asks++, 5), show: async (n) => (shown += n) });
  town.step();
  assert(town.settled && !town.whole && !asks);
  year = 1880;
  town.step(), town.step();
  assert(!town.settled);
  await town.ask();
  town.step();
  assert.deepEqual([asks, shown, town.whole, town.settled], [1, 5, true, true]);
});
await check("a part that did not come holds nobody up, and is asked for again", async () => {
  const waits = [], { warn } = console;
  let asks = 0;
  console.warn = () => {};
  try {
    const town = rest({ needed: () => true, fetch: async () => { if (!asks++) throw Error("offline"); }, show: async () => {}, later: (work) => waits.push(work) });
    await town.ask();
    assert(town.settled && !town.whole);
    town.step();
    assert.deepEqual([asks, waits.length], [1, 1]);
    waits[0](), town.step();
    await town.ask();
    assert(asks === 2 && town.whole);
  } finally { console.warn = warn; }
});
await check("a trip waits at the year until the rest is there", () => {
  const go = (seconds) => { for (let t = 0; t < seconds; t += 0.05) when.step(0.05); };
  when.set(GROWN), when.hold(REBUILT);
  when.set(WALK, { animate: true });
  go(30);
  assert(Math.abs(when.now - REBUILT) < 0.01, "At " + when.now);
  // Back again it is free.
  when.set(GROWN, { animate: true }), go(30);
  assert.equal(when.now, GROWN);
  when.set(WALK, { animate: true }), go(30), when.hold(-Infinity), go(30);
  assert.equal(when.now, WALK);
  // At once is at once.
  when.hold(REBUILT), when.set(GROWN), when.set(1885);
  assert.equal(when.now, 1885);
  when.set(1880, { animate: true }), go(30);
  assert.equal(when.now, 1880, "Who is there already goes on");
  when.hold(-Infinity), when.set(WALK);
});
await check("the address tells the first year", () => {
  const at = (search, hash = "") => { const { linked, year } = asked({ search, hash }); return [linked, year]; };
  assert.deepEqual(at(""), [false, START]);
  assert.deepEqual(at("?place=stable"), [true, WALK]);
  assert.deepEqual(at("?place=stable&year=1893"), [true, 1893]);
  assert.deepEqual(at("?year=1893", "#lat=47.6&year=1885"), [true, 1885]);
  assert.deepEqual(at("?photo=AR"), [true, GROWN]);
});
await check("the birds of the other trees sing once they are there", () => {
  const terrain = { height: () => 0 }, [some, more] = [part, all].map((t) => townSounds(city, terrain, [], t.mesh("base").geometry));
  assert(some.birds.length && more.birds.length > some.birds.length);
  const score = eveningScore(some, new T.Vector3()), heard = new Set(), listen = (from, to) => { heard.clear(); for (let t = from; t < to; t += 0.2) score(t, (s) => s.kind && heard.add(s.at)); };
  listen(0, 900);
  assert(heard.size > 0.8 * some.birds.length && [...heard].every((at) => some.birds.some((b) => b.at === at)));
  score.birds(more.birds, 900);
  listen(900, 1800);
  assert(heard.size > 0.8 * more.birds.length && [...heard].every((at) => more.birds.some((b) => b.at === at)));
});
finish("The two halves of the town");
