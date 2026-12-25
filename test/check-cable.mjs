// The cable cars without a screen: each line from end to end, the steepest grades, every
// way of going wrong, the voice, the model and the book.
//   node test/check-cable.mjs [word of a check] [-v]
import assert from "node:assert/strict";
import { cars as records, lines, routeOn } from "./streetcar-routes.mjs";
import { BITE, CableCar, controls, MPH, OPEN, turns, words, wrecks } from "../src/streetcars/cable.js";
import { pages, pullUp, steepest } from "../src/streetcars/cableBook.js";
import { CableVoice, quiet } from "../src/streetcars/cableVoice.js";
import { listen, strikesFor } from "../src/streetcars/cableSound.js";
import { streetcars } from "../src/later/fleet/streetcars.js";
import { Line } from "../src/engines/rails.js";

const { abs, hypot, max, min, sqrt } = Math;
const args = process.argv.slice(2), loud = args.includes("-v"), only = args.find((a) => a !== "-v");
const began = performance.now(), failures = [], notes = [];
let count = 0;
async function check(name, body) {
  if (only && !name.includes(only)) return;
  count++;
  const from = performance.now();
  try { await body(); } catch (e) { failures.push([name, e]); }
  notes.push(`${((performance.now() - from) / 1000).toFixed(2)} s ${name}`);
}
const log = (...text) => loud && console.log(...text);

// The trains of the records on their lines, and one for James Street, which has none yet.
const YEAR = 1893.2, cable = lines.filter((l) => l.kind === "cable");
const trains = [...new Map(records.filter((c) => cable.some((l) => l.id === c.line)).map((c) => [c.line + c.cars, c])).values()].map((c) => [c.line, c.cars]);
if (!trains.some(([id]) => id === "james")) trains.push(["james", ["grip-james"]]);
const specOf = (id, names, own = {}) => {
  const line = lines.find((l) => l.id === id);
  return { id: `${id} ${names[0]}`, key: id, kind: "cable", name: `${id} ${names[0]}`, line, company: line.company, cars: names.map((n) => streetcars[n]), cable: { ...line.cable, ...own }, electric: {} };
};
const routes = new Map(cable.map((l) => [l.id, routeOn(l.id, YEAR)]));
const each = trains.map(([id, names]) => ({ id, names, spec: specOf(id, names), route: routes.get(id) }));
const make = ({ spec, route }, own) => new CableCar(own ? { ...spec, cable: { ...spec.cable, ...own } } : spec, route);
// A straight road of one grade.
const hill = (grade, spec = each[0].spec, own) => new CableCar({ ...spec, cable: { ...spec.cable, let_go: [], ...own } }, Object.assign(new Line([[0, 0, 0], [6000, 0, 6000 * grade]]), { loop: false, nearest: (x) => ({ s: x, off: 0 }) }));
const run = (car, seconds, each = () => {}, dt = 1 / 60) => {
  for (let t = 0; t < seconds; t += dt) { if (each(t) === false) return t; car.step(dt); }
  return seconds;
};
// Under way with the rope held hard.
const holding = (car, s, way = 1) => {
  car.place(s, way);
  Object.assign(car, { v: way * car.speed, caught: true, locked: true, bite: 0.9, chocks: false, rear: 0, still: false });
  Object.assign(car.ctl, { grip: 0.9, wheel: 0, track: 0, rear: false });
  return car;
};

// The ways to run a line, and where a trip ends. Round a loop there is one way only.
const waysOf = (route) => (route.loop ? [1] : [1, -1]);
const goalOf = (car, way) => (car.route.loop ? car.s + car.route.length : way > 0 ? car.route.length : 0);
const back = (car) => (car.route.loop ? assert(/no need/.test(car.reverse())) : assert.equal(car.reverse(), undefined));

