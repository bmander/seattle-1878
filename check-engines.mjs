// Tests of the three locomotives: the track, the machine, the voice, the cab
// and the manual. Every block runs, then the failures are listed together.
import assert from "node:assert/strict";
import fs from "node:fs";
import z from "node:zlib";
import * as t from "three";
import { Line } from "./src/rails.js";
import { engines } from "./src/engines.js";
import { Locomotive } from "./src/locomotive.js";
import { EngineVoice, quiet } from "./src/engineVoice.js";
import { cabControls } from "./src/cabControls.js";
import { decode } from "./src/scene.js";
import { beacon } from "./src/beacon.js";

const began = performance.now(), failures = [], skipped = [], notes = [];
let count = 0;
async function check(name, body) {
  count++;
  const from = performance.now();
  try { await body(); } catch (e) { failures.push([name, e]); }
  notes.push(`${((performance.now() - from) / 1000).toFixed(2)} s ${name}`);
}
const { abs, max, min, hypot, sin, cos, PI, sqrt } = Math;
const psi = 6.895;
const read = (file) => { const b = fs.readFileSync("public/" + file); return b[0] === 31 ? z.gunzipSync(b) : b; };
const railways = JSON.parse(read("coast/index.gz")).place.railways;
const spec = Object.fromEntries(engines.map((e) => [e.key, e]));
const lineOf = (e) => new Line(railways[e.line]);
const make = (key, more) => Object.assign(new Locomotive(spec[key], lineOf(spec[key])), more);
const near = (a, b, far, what) => assert(abs(a - b) <= far, `${what}: ${a} is not within ${far} of ${b}`);
const trainLength = (e) => e.length + e.cars.count * (e.cars.length + e.cars.gap);

// ---------------------------------------------------------------- The track

// A train follows the points without a jolt, and the curves suit a short engine.
await check("lines are smooth", () => {
  assert.deepEqual(Object.keys(railways).sort(), ["lake", "mines", "town"]);
  const wrong = [];
  for (const e of engines) {
    const line = lineOf(e), { points, arc } = line, [low, high] = e.limits;
    assert(low >= 0 && high <= line.length && low < high, e.key + " has its limits on the line");
    let turned = 0;
    for (let i = 1; i < points.length; i++) {
      assert(points[i].every(Number.isFinite));
      const step = arc[i] - arc[i - 1];
      assert(step > 0.8 && step < 10, `${e.line}: ${step} m between points at ${arc[i]}`);
      if (i > points.length - 2) continue;
      const [a, b, c] = [points[i - 1], points[i], points[i + 1]], next = arc[i + 1] - arc[i];
      const bend = abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])));
      const sag = (c[2] - b[2]) / next - (b[2] - a[2]) / step, at = arc[i].toFixed(0);
      if (bend > 0.28) wrong.push(`${e.line} turns ${(bend * 57.3).toFixed(1)}° at ${at} m`);
      if (abs(sag) > 0.13) wrong.push(`${e.line} breaks its grade by ${(sag * 100).toFixed(0)}% at ${at} m`);
    }
    const steepest = { lake: 0.135, mines: 0.045, town: 0.001 }[e.line];
    let worst = [0, 0];
    for (let s = low; s <= high; s++) {
      const grade = abs(line.grade(s)), curve = abs(line.curve(s));
      if (grade > worst[0]) worst = [grade, s];
      assert(curve < 1 / 20, `${e.line} has a radius of ${1 / curve} m at ${s}`);
      if (s + 1 <= high) turned += line.curve(s + 0.5);
    }
    if (worst[0] > steepest) wrong.push(`${e.line} climbs ${(worst[0] * 100).toFixed(1)}% at ${worst[1]} m`);
    const change = line.heading(high) - line.heading(low);
    near(cos(turned - change), 1, 0.01, e.line + " turns as its curves add up");
  }
  assert(!wrong.length, wrong.join("; "));
});

// The cab, the wheels and the map ask for places in different ways. They have to agree.
await check("places on the line agree", () => {
  for (const e of engines) {
    const line = lineOf(e), fresh = lineOf(e);
    assert.deepEqual(line.at(0), railways[e.line][0]);
    for (let i = 0; i < 300; i++) {
      const s = 5 + ((i * 7919) % 1000) / 1000 * (line.length - 10); // out of order, for the hint
      const p = line.at(s), a = line.heading(s, 0.05), q = line.at(s + 0.05), r = line.at(s - 0.05);
      fresh.hint = 1;
      assert.deepEqual(p, fresh.at(s));
      near(cos(a - Math.atan2(q[1] - r[1], q[0] - r[0])), 1, 1e-9, "heading");
      const on = line.nearest(p[0], p[1]);
      near(on.s, s, 0.01, e.line + " nearest");
      assert(on.far < 1e-6);
      const off = line.nearest(p[0] - sin(a) * 0.5, p[1] + cos(a) * 0.5);
      near(off.far, 0.5, 0.02, e.line + " beside");
      near(off.s, s, 0.25, e.line + " beside");
    }
    // Past the ends the line runs on straight.
    near(hypot(...line.at(-2).map((v, k) => v - railways[e.line][0][k])), 2, 0.1, "before the start");
  }
});

