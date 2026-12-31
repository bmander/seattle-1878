import { clamp } from "../maths.js";
// A steam locomotive and its train as a working machine: fire, water, steam,
// cylinders, wheels and brakes. No drawing and no sound here, so the tests can
// drive one from end to end. SI units, pressures in kPa above the air.
const { abs, cos, sin, min, max, sign, PI } = Math;
const g = 9.81;
const STEP = 1 / 240;
const UP = 0.62; // of her pressure, with which she can go to work
const THIN = 0.2; // of a full bed of fuel, below which the fire wants more

// Saturated steam, close enough between 1 and 12 bar.
const boiling = (kPa) => 100 * ((kPa + 101) / 101) ** 0.25;
const pressureAt = (c) => 101 * (c / 100) ** 4 - 101;
const steamMass = (kPa) => 0.0053 * (kPa + 101); // kg per cubic metre

const fresh = () => ({
  throttle: 0, reverse: 0, brake: 1, blower: 0, damper: 0.7, feeds: [0, 0],
  cocks: false, sand: false, door: false, bell: false, whistle: 0, lamp: true,
});

export class Locomotive {
  constructor(spec, line) {
    this.spec = spec;
    this.line = line;
    this.area = (PI * spec.bore ** 2) / 4;
    this.crank = spec.stroke / 2;
    // The yard that she works in, see yard.js, or her road through the network, see src/rails/road.js.
    // Without one she has a single track and a single string of cars.
    this.yard = null;
    this.reset();
  }
  reset() {
    const { spec } = this;
    this.bounds = spec.limits ?? [0, this.line.length]; // the free road. Trains on the track ahead shorten it.
    this.wet = spec.wet ?? [];
    this.held = false; // on a table that turns
    this.meets = { ahead: null, behind: null }; // cars that stand on her road
    // The cars that she holds, from the engine outward. load runs from 0, empty, to 1. Those that are
    // not all alike have a length, a gap, a mass and a tare of their own.
    this.behind = Array.from({ length: spec.cars?.count ?? 0 }, (_, id) => ({ id, load: spec.cars.load ? 1 : 0 }));
    this.before = [];
    this.weigh();
    this.s = spec.front ?? spec.length; // the front coupler, metres along the line
    this.mend();
    this.yard?.reset(this);
  }
  // As she leaves the shops, with steam up and her cars tied down, on the spot where she stands.
  mend() {
    const { spec } = this;
    this.ctl = fresh();
    this.v = 0;
    this.rim = 0; // speed of the driving wheels at the tread
    this.theta = 0.6;
    this.boiler = { water: spec.boiler, t: boiling(spec.pressure * 0.9) };
    this.fire = { fuel: 0.72, green: 0, glow: 0.8, lit: 1 };
    this.firingUp = false; // from a cold boiler to the first steam. The Express has a "raising" of her own
    this.feeding = [0, 0]; // water into the boiler, kg a second
    this.tank = spec.tank;
    this.bunker = spec.fuelLoad;
    this.sandbox = 1;
    this.chest = 0;
    this.pipe = 0; // steam to the stack, kg a second
    this.beat = 0;
    this.condensate = 0.35;
    this.cylinders = 35; // degrees
    this.popped = false;
    this.slipping = false;
    this.wrecked = null;
    this.trouble = 0;
    this.lean = 0;
    this.draw = this.tug = 0;
    this.fireman = true;
    this.hands = { t: 0, charge: 0, wait: 2 };
    this.brakes = 1; // of the cars, wound by the brakemen
    this.brakesTo = 1;
    this.coupled = !this.yard || this.behind.length > 0;
    this.rake = { s: this.s - spec.length, v: 0 };
    this.toots = [];
    this.tooting = 0;
    this.quiet = 0;
    this.clock = 0;
    this.travelled = 0;
    this.events = [];
    this.left = 0;
  }
  // In the morning, with a cold boiler and nobody aboard. The water stands in the glass from the day before.
  chill() {
    Object.assign(this.boiler, { t: 15, water: this.spec.boiler });
    this.fire = { fuel: 0, green: 0, glow: 0, lit: 0 };
    this.cylinders = 15;
    this.condensate = 0.35;
    this.ctl.damper = 0.1;
    this.firingUp = true;
    this.fireman = false;
  }
  // A match to what lies on the grate. Answers why it does not burn, or true.
  light() {
    const { fire, ctl } = this;
    if (fire.lit) return "burns";
    if (!ctl.door) return "doorShut";
    if (fire.fuel < 0.3) return "noWood";
    fire.lit = 1;
    this.say("lit");
    return true;
  }
  // Why the hours cannot be left to go by while steam comes up, or nothing if they can.
  get stays() {
    if (this.wrecked) return "wrecked";
    if (!this.firingUp) return "hasSteam";
    return this.fireman ? null : !this.fire.lit ? "noFire" : this.ctl.door ? "doorOpen" : this.ctl.damper < 0.5 ? "damperShut" : this.fire.fuel < THIN ? "thinFire" : null;
  }
  // So many seconds more for the boiler alone, until there is steam or the fire wants wood. Tells how many went by.
  pass(seconds) {
    let t = 0;
    for (; t < seconds && !this.stays; t += 0.1) {
      if (this.fireman) this.tend(0.1);
      this.steam(0.1);
    }
    return t;
  }
  // Weights and places of the cars behind and before her, when some come, go or are filled.
  weigh() {
    const common = this.spec.cars ?? {};
    const mass = (car) => { const full = car.mass ?? common.mass, empty = car.tare ?? common.tare ?? full; return empty + (full - empty) * car.load; };
    // Metres from her coupler to the middle of each car, and to the far end of the last one.
    const string = (cars) => {
      let far = 0, gap = this.gap;
      const middles = cars.map((car) => {
        const long = car.length ?? common.length, own = car.gap ?? common.gap;
        far += (gap + own) / 2 + long;
        gap = own;
        return far - long / 2;
      });
      return { middles, far, gap };
    };
    this.strings = [string(this.behind), string(this.before)];
    this.masses = [this.behind.map(mass), this.before.map(mass)];
    [this.trainMass, this.leadMass] = this.masses.map((m) => m.reduce((a, b) => a + b, 0));
  }
  say(type, detail) {
    if (this.events.length < 200) this.events.push([type, detail]);
  }
  take() {
    const { events } = this;
    this.events = [];
    return events;
  }