// A person at the levers who does what the rule book says, no faster than the keys move
// them, and looks at nothing but the slate, the car and the road.
class Gripman {
  constructor(car) { this.car = car; this.rates = Object.fromEntries(controls(car.spec).filter((c) => c.kind === "slide").map((c) => [c.id, c.rate])); this.gongs = 0; }
  to(id, value, dt) { const { ctl } = this.car, step = this.rates[id] * dt; ctl[id] += max(-step, min(step, value - ctl[id])); }
  work(dt, stop = Infinity) {
    const { car } = this, { ctl, way, route } = car, v = car.v * way, gap = car.nextGap(), left = min(stop, route.loop ? Infinity : way > 0 ? route.length - car.s : car.s);
    const uphill = car.climb > 0.03, downhill = car.climb < -0.03;
    const brakes = (on, blocks = on) => { this.to("wheel", on, dt); this.to("track", blocks, dt); ctl.rear = on > 0.6; };
    // Down a hill without the rope: the wheels first, then the blocks.
    const slow = () => brakes(v > car.speed ? 0.7 : 0, v > car.speed * 1.08 ? 0.8 : 0);
    if (left < 2) { this.to("grip", stop < Infinity ? 0.2 : 0, dt); brakes(1); return v < 0.02 && ctl.track > 0.95; }
    if (gap.far < max(9, v * 2.5)) {
      // Over the gap, or up to the end.
      this.to("grip", 0, dt);
      if (!gap.end) { slow(); if (abs(v) < 0.2 && gap.far <= 0 && car.pushing <= 0) car.work("push"); return false; }
      const need = (v * v) / (2 * max(0.3, left - 1.5));
      if (v < 0.4 && left > 2) { brakes(0); if (car.pushing <= 0) car.work("push"); } else brakes(min(1, need * 0.75), downhill ? min(1, need * 0.5 + 0.25) : need > 1 ? 0.6 : 0);
      return false;
    }
    if (stop < Infinity && left < v * v / 1.2 + 4) { this.to("grip", 0.2, dt); const need = (v * v) / (2 * max(0.3, left - 1.5)); brakes(min(1, need * 0.8), downhill ? min(1, need * 0.4 + 0.4) : 0); if (v < 0.4 && uphill) brakes(1); return false; }
    if (!car.caught) {
      if (car.inReach() || car.lifted) { if (car.open) this.to("grip", 0.2, dt); else this.to("grip", 0, dt); v < 0.3 ? brakes(1) : slow(); return false; }
      this.to("grip", 0, dt);
      brakes(1);
      if (v < 0.05 && ctl.grip < OPEN && !car.hooking) car.work("hook");
      return false;
    }
    if (v < -0.05) brakes(1);
    else if (car.locked) { this.to("grip", 0.95, dt); brakes(0); return false; }
    if (v < 0.02 && this.gongs < 2) { car.work("gong"); this.gongs++; }
    // Feel for the pull: more lever while she does not gather way, less when it jerks.
    if (v < -0.05) { this.to("grip", 0.95, dt * 0.4); return false; }
    if (v > car.speed * 1.02) { this.to("grip", 0.95, dt * 0.6); brakes(0); return false; }
    const gain = car.jerk * way;
    this.to("grip", gain > 0.9 ? ctl.grip - 0.05 : v < 0.1 ? 0.97 : min(0.95, ctl.grip + (gain < 0.6 ? 0.1 : 0)), dt * (v < 0.1 ? 0.5 : 0.35));
    if (car.hold() * 0.85 > abs(car.hill()) * (uphill ? 1 : 0) + car.mass * 0.2 || downhill) brakes(0);
    return false;
  }
}

// ---------------------------------------------------------------- The machine

await check("controls", () => {
  for (const { spec } of [...each, { spec: specOf("front", ["grip-front"], { slot_brake: true }) }]) {
    const list = controls(spec), keys = list.flatMap((c) => c.keys), car = new CableCar(spec, routes.get("front"));
    assert.equal(new Set(keys).size, keys.length, "a key works two things");
    for (const key of keys) assert(!/^[WASDHF0]$/.test(key), key + " belongs to the walk");
    for (const c of list) {
      assert(c.name && c.does && c.keys.length, c.id);
      for (const key of c.keys) if (/^\d$/.test(key)) assert(["switch", "press"].includes(c.kind), c.id);
      if (c.kind === "slide" || c.kind === "switch") assert(c.id in car.ctl, `${c.id} is not in ctl`);
      if (c.kind === "slide") for (const v of [0, 0.2, 0.6, 1]) assert(words(car, c, v), c.id);
      if (c.kind === "press" && !["manual", "leave"].includes(c.id)) assert.equal(typeof car.work(c.id), "string", c.id);
    }
    assert(list.some((c) => c.id === "manual") && list.some((c) => c.id === "leave"));
  }
});

