// Tests of the yards of the lake railway: the switches, the turntables, the cars that
// stand by themselves, the coal and the rope. The last ones work whole round trips.
import assert from "node:assert/strict";
import fs from "node:fs";
import z from "node:zlib";
import * as t from "three";
import { Line } from "../src/engines/rails.js";
import { engines } from "../src/engines/engines.js";
import { randomSeries } from "../src/evening.js";
import { Locomotive } from "../src/engines/locomotive.js";
import { decode } from "../src/scene.js";
import { Yard } from "../src/engines/yard.js";

const began = performance.now(), failures = [], notes = [];
let count = 0;
const only = process.argv.slice(2).find((a) => a[0] !== "-"); // part of a name, to run only those
async function check(name, body) {
  if (only && !name.includes(only)) return;
  count++;
  try { await body(); } catch (e) { failures.push([name, e]); }
}
const { abs, max, min, hypot, sign, sqrt, cos } = Math;
const index = JSON.parse(z.gunzipSync(fs.readFileSync("public/coast/index.gz"))), { place } = index, plan = place.yards;
const spec = engines.find((e) => e.yard), { length } = spec, each = spec.cars.length + spec.cars.gap;
const yardEnds = new Yard(place.railways, plan, spec).ends;
const near = (a, b, far, what) => assert(abs(a - b) <= far, `${what}: ${a} is not within ${far} of ${b}`);
function begin() {
  const yard = new Yard(place.railways, plan, spec), loco = new Locomotive(spec, new Line(place.railways[spec.line]));
  yard.reset(loco);
  return { yard, loco };
}
const middle = ({ loco }) => loco.line.spot(loco.s - length / 2);
// Set the engine down somewhere, without her cars or with them behind her.
function put(w, u, way = 1, cars = false, track = 0) {
  const { yard, loco } = w;
  if (!cars) { loco.behind.length = 0; loco.coupled = false; loco.weigh(); }
  loco.v = loco.rim = loco.rake.v = 0;
  yard.lay({ track, u, way });
  return w;
}
function advance({ yard, loco }, seconds, hand = () => {}) {
  const seen = {};
  for (let i = 0; i < seconds * 30; i++) {
    if (hand(loco.ctl, i / 30) === true) break;
    loco.step(1 / 30);
    yard.step(1 / 30);
    for (const [type] of [...loco.take(), ...yard.take()]) seen[type] = (seen[type] ?? 0) + 1;
  }
  return seen;
}
// All six cars are somewhere, each once, and none inside another or inside the engine.
function sound({ yard, loco }, what) {
  const held = [...yard.held()], cut = yard.cuts.flatMap((c) => c.cars.map((car) => [car, car])), away = yard.rope?.cars ?? [];
  const ids = [...held, ...cut].map(([c]) => c.id).concat(away.map(({ car }) => car.id)).sort();
  assert.deepEqual(ids, [0, 1, 2, 3, 4, 5], what + ": cars");
  const at = [...held, ...cut].map(([, { track, u }]) => yard.tracks[track].at(u).slice(0, 2)).concat(away.map(({ w }) => yard.wharf.at(w + yard.rope.d).slice(0, 2)));
  for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) assert(hypot(a[0] - b[0], a[1] - b[1]) > 2, `${what}: two cars in one place`);
  const [x, y] = loco.line.at(loco.s - length / 2);
  for (const a of at) assert(hypot(a[0] - x, a[1] - y) > 2, what + ": a car inside the engine");
  assert(yard.cuts.every((c) => c.cars.every((q) => q.load >= 0 && q.load <= 1)) && loco.trainMass >= loco.behind.length * spec.cars.tare - 1e-6);
}

