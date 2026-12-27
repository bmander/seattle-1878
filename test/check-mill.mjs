// Tests of the works of Yesler's mill: boiler, engines, saws, wood and crew. Every
// block runs, then the failures are listed together, as in check-engines.mjs.
import assert from "node:assert/strict";
import fs from "node:fs";
import miller from "../data/orders/miller.json" with { type: "json" };
import { Bill, bills, sample } from "../src/mill/bill.js";
import { billPages } from "../src/mill/billBook.js";
import { footprints, LANE, lay } from "../src/mill/lumberPile.js";
import { tallyLines } from "../src/mill/millHouse.js";
import { lengths, millControls, thicknesses, widths } from "../src/mill/millControls.js";
import { engines, psi, StationaryEngine } from "../src/mill/millEngine.js";
import { carriage as bench, edger, foot, inch, pile, plan, planer, rolls, saw, SEA, slip } from "../src/mill/millPlan.js";
import { advice, readings, refusals, wrecks } from "../src/mill/millWords.js";
import { Mill } from "../src/mill/millWorks.js";
import { area, breadth, clear, clip, DOG, KERF, NORTH, REACH, sawn, seeded, SOUTH, square, thickness, TOOTH } from "../src/mill/sawing.js";
import { check, finish, near, notes } from "./kit/check.mjs";
import { json } from "./kit/files.mjs";

const { abs, ceil, cos, floor, hypot, max, min, PI, round, sin, sqrt } = Math;
const stations = Object.keys(millControls);
const rpm = (engine) => engine.turns * 60;

// Advance by some seconds, with a hand on the controls at every frame.
function run(mill, seconds, hand = () => {}, dt = 1 / 30) {
  const seen = {};
  for (let i = 0, n = round(seconds / dt); i < n; i++) {
    if (hand(mill.ctl, i * dt, mill) === true) break;
    mill.also?.();
    mill.step(dt);
    for (const [type] of mill.take()) seen[type] = (seen[type] ?? 0) + 1;
  }
  return seen;
}
// Nobody of the crew at work but the ones that are named.
function alone(mill, ...who) {
  for (const k of stations) mill.crew[k] = who.includes(k);
  return mill;
}
// Until something is so. It fails if that takes too long.
function until(mill, what, test, most = 60, hand = () => {}) {
  const seen = run(mill, most, (c, now) => { if (test()) return true; hand(c, now); });
  assert(test(), `not in ${most} s: ${what} (carriage at ${mill.carriage.s.toFixed(1)} m, engines ${rpm(mill.main).toFixed(0)} and ${rpm(mill.small).toFixed(0)} rpm, saw ${rpm(mill.saws).toFixed(0)})`);
  return seen;
}
const press = (m, id) => assert.equal(m.act(id), true, id);

// ------------------------------------------------------------------ The wood

const disc = (r, n = 22) => Array.from({ length: n }, (_, i) => [r * cos((i / n) * 2 * PI), r * sin((i / n) * 2 * PI), 0]);
// Nothing is lost when a section is cut, and every new face is a sawn one.
await check("sections keep their area", () => {
  const random = seeded(5), size = (p) => (p.length ? area(p) : 0);
  for (let k = 0; k < 400; k++) {
    let poly = disc(0.24 + 0.22 * random()), off = 0;
    const whole = area(poly);
    for (let i = 0; i < 6; i++) {
      const a = random() * 7, c = (random() - 0.3) * 0.4, n = [cos(a), sin(a)], rest = clip(poly, ...n, c), other = clip(poly, -n[0], -n[1], -c);
      near(size(rest) + size(other), area(poly), 1e-7, "both parts together");
      if (!rest.length) break;
      off += size(other);
      for (const [x, y] of rest) assert(n[0] * x + n[1] * y <= c + 1e-9);
      if (other.length) assert(rest.some((p) => p[2] === 1), "a cut leaves a sawn face");
      poly = rest;
    }
    near(area(poly) + off, whole, 1e-6, "log");
  }
  const board = clip(clip(disc(0.3), 0, 1, 0.12), 0, -1, -0.06), [a, b, thick] = clear(board);
  near(thick, 0.06, 1e-9, "thick");
  near(b - a, 2 * sqrt(0.3 ** 2 - 0.12 ** 2), 0.02, "clean width of a board with bark on its edges");
  assert(!square(board) && square(clip(clip(board, 1, 0, b - 0.02), -1, 0, -a - 0.02)));
});

// ------------------------------------------------------------- Steam and iron

// An engine on a brake that takes the same power at any speed.
function brake(name, load, { seconds = 60, governed = true, p = 75 * psi } = {}) {
  const e = new StationaryEngine(engines[name]), dt = 1 / 240, out = { low: 99, high: 0, steam: 0, work: 0 };
  for (let t = 0; t < seconds; t += dt) {
    const used = e.admit(dt, p, 1, false, governed), push = e.torque(), broke = e.run(dt, max(0, e.omega + ((push - e.drag - load / max(1, e.omega)) / e.spec.inertia) * dt), push, false);
    if (broke) return { ...out, broke, at: t };
    if (t < seconds / 2) continue;
    out.low = min(out.low, rpm(e));
    out.high = max(out.high, rpm(e));
    out.steam += used * dt;
    out.work += load * dt;
  }
  return out;
}
await check("engines hold their speed and take a plausible amount of steam", () => {
  for (const [name, loads] of [["main", [0, 15e3, 30e3, 50e3]], ["small", [0, 3e3, 6e3, 10e3]]])
    for (const load of loads) {
      const { low, high, steam, work } = brake(name, load), what = `${name} engine at ${(load / 745.7).toFixed(0)} hp`, due = engines[name].rpm;
      assert(low > 0.87 * due && high < 1.1 * due, `${what} runs between ${low.toFixed(1)} and ${high.toFixed(1)} rpm`);
      const each = (steam * 2.2046) / (work / 2.6845e6);
      if (load > loads[1]) assert(each > 22 && each < 70, `${what} takes ${each.toFixed(0)} lb of steam for a horse power hour`);
      notes.push(`${what}: ${low.toFixed(1)} to ${high.toFixed(1)} rpm, ${load ? `${each.toFixed(0)} lb/hp h` : `${((steam / 30) * 7937).toFixed(0)} lb/h`}`);
    }
  const { broke, at } = brake("main", 3000, { governed: false });
  assert.equal(broke, "wheel", "an engine without its governor races until the wheel bursts");
  assert(at > 8 && at < 30, `it bursts after ${at} s`);
});

// The boiler gains nothing from anywhere.
await check("the boiler keeps its books", () => {
  const m = new Mill(), { boiler } = m, start = boiler.mass, t = boiler.t;
  run(m, 600);
  near(boiler.mass, start + boiler.fed - boiler.steamed, 0.01, "water");
  const made = boiler.steamed / boiler.burnt;
  assert(made > 1.6 && made < 3.2, `a pound of slabs makes ${made.toFixed(2)} of steam`);
  assert(abs(boiler.t - t) < 6, "steam stays up");
  const work = (m.main.made + m.small.made) / 1000, heat = boiler.burnt * 10500;
  assert(work / heat > 0.015 && work / heat < 0.09, `${((100 * work) / heat).toFixed(1)}% of the fire becomes work`);
  notes.push(`in ten minutes ${boiler.steamed.toFixed(0)} kg of steam from ${boiler.burnt.toFixed(0)} kg of slabs, ${(work / 600).toFixed(0)} kW at the pistons, ${((100 * work) / heat).toFixed(1)}% of the fire`);
});
await check("the safety valve, the damper and the pump", () => {
  const m = alone(new Mill());
  Object.assign(m.ctl, { throttle: 0, throttle2: 0, damper: 1 });
  m.boiler.fire.fuel = 1;
  let most = 0, popped = 0;
  run(m, 500, () => { most = max(most, m.boiler.pressure); popped += m.boiler.popped; });
  assert(popped && most > 80 * psi && most < 86 * psi, `the valve lifts, at most ${(most / psi).toFixed(1)} lb`);
  const quiet = (damper, door) => { const a = alone(new Mill()); Object.assign(a.ctl, { throttle: 0, throttle2: 0, damper, door }); a.boiler.t -= 12; run(a, 120); return a.boiler.t; };
  assert(quiet(1, 0) > quiet(1, 1) + 0.5 && quiet(1, 0) > quiet(0, 0) + 0.5, "a shut damper and an open door both cost steam");
  const p = alone(new Mill()), was = p.boiler.water;
  run(p, 60, (c) => { c.feed = 1; });
  assert(p.boiler.water > was + 0.03 && p.boiler.pumpTheta > 20 && p.boiler.feeding > 0.3);
  run(p, 1500);
  assert(p.boiler.water < 1.6, "a pump that is forgotten stops at last");
});
await check("low water melts the plug", () => {
  const m = alone(new Mill(), "engine", "finish", "saw", "logs", "edger", "trim");
  let low = 0;
  run(m, 2400, (c, now) => { m.boiler.fire.fuel = 0.8; m.boiler.fire.green = 0; if (m.boiler.water < 0.1) low ||= now; return !!m.wrecked; }, 1 / 10);
  assert.deepEqual(m.wrecked, { where: "boiler", what: "plug" });
  assert(low > 200 && m.clock - low > 60, "the glass gives warning");
  notes.push(`without the pump the glass is empty after ${(low / 60).toFixed(0)} minutes and the plug melts after ${(m.clock / 60).toFixed(0)}`);
  run(m, 150);
  assert(m.boiler.pressure < 30 * psi && m.main.turns < 0.2, "everything comes to a stand");
  m.mend();
  m.secure();
  assert(!m.wrecked && m.boiler.water > 0.3);
  run(m, 240);
  assert(m.main.ratio > 0.85 && m.small.ratio > 0.85 && m.saws.ratio > 0.8, "and the crew starts again");
});