// Every train runs over its line and back by its crew, over two places without a rope.
await check("the crew from end to end", () => {
  for (const { id, names, spec, route } of each) {
    const places = [0.31, 0.62].map((k) => route.at(route.length * k)), car = make({ spec, route }, { let_go: [...(spec.cable.let_go ?? []), [...places[0].slice(0, 2)], [...places[1].slice(0, 2), 40]] });
    assert.equal(car.gaps.length, 2 + (spec.cable.let_go?.length ?? 0));
    const ids = car.gauges().map(([g]) => g).join();
    for (const way of waysOf(route)) {
      let top = 0, heat = 0, jerk = 0, drops = 0, stood = false;
      assert.equal(car.way, way);
      const goal = goalOf(car, way), stop = goal - way * route.length * 0.53;
      const t = run(car, 3600, (t) => {
        const far = (stop - car.s) * way, left = (goal - car.s) * way;
        // One stop on the way, of ten seconds.
        if (far > 0 && far < 2.5 && car.still && stood === false) stood = t;
        car.crew(1 / 30, { stop: far > 0 && (stood === false || t < stood + 10) ? far : Infinity });
        top = max(top, abs(car.v)); heat = max(heat, car.heat); jerk = max(jerk, abs(car.jerk));
        for (const [type] of car.take()) if (type === "drop") drops++;
        assert(!car.wrecked, `${id} ${names[0]} wrecked (${car.wrecked}) at ${car.s.toFixed(0)} m on the way ${way}`);
        assert(route.loop || car.s <= route.length + 0.01 && car.s >= -0.01, "past the end");
        return route.loop ? left > 0 : !(left < 2.5 && car.still);
      }, 1 / 30);
      log(`${id} ${names[0]} ${way}: ${t.toFixed(0)} s, at most ${(top * MPH).toFixed(1)} mph, ${heat.toFixed(0)} degrees, ${jerk.toFixed(2)} m/s2`);
      assert(t < 3600, `${id} ${names[0]} stays at ${car.s.toFixed(0)} of ${route.length.toFixed(0)} m`);
      assert(stood !== false, "stopped on the way");
      assert(drops >= car.gaps.filter((g) => route.loop || g.from > 40 && g.to < route.length - 40).length + (route.loop ? 0 : 1), "let go at each place");
      assert(top < max(...car.ropes.map((r) => r.speed)) * 1.35 && heat < 180 && jerk < 2.3, `${id}: ${top.toFixed(1)} m/s, ${heat.toFixed(0)} degrees, ${jerk.toFixed(1)} m/s2`);
      assert.equal(car.gauges().map(([g]) => g).join(), ids, "the gauges stay the same");
      back(car);
    }
  }
});

// The same by a hand that does what the book says.
await check("by the rule book from end to end", () => {
  for (const { id, names, spec, route } of each) {
    const p = route.at(route.length * 0.4), car = make({ spec, route }, { let_go: [...(spec.cable.let_go ?? []), [p[0], p[1]]] });
    for (const way of waysOf(route)) {
      const hand = new Gripman(car), goal = goalOf(car, way);
      let heat = 0, jerk = 0, top = 0;
      const t = run(car, 3000, () => {
        const done = hand.work(1 / 30);
        heat = max(heat, car.heat); jerk = max(jerk, abs(car.jerk)); top = max(top, abs(car.v));
        assert(!car.wrecked, `${id} ${names[0]} wrecked (${car.wrecked}) at ${car.s.toFixed(0)} m on the way ${way}, ${heat.toFixed(0)} degrees, ${car.advice()}`);
        return route.loop ? (goal - car.s) * way > 0 : !done;
      }, 1 / 30);
      log(`${id} ${names[0]} by hand ${way}: ${t.toFixed(0)} s, at most ${(top * MPH).toFixed(1)} mph, ${heat.toFixed(0)} degrees, ${jerk.toFixed(2)} m/s2`);
      assert(t < 3000, `${id} ${names[0]} stays at ${car.s.toFixed(0)} of ${route.length.toFixed(0)} m, way ${way}: ${car.advice()}`);
      back(car);
    }
  }
});

