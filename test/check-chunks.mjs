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
import { clearing } from "../src/clearing.js";
import { living } from "../src/later/ground/living.js";
import { sift } from "../src/sift.js";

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

{
  // Things that come and go, sorted for every year.
  const days = [1, 4, 2, 9, 5, 7, 0, 3];
  for (let year = 0; year < 10; year += 0.5) {
    const { order, alive, from, to } = sift(4, days, (i) => i, year), on = (i, y) => y >= days[2 * i] && y < days[2 * i + 1];
    const now = [0, 1, 2, 3].filter((i) => on(i, year));
    assert.deepEqual([...order.slice(0, alive)], now);
    assert.deepEqual([...order].sort(), [0, 1, 2, 3]);
    assert(year >= from && year < to);
    for (let y = from < 0 ? 0 : from; y < Math.min(to, 10); y += 0.5) assert.deepEqual([0, 1, 2, 3].filter((i) => on(i, y)), now);
  }
}
{
  // Two poles of the later ground, wires that lie in the axes of the map, and a street.
  const group = new T.Group(), list = (a, n, C = T.InstancedBufferAttribute) => new C(new Float32Array(a), n);
  const poles = new T.InstancedBufferGeometry(), wires = new T.BufferGeometry(), street = new T.BufferGeometry();
  poles.setAttribute("position", list([0, 0, 0], 3, T.BufferAttribute));
  for (const [name, a, n] of [["from", [10, 50, 0, 20, 50, 0], 3], ["to", [10, 50, 8, 20, 50, 8], 3], ["size", [0.2, 0.2, 0.3, 0.3], 2], ["life", [1884, 1889, 1886, 9999], 2]]) poles.setAttribute(name, list(a, n));
  poles.instanceCount = 2;
  wires.setAttribute("position", list([10, 50, 8, 20, 50, 8], 3, T.BufferAttribute));
  wires.setAttribute("life", list([1884, 1889, 1884, 1889], 2, T.BufferAttribute));
  street.setAttribute("spot", list([0, 40, 0, 9, 40, 0, 9, 60, 0, 0, 60, 0, 0, 40, 1, 9, 40, 1], 3, T.BufferAttribute));
  street.setAttribute("life", list([1885, 1890, 1885, 1890, 1885, 1890, 1880, 1885, 1880, 1885, 1880, 1885], 2, T.BufferAttribute));
  street.setIndex([0, 1, 2, 3, 4, 5]);
  const [a, b, c] = [poles, wires, street].map((g) => new T.Mesh(g));
  group.add(a, b, c);
  const square = { group, faces: c, tops: 1 };
  living(square);
  for (const m of [a, b, c]) m.userData.near = m.userData.feet = true;
  const stage = new T.Scene().add(group), draw = (year, yaw) => {
    when.set(year), (clearing.today.value = when.now);
    camera.position.set(15, 2, 0), camera.rotation.set(0, yaw, 0), camera.updateMatrixWorld();
    stage.onBeforeRender(null, stage, camera);
    return [a.visible && poles.instanceCount, b.visible, c.visible && [...street.index.array.slice(0, street.drawRange.count)]];
  };
  culled(stage);
  assert.deepEqual(draw(1878.33, 0), [false, false, false]);
  assert.deepEqual(draw(1884.5, 0), [1, true, [3, 4, 5]]);
  assert.deepEqual(draw(1887, 0), [2, true, [0, 1, 2]]);
  assert.deepEqual(draw(1892, 0), [1, false, false]);
  assert.equal(poles.attributes.from.array[0], 20, "The pole of 1886 comes first");
  assert.deepEqual(draw(1885.5, 0), [1, true, [0, 1, 2]]);
  assert.equal(poles.attributes.from.array[0], 10);
  assert.deepEqual(draw(1887, Math.PI), [false, false, false], "Behind the eye");
}
console.log(`${pieces.length} pieces of the town, checked at 12 views`);