// Let the main engine down.
function shutDown(m) {
  Object.assign(m.ctl, { throttle: 0, belt: 0, carriage: 0, haul: 0 });
  until(m, "the engine stands", () => m.main.omega === 0, 120);
}
await check("one cylinder can stop on its dead centre", () => {
  const m = alone(new Mill(), "fire");
  shutDown(m);
  m.main.theta = 6 * PI + 0.05;
  assert(m.main.onCentre);
  Object.assign(m.ctl, { cocks: 1, throttle: 1 });
  run(m, 20);
  assert(m.main.omega === 0 && m.main.onCentre, "steam does not move it");
  assert.match(advice(m, "engine"), /dead centre/);
  m.ctl.throttle = 0.3;
  until(m, "the bar brings it over", () => m.main.omega > 1, 20, (c) => { c.bar = m.main.off < 0.4 && m.main.omega < 0.5 ? 1 : 0; });
  // Barring alone turns it slowly, and never drives it.
  const n = alone(new Mill(), "fire");
  shutDown(n);
  const from = n.main.theta;
  run(n, 10, (c) => { c.bar = 1; });
  assert(n.main.theta - from > 1.5 && n.main.theta - from < 6 && n.main.ratio < 0.12, `the bar turns it by ${n.main.theta - from}`);
  // The finishing engine has the same trouble, and is pulled over by its rim.
  const o = alone(new Mill(), "fire");
  o.ctl.throttle2 = 0;
  until(o, "the small engine stands", () => o.small.omega === 0, 90);
  o.small.theta = 0.02;
  Object.assign(o.ctl, { cocks2: 1, throttle2: 0.6 });
  run(o, 5);
  assert.equal(o.small.omega, 0);
  until(o, "the hand on the rim brings it over", () => o.small.ratio > 0.5, 20, (c) => { c.bar2 = o.small.omega < 0.6 ? 1 : 0; });
});
await check("water in a cold cylinder", () => {
  for (const [name, throttle, cocks] of [["main", "throttle", "cocks"], ["small", "throttle2", "cocks2"]]) {
    const cold = (open) => {
      const m = alone(new Mill(), "fire"), e = m[name];
      e.reset(false);
      m.saws.omega = 0;
      m.ctl.belt = 0;
      const seen = run(m, 45, (c, now) => { c[throttle] = 0.6; c[cocks] = open && now < 25 ? 1 : 0; return !!m.wrecked; });
      return [m.wrecked?.what ?? null, seen.knock ?? 0, m.clock];
    };
    const [what, knocks, at] = cold(false);
    assert(what === "head" && knocks && at > 6, `${name} with the cocks shut: ${what} after ${at.toFixed(0)} s, ${knocks} knocks`);
    notes.push(`${name} engine cold with the cocks shut: the head goes after ${at.toFixed(0)} s`);
    assert.deepEqual(cold(true).slice(0, 2), [null, 0], name + " with the cocks open");
  }
});
await check("an engine without its governor", () => {
  const m = alone(new Mill(), "fire");
  Object.assign(m.ctl, { governor: 0, belt: 0, carriage: 0 });
  let warned = 0;
  run(m, 60, (c, now) => { if (/running away/.test(advice(m, "engine"))) warned ||= now; return !!m.wrecked; });
  assert.deepEqual(m.wrecked, { where: "main", what: "wheel" });
  assert(warned && m.clock - warned > 6, `there is time to shut the valve, ${m.clock - warned} s`);
  const n = alone(new Mill(), "fire");
  n.ctl.governor = 0;
  run(n, 40, (c) => { if (n.main.ratio > 1.4) c.throttle = 0; });
  assert(!n.wrecked, "whoever shuts it in time saves the wheel");
});
await check("bearings want oil", () => {
  const m = alone(new Mill(), "fire", "finish"), { main } = m;
  m.ctl.carriage = 0;
  let low = 0, hot = 0;
  run(m, 1100, (c, now) => { if (main.oil < 0.22) low ||= now; if (main.hot > 0.5) hot ||= now; }, 1 / 10);
  assert(low > 300 && low < 700 && hot > low + 40, `oil is low after ${low} s, the bearings hot after ${hot}`);
  const { drag } = main;
  press(m, "oil");
  assert.equal(m.act("oil"), "oiled");
  run(m, 240);
  assert(main.hot < 0.4 && main.drag < drag, "oil cools them");
});

// The belt goes from the loose to the fast pulley and brings up the saw, with slip.
await check("the main belt", () => {
  const m = alone(new Mill(), "fire");
  Object.assign(m.ctl, { belt: 0, carriage: 0 });
  until(m, "the saw runs down", () => m.saws.turns < 0.01, 90);
  assert(m.main.ratio > 0.9 && m.shaft.turns < 0.01);
  m.ctl.belt = 1;
  let slip = 0, dip = 9;
  const seen = until(m, "the saw comes up", () => m.saws.ratio > 0.95 && m.shaft.slip === 0, 25, () => { slip = max(slip, m.shaft.slip); dip = min(dip, m.main.ratio); });
  assert(seen.slip && seen.belt && slip > 0.6 && dip < 0.99, `slip ${slip}, engine down to ${dip}`);
  run(m, 10);
  near(m.saws.turns / m.main.turns, saw.gear, 0.01, "the gear of the belts");
  near(rpm(m.saws), 420, 30, "saw");
});

// ----------------------------------------- A player, by the visitor's own levers