await check("the steepest grades both ways", () => {
  for (const { id, names, spec, route } of each) {
    const { up, down } = steepest(route), car = make({ spec, route }, { let_go: [] });
    for (const [grade, s] of [up, down]) for (const way of [1, -1]) {
      if (abs(grade) < 0.03) continue;
      // The middle of the train is where it is steepest, but there has to be road ahead to start on.
      const at = min(route.length - (way > 0 ? 70 : 20), max(way > 0 ? 20 : 70, s + (way * car.length) / 2)), what = `${id} ${names[0]} on ${(grade * way * 100).toFixed(0)}% at ${s} m`;
      // Left alone, and on her brakes without blocks under the wheels.
      car.place(at, way);
      run(car, 30);
      assert(abs(car.s - at) < 0.01 && !car.busy, what + " does not stand");
      car.chocks = false;
      run(car, 30);
      assert(abs(car.s - at) < 0.05, `${what} creeps ${(car.s - at).toFixed(2)} m on her brakes`);
      // The crew starts there and stops there.
      let top = 0;
      run(car, 60, () => { car.crew(1 / 60, { stop: Infinity }); top = max(top, car.v * way); return !car.locked; });
      assert(car.locked && !car.wrecked, `${what} does not start: ${car.wrecked}, ${car.v.toFixed(2)} m/s`);
      holding(car, at, way);
      // Room enough for the steepest way down. The road may end before.
      let goal = max(0, min(route.length, car.s + way * 60)), low = 0;
      const t = run(car, 60, () => { car.crew(1 / 60, { stop: max(0, (goal - car.s) * way) }); low = min(low, car.v * way); return !car.still; });
      const off = (goal - car.s) * way;
      log(`${what}: ${top.toFixed(1)} m/s, stops ${off.toFixed(1)} m before the place in ${t.toFixed(0)} s`);
      assert(!car.wrecked && off > -0.1 && off < 6 && low > -0.3, `${what}: stops ${off.toFixed(1)} m before the place, ${car.wrecked}`);
    }
  }
});

await check("the rope is a brake too", () => {
  for (const grade of [-0.05, -0.15, -0.2]) {
    const car = holding(hill(grade), 200);
    run(car, 60);
    assert(car.locked && abs(car.v - car.speed) < 1e-6 && car.heat < 5, `${grade}: ${car.v}`);
    // With the lever forward she is off.
    car.ctl.grip = 0;
    run(car, 4);
    assert(!car.caught && car.v > car.speed + 0.8, `let go on ${grade}: ${car.v}`);
  }
});

await check("the grip takes hold by degrees", () => {
  const car = hill(0);
  let last = -1;
  car.place(400, 1);
  Object.assign(car, { caught: true, bite: 0.2, chocks: false });
  for (const bite of [0.1, 0.3, 0.4, 0.6, 0.8, 1]) { const f = car.hold(bite); assert(f >= last && (bite <= BITE ? f === 0 : f > last), `hold at ${bite}`); last = f; }
  for (const f of [2000, 9000, 20000]) assert(abs(car.hold(car.lever(f)) - f) < 1, "lever and hold agree");
  // Loose, the rope runs through and she stands. A little back she starts, and slips.
  Object.assign(car.ctl, { grip: 0.2, wheel: 0, track: 0, rear: false });
  run(car, 6);
  assert(abs(car.v) < 0.01 && car.caught, "stands with the rope loose");
  car.ctl.grip = 0.52;
  run(car, 3);
  assert(car.slipping && car.v > 0.3 && car.v < car.speed && car.heat > 0, `${car.v} m/s, ${car.heat} degrees`);
  run(car, 25);
  assert(car.locked && car.v === car.speed, `up to the rope: ${car.v}`);
  const { heat } = car;
  run(car, 60);
  assert(car.heat < heat * 0.4, "cools while she holds");
});

await check("taking the rope", () => {
  const car = hill(0);
  car.place(400, 1);
  car.ctl.grip = 0.2;
  run(car, 1);
  assert(!car.caught && car.take().some(([t]) => t === "miss"), "nothing to take in the middle of the line");
  assert(/forward/i.test(car.work("hook")), "the jaws have to be open");
  car.ctl.grip = 0;
  run(car, 1);
  car.work("hook");
  run(car, 5);
  car.ctl.grip = 0.2;
  run(car, 1);
  assert(car.caught, "lifted and taken");
  car.ctl.grip = 0;
  run(car, 1);
  assert(!car.caught, "let go again");
  car.place(car.length + 1, 1);
  run(car, 0.5);
  car.ctl.grip = 0.2;
  run(car, 1);
  assert(car.caught, "in reach at the end of the line");
});

