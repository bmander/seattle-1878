import { clamp } from "../maths.js";
import { dynamo as plate, ratios } from "./powerPlan.js";
import { SPEED } from "./powerSteamEngine.js";
// The electric side of the power house: six compound wound dynamos of 62 kilowatts, the bars
// that join them, two wires with their breakers, the cars that hang on them, and the cars in
// the house. No drawing. Volts, amperes, radians a second. The curves are estimates after
// what such machines did about 1890.
const { abs, floor, max, min, PI } = Math;
const TURN = 2 * PI;
export const RATED = plate.amps, VOLTS = plate.volts;
export const FAST = TURN * SPEED * ratios.line * ratios.dynamo; // radians a second at which the plate is right
export const ARMATURE = 9; // kg m2
const OHMS = 0.22; // of the armature, the brushes, the series coil and the cable
const COMPOUND = 0.36; // what the series coil adds at full load, as a share of the shunt field
const YOKE = 1.5; // seconds in which the iron follows the field
const FILM = 5; // volts that the brushes and the film on the copper take. The common trace of magnetism makes fifteen, a lost one two, and that does not get through
const TRIPS = 290; // amperes that its own switch does not hold for long
const HOLDS = 600; // amperes at which the magnet of a feeder breaker lets go
const LAMPS = 6; // amperes for the lamps of the house

// What a field makes, both as shares of the rated. The iron fills up: twice the field is far
// from twice the volts. That bend is what lets a dynamo settle at a voltage of its own.
export const saturation = (f) => (1.455 * f) / (0.5 + f);
// The shunt field for a place of the rheostat, at the full volts. With the lever at nothing it is a third, and the machine stays at some ninety volts.
export const shunt = (field) => 0.32 + 1.13 * field;

export class Dynamo {
  constructor(n) {
    this.n = n;
    this.names = Object.fromEntries(["clutch", "main", "equalizer", "field", "brushes"].map((id) => [id, id + n])); // of its controls
    this.reset();
  }
  reset(on = true) {
    Object.assign(this, {
      pulley: 0, theta: 0, turns: on ? (FAST / TURN) : 0, omega: on ? FAST : 0, drum: on ? FAST / ratios.dynamo : 0, // drum: how fast its pulley on the line shaft goes
      clutch: +on, slipping: 0, squeal: 0, glaze: 0,
      volts: on ? VOLTS : 0, amps: 0, field: 0.55, flux: on ? 1.03 : 0.03, residual: 0.03, series: 0, emf: 0,
      rocker: on ? 0.35 : 0, spark: 0, black: 0.12, heat: on ? 0.4 : 0.1, hot: 0, oil: 0.85, on, tripped: false, motoring: false,
      strain: 0, reversed: 0, ball: 0, burnt: false, torque: 0, next: 0, skid: 0, rub: 0, fast: on, built: on,
    });
  }
  // The place of the brushes where they do not spark moves on as the load grows.
  get neutral() { return clamp((0.62 * this.amps) / RATED, -1, 1); }
  get worth() { return (VOLTS * this.flux * this.omega) / FAST; }
  // One small step of the current. bus is the voltage of the bars, or null while the switch is open.
  settle(dt, bus, amps, series, brushes) {
    this.emf = this.worth;
    this.amps = amps;
    this.volts = bus ?? this.emf;
    this.series = series;
    const f = (max(0, this.volts - FILM) / VOLTS) * shunt(this.field) + (COMPOUND * series) / RATED - (0.05 * max(0, brushes) * abs(amps)) / RATED;
    this.flux += ((this.burnt ? 0 : this.residual + saturation(max(0, f))) - this.flux) * (dt / YOKE);
    // The push against the belt, or with it, when the bars drive the machine.
    this.torque = (VOLTS * this.flux * amps) / FAST;
  }
  // What goes slowly: heat, sparks, black, oil. Runs thirty times a second.
  tick(dt, brushes, say) {
    const load = abs(this.amps) / RATED, moving = clamp(this.turns / 3);
    this.rocker += clamp(brushes - this.rocker, -1.5 * dt, 1.5 * dt);
    const live = moving * clamp(this.volts / 220) * (0.25 + 0.75 * min(1.2, load));
    const wrong = max(0, abs(this.rocker - this.neutral) - 0.26);
    const want = clamp((1.15 * wrong + 0.45 * max(0, this.black - 0.35) + 0.5 * max(0, load - 1.45)) * live);
    this.spark += (want - this.spark) * min(1, dt * 7);
    this.black = clamp(this.black + dt * (0.007 * this.spark + 0.00006 * load * moving));
    this.motoring = this.amps < -4;
    // A machine that is driven hard by the others loses its magnetism.
    this.reversed = this.amps < -70 ? this.reversed + dt : 0;
    if (this.reversed > 2.5 && this.residual > 0.01) { this.residual = 0.004; say("unmagnetized", this.n); }
    // Sparks that reach round the commutator from brush to brush.
    this.ball = this.spark > 0.85 ? this.ball + dt : max(0, this.ball - dt);
    const cool = this.turns > 2 ? 1 : 0.35;
    this.heat = max(0, this.heat + dt * ((0.62 * load * load + 0.25 * this.spark) / 200 - ((this.heat - 0.1) * cool) / 200));
    this.oil = max(0, this.oil - (dt * clamp((this.omega / FAST))) / 2400);
    const dry = max(0, 0.2 - this.oil) / 0.2;
    this.hot = clamp(this.hot + dt * ((dry * moving) / 220 - (this.hot / 350) * (dry ? 0.25 : 3)));
    this.glaze = max(0, this.glaze - (dt * this.glaze) / 200);
    return this.heat > 1.25 && !this.burnt;
  }
  get drag() { return (10 + 16 * (this.omega / FAST) ** 2 + 160 * this.hot * this.hot + (this.burnt ? 40 : 0)) * (1 + Math.exp(-this.omega)); }
}