const levelled = (m) => until(m, "the knees stand", () => m.carriage.knee === m.carriage.aim, 5);
function home(m) {
  const c = m.carriage;
  until(m, "the carriage comes home", () => c.home && abs(c.v) < 0.03, 30, (k) => { k.carriage = c.s > 14.5 ? -1 : -0.4; });
  m.ctl.carriage = 0;
}
// Take a log from the deck to its last piece.
function sawyer(m, { thick = 2, lever = 0.5 } = {}) {
  const c = m.carriage, { ctl, yard } = m, times = [], cuts = [], step = thick * inch + KERF;
  const one = () => {
    ctl.dogs = 1;
    run(m, 0.6);
    const next = m.offer();
    ctl.upper = next.upper ? 1 : 0;
    if (next.upper) until(m, "the upper saw turns", () => m.saws.upper.turns > 0.9 * m.saws.upper.full, 12);
    until(m, "there is room behind the saw", () => !yard.full, 120);
    until(m, "the log comes to the saw", () => c.log.split, 12, (k) => { k.carriage = 0.8; });
    const from = m.clock, { rev } = c.log;
    until(m, "the cut is through", () => c.log.rev !== rev, 90, (k) => { k.carriage = m.saws.ratio < 0.85 ? lever * 0.6 : next.wide < 0.25 ? 0.65 : lever; });
    times.push(m.clock - from);
    cuts.push(next);
    until(m, "the log is clear of the saw", () => yard.clearWest, 20, (k) => { k.carriage = -1; });
    ctl.carriage = 0;
    until(m, "the carriage stands", () => c.v === 0, 5);
  };
  const set = () => { press(m, "set"); levelled(m); one(); };
  // Bring the knees to where so much stays behind the saw, by the bar and by whole sets of the gauge.
  const goTo = (left) => {
    levelled(m);
    const knee = SOUTH - left, n = max(0, ceil((knee - c.knee) / step - 0.01)), from = knee - n * step + 0.006;
    until(m, "the knees go back", () => c.aim <= from, 10, (k) => { k.back = c.aim > from ? 1 : 0; });
    ctl.back = 0;
    for (let i = 0; i < n; i++) press(m, "set");
    levelled(m);
  };
  home(m);
  assert.equal(c.log, null);
  ctl.dogs = 0;
  until(m, "a log lies at the stop", () => yard.deck.length && yard.deck[0] !== m.slip.hooked && yard.deck[0].speed === 0, 90);
  const t = yard.deck[0];
  until(m, "the knees make room", () => c.knee < yard.room(t) - 0.02, 10, (k) => { k.back = 1; });
  ctl.back = 0;
  press(m, "load");
  until(m, "the log is on the carriage", () => c.log === t, 5);
  ctl.thick = thick;
  // First one side, then the other, down to the last plank against the knees.
  goTo(breadth(t) - 0.06);
  one();
  while (breadth(t) - step > t.r + 0.03) set();
  for (let i = 0; i < 2; i++) {
    ctl.dogs = 0;
    run(m, 0.6);
    press(m, "turn");
    run(m, 1.4);
  }
  const keep = max(2, thick) * inch, n = floor((breadth(t) - KERF - 0.04 - keep) / step);
  goTo(keep + n * step);
  one();
  for (let i = 0; i < n; i++) set();
  until(m, "the last piece is past the saw", () => yard.clearEast, 20, (k) => { k.carriage = 0.7; });
  ctl.carriage = 0;
  run(m, 0.8);
  ctl.dogs = 0;
  until(m, "the off-bearers take it", () => !c.log, 5);
  home(m);
  return { t, cuts, times };
}
const emptied = (m) => () => !m.yard.table.length && !m.yard.aside.length && !m.yard.line.length && !m.yard.loose.some((o) => o.where !== "fuel");
await check("a player saws a log from end to end", () => {
  const m = new Mill();
  until(m, "the crew's own log is done", () => !m.carriage.log && !m.carriage.coming, 300);
  m.crew.saw = false;
  run(m, 0.1);
  Object.assign(m.ctl, { carriage: 0, back: 0 });
  const { feet } = m.tally, from = m.clock, { t, cuts, times } = sawyer(m);
  assert(cuts.length >= 6, cuts.length + " cuts");
  for (const c of cuts) if (!c.bark) near(c.thick, 2 * inch, 0.0005, "every plank is as thick as the gauge says");
  const each = times.reduce((a, b) => a + b) / times.length;
  assert(each > 7 && each < 21, `a cut takes ${each.toFixed(1)} s`);
  notes.push(`a log of ${((t.r * 2) / inch).toFixed(0)} inches and ${t.feet} feet by hand: ${cuts.length} cuts of ${min(...times).toFixed(0)} to ${max(...times).toFixed(0)} s, ${(m.clock - from).toFixed(0)} s in all`);
  until(m, "the rolls are empty", emptied(m), 400);
  assert(m.tally.feet > feet + 60, `${(m.tally.feet - feet).toFixed(0)} feet`);
});
// One visitor in all seven places, from cold iron to boards on the pile.
await check("a player works the whole mill alone", () => {
  const m = alone(new Mill(11)), { ctl, boiler, main, small, yard } = m, said = [];
  // Nothing turns, the carriage is empty, and so are the rolls and the deck.
  boiler.reset(48 * psi);
  main.reset(false);
  small.reset(false);
  main.theta = 0.1;
  m.saws.omega = 0;
  for (const t of [...yard.deck, ...yard.table, m.carriage.log]) yard.drop(t);
  yard.deck.length = yard.table.length = 0;
  Object.assign(m.carriage, { log: null, s: bench.home, v: 0, dogs: 0 });
  Object.assign(ctl, { throttle: 0, throttle2: 0, belt: 0, cocks: 0, cocks2: 0, governor: 1, carriage: 0, dogs: 0, damper: 1 });
  const feet = m.tally.feet, seen = {};
  // Between the other things: slabs, water and oil.
  let wait = 0;
  m.also = () => {
    wait -= 1 / 30;
    if (wait > 0) return;
    wait = 1;
    ctl.feed = boiler.water < (ctl.feed ? 0.65 : 0.45) ? 1 : 0;
    ctl.damper = boiler.pressure < 79 * psi ? 1 : 0;
    if (ctl.door) { if (boiler.fire.fuel < 0.85) press(m, "fuel"); ctl.door = 0; }
    else if (boiler.fire.fuel < 0.75) ctl.door = 1;
    if (main.oil < 0.4) press(m, "oil");
  };
  run(m, 5);
  assert(!m.busy || boiler.pressure > 40 * psi);
  for (const [engine, throttle, cocks, bar] of [[main, "throttle", "cocks", "bar"], [small, "throttle2", "cocks2", "bar2"]]) {
    ctl[cocks] = 1;
    until(m, "off the dead centre", () => engine.off > 0.5, 20, (c) => { c[bar] = engine.off > 0.45 ? 0 : 1; });
    ctl[bar] = 0;
    until(m, "the cylinder is warm", () => engine.condensate < 0.06 && engine.cylinders > 85, 60, (c, now) => { c[throttle] = min(0.35, now * 0.1); });
    ctl[cocks] = 0;
    ctl[throttle] = 1;
    until(m, "it runs at its speed", () => engine.ratio > 0.92, 40);
  }
  ctl.belt = 1;
  until(m, "the saw runs", () => m.saws.ratio > 0.97, 30);
  said.push(`the engines and the saw after ${m.clock.toFixed(0)} s`);
  press(m, "pick");
  until(m, "the log lies at the foot", () => yard.foot.ready, 60);
  press(m, "hook");
  until(m, "it is on the deck", () => !m.slip.hooked, 60, (c) => { c.haul = 1; });
  ctl.haul = 0;
  said.push(`a log on the deck after ${m.clock.toFixed(0)} s`);
  until(m, "steam is up", () => boiler.pressure > 70 * psi, 400);
  // The planks are edged and trimmed as soon as the sawyer has a hand free, which is always here.
  const { also } = m;
  let pause = 0;
  m.also = () => {
    also();
    pause -= 1 / 30;
    if (pause > 0) return;
    pause = 0.5;
    const t = yard.table[0], o = yard.trimming;
    // Nobody has time to rip a board twice.
    if (yard.left) m.act("scrap");
    if (t?.settled && !t.plain && !yard.edgers.busy) {
      const [a, b] = clear(t.poly);
      ctl.width = widths.findLast((w) => w * inch <= b - a + 0.006) ?? 2;
      m.act("edge");
    }
    if (o?.rests && !yard.swing.t) {
      if (o.squared && o.stage === "bay") ctl.length = lengths.findLast((v) => v * foot <= o.long + 0.01);
      m.act(o.stage === "bay" ? "run" : "pull");
    }
  };
  const { t } = sawyer(m, { thick: 3 });
  said.push(`sawn after ${m.clock.toFixed(0)} s`);
  until(m, "everything is on the pile", emptied(m), 200);
  said.push(`all on the pile after ${m.clock.toFixed(0)} s`);
  assert(!m.wrecked && !seen.stall);
  assert(m.tally.feet > feet + 80 && m.tally.pieces >= 15, `${(m.tally.feet - feet).toFixed(0)} feet`);
  assert(boiler.pressure > 45 * psi && boiler.water > 0.2 && m.clock < 900);
  assert(stations.every((k) => m.crew[k] === false), "nobody took a place back");
  notes.push(`alone from cold iron, with a log of ${((t.r * 2) / inch).toFixed(0)} inches: ${said.join(", ")}, ${(m.tally.feet - feet).toFixed(0)} board feet`);
  m.also = null;
  m.secure();
  assert(stations.every((k) => m.crew[k]));
  run(m, 200);
  assert(!m.wrecked && m.carriage.log, "the crew goes on");
});
// Volume: a log is its boards, its slabs, its ends and its sawdust.
await check("a log is its boards, slabs and sawdust", () => {
  const m = new Mill(3), { yard } = m;
  until(m, "the first log is done", () => !m.carriage.log && !m.carriage.coming, 300);
  // Hold the rest back until the rolls are empty, and then count one log through.
  m.crew.saw = false;
  until(m, "the rolls are empty", emptied(m), 300);
  const was = { ...yard.wood };
  m.crew.saw = true;
  until(m, "a log comes aboard", () => m.carriage.log, 60);
  const log = m.carriage.log, volume = area(log.poly) * log.long;
  until(m, "it is sawn", () => !m.carriage.log, 500);
  m.crew.saw = false;
  until(m, "it is on the pile", emptied(m), 300);
  const [made, waste, kerf] = ["made", "waste", "kerf"].map((k) => yard.wood[k] - was[k]);
  near(made + waste + kerf, volume, 0.004 * volume, "cubic metres");
  notes.push(`of a log ${((100 * made) / volume).toFixed(0)}% lumber, ${((100 * waste) / volume).toFixed(0)}% slabs and ends, ${((100 * kerf) / volume).toFixed(0)}% sawdust`);
});