  // What the gauges show.
  get pressure() { return max(0, pressureAt(this.boiler.t)); }
  // The fire that the stack shows.
  get smoke() { return this.fire; }
  get level() {
    // The glass stands at the back. On a rising grade the water runs back into it.
    const lean = this.line.grade(this.s - this.spec.length / 2, 3);
    return this.water + clamp(lean * 3.2, -0.3, 0.3);
  }
  get water() { return (this.boiler.water / this.spec.boiler - 0.8) / 0.4; }
  get cutoff() { return abs(this.ctl.reverse) < 0.05 ? 0 : 0.1 + 0.74 * abs(this.ctl.reverse); }
  get moving() { return abs(this.v) > 0.02 || abs(this.rim) > 0.02; }
  get turns() { return this.rim / (2 * PI * this.spec.drivers); }
  // Metres between two couplers that hold each other, half of it on either side.
  get gap() { return this.spec.gap ?? this.spec.cars?.gap ?? 0.7; }
  long(car) { return car.length ?? this.spec.cars.length; }
  get rakeLength() { return this.strings[0].far; }
  // Where the middle of each car is, the nearest to the engine first.
  placesBehind() { return this.strings[0].middles.map((d) => this.rake.s - d); }
  placesBefore() { return this.strings[1].middles.map((d) => this.s + d); }
  // Whether there are brakemen to hear the whistle.
  get crewed() { return this.coupled || this.before.length > 0; }
  // The front of whatever she pushes.
  get nose() { return this.s + this.strings[1].far; }
  get tail() { return this.rake.s - this.rakeLength; }
  // The hind end of whatever moves with the engine.
  get rear() { return this.coupled ? this.tail : this.s - this.spec.length; }
  get busy() { return this.moving || abs(this.rake.v) > 0.01 || this.ctl.throttle > 0; }

  // Shut everything that could move her. For an engine that is left alone.
  // keep: whoever has had the fire keeps it.
  secure(keep = false) {
    Object.assign(this.ctl, { throttle: 0, brake: 1, whistle: 0, bell: false, sand: false, cocks: false, blower: 0, door: false });
    this.ctl.feeds.fill(0);
    this.brakesTo = 1;
    if (!keep) this.fireman = true;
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
    if (!this.wrecked) this.crew(dt);
    this.steam(dt);
    this.run(dt);
  }

