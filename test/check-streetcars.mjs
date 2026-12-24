// The street cars on their lines, without a screen: where each stands all its life, that
// a line runs by its crews for an hour, and what a change of the date does.
//   node test/check-streetcars.mjs [word of a check] [-v]
//   node test/check-streetcars.mjs --part=2/4    every fourth check, from the second on
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { heightOn, lines, cars, tracks, routeOn } from "./streetcar-routes.mjs";
import { machines, makeMachine } from "../src/streetcars/machines.js";
import { Traffic } from "../src/streetcars/traffic.js";
import { PASS } from "../src/streetcars/route.js";
import { foot, radians, setOut } from "../src/later/fleet/place.js";
import { model } from "../src/later/fleet/models.js";
import { alive, FIRE, LAST, span } from "../src/time.js";

const { abs, hypot, max, min, round } = Math;
const args = process.argv.slice(2), loud = args.includes("-v"), only = args.find((a) => !a.startsWith("-"));
const [part, parts] = (args.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number);
let asked = 0;
const began = performance.now(), failures = [], notes = [];
let count = 0;
async function check(name, body) {
  if (only && !name.includes(only)) return;
  if (asked++ % parts !== part - 1) return;
  count++;
  const from = performance.now();
  try { await body(); } catch (e) { failures.push([name, e]); }
  notes.push(`${((performance.now() - from) / 1000).toFixed(2)} s ${name}`);
}
const log = (...words) => loud && console.log(...words);
const none = (wrong) => assert(!wrong.length, "\n  " + wrong.slice(0, 25).join("\n  ") + (wrong.length > 25 ? `\n  and ${wrong.length - 25} more` : ""));
const heights = new Map();
const height = (x, y, year) => (heights.get(year) ?? heights.set(year, heightOn(year)).get(year))(x, y);
const traffic = (year, more = {}) => {
  const t = new Traffic({ lines, cars, tracks, height, make: makeMachine, ...more });
  t.date(year);
  return t;
};
// Every date at which a car comes or goes or a track of its line changes.
const dates = (() => {
  const all = new Set([FIRE]);
  for (const r of [...cars, ...lines.flatMap((l) => l.routes.flat()).map((id) => tracks.get(id.replace(/^-/, "")))])
    for (const t of span(r)) if (Number.isFinite(t) && t > 1887 && t < LAST) all.add(t);
  return [...all].sort((a, b) => a - b);
})();
const moments = [...dates.flatMap((t) => [t, t - 0.004]), 1893.2].sort((a, b) => a - b);

const crossed = (p, q) => {
  // Two rectangles apart have a line of one of their sides between them.
  for (const ring of [p, q]) for (let i = 0; i < 4; i++) {
    const [a, b] = ring[i], [c, d] = ring[(i + 1) % 4], nx = d - b, ny = a - c;
    const on = (r) => { const v = r.map(([x, y]) => x * nx + y * ny); return [min(...v), max(...v)]; };
    const [k, l] = on(p), [m, n] = on(q);
    if (l <= m || n <= k) return false;
  }
  return true;
};
const rings = (car) => car.at.map(({ x, y, yaw }, i) => foot([x, y], yaw, car.spec.cars[i].long - 0.3, car.spec.cars[i].wide - 0.2));

// ---------------------------------------------------------------- Where they stand

await check("records are whole", () => {
  const wrong = [], ids = new Set();
  for (const c of cars) {
    if (ids.has(c.id)) wrong.push(c.id + " twice");
    ids.add(c.id);
    const line = lines.find((l) => l.id === c.line);
    if (!line) { wrong.push(`${c.id} runs on ${c.line}`); continue; }
    if (!machines[line.kind]) wrong.push(`${line.id} is of the kind ${line.kind}`);
    for (const name of c.cars) if (!model(name).spec) wrong.push(`${c.id} has no model ${name}`);
    const [start, end] = span(c);
    if (!(start < end)) wrong.push(c.id + " is gone before it came");
    if (!c.why || !c.sources?.length || !c.evidence) wrong.push(c.id + " says no reason or source");
  }
  none(wrong);
});

