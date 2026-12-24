// Tests of the electric street cars: the machine on the real grades of its lines, each
// way of going wrong, the voice, the platform and the rule book.
//   node test/check-electric.mjs [word of a check] [-v]
import { floorAt, shift } from "../src/machinery/seat.js";
import assert from "node:assert/strict";
import * as T from "three";
import { cars, lines, routeOn } from "./streetcar-routes.mjs";
import { ElectricCar, POINTS, controls, words, wrecks } from "../src/streetcars/electric.js";
import { ElectricVoice, quiet } from "../src/streetcars/electricVoice.js";
import { clicks, fit, listen, strikesFor } from "../src/streetcars/electricSound.js";
import { Route } from "../src/streetcars/route.js";
import { carSpec } from "../src/streetcars/specs.js";
import { streetcars } from "../src/later/fleet/streetcars.js";
import { randomSeries } from "../src/evening.js";
import { alive } from "../src/time.js";

const { PI, abs, ceil, cos, floor, max, min, sin, sqrt } = Math;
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
const near = (a, b, far, what) => assert(abs(a - b) <= far, `${what}: ${a} is not within ${far} of ${b}`);

// One car of each build, as the records have it, or as they may have it one day.
const electric = lines.filter((l) => l.kind === "electric"), names = Object.keys(streetcars).filter((k) => k.startsWith("electric"));
const specs = names.map((name) => {
  const record = cars.find((c) => c.cars[0] === name) ?? { id: "C-" + name, line: electric[0].id, cars: [name], start: 1890, spec: {} };
  return carSpec(electric.find((l) => l.id === record.line) ?? electric[0], record);
});
const YEARS = [1889.3, 1890.95, 1893.2];
const routes = electric.flatMap((line) => YEARS.map((year) => ({ line, year, route: routeOn(line.id, year) }))).filter((r) => r.route);
// A build as it runs on some line, with the wire and the power house of that line.
const on = (line, spec) => carSpec(line, spec.record);
const slope = (grade, long = 1200) => new Route(Array.from({ length: long / 2 + 1 }, (_, i) => [i * 2, 0, i * 2 * grade]), { id: "slope" });
const put = (spec, route, s, way = 1) => { const c = new ElectricCar(spec, route); c.place(s, way); return c; };
const roll = (c, u) => { c.v = u * c.way; c.rim = u; c.ctl.brake = 0; return c; };
const still = (c) => c.v === 0 && c.rim === 0;

// Runs the machine for some seconds with a hand on the controls. Returns what it told.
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

await check("there are lines and builds to test", () => {
  assert(routes.length > 0 && specs.length >= 3);
  notes.push(...routes.map(({ line, year, route }) => { let g = 0; for (let s = 8; s < route.length - 8; s += 2) g = max(g, abs(route.grade(s, 3))); return `${line.id} ${year}: ${route.length.toFixed(0)} m, steepest ${(g * 100).toFixed(1)}%`; }));
});

// The crew takes every build from end to end and back, changing ends as it should.
await check("the crew runs the lines", () => {
  for (const { line, year, route } of routes) for (const spec of specs) {
    const c = put(on(line, spec), route, route.loop ? 0 : spec.length + 1), what = `${spec.key} on ${line.id} in ${year}`;
    let low = 999, hot = 0, fast = 0, back = 0, top = 0;
    for (const trip of [1, 2]) {
      const from = c.travelled, seen = run(c, route.length, (k, t) => {
        c.crew(1 / 30);
        low = min(low, c.live ? c.volts : 999);
        hot = max(hot, c.rheostat);
        fast = max(fast, abs(c.v));
        back = min(back, c.onward);
        top = max(top, c.draw);
        return t > 8 && !c.v && c.room < 1.5;
      });
      assert(!c.wrecked && !seen.dewire && !seen.fuse && !seen.bump, `${what}: ${c.wrecked} ${JSON.stringify(seen)} at ${c.s.toFixed(0)} m`);
      if (route.loop) continue;
      assert(still(c) && c.room < 1.5, `${what}, trip ${trip}: stands at ${c.s.toFixed(0)} of ${route.length.toFixed(0)} m, going ${c.v.toFixed(2)}`);
      near(c.travelled - from, route.length - spec.length, 6, what + " travels");
      if (trip === 1) { assert.equal(c.reverse(), undefined); run(c, 9); assert(c.way === -1 && c.pole === "wire" && !c.swing); }
    }
    assert(back > -0.4, `${what} rolls back at ${back}`);
    assert(fast > 3 && fast < 6, `${what} reaches ${fast} m/s`);
    // Three tenths of the pressure may be lost on the way to the far end of a long line.
    assert(low > (route.length < 3000 ? 440 : 350) && hot < 300 && c.motor < 60, `${what}: ${low} volts, rheostat ${hot}, motor ${c.motor}`);
    notes.push(`${what}: at most ${fast.toFixed(1)} m/s, ${top.toFixed(0)} A, at least ${low.toFixed(0)} V, rheostat ${hot.toFixed(0)}°`);
  }
});

