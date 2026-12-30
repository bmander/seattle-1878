// The pieces in which the town is drawn hold all that can be seen, and nothing else does.
import assert from "node:assert/strict";
import * as T from "three";
import { culled, enclose, numbered, split, splitLarge, squares } from "../src/chunks.js";
import { prepareMethodist } from "../src/city.js";
import { randomSeries } from "../src/evening.js";
import { felling, lives } from "../src/lives.js";
import { GABLES, LOWER, prepareMill } from "../src/mill.js";
import { FIRE, WALK, when } from "../src/time.js";
import { clearing, dig, lift, TRENCH } from "../src/clearing.js";
import { hiding } from "../src/hidden.js";
import { END, ENDS, living } from "../src/later/ground/living.js";
import { dayOf } from "../src/later/ground/compact.js";
import { sift } from "../src/sift.js";
import { json, meshes } from "./kit/files.mjs";

const city = json("public/coast/index.gz");
lives.load(city);
felling.load(city);
const scene = new T.Scene(), [town] = meshes("public/coast/base.bin");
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
const pieces = split(base);
{
  // A piece is not divided again.
  let count = 0;
  for (const _ of splitLarge(scene)) count++;
  assert.equal(count, 2, "The base again, which stays as it is, and the outer town");
  scene.traverse((m) => assert(!m.name.endsWith("part") || !m.children.length, "A piece has pieces"));
}
const camera = new T.PerspectiveCamera(60, 16 / 9, 0.075, 1800);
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
const key = (a, i) => `${a[i]},${a[i + 1]},${a[i + 2]}`, at = new T.Vector3(), place = new T.Vector3();
let most = 0;
function compare(name) {
  const drawn = new Map(), whole = geometry.index.array;
  for (const { m, g, faces } of pieces) if (m.visible) {
    const { count } = g.drawRange, { own } = numbered(faces, whole), list = Array.from(g.index.array.subarray(0, count), (i) => own[i]);
    for (let i = 0; i < count; i += 3) {
      const k = key(list, i);
      drawn.set(k, (drawn.get(k) ?? 0) + 1);
      assert(lives.alive(owner.getX(list[i])), name + ": what does not stand is drawn");
    }
    // The corners of a piece are those of the whole mesh.
    own.forEach((v, i) => {
      for (const [n, a] of Object.entries(g.attributes)) if (n !== "position") for (let k = 0; k < a.itemSize; k++) assert.equal(a.getComponent(i, k), geometry.attributes[n].getComponent(v, k));
      const off = at.fromBufferAttribute(g.attributes.position, i).applyMatrix4(m.matrixWorld).distanceTo(place.fromBufferAttribute(position, v));
      assert(off < 0.0005, `${name}: a corner lies ${off} m beside its place`);
      most = Math.max(most, off);
    });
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
// Once a list is on the card the page lets it go. A card that has lost it gets the same again.
function again(keeper, name) {
  const { version } = keeper, before = keeper.array.slice();
  keeper.onUploadCallback();
  assert.equal(keeper.held, null, name + " stays in the page");
  assert.deepEqual(keeper.array, before, name + " comes back otherwise");
  assert.equal(keeper.version, version);
}
for (const [year, phase] of [[WALK, 0], [1872.5, GABLES | LOWER], [1885, 0], [FIRE, 0]]) {
  when.set(year), church(year), mill(phase);
  for (const yaw of [0, 2.1, 4.2]) {
    look(-250, -480, -30, yaw);
    const [needed, drawn] = compare(`${year}, ${yaw}`);
    assert(needed && drawn < 0.6 * total, `${drawn} of ${total} triangles for ${needed}`);
    if (yaw === 0) for (const { m, g } of pieces) if (m.visible) for (const a of [g.index, ...Object.values(g.attributes)]) again(a.data ?? a, "A list of a piece");
  }
}

{
  // A ray finds the same in the pieces as in the whole mesh, also after the church and the
  // mill have changed, and where the mesh has moved or has several materials.
  const rand = randomSeries(11), caster = new T.Raycaster(), way = new T.Vector3(), { raycast } = T.Mesh.prototype;
  let found = 0, slow = 0, fast = 0;
  function same(mesh, from) {
    caster.set(from, way.set(rand() - 0.5, 0.5 * rand() - 0.4, rand() - 0.5).normalize());
    caster.near = 0.1, caster.far = 600;
    const all = [], few = [], start = performance.now();
    raycast.call(mesh, caster, all);
    const middle = performance.now();
    mesh.raycast(caster, few);
    fast += performance.now() - middle, slow += middle - start;
    const plain = (hits) => hits.map(({ distance, point, faceIndex, face, object, uv }) => [distance, point.toArray(), faceIndex, face.a, face.b, face.c, face.materialIndex, face.normal.toArray(), object === mesh, uv?.toArray()]);
    assert.deepEqual(plain(few), plain(all));
    found += all.length;
  }
  for (const [year, phase] of [[WALK, 0], [1872.5, GABLES | LOWER], [1885, 0]]) {
    when.set(year), church(year), mill(phase);
    for (let i = 0; i < 12; i++) same(base, at.set(-300 + 300 * rand(), -45 + 40 * rand(), 300 + 250 * rand()));
  }
  assert(found > 50, `${found} hits`);
  assert(fast < slow / 3, `A click takes ${fast.toFixed(0)} ms in the pieces and ${slow.toFixed(0)} ms in the whole`);
  const ball = new T.SphereGeometry(20, 150, 100), half = ball.index.count / 2;
  ball.addGroup(0, half, 1), ball.addGroup(half, half - 300, 1);
  const moved = new T.Mesh(ball, [new T.MeshBasicMaterial(), new T.MeshBasicMaterial({ side: T.DoubleSide })]);
  moved.position.set(3, 4, 5), moved.rotation.y = 1, moved.updateMatrixWorld();
  assert(split(moved, { owners: false, most: 500 }).length > 3);
  found = 0;
  for (let i = 0; i < 40; i++) same(moved, at.set(10 * rand(), 10 * rand(), 10 * rand()));
  assert(found > 30, `${found} hits`);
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
  street.setAttribute("life", list([1885, 1890, 1885, 1890, 1885, 1890, 1880, 1885, 1880, 1885, 1880, 1885].map(dayOf), 2, T.BufferAttribute));
  street.setIndex([0, 1, 2, 3, 4, 5]);
  const [a, b, c] = [poles, wires, street].map((g) => new T.Mesh(g));
  group.add(a, b, c);
  for (const m of [a, b, c]) m.userData.reach = 100;
  a.name = "Later posts";
  const square = { group, faces: c, tops: 1, far: 0 };
  living(square, 100);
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
  again(street.index, "The index of a street");
  for (const name of ["from", "life"]) again(poles.attributes[name], "A list of poles");
  // Far off a post is drawn without its upper end.
  assert.equal(poles.drawRange.start, 0);
  square.far = ENDS, a.userData.reach = 2 * ENDS;
  draw(1887, 0);
  assert.equal(poles.drawRange.start, END[a.name]);
  square.far = 0, a.userData.reach = 100;
  assert.deepEqual(draw(1892, 0), [1, false, false]);
  assert.equal(poles.attributes.from.array[0], 20, "The pole of 1886 comes first");
  assert.deepEqual(draw(1885.5, 0), [1, true, [0, 1, 2]]);
  assert.equal(poles.attributes.from.array[0], 10);
  assert.deepEqual(draw(1887, Math.PI), [false, false, false], "Behind the eye");
}
{
  // A box counts as hidden only if every ray to it meets a wall first.
  when.set(WALK), church(WALK), mill(0);
  const walls = hiding(base), both = new T.Matrix4(), box = new T.Box3(), ray = new T.Ray(), hit = new T.Vector3();
  let tried = 0, hidden = 0;
  const rand = randomSeries(7);
  const corners = [0, 1, 2, 3].map(() => new T.Vector3()), blocked = (to) => {
    ray.origin.copy(camera.position);
    const far = ray.direction.subVectors(to, ray.origin).length();
    ray.direction.divideScalar(far);
    return walls.list.some((k) => {
      corners.forEach((c, i) => c.fromArray(walls.panels.at, 12 * k + 3 * i));
      const [a, b, c, d] = corners;
      return [[a, b, c], [a, c, d]].some((t) => ray.intersectTriangle(...t, false, hit) && hit.distanceTo(ray.origin) < far);
    });
  };
  for (const [x, y, z] of [[-250, -480, -30], [-180, -330, -20], [-300, -420, -45], [60, -300, 12]]) for (let turn = 0; turn < 6; turn++) {
    look(x, y, z, turn, 0.2 * rand() - 0.1);
    walls.look(camera, both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), Math.fround(WALK));
    for (let i = 0; i < 60; i++) {
      const far = 20 + 300 * rand(), way = turn + rand() - 0.5, size = 2 + 25 * rand();
      box.setFromCenterAndSize(at.set(x + far * Math.cos(way), z + 10 * rand() - 5, -y - far * Math.sin(way)), hit.set(size, 2 + 8 * rand(), size));
      tried++;
      if (!walls.hides(box)) continue;
      hidden++;
      for (let n = 0; n < 12; n++) {
        const to = new T.Vector3(box.min.x + rand() * size, box.min.y + rand() * (box.max.y - box.min.y), box.min.z + rand() * size), on = to.clone().project(camera);
        if (Math.abs(on.x) < 1 && Math.abs(on.y) < 1) assert(blocked(to), "A box in view counts as hidden");
      }
    }
  }
  assert(hidden > tried / 20, `${hidden} of ${tried} boxes are hidden`);
  // A house that is gone hides nothing, and neither does a wall with a street dug through it.
  for (const k of walls.list) assert(lives.alive(walls.panels.owners[k], WALK));
  const count = walls.list.length, heights = new Float32Array(2 * TRENCH.layers * TRENCH.wide * TRENCH.high).fill(-20), days = new Float32Array(heights.length);
  for (let i = 1; i < heights.length; i += 2) (heights[i] = 1), (days[i - 1] = -1), (days[i] = 99);
  dig(heights, days);
  walls.look(camera, both, Math.fround(WALK));
  assert(walls.list.length < count, "Walls that a street cuts still hide");
  lift();
  console.log(`${hidden} of ${tried} boxes behind walls`);
}
// The sphere about a mesh is that of three.js, found sooner.
for (const mesh of town.children) {
  const { position } = mesh.geometry.attributes, one = new T.BufferGeometry().setAttribute("position", position), other = one.clone();
  one.computeBoundingSphere(), enclose(other);
  assert.deepEqual(other.boundingSphere, one.boundingSphere);
}
console.log(`${pieces.length} pieces of the town, checked at 12 views. No corner lies more than ${(1000 * most).toFixed(2)} mm beside its place`);
