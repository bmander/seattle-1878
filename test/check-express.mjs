// Tests of the engine of the Northern Pacific: its road, the boiler from cold water on, the air, what
// goes wrong, the guide from the first tap to the last, the model, and a visitor who drives her with
// their own hands. Every block runs, then the failures are listed together.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import "./kit/page.mjs";
import { psi } from "../src/engines/engines.js";
import { lay } from "../src/clearing.js";
import { expressBook } from "../src/express/expressBook.js";
import { thing, things } from "../src/express/expressControls.js";
import { NOON, RECORD, SITE, stands } from "../src/express/expressDates.js";
import { CAB, free, NOSE, outside, SIDE, STEP, stroll, way } from "../src/express/expressDeck.js";
import { Guide, pace, parts } from "../src/express/expressGuide.js";
import { expressModel } from "../src/express/expressModel.js";
import { cars, laid, STREETS } from "../src/express/expressPlan.js";
import { refusals, state, warning, wrecks } from "../src/express/expressWords.js";
import { cups, Express, LINE, UP } from "../src/express/expressWorks.js";
import { model as fleetModel } from "../src/later/fleet/models.js";
import { setOut } from "../src/later/fleet/place.js";
import { base } from "../src/later/ground/base.js";
import { unpack as unpackKnown } from "../src/later/ground/known.js";
import { unpack } from "../src/later/ground/pack.js";
import { plan as draw } from "../src/later/ground/plan.js";
import { walk } from "../src/later/ground/walk.js";
import { LOWER } from "../src/mill.js";
import { when } from "../src/time.js";
import fleetFile from "../data/later/fleet.json" with { type: "json" };
import { check, finish, near } from "./kit/check.mjs";
import { nodes, canvas, store } from "./kit/elements.mjs";
import { town1878 } from "./town1878.mjs";

const { abs, hypot, max, min } = Math;
// The ground as the build has packed it, with what it has measured. Making it anew takes a minute.
const unzipped = (name) => new Uint8Array(gunzipSync(readFileSync("dist/later/" + name)));
const { city, town } = town1878(LOWER), ground = base(town, city), { records: all, field } = unpack(unzipped("ground.gz")), plan = draw(all, ground, unpackKnown(unzipped("known.gz")).measured);
lay(field); // where the trees have gone
const streets = walk(town, plan, ground, () => NOON);
const records = [...new Set(plan.tracks.map((t) => t.record))], road = laid(records, (x, y) => streets.height(x, y)), { line, home, cove, spec } = road;
const express = () => new Express(road);
const run = (d, seconds, so = () => false) => { let t = 0; while (t < seconds && !so()) { d.step(0.05); t += 0.05; } return t; };
// Steam up, air in the pipe, oil in the cups, and nothing holds her.
function ready() {
  const d = express();
  d.lay(); d.light(); Object.assign(d.ctl, { damper: 1, door: true });
  for (let i = 0; i < 4; i++) assert.equal(d.coal(), true);
  while (!d.steamUp) assert(d.pass(3600) > 0);
  for (let i = 0; i < 4; i++) d.fill(i);
  Object.assign(d.ctl, { pump: 1, reverse: 1, cocks: true });
  run(d, 120, () => d.charged);
  d.ctl.hand = 0;
  run(d, 10);
  return d;
}

