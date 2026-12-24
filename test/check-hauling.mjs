// Tests of the wagon between the wharf and the house: the streets it can take, what two
// horses can pull up them, and the visitor on the seat. Every block runs, then the failures
// are listed together.
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import * as T from "three";
import miller from "../data/orders/miller.json" with { type: "json" };
import { beacon } from "../src/beacon.js";
import { extend } from "../src/city.js";
import { nearRelief } from "../src/horizon.js";
import { DAY, reason } from "../src/house/job.js";
import { AHEAD, BEHIND, streets, Way } from "../src/house/streets.js";
import { HORSES, Team } from "../src/house/team.js";
import { BASE, cargo, TEAM, teamModel } from "../src/house/teamModel.js";
import { Bill } from "../src/mill/bill.js";
import { billPages } from "../src/mill/billBook.js";
import { footprints, lay } from "../src/mill/lumberPile.js";
import { outland } from "../src/outland.js";
import { decode } from "../src/scene.js";
import { makeTerrain } from "../src/terrain.js";
import { when } from "../src/time.js";

const began = performance.now(), failures = [];
let count = 0;
async function check(name, body) {
  count++;
  try { await body(); } catch (e) { failures.push([name, e]); }
}
const { abs, atan2, cos, hypot, max, min, PI, sin } = Math;
const near = (a, b, far, what) => assert(abs(a - b) <= far, `${what}: ${a} is not within ${far} of ${b}`);
const read = (name) => { const d = fs.readFileSync(new URL("../public/" + name, import.meta.url)); return new Uint8Array(d[0] === 31 ? zlib.gunzipSync(d) : d); };
const bytes = read("grounds.bin"), meta = JSON.parse(new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(10)))), land = new T.Scene();
decode(bytes, meta, land, new T.MeshBasicMaterial());
const city = JSON.parse(new TextDecoder().decode(read("coast/index.gz")));
const slope = beacon(read("distance/beacon.gz"), new T.Scene(), "").ground;
const town = extend(Object.assign(makeTerrain(land.getObjectByName("land"), meta.trees), { outland: outland(nearRelief(read("distance/shore.gz"), city), slope, city) }), city);
const net = streets(city.waterfront), sawn = () => { const bill = new Bill(miller); bill.lines.forEach((q) => bill.stack(q)); return bill; };
const { origin: [ox, oy], angle } = city.waterfront, inside = (x, y) => [cos(angle) * (x - ox) + sin(angle) * (y - oy), cos(angle) * (y - oy) - sin(angle) * (x - ox)];

// ---------------------------------------------------------------- The streets