// The wheels run on rails that one can see. Both files that draw them are read:
// dark iron of the town (5) and its worn heads (14), and the trestle of beacon.js (5).
await check("rails lie under the wheels", () => {
  const cell = (x, y) => Math.floor(x / 4) * 100003 + Math.floor(y / 4), cells = new Map();
  for (const e of engines) {
    const line = lineOf(e);
    for (let s = 0; s < line.length; s += 2) {
      const [x, y] = line.at(s);
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) cells.set(cell(x + i, y + j), []);
    }
  }
  function put(position, index, iron, from = 0, to = index.length) {
    for (let i = from; i < to; i += 3) {
      if (!iron(index[i])) continue;
      const tri = [0, 1, 2].map((k) => index[i + k] * 3).map((k) => [position[k], -position[k + 2], position[k + 1]]);
      const span = [0, 1].map((k) => [min(...tri.map((p) => p[k])), max(...tri.map((p) => p[k]))].map((v) => Math.floor(v / 4)));
      for (let u = span[0][0]; u <= span[0][1]; u++)
        for (let v = span[1][0]; v <= span[1][1]; v++) cells.get(cell(u * 4, v * 4))?.push(tri);
    }
  }
  const town = new t.Scene(), data = read("coast/base.bin"), flats = new t.Scene();
  decode(data, JSON.parse(data.subarray(0, data.indexOf(10))), town, new t.MeshBasicMaterial());
  for (const { geometry: { attributes: { position, ink }, index } } of town.children)
    put(position.array, index.array, (i) => [5, 14].includes(ink.getX(i) % 64));
  beacon(new Uint8Array(read("distance/beacon.gz")), flats, "");
  const { attributes: { position, kind }, index, groups } = flats.children[0].geometry;
  put(position.array, index.array, (i) => abs(kind.getX(i) - 5) < 0.1, groups[1].start, groups[1].start + groups[1].count);
  // Height of the iron over a place.
  function* iron(x, y) {
    for (const [a, b, c] of cells.get(cell(x, y)) ?? []) {
      const u = b[0] - a[0], v = b[1] - a[1], w = c[0] - a[0], h = c[1] - a[1], d = u * h - v * w;
      if (abs(d) < 1e-9) continue;
      const i = ((x - a[0]) * h - (y - a[1]) * w) / d, j = ((y - a[1]) * u - (x - a[0]) * v) / d;
      if (i >= 0 && j >= 0 && i + j <= 1) yield a[2] + i * (b[2] - a[2]) + j * (c[2] - a[2]);
    }
  }
  const wrong = [];
  for (const e of engines) {
    const line = lineOf(e), [low, high] = e.limits, bare = [];
    for (let s = low; s <= high; s += 3) {
      const a = line.heading(s, 0.5);
      for (const side of [-1, 1]) {
        let best = Infinity;
        // Two places, since a rail may gape a little at a joint in a curve.
        for (const on of [s, s + 0.3]) {
          const [x, y, top] = line.at(on);
          for (let l = 0.41; l < 0.56; l += 0.02)
            for (const h of iron(x - sin(a) * l * side, y + cos(a) * l * side)) if (abs(h - top) < abs(best)) best = h - top;
        }
        if (abs(best) > 0.15) { bare.push([s, best]); break; }
      }
    }
    // Gather the gaps, for a message that says where to look.
    const runs = [];
    for (const [s, off] of bare) {
      const last = runs.at(-1);
      if (last && s - last[1] < 7) { last[1] = s; last[2] = min(last[2], abs(off)); } else runs.push([s, s, abs(off)]);
    }
    for (const [a, b, off] of runs) wrong.push(`${e.line} from ${a} to ${b} m has ${off < 9 ? `rails ${off.toFixed(2)} m off its height` : "no rails"}`);
  }
  assert(!wrong.length, wrong.join("; "));
});

// Nobody begins inside another train, or already against the end of the line.
await check("trains stand apart at the start", () => {
  const places = engines.map((e) => {
    const line = lineOf(e), long = trainLength(e);
    assert(e.front <= e.limits[1] - 20 && e.front - long >= e.limits[0] + 5, e.key + " stands inside its limits");
    return Array.from({ length: Math.ceil(long) + 1 }, (_, i) => line.at(e.front - min(i, long)).slice());
  });
  for (const [i, a] of places.entries())
    for (const b of places.slice(i + 1))
      assert(min(...a.flatMap((p) => b.map((q) => hypot(p[0] - q[0], p[1] - q[1])))) > 5, "two trains stand together");
});

// -------------------------------------------------------------- The machine

// Advance by some seconds, with a hand on the controls at every step.
function run(loco, seconds, hand = () => {}, dt = 1 / 30) {
  const seen = {};
  for (let i = 0, n = Math.round(seconds / dt); i < n; i++) {
    if (hand(loco.ctl, i * dt, loco) === true) break;
    loco.step(dt);
    for (const [type] of loco.take()) seen[type] = (seen[type] ?? 0) + 1;
  }
  return seen;
}
// Put a train somewhere else on its line.
function move(loco, s, v = 0) {
  loco.s = s;
  loco.v = loco.rim = loco.rake.v = v;
  loco.rake.s = s - loco.spec.length;
  return loco;
}
const free = (loco) => { loco.ctl.brake = 0; loco.brakes = loco.brakesTo = 0; return loco; };
const still = (loco) => loco.v === 0 && loco.rake.v === 0;
// A careful driver. Looks ahead for curves and for the place to stop, and works
// the car brakes by the whistle, as a player has to.
function driver(stop, { way = 1, most = 7 } = {}) {
  let wanted = 1, blowing = null, since = -9;
  return (c, now, L) => {
    const left = (stop - L.s) * way, v = L.v * way;
    let speed = min(most, sqrt(max(0, 0.36 * (left - 2 - max(0, v) * 3))));
    for (let d = 0; d < 80; d += 8)
      speed = min(speed, sqrt((0.45 * L.spec.tip) / max(1e-4, abs(L.line.curve(L.s + way * d - L.spec.length / 2))) + 0.3 * d));
    const signal = (n) => { if (!blowing && now - since > 2 && wanted !== n - 1) { blowing = { at: now, n }; wanted = n - 1; } };
    // One short sets the brakes (wanted 0), two let them off (wanted 1).
    if (blowing) {
      const u = now - blowing.at;
      c.whistle = u < 0.35 || (blowing.n === 2 && u > 0.65 && u < 1) ? 1 : 0;
      if (u > 2.2) { blowing = null; since = now; }
    } else if (v > speed + 0.6 || left < 3) signal(1);
    else if (v < speed - 0.2 && left > 6 && L.brakesTo) { wanted = 0; signal(2); }
    if (now < 1) wanted = 0;
    c.brake = v > speed + 1 || left < 2 ? 1 : 0;
    c.cocks = L.travelled < 25;
    const climb = L.line.grade(L.s, 12) * way;
    c.reverse = way * (v < 3 || climb > 0.03 ? 1 : 0.7);
    c.throttle = left < 3 || v > speed || L.brakes > 0.5 ? 0 : min(c.throttle + 0.01, climb > 0.03 || v < 1 ? 1 : 0.55);
    c.sand = L.slipping || climb > 0.03;
    return left < 6 && still(L) && now > 20;
  };
}

