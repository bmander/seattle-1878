// Tests of the lake railway as a business: the bin with its derrick, the rope, the couplings, the guide,
// the hired engineer and the account. The longest one works a whole round by the guide alone.
import assert from "node:assert/strict";
import * as THREE from "three";
import { cabControls } from "../src/engines/cabControls.js";
import { engines, psi } from "../src/engines/engines.js";
import { Locomotive } from "../src/engines/locomotive.js";
import { Line } from "../src/engines/rails.js";
import { trains } from "../src/engines/trains.js";
import { Yard } from "../src/engines/yard.js";
import { Engineman } from "../src/lakeline/engineman.js";
import { BIN, SCOW, TUB, TON } from "../src/lakeline/landing.js";
import { Account, daily, hired, rates, wage, wearing, worth } from "../src/lakeline/lineAccount.js";
import { accountBook, lineBook } from "../src/lakeline/lineBook.js";
import { lineModel } from "../src/lakeline/lineModel.js";
import { Guide, parts } from "../src/lakeline/lineGuide.js";
import { thingsOf } from "../src/lakeline/lineThings.js";
import { REACH } from "../src/machinery/grasp.js";
import { CLOSED, decimal, when } from "../src/time.js";
import { check, finish, near, notes } from "./kit/check.mjs";
import "./kit/page.mjs";
import { json } from "./kit/files.mjs";

const { abs, min, max, sign, sqrt, hypot } = Math;
const { place } = json("public/coast/index.gz"), spec = engines.find((e) => e.key === "bode"), T = 1 / 30;
function begin(cold = false) {
  const yard = new Yard(place.railways, place.yards, spec), loco = new Locomotive(spec, new Line(place.railways.lake));
  yard.reset(loco);
  if (cold) loco.chill();
  return { yard, loco, seen: {} };
}
function step(w, seconds = T, hand = () => {}) {
  for (let i = 0; i < seconds / T; i++) {
    if (hand() === true) return;
    w.loco.step(T); w.yard.step(T); w.loco.supply(T);
    for (const [type, detail] of [...w.loco.take(), ...w.yard.take()]) { w.seen[type] = (w.seen[type] ?? 0) + 1; if (type === "jolt") w.jolts = [...(w.jolts ?? []), [detail, w.yard.rope?.phase, w.yard.rope?.d]]; if (type === "landed") w.landed = (w.landed ?? 0) + detail; }
  }
}
const fill = ({ loco }, load) => { loco.behind.forEach((c) => { c.load = load; }); loco.weigh(); };
// Six loaded cars on the kip, and the engine out of the way.
function onKip(load = 1) {
  const w = begin(), { yard, loco } = w, [a] = place.yards.pike.kip;
  fill(w, load);
  yard.lay({ track: 0, u: a - spec.length / 2 + 0.4, way: -1 });
  loco.setOut();
  yard.lay({ track: 0, u: a - 12, way: -1 });
  return w;
}

await check("the day begins at the foot of Denny Hill", () => {
  const w = begin(true), { loco, yard } = w, [x, y] = loco.line.at(loco.s - spec.length / 2);
  assert(hypot(x + 162, y - 313) < 45, `${x}, ${y}`); // straight down the hill from where the site opens
  assert(loco.behind.length === 6 && loco.behind.every((c) => !c.load) && !loco.pressure && loco.firingUp && !loco.fire.lit);
  assert(yard.switches.every((s) => !yard.occupied(s)), "clear of the switches");
  assert.equal(yard.aim().id, "away");
  Object.assign(loco.ctl, { throttle: 1, reverse: 1, brake: 0 });
  loco.brakesTo = 0;
  step(w, 5);
  assert(loco.v <= 0.001, "nothing moves without steam");
});

