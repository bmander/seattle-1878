// Tests of the first electric station as it works, without a screen: src/lightworks/lightWorks.js,
// and how the houses and the street lamps follow it.
import assert from "node:assert/strict";
import { feeders, thing, things, trades } from "../src/lightworks/lightControls.js";
import { Guide, parts } from "../src/lightworks/lightGuide.js";
import { glow, RATED, VOLTS } from "../src/lightworks/lightElectric.js";
import { FULL } from "../src/lightworks/lightPlan.js";
import { alarm, events, refusals, state, wrecks } from "../src/lightworks/lightWords.js";
import { LightWorks, psi } from "../src/lightworks/lightWorks.js";
import { boiling } from "../src/power/powerBoilerSim.js";
import { circuitOf, LAMPS, lampsOn, LIVE, shine, steady, STREET } from "../src/later/customers.js";
import { CURRENT, MOST } from "../src/later/wiring.js";
import { when } from "../src/time.js";
const near = (a, b, by, what) => assert(Math.abs(a - b) <= by, `${what}: ${a} is not ${b}`);
const run = (w, seconds, each) => { for (let t = 0; t < seconds; t += 1 / 30) { w.step(1 / 30); each?.(t); } return w; };
const news = [], hear = (w) => news.push(...w.take());
const alone = (w) => { for (const id of Object.keys(w.crew)) w.crew[id] = false; return w; };
const bad = /undefined|NaN|null|Infinity/;
const told = (step) => { if (!step) return; assert(!step.thing || thing(step.thing), `${step.thing} is no thing`); assert(parts[step.part] && step.title && step.text && ["press", "hold", "slide", "wait"].includes(step.act), JSON.stringify(step)); assert(!bad.test([step.title, step.text, step.why ?? "", step.live ?? ""].join())); if (step.act === "slide") assert(Number.isFinite(step.to)); };
const said = (w) => { assert(!bad.test(alarm(w))); for (const { id } of things) assert(!/undefined|NaN/.test(state(w, id)), id); for (const roof of [false, true]) told(new Guide().next(w, null, roof)); };

// --- The lamps by their days: 250 were contracted, and 600 could burn. ---
when.set(FULL);
const all = (year) => ["stores", "hotels", "streets", "shed"].reduce((n, id) => n + lampsOn(id, year), 0);
assert(all(1886.23) === 11, "Eleven lamps burned on the first evening");
assert(all(FULL) > 250 && all(FULL) < 600, `${all(FULL)} lamps`);
CURRENT.forEach((day, i) => assert(circuitOf(i + 1), `The houses of ${day} hang on no wire`));
assert(LAMPS.streetsFrom >= 1886.667, "The council had the streets lit from 1 September");