// --- The road and the train on it. ---
await check("the road runs on without a gap or a step from the depot to the cove", () => {
  for (let i = 1; i < line.points.length; i++) {
    const [a, b] = [line.points[i - 1], line.points[i]], long = hypot(a[0] - b[0], a[1] - b[1]);
    assert(long > 0.01 && long < 8, `${long} m at ${b}`);
    assert(abs(a[2] - b[2]) < 0.05 * long + 0.05, `a step of ${b[2] - a[2]} m at ${b}`);
  }
  near(cove - home, 3000, 150, "the way out");
  for (let s = spec.limits[0]; s < spec.limits[1]; s += 2) assert(abs(line.curve(s)) < 1 / 25, `a curve of ${1 / line.curve(s)} m at ${s}`);
  assert(spec.limits[0] >= 0 && spec.limits[1] <= line.length, "and it is long enough at both ends");
});
await check("she stands where the record has her, with the same cars", () => {
  const record = fleetFile.fleet.find((q) => q.id === RECORD), set = setOut(record, (name) => fleetModel(name).spec);
  assert.deepEqual(record.cars.slice(1), cars.map(([name]) => name));
  for (const [name, long] of cars) near(fleetModel(name).spec.long, long, 0.01, name);
  assert(stands(record.start) && !stands(record.start - 0.1) && stands(NOON));
  const [x, y] = line.at(home - set[0].at.length);
  near(hypot(x - SITE[0], y - SITE[1]), 0, 12, "beside the depot");
  let back = home - spec.length;
  cars.forEach(([, long, , gap], i) => {
    const [a, b] = line.at(back - gap - long / 2), at = set[i + 1].at;
    near(hypot(a - at[0], b - at[1]), 0, 1.5, `car ${i}`);
    back -= gap + long;
  });
});
await check("the streets that want a whistle lie on her road", () => {
  for (const [x, y] of STREETS) { let least = Infinity; for (let s = home; s < cove; s += 4) { const [a, b] = line.at(s); least = min(least, hypot(a - x, b - y)); } assert(least < 25, `${least} m`); }
});

// --- Fire and steam. ---
await check("a cold boiler has steam in about three hours, and not without coal", () => {
  const d = express();
  assert(d.raising && d.pressure === 0 && d.stays === "noFire");
  assert.equal(d.light(), "noWood");
  assert.equal(d.coal(), "noWood");
  assert.equal(d.lay(), true);
  assert.equal(d.coal(), "unlit");
  assert.equal(d.light(), true);
  assert.equal(d.stays, "thinFire");
  d.ctl.damper = 1;
  assert.equal(d.coal(), "doorShut");
  d.ctl.door = true;
  while (d.fire.fuel < 0.35) assert.equal(d.coal(), true);
  assert.equal(d.stays, null);
  const took = d.pass(86400);
  assert(took > 2.2 * 3600 && took < 4 * 3600, `${took / 3600} hours`);
  assert(d.steamUp && !d.raising && d.take().some(([what]) => what === "up"));
  assert.equal(d.stays, "hasSteam");
  const w = express();
  w.lay(); w.light(); w.ctl.damper = 1;
  run(w, 1500, () => !w.fire.lit);
  assert(!w.fire.lit && w.pressure < psi && w.take().some(([what]) => what === "out"), "wood alone goes out");
});
await check("the same, minute by minute with a hand on the shovel, is no other boiler", () => {
  const d = express();
  d.lay(); d.light(); d.ctl.damper = 1;
  let t = 0;
  for (; t < 5 * 3600 && !d.steamUp; t += 5) { if (d.fire.fuel < 0.4 && d.fire.lit) { d.ctl.door = true; d.coal(); } d.ctl.door = false; if (d.pressure > 20 * psi) d.ctl.blower = 1; for (let i = 0; i < 10; i++) { d.steam(0.5); d.watch(); } }
  assert(d.steamUp && t > 2 * 3600 && t < 4.5 * 3600, `${t / 3600} hours`);
});

// --- Air. ---
await check("without air the pipe holds nothing, and the hand brake holds her", () => {
  const d = express();
  assert(d.ctl.brake > 0.3 && !d.charged);
  d.ctl.valve = 1;
  run(d, 5);
  assert(d.air.shoes < 0.01, "there is nothing to put on");
});
await check("air goes on along the train, comes off again, and does not last for ever", () => {
  const d = ready();
  assert(d.charged && d.air.pipe > 0.95 * LINE && d.air.shoes < 0.02, `${d.air.pipe / psi} pounds`);
  d.ctl.valve = 0.5;
  run(d, 4);
  const half = d.air.shoes;
  assert(half > 0.35 && half < 0.75, `${half}`);
  run(d, 30);
  near(d.air.shoes, half, 0.12, "it holds");
  d.ctl.valve = 1;
  run(d, 4);
  assert(d.air.shoes > half + 0.15);
  d.ctl.valve = 0;
  run(d, 20, () => d.air.shoes < 0.05);
  assert(d.air.shoes < 0.05, "and lets go");
  for (let i = 0; i < 12; i++) { d.ctl.valve = 1; run(d, 2.5); d.ctl.valve = 0; run(d, 2.5); }
  d.ctl.valve = 1;
  run(d, 4);
  assert(d.air.shoes < 0.8, `whoever pumps the handle wears it out: ${d.air.shoes}`);
});