await check("every car stands on its line all its life", () => {
  const wrong = new Set();
  for (const year of moments) {
    const t = traffic(year);
    for (const car of t.all) {
      const there = alive(car.record, year), day = year.toFixed(2);
      if (!there) { assert(!car.machine, car.spec.id); continue; }
      // The fire took tracks and cars, and what was left waited for the rails.
      if (!car.machine && year >= FIRE - 0.01 && year < FIRE + 0.2) continue;
      if (!car.machine) { wrong.add(`${car.spec.id} has no route in ${day}`); continue; }
      const { route } = car.state, { off } = route.nearest(...car.record.at);
      if (off > 4) wrong.add(`${car.spec.id} is recorded ${off.toFixed(1)} m from its line`);
      const mid = car.points[round(car.points.length / 2)], far = hypot(mid[0] - car.record.at[0], mid[1] - car.record.at[1]);
      if (far > 12) wrong.add(`${car.spec.id} stands ${far.toFixed(0)} m from its place`);
      const [low, high] = t.extent(car);
      if (!route.loop && (low < 0 || high > route.length)) wrong.add(`${car.spec.id} stands past an end`);
      for (const p of car.at) if (![p.x, p.y, p.z, p.yaw, p.pitch].every(Number.isFinite)) wrong.add(car.spec.id + " has no place");
    }
  }
  none([...wrong]);
});

await check("cars stand clear of each other, of houses and of the fleet", () => {
  const wrong = new Set(), fleet = JSON.parse(readFileSync("data/later/fleet.json", "utf8")).fleet.filter((r) => !cars.some((c) => c.id === r.id));
  const others = fleet.flatMap((r) => (r.cars ? setOut(r, (name) => model(name).spec) : [{ name: r.model, at: r.at, turn: radians(r.turn) }])
    .filter(({ name }) => !model(name).spec.floats).map(({ name, at, turn }) => ({ r, ring: foot(at, turn, model(name).spec.long, model(name).spec.beam) })));
  const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
  const houses = [1888, 1893].map((map) => JSON.parse(readFileSync(`data/later/traced/${map}.json`, "utf8")).map((row) => pairs(row[2])));
  const inside = ([x, y], ring) => {
    let odd = false;
    ring.forEach(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; if (b > y !== d > y && x < a + ((y - b) / (d - b)) * (c - a)) odd = !odd; });
    return odd;
  };
  for (const year of moments) {
    const all = traffic(year).cars.map((car) => ({ car, rings: rings(car) }));
    all.forEach(({ car, rings: mine }, i) => {
      for (const { car: b, rings: theirs } of all.slice(i + 1)) if (mine.some((p) => theirs.some((q) => crossed(p, q)))) wrong.add(`${car.spec.id} stands in ${b.spec.id}`);
      for (const { r, ring } of others) if (alive(r, year) && mine.some((p) => crossed(p, ring))) wrong.add(`${car.spec.id} stands in ${r.id}`);
      if (year < FIRE || year > 1889.8) for (const ring of houses[+(year > FIRE)]) {
        if (hypot(ring[0][0] - car.at[0].x, ring[0][1] - car.at[0].y) > 150) continue;
        if (mine.flat().some((p) => inside(p, ring)) || ring.some((p) => mine.some((q) => inside(p, q)))) wrong.add(`${car.spec.id} stands in the house at ${ring[0]}`);
      }
    });
  }
  none([...wrong]);
});

