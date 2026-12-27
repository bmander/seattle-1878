import { clamp } from "../maths.js";
import { lengths, millControls, thicknesses, widths } from "./millControls.js";
import { ARMFUL, Boiler, engines, psi, StationaryEngine } from "./millEngine.js";
import { aside as limit, carriage as bench, counter, foot, inch, line as overhead, main as big, rolls, saw, slip, small as little } from "./millPlan.js";
import { breadth, clear, DOG, KERF, sawn, seeded, SOUTH, TOOTH, Yard } from "./sawing.js";
import { choose, claim, clean, forStock, rip, row, same, SIDE, standard, suits, wantedThick } from "./uses.js";
// Yesler's mill at work: boiler, two engines, the belts, the saws, the wood on its way,
// and a crew that minds whatever the visitor does not. No drawing and no sound here, so
// the tests can run a shift from end to end. See docs/mill.md for what is known.
const { abs, max, min, PI, floor } = Math;
const STEP = 1 / 240, TURN = 2 * PI;
const SPEED = engines.main.rpm / 60 * saw.gear; // of the saw, turns a second
const COUNTER = big.wheel.r / counter.from.r / saw.gear; // turns of the countershaft for one of the saw
const OVERHEAD = little.wheel.r / overhead.from.r; // turns of the line shaft for one of its engine
const BELT = 1850; // Nm at the saw that the main belt pulls before it slips
const TOUGH = 24e6; // joules to turn a cubic metre of green fir into sawdust

// What the wharf asks for. Every order is made up, and in sizes that such a mill sawed. So
// many of them are open at once. When one is filled, the next takes its place on the board.
const OPEN = 4;
const orders = [
  { text: "Plank for the coal bunkers", thick: 3, wide: 12, long: 16, want: 8 },
  { text: "Joists for a house on the hill", thick: 2, wide: 10, long: 18, want: 8 },
  { text: "Caps for the wharf", thick: 12, wide: 12, long: 20, want: 3 },
  { text: "Boards for a fence", thick: 1, wide: 6, long: 16, want: 12 },
  { text: "Deck plank", thick: 3, wide: 6, long: 20, want: 8, vessel: "the schooner at the wharf" },
  { text: "Sidewalk plank", thick: 2, wide: 12, long: 12, want: 10 },
  { text: "Ties for the railroad", thick: 6, wide: 8, long: 8, want: 8 },
  { text: "Scantling for a store", thick: 2, wide: 4, long: 14, want: 14 },
  { text: "Dressed flooring", thick: 1.5, wide: 6, long: 16, want: 10, dressed: true },
  { text: "Bridge plank", thick: 4, wide: 12, long: 18, want: 6 },
  { text: "Rough boards for the hold", thick: 1, wide: 12, long: 14, want: 10, vessel: "the schooner at the wharf" },
];

const fresh = () => ({
  door: 0, damper: 1, feed: 0, whistle: 0,
  throttle: 1, cocks: 0, bar: 0, belt: 1, governor: 1,
  throttle2: 1, cocks2: 0, bar2: 0,
  haul: 0, carriage: 0, thick: 3, back: 0, dogs: 1, upper: 0,
  width: 12, length: 16, dress: 0,
});
const holds = Object.fromEntries(Object.entries(millControls).map(([k, list]) => [k, list.filter((c) => c.kind === "hold").map((c) => c.id)]));

// The head saw, the shaft under the floor and the upper saw above it.
class Saws {
  reset() {
    Object.assign(this, { theta: 0, omega: 0, heat: 0, wobble: 0, cutting: 0, depth: 0, rate: 0, torque: 0, power: 0 });
    this.upper = { turns: 0, theta: 0, full: SPEED * 1.4 };
  }
  // Does the upper saw keep up with the lower?
  get both() { return this.upper.turns > 0.75 * 1.4 * this.turns; }
  get turns() { return this.omega / TURN; }
  get ratio() { return this.turns / SPEED; }
  // The teeth in the wood. Returns the watts they take.
  bite(depth, v) {
    const power = TOUGH * (1 + 0.5 * this.heat) * KERF * depth * max(0, v);
    this.depth = depth;
    this.rate = v;
    // A saw that loses its speed takes bigger bites and rubs.
    this.torque = (power / max(this.omega, 6)) * (1 + 0.9 * max(0, 0.92 - this.ratio));
    return power;
  }
}