// --- What goes wrong. ---
await check("water in the cylinders, a curve, the end of the road and a dry boiler", () => {
  const a = ready();
  a.condensate = 0.9; a.cylinders = 20;
  Object.assign(a.ctl, { cocks: false, throttle: 0.6 });
  run(a, 60, () => a.wrecked);
  assert.equal(a.wrecked, "head");
  const b = ready();
  b.condensate = 0;
  Object.assign(b, { s: home - 40, v: 17, rim: 17 });
  b.rake = { s: b.s - spec.length, v: 17 };
  run(b, 20, () => b.wrecked);
  assert.equal(b.wrecked, "track");
  const c = ready();
  Object.assign(c, { s: spec.limits[1] - 30, v: 9, rim: 9 });
  c.rake = { s: c.s - spec.length, v: 9 };
  run(c, 30, () => c.wrecked);
  assert.equal(c.wrecked, "block");
  const e = ready();
  e.boiler.water = spec.boiler * 0.7;
  run(e, 900, () => e.wrecked);
  assert.equal(e.wrecked, "plug");
  for (const d of [a, b, c, e]) { assert(wrecks[d.wrecked].length === 2 && warning(d) === ""); d.cool(); assert(!d.wrecked && d.s === home && d.raising); }
});
await check("a dry cup makes her drag, and nobody oils on the run", () => {
  const d = ready();
  d.oil.fill(0);
  d.v = 5;
  assert.equal(d.fill(0), "underWay");
  for (let i = 0; i < 4000; i++) { d.v = 8; d.wear(0.1); }
  assert(d.hot > 0.4 && /cup/.test(warning(d)));
});
await check("what somebody left is there again, and nonsense is not", () => {
  const d = ready(), e = express();
  assert(e.recall(JSON.parse(JSON.stringify(d.kept))) && e.steamUp && !e.raising && e.s === home);
  near(e.pressure, d.pressure, 1, "her steam");
  for (const bad of [null, {}, { ...d.kept, oil: [1] }, { ...d.kept, boiler: { t: "x", water: 1 } }, { ...d.kept, tank: null }]) { const f = express(); assert(!f.recall(bad) && f.raising); }
});

// --- Where one stands. ---
const solid = () => true;
await check("there is a way from every thing to every other, and none through the engine", () => {
  for (const p of things) for (const q of things) {
    let at = p.at;
    for (const to of way(p.at, q.at, solid)) {
      const n = Math.ceil(hypot(to[0] - at[0], to[1] - at[1]) / 0.1);
      for (let i = 1; i <= n; i++) { const w = at.map((v, k) => v + ((to[k] - v) * i) / n); assert(free(w, solid), `from ${p.id} to ${q.id} at ${w}`); }
      at = to;
    }
    assert.deepEqual(at, q.at);
  }
  assert.equal(way(thing("glass").at, thing("cup0").at, null), null, "and none out of a moving cab");
  let seat = [1.3, 0];
  for (let i = 0; i < 400; i++) seat = stroll(seat, [0, 1], 0, 0.05, null);
  assert(!outside(seat) && free(seat, null), "nobody falls out");
  assert(free([STEP, 0], null) && !free([NOSE - 1, 0], solid) && CAB.s[0] < CAB.s[1]);
});

