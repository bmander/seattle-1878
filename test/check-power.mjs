// Tests of the power house of the electric cars: fires, engines, shaft, dynamos, board, cars
// and crew. Every block runs, then the failures are listed together, as in check-mill.mjs.
// With -v it tells the figures it found and how long each check took.
import assert from "node:assert/strict";
import fs from "node:fs";
import { boiling, LIFTS, psi, SEATS } from "../src/power/powerBoilerSim.js";
import { powerBook } from "../src/power/powerBook.js";
import { choosers, controlsAt, intervals, keyOf, manifold, powerControls } from "../src/power/powerControls.js";
import { CARLONG, Dynamo, FAST, FLEET, GAP, RATED, ROOM, saturation, shunt } from "../src/power/powerElectric.js";
import { dynamos as places, panels, ratios } from "../src/power/powerPlan.js";
import { Corliss, INERTIA } from "../src/power/powerSteamEngine.js";
import { advice, alarm, events, looks, readings, refusals, wrecks } from "../src/power/powerWords.js";
import { Power, seeded, stations } from "../src/power/powerWorks.js";

const began = performance.now(), failures = [], notes = [];
let count = 0;
async function check(name, body) {
  count++;
  const from = performance.now();
  try { await body(); } catch (e) { failures.push([name, e]); }
  notes.push(`${((performance.now() - from) / 1000).toFixed(2)} s ${name}`);
}
const { abs, max, min, PI, round, sin } = Math;
const near = (a, b, far, what) => assert(abs(a - b) <= far, `${what}: ${a} is not within ${far} of ${b}`);
const every = Object.values(powerControls).flat();
const pick = (list, by) => list.reduce((a, b) => (by(b) > by(a) ? b : a));

// Advance by some seconds, with a hand on the controls at every frame. Tells what happened.
function run(p, seconds, hand = () => {}, dt = 1 / 30) {
  const seen = {};
  for (let i = 0, n = round(seconds / dt); i < n; i++) {
    if (hand(p.ctl, i * dt, p) === true) break;
    p.step(dt);
    for (const [type, detail] of p.take()) (seen[type] ??= []).push(detail);
  }
  return seen;
}
// Nobody of the crew at work but the ones that are named.
function alone(p, ...who) {
  for (const k of stations) p.crew[k] = who.includes(k);
  return p;
}
const others = (...who) => stations.filter((k) => !who.includes(k));
function until(p, what, test, most = 60, hand = () => {}) {
  const seen = run(p, most, (c, now) => { if (test()) return true; hand(c, now); });
  assert(test(), `not in ${most} s: ${what} (${round(p.main.pressure / psi)} lb, engines ${p.engines.north.ratio.toFixed(2)} and ${p.engines.south.ratio.toFixed(2)}, ${round(p.board.volts)} V, ${round(p.board.amps)} A)`);
  return seen;
}
const press = (p, id) => assert.equal(p.act(id), true, id);
// No fallen wires while something else is looked at.
const calm = (p) => { p.line.next = 1e9; p.line.short = null; return p; };

// ------------------------------------------------------------- Steam and iron

const hands = { throttle: 1, wrist: 0, hook: 1, cocks: 0, governor: 1, heater: 1 };
// An engine on a brake that takes the same power at any speed.
function brake(horses, { dt = 1 / 120, seconds = 50, p = 95 * psi } = {}) {
  const e = new Corliss("north"), out = { low: 1e9, high: 0, steam: 0, work: 0 };
  for (let t = 0; t < seconds; t += dt) {
    const push = e.admit(dt, hands, p, 0, t), w = max(1, e.omega + (dt * (push - e.drag - (horses * 745.7) / e.omega)) / (INERTIA + 2500));
    assert.equal(e.run(dt, w, push), null);
    if (t < seconds / 2) continue;
    out.low = min(out.low, e.turns * 60);
    out.high = max(out.high, e.turns * 60);
    out.steam += e.mass;
    out.work += push * w * dt;
  }
  out.horses = out.work / (seconds / 2) / 745.7;
  out.each = (out.steam * 2.2046) / (out.work / 2.6845e6);
  return out;
}
await check("a Corliss engine holds its speed and takes a plausible amount of steam", () => {
  const speeds = [];
  for (const load of [0, 60, 120, 180, 225]) {
    const { low, high, horses, each } = brake(load), what = `with ${load} hp on the brake`;
    assert(low > 95 && high < 104, `${what} it runs between ${low.toFixed(1)} and ${high.toFixed(1)}`);
    if (load >= 120) assert(each > 25.5 && each < 32, `${what} it takes ${each.toFixed(1)} lb of steam for an indicated horse power hour`);
    speeds.push((low + high) / 2);
    notes.push(`${what}: ${low.toFixed(1)} to ${high.toFixed(1)} rpm, ${horses.toFixed(0)} hp indicated, ${each.toFixed(1)} lb/hp h`);
  }
  assert(speeds.every((v, i) => !i || v < speeds[i - 1]), "more load, fewer turns");
  const droop = 1 - speeds.at(-1) / speeds[0];
  assert(droop > 0.015 && droop < 0.06, `the governor lets it fall by ${(100 * droop).toFixed(1)}%`);
});
await check("the step is short enough", () => {
  for (const load of [60, 200]) {
    const a = brake(load), b = brake(load, { dt: 1 / 960 });
    near(a.each / b.each, 1, 0.05, "steam"); // the usual step takes up to a twentieth less
    near(a.low + a.high, b.low + b.high, 1.6, "speed");
  }
  // The whole house, by its usual step and by one an eighth as long, with the same load on
  // the wires all the time. Left to themselves the cars would do other things in each run.
  const work = [120, 960].map((hertz) => {
    const p = alone(calm(new Power(7)), "boilers", "pumps");
    p.line.tick = () => {};
    p.line.draws = [0.35, 0.35];
    for (let i = 0; i < 20 * hertz; i++) p.tick(1 / hertz);
    assert(max(...p.dynamos.map((d) => d.skid)) < 0.02, "belts hold");
    return [p.made.joules, p.engines.north.made + p.engines.south.made];
  });
  for (const i of [0, 1]) near(work[0][i] / work[1][i], 1, 0.02, "work");
});
await check("the card is the work of the piston", () => {
  const p = calm(new Power()), e = p.engines.north;
  assert.equal(p.act("cardN"), true);
  assert.equal(p.act("cardN"), "cardOn");
  const from = e.made;
  let began = 0, done = 0;
  until(p, "a card", () => e.card, 5, () => { if (e.pencil?.from != null) began ||= e.made; });
  done = e.made;
  const { points, crank, hp, mep } = e.card;
  assert(points.length > 60 && crank.length === points.length && points.every(([x, k]) => x >= 0 && x <= 1 && k > -80 && k < 720));
  near(max(...points.map((q) => q[1])), p.main.pressure, 60, "the top of the card is the steam in the main");
  const taken = (done - began) / 0.6 / 745.7;
  near(hp / taken, 1, 0.12, "horse power by the card and by the crank");
  assert(mep > 20 * 1 && from > 0);
  assert.match(events(p, "card", "north"), /horse power/);
  p.cold();
  assert.equal(p.act("cardN"), "stands");
});
await check("one cylinder can stop on its dead centre", () => {
  const p = calm(new Power()), e = p.engines.north;
  p.cold();
  p.ctl.steam2 = p.ctl.steam3 = 1;
  Object.assign(p.ctl, { cocksN: 1, throttleN: 0.6, hookN: 1 });
  run(p, 25);
  assert(p.main.pressure > 25 * psi && e.omega === 0 && e.onCentre, "steam does not move it");
  p.ctl.hookN = 0;
  p.ctl.throttleN = 0;
  assert.match(advice(p, "north"), /dead centre/);
  until(p, "the lever brings it off", () => e.off > 0.5, 20, (c) => { c.barN = 1; });
  p.ctl.barN = 0;
  assert(e.ratio < 0.06, "and does not drive it");
});
await check("water in a cold cylinder", () => {
  const start = (cocks) => {
    const p = calm(new Power());
    p.cold();
    p.ctl.steam2 = p.ctl.steam3 = 1;
    run(p, 12);
    p.engines.south.theta = 0.9;
    Object.assign(p.ctl, { hookS: 1, cocksS: cocks, throttleS: 0.4 });
    const seen = run(p, 45, () => !!p.wrecked);
    return [p.wrecked, seen.knock?.length ?? 0, p];
  };
  const [broken, knocks, p] = start(0);
  assert.deepEqual(broken, { what: "head", where: "south" });
  assert(knocks >= 1, "it knocks before");
  p.mend();
  assert(!p.wrecked && p.engines.south.wrecked === null && p.ctl.cocksS === 1);
  assert.deepEqual(start(1).slice(0, 2), [null, 0], "with the cocks open");
  notes.push(`cold with the cocks shut, the head goes ${(p.clock - 12).toFixed(0)} s after the valve is opened`);
});
await check("an engine without its governor", () => {
  const free = (seed, light) => {
    const p = alone(calm(new Power(seed)), "boilers", "pumps", "south");
    if (light) for (const n of [1, 2, 3]) p.ctl["main" + n] = 0;
    p.ctl.governorN = 0;
    let warned = 0, top = 0;
    run(p, 60, (c, now) => { top = max(top, p.engines.north.ratio); if (/running away/.test(advice(p, "north"))) warned ||= now; return !!p.wrecked; });
    return [p, warned, top];
  };
  for (const seed of [1, 2, 3]) {
    const [p, warned] = free(seed, true);
    assert.deepEqual(p.wrecked, { what: "wheel", where: "north" });
    assert(warned && p.clock < 20 && p.clock - warned > 5, `there is time to shut the valve, ${p.clock - warned} s`);
    notes.push(`without governor and load the wheel bursts after ${p.clock.toFixed(0)} s`);
    if (seed > 1) continue;
    run(p, 30);
    assert(p.engines.south.ratio > 0.9 && p.engines.north.ratio < 1, "the other engine carries on");
    p.mend();
    assert(!p.wrecked && !p.engines.north.wrecked);
  }
  // Under load it depends on the cars. It always races, but it does not burst every time.
  const loaded = [1, 2, 3].map((seed) => free(seed, false));
  assert(loaded.every(([, warned, top]) => warned && top > 1.35), loaded.map((x) => x[2].toFixed(2)).join());
  notes.push(`under load, within a minute: ${loaded.map(([p, , top]) => (p.wrecked ? `burst after ${p.clock.toFixed(0)} s` : `held, at most ${top.toFixed(2)} of its speed`)).join(", ")}`);
  const q = alone(calm(new Power()), "boilers", "pumps");
  q.ctl.governorN = 0;
  run(q, 40, (c) => { if (q.engines.north.ratio > 1.4) c.throttleN = 0; });
  assert(!q.wrecked, "whoever shuts it in time saves the wheel");
});
await check("bearings of an engine want oil", () => {
  const p = alone(calm(new Power()), ...others("north")), e = p.engines.north;
  e.oil = 0.3;
  let low = 0, hot = 0;
  run(p, 700, (c, now) => { if (e.oil < 0.22) low ||= now; if (e.hot > 0.4) hot ||= now; return !!hot; }, 1 / 10);
  assert(low && hot > low + 60, `low after ${low} s, hot after ${hot}`);
  const { drag } = e;
  press(p, "oilN");
  assert.equal(p.act("oilN"), "oiled");
  run(p, 200);
  assert(e.hot < 0.2 && e.drag < drag, "oil cools them");
});

