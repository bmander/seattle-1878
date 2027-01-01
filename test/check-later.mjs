// The later town without a screen: every kind builds, is closed and stays within its
// budget, and picking and walking follow the date.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { check, gather, modelNames, models } from "../src/later/bundle.mjs";
import { createCrew } from "../src/crew.js";
import { floors, squares, survey } from "../src/later/layout.js";
import { Kit, Sink, raise, shell } from "../src/later/town.js";
import { KINDS, ROOFS, STYLES, WALLS, footprint, frame, plan } from "../src/later/plan.js";
import { mass, roofAt } from "../src/later/mass.js";
import { WINDOWS, openings, paint, surface } from "../src/later/styles.js";
import { packLife } from "../src/later/days.js";
import { packYear } from "../src/later/ground/compact.js";
import { landmark, landmarkNames, landmarksTwice } from "../src/later/landmarks/index.js";
import "./kit/page.mjs";

for (const file of models()) await import("../src/later/landmarks/" + file);
assert.deepEqual(landmarksTwice(), [], "Two landmarks have one name");
const samples = JSON.parse(readFileSync("data/later/samples/gallery.json", "utf8"));
const flat = () => 0, slope = (x, y) => 0.18 * x - 0.11 * y;

// The triangles of one building, as three points in its own frame.
function solid(r, ground = flat, near = false) {
  const [e] = survey([{ at: [0, 0], ...r }], ground), kit = new Kit(new Sink(256));
  const said = [], old = console.error;
  console.error = (text) => said.push(text);
  raise(kit, e, near);
  console.error = old;
  assert.deepEqual(said, [], r.id + " fails to build");
  const { sink } = kit, p = sink.position, list = [];
  for (let i = 0; i < 3 * sink.count; i++) assert(Number.isFinite(p[i]), `${r.id} has a point without a place`);
  for (let i = 0; i < sink.indices; i++) assert(sink.index[i] < sink.count, `${r.id} points past its last corner`);
  for (let i = 0; i < sink.indices; i += 3) list.push([0, 1, 2].map((k) => {
    const j = 3 * sink.index[i + k], x = p[j] - e.q.x, y = -p[j + 2] - e.q.y;
    return new T.Vector3(x * e.q.c + y * e.q.s, y * e.q.c - x * e.q.s, p[j + 1] - e.floor);
  }));
  return { e, list, kit };
}
const hit = new T.Vector3();
function meets(list, from, way) {
  const ray = new T.Ray(new T.Vector3(...from), new T.Vector3(...way).normalize());
  let best = Infinity;
  for (const [a, b, c] of list) if (ray.intersectTriangle(a, b, c, false, hit)) best = Math.min(best, hit.distanceTo(ray.origin));
  return best;
}
// No hole in the roof and none in the walls, sounded on a grid that misses the edges.
function closed(r, list, e, name) {
  const q = e.q, p = plan(e.r, e.seed);
  if (q.ring || r.kind === "tank" || r.roof === "cone") return;
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const u = q.w * ((i + 0.537) / 5 - 0.5), v = q.d * ((j + 0.519) / 5 - 0.5), d = meets(list, [u, v, 90], [0, 0, -1]);
      assert(d < 90 - 0.6 * p.high, `${name} has a hole in its roof at ${u.toFixed(1)}, ${v.toFixed(1)}`);
    }
  for (const [x, y, w] of [[1, 0, q.d], [-1, 0, q.d], [0, 1, q.w], [0, -1, q.w]])
    for (let i = 0; i < 4; i++) {
      const along = w * ((i + 0.531) / 4 - 0.5), z = Math.min(1.37, 0.6 * p.high);
      const d = meets(list, x ? [0.013, along, z] : [along, 0.017, z], [x, y, 0]);
      assert(d < 90, `${name} is open on a side`);
    }
}

