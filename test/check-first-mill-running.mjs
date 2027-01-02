// Tests of the hands in Yesler's first mill: things that one takes hold of, the crew and its tags, the lever of the
// carriage, and a start from cold to a sawn board with nothing but the guide.
import { canvas, nodes } from "./kit/elements.mjs";
import assert from "node:assert/strict";
import * as T from "three";
import { guiding } from "../src/machinery/guide.js";
import { distance, inside, firstFloors, outside } from "../src/firstmill/firstFloors.js";
import { thing, things } from "../src/firstmill/firstControls.js";
import { COLD, FLOOR, FULL, solids, stations } from "../src/firstmill/firstPlan.js";
import { running } from "../src/firstmill/running.js";
import { state } from "../src/firstmill/firstWords.js";
import { when } from "../src/time.js";
import { psi } from "../src/mill/millEngine.js";
const { hypot } = Math;

globalThis.document.querySelector = () => null;
canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 800 });
canvas.setPointerCapture = canvas.releasePointerCapture = () => {};
globalThis.addEventListener ??= () => {};
when.set(FULL);
const pose = { x: -330, y: -545, z: FLOOR, yaw: 0, pitch: 0 }, camera = new T.PerspectiveCamera(60, 1.6), calls = [];
const viewer = { scene: new T.Scene(), camera, material: new T.MeshBasicMaterial(), software: false, prepare() {} };
const api = Object.fromEntries(["spot", "changed", "still", "fly", "invalidate", "forget", "rotate"].map((k) => [k, () => calls.push(k)]));
const place = running({ viewer, terrain: () => ({ height: () => FLOOR, valid: () => true }), pose, canvas, reducedMotion: { matches: false }, sound: () => null, api });
let now = 0, drawn = 0;
const run = (seconds, dt = 1 / 20) => { for (let t = 0; t < seconds; t += dt) if (place.step(dt, (now += dt * 1000))) drawn++; };
const event = (key) => ({ key, target: {}, preventDefault() {} }), press = (key, seconds = 0.1) => { const e = event(key), did = place.key(e, true); run(seconds); place.key(e, false); return did; };
const words = () => nodes.cabWord.textContent, { works, guide } = place, everybody = () => Object.values(works.crew).every(Boolean);
// Goes to a thing, and works it as a hand does.
const work = (id, seconds = 0.3) => { const q = thing(id); place.lead(q); run(0.1); assert(guide.close(q), `${id} is out of reach from where one stands for it`); place.use(q, true); run(seconds); place.use(q, false); };

place.show("firstsaw");
run(1);
assert(place.aboard && place.model.ready && place.model.group.visible && everybody());
assert.equal(distance(pose.x, pose.y, pose.z), 0);
assert(!nodes.cab && nodes.guide.hidden === false, "A panel shows, or no guide");
assert(works.well && guide.step);