await check("rails are smooth and fit the ground", () => {
  const wrong = [];
  for (const year of [1889.3, 1890.95, 1893]) for (const line of lines) {
    const route = routeOn(line.id, year);
    if (!route) continue;
    // Where the ways part into two streets the middle is the way out.
    const split = (s) => [-4, 0, 4].some((d) => { const p = route.rail(s + d, 1), q = route.at(s + d); return route.gap(s + d) > 1 && hypot(p[0] - q[0], p[1] - q[1]) < 0.1; });
    for (const way of [1, -1]) {
      let tight = [0, 0], steep = [0, 0];
      for (let s = 8; s < route.length - 8; s += 2) {
        const p = route.rail(s, way), q = route.at(s);
        if (!split(s) && abs(hypot(p[0] - q[0], p[1] - q[1]) - route.gap(s) / 2) > 0.6) wrong.push(`${year} ${line.id}: the track leaves the line at ${s} m`);
        const a = route.rail(s - 4, way), b = route.rail(s + 4, way), turn = abs(Math.atan2((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]), (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1])));
        if (turn > tight[0]) tight = [turn, s];
        const grade = abs(b[2] - a[2]) / 8;
        if (grade > steep[0]) steep = [grade, s];
      }
      if (4 / tight[0] < 9) wrong.push(`${year} ${line.id}: a curve of ${(4 / tight[0]).toFixed(1)} m at ${tight[1]} m`);
      // docs/research/street-railways.md says why Yesler Avenue is steeper here than it was, and why Rainier climbs Washington Street.
      if (steep[0] > (line.id === "yesler" ? 0.3 : line.id === "rainier" ? 0.18 : line.kind === "electric" ? 0.15 : 0.24)) wrong.push(`${year} ${line.id}: ${(steep[0] * 100).toFixed(0)}% at ${steep[1]} m`);
      if (route.rails.length < 2) break;
    }
  }
  none(wrong);
});

await check("rails lie in the streets that they run through", () => {
  // Where the record has its own level it may stand on a trestle or in a cut, but not beside
  // a paved street on a bank of its own.
  const wrong = [];
  for (const year of [1889.3, 1890.95, 1893.2]) for (const { id } of lines) {
    const route = routeOn(id, year);
    if (!route) continue;
    for (const way of route.rails.length > 1 ? [1, -1] : [1]) {
    let from = null, most = 0;
    for (let s = 0; s <= route.length + 5; s += 5) {
      const [x, y, z] = s <= route.length ? route.rail(s, way) : [], bed = s <= route.length ? height(x, y, year) : null, off = bed?.paved ? z - bed.z : 0;
      if (abs(off) > 0.5) { from ??= s; if (abs(off) > abs(most)) most = off; continue; }
      if (from !== null && s - from > 10) wrong.push(`${year} ${id}: ${most.toFixed(1)} m off the street from ${from} to ${s - 5} m`);
      [from, most] = [null, 0];
    }
    }
  }
  none(wrong);
});

// ---------------------------------------------------------------- Running

await check("a trailer follows its grip round corners", () => {
  const t = traffic(1889.3);
  for (const car of t.cars.filter((c) => c.spec.cars.length > 1)) {
    const { route } = car.state, { machine: m, spec } = car, [a, b] = spec.cars, want = (a.long + b.long) / 2 + (a.gap ?? 0.7);
    for (const way of [1, -1]) for (let s = 20; s < route.length - 20; s += 3) {
      m.place(s, way);
      t.body(car);
      const [p, q] = car.at, far = hypot(p.x - q.x, p.y - q.y);
      assert(far < want + 0.15 && far > want - 0.7, `${spec.id}: ${far.toFixed(2)} m between its cars at ${s} m, not ${want}`);
      for (const w of car.at) for (const u of [w.front, w.back]) {
        const [x, y] = route.rail(u, way);
        assert(hypot(x - w.x, y - w.y) < 4, spec.id + " is off its rail");
      }
    }
  }
});

