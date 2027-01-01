// Tests of the pile driver: the ground, the hammer, the steam and the lines, the crew that does it
// alone, what a pile brings, and a visitor who drives one with their own hands. Every block runs, then the
// failures are listed together.
import assert from "node:assert/strict";
import * as T from "three";
import "./kit/page.mjs";
import { coins, inventory } from "../src/inventory.js";
import { psi } from "../src/mill/millEngine.js";
import { Account, HOURS, PACE, rates, SHARE, TON, wage, wearing } from "../src/piledriver/account.js";
import { ARM, Hauling } from "../src/piledriver/hauling.js";
import { A, B, BACK, BUTTS, CR, CY, DR, E, GEAR, HOUSE, LADDER, ladderAt, roofAt, S, STOVE, stroll, UP, way, within } from "../src/piledriver/driverDeck.js";
import { thing, things, tug } from "../src/piledriver/driverControls.js";
import { DRUM, SHOVEL, HoistingEngine, UprightBoiler } from "../src/piledriver/driverEngine.js";
import { bending } from "../src/piledriver/pitching.js";
import { afloat, DAILY, driven, END, START } from "../src/piledriver/driverDates.js";
import { abroad, leading, LINES, lines, local, Mooring, SLIPS, STRONG, TIGHT, touches, wins, working } from "../src/piledriver/mooring.js";
import { boom, CAP, deck, each, EYE, hammer, LEVEL, mooring, pan, pile, resistance, scow, stakes } from "../src/piledriver/driverPlan.js";
import { DriverVoice, blows, outputs, quiet } from "../src/piledriver/driverVoice.js";
import { heard } from "../src/piledriver/driverSound.js";
import { called, inches, refusals, state, warning, wrecks } from "../src/piledriver/driverWords.js";
import { bears, Driver, ROOM, rule } from "../src/piledriver/driverWorks.js";
import { Guide, parts } from "../src/piledriver/driverGuide.js";
import { dayOf, when } from "../src/time.js";
import { sea, tideAt } from "../src/tide.js";
import { town1878 } from "./town1878.mjs";
import waterfront from "../data/later/ground/waterfront.json" with { type: "json" };
import { check, finish, near } from "./kit/check.mjs";
import { canvas, listeners, main, nodes, store } from "./kit/elements.mjs";

const { abs, hypot, max, min, round } = Math;
const { town } = town1878();
const bed = (x, y) => town.outland.bed(x, y);
// Lets time go by until something is so, and tells how long it took.
const until = (d, so, most = 600, dt = 0.05) => { let t = 0; while (!so() && t < most) { d.step(dt); t += dt; } assert(so(), `not in ${most} s: ${so}`); return t; };
const driver = (kept) => Object.assign(new Driver(kept), { bed });

// --- Where and when. ---
await check("the piles stand under the wharf that the record has there, and in free water before it", () => {
  const wharf = waterfront.find((q) => q.id === "D84-star");
  assert(wharf, "the lumber wharf at Seneca Street");
  const xs = wharf.outline.filter((_, i) => i % 2 === 0), ys = wharf.outline.filter((_, i) => i % 2);
  for (const { x, y } of stakes) assert(x > min(...xs) && x < max(...xs) && y > min(...ys) && y < max(...ys), `${x}, ${y}`);
  near(LEVEL, wharf.level, 0.01, "its deck");
  assert(wharf.start === END && driven(stakes.length - 1) < END, "the work is over before it");
  assert(START > 1878.5, "and it begins after the photographs of June 1878");
  for (const { x, y } of stakes) assert(!town.valid(x, y), "nobody walks there yet");
});
await check("the water is always deep enough for the scow, and the pile reaches the cap", () => {
  let low = 0;
  for (let at = START; at < START + 0.3; at += 0.02 / 365) low = min(low, tideAt(dayOf(at) + ((at * 365) % 1)) ?? 0);
  for (const q of stakes) {
    const z = bed(q.x, q.y);
    assert(z < -57.6 && z > -63, `${z}`);
    assert(z + pile.long - pan(q.i) - 1.2 > CAP, "it is long enough to be cut off");
    assert(z + pile.long < -54.65 - 4.9 + scow.high + hammer.dogs + 1.5, "and fits under the hammer");
  }
});
await check("a hundred piles are not driven on one day, nor on a Sunday", () => {
  const days = new Map();
  for (const { i } of stakes) { const d = dayOf(driven(i)); days.set(d, (days.get(d) ?? 0) + 1); }
  assert([...days.values()].every((n) => n <= DAILY));
  // Day 10092 is Monday, 19 August 1878.
  for (const d of days.keys()) assert(((d - 10092) % 7 + 7) % 7 < 6);
});

// --- The ground and the hammer. ---
await check("the ground holds a pile the better the deeper it is", () => {
  for (const { i } of stakes) for (let d = 0.1; d < 6; d += 0.1) assert(resistance(d, i) >= resistance(d - 0.1, i));
});
await check("the rule of Major Sanders", () => near(bears(3.048, 0.0254 * 0.75), 20, 0.05, "two thousand pounds, ten feet and three quarters of an inch"));
await check("a hammer falls as far as it was hoisted, and no pile takes more than it has", () => {
  const d = driver();
  until(d, () => d.done === 1);
  const q = d.news.filter(([what]) => what === "blow").map(([, b]) => b);
  assert(q.length > 20 && q.length < 60, `${q.length} blows`);
  for (const { v, fall } of q) assert(v * v < 2 * 9.81 * fall * 0.8 && v * v > 2 * 9.81 * fall * 0.6, `${v} from ${fall}`);
  assert(q.at(-1).set < q[0].set / 10 && q.at(-1).tons >= rule.tons);
});
await check("high falls broom the head, and without a ring it splits", () => {
  // Drives a pile with falls of so many metres. Gives the blows and what is left of the head.
  const drive = (fall, ring) => {
    const d = driver();
    d.pile = { i: 3, ...stakes[3], stands: true, settled: true, ring, d: 0.6, blows: 0, hurt: 0, good: 0 };
    while (!d.pile.split && !d.pile.passed && d.pile.blows < 200) d.blow(Math.sqrt(2 * 9.81 * 0.78 * fall), fall);
    return d.pile;
  };
  assert(drive(3.2, true).passed && drive(3.2, true).hurt < 0.8);
  assert(drive(3.2, false).split, "bare");
  assert(drive(6.5, true).split, "too high");
  assert(drive(4, true).blows < drive(3, true).blows, "but a longer fall needs fewer blows");
  assert(!drive(2, true).passed, "and a short one never counts for the test");
});

await check("a pile counts once, whatever falls on it later", () => {
  for (const ring of [true, false]) {
    const d = driver(), hit = () => d.blow(Math.sqrt(2 * 9.81 * 0.78 * 3.2), 3.2);
    d.pile = { i: 0, ...stakes[0], stands: true, settled: true, ring, d: 0.6, blows: 0, hurt: 0, good: 0 };
    while (!d.pile.split && !d.pile.passed) hit();
    const { done, pile: { blows, d: deep } } = d;
    for (let i = 0; i < 80; i++) hit();
    assert(d.done === done && d.pile.blows === blows && d.pile.d === deep);
    assert.equal(d.news.filter(([what]) => what === "passed" || what === "split").length, 1);
  }
});