await check("every way of going wrong", () => {
  const front = each.find((e) => e.id === "front" && e.names.length > 1), seen = new Set();
  const wreck = (why, car, seconds, hands = () => {}) => {
    car.take();
    run(car, seconds, (t) => { hands(t); return !car.wrecked; });
    assert.equal(car.wrecked, why, `${why}: got ${car.wrecked} at ${car.v.toFixed(1)} m/s, ${car.heat.toFixed(0)} degrees`);
    assert(car.take().some(([type, detail]) => type === "wreck" && detail === why), "is told");
    assert(wrecks[why].length === 2 && wrecks[why].every((w) => w.length > 5));
    run(car, 40);
    assert(!car.busy, `${why}: comes to rest, ${car.v}`);
    assert.equal(car.work("turn"), "Not in this state.");
    car.place(400, 1);
    assert(!car.wrecked && car.v === 0, "begins again");
    seen.add(why);
  };
  let car = holding(hill(0), 400);
  car.v = 0;
  car.locked = false;
  wreck("thrown", car, 5, () => { car.ctl.grip = 1; });
  // Slipping for long cuts a strand. Pulling hard against the brakes burns the dies first.
  car = holding(hill(0), 400);
  run(car, 200, () => { Object.assign(car.ctl, { grip: 0.75, wheel: 1, track: 1, rear: true }); return !car.strand && !car.wrecked; });
  assert(car.strand && !car.wrecked, `a strand: ${car.wrecked}, ${car.heat.toFixed(0)} degrees`);
  car = holding(hill(0, specOf("front", ["cable-front"])), 400);
  wreck("burnt", car, 200, () => { Object.assign(car.ctl, { grip: 0.85, wheel: 1, track: 1, rear: true, halt: false }); });
  car = holding(make(front, { let_go: [[...front.route.at(700).slice(0, 2)]] }), 660);
  wreck("letgo", car, 30);
  car = holding(hill(0, front.spec, { let_go: [[1200, 0]] }), 1100);
  car.strand = true;
  wreck("strand", car, 60, () => { car.ctl.grip = 0; });
  // The hill of Front Street without the rope, as on 12 May 1889.
  const steep = hill(-0.13);
  car = holding(steep, 300);
  wreck("away", car, 60, () => { car.ctl.grip = 0; });
  let bend = [0, 0];
  for (let s = 60; s < front.route.length - 60; s += 2) { const k = abs(front.route.curve(s)); if (k > bend[0]) bend = [k, s]; }
  car = holding(make(front), bend[1] - 6);
  Object.assign(car, { v: 11, caught: false, locked: false });
  wreck("curve", car, 10, () => { car.ctl.grip = 0; });
  car = holding(hill(0), 400);
  car.bounds = [0, 450];
  wreck("hit", car, 30);
  assert.deepEqual([...seen].sort(), Object.keys(wrecks).sort());
  // At rope speed the sharpest curve of every line is no danger.
  for (const { route, id, spec } of each) for (let s = 30; s < route.length - 30; s += 2) assert(abs(route.curve(s)) * (spec.cable.speed ?? 4) ** 2 < 4.4, `${id} at ${s} m throws a car off at the speed of the rope`);
});

await check("a strand is cut away", () => {
  const car = holding(hill(0), 400);
  car.strand = true;
  car.ctl.grip = 0;
  run(car, 3);
  assert(car.caught && car.v > 3.5, "she cannot let go");
  assert(/2/.test(car.advice()));
  Object.assign(car.ctl, { halt: true, wheel: 0.6, rear: true });
  run(car, 45);
  assert(!car.strand && !car.wrecked && car.v === 0, `the power house stops the rope: ${car.v}, ${car.wrecked}`);
  car.ctl.halt = false;
  run(car, 25);
  assert.equal(car.rope, car.speed);
});

await check("the brakes", () => {
  const { spec } = each[0], wheels = { wheel: true, rear: true }, all = { ...wheels, track: true };
  const flat = pullUp(spec, 0, wheels), hard = pullUp(spec, 0, all), falls = pullUp(spec, -0.1, all);
  log(`from the speed of the rope: ${flat.toFixed(1)} m, with blocks ${hard.toFixed(1)} m, on 1 in 10 down ${falls.toFixed(1)} m`);
  assert(hard < flat && hard < falls && flat > 4 && flat < 25 && falls < 25, `${flat} ${hard} ${falls}`);
  // Dragged down a long hill the pine loses its hold.
  const car = hill(-0.12);
  car.place(300, 1);
  const fresh = car.brakes().track;
  car.chocks = false;
  car.v = 3;
  run(car, 120, () => { Object.assign(car.ctl, { track: 0.8, wheel: 0, rear: false }); car.v = 3; });
  assert(car.brakes().track / 0.8 < fresh * 0.75, "the blocks char");
  const slot = holding(hill(-0.15, spec, { slot_brake: true }), 300);
  slot.ctl.grip = 0;
  run(slot, 1);
  slot.work("slot");
  run(slot, 10);
  assert(slot.still && slot.wedged, "the wedge holds");
});