await check("steam from a cold boiler", () => {
  const { loco } = begin(true), { ctl } = loco;
  assert.equal(loco.stays, "noFire");
  assert.equal(loco.light(), "doorShut");
  ctl.door = true;
  assert.equal(loco.light(), "noWood");
  for (let i = 0; i < 4; i++) assert(loco.stoke());
  assert.equal(loco.light(), true);
  assert.equal(loco.stays, "doorOpen");
  ctl.door = false;
  assert.equal(loco.stays, "damperShut");
  ctl.damper = 1;
  let hours = 0;
  for (let i = 0; i < 20 && loco.firingUp; i++) {
    hours += loco.pass(1800) / 3600;
    if (loco.stays === "thinFire") { ctl.door = true; for (let k = 0; k < 3; k++) loco.stoke(); ctl.door = false; }
  }
  assert(hours > 1.4 && hours < 3, `${hours} hours`);
  near(loco.pressure / psi, 81, 2, "pounds");
  assert.equal(loco.stays, "hasSteam");
  const other = begin(true).loco;
  other.fireman = true;
  other.pass(4 * 3600);
  assert(!other.firingUp && other.water > 0.3, "the fireman does it alone");
});

await check("the derrick and the chutes", () => {
  const w = begin(), { yard, loco } = w, { landing } = yard, { ctl, tub } = landing, bin = landing.bin;
  step(w, 3);
  assert(tub.load, "they fill the tub");
  assert.equal(landing.swing(), "tubLow");
  assert.equal(landing.tip(), "notOver");
  ctl.crank = 1;
  step(w, 6);
  ctl.crank = 0;
  assert.equal(landing.swing(), true);
  step(w, 3);
  assert.equal(landing.tip(), true);
  assert.equal(landing.tip(), "tubEmpty");
  near(landing.bin, bin + TUB, 1e-9);
  near(landing.scow, SCOW - TUB, 1e-9);
  assert.equal(landing.swing(), true);
  ctl.crank = 1;
  step(w, 7);
  assert(tub.load && landing.scow === SCOW - 2 * TUB, "and the next one");
  ctl.crank = 0;
  // Empty cars under the bin, each with a chute.
  yard.lay({ track: 0, u: landing.gates[0] + 2.4 + spec.length / 2, way: 1 });
  assert.deepEqual(yard.under().map((q) => q.gate), [5, 4, 3, 2, 1, 0]);
  const had = landing.bin;
  ctl.chutes[2] = 1;
  step(w, 6);
  const full = loco.behind.filter((c) => c.load === 1);
  assert(full.length === 1 && !landing.lost, "one car, and it stops by itself");
  near(had - landing.bin, landing.carTons, 1e-6, "tons");
  // A chute that stays open while the car goes away costs coal.
  yard.lay({ track: 0, u: 200, way: 1 });
  step(w, 3);
  assert(landing.lost > 0.3 && w.seen.spill);
  ctl.chutes[2] = 0;
  // The hired gang fills the bin until it is full, and calls for the next scow.
  yard.crew.landing = true;
  step(w, 60 * 32);
  assert(landing.bin > BIN - TUB && w.seen.tip > 30, `${landing.bin} tons`);
  landing.bin = 0;
  landing.scow = 0.2;
  step(w, 40);
  assert(w.seen.scow === 1 && landing.scow > SCOW - 2);
});

await check("the rope by hand", () => {
  const w = onKip(), { yard } = w, { hoist } = yard, { ctl } = hoist;
  assert.equal(hoist.bell(), "noRope");
  assert.equal(hoist.hook(), true);
  assert.equal(hoist.bell(), "notThere");
  step(w, 5);
  assert(!hoist.rope.d, "the brake holds");
  const M = 6 * spec.cars.mass;
  let most = 0, tries = 0;
  step(w, 300, () => {
    const { v } = hoist.rope;
    most = max(most, v);
    ctl.brake = min(1, max(0, ctl.brake + (v > min(4.5, sqrt(0.5 * hoist.left) + 0.3) ? 0.02 : -0.02)));
    if (v > 1 && !tries++) assert.equal(hoist.bell(), "carsMove");
    return hoist.there && hoist.still;
  });
  assert(most > 3.5 && most < 6 && !hoist.broken, `${most} m/s, ${M} kg`);
  assert.equal(hoist.hook(), "ropeOut");
  ctl.brake = 1;
  assert.equal(hoist.bell(), true);
  step(w, 20);
  assert(!hoist.loaded && hoist.delivered === 6);
  near(w.landed, 6, 1e-6);
  assert.equal(hoist.bell(), "carsEmpty");
  Object.assign(ctl, { brake: 0, steam: 1 });
  step(w, 200, () => { const { d, v } = hoist.rope; if (d < 14) { ctl.steam = 0.25; ctl.brake = -v > sqrt(0.6 * d) + 0.3 ? 0.4 : 0; } return !d; });
  assert(!hoist.broken && hoist.hook() === true && yard.onKip().cars.length === 6 && !hoist.rope);
  // Without the brake they run away, and the rope parts.
  const z = onKip();
  z.yard.hoist.hook();
  z.yard.hoist.ctl.brake = 0;
  step(z, 200, () => z.yard.hoist.broken);
  assert.equal(z.yard.hoist.broken, "rope");
  assert.equal(z.seen.ruin, 1);
  z.yard.hoist.mend();
  assert(!z.yard.hoist.rope && z.yard.onKip().cars.every((c) => !c.load));
  // Whoever takes the levers over has the cars where they are, and the other way round.
  const y = onKip();
  y.yard.crew.hoist = true;
  step(y, 30);
  const { d } = y.yard.rope;
  assert(d > 50);
  y.yard.crew.hoist = false;
  step(y, 1);
  assert(y.yard.rope.hand && y.yard.hoist.ctl.brake === 1);
  step(y, 9);
  assert(y.yard.hoist.still && y.yard.rope.d < d + 20, "held in the middle");
  y.yard.crew.hoist = true;
  step(y, 150);
  assert(!y.yard.rope && y.yard.delivered === 6, "and he goes on");
});