// Each engine can be taken from where it stands to the end of its road, and back.
await check("every engine runs its line", () => {
  const said = [];
  for (const { key, limits: [low, high], length } of engines)
    for (const way of [1, -1]) {
      const L = make(key), full = L.boiler.water + L.tank, coal = L.bunker + L.fire.fuel * L.spec.fuel.bed;
      const stop = way > 0 ? high - 4 : low + trainLength(spec[key]) + 4;
      let fast = 0, least = Infinity, most = 0, glass = 9;
      // The hill before Fourth and Pike has to be taken at a run.
      const go = driver(stop, { way, most: key === "bode" ? 11 : 7 });
      let time = 0;
      const seen = run(L, 900, (c, now) => {
        fast = max(fast, abs(L.v));
        least = min(least, L.pressure);
        most = max(most, L.pressure);
        glass = min(glass, L.water);
        time = now;
        return go(c, now, L);
      });
      const what = `${key} ${way > 0 ? "ahead" : "back"}`;
      assert.equal(L.wrecked, null, `${what} is wrecked (${L.wrecked}) at ${L.s.toFixed(0)} m`);
      assert(still(L) && abs(L.s - stop) < 6, `${what} stops at ${L.s.toFixed(0)} of ${stop.toFixed(0)} m, going ${L.v.toFixed(2)}`);
      assert(!seen.bump, what + " touches the end");
      assert(L.tail > low && L.s < high && L.rake.s === L.s - length);
      near(L.travelled, abs(stop - spec[key].front), 8, what + " travels");
      assert(fast > 4 && fast < 12, `${what} reaches ${fast} m/s`);
      // What leaves the boiler came from the tank. A fire makes three to six times its weight of steam.
      const steam = full - L.boiler.water - L.tank, burnt = coal - L.bunker - L.fire.fuel * L.spec.fuel.bed;
      const work = steam / (((L.spec.mass + L.trainMass) / 1000) * L.travelled / 1000);
      assert(steam > 5 && steam < 900 && burnt > 1 && burnt < 200, `${what} uses ${steam} kg of water and ${burnt} of fuel`);
      assert(least > 60 * psi && most < 1.07 * L.spec.pressure && glass > 0.1, `${what}: ${least / psi} to ${most / psi} pounds, glass ${glass}`);
      said.push(`${what} ${L.travelled.toFixed(0)} m in ${time.toFixed(0)} s, ${steam.toFixed(0)} kg of water, ${burnt.toFixed(0)} of fuel, ${work.toFixed(1)} kg/t km`);
    }
  notes.push(...said);
});

// The curve at the edge of the yard punishes a train that comes down from the wharf too fast.
await check("full throttle derails the Denny", () => {
  const L = free(make("denny"));
  run(L, 90, (c, now) => { Object.assign(c, { reverse: 1, throttle: now > 2 ? 1 : 0, cocks: now < 25 }); return !!L.wrecked; });
  assert.equal(L.wrecked, "track");
  assert(L.s > 400 && L.s < 560, "derails at " + L.s);
  const at = L.s;
  run(L, 30);
  assert(still(L) && L.s - at < 60, "comes to a stand in the ditch");
  L.reset();
  assert(!L.wrecked && L.s === spec.denny.front && !L.v);
});

// Water in cold cylinders knocks, then breaks a head. Open cocks save it, and so does warm iron.
await check("cold starts want open cocks", () => {
  for (const { key } of engines) {
    const start = (L, cocks) => {
      let knock = 0;
      run(free(L), 40, (c, now) => {
        Object.assign(c, { reverse: 1, throttle: 0.6, cocks: cocks && now < 25 });
        if (L.v > 5) c.throttle = 0;
        if (L.knocking) knock ||= now;
        return !!L.wrecked;
      });
      return [L.wrecked, knock];
    };
    const [broken, knock] = start(make(key), false);
    assert.equal(broken, "head", key + " cold with the cocks shut");
    assert(knock > 0 && knock < 12, `${key} knocks after ${knock} s`);
    assert.deepEqual(start(make(key), true), [null, 0], key + " cold with the cocks open");
    assert.deepEqual(start(make(key, { cylinders: 150, condensate: 0.05 }), false), [null, 0], key + " hot with the cocks shut");
  }
});

// A pump needs the crosshead to move. An injector needs steam.
await check("pumps and injectors", () => {
  for (const e of engines)
    e.feeds.forEach((f, i) => {
      const L = make(e.key, { fireman: false });
      const tank = L.tank;
      run(L, 20, (c) => { c.feeds[i] = 1; });
      if (f.kind === "pump") assert(L.tank === tank && !L.feeding[i], `${e.key}: ${f.name} feeds at a stand`);
      else near(tank - L.tank, 20 * f.rate, 2.5 * f.rate, `${e.key}: ${f.name}`);
      const M = move(free(make(e.key, { fireman: false })), e.front, 3), full = M.tank;
      M.ctl.feeds[i] = 1;
      run(M, 1);
      assert(M.feeding[i] > 0.05 && M.tank < full, `${e.key}: ${f.name} feeds on the road`);
      const N = make(e.key, { fireman: false, tank: 0 });
      move(free(N), e.front, 3).ctl.feeds[i] = 1;
      run(N, 1);
      assert.equal(N.feeding[i], 0, "an empty tank feeds nothing");
      const C = make(e.key, { fireman: false });
      C.boiler.t = 90;
      C.ctl.feeds[i] = 1;
      run(C, 1);
      assert.equal(C.feeding[i], 0, `${e.key}: ${f.name} without steam`);
    });
  // A feed that is forgotten cannot put more water into a boiler than it holds.
  const L = make("denny", { fireman: false });
  L.ctl.feeds[0] = 1;
  L.boiler.water *= 1.4;
  run(L, 600, (c) => { c.damper = c.blower = 1; L.fire.fuel = 0.7; }, 1 / 10);
  assert(L.boiler.water < 1.5 * L.spec.boiler, `the boiler of ${L.spec.boiler} kg holds ${L.boiler.water.toFixed(0)}`);
});

