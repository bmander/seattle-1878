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
import { join, whipple } from "../src/telegraph/balance.js";
import { angle, barGrip, effort, reach } from "../src/telegraph/barGrip.js";
import { Bicycle, blocks, ease, header, runaway, steepest, torque } from "../src/telegraph/bicycle.js";
import { bicycleModel } from "../src/telegraph/bicycleModel.js";
import { bicycleAt, bicycleOf } from "../src/telegraph/bicycles.js";
import { rack } from "../src/telegraph/leaning.js";
import { Round } from "../src/telegraph/round.js";
import { COUNTER, early, FROM, PAY, stands, UNTIL } from "../src/telegraph/telegraphPlan.js";
import { dayOf, when } from "../src/time.js";
import { check, finish, log, near } from "./kit/check.mjs";
import { Guide, needed } from "../src/telegraph/guide.js";
import { cyclist, follower } from "./kit/cyclist.mjs";
import { laterTown } from "./kit/later.mjs";
import { make, nodes, page, visit } from "./kit/messenger.mjs";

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

// The machine of the messenger. check-bicycles.mjs has the others.
const safety = bicycleOf("safety"), { balance, base: BASE, grip: GRIP, turn: TURN, wheels: [{ r: WHEEL }] } = safety;
// Rides straight on with a rider who is quicker than any person, for what goes along the street.
const cruise = ease(4.9); // what keeps it at its easy pace
const start = (v, more) => Object.assign(new Bicycle(), { v, foot: v > 1.6 ? 0 : 1 }, more);
const ride = (o, seconds, v = 0) => {
  const b = start(v), hand = cyclist({ late: 0, lag: 0.02 });
  let way = 0, yaw = 0;
  for (let t = 0; t < seconds; t += 1 / 60) { way += b.step(1 / 60, { bar: angle(hand(b, -yaw, 1 / 60)), ...o, push: typeof o.push === "function" ? o.push(b.v) : o.push }); yaw += b.rate / 60; }
  assert(!b.over, `It fell at ${b.time.toFixed(1)} s and ${b.v.toFixed(1)} m/s`);
  return { b, way, v: b.v };
};
await check("the bicycle does what one of 1887 did", () => {
  near(2 * WHEEL, 30 * 0.0254, 1e-9, "Wheels of thirty inches");
  assert(balance.mass - safety.boy.m > 20 && balance.mass - safety.boy.m < 25 && safety.boy.m < 60);
  const mph = 2.23694, easy = ride({ push: ease }, 60).v * mph, hard = ride({ push: 1 }, 30).v * mph;
  log(`easy ${easy.toFixed(1)} mph, hard ${hard.toFixed(1)} mph, steepest ${(steepest(safety) * 100).toFixed(1)}%, at most ${torque(safety).toFixed(0)} N m`);
  assert(easy > 9 && easy < 13 && hard > 14 && hard < 19);
  assert(ride({ push: cruise / 2 }, 60).v < ride({ push: cruise }, 60).v - 1, "Half the torque is half the push");
  // Half a mile up Second and Front goes, and the cross streets do not.
  assert(ride({ push: ease, slope: 0.03 }, 30).v > 1.5);
  assert(steepest(safety) > 0.1 && steepest(safety) < 0.12);
  const stuck = ride({ push: 1, slope: 0.17 }, 20, 5);
  assert(stuck.v < 0.4 && stuck.b.foot && stuck.way < 60, `Marion Street stops it: ${stuck.way.toFixed(0)} m, ${stuck.v.toFixed(1)}`);
  // The pedals turn with the wheel, and fast enough they throw off the feet.
  near(TURN, Math.PI * 54 * 0.0254, 1e-9, "The way of one turn");
  assert(ride({ slope: -0.12 }, 12, 2).b.rests && ride({ slope: -0.12, push: -1 }, 12, 9.5).v > 9, "Then only the brake is left");
  let b = ride({ brake: 1 }, 8, 5);
  assert(b.v === 0 && b.way > 8 && b.way < 13, `From eleven miles an hour it stops in ${b.way.toFixed(1)} m, not in its own length`);
  // At a walk it can be held on a street of 13%. Let go, it runs away, and nothing holds it.
  const both = { push: -1, brake: 1 };
  assert(ride({ slope: -0.13, ...both }, 15, 2).v <= 0.5 && ride({ slope: -0.16, ...both }, 15, 9).v > 6.5);
  assert(ride({ slope: -0.05, brake: 1 }, 25, 7).v === 0 && runaway(safety) > 0.1 && runaway(safety) < 0.14);
  // The legs hold less the faster they go round, and as much as they are asked to.
  const slows = (v, push = -1) => { const [one, two] = [0, push].map((push) => ride({ push }, 0.1, v).v); return one - two; };
  assert(slows(2) > 1.3 * slows(5) && slows(5) > 0 && slows(9.5) === 0);
  near(slows(3, -0.5) / slows(3), 0.5, 0.02, "Half the torque");
  // No header on a safety, as its makers say: the brake is far too weak for one.
  assert(header(safety) > 0.55 && GRIP < 0.45);
  // Breath goes and comes back.
  assert(ride({ push: 1 }, 53).b.short > 0 && ride({}, 60).b.wind === 1);
});