{
  // Every kind with every roof, on the flat and on a hill, once from afar and once from near.
  let built = 0, most = 0;
  for (const kind of KINDS)
    for (const roof of [undefined, ...ROOFS]) {
      const size = { outhouse: [1.3, 1.5], shed: [4, 6], dwelling: [8, 11] }[kind] ?? [16, 22];
      const r = { id: `${kind}-${roof}`, kind, size, storeys: ["shed", "outhouse", "tank", "boathouse"].includes(kind) ? 1 : 2, ...(roof && { roof }), wings: size[0] > 6 ? [[0, size[1] / 2 + 1.5, 4, 3, 1], [size[0] / 2 + 1, 0, 2, 5, 2]] : [], turn: 32, built: [1888, 1890] };
      const { list, e } = solid(r);
      if (kind !== "tank") closed(r, list, e, r.id);
      solid(r, slope);
      const near = solid(r, slope, true).list.length;
      assert(near < 16000, `${r.id} has ${near} triangles near by`);
      most = Math.max(most, list.length);
      built++;
    }
  // A house whose gables are cut back at the top, and a wing with heights of its own.
  for (const ridge of ["in", "across"]) {
    const r = { id: "clip-" + ridge, kind: "dwelling", at: [0, 0], size: [6, 11], storeys: 2, roof: "gable", ridge, wall: 6, rise: 2.4, clip: 0.9, wings: [[0, 7, 4, 3, 1, "gable", "in", 2.4, 1.1]], built: [1888, 1890] };
    const { list, e } = solid(r);
    closed(r, list, e, r.id);
    const { main, wings: [wing] } = plan(r), roof = (v) => roofAt(mass(main), 0, v);
    assert(Math.abs(roof(ridge === "in" ? -5.49 : 0) - (ridge === "in" ? 7.5 : 8.4)) < 0.05 && Math.abs(roof(0) - 8.4) < 1e-9);
    assert(wing.high === 2.4 && wing.rise === 1.1);
  }
  for (const walls of WALLS) for (const kind of ["dwelling", "block", "warehouse", "church"]) solid({ id: walls + kind, kind, walls, size: [12, 18], storeys: 2 });
  for (const style of STYLES) for (const storeys of [1, 2, 3.5, 6]) solid({ id: style + storeys, kind: "block", style, storeys, size: [20, 30], shop: ["front", "left"], party: ["right"] });
  assert(most < 700, `A plain building takes ${most} triangles`);
  // An ordinary house is what the town is made of.
  let sum = 0;
  for (let i = 0; i < 200; i++) sum += solid({ id: "H" + i, kind: "dwelling", size: [6 + (i % 5), 9 + (i % 4)], storeys: 1 + (i % 4) / 2, wings: i % 3 ? [[1, 6 + (i % 4) / 2, 4, 3, 1]] : [] }).list.length;
  assert(sum / 200 < 100, `A house takes ${sum / 200} triangles`);
  console.log(`Verified ${built} later buildings of all kinds and roofs, a house in ${Math.round(sum / 200)} triangles.`);
}
{
  const kinds = new Set(samples.map((r) => r.kind)), roofs = new Set(samples.map((r) => r.roof)), styles = new Set(samples.map((r) => r.style));
  for (const k of KINDS) assert(kinds.has(k), "No sample of " + k);
  for (const k of ROOFS.filter((k) => k !== "cone")) assert(roofs.has(k), "No sample of a roof " + k);
  for (const k of STYLES) assert(styles.has(k), "No sample of the style " + k);
  for (const r of samples) {
    assert.deepEqual(check({ at: [0, 0], ...r }, modelNames()), [], r.id);
    const { list, e } = solid(r);
    if (!r.model) closed(r, list, e, r.id);
    solid(r, slope, true);
    solid(r, () => NaN);
  }
  assert(landmarkNames().length >= 2);
  for (const name of landmarkNames()) {
    assert(typeof landmark(name) === "function");
    const r = samples.find((s) => s.model === name) ?? gather().records.find((s) => s.model === name) ?? { id: name, kind: "block", size: [24, 24], model: name };
    const far = solid({ ...r, model: name }).list.length, near = solid({ ...r, model: name }, flat, true).list.length;
    // On a slope the steps, footings and porches get other lengths.
    for (const way of [slope, (x, y) => -slope(x, y)]) solid({ ...r, model: name }, way, true);
    assert(far < 8000 && near < 60000, `${name} takes ${far} triangles from afar and ${near} near by`);
  }
  console.log(`Verified ${samples.length} samples and ${landmarkNames().length} landmarks.`);
}
{
  // The places of the windows, which the shader works out by itself, lie within the wall.
  for (const window of Object.keys(WINDOWS)) for (const high of [2.4, 3.1, 9]) {
    const f = { storeys: high > 5 ? 3 : 1, first: 3.2, bays: 4, window, top: window, ground: "same", door: 15 };
    for (const o of openings(f, 12, high)) assert(o.x - o.w / 2 > 0 && o.x + o.w / 2 < 12 && o.y >= 0 && o.y + o.h < high, window + " leaves its wall");
  }
  assert.throws(() => paint("mauve"), /mauve/);
  assert.throws(() => surface("velvet"), /velvet/);
  assert(packYear(-Infinity) === 0 && packYear(Infinity) > 65000 && packYear(1889.43) === 39430);
  // The houses keep the same numbers but for the day of the fire, see check-fire.mjs.
  assert(packLife(-Infinity) === 0 && packLife(Infinity) > 65000 && packLife(1878.5) === packYear(1878.5));
  // A record says in words what is wrong with it.
  const said = (r) => check({ id: "Q", kind: "dwelling", at: [0, 0], size: [5, 5], ...r }).join("; ");
  assert.equal(said({}), "");
  assert.match(said({ kind: "castle" }), /kind is "castle", but has to be one of dwelling/);
  assert.match(said({ size: [5] }), /size/);
  assert.match(said({ wings: [[0, 0, 4]] }), /wings/);
  assert.match(said({ built: [1890, 1885] }), /built/);
  assert.match(said({ colour: "red" }), /unknown field colour/);
  assert.equal(said({ built: [1888.27, 1893.5], gone: [1893.5, null], porches: [[0, -3, 5, 2, 1]] }), "");
}
{
  // Picking and walking go by the date, on every side of a turned house and of a wedge.
  const { createLater } = await import("../src/later/index.js");
  const heard = new Set(), when = { now: 1885, get clock() { return this.now; }, on: (fn) => (heard.add(fn), () => heard.delete(fn)) };
  const move = (year) => ((when.now = year), heard.forEach((fn) => fn(year)));
  const viewer = { scene: new T.Scene(), far: new T.Scene(), material: { uniforms: { visibility: { value: 0 }, seaPass: { value: 0 } } } };
  const terrain = { height: flat, valid: () => true, clear: () => true };
  const records = [
    { id: "A", name: "House", kind: "dwelling", at: [40, 30], size: [8, 12], turn: 30, storeys: 2, porch: "full", built: [1880, 1880], gone: [1889.43, 1889.43] },
    { id: "B", kind: "block", walls: "brick", outline: [30, 14, 38, 14, 60, 50, 20, 50], storeys: 3, built: [1890, 1890], gone: [1893.5, null] },
    { id: "C", kind: "shed", at: [500, 500], size: [4, 4], built: [1890, 1890] },
  ];
  const later = await createLater({ viewer, city: {}, terrain, when, records });
  assert.equal((await later.ready).buildings, 3);
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 1800);
  camera.position.set(40, 2, 40);
  const look = () => {
    later.update({}, camera);
    return later.pick({ ray: new T.Ray(new T.Vector3(40, 3, 10), new T.Vector3(0, 0, -1)), far: 100 });
  };
  const ground = later.extend(terrain);
  let found = look();
  assert.equal(found.record.id, "A");
  assert(found.distance > 2 && found.distance < 40 && found.site.name === "House" && Array.isArray(found.site.controls));
  assert(!ground.valid(40, 30) && ground.valid(25, 48) && ground.valid(500, 500));
  // The porch lies outside the footprint, and is closed too.
  const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6);
  assert(!ground.valid(40 + 6.9 * s, 30 - 6.9 * c) && ground.valid(40 + 9 * s, 30 - 9 * c));
  assert(!ground.clear(20, 30, 60, 30) && ground.clear(20, 10, 60, 10));
  move(1889.7);
  assert.equal(look(), null);
  assert(ground.valid(40, 30) && ground.clear(20, 30, 60, 30));
  move(1891);
  found = look();
  assert.equal(found.record.id, "B");
  assert(!ground.valid(25, 48) && ground.valid(25, 20) && !ground.valid(500, 500));
  // A far square is drawn with the landscape and hides the town behind it.
  const seen = (scene) => scene.children[0].children.filter((m) => m.visible).map((m) => m.material.colorWrite);
  camera.position.set(40, 2, 400);
  later.update({}, camera);
  assert(seen(viewer.far).every(Boolean) && seen(viewer.scene).every((colour) => !colour) && seen(viewer.far).length);
  camera.position.set(40, 2, -8);
  later.update({}, camera);
  assert(seen(viewer.scene).some(Boolean));
  later.dispose();
  assert(!viewer.scene.children.length && !viewer.far.children.length && !heard.size);
  // A dropped line loses no houses.
  const old = console.error, warn = console.warn, asked = [], town = async (lost, change = (made) => made) => {
    let failed = 0;
    const own = createCrew({}), crew = { ...own, call: (...how) => (asked.push(how[0]), failed++ < lost ? Object.assign(Promise.reject(Error("no line")), { ahead() {}, cancel() {} }) : Object.assign(own.call(...how).then(change), { ahead() {}, cancel() {} })) };
    const later = await createLater({ viewer, city: {}, terrain, when, records, laid: { order: {}, crew, floors: null, awaits: () => false } });
    await later.ready;
    return later;
  };
  console.error = console.warn = () => {};
  const whole = await town(0), again = await town(1);
  const sum = (later) => later.stats.triangles;
  assert(sum(again) === sum(whole) && sum(whole) > 0 && sum(whole) < sum(later), "Houses are missing after an order that failed");
  again.dispose();
  // A plain house in the place of a model has walls of its own, which do not stay.
  move(1885);
  for (const plain of [false, true]) {
    const other = await town(0, (made) => (made.forEach(({ houses }) => houses.forEach((house) => Object.assign(house, { plain, solids: [[0, 200, 4, 4]] }))), made));
    assert.equal([1, -1].some((way) => other.built(40 + 100 * way, 30 + 200 * Math.cos(Math.PI / 6))), !plain, "Walls beside a house" + (plain ? " that stands for a model" : ""));
    other.dispose();
  }
  // Far houses are rough, and real near by or in a glass. Away again they are as before.
  {
    const rough = sum(whole), full = async (what) => {
      for (let i = 0; i < 400 && !what(); i++) await new Promise((done) => setTimeout(done, 5));
      return what();
    };
    move(1891);
    const go = (y, more = {}, pose = {}) => {
      Object.assign(camera, { zoom: 1, fov: 57, ...more }), camera.position.set(40, 2, -y), camera.lookAt(40, 2, -y - 1000 * Math.sign(-y)), camera.updateProjectionMatrix();
      const step = () => whole.update(pose, camera);
      step();
      return full(() => (step(), whole.settled(Infinity)));
    };
    asked.length = 0;
    assert(await go(-1500) && sum(whole) === rough && !asked.length, "Nobody needs more from afar");
    assert(await go(-1500, { zoom: 5 }) && sum(whole) > rough && asked.every((name) => name === "later.shells"), "A glass brings the real shells");
    const near = sum(whole);
    // Its walls and what the pointer finds are those of the house that one sees.
    assert.equal(whole.pick({ ray: new T.Ray(new T.Vector3(40, 3, 100), new T.Vector3(0, 0, -1)), far: 300 }).record.id, "B");
    assert(whole.faces("B").length > 0);
    const shape = whole.shape("B");
    assert(await go(-1500) && sum(whole) === rough && whole.shape("B") !== shape, "They go with the glass");
    assert(await go(-1500, { fov: 10 }, { photo: {} }) && sum(whole) === near, "A photograph has the real shells");
    assert(await go(-1500, { zoom: 5 }) && await go(-20) && sum(whole) >= near && asked.includes("later.detail"), "Detail near by");
    // Nothing of a house is lost between the two.
    camera.position.set(40, 2, 1500);
    whole.update({}, camera);
    assert(whole.faces("B").length > 0 && whole.drawn("B"));
    whole.dispose();
  }
  console.error = old, console.warn = warn;
  console.log("Verified picking, walking and drawing of the later town by date.");
}
{
  // The ground by date. A house older than the walk asks for year 0 and has the ground of 1878.
  const ground = floors({ height: () => -51.5 }, (x, y, year) => (year < 1880 ? null : -50));
  assert.deepEqual([ground(0, 0, 0), ground(0, 0, 1860), ground(0, 0, 1885)], [-51.5, -51.5, -50], "The ground under a house has the wrong height");
}
{
  // All records, as far as there are any.
  const { records, problems } = gather("data/later/records/", modelNames()), list = survey(records, (x, y) => 5 + 0.02 * x), kit = new Kit(new Sink(1 << 15));
  for (const text of problems.slice(0, 10)) console.warn("data/later/records/" + text);
  const errors = [], old = console.error;
  console.error = (text) => errors.push(text);
  let sum = 0, begun = performance.now();
  for (const chunk of squares(list)) {
    shell(kit, chunk);
    sum += kit.sink.indices / 3;
    for (let i = 0; i < 3 * kit.sink.count; i++) if (!Number.isFinite(kit.sink.position[i])) errors.push("a point without a place in " + chunk.key);
  }
  console.error = old;
  assert.deepEqual(errors.slice(0, 3), []);
  assert(sum < 2.5e6, `The later town takes ${sum} triangles`);
  for (const e of list) assert(footprint(e.r).length && Number.isFinite(e.floor) && frame(e.r).w > 0, e.r.id);
  console.log(`Verified ${list.length} records in ${Math.round(sum / 1000)} thousand triangles, ${Math.round(performance.now() - begun)} ms.`);
}