  // One charge on the fire. The door has to be open. Answers whether it went in.
  stoke() {
    const { fire, spec, ctl } = this, { fuel } = spec;
    if (!ctl.door) return this.say("shut");
    if (this.bunker < fuel.charge) return this.say("noFuel");
    this.bunker -= fuel.charge;
    fire.fuel += fuel.charge / fuel.bed;
    fire.green += fuel.charge / fuel.bed;
    this.say("stoke");
    return true;
  }

  // At either end of the road, and where she stood at first, there is water, fuel
  // and sand to be had. Tells whether she needed much.
  supply(dt) {
    const { spec } = this;
    if (abs(this.v) > 0.02 || !this.atWater()) return false;
    const low = this.tank < spec.tank * 0.7 || this.bunker < spec.fuelLoad * 0.7;
    this.tank = min(spec.tank, this.tank + 25 * dt);
    this.bunker = min(spec.fuelLoad, this.bunker + 14 * dt);
    this.sandbox = min(1, this.sandbox + 0.03 * dt);
    return low;
  }

  atWater() {
    const { spec, line, yard } = this;
    if (yard?.water) return yard.water();
    const stands = [...spec.limits, spec.front];
    if (!yard) return stands.some((s) => abs(s - this.s) < 25 || abs(s - this.tail) < 25);
    const [x, y] = line.at(this.s);
    return stands.some((u) => { const [a, b] = yard.tracks[0].at(u); return Math.hypot(a - x, b - y) < 40; });
  }

  crew(dt) {
    this.signals(dt);
    if (this.fireman) this.tend(dt);
  }
  signals(dt) {
    const { ctl } = this;
    // Whistle signals to the brakemen. One short, down brakes. Two, off brakes.
    if (ctl.whistle > 0.3 && this.pressure > 60) {
      this.tooting += dt;
      this.quiet = 0;
    } else {
      if (this.tooting > 0.05) this.toots.push(this.tooting);
      this.tooting = 0;
      this.quiet += dt;
      if (this.toots.length && this.quiet > 0.85) {
        const short = this.toots.every((t) => t < 0.95), n = this.toots.length;
        this.toots = [];
        if (short && this.crewed) {
          if (n === 1) this.brakesTo = 1;
          if (n === 2) this.brakesTo = 0;
        }
        this.say("signal", short ? n : 0);
      }
    }
    if (this.crewed || this.brakesTo === 1)
      this.brakes += clamp(this.brakesTo - this.brakes, -dt / 4, dt / 7);
  }
  // The fireman: a charge at a time, the feed by the glass, the blower when she lags.
  tend(dt) {
    const { ctl, hands, spec, fire } = this;
    hands.wait -= dt;
    if (hands.t > 0) {
      hands.t -= dt;
      if (hands.charge && hands.t < 1.1) {
        this.stoke();
        if (!fire.lit && fire.fuel > 0.45) this.light();
        hands.charge = 0;
      }
      if (hands.t <= 0) ctl.door = false;
    } else if (hands.wait <= 0) {
      hands.wait = 0.7;
      const p = this.pressure / spec.pressure, working = ctl.throttle > 0.1 && this.moving;
      if (fire.fuel < (working ? 0.78 : 0.5) && fire.green < 0.16 && this.bunker > spec.fuel.charge) {
        ctl.door = true;
        Object.assign(hands, { t: 2.2, charge: 1, wait: 4 });
      }
      ctl.damper = p > 0.99 && !working ? 0.1 : p > 0.94 && !working ? 0.35 : 1;
      ctl.blower = !working && p < 0.86 ? 0.6 : working && p < 0.7 ? 0.35 : 0;
      const level = this.water, want = level < 0.5 ? 1 : level > 0.62 ? 0 : null;
      if (want !== null) {
        const able = spec.feeds.map((f) => f.kind === "pump" ? abs(this.turns) > 0.1 : this.pressure > 250);
        const urgent = level < 0.32 || spec.feeds.every((f) => f.kind === "pump");
        let used = 0;
        spec.feeds.forEach((f, i) => {
          const on = want && (able[i] || !able.includes(true) && f.kind === "pump") && (urgent || !used) && (p > 0.62 || level < 0.25);
          if (on) used++;
          ctl.feeds[i] = on ? 1 : 0;
        });
      }
    }
  }

