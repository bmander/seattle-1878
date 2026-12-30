// Tests of the network that the later trains and the trains of 1878 share: which way a road goes, engines
// that couple and part, tables, and what stands in the way. On a small railway that is made here.
import assert from "node:assert/strict";
import { engines } from "../src/engines/engines.js";
import { Line } from "../src/engines/rails.js";
import { Locomotive } from "../src/engines/locomotive.js";
import { Network } from "../src/rails/network.js";
import { Road } from "../src/rails/road.js";
import { check, finish, near } from "./kit/check.mjs";

const { abs, cos, hypot, sin, PI } = Math;
const base = engines.find((e) => e.key === "seattle"), { cars: _, limits: _l, front: _f, ...bare } = base, spec = { ...bare, wet: [] };
// A stem, a main track of 300 m that runs on to a table with three tracks behind it, and beside it a siding.
//   stem ---+----------- main ------------+-- lead --(table)-- stall 0, 1, 2
//            \________ siding ___________/
const curve = (points) => points.map(([x, y]) => [x, y, 5]);
const at = [440, 0], radius = 8;
const spoke = (a, long) => curve([[at[0] + radius * cos(a), at[1] + radius * sin(a)], [at[0] + (radius + long) * cos(a), at[1] + (radius + long) * sin(a)]]);
const angles = [-0.35, 0, 0.35];
const plan = {
  tracks: [
    { id: "stem", points: curve([[-200, 0], [0, 0]]) },
    { id: "main", points: curve([[0.1, 0.1], [150, 0], [300, 0]]) },
    { id: "siding", points: curve([[20, 0.2], [50, 2], [65, 4], [80, 4.5], [220, 4.5], [235, 4], [250, 2], [280, 0]]) },
    { id: "lead", points: curve([[at[0] - radius, 0], [300, 0]]) },
    ...angles.map((a, i) => ({ id: "stall" + i, points: spoke(a, 40) })),
  ],
  tables: [{ id: "table", at, radius, level: 5 }],
};
const topology = {
  joints: [{ a: [0, 1], b: [1, 0] }, { a: [1, 1], b: [3, 1] }],
  switches: [{ track: 1, at: 20, way: 1, branch: 2, end: 0 }, { track: 1, at: 280, way: -1, branch: 2, end: 1 }],
  spokes: [{ table: 0, track: 3, end: 0, angle: PI }, ...angles.map((angle, i) => ({ table: 0, track: 4 + i, end: 0, angle }))],
};
let serial = 0;
const car = (length = 9, more = {}) => ({ id: serial++, length, gap: 0.7, mass: 9000, tare: 9000, base: length * 0.6, load: 0, dir: 1, flip: 1, ...more });
const network = () => new Network(plan, topology);
function engine(net, home) {
  const loco = new Locomotive(spec, new Line([[0, 0, 0], [100, 0, 0]])), road = new Road(net, loco, { way: 1, ...home });
  return { net, loco, road };
}
// Cars from a place on a track toward its end.
const string = (track, u, lengths) => lengths.map((length) => { const c = car(length, { track, u: u + length / 2 }); u += length + 0.7; return c; });
function run({ net, loco }, seconds, hand = () => {}) {
  const seen = {};
  for (let i = 0; i < seconds * 30; i++) {
    if (hand(loco, i / 30) === true) break;
    loco.step(1 / 30);
    net.step(1 / 30);
    for (const [type] of [...loco.take(), ...net.take()]) seen[type] = (seen[type] ?? 0) + 1;
  }
  return seen;
}
// Drive at a walk for so long, or until something says so.
const drive = (w, way, until, seconds = 400) => {
  const seen = run(w, seconds, (d) => {
    const v = d.v * way;
    Object.assign(d.ctl, { reverse: way, brake: v > 1.5 ? 0.6 : 0, cocks: true, throttle: v < 0.9 ? 0.4 : 0, sand: true });
    if (d.brakesTo) d.brakesTo = 0;
    return !!until(d);
  });
  run(w, 60, (d) => { Object.assign(d.ctl, { throttle: 0, brake: 1 }); d.brakesTo = 1; return d.v === 0; });
  assert.equal(w.loco.v, 0, "she stands again");
  return seen;
};
const over = ({ road, loco }) => road.path.spot(loco.s - loco.spec.length / 2);