// The crew halts where it is told to, and stops for good when the handles are let go.
await check("the crew stops at a place", () => {
  for (const spec of specs) for (const { route } of routes.slice(0, 2)) for (let s = 60; s < route.length - 80; s += 110) {
    const c = put(spec, route, s), goal = s + 45;
    run(c, 90, (k, t) => { c.crew(1 / 30, { stop: goal - c.s }); return t > 5 && !c.v && goal - c.s < 3; });
    assert(still(c) && goal - c.s > -0.3 && goal - c.s < 3, `${spec.key} stands ${(goal - c.s).toFixed(2)} m before the place at ${s}`);
    c.secure();
    const at = c.s;
    run(c, 20);
    assert(c.s === at && !c.busy, `${spec.key} stays where it is left at ${s}`);
  }
});

// From a stop on every slope that she can climb, also where the hill almost starts her.
await check("the crew gets away on every slope", () => {
  for (const spec of specs) for (let grade = -0.14; grade < 0.121; grade += 0.004) for (const v of [1, -1]) {
    const c = put(spec, slope(grade * v), 600, v), from = c.s;
    run(c, 25, () => { c.crew(1 / 30, { stop: 300 }); });
    assert(v * (c.s - from) > 20 && !c.wrecked, `${spec.key} on ${(grade * 100).toFixed(1)}%: came ${(v * (c.s - from)).toFixed(1)} m in 25 s`);
  }
});

// By hand on the steepest places of the real road, up and down: hold, start, stop.
await check("starts and stops on the steepest grades", () => {
  for (const { line, year, route } of routes) {
    const steep = [[0, 0], [0, 0]];
    for (let s = 25; s < route.length - 25; s += 1) { const g = route.grade(s, 4); if (g > steep[0][0]) steep[0] = [g, s]; if (g < steep[1][0]) steep[1] = [g, s]; }
    for (const [, s] of steep) for (const spec of specs) for (const way of [1, -1]) {
      const c = put(on(line, spec), route, s + (way * spec.length) / 2, way), g = c.grade, what = `${spec.key} on ${line.id} in ${year} at ${s} m, grade ${(g * 100).toFixed(1)}%`;
      const at = c.s;
      run(c, 20);
      assert.equal(c.s, at, what + ": the brake holds");
      let back = 0;
      run(c, 14, (k, t) => {
        k.handle = g > 0.02 ? min(7, 3 + max(0, t - 2)) : g < -0.02 ? 0 : min(5, 1 + t);
        k.sand = g > 0.08;
        k.brake = max(0, (-c.grade - 0.02) * 3, 1 - max(0, t - 0.8) * 1.2); // less as the hill eases
        back = min(back, c.onward);
        return c.onward > 1.8;
      });
      assert(c.onward > 0.8 && !c.wrecked && back > -0.15, `${what}: starts at ${c.onward.toFixed(2)} m/s after rolling back at ${back.toFixed(2)}`);
      const from = c.s;
      run(c, 30, (k) => { k.handle = 0; k.sand = true; k.brake = min(1, k.brake + 1 / 40); return !c.v; });
      assert(still(c) && abs(c.s - from) < 9, `${what}: stops within ${abs(c.s - from).toFixed(1)} m`);
      const rest = c.s;
      run(c, 10);
      assert.equal(c.s, rest, what + ": stays");
    }
  }
});

// Greater speed with each point, less on a hill, and more at the loop on the level only.
await check("points and speed", () => {
  for (const spec of specs) {
    const speed = (point, grade) => { const c = put(spec, slope(grade, 1600), 50); c.ctl.sand = true; run(c, 70, (k, t) => { k.handle = min(point, 1 + t); k.brake = 0; if (c.s > 1500) c.s = 60; }); return c.v; };
    const level = [1, 4, 6, 8, 9].map((p) => speed(p, 0)), hill = [6, 8].map((p) => speed(p, 0.1));
    for (let i = 1; i < level.length; i++) assert(level[i] > level[i - 1] + 0.05, `${spec.key}: ${level}`);
    assert(hill[1] > hill[0] && hill[1] < 0.75 * level[3] && hill[1] > 2, `${spec.key} climbs at ${hill}`);
    assert(level[3] > 5 && level[4] < 10, `${spec.key} runs at ${level}`);
    // The lamps sink as the car draws, and further from the power house.
    const near1 = put(spec, slope(0), 600), far = put(spec, slope(0), 600);
    near1.feed = 600;
    far.feed = 1700;
    near1.ctl.handle = far.ctl.handle = 2;
    run(near1, 3), run(far, 3);
    assert(far.volts < near1.volts - 5 && far.light < near1.light, `${far.volts} volts far out, ${near1.volts} near`);
  }
});