// --- Steam. ---
await check("the boiler keeps up with the hammer, and lifts its valve when it is left alone", () => {
  const d = driver();
  let least = 1e9, most = 0;
  for (let t = 0; t < 1500; t += 0.05) { d.step(0.05); least = min(least, d.boiler.pressure); most = max(most, d.boiler.pressure); assert(d.boiler.water > 0.2 && d.boiler.water < 1.1); }
  assert(least > 55 * psi && most < 95 * psi, `${least / psi} to ${most / psi}`);
  const b = new UprightBoiler();
  let popped = false;
  for (let t = 0; t < 900; t += 0.05) { if (b.fire.fuel < 0.6) b.stoke(); b.tick(0.05, { damper: 1, feed: b.water < 0.6 }, 0, 0); popped ||= b.popped; assert(b.pressure < 100 * psi); }
  assert(popped);
});
await check("anybody may blow the whistle, the fireman lets them", () => {
  const d = driver();
  d.ctl.whistle = 1;
  d.step(1);
  assert(d.crew.fire && d.boiler.whistle > 0.5);
});
await check("low water melts the plug, and it can be mended", () => {
  const d = driver();
  d.crew.fire = false;
  until(d, () => { if (d.boiler.fire.fuel < 0.5) d.act("coal"); return d.wrecked === "plug"; }, 2400);
  assert.equal(d.act("take"), "wrecked");
  d.mend();
  assert(!d.wrecked && d.hung && d.boiler.water > 0.3);
});
await check("the engine lifts a ton at about a yard a second, and races with nothing on the drum", () => {
  const e = new HoistingEngine();
  for (let t = 0; t < 8; t += 0.02) e.tick(0.02, 80 * psi, 0.85, hammer.mass * 9.81);
  assert(e.turns * 0.4 > 0.6 && e.turns * 0.4 < 1.4, `${e.turns * 0.4} m/s`);
  const loaded = e.turns;
  for (let t = 0; t < 8; t += 0.02) e.tick(0.02, 80 * psi, 0.85, 0);
  assert(e.turns > 1.4 * loaded);
});
await check("the pinion runs in the teeth of the big wheel, and winds the line in as fast as the works say", async () => {
  near(Math.hypot(DR.s - CR.s, DR.z - CR.z), GEAR.small + GEAR.big, 1e-9, "how far the shafts lie apart");
  near((2 * Math.PI * DR.r) / GEAR.times, DRUM, 0.01, "line for a turn of the engine");
  const { driverModel } = await import("../src/piledriver/driverModel.js"), model = driverModel(new T.Scene());
  while (model.grow());
  const works = new Driver(), { crank, shaft } = model.parts, k = GEAR.small / (GEAR.small + GEAR.big);
  const meets = [CR.s + k * (DR.s - CR.s), CR.z + k * (DR.z - CR.z)], long = Math.hypot(DR.s - CR.s, DR.z - CR.z), along = [(CR.z - DR.z) / long, (DR.s - CR.s) / long];
  // Where the tips of the teeth are, up or down from the place where the two wheels meet.
  const tips = (node, { s, z }, r) => {
    const { array } = node.children[0].geometry.attributes.position, out = [], a = node.rotation.z;
    for (let i = 0; i < array.length; i += 3) {
      if (array[i + 2] > -0.2 || array[i + 2] < -0.31) continue;
      const x = array[i] * Math.cos(a) - array[i + 1] * Math.sin(a), y = array[i] * Math.sin(a) + array[i + 1] * Math.cos(a);
      if (Math.hypot(x, y) > r && Math.hypot(x + s - meets[0], y + z - meets[1]) < 0.06) out.push((x + s - meets[0]) * along[0] + (y + z - meets[1]) * along[1]);
    }
    return out;
  };
  for (let i = 0; i < 40; i++) {
    works.engine.theta = 0.4 + i * 0.37;
    model.show(works, 0);
    const small = tips(crank, CR, 1.05 * GEAR.small), big = tips(shaft, DR, 1.01 * GEAR.big);
    assert(small.length && big.length, "both have teeth there");
    assert(Math.min(...small.flatMap((a) => big.map((b) => Math.abs(a - b)))) > 0.006, "a tooth stands in a gap");
  }
});
await check("whoever holds the friction too long loses the line", () => {
  const d = driver();
  Object.assign(d.crew, { engine: false });
  d.ctl.throttle = 0.8;
  d.ctl.friction = 1;
  until(d, () => d.wrecked === "line", 30);
});

await check("a cold boiler takes about two hours to come up, and does not without wood, a match, coal and a draught", () => {
  const b = new UprightBoiler().cool(), ctl = { damper: 0, door: 0, feed: 0, wheel: 1 }, run = (t) => { for (; t > 0; t -= 0.05) b.tick(0.05, ctl, 0, 0); };
  assert(b.pressure === 0 && b.water < 0.15 && b.raising);
  assert.equal(b.light(), "noWood");
  assert.equal(b.stoke(), "noWood");
  run(9.5);
  ctl.wheel = 0;
  assert(b.water > 0.45 && b.water < 0.7, `${b.water}`);
  assert.equal(b.lay(), null);
  assert.equal(b.lay(), "laid");
  assert.equal(b.stoke(), "unlit");
  assert.equal(b.light(), null);
  assert.equal(b.light(), "burns");
  ctl.damper = 1;
  for (let i = 0; i < 4; i++) assert.equal(b.stoke(), null);
  let t = 0;
  // Four shovelfuls last for more than half an hour.
  const fed = [];
  while (b.raising && t < 4 * 3600) { run(5); t += 5; if (b.fire.fuel < 0.3) { fed.push(t); for (let i = 0; i < 3; i++) assert.equal(b.stoke(), null); } }
  assert(t > 1.5 * 3600 && t < 2.5 * 3600, `${t / 60} minutes to sixty pounds`);
  assert(fed[0] > 1800 && fed.length < 5, `coal at ${fed}`);
  // From here on it is a boiler as any other.
  const lit = new UprightBoiler().cool();
  lit.lay(); lit.light();
  for (let i = 0; i < 18000; i++) lit.tick(0.1, { damper: 1 }, 0, 0);
  assert(!lit.fire.lit && lit.pressure === 0, "wood alone burns out");
});
await check("one can let the hours go by while steam comes up, and only then", () => {
  const d = driver({ cold: true }), { fire } = d.boiler;
  assert.equal(d.stays, "noFire"); assert.equal(d.pass(3600), 0);
  d.act("wood"); d.act("match");
  assert.equal(d.stays, "lowGlass");
  d.boiler.mass = 520;
  assert.equal(d.stays, "thinFire");
  for (let i = 0; i < 4; i++) d.act("coal");
  assert.equal(d.stays, null);
  const part = d.pass(3600);
  assert(part === 3600 && d.boiler.raising && d.boiler.pressure < 25 * psi && fire.lit, "in an hour there is no steam");
  const t = part + d.pass(1e5);
  assert(t > 1.5 * 3600 && t < 2.5 * 3600 && d.boiler.pressure >= 60 * psi, `${t / 60} minutes`);
  assert(d.stays === "hasSteam" && d.pass(3600) === 0 && fire.fuel > 0.4, "the hands have minded the fire");
  assert.equal(d.take().filter(([what]) => what === "up").length, 1);
  // Not by the pictures that it takes.
  const e = driver({ cold: true }); e.crew.fire = true;
  let s = 0; while (!e.stays) s += e.pass(15);
  assert(abs(s - t) < 900, `${s} and ${t} s`);
});
await check("water in the cylinders takes the head off, unless the cocks let it out", () => {
  const start = (cocks, throttle) => { const e = new HoistingEngine().cool(); e.cups.fill(1); let gone = null; for (let t = 0; t < 40 && !gone; t += 0.02) gone = e.tick(0.02, 60 * psi, throttle, 0, cocks); return [gone, e]; };
  assert.equal(start(0, 0.8)[0], "head");
  const [gone, e] = start(1, 0.25);
  assert(!gone && e.wet === 0 && e.turns > 0.2);
  const d = driver({ cold: true });
  d.boiler.reset();
  Object.assign(d.ctl, { main: 1, throttle: 0.8 });
  until(d, () => d.wrecked === "head", 20);
  d.mend();
  assert(!d.wrecked && d.engine.wet === 0 && d.ctl.throttle === 0);
});
await check("an engine without oil drags, and every cup wants its own", () => {
  const e = new HoistingEngine().cool(), pace = () => { for (let t = 0; t < 10; t += 0.02) e.tick(0.02, 70 * psi, 0.5, 0, 1); return e.turns; };
  const dry = pace();
  e.cups.fill(1);
  assert(pace() > 1.5 * dry);
  const d = driver({ cold: true });
  for (const i of [0, 1, 2]) { assert(d.engine.oil === 0); assert.equal(d.act(`cup${i}`), true); assert.equal(d.act(`cup${i}`), "oiled"); }
  assert.equal(d.engine.oil, 1);
});
await check("a crew that comes aboard a cold scow gets her to work", () => {
  const d = driver({ cold: true });
  assert(d.x === mooring[0] && d.y === mooring[1] && !touches(d, d.stood).length && Object.values(d.crew).every((on) => !on));
  d.step(30);
  assert(d.boiler.pressure === 0 && d.done === 0, "by itself nothing happens");
  for (const id in d.crew) d.crew[id] = true;
  d.pass(1e5);
  const t = until(d, () => d.done === 1, 600);
  assert(t > 150, `${t}`);
  assert(d.news.every(([what]) => what !== "wreck" && what !== "bump"));
});
await check("a page that opens again soon finds the steam and the place as they were", () => {
  const d = driver({ cold: true });
  for (const id in d.crew) d.crew[id] = true;
  d.pass(1e5);
  for (let t = 0; t < 30; t += 0.05) d.step(0.05);
  const kept = JSON.parse(JSON.stringify(d.kept)), e = driver({ cold: true });
  e.recall(kept);
  near(e.boiler.pressure, d.boiler.pressure, 1e-6, "steam");
  assert.deepEqual([e.x, e.y, e.engine.oil, e.crew], [d.x, d.y, d.engine.oil, d.crew]);
  for (const bad of [{}, { ...kept, t: "x" }, { ...kept, x: stakes[0].x, y: -14 }, { ...kept, cups: [1] }]) { const f = driver({ cold: true }); f.recall(bad); assert(f.boiler.pressure === 0 && f.x === mooring[0]); }
});

