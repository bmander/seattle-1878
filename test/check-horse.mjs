// Tests of the horse cars: two horses that can only pull, the car that comes after them,
// each way of going wrong, the voice, the platform and the rule book.
//   node test/check-horse.mjs [word of a check] [-v]
import assert from "node:assert/strict";
import { cars, lines, routeOn } from "./streetcar-routes.mjs";
import { HorseCar, LEAD, PACES, ROUND, controls, words, wrecks } from "../src/streetcars/horse.js";
import { HorseVoice, quiet } from "../src/streetcars/horseVoice.js";
import { fit, listen, strikesFor } from "../src/streetcars/horseSound.js";
import { Route } from "../src/streetcars/route.js";
import { carSpec } from "../src/streetcars/specs.js";
import { shift } from "../src/machinery/seat.js";
import { randomSeries } from "../src/evening.js";
import { check, finish, near, notes } from "./kit/check.mjs";
import { db, ear } from "./kit/sound.mjs";
import "./kit/page.mjs";

const { abs, ceil, floor, max, min } = Math;
const line = lines.find((l) => l.kind === "horse"), records = cars.filter((c) => c.line === line.id);
const specs = records.map((r) => carSpec(line, r)), route = routeOn(line.id, 1887);
const slope = (grade, long = 1200) => new Route(Array.from({ length: long / 2 + 1 }, (_, i) => [i * 2, 0, i * 2 * grade]), { id: "slope" });
const put = (spec, road, s, way = 1) => { const c = new HorseCar(spec, road); c.place(s, way); return c; };
const roll = (c, u) => { c.v = u * c.way; c.gait = u; c.ctl.brake = 0; return c; };
function run(c, seconds, hand = () => {}, dt = 1 / 30) {
  const seen = {};
  for (let i = 0; i < seconds / dt; i++) {
    if (hand(c.ctl, i * dt, c) === true) break;
    c.step(dt);
    for (const [type] of c.take()) seen[type] = (seen[type] ?? 0) + 1;
  }
  return seen;
}

// ---------------------------------------------------------------- On the road

await check("every horse car of the records can be driven", () => {
  assert.equal(records.length, 4);
  for (const [i, spec] of specs.entries()) {
    near(spec.length, spec.cars[0].long + LEAD, 1e-9, "the horses count with the length");
    const { s, off } = route.nearest(...records[i].at);
    assert(off < 2, `${spec.id} stands ${off.toFixed(1)} m from its track`);
    const c = put(spec, route, max(spec.length + 1, min(route.length - 1, s)));
    run(c, 20, (k, t) => { if (!t) c.work("up"); k.brake = max(0, 1 - t); });
    assert(c.travelled > 5 && !c.wrecked, `${spec.id} went ${c.travelled.toFixed(1)} m`);
  }
});

await check("the crew takes them from end to end and back", () => {
  for (const spec of specs.slice(0, 3)) {
    const c = put(spec, route, spec.length + 1);
    for (const trip of [1, 2]) {
      let slack = 0, back = 0, wind = 1;
      const from = c.travelled, seen = run(c, 1500, (k, t) => {
        c.crew(1 / 30);
        [slack, back, wind] = [max(slack, c.slack), min(back, c.onward), min(wind, c.wind)];
        return t > 8 && !c.v && c.room < 3;
      });
      assert(!c.wrecked && !seen.bump && !seen.blown && !seen.stuck, `${spec.id}: ${c.wrecked} ${JSON.stringify(seen)} at ${c.s.toFixed(0)} m`);
      assert(c.room < 3 && slack < 0.7 && back > -0.5, `${spec.id}, trip ${trip}: at ${c.s.toFixed(0)} m, slack ${slack.toFixed(2)}, back ${back.toFixed(2)}`);
      near(c.travelled - from, route.length - spec.length, 8, "travels");
      notes.push(`${spec.id} trip ${trip}: ${(c.clock / 60).toFixed(1)} min, slack ${slack.toFixed(2)}, wind down to ${wind.toFixed(2)}`);
      if (trip === 1) { run(c, 3, (k) => { k.brake = 1; }); assert.equal(c.reverse(), undefined); run(c, ROUND + 1); assert(c.way === -1 && !c.swing); }
    }
  }
});

