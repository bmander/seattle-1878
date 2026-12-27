// The meshes that the page fetches are those of the bake, to the last bit.
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import * as T from "three";
import { beacon } from "../src/beacon.js";
import { PLAN } from "../src/first/land.js";
import { packFirst, unpackFirst } from "../src/first/surface.js";
import { unpackRelief } from "../src/outland.js";
import { pack, places } from "../src/repack.js";
import { unweave, weave } from "../src/weave.js";
import { check, finish } from "./kit/check.mjs";
import { meshes, read } from "./kit/files.mjs";

const same = (one, other, what) => {
  assert.deepEqual(Object.keys(one.attributes), Object.keys(other.attributes), what);
  for (const [name, a, b] of [["index", one.index, other.index], ...Object.keys(one.attributes).map((k) => [k, one.attributes[k], other.attributes[k]])]) {
    assert.equal(a.array.constructor, b.array.constructor, `${what}, ${name}`);
    assert(Buffer.from(a.array.buffer).equals(Buffer.from(b.array.buffer)), `${what}, ${name}`);
  }
};
const files = readdirSync("public/coast").filter((f) => f.endsWith(".bin")).map((f) => "coast/" + f);
await check("the town and the campus", () => {
  // The campus, the gables, and tiles from all over the town. For the base see check-halves.mjs.
  const some = ["grounds.bin", ...files.filter((f, i) => f !== "coast/base.bin" && (f.endsWith("_3.bin") || i % 25 === 3))];
  for (const file of some) {
    const [old, before] = meshes("public/" + file), [now, after] = meshes("dist/" + file);
    assert.equal(old.children.length, now.children.length, file);
    old.children.forEach((m, i) => (assert.equal(m.name, now.children[i].name), same(m.geometry, now.children[i].geometry, `${file} ${m.name}`)));
    assert.deepEqual({ ...after, parts: after.parts.map(({ fresh, ...part }) => part) }, before);
  }
});
await check("Beacon Hill", () => {
  const [old, now] = ["public/", "dist/"].map((from) => beacon(read(from + "distance/beacon.gz"), new T.Scene(), ""));
  assert(statSync("dist/distance/beacon.gz").size < 600e3);
  // The triangles of the ground come in another order and begin at another corner. No two of
  // them cover each other, so that does not show. All else keeps its order.
  const rows = ({ ground: { index }, hill }, list) => Array.from({ length: list.length / 3 }, (_, i) => {
    const { position, kind, owner } = hill.attributes, at = [0, 1, 2].map((k) => list[3 * i + k]), all = at.map((v) => [position.getX(v), position.getY(v), position.getZ(v), kind.getX(v), owner.getX(v)].join());
    const first = all.indexOf([...all].sort()[0]);
    return [0, 1, 2].map((k) => all[(first + k) % 3]).join(" ");
  });
  const same = (one, other, what) => assert(one.length === other.length && one.every((row, i) => row === other[i]), what);
  const split = (hill) => [0, 1].map((k) => rows(hill, k ? hill.ground.index.subarray(3 * hill.ground.count) : hill.ground.index.subarray(0, 3 * hill.ground.count)));
  const [[land, lines], [woven, others]] = [old, now].map(split);
  assert(land.length > 1e5);
  same(land.sort(), woven.sort(), "The ground");
  same(lines, others, "The houses and lines");
  same(rows(old, old.hill.index.array).sort(), rows(now, now.hill.index.array).sort(), "What hides the town");
  assert.deepEqual(old.forest, now.forest);
  assert.deepEqual(old.grove, now.grove);
});
await check("the relief beyond the town", () => {
  for (const file of ["distance/shore.gz", "distance/ranges.gz", "distance/alki.gz"]) {
    const [old, now] = ["public/", "dist/"].map((from) => unpackRelief(read(from + file)));
    assert.deepEqual([now.x, now.y], [old.x, old.y]);
    assert(Buffer.from(old.h.buffer).equals(Buffer.from(now.h.buffer)), file);
  }
});
await check("the first ground, with any numbers in it", () => {
  const n = PLAN.wide * PLAN.high, bytes = Uint8Array.from({ length: 12 * n + 700 }, (_, i) => (i * 40503) >> 7), { trees, ...now } = unpackFirst(packFirst(bytes));
  const all = Buffer.concat([now.heights, now.years, now.cover, now.kind].map((a) => Buffer.from(a.buffer)));
  assert(all.equals(Buffer.from(bytes.subarray(0, 12 * n))));
  const rows = new Int16Array(bytes.slice(12 * n).buffer);
  assert.deepEqual(trees, Array.from({ length: 70 }, (_, i) => [rows[5 * i] / 10, rows[5 * i + 1] / 10, rows[5 * i + 2] / 100, rows[5 * i + 3] / 100, 1850 + rows[5 * i + 4] / 1000]));
});
await check("surfaces with holes, in pieces and of a single triangle", () => {
  const key = (list, name = (v) => v) => Array.from({ length: list.length / 3 }, (_, i) => {
    const t = [0, 1, 2].map((k) => name(list[3 * i + k])), first = t.indexOf(Math.min(...t));
    return [0, 1, 2].map((k) => t[(first + k) % 3]).join();
  }).sort();
  // Squares of 12 by 9 without some of them. The last one lies apart.
  const square = (i, j) => [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].map(([a, b]) => (j + b) * 13 + i + a), grid = [];
  for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) if (!(i > 3 && i < 6 && j > 2 && j < 7) && i !== 9 && (i * 7 + j * 5) % 11) grid.push(...square(i, j));
  for (const list of [grid, grid.slice(0, 3), [...grid, 500, 501, 502]]) {
    const { steps, numbers, order } = weave(Uint32Array.from(list)), { index } = unweave(steps, numbers, list.length / 3, order.length);
    assert.deepEqual(key(index, (v) => order[v]), key(list));
  }
});
await check("nothing is left as it was, and all is smaller", () => {
  assert.deepEqual(readdirSync("dist/coast").sort(), [...readdirSync("public/coast"), "gone.bin"].sort());
  const sum = (from) => (from === "dist/" ? [...files, "coast/gone.bin"] : files).reduce((n, file) => n + statSync(from + file).size, 0);
  assert(sum("dist/") < 0.45 * sum("public/"), `${sum("dist/")} of ${sum("public/")} bytes`);
});
await check("corners far apart, far back and at the ends of their range", () => {
  const n = 70000, q = new Uint16Array(3 * n), bytes = [];
  for (let i = 0; i < n; i++) q.set([(i * 40503) & 65535, i % 2 ? 65535 : 0, i >> 3], 3 * i);
  q.copyWithin(3 * (n - 1), 0, 3), q.copyWithin(3 * 9000, 3 * 8999, 3 * 9000);
  for (let j = 0; j < 3; j++) for (const shift of [0, 8]) for (let i = 0; i < n; i++) bytes.push((q[3 * i + j] >> shift) & 255);
  const head = Buffer.from(JSON.stringify({ parts: [{ count: n, indices: 0 }] }) + "\n"), out = pack(new Uint8Array(Buffer.concat([head, Buffer.from(bytes), Buffer.alloc(4 * n)])));
  const at = out.indexOf(10) + 1, part = JSON.parse(Buffer.from(out.subarray(0, at))).parts[0], back = places(out, at, part);
  assert.deepEqual(back.q, q);
  assert.equal(at + back.size + 4 * n, out.length);
  assert(part.fresh < n);
});
finish("The packed meshes");
