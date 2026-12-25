// The streets that the build has made are those that the page would make.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { STREETS, apartFrom, nameOf, streetsFrom } from "../src/files.js";
import { build } from "../src/later/ground/mesh.js";
import { SQUARE } from "../src/later/ground/plan.js";
import { FINE, unpack } from "../src/later/ground/ready.js";
import { surveyed } from "../src/later/ground/squares.mjs";
import { threshold } from "../src/places.js";
import { whole } from "../src/spare.js";

const { squares: names } = JSON.parse(readFileSync("dist/later/streets.json", "utf8"));
assert.deepEqual(readdirSync("dist/later/streets").sort(), names.map((name) => name + ".gz").sort());
const { plan, squares } = surveyed(readFileSync("dist/later/ground.gz")), byName = new Map(squares.map((s) => [nameOf(s), s]));
assert(names.every((name) => byName.has(name)));

// Within half a step of the file, and what follows from two such places within a little more.
const NEAR = 0.51 / FINE, SEAMS = 1.5 / FINE, loose = [NEAR, NEAR, 0.51 / 1000, 0, 0];
function same(what, one, other, most) {
  assert.equal(one.count, other.count, what);
  if (one.count) one.lists.forEach((list, k) => {
    assert.equal(list.constructor, other.lists[k].constructor, what);
    assert.equal(list.length, other.lists[k].length, what);
    let off = 0;
    for (let i = 0; i < list.length; i++) off = Math.max(off, Math.abs(list[i] - other.lists[k][i]));
    assert(off <= most[k], `${what}, list ${k}: ${off}`);
  });
}
// Those at the opening, where there is most of everything, and some from all over the town.
const near = streetsFrom(names, SQUARE, threshold.at), some = [...new Set([...near.filter((_, i) => i % 4 === 0), ...names.filter((_, i) => i % 40 === 7)])];
let corners = 0;
for (const name of some) {
  const square = byName.get(name), made = build(square, plan), bytes = new Uint8Array(gunzipSync(readFileSync(`dist/later/streets/${name}.gz`))), file = whole(unpack(square, bytes));
  same(name + " faces", file.faces, made.faces, [NEAR, SEAMS, 0, 0]);
  assert.deepEqual(file.faces.index, made.faces.index, name);
  for (const [group, reach] of [["beams", "near"], ["beams", "mid"], ["posts", "near"], ["posts", "mid"]]) same(`${name} ${group} ${reach}`, file[group][reach], made[group][reach], loose);
  same(name + " wires", file.wires, made.wires, [NEAR, 0]);
  same(name + " leaves", file.leaves, made.leaves, [NEAR, 1 / 4096, 0]);
  if (made.leaves.count) made.leaves.lists[1].forEach((v, i) => assert.equal(Math.floor(v), Math.floor(file.leaves.lists[1][i]), "The kind of a leaf"));
  assert.deepEqual([file.faces.tops, file.low, file.high], [made.faces.tops, made.low, made.high]);
  assert.throws(() => whole(unpack(square, bytes.subarray(0, -3))), /Incomplete/);
  corners += made.faces.count;
}
assert.equal(apartFrom([0, 0], SQUARE, 10, 10), 0);
assert.equal(apartFrom([0, 0], SQUARE, SQUARE + 30, SQUARE + 40), 50);
assert(near.length && near.every((name) => apartFrom(name.split("_").map(Number), SQUARE, ...threshold.at) <= STREETS));
console.log(`Verified ${some.length} of ${names.length} squares of streets with ${corners} corners.`);