// The bars of the board. All machines whose switch is closed press on them at once, and the
// wires and the lamps draw. It is a matter of a few milliseconds in truth, so it is solved
// at once here.
export class Board {
  constructor(dynamos, say) {
    this.dynamos = dynamos;
    this.say = say;
    this.reset();
  }
  reset(on = true) {
    this.volts = on ? VOLTS : 0;
    this.amps = 0;
    this.ground = 0;
    this.feeders = [0, 1].map(() => ({ amps: 0, open: false, arc: 0, over: 0 }));
    this.light = 0;
    this.joined = [false, false, false, false, false, false];
  }
  // draws: the conductance of each of the two wires as the line sees it now.
  tick(dt, ctl, draws, flash) {
    const { dynamos, feeders } = this;
    const lamps = ctl.light ? LAMPS / VOLTS : 0;
    let g = lamps, e = 0, k = 0, series = 0, tied = 0;
    if (ctl.feeder1) g += draws[0];
    if (ctl.feeder2) g += draws[1];
    for (const d of dynamos) if (ctl[d.names.main]) { e += d.worth / OHMS; k += 1 / OHMS; }
    const volts = k + g > 0 ? e / (k + g) : 0;
    this.volts = k ? volts : this.volts * (1 - min(1, 20 * dt));
    this.amps = 0;
    for (const d of dynamos) {
      const on = !!ctl[d.names.main], amps = on ? (d.worth - volts) / OHMS : 0;
      d.next = amps;
      if (on) this.amps += max(0, amps);
      if (ctl[d.names.equalizer]) { tied++; series += amps; }
    }
    for (let i = 0; i < 6; i++) {
      const d = dynamos[i], on = !!ctl[d.names.main], { next } = d;
      d.field = ctl[d.names.field];
      if (on && !this.joined[i]) {
        // The moment of closing shows whether the volts were alike.
        d.tripped = false;
        if (abs(next) > 110) { this.say("surge", d.n); flash("panel", d.n, clamp(abs(next) / 500, 0.3)); }
        else this.say("onBus", d.n);
      }
      if (!on && this.joined[i] && abs(d.amps) > 25) flash("panel", d.n, clamp(abs(d.amps) / 200, 0.15, 0.8));
      this.joined[i] = on;
      // Joined by the equalizer, all the series coils carry the same. Without it each carries its own.
      d.settle(dt, on ? volts : null, next, ctl[d.names.equalizer] ? series / tied : on ? next : 0, d.rocker);
      d.on = on;
      const over = (next / TRIPS) ** 2 - 1;
      d.strain = on ? max(0, d.strain + dt * max(-1, over)) : 0;
      if (d.strain > 0.45) this.trip(d, ctl, flash);
    }
    for (let i = 0; i < 2; i++) {
      const f = feeders[i], on = !!(i ? ctl.feeder2 : ctl.feeder1);
      f.amps = on ? draws[i] * volts : 0;
      f.arc = max(0, f.arc - dt / 0.7);
      f.over = f.amps > HOLDS ? f.over + dt : 0;
      if (f.over > 0.03) {
        ctl["feeder" + (i + 1)] = 0;
        f.open = true;
        f.arc = 1;
        f.over = 0;
        flash("feeder", i, 1);
        this.say("breaker", i + 1);
      } else if (on && f.open) f.open = false;
    }
    this.lamps = ctl.light ? this.volts / VOLTS : 0;
  }
  trip(d, ctl, flash) {
    ctl["main" + d.n] = 0;
    d.tripped = true;
    d.strain = 0;
    flash("panel", d.n, 0.9);
    this.say("trip", d.n);
  }
}