await check("the plan fits its tracks", () => {
  const { yard } = begin(), [main] = yard.tracks;
  const long = spec.cars.count * each;
  for (const [i, end] of yard.ends.entries()) {
    const loop = yard.tracks[i + 1], [a, b] = plan[end.key].loop;
    for (const [u, s] of [[a, 0], [b, loop.length]]) assert(hypot(...main.at(u).map((v, k) => v - loop.at(s)[k])) < 0.05, end.key + " loop meets the line");
    // Room for all the cars between the places where the tracks come too close.
    let clear = 0;
    for (let s = 0; s < loop.length; s += 0.5) {
      const [x, y] = loop.at(s);
      let gap = Infinity;
      for (let u = a; u <= b; u += 0.25) { const [p, q] = main.at(u); gap = min(gap, hypot(p - x, q - y)); }
      if (gap > 2.15) clear += 0.5;
    }
    assert(clear > long + 4, `${end.key} has ${clear} m for ${long} m of cars`);
    // The table is level and straight, and lies between the loop and the end.
    const [p, m, q] = [-plan.radius, 0, plan.radius].map((d) => [...main.at(end.table + d)]);
    near(p[2], q[2], 0.02, end.key + " table is level");
    near(cos(Math.atan2(m[1] - p[1], m[0] - p[0]) - Math.atan2(q[1] - m[1], q[0] - m[0])), 1, 0.001, "table is straight");
    assert((end.table - end.outer) * end.out > plan.radius, "the table clears the switch");
  }
  assert(plan.lake.stage[1] - plan.lake.stage[0] > long - spec.cars.length);
  assert(plan.pike.kip[1] - plan.pike.kip[0] > long);
  assert(length < 2 * plan.radius - 1.5, "she fits the table with room to miss the middle");
  // The rope stops short of the cars that always stand at the end of the wharf.
  assert(yard.wharf.length > 340);
});

await check("the line follows the switches", () => {
  const w = begin(), { yard, loco } = w;
  assert.equal(loco.s, spec.front);
  const u = middle(w).u;
  assert.equal(loco.line.parts.length, 1);
  near(loco.line.length, yard.tracks[0].length, 0.01, "one line with all switches set for it");
  const [lakeIn, lakeOut, pikeIn, pikeOut] = yard.switches;
  assert.equal(yard.throw(pikeIn), null);
  near(middle(w).u, u, 1e-6, "she does not move when a switch is thrown");
  assert.deepEqual(loco.line.parts.map((p) => p.track), [0, 2]);
  assert.equal(yard.halt[1].kind, "switch", "the far switch is against the siding");
  yard.throw(pikeOut);
  assert.deepEqual(loco.line.parts.map((p) => p.track), [0, 2, 0]);
  // Whatever the switches and wherever she stands, places on the line and on the tracks agree.
  for (const [x, way] of [[6.5, 1], [6.5, -1], [40, 1], [900, -1], [1700, 1], [1820, -1], [1862, 1], [1880, -1]])
    for (let bits = 0; bits < 16; bits++) {
      yard.switches.forEach((s, i) => { s.set = (bits >> i) & 1; });
      put(w, x, way);
      const here = middle(w);
      near(here.u, x, 1e-6, "stays put");
      assert.equal(here.way, way);
      const { line } = loco;
      for (let s = 1; s < line.length - 1; s += 7.3) {
        const { track, u: v } = line.spot(s);
        near(line.find(track, v), s, 1e-6, "there and back");
        const [a, b] = [line.at(s).slice(), yard.tracks[track].at(v)];
        assert(hypot(a[0] - b[0], a[1] - b[1]) < 0.05, `s ${s} is off its track`);
      }
      // No kinks where one track passes into another.
      for (let s = 2; s < line.length - 2; s += 0.5) assert(abs(line.curve(s, 2)) < 0.12, `a kink of ${line.curve(s, 2)} at ${s}, switches ${bits}`);
      for (const from of line.from.slice(1)) near(line.heading(from + 0.4, 0.3), line.heading(from - 0.4, 0.3), 0.06, "the switch turns her gently");
    }
  assert(lakeIn.at > lakeOut.at);
  // On a siding she can always reach the switch at each end of it, however it is set.
  for (const [i, end] of yard.ends.entries()) for (let bits = 0; bits < 16; bits++) for (const way of [1, -1]) {
    yard.switches.forEach((s, k) => { s.set = (bits >> k) & 1; });
    put(w, yard.tracks[i + 1].length / 2, way, false, i + 1);
    const names = [yard.next(1), yard.next(-1)].map((m) => m?.sw);
    assert(names.every((s) => s?.loop === end.loop) && names[0] !== names[1], `${end.key} siding, switches ${bits}`);
  }
});