// --- The guide. ---
await check("the guide goes from a cold boiler to the cove and home again, with things that are there", () => {
  const d = express(), g = new Guide(), seen = new Set(), said = new Set();
  let hand = null, pulls = 0, t = 0, rest = 0, hold = 0, last = "", fastest = 0, off = [];
  while (t < 2400) {
    d.step(0.05);
    t += 0.05;
    assert(!d.wrecked, `${d.wrecked} at ${d.s}`);
    fastest = max(fastest, abs(d.v));
    said.add(warning(d));
    for (const [what, detail] of d.take()) if (what === "arrive") off.push([detail, abs(d.s - (detail === "out" ? cove : home))]);
    if (hold > 0 && (hold -= 0.05) <= 0) d.ctl.whistle = 0;
    if ((rest -= 0.05) > 0) continue;
    rest = 1.2;
    const step = g.next(d, hand);
    assert(step?.title && step.text && step.part in parts, JSON.stringify(step));
    if (step.title !== last) { last = step.title; pulls++; }
    seen.add(step.part);
    if (d.leg === "done" && step.thing === "book") break;
    const q = step.thing && thing(step.thing), { ctl } = d;
    assert(!step.thing || q, `no thing ${step.thing}`);
    if (step.act === "wait") { if (step.glass) d.pass(900); }
    else if (q.kind === "carry") hand = q.id;
    else if (q.kind === "slide") { assert(step.to >= q.range[0] && step.to <= q.range[1]); ctl[q.id] = step.to; }
    else if (q.kind === "hold") { ctl.whistle = 1; hold = 1; }
    else if (q.id === "door") { if (!hand) ctl.door = !ctl.door; else { ctl.door = true; assert.equal({ wood: () => d.lay(), match: () => d.light(), coal: () => d.coal() }[hand](), true, hand); hand = null; } }
    else if (q.kind === "put") { assert.equal(hand, "oil"); assert.equal(d.fill(+q.id[3]), true); if (d.oil.every((x) => x > 0.9)) hand = null; }
    else if (q.id === "tryCocks") d.tried = true;
    else if (q.id.startsWith("feed")) ctl.feeds[+q.id[4]] ^= 1;
    else ctl[q.id] = +!ctl[q.id];
  }
  assert.equal(d.leg, "done", `after ${t} s: ${last}`);
  assert.equal(seen.size, parts.length, "every part comes");
  assert(off.length === 2 && off.every(([, far]) => far < 12), JSON.stringify(off));
  assert(t < 1100 && pulls < 160, `${t} s and ${pulls} steps`);
  assert(fastest < 13 && ![...said].some((w) => /curve|glass|cylinders|hot/.test(w)), [...said].join());
});
await check("the guide sees what is there, in whatever order somebody has done it", () => {
  const g = new Guide(), d = express();
  assert.equal(g.next(d).thing, "tryCocks");
  d.tried = true;
  assert.equal(g.next(d).thing, "damper");
  d.ctl.damper = 1; d.lay(); d.light();
  assert.equal(g.next(d).thing, "coal");
  assert.equal(g.next(d, "coal").thing, "door");
  const e = ready();
  assert.equal(g.next(e).thing, "bell");
  e.fireman = true; e.boiler.water = spec.boiler * 0.85;
  assert.equal(g.next(e).thing, "bell", "the fireman has the water");
  e.fireman = false;
  assert.equal(g.next(e).thing, "feed0");
  assert(pace(e) > 3 && pace(e) < 9, "slowly round the bends at the depot");
});

// --- What there is to read. ---
await check("every thing has its words, and so has every answer", () => {
  const d = express();
  assert.equal(new Set(things.map((q) => q.id)).size, things.length);
  for (const q of things) {
    assert(q.name && q.does && q.at.length === 2 && free(q.at, solid), q.id);
    if (q.kind === "carry") for (const id of q.to) assert.equal(thing(id).kind, "put");
    if (["read", "slide", "put"].includes(q.kind)) assert(state(d, q.id), q.id);
    if (q.kind === "switch") assert(q.states?.length === 2 || state(d, q.id), q.id);
  }
  for (const code of ["burns", "laid", "noWood", "unlit", "lowGlass", "choked", "oiled", "doorShut", "noCoal", "noFire", "thinFire", "hasSteam", "underWay", "wrecked"]) assert(refusals[code], code);
  assert.equal(cups.length, d.oil.length);
  const pages = expressBook(d, () => {}).pages();
  assert(pages.length > 8 && pages.every(({ html }) => !/undefined|NaN/.test(html)));
  for (const q of things) assert(q.id === "down" || q.id === "book" || pages.some(({ html }) => html.includes(q.name)), q.name);
});