// ------------------------------------------------------------ Fire and water

await check("the boilers keep their books", () => {
  const p = calm(new Power()), start = p.boilers.map((b) => [b.mass, b.steamed, b.fed, b.blown, b.t]), coal = p.steam.fired, heat = p.boilers.map((b) => b.heated);
  const work = p.engines.north.made + p.engines.south.made, volts = p.made.joules;
  run(p, 600);
  let steamed = 0, stored = 0, heated = 0;
  p.boilers.forEach((b, i) => {
    const [mass, s, f, blown, t] = start[i];
    near(b.mass - mass, b.fed - f - (b.steamed - s) - (b.blown - blown), 0.01, "water of No. " + b.n);
    steamed += b.steamed - s;
    stored += (b.t - t) * b.mass * 4.4;
    heated += b.heated - heat[i];
  });
  const burnt = p.steam.fired - coal, made = steamed / burnt, indicated = p.engines.north.made + p.engines.south.made - work, electric = p.made.joules - volts;
  assert(made > 5.5 && made < 9, `a pound of coal makes ${made.toFixed(2)} of steam`);
  // What the fires gave went into steam, but for what the walls lose.
  assert(steamed * 2100 + stored < heated && steamed * 2100 + stored > 0.8 * heated, "heat");
  assert(electric < 0.9 * indicated && electric > 0.55 * indicated, `${(electric / indicated).toFixed(2)} of the power of the pistons reaches the bars`);
  assert(indicated / 1000 < 0.12 * burnt * 27000, "no engine of this kind turns an eighth of the coal into work");
  notes.push(`a pound of coal makes ${made.toFixed(1)} lb of steam, ${((burnt * 2.2046) / (electric / 3.6e6)).toFixed(1)} lb of coal for a kilowatt hour, ${((100 * indicated) / 1000 / (burnt * 27000)).toFixed(1)}% of the fire at the pistons`);
});
await check("the safety valve, the damper and the door", () => {
  const p = alone(calm(new Power())), b = p.boilers[1];
  p.ctl.steam2 = 0;
  let most = 0, least = 1e9;
  // A hot fire keeps it open. Then the damper is shut.
  const seen = run(p, 400, (c, now) => { b.coal = 0.8; b.clinker = 0; if (now > 200) c.damper2 = 0; most = max(most, b.pressure); if (b.popped) least = min(least, b.pressure); });
  assert(seen.pop?.includes(2) && most > LIFTS && most < LIFTS + 6 * psi, `the valve lifts, at most ${(most / psi).toFixed(1)} lb`);
  assert(least < LIFTS - 2 * psi && least >= SEATS - psi, "and shuts well under it");
  const quiet = (damper, door) => { const a = alone(calm(new Power())); Object.assign(a.ctl, { steam2: 0, damper2: damper, door2: door, feed2: 0 }); a.boilers[1].t -= 12; run(a, 90); return a.boilers[1].t; };
  assert(quiet(1, 0) > quiet(1, 1) + 1 && quiet(1, 0) > quiet(0, 0) + 1, "a shut damper and an open door both cost steam");
});
await check("firing and clinker", () => {
  const p = alone(calm(new Power())), b = p.boilers[2];
  p.ctl.boiler = 3;
  assert.equal(p.act("coal"), "shut");
  assert.equal(p.act("rake"), "shut");
  p.ctl.door3 = 1;
  run(p, 1);
  assert(b.shine > 0.4 && b.door === 1, "one sees the fire");
  const { coal } = b;
  press(p, "coal");
  assert(b.coal > coal && b.shovel === 1);
  for (let i = 0; i < 9 && p.act("coal") === true; i++);
  assert.equal(p.act("coal"), "choked");
  b.clinker = 0.8;
  press(p, "rake");
  assert(b.clinker < 0.5);
  b.clinker = 0;
  assert.equal(p.act("rake"), "clean");
  // Clinker chokes a fire.
  const heat = (clinker) => { const q = alone(calm(new Power())), a = q.boilers[2]; run(q, 60, () => { a.clinker = clinker; a.coal = 0.7; }); return a.burning; };
  assert(heat(0.9) < 0.7 * heat(0));
  // A banked fire stays in for a long time.
  const n = alone(calm(new Power()));
  n.cold();
  run(n, 900, () => {}, 1 / 10);
  assert(n.boilers.every((x) => x.fire > 0.08 && x.coal > 0.3 && x.pressure > 30 * psi), "fires hold under shut dampers");
});
await check("water goes only where the pressure is lower", () => {
  const p = alone(calm(new Power())), b = p.boilers[3];
  Object.assign(p.ctl, { pump1: 0, pump2: 0, feed4: 1 });
  run(p, 20);
  const { water } = b;
  run(p, 20);
  assert(p.feedWater.pressure <= b.pressure + psi && b.feeding < 0.02 && b.water < water, "a weak feed main gives nothing");
  assert.match(looks(p, "feedGauge"), /No water goes in/);
  // With the pump on it fills. Cold water brings the gauge down.
  const fill = (heater) => {
    const q = alone(calm(new Power()));
    for (const n of [1, 2, 3, 5]) q.ctl["feed" + n] = 0;
    Object.assign(q.ctl, { heater, steam4: 0, damper4: 0, feed4: 0 });
    if (!heater) run(q, 90);
    const a = q.boilers[3], from = [a.water, a.t];
    Object.assign(q.ctl, { feed4: 1, pump1: 0.8, damper4: 0 });
    run(q, 60);
    return [a.water - from[0], (from[1] - a.t) / (a.water - from[0])];
  };
  const warm = fill(1), cold = fill(0);
  assert(warm[0] > 0.1 && cold[0] > 0.1, "it fills");
  assert(cold[1] > warm[1] * 1.2 && warm[1] > 0, "cold feed lowers the steam more");
});
await check("low water burns a boiler", () => {
  const p = alone(calm(new Power()), ...others("boilers"));
  let low = 0, called = false;
  run(p, 900, (c, now) => { for (const b of p.boilers) { c["feed" + b.n] = 0; b.coal = max(b.coal, 0.7); } if (min(...p.boilers.map((b) => b.water)) < 0) low ||= now; called ||= /water is low/.test(alarm(p, "board")); return !!p.wrecked; }, 1 / 10);
  assert.equal(p.wrecked?.what, "crown");
  assert(low > 200 && p.clock - low > 60 && called, "the glass gives warning");
  notes.push(`without feed the glass is empty after ${(low / 60).toFixed(1)} minutes, and the iron burns after ${(p.clock / 60).toFixed(1)}`);
  const n = p.wrecked.where;
  run(p, 60);
  assert(p.boilers[n - 1].pressure < 30 * psi && p.ctl["steam" + n] === 0, "it is empty and shut off");
  p.ctl.boiler = n;
  assert.equal(p.act("coal"), "wrecked");
  p.mend();
  p.secure();
  assert(!p.wrecked && p.boilers[n - 1].water > 0.4);
  until(p, "back at work", () => p.board.volts > 470 && p.line.running > 3 && p.boilers.every((b) => b.water > 0.2), 600);
});
await check("a boiler joins the main at the right pressure", () => {
  const join = (pressure) => {
    const p = alone(calm(new Power()), "north", "south"), b = p.boilers[0];
    b.t = boiling(pressure);
    b.pressure = pressure;
    p.ctl.steam1 = 1;
    let wet = 0;
    const seen = run(p, 8, () => { wet = max(wet, p.engines.north.water, p.engines.south.water); });
    return [seen, wet, p];
  };
  const [bad, water, p] = join(45 * psi), [good, dry] = join(new Power().main.pressure);
  assert(bad.hammer?.includes(1) && water > dry + 0.02, `the pipe strikes, and water goes to the engines, ${water}`);
  assert(!good.hammer && good.cutIn?.includes(1));
  // Too full a boiler throws water over as well.
  const f = alone(calm(new Power()));
  for (const b of f.boilers) b.mass += 260;
  run(f, 30);
  assert(f.main.wet > 0.01 && max(f.engines.north.water, f.engines.south.water) > 0.05, "water comes over");
});
await check("the blow-off", () => {
  const p = alone(calm(new Power())), b = p.boilers[1];
  p.ctl.boiler = 2;
  b.mud = 0.8;
  const { water } = b;
  run(p, 8, (c) => { c.blow2 = 1; });
  assert(b.water < water - 0.08 && b.mud < 0.4 && b.blowing > 0.9);
  p.ctl.boiler = 3; // the hand goes along, and lets go
  run(p, 1);
  assert(p.ctl.blow2 === 0 && b.blowing < 0.1);
});
await check("the heater saves coal", () => {
  const coal = (heater) => {
    const p = alone(calm(new Power(3)), ...others("pumps"));
    p.ctl.heater = heater;
    run(p, 100);
    const from = p.boilers.reduce((s, b) => s + b.heated - b.t * b.mass * 4.4, 0), fed = p.boilers.reduce((s, b) => s + b.steamed, 0);
    run(p, 240);
    return (p.boilers.reduce((s, b) => s + b.heated - b.t * b.mass * 4.4, 0) - from) / (p.boilers.reduce((s, b) => s + b.steamed, 0) - fed);
  };
  const p = new Power(), saved = 1 - coal(1) / coal(0);
  assert(p.feedWater.warm > 80 && saved > 0.05 && saved < 0.2, `it saves ${(100 * saved).toFixed(0)}%`);
  notes.push(`the heater saves ${(100 * saved).toFixed(0)}% of the heat`);
});
await check("the well, the second pump and the fire pump", () => {
  const p = alone(calm(new Power())), [a] = p.pumps;
  p.ctl.source = 1;
  p.ctl.pump1 = 1;
  const lost = run(p, 30);
  assert(lost.unprimed?.includes(1) && !a.primed && a.rate > 1.2, "it hurries, loses its water and races");
  const { pumped } = p.steam;
  run(p, 5);
  near(p.steam.pumped, pumped, 1, "and gives nothing");
  assert.match(advice(p, "pumps"), /sucks air/);
  p.ctl.pump1 = 0.5;
  until(p, "slowly it finds its water again", () => a.primed, 40);
  p.ctl.source = 0;
  const both = (two) => { const q = alone(calm(new Power())); Object.assign(q.ctl, { pump1: 1, pump2: two, feed1: 1, feed2: 1, feed3: 1, feed4: 1, feed5: 1 }); const from = q.steam.pumped; run(q, 15); return q.steam.pumped - from; };
  assert(both(1) > 1.3 * both(0), "two pumps give more than one");
  p.ctl.hose = 1;
  run(p, 3);
  assert(p.hose === 0 && /fire pump/.test(advice(p, "pumps")), "no water without the fire pump");
  p.ctl.fire = 1;
  run(p, 5);
  assert(p.hose === 1 && p.pumps[2].phase > 1);
});