await check("no switch moves under a train", () => {
  const w = begin(), { yard, loco } = w, sw = yard.switches[2];
  for (let u = sw.at - 40; u < sw.at + 45; u += 1) {
    put(w, u, 1, true);
    const rear = loco.tail - loco.line.find(0, sw.at), nose = loco.s - loco.line.find(0, sw.at), over = rear < 6 && nose > -2;
    if (abs(rear - 6) > 1.1 && abs(nose + 2) > 1.1) assert.equal(yard.occupied(sw), over, `from ${rear} to ${nose}`);
  }
  put(w, sw.at + 10, 1, true);
  assert.equal(yard.throw(sw), "occupied");
  assert.equal(sw.set, 0);
  // Nor under cars that were left on it.
  loco.setOut();
  put(w, sw.at + 40);
  assert.equal(yard.throw(sw), "occupied");
});

await check("coupling, one car or all", () => {
  const w = begin(), { yard, loco } = w, full = loco.trainMass;
  assert.equal(loco.setOut(true), 1);
  assert.equal(loco.behind.length, 5);
  near(loco.trainMass, (full * 5) / 6, 1, "lighter by one car");
  loco.setOut(true);
  assert.equal(yard.cuts.length, 1, "cars left beside each other stay together");
  assert.equal(yard.cuts[0].cars.length, 2);
  sound(w, "two dropped");
  loco.setOut();
  assert.equal(yard.cuts.length, 1);
  assert(!loco.coupled && !loco.behind.length && loco.setOut() === 0 && !loco.trainMass);
  sound(w, "all dropped");
  loco.v = 1;
  assert.equal(loco.setOut(), 0);
  loco.v = 0;
  // Up to them again from behind and from before: she couples at either end.
  for (const way of [1, -1]) {
    const v = begin(), at = middle(v).u;
    v.loco.setOut();
    if (way < 0) put(v, at - 60, 1);
    const seen = advance(v, 60, (c) => { Object.assign(c, { reverse: -way, throttle: abs(v.loco.v) < 0.8 ? 0.5 : 0, brake: 0, cocks: true, sand: true }); return v.loco.crewed; });
    assert.equal(seen.couple, 1);
    assert.equal(v.loco.behind.length + v.loco.before.length, 6);
    assert.equal(v.loco.before.length, way > 0 ? 0 : 6);
    assert(!v.loco.wrecked && v.loco.brakes === 1, "their brakes are tied down");
    sound(v, "coupled again");
    // Brakes of cars before her hold and let go as well.
    v.loco.ctl.brake = 0;
    const s = v.loco.s;
    v.loco.ctl.throttle = 0;
    advance(v, 6);
    near(v.loco.s, s, 1, "held by the brakes");
  }
  // At a run she breaks.
  const v = begin();
  v.loco.setOut();
  v.loco.s += 12;
  v.loco.v = v.loco.rim = -5;
  v.loco.ctl.brake = 0;
  advance(v, 6);
  assert.equal(v.loco.wrecked, "track");
  sound(v, "after the crash");
  v.loco.reset();
  assert(v.loco.behind.length === 6 && !v.yard.cuts.length && !v.loco.wrecked && v.loco.s === spec.front, "begin again");
});

await check("cars foul of the track stop her", () => {
  const w = begin(), { yard, loco } = w, sw = yard.switches[2];
  put(w, sw.at + 35, 1, true);
  loco.setOut(); // on the line, over the narrow part of the loop
  put(w, sw.at - 30);
  const cars = yard.cuts[0].cars;
  cars.forEach((c, i) => { c.u = sw.at + 11 + i * each; });
  yard.throw(sw);
  assert.equal(yard.halt[1].kind, "foul");
  const seen = advance(w, 60, (c) => { Object.assign(c, { reverse: 1, throttle: loco.v < 1 ? 0.5 : 0, brake: loco.v > 1.2 ? 1 : 0, cocks: true }); });
  assert(seen.bump && !loco.wrecked && !loco.crewed, `a soft stop: ${JSON.stringify([seen, loco.wrecked, loco.v, loco.s, loco.bounds])}`);
  sound(w, "foul");
});

