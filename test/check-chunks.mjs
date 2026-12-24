// The pieces in which the town is drawn hold all that can be seen, and nothing else does.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { culled, split, squares } from "../src/chunks.js";
import { prepareMethodist } from "../src/city.js";
import { felling, lives } from "../src/lives.js";
import { GABLES, LOWER, prepareMill } from "../src/mill.js";
import { decode } from "../src/scene.js";
import { FIRE, WALK, when } from "../src/time.js";

const read = (file) => {
  const raw = readFileSync("public/" + file);
  return new Uint8Array(raw[0] === 31 ? gunzipSync(raw) : raw);
};
const city = JSON.parse(new TextDecoder().decode(read("coast/index.gz")));
lives.load(city);
felling.load(city);
const data = read("coast/base.bin"), scene = new T.Scene(), town = new T.Group();
decode(data, JSON.parse(new TextDecoder().decode(data.subarray(0, data.indexOf(10)))), town, new T.MeshBasicMaterial());
scene.add(town);
const base = town.getObjectByName("base"), { geometry } = base, { position, owner } = geometry.attributes;
const mill = prepareMill(town, city.place);
const church = prepareMethodist(geometry, { ...city.methodist, from: city.inventory.find((s) => s.id === "S218").life.then[0].from });
mill(0), church(WALK);

{
  // Every triangle is in one square, in its old order.
  const seen = new Uint8Array(geometry.index.count / 3), all = squares(position, geometry.index.array);
  for (const faces of all) faces.forEach((f, i) => (assert(!i || f > faces[i - 1]), seen[f]++));
  assert(seen.every((n) => n === 1));
  assert(all.length > 100 && all.length < 1200, `${all.length} squares`);
}
const pieces = split(base), camera = new T.PerspectiveCamera(60, 16 / 9, 0.075, 1800);
culled(scene);
assert(base.boundingSphere.radius < 0 && geometry.boundingSphere.radius > 0, "The whole mesh is not drawn, but picked");
const look = (x, y, z, yaw, pitch = 0) => {
  camera.position.set(x, z, -y);
  camera.rotation.set(pitch, yaw - Math.PI / 2, 0, "YXZ");
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  scene.onBeforeRender(null, scene, camera);
};
// What is drawn, against every triangle that has a corner in the picture and stands at the date.
const key = (a, i) => `${a[i]},${a[i + 1]},${a[i + 2]}`, at = new T.Vector3();
function compare(name) {
  const drawn = new Map(), whole = geometry.index.array;
  for (const { m, g } of pieces) if (m.visible) {
    const { count } = g.drawRange;
    for (let i = 0; i < count; i += 3) {
      const k = key(g.index.array, i);
      drawn.set(k, (drawn.get(k) ?? 0) + 1);
      assert(lives.alive(owner.getX(g.index.array[i])), name + ": what does not stand is drawn");
    }
  }
  const end = Math.min(whole.length, geometry.drawRange.count);
  let needed = 0;
  for (let i = 0; i < end; i += 3) {
    if (!lives.alive(owner.getX(whole[i]))) continue;
    if (![0, 1, 2].some((k) => {
      at.fromBufferAttribute(position, whole[i + k]).project(camera);
      return Math.abs(at.x) < 1 && Math.abs(at.y) < 1 && Math.abs(at.z) < 1;
    })) continue;
    needed++;
    assert(drawn.has(key(whole, i)), name + ": something in view is not drawn");
  }
  let sum = 0;
  for (const n of drawn.values()) sum += n;
  return [needed, sum];
}
const total = geometry.index.count / 3;
for (const [year, phase] of [[WALK, 0], [1872.5, GABLES | LOWER], [1885, 0], [FIRE, 0]]) {
  when.set(year), church(year), mill(phase);
  for (const yaw of [0, 2.1, 4.2]) {
    look(-250, -480, -30, yaw);
    const [needed, drawn] = compare(`${year}, ${yaw}`);
    assert(needed && drawn < 0.6 * total, `${drawn} of ${total} triangles for ${needed}`);
  }
}

console.log(`${pieces.length} pieces of the town, checked at 12 views`);
