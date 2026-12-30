// Tests of the coal road of 1878 as one network: the yard at King Street, its two engines and its cars. They
// drive the engines about as somebody in the cab would, on the tracks of the baked town.
import assert from "node:assert/strict";
import * as t from "three";
import "./kit/page.mjs";
import { engines } from "../src/engines/engines.js";
import { Line } from "../src/engines/rails.js";
import { Locomotive } from "../src/engines/locomotive.js";
import { coalRoad } from "../src/rails/kingStreet.js";
import { Road } from "../src/rails/road.js";
import { check, finish, log, near } from "./kit/check.mjs";
import { json } from "./kit/files.mjs";

const { abs, hypot } = Math, { place } = json("public/coast/index.gz"), ours = engines.filter((e) => e.line !== "lake");
function yard() {
  const road = coalRoad(place, ours), { network } = road, clock = { t: 0 };
  const trains = road.engines.map((e) => {
    const loco = new Locomotive({ ...e.spec, cars: undefined, yard: true }, new Line([[0, 0, 0], [50, 0, 0]]));
    return { ...e, loco, road: new Road(network, loco, e.home) };
  });
  const step = (w) => { w.loco.step(1 / 30); network.step(1 / 30); clock.t += 1 / 30; };
  // At a walk until something says so. Then she is brought to a stand. The fire is not the matter here.
  function go(w, way, until, seconds = 900, fast = 2.4) {
    const { loco } = w;
    let news = [];
    const seen = () => { news.push(...loco.take().map(([n]) => n), ...network.take().map(([n]) => n)); };
    for (let i = 0; i < seconds * 30; i++) {
      const v = loco.v * way;
      Object.assign(loco.ctl, { reverse: way, brake: v > fast + 0.4 ? 0.7 : 0, cocks: true, throttle: v < fast ? 0.5 : 0, sand: true });
      if (loco.brakesTo) loco.brakesTo = 0;
      step(w);
      seen();
      if (until(loco) || loco.wrecked) break;
      if (i === seconds * 30 - 1) assert.fail(`She did not get there. ${w.spec.name} at ${JSON.stringify(w.road.here)}, bounds ${loco.bounds.map((b) => b.toFixed())}, s ${loco.s.toFixed()}, v ${loco.v.toFixed(2)}, ${w.road.halt.map((h) => h.kind)}`);
    }
    assert(!loco.wrecked, `${w.spec.name} wrecked: ${loco.wrecked} at ${JSON.stringify(w.road.here)}, s ${loco.s.toFixed(1)} of ${loco.bounds.map((b) => b.toFixed(1))}, v ${loco.v.toFixed(2)}, lean ${loco.lean.toFixed(2)}, hits ${loco.meets.ahead?.s}`);
    for (let i = 0; i < 1800 && loco.v; i++) { Object.assign(loco.ctl, { throttle: 0, brake: 1 }); loco.brakesTo = 1; step(w); seen(); }
    assert.equal(loco.v, 0);
    return news;
  }
  const track = (id) => network.tracks.findIndex((q) => q.id === id), sw = (a, b) => network.switches.find((s) => [s.track, s.branch].includes(track(a)) && [s.track, s.branch].includes(track(b)));
  const on = (w) => network.tracks[w.road.here.track].id;
  return { ...road, trains, denny: trains.find((w) => w.spec.key === "denny"), seattle: trains.find((w) => w.spec.key === "seattle"), step, go, track, sw, on, clock };
}

