// Tests of the hands in the first electric station: things that one takes hold of, the crew and its tags, the
// pulls on the roof, what stays behind when one goes away, and a start from cold with nothing but
// the guide.
import { canvas, nodes } from "./kit/elements.mjs";
import assert from "node:assert/strict";
import * as T from "three";
import { LIVE, STREET } from "../src/later/customers.js";
import { guiding } from "../src/machinery/guide.js";
import { distance, inside, lightFloors, outside } from "../src/lightworks/lightFloors.js";
import { feeders, thing, things } from "../src/lightworks/lightControls.js";
import { COLD, FLOOR, FULL, lookout, solids, stations } from "../src/lightworks/lightPlan.js";
import { running } from "../src/lightworks/running.js";
import { state } from "../src/lightworks/lightWords.js";
import { when } from "../src/time.js";
const { abs, hypot } = Math;

globalThis.document.querySelector = () => null;
canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 800 });
canvas.setPointerCapture = canvas.releasePointerCapture = () => {};
globalThis.addEventListener ??= () => {};
when.set(FULL);
const pose = { x: -480, y: -830, z: FLOOR, yaw: 0, pitch: 0 }, camera = new T.PerspectiveCamera(60, 1.6), calls = [];
const viewer = { scene: new T.Scene(), camera, material: new T.MeshBasicMaterial(), software: false, prepare() {} };
const api = Object.fromEntries(["spot", "changed", "still", "fly", "invalidate", "forget", "rotate"].map((k) => [k, () => calls.push(k)]));
const place = running({ viewer, terrain: () => ({ height: () => FLOOR, valid: () => true }), pose, canvas, reducedMotion: { matches: false }, sound: () => null, api });
let now = 0, drawn = 0;
const run = (seconds, dt = 1 / 20) => { for (let t = 0; t < seconds; t += dt) if (place.step(dt, (now += dt * 1000))) drawn++; };
const event = (key) => ({ key, target: {}, preventDefault() {} }), press = (key, seconds = 0.1) => { const e = event(key), did = place.key(e, true); run(seconds); place.key(e, false); return did; };
const words = () => nodes.cabWord.textContent, { works, guide } = place, everybody = () => Object.values(works.crew).every(Boolean);
// Goes to a thing, and works it as a hand does.
const work = (id, seconds = 0.3) => { const q = thing(id); place.lead(q); run(0.1); assert(guide.close(q), `${id} is out of reach from where one stands for it`); place.use(q, true); run(seconds); place.use(q, false); };

place.show("lightboard");
run(1);
assert(place.aboard && place.model.ready && place.model.group.visible && everybody());
assert.equal(distance(pose.x, pose.y, pose.z), 0);
assert(!nodes.cab && nodes.guide.hidden === false, "A panel shows, or no guide");
assert(works.volts > 100 && STREET.value === 1, "The town has light as long as the crew works");
assert(guide.step && !guide.goal?.roof);

// Every thing can be reached from a place where one can stand, and has something to say.
{
  const { free, floor } = lightFloors(pose), at = new T.Vector3();
  for (const q of things) {
    const z = q.roof ? lookout.z : 0, [s, l] = q.at;
    assert(free(s, l, z) && floor(s, l, z) === z, `Nobody can stand at ${q.id}`);
    assert(q.roof || !solids.some(([a, b, c, d]) => s > a && s < b && l > c && l < d), q.id);
    Object.assign(pose, { z: FLOOR + z });
    place.lead(q);
    assert(guide.close(q), `${q.id} is out of reach`);
    const near = place.model.nearest(q.id, at.set(pose.x, pose.z + 1.67, -pose.y), 0.5).sub(at), look = new T.Vector3(Math.cos(pose.yaw) * Math.cos(pose.pitch), Math.sin(pose.pitch), -Math.sin(pose.yaw) * Math.cos(pose.pitch));
    assert(near.angleTo(look) < (q.look ? 1 : 0.35), `One looks past ${q.id} by ${near.angleTo(look).toFixed(2)}`);
    // And nothing hides it from there.
    const { grabs, blocks } = place.model, ray = new T.Raycaster(at.clone(), near.clone().normalize()), wall = ray.intersectObjects(blocks)[0]?.distance ?? Infinity;
    assert(wall + 0.05 > near.length(), `${q.id} hides behind something`);
    assert(grabs.some((g) => g.name === q.id));
    const shapes = place.model.shapes(q.id);
    assert(shapes.length && shapes.every((m) => m?.geometry), `${q.id} has no shape for the guide`);
    assert(!/undefined|NaN/.test(state(works, q.id)), q.id);
  }
  for (const g of place.model.grabs) assert(thing(g.name), `${g.name} is no thing`);
}