// Every thing can be reached from a place where one can stand, and has something to say.
{
  const { free, floor } = firstFloors(pose), at = new T.Vector3();
  for (const q of things) {
    const [s, l] = q.at;
    assert(free(s, l) && floor(s, l) === 0, `Nobody can stand at ${q.id}`);
    assert(!solids.some(([a, b, c, d]) => s > a && s < b && l > c && l < d), q.id);
    place.lead(q);
    assert(guide.close(q), `${q.id} is out of reach`);
    const near = place.model.nearest(q.id, at.set(pose.x, pose.z + 1.67, -pose.y), 0.5).sub(at), look = new T.Vector3(Math.cos(pose.yaw) * Math.cos(pose.pitch), Math.sin(pose.pitch), -Math.sin(pose.yaw) * Math.cos(pose.pitch));
    assert(near.angleTo(look) < 0.35, `One looks past ${q.id} by ${near.angleTo(look).toFixed(2)}`);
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

// Whoever touches a thing has its trade, and a tag by the door gives it back.
work("lever"); place.pull(thing("lever"), null);
assert(!works.crew.saw && works.crew.fire && works.crew.set && /head sawyer/.test(words()));
work("tag-saw");
assert(everybody());
// Things go along in the hand, and back to where they belong.
work("oil"); assert(guide.hand === "oil" && everybody());
work("oil"); assert.equal(guide.hand, null);
works.engine.oil = 0.3; work("oil"); work("cups", 1.2); assert(works.engine.oil > 0.95 && guide.hand === null);
works.boiler.fuel = 0.4; work("slab"); assert(guide.hand === "slab" && !works.crew.fire);
{ const { stock } = works; work("door", 1.5); assert(works.boiler.fuel > 0.5 && works.stock >= stock - 1 && guide.hand === null && works.ctl.door === 1); }
work("tag-fire"); assert(everybody());
// Every thing once, and nothing breaks. A log in the saw gets its dogs back at once: without them it
// tears off the blade, as it does further down.
for (const q of things) { if (q.id === "book") continue; work(q.id); if (!works.ctl.dogs && works.meets) work("dogs"); assert(!works.wrecked, `${works.wrecked?.what} at ${q.id}`); assert(!/undefined|NaN/.test(words()), words()); }
assert(!works.wrecked, JSON.stringify(works.wrecked));
Object.assign(pose, { x: 600, y: 300, z: 0 });
run(30);
assert(!place.aboard && everybody() && works.well && nodes.guide.hidden, "The crew did not take it back");
for (const { id } of stations) { place.show(id); run(0.2); assert(place.aboard && place.has(id), id); }

// From cold with nothing but what the guide says, one key to go there and the space bar for the hand.
place.show(COLD);
run(1);
assert(works.alone && !works.lit && works.boiler.pressure === 0 && /cold/.test(words()));
let seconds = 0, did = 0;
const start = now;
let moved = 0;
while (!(works.feet > 0) && seconds < 7200) {
  const { step, goal } = guide;
  if (goal && step.act !== "wait") {
    if (guide.far(goal)) press("t");
    assert(guide.close(goal), `The guide leads to ${goal.id}, and it is out of reach`);
    assert(press(" ", step.act === "hold" ? 0.8 : 0.4), `The hand does nothing at ${goal.id}`);
    did++;
  }
  // While there is nothing to do one moves the clock on, ten minutes at a time.
  else if (step.title === "Wait for steam" && works.boiler.fuel > 0.7) { when.pass(600); moved += 600; }
  run(1);
  seconds = (now - start) / 1000 + moved;
  assert(!works.wrecked, `${works.wrecked?.what} after ${seconds} s`);
}
assert(seconds > 3600 && moved >= 3000, `Steam after ${seconds} s, ${moved} of them by the clock`);
assert(works.feet > 0 && works.alone && works.pile > 9, `No board after ${seconds} s: ${JSON.stringify(guide.step)}`);
// With the board off one click sends the carriage home.
if (works.passed) { place.pull(thing("lever"), null); assert.equal(works.ctl.lever, -1); }
// A loose log tears off the saw. One button mends it.
run(20); if (!works.log) works.log = works.next();
Object.assign(works.log, { cut: 0, set: 0.03, done: 0 }); works.ctl.dogs = 0; works.ctl.lever = 0.8; run(30);
assert.equal(works.wrecked?.what, "blade");
assert.equal(nodes.cabWreck.hidden, false);
works.mend(); run(1);
guiding.set(false); run(0.2);
assert.equal(guide.step, null);
press("n"); run(1);
assert(works.alone && !works.lit);
guiding.set(true); run(0.2);
assert.equal(guide.step.part, 0);
for (const id of ["tag-fire", "tag-engine", "tag-saw", "tag-set"]) work(id);
run(20);
when.pass(5400);
run(300);
assert(works.boiler.pressure > 45 * psi);
run(300);
assert(works.well && works.feet > 0, "The crew does not saw after ten minutes");
// Another year, and the mill is gone.
when.set(1870);
run(1);
assert(!place.aboard && !place.model.group.visible);
assert(calls.includes("changed") && drawn > 0 && hypot(...inside(...outside(1, 2))) > 1);
console.log(`Verified the hands in the first mill: ${things.length} things, the tags of the crew, and a start from cold by the guide with ${did} touches to the first board in ${Math.round(seconds / 60)} minutes, ${moved / 60} of them by the clock`);