await check("a wagon has room on every street, round every corner and on the wharf", () => {
  const { lines, stacked } = sawn(), stacks = footprints(lay(lines, stacked)), bad = [];
  const see = (line, name) => {
    for (let i = 1; i < line.length; i++) {
      const [x, y] = line[i], a = atan2(y - line[i - 1][1], x - line[i - 1][0]);
      // The hubs reach 0.84 m to either side. The town itself keeps whoever walks 0.28 m from a wall.
      for (const l of [-0.84, -0.72, -0.4, 0, 0.4, 0.72, 0.84]) {
        const u = x - l * sin(a), v = y + l * cos(a), [s, t] = inside(u, v);
        if (abs(l) < 0.8 && (!town.valid(u, v) || !Number.isFinite(town.height(u, v))) || stacks.some(([s0, s1, l0, l1]) => s > s0 && s < s1 && t > l0 && t < l1)) bad.push(`${name} ${u.toFixed(1)}, ${v.toFixed(1)}`);
      }
    }
  };
  for (const leg of net.legs) {
    see(leg.line, leg.street);
    for (const q of leg.ways) see(net.bend(leg, q.leg).line, `${leg.street} to ${q.leg.street}`);
  }
  assert.deepEqual(bad, []);
});
await check("the way has no gaps and no kinks, and never ends", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const way = new Way(net).put(net.pile.leg, net.pile.at), seen = new Set();
  let p = way.point(way.at), a = way.heading(way.at);
  for (let i = 0; i < 60000; i++) {
    if (i % 97 === 0) way.wish = Math.floor(random() * 3) - 1;
    near(way.move(0.25), 0.25, 1e-9, "it goes on");
    const q = way.point(way.at), b = way.heading(way.at);
    near(hypot(q[0] - p[0], q[1] - p[1]), 0.25, 0.03, "a step");
    near(atan2(sin(b - a), cos(b - a)), 0, 0.13, "a turn in one step");
    assert(way.at - BEHIND >= way.chain[0].from - 1e-6 && way.last.to - way.at >= AHEAD);
    seen.add(way.leg);
    [p, a] = [q, b];
  }
  assert(seen.size > 50, `${seen.size} of ${net.legs.length} legs seen`);
  assert(net.legs.every((q) => q.ways.length && q.ways.every(({ leg }) => leg === net.yard || leg.to !== q.from || q === net.yard)), "nobody turns round in the street");
});
await check("one can back out of a corner and choose again", () => {
  const way = new Way(net).put(net.yard, net.yard.long - 12);
  way.wish = 0;
  way.move(20);
  assert.equal(way.leg.street, "Front");
  way.move(-22);
  way.wish = -1;
  way.move(25);
  assert.equal(way.leg.street, "James");
  for (let i = 0; i < 100; i++) way.move(-10);
  near(way.at, way.chain[0].from + BEHIND, 1e-6, "to where it came from, and no farther");
});

// ------------------------------------------------------------------- The team

const climb = (feet, grade, seconds, hand = () => {}) => {
  const team = new Team();
  team.feet = feet;
  Object.assign(team, { brake: false, pace: 1 });
  const seen = [];
  let far = 0;
  for (let t = 0; t < seconds; t += 1 / 30) { hand(team, t); far += team.step(1 / 30, { slope: grade }); seen.push(...team.take()); }
  return { team, far, seen };
};
await check("they walk on the level and tire on a hill", () => {
  const flat = climb(640, 0, 300);
  near(flat.team.v, 1.5, 0.05, "a walk");
  assert(flat.team.wind > 0.95 && !flat.seen.length);
  const hill = climb(640, 0.14, 300);
  assert(hill.seen[0] === "blown" && hill.far > 45 && hill.far < 130, `${hill.far} m up 14%`);
  // An empty wagon goes farther before they are blown, and a trot costs more than a walk.
  assert(climb(0, 0.14, 300).far > hill.far * 1.3);
  assert(climb(0, 0.05, 60, (q) => (q.pace = 2)).team.wind < climb(0, 0.05, 60).team.wind);
});
await check("too much weight does not stir", () => {
  for (const [feet, grade, goes] of [[640, 0.15, true], [640, 0.2, true], [640, 0.28, false], [1280, 0.11, true], [1280, 0.15, false], [1920, 0, true], [1920, 0.12, false], [0, 0.3, true]]) {
    const { far, seen } = climb(feet, grade, 12, (q, t) => { if (t < 0.5) q.pace = 1; });
    assert.equal(far > 3, goes, `${feet} feet up ${grade * 100}%: ${far.toFixed(1)} m, ${seen}`);
    if (!goes) assert(seen.includes("stuck"));
  }
});
await check("the brake holds while they rest, and without it she runs back", () => {
  const hold = (feet, brake, grade = 0.2) => { const team = new Team(); Object.assign(team, { feet, brake, shoe: +brake, wind: 0.05 }); let far = 0; for (let t = 0; t < 60; t += 1 / 30) far += team.step(1 / 30, { slope: grade }); return { team, far, news: team.take() }; };
  const rest = hold(640, true);
  assert(rest.far === 0 && rest.team.wind > 0.95 && !rest.news.length);
  const run = hold(1280, false);
  assert(run.far < -2 && run.news.includes("back") && run.team.wrecked === "ran", JSON.stringify(run.news));
  assert.equal(run.team.step(0.1, {}), 0);
  run.team.reset();
  assert(!run.team.wrecked && run.team.brake);
  // Downhill they hold an empty wagon, but not a full one on the steepest street.
  assert.equal(climb(1280, -0.28, 60).team.wrecked, "away");
  assert(climb(1280, -0.28, 60, (q) => (q.brake = q.v > 1.6)).team.v < 2.5);
  // They back up when they are told to, and hold an empty wagon downhill.
  assert(climb(640, 0, 10, (q) => Object.assign(q, { pace: 0, backing: true })).far < -3);
  assert(climb(0, -0.28, 60).team.v < 2.2);
  // Round a corner at a trot nothing falls, much faster it does.
  const fast = new Team();
  Object.assign(fast, { v: 4.8, feet: 640 });
  fast.step(0.03, { bend: 1 / 7 });
  assert.equal(fast.wrecked, "over");
});