await check("the balance is that of the published equations", () => {
  // The bicycle of the paper, table 1, and its matrices, equation 6.1.
  const paper = whipple({ base: 1.02, trail: 0.08, tilt: Math.PI / 10, rear: { r: 0.3, m: 2, xx: 0.0603, yy: 0.12 }, front: { r: 0.35, m: 3, xx: 0.1405, yy: 0.28 }, body: { x: 0.3, z: -0.9, m: 85, xx: 9.2, zz: 2.8, xz: 2.4 }, fork: { x: 0.9, z: -0.7, m: 4, xx: 0.05892, zz: 0.00708, xz: -0.00756 } });
  const same = (a, b, name) => a.flat().forEach((x, i) => near(x, b.flat()[i], 1e-10, name));
  same(paper.M, [[80.81722, 2.31941332208709], [2.31941332208709, 0.29784188199686]], "M");
  same(paper.C, [[0, 33.86641391492494], [-0.85035641456978, 1.68540397397560]], "C1");
  same(paper.K0, [[-80.95, -2.59951685249872], [-2.59951685249872, -0.80329488458618]], "K0");
  same(paper.K2, [[0, 76.59734589573222], [0, 2.65431523794604]], "K2");
  // Two bodies as one, however they are put together.
  const [p, q, w] = [{ m: 3, x: 1, z: -1, xx: 1, zz: 2, xz: 0.5 }, { m: 5, x: 0, z: -2, xx: 2, zz: 1, xz: 0 }, { m: 2, x: 0.5, z: 0, xx: 0, zz: 0, xz: 0 }], [e, f] = [join(p, q, w), join(join(q, w), p)];
  for (const k of Object.keys(e)) near(e[k], f[k], 1e-12, k);
  assert(balance.x > 0.3 && balance.x < 0.45 && balance.z < -0.9 && balance.z > -1.1);
});
await check("it has to be ridden", () => {
  const go = (v, seconds, o, more) => { const b = start(v, more), way = []; for (let t = 0; t < seconds && !b.over; t += 1 / 60) { b.step(1 / 60, { push: cruise * (v / 4.9), ...o }); way.push(b.lean); } return { b, way }; };
  // Whoever turns the bar to the left falls to the right.
  for (const v of [3, 5, 8]) for (const e of [-1, 1]) {
    const { b, way } = go(v, 0.5, { bar: 0.05 * e });
    assert(b.lean * e < -0.02 && way[5] * e < 0, `At ${v} m/s it leans to ${b.lean.toFixed(3)}`);
  }
  assert(go(5, 9, { bar: 0.05 }).b.over && go(3, 20, { bar: 0 }, { lean: 0.03 }).b.over, "A bar held still ends in the street");
  // A bend to the left, for somebody without any delay: first the bar to the right.
  const b = start(5), hand = cyclist({ late: 0, lag: 0.02, gain: 2 }), bars = [];
  let yaw = 0;
  for (let t = 0; t < 6; t += 1 / 60) { b.step(1 / 60, { push: cruise, bar: angle(hand(b, 1 - yaw, 1 / 60)) }); bars.push([b.steer, b.lean]); yaw += b.rate / 60; }
  assert(bars.slice(0, 12).every(([s]) => s <= 0) && Math.min(...bars.slice(0, 20).map(([s]) => s)) < -0.01 && Math.max(...bars.map(([, l]) => l)) > 0.08, "It starts with a turn to the other side");
  near(yaw, 1, 0.15, "And ends in the new direction");
  // Without a rider it goes on for a while at a good pace, and falls when it has become slow.
  const alone = (v) => { const b = start(v); b.abandon(-1); while (!b.over && b.time < 90) b.step(1 / 60, {}); return b; };
  const [quick, tame] = [alone(5), alone(1.5)];
  log(`alone ${quick.gone.toFixed(0)} m from 5 m/s, and ${tame.gone.toFixed(1)} m from 1.5 m/s`);
  assert(quick.over && quick.gone > 15 && tame.over && tame.gone < 8);
  assert(!quick.foot && !quick.ridden, "Nobody puts a foot down");
  // At a walk a foot is on the street, and holds it.
  const slow = start(0);
  for (let t = 0; t < 5; t += 1 / 60) slow.step(1 / 60, { bar: 0.3 });
  assert(slow.foot === 1 && slow.lean > 0.05 && slow.lean < 0.09 && slow.v === 0);
  const off = start(0);
  for (let t = 0; t < 4 && off.foot; t += 1 / 60) off.step(1 / 60, { push: 0.5, bar: 0 });
  assert(!off.foot && off.time < 3 && Math.abs(off.lean) < 0.03);
  // Astride with both feet down it stays where it is, on a hill too, and the bar can be turned.
  const astride = start(0);
  for (let t = 0; t < 2; t += 1 / 60) astride.step(1 / 60, { stands: true, bar: 0.2, slope: -0.1 });
  assert(astride.v === 0 && astride.gone === 0);
  near(astride.steer, 0.2, 0.05, "The bar");
  // With the feet he walks it about, a step at a time, and awkwardly.
  const walked = (o, seconds = 5) => { const b = start(0), feet = new Set(), paces = []; let yaw = 0; for (let t = 0; t < seconds; t += 1 / 60) { const way = b.step(1 / 60, { stands: true, ...o }); yaw += way ? b.rate / 60 : b.pivot / 60; feet.add(b.foot); paces.push(b.v); } return { b, yaw, feet, paces: paces.slice(60) }; };
  const ahead = walked({ go: 1 }), back = walked({ go: -1 });
  assert(ahead.b.gone > 1.5 && ahead.b.gone < 3 && back.b.gone < -1 && -back.b.gone < ahead.b.gone, `${ahead.b.gone} and ${back.b.gone}`);
  assert(ahead.feet.size === 2 && Math.max(...ahead.paces) > 2 * Math.min(...ahead.paces) && Math.abs(ahead.yaw) < 0.05, "One foot, and then the other");
  assert(walked({ go: 1, slope: 0.15 }).b.gone < 0.7 * ahead.b.gone && walked({ go: 1, brake: 1 }).b.gone === 0);
  // A is to the left on the spot, ahead and back, where the bar goes to the other side.
  for (const go of [0, 1, -1]) {
    const left = walked({ go, turn: 1 }), right = walked({ go, turn: -1 });
    assert(left.yaw > 0.5 && right.yaw < -0.5 && Math.sign(left.b.steer) === (go || 1), `${go}: ${left.yaw}, ${right.yaw}`);
    if (!go) assert.equal(left.b.gone, 0);
    for (let t = 0; t < 1; t += 1 / 60) left.b.step(1 / 60, { stands: true });
    assert(left.b.v === 0 && left.b.pivot === 0 && Math.abs(left.b.steer) < 0.05, "And it stands again");
  }
  const turned = walked({ turn: 1 }, 0.3).b;
  assert(turned.pivot > 0);
  turned.begin(0, 0);
  assert.equal(turned.pivot, 0, "The ride does not begin with a turn on the spot");
  // Then a push brings it to a pace at which the feet are up, and less of one up a hill.
  const begun = (slope, push = 0) => { const b = start(0); b.begin(push, slope); for (let t = 0; t < 0.5; t += 1 / 60) b.step(1 / 60, { slope, push, bar: 0 }); return b; };
  assert(begun(0).v > 1.6 && !begun(0).foot && begun(0.1).v < 1.2 && begun(0.1).foot && begun(0, -1).v <= 0);
});
await check("a person can ride it", () => {
  // With the delay of eyes and hands, from a stand, straight on and then round two corners.
  const tries = [];
  for (const v of [3, 4, 5, 6.5]) for (const late of [0.15, 0.2, 0.25]) {
    const b = new Bicycle(), hand = cyclist({ late });
    let yaw = 0;
    for (let t = 0; t < 40 && !b.over; t += 1 / 60) {
      b.step(1 / 60, { push: Math.max(-1, Math.min(1, (v - b.v) * 0.8)), bar: angle(hand(b, (t > 26 ? 0 : t > 12 ? 1.3 : 0) - yaw, 1 / 60)) });
      yaw += b.rate / 60;
    }
    tries.push([v, late, b.over ? b.time : 0, yaw]);
  }
  const bad = tries.filter(([, , fell, yaw]) => fell || Math.abs(yaw) > 0.4);
  log(`${tries.length - bad.length} of ${tries.length} rides: ${bad.map((q) => q.map((x) => x.toFixed(2)).join("/")).join(" ")}`);
  assert(!bad.some(([, late]) => late <= 0.2), JSON.stringify(bad));
  // One who does nothing with the bar does not come far, and neither does one who is slow.
  const lost = new Bicycle(), slow = cyclist({ late: 0.5 });
  for (let t = 0; t < 40 && !lost.over; t += 1 / 60) lost.step(1 / 60, { push: cruise, bar: angle(slow(lost, 0, 1 / 60)) });
  assert(lost.over);
});
await check("whoever follows the dot stays up, late as they are", () => {
  const follow = ({ bends = true, ...o }) => { const { b, yaw, late } = follower({ ...o, bend: (t) => (bends ? (t > 6 && t < 9) - (t > 13 && t < 16) : 0) }); return { up: !b.over, yaw, late }; };
  const rides = (o) => [1, 2, 3, 4, 5, 6].map((seed) => follow({ ...o, seed })), up = (o) => rides(o).filter((r) => r.up).length;
  assert.equal(up({ help: 0.35 }), 6);
  assert.equal(up({ help: 0.35, share: 1.3 }) + up({ help: 0.35, share: 0.7, late: 0.3 }), 12, "Too much, or not enough");
  // The guide begins with a guess of how late one is, and finds it out.
  for (const late of [0.25, 0.65]) for (const r of rides({ help: 0.35, late })) assert(r.up && Math.abs(r.late - late - 0.08) < 0.17, `${late}: ${r.late}`);
  assert.equal(up({ help: 0.35, share: 0, bends: false }), 0, "But one has to do something");
  assert.equal(up({ help: 1, share: 0 }), 6, "Unless the help does it all");
  assert(up({ help: 0, late: 0.25, bends: false }) >= 5, "By hand alone, for somebody quick");
  assert(rides({ help: 0.35 }).every((r) => r.yaw > 0.6), "The dot leads round the bend that was asked for");
});
await check("from the bare bar to a hand that only says where to go", () => {
  // Rides with a hand that stays where it is from the fourth second on, and says how it went.
  const go = (help, px, { push = () => 0, slope = 0, seconds = 14, v = null } = {}) => {
    const b = new Bicycle(), g = new Guide(b), dt = 1 / 30, paces = [];
    let yaw = 0;
    b.gone = 411;
    b.begin(0, 0);
    for (let t = 0; t < seconds && !b.over; t += dt) {
      const hand = t > 4 ? angle(px) : 0;
      g.look(dt, { hand, help, push: push(t), slope });
      const feet = v === null ? g.feet(push(t), 0, help, slope) : { push: Math.max(-1, Math.min(1, (v - b.v) * 0.8)) };
      for (let i = 0; i < 2; i++) { b.step(dt / 2, { slope, bar: g.bar(hand, help), ...feet }); if (t > 8) yaw += (b.rate * dt) / 2 / (seconds - 8); }
      paces.push(b.v);
    }
    return { b, yaw, at: (t) => paces[Math.round(t / dt)] };
  };
  // Without help nothing comes between.
  const bare = new Guide(start(4));
  bare.look(1 / 30, { hand: 0.3, push: 0.4 });
  assert.equal(bare.bar(0.3, 0), 0.3);
  assert.deepEqual(bare.feet(0.4, 1, 0, 0.1), { push: 0.4, brake: 1 });
  // To the left is to the left, and about as much, for as long as it stays up by itself.
  const bends = [0.55, 0.7, 0.85, 1].map((help) => go(help, 60, { v: 4 }));
  assert(bends.every(({ b, yaw }) => !b.over && yaw > 0.25 && yaw < 0.45), bends.map((q) => q.yaw.toFixed(2)).join());
  assert(go(1, -60, { v: 4 }).yaw < -0.25 && Math.abs(go(1, 0, { v: 4 }).yaw) < 0.05);
  // With all the help one cannot throw it over, and with less one can.
  for (const v of [2.5, 4, 6]) for (const px of [-400, 400]) assert(!go(1, px, { v }).b.over, `${v} m/s, ${px}`);
  assert(go(0.6, 400, { v: 4 }).b.over);
  // Up is faster, the middle keeps the pace, up a hill and down it, and down is slower until it stands.
  const ride = go(1, 0, { seconds: 24, push: (t) => (t > 6 && t < 9 ? 1 : t > 15 ? -1 : 0) });
  near(ride.at(6), 3, 0.3, "Pace at first");
  assert(ride.at(9) > 4.2 && Math.abs(ride.at(14.5) - ride.at(10.5)) < 0.5 && ride.at(23) === 0, [6, 9, 10.5, 14.5, 23].map((t) => ride.at(t).toFixed(1)).join());
  for (const slope of [0.05, -0.08]) near(go(1, 0, { slope }).at(13.5), 3, 0.8, `Pace at ${slope}`);
  assert.deepEqual([needed(0), needed(0.35), needed(0.6), needed(1)], [1, 1, 0, 0]);
});
// A cross with its middle at 500, 450, and a pointer over it.
function pointer() {
  const ears = {}, canvas = { style: {}, addEventListener(type, f) { (ears[type] ??= []).push(f); }, setPointerCapture() {} };
  const [button] = (nodes.barGrip = Object.assign(make(), { children: [make(), make(), make()] })).children;
  const event = (x, y, more) => ({ pointerId: 1, pointerType: "mouse", button: 0, clientX: x, clientY: y, target: canvas, stopImmediatePropagation() {}, preventDefault() {}, ...more });
  return {
    canvas,
    onButton: (type, x, y, more) => button["onpointer" + type]?.(event(x, y, more)),
    onPicture: (type, x, y, more) => { for (const f of ears["pointer" + type] ?? []) f(event(x, y, more)); },
    move: (x, y, more) => { for (const f of page.pointermove) f(event(x, y, more)); },
  };
}
await check("a hand on the screen", () => {
  for (const a of [-0.8, -0.1, 0, 0.004, 0.3, 0.9]) near(angle(reach(a)), a, 1e-9, "There and back");
  assert(angle(100) > 0.15 && angle(100) < 0.25 && angle(1) < 0.002);
  assert.deepEqual([effort(0), effort(7), effort(150), effort(-400)], [0, 0, 1, -1]);
  near(effort(79), 0.5, 1e-9, "Half way up is half the torque");
  let begun = 0;
  const p = pointer(), grip = barGrip({ canvas: p.canvas, go: () => begun++, stir() {} }), phase = () => nodes.barGrip.dataset.phase;
  p.move(600, 300);
  assert(grip.bar() === null && grip.push() === 0 && nodes.barGrip.hidden, "Nothing before one is astride");
  grip.offer();
  p.move(600, 300);
  assert(phase() === "ready" && grip.bar() === null && !nodes.barGrip.hidden, "The pointer alone does not begin");
  // Pressed, dragged, and let go where the ride is to begin.
  p.onButton("down", 505, 455);
  p.onButton("move", 400, 371);
  assert(phase() === "armed" && grip.push() === 0 && !begun, "The feet are still down");
  near(grip.bar(), angle(100), 1e-9, "But the bar turns");
  p.onButton("up", 400, 371);
  assert(phase() === "live" && begun === 1 && grip.live);
  near(grip.push(), 0.5, 1e-9, "The torque from the first moment");
  p.onButton("lostpointercapture", 400, 371);
  p.move(550, 600);
  assert(grip.bar() === angle(-50) && grip.push() === -1, "Without a button");
  // The dot goes beside it, and tells when it is within.
  const dot = nodes.barGrip.children[2];
  assert(dot.hidden);
  grip.mark(angle(-50));
  assert(!dot.hidden && dot.style.transform.startsWith("translate(50") && nodes.barGrip.dataset.on === true);
  grip.mark(angle(90));
  assert(nodes.barGrip.dataset.on === false);
  // A finger moves the ring as far as it goes itself, from wherever it is put.
  const touch = { pointerType: "touch", pointerId: 7 };
  p.move(10, 10, touch);
  assert.equal(grip.bar(), angle(-50));
  p.onPicture("down", 200, 800, touch);
  p.move(180, 650, touch);
  assert(grip.bar() === angle(-30) && grip.push() === 0);
  p.onPicture("up", 180, 650, touch);
  p.move(0, 0, touch);
  assert.equal(grip.bar(), angle(-30), "It stays there");
  grip.let();
  assert(nodes.barGrip.hidden && dot.hidden && grip.bar() === null && !grip.live);
  // Whoever is interrupted has the button again.
  grip.offer();
  p.onButton("down", 500, 450);
  p.onButton("cancel", 500, 450);
  assert(phase() === "ready" && begun === 1);
});
await check("a bend taken too fast", () => {
  // Leaned well and with the bar to suit, at two paces: one within what the tyres hold.
  const bend = (v, lean, o = {}) => { const b = start(v, { lean, steer: Math.atan((9.81 * Math.tan(lean)) / (v * v * balance.bend)) }), bar = b.steer; for (let i = 0; i < 6; i++) b.step(1 / 60, { bar, ...o }); return b; };
  const [good, bad] = [bend(5, 0.25), bend(5, 0.42)];
  assert(!good.slides && good.rate > 0 && bad.slides && Math.abs(bad.v * bad.rate) < GRIP * 9.81, "The tyres let go");
  assert(bad.lean - 0.42 > good.lean - 0.25 + 0.005, "And it goes down");
  // What the brake takes is not there for the bend.
  const lets = (brake) => { for (let steer = 0.05; steer < 0.4; steer += 0.001) { const b = start(6, { steer, spoon: brake }); b.step(1 / 250, { bar: steer, brake }); if (b.slides) return steer; } };
  assert(lets(1) < lets(0) - 0.002, `${lets(1)}, ${lets(0)}`);
  let b = bend(5, 0.42);
  while (!b.over && b.time < 5) b.step(1 / 60, { bar: b.steer });
  assert(b.over && b.slides);
});
// Somebody who comes along a street of a given shape, held upright, unless lean is given. The guide moves his weight.
function along(street, { id = "safety", v = 5, lean = null, dt = 1 / 100, metres = 20, seconds = 6, skill = true, high = 0 } = {}) {
  const kind = bicycleOf(id), b = Object.assign(new Bicycle(kind), { v, foot: 0 }), g = new Guide(b), { base } = kind, way = { b, gap: 0, long: 0, hit: 0, most: 0, dip: 0, least: 0 };
  b.stand(street(0) + high, street(base) + high);
  if (lean) b.lean = lean;
  for (let s = 0; s < metres && b.time < seconds && !b.over;) {
    if (lean === null) b.lean = b.tips = b.steer = b.turns = 0;
    const far = 0.3 + 0.25 * b.v, front = street(s + base), slope = Math.max(-0.4, Math.min(0.4, (street(s + base) - street(s)) / base)), gone = b.step(dt, { bar: g.bar(0, 1), slope });
    if (b.over) break;
    s += gone;
    way.hit = Math.max(way.hit, b.ride(dt, street(s), street(s + base), gone, skill ? g.weight(0, 1, slope, street(s + base + far) - front - slope * far) : 0));
    way.gap = Math.max(way.gap, b.rear.z - street(s));
    way.most = Math.max(way.most, b.rear.most, b.front.most);
    way.dip = Math.max(way.dip, b.dip);
    way.least = Math.min(way.least, b.pitch);
    if (b.flying) way.long += gone;
    assert(b.rear.z >= b.rear.under - 1e-9 && b.front.z >= b.front.under - 1e-9, "Never under the street");
    way.s = s;
  }
  return way;
}
const drop = (h) => (s) => (s > 4 ? -h : 0);
await check("in the air", () => {
  const level = along(() => 0), crest = (v) => along((s) => -0.14 * Math.max(0, s - 4), { v, metres: 14, skill: false });
  assert(level.gap < 1e-6 && level.hit === 0 && level.long === 0 && Math.abs(level.b.dip) < 1e-6 && Math.abs(level.b.press) < 1e-6, "It stays down on the level, and at rest");
  assert(crest(2).long === 0 && crest(12).long > 0.3 && crest(12).long > crest(8).long, "Over a crest it flies, and farther the faster");
  // Free fall is free fall: he and the machine lose no more and no less than the earth takes, and what turns goes on turning.
  const b = Object.assign(new Bicycle(), { v: 8, foot: 0 }), { m, rider, all } = b.body, moves = () => (m * b.rises + rider * b.boys) / all;
  b.stand(100, 100);
  Object.assign(b, { rises: 3, boys: 3 });
  for (let i = 0; i < 60; i++) b.ride(1 / 60, -900, -900, 0.1);
  near(moves(), 3 - 9.81, 1e-6, "The weight");
  assert(b.flying && b.dip < 0, "And his legs grow long");
  // A ramp throws it up.
  assert(along((s) => (s < 6 ? 0.12 * s : 0), { v: 8 }).long > 2);
  // Nothing holds the street from up there, and no foot reaches it.
  const c = start(6, { lean: 0.1, tips: 0.4 });
  c.rear.air = c.front.air = 1;
  c.step(0.5, { bar: 0.5, brake: 1, push: -1, slope: -0.2 });
  assert(c.flying && c.rate === 0 && c.v > 5.9 && c.v < 6);
  near(c.lean, 0.3, 1e-6, "It goes on tipping as it did");
  const slow = start(0.8, { foot: 0 });
  slow.rear.air = slow.front.air = 1;
  slow.step(0.1, { bar: 0 });
  assert(slow.foot === 0);
});
await check("coming down again", () => {
  // Both wheels at once, from any height, and out of a lean the worse the higher.
  const lands = (high, lean = null, o = {}) => along(() => 0, { high, lean, v: 6, ...o });
  for (const h of [0.5, 2, 5]) assert(!lands(h).b.over, `Straight down from ${h} m`);
  near(lands(0.5).hit, Math.sqrt(2 * 9.81 * 0.5), 0.15, "As fast as anything falls");
  assert(!lands(0.5, 0.1).b.over && lands(10, 0.1).b.over && lands(10, 0.2).b.over);
  const [soft, hard] = [lands(0.5), lands(3)];
  assert(soft.dip > 0.05 && hard.dip > 0.35 && hard.dip < 0.7 && Math.abs(hard.b.dip) < 0.02 && Math.abs(hard.b.press) < 0.3, "He goes down on his legs, and comes up again");
  assert(hard.most > 1.5 * soft.most);
  // A wheel of wire folds in the end, and one of ash much later.
  const folds = (id, h) => lands(h, null, { id }).b.broken;
  assert(!folds("safety", 0.6) && folds("safety", 6) && !folds("velocipede", 2) && folds("pneumatic", 8));
  // Against a hill it costs pace, and down one it gives some.
  const on = (slope) => { const b = start(8); b.stand(1, 1 + slope * BASE); let s = 0; while (b.flying || b.time < 0.2) { const gone = b.step(1 / 100, { bar: 0, slope }); s += gone; b.ride(1 / 100, slope * s, slope * (s + BASE), gone); b.lean = b.tips = 0; } for (let i = 0; i < 6; i++) b.ride(1 / 100, slope * s, slope * (s + BASE), 0.001); return b.v; };
  assert(on(0.2) < on(0) && on(0) < on(-0.2), [0.2, 0, -0.2].map((q) => on(q).toFixed(2)).join());
  // The same at every rate of the pictures.
  const rates = [30, 60, 120, 240].map((fps) => along(drop(1), { v: 9, dt: 1 / Math.max(fps, 60), seconds: 2 }));
  for (const q of rates) assert(Math.abs(q.most / rates[3].most - 1) < 0.1 && Math.abs(q.least - rates[3].least) < 0.06 && !q.b.over, `${q.most} and ${q.least}`);
  // Nobody is on it, and it springs up again.
  const loose = start(4);
  loose.abandon(1);
  loose.stand(1, 1);
  let hop = 0, met = false;
  for (let i = 0; i < 110; i++) { if (loose.ride(1 / 100, 0, 0, loose.step(1 / 100, {}))) met = true; if (met) hop = Math.max(hop, loose.rear.z); }
  assert(hop > 0.03 && hop < 0.3, `${hop}`);
});
await check("lengthwise", () => {
  // Off a ledge the front wheel goes first. Slowly that throws him over, and at a pace he is past it before.
  const off = (h, v, o) => along(drop(h), { v, ...o }).b;
  assert(off(1, 2).pitched && !off(1, 9).over && !off(0.15, 4).over);
  assert(off(2, 6, { skill: false }).pitched && !off(2, 6).over, "With his weight in the right place it goes better");
  // Up a curb, by how high it is.
  const up = (h, v, id) => along((s) => (s > 4 ? h : 0), { v, id }).b;
  assert(!up(0.05, 5).over && !up(0.1, 5).over && up(0.05, 5).v > up(0.1, 5).v && up(0.25, 6).pitched);
  assert(up(0.1, 5, "ordinary").pitched, "The high wheel wants less");
  // Into a wall. No pace is given at which one goes over: it comes out at that of a run.
  const wall = (v, id) => { const b = Object.assign(new Bicycle(bicycleOf(id)), { v, foot: 0 }); b.strike(); for (let i = 0; i < 150 && !b.over; i++) b.ride(1 / 100, 0, 0, 0); return b.pitched; };
  for (const id of ["draisine", "velocipede", "ordinary", "safety", "pneumatic"]) {
    let v = 0.5;
    while (!wall(v, id) && v < 20) v += 0.1;
    log(`${id}: over the bar at a wall from ${v.toFixed(1)} m/s`);
    assert(id === "ordinary" ? v < 2.5 : v > 2.2 && v < 6, `${id}: ${v}`);
  }
  assert(blocks({ under: 0, z: 0 }, { r: 0.38 }, 0.3) && !blocks({ under: 0, z: 0 }, { r: 0.38 }, 0.2) && !blocks({ under: 0, z: 0.2 }, { r: 0.38 }, 0.3));
  // The brake is not told either when the rear wheel lifts.
  const b = start(6), nose = [];
  b.spoon = 1;
  for (let i = 0; i < 20; i++) { b.lean = b.tips = 0; b.ride(1 / 60, 0, 0, b.step(1 / 60, { bar: 0, brake: 1 })); nose.push(b.pitch); }
  assert(Math.min(...nose) < 0 && Math.min(...nose) > -0.03, "It dives a little");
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
  const hand = pointer(), { canvas } = hand;
  when.set(1887.4);
  const [x0, y0] = outside(...COUNTER.at), pose = { x: x0, y: y0, z: -43.2, yaw: Math.PI, pitch: 0, photo: null }, world = exchangeFloors(pose).extend(later.extend(streets));
  const stock = pockets(() => drawer()), { place, viewer, run, offered, press, key } = await visit({ pose, world, stock, canvas });
  run(0.3);
  assert.equal(offered(), "Ask for a telegram");
  press();
  assert.equal(place.work.goal.id, "frye");
  assert.equal(offered(), "", "It does not offer at once to take it back");
  assert(!nodes.errand.hidden && nodes.errand.children[1].textContent === "George F. Frye");
  // This rider knows how to ride, and wants no help.
  assert.equal(place.help, 0.35);
  place.help = 0;
  // Out at the door, and to the bicycle at the wall.
  const walk = (x, y) => { Object.assign(pose, { x, y, z: world.height(x, y) }); run(0.5); };
  const [bx, by] = rack(1887.4, safety).at;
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
    // One hand for the bar and the pedals, and a finger on the brake.
    const rider = cyclist({ late: 0.2 }), dt = 1 / 60;
    let far = 0, t = 0, top = 0, falls = 0, brakes = false;
    const brake = (on) => { if (on !== brakes) key(" ", (brakes = on)); };
    run(1);
    assert(place.machine.v === 0 && place.machine.gone === 0, "Astride it stands, on the hill too");
    hand.onButton("down", 500, 450);
    hand.onButton("up", 500, 450);
    // They look some way ahead along the line, and farther the faster they go, and slow down for a corner.
    const line = points.slice(1).flatMap(([x, y], i) => { const [u, v] = points[i], n = Math.ceil(Math.hypot(x - u, y - v) * 2); return Array.from({ length: n }, (_, j) => [u + ((x - u) * (j + 1)) / n, v + ((y - v) * (j + 1)) / n]); });
    for (let i = 0; ;) {
      const { bike, machine } = place, from = (q) => Math.hypot(q[0] - bike.x, q[1] - bike.y);
      while (i < line.length - 1 && from(line[i]) < 3 + machine.v) i++;
      const [x, y] = line[i], d = from(line.at(-1));
      if (d < last + 6 && !machine.v) break;
      const to = Math.atan2(y - bike.y, x - bike.x) - bike.yaw, off = Math.atan2(Math.sin(to), Math.cos(to)), aim = d < last + 6 ? 0 : Math.min(machine.hill < -0.05 || Math.abs(off) > 0.4 ? 3 : 4, 2.4 + d * 0.18);
      hand.move(500 - rider(machine, off, dt), 450 - 150 * Math.max(-1, Math.min(1, (aim - machine.v) * 0.9)));
      brake(machine.v > aim + 0.6);
      const was = [bike.x, bike.y], stood = place.lies;
      run(dt / 2, dt);
      far += Math.hypot(bike.x - was[0], bike.y - was[1]);
      top = Math.max(top, machine.v);
      t += dt;
      if (place.lies && !stood) { falls++; log(`fell at ${bike.x.toFixed(1)}, ${bike.y.toFixed(1)}: ${nodes.cabWord.textContent}`); }
      if (falls || t > 300) assert.fail(`${falls ? "Fell" : "Stuck"} at ${bike.x.toFixed(1)}, ${bike.y.toFixed(1)}, ${machine.v.toFixed(1)} m/s, on the way to ${x.toFixed(0)}, ${y.toFixed(0)}`);
    }
    brake(false);
    run(0.5);
    assert.equal(place.machine.v, 0);
    log(`${far.toFixed(0)} m in ${t.toFixed(0)} s, at most ${top.toFixed(1)} m/s`);
    return far;
  };
  // Down Cherry Street, where it falls 13% and more, and round the corner into Front.
  const [a, b, c] = ["Second & Cherry", "Front & Cherry", "Front & Marion"].map((name) => corners[name]), along = (d, out) => { const n = Math.hypot(c[0] - b[0], c[1] - b[1]), [u, v] = [(c[0] - b[0]) / n, (c[1] - b[1]) / n]; return [b[0] + u * d - v * out, b[1] + v * d + u * out]; };
  // Pushed to the corner, and turned down the street.
  pose.yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
  walk(...a);
  const way = drive([a, b, along(66, 2.6)], 4);
  assert(way > 140 && way < 200, `${way.toFixed(0)} m`);
  assert.equal(offered(), "Get off");
  press();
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
  // The keys do not ride it.
  walk(...along(12, 2));
  pose.yaw = Math.atan2(c[1] - b[1], c[0] - b[0]);
  place.lead();
  run(1);
  place.mount();
  // Astride, they walk it about until the hand is at the button.
  const { bike } = place, at = () => [bike.x, bike.y, bike.yaw], hold = (k, seconds) => { const [x, y, a] = at(); key(k, true); run(seconds, 1 / 60); key(k, false); run(0.6, 1 / 60); const [u, v, b] = at(); return [(u - x) * Math.cos(a) + (v - y) * Math.sin(a), Math.atan2(Math.sin(b - a), Math.cos(b - a))]; };
  const [on] = hold("w", 2), [back] = hold("s", 2), [still, left] = hold("a", 1), [, right] = hold("d", 1);
  assert(on > 0.5 && back < -0.3 && Math.abs(still) < 0.01 && left > 0.3 && right < -0.3, [on, back, still, left, right].join());
  assert(place.machine.v === 0 && place.hold === "riding" && nodes.barGrip.dataset.phase === "ready");
  near(Math.hypot(pose.x - bike.x, pose.y - bike.y), 0.04, 0.15, "The rider comes along");
  hand.onButton("down", 500, 450);
  assert(Math.abs(hold("w", 1)[0]) < 0.01, "A hand at the button is about to ride");
  hand.onButton("up", 500, 450);
  run(0.5, 1 / 60);
  const mark = place.guide.mark;
  for (const k of ["w", "a"]) key(k, true);
  const slower = place.machine.v;
  run(0.2, 1 / 60);
  assert(slower > 1.6 && place.machine.v < slower && place.machine.tread === 0);
  assert(place.guide.want > 0 && place.guide.mark !== mark && !nodes.barGrip.children[2].hidden, "A asks for a bend, and the dot leads there");
  for (const k of ["w", "a"]) key(k, false);
  key("arrowup", true);
  run(0.2, 1 / 60);
  key("arrowup", false);
  assert(place.help > 0.05 && place.help < 0.15, "The arrow is for more help");
  assert.equal(nodes.barGrip.dataset.phase, "live", "At a pace they do not put the feet down");
  // At a stand they do, and the button is there again for the next push.
  place.machine.v = 0;
  place.machine.foot = 1;
  assert(hold("s", 1)[0] < -0.1 && nodes.barGrip.dataset.phase === "ready");
  hand.onButton("down", 500, 450);
  hand.onButton("up", 500, 450);
  run(0.5, 1 / 60);
  // Off it at speed: one comes to a stand, and it goes on, falls, and lies there.
  place.machine.v = 5;
  const from = [pose.x, pose.y];
  assert.equal(offered(), "Get off");
  nodes.aboard.onclick();
  assert.equal(place.hold, "loose");
  assert(!place.aboard && nodes.barGrip.hidden && pose.roll === 0);
  run(20, 1 / 60);
  const ran = Math.hypot(pose.x - from[0], pose.y - from[1]), apart = Math.hypot(pose.x - place.bike.x, pose.y - place.bike.y);
  log(`Off at 5 m/s: ran ${ran.toFixed(1)} m, and it lies ${apart.toFixed(1)} m away`);
  assert(ran > 1 && ran < 5 && apart > 6 && place.hold === "none" && place.lies);
  near(pose.z, world.height(pose.x, pose.y), 1e-6, "On one's feet again");
  assert.equal(offered(), "");
  // Nobody brings it back to the office. Whoever wants it goes there.
  const lies = [place.bike.x, place.bike.y];
  Object.assign(pose, { x: x0, y: y0, z: -43.2 });
  run(1);
  press();
  assert(stock.find("telegram") && nodes.cabWord.textContent.includes("where you left it"));
  assert.deepEqual([place.bike.x, place.bike.y], lies);
  walk(lies[0], lies[1] - 0.5);
  assert.equal(offered(), "Pick up the bicycle");
  press();
  assert(place.hold === "led" && !place.lies);
  // Nobody takes it to another day, and the hours of this one are free.
  const today = when.goal, elsewhere = [...at()];
  assert.equal(when.set(1889), false);
  assert(nodes.cabWord.textContent.includes("cannot come along") && when.goal === today && when.now === today);
  assert.equal(when.to(when.at + 1), false);
  assert(when.to(dayOf(today) + 0.5) !== false && when.goal === today);
  run(1);
  assert(place.hold === "led" && Math.hypot(place.bike.x - elsewhere[0], place.bike.y - elsewhere[1]) < 2);
  // Without it one can go. There is no errand at the other date, and the bicycle is back at the corner.
  key("b", true);
  assert(when.set(1888.5) !== false);
  run(1);
  assert.equal(offered(), "");
  assert.deepEqual([place.bike.x, place.bike.y, place.hold], [...rack(1888.5, bicycleAt(1888.5)).at, "none"]);
  assert(stock.find("telegram"), "The envelope is still in the bag");
});
finish("Telegrams");