// Put a certain log on the carriage, ready for a cut.
function ready(m, { r = 0.33, slab = 0.12, feet = 16, dogs = 1 } = {}) {
  alone(m, "fire", "engine", "finish");
  const { yard } = m, c = m.carriage;
  if (c.log) yard.drop(c.log);
  const t = yard.log([0, 0, 0], feet);
  Object.assign(t, { poly: disc(r), r, on: 0.69, where: "carriage", turn: 0, yaw: 0 });
  Object.assign(c, { log: t, coming: null, s: bench.home, v: 0, turning: 0, dogs, stuck: false, balk: false, knee: SOUTH + KERF + slab - 2 * r });
  c.aim = c.knee;
  Object.assign(m.ctl, { dogs, carriage: 0, back: 0, upper: 0 });
  for (const o of yard.table) yard.drop(o);
  yard.table.length = 0;
  yard.quote = null;
  yard.place();
  run(m, 6);
  until(m, "the saw has its speed", () => m.saws.ratio > 0.97, 60);
  return t;
}
function feed(m, lever, most = 40) {
  const t = m.carriage.log;
  let bit = t.split ? m.clock : 0, least = 99, out = 0;
  const seen = run(m, most, (c) => {
    c.carriage = lever;
    if (t.split && !bit) bit = m.clock;
    least = min(least, rpm(m.main));
    if (t.rev && !out) out = m.clock;
    return !!out || m.carriage.stuck || !!m.wrecked || m.carriage.turning > 0;
  });
  return { seen, time: out - bit, least, out: !!out };
}
await check("how fast the saw can be fed", () => {
  // A thin slab takes the full lever. A deep cut does not.
  const shallow = new Mill();
  ready(shallow, { r: 0.28, slab: 0.05 });
  const a = feed(shallow, 1);
  assert(a.out && !a.seen.stall, "a shallow slab at full lever");
  const deep = new Mill();
  ready(deep, { r: 0.36, slab: 0.36 });
  assert(deep.offer().upper);
  deep.ctl.upper = 1;
  run(deep, 8);
  const b = feed(deep, 1);
  assert(b.seen.stall && deep.carriage.stuck, `a deep cut at full lever stalls the saw, ${JSON.stringify(b)}`);
  assert.match(advice(deep, "saw"), /stuck/);
  // Back out, and the saw comes up again.
  until(deep, "it comes free", () => !deep.carriage.stuck, 10, (c) => { c.carriage = -0.5; });
  deep.ctl.carriage = 0;
  until(deep, "the saw comes up again", () => deep.saws.ratio > 0.95 && deep.saws.upper.turns > 0.9 * deep.saws.upper.full, 90);
  assert(!deep.wrecked);
  const again = feed(deep, 0.36, 60);
  assert(again.out && !again.seen.stall && !again.seen.bite, "and the cut can be finished at a sensible lever");
  const normal = new Mill();
  ready(normal, { r: 0.33, slab: 0.1 });
  normal.ctl.upper = +normal.offer().upper;
  run(normal, 8);
  const c = feed(normal, 0.5);
  notes.push(`shallow slab at full lever ${a.time.toFixed(1)} s, first slab of a 26 inch log at half lever ${c.time.toFixed(1)} s with the engine over ${c.least.toFixed(1)} rpm`);
  assert(c.out && c.time > 9 && c.time < 20 && c.least > 48, `an ordinary cut takes ${c.time.toFixed(1)} s, the engine stays over ${c.least.toFixed(1)} rpm`);
  // The way home.
  until(normal, "past the saw", () => normal.yard.clearEast, 10, (k) => { k.carriage = 0.6; });
  const from = normal.clock;
  until(normal, "home", () => normal.carriage.home, 12, (k) => { k.carriage = -1; });
  notes.push(`gig back ${(normal.clock - from).toFixed(1)} s`);
  assert(normal.clock - from > 3 && normal.clock - from < 7.5, `gig back takes ${normal.clock - from} s`);
});
await check("a forced saw gets hot, and cools", () => {
  const m = new Mill();
  ready(m, { r: 0.36, slab: 0.3, feet: 24 });
  m.ctl.upper = 1;
  run(m, 8);
  feed(m, 0.55, 60);
  const { heat } = m.saws;
  assert(heat > 0.25, `heat ${heat}`);
  m.ctl.carriage = -0.3;
  run(m, 60);
  assert(m.saws.heat < heat * 0.4 && m.saws.wobble < 0.1, "it cools");
});
await check("what the sawyer must not do", () => {
  // Without dogs the log is thrown round.
  const m = new Mill(), t = ready(m, { dogs: 0 }), was = t.turn;
  assert(feed(m, 0.5).seen.loose && !t.split, "it rolls loose");
  run(m, 2);
  assert(abs(t.turn - was) > 0.3 && !m.wrecked);
  // Deeper than the lower saw reaches, and the upper saw at rest.
  const u = new Mill();
  ready(u, { r: 0.44, slab: 0.11 });
  assert(u.offer().upper);
  assert.match(advice(u, "saw"), /upper/i);
  assert(feed(u, 0.4).seen.stall && u.carriage.stuck, "it stalls without the upper saw");
  // The knees too near the saw.
  const k = new Mill(), thin = ready(k, { r: 0.24, slab: 0.1 });
  thin.poly = clip(clip(thin.poly, 1, 0, 0.06), -1, 0, 0.06);
  thin.rev = 1;
  k.carriage.knee = k.carriage.aim = 0.75;
  while (k.act("set") === true) run(k, 1);
  assert.equal(k.carriage.knee, bench.knee[1]);
  assert(k.offer().least < DOG);
  assert.match(advice(k, "saw"), /Draw them back/);
  thin.rev = 0;
  feed(k, 0.4);
  assert.deepEqual(k.wrecked, { where: "saw", what: "teeth" });
  // Neither turning nor setting beside the saw, or in a cut.
  const n = new Mill();
  run(n, 1);
  assert(n.carriage.log.split);
  assert.equal(n.act("set"), "inCut");
  assert.equal(n.act("turn"), "inCut");
  assert.equal(n.act("load"), "occupied");
});
await check("the carriage can go back in the cut", () => {
  const m = new Mill(), t = ready(m, { r: 0.28, slab: 0.05 });
  run(m, 60, (c) => { c.carriage = 0.5; return t.split?.done > 2; });
  const { done } = t.split;
  run(m, 3, (c) => { c.carriage = -0.5; });
  assert(m.saws.cutting < 0.05 && t.split.done >= done && t.split.done < done + 0.4 && !m.carriage.stuck);
  assert(feed(m, 0.5).out);
});
await check("turning a log", () => {
  const m = new Mill(), t = ready(m, { slab: 0.1 }), c = m.carriage;
  assert.equal(m.act("turn"), "dogsIn");
  m.ctl.upper = +m.offer().upper;
  run(m, 8);
  assert(feed(m, 0.5).out);
  until(m, "back", () => m.yard.clearWest, 10, (k) => { k.carriage = -1; });
  m.ctl.carriage = m.ctl.dogs = 0;
  run(m, 2);
  assert(sawn(t, 1, 0));
  const most = (x, y) => max(...t.poly.map((p) => (p[0] * cos(t.turn) - p[1] * sin(t.turn)) * x + (p[0] * sin(t.turn) + p[1] * cos(t.turn)) * y));
  for (const way of [[0, -1], [-1, 0], [0, 1], [1, 0]]) {
    press(m, "turn");
    assert.equal(m.act("turn"), "turning");
    run(m, 1.5, () => {
      near(t.at[1] - most(-1, 0), c.knee, 1e-9, "it lies against the knees");
      near(t.at[2] - most(0, -1), bench.bed, 1e-9, "and on the head blocks");
    });
    assert(sawn(t, ...way), `the sawn face looks along ${way}`);
  }
});

// ---------------------------------------------------- Edger, swing saw, planer

await check("boards are edged, trimmed and dressed to size", () => {
  const m = alone(new Mill(), "fire", "engine", "finish", "logs", "saw"), { yard, ctl } = m;
  for (const [w, L, dress] of [[10, 16, 0], [6, 10, 1], [8, 8, 0]]) {
    until(m, "a board waits", () => yard.table[0]?.settled && !yard.edgers.busy && !yard.table[0].plain, 120);
    until(m, "nothing is left over", () => !yard.aside.length, 20, () => { m.act("scrap"); });
    const t = yard.table[0], [a, b] = clear(t.poly), width = (v) => { ctl.width = v; until(m, "the saw moves", () => abs(yard.edgers.width - v * inch) < 0.002, 5); };
    width(24);
    assert.match(advice(m, "edger"), /without bark/);
    until(m, "the rolls are clear", () => yard.gap(t), 60);
    assert.equal(m.act("edge"), "narrow");
    assert(b - a > w * inch, "the board is wide enough for the test");
    width(w);
    const whole = area(t.poly);
    press(m, "edge");
    near(t.split.polys.reduce((s, p) => s + area(p), 0) + 2 * 0.006 * t.deep, whole, 0.0005, "board, edgings and sawdust");
    until(m, "it is through", () => t.stage === "bay" && t.rests, 60);
    near(breadth(t), w * inch, 1e-6, "width");
    Object.assign(ctl, { length: L, dress });
    press(m, "run");
    assert.equal(m.act("run"), "coming");
    until(m, "it is under the saw", () => t.rests, 10);
    assert.equal(m.act("run"), "underSaw");
    press(m, "pull");
    until(m, "the end is square", () => t.squared && !yard.swing.t, 10);
    if (t.long < 24 * foot) { ctl.length = 24; assert.equal(m.act("run"), "short"); ctl.length = L; }
    press(m, "run");
    until(m, "it is at the stop", () => t.rests, 20);
    if (t.stage === "length") press(m, "pull");
    until(m, "it is cut", () => t.size, 10);
    near(t.long, L * foot, 0.006, "length");
    assert.deepEqual([t.size.wide, t.size.long], [w, L]);
    near(t.size.feet, (t.size.thick * w * L) / 12, 1e-9, "board feet");
    const deep = thickness(t), key = `${t.size.thick}x${w}x${L}`, had = m.tally.sizes[key] ?? 0;
    // The rest of a long board is dealt with as it comes.
    until(m, "it is on the pile", () => t.stage === "piled", 90, () => {
      const o = yard.trimming;
      if (!o || o === t || !o.rests || yard.swing.t) return;
      if (o.squared && o.stage === "bay") ctl.length = lengths.findLast((v) => v * foot <= o.long + 0.01);
      m.act(o.stage === "bay" ? "run" : "pull");
    });
    assert.equal(t.size.dressed, !!dress);
    if (dress) assert(thickness(t) < deep - 0.004 && t.poly.some((p) => p[2] === 2), "the planer takes a little off");
    assert(m.tally.sizes[key] > had, key);
  }
});
// What the edger leaves of a wide board waits until somebody says what becomes of it.
await check("what is left over is ripped again or scrapped", () => {
  const m = alone(new Mill(), "fire", "engine", "finish", "logs", "trim"), { yard, ctl } = m;
  // One plank as wide as the rolls take it, square, and nothing else.
  for (const o of [...yard.table, m.carriage.log]) yard.drop(o);
  yard.table.length = 0;
  Object.assign(m.carriage, { log: null, s: bench.home, v: 0 });
  Object.assign(ctl, { carriage: 0, dogs: 0 });
  until(m, "the rolls are empty", emptied(m), 200);
  assert.equal(m.act("again"), "nothingLeft");
  assert.equal(m.act("scrap"), "nothingLeft");
  m.wanted.splice(0, 4, { text: "Studs", thick: 2, wide: 4, long: 16, want: 9, have: 0, dressed: false, vessel: null });
  const plank = (wide) => {
    const a = (wide * inch) / 2, t = yard.add("board", "rolls", [[-a, -inch, 1], [a, -inch, 1], [a, inch, 1], [-a, inch, 1]], 16.6 * foot, [26, 1.5, rolls.z + inch], { deep: 2 * inch, feet: 16, stage: "table" });
    yard.table.push(t);
    return t;
  };
  const rip = (w) => {
    ctl.width = w;
    until(m, "the board waits", () => yard.table[0]?.settled && !yard.edgers.busy && yard.gap(yard.table[0]) && abs(yard.edgers.width - w * inch) < 0.002, 60);
    press(m, "edge");
    until(m, "it is through", () => !yard.edgers.busy, 40);
  };
  const { made, waste, kerf } = yard.wood, t = plank(20), volume = area(t.poly) * t.long;
  // Four studs out of twenty inches, and each time the rest goes round again.
  for (let left = 3; left > 0; left--) {
    rip(4);
    until(m, "the rest lies behind the edger", () => yard.left, 20);
    const o = yard.left;
    assert.equal(o.where, "aside");
    near(breadth(o), (4 * left + 4) * inch - (4 - left) * 0.006, 0.002, "all but one stud is left in one piece");
    assert.match(advice(m, "edger"), /left over, enough for 2 by 4/);
    press(m, "again");
    assert.equal(m.act("again"), "nothingLeft");
    until(m, "it lies before the edger", () => yard.table[0] === o && o.settled, 30);
  }
  rip(4);
  until(m, "a strip is left", () => yard.left, 20);
  press(m, "scrap");
  until(m, "all is on the pile", emptied(m), 200);
  assert.equal(m.wanted.find((q) => q.text === "Studs").have, 4, "four studs are counted");
  near(yard.wood.made + yard.wood.waste + yard.wood.kerf - made - waste - kerf, volume, 0.004 * volume, "nothing is lost on the way round");
  // Four pieces are all that finds room there. Nothing goes to the slabs unasked.
  for (let i = 0; i < 4; i++) { plank(12); rip(4); until(m, "it lies there", () => yard.left && yard.aside.length === i + 1, 20); }
  plank(12);
  until(m, "the next board waits", () => yard.table[0]?.settled && !yard.edgers.busy && yard.gap(yard.table[0]), 60);
  assert.equal(m.act("edge"), "leftovers");
  run(m, 20);
  assert.equal(yard.aside.length, 4);
  // The crew comes back and sorts it out.
  m.crew.edger = true;
  until(m, "all of it is used", emptied(m), 400);
  assert(m.wanted.every((q) => q.text !== "Studs"), "the order is filled out of what was left over");
});
await check("the finishing engine turns everything behind the saw", () => {
  const m = alone(new Mill(), "fire", "engine");
  m.ctl.throttle2 = 0;
  until(m, "it stands", () => m.small.omega === 0, 120);
  assert.equal(m.act("edge"), "still");
  assert.equal(m.act("pull"), "still");
  assert(["still", "noBoard"].includes(m.act("run")));
  run(m, 0.1);
  assert(m.line.turns === 0 && m.edgers.turns === 0);
});