await check("a road follows the switches, the joints and the table", () => {
  const net = network(), ids = (r) => r.path.parts.map((p) => net.tracks[p.track].id), road = () => net.road({ track: 0, u: 100, way: 1 });
  let r = road();
  // The far switch and the table: the table points at the lead at first, and with its other end between two stalls.
  assert.deepEqual(ids(r).slice(0, 3), ["stem", "main", "lead"]);
  assert.equal(r.stops[0].kind, "end");
  near(r.path.length, 200 + 300 + 132 + 16 + 40, 0.5, "all the way through to the middle stall");
  assert.deepEqual(ids(r).slice(3), ["table", "stall1"]);
  net.switches[0].set = 1;
  r = road();
  assert.deepEqual(ids(r), ["stem", "main", "siding"]);
  assert.equal(r.stops[1].kind, "switch");
  net.switches[1].set = 1;
  assert.deepEqual(ids(road()), ["stem", "main", "siding", "main", "lead", "table", "stall1"]);
  net.switches[0].set = 0;
  r = road();
  assert.equal(r.stops[1].sw, net.switches[1], "a trailing switch that is set against the main stops her");
  near(r.path.length, 480, 0.5, "as far as there");
  // Places and their distances agree on the whole of it, although the ends lie apart in the plan.
  net.switches[1].set = 0;
  const { path } = road();
  for (let s = 1; s < path.length; s += 7) {
    const { track, u } = path.spot(s), [x, y] = path.at(s), [a, b] = net.tracks[track].at(u);
    assert(hypot(a - x, b - y) < 0.02, `at ${s}`);
    near(path.find(track, u), s, 0.02, "and back");
  }
  // From the other side, with the front toward the stem.
  assert.deepEqual(net.road({ track: 0, u: 100, way: -1 }).path.parts.map((p) => net.tracks[p.track].id).at(-1), "stem");
});
await check("an engine takes up cars of several lengths, and leaves some of them on the siding", () => {
  const net = network();
  net.begin([string(1, 100, [9, 12, 6])]);
  const w = engine(net, { track: 0, u: 150 }), { loco, road } = w, all = () => [...loco.before, ...loco.behind, ...net.cuts.flatMap((c) => c.cars)].map((c) => c.id).sort().length;
  assert.equal(loco.behind.length + loco.before.length, 0);
  let seen = drive(w, 1, (d) => d.before.length);
  assert.equal(seen.couple, 1);
  assert.deepEqual(loco.before.map((c) => c.length), [9, 12, 6]);
  assert.equal(net.cuts.length, 0);
  near(loco.nose - loco.s, 27 + 2.1, 1e-6, "their length");
  near(loco.leadMass, 27000, 1, "and weight");
  // Back out behind the switch, and push them into the siding.
  drive(w, -1, (d) => over(w).track === 0 && road.path.length - 1 && d.nose < road.path.find(1, 10));
  assert.equal(road.next(1).sw, net.switches[0]);
  assert.equal(road.throw(net.switches[0]), null);
  assert.equal(road.to(net.switches[0]), "siding");
  drive(w, 1, (d) => d.nose > road.path.find(2, 15));
  assert.equal(road.throw(net.switches[0]), "occupied", "she stands on it");
  drive(w, 1, (d) => d.nose > road.path.find(2, 120));
  // The last one off, then the others.
  assert.equal(loco.setOut(true), 1);
  assert.deepEqual(net.cuts[0].cars.map((c) => c.length), [6]);
  drive(w, -1, (d) => d.nose < road.path.find(2, 95));
  assert.equal(loco.setOut(0, false), 2);
  assert.equal(net.cuts.length, 2);
  assert.equal(loco.before.length, 0);
  assert.equal(all(), 3);
  // And back to the stem, from where the main is free again past the standing cars.
  drive(w, -1, (d) => d.nose < road.path.find(1, 10));
  assert.equal(road.throw(net.switches[0]), null);
  drive(w, 1, (d) => over(w).track === 1 && over(w).u > 200);
  assert.equal(loco.wrecked, null);
});
await check("cars that stand too near the switch are in the way", () => {
  const net = network();
  net.begin([string(2, 26, [9])]);
  const w = engine(net, { track: 0, u: 150 });
  assert.equal(w.road.halt[1].kind, "foul");
  assert(w.loco.bounds[1] < w.road.path.find(1, 48));
  const other = network();
  other.begin([string(2, 3, [9])]);
  assert.equal(other.switches[0].set, 1, "it is set as they stand");
  assert.equal(other.throw(other.switches[0]), "occupied");
});
await check("the table takes her to every stall and turns her round", () => {
  const net = network(), w = engine(net, { track: 3, u: 60, way: -1 }), { loco, road } = w, [table] = net.tables;
  assert.equal(net.stops(table).length, 6, "the lead lies over against the middle stall");
  drive(w, 1, (d) => road.table());
  assert(road.table() && !loco.wrecked, `${loco.s} ${loco.nose} ${JSON.stringify(road.path.spot(loco.s))} ${loco.wrecked} ${road.path.length}`);
  const [x0, y0] = loco.line.at(loco.s);
  const been = new Set();
  for (let i = 0; i < 6; i++) {
    assert.equal(road.turn(), null);
    assert.equal(loco.held, true);
    assert.equal(road.turn(), "turning");
    assert.equal(net.turn(table), "turning");
    run(w, 30, () => !table.turning);
    assert.equal(loco.held, false);
    been.add(road.path.parts.map((p) => net.tracks[p.track].id).join());
    const [x, y] = loco.line.at(loco.s);
    assert(hypot(x - at[0], y - at[1]) < radius + 0.1, "she stays on it");
    if (i === 2) assert(hypot(x - x0, y - y0) > 4, "she looks the other way");
  }
  const [x1, y1] = loco.line.at(loco.s);
  near(hypot(x1 - x0, y1 - y0), 0, 0.7, "and is round again, but for what the crew has pushed her on");
  near(road.over(table), 0, 0.01, "nothing of her sticks out any more");
  assert.equal(been.size, 6);
  // Off to a stall, and the table goes away behind her.
  net.turn(table, 0.35);
  run(w, 30, () => !table.turning);
  const way = road.path.find(6, 20) > loco.s ? 1 : -1;
  drive(w, way, () => over(w).track === 6 && over(w).u > 15);
  assert.equal(net.bring(table, 3), null);
  run(w, 30, () => !table.turning);
  assert.equal(road.stops[way > 0 ? 0 : 1].kind, "table");
  const next = road.next(-way);
  assert.equal(next.sw, table);
  assert.equal(road.throw(table), null, "the switchman brings it");
  run(w, 30, () => !table.turning);
  assert.equal(road.stops[way > 0 ? 0 : 1].kind, "pit", "over it there is no track on the other side");
});
await check("the table does not turn under half an engine or half a train", () => {
  const net = network(), w = engine(net, { track: 3, u: 1, way: 1 }), [table] = net.tables;
  assert.equal(net.turn(table), "cars");
  assert.equal(w.road.turn(), "off");
  const two = network();
  two.begin([string(7, 3, [9])]);
  assert.equal(two.turn(two.tables[0]), null, "a car alone rides on it");
  const [{ pose }] = two.cuts[0].cars, yaw = pose.yaw;
  while (two.tables[0].turning) two.step(0.1);
  const now = two.cuts[0].cars[0].pose;
  assert(abs(now.yaw - yaw) > 0.2);
  const [x, y] = two.tracks[7].at(7.5);
  near(hypot(now.x - x, now.y - y), 0, 0.03, "and lies on its rails");
});
await check("two engines keep out of each other's way, and one takes the other's cars", () => {
  const net = network(), one = engine(net, { track: 1, u: 150, behind: [car(9), car(9)] }), two = engine(net, { track: 0, u: 60, way: 1 });
  assert.equal(two.road.halt[1].kind, "train");
  assert(two.loco.bounds[1] < two.road.path.find(1, 130));
  // On foot, the pin before the first car.
  const face = one.loco.line.at(one.loco.rake.s - 0.35), pin = net.pin(face[0], face[1], 1.5);
  assert.equal(pin.road, one.road);
  assert.deepEqual([pin.i, pin.back], [0, true]);
  assert.equal(one.loco.setOut(pin.i, pin.back), 2);
  assert.equal(one.loco.coupled, false);
  assert.equal(two.road.halt[1].kind, "train", "the engine still stands there");
  drive(two, 1, (d) => d.before.length);
  assert.equal(two.loco.before.length, 2);
  drive(two, -1, (d) => d.nose < 150);
  assert(!two.loco.wrecked && !one.loco.wrecked);
  assert.equal(net.cuts.length, 0);
});
await check("the pins of standing cars come out and go in again on foot", () => {
  const net = network();
  net.begin([string(1, 100, [9, 12, 6])]);
  const [cut] = net.cuts, pin = net.pin(109.35, 1, 2);
  assert.equal(pin.cut, cut);
  assert.equal(net.split(pin.cut, pin.i), true);
  assert.deepEqual(net.cuts.map((c) => c.cars.length), [1, 2]);
  const again = net.pin(109.35, 1, 2);
  assert(again.one && again.two);
  net.merge(again.one, again.two);
  assert.deepEqual(net.cuts.map((c) => c.cars.map((q) => q.length)), [[9, 12, 6]]);
  assert.equal(net.pin(114, 1, 2), null, "and there is none in the middle of a car");
});
await check("a car keeps the way that it looks, whichever way the engine goes", () => {
  const net = network();
  net.begin([[car(9, { track: 1, u: 100, dir: -1 })]]);
  const [{ pose }] = net.cuts[0].cars, w = engine(net, { track: 1, u: 60, way: -1 });
  near(abs(pose.yaw), PI, 0.01, "it looks toward the stem");
  drive(w, -1, (d) => d.behind.length);
  assert.equal(w.loco.behind[0].flip, 1, "as the engine does");
  drive(w, 1, (d) => d.travelled > 60);
  w.loco.setOut();
  near(abs(net.cuts[0].cars[0].pose.yaw), PI, 0.01, "and it still does");
});
finish("The network");
