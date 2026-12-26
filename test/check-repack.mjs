// The meshes that the page fetches are those of the bake, to the last bit.
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import * as T from "three";
import { beacon } from "../src/beacon.js";
import { pack, places } from "../src/repack.js";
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
  const [old, now] = ["public/", "dist/"].map((from) => {
    const scene = new T.Scene(), hill = beacon(read(from + "distance/beacon.gz"), scene, ""), all = [];
    scene.traverse((m) => m.geometry && all.push(m.geometry));
    return { ...hill, all };
  });
  assert(old.all.length && old.all.length === now.all.length);
  old.all.forEach((geometry, i) => same(geometry, now.all[i], "Mesh " + i + " of the hill"));
  assert.deepEqual(old.forest, now.forest);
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