// ------------------------------------------------------------ Logs from the bay

await check("a player brings up a log", () => {
  const m = new Mill(), { yard, ctl } = m;
  m.crew.logs = false;
  run(m, 0.1);
  until(m, "there is room on the deck", () => yard.deck.length < 3 && !m.slip.hooked, 400);
  ctl.haul = 0;
  if (!yard.foot) press(m, "pick");
  const t = yard.foot, from = m.clock;
  assert(t.ready || m.act("hook") === "coming");
  assert.equal(m.act("pick"), "atFoot");
  let swing = 0, yaw = t.yaw;
  until(m, "it lies at the foot", () => t.ready, 60, () => { swing = max(swing, abs(t.yaw - yaw)); yaw = t.yaw; });
  near(t.at[2], SEA, 0.1, "it floats");
  assert(t.yaw === 0 && swing < 0.004, "it is turned square to the skids, without a jerk");
  press(m, "hook");
  assert.equal(m.act("hook"), "hooked");
  const { turn } = t;
  let [, last, z] = t.at;
  const seen = until(m, "it arrives", () => t.where === "deck", 60, (c) => {
    c.haul = 1;
    assert(t.at[1] <= last + 0.006 && t.at[2] > z - 0.02, "it only goes up");
    [, last, z] = t.at;
  });
  ctl.haul = 0;
  assert(seen.arrive === 1 && t.turn - turn > 10, "it rolls as it goes");
  notes.push(`a log from the boom to the deck in ${(m.clock - from).toFixed(0)} s`);
  run(m, 15);
  assert(t.at[1] < 6.5 && t.at[2] > slip.path[3][1] + t.r * 0.9);
  // The chains hang on the main belt.
  const n = alone(new Mill(), "fire");
  Object.assign(n.ctl, { belt: 0, carriage: 0 });
  run(n, 60);
  n.ctl.haul = 1;
  run(n, 2);
  assert(n.slip.v < 0.02);
});

// ------------------------------------------------------------------- The crew

const board = ({ thick, wide, long, dressed = false }, more = {}) => ({ size: { thick, wide, long, dressed, wany: false, ...more } });