// --- The line. Two wires, one to the west and south, one to the north and east. Every car
// goes out and back on one of them.
export const ROUND = 54; // minutes for a car to come round again
export const FLEET = 12; // cars that belong to the house
const WIRE = [0.04, 0.42]; // ohms of the feeder, and of the trolley wire to its far end with the rails back
const HILLS = [[0.06, 0.13], [0.31, 0.38], [0.6, 0.67], [0.86, 0.91]]; // where the round climbs, ours
const NUMBERS = [3, 7, 5, 1, 2, 4, 6, 8, 9, 10, 11, 12];
export const CARLONG = 7, GAP = 7.6; // metres
const DEEP = [32.4, 32.4]; // the middle of the car that stands farthest in, on each track
export const ROOM = [4, 4];
const FRONT = 6; // a car whose middle is east of this is clear of the doors

export class Line {
  constructor(random, say) {
    this.random = random;
    this.say = say;
  }
  reset(out = 9) {
    this.clock = 0;
    this.out = [];
    this.barn = { north: 0, south: 0, cars: [], ringing: false, gong: 0, bell: 0 };
    const away = NUMBERS.slice(NUMBERS.length - out), home = NUMBERS.slice(0, NUMBERS.length - out);
    away.forEach((no, i) => this.run(no, (i + 0.5 * this.random()) / out));
    // Those in the house stand as deep as they can, on both tracks.
    home.forEach((no, i) => { const track = i % 2; this.barn.cars.push({ no, track, s: DEEP[track] - GAP * floor(i / 2), v: 0, going: null }); });
    this.wanted = this.cars = out;
    this.running = 0;
    this.stuck = 0;
    this.calls = 0; // cars that are told to come in
    this.coming = []; // seconds until one stands at the doors
    this.crewed = 0; // seconds for which the gong has called a crew
    this.short = null; // { wire, ohms, left, what }
    this.next = 260 + 500 * this.random();
    this.dead = [0, 0];
    this.rung = 0;
    this.told = -1;
    this.news = null;
    this.draws = [0, 0];
    this.busy = 1; // how many people ride, by the time of the evening
    this.moved = 0; // car rounds
  }
  run(no, x) {
    const many = [0, 1].map((w) => this.out.filter((c) => c.wire === w).length);
    this.out.push({ no, x, wire: many[1] < many[0] ? 1 : 0, how: "run", left: 4 + 14 * this.random(), amps: 0, volts: VOLTS, load: 0.85 + 0.3 * this.random() });
  }