// --- The model. ---
const scene = new T.Scene(), model = expressModel(scene);
await check("every thing can be taken hold of from where one stands for it, and has a shape for the gold line", () => {
  let n = 0;
  while (model.grow()) assert(++n < 60);
  assert(model.ready && model.places.stack && model.engine);
  const d = express();
  model.show(d, 0, 0.1);
  const [x, , z] = line.at(home), rail = z;
  for (const q of things) {
    // One step is on either side, so one stands a little to one of them.
    const eye = model.eye([q.at[0], q.at[1] || 0.01], outside(q.at) ? 1.55 : 3.07).clone(), at = model.nearest(q.id, eye, 1), shape = model.shape(q.id, eye);
    assert(at && at.distanceTo(eye) < 3, `${q.id}: ${at?.distanceTo(eye)} m`);
    const g = shape.geometry.clone().applyMatrix4(shape.matrixWorld);
    g.computeBoundingBox();
    assert(g.boundingBox.distanceToPoint(at) < (q.id === "down" ? 1 : 0.6), `the line round ${q.id} is ${g.boundingBox.distanceToPoint(at)} m off`);
    assert(g.boundingBox.min.y > rail - 0.3 && g.boundingBox.max.y < rail + 5, q.id);
  }
  assert(abs(model.eye([spec.length, 0], 0).x - x) < 1);
  for (const { name } of model.grabs) assert(thing(name), `no thing ${name}`);
});
await check("levers, wheels and cups go with her", () => {
  while (model.grow());
  const d = express(), spot = (id) => { const eye = model.eye([5, -2], 2).clone(); return model.nearest(id, eye, 0).clone(); };
  model.show(d, 0, 9);
  const was = Object.fromEntries(["throttle", "reverse", "valve", "cup1"].map((id) => [id, spot(id)]));
  Object.assign(d.ctl, { throttle: 1, reverse: 1, valve: 1 });
  d.theta += 2;
  for (let i = 0; i < 40; i++) model.show(d, i, 0.2);
  for (const id in was) assert(spot(id).distanceTo(was[id]) > 0.05, id);
  model.carry("coal", model.eye([1.3, 0], 3), 0, 0);
  model.carry(null);
});

