// Tests of Yesler's first mill as it works, without a screen: src/firstmill/firstWorks.js, its crew, and the guide
// from a cold boiler to boards on the pile.
import assert from "node:assert/strict";
import { boiling, psi } from "../src/mill/millEngine.js";
import { thing, things, trades } from "../src/firstmill/firstControls.js";
import { Guide, parts } from "../src/firstmill/firstGuide.js";
import { RATIO, engine, saw } from "../src/firstmill/firstPlan.js";
import { alarm, events, refusals, state, wrecks } from "../src/firstmill/firstWords.js";
import { FirstWorks, LEAST, LIFTS, SCREW } from "../src/firstmill/firstWorks.js";
const run = (w, seconds, each) => { for (let t = 0; t < seconds; t += 1 / 30) { w.step(1 / 30); each?.(t); } return w; };
const alone = (w) => { for (const id of Object.keys(w.crew)) w.crew[id] = false; return w; };
const bad = /undefined|NaN|null|Infinity/, news = [], hear = (w) => news.push(...w.take());
const told = (step) => { if (!step) return; assert(!step.thing || thing(step.thing), `${step.thing} is no thing`); assert(parts[step.part] && step.title && step.text && ["press", "hold", "slide", "wait"].includes(step.act), JSON.stringify(step)); assert(!bad.test([step.title, step.text, step.why ?? "", step.live ?? ""].join())); if (step.act === "slide") assert(Number.isFinite(step.to)); };
const said = (w) => { assert(!bad.test(alarm(w))); for (const { id } of things) assert(!bad.test(state(w, id) ?? ""), `${id}: ${state(w, id)}`); told(new Guide().next(w)); };

