// Telegrams for the town of 1887: the inventory, the round of a messenger, the addresses, what
// the bicycle can do, and one whole errand through the real streets, there and back.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import "./kit/page.mjs";
import { exchangeFloors, outside } from "../src/exchange/exchangeFloors.js";
import { money, pockets } from "../src/inventory.js";
import { gather, modelNames } from "../src/later/bundle.mjs";
import { addresses, byId, within } from "../src/telegraph/addresses.js";
import { BASE, Bicycle, edge, GRIP, header, MACHINE, RIDER, runaway, steepest, THUD, TURN, WHEEL } from "../src/telegraph/bicycle.js";
import { bicycleModel } from "../src/telegraph/bicycleModel.js";
import { Round } from "../src/telegraph/round.js";
import { COUNTER, early, FROM, PAY, RACK, stands, UNTIL } from "../src/telegraph/telegraphPlan.js";
import { when } from "../src/time.js";
import { check, finish, log, near } from "./kit/check.mjs";
import { laterTown } from "./kit/later.mjs";

const drawer = (kept = {}) => ({ kept, getItem: (k) => kept[k] ?? null, setItem(k, v) { kept[k] = v; } });

await check("the inventory keeps things and money", () => {
  const box = drawer(), a = pockets(() => box), news = [];
  a.on((q) => news.push(q));
  assert(a.empty);
  assert(a.trade({ put: { id: "x", kind: "telegram", title: "X", lines: [] } }));
  assert(a.trade({ take: "x", pay: 2, did: "delivered" }));
  assert(!a.trade({ take: "x", pay: 2 }), "A thing goes once");
  assert(!a.trade({ pay: -3 }), "Nobody spends what is not there");
  assert.deepEqual([a.cents, a.things.length, a.count("delivered"), news.length], [2, 0, 1, 2]);
  a.trade({ put: { id: "y", kind: "receipt", title: "Y", lines: ["one"] } });
  const b = pockets(() => box);
  assert.deepEqual([b.cents, b.things, b.count("delivered")], [2, a.things, 1]);
  for (const spoilt of ["", "{", "null", '{"things":[null,{"id":1}],"cents":-4,"tally":{"taken":"many"}}']) assert(pockets(() => drawer({ "sea1878.inventory.v1": spoilt })).empty, spoilt);
  const shut = pockets(() => { throw Error("Private window"); });
  assert(shut.trade({ pay: 5 }) && shut.cents === 5, "Without storage it holds until the page closes");
  assert.deepEqual([1, 2, 99, 100, 234].map(money), ["1 cent", "2 cents", "99 cents", "$1.00", "$2.34"]);
});

await check("a round goes from the counter to a door and back", () => {
  const stock = pockets(() => drawer()), round = new Round(stock), year = 1887.4;
  assert(!round.ask(1886.9) && !round.ask(UNTIL) && !round.collect() && !round.deliver(12));
  assert(early(1886.9) && !early(year) && stands(FROM) && !stands(UNTIL));
  const met = [];
  for (let i = 0; i < 40; i++) {
    const to = round.ask(year), [x, y] = to.at;
    met.push(to.id);
    assert(stock.things[0].title === to.to && stock.things[0].lines[0].includes(to.street), "The envelope has the address on it");
    assert(!round.ask(year), "One at a time");
    assert(!round.due(x + 9, y, year, 4.5) && !round.due(x, y, 1889, 4.5) && round.due(x + 2, y, year, 4.5));
    assert.equal(round.deliver(13.5).time, "1:30 pm");
    assert(!round.telegram && round.receipt.lines[0].includes(to.to));
    assert.equal(round.collect(), PAY);
    assert(!round.collect());
  }
  assert.deepEqual([stock.cents, stock.count("delivered")], [80, 40]);
  const n = addresses.length;
  assert.deepEqual(met.slice(0, n), addresses.map((q) => q.id));
  assert.equal(new Set(met.slice(n, 2 * n)).size, n, "Everybody has one before anybody has another");
  assert.notDeepEqual(met.slice(n, 2 * n), met.slice(0, n));
  assert(round.ask(year) && round.back() && stock.empty === false && !round.telegram, "What goes back brings nothing");
});

