import { clamp } from "../maths.js";
import { crews } from "./powerCrew.js";
import { intervals, keyOf, manifold, powerControls } from "./powerControls.js";
import { ARMATURE, Board, Dynamo, FAST, FLEET, Line, ROUND, VOLTS } from "./powerElectric.js";
import { GLASS, psi, SteamWorks } from "./powerBoilerSim.js";
import { board as slab, dynamo as plate, dynamos as places, panels, ratios } from "./powerPlan.js";
import { Corliss, INERTIA } from "./powerSteamEngine.js";
// The power house of the electric cars at work: boilers, pumps, two Corliss engines, the line
// shaft with its clutches, six dynamos, the switchboard, the cars on the line and in the
// house, and a crew of eight that minds whatever the visitor does not. No drawing and no
// sound here, so the tests can run an evening from end to end. See docs/power-house.md for
// what is known. The sizes come from powerPlan.js, all other figures are estimates.
//
// Everything that turns is reckoned 120 times a second, fire, water, cars and hands 30 times.
// Every stiff link, the ports, the belts, the clutches, the bars, is solved for the end of the
// step, so this is steady. check-power.mjs holds it against steps an eighth as long.
//
// Events, from take(), as [type, detail]. n is a number, side "north" or "south".
//   boilers: stoke n, rake n, pop n, hammer n, cutIn n, cutOut n; pumps: primed n, unprimed n
//   engines: knock side, card side, runaway side, bang side (a hook dropped on the pin)
//   shaft: squeal n (0 for the belts of the engines), clash, coupled 0|1, scorch n
//   dynamos: buildUp n, sand n, flashField n, flashover n, unmagnetized n
//   board: onBus n, surge n, trip n, breaker n, blackout, lights 0|1
//   line: shorted n, cleared n, ring, telephone word, carOut no, carIn no
//   and: wreck {what, where}, crewStart station
const { abs, exp, max, min, PI, round } = Math;
const STEP = 1 / 120, SLOW = 4, TURN = 2 * PI;
const SIDES = ["north", "south"], LETTER = { north: "N", south: "S" };
const NORTH = ["north"], SOUTH = ["south"];
const LEVERS = Object.fromEntries(SIDES.map((side) => [side, Object.fromEntries(["throttle", "wrist", "hook", "cocks", "governor", "bar"].map((id) => [id, id + LETTER[side]]))])); // the names of the controls of each engine
const HALF = 170, PULLEY = 28; // kg m2: one half of the line shaft with what sits fast on it, and a loose pulley with its belt
const MAIN = 15500, BELT = 1650, GRIP = 6400; // Nm before they slip: the belt of an engine, at the shaft; the belt of a dynamo, at the dynamo; a friction clutch
const SHAFTOIL = 1700; // seconds that a round with the can lasts
export const stations = Object.keys(powerControls);
const holds = Object.fromEntries(stations.map((k) => [k, powerControls[k].filter((c) => c.kind === "hold").map((c) => c.id)]));
const every = Object.values(powerControls).flat();
const listed = Object.fromEntries(every.map((c) => [c.id, c]));