// Left to the fireman, she is ready whenever the player looks up.
await check("the fireman keeps steam and water", () => {
  for (const { key, pressure, limits: [low, high], front } of engines)
    for (const working of [false, true]) {
      const L = make(key), range = { p: [9e9, 0], w: [9, -9] };
      // Up and down a stretch of the line for a quarter of an hour.
      const a = max(low + trainLength(spec[key]) + 5, front - 200), b = min(high - 5, front + 15);
      let way = -1, go = driver(a, { way });
      run(L, 900, (c, now) => {
        if (working && go(c, now, L)) { way = -way; go = driver(way > 0 ? b : a, { way }); }
        if (now < 30) return;
        range.p = [min(range.p[0], L.pressure), max(range.p[1], L.pressure)];
        range.w = [min(range.w[0], L.water), max(range.w[1], L.water)];
      });
      const what = `${key} ${working ? "at work" : "standing"}: ${range.p.map((p) => (p / psi).toFixed(0))} pounds, water ${range.w.map((w) => w.toFixed(2))}`;
      assert.equal(L.wrecked, null, what);
      assert(!working || L.travelled > 1000, `${what}, ${L.travelled} m`);
      assert(range.p[0] > 0.68 * pressure && range.p[1] < 1.07 * pressure, what);
      assert(range.w[0] > 0.2 && range.w[1] < 0.85, what);
      assert(!L.ctl.door || L.hands.t > 0, "the fireman shuts the door");
    }
});

// Without them the fire burns out. With a fire and no water the plug melts.
await check("neglect has its end", () => {
  for (const { key } of engines) {
    const L = make(key, { fireman: false });
    let highest = 0, out = 0;
    L.fire.fuel = 0.12;
    run(L, 2400, (c, now) => { c.damper = c.blower = 1; highest = max(highest, L.pressure); out = now; return L.fire.fuel < 0.08; }, 1 / 10);
    assert(L.fire.fuel < 0.08 && L.fire.glow < 0.25 && out > 60, `${key}: fuel ${L.fire.fuel}, glow ${L.fire.glow} after ${out} s`);
    run(L, 1200, undefined, 1 / 10);
    assert(L.pressure < 0.97 * highest, `${key} cools from ${highest / psi} to ${L.pressure / psi}`);
    const M = make(key, { fireman: false }), lowest = [];
    M.boiler.water *= 0.82;
    run(M, 5400, (c, now) => {
      c.damper = c.blower = 1;
      if (M.fire.fuel < 0.6) { c.door = true; M.stoke(); c.door = false; }
      lowest[0] = M.water;
      lowest[1] = now;
      return !!M.wrecked;
    }, 1 / 10);
    assert.equal(M.wrecked, "plug", `${key} after ${lowest[1]} s with the water at ${lowest[0]}`);
    assert(lowest[1] > 60, `${key} melts the plug after only ${lowest[1]} s`);
    run(M, 900, () => M.pressure < 40 * psi, 1 / 10);
    assert(M.pressure < 40 * psi, "the steam puts out the fire");
  }
});

// The valve lifts a little over the mark, holds the pressure there, and shuts again.
await check("the safety valve", () => {
  for (const { key, pressure } of engines) {
    const L = make(key, { fireman: false });
    let highest = 0, lifted = null;
    run(L, 500, (c) => {
      c.damper = c.blower = 1;
      L.fire.fuel = max(L.fire.fuel, 0.7);
      highest = max(highest, L.pressure);
      if (L.popped) lifted ??= L.pressure;
    });
    assert(lifted > pressure && lifted < 1.03 * pressure, `${key} lifts at ${lifted / psi}`);
    assert(highest < 1.06 * pressure, `${key} reaches ${highest / psi}`);
    run(L, 900, () => L.popped);
    assert(L.popped, key + " lifts again");
    run(L, 900, (c) => { c.damper = c.blower = 0; return !L.popped; });
    assert(!L.popped && L.pressure < 0.97 * pressure && L.pressure > 0.93 * pressure, `${key} reseats at ${L.pressure / psi}`);
  }
});

// The blast of a fast engine makes more steam than she uses. The valve has to pass the rest.
await check("the safety valve at speed", () => {
  for (const { key, pressure, front } of engines)
    for (const [throttle, reverse, v] of [[0.3, 0.6, 5], [0.3, 0.45, 9], [0.4, 0.45, 7]]) {
      const L = free(make(key));
      let highest = 0;
      for (let i = 0; i < 9000; i++) {
        Object.assign(L.ctl, { throttle, reverse, brake: 0 });
        if (abs(L.s - front) > 25) move(L, front);
        L.v = L.rim = L.rake.v = v;
        L.trouble = L.lean = 0;
        L.step(1 / 30);
        highest = max(highest, L.pressure);
      }
      assert(!L.wrecked && highest < 1.06 * pressure, `${key} reaches ${highest / psi} pounds at speed`);
    }
});

// The brakemen know two signals. A long blast is for the street.
await check("whistle signals", () => {
  const blow = (L, ...toots) => {
    let at = 0;
    const times = toots.map((long) => { const a = at; at += long + 0.35; return [a, a + long]; });
    run(L, at + 1.2, (c, now) => { c.whistle = times.some(([a, b]) => now >= a && now < b) ? 1 : 0; });
    return L.brakesTo;
  };
  const L = make("seattle");
  assert.equal(L.brakesTo, 1, "the cars stand braked at first");
  assert.equal(blow(L, 2.5), 1);
  assert.equal(blow(L, 0.3, 0.3), 0, "two short release them");
  run(L, 8);
  assert.equal(L.brakes, 0);
  assert.equal(blow(L, 2.5), 0, "a long one changes nothing");
  assert.equal(blow(L, 0.3, 0.3, 0.3), 0, "nor do three");
  assert.equal(blow(L, 1.5, 0.3), 0, "nor a long and a short");
  assert.equal(blow(L, 0.3), 1, "one short sets them");
  run(L, 8);
  assert.equal(L.brakes, 1);
  assert(L.uncouple());
  assert.equal(blow(L, 0.3, 0.3), 1, "cars that are left behind stay tied down");
  const cold = make("seattle");
  cold.boiler.t = 90;
  assert.equal(blow(cold, 0.3, 0.3), 1, "no steam, no whistle");
});

// Too much steam spins the wheels on the greasy rail. Sand gives them a hold.
// Only the Denny carries much of her weight on a truck, so she is the one that has to slip.
await check("slipping and sand", () => {
  for (const { key } of engines) {
    const start = (sand) => {
      const L = free(make(key));
      let slid = 0;
      run(L, 12, (c, now) => { Object.assign(c, { reverse: 1, throttle: 1, cocks: true, sand }); slid += L.slipping / 30; return L.v > 5; });
      return [slid, L.s - L.spec.front, L];
    };
    const [slid, , L] = start(false), [sanded, , M] = start(true);
    notes.push(`${key} slips for ${slid.toFixed(1)} s from a full throttle, on sand for ${sanded.toFixed(1)} s`);
    if (key === "denny") assert(slid > 0.8, `${key} slips for ${slid} s`);
    assert(sanded <= 0.5 * slid, `${key} slips for ${sanded} s on sand and ${slid} without`);
    assert(M.sandbox < 1 && L.sandbox === 1, "sand is used up");
    assert.equal(L.wrecked ?? M.wrecked, null);
  }
});