// --- The lines. ---
const alone = (d) => { for (const id in d.crew) d.crew[id] = false; return d; };
// What two men do with the four lines, port quarter, port bow, starboard bow and starboard quarter: 1 to haul, 0 to hold and -1 to let run.
const levers = (d, ...set) => LINES.forEach((id, i) => { d.gang[id] = set[i]; d.ctl[id] = +(set[i] >= 0); });
await check("the scow goes where her lines draw her, and one of them alone turns her", () => {
  const go = (...set) => {
    const d = driver({ cold: true }); // there is no steam, and none is wanted
    d.lie(-440, -20);
    assert.equal(d.act("fast"), true);
    levers(d, ...set);
    for (let t = 0; t < 45; t += 0.05) d.step(0.05);
    return [d.x + 440, d.y + 20, d.a];
  };
  let [e, n, a] = go(-1, 1, 1, -1); assert(e > 3 && abs(n) < 2 && abs(a) < 0.15, `ahead: ${[e, n, a]}`);
  [e, n, a] = go(1, -1, -1, 1); assert(e < -4 && abs(n) < 2 && abs(a) < 0.15, `astern: ${[e, n, a]}`);
  [e, n, a] = go(1, 1, -1, -1); assert(n > 4 && abs(a) < 0.3, `to port: ${[e, n, a]}`);
  [e, n, a] = go(-1, -1, 1, 1); assert(n < -4 && abs(a) < 0.3, `to starboard: ${[e, n, a]}`);
  [e, n, a] = go(-1, 1, -1, -1); assert(a > 0.15, `the bow goes to port: ${[e, n, a]}`);
  [e, n, a] = go(-1, -1, -1, 1); assert(a > 0.05, `the stern goes to starboard: ${[e, n, a]}`);
  [e, n, a] = go(0, 1, 0, 0); assert(hypot(e, n) < 3.5, `the other three hold her: ${[e, n, a]}`);
  [e, n, a] = go(-1, -1, -1, -1); assert(hypot(e, n) < 1.5, `the tide alone does little: ${[e, n, a]}`);
});
await check("a line never pushes, gives a little, and goes round the hull and not through it", () => {
  const m = new Mooring(0, { x: -440, y: -20 });
  for (const id of LINES) near(m.lines[id].pull, TIGHT, 400, id);
  m.step(0, () => 0);
  for (const id of LINES) near(m.lines[id].pull, TIGHT, 400, `${id} while time stands still`);
  for (let t = 0; t < 20; t += 0.02) m.step(0.02, (id, q, dt) => dt * 0.1); // everybody pays out
  for (const id of LINES) assert(m.lines[id].pull === 0 && m.lines[id].out > m.lines[id].long, id);
  assert(m.pace < 0.02 && hypot(m.x + 440, m.y + 20) < 1);
  // Straight off its own side, and round two corners to the other.
  const at = { x: 0, y: 0 };
  near(leading("pb", at, [lines.pb.at[0], 30]).long, 30 - lines.pb.at[1], 1e-6, "off the side");
  const { path, long } = leading("pb", at, [30, -30]);
  assert(path.length > 2 && long > hypot(30 - lines.pb.at[0], 30 + lines.pb.at[1]), "round the bow");
  for (const id of LINES) for (let w = 0; w < 6.28; w += 0.1) {
    const { path } = leading(id, { x: 3, y: 4, a: 0.7 }, [3 + 40 * Math.cos(w), 4 + 40 * Math.sin(w)]);
    for (let i = 1; i < path.length; i++) for (const k of [0.1, 0.5, 0.9]) { const [s, l] = path[i].map((v, j) => path[i - 1][j] + k * (v - path[i - 1][j])); assert(!(abs(s) < A - 0.01 && abs(l) < B - 0.01), `${id} at ${w} goes through her`); }
  }
  // From the town into her frame and back.
  const pose = { x: 5, y: -7, a: 1.1 }, back = abroad(pose, local(pose, [12, 3]));
  near(back[0], 12, 1e-9, "east"); near(back[1], 3, 1e-9, "north");
  // Hands win nothing against more than they can pull, and lose nothing either, for a turn round the post
  // keeps it. Two win more than one. What is slacked off runs only as far as it is pulled, and turns slip at last.
  assert(wins(1, { pull: 0, slack: 1 }) > 0.5 && wins(1, { pull: 0 }) > 0.5 && wins(1, { pull: STRONG }) === 0 && wins(0, { pull: 0 }) === 0);
  assert(wins(2, { pull: 400 }) > wins(1, { pull: 400 }) && wins(1, { pull: 400 }) > 0);
  assert(working(1, { pull: 9000 }, 1, 1) === 0 && working(1, { pull: 100 }, 1, 1) < 0 && working(1, { pull: 100 }, 0, 1) === 0);
  assert(working(-1, { pull: 0 }, 0, 1) === 0 && working(-1, { pull: 1000 }, 0, 1) > 0.5);
  assert(working(0, { pull: SLIPS - 1 }, 0, 1) === 0 && working(0, { pull: SLIPS + 9000 }, 0, 1) > 0);
});
await check("the scow stays where it is made fast, and stops at what stands in its way", () => {
  const d = alone(driver({ done: 9 })), at = [d.x, d.y], deep = () => max(0, ...touches(d, d.stood).map((q) => q.deep));
  for (let t = 0; t < 60; t += 0.05) d.step(0.05);
  assert(hypot(d.x - at[0], d.y - at[1]) < 0.12, "at her stake");
  assert.equal(d.bars(tug("pb")), "madeFast");
  // Toward the town and what is driven already, and to starboard into the boom.
  for (const [name, from, ...set] of [["ahead", [-425, -20], -1, 1, 1, -1], ["to starboard", [-431, -30], -1, -1, 1, 1], ["to port", [-416.5, -34], 1, 1, -1, -1]]) {
    d.lie(...from);
    d.take();
    assert.equal(d.act("fast"), true);
    levers(d, ...set);
    let most = 0;
    for (let t = 0; t < 120; t += 0.05) { d.step(0.05); most = max(most, deep()); }
    assert(most > 0 && most < 0.25, `${name}, ${most} m deep`);
  }
  // Hands bring her on so slowly that she mostly comes up gently. With more way on her it is a knock.
  const fast = alone(driver({ done: 9 }));
  fast.lie(-431, -34);
  assert.equal(fast.act("fast"), true); levers(fast, -1, -1, -1, -1);
  fast.vy = -0.5;
  for (let t = 0; t < 10; t += 0.05) fast.step(0.05);
  assert(fast.take().some(([what, v]) => what === "bump" && v > 0.2));
});
await check("nothing lets the scow through the pile between its leads, and astern she comes clear", () => {
  for (const set of [[-1, 1, 1, -1], [1, 1, -1, -1], [-1, -1, 1, 1]]) {
    const d = alone(driver({ done: 1 })), [x, y] = d.stood[0];
    d.lie(x - scow.leads, y);
    d.act("fast");
    levers(d, ...set);
    // It stays between the cheeks of the leads for as long as they reach beyond it.
    for (let t = 0; t < 40; t += 0.05) { d.step(0.05); const [s, l] = local(d, [x, y]); assert(s > scow.leads - 0.45 && (abs(l) < 0.35 || s > scow.leads + 0.1), `${set} at ${t}: ${[s, l]}`); }
    levers(d, 1, -1, -1, 1);
    until(d, () => d.leads[0] < x - 1 && !touches(d, d.stood).length, 60);
  }
});
await check("the hands take the way off her, and leave her where she stops", () => {
  const d = alone(driver());
  d.lie(-440, -25);
  d.act("fast");
  Object.assign(d, { vx: 0.35, vy: 0.3 });
  d.act("fast");
  const at = [d.x, d.y], t = until(d, () => d.rests, 40);
  assert(t < 25 && hypot(d.x - at[0], d.y - at[1]) < 3, `${t} s, ${hypot(d.x - at[0], d.y - at[1])} m`);
  const now = [d.x, d.y];
  for (let i = 0; i < 1200; i++) d.step(0.05);
  assert(hypot(d.x - now[0], d.y - now[1]) < 0.3);
});
await check("a rope comes as the hand is drawn back, stroke by stroke, or hand over hand", () => {
  const d = alone(driver()), dt = 0.02;
  d.lie(-440, -20);
  d.act("pq"); d.act("sq");
  const line = d.moor.lines.pb, from = line.out, haul = new Hauling("pb", line.ran), id = tug("pb"), go = (seconds, each) => { for (let t = 0; t < seconds; t += dt) { each?.(); d.ctl[id] = haul.step(dt, line.ran); d.step(dt); } };
  // Drawn back by a stroke, it comes in by what the arm is long and no more, and the scow follows.
  haul.draw(ARM);
  go(0.3); assert(haul.arm > 0 && haul.arm < ARM && d.ctl[id] > 1, `${haul.arm}`);
  haul.draw(-ARM);
  const won = from - line.out;
  go(0.35); assert(haul.arm < 0.05 && !d.ctl[id] && abs(from - line.out - won) < 0.03, "while the hand goes forward the turns hold it");
  // Whoever goes on like that wins something, and so does who only holds on.
  const over = (each) => { const was = line.out; go(12, each); return was - line.out; };
  let n = 0;
  const steady = over(), strokes = over(() => haul.draw(n++ % 40 < 28 ? 0.05 : -0.14));
  assert(steady > 1 && strokes > 1, `${steady} m by itself and ${strokes} m by strokes`);
  // Let go, and it holds. With the turns off it runs out again.
  d.ctl[id] = 0;
  const held = line.out; for (let t = 0; t < 3; t += dt) d.step(dt);
  near(line.out, held, 0.02, "it holds");
  d.lie(-440, -20);
  assert(d.act("pb") === true && d.act("sb") === true);
  const before = line.out;
  for (let t = 0; t < 5; t += dt) { d.vx = -0.4; d.step(dt); }
  assert(line.out > before + 1, `and runs: ${line.out - before}`);
});
await check("a pile on the hook stays at the boom when the scow leaves it", () => {
  const d = driver();
  for (const id in d.crew) d.crew[id] = false;
  d.lie(...boom.berth);
  d.load = 5;
  d.ctl.fast = 0;
  d.y += 2.5;
  d.step(0.05);
  assert(d.load === 0 && d.slung === 0 && d.news.some(([what]) => what === "slipped"));
});
await check("a pile comes up from alongside, round the bow, and hangs upright", () => {
  const water = -scow.high;
  let last = null;
  for (let up = 0; up <= 1.0001; up += 0.01) {
    const { head: [s, l, z], along: a } = bending(min(1, up), water);
    near(hypot(...a), 1, 1e-3, "a direction");
    near(z + a[2] * pile.long, water, 0.25, "the foot stays in the water");
    if (last) assert(hypot(s - last[0], l - last[1], z - last[2]) < 0.8, "without a jump");
    last = [s, l, z];
  }
  near(last[0], scow.leads, 1e-6, "in the leads");
  near(last[1], 0, 1e-6, "in the middle");
});
await check("what cannot be done has its reason", () => {
  const d = driver();
  for (const [id, code] of [["take", "noBoom"], ["ring", "noPile"], ["dogs", "nothingUnder"]]) assert.equal(d.act(id), code);
  assert.equal(d.barred, "noneSlung");
  d.slung = 1;
  assert.equal(d.barred, null);
  d.x += 1;
  assert.equal(d.barred, "offStake");
  for (const c of things) assert(c.does.endsWith(".") && c.name, c.id);
});

