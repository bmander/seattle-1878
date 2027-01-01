// What the later houses are from afar: simple, and yet of the same shape, colour and light as from near.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { FAR_FILE, LAND_FILE } from "../src/files.js";
import { models } from "../src/later/bundle.mjs";
import { grounds } from "../src/later/ground/squares.mjs";
import { survey } from "../src/later/layout.js";
import { pack, stand, thin, unpack } from "../src/later/rough.js";
import { alike, outlines } from "../src/later/rough.mjs";
import { Kit, Sink, raise } from "../src/later/town.js";
import { serviceIn } from "../src/later/wiring.js";

for (const file of models()) await import("../src/later/landmarks/" + file);
const unzipped = (name) => new Uint8Array(gunzipSync(readFileSync("dist/" + name)));
const kit = new Kit(new Sink(1 << 15)), { sink } = kit;
{
  // A post is gone, the block beside it and its numbers are whole, and so is what was there before.
  kit.begin({ id: "A", x: 1000, y: 2000, z: 20 });
  kit.box([0, 0, 0], [0.1, 0.1, 9], "white");
  const [v, i] = [sink.count, sink.indices];
  kit.box([5, 0, 0], [5.1, 0.1, 9], "white");
  kit.box([7, 0, 0], [10, 3, 4], "barn");
  const all = sink.indices - i, skin = sink.look[sink.count - 1];
  thin(sink, v, i);
  assert.equal(sink.indices - i, all / 2);
  for (let k = v; k < sink.count; k++) assert(sink.look[k] === skin && sink.position[3 * k] >= 1006.9);
  for (let k = i; k < sink.indices; k++) assert(sink.index[k] >= v && sink.index[k] < sink.count);
  assert(sink.index.subarray(0, i).every((k) => k < v) && sink.position[0] < 1001);
}
const records = JSON.parse(new TextDecoder().decode(unzipped("later/city.gz"))), data = unzipped(FAR_FILE), far = unpack(data);
assert.deepEqual([...far.keys()].sort(), records.filter((r) => r.model && far.has(r.id)).map((r) => r.id).sort());
assert.deepEqual(pack([...far].map(([id, house]) => ({ id, ...house }))), data);
assert.throws(() => unpack(data.subarray(0, data.length - 1)), /Incomplete/);

const list = survey(records, grounds(...["later/ground.gz", LAND_FILE, "later/known.gz"].map((name) => readFileSync("dist/" + name))).height), sums = { near: 0, far: 0 };
const errors = [], old = console.error;
console.error = (text) => errors.push(text);
for (const [i, e] of list.entries()) {
  if (!e.r.model && i % 9) continue;
  sink.reset();
  raise(kit, e, false);
  const { solids, smokes } = kit, light = sink.count && serviceIn(sink.look[0]), lives = new Set(sink.life.subarray(0, sink.count)), own = e.r.model && outlines(sink, e), full = sink.indices / 3;
  sink.reset();
  const made = stand(kit, e, far), few = sink.indices / 3, name = `${e.r.id} ${e.r.model ?? ""}`;
  assert(few <= full || (e.r.model && !far.get(e.r.id).shape), `${name} has ${few} triangles from afar and ${full} from near`);
  for (let k = 0; k < sink.count; k++) assert(lives.has(sink.life[k]) && serviceIn(sink.look[k]) === light && Number.isFinite(sink.position[3 * k]), name + " has another life or light");
  sums.near += full, sums.far += few;
  // Places are kept to 10 cm, which makes another square metre here and there.
  if (own) assert(alike(own, outlines(sink, e), { share: 0.7, few: 45, gap: 4 }), name + " looks like something else from afar");
  const flat = (rows) => rows.flat().map((v) => (typeof v === "number" ? v : -1)), close = (a, b) => a.length === b.length && flat(a).every((v, k) => Math.abs(v - flat(b)[k]) < 0.011);
  assert(close(solids, made.solids) && close(smokes, made.smokes), name + " has its walls or its smoke elsewhere");
}
console.error = old;
assert.deepEqual(errors.slice(0, 3), []);
assert(sums.far < 0.45 * sums.near, `From afar the houses have ${Math.round((100 * sums.far) / sums.near)}% of their triangles`);
console.log(`Verified ${far.size} landmarks from afar, ${[...far.values()].filter((h) => h.shape).length} with a shape of their own and ${[...far.values()].filter((h) => h.model).length} with their model: ${Math.round(sums.far / 1000)} thousand triangles in place of ${Math.round(sums.near / 1000)}.`);