export class Mill {
  constructor(seed = 1878) {
    this.seed = seed;
    this.boiler = new Boiler();
    this.main = new StationaryEngine(engines.main);
    this.small = new StationaryEngine(engines.small);
    this.saws = new Saws();
    this.yard = new Yard(this);
    this.shaft = { theta: 0, turns: 0 };
    this.line = { theta: 0, turns: 0, ratio: 0 };
    this.crew = {};
    this.reset();
  }
  // The mill in full work, as the evening finds it.
  reset() {
    const { yard, saws, main, small } = this;
    this.ctl = fresh();
    this.events = [];
    this.left = this.clock = 0;
    this.wrecked = this.belted = null;
    this.boilerGone = false;
    this.wasV = 0;
    this.boiler.reset();
    main.reset();
    small.reset();
    saws.reset();
    saws.omega = main.omega * saw.gear;
    this.on = 1; // how far the main belt is on the fast pulley
    this.slipping = 0; // of the belt
    this.haulPower = 0;
    this.squeal = 0;
    this.blown = 0;
    this.shaft.theta = this.line.theta = 0;
    this.tally = { logs: 0, pieces: 0, feet: 0, yield: 0, slabs: 0, minutes: 0, sizes: {} };
    this.orders = -1;
    this.bill = null; // the bill in hand. The orders of the yard wait for it.
    this.wanted = [];
    while (this.wanted.length < OPEN) this.nextOrder();
    yard.reset(this.seed);
    Object.assign(this.crew, { fire: true, engine: true, logs: true, saw: true, finish: true, edger: true, trim: true });
    this.notes = {};
    this.hands = {};
    this.settle(0);
    this.stage();
    this.events = [];
  }
  nextOrder() {
    // Not a size that somebody else is still waiting for.
    do this.orders = (this.orders + 1) % orders.length;
    while (this.wanted.some((q) => q.text === orders[this.orders].text));
    this.wanted.push({ vessel: null, dressed: false, ...orders[this.orders], have: 0, since: this.clock });
  }
  // All that is wanted now. The logs are cut for any of it, and the oldest is the first.
  get open() { return this.bill ? this.bill.open : this.wanted; }
  get order() { return this.open[0] ?? null; }
  // Take a bill in hand, new or laid aside before, and saw for all its sizes.
  accept(bill) {
    if (this.bill || !bill.next) return false;
    this.bill = bill;
    return true;
  }
  // The bill keeps what has been sawn for it. The yard gets its own orders back.
  layAside() {
    const { bill } = this;
    this.bill = null;
    return bill;
  }
  // How many pieces of each order are still to be sawn, when what is under way is counted
  // too: 0 for boards that have their length, 1 for those behind the edger as well, 2 for
  // those that lie before it. An order that has stood for long weighs more.
  needs(level = 2, but = null) {
    const left = new Map();
    for (const q of this.open) {
      q.weight = 1 + min(2, max(0, this.clock - (q.since ?? this.clock)) / 600);
      left.set(q, q.want - q.have);
    }
    const { yard, bill } = this;
    for (const t of yard.timbers) if (t.size && t !== but && t.stage !== "piled" && t.way?.then !== "gone") {
      const size = { ...t.size, dressed: t.size.dressed || (t.planing === undefined && !!t.dressing) }, q = [...left.keys()].find((o) => left.get(o) > 0 && same(size, o, bill));
      if (q) left.set(q, left.get(q) - 1);
    }
    if (level > 0) for (const t of yard.line) if (!t.size && t !== but) claim(left, ...this.measure(t));
    if (level > 1) for (const t of [...yard.table, ...yard.loose.filter((o) => o.next === "table")]) if (t !== but) rip(left, ...this.measure(t));
    return left;
  }
  // Thickness and clean width in inches, and length in feet.
  measure(t) {
    const long = t.long / foot + 0.03;
    if (t.wide) return [t.deep / inch, t.wide, long];
    // A board that comes from the saw on edge is measured as it will lie.
    const onEdge = t.flop && (t.stage === "leave" || t.stage === "fall"), [a, b] = clear(onEdge ? t.poly.map(([x, y, k]) => [y, -x, k]) : t.poly);
    return [t.deep / inch, (b - a) / inch + 0.15, long];
  }
  // The order that a piece is good for as it lies there, if any.
  fits(t, level = 1) {
    const [thick, wide, long] = this.measure(t);
    return suits(this.needs(level, t), thick, wide, long, !!t.wide);
  }
  // What the edger should make of a board first: { q, wide }. q is null if it is for the stock.
  ripping(t) { return rip(this.needs(1, t), ...this.measure(t)).cuts[0] ?? { q: null, wide: widths[0] }; }
  // Does it pay to rip a square board? One of an odd width has to be, for nobody buys it.
  divides(t) {
    const wide = breadth(t) / inch, { q, wide: first } = this.ripping(t);
    return !standard(wide) || (!!q && first < wide - 0.5);
  }
  // Is what is left of a board worth another pass?
  worthIt(t) {
    const [thick, room, long] = this.measure(t);
    return !!suits(this.needs(2, t), thick, room, long) || (forStock(room) && this.yard.table.length < 3);
  }
  // Put wood in the places where it would be in the middle of a shift.
  stage() {
    const { yard: y } = this;
    for (let i = 0; i < 6; i++) y.float(true);
    for (let i = 0; i < 1200; i++) y.water(0.05);
    for (const feet of [18, 16]) {
      const t = y.log([0, 0, 0], feet);
      t.at[0] = slip.s;
      t.up = 13.6 - 1.2 * y.deck.length;
      t.where = "deck";
      y.deck.push(t);
      y.roll(t, 0);
    }
    for (let i = 0; i < 2400; i++) y.chains(STEP);
    for (const [a, b, c, n] of [[2, 12, 16, 3], [2, 12, 14, 3], [3, 12, 16, 4], [2, 8, 18, 2]])
      for (let i = 0; i < n; i++) y.lay(a, b, c);
    this.tally.pieces = 12;
    for (const { size } of y.timbers) if (size) {
      this.tally.feet += size.feet;
      const name = `${size.thick}x${size.wide}x${size.long}`;
      this.tally.sizes[name] = (this.tally.sizes[name] ?? 0) + 1;
      y.wood.made += size.feet * 0.00236;
    }
    this.order.have = 4;
    // A log on the carriage with two faces sawn, and the third plank half through.
    const c = y.carriage, t = y.log([0, 0, 0], 18), T = 3 * inch;
    const { upper } = this.saws;
    upper.turns = upper.full;
    const cut = (left) => {
      c.knee = c.aim = SOUTH - left;
      c.s = bench.home;
      c.dogs = 1;
      y.place();
      c.s = bench.end;
      y.cut(t, bench.home, 1);
      return y.loose.pop();
    };
    const poly = t.poly.map((p) => [p[0] * 0.31 / t.r, p[1] * 0.31 / t.r, 0]);
    Object.assign(t, { poly, r: 0.31, yaw: 0, on: 0.69, where: "carriage", feet: 18, aim: { cant: false, thick: 3, wide: 0 } });
    c.log = t;
    c.bitten = true;
    const slabs = [cut(0.55)];
    t.turn -= PI;
    slabs.push(cut(5 * (T + KERF) + T));
    const planks = [cut(4 * (T + KERF) + T), cut(3 * (T + KERF) + T)];
    for (const s of slabs) this.lie(s, "slabs");
    for (const p of planks) this.lie(p, "table");
    c.knee = c.aim = SOUTH - 2 * (T + KERF) - T;
    y.place();
    c.s = TOOTH + 1.9 - t.on - t.long / 2;
    y.cut(t, c.s - 0.004, 0.01);
    y.place();
    this.ctl.upper = +y.offer().upper;
    if (!this.ctl.upper) upper.turns = 0;
    c.v = 0.4;
    c.home = false;
    this.ctl.carriage = 0.47;
    y.wood.waste += 0.5;
    y.wood.kerf += 0.35;
    this.tally.logs = 3;
    y.wood.made += 0.4;
  }
  lie(t, where) {
    const { yard: y } = this;
    t.turn = t.flop;
    t.at[1] = (rolls.l[0] + rolls.l[1]) / 2;
    y.flatten(t);
    if (where === "table") {
      t.at[2] = rolls.z + y.height + t.deep / 2;
      t.at[0] = rolls.green[1] - 0.1 - t.long / 2;
      t.stage = "table";
      y.table.push(t);
    } else {
      const at = y.heapPlace(t).at(-1);
      Object.assign(t, { at, where: "slabs", stage: "slabs", landing: false });
    }
  }