// ---------------------------------------------------------------- Going wrong

await check("wheels spin and slide, and sand helps", () => {
  for (const spec of specs) {
    const steep = (sand) => { const c = put(spec, slope(0.14), 200); let slip = 0; run(c, 25, (k, t) => { k.handle = min(8, 3 + t * 2); k.sand = sand; k.brake = max(0, 1 - t); slip += c.slipping; }); return [c.s - 200, slip]; };
    const [dry, bad] = steep(false), [good, few] = steep(true);
    assert(bad > 20 && few < bad && good > dry + 3, `${spec.key} up 14%: ${dry.toFixed(1)} m without sand, ${good.toFixed(1)} with, slipping ${bad} and ${few}`);
    const stop = (s, sand) => { const c = roll(put(spec, slope(-0.1), s), 4); let slid = 0; run(c, 60, (k, t) => { k.sand = sand; k.brake = min(1, t * 0.8); slid += c.slipping; return t > 1 && !c.v; }); return [c.s - s, slid]; };
    const spots = [200, 260, 320, 380, 440].map((s) => [stop(s, false), stop(s, true)]);
    assert(spots.some(([[a, n], [b]]) => n > 10 && a > b * 1.5), `${spec.key} never slides: ${JSON.stringify(spots)}`);
    assert(spots.every(([, [b, n]]) => !n && b < 13), `${spec.key} slides on sand: ${JSON.stringify(spots)}`);
  }
});

await check("the fuse blows and is replaced", () => {
  for (const spec of specs) {
    const c = put(spec, slope(0.05), 200);
    let seen = run(c, 20, (k) => { k.handle = 8; return c.blown; });
    assert(c.blown && seen.fuse === 1 && c.draw === 0, spec.key + " pulls against the brake");
    run(c, 1, (k) => { k.handle = 0; });
    assert(c.light > 0.5, "the lamps burn on");
    assert.match(c.advice(), /hood switch/);
    seen = run(c, 1, (k, t) => { if (!t) k.fuse = true; });
    assert(c.blown && seen.say, "not with the switch closed");
    c.ctl.breaker = false;
    c.ctl.fuse = true;
    seen = run(c, 8);
    assert(!c.blown && seen.fitted === 1);
    c.ctl.handle = 3;
    run(c, 2);
    assert.equal(c.draw, 0, "open switch");
    c.ctl.breaker = true;
    run(c, 2);
    assert(c.draw > 10, "current again");
    // The crew mends it too, and goes on.
    const d = put(spec, slope(0), 100);
    d.blown = true;
    run(d, 40, () => d.crew(1 / 30));
    assert(!d.blown && d.ctl.breaker && d.v > 2, spec.key + ": the crew puts in a fuse");
  }
});

await check("the trolley leaves the wire and is put back", () => {
  const curve = Array.from({ length: 200 }, (_, i) => { const a = max(0, min(PI, (i * 1 - 60) / 14)), on = max(0, i - 60 - PI * 14); return i < 60 ? [i, 0, 0] : [60 + 14 * sin(a) - on, 14 - 14 * cos(a), 0]; });
  for (const spec of specs) {
    const bend = new Route(curve, { id: "curve" });
    for (const [u, pole] of [[2.5, "wire"], [5, "wild"]]) {
      const c = roll(put(spec, bend, 50), u);
      c.ctl.handle = 1;
      const seen = run(c, 60, () => { c.v = c.rim = u; return c.s > 100 || c.pole === "wild"; });
      assert(c.pole === pole && !c.wrecked, `${spec.key} at ${u} m/s round 14 m: ${c.pole}, ${c.wrecked}`);
      if (pole === "wire") continue;
      assert(seen.dewire === 1 && c.light === 0 && c.draw === 0);
      c.ctl.pole = true;
      run(c, 0.2);
      assert(c.pole === "wild" && !c.ctl.pole, "nobody finds the wire on the run");
      run(c, 30, (k) => { k.handle = 0; k.brake = min(1, k.brake + 0.03); return !c.v; });
      c.ctl.pole = true;
      const back = run(c, 5);
      assert(c.pole === "wire" && back.wheel === 1 && c.light > 0.5, spec.key + ": the wheel is on the wire");
    }
    // Pulled down by hand, and pushed ahead of the car.
    const c = put(spec, slope(0), 300);
    c.ctl.pole = false;
    run(c, 2);
    assert(c.pole === "hook" && c.light === 0);
    c.ctl.pole = true;
    run(c, 4);
    assert.equal(c.pole, "wire");
    const d = put(spec, slope(0), 600);
    run(d, 40, (k, t) => { k.reverse = -1; k.handle = min(8, 1 + t); k.brake = 0; return d.pole === "wild"; });
    assert(d.pole === "wild" && d.v < -1.6, spec.key + " backs until the trolley jumps");
  }
});