await check("the interface", () => {
  for (const { spec, route, id } of each) {
    const car = make({ spec, route }), length = spec.cars.reduce((sum, c, i) => sum + c.long + (i ? spec.cars[i - 1].gap ?? 0.7 : 0), 0);
    assert(abs(car.length - length) < 1e-9, id);
    assert(route.loop || car.reverse()?.length > 5 || car.s > route.length - 25, "turns only at the end");
    // Free road is free road.
    const mid = route.length / 2;
    holding(car, mid);
    car.bounds = [mid - 100, mid + 30];
    car.ctl.grip = 0;
    run(car, 40, () => { Object.assign(car.ctl, { wheel: 0.8, rear: true }); });
    assert(car.s <= mid + 30.001);
    car.secure();
    run(car, 60);
    assert(!car.busy, "comes to rest when she is left");
    car.work("gong");
    assert(car.take().some(([type]) => type === "gong") && !car.take().length, "events are taken once");
    for (const [g, name, w] of car.gauges()) assert(g && name && w && !/NaN|undefined/.test(w), g);
  }
  // The same whatever the length of a frame.
  const ends = [1 / 20, 1 / 60, 1 / 144].map((dt) => { const car = hill(0.03); car.place(car.length + 1, 1); run(car, 40, () => car.crew(dt), dt); return car.s; });
  assert(max(...ends) - min(...ends) < 1.5, ends.join());
  // On a loop the metres run on.
  const ring = Array.from({ length: 73 }, (_, i) => [100 * Math.cos((i * Math.PI) / 36), 100 * Math.sin((i * Math.PI) / 36), 0]), loop = new Line(ring);
  const round = Object.assign(Object.create(loop), { loop: true, nearest: () => ({ s: 100, off: 0 }), wrap: (s) => s - Math.floor(s / loop.length) * loop.length });
  round.grade = (s, d) => loop.grade(round.wrap(s), d);
  round.curve = (s) => loop.curve(round.wrap(s));
  const car = new CableCar({ ...each[0].spec, cable: { let_go: [[0, 0]] } }, round);
  run(car, 420, () => car.crew(1 / 60));
  assert(car.s > loop.length * 1.8 && !car.wrecked, `${car.s.toFixed(0)} m round, ${car.wrecked}`);
  assert(/no need/.test(car.work("turn")));
});

// ---------------------------------------------------------------- The voice

const rate = 48000;
function sound(seconds, state, blow) {
  const v = new CableVoice(rate), n = Math.ceil((rate * seconds) / 128) * 128, out = [0, 1, 2, 3].map(() => new Float32Array(n)), part = out.map(() => new Float32Array(128));
  if (blow) v.strike(...blow);
  for (let i = 0; i < n; i += 128) { if (i % 768 === 0) v.set({ ...quiet(), ...state(i / rate) }); v.render(...part); part.forEach((x, k) => out[k].set(x, i)); }
  return out;
}
const rms = (x, a = 0, b = x.length / rate) => { let e = 0; const i = Math.floor(a * rate), j = Math.floor(b * rate); for (let k = i; k < j; k++) e += x[k] ** 2; return sqrt(e / (j - i)); };
const db = (x) => 20 * Math.log10(x + 1e-12), peak = (x) => x.reduce((a, b) => max(a, abs(b)), 0);
// The strongest note between two frequencies.
const note = (x, low, high) => { let best = [0, 0]; for (let f = low; f < high; f *= 1.01) { let re = 0, im = 0; for (let k = 0; k < rate; k++) { const w = (2 * Math.PI * f * k) / rate; re += x[k + rate / 2] * Math.cos(w); im += x[k + rate / 2] * Math.sin(w); } const a = hypot(re, im); if (a > best[0]) best = [a, f]; } return best[1]; };