  say(type, detail) {
    if (this.events.length < 200) this.events.push([type, detail]);
  }
  take() {
    const { events } = this;
    this.events = [];
    return events;
  }
  get timbers() { return this.yard.timbers; }
  get carriage() { return this.yard.carriage; }
  get slip() { return this.yard.slip; }
  get edgers() { return this.yard.edgers; }
  get swing() { return this.yard.swing; }
  get planers() { return this.yard.planers; }
  get loader() { return this.yard.loader; }
  get busy() {
    const { main, small, saws, yard } = this;
    return main.omega > 0.01 || small.omega > 0.01 || saws.omega > 0.1 || yard.loose.length > 0 || abs(yard.carriage.v) > 0.01 || this.boiler.whistle > 0.01;
  }
  offer() { return this.yard.offer(); }
  crewNote(station) { return this.crew[station] ? this.notes[station] ?? "" : ""; }

  // Hands off, and the crew back to their places.
  secure() {
    for (const k in this.crew) this.crew[k] = true;
    Object.assign(this.ctl, { whistle: 0, bar: 0, bar2: 0, back: 0 });
  }

  step(dt) {
    this.left += min(dt, 0.25);
    while (this.left >= STEP) {
      this.left -= STEP;
      this.tick(STEP);
    }
  }
  tick(dt) {
    this.clock += dt;
    this.work(dt);
    const { boiler, ctl, main, small } = this, p = boiler.pressure;
    const used = main.admit(dt, p, +ctl.throttle, ctl.cocks, ctl.governor) + small.admit(dt, p, +ctl.throttle2, ctl.cocks2, true);
    if (boiler.tick(dt, ctl, used) && !this.boilerGone) {
      this.boilerGone = true;
      this.fail("boiler", boiler.failed);
    }
    this.whistled(dt);
    this.saws.torque = 0;
    this.saws.depth = this.saws.rate = 0;
    this.yard.tick(dt);
    this.drive(dt);
    this.finishing(dt);
    this.tally.minutes = this.clock / 60;
    const { wood } = this.yard, all = wood.made + wood.waste + wood.kerf;
    this.tally.yield = all ? wood.made / all : 0;
  }
  whistled(dt) {
    if (this.ctl.whistle && this.boiler.pressure > 60) this.blown += dt;
    else if (this.blown) {
      this.say("signal", this.blown);
      this.blown = 0;
    }
  }