// Brakes hold a train to the millimetre wherever it stands. Off, the hill has it.
await check("standing and rolling", () => {
  for (const { key, limits: [low, high], length } of engines) {
    let rolled = 0;
    for (let s = low + trainLength(spec[key]) + 10; s < high - 10; s += 37) {
      const L = move(make(key), s);
      run(L, 4);
      assert(L.s === s && still(L), `${key} creeps at ${s} m`);
      const pull = L.hill(s, length, L.spec.mass) + L.load();
      const stiff = L.drag(L.spec.mass, 0, s) + L.drag(L.trainMass, 0, L.rake.s - L.rakeLength / 2);
      if (abs(abs(pull) / stiff - 1) < 0.15) continue;
      run(free(L), 6);
      if (abs(pull) < stiff) assert(L.s === s, `${key} creeps at ${s} m without a hill`);
      else {
        rolled++;
        assert((L.s - s) * pull > 0 && abs(L.s - s) > 0.05, `${key} rolls ${L.s - s} m at ${s} m`);
      }
    }
    assert(key === "seattle" ? !rolled : rolled > 1, `${key} rolls at ${rolled} places`);
  }
  // On the level a train that drifts only loses speed.
  const L = move(free(make("seattle")), 200, 6);
  let last = 7;
  run(L, 300, () => { assert(L.v <= last); last = L.v; return !L.v; });
  assert(still(L) && L.s > 300 && !L.wrecked, "drifts to a stand at " + L.s);
});

// The pin comes out only at a stand. The cars wait where they are left.
await check("coupling", () => {
  const leave = (key) => {
    const L = make(key);
    run(L, 1);
    assert(L.uncouple() && !L.coupled && !L.uncouple());
    return L;
  };
  const moving = move(free(make("seattle")), 1420, 1);
  assert.equal(moving.uncouple(), false);
  for (const { key } of engines) {
    // Out by 25 m, and back at a walk or at a run.
    for (const hard of [false, true]) {
      const L = leave(key), cars = L.rake.s, home = L.s;
      const seen = run(L, 200, (c, now) => {
        const out = L.apart && L.s > home + 25 || c.reverse < 0;
        Object.assign(c, { brake: 0, cocks: true, sand: true, reverse: out ? -1 : 1, throttle: 0.35 });
        if (L.coupled || L.wrecked) return true;
        near(L.rake.s, cars, 0.6, key + " leaves its cars");
        if (!hard && out && L.v < -0.9) Object.assign(c, { throttle: 0, brake: 0.6 });
        if (hard && out) Object.assign(c, { throttle: 1, brake: 0 });
        if (hard && out && L.s < home + 9 && L.v > -4) L.v = L.rim = -4;
      });
      if (hard) assert(L.wrecked === "track" && !L.coupled, `${key} hits its cars and is ${L.wrecked}`);
      else assert(L.coupled && !L.wrecked && seen.couple === 1 && abs(L.rake.s - (L.s - L.spec.length)) < 0.05, `${key} couples up again: ${L.coupled} ${L.wrecked}`);
    }
  }
  // Whoever pulls the pin and backs up at once still finds the cars there.
  const L = leave("seattle");
  run(L, 12, (c) => { Object.assign(c, { brake: 0, cocks: true, reverse: -1, throttle: 0.5 }); });
  const inside = L.rake.s - (L.s - L.spec.length);
  assert(inside < 0.1, `the engine stands ${inside.toFixed(1)} m inside its own cars`);
});

// The ends of the line stop a train, and so does another train on the same track.
await check("ends and bounds", () => {
  for (const [bounds, way] of [[[1300, 1450], 1], [[1360, 1500], -1], [null, 1]]) {
    const L = free(make("seattle", bounds ? { bounds } : {}));
    if (!bounds) move(L, 1690);
    const seen = run(L, 60, (c) => { Object.assign(c, { reverse: way, throttle: abs(L.v) < 1 ? 0.35 : 0, cocks: true }); });
    const [low, high] = bounds ?? L.spec.limits;
    near(way > 0 ? L.s : L.tail, way > 0 ? high : low, 0.05, "stands at the bound");
    assert(seen.bump && !L.wrecked && L.rake.s === L.s - L.spec.length, "a soft bump is forgiven");
    // She can leave it again.
    run(L, 25, (c) => { Object.assign(c, { reverse: -way, throttle: 0.4 }); });
    assert((L.s - (way > 0 ? high : low + trainLength(L.spec))) * -way > 1, "backs away from the bound");
  }
  const L = move(free(make("seattle", { bounds: [40, 1500] })), 1480, 5);
  run(L, 10);
  assert(L.wrecked === "block" && L.s <= 1500 && still(L), "a hard one is not");
});

// When the player climbs down or shuts the tab, nothing may run away.
await check("secure stops a train", () => {
  for (const { key, limits: [low, high] } of engines)
    for (let s = low + trainLength(spec[key]) + 60; s < high - 60; s += 149)
      for (const v of [-4, 4]) {
        const L = move(free(make(key, { fireman: false })), s, v);
        Object.assign(L.ctl, { throttle: 1, reverse: Math.sign(v) });
        run(L, 2);
        L.secure();
        run(L, 90, () => still(L) && !L.ctl.throttle && L.chest < 5);
        const at = L.s;
        run(L, 4);
        assert(still(L) && L.s === at, `${key} from ${s} m still goes ${L.v} m/s`);
        assert(!L.busy && L.fireman);
      }
});

