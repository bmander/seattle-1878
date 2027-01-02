// Tests of Yesler's first mill as a place: its record and its plan, the way on foot from the slope to every
// place within, the model, the book and the voice. How it works is in check-first-mill.mjs.
import "./kit/page.mjs";
import assert from "node:assert/strict";
import * as T from "three";
import { laterTown } from "./kit/later.mjs";
import { read } from "./kit/files.mjs";
import { surface, unpackFirst } from "../src/first/surface.js";
import { town1878 } from "../src/first/town1878.mjs";
import { thing, things } from "../src/firstmill/firstControls.js";
import { distance, inside, firstFloors, outside } from "../src/firstmill/firstFloors.js";
import { END, FLOOR, FULL, gangway, house, SITE, stack, solids, stands, START, stations } from "../src/firstmill/firstPlan.js";
import { strikes } from "../src/firstmill/firstSound.js";
import { blows, FirstVoice, outputs, quiet } from "../src/firstmill/firstVoice.js";
import { when as clock } from "../src/time.js";
const { abs, hypot, max, min, round, sqrt } = Math;

const when = { now: FULL };
clock.set(FULL);
const first = surface(unpackFirst(read("dist/first/land.gz"))), beach = first.extend(town1878().town, { top: () => null, blocked: () => false });
const { records, later } = await laterTown(when, ({ at }) => at && hypot(at[0] - SITE.origin[0], at[1] - SITE.origin[1]) < 60);
{
  const r = records.find((q) => q.id === SITE.record);
  assert(r?.hollow && r.model === "yesler-first-mill");
  assert.deepEqual([r.at, r.size, r.floor, r.start, r.end], [SITE.origin, [2 * house.half, 2 * house.long], FLOOR, START, END]);
  // u of the record is the l of the plan the other way round.
  assert.deepEqual(r.stack[0].slice(0, 4), [-stack.at[1], stack.at[0], 2 * stack.r, stack.high]);
  // The shed and its inside look the same way: s is the depth of the record.
  const turn = (r.turn * Math.PI) / 180;
  assert(hypot(Math.cos(SITE.angle) + Math.sin(turn), Math.sin(SITE.angle) - Math.cos(turn)) < 1e-9, "The inside stands askew in the shed");
  assert(stands(FULL) && stands(START) && !stands(END));
}
const pose = { x: 0, y: 0, z: 0 }, world = firstFloors(pose, { stands: () => stands(when.now) }).extend(later.extend(beach)), G = 0.12;
function reach([s, l]) {
  const seen = new Set(), queue = [], add = (i, j) => { const k = `${i},${j}`; if (!seen.has(k)) { seen.add(k); queue.push([i, j]); } };
  add(round(s / G), round(l / G));
  for (const [i, j] of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const s = (i + a) * G, l = (j + b) * G;
    if (s < -19 || s > 12 || abs(l) > 6) continue;
    if (world.clear(...outside(i * G, j * G), ...outside(s, l))) add(i + a, j + b);
  }
  return queue.map(([i, j]) => [i * G, j * G]);
}
const gap = (list, [s, l]) => min(...list.map(([a, b]) => hypot(a - s, b - l))), within = ([s, l]) => abs(s) < 9.6 && abs(l) < 3.9;
{
  Object.assign(pose, { z: FLOOR });
  const list = reach([-17, 0]);
  for (const q of [...stations, ...things]) assert(gap(list, q.at) < 0.13, `No way on foot to the ${q.name}, only to ${gap(list, q.at).toFixed(2)} m`);
  for (const p of list) if (within(p)) { assert.equal(world.height(...outside(...p)), FLOOR); assert(!solids.some(([a, b, c, d]) => p[0] > a && p[0] < b && p[1] > c && p[1] < d), `Stands in a thing at ${p}`); }
  for (const [a, b] of [[[-7, 2.4], [-7, 4.3]], [[8.5, 1], [10.2, 1]], [[-9, 3], [-10.2, 3]], [[0, -2.5], [0, -4.3]]]) assert(!world.clear(...outside(...a), ...outside(...b)), `Through the wall at ${a}`);
  // One walks over the planks to the door, and nowhere beside them in the air.
  for (let s = gangway.s[0] + 2; s < -9.8; s += 0.5) assert(abs(world.height(...outside(s, 0)) - FLOOR) < 0.7, `The gangway has a hole at ${s}`);
  // Without the mill there is the beach, and no floor of it.
  for (const year of [1852, 1868.8]) { clock.set(when.now = year); for (const p of [[-5, 0], [0, 0], [5, 2]]) assert(world.height(...outside(...p)) < FLOOR, `The floor lies there in ${year}`); }
  clock.set(when.now = FULL);
  assert.equal(distance(...outside(1, 1), FLOOR), 0);
  const [s, l] = inside(...outside(3, -4));
  assert(hypot(s - 3, l + 4) < 1e-9);
  console.log(`Verified the walk into the first mill, ${list.filter(within).length} places within`);
}
{
  const { firstModel } = await import("../src/firstmill/firstModel.js"), { FirstWorks } = await import("../src/firstmill/firstWorks.js");
  const model = firstModel(new T.Scene(), SITE), works = new FirstWorks();
  while (model.grow());
  let triangles = 0;
  model.group.traverse(({ geometry, name }) => { const p = geometry?.attributes.position; if (!p) return; triangles += (geometry.index?.count ?? p.count) / 3; assert(p.array.every(Number.isFinite), `${name} has a hole`); });
  assert(triangles < 160e3, `${triangles} triangles`);
  for (const g of model.grabs) assert(thing(g.name), g.name + " is no thing");
  for (const { id } of things) assert(model.grabs.some((g) => g.name === id), id + " has nothing to take hold of");
  for (const w of [works, new FirstWorks()]) { if (w !== works) w.cold(); for (let i = 0; i < 2400; i++) { w.step(1 / 30); if (i % 4 === 0) model.show(w, i / 30); } }
  model.group.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite), o.name + " is nowhere"));
  assert(Object.values(model.places).flat().every((p) => p.isVector3 && Number.isFinite(p.x + p.y + p.z)));
  console.log(`Verified the model of the first mill: ${round(triangles / 1000)} thousand triangles, ${model.grabs.length} things to take hold of`);

  const { firstBook } = await import("../src/firstmill/firstBook.js"), pages = firstBook.pages();
  const text = JSON.stringify(pages);
  assert(pages.length >= 8 && !/undefined|NaN/.test(text));
  for (const q of things) assert(text.includes(q.name) && text.includes(q.does), `${q.name} is not in the book`);
}
{
  // The voice: silence at rest, every blow is heard, and nothing is too loud.
  const rate = 48000, block = 128;
  const sound = (seconds, state, strikes = []) => {
    const v = new FirstVoice(rate, { seed: 7 }), n = Math.ceil((rate * seconds) / block), out = outputs.map(() => new Float32Array(n * block)), part = out.map(() => new Float32Array(block));
    v.set({ ...quiet(), ...state });
    for (const [name, level] of strikes) v.trigger({ name, level });
    for (let i = 0; i < n; i++) { v.render(...part); part.forEach((x, k) => out[k].set(x, i * block)); }
    return Object.fromEntries(outputs.map((name, k) => [name, out[k]]));
  };
  const rms = (x) => sqrt(x.reduce((e, v) => e + v * v, 0) / x.length), peak = (x) => x.reduce((e, v) => max(e, abs(v)), 0);
  for (const [name, x] of Object.entries(sound(0.3, {}))) assert(peak(x) < 1e-3, `${name} is not silent at rest`);
  for (const [blow, [where]] of Object.entries(blows)) { const all = sound(0.4, {}, [[blow, 0.9]]); assert(peak(all[where]) > 0.02 && Object.values(all).every((x) => x.every(Number.isFinite)), `${blow} is not heard, ${peak(all[where])}`); }
  for (const [id, blow] of Object.entries(strikes)) assert(blows[blow], `${id} sounds like ${blow}, which is no sound`);
  const work = sound(1.5, { turns: 1.6, chest: 0.9, beat: 0.8, cut: 0.66, saw: 9, bite: 1, pace: 0.2, fire: 0.6, boil: 0.5, feed: 0.5 }), loud = Object.fromEntries(outputs.map((n) => [n, +rms(work[n]).toFixed(3)]));
  for (const name of outputs) assert(loud[name] > 0.005 && loud[name] < 0.4, `${name}: ${loud[name]}`);
  const idle = rms(sound(1.5, { turns: 1.67, chest: 0.5, saw: 9.3 }).saw);
  assert(loud.saw > 2 * idle && idle > 0.003, `The saw: ${loud.saw} in the wood, ${idle} without`);
  console.log("Verified the voice of the first mill:", JSON.stringify(loud));
}