// How much of the smaller section two timbers share, where they lie side by side.
function shared(a, b) {
  const long = min(a.at[0] + a.long / 2, b.at[0] + b.long / 2) - max(a.at[0] - a.long / 2, b.at[0] - b.long / 2);
  if (long < 0.25) return 0;
  const world = (t) => t.poly.map(([x, y]) => [t.at[1] + x * cos(t.turn) - y * sin(t.turn), t.at[2] + x * sin(t.turn) + y * cos(t.turn), 0]);
  const q = world(b);
  let p = world(a);
  for (let i = 0; i < q.length && p.length; i++) {
    const [x, y] = q[i], [u, v] = q[(i + 1) % q.length];
    p = clip(p, v - y, x - u, (v - y) * x + (x - u) * y);
  }
  return p.length ? area(p) / min(area(a.poly), area(b.poly)) : 0;
}
const belt = plan.solids.find((s) => s.name === "main belt").box;
// Everything lies where wood can lie.
function sound(m, wrong) {
  const at = m.clock.toFixed(0) + " s: ";
  for (const t of m.timbers) {
    const what = `${at}${t.kind} ${t.where} ${t.stage ?? ""}`;
    if (![...t.at, t.turn, t.long, t.yaw].every(Number.isFinite) || t.poly.flat().some((v) => !Number.isFinite(v))) wrong.push(what + " is not a number");
    const [s, l, z] = t.at, bottom = min(...t.poly.map((p) => p[0] * sin(t.turn) + p[1] * cos(t.turn))) + z, half = t.long / 2;
    const free = t.way || ["leave", "fall"].includes(t.stage);
    if (["rolls", "edger", "trim", "planer", "pile", "slabs", "carriage"].includes(t.where) && bottom < -0.002) wrong.push(`${what} is ${bottom.toFixed(2)} below the floor`);
    if (["rolls", "edger", "planer"].includes(t.where) && bottom < rolls.z - 0.012 && !free) wrong.push(`${what} lies in the rolls at ${bottom.toFixed(3)}`);
    if (t.where !== "pond" && t.where !== "fuel" && !t.way && (s - half < 6 || s + half > 61.9 || l < -2 || (l > 7 && t.where !== "slip"))) wrong.push(`${what} is outside at ${s.toFixed(1)}, ${l.toFixed(1)}`);
    if (t.where === "rolls" && !t.way && s + half > plan.bridge.s[0] && s - half < plan.bridge.s[1] && bottom + thickness(t) > plan.bridge.top - 0.05) wrong.push(what + " strikes the foot bridge");
    if (l - breadth(t) / 2 < belt[3] && s + half > belt[0]) wrong.push(what + " is in the main belt");
    if (t.stage === "piled" && !t.way && (l < pile.l[0] - 0.02 || l > pile.l[1] + 0.02)) wrong.push(what + " lies beside the pile");
    if (!["pond", "pile", "slabs", "fuel"].includes(t.where) && t.yaw) wrong.push(what + " lies askew");
  }
  const lying = m.timbers.filter((t) => !t.way && !t.stick && t.where !== "pond" && !["leave", "fall", "lie"].includes(t.stage));
  for (let i = 0; i < lying.length; i++)
    for (let j = 0; j < i; j++) {
      const a = lying[i], b = lying[j];
      if (hypot(a.at[1] - b.at[1], a.at[2] - b.at[2]) > 1.2) continue;
      const k = shared(a, b);
      if (k > 0.12) wrong.push(`${at}${a.kind} ${a.where} ${a.stage ?? ""} and ${b.kind} ${b.where} ${b.stage ?? ""} share ${(k * 100).toFixed(0)}%`);
    }
  const pond = m.timbers.filter((t) => t.where === "pond");
  if (pond.length < 5 || pond.length > 7) wrong.push(`${at}${pond.length} logs in the pond`);
  for (const t of pond) if (abs(t.at[2] - SEA) > 0.12 || t.at[1] < 17 || t.at[1] > 41) wrong.push(`${at}a log floats at ${t.at.map((v) => v.toFixed(1))}`);
}
await check("the crew works for an hour", () => {
  const m = new Mill(), seen = {}, wrong = [], range = {};
  const put = (k, v) => { const r = range[k] ??= [v, v]; r[0] = min(r[0], v); r[1] = max(r[1], v); };
  let last = 0, gap = 0;
  sound(m, wrong);
  for (let i = 0; i < 3600 * 20; i++) {
    m.step(1 / 20);
    for (const [type] of m.take()) {
      seen[type] = (seen[type] ?? 0) + 1;
      if (type === "piled") { gap = max(gap, m.clock - last); last = m.clock; }
    }
    if (i % 20) continue;
    put("lb", m.boiler.pressure / psi);
    put("water", m.boiler.water);
    put("slabs", m.boiler.pile);
    put("main", rpm(m.main));
    put("small", rpm(m.small));
    put("saw", rpm(m.saws));
    put("timbers", m.timbers.length);
    if (i % 140 === 0) sound(m, wrong);
  }
  assert(!wrong.length, `${wrong.length} faults: ${wrong.slice(0, 6).join("; ")}`);
  assert.equal(m.wrecked, null);
  for (const bad of ["stall", "loose", "knock", "wreck", "shut", "noFuel"]) assert(!seen[bad], bad);
  const { lb, water, slabs, main, small, saw: disc, timbers } = range, { logs, pieces, sizes, feet } = m.tally, kinds = Object.keys(sizes).length;
  const said = `an hour of the crew: ${seen.order} orders, ${logs} logs, ${pieces} pieces of ${kinds} sizes, ${feet.toFixed(0)} feet, yield ${m.tally.yield.toFixed(2)}, longest wait ${gap.toFixed(0)} s; ${Object.entries(range).map(([k, r]) => `${k} ${r.map((v) => +v.toFixed(k === "water" ? 2 : 0)).join(" to ")}`).join(", ")}`;
  notes.push(said);
  assert(seen.order >= 3 && kinds > 8 && feet > 3000 && feet < 12000 && gap < 240, said);
  assert(lb[0] > 62 && lb[1] < 83 && water[0] > 0.25 && water[1] < 0.85 && slabs[0] > 60 && slabs[1] < 2000, said);
  assert(main[0] > 47 && main[1] < 60 && small[0] > 65 && small[1] < 103 && disc[0] > 340 && timbers[1] < 200, said);
  assert(m.tally.yield > 0.35 && m.tally.yield < 0.7, said);
});
// Many sizes are open at once. What comes off a log goes to whoever wants it.
await check("a log is cut for all that is wanted", () => {
  const m = new Mill(5), first = [...m.wanted];
  assert(first.length === 4 && m.order === first[0] && new Set(first.map((q) => q.text)).size === 4);
  assert(first.every((q) => tallyLines(m).includes(`${q.thick} × ${q.wide} in, ${q.long} ft: ${q.have} of ${q.want}`)), "all of them stand on the board");
  // A board counts for its own order, wherever that stands on the list, and a filled one makes room.
  const last = first[3];
  last.have = last.want - 1;
  m.piled(board(last));
  assert(!m.wanted.includes(last) && m.wanted.length === 4 && m.take().some(([type, q]) => type === "order" && q === last));
  // One log yields more than one thickness, and more than one order gets something from it.
  let log = null, thick = new Set(), most = 0, served = new Set();
  for (let i = 0; i < 1500 * 20; i++) {
    m.step(1 / 20);
    if (m.carriage.log !== log) { log = m.carriage.log; most = max(most, thick.size); thick = new Set(); }
    for (const [type, detail] of m.take()) {
      if (type === "through" && detail.kind !== "slab") thick.add(round(detail.thick / inch * 2) / 2);
      if (type === "order") served.add(detail.text);
    }
    assert(m.wanted.length === 4 && new Set(m.wanted.map((q) => q.text)).size === 4);
  }
  assert(most >= 3, `${most} thicknesses from one log`);
  assert(served.size >= 5, [...served].join(", "));
  // Whatever is wanted is thought of, and what is under way is not sawn twice.
  const needs = m.needs();
  assert([...needs].every(([q, n]) => n >= 0 && n <= q.want - q.have));
  // What a truck takes from the pile was counted long ago.
  m.yard.stack.carting = true;
  run(m, 2.5);
  const carted = m.timbers.find((t) => t.size && t.way?.then === "gone"), q = m.wanted[0];
  assert(carted, "a truck is loaded");
  const before = m.needs(0).get(q);
  Object.assign(carted.size, { thick: q.thick, wide: q.wide, long: q.long, wany: false, dressed: q.dressed });
  assert.equal(m.needs(0).get(q), before);
});
await check("every place can be taken and given back", () => {
  for (const place of stations) {
    const m = new Mill(), { ctl } = m;
    run(m, 5);
    m.crew[place] = false;
    // The visitor stops whatever can be stopped here, and stands about.
    if (place === "engine") Object.assign(ctl, { throttle: 0, belt: 0 });
    if (place === "finish") ctl.throttle2 = 0;
    if (place === "saw") ctl.carriage = 0;
    if (place === "fire") Object.assign(ctl, { door: 1, damper: 0, feed: 0 });
    run(m, 150);
    assert(!m.wrecked, place);
    assert.equal(m.crewNote(place), "");
    m.secure();
    const { pieces } = m.tally, seen = run(m, 400);
    assert(!m.wrecked && seen.crewStart === 1 && !seen.knock, place + " is given back");
    assert(m.main.ratio > 0.85 && m.small.ratio > 0.8 && m.saws.ratio > 0.7 && ctl.governor && ctl.belt && !ctl.cocks && !ctl.cocks2, `${place}: the engines run again`);
    assert(m.tally.pieces >= pieces + 5, `${place}: ${m.tally.pieces - pieces} pieces afterwards`);
    assert(m.boiler.pressure > 60 * psi && m.boiler.water > 0.2, place);
  }
});
await check("the crew clears up what a visitor leaves", () => {
  // Stuck in a cut with the belt burning.
  const m = new Mill();
  ready(m, { r: 0.36, slab: 0.36 });
  m.ctl.upper = 1;
  run(m, 8);
  feed(m, 1);
  assert(m.carriage.stuck);
  m.secure();
  run(m, 300);
  assert(!m.carriage.stuck && m.saws.ratio > 0.7 && !m.wrecked, "backed out");
  // An engine that is left racing.
  const n = new Mill();
  n.crew.engine = false;
  run(n, 0.1);
  Object.assign(n.ctl, { governor: 0, belt: 0 });
  run(n, 9);
  n.secure();
  run(n, 120);
  assert(!n.wrecked && n.main.ratio < 1.1 && n.main.ratio > 0.8, `governed again, at ${rpm(n.main)}, ${JSON.stringify(n.wrecked)}`);
  // A log at an odd angle, let go without its dogs.
  const o = new Mill();
  ready(o, { dogs: 0 });
  feed(o, 0.5);
  o.secure();
  const { logs } = o.tally;
  run(o, 700);
  assert(o.tally.logs > logs && !o.wrecked, "an odd log");
  // And every wreck.
  for (const [where, what] of [["boiler", "plug"], ["main", "head"], ["main", "wheel"], ["small", "head"], ["saw", "teeth"]]) {
    const w = new Mill();
    run(w, 3);
    if (where === "boiler") w.boiler.failed = what;
    else w.fail(where, what);
    run(w, 20);
    assert.deepEqual(w.wrecked, { where, what });
    assert.equal(w.act("set"), "wrecked");
    assert(wrecks[what].every((s) => s.length > 10));
    w.secure();
    w.mend();
    run(w, 420);
    assert(!w.wrecked && w.main.ratio > 0.8 && w.small.ratio > 0.8 && w.saws.ratio > 0.7 && w.carriage.log, `after ${what} of ${where}`);
  }
});

// Hands that know nothing pull at everything for two minutes. Then the crew comes back.
await check("nothing that a visitor does ends the work", () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const m = new Mill(seed), random = seeded(seed * 77), any = (list) => list[floor(random() * list.length)];
    const taken = stations.filter(() => random() < 0.6), things = taken.flatMap((k) => millControls[k]).filter((c) => c.kind !== "read");
    for (const k of taken) m.crew[k] = false;
    for (let i = 0; i < 480 && things.length; i++) {
      const c = any(things);
      if (c.kind === "press") m.act(c.id);
      else m.ctl[c.id] = c.kind === "slide" ? c.range[0] + random() * (c.range[1] - c.range[0]) : c.kind === "dial" ? any(c.steps) : +(random() < 0.5);
      m.step(0.25);
    }
    m.mend();
    m.secure();
    const { pieces } = m.tally, what = `seed ${seed} with ${taken}`, wrong = [];
    run(m, 500, undefined, 1 / 10);
    sound(m, wrong);
    assert(!m.wrecked && m.tally.pieces >= pieces + 6 && m.main.ratio > 0.8 && m.small.ratio > 0.75, `${what}: ${m.tally.pieces - pieces} pieces, ${rpm(m.main).toFixed(0)} and ${rpm(m.small).toFixed(0)} rpm, the sawyer is ${m.crewNote("saw")}`);
    assert(!wrong.length, what + ": " + wrong.join("; "));
  }
});
// Wood moves. It does not jump, and it does not vanish before one's eyes.
await check("nothing jumps", () => {
  const m = new Mill(), wrong = [];
  const place = (t) => {
    const x = t.poly.map((p) => p[0] * cos(t.turn) - p[1] * sin(t.turn)), y = t.poly.map((p) => p[0] * sin(t.turn) + p[1] * cos(t.turn));
    return [t.at[0], t.at[1] + (min(...x) + max(...x)) / 2, t.at[2] + (min(...y) + max(...y)) / 2, t.long, area(t.poly)];
  };
  let last = new Map();
  for (let i = 0; i < 400 * 60; i++) {
    m.step(1 / 60);
    const now = new Map(m.timbers.map((t) => [t.id, t]));
    for (const t of m.timbers) {
      if (t.stage === "piled" || t.stage === "slabs" || t.stick) continue;
      const p = t.seen = place(t), q = last.get(t.id);
      // Where something was sawn off, the middle is another.
      if (q && q[3] === p[3] && abs(q[4] - p[4]) < 1e-9 && hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.07) wrong.push(`${m.clock.toFixed(1)} s: ${t.kind} ${t.where} ${t.stage ?? ""}`);
    }
    for (const [id, p] of last) if (!now.has(id) && p[2] > -0.5) wrong.push(`${m.clock.toFixed(1)} s: a timber vanishes at ${p.map((v) => v.toFixed(1))}`);
    last = new Map(m.timbers.map((t) => [t.id, t.seen ?? place(t)]));
  }
  assert(!wrong.length, wrong.slice(0, 5).join("; "));
});