// --- A common evening with the crew. ---
{
  const w = new LightWorks();
  let least = 200, most = 0, slow = 2;
  run(w, 900, (t) => { if (t > 20) { least = Math.min(least, w.volts); most = Math.max(most, w.volts); slow = Math.min(slow, w.engine.ratio); } if (Math.random() < 0.01) said(w); });
  assert(!w.wrecked && w.well);
  assert(least > 105 && most < 115, `The volts go from ${least} to ${most}`);
  assert(slow > 0.95, "The governor lets the engine sink");
  assert(w.engine.hp > 35 && w.engine.hp < 65, `${w.engine.hp} horsepower for ${all(FULL)} lamps`);
  for (const m of w.machines) assert(m.amps < RATED && m.spark < 0.1);
  near(w.machines[0].amps, w.machines[1].amps, 25, "The dynamos share");
  for (const id of ["stores", "hotels", "streets", "shed"]) near(w.mains.light(id)[0], 1, 0.35, id);
}
// --- Off and on again, called down from the roof: the tender keeps the volts, and leaves the wires. ---
{
  const w = run(new LightWorks(), 5);
  for (const { id } of feeders) { w.ctl[id] = 0; w.off[id] = true; }
  run(w, 2);
  for (const { id } of feeders) assert.deepEqual(w.mains.light(id).slice(0, 1), [0], id + " still has light");
  assert(w.mains.light("shed")[0] > 0.5);
  assert.equal(w.mains.light("hotels")[2], 0, "Nobody has lit a flame so soon");
  run(w, 70);
  assert(feeders.every(({ id }) => !w.ctl[id] && w.mains.light(id)[2] === 1), "They sit in the dark, or the tender has switched on");
  near(w.volts, VOLTS, 4, "The volts without a load");
  shine((id) => w.mains.light(id));
  assert.equal(STREET.value, 0);
  assert(LIVE[3] > 0.5 && LIVE[6] === 0 && LIVE[8] === 1 && LIVE[0] === 1, "The houses do not follow");
  for (const { id } of feeders) { w.ctl[id] = 1; w.off[id] = false; }
  run(w, 40);
  assert(w.well && w.mains.wires.stores.dead < 0.12, `The volts ${w.volts}, and ${w.mains.wires.stores.dead} of the lamps are dead`);
  assert(shine((id) => w.mains.light(id)) && STREET.value > 0.6 && LIVE[8] < 0.2);
  assert(!shine((id) => w.mains.light(id)), "It tells of a change where there is none");
  steady();
  assert(STREET.value === 1 && [...LIVE].every((v, i) => v === (i % 3 < 2 ? 1 : 0)) && LIVE.length === 3 * (MOST + 1));
}
// --- From cold, by the crew, and by the advice of the crew. ---
{
  const w = new LightWorks();
  w.cold();
  let t = 0;
  for (; t < 900 && !w.well; t += 1 / 30) w.step(1 / 30);
  assert(w.well && !w.wrecked, "The crew does not get the station to work");
  assert(t > 120 && t < 480, `From cold it takes ${t} s`);

  // Who only follows the guide gets light, with one pair of hands: one thing in a second and a half.
  const v = new LightWorks(), guide = new Guide(), used = [], went = new Set();
  v.cold(); alone(v);
  assert(v.boiler.pressure === 0 && !v.boiler.fire && !v.engine.turns && !v.volts);
  let hand = null, seconds = 0, hands = 0;
  for (; seconds < 1500 && !v.well; ) {
    const step = guide.next(v, hand), q = step?.thing && thing(step.thing);
    told(step); said(v);
    v.ctl.bar = 0;
    let takes = 0.5;
    if (step?.act !== "wait") {
      went.add(step.part);
      if (used.at(-1) !== q.id) used.push(q.id);
      if (q.kind === "slide") { v.ctl[q.id] = step.to; takes = 1; }
      else if (q.kind === "hold") v.ctl[q.id] = 1;
      else if (q.kind === "carry") { hand = q.id; takes = 1.5; }
      else if (q.kind === "put" && hand) {
        assert(thing(hand).to.includes(q.id));
        if (q.id === "door") { v.ctl.door = 1; run(v, 0.8); }
        assert.equal(v.act(q.id === "door" ? hand : q.n ? "cup" : q.id, q.n), true);
        hand = null; takes = 1;
      } else { v.ctl[q.id] = v.ctl[q.id] ? 0 : 1; takes = 1.5; }
      hands++;
    }
    run(v, takes); seconds += takes;
    hear(v);
    assert(!v.wrecked, `Who follows the guide gets ${v.wrecked?.what} after ${seconds} s`);
  }
  assert(v.well, `Who follows the guide has no light after ${seconds} s: ${JSON.stringify(guide.next(v, hand))}`);
  assert(seconds > 150 && seconds < 540, `From cold it takes ${seconds} s by the guide`);
  assert.equal(went.size, parts.length, `Only the chapters ${[...went]}`);
  assert(v.mains.wires.stores.dead < 0.1);
  for (const id of ["damper", "wood", "match", "coal", "door", "steam", "oil", "cups", "cocks", "bar", "throttle", "field1", "main1", "shed", "stores", "field2", "main2", "hotels", "streets"]) assert(used.includes(id), "The guide never names " + id);
  // On the roof it tells of the lights, until somebody is wanted below.
  const u = alone(run(new LightWorks(), 60)), above = () => new Guide().next(u, null, true).thing;
  for (const m of u.machines) m.oil = 1;
  u.boiler.clinker = 0; u.boiler.coal = 0.8; u.boiler.water = 0.6;
  assert.equal(above(), "tube", JSON.stringify(new Guide().wanted(u)));
  u.engine.oil = 0.1; assert.equal(above(), "hatch");
  // And it goes on burning for half an hour.
  for (let i = 0; i < 1800; i++) {
    const step = guide.next(v, hand), q = step?.thing && thing(step.thing);
    told(step);
    if (step?.act !== "wait" && q.id !== "ladder") {
      if (q.kind === "slide") v.ctl[q.id] = step.to;
      else if (q.kind === "carry") hand = q.id;
      else if (q.kind === "put" && hand) { if (q.id === "door") { v.ctl.door = 1; run(v, 0.8); } v.act(q.id === "door" ? hand : q.n ? "cup" : q.id, q.n); hand = hand === "oil" && (q.n ? v.machines[q.n - 1].oil : v.engine.oil) < 0.9 ? "oil" : null; }
      else if (q.id === "renew" || q.id.startsWith("sand")) v.act(q.id === "renew" ? "renew" : "sand", q.n);
      else v.ctl[q.id] = v.ctl[q.id] ? 0 : 1;
    }
    run(v, 1);
    assert(!v.wrecked, `${v.wrecked?.what} after ${i} s with the guide`);
  }
  assert(v.volts > 95 && v.all, `${v.volts} volts after half an hour with the guide`);
  console.log(`Verified a common evening, ${all(FULL)} lamps off and on, and two starts from cold: ${Math.round(t)} s by the crew, ${Math.round(seconds)} s by the guide with ${hands} things to do, and half an hour by the guide`);
}
// --- The regulator, and lamps that get too little or too much. ---
{
  near(glow(1), 1, 1e-9, "A right lamp");
  assert(glow(0.9) < 0.6 && glow(1.1) > 1.6 && glow(0.2) === 0);
  const w = run(new LightWorks(), 5);
  w.crew.board = false;
  w.ctl.field1 = w.ctl.field2 = 0.35;
  run(w, 15);
  assert(w.volts < 95 && w.mains.light("hotels")[0] < 0.5, `${w.volts} volts`);
  assert.match(new Guide().next(w).title, /red/);
  w.ctl.field1 = w.ctl.field2 = 1;
  run(w, 45);
  assert(w.volts > 117 && w.mains.wires.stores.dead > 0.05, `${w.volts} volts, ${w.mains.wires.stores.dead} dead`);
  assert.match(new Guide().next(w).title, /too bright/);
  assert.equal(w.act("renew"), true);
  assert.equal(w.act("renew"), "away");
  w.ctl.field1 = w.ctl.field2 = 0.69;
  run(w, 30);
  for (const { id } of feeders) assert(w.mains.wires[id].dead < 0.05);
  // One dynamo thrown on the bars dead: the lead melts, and nothing else.
  const v = run(new LightWorks(), 5);
  v.crew.board = false;
  v.ctl.main2 = 0; v.ctl.field2 = 0;
  run(v, 12); v.take();
  assert(v.machines[1].volts < 60);
  v.ctl.main2 = 1;
  run(v, 1);
  assert(!v.ctl.main2 && v.machines[1].blown && v.take().some(([type]) => type === "melted") && !v.wrecked);
}
// --- What breaks, and that a mended station works again. ---
{
  const cases = {
    head: (w) => { alone(w).cold(); alone(w); w.lit = true; w.boiler.t = boiling(90 * psi); Object.assign(w.ctl, { steam: 1, throttle: 0.5, cocks: 0 }); w.engine.theta = 1.3; },
    crown: (w) => { alone(w); w.ctl.feed = 0; w.boiler.water = 0.12; },
    bearing: (w) => { alone(w); w.engine.oil = 0; w.crew.fire = w.crew.board = true; },
    armature: (w) => { alone(w); w.crew.fire = w.crew.engine = true; w.ctl.brushes1 = -1; w.ctl.brushes2 = -1; },
  };
  for (const [what, set] of Object.entries(cases)) {
    const w = run(new LightWorks(), 3);
    set(w);
    for (let t = 0; t < 900 && !w.wrecked; t += 1 / 30) w.step(1 / 30);
    assert.equal(w.wrecked?.what, what);
    assert(wrecks[what].every((text) => text.length > 10));
    said(w);
    run(w, 40);
    w.mend();
    for (const id of Object.keys(w.crew)) w.crew[id] = true;
    run(w, 60);
    assert(w.well && !w.wrecked, `${what} is mended, and the station does not work`);
  }
}
for (const [type, d] of news) assert(!/undefined/.test(events(new LightWorks(), type, d)), type);
assert.equal(new Set(things.map((q) => q.id)).size, things.length);
for (const q of things) { assert(q.name && q.does && q.at.length === 2 && (q.trade === null || trades[q.trade]), q.id); for (const to of q.to ?? []) assert.equal(thing(to)?.kind, "put"); }
assert(Object.values(refusals).every((x) => x.length > 10));
console.log("Verified the regulator, burnt lamps, the safety catch and four wrecks");