// All controls at rest, by the list.
function fresh() {
  const ctl = {};
  for (const c of every) {
    if (["press", "read"].includes(c.kind)) continue;
    if (c.of) for (const n of listed[c.of].steps) ctl[c.id + n] = 0;
    else ctl[c.id] = c.kind === "dial" ? c.steps[0] : 0;
  }
  return ctl;
}
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Power {
  constructor(seed = 1892) {
    this.seed = seed;
    this.say = this.say.bind(this);
    this.spark = this.spark.bind(this);
    this.steam = new SteamWorks(this.say);
    this.engines = { north: new Corliss("north"), south: new Corliss("south") };
    this.dynamos = [1, 2, 3, 4, 5, 6].map((n) => new Dynamo(n));
    this.board = new Board(this.dynamos, this.say);
    this.line = new Line(null, this.say);
    this.crew = {};
    this.reset();
  }
  // What the others draw from.
  get boilers() { return this.steam.boilers; }
  get main() { return this.steam.main; }
  get feedWater() { return this.steam.feedWater; }
  get pumps() { return this.steam.pumps; }
  get hose() { return this.steam.hose; }
  get barn() { return this.line.barn; }

  clear() {
    this.random = seeded(this.seed);
    this.line.random = this.random;
    this.ctl = fresh();
    this.events = [];
    this.left = this.clock = 0;
    this.count = 0;
    this.lamps = 0;
    this.flash = null;
    this.wrecked = null;
    this.drawn = 0;
    this.shaft = {
      north: { theta: 0, turns: 0, omega: 0, pulley: 0 }, south: { theta: 0, turns: 0, omega: 0, pulley: 0 }, // pulley: the angle of the one that the engine drives
      joined: 0, coupling: 0, hot: 0, oil: 0.85, belts: { north: 0, south: 0 }, grip: 0.95, clash: 0, squeal: 0, // joined: the jaws are in, coupling: how far they have moved
    };
    this.hands = {};
    this.eye = null;
    this.shy = {};
    this.notes = {};
    this.dark = 0;
    this.order = { text: "", done: 0 };
    this.made = { watts: 0, joules: 0 };
    // What the electrician has settled on: which dynamos are to work, and which engines.
    this.plan = { use: [], run: { north: true, south: true }, since: 0, need: 330, smooth: 330 };
  }
  // The house in full evening work.
  reset() {
    this.clear();
    const { ctl, shaft } = this, on = [1, 2, 5, 6];
    this.steam.reset();
    this.line.reset(9);
    this.board.reset();
    for (const side of SIDES) {
      const e = this.engines[side], L = LETTER[side];
      e.reset();
      e.hooked = undefined;
      shaft[side].omega = e.omega * ratios.line;
      Object.assign(ctl, { ["throttle" + L]: 1, ["hook" + L]: 1, ["governor" + L]: 1 });
    }
    for (const d of this.dynamos) {
      const at = on.includes(d.n);
      d.reset(at);
      Object.assign(ctl, { ["clutch" + d.n]: +at, ["field" + d.n]: at ? 0.56 : 0.35, ["equalizer" + d.n]: +at, ["main" + d.n]: +at, ["brushes" + d.n]: at ? 0.35 : 0 });
      this.board.joined[d.n - 1] = at;
    }
    for (const b of this.boilers) Object.assign(ctl, { ["damper" + b.n]: +(b.n > 1), ["steam" + b.n]: +(b.n > 1), ["feed" + b.n]: b.n > 1 ? 0.4 : 0 });
    Object.assign(ctl, { pump1: 0.5, heater: 1, feeder1: 1, feeder2: 1, light: 1, interval: 6, doorA: 1 });
    this.barn.north = 1; // the north doors stand open through the evening
    this.plan.use = on;
    for (const k of stations) this.crew[k] = true;
    // Let it find its feet before anybody looks.
    for (let t = 0; t < 12; t += STEP) this.tick(STEP);
    this.clock = this.left = 0;
    this.flash = null;
    this.events = [];
  }
  // The house in the dead of night, for a black start: forty pounds under banked fires, cold
  // iron, no light, and most of the cars at home. The crew stands aside. Call secure(), or
  // set crew, to have them do it.
  cold() {
    this.clear();
    const { ctl } = this;
    this.steam.reset(true);
    this.line.reset(4);
    this.board.reset(false);
    for (const c of this.line.out) c.how = "stuck";
    for (const side of SIDES) {
      this.engines[side].reset(false);
      this.engines[side].hooked = undefined;
      ctl["governor" + LETTER[side]] = 1;
    }
    this.engines.north.theta = 0.06; // on its dead centre, near enough
    this.engines.south.theta = 1.2;
    for (const side of SIDES) { this.engines[side].place(); this.engines[side].was = [...this.engines[side].room]; }
    for (const d of this.dynamos) d.reset(false);
    this.dynamos[4].residual = 0.004; // one has lost its magnetism in the night
    ctl.interval = 12;
    this.line.next = 900;
    this.plan.use = [];
    this.plan.need = this.plan.smooth = 100;
    this.plan.run = { north: true, south: false };
    for (const k of stations) this.crew[k] = false;
    this.dark = 99;
  }

  say(type, detail) {
    if (this.events.length < 200) this.events.push([type, detail]);
  }
  take() {
    const { events } = this;
    this.events = [];
    return events;
  }
  get(id) { return this.ctl[keyOf(id, this.ctl)]; }
  set(id, v) {
    const c = listed[id], key = keyOf(id, this.ctl);
    if (!c || !(key in this.ctl)) return;
    if (c.kind === "slide") v = clamp(v, ...c.range);
    else if (c.kind === "dial") v = c.steps.includes(v) ? v : c.steps.reduce((a, b) => (abs(b - v) < abs(a - v) ? b : a));
    else v = v ? 1 : 0;
    this.ctl[key] = v;
  }
  crewNote(station) { return this.crew[station] ? this.notes[station] ?? "" : ""; }
  get busy() { return SIDES.some((s) => abs(this.engines[s].omega) > 0.01 || this.shaft[s].omega > 0.01) || this.pumps.some((p) => p.rate > 0) || this.barn.cars.some((c) => c.going); }

  // Hands off, and the crew back to their places.
  secure() {
    for (const k of stations) this.crew[k] = true;
    this.loosen(stations);
  }
  loosen(places) {
    for (const k of places) for (const id of holds[k]) {
      if (manifold[id]) for (const n of listed[manifold[id]].steps) this.ctl[id + n] = 0;
      else this.ctl[id] = 0;
    }
  }

  step(dt) {
    this.left += min(dt, 0.25);
    while (this.left >= STEP - 1e-9) {
      this.left -= STEP;
      this.tick(STEP);
    }
  }
  tick(dt) {
    this.clock += dt;
    if (++this.count % SLOW === 0) this.slowly(dt * SLOW);
    const { ctl, engines, main, shaft, push } = this;
    for (const side of SIDES) {
      const e = engines[side], names = LEVERS[side], c = this.hand[side];
      c.throttle = ctl[names.throttle];
      c.wrist = ctl[names.wrist];
      c.hook = ctl[names.hook];
      c.cocks = ctl[names.cocks];
      c.governor = ctl[names.governor];
      c.heater = ctl.heater;
      push[side] = e.admit(dt, c, main.pressure, main.wet, this.clock);
      this.drawn += e.mass;
      if (e.drew) { e.drew = false; this.say("card", side); }
    }
    this.board.tick(dt, ctl, this.line.draws, this.spark);
    this.lamps = this.board.lamps;
    this.made.joules += this.board.volts * this.board.amps * dt;
    this.drive(dt);
    if (this.flash && (this.flash.power *= exp(-9 * dt)) < 0.01) this.flash = null;
    if (shaft.squeal > 0) shaft.squeal -= dt;
  }
  // Kept from step to step, so that nothing has to be made anew at every step.
  hand = { north: {}, south: {} };
  push = { north: 0, south: 0 };

  // --- What turns. Loads first, then what each belt, clutch and jaw can hold together. ---
  drive(dt) {
    const { ctl, shaft, dynamos, wrecked } = this, R = ratios.dynamo;
    const dead = wrecked?.what === "shaft", grip = shaft.grip;
    let loadN = 0, loadS = 0;
    for (const d of dynamos) {
      const h = shaft[d.n < 4 ? "north" : "south"], drag = d.drag, own = d.omega > 0.02 ? drag : min(drag, ARMATURE * d.omega / dt);
      // The belt from the loose pulley to the dynamo.
      // Behind a pulley that its clutch holds stands the weight of the shaft.
      const J = 1 / (1 / ARMATURE + (R * R) / (d.fast ? PULLEY + HALF : PULLEY)), cap = dead ? 0 : BELT * grip;
      const want = J * ((R * d.drum - d.omega) / dt + (d.torque + own) / ARMATURE), belt = clamp(want, -cap, cap);
      d.omega = max(0, d.omega + (dt * (belt - d.torque - own)) / ARMATURE);
      // The friction clutch between the shaft and that pulley.
      const ease = ctl[d.names.clutch];
      d.clutch += clamp(ease - d.clutch, -2.5 * dt, 2.5 * dt);
      const holdsBy = d.clutch < 0.04 ? 0 : GRIP * d.clutch ** 1.5 * (d.glaze > 1 ? 0.45 : 1), Jc = 1 / (1 / PULLEY + 1 / HALF);
      const bearing = min(14, (PULLEY * d.drum) / dt), pull = clamp(Jc * ((h.omega - d.drum) / dt + (R * belt + bearing) / PULLEY), -holdsBy, holdsBy);
      const slide = h.omega - d.drum;
      d.fast = abs(pull) < holdsBy && abs(slide) < 1;
      d.drum = max(0, d.drum + (dt * (pull - R * belt - bearing)) / PULLEY);
      if (d.n < 4) loadN += pull; else loadS += pull;
      d.pulley += d.drum * dt;
      d.theta += d.omega * dt;
      d.turns = d.omega / TURN;
      const slip = holdsBy ? clamp(abs(slide) / max(4, h.omega)) : 0, skid = clamp(abs(R * d.drum - d.omega) / max(20, R * d.drum));
      d.skid = skid;
      d.slipping += (max(slip > 0.01 ? slip : 0, skid > 0.02 ? skid : 0) - d.slipping) * min(1, dt * 12);
      if (d.slipping < 0.004) d.slipping = 0;
      d.squeal = skid > 0.02 ? 1 : max(0, d.squeal - 4 * dt);
      d.rub = abs(pull * slide); // watts
    }
    // Two halves of the shaft, or one, if the jaws are in.
    if (shaft.joined > 0.5) this.haul(dt, SIDES, loadN + loadS, dead);
    else {
      this.haul(dt, NORTH, loadN, dead);
      this.haul(dt, SOUTH, loadS, dead);
    }
  }
  // A piece of the shaft, with the engines whose belts lie on it.
  haul(dt, sides, carry, dead) {
    const { engines, shaft } = this, Q = ratios.line, many = sides.length, Is = HALF * many, cap = MAIN * shaft.grip;
    let w = many > 1 ? (shaft.north.omega + shaft.south.omega) / 2 : shaft[sides[0]].omega;
    const own = min(260 * (1 + 14 * shaft.hot ** 2) * (dead ? 12 : 1) * many, (Is * max(0, w)) / dt);
    // A pawl in its pulley (ours) lets the shaft run on ahead of an engine that slows or stands.
    let live = 0, sum = 0;
    for (const s of sides) if (engines[s].omega * Q > w - 0.4 && engines[s].wrecked !== "wheel" && !dead) live++;
    live ||= 1;
    for (const s of sides) {
      const e = engines[s], loose = dead || e.wrecked === "wheel", J = 1 / (1 / Is + (Q * Q) / INERTIA);
      const want = J * ((e.omega * Q - w) / dt / live + (carry + own) / Is / live), pull = loose ? 0 : clamp(want, 0, cap);
      const skid = pull >= cap && e.omega * Q - w > 0.3 ? clamp(1 - w / (e.omega * Q)) : 0;
      sum += pull;
      e.pull = pull * Q;
      shaft.belts[s] += (skid - shaft.belts[s]) * min(1, dt * 10);
      if (shaft.belts[s] < 0.004) shaft.belts[s] = 0;
    }
    w = max(0, w + (dt * (sum - carry - own)) / Is);
    for (const s of sides) {
      const h = shaft[s];
      h.omega = w;
      h.turns = w / TURN;
      h.theta += w * dt;
      this.turn(dt, s, this.push[s], engines[s].pull);
    }
  }
  // One engine through one step, with the pull of its belt.
  turn(dt, side, push, pull) {
    const e = this.engines[side], bar = this.ctl[LEVERS[side].bar], drag = e.drag;
    e.bar += clamp((bar ? 1 : 0) - e.bar, -dt / 0.3, dt / 0.3);
    // A man at the lever can creep the wheel round, as long as it hardly moves.
    if (e.bar > 0.9 && e.omega < 0.3 && !e.wrecked) push = max(push, 0) + drag + pull + INERTIA * 0.8 * (0.3 - e.omega);
    let w = e.omega + (dt * (push - pull)) / INERTIA;
    const hold = (dt * drag) / INERTIA;
    w = abs(w) <= hold ? 0 : w - Math.sign(w) * hold;
    if (abs(e.omega) < 0.004 && abs(push) < drag * 1.25) w = 0;
    e.load = pull * w;
    const knocked = e.knocking, racing = e.ratio > 1.3, broke = e.run(dt, clamp(w, -8, 60), push);
    this.shaft[side].pulley += w * ratios.line * dt;
    if (e.knocking && !knocked) this.say("knock", side);
    if (!racing && e.ratio > 1.3) this.say("runaway", side);
    if (broke) this.fail(broke, side);
  }

  // --- What goes slowly. ---
  slowly(dt) {
    const { ctl, shaft, dynamos, engines, line } = this;
    this.work(dt);
    // A lever that is held goes with the hand to the next boiler.
    for (const b of this.boilers) if (b.n !== ctl.boiler) ctl["blow" + b.n] = 0;
    if (this.wrecked) this.keepBroken();
    const crown = this.steam.tick(dt, ctl, this.drawn / dt);
    this.drawn = 0;
    if (crown) this.fail("crown", crown);
    for (const side of SIDES) {
      const L = LETTER[side], e = engines[side];
      if (ctl["hook" + L]) ctl["wrist" + L] = 0;
      if (!!ctl["hook" + L] !== !!e.hooked) { if (e.hooked !== undefined && ctl["hook" + L]) this.say("bang", side); e.hooked = !!ctl["hook" + L]; }
    }
    // --- The shaft: its oil, its belts, its jaws.
    const quick = max(shaft.north.turns, shaft.south.turns) / 4;
    shaft.oil = max(0, shaft.oil - (dt * quick) / SHAFTOIL);
    const dry = max(0, 0.2 - shaft.oil) / 0.2;
    shaft.hot = clamp(shaft.hot + dt * ((dry * quick) / 170 - (shaft.hot / 350) * (dry ? 0.25 : 3)));
    if (shaft.hot >= 0.995 && quick > 0.3) this.fail("shaft", null);
    shaft.grip = max(0.7, shaft.grip - dt * quick * 0.00011);
    this.couple(dt);
    let squeals = shaft.belts.north > 0.02 || shaft.belts.south > 0.02 ? 0 : -1;
    for (const d of dynamos) {
      const was = d.volts > 420, before = d.glaze;
      if (d.tick(dt, ctl["brushes" + d.n], this.say)) this.fail("armature", d.n);
      if (d.volts > 420 && !d.built) this.say("buildUp", d.n);
      d.built = d.volts > (d.built ? 200 : 420);
      if (d.squeal > 0.5) squeals = d.n;
      d.glaze = min(1.6, d.glaze + (d.rub * dt) / 400000); // two kilowatts of rubbing for a few minutes char the wooden blocks, an estimate
      if (d.glaze > 1 && before <= 1) this.say("scorch", d.n);
      if (d.spark > 0.12 && was) this.spark("brushes", d.n, d.spark * (0.6 + 0.4 * this.random()));
      if (d.ball > 7) {
        d.ball = 0;
        d.black = min(1, d.black + 0.25);
        this.spark("brushes", d.n, 1);
        this.say("flashover", d.n);
        if (ctl["main" + d.n]) this.board.trip(d, ctl, this.spark);
      }
    }
    if (squeals >= 0 && shaft.squeal <= 0) { shaft.squeal = 1.4; this.say("squeal", squeals); }
    // --- The line and the house of the cars.
    line.busy = this.crowd;
    const wire = [0, 1].map((i) => !!ctl["feeder" + (i + 1)]);
    line.doors(dt, ctl.doorA, ctl.doorB);
    line.barn.gong += ((ctl.gong ? 1 : 0) - line.barn.gong) * min(1, dt * 8);
    line.tick(dt, this.board.volts, wire, this.wanted);
    this.board.ground = line.short ? 1 : 0;
    const { order } = this;
    order.text = `A car every ${ctl.interval} minutes`;
    order.done = clamp(line.cars / max(1, this.wanted));
    const dark = this.board.volts < 150 ? this.dark + dt : 0;
    if (dark > 0.5 && this.dark <= 0.5) this.say("blackout");
    this.dark = dark;
    if (!!ctl.light !== !!this.board.light) this.say("lights", +!!ctl.light);
    this.board.light = ctl.light;
    this.made.watts = this.board.volts * this.board.amps;
  }
  // How many cars the headway asks for, and how full they are at this time of the evening.
  // The tide comes and goes in an hour and a half, so that a visitor sees both.
  get wanted() { return clamp(round(ROUND / this.ctl.interval), 1, FLEET); }
  get crowd() { return 0.95 + 0.3 * Math.sin((TURN * this.clock) / 5400 + 0.3); }

  couple(dt) {
    const { ctl, shaft } = this, { north: a, south: b } = shaft;
    shaft.clash = max(0, shaft.clash - dt / 60);
    if (ctl.coupling && shaft.joined < 0.5) {
      const apart = abs(a.omega - b.omega), quick = max(a.omega, b.omega);
      if (apart < 0.9 + 0.012 * quick) {
        shaft.joined = 1;
        a.omega = b.omega = (a.omega + b.omega) / 2;
        this.say("coupled", 1);
      } else {
        // The jaws strike and are thrown back. Too often, or too hard, and the shaft gives way.
        ctl.coupling = 0;
        shaft.coupling = 0.6;
        shaft.clash += 0.25 + apart / 24;
        this.say("clash");
        if (shaft.clash > 2.6) { shaft.hot = 1; this.fail("shaft", null); }
      }
    } else if (!ctl.coupling && shaft.joined > 0.5) {
      shaft.joined = 0;
      this.say("coupled", 0);
    }
    shaft.coupling += clamp((ctl.coupling ? 1 : 0) - shaft.coupling, -dt / 0.4, dt / 0.4);
  }

  // A light for a moment: at a panel, at a feeder, at the brushes.
  spark(where, n, power) {
    if (this.flash && this.flash.power > power) return;
    const at = where === "feeder" ? [slab.s, panels[6 + n], 2.2] : where === "panel" ? [slab.s, panels[n - 1], 1.3] : [places[n - 1].s, places[n - 1].commutator, plate.z + 0.12];
    this.flash = { at, power: clamp(power) };
  }

  // --- What breaks, and what mends it ---
  fail(what, where) {
    if (this.wrecked) return;
    const { ctl } = this;
    this.wrecked = { what, where };
    if (what === "wheel" || what === "head") {
      this.engines[where].fail(what);
      ctl["bar" + LETTER[where]] = 0;
    }
    if (what === "crown") {
      this.boilers[where - 1].failed = true;
      Object.assign(ctl, { ["steam" + where]: 0, ["feed" + where]: 0, ["blow" + where]: 0 });
    }
    if (what === "armature") {
      const d = this.dynamos[where - 1];
      d.burnt = true;
      d.on = false;
      Object.assign(ctl, { ["main" + where]: 0, ["equalizer" + where]: 0 });
      this.spark("brushes", where, 1);
    }
    this.say("wreck", this.wrecked);
  }
  // What is broken cannot be put to work, whoever pulls at it.
  keepBroken() {
    const { ctl } = this, { what, where } = this.wrecked;
    if (what === "crown") ctl["steam" + where] = ctl["feed" + where] = 0;
    if (what === "armature") ctl["main" + where] = ctl["equalizer" + where] = 0;
    if (what === "shaft") ctl.coupling = 0;
  }
  mend() {
    const { wrecked, ctl, shaft } = this;
    if (!wrecked) return;
    const { what, where } = wrecked;
    this.wrecked = null;
    if (what === "wheel" || what === "head") {
      const L = LETTER[where], theta = this.engines[where].theta;
      this.engines[where].reset(false);
      this.engines[where].theta = theta % TURN;
      this.engines[where].place();
      Object.assign(ctl, { ["throttle" + L]: 0, ["wrist" + L]: 0, ["hook" + L]: 0, ["cocks" + L]: 1, ["governor" + L]: 1, ["bar" + L]: 0 });
      for (const n of where === "north" ? [1, 2, 3] : [4, 5, 6]) Object.assign(ctl, { ["clutch" + n]: 0, ["main" + n]: 0, ["equalizer" + n]: 0 });
    }
    if (what === "crown") {
      this.boilers[where - 1].reset(45 * psi, true);
      // The others were short of water as well. They are filled before the fires are touched.
      for (const b of this.boilers) if (b.water < 0.3) Object.assign(b, { mass: b.mass + (0.3 - b.water) * GLASS, water: 0.3, dry: 0 });
      Object.assign(ctl, { ["steam" + where]: 0, ["feed" + where]: 0, ["door" + where]: 0, ["damper" + where]: 1 });
    }
    if (what === "armature") {
      this.dynamos[where - 1].reset(false);
      Object.assign(ctl, { ["main" + where]: 0, ["equalizer" + where]: 0, ["clutch" + where]: 0, ["field" + where]: 0.4, ["brushes" + where]: 0 });
    }
    if (what === "shaft") {
      Object.assign(shaft, { hot: 0, oil: 1, grip: 0.95, clash: 0 });
      ctl.coupling = 0;
      for (const d of this.dynamos) ctl["clutch" + d.n] = 0;
    }
    // What was about to break as well gets a little patience.
    for (const side of SIDES) Object.assign(this.engines[side], { strain: 0, trouble: 0 });
    for (const d of this.dynamos) d.heat = min(d.heat, 0.9);
    this.hands = {};
  }

  // --- What is done with one motion ---
  act(id) {
    const { ctl, engines, dynamos, shaft, line, wrecked } = this;
    if (id === "coal" || id === "rake") {
      const b = this.boilers[ctl.boiler - 1];
      if (b.failed) return "wrecked";
      const answer = id === "coal" ? b.stoke() : b.slice();
      if (answer === true) this.say(id === "coal" ? "stoke" : "rake", b.n);
      return answer;
    }
    const engine = /^(oil|card)([NS])$/.exec(id);
    if (engine) {
      const side = engine[2] === "N" ? "north" : "south", e = engines[side];
      if (e.wrecked) return "wrecked";
      if (engine[1] === "card") return e.indicate();
      if (e.oil > 0.93) return "oiled";
      e.oil = 1;
      return true;
    }
    if (id === "dress") {
      if (wrecked?.what === "shaft") return "wrecked";
      if (max(shaft.north.turns, shaft.south.turns) < 0.5) return "beltsStand";
      if (shaft.grip > 1.05) return "dressed";
      shaft.grip = 1.12;
      return true;
    }
    if (id === "oilShaft") {
      if (wrecked?.what === "shaft") return "wrecked";
      if (shaft.oil > 0.93) return "oiled";
      shaft.oil = 1;
      return true;
    }
    if (["sand", "flash", "oilDynamo"].includes(id)) {
      const d = dynamos[ctl.dynamo - 1];
      if (d.burnt) return "wrecked";
      if (id === "oilDynamo") {
        if (d.oil > 0.93) return "oiled";
        d.oil = 1;
        return true;
      }
      if (id === "sand") {
        if (d.turns < 2) return "mustTurn";
        if (d.black < 0.06) return "bright";
        d.black = max(0.02, d.black - 0.4);
        this.say("sand", d.n);
        return true;
      }
      if (ctl["main" + d.n]) return "onBars";
      if (d.volts > 60) return "magnetic";
      d.residual = 0.03;
      d.flux = max(d.flux, 0.09);
      this.spark("brushes", d.n, 0.25);
      this.say("flashField", d.n);
      return true;
    }
    if (id === "send") return line.send(this.board.volts);
    if (id === "recall") return line.recall();
    if (id === "telephone") return line.answer();
    return "unknown";
  }

  // --- The crew. Each has one round of work, which begins with a look at how things are. ---
  work(dt) {
    for (const k of stations) {
      const mine = !!this.crew[k], hand = this.hands[k];
      if (mine !== (hand ? hand.on : null)) {
        // Whoever lets go lets go of the lever too.
        if (hand && mine) this.loosen([k]);
        else if (hand) for (const id of hand.held) this.ctl[id] = 0;
        this.hands[k] = { on: mine, wait: mine ? 0.2 + (hand ? 1 : 0) : 0, round: mine ? crews[k](this) : null, held: [] };
        if (mine && hand) this.say("crewStart", k);
        if (!mine) this.notes[k] = "";
      }
      const at = this.hands[k];
      if (!at.round || (at.wait -= dt) > 0) continue;
      at.wait = max(0, at.wait + (at.round.next().value ?? 0.5));
      at.held = holds[k].map((id) => keyOf(id, this.ctl)).filter((id) => this.ctl[id]);
    }
  }
}
export { FAST, intervals, VOLTS };