await check("the slate knows where the cars may stand", () => {
  for (const [i, end] of yardEnds.entries()) {
    let good = 0;
    for (let far = 10; far < abs(end.outer - end.inner) - 1; far += 0.25) {
      // The last car stands so far beyond the first switch. Cut off there, does she get by?
      const w = begin(), { yard, loco } = w, inner = yard.ends[i].inner, long = loco.rakeLength + loco.spec.length / 2;
      put(w, inner + end.out * (far + long), end.out, true);
      const says = yard.order(), rake = loco.rakeLength;
      if (/in the clear/.test(says)) good++;
      loco.setOut();
      yard.switches.filter((s) => s.loop === end.loop).forEach((s) => { s.set = 1; });
      put(w, end.table, -end.out);
      const free = !yard.halt.some((h) => h.kind === "foul") && loco.bounds[1] > yard.tracks[i + 1].length;
      if (/in the clear/.test(says)) assert(free, `${end.key} ${far} m with ${rake} m of cars: ${says} ${JSON.stringify(yard.halt.map((h) => h.kind))}`);
    }
    assert(good * 0.25 > 6, `${end.key} has ${good * 0.25} m to stop in`);
  }
});

await check("the turntables", () => {
  for (const [k, end] of [[0, -1], [1, 1]]) {
    const w = begin(), { yard, loco } = w, table = yard.tables[k];
    assert.equal(yard.turn(), "off");
    put(w, table.at, end, true);
    assert.equal(yard.turn(), "cars");
    for (const off of [2, -2]) { put(w, table.at + off, end); assert.equal(yard.turn(), "off"); }
    put(w, table.at + 0.9, end);
    loco.v = 0.5;
    assert.equal(yard.turn(), "moving");
    loco.v = 0;
    const before = [loco.s, loco.s - length].map((s) => loco.line.at(s).slice(0, 2));
    assert.equal(yard.turn(), null);
    assert.equal(yard.turn(), "turning");
    // Steam on a table that turns moves nothing.
    const s = loco.s;
    const seen = advance(w, 10, (c) => { Object.assign(c, { throttle: 0.6, brake: 0, cocks: true, reverse: 1 }); });
    assert(loco.s === s && !loco.v && !seen.turned);
    Object.assign(loco.ctl, { throttle: 0, brake: 1 });
    assert(advance(w, 12).turned);
    // Front and rear have changed places about the middle of the table.
    const [x, y] = yard.tracks[0].at(table.at), after = [loco.s, loco.s - length].map((v) => loco.line.at(v).slice(0, 2));
    before.forEach((p, i) => assert(hypot(2 * x - p[0] - after[i][0], 2 * y - p[1] - after[i][1]) < 0.15, `${table.id} turns about its middle`));
    assert.equal(middle(w).way, -end);
    // The hill and the wet rail are on the other side of her now.
    assert(!loco.held && loco.wet.every(([a, b]) => a < b && a > loco.s));
    assert(!yard.turn(), "and round again");
    advance(w, 19);
    assert.equal(middle(w).way, end);
    near(loco.s, s, 0.01, "back where she was");
  }
});

await check("coal in", () => {
  const w = begin(), { yard, loco } = w, [a, b] = plan.lake.stage;
  loco.behind.forEach((c) => { c.load = 0; });
  loco.weigh();
  const light = loco.trainMass;
  near(light, 6 * spec.cars.tare, 1, "empty");
  put(w, (a + b) / 2 + (6 * each + length) / 2, 1, true);
  assert.equal(yard.fillable(), 6);
  loco.v = 0.4;
  yard.step(1);
  assert.equal(loco.trainMass, light, "not while they move");
  loco.v = 0;
  const seen = advance(w, 40);
  assert(seen.fill === 6 && seen.filled === 1 && !yard.busy, JSON.stringify(seen));
  near(loco.trainMass, 6 * spec.cars.mass, 1, "full");
  // Cars by themselves are filled as well.
  loco.behind.forEach((c) => { c.load = 0; });
  loco.setOut();
  put(w, 200);
  advance(w, 40);
  assert(yard.cuts[0].cars.every((c) => c.load === 1));
});