// --- The crew. ---
await check("the crew drives all forty-eight by itself, each on its stake", () => {
  const d = driver();
  let last = 0, splits = 0;
  const t = until(d, () => {
    for (const [what, q] of d.take()) {
      if (what === "split" || what === "wreck") splits++;
      if (what === "passed") { assert(hypot(q.x - q.aim[0], q.y - q.aim[1]) < 0.35, `pile ${q.i} is off by ${hypot(q.x - q.aim[0], q.y - q.aim[1])}`); assert(q.d > 3 && q.d < 6); last = d.done; }
    }
    return d.over;
  }, 48 * 330);
  assert.equal(splits, 0);
  assert.equal(last, stakes.length);
  // As many on a day as the calendar of the job says, or a few more.
  const day = (stakes.length * HOURS * 3600) / (t * PACE);
  assert(day > DAILY && day < 2 * DAILY, `${day} a day`);
  // And they burn about half a ton of coal on it.
  near((d.thrown * SHOVEL * SHARE * day) / stakes.length / TON, 0.5, 0.08, "tons a day");
});
await check("the crew goes on from whatever a visitor leaves behind", () => {
  for (const at of [40, 95, 150, 170, 200, 240, 300]) {
    const d = driver();
    for (let t = 0; t < at; t += 0.05) d.step(0.05);
    for (const id in d.crew) d.crew[id] = false;
    Object.assign(d.ctl, { friction: 1, dogs: 0, damper: 0, throttle: 1, pq: 0, sq: 0 });
    for (let t = 0; t < 3; t += 0.05) d.step(0.05);
    for (const id in d.crew) d.crew[id] = true;
    d.ctl.damper = 1;
    d.stow();
    const { done } = d;
    until(d, () => d.done >= done + 2, 900);
  }
});

