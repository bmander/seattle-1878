// Tests of the trains after 1878 on their network: that every engine and car on record finds its track at each
// date, stands where the record has it, and can be moved about.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import "./kit/page.mjs";
import { lay } from "../src/clearing.js";
import { Line } from "../src/engines/rails.js";
import { Locomotive } from "../src/engines/locomotive.js";
import { model } from "../src/later/fleet/models.js";
import { setOut } from "../src/later/fleet/place.js";
import { read } from "../src/later/ground/bake.js";
import { base } from "../src/later/ground/base.js";
import { unpack as unpackKnown } from "../src/later/ground/known.js";
import { unpack } from "../src/later/ground/pack.js";
import { plan as draw } from "../src/later/ground/plan.js";
import { LOWER } from "../src/mill.js";
import { dated, marshal, networkOf } from "../src/rails/later.js";
import { along, Road } from "../src/rails/road.js";
import { stands } from "../src/express/expressDates.js";
import { laid as laidExpress, ROAD } from "../src/express/expressPlan.js";
import { specs } from "../src/rails/engineSpecs.js";
import { whole } from "../src/spare.js";
import { bedOf } from "../src/streetcars/route.js";
import { evening, span } from "../src/time.js";
import fleetFile from "../data/later/fleet.json" with { type: "json" };
import { check, finish, log, near } from "./kit/check.mjs";
import { town1878 } from "./town1878.mjs";

const { abs, hypot, max, min } = Math;
const unzipped = (name) => new Uint8Array(gunzipSync(readFileSync("dist/later/" + name)));
const { city, town } = town1878(LOWER), ground = base(town, city), { records: packed, field } = unpack(unzipped("ground.gz")), plan = draw(packed, ground, unpackKnown(unzipped("known.gz")).measured);
lay(field);
const bed = bedOf(plan, (x, y) => town.height(x, y)), records = read("data/later/ground");
const fleet = fleetFile.fleet.filter((r) => r.rail && r.cars);
const things = fleet.flatMap((record) => setOut(record, (name) => model(name).spec).map((c) => ({ record, name: c.name, spec: model(c.name, record.spec).spec, more: record.spec, at: c.at, turn: c.turn })));

// One date in each stretch of time in which nothing changes.
const changes = [...new Set([...records.filter((r) => r.kind === "rail" || r.kind === "turntable"), ...fleet].flatMap((r) => span(r)).filter((d) => d > 1879.5 && d < 1905))].sort((a, b) => a - b);
const keys = new Set(), dates = [1879.6, ...changes.map((d) => d + 1e-4)].filter((d) => !evening(d) && !keys.has(dated(records, fleet, d).key) && keys.add(dated(records, fleet, d).key));
const at = (date) => {
  const of = dated(records, fleet, date), network = whole(networkOf(of, date, bed)), found = marshal(network, of.trains, things);
  const trains = found.engines.map(({ spec, home, record, thing }) => {
    const long = spec.tender ? spec.tender.gap + spec.tender.length : 0, whole_ = { ...spec, body: spec.length, length: spec.length + long, mass: spec.mass + (spec.tender?.mass ?? 0) };
    const loco = new Locomotive(whole_, new Line([[0, 0, 0], [50, 0, 0]]));
    return { loco, road: new Road(network, loco, home), record, thing };
  });
  return { ...of, network, ...found, engines: trains };
};
const towns = new Map(dates.map((d) => [d, null])), town_ = (d) => towns.get(d) ?? towns.set(d, at(d)).get(d);
log(dates.map((d) => d.toFixed(2)).join(" "));