// A line runs by its crews. rider sits in one of the cars, whose crew drives it as a
// visitor would, and stops where it likes.
function run(line, year, seconds, { rider = 0, each = () => {} } = {}) {
  const t = traffic(year), state = t.lines.find((s) => s.line.id === line), mine = state.cars.filter((c) => c.machine);
  if (!mine.length) return null;
  const me = mine[rider % mine.length], far = new Map(mine.map((c) => [c, 0])), turns = new Map(mine.map((c) => [c, 0])), was = new Map();
  me.aboard = true;
  t.wake(state);
  // The crew of the rider is the ordinary crew, told by the same plan.
  t.send(me);
  const dt = 1 / 20;
  for (let i = 0; i < seconds / dt; i++) {
    for (const c of mine) was.set(c, [c.machine.s, c.machine.way]);
    t.step(dt);
    for (const c of mine) {
      const [s, way] = was.get(c), { machine: m } = c;
      if (m.way !== way) turns.set(c, turns.get(c) + 1);
      else far.set(c, far.get(c) + abs(m.s - s));
      assert(!m.wrecked, `${c.spec.id} wrecked (${m.wrecked}) after ${(i * dt).toFixed(0)} s at ${m.s.toFixed(0)} m`);
      const [low, high] = t.extent(c);
      assert(state.route.loop || (low > -0.1 && high < state.route.length + 0.1), `${c.spec.id} ran past an end`);
    }
    if (i % 5 === 0) {
      const all = t.cars.map((c) => [c, rings(c)]);
      for (const [c, p] of all) if (mine.includes(c)) for (const [d, q] of all)
        if (d !== c && hypot(c.at[0].x - d.at[0].x, c.at[0].y - d.at[0].y) < 40 && p.some((a) => q.some((b) => crossed(a, b))))
          assert.fail(`${c.spec.id} is in ${d.spec.id} after ${(i * dt).toFixed(0)} s at ${c.machine.s.toFixed(0)} m`);
    }
    each(t, i * dt, me, mine);
  }
  return { t, state, mine, me, far, turns };
}
// On a made-up line: two tracks for a while, then one with two turnouts, and a corner.
await check("cars pass each other at turnouts", () => {
  const points = [], apart = [];
  const add = (x, y, a) => { points.push([x, y]); apart.push(a); };
  for (const [x, a] of [[0, 0], [35, 0], [55, 3.1], [400, 3.1], [420, 0], [700, 0], [720, 3.1], [770, 3.1], [790, 0]]) add(x, 0, a);
  for (let i = 0; i <= 8; i++) { const w = (i * Math.PI) / 16; add(1000 + 14 * Math.sin(w), 14 - 14 * Math.cos(w), 0); }
  for (const [y, a] of [[300, 0], [320, 3.1], [370, 3.1], [390, 0], [700, 0]]) add(1014, y, a);
  const line = { id: "test", name: "Test line", kind: "cable", routes: [["T"]], ends: ["here", "there"] };
  const car = (id, at, turn) => ({ id, line: "test", cars: ["grip-front", "trailer-front"], at, turn, start: 1880 });
  const t = new Traffic({
    lines: [line], tracks: [{ id: "T", start: 1880, line: points, apart }], height: () => ({ z: 0, paved: true }), make: makeMachine,
    cars: [car("a", [100, 0], 0), car("b", [200, 0], 180), car("c", [300, 0], 0), car("d", [360, 0], 180)],
  });
  t.date(1890);
  const [state] = t.lines, far = new Map(), turns = new Map();
  assert.equal(state.singles.length, 4);
  assert(abs(hypot(...[0, 1].map((k) => state.route.rail(200, 1)[k] - state.route.rail(200, -1)[k])) - 3.1) < 1e-6 && state.route.rail(200, 1)[1] < 0, "cars keep to the right");
  t.wake(state);
  for (let i = 0; i < 3600 * 10; i++) {
    const was = t.cars.map((c) => [c.machine.s, c.machine.way]);
    t.step(0.1);
    t.cars.forEach((c, k) => {
      if (c.machine.way === was[k][1]) far.set(c, (far.get(c) ?? 0) + abs(c.machine.s - was[k][0]));
      else turns.set(c, (turns.get(c) ?? 0) + 1);
    });
    t.cars.forEach((c, k) => t.cars.slice(k + 1).forEach((d) => assert(!rings(c).some((p) => rings(d).some((q) => crossed(p, q))), `${c.spec.id} is in ${d.spec.id} after ${i / 10} s`)));
  }
  for (const c of t.cars) { log(c.spec.id, far.get(c), turns.get(c), c.why?.spec?.id ?? c.why); assert(far.get(c) > 4000 && turns.get(c) > 1, `${c.spec.id} came ${far.get(c)} m far, held by ${c.why?.spec?.id ?? c.why}`); }
});
// A visitor may leave a car anywhere. Two crews that meet on one track sort it out.
await check("cars nose to nose on one track get past each other", () => {
  const points = [[0, 0], [300, 0], [320, 0], [400, 0], [420, 0], [800, 0]], apart = [0, 0, 3.1, 3.1, 0, 0];
  const line = { id: "test", name: "Test line", kind: "electric", routes: [["T"]], ends: ["here", "there"] };
  const car = (id, x, turn) => ({ id, line: "test", cars: ["electric"], at: [x, 0], turn, start: 1880 });
  for (const places of [[[100, 0], [160, 180], [175, 180]], [[60, 180], [600, 180], [560, 0]], [[250, 0], [290, 180], [430, 180]]]) {
    const t = new Traffic({ lines: [line], tracks: [{ id: "T", start: 1880, line: points, apart }], height: () => ({ z: 0, paved: true }), make: makeMachine, cars: places.map(([x, turn], i) => car("abc"[i], x, turn)) });
    t.date(1890);
    t.wake(t.lines[0]);
    const turns = new Map(t.cars.map((c) => [c, 0]));
    for (let i = 0; i < 3000 * 10; i++) {
      const was = t.cars.map((c) => c.machine.way);
      t.step(0.1);
      t.cars.forEach((c, k) => {
        if (c.machine.way !== was[k]) turns.set(c, turns.get(c) + 1);
        for (const d of t.cars.slice(k + 1)) assert(!rings(c).some((p) => rings(d).some((q) => crossed(p, q))), `${c.spec.id} is in ${d.spec.id} after ${i / 10} s`);
      });
    }
    for (const [c, n] of turns) assert(n > 1, `${JSON.stringify(places)}: ${c.spec.id} turned ${n} times, and is at ${c.machine.s.toFixed(0)} m`);
  }
});
const runs = [];
for (const line of lines) for (const year of [1889.3, 1890.95, 1893.2]) if (cars.some((c) => c.line === line.id && alive(c, year)) && routeOn(line.id, year)) runs.push([line.id, year]);
for (const [line, year] of runs) await check(`${line} runs for an hour in ${year}`, () => {
  const { state, mine, far, turns } = run(line, year, 3600), wrong = [];
  for (const c of mine) {
    log(`${year} ${c.spec.id}: ${(far.get(c) / 1000).toFixed(1)} km, ${turns.get(c)} turns, at ${c.machine.s.toFixed(0)} of ${state.route.length.toFixed(0)} m`, c.why?.spec?.id ?? c.why ?? "");
    if (far.get(c) < 2500) wrong.push(`${c.spec.id} came only ${far.get(c).toFixed(0)} m far, at ${c.machine.s.toFixed(0)} of ${state.route.length.toFixed(0)} m, held by ${c.why?.spec?.id ?? c.why}`);
    if (turns.get(c) < 1 && !state.route.loop && far.get(c) > state.route.length) wrong.push(c.spec.id + " never turned");
  }
  none(wrong);
});