// ----------------------------------------------------- Shaft, clutches, belts

await check("a clutch slips, grips, and burns if it is left half in", () => {
  const p = alone(calm(new Power()), ...others("shaft", "board")), d = p.dynamos[2];
  assert(d.turns < 0.1 && p.ctl.clutch3 === 0);
  let slip = 0;
  until(p, "it comes up", () => d.turns > 15 && !d.slipping, 20, (c, now) => { c.clutch3 = min(1, now * 0.25); slip = max(slip, d.slipping); });
  assert(slip > 0.5, "slip " + slip);
  near((d.omega / p.shaft.north.omega) / ratios.dynamo, 1, 0.01, "the gear of the belts");
  near(d.turns * 60, 930, 40, "speed");
  // Left half in it burns, if there is work to do. With enough others beside it it only shirks.
  const half = (left) => {
    const q = alone(calm(new Power()), "boilers", "pumps", "north", "south");
    if (left) q.ctl.main5 = q.ctl.main6 = 0;
    const seen = run(q, 300, (c) => { c.clutch1 = 0.4; return q.dynamos[0].glaze > 1; });
    return [seen.scorch?.[0], q];
  };
  const [burnt, q] = half(true);
  assert.equal(burnt, 1);
  notes.push(`a clutch left half in burns after ${q.clock.toFixed(0)} s`);
  assert.match(advice(q, "shaft"), /burning|hand/);
  assert.equal(half(false)[0], undefined);
  q.ctl.clutch1 = q.ctl.main1 = 0;
  run(q, 60);
  assert(q.dynamos[0].turns < 5, "let go, it runs down");
});
await check("the middle coupling", () => {
  const p = alone(calm(new Power()), "boilers", "pumps", "north"), { shaft, engines } = p;
  for (const n of [4, 5, 6]) Object.assign(p.ctl, { ["main" + n]: 0, ["equalizer" + n]: 0, ["clutch" + n]: 0 });
  p.ctl.throttleS = 0;
  until(p, "the south half stands", () => shaft.south.turns < 0.01, 300);
  p.ctl.coupling = 1;
  const seen = run(p, 0.5);
  assert(seen.clash && !p.ctl.coupling && shaft.joined === 0, "the jaws are thrown back");
  // Both at rest, it goes in, and then one engine turns all.
  Object.assign(p.ctl, { clutch1: 0, clutch2: 0, clutch3: 0, main1: 0, main2: 0, feeder1: 0, feeder2: 0, throttleN: 0 });
  p.crew.north = false;
  until(p, "the north half stands", () => shaft.north.turns < 0.01, 400);
  p.ctl.coupling = 1;
  assert(run(p, 0.5).coupled && shaft.joined === 1);
  p.crew.north = true;
  p.plan.run.north = true;
  until(p, "one engine turns both halves", () => shaft.south.turns > 3.9, 300);
  assert(engines.south.omega === 0, "the other engine is left behind by its pawl");
  p.ctl.clutch6 = 1;
  run(p, 12);
  near(p.dynamos[5].turns * 60, 930, 45, "dynamo No. 6 on the north engine");
  assert.equal(shaft.north.omega, shaft.south.omega);
  // Alike, two running halves can be joined too.
  const q = alone(calm(new Power()), "boilers", "pumps");
  for (let i = 0; i < 40 && !q.shaft.joined; i++) { q.ctl.coupling = 1; run(q, 0.2); }
  assert(q.shaft.joined === 1 && !q.wrecked);
});
await check("the line shaft seizes", () => {
  const p = alone(calm(new Power()), ...others("shaft"));
  p.shaft.oil = 0.15;
  let warned = 0;
  run(p, 600, (c, now) => { if (/Go round with the oil can/.test(advice(p, "shaft"))) warned ||= now + 0.1; return !!p.wrecked; });
  assert.deepEqual(p.wrecked, { what: "shaft", where: null });
  assert(warned && p.clock - warned > 60);
  assert.equal(p.act("oilShaft"), "wrecked");
  run(p, 40);
  assert(p.shaft.north.turns < 0.5 && p.shaft.south.turns < 0.5 && p.board.volts < 200, "the belts are off");
  p.mend();
  p.secure();
  until(p, "the crew starts again", () => p.board.volts > 470 && p.line.running > 3, 400);
  // The other way to break it.
  const q = alone(calm(new Power()), "boilers", "pumps", "north");
  Object.assign(q.ctl, { throttleS: 0, main4: 0, main5: 0, main6: 0, clutch4: 0, clutch5: 0, clutch6: 0 });
  until(q, "one half stands", () => q.shaft.south.turns < 0.5, 300);
  for (let i = 0; i < 4 && !q.wrecked; i++) { q.ctl.coupling = 1; run(q, 1); }
  assert.equal(q.wrecked?.what, "shaft", "jaws thrown together at speed");
});
await check("belts squeal under too much", () => {
  const p = alone(calm(new Power()), "boilers", "pumps", "north", "south"), pull = () => { p.line.fault("wire", 0); p.board.feeders[0].over = -9; const seen = run(p, 1.2); p.line.short = null; run(p, 3); Object.assign(p.ctl, { main1: 1, main2: 1, main5: 1, main6: 1, feeder1: 1 }); return seen; };
  p.shaft.grip = 0.7;
  p.dynamos.forEach((d) => { d.strain = -9; });
  const seen = pull();
  assert(seen.squeal, "a short makes them squeal");
  press(p, "dress");
  assert.equal(p.act("dress"), "dressed");
  assert(p.shaft.grip > 1.05);
  p.cold();
  assert.equal(p.act("dress"), "beltsStand");
});