  // Main engine, belt and saw. The belt holds them together until it slips.
  drive(dt) {
    const { ctl, main, saws, yard, shaft } = this, { inertia } = main.spec, R = saw.gear;
    this.on += clamp((ctl.belt && this.wrecked?.where !== "saw" && this.wrecked?.what !== "wheel" ? 1 : 0) - this.on, -dt / 1.2, dt / 2.2);
    let push = main.torque();
    // A man at the bar can turn the wheel over, if it hardly moves.
    if (ctl.bar && main.omega < 0.45 && !main.wrecked) push = max(push, 0) + (main.drag + (this.on > 0.1 ? 900 : 0)) + inertia * 0.5 * (0.4 - main.omega) * 2;
    // The saw, and what hangs on it.
    const car = yard.carriage, mass = 2300 + (car.log ? 900 : 0), speeding = max(0, (car.v * car.v - this.wasV ** 2) * 0.5 * mass) / dt;
    this.wasV = car.v;
    const extra = (abs(car.v) * 900 + min(speeding, 12000) + this.haulPower + (saws.upper.turns > 1 ? 1200 : 0)) / max(saws.omega, 12);
    let hold = 62 + 0.011 * saws.omega ** 2 + extra + saws.torque + (car.stuck ? 3200 : 0);
    if (this.wrecked?.where === "saw") hold += 500;
    const drag = main.drag, Is = 46;
    // First each by itself, then what the belt can even out.
    let we = main.omega + (dt * push) / inertia, ws = saws.omega;
    we = we > 0 ? max(0, we - (dt * drag) / inertia) : min(0, we + (dt * drag) / inertia);
    const cap = BELT * this.on * (1 - 0.35 * min(1, 3 * this.slipping));
    const belt = clamp(((R * we - ws) / dt + hold / Is) / (1 / Is + (R * R) / inertia), -cap, cap);
    ws = max(0, ws + (dt * (belt - hold)) / Is);
    we -= (dt * belt * R) / inertia;
    if (we < 0 && !ctl.bar) we = min(0, we + 0.0005);
    const slide = this.on > 0.02 && we > 0.05 ? clamp(1 - ws / (R * we)) : 0;
    this.slipping += (slide - this.slipping) * min(1, dt * 12);
    shaft.slip = this.slipping < 0.01 ? 0 : this.slipping;
    this.squeal -= dt;
    if (this.slipping > 0.12 && this.squeal <= 0 && this.on > 0.2) {
      this.squeal = 1.6;
      this.say("slip");
    }
    if (!!ctl.belt !== this.belted) {
      if (this.belted !== null) this.say("belt", +!!ctl.belt);
      this.belted = !!ctl.belt;
    }
    main.load = belt * saws.omega;
    const knocked = main.knocking, broke = main.run(dt, max(0, we), push, ctl.cocks);
    if (main.knocking && !knocked) this.say("knock");
    if (broke) this.fail("main", broke);
    saws.omega = ws;
    saws.theta += ws * dt;
    saws.power = saws.torque * ws;
    shaft.turns = saws.turns * COUNTER;
    shaft.theta += shaft.turns * TURN * dt;
    // The upper saw has a belt of its own, from the mandrel of the lower.
    const { upper } = saws, want = ctl.upper ? saws.turns * 1.4 : 0;
    upper.turns += clamp(want - upper.turns, -5 * dt, 4.5 * dt);
    upper.theta += upper.turns * TURN * dt;
    const bite = clamp(saws.torque / 1300);
    saws.cutting += (bite - saws.cutting) * min(1, dt * 14);
    saws.heat = clamp(saws.heat + dt * (0.1 * max(0, bite - 0.72) + (car.stuck && ws > 1 ? 0.12 : 0) - saws.heat / 38));
    saws.wobble += (clamp((saws.heat - 0.3) * 1.7) * clamp(saws.ratio) - saws.wobble) * dt * 3;
  }
  finishing(dt) {
    const { ctl, small, line, yard } = this, { inertia } = small.spec;
    let push = small.torque();
    if (ctl.bar2 && small.omega < 0.7 && !small.wrecked) push = max(push, 0) + small.drag * 1.5 + inertia * (0.65 - small.omega);
    small.load = yard.linePower + 45 * small.omega;
    let w = small.omega + (dt * push) / inertia;
    w = max(0, w - (dt * (small.drag + 45 + yard.linePower / max(small.omega, 1.5))) / inertia);
    const knocked = small.knocking, broke = small.run(dt, w, push, ctl.cocks2);
    if (small.knocking && !knocked) this.say("knock");
    if (broke) this.fail("small", broke);
    line.turns = small.turns * OVERHEAD;
    line.ratio = small.ratio;
    line.theta += line.turns * TURN * dt;
  }

  // --- What breaks, and what mends it ---
  fail(where, what) {
    if (this.wrecked) return;
    this.wrecked = { where, what };
    if (where === "main" || where === "small") this[where].fail(what);
    const { ctl } = this;
    if (where === "saw") ctl.belt = 0;
    ctl.carriage = ctl.haul = 0;
    this.say("wreck", this.wrecked);
  }
  mend() {
    const { wrecked, boiler, main, small, saws, yard, ctl } = this;
    if (!wrecked) return;
    const { where } = wrecked;
    this.wrecked = null;
    this.boilerGone = false;
    Object.assign(ctl, { carriage: 0, haul: 0, back: 0, bar: 0, bar2: 0, whistle: 0, door: 0, damper: 1, feed: 0 });
    if (where === "boiler") {
      const { pile } = boiler;
      boiler.reset(64 * psi);
      boiler.pile = max(pile, 200);
    }
    const start = (engine, ids) => {
      engine.reset(false);
      Object.assign(ctl, ids);
    };
    if (where === "boiler" || where === "main") {
      start(main, { throttle: 0, cocks: 1, belt: 0, governor: 1 });
      saws.omega = 0;
    }
    if (where === "boiler" || where === "small") start(small, { throttle2: 0, cocks2: 1 });
    if (where === "saw") {
      // A new set of teeth. The spoiled piece goes to the boiler.
      saws.heat = saws.wobble = 0;
      const c = yard.carriage;
      if (c.log) {
        boiler.pile += min(300, yard.mass(c.log));
        yard.waste(c.log);
        yard.drop(c.log);
        c.log = null;
      }
      Object.assign(c, { s: bench.home, v: 0, stuck: false, turning: 0, home: true });
      Object.assign(ctl, { dogs: 0, belt: 0 });
    }
    this.hands = {};
  }