await check("couplings by hand", () => {
  const w = begin(), { yard, loco } = w;
  yard.lay({ track: 0, u: 1250, way: 1 });
  let all = yard.couplings();
  assert.equal(all.length, 6);
  assert(all.every((q) => q.link));
  assert(all[3].act());
  assert(loco.behind.length === 3 && yard.cuts[0].cars.length === 3);
  // The same pin goes in again, since nothing has moved.
  all = yard.couplings();
  const open = all.filter((q) => !q.link);
  assert.equal(open.length, 1);
  open[0].act();
  assert(loco.behind.length === 6 && !yard.cuts.length);
  // Cars that stand by themselves part and go together too.
  loco.setOut();
  yard.couplings().find((q) => q.link).act();
  assert.equal(yard.cuts.length, 2);
  assert.deepEqual(yard.cuts.map((c) => c.cars.length).sort(), [1, 5]);
  yard.couplings().filter((q) => !q.link)[0].act();
  assert(yard.cuts.length + +loco.coupled * 1 >= 1);
  const count = loco.behind.length + yard.cuts.reduce((n, c) => n + c.cars.length, 0);
  assert.equal(count, 6);
  // A train that runs keeps its pins.
  const v = begin();
  v.loco.v = 2;
  assert(v.yard.couplings().every((q) => !q.still));
});

await check("an empty table goes round without her", () => {
  const w = begin(), { yard, loco } = w, [lake, pike] = yard.tables, { s } = loco;
  assert.equal(yard.turn(lake), null);
  assert.equal(yard.turn(lake), "turning");
  step(w, 20);
  assert(!lake.turning && !loco.held && abs(loco.s - s) < 1e-6 && abs(lake.angle - Math.PI) < 1e-6);
  yard.lay({ track: 0, u: pike.at - 6, way: 1 });
  assert.equal(yard.turn(pike), "occupied");
});