// --- A visitor with their own hands. ---
const { expressDriving } = await import("../src/express/driving.js");
const { spare } = await import("../src/spare.js");
function visitor(at = [-461.5, -431.5]) {
  const pose = { x: at[0], y: at[1], z: streets.height(...at), yaw: 0, pitch: 0, zoom: 1 }, stood = [];
  const api = { invalidate() {}, rotate(yaw, pitch) { Object.assign(pose, { yaw, pitch }); }, still() {}, forget() {}, changed() {}, spot() {}, fly() {}, zoom() {}, stand(to, yaw) { stood.push(to); if (to) Object.assign(pose, { x: to[0], y: to[1], z: streets.height(...to), yaw }); } };
  const things = fleetFile.fleet.filter((q) => q.id.startsWith("R-")).flatMap((record) => record.cars.map((name) => ({ record, name, spec: fleetModel(name, record.spec).spec, at: [0, 0] })));
  const lights = [], viewer = { scene: new T.Scene(), camera: new T.PerspectiveCamera(), terrain: {}, headlight: (...q) => lights.push(q) };
  const place = expressDriving({ viewer, terrain: () => streets, pose, canvas, reducedMotion: { matches: false }, sound: () => null, api, fleet: { things }, tracks: plan.tracks });
  let now = 0;
  const go = (seconds, so) => { for (let t = 0; t < seconds; t += 0.05) { now += 50; place.step(0.05, now); if (so?.()) return true; } return !so; };
  const key = (k, down = true) => place.key({ key: k, target: {}, preventDefault() {} }, down), tap = (k) => { key(k); key(k, false); };
  return { place, pose, stood, go, key, tap, viewer, things, lights };
}
// Somebody who does what the guide says, with T for the way and a hand for the thing.
function follow({ place, go, tap }, so, most = 900) {
  const { guide, works } = place;
  let t = 0, last = "";
  for (; t < most && !so(); t++) {
    guide.advise();
    const { step } = guide, q = guide.goal();
    last = step?.title;
    if (step?.glass) when.to(when.at + 1 / 24);
    if (q && step.act !== "wait") {
      if (!guide.close(q)) { tap("t"); go(40, () => guide.there); assert(guide.close(q), `no way to ${q.id}, from ${guide.seat}: ${nodes.cabWord.textContent}`); }
      if (q.kind === "slide") { guide.use(q); works.ctl[q.id] = step.to; }
      else { assert(guide.use(q, true), `${q.id}: ${nodes.cabWord.textContent}`); if (q.kind === "hold") { go(1.5); guide.use(q, false); } }
    }
    go(1);
    if (works.wrecked) break;
  }
  assert(so(), `after ${t}: ${last}, ${nodes.cabWord.textContent}, ${works.wrecked}`);
}
when.to((NOON - when.now) * 365.2425 + when.at);
await check("somebody who comes by climbs up, and has a guide and no panel", () => {
  const v = visitor(), { place, pose, go } = v;
  assert(place.stands(when.now), `${when.now}`);
  for (let i = 0; i < 60; i++) go(0.05);
  while (place.model.grow());
  go(1);
  assert(!nodes.aboard.hidden && /Northern Pacific/.test(nodes.aboard.firstChild.textContent), nodes.aboard.textContent);
  nodes.aboard.onclick();
  go(0.5);
  assert(place.aboard && !nodes.guide.hidden && nodes.cab?.hidden !== false, "a guide, and no panel");
  near(pose.z + 1.67, line.at(home)[2] + 1.45 + 1.62, 0.1, "one stands on the footplate");
  assert(place.guide.step.thing === "tryCocks");
  // Out of reach of nothing, but the cups want a walk.
  assert(place.guide.use(thing("oil")) && place.guide.hand === "oil");
  assert(!place.guide.close(thing("cup0")));
  place.guide.lead(thing("cup0"));
  assert(go(30, () => place.guide.there) && place.guide.close(thing("cup0")) && outside(place.guide.seat));
  near(pose.z, streets.height(pose.x, pose.y), 0.12, "one stands on the ground");
  assert(!place.guide.close(thing("throttle")), "nobody works the throttle from down there");
  assert(place.guide.use(thing("cup0")) && place.works.oil[0] > 0.9);
  place.guide.use(thing("cup1"));
  assert(place.guide.hand === "oil", "the can goes on to the next");
  place.leave();
  assert(!place.aboard && v.stood.length === 1 && nodes.guide.hidden && v.lights.at(-1)[0] === null);
  assert(streets.valid(pose.x, pose.y));
});
await check("a visitor brings her from cold water to the cove and home, as the guide says", () => {
  for (const k in store) delete store[k];
  const v = visitor(), { place, go, things: all } = v;
  place.show("express");
  go(0.2);
  const { works } = place, rival = all.find((q) => q.record.id === "R-lakeshore-2"), mine = all.filter((q) => q.record.id === RECORD);
  assert(place.aboard && works.raising && !rival.away && mine[0].away && !mine[1].away);
  const before = mine[2].own();
  follow(v, () => works.steamUp);
  assert(rival.away, "the road is clear");
  follow(v, () => works.moving);
  const seat = [...place.guide.seat];
  assert(!outside(seat));
  follow(v, () => works.leg === "back" && !works.moving);
  const after = mine[2].own();
  assert(hypot(before.x - after.x, before.y - after.y) > 2000, "the cars come along");
  near(works.s, cove, 12, "at the cove");
  assert(/Smith Cove/.test(nodes.cabWord.textContent), nodes.cabWord.textContent);
  place.guide.lead(thing("down"));
  assert(go(20, () => place.guide.there) && outside(place.guide.seat), `one can climb down there: ${place.guide.seat}, ${nodes.cabWord.textContent}`);
  follow(v, () => works.leg === "done");
  near(works.s, home, 12, "home");
  assert(mine.every((q) => q.own()));
  place.leave();
  assert(!works.moving && works.ctl.hand);
  const w = visitor();
  assert(w.place.works.steamUp && !w.place.works.raising, "and the steam is there when one comes back");
});
await check("refusals, the fireman, and a wreck", () => {
  for (const k in store) delete store[k];
  const v = visitor(), { place, go } = v, hand = (id) => place.guide.use(thing(id)), said = () => nodes.cabWord.textContent;
  place.show("express");
  go(0.2);
  assert(!hand("pump") && said() === refusals.noSteam);
  assert(hand("coal") && !hand("door") && said() === refusals.noWood && place.guide.hand === "coal");
  assert(hand("match") && !hand("door") && said() === refusals.noWood);
  assert(hand("cap") && place.works.fireman && !hand("coal") && /fireman/.test(said()));
  assert(hand("cap") && !place.works.fireman && hand("coal"));
  place.guide.pull(thing("reverse"), null);
  near(place.works.ctl.reverse, 0.25, 1e-6, "a notch");
  for (let i = 0; i < 4; i++) place.guide.pull(thing("reverse"), null);
  near(place.works.ctl.reverse, 0.75, 1e-6, "and back again from the end");
  place.guide.pull(thing("throttle"), null);
  place.guide.pull(thing("throttle"), null, true);
  assert.equal(place.works.ctl.throttle, 0);
  place.works.fail("head");
  go(0.2);
  assert(!nodes.cabWreck.hidden && !hand("bell"));
  nodes.cabWreck.children.at(-1).children[0].onclick();
  go(0.2);
  assert(nodes.cabWreck.hidden && place.works.raising && place.aboard && place.works.s === home);
  // She does not leave anybody behind.
  place.guide.lead(thing("cup3"));
  go(30, () => place.guide.there);
  assert(outside(place.guide.seat));
  Object.assign(place.works, { v: 1, rim: 1 });
  go(0.1);
  assert(!outside(place.guide.seat));
});
await check("the train is not there before its time, and in nobody's way", () => {
  const { viewer, pose } = visitor(), [x, y] = line.at(home - 5);
  assert(viewer.terrain.vehicles(x, y) && !viewer.terrain.vehicles(x + 6, y));
  Object.assign(pose, { x, y });
  assert(!viewer.terrain.vehicles(x, y), "whoever is in there gets out again");
});
await check("a fireman lights a cold grate himself", () => {
  const d = express(), guide = new Guide();
  d.tried = d.fireman = true;
  assert(!["wood", "match", "coal", "door"].includes(guide.next(d).thing));
  run(d, 120);
  assert(d.fire.lit && d.fire.fuel > 0.2 && !d.stays);
});
await check("a stand past the mark is an arrival as well", () => {
  const d = express();
  d.s = d.cove + 40;
  d.travelled = 3000;
  run(d, 0.2);
  assert.equal(d.leg, "back");
});
await check("the road is clear for steam that a reload has brought back, and only then", () => {
  for (const k in store) delete store[k];
  const v = visitor(), { place, go } = v, rival = (q) => q.things.find((x) => x.record.id === "R-lakeshore-2").away;
  place.show("express");
  go(0.2);
  place.works.lay(), place.works.light(), (place.works.ctl.door = true);
  for (let i = 0; i < 4; i++) place.works.coal();
  place.works.pass(86400);
  // Somebody takes the visitor off her on the way.
  Object.assign(place.works, { v: 9, rim: 9 });
  place.leave(true);
  assert(!place.works.moving);
  const w = visitor();
  w.go(0.2);
  assert(!w.place.works.raising && rival(w));
  const was = when.at;
  when.to(was + 6 * 365.25);
  w.go(0.2);
  assert(!rival(w));
  when.to(was);
});
spare.stop?.();
finish("Express");
