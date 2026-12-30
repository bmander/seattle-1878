// What of the mill and of the engines waits until somebody comes near: until then there is a plain
// outside of the engines and the bare hall of the mill, and nobody can tell from the way anything
// stands or runs whether the rest is there.
import assert from "node:assert/strict";
import * as T from "three";
import miller from "../data/orders/miller.json" with { type: "json" };
import { assembled } from "../src/engines/engineModel.js";
import { distant } from "../src/engines/engineOutside.js";
import { engines } from "../src/engines/engines.js";
import { Locomotive } from "../src/engines/locomotive.js";
import { Line } from "../src/engines/rails.js";
import { trains } from "../src/engines/trains.js";
import { DRAWN, MADE, millworks, order, places, toMill } from "../src/mill/millDates.js";
import { stations } from "../src/mill/millPlan.js";
import { landmarks } from "../src/places.js";
import { whole } from "../src/spare.js";
import { when } from "../src/time.js";
import "./kit/page.mjs";
import { check, finish, near, notes } from "./kit/check.mjs";
import { json } from "./kit/files.mjs";

const { hypot, cos, sin } = Math;
const city = json("public/coast/index.gz"), { place, waterfront } = city, none = () => null;
const bytes = (group) => {
  let sum = 0;
  group.traverse(({ geometry }) => { for (const a of Object.values(geometry?.attributes ?? {})) sum += a.array.byteLength; });
  return sum;
};
const meshes = (group) => { const all = []; group.traverse((m) => m.isMesh && all.push(m)); return all; };
const until = async (so) => { for (let i = 0; i < 1500 && !so(); i++) await new Promise((done) => setTimeout(done, 10)); assert(so(), "It never came"); };