await check("the voice", () => {
  const still = sound(1, () => ({}));
  still.forEach((x, k) => assert(db(rms(x)) < -70, `output ${k} hums without a rope`));
  const full = sound(1.5, () => Object.fromEntries(Object.keys(quiet()).map((k) => [k, 1])), ["crash", 1]);
  full.forEach((x, k) => assert(x.every(Number.isFinite) && peak(x) <= 1 && rms(x) < 0.7, `output ${k}`));
  // The hum has the note of the strands, and stops with the rope.
  const [hum] = sound(2, () => ({ rope: 4 })), pitch = note(hum, 70, 170);
  assert(abs(pitch - 4 / 0.036) < 6, `the rope hums at ${pitch}`);
  // A grip that slips is heard over the rope, and louder the more it slips.
  const slip = [0.1, 0.6, 3].map((s) => db(rms(sound(1, () => ({ rope: 4, speed: 4 - s, slip: s, caught: 1, bite: 0.6 }))[0], 0.3)));
  assert(slip[2] > db(rms(hum)) + 4 && slip[2] > slip[0] + 3, slip.join());
  for (const [name, state] of [["wheels", { speed: 4 }], ["iron", { speed: 2, wheel: 1 }], ["pine", { speed: 2, track: 1 }], ["curve", { speed: 4, bend: 0.1 }]]) assert(db(rms(sound(1, () => state)[1], 0.3)) > -34, name);
  assert(db(rms(sound(1, () => ({ wheel: 1, track: 1, rear: 1 }))[1])) < -70, "brakes at a stand are silent");
  const gong = sound(4, () => ({}), ["gong", 1, 0.1])[3], fall = [0.1, 1, 2, 3].map((a) => db(rms(gong, a, a + 0.5)));
  assert(peak(gong.subarray(0, 0.09 * rate)) < 1e-4 && fall[0] > -30 && fall.every((x, i) => !i || x < fall[i - 1] - 2), fall.join());
  // No event is silent that can be heard, and listening to a car gives the voice all it wants.
  for (const type of ["gong", "slot", "take", "miss", "drop", "turn", "jolt", "bump", "strand", ...Object.keys(wrecks)]) {
    const blows = wrecks[type] ? strikesFor("wreck", type) : strikesFor(type, undefined);
    assert(blows.length, type);
    for (const [name, level, wait] of blows) assert(sound(0.2, () => ({}), [name, level]).some((x) => peak(x) > 0.02) && wait >= 0, name);
  }
  const car = holding(hill(0), 400);
  run(car, 1);
  const heard = listen(car);
  assert.deepEqual(Object.keys(heard).sort(), Object.keys(quiet()).sort());
  assert(Object.values(heard).every(Number.isFinite) && heard.rope === car.speed && heard.slip === 0);
});

// ---------------------------------------------------------------- The model and the book

await check("the model", async () => {
  const pen = new Proxy({ measureText: () => ({ width: 10 }) }, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: () => true });
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) };
  const { buildCable } = await import("../src/streetcars/cableModel.js");
  for (const e of [...each, { ...each[0], spec: specOf("front", ["grip-front"], { slot_brake: true }) }]) {
    const { spec } = e, model = buildCable(spec, {}), car = make(e), list = controls(spec);
    const size = () => { let n = 0; model.group.traverseVisible((o) => { if (o.isMesh && !model.grabs.includes(o)) n += o.geometry.attributes.position.count / 3; }); return n; };
    model.group.traverse((o) => { if (o.isMesh) assert(o.geometry.attributes.position.array.every(Number.isFinite), "a point without a place"); });
    model.detail(false);
    const far = size();
    model.detail(true);
    const near = size();
    log(`${spec.name}: ${near} triangles, ${far} from afar`);
    assert(near < 22000 && far < 4500, `${spec.name}: ${near} and ${far} triangles`);
    assert.equal(model.bodies.length, spec.cars.length);
    const names = model.grabs.map((g) => g.name);
    for (const c of list) if (!c.apart) assert(names.includes(c.id), `nothing to grab for ${c.id}`);
    for (const name of names) assert(list.some((c) => c.id === name), `${name} is no control`);
    for (const key of ["headlamp", "grip", "gear", "cord", "gong", "rear"]) assert(model.places[key]?.isVector3, key);
    const { cab } = model;
    assert(cab.floor > 0.3 && cab.front > cab.eye[0] && cab.back < cab.eye[0] && cab.half > 0.3, "the place of the gripman");
    // The levers go with the hand, back for on, and stay within reach.
    const show = () => { for (let i = 0; i < 60; i++) model.show(car, i / 30, 1 / 30); };
    for (const id of ["grip", "wheel", "track"]) {
      car.ctl[id] = 0;
      show();
      const off = model.moving[id].rotation.z;
      car.ctl[id] = 1;
      show();
      assert(model.moving[id].rotation.z > off + 0.4, id + " comes back");
      const grab = model.grabs.find((g) => g.name === id), at = grab.getWorldPosition(grab.position.clone());
      assert(hypot(at.x - cab.eye[0], at.y - cab.floor - 1.45, at.z + cab.eye[1]) < 1.1, id + " is within reach");
    }
    model.dispose();
  }
});