// ----------------------------------------------------------------- The picture

await check("the load fits between the stakes", () => {
  const { lines, job } = sawn();
  let from = 0;
  for (const { to } of job.loads) {
    const boxes = cargo(lines, job.count(from, to));
    assert.equal(boxes.length, to - from);
    assert(boxes.every(({ box: [, , l0, l1, z0, z1] }) => l0 > -0.59 && l1 < 0.59 && z0 > 0.9 && z1 < 1.75), "in its place");
    from = to;
  }
});
await check("the horses set their hooves on the street", () => {
  const model = teamModel(new T.Scene()), way = new Way(net).put(net.legs.find((q) => q.street === "Columbia" && q.from === "Second & Columbia"), 20), low = [], slide = [], at = new T.Vector3();
  let was = null;
  for (let i = 0; i < 240; i++) {
    const gone = way.move(0.04);
    model.put(way, (x, y) => town.height(x, y), { gone, v: 1.2, pull: 4000, dt: 0.033 });
    const feet = model.horses.flatMap(({ parts }) => parts.map(({ lower, long }) => { at.set(0.02, -long[1], 0).applyMatrix4(lower.matrixWorld); return [at.x, at.y, at.z, at.y - town.height(at.x, -at.z)]; }));
    assert(feet.flat().every(Number.isFinite));
    if (i > 40) {
      low.push(...feet.map((q) => q[3]));
      feet.forEach((q, k) => { if (q[3] < 0.03 && was[k][3] < 0.03) slide.push(hypot(q[0] - was[k][0], q[2] - was[k][2])); });
      assert(feet.slice(0, 4).filter((q) => q[3] < 0.05).length >= 2, "two feet of a horse are on the ground at a walk");
    }
    was = feet;
  }
  assert(min(...low) > -0.09 && max(...low) < 0.25, `from ${min(...low)} to ${max(...low)}`);
  slide.sort((a, b) => a - b);
  assert(slide[Math.floor(slide.length / 2)] < 0.012, `they slide ${slide[Math.floor(slide.length / 2)]} m`);
});

// ----------------------------------------------------------------- On the seat