await check("coal out", () => {
  const w = begin(), { yard, loco } = w, [a] = plan.pike.kip;
  // Pushed on by an engine that looks home, cars first.
  put(w, a - length / 2 + 0.4, -1, true);
  assert([...yard.held()].every(([, p]) => p.u > a));
  advance(w, 20);
  assert(!yard.rope, "not while the engine holds them");
  loco.setOut();
  advance(w, 20);
  assert(!yard.rope, "nor while she stands against them");
  put(w, a - 12, -1);
  const rest = yard.cuts[0].cars.map((c) => c.u);
  advance(w, 10);
  assert(yard.rope && !yard.cuts.length);
  // The kip is closed while the rope is out.
  assert.equal(yard.halt[0].kind, "rope");
  let low = 0, longest = 0;
  const seen = advance(w, 400, () => {
    if (!yard.rope) return true;
    sound(w, "on the rope");
    longest = max(longest, yard.rope.d);
    low = min(low, yard.wharf.at(yard.rope.cars[0].w + yard.rope.d)[2]);
  });
  assert.equal(yard.delivered, 6);
  assert(low < -40 && longest > 280 && seen.dump === 6, `down to ${low}, out ${longest}`);
  yard.cuts[0].cars.forEach((c, i) => { near(c.u, rest.toSorted((p, q) => q - p)[i], 0.01, "each comes back to its place"); assert.equal(c.load, 0); });
  assert.notEqual(yard.halt[0].kind, "rope");
  advance(w, 20);
  assert(!yard.rope, "empty cars stay");
  // The bunker lies under them: B and BB fix its place. See coal_wharf.py.
  const [x] = yard.wharf.at(yard.wharf.length - 22.3);
  assert(x < -566 && x > -611);
});

// Everything at random, for a long time. Nothing is lost and nothing overlaps.
await check("mashed yards", () => {
  const random = randomSeries(1872), done = {};
  let gone = 0, wrecks = 0;
  for (let game = 0; game < 24; game++) {
    const w = begin(), { yard, loco } = w, [end] = [yard.ends[game % 2]];
    if (game % 4 > 1) loco.behind.forEach((c) => { c.load = 0; });
    put(w, end.out > 0 ? end.inner + 20 : end.inner - 20, game % 3 ? end.out : -end.out, true);
    if (game % 3 === 0) put(w, end.out > 0 ? end.table - 2 : end.table + 2, -end.out, true);
    let way = 1, pace = 1, still = 0;
    for (let i = 0; i < 2600; i++) {
      const r = random(), c = loco.ctl;
      if (r < 0.012) way = -way;
      if (r > 0.99) pace = 0.4 + random() * 2.2;
      if (r > 0.98 && r < 0.985) still = 25;
      still--;
      const v = loco.v * way;
      Object.assign(c, { reverse: way, throttle: still < 0 && v < pace ? 0.45 : 0, brake: v < -0.05 || v > pace || still > 0 ? 1 : 0, cocks: true, sand: true });
      loco.brakesTo = still > 0 ? 1 : 0;
      if (r > 0.1 && r < 0.13) { const why = yard.throw(yard.switches[Math.floor(random() * 4)]); done[why ?? "thrown"] = (done[why ?? "thrown"] ?? 0) + 1; }
      if (r > 0.13 && r < 0.14 && loco.setOut(random() < 0.6)) done.cut = (done.cut ?? 0) + 1;
      if (r > 0.14 && r < 0.2 && !yard.turn()) done.turn = (done.turn ?? 0) + 1;
      const was = loco.travelled;
      loco.step(0.12);
      yard.step(0.12);
      gone += loco.travelled - was;
      for (const [type] of [...loco.take(), ...yard.take()]) if (["couple", "lower", "fill"].includes(type)) done[type] = (done[type] ?? 0) + 1;
      sound(w, `game ${game} step ${i}`);
      const [low, high] = loco.bounds;
      assert(Number.isFinite(loco.s) && loco.s <= high + 0.6 && loco.rear >= low - 0.6 || loco.wrecked, `game ${game} step ${i}: from ${loco.rear} to ${loco.s}, bounds ${low} to ${high}`);
      assert.equal(typeof yard.order(), "string");
      assert(!/undefined|NaN/.test(yard.order()));
      if (loco.wrecked) { wrecks++; break; }
    }
  }
  notes.push(`mashing goes ${gone.toFixed(0)} m, ${wrecks} wrecks, ${JSON.stringify(done)}`);
  for (const k of ["thrown", "occupied", "cut", "turn", "couple"]) assert(done[k] > 3, `${k}: ${done[k]}`);
});

