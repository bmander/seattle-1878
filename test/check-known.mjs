// What the crew makes of the later town, with the measures of the build, is what comes out when
// everything is worked out anew: the plan of the streets, the houses and the squares.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { FAR_FILE, LATER_FILES, knownFile } from "../src/files.js";
import { town1878 } from "../src/first/town1878.mjs";
import { surface, unpackFirst } from "../src/first/surface.js";
import { base } from "../src/later/ground/base.js";
import { compact } from "../src/later/ground/compact.js";
import { measure } from "../src/later/ground/known.js";
import { build, squares as sort } from "../src/later/ground/mesh.js";
import { unpack } from "../src/later/ground/pack.js";
import { planning } from "../src/later/ground/plan.js";
import { rooms } from "../src/later/ground/room.js";
import { reading } from "../src/later/index.js";
import { arraysOf, cellsOf, floors, squares, standing, survey } from "../src/later/layout.js";
import { apart, fetched, register } from "../src/later/landmarks/index.js";
import { stand, unpack as unpackFar } from "../src/later/rough.js";
import { Kit, Sink, raise, shell, shelling } from "../src/later/town.js";
import { LOWER } from "../src/mill.js";
import { whole } from "../src/spare.js";

const dist = (name) => readFileSync("dist/" + name), unzipped = (name) => new Uint8Array(gunzipSync(dist(name)));
globalThis.fetch = async (url) => new Response(dist(String(url).replace(/\?.*/, "")));
const job = await import("../src/crew/later.js"), shared = { get: () => undefined }, order = { ready: true, phase: LOWER };
const run = async (name, data) => {
  const done = await job[name](data, shared);
  return done?.next ? whole(done) : done;
};

const { city, town } = town1878(LOWER), first = surface(unpackFirst(unzipped("first/land.gz"))).height;
const { records, yards } = unpack(unzipped("later/ground.gz")), ground = base(town, city);
const buildings = whole(reading(unzipped("later/city.gz")));
assert.deepEqual(buildings, JSON.parse(new TextDecoder().decode(unzipped("later/city.gz"))));

// The same where the opening has fetched the files, packed as they were sent, and each only once.
{
  const { begin, finish, houses } = await import("../src/later/begin.js"), sent = [...LATER_FILES, knownFile(JSON.parse(dist("later/streets.json")).known)], had = new Map(sent.map((name) => [name, new Uint8Array(dist(name.replace(/\?.*/, "")))])), shares = new Map(), asked = [];
  globalThis.overture = { take: (url) => { const name = had.has(url) ? url : url.replace(/\?.*/, ""), data = had.get(name); had.delete(name); return data && Promise.resolve(data); } };
  const crew = { share: (name, value) => shares.set(name, value), call: async (name, data) => void asked.push([name, data]) };
  await begin(crew, order);
  assert(!had.size && asked.length === 1 && asked[0][0] === "later.begin");
  assert.deepEqual(Object.keys(shares.get("later.files")).sort(), sent.sort());
  assert.deepEqual(whole(reading(await houses())), buildings);
  assert.equal(shares.get("later.files")["later/city.gz"][0], 31);
  finish(crew);
  assert.equal(shares.get("later.files"), undefined);
  assert.deepEqual(whole(reading(await houses())), buildings);
  delete globalThis.overture;
}

// The measures, and the plan that follows from them.
const plan = whole(planning(records, ground)), height = floors(town, standing(plan, first));
const made = whole(measure({ plan, yards, things: city.things, buildings, height })), known = await run("begin", order);
for (const name of ["measured", "trenches", "squares", "gone", "floors"]) assert.deepEqual(known[name], made[name], name);
const quick = whole(planning(records, ground, known.measured));
assert.throws(() => whole(planning(records, ground, known.measured.slice(1))));
let places = 0;
for (let i = 0; i < 40000; i++) {
  const [w, s, e, n] = [-2500, -3500, 3500, 3500], x = w + (((i * 0.61803398875) % 1) * (e - w)), y = s + ((i / 40000) * (n - s)), year = 1879 + (i % 15);
  const a = plan.top(x, y, year), b = quick.top(x, y, year);
  assert.equal(a?.z, b?.z);
  assert.equal(a?.zone.record?.id, b?.zone.record?.id);
  places += !!a;
}
assert(places > 1000);