await check("the tracks hang together", () => {
  const { network } = yard();
  log(network.switches.map((s) => `${network.tracks[s.track].id} ${s.at.toFixed(1)} ${s.way > 0 ? ">" : "<"} ${network.tracks[s.branch].id}/${s.end}`).join("\n"));
  log(network.tables.map((q) => `${q.id}: ${q.spokes.map((s) => network.tracks[s.track].id)}`).join());
  assert.equal(network.tables[0].spokes.length, 1);
  // From the main line one can get to every one of them.
  const next = new Map(network.tracks.map((_, i) => [i, new Set()])), tie = (a, b) => { next.get(a).add(b); next.get(b).add(a); };
  for (const s of network.switches) tie(s.track, s.branch);
  network.links.forEach((ends, i) => ends.forEach((l) => { if (l?.to) tie(i, l.to[0]); if (l?.table) tie(i, l.table.track); }));
  const seen = new Set([0]);
  for (const i of seen) for (const j of next.get(i)) seen.add(j);
  assert.deepEqual(network.tracks.filter((_, i) => !seen.has(i)).map((q) => q.id), []);
});
await check("the trains stand where they always stood, with every car", () => {
  const { network, trains } = yard();
  for (const { loco, spec, line, paper, road } of trains) {
    const [x, y, z] = line.at(paper.front), [a, b, c] = loco.line.at(loco.s);
    near(hypot(x - a, y - b, z - c), 0, 0.3, spec.name);
    assert.equal(loco.behind.length, paper.cars.count);
    near(loco.trainMass, paper.cars.count * paper.cars.mass, 1, "weight behind " + spec.name);
    const last = [...road.poses().values()].at(-1).pose, s = paper.front - paper.length - paper.cars.count * (paper.cars.length + paper.cars.gap) + paper.cars.length / 2, [p, q] = line.at(s);
    near(hypot(last.x - p, last.y - q), 0, 1, "last car");
  }
  const all = [...network.vehicles()];
  all.forEach((v, i) => all.slice(i + 1).forEach((w) => assert(hypot(v.pose.x - w.pose.x, v.pose.y - w.pose.y) > Math.min(2, (v.length + w.length) / 2 - 0.1), "apart")));
});
await check("the passenger train comes into the siding, and then the coal train can go by", () => {
  const y = yard(), { denny, seattle, go, on, sw, network } = y;
  assert.equal(denny.road.halt[1].kind, "switch", "the switch is set for the siding");
  go(seattle, 1, (d) => d.bounds[1] - d.nose < 6, 400, 3);
  assert.equal(on(seattle), "siding");
  assert.equal(network.throw(sw("mines", "siding")), null);
  near(denny.loco.bounds[1], denny.loco.line.length, 40, "the way is free to Beacon Hill");
  go(denny, 1, (d) => d.s > 700, 900, 3.4);
  assert.equal(denny.loco.behind.length, 14);
});
await check("the Seattle leaves her coaches, and fetches the empties from the north track", () => {
  const y = yard(), { seattle, go, on, sw, network, track } = y, { loco } = seattle;
  go(seattle, 1, (d) => d.line.length - d.nose < 53, 400, 3);
  const left = loco.line.length - loco.nose;
  loco.setOut();
  assert(network.cuts.some((c) => c.cars.length === 4 && c.cars[0].kind === "coach"), "the coaches stand by themselves");
  // Up to the block, and back round them by the ladder to the main line.
  go(seattle, 1, (d) => d.line.length - d.nose < 3, 200, 1.5);
  assert.equal(network.throw(sw("siding", "ladder")), null);
  assert.equal(network.throw(sw("mines", "ladder")), null);
  log("left", left.toFixed(1), "road", seattle.road.path.parts.map((p) => network.tracks[p.track].id).join(), seattle.road.halt.map((h) => h.kind).join(), "marks", seattle.road.marks.map((m) => m.sw.id + " " + (m.s - loco.s).toFixed()).join(", "));
  go(seattle, -1, () => on(seattle) === "mines" && seattle.road.here.u > 416, 400, 1.6);
  assert.equal(network.throw(sw("mines", "siding")), null, "the last coach is clear of the switch");
  // Over the switch of the through track, then up it, and by the link to the north track.
  log(seattle.road.path.parts.map((p) => network.tracks[p.track].id).join(), JSON.stringify(seattle.road.here), seattle.road.halt.map((h) => h.kind).join());
  assert.equal(network.throw(sw("mines", "through")), null);
  assert.equal(network.throw(sw("through", "link")), null);
  assert.equal(network.throw(sw("north", "link")), null);
  log(seattle.road.path.parts.map((p) => network.tracks[p.track].id).join());
  go(seattle, 1, (d) => d.before.length > 0, 600, 1.4);
  assert.deepEqual([loco.before.length, loco.before[0].kind, on(seattle)], [4, "coal", "north"]);
});
await check("the Denny turns on the table", () => {
  const y = yard(), { denny, seattle, go, network, track } = y, table = network.tables[0];
  // She is lifted there: the way itself is the matter of the next check.
  denny.loco.setOut();
  denny.road.lay({ track: table.track, u: table.radius, way: 1 });
  const [a] = [denny.road.poses().get(denny.loco).pose.yaw];
  assert.equal(denny.road.turn(), null);
  for (let i = 0; i < 60 * 30; i++) y.step(denny);
  const { yaw } = denny.road.poses().get(denny.loco).pose;
  near(abs(Math.atan2(Math.sin(yaw - a), Math.cos(yaw - a))), Math.PI, 0.02, "half a turn");
});
await check("from any track an engine finds a way to any other", () => {
  const y = yard(), { network, seattle } = y;
  const lost = [];
  for (const [i, line] of network.tracks.entries()) {
    if (line.table) continue;
    // All ways of setting the switches that she meets.
    const seen = new Set(), look = [[i, line.length / 2, 1], [i, line.length / 2, -1]];
    const keys = new Set();
    while (look.length) {
      const [track, u, way] = look.pop(), key = `${track} ${way} ${u.toFixed()}`;
      if (keys.has(key)) continue;
      keys.add(key);
      seen.add(track);
      const line = network.tracks[track], end = way > 0 ? 1 : 0;
      for (const s of network.on[track]) if (s.way === way && (s.at - u) * way > 0) look.push([s.branch, s.end ? network.tracks[s.branch].length : 0, s.end ? -1 : 1]);
      const link = network.links[track][end];
      if (link?.to) look.push([link.to[0], link.to[1] ? network.tracks[link.to[0]].length : 0, link.to[1] ? -1 : 1]);
      if (link?.sw) look.push([link.sw.track, link.sw.at, -link.sw.way]);
      // She may stop, and go back the way that another switch gives.
      if (Math.abs((way > 0 ? line.length : 0) - u) > 40 || link) look.push([track, way > 0 ? line.length : 0, -way]);
    }
    const missing = network.tracks.filter((q, j) => !q.table && !seen.has(j)).map((q) => q.id);
    if (missing.length) lost.push(`${line.id}: ${missing}`);
  }
  assert.deepEqual(lost, []);
});
await check("the three trains are drawn, and their cars go with them", async () => {
  const { trains } = await import("../src/engines/trains.js"), scene = new t.Scene(), town = trains(scene, place, () => null);
  assert.deepEqual(town.list.map((q) => q.spec.key), engines.map((e) => e.key));
  const train = town.find("seattle"), { loco } = train, coaches = scene.getObjectByName("Trains").children.filter((m) => m.name === "Car" && m.userData.train === train);
  assert.equal(coaches.length, 4);
  const mids = () => coaches.map((m) => new t.Vector3(5.2, 0, 0).applyEuler(m.rotation).add(m.position));
  const pose = () => loco.behind.map((c) => train.network.poseOf(c));
  const right = (what) => mids().forEach((m, i) => { const q = pose()[i]; near(hypot(m.x - q.x, -m.z - q.y, m.y - q.z), 0, 0.01, what + i); });
  right("at first");
  train.aboard = true;
  Object.assign(loco.ctl, { reverse: 1, throttle: 0.5, brake: 0, cocks: true });
  loco.brakesTo = 0;
  const was = loco.s;
  for (let i = 0; i < 600; i++) town.step(1 / 30, i / 30);
  assert(loco.s - was > 5, "she runs");
  right("under way");
  const { x, y } = pose()[0];
  assert(town.fills(x, y), "nobody walks through a coach");
  const pin = town.reach(...(() => { const [a, b] = pose(), k = 0.5, mx = a.x + (b.x - a.x) * k, my = a.y + (b.y - a.y) * k, l = hypot(b.x - a.x, b.y - a.y); return [mx - (b.y - a.y) / l * 1.8, my + (b.x - a.x) / l * 1.8]; })());
  loco.v = 0;
  assert(pin === null || pin.text, "a pin is in reach only at a stand");
  scene.traverse((m) => { if (m.geometry?.attributes.position) assert(m.geometry.attributes.position.array.every(Number.isFinite), m.name); });
});
finish("The coal road");