  // --- What is done with one motion ---
  act(id) {
    const { ctl, yard, main } = this;
    if (this.wrecked) return "wrecked";
    if (id === "fuel") {
      const why = this.boiler.stoke(ctl.door);
      if (why) {
        if (why !== "choked") this.say(why);
        return why;
      }
      this.say("stoke");
      return true;
    }
    if (id === "oil") {
      if (main.oil > 0.93) return "oiled";
      main.oil = 1;
      return true;
    }
    if (id === "pick") return yard.pick();
    if (id === "hook") return yard.hook();
    if (id === "load") return yard.load();
    if (id === "set") return yard.set(ctl.thick * inch);
    if (id === "turn") return yard.turnLog();
    if (id === "edge") return yard.edge();
    if (id === "again") return yard.again();
    if (id === "scrap") return yard.scrap();
    if (id === "run") return yard.advance();
    if (id === "pull") return yard.pull();
    return "unknown";
  }
  // The tally man. Whatever comes to the pile counts for the order that wants it.
  piled({ size }) {
    const { bill } = this, order = this.open.find((q) => same(size, q, true)) ?? (bill ? null : this.open.find((q) => same(size, q)));
    if (!order) return;
    if (!bill) {
      if (++order.have < order.want) return;
      this.wanted.splice(this.wanted.indexOf(order), 1);
      this.nextOrder();
      return this.say("order", order);
    }
    if (!bill.add(order)) return;
    this.say("lot", order);
    // The lot goes out to the wharf, and the pieces that were sawn here go with it.
    this.yard.stack.carting = true;
    this.yard.stack.wait = 1.5;
    if (!bill.next) {
      this.layAside();
      this.say("bill", bill);
    }
  }
  // The crew saws what is left of the bill, while nobody looks.
  leaveRest() {
    const bill = this.layAside();
    if (!bill) return false;
    for (const q of bill.open) bill.stack(q);
    this.say("bill", bill);
    return true;
  }