// Somebody who does nothing but what the card says, with the hands and the reach that a visitor has.
function pupil(w, { log = [], until, most = 90 * 60, fireman = false }) {
  const { yard, loco } = w, guide = new Guide(yard, loco), controls = cabControls(spec), things = thingsOf(yard), acts = {}, { ctl } = loco;
  let riding = false, clock = 0, told = "", since = 0, hours = 0, hand = null, pause = 0, whistle = [];
  w.log = log;
  loco.fireman = fireman;
  while (!until?.() && clock < most) {
    const card = guide.next({ riding, hand, dt: T });
    const now = card ? `${parts[card.part]}: ${card.title}` : "";
    if (now !== told) { log.push(`${(clock / 60).toFixed(1)} ${now} (${card?.thing ?? "-"}) ${card?.text ?? ""}`); told = now; pause = 0.25; }
    const kind = card && `${card.aim} ${card.thing}`;
    if (kind !== acts.last) { acts.last = kind; since = clock; }
    assert(clock - since < 420, `stuck for minutes at "${now}": ${JSON.stringify([yard.aim(), loco.v, ctl, loco.brakes, yard.rope?.v, yard.hoist.ctl])}`);
    pause -= T;
    if (whistle.length) { ctl.whistle = whistle[0][0]; if ((whistle[0][1] -= T) <= 0) whistle.shift(); if (!whistle.length) ctl.whistle = 0; }
    if (card?.act !== "hold") yard.landing.ctl.crank = 0;
    if (card && card.act !== "wait" && pause <= 0) {
      const { thing: id, to } = card, control = riding && controls.find((c) => c.id === id), thing = things.find((q) => q.id === id);
      assert(["engine", "down"].includes(id) || control || !riding && (thing || id === "pin" && card.at) || card.act === "hours" && card.glass, `the card names ${id}`);
      const name = card.act === "hours" ? "hours" : id;
      acts[name] = (acts[name] ?? 0) + 1;
      if (id === "engine") { riding = true; pause = 2; }
      else if (id === "down") { assert(!loco.v); loco.secure(true); riding = false; hand = null; pause = 6; }
      else if (name === "hours") { const s = loco.pass(7200); assert(s > 60, loco.stays); hours += s / 3600; pause = 0.7; }
      else if (id === "whistle") { whistle = Array.from({ length: card.pulls }, () => [[1, 0.34], [0, 0.26]]).flat(); pause = 0.7; }
      else if (control?.kind === "slide") ctl[id] += sign(to - ctl[id]) * min(abs(to - ctl[id]), control.rate * T);
      else if (thing && !riding && thing.kind === "slide") { const c = yard.hoist.ctl; c[id] += sign(to - c[id]) * min(abs(to - c[id]), 0.8 * T); }
      else if (id === "crank") { yard.landing.ctl.crank = 1; }
      else {
        pause = 0.7;
        const { landing, hoist } = yard;
        if (id.startsWith("chute")) landing.ctl.chutes[+id[5]] ^= 1;
        else if (id === "boom") assert.equal(landing.swing(), true);
        else if (id === "trip") assert.equal(landing.tip(), true);
        else if (id === "hook") assert.equal(hoist.hook(), true);
        else if (id === "bell") assert.equal(hoist.bell(), true);
        else if (id === "pin") { const q = yard.couplings().find((c) => c.link && c.at === card.at || c.link && Math.hypot(c.at[0] - card.at[0], c.at[1] - card.at[1]) < 0.01); assert(q.still && q.act(), "the pin comes out"); }
        else if (thing?.table) { assert.equal(yard.turn(thing.table), null); assert(!hand); }
        else if (thing?.sw) assert.equal(yard.throw(thing.sw), null);
        else if (id === "fuel" || id === "match") { assert(!hand); hand = id; }
        else if (id === "door" && hand) { assert(ctl.door, "the door is open for it"); if (hand === "fuel") assert(loco.stoke()); else assert.equal(loco.light(), true); hand = null; }
        else if (id.startsWith("feed")) ctl.feeds[+id[4]] ^= 1;
        else if (id === "blower") ctl.blower ^= 1;
        else if (id === "damper") ctl.damper = ctl.damper > 0.5 ? 0.1 : 1;
        else ctl[id] = !ctl[id];
      }
    }
    step(w);
    clock += T;
    assert(!loco.wrecked && !yard.hoist.broken, `${loco.wrecked ?? yard.hoist.broken} on "${now}"`);
  }
  return { log, clock, hours, acts };
}

await check("a whole round by the guide alone", async () => {
  const w = begin(true), { yard, loco } = w;
  let rounds = 0, was = null;
  const { log, clock, hours, acts } = pupil(w, { until() { const { id } = yard.aim(); if (id !== was && id === "toLake" && yard.delivered) rounds++; was = id; return rounds === 1; } });
  if (process.env.LOG) (await import("node:fs")).writeFileSync(process.env.LOG, log.join("\n"));
  notes.push(`a round by hand takes ${(clock / 60).toFixed(0)} minutes, and ${hours.toFixed(1)} hours for the steam`);
  assert.equal(rounds, 1, `after ${clock / 60} minutes`);
  assert.equal(yard.delivered, 6);
  near(w.landed, 6, 1e-6);
  assert(yard.landing.lost < 0.05, `${yard.landing.lost} tons lost`);
  assert(!w.seen.jolt, `set down gently: ${JSON.stringify(w.jolts)}`);
  for (const id of ["match", "chute0", "chute5", "hook", "bell", "brake", "steam", "pin", "table-lake", "table-pike", "whistle", "hours", "door", "fuel", "feed0", "down", "engine"]) assert(acts[id], id);
  assert(clock / 60 > 14 && clock / 60 < 40, `${clock / 60} minutes`);
});