await check("the car stays where it is while they are led round", () => {
  for (const way of [1, -1]) {
    const c = put(specs[0], slope(0), 600, way), middle = () => c.s - (c.way * (c.length + LEAD)) / 2, was = middle();
    assert.equal(c.reverse(), undefined);
    near(middle(), was, 1e-9, "the middle of the car");
    assert.equal(c.work("up"), "They are not hitched yet.");
    assert.equal(c.reverse(), "They are still going round.");
    run(c, ROUND + 0.5);
    assert.equal(c.work("up"), "");
    run(c, 8, (k) => { k.brake = 0; });
    assert(c.v * -way > 1, "goes the other way");
    assert.equal(c.reverse(), "Only at a stand.");
  }
  const tight = put(specs[0], slope(0), specs[0].length + 1);
  assert.match(tight.reverse(), /no room/);
});

// ---------------------------------------------------------------- What horses can do

await check("a walk, a trot and a stand", () => {
  for (const spec of specs) {
    const c = put(spec, slope(0), 100);
    run(c, 12, (k, t) => { if (!t) c.work("up"); k.brake = 0; });
    near(c.v, PACES[1], 0.05, "a walk");
    c.work("up");
    run(c, 12);
    near(c.v, PACES[2], 0.05, "a trot");
    c.work("up");
    run(c, 5);
    near(c.v, PACES[2], 0.05, "no more than a trot");
    c.work("whoa");
    run(c, 25);
    near(c.gait, PACES[1], 0.1, "a walk again");
    c.work("whoa");
    run(c, 6, (k, t) => { k.brake = min(0.6, t * 0.6); });
    assert(!c.v && !c.gait && !c.wrecked);
  }
});

await check("horses pull and never hold back", () => {
  // Drawn in without the brake on a fall, the car runs up on them.
  const c = put(specs[0], slope(-0.05), 200);
  run(c, 6, (k, t) => { if (!t) c.work("up"); k.brake = 0; });
  assert(c.v > PACES[1] + 0.3 && c.slack > 0.2 && c.trace === 0, `goes ${c.v.toFixed(2)} m/s with slack ${c.slack.toFixed(2)}`);
  c.work("whoa");
  run(c, 60);
  assert.equal(c.wrecked, "heels");
  // With the brake at work she goes down at a walk.
  const d = put(specs[0], slope(-0.05), 200);
  run(d, 60, () => d.crew(1 / 30));
  assert(!d.wrecked && d.travelled > 80 && d.slack < 0.6, `${d.wrecked}, ${d.travelled.toFixed(0)} m`);
  // A pull is never below nothing.
  const e = put(specs[0], route, 100);
  run(e, 300, () => { e.crew(1 / 30); assert(e.trace >= 0 && e.pull >= 0 && e.slack >= 0); });
});

await check("a hill takes their breath and rest gives it back", () => {
  const c = put(specs[0], slope(0.09), 60);
  let blown = 0;
  run(c, 400, (k, t) => { if (!t) c.work("up"); k.brake = max(0, 1 - t); if (c.blown) { blown = t; return true; } });
  assert(blown > 30 && blown < 200, `blown after ${blown.toFixed(0)} s`);
  assert.match(c.work("up"), /blown/);
  run(c, 40, (k) => { k.brake = 1; });
  assert(!c.v && !c.blown && c.wind > 0.9, `wind ${c.wind.toFixed(2)}`);
  // On the level they trot all day.
  const d = put(specs[0], slope(0, 6000), 60);
  run(d, 1500, (k, t) => { if (t < 0.1) d.work("up"); k.brake = 0; });
  assert(d.wind > 0.95 && !d.blown);
  // Without the brake a hill draws her back.
  const e = put(specs[0], slope(0.08), 300);
  run(e, 3, (k) => { k.brake = 0; });
  assert(e.v < -0.5 || e.trace > 0, "she rolls or they hold her");
});

await check("they do not stir a car with the brake on", () => {
  const c = put(specs[0], slope(0.02), 100), seen = run(c, 12, (k, t) => { if (!t) c.work("up"); });
  assert(seen.stuck === 1 && !c.travelled && !c.pace);
});

await check("horses stop before what stands ahead", () => {
  const c = put(specs[0], slope(0), 100);
  c.bounds = [0, 160];
  run(c, 60, (k, t) => { if (t < 0.1) c.work("up"); k.brake = c.room < 12 ? 0.4 : 0; });
  assert(!c.wrecked && !c.v && c.room > 0.3 && c.room < 4, `stands ${c.room.toFixed(1)} m before it`);
});

// ---------------------------------------------------------------- What goes wrong