const { records } = gather("data/later/records/", modelNames());
await check("every address has its house in the model", () => {
  const all = new Map(records.map((q) => [q.id, q])), register = readFileSync("data/register.json", "utf8");
  assert.equal(new Set(addresses.map((q) => q.id)).size, addresses.length);
  for (const q of addresses) {
    const { record, id, from = FROM, until = UNTIL } = q, life = all.get(record);
    if (!life) { assert(register.includes(`"${record}"`), `${id}: ${record} is a building of 1878`); continue; }
    const start = life.start ?? life.built?.[1] ?? 0, end = life.end ?? life.gone?.[0] ?? 9999;
    assert(start <= from && end >= until, `${id}: ${record} stands from ${start} to ${end}`);
    // The place before it lies at its walls.
    const { outline = [] } = life, far = Math.min(...outline.flatMap((x, i) => (i % 2 ? [] : [Math.hypot(x - q.at[0], outline[i + 1] - q.at[1])])));
    assert(!outline.length || far < 32, `${id} is ${far.toFixed(0)} m from ${record}`);
  }
  assert(within(byId("occidental"), 1887.4) && !within(byId("occidental"), 1888.15) && !within(byId("hospital"), 1887.1));
});

const ride = (o, seconds, v = 0) => {
  const b = new Bicycle();
  b.v = v;
  let way = 0;
  for (let t = 0; t < seconds; t += 1 / 60) way += b.step(1 / 60, o);
  return { b, way, v: b.v };
};
await check("the bicycle does what one of 1887 did", () => {
  near(2 * WHEEL, 30 * 0.0254, 1e-9, "Wheels of thirty inches");
  assert(MACHINE > 20 && MACHINE < 25 && RIDER < 60);
  const mph = 2.23694, easy = ride({ pedal: 1 }, 60).v * mph, hard = ride({ pedal: 1, stand: 1 }, 30).v * mph;
  log(`easy ${easy.toFixed(1)} mph, hard ${hard.toFixed(1)} mph, steepest ${(steepest * 100).toFixed(1)}%`);
  assert(easy > 9 && easy < 13 && hard > 14 && hard < 19);
  // Half a mile up Second and Front goes, and the cross streets do not.
  assert(ride({ pedal: 1, slope: 0.04 }, 30).v > 1.5);
  assert(steepest > 0.1 && steepest < 0.12);
  const stuck = ride({ pedal: 1, stand: 1, slope: 0.13 }, 20, 5);
  assert(stuck.b.stalled && stuck.way < 60, `Marion Street stops it: ${stuck.way.toFixed(0)} m, ${stuck.v.toFixed(1)}`);
  // The pedals turn with the wheel, and fast enough they throw off the feet.
  near(TURN, Math.PI * 54 * 0.0254, 1e-9, "The way of one turn");
  const run = ride({ slope: -0.12 }, 12, 2);
  assert(run.b.rests && ride({ slope: -0.12, hold: 1 }, 12, 9.5).v > 9, "Then only the brake is left");
  let b = new Bicycle(), way = 0;
  for (b.v = 5; b.v > 0;) way += b.step(1 / 60, { brake: 1 });
  assert(way > 8 && way < 13, `From eleven miles an hour it stops in ${way.toFixed(1)} m, not in its own length`);
  // At a walk it can be held on Cherry Street. Let go, it runs away, and nothing holds it.
  const both = { hold: 1, brake: 1 };
  assert(ride({ slope: -0.13, ...both }, 15, 2).v <= 0 && ride({ slope: -0.16, ...both }, 15, 9).v > 6.5);
  assert(ride({ slope: -0.05, brake: 1 }, 25, 7).v === 0 && runaway > 0.1 && runaway < 0.14);
  // The legs hold less the faster they go round.
  const slows = (v) => { const [one, two] = [{}, { hold: 1 }].map((o) => ride(o, 0.1, v).v); return one - two; };
  assert(slows(1) > 1.5 * slows(5) && slows(5) > 0 && slows(9.5) === 0);
  // No header on a safety, as its makers say: the brake is far too weak for one.
  assert(header(-0.14) > 0.45 && GRIP < 0.45);
  // Breath goes and comes back.
  assert(ride({ pedal: 1, stand: 1 }, 50).b.short > 0 && ride({}, 60).b.wind === 1);
});
await check("a bend taken too fast", () => {
  const bend = (v, seconds, o = {}) => ride({ turn: 1, pedal: +(v < 5), ...o }, seconds, v).b, slow = bend(3, 4);
  assert(!slow.slid && slow.slip === 0 && slow.rate > 0 && slow.steer > 0 && slow.lean > 0.2 && slow.lean < 0.4);
  // Faster, the tyres give less than the bar asks for, and in the end nothing.
  const seconds = (v) => { const b = new Bicycle(); for (b.v = v; !b.slid && b.time < 5;) b.step(1 / 60, { turn: 1 }); return b.time; };
  assert(seconds(4) === seconds(3) && seconds(8) < seconds(6) && seconds(6) < 2, `${seconds(8)}, ${seconds(6)}`);
  const b = bend(7, 1);
  assert(b.slip > 0 && !b.slid && Math.abs(b.v * b.rate) <= GRIP * 9.81 + 1e-9, "It drifts to the outside");
  for (let i = 0; i < 60; i++) b.step(1 / 60, {});
  assert(b.slip === 0 && !b.slid && Math.abs(b.lean) < 0.1, "It can be caught");
  // What the brake takes is not there for the bend.
  const [free, braked] = [0, 1].map((brake) => { const q = new Bicycle(); Object.assign(q, { v: 6, bar: 1, spoon: brake }); q.step(1 / 60, { turn: 1, brake }); return q.rate; });
  assert(braked < free - 0.01, `${braked}, ${free}`);
});
await check("in the air", () => {
  const over = (v, street) => {
    const b = new Bicycle(), way = { gap: 0, long: 0, hit: 0 };
    b.v = v;
    b.stand(street(0), street(BASE));
    for (let s = 0; s < 14 && b.time < 6;) {
      const gone = b.step(1 / 100, {});
      s += gone;
      way.hit = Math.max(way.hit, b.roll(b.rear, 1 / 100, street(s), gone), b.roll(b.front, 1 / 100, street(s + BASE), gone));
      way.gap = Math.max(way.gap, b.rear.z - street(s));
      if (b.flying) way.long += gone;
      assert(b.rear.z >= street(s) - 1e-9 && b.front.z >= street(s + BASE) - 1e-9, "Never under the street");
    }
    return way;
  };
  const level = over(6, () => 0), crest = (v) => over(v, (s) => -0.14 * Math.max(0, s - 4)), drop = (h) => over(4, (s) => (s > 4 ? -h : 0));
  assert(level.gap === 0 && level.hit === 0 && over(9, (s) => 0.14 * Math.max(0, s - 4)).gap < 1e-9, "It stays down on the level and at the foot of a hill");
  assert(crest(2).long === 0 && crest(8).long > 0.3 && crest(12).long > 1.7 * crest(8).long, "Over a crest it flies, and farther the faster");
  assert(crest(8).gap > 0.02 && crest(8).gap < 0.1);
  near(drop(0.4).hit, Math.sqrt(2 * 9.81 * 0.4), 0.25, "It falls like anything else");
  assert(drop(0.2).hit < THUD && drop(1).hit > THUD);
  // A ramp throws it up.
  assert(over(8, (s) => (s < 6 ? 0.12 * s : 0)).long > 2);
  // Nothing holds the street from up there.
  const b = new Bicycle();
  b.v = 6;
  b.rear.air = b.front.air = 1;
  b.step(0.5, { turn: 1, brake: 1, hold: 1, slope: -0.2 });
  assert(b.flying && b.rate === 0 && b.v > 5.9 && b.v < 6);
  assert(edge(0.05, 5) > 4 && edge(0.25, 2) === 0 && edge(0.25, 5) === null && edge(-0.8, 5) === 5);
});