  steam(dt) {
    const { ctl, spec, boiler, fire } = this, p = this.pressure;
    const alive = !this.wrecked || this.wrecked === "track";
    // Fire. The exhaust draws it, or the blower, or only the height of the stack.
    const blast = min(1.15, this.pipe / (spec.grate * 0.42));
    const draft = (0.045 + (this.firingUp ? 0.1 : 0) + 0.24 * ctl.blower * clamp(p / 300) + blast) * (0.12 + 0.88 * ctl.damper) * (ctl.door ? 0.42 : 1);
    fire.green = max(0, fire.green - (dt * (0.4 + draft) * 0.25) / spec.fuel.catches * 1.6);
    const thick = fire.fuel > 1 ? max(0.3, 1 - 1.3 * (fire.fuel - 1)) : min(1, fire.fuel / 0.42);
    const lively = thick * (1 - 0.55 * clamp(fire.green / max(0.05, fire.fuel)));
    fire.glow += (fire.lit * lively * (0.35 + 0.65 * min(1, draft * 1.6)) - fire.glow) * dt * 0.5;
    const burn = alive && fire.lit ? spec.grate * 0.155 * draft * lively : 0;
    fire.fuel = max(0, fire.fuel - (burn * dt) / spec.fuel.bed);
    const covered = clamp((this.water + 0.25) / 0.25);
    let heat = burn * spec.fuel.heat * 0.56 * covered - 9 * spec.grate * (boiler.t / 170) ** 2;
    let used = 0;
    // Feed. A pump turns with the crosshead. An injector lifts with live steam.
    this.feeding = spec.feeds.map((f, i) => {
      // Above the glass the check valve holds against no more water. She primes long before.
      if (!ctl.feeds[i] || this.tank <= 0 || !alive || this.water > 1.3) return 0;
      const rate = f.kind === "pump" ? ctl.feeds[i] * f.stroke * abs(this.turns)
        : p > 170 ? ctl.feeds[i] * f.rate * min(1, p / 600) : 0;
      this.tank -= rate * dt;
      boiler.water += rate * dt;
      heat += rate * (f.kind === "pump" ? 60 : 340);
      if (f.kind === "injector") used += rate * 0.1;
      return rate;
    });
    if (ctl.blower) used += 0.028 * ctl.blower * (p / 900) * spec.grate ** 0.5;
    if (ctl.whistle) used += 0.11 * ctl.whistle * (p / 900);
    // The safety valve opens at a pound or two over, and shuts well under.
    if (p > spec.pressure * 1.02) this.popped = true;
    if (p < spec.pressure * 0.965) this.popped = false;
    // The further it is over, the wider it stands open, as wide as the hottest fire needs.
    if (this.popped) used += 0.3 * spec.grate * (1 + 70 * max(0, p / spec.pressure - 1.02));
    if (this.wrecked === "plug") {
      used += 0.5;
      fire.fuel = max(0, fire.fuel - dt * 0.1);
    }

    // Steam chest, between the throttle and the valves.
    const swept = 4 * this.area * spec.stroke * abs(this.turns); // cubic metres a second
    const cut = this.cutoff, volume = 0.035 * (spec.bore / 0.25) ** 2;
    const into = (ctl.throttle ** 1.6) * 26 * volume * this.wide();
    const out = swept * (cut + 0.06) + (ctl.cocks ? 0.55 * volume : 0) + 0.12 * volume;
    this.chest = (this.chest + (dt * into * p) / volume) / (1 + (dt * (into + out)) / volume);
    // Cold iron turns the first of the steam to water.
    const admitted = swept * (cut + 0.06) * steamMass(this.chest) * (cut ? 1 : 0.1);
    const chill = clamp((boiling(this.chest) - this.cylinders) / 130);
    const leaks = (ctl.cocks ? 0.045 : 0.004) * (this.chest / 900) * (spec.bore / 0.25) ** 2;
    const wet = this.water > 0.93 ? (this.water - 0.93) * 6 * ctl.throttle : 0; // priming
    const steamed = this.chest > 15 ? (admitted + leaks) * (1 + 1.4 * chill) : 0;
    used += steamed * (1 + 0.3 * wet);
    this.cylinders += dt * (steamed * 95 * chill + (this.chest > 15 ? 1.6 * chill : 0) - 0.0011 * (this.cylinders - 15)) / (spec.bore / 0.25);
    const cold = max(0, chill - 0.16);
    this.condensate += dt * (5 * admitted * cold + 0.02 * cold * (this.chest > 15) + wet * 0.5);
    this.condensate -= dt * this.condensate * (ctl.cocks ? 0.55 + 0.4 * clamp(this.chest / 100) : 0.03);
    this.condensate = clamp(this.condensate, 0, 1.6);
    this.pipe += (steamed * (ctl.cocks ? 0.75 : 1) - this.pipe) * dt * 2.5;
    boiler.water = max(spec.boiler * 0.3, boiler.water - used * dt);
    heat -= used * 2350;
    this.drawn = used; // kg of steam a second
    boiler.t = clamp(boiler.t + (heat * dt) / (boiler.water * 4.4), 15, 215);
    if (this.firingUp && this.pressure > spec.pressure * UP) { this.firingUp = false; this.say("up"); }
    if (this.firingUp && fire.lit && fire.fuel < 0.02) fire.lit = 0;
    if (this.water < -0.2 && this.fire.glow > 0.1 && !this.wrecked) this.fail("plug");
  }
  wide() {
    // The ports throttle the steam when the wheels turn fast.
    return 1 / (1 + (abs(this.turns) / 3.8) ** 2);
  }