  // --- The crew. Each has one round of work, which begins with a look at how things are. ---
  settle(dt) {
    for (const k in this.crew) {
      const mine = !!this.crew[k], hand = this.hands[k];
      if (mine === (hand ? hand.on : null)) continue;
      // Whoever lets go lets go of the cord and the bar too.
      if (hand && dt) for (const id of holds[k]) if (mine || hand.held === id) this.ctl[id] = 0;
      this.hands[k] = { on: mine, wait: mine && dt ? 1.2 : 0.2, round: mine ? this[k + "Hand"]() : null, held: null };
      if (mine && dt && hand) this.say("crewStart", k);
      if (!mine) this.notes[k] = "";
    }
  }
  work(dt) {
    this.settle(dt);
    if (this.wrecked) return;
    for (const k in this.hands) {
      const hand = this.hands[k];
      if (!hand.round || (hand.wait -= dt) > 0) continue;
      hand.wait += hand.round.next().value ?? 0.5;
      if (hand.wait < 0) hand.wait = 0;
      hand.held = null;
      for (const id of holds[k]) if (this.ctl[id]) hand.held = id;
    }
  }
  // A lever is moved, not set.
  *ease(id, to, rate = 0.5) {
    const { ctl } = this;
    while (abs(ctl[id] - to) > 1e-3) {
      ctl[id] += clamp(to - ctl[id], -rate / 30, rate / 30);
      yield 1 / 30;
    }
    ctl[id] = to;
  }
  *fireHand() {
    const { ctl, boiler, notes } = this;
    for (;;) {
      const p = boiler.pressure / boiler.lifts, { fire, water } = boiler;
      ctl.damper = p > 1 ? 0 : p < 0.96 ? 1 : +ctl.damper;
      ctl.feed = water < 0.45 || (ctl.feed && water < 0.66) ? 1 : 0;
      if (fire.fuel < (p > 0.98 ? 0.6 : 0.82) && fire.green < 0.22 && boiler.pile > ARMFUL) {
        notes.fire = "firing";
        yield 0.5;
        ctl.door = 1;
        yield 1.1;
        if (this.act("fuel") === true) yield 0.7;
        ctl.door = 0;
        yield 3;
      } else {
        if (ctl.door) ctl.door = 0;
        notes.fire = ctl.feed ? "putting water in" : p < 0.6 ? "getting up steam" : "watching the glass";
        yield 0.8;
      }
    }
  }
  // Both engines are started by the same rules.
  *startEngine(engine, ids, who) {
    const { ctl, boiler, notes } = this, [throttle, cocks, bar] = ids;
    ctl[throttle] = 0;
    if (ids[3]) ctl[ids[3]] = 0;
    ctl[cocks] = 1;
    while (boiler.pressure < 38 * psi) {
      notes[who] = "waiting for steam";
      yield 1;
    }
    notes[who] = "starting the engine";
    yield 1.4;
    while (engine.off < 0.45 && engine.omega < 0.3) {
      ctl[bar] = 1;
      yield 0.05;
    }
    ctl[bar] = 0;
    yield 0.8;
    yield* this.ease(throttle, 0.3, 0.3);
    for (let t = 0; t < 40 && (engine.condensate > 0.1 || engine.cylinders < 95); t += 0.5) {
      notes[who] = "warming the cylinder";
      if (engine.omega < 0.05 && t > 3) return; // on the centre again
      yield 0.5;
    }
    yield 1;
    ctl[cocks] = 0;
    yield* this.ease(throttle, 1, 0.25);
  }
  *engineHand() {
    const { ctl, main, notes, saws } = this;
    for (;;) {
      if (!ctl.governor) ctl.governor = 1;
      if (main.ratio < 0.12) yield* this.startEngine(main, ["throttle", "cocks", "bar", "belt"], "engine");
      else if (main.ratio > 1.4) {
        yield* this.ease("throttle", 0, 2);
        yield 2;
      } else {
        if (main.condensate > 0.25 && !ctl.cocks) ctl.cocks = 1;
        else if (ctl.cocks && main.condensate < 0.08) ctl.cocks = 0;
        if (ctl.throttle < 1) yield* this.ease("throttle", 1, 0.25);
        if (!ctl.belt && main.ratio > 0.85 && !this.carriage.stuck) {
          yield 1;
          ctl.belt = 1;
        }
        notes.engine = this.shaft.slip > 0.1 ? "watching the belt" : "listening to the engine";
        if (main.oil < 0.45) {
          notes.engine = "oiling round";
          yield 4;
          this.act("oil");
        }
      }
      // A saw that sticks would burn the belt.
      if (this.carriage.stuck && saws.ratio < 0.2 && main.ratio < 0.5 && ctl.belt) ctl.belt = 0;
      yield 0.6;
    }
  }
  *finishHand() {
    const { ctl, small, notes } = this;
    for (;;) {
      if (small.ratio < 0.12) yield* this.startEngine(small, ["throttle2", "cocks2", "bar2"], "finish");
      else {
        if (small.condensate > 0.25 && !ctl.cocks2) ctl.cocks2 = 1;
        else if (ctl.cocks2 && small.condensate < 0.08) ctl.cocks2 = 0;
        if (ctl.throttle2 < 1) yield* this.ease("throttle2", 1, 0.3);
        notes.finish = "minding the engine";
      }
      yield 0.8;
    }
  }
  *logsHand() {
    const { ctl, yard, notes, saws } = this;
    for (;;) {
      const { slip, deck, foot: at } = yard;
      if (slip.hooked) {
        ctl.haul = 1;
        notes.logs = saws.ratio > 0.5 ? "hauling a log" : "waiting for the engine";
        yield 0.4;
        continue;
      }
      if (ctl.haul) {
        yield 0.6;
        ctl.haul = 0;
      }
      if (at) {
        notes.logs = at.ready ? "hooking on" : "poling a log in";
        yield 1.2;
        if (at.ready) this.act("hook");
        yield 0.8;
      } else if (deck.length < 3) {
        yield 1.5;
        this.act("pick");
      } else {
        notes.logs = "the deck is full";
        yield 1.5;
      }
    }
  }
  *edgerHand() {
    const { ctl, yard, notes } = this;
    for (;;) {
      const t = yard.table[0], o = yard.left;
      if (o) {
        // First what the last board left over. If there is no room for it, it waits, but not for ever.
        const good = this.worthIt(o), done = good && this.act("again");
        notes.edger = !good || done !== true ? "looking over what is left" : "sending a piece back";
        if (!good || (done !== true && yard.aside.length >= limit.most - 1)) this.act("scrap");
        yield 0.8;
        if (!good || done === true) continue;
      }
      if (t?.settled && !yard.edgers.busy && !t.plain) {
        // The widest size that is wanted and lies in the board, or else the widest without bark.
        const { wide: w } = this.ripping(t);
        notes.edger = "edging a board";
        yield 0.5;
        if (ctl.width !== w) {
          ctl.width = w;
          yield 0.4;
        }
        for (let i = 0; i < 40 && yard.table[0] === t && this.act("edge") !== true; i++) yield 0.4;
        yield 1;
      } else {
        notes.edger = yard.edgers.busy ? "guiding a board" : "waiting for a board";
        yield 0.5;
      }
    }
  }
  *trimHand() {
    const { ctl, yard, notes } = this;
    for (;;) {
      const t = yard.trimming;
      notes.trim = "waiting for a board";
      if (t?.rests && yard.swing.out < 0.02) {
        notes.trim = "trimming a board";
        yield 0.45;
        if (t.stage === "square" || t.stage === "length") {
          this.act("pull");
          yield 1.4;
        } else {
          if (t.squared) {
            const have = t.long / foot + 0.03;
            t.wide ??= floor(breadth(t) / inch + 0.15);
            const q = t.wany ? null : this.fits(t, 0), L = q?.long ?? lengths.findLast((v) => v <= have) ?? lengths[0];
            t.dressing = !!q?.dressed;
            if (ctl.length !== L) {
              ctl.length = L;
              yield 0.5;
            }
          }
          this.act("run");
          yield 0.5;
        }
      } else yield 0.4;
    }
  }

