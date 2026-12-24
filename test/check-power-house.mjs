// Tests of the power house as a place: the way on foot from the streets to every station,
// over two floors, and the model with its levers. The works have check-power.mjs.
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import * as T from "three";
import { beacon } from "../src/beacon.js";
import { extend } from "../src/city.js";
import { nearRelief } from "../src/horizon.js";
import { base } from "../src/later/ground/base.js";
import { pack } from "../src/later/ground/bake.js";
import { unpack } from "../src/later/ground/pack.js";
import { plan as draw } from "../src/later/ground/plan.js";
import { footing, walk } from "../src/later/ground/walk.js";
import { gather, modelNames } from "../src/later/bundle.mjs";
import { outland } from "../src/outland.js";
import { controlsAt, manifold, named, powerControls } from "../src/power/powerControls.js";
import { distance, inside, outside, powerFloors } from "../src/power/powerFloors.js";
import { board, boilers, doors, dynamos, FLOOR, floors, hole, house, inner, lamps, lanterns, posts, roomOf, solids, stations, UP } from "../src/power/powerPlan.js";
import { decode } from "../src/scene.js";
import { makeTerrain } from "../src/terrain.js";

const { abs, hypot, min, round } = Math, YEAR = 1892.6;
const pen = new Proxy({}, { get: (o, k) => o[k] ?? (k === "measureText" ? () => ({ width: 40, actualBoundingBoxAscent: 1, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 1 }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }) : () => pen), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => pen }) };

// --- The ground, the streets and the neighbours of 1892, as the walk has them.
const gz = (p) => { const d = fs.readFileSync(p); return new Uint8Array(d[0] === 31 ? zlib.gunzipSync(d) : d); };
const bytes = gz("public/grounds.bin"), meta = JSON.parse(new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(10)))), scene = new T.Scene();
decode(bytes, meta, scene, new T.MeshBasicMaterial());
const city = JSON.parse(new TextDecoder().decode(gz("public/coast/index.gz"))), slope = beacon(gz("public/distance/beacon.gz"), new T.Scene(), "").ground;
const old = extend(Object.assign(makeTerrain(scene.getObjectByName("land"), meta.trees), { outland: outland(nearRelief(gz("public/distance/shore.gz"), city), slope, city) }), city);
const { records } = unpack(new Uint8Array(zlib.gunzipSync(pack(".")))), ground = base(old, city), plan = draw(records, ground);
const streets = walk(old, plan, ground, () => YEAR);
const { createLater } = await import("../src/later/index.js");
const viewer = { scene: new T.Scene(), far: new T.Scene(), material: { uniforms: { visibility: { value: 0 }, seaPass: { value: 0 } } } };
const near = gather("data/later/records/", modelNames()).records.filter(({ at }) => at && abs(at[0] - 135) < 90 && abs(at[1] - 457) < 90);
const later = await createLater({ viewer, city, terrain: old, when: { now: YEAR, on: () => () => {} }, records: near, under: (x, y, year) => plan.top(x, y, year)?.z });
await later.ready;
const pose = { x: 0, y: 0, z: 0 }, barn = { north: 1, south: 1 }, cars = [];
const feet = powerFloors(pose, { shut: (side) => barn[side] < 0.6, more: () => cars }), world = feet.extend(later.extend(streets));