await check("each wreck can happen", () => {
  assert.deepEqual(Object.keys(wrecks).sort(), ["block", "heels", "track"]);
  for (const text of Object.values(wrecks)) assert(text.length === 2 && text[0].length > 5 && text[1].length > 40);
  for (const spec of specs) {
    const down = put(spec, slope(-0.08), 1100), away = roll(put(spec, route, 82), 5);
    const ways = { track: [away, 20, () => { away.v = max(away.v, 4.8); }], block: [roll(down, 5), 60, () => { down.slack = 0; }], heels: [roll(put(spec, slope(-0.06), 200), 3), 60] };
    for (const [why, [c, seconds, hand]] of Object.entries(ways)) {
      run(c, seconds, () => { hand?.(); return !!c.wrecked; });
      assert.equal(c.wrecked, why, `${spec.key} should end as ${why}, at ${c.s.toFixed(0)} m with ${c.v.toFixed(2)} m/s`);
      run(c, 1);
      assert.equal(c.reverse(), "She will not go anywhere.");
      c.place(300, 1);
      assert(!c.wrecked && !c.v && c.ctl.brake === 1, "begins again");
    }
  }
});

await check("mashing the handles", () => {
  const random = randomSeries(1884), met = {};
  for (const spec of specs) {
    const c = put(spec, route, spec.length + 100);
    for (let i = 0; i < 400; i++) {
      const list = controls(spec).filter((q) => !q.head), q = list[floor(random() * list.length)];
      if (q.kind === "press") assert.equal(typeof c.work(q.id), "string");
      else c.ctl[q.id] = q.kind === "slide" ? random() : typeof c.ctl[q.id] === "number" ? +(random() < 0.5) : random() < 0.5;
      const seen = run(c, random() * 9, () => {}, [1 / 60, 1 / 20, 1 / 7][i % 3]);
      for (const k in seen) met[k] = (met[k] ?? 0) + seen[k];
      for (const k of ["s", "v", "gait", "slack", "pull", "trace", "wind", "theta", "lean"]) assert(Number.isFinite(c[k]), `${k} is ${c[k]}`);
      assert(c.s <= route.length + 0.01 && c.rear >= -0.01 && c.s >= -0.01 && c.rear <= route.length + 0.01, `${c.s} is past an end`);
      assert(typeof c.advice() === "string" && c.gauges().every((g) => g.length === 3 && !/NaN|undefined/.test(g[2])));
      for (const q2 of controls(spec)) if (q2.id in c.ctl) assert.equal(typeof words(c, q2, c.ctl[q2.id]), "string");
      if (c.wrecked) { met[c.wrecked] = (met[c.wrecked] ?? 0) + 1; c.place(spec.length + 60 + random() * 600, random() < 0.5 ? 1 : -1); }
    }
    c.secure();
    run(c, 60);
    assert(!c.v, "stops when it is left");
  }
  notes.push("mashing: " + JSON.stringify(met));
});

// ---------------------------------------------------------------- The voice

const rate = 48000, { rms, peak } = ear(rate);
function sound(seconds, state) {
  const v = new HorseVoice(rate, fit(specs[0])), block = 128, n = ceil((rate * seconds) / block) * block;
  const out = [0, 1, 2, 3].map(() => new Float32Array(n)), part = out.map(() => new Float32Array(block));
  for (let i = 0; i < n; i += block) {
    if (i % (block * 6) === 0) v.set({ ...quiet(), ...state(i / rate, v) });
    v.render(...part);
    part.forEach((x, k) => out[k].set(x, i));
  }
  return out;
}
const blows = ["hoof", "jingle", "snort", "lines", "gong", "pawl", "switch", "clank", "crash"];

await check("loud and quiet", () => {
  const all = Object.fromEntries(Object.keys(quiet()).map((k) => [k, 1]));
  sound(1.4, (now, v) => { if (!v.struck) blows.forEach((name, i) => v.strike(name, 1, i * 0.1)); v.struck = true; return { ...all, speed: 4, bend: 0.1 }; }).forEach((x, k) => {
    assert(x.every(Number.isFinite) && peak(x) <= 1 && rms(x) > 0.003 && rms(x) < 0.7, `output ${k}: ${db(rms(x))} dB, peak ${peak(x)}`);
  });
  sound(1, () => ({})).forEach((x, k) => assert(peak(x) < 0.002, `output ${k} hums at a stand: ${peak(x)}`));
  const [team] = sound(1, (now, v) => { if (!v.struck) v.strike("hoof", 0.9, 0.3); v.struck = true; return {}; });
  assert(peak(team.subarray(0, 0.29 * rate)) < 1e-3 && rms(team, 0.3, 0.4) > 0.01 && rms(team, 0.8, 1) < 0.003, "a hoof is a short blow");
});

