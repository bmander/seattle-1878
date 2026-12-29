// Tests of the pile driver: the ground, the hammer, the steam and the lines, the crew that does it
// alone, what a pile brings, and a visitor who drives one with their own hands. Every block runs, then the
// failures are listed together.
import assert from "node:assert/strict";
import * as T from "three";
import "./kit/page.mjs";
import { coins, inventory } from "../src/inventory.js";
import { psi } from "../src/mill/millEngine.js";
import { Account, HOURS, PACE, rates, SHARE, TON, wage, wearing } from "../src/piledriver/account.js";
import { A, B, S, stroll, UP, within } from "../src/piledriver/driverDeck.js";
import { controls, controlsAt } from "../src/piledriver/driverControls.js";
import { SHOVEL, HoistingEngine, UprightBoiler } from "../src/piledriver/driverEngine.js";
import { bending } from "../src/piledriver/pitching.js";
import { afloat, DAILY, driven, END, START } from "../src/piledriver/driverDates.js";
import { boom, CAP, deck, each, EYE, hammer, LEVEL, pan, pile, resistance, scow, stakes, stations } from "../src/piledriver/driverPlan.js";
import { DriverVoice, blows, outputs, quiet } from "../src/piledriver/driverVoice.js";
import { heard } from "../src/piledriver/driverSound.js";
import { advice, inches, readings, refusals, wrecks } from "../src/piledriver/driverWords.js";
import { bears, Driver, ROOM, rule } from "../src/piledriver/driverWorks.js";
import { dayOf, when } from "../src/time.js";
import { sea, tideAt } from "../src/tide.js";
import { town1878 } from "./town1878.mjs";
import waterfront from "../data/later/ground/waterfront.json" with { type: "json" };
import { check, finish, near } from "./kit/check.mjs";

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
await check("whoever holds the friction too long loses the line", () => {
  const d = driver();
  Object.assign(d.crew, { engine: false });
  d.ctl.throttle = 0.8;
  d.ctl.friction = 1;
  until(d, () => d.wrecked === "line", 30);
});