await check("cars come to rest when the driver has gone", () => {
  for (const [line, year] of runs) {
    const { t, state, me } = run(line, year, 150);
    me.aboard = false;
    t.rest(me);
    t.calm(state);
    let s = 0;
    while (t.step(0.05).length && s < 900) s += 0.05;
    assert(s < 900, `${line} still runs after a quarter of an hour`);
    for (const c of state.cars) if (c.machine) assert(!c.crewed && !c.machine.busy, c.spec.id);
  }
});

await check("a careless driver is held by what stands ahead", () => {
  // Nobody looks out: the lever stays where it is, towards an end or another car.
  for (const [line, year] of runs) for (const way of [1, -1]) {
    const t = traffic(year), state = t.lines.find((s) => s.line.id === line), mine = state.cars.filter((c) => c.machine), me = mine.find((c) => c.machine.way === way) ?? mine[0], { machine: m } = me, { route } = state;
    if (route.loop) continue;
    me.aboard = true;
    m.place(m.way === way ? m.s : m.s + way * me.spec.length, way);
    t.bound(me);
    for (let i = 0; i < 6000 && !m.wrecked; i++) {
      // Hands that hold on to the speed they have.
      m.crew(0.05, {});
      m.v = way * max(abs(m.v), 3);
      t.step(0.05);
      const [low, high] = t.extent(me);
      assert(low > -0.1 && high < route.length + 0.1, `${me.spec.id} ran past the end`);
      for (const c of t.cars) if (c !== me && hypot(c.at[0].x - me.at[0].x, c.at[0].y - me.at[0].y) < 40) assert(!rings(me).some((p) => rings(c).some((q) => crossed(p, q))), `${me.spec.id} ran through ${c.spec.id} at ${m.s.toFixed(0)} m`);
    }
  }
});