// The engine and the cars pass everything that stands beside the tracks, and the cars on
// the rope everything on the incline.
await check("the way is clear", () => {
  const { yard } = begin(), cells = new Map(), key = (x, y) => Math.floor(x / 3) * 100003 + Math.floor(y / 3), wrong = new Map();
  const ways = [["line", yard.tracks[0], 1.05, 3.3], ["siding at the lake", yard.tracks[1], 1.05, 3.3], ["siding at Pike", yard.tracks[2], 1.05, 3.3], ["incline", yard.wharf, 0.95, 1.9]];
  for (const [name, line, half, high] of ways)
    // Cars stand for good beyond the bunker.
    for (let s = 1; s < line.length - (name === "incline" ? 22.6 : 1); s += 0.5) {
      const [x, y, z] = line.at(s), a = line.heading(s, 1), spot = { name, s, x, y, z, half, high, c: cos(a), d: Math.sin(a) };
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
        const k = key(x + i * 3, y + j * 3);
        if (!cells.has(k)) cells.set(k, new Set());
        cells.get(k).add(spot);
      }
    }
  function meet(x, y, z, what) {
    for (const q of cells.get(key(x, y)) ?? []) {
      const u = (x - q.x) * q.c + (y - q.y) * q.d, l = (y - q.y) * q.c - (x - q.x) * q.d, h = z - q.z;
      if (abs(u) > 0.3 || abs(l) > q.half || h < 0.4 || h > q.high) continue;
      const at = `${q.name} ${Math.round(q.s / 3) * 3} m`;
      if (!wrong.has(at)) wrong.set(at, `${what} ${h.toFixed(1)} m over the rail and ${l.toFixed(1)} m left`);
    }
  }
  function beside(p, corners) {
    const [w, e, n, o] = [min(...corners.map((k) => p[k])), max(...corners.map((k) => p[k])), min(...corners.map((k) => -p[k + 2])), max(...corners.map((k) => -p[k + 2]))].map((v) => Math.floor(v / 3) * 3);
    for (let x = w; x <= e; x += 3) for (let y = n; y <= o; y += 3) if (cells.has(key(x, y))) return true;
    return false;
  }
  const files = ["base", ...index.tiles].map((k) => `public/coast/${k}.bin`);
  for (const file of files) {
    const raw = fs.readFileSync(file), data = raw[0] === 31 ? z.gunzipSync(raw) : raw, town = new t.Scene();
    decode(data, JSON.parse(data.subarray(0, data.indexOf(10))), town, new t.MeshBasicMaterial());
    for (const { geometry: { attributes: { position: { array: p } }, index: { array: tri } } } of town.children)
      for (let i = 0; i < tri.length; i += 3) {
        const [a, b, c] = [tri[i] * 3, tri[i + 1] * 3, tri[i + 2] * 3];
        const long = max(hypot(p[a] - p[b], p[a + 2] - p[b + 2]), hypot(p[a] - p[c], p[a + 2] - p[c + 2]), hypot(p[b] - p[c], p[b + 2] - p[c + 2]));
        if (!beside(p, [a, b, c])) continue;
        const n = Math.ceil(hypot(long, p[a + 1] - p[b + 1], p[a + 1] - p[c + 1]) / 0.4) + 1;
        for (let j = 0; j <= n; j++) for (let k = 0; k <= n - j; k++) {
          const f = j / n, g = k / n, e = 1 - f - g;
          meet(p[a] * e + p[b] * f + p[c] * g, -(p[a + 2] * e + p[b + 2] * f + p[c + 2] * g), p[a + 1] * e + p[b + 1] * f + p[c + 1] * g, file.slice(13, -4));
        }
      }
  }
  assert(!wrong.size, [...wrong].map((w) => w.join(": ")).join("; "));
});