// --- The lines. ---
await check("the scow stays where it is made fast, and stops at what stands in its way", () => {
  const d = driver({ done: 9 });
  for (const id in d.crew) d.crew[id] = false;
  const at = [d.x, d.y];
  for (let t = 0; t < 60; t += 0.05) d.step(0.05);
  assert(hypot(d.x - at[0], d.y - at[1]) < 0.05);
  assert.equal(d.act("fast"), true);
  // Toward the town and the old deck, to port into the first row, to starboard into the boom.
  for (const [way, stop] of [["ahead", () => d.x + scow.long / 2 < deck.x[0]], ["port", () => d.y + scow.wide / 2 < stakes[0].y], ["starboard", () => d.y - scow.wide / 2 > boom.y[1] - 0.2]]) {
    for (const k of ["ahead", "astern", "port", "starboard"]) d.ctl[k] = 0;
    d.ctl[way] = 1;
    for (let t = 0; t < 120; t += 0.05) { d.step(0.05); assert(stop(), way); assert(d.within(d.x, d.y) === 0); }
  }
  assert(d.news.some(([what]) => what === "bump"));
});
await check("nothing lets the scow through the wharf, not even the pile between its leads", () => {
  for (const way of ["ahead", "port", "starboard"]) {
    const d = driver({ done: 1 });
    for (const id in d.crew) d.crew[id] = false;
    Object.assign(d, { x: stakes[0].x - scow.leads, y: stakes[0].y });
    d.ctl.fast = 0;
    d.ctl[way] = 1;
    for (let t = 0; t < 60; t += 0.05) d.step(0.05);
    assert(hypot(d.x + scow.leads - stakes[0].x, d.y - stakes[0].y) < 0.1, way);
    Object.assign(d.ctl, { [way]: 0, astern: 1 });
    until(d, () => d.within(d.x, d.y) === 0, 60);
  }
});
await check("a pile on the hook stays at the boom when the scow leaves it", () => {
  const d = driver();
  for (const id in d.crew) d.crew[id] = false;
  Object.assign(d, { x: boom.berth[0], y: boom.berth[1], load: 5 });
  d.ctl.fast = 0;
  d.y += 2;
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
  for (const id in controls) for (const c of controlsAt(id)) assert(c.does.endsWith("."), c.id);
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
    Object.assign(d.ctl, { friction: 1, dogs: 0, damper: 0, throttle: 1, astern: 1 });
    for (let t = 0; t < 3; t += 0.05) d.step(0.05);
    d.secure();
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
const nodes = {}, listeners = {}, node = (tag) => {
  const names = new Set(), q = {
    tag, hidden: true, textContent: "", title: "", children: [], append(...a) { q.children.push(...a); }, replaceChildren(...a) { q.children = a; q.textContent = a.map((x) => x.textContent ?? "").join(""); }, setAttribute() {}, removeAttribute() {}, toggleAttribute() {}, blur() {}, closest: () => null, addEventListener() {},
    classList: { toggle(name, on = !names.has(name)) { names[on ? "add" : "delete"](name); }, add: (name) => names.add(name), remove: (name) => names.delete(name), contains: (name) => names.has(name) },
    style: { setProperty() {} }, dataset: {}, getContext: painter,
  };
  Object.defineProperty(q, "firstChild", { get: () => q.children[0] });
  return q;
};
const { createElement } = document, painter = () => createElement().getContext(), main = node();
globalThis.HTMLElement = class {};
Object.assign(document, { querySelector: (q) => (q === "main" ? main : null), getElementById: (id) => (nodes[id] ??= node()), createElement: node, body: node() });
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
const { pileDriving } = await import("../src/piledriver/driving.js");
const canvas = { style: {}, addEventListener(type, f) { (listeners[type] ??= []).push(f); } };
function visitor() {
  const pose = { x: deck.edge[0], y: deck.edge[1], z: deck.z, yaw: 0, pitch: 0, zoom: 1 }, stood = [];
  const api = { invalidate() {}, rotate(yaw, pitch) { Object.assign(pose, { yaw, pitch }); }, still() {}, forget() {}, changed() {}, spot() {}, fly() {}, zoom() {}, stand(at, yaw) { stood.push(at); Object.assign(pose, { x: at[0], y: at[1], z: deck.z, yaw }); } };
  const place = pileDriving({ viewer: { scene: new T.Scene(), camera: new T.PerspectiveCamera(), terrain: {} }, terrain: () => town, pose, canvas, reducedMotion: { matches: false }, sound: () => null, api });
  let now = 0;
  const go = (seconds, so) => { for (let t = 0; t < seconds; t += 0.05) { now += 50; place.step(0.05, now); if (so?.()) return true; } return !so; };
  const key = (k, down = true) => place.key({ key: k, target: {}, preventDefault() {} }, down), tap = (k) => { key(k); key(k, false); };
  return { place, pose, stood, go, key, tap };
}
await check("somebody at the edge of the deck is rowed out, on the day on which the work begins", () => {
  when.set(1878.33);
  const { place, pose, go, tap, stood } = visitor();
  go(0.5);
  assert.equal(nodes.aboard.firstChild.textContent, "Row out to the pile driver");
  nodes.aboard.onclick();
  assert(place.aboard && dayOf(when.now) === dayOf(START));
  go(1);
  assert(hypot(pose.x - place.works.x, pose.y - place.works.y) < 9);
  for (const [k, q] of [["1", stations[0]], ["2", stations[1]], ["3", stations[2]]]) { tap(k); go(0.2); assert(nodes.cab.children[0].children[0].textContent === q.name); }
  nodes.aboard.onclick();
  assert(!place.aboard && stood.length === 1 && nodes.cab.hidden);
});
await check("a pile driven by hand, from the boom to the purse", () => {
  const { place, go, key, tap } = visitor(), d = place.works, purse = inventory.cents;
  place.show("piledriver");
  tap("x");
  assert(Object.values(d.crew).every((v) => !v));
  // Steam for the winch, then over to the boom.
  tap("2"); key("ArrowUp"); go(1.4); key("ArrowUp", false);
  assert(d.ctl.throttle > 0.7);
  tap("3"); tap("b");
  assert(!d.ctl.fast);
  // Hauls until the scow is there, with the keys that a visitor has.
  const steer = (x, y, room) => {
    const down = new Set(), want = (k, on) => { if (on !== down.has(k)) { on ? down.add(k) : down.delete(k); key(k, on); } };
    const ok = go(260, () => {
      const e = x - d.x - 5 * d.vx * 0.8, n = y - d.y - 5 * d.vy * 0.8;
      want("ArrowUp", e > 0.1); want("ArrowDown", e < -0.1); want("ArrowLeft", n > 0.1); want("ArrowRight", n < -0.1);
      return hypot(x - d.x, y - d.y) < room && hypot(d.vx, d.vy) < 0.12;
    });
    for (const k of [...down]) key(k, false);
    assert(ok, `at ${d.x}, ${d.y}`);
  };
  steer(d.x - 2, d.y, 0.4);
  steer(...boom.berth, 0.7);
  tap("b"); go(1);
  tap("l");
  assert(go(12, () => d.slung === 1), nodes.cabWord.textContent);
  tap("b");
  const q = d.stake;
  steer(q.x - scow.leads - 1.5, q.y, 0.3);
  steer(q.x - scow.leads, q.y, 0.25);
  tap("b"); go(1.5);
  assert.equal(d.barred, null);
  key("o"); go(40, () => d.pile?.stands); key("o", false);
  assert(go(20, () => d.pile.settled));
  tap("r");
  assert(d.pile.ring);
  tap("2"); tap("g");
  assert(!d.ctl.dogs);
  go(4);
  for (let i = 0; i < 90 && !d.done; i++) {
    if (i % 12 === 0) { tap("1"); tap("f"); if (d.boiler.water < 0.5 !== !!d.ctl.feed) tap("i"); tap("2"); }
    key(" "); go(12, () => d.hammer.z > d.head + 3.2); key(" ", false);
    go(4, () => d.hammer.z < d.head + 0.1 && abs(d.hammer.v) < 0.2);
  }
  assert.equal(d.done, 1, `${d.pile?.blows} blows, ${nodes.cabWord.textContent}`);
  const got = inventory.cents - purse;
  assert(got > 0 && got === place.account.earned && nodes.cabWord.textContent.includes("purse"), nodes.cabWord.textContent);
  assert.equal(inventory.count("piles"), 1);
  // One sees it once: in the leads, and on its stake when the scow has cast off.
  const { standing } = place.model.parts;
  assert.equal(standing.count, 0);
  tap("g"); key(" "); go(30, () => d.hammer.z > hammer.dogs + 0.1); key(" ", false);
  assert(go(5, () => d.hung));
  tap("3"); tap("b"); go(0.2);
  assert(!d.pile && standing.count === 1, nodes.cabWord.textContent);
  // It is still there on the next visit.
  assert.equal(visitor().place.works.done, 1);
});
await check("on the deck everything stands clear of the places, and one gets to all of it", () => {
  // From the lines, step by step in a grid, as far as one gets.
  const cell = 0.15, key = ([s, l]) => `${round(s / cell)},${round(l / cell)}`, seen = new Map(), todo = [stations[2].at];
  while (todo.length) {
    const at = todo.pop();
    if (seen.has(key(at))) continue;
    seen.set(key(at), at);
    assert(within(...at) < 0.005 && abs(at[0]) < A && abs(at[1]) < B, `one stands in something at ${at}`);
    for (const [f, r] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) todo.push(stroll(at, [f, r], 0, cell / 2));
  }
  const near = ([s, l], far) => [...seen.values()].some(([a, b]) => hypot(a - s, b - l) < far);
  for (const { id, at } of stations) { assert.equal(within(...at), 0, id); assert(near(at, 0.2), `no way to ${id}`); }
  for (const [what, at, far] of [["the shelter", [-5.9, 1.2], 0.2], ["the starboard bow", [6, -1.6], 0.3], ["the port bow", [6, 1.6], 0.3], ["the stern", [-6.3, -0.5], 0.4], ["the hatch", [3.9, 1.2], 0.2], ["the coal", [-4.8, -1.8], 0.5]]) assert(near(at, far), `no way to ${what}`);
  assert(!near([UP.s, 0], 0.5) && !near([0, 0], 0.4) && !near([S, 0], 0.3), "somebody walks through the boiler, the engine or the leads");
});
await check("a visitor walks about, and the levers come and go with the places", () => {
  const { place, pose, go, key } = visitor(), d = place.works, name = () => nodes.cab.children[0].children[0].textContent;
  place.show("piledriver"); go(0.2);
  const at = () => [pose.x - d.x, pose.y - d.y], to = (s, l) => { for (let i = 0; i < 400 && hypot(s - at()[0], l - at()[1]) > 0.1; i++) { pose.yaw = Math.atan2(l - at()[1], s - at()[0]); place.walk(1, 0, 0.02); go(0.05); } return hypot(s - at()[0], l - at()[1]) < 0.15; };
  assert.equal(name(), "Lines and leads");
  assert(to(2, 0.9) && name() === "On deck", name());
  assert(to(-0.5, 1.5) && name() === "Hoisting engine", name());
  key(" "); go(0.1); d.ctl.throttle = 0; // or the hammer goes up to the block meanwhile
  assert(d.ctl.friction && !d.crew.engine);
  assert(to(-3, 1.4) && !d.ctl.friction, "one walks away with a lever in one's hand");
  assert(to(-4.4, 1.1) && to(-4.4, -0.45) && to(-2.6, -1.8) && name() === "Boiler", name());
  assert(abs(pose.z + 1.67 - d.deck - EYE) < 0.1);
  key("k"); assert(!d.crew.fire && !place.key({ key: "arrowup", target: {} }, true), "the arrows walk where they work no lever");
  // Somebody points at the deck, and walks there. Overboard is no way.
  const from = { x: pose.x, y: pose.z + 1.67, z: -pose.y }, aim = (s, l) => place.spot({ origin: from, direction: { x: d.x + s - from.x, y: d.deck - from.y, z: -(d.y + l) - from.z } });
  assert.equal(aim(0, -5), null);
  const goal = aim(1.6, -1.4);
  assert(hypot(goal[0] - 1.6, goal[1] + 1.4) < 0.1);
  place.travel(goal); place.step(0.0005, 1e6); go(6); // a very short picture stops nobody
  assert(hypot(at()[0] - 1.6, at()[1] + 1.4) < 0.15, at().join());
  place.travel([0.5, 0]); go(6); // into the engine, and no farther than it
  assert(within(...at()) < 0.01);
  nodes.aboard.onclick();
  assert(!place.aboard);
});
await check("nobody pays for a rest, and the work stands still without a visitor", () => {
  const { place, go, tap } = visitor(), d = place.works;
  place.show("piledriver");
  tap("x");
  go(200);
  const { running } = place.account;
  go(60);
  assert.equal(place.account.running, running);
  place.leave(true);
  const at = d.time;
  go(20);
  assert.equal(d.time, at);
});
await check("it goes with its years", () => {
  assert(afloat(1878.33) && afloat(1882.4) && !afloat(1877) && !afloat(END));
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
  for (const what of ["plug", "line"]) assert(wrecks[what] && rates[what]);
  const d = driver(), at = stations.map((s) => s.id), said = new Set();
  for (const id of at) d.crew[id] = false;
  for (let i = 0; i < 9000; i++) {
    // The crew works and the visitor asks at every place what comes next.
    for (const id of at) d.crew[id] = true;
    d.step(0.05);
    if (i % 5) continue;
    for (const id of at) d.crew[id] = false;
    for (const id of [...at, "deck"]) { const text = advice(d, id); assert(typeof text === "string" && !/undefined|NaN/.test(text), text); said.add(text); for (const [name, value] of readings(d, id)) assert(name && !/undefined|NaN/.test(String(value)), name); }
  }
  assert(said.size > 12, [...said].join("\n"));
  assert(Object.values(refusals).every((text) => text.endsWith(".") || text.endsWith(")")));
  assert(each === 8 && ROOM === 4 && sea.level < -54);
});
finish("The pile driver");