await check("cars stop for somebody on the track", () => {
  for (const [line, year] of runs) {
    const t = traffic(year), state = t.lines.find((s) => s.line.id === line), car = state.cars.find((c) => c.machine);
    t.send(car);
    const { machine: m } = car, { way } = m, s = m.s + way * 35;
    if (s < 5 || s > state.route.length - 5) continue;
    t.walker = [...state.route.rail(s, way)];
    for (let i = 0; i < 1200; i++) {
      t.step(0.05);
      const gap = (s - m.s) * way;
      assert(m.way !== way || gap > 1.2, `${car.spec.id} ran into the walker`);
    }
  }
});

// ---------------------------------------------------------------- The date

await check("a change of the date moves nobody", () => {
  const t = traffic(1889.35), front = t.find("C-front-1");
  assert(front.machine, "C-front-1 is there in 1889.35");
  front.aboard = true;
  const at = [...front.points[0]];
  t.date(1889.36);
  assert(hypot(front.points[0][0] - at[0], front.points[0][1] - at[1]) < 0.01);
  assert(!t.left.length);
  // Whoever rides a car that ceases steps down.
  t.date(span(front.record)[1] + 0.01);
  assert.deepEqual(t.left, [front]);
  assert(!front.machine);
  // The fire, for everybody who rides at the time.
  for (const id of t.all.map((c) => c.spec.id)) {
    const u = traffic(FIRE - 0.01), car = u.find(id);
    if (!car.machine) continue;
    car.aboard = true;
    u.date(FIRE + 0.01);
    assert(car.machine ? !u.left.length : u.left.includes(car), id);
  }
  // There and back again.
  for (const year of [1889.42, 1889.44, 1890.95, 1893.2, 1889.3, 1878.33]) t.date(year);
  assert.equal(t.cars.length, 0, "no cars in 1878");
});

if (loud || failures.length) console.log(notes.join("\n"));
for (const [name, e] of failures) console.error(`\nFAILED ${name}: ${loud && !(e instanceof assert.AssertionError) ? e.stack : e.message}`);
console.log(`Street cars: ${count - failures.length} of ${count} checks passed in ${((performance.now() - began) / 1000).toFixed(1)} s`);
process.exit(failures.length ? 1 : 0);