await check("the conductor sees what stands ahead", () => {
  for (const [ahead, still, moving] of [["end", /Change ends/, /road ends/], ["car", /car stands ahead/, /car stands in/], ["walker", /gong/, /Somebody/]]) {
    const c = put(specs[0], slope(0), 500);
    Object.assign(c, { ahead, bounds: [0, 501] });
    assert.match(c.advice(), still);
    c.bounds = [0, 510];
    assert.match(roll(c, 3).advice(), moving);
  }
});

await check("each wreck can happen", () => {
  assert.deepEqual(Object.keys(wrecks).sort(), ["block", "motor", "rheostat", "track"]);
  for (const text of Object.values(wrecks)) assert(text.length === 2 && text[0].length > 5 && text[1].length > 40);
  const corner = new Route([...Array.from({ length: 80 }, (_, i) => [i * 2, 0, 0]), ...Array.from({ length: 12 }, (_, i) => { const a = i / 5.5; return [160 + 12 * sin(a), 12 - 12 * cos(a), 0]; }), ...Array.from({ length: 30 }, (_, i) => [160 + 12 * sin(2) + (i + 1) * 2 * cos(2), 12 - 12 * cos(2) + (i + 1) * 2 * sin(2), 0])], { id: "corner" });
  for (const spec of specs) {
    const ways = {
      track: [roll(put(spec, corner, 150), 8), 20],
      block: [roll(put(spec, slope(0), 1150), 5), 60],
      motor: [put(spec, slope(0.1), 300), 600, (k) => { k.handle = 3; k.brake = 1; }],
      rheostat: [put(spec, slope(0.13), 100), 1500, (k) => { k.handle = 2.6; k.brake = 0; k.sand = true; ways.rheostat[0].box = 1; }],
    };
    for (const [why, [c, seconds, hand]] of Object.entries(ways)) {
      let time = 0;
      const seen = run(c, seconds, (k, t) => { hand?.(k); time = t; if (why === "rheostat" && c.s > 1000) c.s = 200; return !!c.wrecked; });
      assert.equal(c.wrecked, why, `${spec.key} should end as ${why}, at ${c.s.toFixed(0)} m with ${c.v.toFixed(2)} m/s, motor ${c.motor.toFixed(0)}, rheostat ${c.rheostat.toFixed(0)}`);
      notes.push(`${spec.key} ends as ${why} after ${time.toFixed(0)} s`);
      run(c, 1);
      assert.equal(c.reverse(), "She will not go anywhere.");
      c.place(300, 1);
      assert(!c.wrecked && still(c) && c.motor === 18 && c.ctl.brake === 1, "begins again");
    }
  }
});

// Two motors on a dead line, with the switch reversed, are a brake of last resort.
await check("reversed motors stop her", () => {
  for (const spec of specs) for (const dead of [false, true]) {
    const free = roll(put(spec, slope(-0.06), 200), 3), c = roll(put(spec, slope(-0.06), 200), 3);
    run(free, 6);
    if (dead) c.ctl.breaker = false;
    let slow = 9;
    run(c, 6, (k) => { k.reverse = -1; k.handle = dead ? 1 : 2; slow = min(slow, c.v); });
    assert(slow < 0.7 && free.v > 4, `${spec.key} ${dead ? "without" : "with"} current: ${slow.toFixed(2)} against ${free.v.toFixed(2)} m/s`);
  }
});