// ------------------------------------------------------------------- Dynamos

// One dynamo by itself on a brake wheel of its own.
function spin(field, { residual = 0.03, speed = 1, seconds = 30 } = {}) {
  const d = new Dynamo(1);
  d.reset(false);
  Object.assign(d, { field, residual, flux: residual, omega: FAST * speed });
  let half = 0;
  for (let t = 0; t < seconds; t += 1 / 120) { d.settle(1 / 120, null, 0, 0, 0); if (d.volts > 250) half ||= t; }
  return [d.volts, half];
}
await check("a dynamo builds itself up from a trace of magnetism", () => {
  const [full, half] = spin(0.6);
  near(full, 500, 25, "volts");
  assert(half > 3 && half < 15, `half of it after ${half.toFixed(1)} s`);
  assert(spin(0, { seconds: 120 })[0] < 110, "too little field never lifts it");
  assert(spin(1)[0] > 550 && spin(1)[0] < 620, "the iron is full");
  assert(spin(0.6, { speed: 0.5 })[0] < 260, "slowly turned it makes little");
  assert(spin(0.6, { residual: 0 })[0] < 1 && spin(0.6, { residual: 0.004, seconds: 300 })[0] < 5, "without the trace nothing comes");
  assert(saturation(2) < 1.25 * saturation(1) && saturation(1) > 0.9 && shunt(1) > shunt(0));
  // At the machine: lost, and flashed.
  const p = alone(calm(new Power()), ...others("shaft", "dynamos", "board")), d = p.dynamos[3];
  Object.assign(d, { residual: 0.004, flux: 0.004 });
  Object.assign(p.ctl, { clutch4: 1, field4: 0.55, dynamo: 4 });
  run(p, 14);
  assert(d.turns > 14 && d.volts < 60 && /lost its magnetism/.test(advice(p, "dynamos")), `${d.volts} V`);
  press(p, "flash");
  assert(p.flash, "a spark");
  until(p, "now it comes", () => d.volts > 430, 25);
  assert.equal(p.act("flash"), "magnetic");
  p.ctl.dynamo = 1;
  assert.equal(p.act("flash"), "onBars");
});
await check("the series coil holds the volts up", () => {
  const load = (cars) => { const p = alone(calm(new Power()), "boilers", "pumps", "north", "south"); p.line.tick = () => {}; p.line.draws = [cars / 1000, cars / 1000]; run(p, 25); return [p.board.volts, p.board.amps]; };
  const [none, some, many] = [load(0), load(300), load(480)];
  near(some[0], none[0], 28, "from nothing to 300 amperes");
  assert(many[1] > 380 && many[0] > 455, `${many[0].toFixed(0)} V at ${many[1].toFixed(0)} A`);
  notes.push(`four dynamos: ${[none, some, many].map(([v, a]) => `${v.toFixed(0)} V at ${a.toFixed(0)} A`).join(", ")}`);
});
await check("brushes follow the load", () => {
  const spark = (rocker) => { const p = alone(calm(new Power()), "boilers", "pumps", "north", "south", "board"); p.ctl.brushes1 = p.ctl.brushes2 = rocker; let sum = 0; run(p, 40, () => { sum += p.dynamos[0].spark; }); return [sum, p.dynamos[0].black, p.flash]; };
  const right = spark(0.42), wrong = spark(-0.8);
  assert(wrong[0] > 20 * right[0] + 50 && wrong[1] > right[1] + 0.05, `${right[0]} and ${wrong[0]}`);
  assert(wrong[2]?.at[0] === places[0].s, "one sees it at the brushes");
  const p = alone(calm(new Power()), "boilers", "pumps");
  p.dynamos[0].black = 0.7;
  p.ctl.dynamo = 1;
  press(p, "sand");
  assert(p.dynamos[0].black < 0.35);
  p.dynamos[0].black = 0.05;
  assert.equal(p.act("sand"), "bright");
  p.ctl.dynamo = 3;
  assert.equal(p.act("sand"), "mustTurn");
  p.ctl.dynamo = 1;
  // Fire round the commutator throws the machine off.
  const seen = run(p, 90, (c) => { c.brushes1 = -1; p.dynamos[0].black = max(p.dynamos[0].black, 0.9); });
  assert(seen.flashover?.includes(1) && seen.trip?.includes(1));
});
await check("an armature burns out", () => {
  const p = alone(calm(new Power()), "boilers", "pumps", "north", "south", "dynamos");
  p.ctl.interval = 6;
  let warned = 0;
  run(p, 900, (c, now) => { c.main1 = c.main5 = 0; if (!c.main2) c.main2 = 1; if (!c.main6) c.main6 = 1; for (const w of [1, 2]) c["feeder" + w] = 1; if (/burning up|hot varnish/.test(alarm(p, "board") + advice(p, "dynamos") + alarm(p, "barn"))) warned ||= now; return !!p.wrecked; });
  assert.equal(p.wrecked?.what, "armature");
  const n = p.wrecked.where;
  assert(warned && p.clock - warned > 15 && p.clock > 90, `warned after ${warned}, burnt after ${p.clock}`);
  notes.push(`two dynamos with the load of four: one burns after ${(p.clock / 60).toFixed(1)} minutes`);
  p.ctl["main" + n] = 1;
  run(p, 1);
  assert(!p.ctl["main" + n] && !p.dynamos[n - 1].on, "a burnt one cannot be switched on");
  p.mend();
  assert(!p.dynamos[n - 1].burnt && !p.wrecked);
});