  // Push of the pistons at the rim of the wheels, by the angle of the cranks.
  effort() {
    const { spec, ctl, area, crank } = this, cut = this.cutoff;
    this.beat = 0;
    if (!cut || this.chest < 1) return 0;
    const back = 6 + 0.9 * (abs(this.turns) ** 1.5) * cut * (this.chest / 100) + (this.chest * 0.02);
    const way = sign(ctl.reverse);
    let torque = 0;
    for (let i = 0; i < 2; i++) {
      const psi = (((way * this.theta + (i * PI) / 2) % PI) + PI) % PI;
      const u = (1 - cos(psi)) / 2;
      const head = this.chest * this.wide() + 101;
      const inside = u < cut ? head : (head * (cut + 0.07)) / (u + 0.07);
      const push = u > 0.93 ? ((inside - 101) * (1 - u)) / 0.07 : inside - 101;
      torque += max(-back, push - back) * 1000 * area * crank * sin(psi);
    }
    // What is left in the cylinder when the valve opens makes the beat in the stack.
    this.beat = clamp(((this.chest + 101) * (cut + 0.07) - 101 - back * 0.5) / 600, 0.02);
    return (way * torque * 0.93) / spec.drivers;
  }

  // The hill pulls on each vehicle where it stands.
  hill(middle, length, mass) {
    return -mass * g * this.line.grade(middle, max(9, length / 2));
  }
  load() {
    const { behind, masses: [masses], strings: [{ middles }] } = this;
    let pull = 0;
    for (let i = 0; i < masses.length; i++) pull += this.hill(this.rake.s - middles[i], this.long(behind[i]), masses[i]);
    return pull;
  }
  loadBefore() {
    const { before, masses: [, masses], strings: [, { middles }] } = this;
    let pull = 0;
    for (let i = 0; i < masses.length; i++) pull += this.hill(this.s + middles[i], this.long(before[i]), masses[i]);
    return pull;
  }
  drag(mass, v, at) {
    // Oil in the journals is stiff in a standing train.
    const stiff = 0.0055 + 0.006 * Math.exp(-abs(v) * 1.6) + 0.00012 * v * v;
    return mass * g * (stiff + 0.55 * abs(this.line.curve(at)));
  }

  // What the engine herself drags.
  stiffness() { return this.drag(this.spec.mass, this.v, this.s); }