// Up on the roof, and the wires off and on. The tender still minds the volts.
place.show("lightboard");
work("ladder");
assert(abs(pose.z - FLOOR - lookout.z) < 1e-9 && abs(inside(pose.x, pose.y)[0] - lookout.s[0]) < 1.6);
work("roof-hotels");
assert(!works.ctl.hotels && works.ctl.stores && works.crew.board);
work("roof-hotels");
work("tube", 2);
assert(feeders.every(({ id }) => !works.ctl[id]) && works.crew.board && STREET.value === 0 && LIVE[6] === 0, "The neighborhood is not dark");
assert.equal(guide.step.thing, "tube");
run(60);
assert(works.volts > 100 && LIVE[8] > 0.9 && !works.wrecked, "No flames behind the windows");
// It stays dark while one walks about in the neighborhood.
Object.assign(pose, { x: -470, y: -780, z: FLOOR });
run(20);
assert(!place.aboard && nodes.guide.hidden && STREET.value === 0 && !works.all, "The light is on again as soon as one is down");
Object.assign(pose, { x: 300, y: 300, z: 0 });
run(90);
assert(works.all && STREET.value === 1 && LIVE[6] === 1 && LIVE[8] === 0 && everybody(), "The crew did not take it back");

// Whoever touches a thing has its trade, and a tag by the door gives it back.
place.show("lightboard");
const field = works.ctl.field1;
work("field1"); place.pull(thing("field1"), null); place.pull(thing("field1"), 0.1);
assert(!works.crew.board && works.crew.fire && works.ctl.field1 > field && /dynamo tender/.test(words()));
work("tag-board");
assert(everybody());
// Things go along in the hand, and back to where they belong.
work("oil"); assert.equal(guide.hand, "oil");
work("oil"); assert.equal(guide.hand, null);
work("coal"); assert(guide.hand === "coal" && !works.crew.fire);
const coal = works.boiler.coal; work("door", 1.5); assert(works.boiler.coal > coal - 0.02 && guide.hand === null && works.ctl.door === 1);
work("rake"); assert.equal(guide.hand, "rake"); work("gauge"); work("blow", 1); assert(guide.hand === null && !works.ctl.blow);
work("tag-fire"); assert(everybody());
// Every thing once, and nothing breaks.
for (const q of things) { if (q.id === "book") continue; Object.assign(pose, { z: FLOOR + (q.roof ? lookout.z : 0) }); work(q.id); assert(!/undefined|NaN/.test(words()), words()); }
place.leave(); run(100);
assert(!works.wrecked);
for (const { id } of stations) { place.show(id); run(0.2); assert(place.aboard && place.has(id), id); }

// From cold with nothing but what the guide says, one key to go there and the space bar for the hand.
place.show(COLD);
run(1);
assert(works.volts === 0 && STREET.value === 0 && works.alone && !works.lit && /cold/.test(words()));
// Light is light when it stays: a wire that has just come on still pulls the volts down.
let seconds = 0, did = 0, holds = 0;
const start = now;
while (holds < 3 && seconds < 900) {
  const { step, goal } = guide;
  if (goal && step.act !== "wait") {
    if (guide.far(goal)) press("t");
    assert(guide.close(goal), `The guide leads to ${goal.id}, and it is out of reach`);
    assert(press(" ", step.act === "hold" ? 0.8 : 0.4), `The hand does nothing at ${goal.id}`);
    did++;
  }
  run(1);
  seconds = (now - start) / 1000;
  holds = works.well ? holds + 1 : 0;
  assert(!works.wrecked, `${works.wrecked?.what} after ${seconds} s`);
}
run(2);
assert(works.well && works.alone && STREET.value > 0.6 && LIVE[6] > 0.6, `No light (${STREET.value}, ${works.volts} volts) after ${seconds} s: ${JSON.stringify(guide.step)}`);
// Without the guide there is no card with a step, and N begins again.
guiding.set(false); run(0.2);
assert.equal(guide.step, null);
press("n"); run(1);
assert(works.volts === 0 && works.alone);
guiding.set(true); run(0.2);
assert(guide.step.part === 0);
for (const id of ["tag-fire", "tag-engine", "tag-board"]) work(id);
run(480);
assert(works.well && STREET.value > 0.6, `The crew has it at ${works.volts} volts after eight minutes`);
// Another year, and all is as it was.
when.set(1889);
run(1);
assert(!place.aboard && !place.model.group.visible && STREET.value === 1 && LIVE[6] === 1);
assert(calls.includes("changed") && drawn > 0 && outside(0, 0).length === 2 && hypot(...outside(0, 0)) > 1);
console.log(`Verified the hands in the station: ${things.length} things, the pulls on the roof, a dark neighborhood, the tags of the crew, and a start from cold by the guide with ${did} touches in ${Math.round(seconds)} s`);