// -------------------------------------------------------------- The board

// Bring No. 3 up to so many volts beside the four that run.
function beside(off) {
  const p = alone(calm(new Power()), "boilers", "pumps", "north", "south"), d = p.dynamos[2];
  Object.assign(p.ctl, { clutch3: 1, field3: 0.6, panel: 3 });
  run(p, 14);
  const steer = (c) => { c.field3 = min(1, max(0, c.field3 + (p.board.volts + off - d.volts) * 0.00012)); };
  run(p, 45, steer);
  until(p, "the right volts", () => abs(d.volts - p.board.volts - off) < 3, 60, steer);
  return [p, d];
}
await check("a dynamo goes on the bars", () => {
  const [p, d] = beside(0);
  const seen = run(p, 2, (c) => { c.equalizer3 = c.main3 = 1; });
  assert(seen.onBus?.includes(3) && !seen.surge && abs(d.amps) < 110 && d.on, `${d.amps} A`);
  const { amps } = d;
  p.ctl.field3 += 0.1;
  run(p, 8);
  assert(d.amps - p.board.amps / 5 > 8 || d.amps > amps + 15, "more field, more of the load");
  const [q, e] = beside(-60);
  const bang = run(q, 0.04, (c) => { c.equalizer3 = c.main3 = 1; });
  assert(bang.surge?.includes(3) && q.flash?.at[1] === panels[2], "wrong volts, a bang");
  run(q, 0.3);
  assert(e.amps < -40 && e.motoring, "and the others drive it");
});
await check("without equalizers one takes everything", () => {
  const spread = (closed) => {
    const p = alone(calm(new Power()), "boilers", "pumps", "north", "south");
    if (!closed) for (let n = 1; n <= 6; n++) p.ctl["equalizer" + n] = 0;
    let most = 0;
    run(p, 60, () => { const on = p.dynamos.filter((d) => d.on).map((d) => d.amps); if (on.length > 1) most = max(most, max(...on) - min(...on)); });
    return most;
  };
  const even = spread(true), odd = spread(false);
  assert(even < 60 && odd > 120, `${even.toFixed(0)} and ${odd.toFixed(0)} amperes apart`);
  notes.push(`the ammeters stand up to ${even.toFixed(0)} A apart with the equalizers, ${odd.toFixed(0)} without`);
});
await check("a stopped engine is driven by the other", () => {
  const p = alone(calm(new Power()), "boilers", "pumps", "south");
  p.ctl.throttleN = 0;
  run(p, 40);
  assert(p.engines.north.ratio < 0.7 && p.shaft.north.turns > 3, "its half of the shaft runs on");
  let low = 0;
  run(p, 10, () => { low = min(low, p.dynamos[0].amps); });
  assert(low < -4, "its dynamos are motors now");
});
await check("the breakers", () => {
  const p = alone(calm(new Power()), ...others("board", "barn"));
  p.line.fault("wire", 1, 60);
  const seen = run(p, 0.4);
  assert.deepEqual(seen.breaker, [2]);
  assert(!seen.trip, "the feeder goes before the dynamos");
  assert(p.ctl.feeder2 === 0 && p.board.feeders[1].open && p.board.feeders[1].arc > 0 && p.board.feeders[0].amps > 0 && p.board.volts > 400 && p.board.ground);
  p.line.fault("wire", 0, 60);
  let flash = null;
  run(p, 1, () => { if (p.flash?.power > (flash?.power ?? 0)) flash = { ...p.flash }; });
  assert.deepEqual(flash.at, [55, panels[6], 2.2], "the flash is at the feeder");
  p.line.short.wire = 1;
  p.ctl.feeder1 = 1;
  p.ctl.feeder2 = 1;
  assert.deepEqual(run(p, 1).breaker, [2], "it flies open again while the wire lies there");
  p.line.short.left = 0.1;
  run(p, 5);
  p.ctl.feeder2 = 1;
  assert(!run(p, 10).breaker && p.ctl.feeder2 && !p.board.feeders[1].open, "then it holds");
  // A machine has a switch of its own.
  const q = alone(calm(new Power()), "boilers", "pumps");
  Object.assign(q.ctl, { main1: 0, main5: 0, main6: 0 });
  assert(run(q, 30).trip?.includes(2) && q.dynamos[1].tripped && !q.ctl.main2);
  assert.match(readings(q, "board").map((r) => r[1]).join(), /open|thrown out/);
});
await check("too few dynamos make brown lamps", () => {
  const p = alone(calm(new Power()), "boilers", "pumps", "north", "south");
  run(p, 5);
  near(p.lamps, 1, 0.07, "lamps");
  let sum = 0, k = 0;
  run(p, 25, (c) => { c.main1 = 0; c.main2 = 0; for (const d of p.dynamos) d.strain = -9; sum += p.lamps; k++; });
  assert(sum / k < 0.92 && p.board.volts > 100, `they burn at ${(sum / k).toFixed(2)}`);
  for (const id of ["main5", "main6"]) p.ctl[id] = 0;
  const seen = run(p, 5);
  assert(seen.blackout && p.lamps < 0.01 && p.line.stuck > 5, "none at all, and the cars stand");
  const q = alone(calm(new Power()));
  q.ctl.light = 0;
  run(q, 1);
  assert.equal(q.lamps, 0);
});

// --------------------------------------------------------------- The cars