// A slow computer and a fast one drive the same engine.
await check("frame rate", () => {
  for (const { key } of engines) {
    const [a, b, c] = [15, 60, 144].map((rate) => {
      const L = make(key);
      const signals = (now) => (now > 1 && now < 1.4) || (now > 2 && now < 2.4) || (now > 30 && now < 30.4) ? 1 : 0;
      // Hands move only at thirds of a second, which every rate can meet.
      run(L, 90, (ctl, now) => {
        const at = Math.floor(now * 3 + 1e-6) / 3;
        Object.assign(ctl, { whistle: signals(at), brake: at < 3 || at > 34 ? 1 : 0, reverse: at < 20 ? 1 : 0.6, throttle: at < 5 || at > 24 ? 0 : min(0.5, (at - 5) / 12), cocks: at < 25 });
      }, 1 / rate);
      return L;
    });
    assert(b.travelled > 60 && still(b) && !b.wrecked, `${key} makes ${b.travelled} m`);
    for (const L of [a, c]) {
      near(L.s, b.s, 0.01 * b.travelled + 0.3, key + " place");
      near(L.pressure / psi, b.pressure / psi, 1, key + " pressure");
      near(L.water, b.water, 0.02, key + " water");
      near(L.cylinders, b.cylinders, 3, key + " cylinders");
      assert.equal(L.wrecked, b.wrecked);
    }
  }
});

// Any key at any time. Nothing becomes NaN, leaves the line or comes from nowhere.
function lottery(seed) { return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296; }
await check("mashed controls", () => {
  const wrecks = {}, random = lottery(1878);
  let gone = 0;
  for (const { key } of engines) {
    const L = make(key), S = L.spec, [low, high] = S.limits;
    const spots = [low + trainLength(S) + 5, S.front, high - 30];
    for (let i = 0; i < 4000; i++) {
      const c = L.ctl, r = random();
      if (r < 0.04) c.throttle = random();
      else if (r < 0.07) c.reverse = random() * 2 - 1;
      else if (r < 0.09) c.brake = random() ** 2;
      else if (r < 0.11) c.whistle = +(random() < 0.5);
      else if (r < 0.17) { const k = ["cocks", "sand", "door", "bell", "lamp"][Math.floor(random() * 5)]; c[k] = !c[k]; }
      else if (r < 0.19) c.feeds[+(random() < 0.5)] = +(random() < 0.5);
      else if (r < 0.21) c[random() < 0.5 ? "blower" : "damper"] = random();
      else if (r < 0.22) L.fireman = !L.fireman;
      else if (r < 0.24) L.stoke();
      else if (r < 0.245) L.uncouple();
      else if (r < 0.25) L.brakesTo = +(random() < 0.3);
      else if (r < 0.251) L.secure();
      const { tank, bunker, travelled } = L, full = tank + L.boiler.water;
      L.step(random() < 0.02 ? 0.4 : 0.02 + random() * 0.1);
      const { s, v, rim, theta, chest, pipe, beat, condensate, cylinders, trouble, lean, tug, brakes, sandbox, pressure, level, turns, tail } = L;
      const state = { s, v, rim, theta, chest, pipe, beat, condensate, cylinders, trouble, lean, tug, brakes, sandbox, pressure, level, turns, tail, water: L.boiler.water, t: L.boiler.t, ...L.fire, tank: L.tank, bunker: L.bunker, cars: L.rake.s };
      for (const k in state) assert(Number.isFinite(state[k]), `${key}: ${k} is ${state[k]} at step ${i}`);
      assert(s <= high && (L.coupled ? tail : s - S.length) >= low - 1e-6, `${key} leaves the line at ${s}`);
      assert(L.tank <= tank && L.tank > -0.01 && L.bunker <= bunker && L.bunker >= 0 && L.travelled >= travelled);
      assert(L.tank + L.boiler.water <= full + 1e-6 || L.boiler.water === S.boiler * 0.3, "water comes from nowhere");
      assert(pressure >= 0 && pressure < 1.12 * S.pressure && chest >= 0 && chest <= 1.12 * S.pressure, `${key}: ${pressure / psi} pounds, ${chest / psi} in the chest`);
      assert(abs(v) < 20 && abs(rim) < 40 && beat >= 0 && beat <= 1 && brakes >= 0 && brakes <= 1 && sandbox >= 0 && L.fire.fuel >= 0 && cylinders > 0 && cylinders < 215, `${key} at step ${i}: ${JSON.stringify(state)}`);
      gone += L.travelled - travelled;
      if (L.take().some(([type]) => type === "wreck")) wrecks[L.wrecked] = (wrecks[L.wrecked] ?? 0) + 1;
      // Start again from another place, now and then or after a wreck.
      if (i % 1000 === 999 || (L.wrecked && i % 100 === 99)) {
        L.secure();
        run(L, 90);
        assert(still(L), `${key} does not stop after ${L.wrecked ?? "being left"}: ${L.v} ${L.rake.v}`);
        L.reset();
        move(L, spots[Math.floor(random() * 3)]);
      }
    }
  }
  notes.push("mashing goes " + gone.toFixed(0) + " m and wrecks " + JSON.stringify(wrecks));
  assert(gone > 400, "mashing gets somewhere");
});

// ---------------------------------------------------------------- The voice

const rate = 48000;
// Four stretches of sound: stack, cab, gear and dome.
function sound(seconds, state, fit = {}) {
  const v = new EngineVoice(rate, fit), block = 128, n = Math.ceil((rate * seconds) / block) * block;
  const out = [0, 1, 2, 3].map(() => new Float32Array(n)), part = out.map(() => new Float32Array(block));
  let theta = 0;
  for (let i = 0; i < n; i += block) {
    if (i % (block * 6) === 0) {
      const now = state(i / rate, v) ?? {};
      theta += ((now.turns ?? 0) * 2 * PI * block * 6) / rate;
      v.set({ ...now, theta });
    }
    v.render(...part);
    part.forEach((x, k) => out[k].set(x, i));
  }
  return out;
}
const rms = (x, a = 0, b = x.length / rate) => { let e = 0; const [i, j] = [a, b].map((v) => Math.floor(v * rate)); for (let k = i; k < j; k++) e += x[k] ** 2; return sqrt(e / (j - i)); };
const peak = (x) => x.reduce((a, b) => max(a, abs(b)), 0);
const db = (x) => 20 * Math.log10(x + 1e-12);
const fits = engines.map((e) => ({ drivers: e.drivers, bore: e.bore, pitch: e.whistle.pitch, bell: e.bell, cars: [[8, 0.5], [12, 0.5]] }));