const nodes = {}, node = () => {
  const q = { hidden: true, textContent: "", title: "", children: [], append(...a) { q.children.push(...a); }, replaceChildren(...a) { q.children = a; }, setAttribute() {}, blur() {}, classList: { toggle() {}, add() {}, remove() {} }, style: { setProperty() {} }, dataset: {} };
  Object.defineProperty(q, "firstChild", { get: () => q.children[0] });
  return q;
};
const main = node();
globalThis.HTMLElement = class {};
globalThis.document = { querySelector: (q) => (q === "main" ? main : null), getElementById: (id) => (nodes[id] ??= node()), createElement: node, body: node() };
const [{ hauling }, { building }] = await Promise.all([import("../src/house/hauling.js"), import("../src/house/building.js")]);
function lot(bill = sawn()) {
  const pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, photo: null }, viewer = { scene: new T.Scene(), software: true, terrain: {} };
  const driver = { viewer, city, terrain: () => town, pose, reducedMotion: { matches: false }, api: { invalidate() {}, changed() {}, still() {}, fly() {}, zoom() {}, rotate(yaw, pitch) { Object.assign(pose, { yaw, pitch }); }, stand([x, y]) { Object.assign(pose, { x, y }); } } };
  const mill = { bill, paper() {}, keep() {} }, site = building(driver, mill), wagon = hauling(driver, mill);
  site.wagon = wagon;
  when.set(bill.job.dates.sawn);
  const step = (dt) => { site.step(dt); wagon.step(dt); };
  const run = (seconds, until = () => false, dt = 0.1) => { for (let t = 0; t < seconds; t += dt) { if (until()) return t; step(dt); } return until() ? seconds : Infinity; };
  const press = (key, down = true) => wagon.key({ key, target: {}, preventDefault() {} }, down);
  return { bill, job: bill.job, pose, viewer, site, wagon, run, press, word: () => (nodes.cabWord.hidden ? "" : nodes.cabWord.textContent) };
}
await check("the teamster brings a load to the lot and drives back for the next", () => {
  const { job, site, wagon, run, press, pose } = lot();
  site.act("drive");
  assert(wagon.aboard && job.sent && job.carried === 1 && job.driven);
  assert(when.now >= job.dates.haul - 0.001);
  press("t");
  press("y");
  const seen = new Set(), there = run(900, () => { seen.add(wagon.way.leg.street); return job.hauled === 1; });
  assert(there < 600, `it takes ${there} s at three times the speed`);
  assert(job.carried === 0 && !wagon.team.wrecked && wagon.team.feet === 0 && [...seen].join() !== "" && !seen.has("Madison"), [...seen].join());
  assert(hypot(pose.x - miller.site.at[0], pose.y - miller.site.at[1]) < 25, "in front of the lot");
  press("y");
  assert(run(900, () => wagon.way.leg.street === "Mill" && inside(pose.x, pose.y)[0] < 75) < 900, "back on the wharf");
  run(200, () => abs(wagon.team.v) < 0.01 && inside(...wagon.way.point(wagon.way.at))[1] > 4);
  press("o");
  assert.equal(job.carried, 1, "and the next load goes on");
});
await check("up Marion Street she stays where she is", () => {
  const { job, site, wagon, run, press, word } = lot();
  site.act("drive");
  press("t");
  press("b");
  press("ArrowUp");
  let up = 0;
  const stuck = run(700, () => {
    if (wagon.way.last.leg.street === "Front" && wagon.way.last.leg.to === "Front & Marion") wagon.way.wish = -1;
    // Rested, and on the brake whenever they stand.
    if (wagon.team.v === 0 && wagon.team.pace === 0 && !wagon.team.brake) { press("b"); up++; }
    if (wagon.team.brake && wagon.team.wind > 0.99 && wagon.way.leg.street !== "Marion") { press("b"); wagon.team.pace || press("ArrowUp"); }
    return wagon.way.leg.street === "Marion" && /No team|cannot start|too much/.test(word()) || !!wagon.team.wrecked;
  });
  assert(stuck < 700 && !wagon.team.wrecked, `${wagon.way.leg.street}: ${word()}`);
  press("b");
  run(5);
  // The load comes off, and the wharf has it again.
  press("l");
  assert(job.carried === 0 && job.hauled === 0 && wagon.team.feet === 0);
});
await check("the crew takes the wagon when one walks away", () => {
  const { bill, job, site, wagon, run, press, pose, viewer } = lot();
  site.act("drive");
  const all = bill.pieces, wharf = () => all - sum(job.gone(job.shown(when.now).taken)), sum = (a) => a.reduce((x, y) => x + y, 0);
  assert(wharf() < all, "what is on the wagon is not on the pile");
  run(20);
  assert.equal(job.hauled, 0, "nobody else hauls");
  const pages = billPages(bill, false, when.now, site).map((q) => q.html).join("");
  assert(/data-act="send"/.test(pages) && !/data-act="drive"/.test(pages) && /yours/.test(reason(job)));
  const p = wagon.way.point(wagon.way.at - 1);
  press("e");
  assert(!wagon.aboard && wagon.mine);
  run(1);
  assert(viewer.terrain.vehicles(...p) && !viewer.terrain.vehicles(pose.x, pose.y));
  Object.assign(pose, { x: 0, y: 0 });
  run(15);
  assert(!wagon.mine && !job.driven && job.carried === 0 && job.hauled > 0, "the crew goes on");
  // The paper gives it back as well.
  site.act("drive");
  assert(wagon.mine);
  site.act("send");
  assert(!wagon.mine && !wagon.aboard);
});
await check("the wagon goes back without its driver, and begins again after a wreck", () => {
  const { job, site, wagon, run, press, pose } = lot(), lane = () => { const [s, l] = inside(pose.x, pose.y); near(s, 72, 0.5, "in the lane"); assert(abs(l) < 17 && abs(cos(pose.yaw - angle - PI / 2)) > 0.99, "looking along it"); };
  site.act("drive");
  run(1);
  lane();
  const door = wagon.way.town.legs.find((q) => q.from === "Fourth & Marion" && q.to === "Fourth & Madison");
  wagon.way.put(door, net.along(door, miller.site.at[0] + 8, miller.site.at[1] - 2)[1]);
  press("o");
  assert(job.hauled === 1 && job.carried === 0);
  press("n");
  run(1);
  lane();
  assert(job.carried === 1 && wagon.team.feet === job.loads[1].feet);
  wagon.way.put(door, 20);
  wagon.team.wreck("over");
  run(0.3);
  assert(!nodes.cabWreck.hidden);
  press("ArrowUp");
  assert.equal(wagon.team.pace, 0);
  nodes.cabWreck.children[2].children[0].onclick();
  run(1);
  lane();
  assert(nodes.cabWreck.hidden && !wagon.team.wrecked && job.carried === 1 && job.hauled === 1);
});
await check("the wagon of the crew stands where nobody is", () => {
  const { pose, wagon, site, run, job } = lot(new Bill(miller));
  // Nobody has brought lumber, and it waits before the lot all the same.
  site.act("day-1878-06-04");
  run(1);
  assert(!job.own && wagon.model.group.visible && !wagon.mine && !nodes.aboard?.onclick);
  const [x, y] = wagon.way.point(wagon.way.at - 1);
  assert(hypot(x - pose.x, y - pose.y) > 6, "beside the view of the house");
  when.set(1878.6);
  run(1);
  assert(!wagon.model.group.visible, "it has done its work");
  Object.assign(pose, { x, y });
  when.set(1878.42);
  run(1);
  assert(!wagon.model.group.visible, "not on top of a visitor");
  site.act("house");
  run(1);
  assert(wagon.model.group.visible);
});
await check("a load needs lumber, and the last one is the last", () => {
  const bill = new Bill(miller);
  bill.stack(bill.lines[0]);
  const { job, site, wagon, press, word } = lot(bill);
  site.act("drive");
  assert(wagon.aboard && job.carried === 0 && !wagon.team.feet);
  press("o");
  assert(/not sawn/.test(word()));
  const full = lot();
  full.job.restore({ sent: true, hauled: full.job.loads.length - 1, up: 0 });
  full.site.act("drive");
  assert.equal(full.job.carried, 1);
  full.press("o");
  assert(full.job.carried === 1 && /no more/.test(full.word()));
  when.set(1884);
  full.run(1);
  assert(!full.wagon.aboard && !full.wagon.model.group.visible, "and she goes with her year");
});

for (const [name, e] of failures) console.error(`\n✗ ${name}\n${e.message}\n${(e.stack ?? "").split("\n").filter((l) => /\.m?js:/.test(l)).slice(0, 4).join("\n")}`);
console.log(`\n${count - failures.length} of ${count} checks of the hauling passed in ${((performance.now() - began) / 1000).toFixed(1)} s`);
process.exit(failures.length ? 1 : 0);