await check("the load of the line is a lively one", () => {
  const p = calm(new Power()), all = [];
  run(p, 420, () => { all.push(p.board.amps); });
  all.sort((a, b) => a - b);
  const at = (q) => all[round(q * (all.length - 1))];
  assert(at(0.02) > 60 && at(0.02) < 260 && at(0.5) > 260 && at(0.5) < 500 && at(0.98) > 480 && at(0.98) < 800, `${at(0.02).toFixed(0)}, ${at(0.5).toFixed(0)}, ${at(0.98).toFixed(0)}`);
  notes.push(`the load with ten cars: ${at(0.02).toFixed(0)} to ${at(0.98).toFixed(0)} A, ${at(0.5).toFixed(0)} in the middle`);
  const far = pick(p.line.out, (c) => -abs(c.x - 0.5));
  assert(far.volts < p.board.volts && far.volts > 350, "less arrives at the far end");
  for (const v of intervals) { p.ctl.interval = v; assert(p.wanted >= 4 && p.wanted <= FLEET); }
});
await check("cars go out and come in", () => {
  const p = alone(calm(new Power()), ...others("barn")), { barn, ctl } = { barn: p.barn, ctl: p.ctl };
  assert(ctl.doorA === 1 && barn.north === 1, "the north doors stand open in the evening");
  ctl.doorA = ctl.doorB = 0;
  run(p, 5);
  assert.equal(barn.north, 0);
  assert.equal(p.act("send"), "doorsShut");
  ctl.doorA = ctl.doorB = 1;
  run(p, 5);
  const was = new Map();
  // Nothing jumps, and no car runs through another.
  const watch = () => {
    for (const c of barn.cars) {
      if (was.has(c)) assert(abs(c.s - was.get(c)) < 0.08, "a car jumps");
      was.set(c, c.s);
      for (const o of barn.cars) if (o !== c && o.track === c.track) assert(abs(o.s - c.s) > CARLONG + 0.05, `cars ${o.no} and ${c.no} touch`);
    }
  };
  const total = p.line.cars + barn.cars.length;
  for (let i = 0; i < 3; i++) {
    press(p, "send");
    assert.equal(p.act("send"), i < 2 ? "leaving" : "noCar");
    const seen = run(p, 34, watch);
    assert(seen.carOut?.length === 1, "it leaves");
  }
  assert.equal(p.act("send"), "noCar");
  assert(p.line.cars === total && barn.cars.length === 0);
  for (let i = 0; i < ROOM[0] + ROOM[1]; i++) {
    press(p, "recall");
    assert.equal(p.act("recall"), "called");
    until(p, "it is in", () => !p.line.coming.length && barn.cars.length === i + 1 && !barn.cars.some((c) => c.going), 80, watch);
  }
  assert(min(...barn.cars.map((c) => c.s)) > 6 && max(...barn.cars.map((c) => c.s)) < 33 && GAP > CARLONG);
  assert.equal(p.act("recall"), "full");
  assert.equal(p.line.cars + barn.cars.length, total);
  // Doors wait for a car. The gong brings its crew.
  ctl.gong = 1;
  run(p, 1, watch);
  ctl.gong = 0;
  press(p, "send");
  run(p, 1, watch);
  ctl.doorA = ctl.doorB = 0;
  until(p, "it gets out", () => barn.cars.length === ROOM[0] + ROOM[1] - 1, 40, watch);
  run(p, 5);
  assert(barn.north === 0 && barn.south === 0);
  for (let n = 1; n <= 6; n++) ctl["main" + n] = 0;
  ctl.doorA = ctl.doorB = 1;
  p.crew.board = false;
  run(p, 5);
  assert.equal(p.act("send"), "noCurrent");
});
await check("the telephone", () => {
  const p = alone(calm(new Power()), "boilers", "pumps", "north", "south");
  assert.equal(p.act("telephone"), "quiet");
  p.line.fault("wire", 0, 50);
  until(p, "it rings", () => p.barn.ringing, 40);
  press(p, "telephone");
  const [, detail] = p.take().find(([t]) => t === "telephone");
  assert.equal(detail, "down1");
  assert(/wire is down/.test(events(p, "telephone", detail)) && !p.barn.ringing);
  until(p, "it rings again when the wire is up", () => p.barn.ringing && !p.line.short, 60);
  press(p, "telephone");
  assert.equal(p.take().find(([t]) => t === "telephone")[1], "clear");
});

// --------------------------------------------- One person, from cold iron

// Does nothing but what the advice says, going from place to place.
function follow(p, order, done, most) {
  const said = new Set();
  let at = 0;
  while (p.clock < most && !p.wrecked && !done()) {
    const station = order[at], text = advice(p, station), key = text.match(/\((?:hold )?([^()\d ]+)\)$/)?.[1], c = key && powerControls[station].find((q) => q.keys.includes(key));
    if (text) said.add(text.replace(/\d+/g, "#"));
    p.ctl.barN = p.ctl.barS = 0;
    if (!c) {
      // One stays with an engine that is being started.
      if (!(/north|south/.test(station) && p.engines[station].omega > 0.05 && p.ctl["throttle" + (station === "north" ? "N" : "S")] < 0.7)) at = (at + 1) % order.length;
      run(p, 0.2);
      continue;
    }
    const id = keyOf(c.id, p.ctl), way = c.keys.indexOf(key) ? -1 : 1;
    if (c.kind === "slide") p.set(c.id, p.ctl[id] + way * c.rate * 0.1);
    else if (c.kind === "press") assert(refusals[p.act(c.id)] === undefined, "the advice asks for what is refused: " + text);
    else if (c.kind === "dial") p.ctl[c.id] = c.steps[min(c.steps.length - 1, max(0, c.steps.indexOf(p.ctl[c.id]) + way))];
    else p.ctl[id] = c.kind === "hold" ? 1 : +!p.ctl[id];
    run(p, ["slide", "hold"].includes(c.kind) ? 0.1 : 0.7);
  }
  return said;
}
await check("one person starts the cold house by the advice alone", () => {
  for (const seed of [1, 2]) {
    const p = new Power(seed);
    p.cold();
    assert(p.boilers.every((b) => abs(b.pressure / psi - 40) < 1) && p.lamps === 0 && !p.busy && stations.every((k) => !p.crew[k]) && !p.ctl.doorA && !p.barn.north);
    const said = follow(p, ["boilers", "pumps", "north", "shaft", "dynamos", "board", "barn"], () => p.line.cars >= p.wanted && p.board.volts > 460 && p.ctl.feeder1 && p.ctl.feeder2 && p.line.running > 2, 700);
    assert(!p.wrecked && p.line.cars >= p.wanted && p.lamps > 0.9, `after ${p.clock.toFixed(0)} s: ${[...said].slice(-4).join(" | ")}`);
    assert(said.size > 25, said.size + " different sentences");
    notes.push(`by the advice alone the cars run ${(p.clock / 60).toFixed(1)} minutes after a cold start`);
  }
});
await check("by hand with the starting bar", () => {
  const p = calm(new Power());
  p.cold();
  p.crew.boilers = p.crew.pumps = true;
  until(p, "steam in the main", () => p.main.pressure > 36 * psi, 60);
  const e = p.engines.south, c = p.ctl;
  c.cocksS = 1;
  c.throttleS = 0.2;
  // The wrong way first: the piston is pressed against the turning, and the wheel goes back.
  c.wristS = -1;
  run(p, 2);
  assert(e.omega < 0, "it turns backward");
  until(p, "it is stopped again", () => e.omega >= 0, 20, () => { c.wristS = 1; });
  until(p, "it turns and is warm", () => e.ratio > 0.2 && e.iron > 95, 150, () => { c.wristS = sin(e.theta + 0.12) > 0 ? 1 : -1; });
  c.hookS = 1;
  run(p, 2);
  assert.equal(c.wristS, 0, "the bar is out of the hand now");
  c.throttleS = 1;
  run(p, 12);
  c.cocksS = 0;
  until(p, "at its speed", () => e.ratio > 0.97, 40);
  run(p, 20);
  assert(e.ratio < 1.06 && !p.wrecked);
});

// ------------------------------------------------------------------ The crew