  // How the sawyer opens a log: where the knees should stand for the next cut, "turn",
  // or "done". It is read from the faces that are sawn already, so that anybody's log
  // can be finished by anybody. What he is after he settles when he first looks at it:
  // planks right through, or a cant as thick as some order is wide. How thick each board
  // is to be, he thinks over again before every cut.
  plan(t) {
    const left = this.needs(), long = t.long / foot;
    const aim = (t.aim ??= choose(left, t.r, long)), W = aim.wide * inch, T = aim.thick * inch, heavy = aim.cant && aim.thick > 4;
    const N = sawn(t, 1, 0), S = sawn(t, -1, 0), up = sawn(t, 0, 1), down = sawn(t, 0, -1), deep = breadth(t), flats = up && down;
    const cant = aim.cant && !flats && !(N && S && abs(deep - W) > 0.012 && deep < W);
    if (!N && !S && (up || down) && !flats) return "turn"; // finish the first pair
    if (cant && N && S && deep < W + 0.02) return "turn";
    const face = (x) => this.faceAt(t, min(x, deep - 1e-4)) / inch, opt = { face, thicks: heavy && flats ? [...SIDE, aim.thick] : SIDE, most: deep - KERF - (flats ? 0.03 : 0.035) };
    // One side first, as far as the middle, and then the other, so that a sawn face lies
    // against the knees. On that side it has to come out even: at the cant, or at a last
    // piece that is thick enough for the dogs.
    const bottom = (x) => rip(new Map(left), x / inch, clean(x / inch, min(face(1e-4), face(x))), long).worth;
    const half = t.r + (cant ? W / 2 : heavy && flats ? T / 2 : 0.02);
    const from = !S ? [half] : cant ? [W] : [...new Set([2, 3, 4, ...(heavy && flats ? [aim.thick] : [])])].map((v) => v * inch);
    if (N && !S && deep < half + inch + KERF) return "turn";
    if (N) {
      const bottoms = S && !cant;
      let best = null;
      for (const x of from) {
        const way = row(left, long, x, { ...opt, end: deep });
        if (!way) continue;
        const value = way.value + (bottoms ? bottom(x) : 0);
        if (!best || value > best.value) best = { value, boards: way.boards };
      }
      if (best) return best.boards.length ? deep - KERF - best.boards.at(-1).thick * inch : "done";
      // Somebody has set it by another rule. Take what is wanted, and leave a last piece.
      const last = from[0], next = [...wantedThick(left).filter((v) => v <= 4).reverse(), 2, 1].map((v) => deep - KERF - v * inch).find((x) => x > last - 0.004);
      return next ?? (deep - last > DOG * 0.5 && S ? last : S ? "done" : "turn");
    }
    if (S && deep - KERF - from[0] < 0.012) return "turn";
    // The first slab: as thin as leaves a face that is worth having.
    let best = null;
    for (const x of from) {
      if (x > opt.most) continue;
      const way = row(left, long, x, opt), value = way.value + (S && !cant ? bottom(x) : 0);
      if (!best || value > best.value) best = { value, at: x + way.boards.reduce((sum, b) => sum + b.thick * inch + KERF, 0) };
    }
    return min(best?.at ?? Infinity, deep - KERF - (flats ? 0.03 : 0.035));
  }
  // The width of the face if this much is left on the carriage.
  faceAt(t, left) {
    const c = Math.cos(t.turn), s = Math.sin(t.turn), x = -breadthFrom(t, c, s) + left;
    let a = Infinity, b = -Infinity;
    for (let i = 0; i < t.poly.length; i++) {
      const p = t.poly[i], q = t.poly[(i + 1) % t.poly.length], u = p[0] * c - p[1] * s - x, v = q[0] * c - q[1] * s - x;
      if (u * v > 0) continue;
      const k = u === v ? 0 : u / (u - v), y = (p[0] + k * (q[0] - p[0])) * s + (p[1] + k * (q[1] - p[1])) * c;
      a = min(a, y);
      b = max(b, y);
    }
    return b > a ? b - a : 0;
  }
  *sawHand() {
    const { ctl, yard, notes, saws } = this, c = yard.carriage;
    // Run the carriage until something is so.
    const back = function* (until) {
      let slow = 1;
      while (!until()) {
        if (saws.ratio < 0.5 && !c.stuck) {
          ctl.carriage = 0;
          return false;
        }
        slow = clamp((c.s - bench.home) / 1.6, 0.16, 1);
        ctl.carriage += clamp(-slow - ctl.carriage, -0.2, 0.2);
        yield 1 / 20;
        if (c.s <= bench.home + 0.002) break;
      }
      ctl.carriage = 0;
      return true;
    };
    for (;;) {
      ctl.back = 0;
      if (c.stuck) {
        notes.saw = "backing out of the cut";
        ctl.carriage = -0.4;
        yield 0.25;
        if (!c.stuck) {
          ctl.carriage = 0;
          yield 2;
        }
        continue;
      }
      if (saws.ratio < 0.8) {
        ctl.carriage = 0;
        notes.saw = "waiting for the saw";
        yield 0.5;
        continue;
      }
      if (c.coming || c.turning) {
        yield 0.2;
        continue;
      }
      const t = c.log;
      if (!t) {
        notes.saw = "bringing the carriage home";
        if (!c.home || abs(c.v) > 0.04) {
          yield* back(() => c.s <= bench.home + 0.01);
          yield 0.4;
          if (!c.home) continue;
        }
        ctl.carriage = ctl.dogs = 0;
        const first = yard.deck[0], room = first ? yard.room(first) - 0.02 : 0.1;
        while (c.knee > room && !c.log) {
          ctl.back = 1;
          yield 1 / 20;
        }
        ctl.back = 0;
        notes.saw = "waiting for a log";
        yield 0.6;
        this.act("load");
        yield 0.5;
        continue;
      }
      if (!t.split) {
        const next = c.knee === c.aim ? this.plan(t) : null;
        if (next === null) {
          yield 0.1;
          continue;
        }
        if (next === "done" && !yard.clearEast) {
          // Out past the saw with what is left. Nothing is cut on the way.
          ctl.dogs = 1;
          if (yard.offer().thick > 0.002) {
            const k = SOUTH - breadth(t) - 0.02;
            while (c.knee > k) {
              ctl.back = 1;
              yield 1 / 20;
            }
            ctl.back = 0;
          }
          notes.saw = "running out the last piece";
          while (!yard.clearEast && c.log && saws.ratio > 0.5) {
            ctl.carriage = 0.6;
            yield 1 / 20;
          }
          ctl.carriage = 0;
          continue;
        }
        if (next === "done") {
          notes.saw = "letting the last piece go";
          ctl.carriage = 0;
          yield 0.5;
          ctl.dogs = 0;
          yield 0.6;
          continue;
        }
        if (!yard.clearWest) {
          notes.saw = "gigging back";
          yield* back(() => yard.clearWest && c.s + t.on + t.long / 2 < TOOTH - 0.45);
          yield 0.3;
          continue;
        }
        if (abs(c.v) > 0.05) {
          ctl.carriage = 0;
          yield 0.15;
          continue;
        }
        if (next === "turn") {
          notes.saw = "turning the log";
          ctl.dogs = 0;
          yield 0.6;
          this.act("turn");
          yield 1.5;
          continue;
        }
        const knee = SOUTH - next;
        if (abs(knee - c.knee) > 0.003) {
          notes.saw = "setting the knees";
          // Whatever the gauge brings to the right place at one set, else the common plank.
          const gauge = thicknesses.find((v) => abs(knee - c.knee - v * inch - KERF) < 0.003) ?? 2;
          if (ctl.thick !== gauge) {
            ctl.thick = gauge;
            yield 0.5;
          }
          const step = gauge * inch + KERF;
          // Back to where whole steps of the gauge end in the right place.
          const n = clamp(Math.ceil((knee - c.knee) / step - 0.02), 0, floor((knee - bench.knee[0]) / step)), from = knee - step * n;
          while (c.aim > from + 0.0012) {
            ctl.back = 1;
            yield 1 / 240;
          }
          ctl.back = 0;
          yield 0.25;
          for (let i = 0; i < n && this.act("set") === true; i++) yield 0.35;
          yield 0.1;
          continue;
        }
      }
      if (!ctl.dogs || c.dogs < 0.9) {
        ctl.dogs = 1;
        yield 0.5;
        continue;
      }
      const cut = yard.offer();
      if (cut.thick < 0.0015 || c.knee !== c.aim) {
        yield 0.2;
        // Nothing to take off here. Draw back and look again.
        if (cut.thick < 0.0015 && c.knee === c.aim) this.act("set");
        continue;
      }
      if (!!ctl.upper !== cut.upper) ctl.upper = +cut.upper;
      if (cut.upper && saws.upper.turns < 0.9 * saws.upper.full * saws.ratio) {
        notes.saw = "starting the upper saw";
        yield 0.4;
        continue;
      }
      if (yard.full) {
        notes.saw = "waiting for the off-bearers";
        ctl.carriage = 0;
        yield 0.6;
        continue;
      }
      notes.saw = "sawing";
      while (c.log === t && !c.stuck && !c.balk && saws.ratio > 0.45) {
        const gap = TOOTH - (c.s + t.on + t.long / 2), feed = clamp(0.235 / cut.wide, 0.28, 0.95) * clamp((saws.ratio - 0.6) * 4, 0.3, 1) * (1 - 0.6 * saws.heat);
        const want = gap > 0.35 && !t.split ? 0.85 : feed ** (1 / 1.35);
        ctl.carriage += clamp(want - ctl.carriage, -0.12, 0.08);
        yield 1 / 20;
        if (!t.split && yard.offer().thick <= 0.0015) break;
        if (!t.split && gap < -0.05) break;
      }
      ctl.carriage = 0;
      yield 0.25;
    }
  }
}
const breadthFrom = (t, c, s) => {
  let low = Infinity;
  for (const p of t.poly) low = min(low, p[0] * c - p[1] * s);
  return -low;
};