// A driver who does only what the slate says, with the keys that a player has.
await check("two round trips by the slate", () => {
  const w = begin(), { yard, loco } = w, c = loco.ctl, log = [];
  let clock = 0, last = null, since = 0;
  const step = () => { loco.step(1 / 30); yard.step(1 / 30); loco.supply(1 / 30); loco.take(); yard.take(); clock += 1 / 30; };
  const loads = () => [...loco.behind, ...loco.before].filter((q) => q.load === 1).length;
  function rest() {
    for (let i = 0; i < 400 && (loco.v || i < 60); i++) { Object.assign(c, { throttle: 0, brake: 1, whistle: 0 }); loco.brakesTo = 1; step(); }
    assert.equal(loco.v, 0);
  }
  // Drive one way until something is true of the slate or of the engine. room is what she may still go.
  function run(way, most, room, until, stop = rest) {
    for (let i = 0; i < 30 * 700; i++) {
      if (until()) return stop();
      const v = loco.v * way, left = room();
      let pace = min(most, sqrt(max(0, 0.36 * (left - max(0, v) * 1.5))));
      if (left > 0.05) pace = max(pace, 0.35);
      for (let d = 0; d < 80; d += 8) pace = min(pace, sqrt((0.45 * spec.tip) / max(1e-4, abs(loco.line.curve(loco.s + way * d - length / 2))) + 0.3 * d));
      const climb = loco.line.grade(loco.s, 12) * way;
      loco.brakesTo = v > pace + 0.6 ? 1 : v < pace ? 0 : loco.brakesTo;
      Object.assign(c, {
        reverse: way * (v < 3 || climb > 0.03 ? 1 : 0.7), brake: v > pace + 0.3 ? min(1, v - pace + 0.3) : 0, cocks: v < 1 || loco.condensate > 0.2, sand: climb > 0.03 || loco.slipping,
        throttle: v > pace || (loco.crewed && loco.brakes > 0.6) ? 0 : min(c.throttle + 0.01, climb > 0.03 ? 1 : 0.6),
      });
      step();
      assert(!loco.wrecked, `${loco.wrecked} at ${JSON.stringify(middle(w))} on "${last}"`);
    }
    assert.fail(`she never gets there: "${last}" at ${JSON.stringify(middle(w))}, ${loco.v} m/s, ${JSON.stringify({ ctl: c, p: loco.pressure, water: loco.water, tank: loco.tank, wood: loco.bunker, fire: loco.fire, sand: loco.sandbox, brakes: loco.brakes, bounds: loco.bounds, s: loco.s, chest: loco.chest })}`);
  }
  const free = (way) => () => (way > 0 ? loco.bounds[1] - loco.nose : loco.rear - loco.bounds[0]);
  const wayOut = () => { const e = yard.ends.find((q) => (middle(w).u - q.inner) * q.out > -45 || middle(w).track); return e; };
  const toSwitch = () => { const m = yard.next(c.reverse > 0 ? 1 : -1); assert(!yard.throw(m.sw)); };
  let trips = 0;
  for (let turn = 0; turn < 200 && trips < 2; turn++) {
    const order = yard.order();
    if (order !== last) { log.push(`${(clock / 60).toFixed(1)} ${order}`); since = clock; }
    assert(clock - since < 700, `stuck on "${order}"`);
    last = order;
    const changed = () => yard.order() !== order, e = wayOut();
    if (/^Take the/.test(order)) run(1, 9, free(1), changed);
    else if (/^Draw in/.test(order)) run(1, 3, free(1), () => /^The cars are in the clear/.test(yard.order()));
    else if (/^Too far/.test(order)) run(-1, 1, free(-1), changed);
    else if (/pull the pin \(Q\)|Pull the pin \(Q\)/.test(order)) { rest(); assert.equal(loco.setOut(), 6); }
    else if (/^Run ahead on to the table/.test(order)) {
      const mid = () => loco.line.find(0, e.table) + length / 2 - loco.s;
      run(1, 3, mid, () => mid() < 0.15 && abs(loco.v) < 0.4);
    } else if (/^Turn the table/.test(order)) { assert.equal(yard.turn(), null); while (loco.held) step(); }
    else if (/T, with the bar toward it/.test(order)) {
      rest();
      c.reverse = [1, -1].find((way) => { const m = yard.next(way); return m && order.includes(m.sw.name); });
      assert(c.reverse, `"${order}" from ${JSON.stringify([middle(w), loco.rear, loco.nose, yard.marks.map((m) => [m.sw.id, m.s, m.sw.set])])}`);
      toSwitch();
    } else if (/^Run down the siding|^A little farther/.test(order)) run(1, 3, () => 50, changed);
    else if (/back on to the cars|^Back on to the empty/.test(order)) run(-1, 1.6, () => (loco.meets.behind ? loco.rear - loco.meets.behind.s : 9), () => loco.crewed);
    else if (/^Push the cars back/.test(order)) run(-1, 2, free(-1), changed);
    else if (/^Draw ahead, clear/.test(order)) run(1, 2, () => 20, changed);
    else if (/^The rope|^The gang|^Stand still|^Stop here/.test(order)) { rest(); for (let i = 0; i < 30; i++) step(); }
    else if (/^Set the cars under/.test(order)) run(-1, 1, free(-1), changed);
    else if (/^The cars are empty/.test(order)) run(1, 5, () => 60, changed);
    else if (/^All loaded/.test(order)) { trips++; run(1, 9, free(1), changed, () => {}); }
    else assert.fail(`the slate says "${order}" at ${JSON.stringify(middle(w))}`);
    sound(w, order);
  }
  notes.push(...log);
  assert.equal(trips, 2, "trips");
  assert.equal(yard.delivered, 12);
  assert.equal(loads(), 6);
  notes.push(`two round trips in ${(clock / 60).toFixed(0)} minutes`);
  assert(clock / 60 > 20 && clock / 60 < 70, `${clock / 60} minutes`);
});