await check("the crew starts the cold house", () => {
  const p = calm(new Power(2));
  p.cold();
  p.secure();
  until(p, "cars and lamps", () => p.board.volts > 480 && p.line.running > 3 && p.lamps > 0.9, 420);
  notes.push(`the crew has the cars running after ${(p.clock / 60).toFixed(1)} minutes`);
  run(p, 420, () => {}, 1 / 20);
  assert(!p.wrecked && p.main.pressure > 80 * psi && p.board.volts > 460);
});
// Three hours of three evenings: the tide, the ebb, and what lies between.
for (const [seed, from] of [[11, 0], [12, 2400], [13, 4300]]) await check(`the crew works for an hour, evening ${seed}`, () => {
  const p = new Power(seed), used = new Set(), engines = new Set();
  p.clock = from;
  let bright = 0, dark = 0, all = 0, low = 9, high = 0, wet = 9, steam = 1e9, most = 0;
  const seen = run(p, 3600, () => {
    all++;
    if (p.board.volts > 470 && p.board.volts < 550) bright++;
    if (p.board.volts < 300) dark++;
    low = min(low, p.dynamos.filter((d) => d.on).length);
    high = max(high, p.dynamos.filter((d) => d.on).length);
    most = max(most, p.board.volts);
    if (all % 30) return false;
    engines.add(["north", "south"].filter((s) => p.engines[s].ratio > 0.8).length);
    for (const b of p.boilers) { wet = min(wet, b.water); if (b.valve > 0.9) steam = min(steam, b.pressure); assert(b.water < 1.05); }
    for (const k of stations) used.add(p.crewNote(k));
    return !!p.wrecked;
  }, 1 / 20);
  const what = JSON.stringify(Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, v.length])));
  assert.equal(p.wrecked, null, what);
  assert(bright > 0.95 * all && dark < 0.004 * all && most < 600, `right volts for ${((100 * bright) / all).toFixed(1)}% of the time, ${what}`);
  assert(wet > 0.25 && steam > 80 * psi, `glass down to ${wet.toFixed(2)}, steam to ${(steam / psi).toFixed(0)} lb`);
  assert(!seen.runaway && !seen.knock && !seen.clash && !seen.hammer && !seen.flashover && !seen.scorch && (seen.surge?.length ?? 0) < 2, what);
  assert(high > low, "dynamos come and go");
  if (from) assert(engines.has(1) && engines.has(2), "one engine rests while the load is small");
  assert(used.size > 25, used.size + " different jobs");
  assert(seen.stoke.length > 40 && [1, 2, 5, 6].every((n) => p.dynamos[n - 1].oil > 0.2));
  notes.push(`evening ${seed}: ${low} to ${high} dynamos, ${((100 * bright) / all).toFixed(1)}% bright, ${what}`);
});
await check("the crew keeps its hands off what is not theirs", () => {
  const owner = (key) => stations.find((s) => powerControls[s].some((c) => c.id === key || (c.of && key.replace(/\d$/, "") === c.id && /\d$/.test(key))));
  const own = Object.fromEntries(Object.keys(new Power().ctl).map((k) => [k, owner(k)]));
  assert(Object.values(own).every(Boolean));
  for (const free of stations) {
    const p = calm(new Power(5));
    p.crew[free] = false;
    run(p, 1);
    // What the works themselves throw open is not a hand of the crew.
    const before = { ...p.ctl }, seen = run(p, 45);
    for (const k in before) if (own[k] === free && !((seen.breaker || seen.trip) && /^(feeder|main)/.test(k))) assert.equal(p.ctl[k], before[k], `${k} moved while the visitor has the ${free}`);
    assert.equal(p.crewNote(free), "");
  }
  const q = alone(calm(new Power())), before = JSON.stringify(q.ctl);
  run(q, 6);
  assert.equal(JSON.stringify(q.ctl), before, "nobody does anything with the crew off");
});
await check("every wreck is mended, and the crew goes on", () => {
  for (const [what, where] of [["wheel", "north"], ["head", "south"], ["crown", 3], ["armature", 2], ["shaft", null]]) {
    const p = calm(new Power());
    run(p, 2);
    p.fail(what, where);
    const seen = run(p, 40);
    assert.deepEqual(p.wrecked, { what, where });
    assert(seen.wreck && wrecks[what].every((s) => s.length > 10));
    if (what !== "shaft") assert(p.board.volts > 300, `the rest carries on after ${what}, ${p.board.volts} V`);
    p.mend();
    p.secure();
    until(p, `at work after ${what}`, () => !p.wrecked && p.board.volts > 470 && p.line.running > 3 && p.ctl.feeder1 && p.ctl.feeder2 && p.plan.use.every((n) => p.ctl["main" + n]), 600);
    let sum = 0, k = 0;
    run(p, 60, () => { sum += p.board.volts; k++; });
    assert(!p.wrecked && sum / k > 470, `${what}: ${sum / k} V on the average`);
  }
});
await check("the crew clears up what a visitor leaves", () => {
  // Everything shut and thrown out, everywhere.
  const p = calm(new Power(4));
  alone(p);
  for (const k in p.ctl) if (/^(throttle|hook|governor|clutch|main|equalizer|feeder|steam|damper|feed|pump|field|light|heater)/.test(k)) p.ctl[k] = 0;
  run(p, 90);
  assert(p.board.volts < 5);
  p.secure();
  until(p, "light and cars", () => p.board.volts > 470 && p.line.running > 3 && p.ctl.feeder1 && p.ctl.feeder2, 600);
  // Everything open.
  const q = calm(new Power(5));
  alone(q);
  for (const k in q.ctl) if (/^(clutch|main|feeder|steam|damper|feed|pump|field|door|cocks|source|fire|coupling)/.test(k)) q.ctl[k] = 1;
  run(q, 40, () => !!q.wrecked);
  q.mend();
  q.secure();
  until(q, "order again", () => !q.wrecked && q.board.volts > 470 && q.board.volts < 540 && q.line.running > 3 && q.ctl.feeder1 && q.ctl.feeder2 && !q.ctl.coupling && !q.ctl.source, 700);
});
await check("nothing that a visitor does ends the work", () => {
  const numbers = (o, depth = 0) => { for (const k in o) { const v = o[k]; if (typeof v === "number") assert(Number.isFinite(v), `${k} is ${v}`); else if (v && typeof v === "object" && depth < 4 && k !== "random") numbers(v, depth + 1); } };
  for (const seed of [1, 2, 3, 4]) {
    const p = alone(new Power(seed)), random = seeded(seed * 77), broke = new Set();
    for (let i = 0; i < 180 * 4; i++) {
      const c = every[(random() * every.length) | 0], id = keyOf(c.id, p.ctl);
      if (c.kind === "press") { const answer = p.act(c.id); assert(answer === true || refusals[answer], c.id + " " + answer); }
      else if (c.kind === "slide") p.set(c.id, c.range[0] + random() * (c.range[1] - c.range[0]));
      else if (c.kind === "dial") p.set(c.id, c.steps[(random() * c.steps.length) | 0]);
      else if (c.kind !== "read") p.ctl[id] = +(random() < 0.6);
      run(p, 0.25, () => {}, 1 / 20);
      if (p.wrecked && random() < 0.02) { broke.add(p.wrecked.what); p.mend(); }
      if (i % 40 === 0) {
        numbers({ b: p.boilers, e: p.engines, d: p.dynamos, s: p.shaft, o: p.board, m: p.main, f: p.feedWater, l: p.line.out, h: p.barn, c: p.ctl });
        for (const s of stations) for (const [a, b] of readings(p, s)) assert(!/NaN|undefined|Infinity/.test(a + b), `${s}: ${a} ${b}`);
      }
      assert(p.dynamos.every((d) => d.turns >= 0 && d.turns < 60) && p.board.volts >= 0 && p.board.volts < 2500);
    }
    p.mend();
    p.secure();
    p.line.short = null;
    until(p, `the crew has it again, seed ${seed}`, () => !p.wrecked && p.board.volts > 460 && p.line.running > 2 && p.ctl.feeder1 && p.ctl.feeder2, 1200, () => { if (p.wrecked) p.mend(); });
  }
});

// --------------------------------------------------------- Controls and words