await check("the model has the sizes of the catalogue", () => {
  const scene = new T.Scene(), model = bicycleModel(scene), size = () => new T.Box3().setFromObject(model.group, true);
  model.put({ x: 0, y: 0, yaw: 0, rear: 0, front: 0 });
  let corners = 0;
  model.group.traverse((q) => { corners += q.geometry?.attributes.position.count ?? 0; });
  log(`${corners / 3} triangles`);
  assert(corners / 3 < 22000);
  const { min, max } = size();
  near(min.y, 0, 0.004, "It stands on the ground");
  near(max.x - min.x, BASE + 2 * WHEEL, 0.05, "Its length");
  assert(max.y > 1.08 && max.y < 1.2 && max.z - min.z > 0.5 && max.z - min.z < 0.75);
  // Turned to the north, on a hill, and on its side.
  model.put({ x: 5, y: 7, yaw: Math.PI / 2, rear: 2, front: 2.1, turn: 0.4, gone: 3 });
  near(size().max.z, -7 + WHEEL, 0.07, "The rear wheel stays where it is");
  assert(size().min.z < -7 - BASE - 0.3);
  model.put({ x: 0, y: 0, yaw: 0, rear: 0, front: 0, lean: 1.35 });
  assert(size().min.z < -0.9 && size().max.y < 0.65, "It leans to the left");
});