// Everything at once and at its loudest stays a number and under full scale.
await check("loud and quiet", () => {
  const all = Object.fromEntries(Object.keys(quiet()).map((k) => [k, 1]));
  for (const fit of fits) {
    const loud = sound(1.2, (now, v) => {
      if (!v.struck) for (const [i, name] of ["bell", "door", "latch", "valve", "link", "log", "scoop", "tip", "crash"].entries()) v.strike(name, 1, i * 0.1);
      v.struck = true;
      return { ...all, turns: 4 * now, speed: 10 * now, bend: 0.05 };
    }, fit);
    loud.forEach((x, k) => {
      assert(x.every(Number.isFinite), "output " + k);
      assert(peak(x) <= 1, `output ${k} reaches ${peak(x)}`);
      assert(rms(x) > 0.01 && rms(x) < 0.7, `output ${k} at ${db(rms(x))} dB`);
    });
    // Hard work without a crash keeps a margin.
    const work = sound(1, () => ({ turns: 3, speed: 8, beat: 1, chest: 0.95, cutoff: 0.84, trestle: 1, pressure: 1, whistle: 1, safety: 1, blower: 1 }), fit);
    work.forEach((x, k) => assert(peak(x) < 0.995, `output ${k} reaches ${peak(x)} at work`));
    const idle = sound(1, () => ({ pressure: 0.9 }), fit);
    idle.forEach((x, k) => assert(peak(x) < 0.02 && db(rms(x)) < -45, `output ${k} hums at ${db(rms(x))} dB`));
  }
});

// Two cylinders, both ends: four beats for each turn of the wheels.
await check("four beats to a turn", () => {
  for (const [i, fit] of fits.entries())
    for (const turns of i ? [0.5] : [0.3, 0.8]) {
      const seconds = 5;
      const [stack] = sound(seconds + 0.5, () => ({ turns, speed: 1, beat: 0.8, chest: 0.8, cutoff: 0.8, pressure: 0.9 }), fit);
      // Loudness in steps of 10 ms. A beat is a rise well above the lull before it.
      const env = Array.from({ length: Math.floor(seconds * 100) }, (_, i) => rms(stack, 0.5 + i / 100, 0.5 + (i + 1) / 100));
      const top = max(...env);
      let beats = 0, armed = true;
      for (const e of env) {
        if (armed && e > 0.45 * top) { beats++; armed = false; }
        if (e < 0.2 * top) armed = true;
      }
      near(beats, 4 * turns * seconds, 1, `beats at ${turns} turns a second`);
    }
});

// The whistle of each engine has its own note. A bell rings on, and dies away.
await check("whistle and bell", () => {
  for (const [i, e] of engines.entries()) {
    const [, , , dome] = sound(1.5, (now) => ({ pressure: 0.95, whistle: now > 0.1 ? 1 : 0 }), fits[i]);
    let best = [0, 0];
    for (let f = 150; f < 4000; f *= 1.008) {
      let re = 0, im = 0;
      for (let k = 0; k < rate / 5; k++) { const w = (2 * PI * f * k) / rate; re += dome[k + rate] * cos(w); im += dome[k + rate] * sin(w); }
      if (hypot(re, im) > best[0]) best = [hypot(re, im), f];
    }
    near(best[1] / e.whistle.pitch, 1, 0.03, `${e.key} whistles at ${best[1]}`);
    const [, , , bell] = sound(4, (now, v) => { if (!v.struck) v.strike("bell", 1, 0.2); v.struck = true; return { pressure: 0 }; }, fits[i]);
    assert(peak(bell.subarray(0, 0.19 * rate)) < 1e-4, "silent before the stroke");
    const loud = [0.2, 1, 2, 3].map((a) => db(rms(bell, a, a + 0.5)));
    assert(loud[0] > -35 && loud[1] > loud[0] - 20, `${e.key} bell ${loud}`);
    for (let k = 1; k < 4; k++) assert(loud[k] < loud[k - 1] - 2, `${e.key} bell decays ${loud}`);
  }
  assert.equal(new Set(engines.map((e) => e.whistle.pitch)).size, 3);
});

// Steam comes on with a rush, not with a click: it starts small, and no step
// from one sample to the next is larger than those of the same noise later on.
await check("no clicks", () => {
  const step = (x, a, b) => { let far = 0; for (let i = Math.floor(a * rate); i < b * rate; i++) far = max(far, abs(x[i] - x[i - 1])); return far; };
  for (const fit of fits.slice(1, 2))
    for (const [k, name, on] of [[3, "whistle", { whistle: 1 }], [3, "safety", { safety: 1 }], [0, "blower", { blower: 1 }], [1, "injector", { injector: 1 }], [2, "cocks", { cocks: 1, chest: 1, cutoff: 0.8 }], [0, "exhaust", { turns: 0.4, beat: 1, chest: 1, cutoff: 0.8 }]]) {
      const x = sound(1.6, (now) => ({ pressure: 0.95, ...(now > 0.1 ? on : {}) }), fit)[k];
      const first = peak(x.subarray(0, 0.101 * rate)), start = step(x, 0.05, 0.2), later = step(x, 0.6, 1.6);
      assert(peak(x) > 0.02, name + " is heard");
      assert(first < 0.06, `${name} starts at ${first}`);
      assert(start < 1.15 * later, `${name} jumps by ${start}, and later by ${later}`);
    }
});

// ------------------------------------------------------------------ The cab

// A canvas that takes every stroke and draws nothing.
const pen = new Proxy({}, { get: (o, k) => o[k] ?? (() => new Proxy({ width: 10 }, { get: (m, n) => m[n] ?? (() => {}) })), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => pen }) };