// Everywhere one gets by steps of a hand's breadth from a place, as [s, l, z].
const G = 0.15;
function reach(from) {
  const seen = new Map(), queue = [], name = (i, j, z) => `${i},${j},${z > FLOOR + 2 ? 1 : 0}`;
  const add = (i, j, z) => { const k = name(i, j, z); if (!seen.has(k)) { seen.set(k, 1); queue.push([i, j, z]); } };
  add(round(from[0] / G), round(from[1] / G), from[2]);
  for (const [i, j, z] of queue)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const s = (i + a) * G, l = (j + b) * G;
      if (s < -3 || s > house.long + 3 || abs(l) > house.half + 3) continue;
      pose.z = z;
      const [x, y] = outside(i * G, j * G), [X, Y] = outside(s, l);
      if (world.clear(x, y, X, Y)) add(i + a, j + b, world.height(X, Y));
    }
  return queue.map(([i, j, z]) => [i * G, j * G, z - FLOOR]);
}
const gap = (list, [s, l, z]) => min(...list.map(([a, b, c]) => (abs(c - z) < 0.35 ? hypot(a - s, b - l) : 99)));
{
  const at = ([s, l]) => { const [x, y] = outside(s, l); return streets.height(x, y); };
  const list = reach([-2.5, 5.2, at([-2.5, 5.2])]);
  assert(list.length > 60000, `Only ${list.length} places to stand on`);
  for (const { id, at: a, spots = [] } of stations) for (const p of [a, ...spots]) assert(gap(list, p) < 0.12, `No way on foot to ${id} at ${p}`);
  const rooms = { office: [3, -7, UP], clerk: [9, -7.4, UP], corner: [55.6, -5.2, UP], landing: [59.4, 0.4, UP], shop: [47, 1.2, UP], drive: [47, house.half + 1.5, UP], sixth: [house.long + 1.5, -3.4, 0.2], fifth: [-1.8, -7.1, 3.0], smithy: [20, 0, 0], shaft: [44.5, 0, 0.98], east: [76.5, 0.2, 0] };
  for (const [name, p] of Object.entries(rooms)) assert(gap(list, p) < 0.5, `No way on foot to the ${name}, only to ${gap(list, p).toFixed(2)} m`);
  // Both floors lie over each other, and nobody falls from one to the other.
  for (const [s, l] of [[42, 0], [30, 1.2], [56.5, 0.3]]) assert(gap(list, [s, l, 0]) < 0.4 && gap(list, [s, l, UP]) < 0.4, `Two floors at ${s}, ${l}`);
  for (const [s, l, z] of list) {
    if (s < 0 || s > house.long || abs(l) > house.half) continue;
    assert(z >= -0.01 && z < UP + 0.01, `Stands at ${[s, l, z]}`);
    if (z > UP - 0.01) assert(s < 62.5, "The car floor ends at the fire wall");
  }
  // The other ways in lead to the same places.
  const sixth = [house.long + 2.5, -3.4], back = reach([...sixth, at(sixth)]);
  assert(abs(back.length - list.length) < 0.02 * list.length, `From Sixth Street ${back.length}, from Fifth ${list.length}`);
  console.log(`Verified the walk through the power house to ${stations.length} stations, ${list.length} places on two floors`);
}
{
  // Shut doors and cars stand in the way.
  const go = (a, b, z) => { pose.z = FLOOR + z; return world.clear(...outside(...a), ...outside(...b)); };
  assert(go([-1, 5.2], [1.5, 5.2], UP) && go([-1, -0.4], [1.5, -0.4], UP));
  barn.north = 0;
  assert(!go([-1, 5.2], [1.5, 5.2], UP) && go([-1, -0.4], [1.5, -0.4], UP), "One walks through a shut door");
  barn.north = 1;
  cars.push([6, 12.6, 4.1, 6.3]);
  assert(!go([5, 5.2], [8, 5.2], UP), "One walks through a car");
  cars.length = 0;
  assert(!go([20, 8], [20, 10.5], UP) && !go([60, 0], [64, 0], 0) && !go([70, 8], [70, 11], 0), "One walks through a wall");
  assert(!go([hole.s[0] - 0.6, 5], [hole.s[0] + 0.5, 5], UP), "One falls down the stairs");
  // Who comes from nowhere stands on the car floor, and before 1889 there is no house.
  Object.assign(pose, { z: -50 });
  assert.equal(world.height(...outside(42, 0)), FLOOR + UP);
  const gone = powerFloors(pose, { stands: () => false }).extend(streets);
  assert.equal(gone.height(...outside(42, 0)), streets.height(...outside(42, 0)));
  assert(footing(world, ...outside(20, 1.5)));
  assert.equal(distance(...outside(40, 3), FLOOR), 0);
  assert(abs(distance(...outside(-5, 0), FLOOR + UP) - 5) < 1e-9);
  const [s, l] = inside(...outside(31, -4));
  assert(hypot(s - 31, l + 4) < 1e-9);
}
{
  // The plan agrees with itself.
  const holds = ([a, b, c, d], s, l) => s > a && s < b && l > c && l < d;
  for (const [level, list] of Object.entries(solids)) for (const box of list) {
    assert(box.length === 4 && box.every(Number.isFinite) && box[0] < box[1] && box[2] < box[3], `${level}: ${box}`);
    assert(box[0] > inner.s[0] - 0.3 && box[1] < inner.s[1] + 0.3 && box[2] > inner.l[0] - 0.3 && box[3] < inner.l[1] + 0.3, `${level}: ${box} is outside`);
  }
  for (const { at, spots = [], id } of stations) for (const [s, l, z] of [at, ...spots]) assert(!solids[z > 2 ? "up" : "low"].some((b) => holds(b, s, l)), `${id} stands in something`);
  for (const [s, l, z] of [...lamps, ...lanterns]) assert(roomOf(s, l, z) > 0, `A light outside at ${[s, l, z]}`);
  assert(boilers.length === 5 && dynamos.length === 6 && posts.l.length === 2, "What the map counts");
  assert(doors.cars.length === 2 && floors.up.length && board.s < 62);
}
console.log("Verified the plan of the power house");
{
  // The model: every control has a part to take hold of, near enough, and no other in its place.
  const { powerModel } = await import("../src/power/powerModel.js"), { Power } = await import("../src/power/powerWorks.js"), { SITE } = await import("../src/power/powerPlan.js");
  const model = powerModel(new T.Scene(), SITE), power = new Power();
  while (model.grow());
  while (model.detail(true));
  const grabs = new Map(model.grabs.map((g) => [g.name, g]));
  assert.equal(grabs.size, model.grabs.length, "A lever twice: " + model.grabs.map((g) => g.name).filter((n, i, all) => all.indexOf(n) !== i));
  const box = (g) => new T.Box3().setFromObject(g), origin = model.group.matrixWorld.clone().invert(), eye = new T.Vector3(), centre = new T.Vector3();
  model.show(power, 0, 0, eye);
  model.group.updateMatrixWorld(true);
  for (const { id, at, spots } of stations) {
    const here = [];
    for (const c of controlsAt(id)) {
      if (c.apart) continue;
      const names = c.of ? powerControls[id].find((q) => q.id === c.of).steps.map((n) => c.id + n) : [c.id];
      names.forEach((name, i) => {
        const g = grabs.get(name);
        assert(g, `Nothing to take hold of for ${id}: ${name}`);
        assert.equal(named(name).id, c.id);
        box(g).getCenter(centre).applyMatrix4(origin);
        const [s, l, z] = (c.of === powerControls[id][0].id && spots?.[i]) || at;
        const far = eye.set(s, z + 1.62, -l).distanceTo(centre);
        assert(far < 3.35, `${name} is ${far.toFixed(2)} m from the eye at ${id}`);
        here.push([name, centre.clone()]);
      });
    }
    for (let i = 0; i < here.length; i++) for (let j = 0; j < i; j++) assert(here[i][1].distanceTo(here[j][1]) > 0.03, `${here[i][0]} and ${here[j][0]} are in one place`);
  }
  for (const g of model.grabs) assert(manifold[named(g.name).id] || Object.values(powerControls).flat().some((c) => c.id === g.name), `No control for ${g.name}`);
  for (const name of ["exhaust", "stack1", "stack2", "board", "doorA", "doorB", "gong", "telephone", "header", ...["N", "S"].flatMap((x) => ["cylinder" + x, "crank" + x, "wheel" + x]), ...[1, 2, 3, 4, 5].flatMap((n) => ["door" + n, "safety" + n]), ...[1, 2, 3, 4, 5, 6].map((n) => "dynamo" + n), "pump1", "pump2", "pump3"])
    assert(model.places[name]?.isVector3, "No place " + name);
  // It stays within its walls, in a sensible number of pieces, and moves without a wrong number.
  let triangles = 0, meshes = 0;
  const count = () => model.group.traverse((m) => { if (m.geometry && !grabs.has(m.name)) { triangles += ((m.geometry.index ?? m.geometry.attributes.position).count / 3) * (m.count ?? 1); meshes++; } });
  count();
  assert(triangles > 2e5 && triangles < 1.6e6, `${round(triangles)} triangles`);
  assert(meshes < 900, `${meshes} meshes`);
  for (const what of [() => {}, () => power.cold(), () => power.reset(), ...["wheel", "head", "crown", "armature", "shaft"].map((what) => () => { power.reset(); power.wrecked = { what, where: what === "crown" || what === "armature" ? 3 : "north" }; })]) {
    what();
    for (let i = 0; i < 12; i++) { if (!power.wrecked) power.step(1 / 30); model.show(power, i / 30, 1 / 30, eye); }
    model.group.updateMatrixWorld(true);
    model.group.traverse((m) => assert(m.matrixWorld.elements.every(Number.isFinite), "A wrong number in " + (m.name || "a part")));
  }
  console.log(`Verified the model of the power house: ${round(triangles / 1000)} thousand triangles in ${meshes} pieces, ${model.grabs.length} levers`);
}

// --- A click on a house of the town is none for the power house. ---
{
  // A page that answers everything, since only the click is of interest. See check-mill.mjs.
  const any = new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === Symbol.iterator ? [][Symbol.iterator].bind([]) : any), apply: () => any, construct: () => any, set: () => true });
  Object.assign(globalThis, { document: any, window: any });
  const { tending } = await import("../src/power/tending.js");
  const house = tending({ viewer: { scene: new T.Scene() }, terrain: () => ({ valid: () => false }), pose: { x: 1e4, y: 1e4, z: 0 }, canvas: any, reducedMotion: any, sound: any, api: any });
  const wall = new T.Mesh(), tile = new T.Group().add(wall);
  // A tile of the town may carry what it likes.
  tile.userData.power = () => {};
  assert.equal(house.pick({ object: wall, point: new T.Vector3(), face: { normal: new T.Vector3(1, 0, 0) } }), false);
  console.log("Verified that a click on a house is none for the power house");
}