await check("a round with a fireman", () => {
  const w = begin(true), { yard } = w;
  const { clock, acts } = pupil(w, { fireman: true, until: () => yard.delivered === 6 && yard.aim().id === "toLake" });
  notes.push(`with a fireman ${(clock / 60).toFixed(0)} minutes`);
  assert.equal(yard.delivered, 6);
  assert(acts.hours && !acts.fuel && !acts.match && !acts.feed0, JSON.stringify(acts));
});

await check("the guide fills the bin from the scow", () => {
  const w = begin(), { yard, loco } = w, { landing } = yard;
  yard.lay({ track: 0, u: landing.gates[0] + 2.4 + spec.length / 2, way: 1 });
  landing.bin = 1;
  const { log, acts } = pupil(w, { until: () => loco.v > 1, most: 15 * 60 });
  notes.push(...log.slice(0, 14));
  assert(acts.crank && acts.boom && acts.trip && loco.behind.every((c) => c.load === 1), JSON.stringify(acts));
});

await check("a loaded train that stops on the hill gets over it", () => {
  for (const u of [150, 1140, 1540]) {
    const w = begin(), { yard, loco } = w, man = new Engineman(yard, loco);
    fill(w, 1);
    yard.lay({ track: 0, u, way: 1 });
    const s = loco.s;
    let low = s;
    step(w, 420, () => { man.step(T); low = min(low, loco.s); return loco.s > s + 90; });
    assert(loco.s > s + 90 && low < s - 15 && !loco.wrecked, `from ${u}: back ${s - low} m, then ${loco.s - s} m`);
  }
});

await check("the line closes on the day after the last coal", () => {
  const scene = new THREE.Scene(), town = trains(scene, place, () => null), train = town.find("bode"), { loco } = train, [x, y] = loco.line.at(loco.s - 2);
  const others = town.list.filter((t) => t.spec.line !== "lake"); // the Ant had gone long before
  const at = (date) => { when.set(decimal(date)); const changed = town.show(true, true); return [train.model.group.visible, train.cars.every((c) => c.visible), town.fills(x, y), Number.isFinite((town.nearest(x, y), train.far)), !train.gone, changed]; };
  assert.deepEqual(at("1877-10-18").slice(0, 5), [true, true, true, true, true]);
  assert.deepEqual(at("1878-01-29"), [true, true, true, true, true, false], "the last coal still comes");
  assert.deepEqual(at("1878-01-30"), [false, false, false, false, false, true]);
  assert(others.every((t) => t.model.group.visible && !t.gone) && train.cars.every((c) => !c.visible), "the coal road at King Street goes on");
  assert.notEqual(town.nearest(x, y).train, train);
  Object.assign(loco.ctl, { throttle: 1, brake: 0 });
  const was = loco.s;
  for (let i = 0; i < 50; i++) town.step(0.05, i);
  assert.equal(loco.s, was, "nothing of her runs on out of sight");
  assert.deepEqual(at("1878-01-10").slice(0, 5), [true, true, true, true, true], "and before that day she is there again");
  // The records of the tracks, the landing and the wharf say the same day.
  const parts = json("data/chronology/waterfront.json"), wharf = json("data/chronology/named.json").S698;
  for (const life of [parts["part:coal-railway-pike"], parts["part:lake-union-landing"], wharf]) assert(Math.abs(life.then[0].from - CLOSED) < 0.002);
});
await check("the account", () => {
  const all = { engineer: 1, fireman: 1, landing: 1, hoist: 1 }, tons = 6 * (600 / TON);
  assert.equal(wage({}), rates.always);
  assert.equal(hired(all), 375 + 225 + 800 + 250);
  near(wearing, 2476.5, 5, "cents a day");
  // An owner who does it all in half an hour keeps something, and one who is quick a good deal more.
  const day = (crew, minutes) => { const a = new Account(); a.pass(minutes * 60, crew); a.wood(60); return a.deliver(tons); };
  const alone = day({}, 30), quick = day({}, 23), full = day(all, 17);
  notes.push(`a train brings ${alone.price} cents. Alone in 30 minutes ${alone.left} are left, in 23 ${quick.left}, with a full crew in 17 minutes ${full.left}`);
  assert.equal(alone.price, 531);
  assert(alone.left > 250 && alone.left < 330 && alone.pay === alone.left, String(alone.left));
  assert(quick.left > full.left && full.left > alone.left, `${quick.left} ${full.left}`);
  assert.equal(alone.price - Object.values(alone.costs).reduce((a, b) => a + b), alone.left);
  // What goes wrong is owed, and paid off before the purse gets anything.
  const a = new Account();
  a.repair("rope");
  a.lose(0.5);
  assert.equal(a.running, rates.rope + rates.coal / 2);
  let last = a.deliver(tons);
  assert(last.left < 0 && !last.pay && a.owed === -last.left);
  const b = new Account(JSON.parse(JSON.stringify(a.kept)));
  assert.deepEqual(b.kept, a.kept);
  while (b.owed) last = b.deliver(tons);
  assert(b.earned === last.pay && last.pay > 0 && last.pay < 531);
  // The pay is what the coal leaves. A handling elsewhere is set by what one of the three costs here with a full crew,
  // and by such a road the coal can still be sold in San Francisco, but dearer than by a good railroad.
  assert.equal(rates.ton, worth.price - worth.mining - worth.others);
  near((full.price - full.left) / tons / worth.here, worth.each, 0.5, "cents a handling");
  const there = worth.mining + worth.handlings * worth.each + worth.sea;
  assert(there > worth.good && there < worth.bay && worth.rail < worth.handlings * worth.each, `${there}`);
  assert.equal(b.brought - Object.values(b.spent).reduce((x, y) => x + y), b.earned);
  assert.deepEqual(new Account({ open: { wages: "x" }, tons: NaN, owed: -4 }).kept, new Account().kept);
  assert(daily(all) > daily({}));
});