  run(dt) {
    if (this.held) {
      this.v = this.rim = 0;
      return;
    }
    const { ctl, spec, rake } = this, Me = spec.mass * 0.16;
    const push = this.wrecked && this.wrecked !== "plug" ? 0 : this.effort();
    // Dusk has made the rail greasy. Sand cures it while there is any.
    let grip = 0.215 - 0.02 * sin(this.s * 0.11) - 0.012 * sin(this.s * 0.031 + 1);
    for (const [a, b, wet] of this.wet) if (this.s > a && this.s < b) grip -= wet;
    if (ctl.sand && this.sandbox > 0) {
      grip = 0.32;
      if (this.moving) this.sandbox = max(0, this.sandbox - dt / 420);
    }
    const hold = grip * spec.adhesive * g;
    const train = this.coupled ? this.trainMass : 0, lead = this.leadMass, M = spec.mass + train + lead;
    const pull = this.hill(this.s - spec.length / 2, spec.length, spec.mass) + (this.coupled ? this.load() : 0) + (lead && this.loadBefore());
    const shoes = min(0.17, grip * 0.92) * spec.braked * g * ctl.brake ** 1.2;
    const carShoes = this.brakes * this.trainMass * g * 0.085;
    const resist = this.stiffness() + shoes +
      (this.coupled ? this.drag(train, this.v, rake.s - this.rakeLength / 2) + carShoes : 0) +
      (lead && this.drag(lead, this.v, (this.s + this.nose) / 2) + this.brakes * lead * g * 0.085) + (this.wrecked === "track" ? M * g * 0.5 : 0);
    const mover = (force, v, m) => {
      // Friction holds a standing train until something stronger moves it.
      if (abs(v) < 0.004 && abs(force) <= resist) return { a: 0, still: true };
      const way = abs(v) < 0.004 ? sign(force) : sign(v);
      return { a: (force - way * resist) / m, still: false };
    };
    let now;
    if (!this.slipping) {
      now = mover(push + pull, this.v, M + Me);
      const contact = push - Me * now.a;
      if (abs(contact) > hold) {
        this.slipping = true;
        this.say("slip");
      }
    }
    if (this.slipping) {
      const way = sign(this.rim - this.v) || sign(push), rub = way * hold * 0.62;
      now = mover(rub + pull, this.v, M);
      const next = this.rim + ((push - rub - sign(this.rim) * spec.mass * 0.05) / Me) * dt;
      const v = now.still ? 0 : this.v + now.a * dt;
      if ((next - v) * way <= 0) {
        this.slipping = false;
        this.rim = v;
      } else this.rim = next;
    }
    const was = this.v;
    this.v = now.still ? 0 : this.v + now.a * dt;
    if (!now.still && sign(this.v) !== sign(was) && was !== 0 && abs(push + pull) <= resist) this.v = 0;
    if (!this.slipping) this.rim = this.v;
    this.s += this.v * dt;
    this.travelled += abs(this.v) * dt;
    this.theta += (this.rim / spec.drivers) * dt;

    // Slack runs in and out through the couplers when the pull changes hands.
    if (this.coupled) {
      rake.v = this.v;
      rake.s = this.s - spec.length;
      const draw = this.tug += (train * now.a - this.load() + sign(this.v) * carShoes - this.tug) * dt * 3;
      if (abs(draw) > 500 && sign(draw) !== this.draw) {
        if (this.draw) this.say("slack", min(1, 0.35 + abs(now.a) * 1.4));
        this.draw = sign(draw);
      }
    } else if (this.yard) Object.assign(rake, { s: this.s - spec.length, v: this.v });
    else this.drift(dt);
    if (this.yard) this.touch();

    // Water does not squeeze. It knocks, and then it breaks something.
    if (this.condensate > 0.3 && abs(this.turns) > 0.12 && this.chest > 40 && !ctl.cocks && !this.wrecked) {
      this.trouble += dt * (this.condensate - 0.2) * (0.5 + min(2, abs(this.turns)));
      if (this.trouble > 17) this.fail("head");
    } else this.trouble = max(0, this.trouble - dt);
    this.knocking = this.trouble > 0.4;

    // Too fast for the curve.
    const bend = abs(this.line.curve(this.s - spec.length / 2)) * this.v ** 2;
    this.lean += (bend - this.lean) * dt * 2.5;
    if (this.lean > spec.tip && !this.wrecked) this.fail("track");
    this.reachEnds();
  }