// --------------------------------------------------------- Controls and words

await check("every control does something", () => {
  const plain = new Mill(), all = Object.values(millControls).flat();
  for (const c of all) {
    if (c.kind === "press") {
      const answer = new Mill().act(c.id);
      assert(answer === true || (refusals[answer] && answer !== "unknown"), `${c.id} answers ${answer}`);
    } else if (c.kind !== "read") assert(c.id in plain.ctl, c.id + " has no value");
    if (c.kind === "dial") assert(c.steps.includes(plain.ctl[c.id]), c.id);
  }
  // Two mills, one of which has the control moved.
  const look = (a) => [a.boiler.t, a.boiler.whistle, a.boiler.feeding, a.main.theta, a.main.condensate, a.main.chest, a.small.theta, a.small.condensate, a.saws.theta, a.carriage.s, a.carriage.knee, a.carriage.dogs, a.saws.upper.theta, a.slip.chain];
  for (const c of all) {
    if (!["switch", "slide", "hold"].includes(c.kind) || c.id === "dress") continue;
    const [still, moved] = [0, 1].map((k) => {
      const a = alone(new Mill());
      if (/^(bar|throttle)/.test(c.id)) { a.main.omega = a.small.omega = 0; Object.assign(a.ctl, { throttle: 0, throttle2: 0, belt: 0 }); }
      if (["back", "dogs"].includes(c.id)) { a.yard.drop(a.carriage.log); a.carriage.log = null; }
      if (k) a.ctl[c.id] = c.kind === "slide" ? 0.7 : 1 - +!!a.ctl[c.id];
      run(a, 3);
      return look(a);
    });
    assert(still.some((v, i) => abs(v - moved[i]) > 1e-6), c.id + " changes nothing");
  }
});
await check("words for everything", () => {
  const source = ["sawing", "millWorks", "millEngine"].map((f) => fs.readFileSync(`src/mill/${f}.js`, "utf8")).join("\n");
  const codes = new Set([...source.matchAll(/return (?:[^;"]*\? )?"([a-zA-Z]+)"(?: : "([a-zA-Z]+)")?;/g)].flatMap((x) => [x[1], x[2]]).filter(Boolean));
  for (const no of ["turn", "done", "plug", "head", "wheel"]) codes.delete(no);
  assert(codes.size > 25, codes.size + " codes");
  for (const c of codes) assert(refusals[c], "no words for " + c);
  // Advice and gauges at every place, at work and through a cold start.
  const m = new Mill(), heard = new Set();
  const listen = () => {
    for (const s of stations) {
      const text = advice(m, s), gauges = readings(m, s);
      assert.equal(typeof text, "string");
      assert(!/undefined|NaN|null/.test(text) && text.length < 130, text);
      assert(gauges.length >= 3 && gauges.length <= 4);
      for (const [a, b] of gauges) assert(a && typeof b === "string" && !/undefined|NaN|Infinity/.test(b), `${s}: ${a} ${b}`);
      heard.add(text);
    }
  };
  for (let i = 0; i < 1600; i++) { m.step(0.25); listen(); }
  // Follow nothing but the advice from a cold engine to a running saw.
  alone(m, "fire");
  shutDown(m);
  m.main.reset(false);
  m.main.theta = 0.05;
  const asked = [];
  for (let i = 0; i < 1500 && !(m.saws.ratio > 0.95 && !advice(m, "engine")); i++) {
    const text = advice(m, "engine"), key = text.match(/\((?:hold )?(.)\)/)?.[1], c = millControls.engine.find((q) => q.keys.includes(key));
    if (text && asked.at(-1) !== text) asked.push(text);
    m.ctl.bar = c?.id === "bar" ? 1 : 0;
    if (c?.id === "throttle") m.ctl.throttle = min(1, max(0, m.ctl.throttle + (key === "↑" ? 0.02 : -0.02)));
    else if (c?.kind === "switch") m.ctl[c.id] = +!m.ctl[c.id];
    else if (c?.kind === "press") m.act(c.id);
    for (let k = 0; k < 4; k++) m.step(0.05);
    listen();
  }
  assert(m.saws.ratio > 0.95 && !m.wrecked, "the advice starts the engine: " + asked.join(" | "));
  assert(asked.length >= 5, asked.join(" | "));
  assert(heard.size > 25, heard.size + " different sentences");
});

// ------------------------------------------------------- The bill for a house

await check("every piece on the bill has its place in the house", () => {
  const { lines, pieces, sticks, parts, house } = miller, cut = new Set(), stock = lines.map(() => 0);
  const long = ([, ...p]) => hypot(p[3] - p[0], p[4] - p[1], p[5] - p[2]);
  for (const [n, ...ids] of pieces) {
    const line = lines[n], room = line.long - ids.reduce((sum, i) => sum + long(sticks[i]), 0);
    stock[n]++;
    assert(ids.length && room > -0.01, `a piece of line ${n} is ${room.toFixed(2)} ft too short`);
    for (const i of ids) {
      const part = parts[sticks[i][0]];
      assert(!cut.has(i), `stick ${i} is cut twice`);
      cut.add(i);
      assert(part.thick === line.thick && part.wide === line.wide && part.dressed === line.dressed && line.for.includes(part.name), `${part.name} from line ${n}`);
    }
  }
  assert.equal(cut.size, sticks.length, "every stick is cut from something");
  lines.forEach((q, n) => assert(q.want === stock[n] + q.spare && q.spare <= ceil(stock[n] * 0.05), `line ${n}`));
  // What the paper of 1878 says, and nothing beyond the eaves.
  assert.deepEqual(house, { long: 30, wide: 24, ell: 13 });
  const sills = sticks.filter((q) => parts[q[0]].name === "sill"), reach = (k) => [min(...sills.map((q) => min(q[k], q[k + 3]))), max(...sills.map((q) => max(q[k], q[k + 3])))];
  assert.deepEqual([reach(1), reach(2)], [[0, 43], [0, 24]]);
  for (const [, u, v, z, x, y, w] of sticks) for (const [a, b, c] of [[u, v, z], [x, y, w]]) assert(a >= -1.01 && a <= 44.01 && b >= -1.1 && b <= 25.1 && c >= 0 && c < 28, `a stick at ${a}, ${b}, ${c}`);
  const feet = lines.reduce((n, q) => n + (q.want * q.thick * q.wide * q.long) / 12, 0);
  assert(feet > 12000 && feet < 20000, feet + " feet");
});
await check("the mill can saw every size on the bill", () => {
  for (const data of Object.values(bills)) {
    for (const q of data.lines) assert(thicknesses.includes(q.thick) && widths.includes(q.wide) && lengths.includes(q.long) && sample(q.want) <= q.want, JSON.stringify(q));
    assert.equal(new Set(data.lines.map((q) => [q.thick, q.wide, q.long, q.dressed].join())).size, data.lines.length);
  }
});
await check("a bill is taken, laid aside and filled", () => {
  const m = new Mill(), bill = new Bill(miller), yard = m.order;
  yard.have = 3;
  assert(m.accept(bill) && !m.accept(bill) && m.order === bill.lines[0] && m.take().length === 0);
  // Another size of the bill counts as well, a wrong one does not.
  const [first, second] = bill.lines, last = bill.lines.at(-1), planed = bill.lines.find((q) => q.thick === 1 && q.wide === 6 && q.dressed), rough = bill.lines.find((q) => q.thick === 1 && q.wide === 6 && !q.dressed);
  for (let i = 0; i < second.want; i++) m.piled(board(second));
  assert(m.order === first && bill.done === 1 && m.take().filter(([t]) => t === "lot").length === 1);
  for (const bad of [board(first, { wany: true }), board(first, { long: 8 }), board(second)]) m.piled(bad);
  assert(first.have === 0 && second.have === second.want);
  m.piled(board(planed));
  m.piled(board(rough));
  assert(planed.have === 1 && rough.have === 1, "rough and planed boards are kept apart");
  assert(tallyLines(m).includes(`Sizes done: ${bill.done} of ${bill.lines.length}`));
  // The yard gets back what it had, and so does the bill.
  assert(m.layAside() === bill && m.order === yard && yard.have === 3 && !m.bill && !m.layAside());
  assert(m.accept(bill) && m.order === bill.next && bill.done >= 1);
  while (m.bill) m.piled(board(m.order));
  const said = m.take();
  assert(said.at(-1)[0] === "bill" && said.at(-1)[1] === bill && m.order === yard && last.have === last.want && !bill.next && !m.accept(bill));
  const other = new Bill(miller);
  m.accept(other);
  assert(m.leaveRest() && !m.leaveRest() && !other.next && other.tallied === other.pieces && m.order === yard && m.take().at(-1)[0] === "bill");
  m.accept(new Bill(miller));
  m.reset();
  assert(!m.bill && m.order.have === 4);
});
await check("the paper offers what can be done", () => {
  const bill = new Bill(miller), acts = (taken, page = 0) => [...billPages(bill, taken)[page].html.matchAll(/data-act="(\w+)"/g)].map((q) => q[1]);
  const sound = () => assert([1878, 1879].every((year) => billPages(bill, false, year).every(({ html }) => !/undefined|NaN/.test(html))));
  assert.deepEqual([acts(false), acts(true), acts(false, 1)], [["take"], ["rest", "aside"], ["works"]]);
  sound();
  bill.stack(bill.lines[3]);
  assert.deepEqual([acts(false), acts(true)], [["take", "pile", "anew"], ["rest", "aside", "pile", "anew"]]);
  for (const q of bill.lines) bill.stack(q);
  bill.asked = true;
  assert.deepEqual([acts(false), acts(false, 1)], [["pile", "anew"], []]);
  sound();
  assert(/Sent/.test(billPages(bill, false, 1878.41)[1].html) && /Ready/.test(billPages(bill, false, 1878.5)[1].html));
});
await check("the lumber of a bill is stacked on the wharf", () => {
  const { lines, pieces } = new Bill(miller), all = lines.map((q) => q.at), backward = [...all].reverse();
  for (const order of [all, backward, [...all.filter((i) => i % 2), ...all.filter((i) => i % 2 === 0)]]) {
    const laid = lay(lines, order), items = laid.flatMap((q) => q.items), wood = items.filter((q) => !q.stick), boxes = footprints(laid);
    assert.deepEqual([wood.length, laid.map((q) => q.line)], [pieces, order]);
    laid.forEach(({ line, items: own }) => assert(own.filter((q) => !q.stick).every(({ box: [s0, s1] }) => abs(s1 - s0 - lines[line].long * foot) < 1e-9), "every piece has its length"));
    // Nothing goes through anything else, and everything lies on something.
    for (let k = 0; k < 7; k++) {
      const own = items.filter((q) => q.stack === k).map((q) => q.box), e = 1e-6;
      for (const [i, a] of own.entries()) {
        let held = abs(a[4] - plan.deck) < e;
        for (let j = i - 1; j >= 0; j--) {
          const b = own[j], over = a[0] < b[1] - e && b[0] < a[1] - e && a[2] < b[3] - e && b[2] < a[3] - e;
          if (!over) continue;
          assert(a[4] > b[5] - e || b[4] > a[5] - e, `${a} in ${b}`);
          held ||= abs(a[4] - b[5]) < e;
        }
        assert(held, `a piece of stack ${k} hangs at ${a}`);
      }
      assert(max(...own.map((b) => b[5])) - plan.deck < 2.3, "no higher than a man can reach");
    }
    // A wagon gets in between, somebody on foot round all of them.
    assert(boxes.every(([s0, s1]) => s1 < LANE[0] + 0.05 || s0 > LANE[1] - 0.05) && LANE[1] - LANE[0] > 2.2);
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(0, i)) assert(max(a[0] - b[1], b[0] - a[1], a[2] - b[3], b[2] - a[3]) > 0.7, `${a} close to ${b}`);
  }
  // What came first stays where it is.
  assert.deepEqual(lay(lines, all.slice(0, 7)), lay(lines, all).slice(0, 7));
});
await check("the pile lies on open deck", () => {
  const { waterfront: { origin: [x, y], angle, boxes, decks } } = json("public/coast/index.gz"), { lines } = new Bill(miller);
  const [c, s] = [Math.cos(angle), Math.sin(angle)], there = boxes.map(([a, b, w, d]) => [c * (a - x) + s * (b - y), c * (b - y) - s * (a - x), w / 2, d / 2]);
  const on = (u, v) => decks.some((q) => q.every(([a, b], i) => { const [e, f] = q[(i + 1) % q.length]; return (e - a) * (v - b) - (f - b) * (u - a) >= 0; }));
  for (const [s0, s1, l0, l1] of footprints(lay(lines, lines.map((q) => q.at)))) {
    for (const u of [s0, s1]) for (const v of [l0, l1]) assert(on(u, v), `${u}, ${v} is not on the wharf`);
    for (const [u, v, w, d] of there) assert(max(s0 - u - w, u - w - s1, l0 - v - d, v - d - l1) > 0.7, `something stands at ${u}, ${v}`);
  }
});
await check("a bill is remembered", () => {
  const bill = new Bill(miller), again = new Bill(miller);
  bill.stack(bill.lines[4]);
  bill.stack(bill.lines[1]);
  bill.stack(bill.lines[4]);
  bill.add(bill.lines[9]);
  bill.asked = true;
  again.restore(JSON.parse(JSON.stringify(bill.kept)));
  assert.deepEqual([again.stacked, again.done, again.asked, again.tallied], [[4, 1], 2, true, bill.tallied]);
  for (const bad of [undefined, null, 7, {}, { stacked: "1" }, { stacked: [99, -1, "x", null] }]) { const b = new Bill(miller); b.restore(bad); assert(!b.done && !b.asked); }
});
await check("the crew saws a whole bill by itself", () => {
  const m = new Mill(), bill = new Bill(miller);
  m.accept(bill);
  let filled = 0, longest = 0, last = 0;
  while (!filled && m.clock < 3600) {
    m.step(1 / 20);
    for (const [type] of m.take()) {
      assert(!["wreck", "stall", "loose", "order"].includes(type), type);
      if (type === "lot") { longest = max(longest, m.clock - last); last = m.clock; }
      if (type === "bill") filled = m.clock;
    }
  }
  const said = `the bill in ${(filled / 60).toFixed(0)} min, ${m.tally.pieces} pieces, longest size ${(longest / 60).toFixed(1)} min`;
  notes.push(said);
  assert(filled && longest < 900, said + "; open " + bill.open.map((q) => `${q.thick}x${q.wide}x${q.long}`));
});

// --------------------------------------------------------------- The same again

const state = (m) => JSON.stringify([m.boiler.t, m.boiler.mass, m.main.theta, m.small.theta, m.saws.theta, m.carriage.s, m.tally, m.timbers.map((t) => [t.id, t.at, t.turn, t.where])]);
await check("the same result at any frame rate", () => {
  const runs = [30, 60, 144].map((fps) => { const m = new Mill(); for (let i = 0; i < 200 * fps; i++) m.step(1 / fps); return m; });
  for (const m of runs) {
    // One step more or less is a matter of rounding.
    while (m.clock < 200.1) m.tick(1 / 240);
    assert.equal(state(m), state(runs[0]));
  }
  const a = new Mill();
  run(a, 100);
  a.fail("main", "head");
  run(a, 5);
  a.reset();
  assert.equal(state(a), state(new Mill()), "and after a reset");
  a.step(9);
  assert(a.clock <= 0.26, "a long pause is not made up for");
});
await check("the mill is found at work", () => {
  const m = new Mill(), at = (where) => m.timbers.filter((t) => t.where === where).length;
  assert(m.main.ratio > 0.9 && m.small.ratio > 0.9 && m.saws.ratio > 0.9 && m.carriage.log?.split?.done > 1 && m.busy);
  assert(at("pile") > 10 && at("slabs") && at("rolls") && at("deck") === 2 && at("pond") === 6);
  assert.deepEqual(m.take(), []);
  assert(REACH > bench.bed + 0.4 && NORTH > SOUTH && TOOTH < saw.s && edger.guide > rolls.l[0] && planer.s < rolls.dry[0]);
  assert(thicknesses.includes(m.order.thick) && widths.includes(m.order.wide) && lengths.includes(m.order.long));
  assert(m.offer().thick > 0 && m.offer().wide > 0.3);
});
await check("a click on a house is none for the mill", async () => {
  // A page that answers everything, since only the click is of interest.
  const any = new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === Symbol.iterator ? [][Symbol.iterator].bind([]) : any), apply: () => any, construct: () => any, set: () => true });
  Object.assign(globalThis, { document: any, window: any });
  const T = await import("three"), { working } = await import("../src/mill/working.js");
  const city = json("public/coast/index.gz");
  const hands = working({ viewer: { scene: new T.Scene() }, city, terrain: () => ({ valid: () => false }), pose: { x: 0, y: 0, z: 0 }, canvas: any, reducedMotion: any, sound: any, api: any });
  const wall = new T.Mesh(), tile = new T.Group().add(wall);
  // A tile of the town may carry what it likes.
  tile.userData.mill = () => {};
  assert.equal(hands.pick({ object: wall, point: new T.Vector3(), face: { normal: new T.Vector3(1, 0, 0) } }), false);
});
await check("it costs little", () => {
  const m = new Mill(), from = performance.now();
  for (let i = 0; i < 60 * 120; i++) m.step(1 / 60);
  const each = (performance.now() - from) / (60 * 120);
  notes.push(`${(each * 1000).toFixed(0)} microseconds a frame`);
  assert(each < 0.3, each + " ms a frame");
});

finish("The mill");