// Whatever a visitor does, the numbers hold and she can be stopped.
await check("mashing the handles", () => {
  const random = randomSeries(1889), met = {};
  for (const spec of specs) for (const { route } of routes) {
    const c = put(spec, route, spec.length + 100);
    for (let i = 0; i < 160; i++) {
      const all = controls(spec).filter((q) => q.id in c.ctl), q = all[floor(random() * all.length)];
      c.ctl[q.id] = q.kind === "slide" ? q.range[0] + random() * (q.range[1] - q.range[0]) : typeof c.ctl[q.id] === "number" ? +(random() < 0.5) : random() < (["breaker", "pole"].includes(q.id) ? 0.8 : 0.4);
      const seen = run(c, random() * 9, () => {}, [1 / 60, 1 / 20, 1 / 7][i % 3]);
      for (const k in seen) met[k] = (met[k] ?? 0) + seen[k];
      for (const k of ["s", "v", "rim", "amps", "volts", "push", "motor", "rheostat", "theta", "light", "strain"]) assert(Number.isFinite(c[k]), `${k} is ${c[k]}`);
      assert(c.s <= route.length + 0.01 && c.rear >= -0.01 && c.s >= -0.01, `${c.s} is past an end`);
      assert(typeof c.advice() === "string" && c.gauges().every((g) => g.length === 3 && !/NaN|undefined/.test(g[2])));
      for (const q2 of controls(spec)) if (q2.id in c.ctl) assert(typeof words(c, q2, c.ctl[q2.id]) === "string");
      if (c.wrecked) { met[c.wrecked] = (met[c.wrecked] ?? 0) + 1; c.place(spec.length + 60 + random() * 600, random() < 0.5 ? 1 : -1); }
    }
    c.secure();
    run(c, 60);
    assert(still(c), "stops when she is left");
  }
  notes.push("mashing: " + JSON.stringify(met));
});

// ---------------------------------------------------------------- The voice

const rate = 48000;
// Four stretches of sound: wire, gear, platform and gong.
function sound(seconds, state, build = fit(specs[0])) {
  const v = new ElectricVoice(rate, build), block = 128, n = ceil((rate * seconds) / block) * block;
  const out = [0, 1, 2, 3].map(() => new Float32Array(n)), part = out.map(() => new Float32Array(block));
  for (let i = 0; i < n; i += block) {
    if (i % (block * 6) === 0) v.set({ ...quiet(), ...state(i / rate, v) });
    v.render(...part);
    part.forEach((x, k) => out[k].set(x, i));
  }
  return out;
}
const rms = (x, a = 0, b = x.length / rate) => { let e = 0; const i = floor(a * rate), j = floor(b * rate); for (let k = i; k < j; k++) e += x[k] ** 2; return sqrt(e / (j - i)); };
const peak = (x) => x.reduce((a, b) => max(a, abs(b)), 0), db = (x) => 20 * Math.log10(x + 1e-12);
const tone = (x, f, from = rate / 2, n = rate) => { let re = 0, im = 0; for (let k = 0; k < n; k++) { const w = (2 * PI * f * k) / rate; re += x[from + k] * cos(w); im += x[from + k] * sin(w); } return (2 * Math.hypot(re, im)) / n; };
const blows = ["gong", "notch", "pawl", "switch", "spark", "wheel", "clank", "fuse", "crash"];

await check("loud and quiet", () => {
  const all = Object.fromEntries(Object.keys(quiet()).map((k) => [k, 1]));
  for (const spec of specs) {
    const once = (v) => { if (!v.struck) blows.forEach((name, i) => v.strike(name, 1, i * 0.1)); v.struck = true; };
    sound(1.2, (now, v) => { once(v); return { ...all, speed: 8 * now, rim: 9 * now, load: 1.6, bend: 0.1 }; }, fit(spec)).forEach((x, k) => {
      assert(x.every(Number.isFinite) && peak(x) <= 1 && rms(x) > 0.004 && rms(x) < 0.7, `output ${k}: ${db(rms(x))} dB, peak ${peak(x)}`);
    });
    sound(1, () => ({ speed: 5, rim: 5, load: 1, wire: 1, draw: 0.6 }), fit(spec)).forEach((x, k) => assert(peak(x) < 0.95, `output ${k} reaches ${peak(x)} at work`));
    sound(1, () => ({ wire: 1 }), fit(spec)).forEach((x, k) => assert(peak(x) < 0.002, `output ${k} hums at a stand: ${peak(x)}`));
  }
});

// The note of the gears is that of their teeth, and climbs with the speed.
await check("gears rise with the speed", () => {
  for (const spec of specs) {
    const b = fit(spec), levels = [];
    for (const u of [2, 4]) {
      const [, gear] = sound(1.6, () => ({ speed: u, rim: u, load: 1, wire: 1 }), b), f = (u * b.gears * 14) / (2 * PI * b.radius);
      const at = tone(gear, f), beside = max(tone(gear, f * 1.09), tone(gear, f * 0.91));
      assert(at > beside * 4, `${spec.key} at ${u} m/s: ${at} at ${f.toFixed(0)} Hz against ${beside}`);
      levels.push(rms(gear, 0.5));
    }
    assert(levels[1] > levels[0] * 1.2, `${spec.key}: ${levels}`);
    const [, rolling] = sound(1.6, () => ({ speed: 4, rim: 4, wire: 1 }), b);
    assert(rms(rolling, 0.5) < levels[1] * 0.8, "without current she is quieter");
  }
});