  // What the cars want, as conductances. Runs thirty times a second. alive: is each wire closed?
  tick(dt, bus, alive, wanted) {
    this.clock += dt;
    this.wanted = wanted;
    const { random } = this, sums = [0, 0];
    this.running = this.stuck = 0;
    this.hardest(dt, alive, bus);
    for (const c of this.out) {
      const { wire } = c, far = 1 - abs(2 * c.x - 1), ohms = 0.05 + WIRE[1] * far, dead = !alive[wire] || bus < 60 || this.short?.wire === wire;
      const volts = (c.volts = dead ? 0 : (bus - this.draws[wire] * bus * WIRE[0]) / (1 + (ohms * c.g || 0)));
      const s = clamp(volts / VOLTS, 0, 1.2);
      if (volts < 270) {
        // Not enough to start or to climb. The motorman waits, and tries again after a while.
        if (c.how !== "stuck" && (volts < 200 || c.how !== "stop")) c.how = "stuck";
        c.left = 2 + 38 * random();
      }
      c.left -= dt * (c.how === "stop" || c.how === "stuck" ? 1 : clamp(s, 0.3));
      if (c.left <= 0) {
        if ((c.how === "stop" || c.how === "stuck") && this.close(c)) c.left = 3 + 4 * random();
        else if (c.how === "stop" || c.how === "stuck") { c.how = "start"; c.left = 6.5; }
        else if (c.how === "start") { c.how = "run"; c.left = 7 + 15 * random(); }
        else if (c.how === "run") { c.how = "coast"; c.left = 3 + 7 * random(); }
        else { c.how = "stop"; c.left = 5 + 9 * random(); }
      }
      const climbs = HILLS.some(([a, b]) => c.x > a && c.x < b);
      let want = 1.6; // its lamps
      if (c.how === "start") want = 106 - 8 * (6.5 - c.left) + (climbs ? 22 : 0);
      else if (c.how === "run") want = climbs ? 86 : 42;
      else if (c.how === "coast" && climbs) want = 58;
      if (c.how === "stuck") { want = 0; this.stuck++; }
      else if (c.how !== "stop") {
        this.running++;
        c.x += (dt * s) / (ROUND * 60 * 0.72);
        if (c.x >= 1) { c.x -= 1; this.moved++; }
      }
      c.g = (want * c.load * this.busy) / VOLTS;
      c.amps = c.g * volts;
      if (alive[wire]) sums[wire] += c.g / (1 + c.g * ohms);
    }
    for (const w of [0, 1]) {
      if (this.short?.wire === w) sums[w] += 1 / this.short.ohms;
      this.draws[w] = sums[w] / (1 + sums[w] * WIRE[0]);
    }
    this.cars = this.out.length;
    this.roll(dt, bus);
  }
  // A motorman who sees the car ahead of him waits a little, so that they do not bunch.
  close(c) {
    let gap = 1;
    for (const o of this.out) if (o !== c && o.wire === c.wire) gap = min(gap, (o.x - c.x + 1) % 1);
    return gap < 0.9 / this.out.length;
  }
  // Now and then a wire falls, or a flash jumps over somewhere.
  hardest(dt, alive, bus) {
    const { random, barn } = this;
    this.next -= dt;
    if (this.next <= 0 && !this.short && this.out.length) {
      this.next = 480 + 900 * random();
      this.fault(random() < 0.55 ? "flash" : "wire", random() < 0.5 ? 0 : 1);
    }
    const s = this.short;
    if (s) {
      s.left -= dt;
      if (s.left <= 0) {
        this.short = null;
        if (s.what === "wire") { this.say("cleared", s.wire + 1); barn.bell = max(barn.bell, 14); this.news = "clear"; }
      }
    }
    // People on the line ask by telephone what has become of the current.
    for (const w of [0, 1]) this.dead[w] = this.out.length && (!alive[w] || bus < 200) ? this.dead[w] + dt : 0;
    this.rung -= dt;
    if (max(...this.dead) > 22 && this.rung <= 0) { barn.bell = 25; this.rung = 75; this.news = null; }
    const was = barn.ringing;
    barn.bell = max(0, barn.bell - dt);
    barn.ringing = barn.bell > 0;
    if (barn.ringing && !was) this.say("ring");
  }
  fault(what, wire, left = what === "flash" ? 1.2 : 25 + 55 * this.random()) {
    this.short = { what, wire, ohms: what === "flash" ? 0.3 : 0.18 + 0.15 * this.random(), left };
    this.say("shorted", wire + 1);
  }
  answer() {
    const { barn } = this;
    if (!barn.ringing) return "quiet";
    barn.bell = 0;
    barn.ringing = false;
    const wire = this.dead[0] >= this.dead[1] ? 0 : 1;
    this.told = this.news !== "clear" && this.short?.what === "wire" ? this.short.wire : -1; // where the electrician need not try for now
    this.say("telephone", this.news === "clear" ? "clear" : this.short?.what === "wire" ? "down" + (this.short.wire + 1) : this.dead[wire] ? "dead" + (wire + 1) : "well");
    this.news = null;
    return true;
  }

