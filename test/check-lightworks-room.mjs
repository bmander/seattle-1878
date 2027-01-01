// Tests of the first electric station as a place: its record and its plan, the way on foot from
// Jackson Street to every place in the shed, the model, the book and the voice. How it works
// is in check-lightworks.mjs.
import "./kit/page.mjs";
import assert from "node:assert/strict";
import * as T from "three";
import { laterTown } from "./kit/later.mjs";
import { thing, things } from "../src/lightworks/lightControls.js";
import { distance, inside, lightFloors, outside } from "../src/lightworks/lightFloors.js";
import { END, FLOOR, FULL, house, LIT, lookout, SITE, solids, stands, START, stations } from "../src/lightworks/lightPlan.js";
import { strikes } from "../src/lightworks/lightSound.js";
import { blows, LightVoice, outputs, quiet } from "../src/lightworks/lightVoice.js";
import { CURRENT } from "../src/later/wiring.js";
import { when as clock } from "../src/time.js";
const { abs, hypot, max, min, round, sqrt } = Math;

const when = { now: FULL };
clock.set(FULL);
const { records, streets, later } = await laterTown(when, ({ at }) => at && hypot(at[0] - SITE.origin[0], at[1] - SITE.origin[1]) < 60);
{
  const r = records.find((q) => q.id === SITE.record);
  assert(r?.hollow && r.model === "electric-station-1886");
  assert.deepEqual([r.at, r.size, r.floor, r.start, r.end, r.wired], [SITE.origin, [2 * house.half, 2 * house.long], FLOOR, START, END, LIT]);
  // The shed and its inside look the same way: s is the depth of the record.
  const turn = (r.turn * Math.PI) / 180;
  assert(hypot(Math.cos(SITE.angle) + Math.sin(turn), Math.sin(SITE.angle) - Math.cos(turn)) < 1e-9, "The inside stands askew in the shed");
  assert(CURRENT[0] === LIT && CURRENT.at(-1) < FULL && stands(FULL) && !stands(END));
}
const pose = { x: 0, y: 0, z: 0 }, world = lightFloors(pose, { stands: () => stands(when.now) }).extend(later.extend(streets)), G = 0.12;
function reach([s, l]) {
  const seen = new Set(), queue = [], add = (i, j) => { const k = `${i},${j}`; if (!seen.has(k)) { seen.add(k); queue.push([i, j]); } };
  add(round(s / G), round(l / G));
  for (const [i, j] of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const s = (i + a) * G, l = (j + b) * G;
    if (s < -12 || s > 9 || abs(l) > 6) continue;
    if (world.clear(...outside(i * G, j * G), ...outside(s, l))) add(i + a, j + b);
  }
  return queue.map(([i, j]) => [i * G, j * G]);
}
const gap = (list, [s, l]) => min(...list.map(([a, b]) => hypot(a - s, b - l))), within = ([s, l]) => abs(s) < 6.9 && abs(l) < 3.4;
{
  Object.assign(pose, { z: FLOOR });
  const list = reach([-10, 0]);
  for (const station of [...stations.filter(({ id }) => id !== "lookout"), ...things.filter((q) => !q.roof)]) assert(gap(list, station.at) < 0.13, `No way on foot to the ${station.name}, only to ${gap(list, station.at).toFixed(2)} m`);
  for (const p of list) if (within(p)) { assert.equal(world.height(...outside(...p)), FLOOR); assert(!solids.some(([a, b, c, d]) => p[0] > a && p[0] < b && p[1] > c && p[1] < d), `Stands in a thing at ${p}`); }
  for (const [a, b] of [[[-5, 3], [-5, 4.2]], [[-5, -3], [-5, -4.2]], [[6.5, 0], [7.6, 0]], [[-6.5, 2.4], [-7.6, 2.4]]]) assert(!world.clear(...outside(...a), ...outside(...b)), `Through the wall at ${a}`);
  // On the roof one can move a little and does not fall.
  const roof = stations.find(({ id }) => id === "lookout").at;
  Object.assign(pose, { z: FLOOR + lookout.z });
  assert.equal(world.height(...outside(roof[0], roof[1])), FLOOR + lookout.z);
  const up = reach(roof);
  assert(up.length > 20 && up.every(([s, l]) => s > lookout.s[0] && s < lookout.s[1] && abs(l) < lookout.half), `${up.length} places on the roof`);
  pose.z = FLOOR;
  // Without the shed there is open ground, and no floor of it.
  for (const year of [1885.5, 1888.2]) { when.now = year; for (const p of [[-5, 0], [0, 0], [5, 2]]) assert(world.height(...outside(...p)) < FLOOR - 0.1, `The floor lies there in ${year}`); }
  when.now = FULL;
  assert.equal(distance(...outside(1, 1), FLOOR), 0);
  assert.equal(distance(...outside(...roof.slice(0, 2)), FLOOR + lookout.z), 0);
  const [s, l] = inside(...outside(3, -4));
  assert(hypot(s - 3, l + 4) < 1e-9);
  console.log(`Verified the walk into the station, ${list.filter(within).length} places in the shed and ${up.length} on its roof`);
}
{
  const { lightModel } = await import("../src/lightworks/lightModel.js"), { LightWorks } = await import("../src/lightworks/lightWorks.js");
  const model = lightModel(new T.Scene(), SITE), works = new LightWorks();
  while (model.grow());
  let triangles = 0;
  model.group.traverse(({ geometry, name }) => { const p = geometry?.attributes.position; if (!p) return; triangles += (geometry.index?.count ?? p.count) / 3; assert(p.array.every(Number.isFinite), `${name} has a hole`); });
  assert(triangles < 160e3, `${triangles} triangles`);
  for (const g of model.grabs) assert(thing(g.name), g.name + " is no thing");
  for (const { id } of things) assert(model.grabs.some((g) => g.name === id), id + " has nothing to take hold of");
  for (const w of [works, new LightWorks()]) { if (w !== works) w.cold(); for (let i = 0; i < 90; i++) { w.step(1 / 30); model.show(w, i / 30); } }
  model.group.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite), o.name + " is nowhere"));
  assert(Object.values(model.places).flat().every((p) => p.isVector3 && Number.isFinite(p.x + p.y + p.z)));
  console.log(`Verified the model of the station: ${round(triangles / 1000)} thousand triangles, ${model.grabs.length} things to take hold of`);

  const { lightBook } = await import("../src/lightworks/lightBook.js"), pages = lightBook.pages();
  const text = JSON.stringify(pages);
  assert(pages.length >= 9 && !/undefined|NaN/.test(text));
  for (const q of things) if (!(q.n > 1)) assert(text.includes(q.name) && text.includes(q.does), `${q.name} is not in the book`);
}
{
  // The voice: silence at rest, every blow is heard, and nothing is too loud.
  const rate = 48000, block = 128;
  const sound = (seconds, state, strikes = []) => {
    const v = new LightVoice(rate, { seed: 7 }), n = Math.ceil((rate * seconds) / block), out = outputs.map(() => new Float32Array(n * block)), part = out.map(() => new Float32Array(block));
    v.set({ ...quiet(), ...state });
    for (const [name, level] of strikes) v.trigger({ name, level });
    for (let i = 0; i < n; i++) { v.render(...part); part.forEach((x, k) => out[k].set(x, i * block)); }
    return Object.fromEntries(outputs.map((name, k) => [name, out[k]]));
  };
  const rms = (x) => sqrt(x.reduce((e, v) => e + v * v, 0) / x.length), peak = (x) => x.reduce((e, v) => max(e, abs(v)), 0);
  for (const [name, x] of Object.entries(sound(0.3, {}))) assert(peak(x) < 1e-3, `${name} is not silent at rest`);
  for (const [blow, [where]] of Object.entries(blows)) { const all = sound(0.4, {}, [[blow, 0.9]]); assert(peak(all[where]) > 0.02 && Object.values(all).every((x) => x.every(Number.isFinite)), `${blow} is not heard, ${peak(all[where])}`); }
  for (const [id, blow] of Object.entries(strikes)) assert(blows[blow], `${id} sounds like ${blow}, which is no sound`);
  const work = sound(1.5, { turns: 4.75, chest: 0.95, beat: 0.8, cut: 0.35, spin: 18, load: 0.6, volts: 1, fire: 0.6, boil: 0.5, jet: 0.4 }), loud = Object.fromEntries(outputs.map((n) => [n, +rms(work[n]).toFixed(3)]));
  for (const name of ["engine", "dynamos", "boiler", "exhaust"]) assert(loud[name] > 0.01 && loud[name] < 0.4, `${name}: ${loud[name]}`);
  assert(loud.board > 0.001 && loud.board < 0.1);
  console.log("Verified the voice of the station:", JSON.stringify(loud));
}