// The list that the panel and the manual read names things that are in the cab, each with a key of its own.
await check("controls and cab", async () => {
  const { buildEngine } = await import("./src/engineModel.js");
  for (const e of engines) {
    const controls = cabControls(e), built = buildEngine(e), names = built.grabs.map((m) => m.userData.control);
    const elsewhere = ["lamp", "fireman", "pin", "leave"], ids = controls.map((c) => c.id), keys = controls.flatMap((c) => c.keys);
    assert.equal(new Set(ids).size, ids.length, "ids are unique");
    assert.equal(new Set(keys).size, keys.length, "keys are unique: " + keys);
    assert.deepEqual(ids.filter((id) => !elsewhere.includes(id)).sort(), [...names].sort(), e.key + " has a handle for each control");
    for (const c of controls) assert(c.name && c.does && (c.kind === "read") === !c.keys.length, c.id);
    e.feeds.forEach((f, i) => {
      const c = controls.find((q) => q.id === "feed" + i);
      assert(c.name === f.name && c.keys.length === 1 && c.keys[0] === f.key, f.name);
    });
    // Handles lie inside the cab, within reach, and are not in each other's way.
    built.group.updateMatrixWorld(true);
    const { cab } = built, boxes = built.grabs.map((m) => [m.userData.control, new t.Box3().setFromObject(m)]);
    for (const [name, box] of boxes) {
      const at = box.getCenter(new t.Vector3());
      assert(!box.isEmpty() && at.x > cab.back - 0.3 && at.x < cab.front + 1.4 && abs(at.z) < cab.half + 0.1 && at.y > cab.floor && at.y < cab.floor + 2.3, `${e.key}: ${name} is at ${at.toArray()}`);
    }
    // No part of the drawing is broken.
    built.group.traverse((m) => { if (m.geometry) assert(m.geometry.attributes.position.array.every(Number.isFinite), m.name); });

    // Levers, wheels and valves follow the controls, and come back.
    const L = make(e.key), pose = () => { for (let i = 0; i < 90; i++) built.show(L, 1, 1 / 30); built.group.updateMatrixWorld(true); };
    const shape = (node) => [...node.position.toArray(), node.rotation.x, node.rotation.y, node.rotation.z];
    const rest = { throttle: 0, reverse: 0, brake: 0, blower: 0, damper: 0, feeds: [0, 0], cocks: false, sand: false, door: false, whistle: 0, bell: false };
    const set = { throttle: 1, reverse: 1, brake: 1, blower: 1, damper: 1, cocks: true, sand: true, door: true, whistle: 1 };
    Object.assign(L.ctl, structuredClone(rest));
    pose();
    const parts = { ...Object.fromEntries(Object.keys(set).map((k) => [k, set[k]])), feed0: 1, feed1: 1 };
    const nodes = Object.fromEntries(built.grabs.map((m) => [m.userData.control, m.userData.node]));
    const before = Object.fromEntries(Object.keys(parts).map((k) => [k, shape(nodes[k])]));
    for (const k of Object.keys(parts)) {
      const put = (v) => { if (k.startsWith("feed")) L.ctl.feeds[+k.at(-1)] = v; else L.ctl[k] = v; };
      put(parts[k]);
      pose();
      const far = (id) => max(...shape(nodes[id]).map((v, i) => abs(v - before[id][i])));
      assert(far(k) > 0.03, `${e.key}: ${k} moves by ${far(k)}`);
      for (const other of Object.keys(parts)) if (other !== k) assert(far(other) < 0.005, `${e.key}: ${k} moves ${other}`);
      put(k.startsWith("feed") ? 0 : rest[k]);
      pose();
      assert(far(k) < 0.005, `${e.key}: ${k} comes back`);
    }
    // The bell rope swings, the needle follows the steam, the glass the water, the wheels the road.
    L.ctl.bell = true;
    for (let i = 0; i < 20; i++) built.show(L, i / 7, 1 / 7);
    assert(abs(shape(nodes.bell)[1] - built.moving.throttle.position.y) > 0 && max(...Array.from({ length: 12 }, (_, i) => { built.show(L, i / 9, 1 / 9); return abs(built.moving.bell.rotation.z); })) > 0.3, "the bell swings");
    const read = () => { built.show(L, 1, 1 / 30); return [built.moving.needle.rotation.x, built.moving.water.scale.y]; };
    const [needle, glass] = read();
    L.boiler.t -= 15;
    L.boiler.water *= 0.9;
    const [lower, less] = read();
    assert(needle !== lower && less < glass - 0.1, "gauge and glass");
  }
});

// --------------------------------------------------------------- The manual

// Every handle and key of an engine is in its own book.
if (!fs.existsSync("src/manual.js")) skipped.push("manual: src/manual.js does not exist");
else await check("manual", async () => {
  const { manualPages } = await import("./src/manual.js");
  const books = [];
  for (const e of engines) {
    const pages = manualPages(e, lineOf(e));
    assert(Array.isArray(pages) && pages.length > 1, e.key + " has pages");
    assert.equal(new Set(pages.map((p) => p.id)).size, pages.length, "page ids are unique");
    for (const { id, title, html } of pages) {
      assert(id && title && typeof html === "string" && html.length > 40, `${e.key}: ${id}`);
      assert(!/undefined|NaN|\[object|\$\{/.test(title + html), `${e.key}: ${id} has a hole in its text`);
      const open = [];
      const bare = html.replace(/<!--[^]*?-->/g, "").replace(/<(\/?)([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi, (_, shut, tag, rest) => {
        tag = tag.toLowerCase();
        if (shut) assert.equal(open.pop(), tag, `${e.key}: ${id} shuts </${tag}>`);
        else if (!/^(area|br|col|hr|img|input|link|meta|source|wbr)$/.test(tag) && !rest.endsWith("/")) open.push(tag);
        return " ";
      });
      assert.deepEqual(open, [], `${e.key}: ${id} leaves tags open`);
      assert(!/[<>]/.test(bare), `${e.key}: ${id} has a stray bracket`);
    }
    const text = pages.map((p) => p.title + " " + p.html).join(" ").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&(rsquo|#39|#x27|apos);/g, "’").replace(/&uarr;/g, "↑").replace(/&darr;/g, "↓").replace(/&larr;/g, "←").replace(/&rarr;/g, "→").replace(/\s+/g, " ");
    const missing = [];
    for (const c of cabControls(e)) {
      if (!text.toLowerCase().includes(c.name.toLowerCase())) missing.push(c.name);
      for (const key of c.keys) if (!new RegExp(`(^|[^A-Za-z])${key}([^A-Za-z]|$)`).test(text)) missing.push(`${c.name} [${key}]`);
    }
    assert.deepEqual(missing, [], e.key + " leaves out controls");
    assert(text.includes(e.name), e.key + " names its engine");
    books.push(text);
  }
  assert.equal(new Set(books).size, 3, "each engine has its own book");
});

for (const [name, e] of failures) console.error(`FAILED ${name}: ${e.name === "AssertionError" ? e.message : e.stack}`);
for (const why of skipped) console.warn("NOT RUN " + why);
if (process.argv.includes("-v")) console.log(notes.join("\n"));
console.log(`Verified ${count - failures.length} of ${count} groups of tests of ${engines.length} locomotives in ${((performance.now() - began) / 1000).toFixed(1)} s`);
if (failures.length) process.exitCode = 1;