// --- Money. ---
await check("a pile pays for itself, its driving and a little more", () => {
  const a = new Account(), all = { fire: true, engine: true, lines: true };
  a.pass(210, all);
  a.coal(2.5 * SHOVEL);
  const { price, costs, left, pay } = a.accept();
  assert.equal(price, rates.price);
  assert.equal(left, price - Object.values(costs).reduce((x, y) => x + y));
  assert.equal(pay, left);
  assert(pay > 0.1 * price && pay < 0.6 * price, `${pay} of ${price}`);
  near(costs.wages, (wage(all) * 210 * PACE) / (HOURS * 3600), 1, "wages");
  near(costs.wear, (wearing * 210 * PACE) / (HOURS * 3600), 1, "wear");
  near(costs.coal, (rates.coal * 2.5 * SHOVEL * SHARE) / TON, 1, "coal");
  assert(wage({}) === rates.day.hands && wage(all) > wage({ fire: true }));
});
await check("what one owes comes off the next piles, and is kept", () => {
  const a = new Account();
  a.repair("plug");
  const first = a.accept();
  assert(first.left < 0 && first.pay === 0 && a.owed === -first.left);
  const b = new Account(JSON.parse(JSON.stringify(a.kept)));
  assert.deepEqual(b.kept, a.kept);
  const before = b.owed, { pay, left } = b.accept();
  assert.equal(pay, max(0, left - before));
  assert.equal(b.owed, max(0, before - left));
  assert.deepEqual(new Account({ owed: "x", open: null, earned: -4 }).kept, new Account().kept);
});

await check("a purse is counted out in the large coins first", () => {
  assert.deepEqual(coins(0), []);
  assert.deepEqual(coins(1261).map(({ kind, count }) => `${count} ${kind}`), ["2 gold", "2 silver", "6 dime", "1 cent"]);
  for (let sum = 0; sum < 2000; sum += 37) assert.equal(coins(sum).reduce((t, { kind, count }) => t + count * { gold: 500, silver: 100, dime: 10, cent: 1 }[kind], 0), sum);
});

// --- Sound. ---
await check("the voice is loud when it strikes, still when nothing moves, and never breaks", () => {
  const v = new DriverVoice(48000), n = 128, run = (seconds) => { const top = outputs.map(() => 0); for (let t = 0; t < seconds * 48000; t += n) { const out = outputs.map(() => new Float32Array(n)); v.render(...out); out.forEach((o, i) => { for (const x of o) { assert(Number.isFinite(x) && abs(x) <= 1); top[i] = max(top[i], abs(x)); } }); } return top; };
  v.set(quiet());
  assert(run(0.5).every((x) => x < 0.01));
  for (const name of blows) v.strike(name, 1);
  assert(run(0.4).every((x) => x > 0.05), "every output has something to say");
  v.set({ ...quiet(), turns: 2.4, beat: 0.8, steam: 1, whistle: 1, pop: 1, pump: 1, haul: 1, run: -6 });
  assert(run(1).every((x) => x > 0.02));
  for (const what in heard) for (const [name] of heard[what]({ v: 8, ring: true, soft: 0.2 })) assert(blows.includes(name), name);
});