await check("gong and sparks", () => {
  for (const spec of specs) {
    const b = fit(spec), once = (name) => (now, v) => { if (!v.struck) v.strike(name, 1, 0.2); v.struck = true; return {}; };
    const [, , , gong] = sound(2.4, once("gong"), b);
    assert(peak(gong.subarray(0, 0.19 * rate)) < 1e-4, "silent before the stroke");
    const loudness = [0.2, 0.7, 1.2, 1.7].map((a) => db(rms(gong, a, a + 0.5)));
    assert(loudness[0] > -30 && loudness.every((x, i) => !i || x < loudness[i - 1] - 2), `the gong dies away: ${loudness}`);
    assert(tone(gong, b.gong, floor(0.3 * rate), rate / 2) > 0.01, "at its note");
    const [wire] = sound(1.4, once("spark"), b);
    assert(rms(wire, 0.2, 0.3) > 0.02 && rms(wire, 1, 1.4) < 0.002, "a spark is short");
  }
  assert.equal(new Set(cars.filter((c) => c.cars[0].startsWith("electric")).map((r) => fit(carSpec(electric[0], r)).gong)).size, cars.filter((c) => c.cars[0].startsWith("electric")).length, "each gong has its own note");
});

// What the machine tells has a sound of the voice, and its state is whole.
await check("the ear hears the machine", () => {
  for (const type of ["gong", "notch", "spark", "fuse", "fitted", "wheel", "hook", "dewire", "jerk", "bump"]) {
    const list = strikesFor(type, 0.5);
    assert(list.length && list.every(([name, level, wait]) => blows.includes(name) && level > 0 && wait >= 0), type);
  }
  for (const why of Object.keys(wrecks)) assert(strikesFor("wreck", why).every(([name]) => blows.includes(name)) && strikesFor("wreck", why).length, why);
  const c = put(specs[0], slope(0), 100), was = {};
  assert.deepEqual(Object.keys(listen(c)).sort(), Object.keys(quiet()).sort());
  let heard = clicks(c, was).length;
  run(c, 4, (k, t) => { c.crew(1 / 30); heard += clicks(c, was).length; assert(Object.values(listen(c)).every(Number.isFinite)); });
  assert.equal(heard, 0, "letting the brake off is quiet");
  c.ctl.brake = 1;
  assert(clicks(c, was).some(([name]) => name === "pawl"));
});

// ---------------------------------------------------------------- The platform

const pen = new Proxy({}, { get: (o, k) => o[k] ?? (() => new Proxy({ width: 10 }, { get: (m, n) => m[n] ?? (() => {}) })), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => pen }) };
const { buildElectric } = await import("../src/streetcars/electricModel.js");
const triangles = (group) => { let n = 0; group.traverseVisible((m) => { if (m.geometry) n += ((m.geometry.index ?? m.geometry.attributes.position).count / 3) * (m.count ?? 1); }); return n; };

// On foot from one platform to the other: between the benches, never through them.
await check("one walks through the aisle", () => {
  for (const spec of specs) {
    const { cab } = buildElectric(spec), { aisle } = cab, walk = (seat, key, a, n = 900) => {
      for (let i = 0; i < n; i++) {
        seat = shift(seat, new Set([key]), a, 1 / 30, cab);
        assert(!(seat[0] > aisle.back && seat[0] < aisle.front) || abs(seat[1]) <= aisle.half + 1e-9, `${spec.key} stands in a bench at ${seat}`);
      }
      return seat;
    };
    const rear = walk([cab.eye[0], 0], "s", 0);
    assert(rear[0] < aisle.back, `${spec.key}: gets only to ${rear}`);
    assert(walk(rear, "w", 0)[0] > aisle.front, `${spec.key}: does not come back`);
    assert(walk([cab.eye[0], aisle.half + 0.15], "s", 0)[0] >= aisle.front, `${spec.key}: walks into a bench`);
    walk([0, 0], "a", 0);
    assert.equal(floorAt(cab, 0), aisle.floor);
    assert.equal(floorAt(cab, cab.eye[0]), cab.floor);
  }
});