await check("every control does something", () => {
  const plain = new Power();
  for (const c of every) {
    if (c.kind === "press") {
      const answer = new Power().act(c.id);
      assert(answer === true || (refusals[answer] && answer !== "unknown"), `${c.id} answers ${answer}`);
    } else if (c.kind !== "read") assert(keyOf(c.id, plain.ctl) in plain.ctl, c.id + " has no value");
    if (c.kind === "dial") assert(c.steps.includes(plain.ctl[c.id]), c.id);
  }
  // Two houses, one of which has the control moved.
  const look = (p) => [p.boilers, p.main, p.feedWater, p.pumps, p.engines, p.shaft, p.dynamos, p.board, p.barn, p.hose, p.lamps, p.line.wanted].map((x) => JSON.stringify(x)).join();
  for (const c of every) {
    if (["press", "read"].includes(c.kind) || c.apart) continue;
    const [still, moved] = [0, 1].map((k) => {
      const p = alone(calm(new Power())), key = keyOf(c.id, p.ctl);
      if (/^(wrist|bar)/.test(c.id)) { p.cold(); for (const b of p.boilers) p.ctl["steam" + b.n] = 1; Object.assign(p.ctl, { throttleN: 0.5, throttleS: 0.5 }); }
      if (c.id === "hose") p.ctl.fire = 1;
      if (k) p.set(c.id, c.kind === "dial" ? c.steps.find((v) => v !== p.ctl[key]) : c.kind === "slide" ? (p.ctl[key] > 0.5 ? 0.1 : 0.8) : 1 - p.ctl[key]);
      run(p, 3);
      return look(p);
    });
    assert(still !== moved, c.id + " changes nothing");
  }
  // The dials choose which machine is meant.
  const p = new Power();
  for (const id of choosers) assert(id in p.ctl);
  p.set("boiler", 4);
  p.set("feed", 0.9);
  assert(p.ctl.feed4 === 0.9 && p.get("feed") === 0.9);
  p.set("feed", 7);
  assert.equal(p.ctl.feed4, 1);
});
await check("words for everything", () => {
  const source = ["Works", "Electric", "SteamEngine", "BoilerSim"].map((f) => fs.readFileSync(new URL(`../src/power/power${f}.js`, import.meta.url), "utf8")).join("\n");
  const codes = new Set([...source.matchAll(/return "([a-zA-Z]+)";/g)].map((x) => x[1]));
  assert(codes.size > 18, codes.size + " codes");
  for (const c of codes) assert(refusals[c]?.length > 8, "no words for " + c);
  for (const c of every.filter((q) => q.kind === "read")) for (const p of [new Power(), (() => { const q = new Power(); q.cold(); return q; })()]) {
    const text = looks(p, c.id);
    assert(text.length > 12 && !/undefined|NaN|null/.test(text), `${c.id}: ${text}`);
  }
  const p = new Power(), told = new Set();
  for (const m of source.matchAll(/say\("([a-zA-Z]+)"/g)) told.add(m[1]);
  for (const type of told) for (const crew of [true, false]) {
    for (const k of stations) p.crew[k] = crew;
    if (type === "card") p.engines.north.card = { hp: 100, mep: 200 };
    const text = events(p, type, /runaway|knock|card/.test(type) ? "north" : type === "telephone" ? "well" : 1);
    assert(typeof text === "string" && !/undefined|NaN/.test(text), type);
  }
  // Advice and gauges at every place, with and without the crew, through an evening and a mess.
  const heard = new Set();
  const listen = (q) => {
    for (const s of stations) {
      const text = advice(q, s), call = alarm(q, s), gauges = readings(q, s);
      for (const t of [text, call]) assert(typeof t === "string" && !/undefined|NaN|null/.test(t) && t.length < 150, t);
      const key = text.match(/\((?:hold )?([^()]+)\)$/)?.[1];
      if (key && !/^\d$/.test(key)) assert(controlsAt(s).some((c) => c.keys.includes(key)), `${s} has no key ${key}: ${text}`);
      assert(gauges.length >= 4 && gauges.length <= 6, s);
      for (const [a, b] of gauges) assert(a && typeof b === "string" && b && !/undefined|NaN|Infinity/.test(b), `${s}: ${a} ${b}`);
      heard.add(text.replace(/\d+/g, "#"));
      if (call) heard.add(call);
    }
  };
  const q = new Power(3);
  for (let i = 0; i < 400; i++) { run(q, 0.5, () => {}, 1 / 10); listen(q); }
  const r = alone(new Power(3)), random = seeded(9);
  for (let i = 0; i < 700; i++) { const c = pick(every.filter((x) => !["press", "read"].includes(x.kind)), () => random()); r.set(c.id, c.kind === "dial" ? c.steps[(random() * c.steps.length) | 0] : random() * 2 - 0.6 > 0.5 ? 1 : 0); run(r, 0.5, () => {}, 1 / 10); if (r.wrecked && random() < 0.05) r.mend(); listen(r); }
  assert(heard.size > 30, heard.size + " different sentences");
  notes.push(`${heard.size} different sentences heard`);
  for (const text of [...Object.values(refusals), ...Object.values(wrecks).flat()]) assert(!/[–—]/.test(text));
  // The way of the bar, in the words of the lead: positive is toward the boilers.
  assert(/toward the boilers/.test(fs.readFileSync(new URL("../src/power/powerWords.js", import.meta.url), "utf8").match(/const pull = .*/)[0].split(":")[0]));
});
await check("the book", () => {
  const pages = powerBook.pages(), text = pages.map((x) => x.html).join("\n"), plain = text.replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, " ");
  assert(powerBook.key === "power" && powerBook.title && powerBook.cloth);
  assert(pages.length >= 15 && new Set(pages.map((x) => x.id)).size === pages.length && plain.length > 15000);
  assert(!/undefined|NaN|\[object|<!--/.test(text));
  for (const c of every) assert((text.includes(c.does) || text.includes(c.does.replace("south", "north"))), `${c.id} is not in the book`); // one sheet for both engines
  assert(/Sanborn/.test(text) && /Guessed/.test(text) && !/[–—]/.test(plain));
  for (const tag of ["p", "div", "table", "ol", "figure", "strong"]) assert.equal(text.split(new RegExp(`<${tag}[ >]`)).length, text.split(`</${tag}>`).length, tag);
});

// ------------------------------------------------------------ The same again

const state = (p) => JSON.stringify([p.boilers, p.engines, p.dynamos.map((d) => [d.theta, d.amps, d.flux]), p.shaft, p.line.out, p.barn, p.ctl]);
await check("the same result at any frame rate", () => {
  const runs = [30, 60, 144].map((fps) => { const p = new Power(); for (let i = 0; i < 50 * fps; i++) p.step(1 / fps); return p; });
  const most = max(...runs.map((p) => p.count));
  for (const p of runs) {
    while (p.count < most) p.tick(1 / 120); // one step more or less is a matter of rounding
    assert.equal(state(p), state(runs[0]));
  }
  const a = new Power();
  run(a, 30);
  a.fail("head", "north");
  run(a, 5);
  a.reset();
  assert.equal(state(a), state(new Power()), "and after a reset");
  a.step(9);
  assert(a.clock <= 0.26, "a long pause is not made up for");
  assert.notEqual(state(new Power(2)), state(new Power(3)), "every evening is another");
});
await check("the house is found at work, and has its shape", () => {
  const p = new Power(), has = (o, names, what) => { for (const n of names.split(" ")) assert(n in o, `${what} has no ${n}`); };
  assert(p.board.volts > 470 && p.lamps > 0.9 && p.busy && p.line.cars === 9 && p.engines.north.ratio > 0.95 && p.engines.south.ratio > 0.95 && p.clock === 0);
  assert.deepEqual(p.take(), []);
  assert(stations.every((k) => p.crew[k]));
  has(p, "ctl crew clock lamps flash wrecked boilers main feedWater pumps engines shaft dynamos board line barn hose order", "the house");
  for (const b of p.boilers) has(b, "n pressure water fire coal clinker door shine popped blowing shovel rake stack", "a boiler");
  for (const q of p.pumps) has(q, "n phase rate primed", "a pump");
  for (const e of Object.values(p.engines)) has(e, "side theta turns ratio chest beat cut wrist governor pots hook cocks oil hot water knocking bar wrecked card", "an engine");
  has(p.shaft, "north south joined coupling hot belts", "the shaft");
  for (const d of p.dynamos) has(d, "n pulley theta turns clutch slipping volts amps field rocker spark black heat hot oil on tripped motoring", "a dynamo");
  has(p.board, "volts amps ground feeders", "the board");
  has(p.line, "cars wanted running", "the line");
  has(p.barn, "north south cars ringing gong", "the barn");
  for (const c of p.barn.cars) has(c, "no track s", "a car");
  has(p.order, "text done", "the order");
  assert(Object.values(manifold).every((id) => id in p.ctl) && RATED === 124);
});
await check("it costs little", () => {
  const p = new Power(), from = performance.now();
  for (let i = 0; i < 60 * 60; i++) p.step(1 / 60);
  const each = (performance.now() - from) / 3600;
  notes.push(`${(each * 1000).toFixed(0)} microseconds a frame`);
  assert(each < 0.3, each + " ms a frame");
});

if (process.argv.includes("-v")) console.log(notes.join("\n"));
for (const [name, e] of failures) console.error(`\n✗ ${name}\n${e.message}\n${(e.stack ?? "").split("\n").filter((l) => /\.m?js:/.test(l)).slice(0, 4).join("\n")}`);
console.log(`\n${count - failures.length} of ${count} checks of the power house passed in ${((performance.now() - began) / 1000).toFixed(1)} s`);
process.exit(failures.length ? 1 : 0);