// ------------------------------------------------------------------ The streets
const clock = { now: 1887.4 }, { streets, later } = await laterTown(clock, ({ at, outline, start, built, gone }) => {
  const p = at ?? outline;
  return p && p[0] > -650 && p[0] < 850 && p[1] > -860 && p[1] < 260 && (start ?? built?.[0] ?? 0) < 1888 && (gone?.[1] ?? 9999) > 1887;
});
await check("every door can be reached on foot from the office", () => {
  const world = exchangeFloors({ x: 0, y: 0, z: 0 }).extend(later.extend(streets)), step = 1.5;
  for (const year of [1887.4, 1888.09]) {
    clock.now = year;
    let looked = 0;
    for (const q of addresses.filter((q) => within(q, year))) {
      // Always on from the place that is nearest to the door, in a list with a row for each metre.
      const [x0, y0] = outside(8, 4.25), far = (i, j) => Math.hypot(x0 + i * step - q.at[0], y0 + j * step - q.at[1]), rows = [], seen = new Set(["0,0"]);
      const put = (i, j) => (rows[Math.floor(far(i, j))] ??= []).push([i, j]);
      let there = false;
      for (put(0, 0); !there;) {
        const row = rows.find((r) => r?.length);
        if (!row) break;
        const [i, j] = row.pop(), x = x0 + i * step, y = y0 + j * step;
        looked++;
        there = far(i, j) < 4;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const key = `${i + a},${j + b}`;
          if (seen.has(key) || !world.clear(x, y, x + a * step, y + b * step)) continue;
          seen.add(key);
          put(i + a, j + b);
        }
      }
      assert(there, `${year}: no way to ${q.id}`);
    }
    log(`${year}: ${looked} places`);
  }
  clock.now = 1887.4;
});
await check("an errand through the streets, with a bicycle", async () => {
  const nodes = {}, make = () => {
    const q = { hidden: true, textContent: "", style: {}, children: [], dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, append(...c) { q.children.push(...c); }, replaceChildren(...c) { q.children = c; }, setAttribute() {}, blur() {}, click() {}, closest: () => null };
    return q;
  };
  nodes.errand = make();
  nodes.errand.children = [make(), make(), make()];
  const main = make();
  Object.assign(document, { getElementById: (id) => (nodes[id] ??= make()), querySelector: (s) => (s === "main" ? main : null) });
  document.createElement = make;
  globalThis.HTMLElement = class {};
  const { messenger } = await import("../src/telegraph/messenger.js");
  when.set(1887.4);
  const [x0, y0] = outside(...COUNTER.at), pose = { x: x0, y: y0, z: -43.2, yaw: Math.PI, pitch: 0, photo: null }, world = exchangeFloors(pose).extend(later.extend(streets));
  const viewer = { scene: new T.Scene(), terrain: {} }, stock = pockets(() => drawer());
  const place = messenger({ viewer, terrain: () => world, pose, reducedMotion: { matches: false }, stock, api: { invalidate() {}, changed() {}, still() {}, fly() {}, zoom() {}, spot() {}, rotate(yaw, pitch) { Object.assign(pose, { yaw, pitch }); } } });
  let now = 0;
  const run = (seconds, dt = 1 / 30) => { for (let t = 0; t < seconds; t += dt) place.step(dt, (now += dt * 1000)); };
  const offered = () => (nodes.aboard?.hidden === false ? nodes.aboard.children[0].textContent : ""), press = () => { nodes.aboard.onclick(); run(1); };
  const key = (k, down) => place.key({ key: k, target: {}, preventDefault() {} }, down);
  run(0.3);
  assert.equal(offered(), "Ask for a telegram");
  press();
  assert.equal(place.work.goal.id, "frye");
  assert.equal(offered(), "", "It does not offer at once to take it back");
  assert(!nodes.errand.hidden && nodes.errand.children[1].textContent === "George F. Frye");
  // Out at the door, and to the bicycle at the wall.
  const walk = (x, y) => { Object.assign(pose, { x, y, z: world.height(x, y) }); run(0.5); };
  const [bx, by] = RACK.at;
  assert(world.valid(bx, by) && world.valid(bx, by + BASE), "There is room for it at the wall");
  walk(bx + 1, by);
  assert.equal(offered(), "Take the bicycle");
  press();
  assert.equal(place.hold, "led");
  pose.yaw = Math.PI / 2;
  walk(bx + 3.5, by - 2);
  assert(Math.hypot(place.bike.x - pose.x, place.bike.y - pose.y) < 1, "It comes along");
  // Rides along the corners to a place, as somebody would who holds back on the hills.
  const corners = Object.fromEntries(JSON.parse(readFileSync("public/survey/corners.json")).map((q) => [q.name, q.at]));
  const drive = (points, last) => {
    press();
    assert.equal(place.hold, "riding");
    let far = 0, t = 0, top = 0, note = "";
    const down = new Set(), set = (k, on) => { if (on !== down.has(k)) { on ? down.add(k) : down.delete(k); key(k, on); } };
    for (const [i, [x, y]] of points.entries()) {
      const end = i === points.length - 1;
      for (;;) {
        const { bike, machine } = place, d = Math.hypot(x - bike.x, y - bike.y);
        if (d < (end ? last : 5)) break;
        const off = Math.atan2(Math.sin(Math.atan2(y - bike.y, x - bike.x) - bike.yaw), Math.cos(Math.atan2(y - bike.y, x - bike.x) - bike.yaw)), aim = Math.min(machine.rear.slope < -0.05 ? 2 : 4.6, 1.4 + d * 0.18, Math.abs(off) > 0.3 ? 2 : 9);
        set("a", off > 0.06), set("d", off < -0.06);
        set("w", machine.v < aim), set("shift", machine.v < aim - 1), set("s", machine.v > aim + 0.3), set(" ", machine.v > aim + 0.6);
        const was = [bike.x, bike.y];
        run(1 / 30);
        far += Math.hypot(bike.x - was[0], bike.y - was[1]);
        top = Math.max(top, machine.v);
        t += 1 / 30;
        if (nodes.cabWreck?.hidden === false) note = nodes.cabWreck.children[0].textContent;
        if (note || t > 300) assert.fail(`${note || "Stuck"} at ${bike.x.toFixed(1)}, ${bike.y.toFixed(1)}, ${machine.v.toFixed(1)} m/s, on the way to ${x.toFixed(0)}, ${y.toFixed(0)}`);
      }
    }
    for (const k of [...down]) set(k, false);
    set(" ", true);
    run(3);
    set(" ", false);
    assert.equal(place.machine.v, 0);
    log(`${far.toFixed(0)} m in ${t.toFixed(0)} s, at most ${top.toFixed(1)} m/s`);
    return far;
  };
  // Down Cherry Street, where it falls 13%, and along Front, past the wagon that stands in it.
  const [a, b, c] = ["Second & Cherry", "Front & Cherry", "Front & Marion"].map((name) => corners[name]), along = (d, out) => { const n = Math.hypot(c[0] - b[0], c[1] - b[1]), [u, v] = [(c[0] - b[0]) / n, (c[1] - b[1]) / n]; return [b[0] + u * d - v * out, b[1] + v * d + u * out]; };
  const way = drive([a, b, along(75, 4), along(105, 4), [-312, -314]], 3);
  assert(way > 280 && way < 380, `${way.toFixed(0)} m`);
  key("e", true);
  run(1);
  assert.equal(place.hold, "led");
  assert.equal(pose.roll, 0);
  // A step by foot does not take it out of one's hands.
  place.leave(true);
  assert.equal(place.hold, "led");
  walk(-306, -305);
  assert(Math.hypot(place.bike.x - pose.x, place.bike.y - pose.y) < 1);
  assert.equal(offered(), "Deliver the telegram for George F. Frye");
  press();
  assert(stock.find("receipt") && !stock.find("telegram"));
  key("b", true);
  assert.equal(place.hold, "none");
  assert(viewer.terrain.vehicles(place.bike.x + 0.5 * Math.cos(place.bike.yaw), place.bike.y + 0.5 * Math.sin(place.bike.yaw)), "Nobody walks through it");
  // And back to the counter, where it waits outside.
  run(9);
  press();
  assert.equal(place.hold, "led");
  walk(x0 + 6, y0);
  walk(x0, y0);
  assert.equal(place.hold, "none", "The bicycle stays in the street");
  pose.z = -43.2;
  run(1);
  assert.equal(offered(), "Hand in the signed sheet");
  press();
  assert.deepEqual([stock.cents, stock.things.length], [PAY, 0]);
  run(1);
  assert.equal(offered(), "Ask for a telegram");
  // At another date there is no bicycle and no errand.
  when.set(1889);
  run(1);
  assert(!place.model.group.visible && offered() === "" && place.hold === "none");
});
finish("Telegrams");