  drift(dt) {
    const { rake } = this;
    const pull = this.load(), hold = this.trainMass * g * 0.085 * this.brakes + this.drag(this.trainMass, rake.v, rake.s);
    if (abs(rake.v) < 0.004 && abs(pull) <= hold) rake.v = 0;
    else {
      const way = abs(rake.v) < 0.004 ? sign(pull) : sign(rake.v), next = rake.v + ((pull - way * hold) / this.trainMass) * dt;
      rake.v = sign(next) !== way && abs(pull) <= hold ? 0 : next;
    }
    rake.s += rake.v * dt;
    const gap = this.s - this.spec.length - rake.s;
    if (gap > 0.6) this.apart = true;
    if (gap <= 0 && (this.apart || this.v < rake.v)) {
      const hit = abs(this.v - rake.v);
      this.say("couple", min(1, 0.3 + hit / 2));
      if (hit > 3) return this.fail("track");
      const M = this.spec.mass + this.trainMass;
      this.v = this.rim = (this.v * this.spec.mass + rake.v * this.trainMass) / M;
      this.coupled = true;
      this.apart = false;
      this.draw = 0;
    }
  }
  // Cars that stand by themselves on her road couple to whatever comes up to them.
  touch() {
    const { yard, spec: { mass } } = this, way = sign(this.v);
    const met = way > 0 ? this.meets.ahead : way < 0 ? this.meets.behind : null;
    if (!met) return;
    const mine = this.strings[way > 0 ? 1 : 0].gap, gap = (mine + (met.gap ?? mine)) / 2;
    const over = way > 0 ? this.nose + gap - met.s : this.rear - gap - met.s;
    if (over * way < 0) return;
    const hit = abs(this.v), held = mass + this.leadMass + (this.coupled ? this.trainMass : 0);
    this.say("couple", min(1, 0.3 + hit / 2));
    this.s -= over;
    if (hit > 3) {
      this.v = this.rim = 0;
      return this.fail("track");
    }
    this.hitch(met.cut, way);
    this.v = this.rim = this.rake.v = this.v * held / (mass + this.leadMass + this.trainMass);
  }
  // Cars that touch her go with her from now on, on the side of this way. Their brakes were tied down when they were left.
  hitch(cut, way) {
    const { yard } = this;
    (way > 0 ? this.before : this.behind).push(...yard.join(cut));
    this.coupled = this.behind.length > 0;
    this.rake.s = this.s - this.spec.length;
    this.weigh();
    this.brakes = this.brakesTo = 1;
    this.draw = 0;
    yard.meet();
  }
  // Leave cars standing: all behind the engine, or if there are none, all before her.
  // With last, only the one at the far end.
  // A number leaves so many with her, and back says on which side.
  setOut(last = false, back = this.coupled) {
    const { yard } = this, cars = back ? this.behind : this.before;
    if (!yard || !cars.length || abs(this.v) > 0.3) return 0;
    const from = typeof last === "number" ? last : last ? cars.length - 1 : 0, places = back ? this.placesBehind() : this.placesBefore();
    this.v = this.rim = this.rake.v = 0;
    const left = cars.splice(from);
    this.coupled = this.behind.length > 0;
    this.weigh();
    yard.leave(left, places.slice(from));
    if (!this.crewed) this.brakes = this.brakesTo = 1;
    this.say("pin");
    return left.length;
  }
  // Pull the pin behind the engine. The brakemen tie the cars down.
  uncouple() {
    if (this.yard) return this.setOut() > 0;
    if (!this.coupled || abs(this.v) > 0.3) return false;
    this.coupled = false;
    this.apart = false;
    this.brakesTo = 1;
    this.brakes = max(this.brakes, 0.5);
    this.say("pin");
    return true;
  }

  // The last metre of the line at each end, or a train standing on it.
  reachEnds() {
    const { rear, nose, bounds: [low, high] } = this;
    const over = nose > high ? nose - high : rear < low ? rear - low : 0;
    if (!over || sign(this.v) !== sign(over) && this.v) return;
    const hit = abs(this.v);
    this.s -= over;
    if (this.coupled) this.rake.s -= over;
    if (hit > 0.02) this.say("bump", min(1, hit / 2));
    this.v = this.rim = this.rake.v = 0;
    this.slipping = false;
    if (hit > 2.6 && !this.wrecked) this.fail("block");
  }
  fail(why) {
    this.wrecked = why;
    this.ctl.throttle = 0;
    this.say("wreck", why);
  }
}