// --- Half an hour of a common day with the crew. ---
{
  const w = new FirstWorks();
  const began = w.engine.made;
  let low = 999, high = 0, slow = 2, fast = 0, water = [2, -2], cuts = 0, hp = 0, cutting = 0, made = 0, n = 0;
  run(w, 1800, (t) => {
    const p = w.boiler.pressure / psi, r = w.engine.ratio;
    low = Math.min(low, p); high = Math.max(high, p); slow = Math.min(slow, r); fast = Math.max(fast, r);
    water = [Math.min(water[0], w.boiler.water), Math.max(water[1], w.boiler.water)];
    if (w.biting > 1000) { cutting += 1 / 30; hp += (w.engine.made - made) / 745.7; }
    made = w.engine.made;
    if (n++ % 400 === 0) said(w);
    for (const [type, d] of w.take()) { news.push([type, d]); if (type === "slab" || type === "board") cuts++; }
    void t;
  });
  assert(!w.wrecked && w.well);
  assert(low > 55 && high < 90, `The steam goes from ${low} to ${high} pounds`);
  assert(slow > 0.75 && fast < 1.15, `The engine goes from ${slow} to ${fast} of her speed`);
  assert(water[0] > 0.2 && water[1] < 0.95, `The water goes from ${water}`);
  assert(cuts > 15, `${cuts} cuts in half an hour`);
  // The sources give twelve horsepower.
  const power = hp / cutting, mean = (w.engine.made - began) / 1800 / 745.7;
  assert(Math.abs(power - engine.hp) < 3 && mean < power, `${mean} horsepower, and ${power} in the cut`);
  // Bagley tells of 10,000 feet a day. Our logs come faster, so that nobody waits long, but not out of all reason.
  const shift = w.feet * 24;
  assert(shift > 9000 && shift < 24000, `${shift} feet in twelve hours`);
  console.log(`Verified half an hour with the crew: ${cuts} cuts, ${Math.round(w.feet)} board feet, ${low.toFixed(0)} to ${high.toFixed(0)} pounds, ${mean.toFixed(1)} horsepower, and ${power.toFixed(1)} in the cut`);
}
// --- From cold by the crew, and by one pair of hands with the guide. ---
{
  const w = new FirstWorks();
  w.cold();
  let t = 0;
  for (; t < 7200 && !(w.feet > 0); t += 1 / 30) w.step(1 / 30);
  assert(w.feet > 0 && !w.wrecked, "The crew does not get the mill to work");
  assert(t > 3600, `The crew has a board after ${t / 60} minutes, and the boiler cannot be hot by then`);

  const v = new FirstWorks(), guide = new Guide(), used = new Set(), went = new Set();
  v.cold(); alone(v);
  assert(v.boiler.pressure === 0 && !v.boiler.fire && !v.engine.turns && !v.saw && !v.log);
  let hand = null, seconds = 0, hands = 0, sawn = 0;
  const one = (most) => {
    const step = guide.next(v, hand), q = step?.thing && thing(step.thing);
    told(step);
    v.ctl.bar = 0;
    let takes = 0.5;
    if (step?.act !== "wait") {
      went.add(step.part); used.add(q.id);
      if (q.kind === "slide") v.ctl[q.id] = step.to;
      else if (q.kind === "hold") v.ctl[q.id] = 1;
      else if (q.kind === "carry") hand = q.id;
      else if (q.kind === "put" && hand) {
        assert(thing(hand).to.includes(q.id));
        if (q.id === "door") { v.ctl.door = 1; run(v, 0.8); }
        assert.equal(v.act(q.id === "door" ? hand : q.id), true, `${hand} into the ${q.id}`);
        hand = null;
      } else if (q.kind === "press") assert.equal(v.act(q.id), true, `${q.id}: ${JSON.stringify(step)}`);
      else v.ctl[q.id] = v.ctl[q.id] ? 0 : 1;
      hands++; takes = 1.4;
    }
    run(v, takes); seconds += takes;
    for (const e of v.take()) { news.push(e); if (e[0] === "sawn") sawn++; }
    assert(!v.wrecked, `Who follows the guide gets ${v.wrecked?.what} after ${seconds} s`);
    return seconds < most;
  };
  // A ton of water, the iron and the brick get hot in an hour and more.
  const reached = {};
  while (!(v.feet > 0) && one(7200)) for (const [what, there] of [["boils", v.boiler.t > 100], ["starts", v.boiler.pressure > 50 * psi]]) if (there) reached[what] ??= seconds / 60;
  assert(reached.boils > 45 && reached.boils < 75 && reached.starts > reached.boils + 8 && reached.starts < 100, `It boils and starts after ${JSON.stringify(reached)} minutes`);
  assert(v.feet > 0, `No board after ${seconds} s: ${JSON.stringify(guide.next(v, hand))}`);
  const first = seconds;
  assert(first > 3600 && first < 6600, `The first board takes ${first} s by the guide`);
  assert.equal(went.size, parts.length, `Only the chapters ${[...went]}`);
  for (const id of ["damper", "wood", "match", "slab", "door", "oil", "cups", "cocks", "bar", "throttle", "log", "dogs", "screws", "lever"]) assert(used.has(id), "The guide never shows the " + id);
  // And on for half an hour, log after log, with nobody else.
  while (one(first + 1800));
  assert(v.well && sawn >= 2 && used.has("pump"), `${sawn} logs in half an hour alone`);
  console.log(`Verified two starts from cold: fifty pounds after ${Math.round(reached.starts)} minutes, a board after ${Math.round(t / 60)} minutes by the crew and ${Math.round(first / 60)} by the guide with one pair of hands, and ${sawn} logs in the half hour after that, ${hands} things to do`);
}
// --- Time that nobody watches heats the boiler as well, and the fireman keeps the fire. ---
{
  const w = alone(new FirstWorks());
  w.cold(); alone(w);
  w.pass(7200);
  assert.equal(w.boiler.t, 15, "A boiler without a fire gets warm");
  w.ctl.damper = 1; w.act("wood"); w.act("match");
  w.pass(1800);
  assert(w.boiler.t > 35 && w.boiler.t < 75 && w.boiler.pressure === 0 && w.since === 1800, `${w.boiler.t} degrees after half an hour`);
  said(w);
  w.pass(3600);
  assert(w.boiler.pressure > 50 * psi && w.lit && !w.engine.turns, `${w.boiler.pressure / psi} pounds after an hour and a half`);
  for (let i = 0; i < 4; i++) { w.pass(1e9); assert(w.lit && !w.wrecked && w.boiler.pressure > 55 * psi && w.boiler.pressure < LIFTS, `${w.boiler.pressure / psi} pounds after a long while`); }
  assert(!w.take().some(([type]) => type === "pop") && w.boiler.water > 0.4);
  // A mill at work stays as it is.
  const v = run(new FirstWorks(), 5), before = JSON.stringify([v.boiler, v.ctl, v.at]);
  v.pass(3600);
  assert.equal(JSON.stringify([v.boiler, v.ctl, v.at]), before);
}
// --- The saw, the screws and the dogs. ---
{
  const w = alone(new FirstWorks());
  w.reset(); alone(w);
  const turns = w.turns * 60;
  assert(Math.abs(turns - engine.rpm * RATIO) < 20 && turns * Math.PI * 2 * saw.r < 60 * 60, `${turns} turns`);
  assert.equal(w.act("log"), "loaded");
  w.log.set = 0; w.ctl.dogs = 0;
  assert.equal(w.act("screws"), "loose");
  w.ctl.dogs = 1;
  assert.equal(w.act("screws"), true); assert.equal(w.log.set, SCREW);
  w.ctl.lever = 0.8;
  run(w, 20);
  assert(w.inCut && w.log.done > 0.3); assert.equal(w.act("screws"), "inCut");
  // Pushed too hard on little steam the saw chokes, and that breaks nothing.
  const stock = w.stock;
  for (let i = 0; i < 90 && !w.passed; i++) run(w, 1);
  assert(w.passed && w.stock === stock + 3, "The slab does not go to the fire");
  assert.equal(w.act("screws"), "inCut"); w.ctl.lever = -1; run(w, 15);
  assert(w.home && w.ctl.lever === 0);
  assert.equal(w.act("screws"), true); assert.equal(w.act("screws"), true);
  const left = () => 2 * w.log.r - w.log.set;
  while (left() >= SCREW + LEAST && w.act("screws") === true);
  assert.equal(w.act("screws"), "enough", "The screws throw a log away that is not sawn");
  // The log is drawn by what the works say, so the numbers stay in order.
  assert(w.log.cut < w.log.set && w.log.set < 2 * w.log.r);
}
// --- What breaks, and that a mended mill works again. ---
const cases = {
  head: (w) => { w.cold(); alone(w); w.lit = true; w.boiler.t = boiling(80 * psi); w.ctl.throttle = 0.6; w.ctl.cocks = 0; w.engine.theta = 1.3; },
  crown: (w) => { alone(w); w.ctl.pump = 0; w.boiler.mass -= 190; w.boiler.fuel = 1; },
  bearing: (w) => { alone(w); w.crew.fire = true; w.engine.oil = 0; w.ctl.pump = 0.3; },
  blade: (w) => { alone(w); w.log.set = w.log.cut + SCREW; w.log.done = 0; w.ctl.dogs = 0; w.ctl.lever = 0.8; },
};
for (const [what, set] of Object.entries(cases)) {
  const w = run(new FirstWorks(), 1);
  set(w);
  for (let t = 0; t < 900 && !w.wrecked; t += 1 / 30) w.step(1 / 30);
  assert.equal(w.wrecked?.what, what);
  hear(w); said(w); run(w, 20);
  w.mend();
  for (const id of Object.keys(w.crew)) w.crew[id] = true;
  run(w, 90);
  assert(w.well && !w.wrecked, `${what} is mended, and the mill does not work`);
}
{
  // Without the pump and with nobody at the damper the valve lifts, and holds the steam.
  const w = alone(new FirstWorks());
  w.reset(); alone(w); w.ctl.throttle = 0; w.boiler.fuel = 1;
  let most = 0;
  run(w, 240, () => (most = Math.max(most, w.boiler.pressure)));
  assert(w.take().some(([type]) => type === "pop") && most < LIFTS * 1.1, `${most / psi} pounds`);
}
for (const [type, d] of news) for (const mine of [true, false]) { const w = new FirstWorks(); if (mine) alone(w); assert(!bad.test(events(w, type, d)), `${type}: ${events(w, type, d)}`); }
assert(["bite", "slab", "board", "stoke", "lit", "rolled", "sawn", "stop"].every((type) => news.some(([t]) => t === type)));
assert.equal(new Set(things.map((q) => q.id)).size, things.length);
for (const q of things) { assert(q.name && q.does && q.at.length === 2 && (q.trade === null || trades[q.trade]), q.id); for (const to of q.to ?? []) assert.equal(thing(to)?.kind, "put"); }
assert(Object.values(refusals).every((x) => x.length > 10) && Object.values(wrecks).every((x) => x.length === 2 && x.every((text) => text.length > 10)));
console.log("Verified the screws, the dogs, the safety valve and four wrecks");
