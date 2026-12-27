// Walking on the graded streets of the years after 1878: nobody is stopped by an edge that
// cannot be seen, least of all where the walk opens.
import assert from "node:assert/strict";
import * as T from "three";
import "./kit/page.mjs";
import { check, finish, log } from "./kit/check.mjs";
import { laterTown } from "./kit/later.mjs";
import { threshold } from "../src/places.js";
import { stilted } from "../src/later/ground/plan.js";
import { walk } from "../src/later/ground/walk.js";
import { TALL, over, stride } from "../src/stride.js";
import { travel } from "../src/survey/photoGeometry.js";
import { when } from "../src/time.js";
import { START } from "../src/years.js";

const { cos, sin, PI, abs, hypot } = Math;
// Goes on in steps of a picture until something stops it or so many metres are behind it.
function go(terrain, at, turn, far) {
  const climbs = [], u = cos(turn), v = sin(turn);
  for (let gone = 0; gone < far; gone += 0.042) {
    const next = stride(terrain, ...at, 0.042 * u, 0.042 * v);
    if (next.climb) climbs.push(next.climb);
    if (next.at[0] === at[0] && next.at[1] === at[1]) return { at, climbs, stopped: true };
    at = next.at;
  }
  return { at, climbs, stopped: false };
}

// A street between x = 0 and x = 10, with its edges so many metres high.
function bench(west, east, { kind = "road", record = {}, beyond = null, wall = () => false } = {}) {
  const height = (x) => (x <= 0 ? west : x >= 10 ? east : 0);
  const top = (x) => {
    const zone = x > 0 && x < 10 ? { kind, record, way: { record } } : beyond;
    return zone && { zone, z: height(x) };
  };
  return walk({ height, valid: (x, y) => !wall(x, y), built: wall }, { top }, null, () => START);
}
await check("over an edge, and not over a bluff, a trestle or a wall", () => {
  const cross = (terrain) => go(terrain, [5, 0], 0, 12);
  for (const high of [0.6, 2.4, TALL, -0.6, -2.4, -TALL]) {
    const { at, climbs, stopped } = cross(bench(0, high));
    assert(!stopped && at[0] > 15, `${high} m stops one at ${at}`);
    assert.deepEqual(climbs, [high]);
  }
  const stops = (terrain, what) => assert(cross(terrain).at[0] < 10, what);
  stops(bench(0, TALL + 0.1), "A bluff");
  stops(bench(0, -2, { record: { trestle: true } }), "A trestle");
  const partly = bench(0, -2, { record: { trestle: [60, 100], line: [[5, -50], [5, 50]] } });
  assert(go(partly, [5, 0], 0, 12).at[0] > 10 && go(partly, [5, 30], 0, 12).at[0] < 10, "Only a part of it is a trestle");
  stops(bench(0, -2, { kind: "deck" }), "A wharf");
  stops(bench(0, 2, { beyond: { kind: "yard", record: { walled: true } } }), "A yard behind its wall");
  stops(bench(0, 2, { wall: (x) => x > 10 && x < 14 }), "A house at the edge");
  assert(cross(bench(0, 2, { beyond: { kind: "yard", record: {} } })).at[0] > 10, "An open yard");
  // In a house one takes the stairs, and in 1878 nothing of this is there.
  assert(over(bench(0, 2), 9.9, 0, 1, 0));
  assert.equal(over({ ...bench(0, 2), outdoors: () => false }, 9.9, 0, 1, 0), null);
  assert.equal(over({ ...bench(0, 2), made: undefined }, 9.9, 0, 1, 0), null);
});
await check("along an edge one stays on the walk", () => {
  for (const off of [0.05, 0.3, 0.5]) for (const hand of [1, -1]) {
    const { at, climbs } = go(bench(2, -2), [5, 0], hand * (PI / 2 - off), 30);
    assert(at[0] < 10 && !climbs.length && abs(at[1]) > 12, `${off} from the edge leads to ${at}`);
  }
  assert(go(bench(2, -2), [5, 0], 0.4, 12).climbs.length, "Straight at it one goes over");
});
await check("the eye stays out of the bank", () => {
  for (const climb of [0.5, 1.5, 2.4, TALL, -0.5, -2.4, -TALL]) for (const near of [0.02, 0.07, 0.13]) {
    const from = { position: new T.Vector3(-near, 1.67, 0) }, ground = (x) => (x > 0 ? climb : 0);
    let last = from.position;
    for (let k = 0; k <= 50; k++) {
      const t = k / 50;
      const camera = { position: new T.Vector3(0.3, climb + 1.67, 0) };
      travel(camera, { from, t, climb });
      const { x, y } = camera.position;
      assert(y > ground(x) + 0.2, `${climb} m, ${t.toFixed(2)} of the way: ${y - ground(x)} m above the ground`);
      assert(camera.position.distanceTo(last) < 0.08 * abs(climb) + 0.05, "Without a jump");
      last = camera.position;
    }
    assert(last.distanceTo(new T.Vector3(0.3, climb + 1.67, 0)) < 1e-6, "It comes to where one stands");
  }
});