// --- A visitor. ---
const { pileDriving } = await import("../src/piledriver/driving.js");
const { guideEdge, guideOutline } = await import("../src/machinery/guide.js");
function visitor() {
  const pose = { x: deck.edge[0], y: deck.edge[1], z: deck.z, yaw: 0, pitch: 0, zoom: 1 }, stood = [];
  const api = { invalidate() {}, rotate(yaw, pitch) { Object.assign(pose, { yaw, pitch }); }, still() {}, forget() {}, changed() {}, spot() {}, fly() {}, zoom() {}, stand(at, yaw) { stood.push(at); Object.assign(pose, { x: at[0], y: at[1], z: deck.z, yaw }); } };
  const place = pileDriving({ viewer: { scene: new T.Scene(), camera: new T.PerspectiveCamera(), terrain: {} }, terrain: () => town, pose, canvas, reducedMotion: { matches: false }, sound: () => null, api });
  let now = 0;
  const go = (seconds, so) => { for (let t = 0; t < seconds; t += 0.05) { now += 50; place.step(0.05, now); if (so?.()) return true; } return !so; };
  const key = (k, down = true) => place.key({ key: k, target: {}, preventDefault() {} }, down), tap = (k) => { key(k); key(k, false); };
  return { place, pose, stood, go, key, tap };
}
// Somebody who does what the guide says and nothing else, and takes a moment for each thing.
function follow(v, so, { lag = 0.4, most = 1500 } = {}) {
  const { place, go } = v, { guide } = place, seen = [];
  let holds = null, last = "", t = 0;
  const wait = (seconds) => { go(seconds); t += seconds; };
  while (!so() && t < most) {
    const { step } = guide, name = step && `${step.part} ${step.title}`;
    if (step && name !== last) { seen.push(step); last = name; }
    const want = step?.act === "hold" ? thing(step.thing) : null;
    if (want !== holds) {
      wait(lag);
      if (holds) guide.use(holds, false);
      holds = null;
      if (want && guide.step?.thing === want.id && guide.step.act === "hold") {
        if (!guide.close(want)) { guide.lead(want); go(12, () => guide.there); }
        assert(guide.close(want), `${want.id} is out of reach from ${want.at}`);
        guide.use(want, true);
        holds = want;
      }
    } else if (step && ["press", "slide"].includes(step.act)) {
      const q = thing(step.thing);
      guide.lead(q);
      assert(go(15, () => guide.there), `no way to ${q.id}`);
      assert(guide.close(q), `${q.id} is out of reach from ${q.at}`);
      wait(lag);
      if (guide.step?.thing !== q.id || guide.step.act === "wait") continue;
      if (q.kind === "slide") { guide.use(q, true); place.works.ctl[q.id] = step.to; guide.use(q, false); } else assert(guide.use(q, true), `${q.id}: ${nodes.cabWord.textContent}`);
      wait(0.2);
    } else { if (step?.glass) when.pass(300); wait(0.1); } // a hand on the glass with the hours
  }
  if (holds) guide.use(holds, false);
  assert(so(), `after ${t} s: ${last}, ${nodes.cabWord.textContent}`);
  return { seen, t };
}
const clean = () => { for (const k in store) delete store[k]; };
await check("somebody at the edge of the deck is rowed out, on the morning on which the work begins", () => {
  when.set(1878.33);
  const { place, pose, go, stood } = visitor();
  go(0.5);
  assert.equal(nodes.aboard.firstChild.textContent, "Row out to the pile driver");
  nodes.aboard.onclick();
  assert(place.aboard && dayOf(when.now) === dayOf(START) && when.hour >= 6 && when.hour <= 18, `${when.hour} o’clock`);
  go(1);
  assert(hypot(pose.x - place.works.x, pose.y - place.works.y) < 9);
  assert(!nodes.guide.hidden && nodes.cab?.hidden !== false, "a guide, and no panel");
  assert(place.works.boiler.pressure === 0 && !place.works.boiler.fire.lit, "and a cold boiler");
  // By the skiff one goes ashore, as by the button.
  assert(place.guide.close(thing("skiff")));
  place.guide.use(thing("skiff"));
  assert(!place.aboard && stood.length === 1 && nodes.guide.hidden);
  place.show("piledriver");
  go(0.3);
  nodes.aboard.onclick();
  assert(!place.aboard && stood.length === 2);
});
await check("the guide leads from a cold scow to a pile, and on to the next one", () => {
  clean();
  const v = visitor(), { place, go } = v, d = place.works, purse = inventory.cents;
  place.show("piledriver");
  go(0.2);
  const morning = when.at, { seen, t } = follow(v, () => d.done === 1);
  assert(d.boiler.pressure > 25 * psi);
  const hours = (when.at - morning) * 24;
  assert(hours > 1.5 && hours < 2.6, `the clock of the town went on by ${hours} hours`);
  // Everything that belongs to it, in its order, and by one's own hand.
  const order = seen.map((s) => s.thing).filter((id, i, all) => id && all.indexOf(id) === i);
  const first = (id) => { assert(order.includes(id), `${id} is missing in ${order}`); return order.indexOf(id); };
  const line = ["wheel", "damper", "wood", "match", "coal", "oil", "cup0", "cocks", "gauge", "main", "throttle", "take", "ring", "butt", "pitch", "dogs", "friction"].map(first);
  assert.deepEqual(line, [...line].sort((a, b) => a - b), order.join());
  assert.deepEqual([...new Set(seen.map((s) => s.part))].sort(), [0, 1, 2, 3, 4, 5], "all the parts up to the last");
  assert(Object.values(d.crew).every((on) => !on) && t < 900, `${t} s`);
  assert(d.pile.ring && hypot(d.pile.x - d.pile.aim[0], d.pile.y - d.pile.aim[1]) < 0.4);
  const got = inventory.cents - purse;
  assert(got > 0 && got === place.account.earned && nodes.cabWord.textContent.includes("purse"), nodes.cabWord.textContent);
  assert.equal(inventory.count("piles"), 1);
  // One sees it once: in the leads, and on its stake when the scow has cast off.
  const { standing } = place.model.parts;
  assert.equal(standing.count, 0);
  follow(v, () => !d.pile);
  go(0.2);
  assert.equal(standing.count, 1);
  assert(d.hung && d.slung === 1, "the second pile hangs alongside already");
  follow(v, () => d.done === 2);
  // It is still there on the next visit, and so is the steam.
  place.leave(true);
  const again = visitor().place.works;
  assert(again.done === 2 && again.boiler.pressure > 25 * psi);
  store["sea1878.piles.v1"] = JSON.stringify({ ...JSON.parse(store["sea1878.piles.v1"]), works: { ...JSON.parse(store["sea1878.piles.v1"]).works, at: Date.now() - 36e5 } });
  assert(visitor().place.works.boiler.pressure === 0, "but not an hour later");
});
await check("the guide also serves whoever is slow, or has some of the crew", () => {
  // Straight on the works, without a deck to walk on.
  for (const [lag, crewed] of [[0, []], [1, []], [2, []], [0.3, ["fire"]], [0.3, ["engine"]], [0.3, ["lines"]], [0.3, ["fire", "lines"]], [0.3, ["engine", "lines"]]]) {
    const d = driver({ cold: true }), guide = new Guide(), done = 2;
    for (const id of crewed) d.crew[id] = true;
    let hand = null, holds = null, since = 0, rest = 0, last = "", t = 0;
    for (; d.done < done && t < 1300; t += 0.05) {
      d.step(0.05);
      for (const [what, hard] of d.take()) assert(!(what === "bump" && hard > 0.7) && !["wreck", "split", "slips", "sill"].includes(what), `${what} at ${t} s, ${lag} s, ${crewed}`);
      const step = guide.next(d, hand), name = step.part + step.title, want = step.act === "hold" ? step.thing : null;
      assert(parts[step.part] && step.title && !/undefined|NaN/.test([step.title, step.text, step.why, step.live].join()), name);
      assert(!step.thing || thing(step.thing) && (thing(step.thing).kind === "read" || !crewed.includes(thing(step.thing).trade)), `${step.thing} belongs to the crew`);
      if (name !== last) { last = name; since = t; }
      if (step.glass) assert(d.pass(1e5) > 3600);
      if (want === holds) rest = t;
      else if (t - rest >= lag) { if (holds) d.ctl[holds] = 0; if ((holds = want)) d.ctl[want] = 1; rest = t; }
      if (holds || !["press", "slide"].includes(step.act) || t - since < 2.5) continue;
      since = t;
      const id = step.thing, q = thing(id), act = (x) => assert.equal(d.act(x), true, `${x} at ${id}`);
      if (q.kind === "carry") hand = id;
      else if (q.kind === "slide") d.ctl[id] = step.to;
      else if (id === "door") { if (hand) { act(hand); hand = null; d.ctl.door = 1; } else d.ctl.door ^= 1; }
      else if (id === "butt" || id === "ladder") { act(id === "butt" ? "band" : "ring"); hand = null; }
      else if (id.startsWith("cup")) { act(id); if (d.engine.oil > 0.9) hand = null; }
      else if (["dogs", "take"].includes(id) || LINES.includes(id)) act(id);
      else d.ctl[id] ^= 1;
    }
    assert.equal(d.done, done, `${lag} s, ${crewed}: ${last}`);
  }
});
await check("what one has driven stands aboard whatever the day, and no lever stays lit", () => {
  clean();
  store["sea1878.piles.v1"] = JSON.stringify({ heads: [-3, -3, -3], slung: 0 });
  const { place, go } = visitor(), d = place.works, drawn = () => place.model.parts.standing.count;
  place.show("piledriver");
  go(0.3);
  assert.equal(drawn(), 3);
  when.to(when.at - 2); go(0.3);
  assert.equal(drawn(), 3, "two days earlier");
  // What lights up under the hand is as it was afterwards, also while nobody can work there.
  for (const { name, userData: { shape, light } } of place.model.grabs) {
    if (!light) continue;
    const was = shape.material, lift = was.uniforms.lift?.value;
    light(true); d.wrecked = "line"; light(false); d.wrecked = null;
    assert(shape.material === was && was.uniforms.lift?.value === lift, name);
  }
  place.leave(true);
  clean();
});
await check("a visitor who turns the guide off has everything in their own hands", () => {
  clean();
  const { place, go, tap, key } = visitor(), d = place.works, { guide } = place, hand = (id) => guide.use(thing(id));
  place.show("piledriver");
  go(0.3);
  assert(guide.step && guide.goal());
  tap("g");
  go(0.3);
  assert(!guide.step && !guide.goal() && store["sea1878.guide.v1"] === "off");
  // Things that are not where they belong do nothing, and say why.
  assert(!hand("cup0") && nodes.cabWord.textContent.includes("in the house"));
  assert(!hand("ladder") && !hand("butt"));
  hand("coal"); assert.equal(guide.hand, "coal");
  assert(!hand("door") && nodes.cabWord.textContent.includes("wood") && guide.hand === "coal" && d.ctl.door);
  hand("coal"); assert.equal(guide.hand, null, "back into the bin");
  hand("wood"); assert(hand("door") && d.boiler.fire.wood === 1 && !guide.hand);
  hand("match"); assert(hand("door") && d.boiler.fire.lit);
  hand("match"); hand("damper"); assert(!guide.hand && d.ctl.damper === 1, "a lever wants a free hand");
  // The throttle goes by notches, and from the last one it is shut.
  const seen = [0, 0, 0, 0, 0].map(() => (guide.pull(thing("throttle"), null), d.ctl.throttle));
  assert.deepEqual(seen, [0.25, 0.5, 0.75, 1, 0]);
  guide.pull(thing("throttle"), 0.4);
  near(d.ctl.throttle, 0.4, 1e-9, "or by as much as one pulls");
  // One click throws the turns off the bitts, and the next one puts them on again, from any corner of the deck.
  // While all four are fast nobody hauls.
  const line = thing("pb"), rope = thing(tug("pb"));
  assert(!guide.use(rope) && nodes.cabWord.textContent.includes("turns") && !d.ctl[tug("pb")]);
  assert(guide.close(line) && guide.close(thing("sq")) && !guide.close(rope));
  assert(hand("pb") && !d.ctl.pb && !d.ctl.fast && d.goes("pb") === -1 && d.goes("sb") === 0);
  assert(hand("sq") && hand("pb") && d.ctl.pb && !d.ctl.fast, "one is loose still");
  // Whoever takes hold of a rope hauls until they let go.
  guide.lead(rope); go(10);
  assert(hand(tug("pb")));
  go(0.5); assert(d.men("pb") > 0 && d.goes("pb") === 1);
  guide.use(rope, false);
  assert(!d.men("pb") && d.goes("pb") === 0);
  hand("sq"); assert(d.ctl.fast && LINES.every((id) => d.ctl[id]), "with the last one she is fast");
  go(0.1); assert(nodes.cabWord.textContent.includes("fast"));
  // A man is called by his tag, and goes when one touches what he works.
  hand("tag-fire"); assert(d.crew.fire);
  hand("damper"); assert(!d.crew.fire && nodes.cabWord.textContent.includes("boiler"));
  hand("tag-engine"); hand("gauge"); assert(d.crew.engine, "looking at something takes nothing from anybody");
  hand("tag-engine"); assert(!d.crew.engine);
  // Hours that somebody sends by are of no use without a fire that lasts. With one the boiler has them.
  when.pass(1200); go(0.1);
  assert(d.boiler.t < 15 && nodes.cabWord.textContent.includes("boiler"), nodes.cabWord.textContent);
  d.boiler.mass = 520;
  for (let i = 0; i < 4; i++) { hand("coal"); assert(hand("door")); }
  const { t: cold } = d.boiler;
  assert(main.classList.contains("timed") && main.classList.contains("hastening"));
  when.pass(1800); go(0.1);
  assert(d.boiler.t > cold + 15 && d.boiler.pressure === 0, `${d.boiler.t}`);
  const { t: warm } = d.boiler, at = when.at;
  when.to(at - 1 / 24); go(0.1);
  near(d.boiler.t, warm, 0.5, "backward it stays warm");
  when.to(at + 3 / 24); go(0.3);
  assert(d.boiler.pressure >= 60 * psi && nodes.cabWord.textContent.includes("Sixty"), nodes.cabWord.textContent);
  assert(main.classList.contains("hastening"), "the glass does not go from under a finger");
  go(3); assert(!main.classList.contains("hastening") && main.classList.contains("timed"));
  assert(d.boiler.pressure < 63 * psi, "and the hands keep it at that");
  hand("clock"); assert(nodes.cabWord.textContent.startsWith("Clock: "));
  place.works.boiler.cool();
  // Space is a hand as well. Here nobody points at anything, and without the guide it does nothing.
  key(" "); go(0.1); key(" ", false);
  tap("g"); go(0.3);
  assert.equal(guide.step.thing, "wheel");
  tap("t"); assert(go(12, () => guide.there));
  key(" "); go(1); assert(d.ctl.wheel === 1); key(" ", false); assert(d.ctl.wheel === 0);
  // Whoever walks off lets go.
  key(" "); go(0.2); assert(d.ctl.wheel === 1);
  guide.lead(thing("ring")); go(10); assert(d.ctl.wheel === 0);
  key(" ", false);
});
await check("the arrow at the edge points to what one does not see", () => {
  const camera = new T.PerspectiveCamera(60, 1.6, 0.1, 100), edge = guideEdge(), at = (x, y, z) => edge.way(new T.Vector3(x, y, z), camera);
  camera.updateMatrixWorld();
  assert.equal(at(0, 0, -5), null);
  assert.equal(at(1, 1, -5), null);
  near(at(9, 0, -5).u, 1, 1e-9, "right"); near(at(-9, 0, -5).u, -1, 1e-9, "left"); near(at(0, 9, -5).v, 1, 1e-9, "up"); near(at(0, -9, -5).v, -1, 1e-9, "down");
  assert(at(2, 0, 5).u > 0.99 && at(-2, 0.5, 5).u < -0.99, "behind one it is to the side to which one turns");
  assert(abs(at(0, 0, 5).u) > 0.99 && abs(at(0.1, 3, 5).u) > 0.99);
  edge.show(new T.Vector3(9, 0, -5), camera, "Damper");
  assert(!nodes.guideEdge.hidden && nodes.guideEdge.className === "right");
  edge.show(null);
  assert(nodes.guideEdge.hidden);
});
await check("a line goes round every thing that the guide can name", () => {
  const { place, go } = visitor(), scene = [];
  place.show("piledriver");
  go(0.2);
  for (const { id, at } of things) {
    const shape = place.model.shape(id, at);
    assert(shape?.geometry?.attributes.position.count > 3, id);
    scene.push(shape);
  }
  const world = new T.Scene(), outline = guideOutline(world), group = world.children[0];
  outline.show([scene[0]]);
  assert(group.visible && group.children.length === 4 && group.children.every((mesh) => mesh.matrixWorld.equals(scene[0].matrixWorld) && mesh.layers.mask === 2));
  assert.equal(group.children[1].geometry.instanceCount, 12);
  outline.show([]);
  assert(!group.visible && !group.children.length);
});
await check("on the deck everything stands clear of the places, and one gets to all of it", () => {
  // From the skiff, step by step in a grid, as far as one gets.
  const cell = 0.15, key = ([s, l]) => `${round(s / cell)},${round(l / cell)}`, seen = new Map(), start = [-6.35, -0.55], todo = [start];
  while (todo.length) {
    const at = todo.pop();
    if (seen.has(key(at))) continue;
    seen.set(key(at), at);
    assert(within(...at) < 0.005 && abs(at[0]) < A && abs(at[1]) < B, `one stands in something at ${at}`);
    for (const [f, r] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) todo.push(stroll(at, [f, r], 0, cell / 2));
  }
  const near = ([s, l], far) => [...seen.values()].some(([a, b]) => hypot(a - s, b - l) < far);
  for (const { id, at } of things) { assert.equal(within(...at), 0, id); assert(near(at, 0.2), `no way to ${id}`); }
  for (const [what, at, far] of [["the bench in the house", [-3.75, 1.2], 0.2], ["the walk to port", [-1.5, 2.75], 0.3], ["the walk to starboard", [-1.5, -2.75], 0.3], ["the starboard bow", [6, -1.6], 0.3], ["the port bow", [6.3, 1.6], 0.35], ["the stern", [-6.3, -0.5], 0.4], ["the hatch", [4.6, 1.2], 0.2], ["the coal", [-2.4, -1.4], 0.3]]) assert(near(at, far), `no way to ${what}`);
  assert(!near([UP.s, 0], 0.5) && !near([E, 0], 0.6) && !near([S, 0], 0.3), "somebody walks through the boiler, the engine or the leads");
  // And from everywhere to everywhere there is a way that goes through nothing.
  const places = [start, ...things.map((q) => q.at)];
  for (const from of places) for (const to of places) {
    let here = from;
    for (const next of way(from, to)) {
      for (let k = 0; k <= 1; k += 0.05) assert(within(here[0] + k * (next[0] - here[0]), here[1] + k * (next[1] - here[1])) < 0.03, `${from} to ${to}`);
      here = next;
    }
    assert(hypot(here[0] - to[0], here[1] - to[1]) < 0.01);
  }
});
await check("the deck is laid out as the photographs of 1874 and about 1889 have it", () => {
  // The house over boiler and engine takes about half of the scow, and one walks past it on both sides.
  const [aft, fore] = HOUSE.s, part = (fore - aft) / (2 * A);
  assert(part > 0.38 && part < 0.52, `${part}`);
  assert(B - HOUSE.l > 0.6 && roofAt(HOUSE.l) > 2 && roofAt(0) < 2.9);
  // The smoke box and the pipes come up through the gap in the roof, and the stove has a pipe of its own.
  const { s, l } = HOUSE.gap;
  assert(UP.s - UP.r > s[0] && UP.s + UP.r < s[1] && CY.s[0] < s[1] && UP.r < l);
  assert(STOVE[0] > aft && STOVE[0] < s[0]);
  for (const at of BUTTS) assert(at[0] > aft && at[0] < fore && abs(at[1]) < HOUSE.l, "the casks stand in the house");
  // The winch is in the open between the house and the ladder, and its line goes up behind that.
  assert(DR.s - GEAR.big > fore && DR.s + DR.r < LADDER.s);
  for (let z = DR.z; z < LADDER.up[2]; z += 0.25) assert(DR.s + ((BACK[0] - DR.s) * (z - DR.z)) / (BACK[2] - DR.z) + DR.r < ladderAt(z)[0] + 0.1, `the line in the ladder at ${z}`);
  // Its stages are as high as those of 1874, by their share of the leads.
  [0.22, 0.4, 0.55, 0.73, 0.81].forEach((k, i) => near(LADDER.stages[i] / scow.tall, k, 0.02, `stage ${i}`));
});
await check("the walls of the house hide what is behind them, but not the bitts", async () => {
  const { grasp } = await import("../src/machinery/grasp.js"), { driverModel } = await import("../src/piledriver/driverModel.js");
  const model = driverModel(new T.Scene()), camera = new T.PerspectiveCamera(60, 1, 0.1, 400), heard = {};
  while (model.grow());
  model.group.updateMatrixWorld(true);
  const sheet = { style: {}, addEventListener(type, f) { heard[type] = f; }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) };
  const hand = grasp({ viewer: { camera }, canvas: sheet, model: () => model, find: thing, use() {}, pull() {}, look() {}, tell: () => ["", ""], invalidate() {} });
  // What is in the middle of the picture for somebody at a place who looks at a thing.
  const under = (at, id) => {
    camera.position.copy(model.eye(at, EYE));
    camera.lookAt(model.nearest(id, camera.position, 0));
    camera.updateMatrixWorld();
    heard.pointermove({ pointerId: 1, clientX: 50, clientY: 50, buttons: 0, pointerType: "mouse" });
    return hand.at?.id ?? null;
  };
  const fire = thing("door").at;
  assert.equal(under(fire, "door"), "door");
  for (const id of ["sq", "pq"]) assert.equal(under(fire, id), id, `${id} through the wall`);
  assert.equal(under(thing("oil").at, "oil"), "oil");
  assert.equal(under([-0.55, 2.85], "oil"), null, "from the walk outside nobody reaches the shelf");
});
await check("a visitor walks about, and points at where to go", () => {
  const { place, pose, go } = visitor(), d = place.works;
  place.show("piledriver"); go(0.2);
  const at = () => [pose.x - d.x, pose.y - d.y], to = (s, l) => { for (let i = 0; i < 400 && hypot(s - at()[0], l - at()[1]) > 0.1; i++) { pose.yaw = Math.atan2(l - at()[1], s - at()[0]); place.walk(1, 0, 0.02); go(0.05); } return hypot(s - at()[0], l - at()[1]) < 0.15; };
  assert(to(-4.4, -0.3) && to(-2.5, -0.2) && to(-2.4, -1.3), at().join());
  assert(abs(pose.z + 1.67 - d.deck - EYE) < 0.1);
  assert(!place.key({ key: "arrowup", target: {} }, true), "the arrows walk");
  // Somebody points at the deck, and walks there. Overboard is no way.
  const aim = (s, l) => { const from = { x: pose.x, y: pose.z + 1.67, z: -pose.y }, v = new T.Vector3(d.x + s - from.x, d.deck - from.y, -(d.y + l) - from.z).normalize(); return place.spot({ origin: from, direction: v }); };
  assert.equal(aim(0, -5), null);
  const goal = aim(1.6, -1.9);
  assert(goal && hypot(goal[0] - 1.6, goal[1] + 1.9) < 0.1, `${goal}`);
  place.travel(goal); place.step(0.0005, 1e6); go(6); // a very short picture stops nobody
  assert(hypot(at()[0] - 1.6, at()[1] + 1.9) < 0.15, at().join());
  place.travel([E, 0]); go(6); // into the engine, and no farther than it
  assert(within(...at()) < 0.01);
  // A thing out of reach that one points at is a way as well, and one looks at it then.
  place.guide.lead(thing("throttle")); go(12);
  assert(place.guide.close(thing("throttle")));
  const eye = place.model.eye(place.guide.seat, EYE).clone(), lever = place.model.nearest("throttle", eye, 0.6), off = Math.atan2(eye.z - lever.z, lever.x - eye.x) - pose.yaw;
  near(Math.atan2(Math.sin(off), Math.cos(off)), 0, 0.05, "the eyes are on it");
  nodes.aboard.onclick();
  assert(!place.aboard);
});
await check("nobody pays for a rest, nor for raising steam, and the work stands still without a visitor", () => {
  clean();
  const { place, go } = visitor(), d = place.works;
  place.show("piledriver");
  go(60);
  assert.equal(place.account.running, 0);
  d.boiler.reset();
  place.guide.use(thing("gauge"));
  go(200);
  const { running } = place.account;
  assert(running > 0);
  go(60);
  assert.equal(place.account.running, running);
  place.leave(true);
  const at = d.time;
  go(20);
  assert.equal(d.time, at);
});
await check("it goes with its years", () => {
  assert(afloat(1878.33) && afloat(1882.4) && !afloat(1877) && !afloat(END));
  store["sea1878.piles.v1"] = JSON.stringify({ heads: [-53], slung: 0 });
  const { place, go } = visitor();
  when.set(1878.65);
  go(0.3);
  assert(!place.model.group.visible, "it does not show in pieces");
  while (place.model.grow());
  go(0.3);
  assert(place.model.group.visible);
  assert.equal(place.model.parts.standing.count, 1);
  when.set(1883);
  go(0.3);
  assert(!place.model.group.visible);
  when.set(1878.33);
  go(0.3);
  assert.equal(place.model.parts.standing.count, 0, "the pile is not there before it was driven");
});
await check("the words fit the works", () => {
  assert.deepEqual([0.0001, 0.0032, 0.019, 0.0254, 0.036, 0.4].map(inches), ["0", "⅛", "¾", "1", "1⅜", "16"]);
  for (const what of ["plug", "line", "head"]) assert(wrecks[what] && rates[what]);
  const d = driver({ cold: true }), said = new Set();
  for (const id in d.crew) d.crew[id] = true;
  d.pass(1e5);
  for (let i = 0; i < 9000; i++) {
    d.step(0.05);
    for (const [what, q] of d.take()) if (what === "blow") said.add(called(q, d.pile));
    if (i % 50) continue;
    assert.equal(warning(d), "", "a crew gives no cause for alarm");
    for (const { id } of things) said.add(state(d, id) ?? "");
  }
  for (const text of said) assert(!/undefined|NaN|null/.test(text), text);
  assert(said.size > 25, [...said].join("\n"));
  Object.assign(d.ctl, { friction: 1 }); d.hammer.z = hammer.top;
  assert(warning(d).includes("Let go"));
  assert(Object.values(refusals).every((text) => text.endsWith(".")));
  // Every reason that the works give has its words.
  for (const code of ["wrecked", "noFire", "lowGlass", "thinFire", "noWood", "unlit", "laid", "burns", "choked", "oiled", "pileIn", "hammerLow", "noBoom", "underWay", "coming", "slungFull", "enough", "noSteam", "noneSlung", "ringOn", "noPile", "doneWith", "noRoom", "nothingUnder", "castOff", "stands", "over", "notFast", "offStake", "madeFast"]) assert(refusals[code], code);
  assert(each === 6 && ROOM === 4 && sea.level < -54);
});
finish("The pile driver");