await check("the ear hears the machine", () => {
  for (const type of ["gong", "lines", "jerk", "blown", "stuck", "round", "hitched", "bump"]) {
    const list = strikesFor(type, 0.5);
    assert(list.length && list.every(([name, level, wait]) => blows.includes(name) && level > 0 && wait >= 0), type);
  }
  for (const why of Object.keys(wrecks)) assert(strikesFor("wreck", why).length && strikesFor("wreck", why).every(([name]) => blows.includes(name)), why);
  const c = put(specs[0], slope(0), 100);
  assert.deepEqual(Object.keys(listen(c)).sort(), Object.keys(quiet()).sort());
  assert.equal(new Set(specs.map((s) => fit(s).gong)).size, specs.length, "each gong has its own note");
});

// ---------------------------------------------------------------- The platform

const { buildHorse, round } = await import("../src/streetcars/horseModel.js");
const triangles = (group) => { let n = 0; group.traverseVisible((m) => { if (m.geometry) n += (m.geometry.index ?? m.geometry.attributes.position).count / 3; }); return n; };

await check("controls and platform", () => {
  const taken = ["w", "a", "s", "d", "h", "f", "0", "1", "2", "3", "4", "5", "6", "7", "8"];
  for (const spec of specs) {
    const list = controls(spec), m = buildHorse(spec), keys = list.flatMap((c) => c.keys);
    assert.equal(new Set(keys).size, keys.length, "keys are unique");
    for (const key of keys) assert(!taken.includes(key.toLowerCase()), key + " is taken");
    assert.deepEqual(list.filter((c) => !c.apart).map((c) => c.id).sort(), m.grabs.map((g) => g.name).sort(), "a handle for each control");
    const c = put(spec, route, 300);
    for (const part of list) if (part.kind !== "press") assert(part.id in c.ctl, part.id);
    m.show(c, 0, 1 / 30);
    const far = triangles(m.group);
    let steps = 0;
    while (m.detail(true)) assert(++steps < 9, "detail comes to an end");
    const close = triangles(m.group);
    assert(far < 16000 && close > far && close < 30000, `${spec.key}: ${far} triangles afar and ${close} near by`);
    notes.push(`${spec.key}: ${far} triangles afar, ${close} near by`);
    // Somebody on the platform stays on it.
    for (const way of [[1, 0], [-1, 0], [0, -1], [0, 1]]) {
      let seat = [...m.cab.eye];
      for (let i = 0; i < 300; i++) seat = shift(seat, way, 0, 1 / 30, m.cab);
      assert(seat[0] > spec.cars[0].long / 2 - 0.9 - 0.1 && seat[0] < spec.cars[0].long / 2 && abs(seat[1]) < spec.cars[0].wide / 2 + 0.35, `${way}: ${seat}`);
    }
    m.dispose();
  }
});

await check("the horses stand on the road before their car", () => {
  for (const spec of specs) for (const way of [1, -1]) {
    const m = buildHorse(spec), c = put(spec, route, 500, way), team = [];
    m.group.traverse((o) => { if (o.type === "Group" && o.children.length > 8 && o.children.every((x) => x.name === "team")) team.push(o); });
    assert.equal(team.length, 2);
    run(c, 40, (k, t) => {
      c.crew(1 / 30);
      m.show(c, t, 1 / 30);
      for (const horse of team) {
        const p = route.rail(c.s - way * (1.55 + c.slack), way);
        assert(Math.hypot(horse.position.x - p[0], -horse.position.z - p[1]) < 0.7, "a horse beside the track");
        near(horse.position.y, p[2], 0.05, "on the ground");
      }
    });
    assert(c.travelled > 20);
    assert(m.falls.length > 0 && m.falls.length < 12, "hooves fall");
  }
  // Nobody is led through the car.
  for (const spec of specs) for (let k = 0; k <= 1; k += 0.01) {
    const { long, wide } = spec.cars[0], [s, l] = round(k, long / 2);
    assert(abs(s) > long / 2 + 1.1 || l > wide / 2 + 0.8, `${k.toFixed(2)}: ${s.toFixed(1)}, ${l.toFixed(1)}`);
  }
});

await check("the rule book", async () => {
  const { climb, pages, pullUp } = await import("../src/streetcars/horseBook.js");
  for (const spec of specs.slice(0, 3)) {
    const list = pages(spec, route), all = JSON.stringify(list);
    assert(all.length > 5000 && !/NaN|undefined|Infinity/.test(all), "the book is whole");
    for (const { name } of controls(spec)) assert(all.includes(name), name);
    const level = pullUp(spec, PACES[1]), fall = pullUp(spec, PACES[2], -0.05);
    assert(level > 0.5 && level < 6 && fall > level && fall < 30, `${level.toFixed(1)} m, ${fall.toFixed(1)} m`);
    assert(climb(spec, 0.09).far < 400 && climb(spec, 0).far === Infinity);
  }
});

finish("Horse cars");