await check("an engine from afar has the size, the trucks and the light of the engine herself", () => {
  let far = 0, all = 0;
  for (const spec of engines) {
    const loco = new Locomotive(spec, new Line(place.railways[spec.line])), a = whole(distant(spec, loco)), b = whole(assembled(spec));
    for (const model of [a, b]) model.show(loco, 0, 0);
    const [p, q] = [a, b].map(({ group }) => new T.Box3().setFromObject(group, true));
    for (const end of ["min", "max"]) assert(p[end].distanceTo(q[end]) < 0.06, `${spec.name}: ${end} is ${p[end].distanceTo(q[end])} m off`);
    assert.deepEqual(a.pivots, b.pivots);
    assert.equal(!!a.drive, !!b.drive);
    if (a.drive) assert.deepEqual([a.drive.position.x, a.trail.position.x], [b.drive.position.x, b.trail.position.x]);
    assert.equal(a.cab, undefined, "nobody can climb up");
    assert(meshes(a.group).length <= 5, `${meshes(a.group).length} meshes`);
    for (const m of meshes(a.group)) assert(m.geometry.attributes.position.array.every(Number.isFinite), spec.name);
    // The lamp and the fire shine as they do on her.
    const lights = (model) => meshes(model.group).map((m) => m.material.uniforms?.power?.value).filter((v) => v !== undefined).sort();
    for (const v of lights(a)) assert(lights(b).includes(v), `a light of ${v}`);
    far += bytes(a.group), all += bytes(b.group);
  }
  notes.push(`${(far / 1e6).toFixed(1)} MB of ${(all / 1e6).toFixed(1)}`);
  assert(far < all / 5);
});
await check("the engine takes her place without a move", async () => {
  const town = trains(new T.Scene(), place, none), train = town.find("denny"), { loco, model } = train;
  const state = () => JSON.stringify([loco.s, loco.v, loco.theta, loco.boiler, loco.fire, train.points, train.cars.map((m) => m.matrixWorld.elements)]);
  const at = () => { train.model.group.updateMatrixWorld(true); return [train.model.group, train.model.drive, train.model.trail].flatMap((m) => [...m.matrixWorld.elements]); };
  const [x, y] = train.points[0], was = state(), stood = at();
  town.nearest(x + 700, y);
  town.approach(1);
  assert.equal(train.coming, null, "nobody asks for her from 700 m");
  town.approach(3);
  assert(train.coming, "but with a glass one does");
  await until(() => train.model !== model);
  assert(train.model.cab && train.model.places && train.model.group.userData.train === train);
  assert.equal(model.group.parent, null, "there is only one of her");
  assert.equal(state(), was);
  at().forEach((v, i) => near(v, stood[i], 1e-9, "where she stands"));
  assert(!town.find("bode").coming, "those at the other end of the town wait");
  // Once she is there nothing is made anew.
  const { model: now } = train;
  town.nearest(x + 5000, y), town.approach(1), town.nearest(x, y), town.approach(1);
  assert.equal(train.model, now);
});
await check("an engine is on her way long before one could tell", () => {
  const town = trains(new T.Scene(), place, none), train = town.find("denny"), [x, y] = train.points[0];
  town.nearest(x + 250, y);
  town.approach(0.78);
  assert(train.coming, "250 m off, and the eye is wide open in a cab");
});
await check("the mill and the house come near them, in their years", () => {
  const pose = { x: 0, y: 0, z: 0 }, mill = millworks({ city, pose }), { origin: [ox, oy], angle } = waterfront;
  const at = (year, x, y) => (when.set(year), Object.assign(pose, { x, y }), mill.needed());
  // Metres west of the hall, along its ridge.
  const west = (far) => [ox - far * cos(angle), oy - far * sin(angle)];
  near(toMill(waterfront, ...west(100)), 100, 1e-6);
  assert(at(1878.33, ...west(300)) && !at(1878.33, ...west(700)) && !at(1885, ...west(10)) && !at(1870, ...west(10)));
  const [lotX, lotY] = miller.site.at;
  assert(at(1883, lotX + 350, lotY) && !at(1884.5, lotX, lotY));
  assert.deepEqual(landmarks.slice(0, 2).map((q) => at(1878.33, ...q.at)), [true, true], "the first stops see the lot");
  assert(DRAWN + 100 < MADE, "Time to make them, for whoever runs");
  when.set(1878.33);
  assert(stations.every(({ id }) => mill.has(id)) && !mill.has("board") && !mill.has(null));
  when.set(1892);
  assert(!mill.has("saw"), "Not even by a link once it has burned");
  assert.deepEqual([order.id, order.at, places], [miller.id, miller.site.at, stations.map(({ id }) => id)]);
});
await check("the house of one's own lumber shows from everywhere", () => {
  const kept = { [miller.id]: { stacked: [0], asked: false, job: null } }, { localStorage: was } = globalThis;
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => JSON.stringify(kept) } });
  try {
    when.set(1878.5);
    assert(millworks({ city, pose: { x: 3000, y: 3000 } }).needed());
  } finally { Object.defineProperty(globalThis, "localStorage", { configurable: true, value: was }); }
  assert(!millworks({ city, pose: { x: 3000, y: 3000 } }).needed());
});
await check("the machines grow a little at a time, and to the same end", async () => {
  const { millModel } = await import("../src/mill/millModel.js");
  const [slow, fast] = [0, 1].map(() => millModel(new T.Scene(), waterfront)), steps = [];
  for (let from = performance.now(), now; slow.grow(); from = now) steps.push((now = performance.now()) - from);
  fast.grow(Infinity);
  assert(slow.ready && fast.ready);
  assert.equal(bytes(slow.group), bytes(fast.group));
  assert.deepEqual(meshes(slow.group).map((m) => m.name), meshes(fast.group).map((m) => m.name));
  assert(steps.length > 35, `${steps.length} steps`);
  notes.push(`${steps.length} steps, half of them under ${steps.sort((a, b) => a - b)[steps.length >> 1].toFixed(1)} ms`);
});
finish("What comes when somebody is near");