// The hand lights up what it comes to. Each thing gets its own look back when the hand has gone.
await check("a hand comes and goes", async () => {
  const T = await import("three"), { hands } = await import("../src/machinery/hands.js"), { buildCable } = await import("../src/streetcars/cableModel.js");
  const node = () => ({ style: {}, append() {}, replaceChildren() {}, offsetWidth: 10, offsetHeight: 10 }), nodes = {}, heard = {}, before = globalThis.document;
  const canvas = { style: {}, addEventListener: (type, f) => (heard[type] = f), setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }) };
  const pen = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
  globalThis.document = { createElement: () => Object.assign(node(), { getContext: () => pen }), getElementById: (id) => (nodes[id] ??= node()) };
  Object.assign(globalThis, { innerWidth: 200, innerHeight: 200 });
  try {
    const e = each[0], model = buildCable(e.spec), list = controls(e.spec), camera = new T.PerspectiveCamera(50, 1, 0.01, 10), ctl = {};
    while (model.detail(true));
    model.show(make(e), 0, 1);
    const grips = hands({ viewer: { camera }, canvas, model: () => model, control: (id) => list.find((c) => c.id === id), work() {}, pull: ({ id }) => (ctl[id] = true), invalidate() {} });
    const event = (more) => ({ pointerId: 1, pointerType: "mouse", button: 0, buttons: 0, clientX: 100, clientY: 100, stopImmediatePropagation() {}, preventDefault() {}, ...more });
    for (const id of ["grip", "wheel", "track", "gong", "rear", "manual"]) {
      const grab = model.grabs.find((g) => g.name === id), thing = grab.parent, own = thing.material, at = grab.getWorldPosition(new T.Vector3());
      assert(thing.isMesh && own.visible, id + " is seen at first");
      const come = () => {
        // From just above, where no other thing is in the way.
        camera.position.copy(at).add(new T.Vector3(-0.05, 0.6, 0));
        camera.lookAt(at);
        camera.updateMatrixWorld(true);
        heard.pointermove(event());
        assert.equal(thing.material, model.hot, id + " lights up");
      };
      for (let i = 0; i < 2; i++) {
        come();
        heard.pointerdown(event({ buttons: 1 }));
        heard.pointermove(event({ buttons: 1, clientY: 110 }));
        heard.pointerup(event());
        heard.pointerleave();
        assert.equal(thing.material, own, id + " looks as before");
      }
      come();
      grips.let();
      assert.equal(thing.material, own, id + " looks as before when one steps down");
    }
    assert(ctl.grip && ctl.wheel && ctl.track, "the levers were pulled");
    model.dispose();
  } finally { globalThis.document = before; }
});

await check("the book", () => {
  const books = [];
  for (const e of each) {
    const { spec, route, names } = e, leaves = pages(spec, route);
    assert.equal(new Set(leaves.map((p) => p.id)).size, leaves.length);
    for (const { id, title, html } of leaves) {
      assert(id && title && html.length > 40, id);
      assert(!/undefined|NaN|Infinity|\[object|\$\{/.test(title + html), `${names}: ${id} has a hole in its text`);
      const open = [], bare = html.replace(/<(\/?)([a-z][a-z0-9-]*)((?:"[^"]*"|[^>"])*)>/gi, (_, shut, tag, rest) => {
        if (shut) assert.equal(open.pop(), tag, `${id} shuts </${tag}>`);
        else if (!/^(br|hr|img)$/.test(tag) && !rest.endsWith("/")) open.push(tag);
        return " ";
      });
      assert.deepEqual(open, [], id);
      assert(!/[<>]/.test(bare), id + " has a stray bracket");
    }
    const text = leaves.map((p) => `${p.title} ${p.html}`).join(" ").replace(/<[^>]*>/g, " ");
    for (const c of controls(spec)) {
      assert(text.includes(c.name), `leaves out ${c.name}`);
      for (const key of c.keys) assert(new RegExp(`(^|[^A-Za-z])${key}([^A-Za-z]|$)`).test(text), `${c.name} [${key}]`);
    }
    assert(text.includes(spec.name));
    assert(route.loop ? /runs round/.test(text) : turns(spec) === "table" ? /turntable/.test(text) : !/turntable/.test(text), "how she turns");
    books.push(text);
  }
  assert.equal(new Set(books).size, each.length, "each line has its own book");
});

if (loud) console.log(notes.join("\n"));
for (const [name, e] of failures) console.error(`FAILED ${name}: ${e instanceof assert.AssertionError ? e.message : e.stack}`);
console.log(`Cable cars: ${count - failures.length} of ${count} checks passed in ${((performance.now() - began) / 1000).toFixed(1)} s`);
if (failures.length) process.exitCode = 1;