// The houses.
const list = survey(buildings, height), kit = new Kit(new Sink(1 << 15)), chunks = squares(list), byKey = new Map(chunks.map((c) => [c.key, c]));
const shells = await run("shells", { ...order, keys: chunks.map((c) => c.key) });
assert.equal(shells.length, chunks.length);
for (const { key, arrays, houses } of shells) {
  const chunk = byKey.get(key);
  shell(kit, chunk);
  assert.deepEqual(arrays, kit.sink.indices ? arraysOf(kit.sink) : null, "The houses of " + key);
  assert.deepEqual(houses, chunk.members.map(({ first, count, tall, solids, smokes }) => ({ first, count, tall, solids, smokes, plain: false })), key);
}
// The same from afar. Without far.gz a square with a model waits for the next order, and has plain houses after the last.
const shapes = unpackFar(unzipped(FAR_FILE)), models = [...new Set(list.map((e) => e.r.model).filter(Boolean))], seen = { ...order, keys: chunks.map((c) => c.key), models }, warn = console.warn;
{
  const line = globalThis.fetch, own = (c) => c.members.some((e) => e.r.model);
  globalThis.fetch = async (url) => (String(url).includes(FAR_FILE) ? new Response(null, { status: 404 }) : line(url)), (console.warn = () => {});
  assert.deepEqual((await run("rough", seen)).map((c) => c.key), chunks.filter((c) => !own(c)).map((c) => c.key));
  const some = chunks.filter(own).slice(0, 3).map((c) => c.key), made = await run("rough", { ...seen, keys: some, last: some });
  assert(made.length === 3 && made.every(({ key, houses }) => houses.every((house, i) => house.plain === !!byKey.get(key).members[i].r.model)));
  globalThis.fetch = line, (console.warn = warn);
}
const far = await run("rough", seen);
assert.equal(far.length, chunks.length);
for (const { key, arrays, houses } of far) {
  const chunk = byKey.get(key);
  whole(shelling(kit, chunk, (kit, e) => stand(kit, e, shapes)));
  assert.deepEqual(arrays, kit.sink.indices ? arraysOf(kit.sink) : null, "The houses of " + key + " from afar");
  assert.deepEqual(houses, chunk.members.map(({ first, count, tall, solids, smokes }) => ({ first, count, tall, solids, smokes, plain: false })), key);
}
const cells = [...cellsOf(list).values()], some = cells.filter((c, i) => c.members[0].r.hollow || i % 12 === 5);
for (const { key, members } of some) {
  const arrays = await run("detail", { ...order, key });
  kit.sink.reset();
  for (const e of members) raise(kit, e, true);
  assert.deepEqual(arrays, kit.sink.indices ? arraysOf(kit.sink) : null, "The detail of " + key);
}
// The model of a house comes with the order for it. While it does not, its square is left out and the
// others are made. At the last it is a plain house, without detail.
{
  const e = list.find((e) => e.r.model && e.chunk.members.every((o) => o === e || !o.r.model)), { model } = e.r, other = chunks.find((c) => c.members.every((o) => !o.r.model));
  const keys = [e.chunk.key, other.key], ask = (more) => run("shells", { ...order, keys, models: [model], ...more }), warn = console.warn;
  let loads = 0, there = false;
  apart([model], async () => {
    loads++;
    if (!there) throw Error("no line");
    register(model, (kit) => {
      kit.box([-1, -1, 0], [1, 1, 7], "white");
      kit.fine(() => kit.box([-1, -1, 7], [1, 1, 8], "white"));
    });
  });
  console.warn = () => {};
  assert.deepEqual((await ask()).map((made) => made.key), [other.key]);
  const plain = (await ask({ last: [e.chunk.key] })).find((made) => made.key === e.chunk.key);
  const before = shells.find((made) => made.key === e.chunk.key);
  assert.deepEqual(plain, { ...before, houses: before.houses.map((house, i) => ({ ...house, plain: e.chunk.members[i] === e })) });
  const cell = cells.find((c) => c.members.includes(e)), detail = async (more) => (await run("detail", { ...order, key: cell.key, models: [model], ...more }))?.index.length ?? 0;
  assert(await detail() < await detail({ models: [] }), "No detail without the model");
  console.warn = warn;
  there = true;
  // Ahead of its order, and then no more.
  await ask({ models: [], soon: [model], keys: [other.key] });
  const sofar = loads, own = await ask();
  assert(own.length === 2 && loads === sofar, "The model is fetched once");
  assert.notDeepEqual(own[0].houses, plain.houses, "It draws the house");
  // The detail of the model does not go onto the plain house that stands by then.
  assert(await detail({ plain: [model] }) < await detail());
  // One that hangs holds nobody up.
  apart(["never"], () => new Promise(() => {}));
  assert.deepEqual([...await fetched(["never"], 20)], ["never"]);
}

// Some squares of the ground from all over the town, without their files.
const all = sort(plan, { yards });
const keys = [...all.keys()].filter((_, k) => k % 60 === 11);
for (const key of keys) {
  const square = all.get(key), expected = rooms(build(square, plan));
  // The crew hands its faces over as compact.js has them. check-streets.mjs holds those against metres.
  if (expected.faces.count) expected.faces = compact(expected.faces);
  assert.deepEqual(await run("square", { ...order, i: square.i, j: square.j, packed: null }), expected, "The streets of " + key);
}
console.log(`Verified ${known.measured.length} measures, ${places} places on streets, ${list.length} houses, the detail of ${some.length} cells and ${keys.length} squares of the crew.`);