// ------------------------------------------------------------- The drawing

const pen = new Proxy({}, { get: (o, k) => o[k] ?? (() => new Proxy({ width: 10 }, { get: (m, n) => m[n] ?? (() => {}) })), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => pen }) };
await check("trains and yards are drawn where they are", async () => {
  const { trains } = await import("../src/engines/trains.js");
  const scene = new t.Scene(), town = trains(scene, place, () => null), train = town.find(spec.key), { yard, loco } = train;
  const inFront = () => { train.model.group.updateMatrixWorld(true); return new t.Vector3(length, 0, 0).applyMatrix4(train.model.group.matrixWorld); };
  const nose = () => { const [x, y] = loco.line.at(loco.s); return [x, y]; };
  const right = (what) => { const v = inFront(), [x, y] = nose(); assert(hypot(v.x - x, -v.z - y) < 0.35, `${what}: ${hypot(v.x - x, -v.z - y)} m off`); };
  right("at the start");
  train.aboard = true;
  loco.setOut();
  yard.lay({ track: 0, u: plan.pike.table, way: 1 });
  town.step(0.05, 0);
  right("on the table");
  const cars = train.cars.map((m) => m.position.toArray());
  let yaw = train.yaw, most = 0, turned = 0;
  assert.equal(yard.turn(), null);
  for (let i = 0; i < 20 * 25; i++) {
    town.step(1 / 25, i / 25);
    const d = Math.atan2(Math.sin(train.yaw - yaw), cos(train.yaw - yaw));
    most = max(most, abs(d));
    turned += d;
    yaw = train.yaw;
  }
  near(turned, Math.PI, 0.02, "half a turn, seen from the cab");
  assert(most < 0.02, `a jerk of ${most}`);
  right("after the turn");
  assert.deepEqual(train.cars.map((m) => m.position.toArray()), cars, "the cars stay where they are");
  for (const m of train.cars) assert(m.children[0].visible, "loaded");
  town.restart(train, 0);
  right("begin again");
  scene.traverse((m) => { if (m.geometry?.attributes.position) assert(m.geometry.attributes.position.array.every(Number.isFinite), m.name); });
  // Someone on foot finds each stand, and cannot walk through cars that were left.
  for (const { at, sw } of train.works.stands) assert.equal(train.works.within(at[0] + 1, at[1], 2), sw);
  loco.setOut();
  yard.lay({ track: 0, u: 1700, way: 1 });
  town.put(train);
  const [car] = yard.cuts[0].cars, [x, y, z] = yard.tracks[0].at(car.u);
  assert(town.fills(x, y, z) && !town.fills(x + 6, y + 6, z));
});

for (const [name, e] of failures) console.error(`FAILED ${name}: ${e.name === "AssertionError" ? e.message : e.stack}`);
if (process.argv.includes("-v")) console.log(notes.join("\n"));
console.log(`Verified ${count - failures.length} of ${count} groups of tests of the yards in ${((performance.now() - began) / 1000).toFixed(1)} s`);
if (failures.length) process.exitCode = 1;