await check("the books", () => {
  const books = [lineBook, accountBook({ account: new Account(), crew: {} }), accountBook({ account: (() => { const a = new Account(); a.pass(900, {}); a.deliver(4); return a; })(), crew: { engineer: true, fireman: true } })];
  for (const book of books) for (const { title, html } of book.pages()) {
    assert(title && html && !/undefined|NaN|null|\$\$/.test(html), `${book.key}, ${title}`);
    for (const tag of ["p", "table", "ol", "strong", "td", "div"]) assert.equal(html.split(`<${tag}`).length, html.split(`</${tag}>`).length, `${title}: <${tag}>`);
  }
});

await check("everything is there to be taken hold of", async () => {
  const scene = new THREE.Scene(), town = trains(scene, place, () => 0), train = town.find("bode"), { yard, works, loco } = train;
  await town.fetch(train);
  const model = lineModel(yard, works, train.cars[0].material), [kip] = yard.pikeEnd.kip, eye = new THREE.Vector3();
  scene.add(model.group);
  let far = 0;
  for (const q of thingsOf(yard)) {
    const pin = q.id.startsWith("pin");
    if (pin) continue;
    assert(model.shape(q.id), q.id);
    eye.copy(model.at(q.stand, 1.67));
    model.show(1, 0.1, eye);
    scene.updateMatrixWorld(true);
    const at = model.nearest(q.id, eye, 1), away = at.distanceTo(eye);
    assert(away < (q.reach ?? REACH), `${q.id} is ${away.toFixed(1)} m from where one stands for it`);
    far = max(far, away);
  }
  notes.push(`the farthest of them is ${far.toFixed(1)} m from the eye`);
  // The pins are where the cars meet, and the first is the nearest.
  const pin = yard.couplings().find((q) => q.still);
  eye.set(pin.at[0], pin.at[2] + 1.67, -pin.at[1] + 1.5);
  model.show(1, 0.1, eye);
  assert.equal(model.link("pin0").link, true);
  assert(model.nearest("pin0", eye, 1).distanceTo(eye) < REACH);
  assert(loco.behind.length === 6 && model.link("pin0").act() && loco.behind.length < 6, "and it comes out");
  scene.traverse((m) => { if (m.geometry?.attributes.position) assert(m.geometry.attributes.position.array.every(Number.isFinite), m.name || m.parent.name); });
});

finish("The lake railway");