await check("every engine and car on record stands on a track of its gauge", () => {
  const all = [];
  for (const d of dates) { const { astray, pairs, engines, rails } = town_(d); log(d.toFixed(2), rails.length, "tracks", engines.map((e) => e.record.id).join(), pairs.length, "cars"); all.push(...astray.map((id) => `${id} in ${d.toFixed(2)}`)); }
  assert.deepEqual(all, []);
});
await check("and on the network it stands where the record has it", () => {
  const far = [];
  for (const d of dates) {
    const { pairs, engines, network } = town_(d);
    for (const [thing, car] of pairs) { const { x, y } = network.poseOf(car), off = hypot(x - thing.at[0], y - thing.at[1]); if (off > 2.5) far.push(`${thing.record.id} ${thing.name} ${off.toFixed(1)} m in ${d.toFixed(2)}`); }
    for (const { loco, thing, record } of engines) { const [x, y] = loco.line.at(loco.s - loco.spec.body / 2), off = hypot(x - thing.at[0], y - thing.at[1]); if (off > 0.5) far.push(`${record.id} ${off.toFixed(1)} m in ${d.toFixed(2)}`); }
  }
  assert.deepEqual(far, []);
});
await check("no two of them stand in one place", () => {
  const bad = [];
  for (const d of dates) {
    const { network } = town_(d), all = [...network.vehicles()].map((v) => [v, network.body(v, 2)]);
    all.forEach(([v, a], i) => all.slice(i + 1).forEach(([w, b]) => {
      if (hypot(v.pose.x - w.pose.x, v.pose.y - w.pose.y) < (v.length + w.length) / 2 && a.slice(1, -1).some((p) => b.slice(1, -1).some((q) => hypot(p[0] - q[0], p[1] - q[1]) < 1.4 && abs(p[2] - q[2]) < 2))) bad.push(`${d.toFixed(2)}: ${v.pose.x.toFixed()} ${v.pose.y.toFixed()}`);
    }));
  }
  assert.deepEqual(bad, []);
});
await check("the rails are smooth enough to run on, and join without a step", () => {
  const bad = [];
  for (const d of dates) for (const { road, record } of town_(d).engines) {
    const { path } = road, { points } = path;
    for (let i = 1; i < points.length; i++) { const l = path.arc[i] - path.arc[i - 1], rise = abs(points[i][2] - points[i - 1][2]); if (rise > 0.1 * l + 0.04) bad.push(`${d.toFixed(2)} ${record.id}: ${rise.toFixed(2)} m on ${l.toFixed(2)} at ${points[i].slice(0, 2).map((v) => v.toFixed())} ${road.network.tracks[path.spot(path.arc[i] - 0.01).track].id}`); }
  }
  assert.deepEqual([...new Set(bad)], []);
});
await check("each engine gets away from where she stands, with her cars or without", () => {
  const stuck = [];
  for (const d of dates) for (const { loco, road, record } of town_(d).engines) {
    const free = [loco.rear - loco.bounds[0], loco.bounds[1] - loco.nose];
    log(d.toFixed(2), record.id, "free", free.map((v) => v.toFixed()).join(" and "), road.halt.map((h) => h.kind).join(), "road", road.path.length.toFixed());
    if (max(...free) < 40) stuck.push(`${record.id} ${free.map((v) => v.toFixed())} in ${d.toFixed(2)}`);
  }
  assert.deepEqual(stuck, []);
});
await check("every engine runs with her cars, leaves one and fetches it again", () => {
  const seen = new Set(), trouble = [];
  for (const d of dates) {
    const { network, engines } = at(d);
    for (const { loco, road, record } of engines) {
      if (seen.has(record.id)) continue;
      seen.add(record.id);
      const tell = (what) => trouble.push(`${record.id} in ${d.toFixed(2)}: ${what}`);
      const free = () => [loco.rear - loco.bounds[0], loco.bounds[1] - loco.nose], way = free()[1] >= free()[0] ? 1 : -1;
      const go = (way, far, until = () => false) => {
        const from = loco.s;
        for (let i = 0; i < 30 * 240 && (loco.s - from) * way < far && !until() && !loco.wrecked; i++) {
          const v = loco.v * way;
          Object.assign(loco.ctl, { reverse: way, brake: v > 2 ? 0.6 : 0, cocks: true, throttle: v < 0.3 ? 1 : v < 1.6 ? 0.6 : 0, sand: true });
          loco.brakesTo = 0;
          loco.step(1 / 30);
          if (i % 12 === 0) road.meet();
        }
        for (let i = 0; i < 1200 && loco.v; i++) { Object.assign(loco.ctl, { throttle: 0, brake: 1 }); loco.brakesTo = 1; loco.step(1 / 30); }
        if (loco.wrecked) tell("wrecked, " + loco.wrecked);
        return (loco.s - from) * way;
      };
      const cars = () => loco.behind.length + loco.before.length;
      if (go(way, 15) < 14) tell("she did not move");
      if (!cars()) continue;
      // On the coal trestle no engine of the time pushes a whole train up again.
      const back = loco.behind.length > 0, rake = back ? loco.behind : loco.before;
      if (rake.length > 4 && Math.max(...[0, 20, 40, 60].map((q) => abs(loco.line.grade(loco.rear + q)))) > 0.03) loco.setOut(4, back);
      const many = cars();
      // The last car of the longer end stays, and she comes back for it.
      loco.setOut(back ? loco.behind.length - 1 : loco.before.length - 1, back);
      if (cars() !== many - 1) tell(`${cars()} cars of ${many} after leaving one`);
      const off = back ? 1 : -1;
      const gone = go(off, 8);
      if (go(-off, 30, () => cars() >= many) > gone + 4 || cars() < many) tell(`${cars()} cars of ${many} after coming back`);
    }
  }
  assert.deepEqual(trouble, []);
});
await check("an engine turns on every table and goes into the engine houses", () => {
  const trouble = [];
  let into = 0;
  for (const d of [1888.3, 1893.8]) {
    const of = dated(records, fleet, d);
    for (const { id, gauge } of of.rails.filter((r) => r.kind === "turntable")) {
      // The table with nothing else about, and the longest engine of its gauge.
      const network = whole(networkOf(of, d, bed)), table = network.tables.find((t) => t.id === id);
      network.begin([], []);
      const spec = specs[(gauge ?? network.tracks[table.spokes[0].track].gauge) === "narrow" ? "mogul" : "consolidation"], { gap, length, mass } = spec.tender;
      const loco = new Locomotive({ ...spec, body: spec.length, length: spec.length + gap + length, mass: spec.mass + mass }, new Line([[0, 0, 0], [50, 0, 0]]));
      const road = new Road(network, loco, { track: table.track, u: table.radius, way: 1 }), tell = (what) => trouble.push(`${id} in ${d}: ${what}`);
      const go = (way, far) => {
        const from = loco.s;
        for (let i = 0; i < 30 * 120 && (loco.s - from) * way < far - 0.1 && !loco.wrecked; i++) {
          const v = loco.v * way, want = far - (loco.s - from) * way < 4 ? 0.4 : 1.6;
          Object.assign(loco.ctl, { reverse: way, brake: v > want + 0.2 ? 0.8 : 0, cocks: true, throttle: v < want ? (want < 1 ? 0.25 : 0.6) : 0, sand: true });
          loco.step(1 / 30);
        }
        for (let i = 0; i < 600 && loco.v; i++) { Object.assign(loco.ctl, { throttle: 0, brake: 1 }); loco.step(1 / 30); }
        if (loco.wrecked) tell("wrecked, " + loco.wrecked);
        return (loco.s - from) * way;
      };
      for (const { track } of table.spokes) {
        const { id: name, length: long } = network.tracks[track], why = network.bring(table, track);
        if (why && why !== "there") { tell(`${why}, on the way to ${name}`); continue; }
        while (network.busy) network.step(0.1);
        const way = road.path.find(track, long / 2) > loco.s - loco.spec.length / 2 ? 1 : -1, room = way > 0 ? loco.bounds[1] - loco.nose : loco.rear - loco.bounds[0];
        if (room < min(long, 40) - 2) tell(`only ${room.toFixed(1)} m of ${name}, which is ${long.toFixed(1)} m long`);
        if (!/house|stall|shop/.test(name)) continue;
        into++;
        // As far as a man would take her, and back on to the table.
        const went = go(way, room - 1.5);
        if (went < room - 3) tell(`${went.toFixed(1)} of ${room.toFixed(1)} m into ${name}`);
        go(-way, went);
        if (!road.stands(table)) tell("not on the table again after " + name);
      }
    }
  }
  log(into, "times into a house");
  assert.deepEqual(trouble, []);
  assert(into > 14);
});
await check("the express has a free road once the others have cleared it", () => {
  const deck = (x, y) => { const z = bed(x, y, 1891); return z; }, { line, home, cove } = laidExpress(records, deck), foul = [];
  for (const d of dates.filter(stands)) {
    // What stands on her tracks goes away, see clearRoad() in src/express/driving.js.
    const of = dated(records, fleet.filter((r) => !ROAD.includes(r.rail)), d), network = whole(networkOf(of, d, bed));
    marshal(network, of.trains, things);
    for (const v of network.vehicles()) {
      const hits = along(line, network.body(v), v, network.room(2.72, v.wide)).filter((s) => s > home - 90 && s < cove + 40);
      if (hits.length) foul.push(`${d.toFixed(2)}: ${v.pose.x.toFixed()} ${v.pose.y.toFixed()} at ${hits[0].toFixed()}`);
    }
  }
  assert.deepEqual(foul, []);
});
finish("The later trains");