const [cx, cy] = threshold.at, NEAR = 260;
const { streets, later, plan } = await laterTown(when, (r) => {
  const [x, y] = r.at ?? r.outline ?? [];
  return !(hypot(x - cx, y - cy) > NEAR);
});
const world = later.extend(streets);
await check("from the opening of the walk in every direction", () => {
  for (const year of [START, 1888.5, 1892]) {
    when.set(year);
    assert(world.valid(cx, cy), `One stands free in ${year}`);
    let climbed = 0;
    for (let k = 0; k < 24; k++) {
      const turn = (k * PI) / 12, { at: [x, y], climbs, stopped } = go(world, [cx, cy], turn, 130);
      climbed += climbs.length;
      // A house is something that one sees.
      const walls = [0.1, 0.2, 0.3, 0.4, 0.5].some((d) => world.built(x + d * cos(turn), y + d * sin(turn)) || later.built(x + d * cos(turn), y + d * sin(turn)));
      assert(!stopped || walls, `In ${year}, ${k * 15}° from the east, nothing in sight stops one at ${x.toFixed(1)}, ${y.toFixed(1)}`);
      log(year, k * 15, climbs.map((v) => v.toFixed(1)).join(" "), stopped ? `a wall at ${x.toFixed(0)}, ${y.toFixed(0)}` : "");
    }
    assert(climbed > 12, `Only ${climbed} edges in ${year}`);
  }
});
await check("off the streets all over the town", () => {
  when.set(START);
  let edges = 0, steep = 0, tall = 0;
  const shut = [];
  for (const way of plan.ways.filter((w) => w.start <= START && START < w.end))
    for (let s = 5; s < way.length - 5; s += 12) for (const hand of [1, -1]) {
      const [x, y, u, v] = way.at(s), out = [-v * hand, u * hand], spot = (o) => [x + out[0] * o, y + out[1] * o];
      const [near, far] = [spot(way.half - 0.3), spot(way.half + 0.3)];
      if (stilted({ way }, ...near) || ![-0.5, -0.3, 0, 0.3, 0.6, 0.9].every((o) => streets.valid(...spot(way.half + o)))) continue;
      edges++;
      const gap = abs(streets.height(...far) - streets.height(...near));
      if (gap <= 0.45) continue;
      if (gap > TALL - 0.2) { tall++; continue; }
      steep++;
      const out1 = go(streets, near, Math.atan2(out[1], out[0]), 1), back = go(streets, far, Math.atan2(-out[1], -out[0]), 1);
      if (out1.stopped || back.stopped) shut.push(`${way.record.id} at ${near.map((q) => q.toFixed(1))}, ${gap.toFixed(2)} m`);
    }
  log(`${edges} places at the edges of streets, ${steep} of them steep and ${tall} too high, ${shut.length} stop one: ${shut.slice(0, 8).join("; ")}`);
  assert(steep > 500, `Only ${steep} steep edges`);
  assert(tall < edges / 50, `${tall} of ${edges} edges are too high to climb`);
  assert(shut.length < steep / 50, `${shut.length} of ${steep} steep edges stop one:\n  ${shut.slice(0, 12).join("\n  ")}`);
});
finish("Walking over the edges of streets");