  // --- The house. The cars back out as they came, so the last one in is the first one out.
  lane(track) { return this.barn.cars.filter((c) => c.track === track); }
  door(track) { return track ? this.barn.south : this.barn.north; }
  // Which car can go next, or why none can.
  ready(bus) {
    const { cars } = this.barn;
    if (!cars.some((c) => c.going !== "out")) return "noCar";
    if (bus < 280) return "noCurrent";
    if (cars.some((c) => c.going === "out")) return "leaving";
    let best = null;
    for (const track of [0, 1]) {
      const lane = this.lane(track), first = lane.reduce((a, b) => (b.s < a.s ? b : a), lane[0]);
      if (!first || lane.some((c) => c.going === "in")) continue;
      const open = this.door(track) > 0.95;
      if (!best || (open && !best.open) || (open === best.open && lane.length > best.many)) best = { car: first, track, open, many: lane.length };
    }
    return best ?? "leaving";
  }
  send(bus) {
    const best = this.ready(bus);
    if (typeof best === "string") return best;
    if (!best.open) return "doorsShut";
    best.car.going = "out";
    best.car.wait = this.crewed > 0 ? 0.4 : 5; // for its crew, if the gong has not called them
    this.crewed = 0;
    return true;
  }
  recall() {
    if (!this.out.length || this.coming.length >= this.out.length) return "noneOut";
    if (this.coming.length) return "called";
    if (!this.free()) return "full";
    // The next car that comes by. That may take minutes in truth, here it is soon at the door.
    this.coming.push(8 + 12 * this.random());
    return true;
  }
  free() {
    const rooms = [0, 1].map((t) => ROOM[t] - this.lane(t).length);
    if (rooms[0] <= 0 && rooms[1] <= 0) return null;
    const usable = [0, 1].filter((t) => rooms[t] > 0 && !this.lane(t).some((c) => c.going));
    if (!usable.length) return null;
    const open = usable.filter((t) => this.door(t) > 0.95), from = open.length ? open : usable;
    return { track: from.reduce((a, b) => (rooms[b] > rooms[a] ? b : a)), open: open.length > 0 };
  }
  roll(dt, bus) {
    const { barn } = this;
    this.crewed = max(0, this.crewed - dt);
    if (barn.gong > 0.5) this.crewed = 60;
    if (this.coming.length) {
      this.coming[0] = max(0, this.coming[0] - dt);
      const at = this.free();
      if (!this.coming[0] && at?.open && bus > 280) {
        const live = this.out.filter((c) => c.how !== "stuck"), share = (c) => this.out.filter((o) => o.wire === c.wire).length;
        const c = live.reduce((a, b) => (share(b) + b.x > share(a) + a.x ? b : a), live[0]);
        if (c) {
          this.coming.shift();
          this.out.splice(this.out.indexOf(c), 1);
          const lane = this.lane(at.track), to = lane.length ? min(...lane.map((q) => q.s)) - GAP : DEEP[at.track];
          barn.cars.push({ no: c.no, track: at.track, s: -7, v: 0, going: "in", to, wait: 0 });
          this.say("carIn", c.no);
        }
      }
    }
    for (const c of barn.cars) {
      if (!c.going) continue;
      if (c.wait > 0) {
        if ((c.wait -= dt) > 0) continue;
        this.say("carOut", c.no);
      }
      // It creeps on the first notch. Without current it stands where it is.
      const way = c.going === "in" ? 1 : -1, end = c.going === "in" ? c.to : -7.2, rest = way * (end - c.s);
      const want = bus < 230 ? 0 : min(1.7, 0.15 + rest * 0.9);
      c.v += clamp(want - c.v, -1.2 * dt, 0.5 * dt);
      c.s += way * min(rest, c.v * dt);
      if (rest < 0.02) {
        if (c.going === "out") { c.gone = true; this.run(c.no, 0.002); } else { c.s = end; c.v = 0; }
        c.going = null;
      }
    }
    if (barn.cars.some((c) => c.gone)) barn.cars = barn.cars.filter((c) => !c.gone);
  }
  // Doors do not shut on a car.
  doors(dt, north, south) {
    const { barn } = this;
    ["north", "south"].forEach((side, track) => {
      const want = [north, south][track] ? 1 : 0, blocked = barn.cars.some((c) => c.track === track && (c.going || c.s < FRONT + 0.2));
      if (want < barn[side] && blocked) return;
      barn[side] = clamp(barn[side] + clamp(want - barn[side], -dt / 3.2, dt / 3.2));
    });
  }
}