await check("controls and platform", () => {
  const taken = ["w", "a", "s", "d", "h", "f", "0", "1", "2", "3", "4", "5", "6", "7", "8"];
  for (const spec of specs) {
    const list = controls(spec), m = buildElectric(spec), keys = list.flatMap((c) => c.keys);
    assert.equal(new Set(list.map((c) => c.id)).size, list.length);
    assert.equal(new Set(keys).size, keys.length, "keys are unique");
    for (const key of keys) assert(!taken.includes(key.toLowerCase()), key + " is taken");
    assert.deepEqual(list.filter((c) => !c.apart).map((c) => c.id).sort(), m.grabs.map((g) => g.name).sort(), "a handle for each control");
    const c = put(spec, routes[0].route, 300);
    for (const part of list) if (!part.head) assert(part.id in c.ctl, part.id);

    // Triangles afar and near by. One thing is made in each frame.
    m.show(c, 0, 1 / 30);
    const far = triangles(m.group);
    let steps = 0;
    while (m.detail(true)) assert(++steps < 9, "detail comes to an end");
    const close = triangles(m.group);
    assert(far < 5500 && close > 12000 && close < 21000, `${spec.key}: ${far} triangles afar and ${close} near by`);
    m.detail(false);
    assert.equal(triangles(m.group), far);
    m.detail(true);
    m.group.traverse((o) => { if (o.geometry) assert(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
    notes.push(`${spec.key}: ${far} triangles afar, ${close} near by`);

    // Handles lie over the floor of the car and within reach. Those in front do not touch.
    m.group.updateMatrixWorld(true);
    const { cab } = m, boxes = Object.fromEntries(m.grabs.map((g) => [g.name, new T.Box3().setFromObject(g)]));
    for (const [name, box] of Object.entries(boxes)) {
      const p = box.getCenter(new T.Vector3());
      assert(p.x > cab.back && p.x < cab.front && abs(p.z) < cab.half && p.y > cab.floor && p.y < cab.floor + 2.3, `${spec.key}: ${name} is at ${p.toArray()}`);
      if (name !== "pole") assert(Math.hypot(p.x - cab.eye[0], p.y - cab.floor - 1.67, p.z + cab.eye[1]) < 2.3, `${spec.key}: ${name} is out of reach`);
      for (const [other, b] of Object.entries(boxes)) if (other !== name) assert(!box.intersectsBox(b), `${spec.key}: ${name} is in the way of ${other}`);
    }
    for (const key of ["headlamp", "wire", "gear", "cab", "gong"]) assert(m.places[key]?.isVector3, key);

    // Each handle follows its control, moves nothing else, and comes back.
    const pose = () => { for (let i = 0; i < 90; i++) m.show(c, 1, 1 / 30); m.group.updateMatrixWorld(true); };
    const shape = (o) => [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z];
    const nodes = Object.fromEntries(m.grabs.map((g) => [g.name, g.parent])), rest = { handle: 0, reverse: 0, brake: 0, gong: 0, sand: false, breaker: true, lamps: true }, set = { handle: 9, reverse: 1, brake: 1, gong: 1, sand: true, breaker: false, lamps: false };
    Object.assign(c.ctl, rest);
    pose();
    const before = Object.fromEntries(Object.entries(nodes).map(([k, o]) => [k, shape(o)])), moved = (k) => max(...shape(nodes[k]).map((v, i) => abs(v - before[k][i])));
    for (const k in set) {
      c.ctl[k] = set[k];
      pose();
      assert(moved(k) > 0.03, `${spec.key}: ${k} moves by ${moved(k)}`);
      for (const other in set) if (other !== k) assert(moved(other) < 0.005, `${spec.key}: ${k} moves ${other}`);
      c.ctl[k] = rest[k];
      pose();
      assert(moved(k) < 0.005, `${spec.key}: ${k} comes back`);
    }
    m.dispose();
  }
});

// The wheel of the pole lies at the wire over its own track, on hills and in corners.
await check("the pole follows the wire", () => {
  for (const spec of specs) for (const { line, year, route } of routes) for (const way of [1, -1]) {
    const m = buildElectric(spec), c = new ElectricCar(spec, route), o = spec.cars[0], tip = new T.Vector3();
    const pole = m.moving["trolley pole"], node = pole.children.find((n) => n.type === "Object3D"), [body] = m.bodies;
    let worst = [0, 0], high = [9, 0];
    for (let s = 40; s < route.length - 40; s += 7) {
      c.place(s, way);
      const mid = s - (way * spec.length) / 2, p = route.rail(mid, way), a = route.heading(mid, o.base / 2) + (way < 0 ? PI : 0);
      body.rotation.set(0, a, Math.atan(c.grade), "YZX");
      body.position.set(p[0], p[2], -p[1]);
      for (let i = 0; i < 40; i++) m.show(c, 0, 0.1);
      m.group.updateMatrixWorld(true);
      node.getWorldPosition(tip);
      let off = 9, z = 0;
      for (let u = -9; u < 9; u += 0.25) { const q = route.rail(mid + u, way), d = Math.hypot(q[0] - tip.x, q[1] + tip.z); if (d < off) [off, z] = [d, q[2]]; }
      // The wire hangs in straight lines, and a pole cannot follow round a corner like a street's.
      if ([-8, -4, 0, 4, 8].some((d) => abs(route.curve(mid + d)) > 1 / 10)) continue;
      if (off > worst[0]) worst = [off, s];
      if (tip.y - z < high[0]) high = [tip.y - z, s];
      assert(tip.y - z < 6.35, `${spec.key} on ${line.id}: the wheel is ${(tip.y - z).toFixed(2)} m above the rail at ${s} m`);
    }
    assert(worst[0] < 0.75 && high[0] > 5.1, `${spec.key} on ${line.id} in ${year}, way ${way}: the wheel is ${worst[0].toFixed(2)} m beside the wire at ${worst[1]} m, and ${high[0].toFixed(2)} m over the rail at ${high[1]}`);
    m.dispose();
  }
});

await check("lamps and pole tell the state", () => {
  for (const spec of specs) {
    const m = buildElectric(spec), c = put(spec, slope(0), 300), pose = (n = 60) => { for (let i = 0; i < n; i++) m.show(c, i / 30, 1 / 30); m.group.updateMatrixWorld(true); };
    const node = m.moving["trolley pole"].children.find((n) => n.type === "Object3D"), tip = () => node.getWorldPosition(new T.Vector3());
    const lamps = m.group.getObjectsByProperty("isInstancedMesh", true)[0], power = () => lamps.material.uniforms.power.value;
    pose();
    const up = tip(), bright = power();
    assert(bright > 1 && up.x < -2, "the pole trails behind");
    c.ctl.pole = false;
    run(c, 2);
    pose();
    assert(tip().y < up.y - 0.8 && power() < 0.1, "tied down and dark");
    c.ctl.pole = true;
    run(c, 4);
    c.reverse();
    // Half way through it stands out to the side, clear of the wire.
    let side = 0;
    run(c, 7.5, () => { m.show(c, c.clock, 1 / 30); m.group.updateMatrixWorld(true); side = max(side, abs(tip().z)); });
    pose();
    assert(side > 2 && tip().distanceTo(up) < 0.2, `${spec.key}: the pole goes round ${side.toFixed(1)} m out`);
    m.dispose();
  }
});

// ---------------------------------------------------------------- The book

await check("rule book", async () => {
  const { pages } = await import("../src/streetcars/electricBook.js"), books = new Set();
  for (const spec of specs) {
    const { route } = routes.find(({ line, year }) => line.id === spec.line.id && alive(spec.record, year)) ?? routes[0], from = performance.now(), list = pages(spec, route);
    const time = performance.now() - from;
    assert(time < 1500, `the book takes ${time.toFixed(0)} ms`);
    assert(list.length > 5 && new Set(list.map((p) => p.id)).size === list.length);
    for (const { id, title, html } of list) {
      assert(id && title && html.length > 40 && !/undefined|NaN|Infinity|\[object|\$\{/.test(title + html), `${spec.key}: ${id} has a hole in its text`);
      const open = [], bare = html.replace(/<(\/?)([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi, (_, shut, tag, rest) => {
        if (shut) assert.equal(open.pop().toLowerCase(), tag.toLowerCase(), `${id} shuts </${tag}>`);
        else if (!/^(br|hr|img)$/i.test(tag) && !rest.endsWith("/")) open.push(tag);
        return " ";
      });
      assert.deepEqual(open, [], id + " leaves tags open");
      assert(!/[<>]/.test(bare), id + " has a stray bracket");
    }
    const text = list.map((p) => p.title + " " + p.html).join(" ").replace(/<[^>]*>/g, " ");
    for (const c of controls(spec)) {
      assert(text.includes(c.name), "the book leaves out " + c.name);
      for (const key of c.keys) assert(list.some((p) => p.html.includes(`<kbd>${key}</kbd>`)), `the book leaves out ${key}`);
    }
    assert(text.includes(spec.name) && text.includes(spec.company));
    notes.push(`${spec.key}: the book is ready in ${time.toFixed(0)} ms`);
    books.add(text);
  }
  assert.equal(books.size, specs.length);
});

if (loud) console.log(notes.join("\n"));
for (const [name, e] of failures) console.error(`FAILED ${name}: ${e.name === "AssertionError" ? e.message : e.stack}`);
console.log(`Electric cars: ${count - failures.length} of ${count} checks passed in ${((performance.now() - began) / 1000).toFixed(1)} s`);
if (failures.length) process.exitCode = 1;
