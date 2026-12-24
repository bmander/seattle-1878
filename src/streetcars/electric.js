import { clamp } from "../maths.js";
// An electric street car of 1889 to 1893 as a working machine: the wire, the rheostat,
// two series motors, wheels, sand and a hand brake. No drawing and no sound here, so
// that the tests can drive one from end to end. SI units, volts and amperes.
//
// Elihu Thomson wrote in 1888 that his company had the contract for Seattle, and that
// a rheostat in the armature circuit starts and stops the car. Controllers that put
// two motors first in series and then in parallel came in 1892. So these cars start on
// resistance alone, with both motors always across the wire. The reversing switch at
// each end and the loop that cuts out part of the field are in US patent 452,422, of
// July 1889. How many points the handle had, and all weights and ohms, are estimates.
const { abs, exp, max, min, round, sign, sqrt } = Math;
const g = 9.81;
const STEP = 1 / 240;
export const MPH = 2.23694;

// What a line or a car of data/later/streetcars.json does not tell.
const common = {
  volts: 500, // at the power house
  ohms: 0.42, // of the wire and the rails, for a kilometre
  feeder: 0.12, // the same beyond the first kilometre, where a thick cable on the poles feeds the wire: an estimate
  others: 45, // amperes that other cars draw through the same wire
  motors: 2,
  horsepower: 15, // of each motor
  gears: 12, // turns of a motor for one of the wheels, over two pairs of gears
  tare: 5400, load: 1300, // kilograms: the car, and some twenty people
  wheel: 0.38, // radius
  pace: 4.3, // metres a second at which the crew likes to run
  fuse: 135, // amperes that it carries for ever
  power: null, // [x, y] of the power house. Without it the wire is fed at the last end of the line.
};
// The larger cars after 1891. Motors with one pair of gears were on the market by then.
const larger = { horsepower: 20, gears: 5, tare: 6600, load: 1700, wheel: 0.4, pace: 4.9, fuse: 175 };
export const build = (spec) => {
  const given = Object.fromEntries(Object.entries({ ...spec.line?.electric, ...spec.electric }).filter(([, v]) => v != null));
  return { ...common, ...((spec.cars?.[0]?.long ?? 7) > 7.6 && larger), ...given };
};
// Ohms in the rheostat at each point of the handle, for two motors of 15 horsepower.
// The last point is the loop: no resistance, and part of the field cut out.
const steps = [8, 6, 4.4, 3, 1.9, 1, 0.4, 0, 0];
export const POINTS = steps.length;
const LOOP = 0.62; // of the field that is left on the last point
const TIP = 2.9, JUMP = 1.05; // sideways, m/s2, that throws the car off the rail and the pole off the wire
const CHARRED = 185, RED = 620; // degrees at which a motor and a rheostat burn out

const fresh = () => ({
  handle: 0, reverse: 1, brake: 1, gong: 0, sand: false, breaker: true, lamps: true,
  headlamp: true, pole: true, fuse: false, ends: false,
});

export class ElectricCar {
  constructor(spec, route) {
    this.spec = spec;
    this.route = route;
    const m = (this.machine = build(spec)), cars = spec.cars ?? [{ long: 7 }];
    this.length = spec.length ?? cars.reduce((sum, c, i) => sum + c.long + (i ? cars[i - 1].gap ?? 0.7 : 0), 0);
    this.mass = m.tare + m.load + (cars.length - 1) * 3600;
    this.weight = (m.tare + m.load) * g; // on driven wheels
    // The motor from its rating: full load at eight tenths, and at nine miles an hour.
    this.rated = (m.horsepower * 746) / (m.volts * 0.8);
    this.ohm = (0.08 * m.volts) / this.rated;
    this.knee = 0.77 * this.rated; // amperes where the iron begins to fill
    this.most = ((0.92 * m.volts) / 4) * 1.77; // volts for a metre a second, with the iron full
    this.steps = steps.map((r) => (r * 30) / (m.horsepower * m.motors));
    this.rotor = 740 + 380 * m.motors; // what turns, as kilograms at the rim
    // Where the current comes in.
    this.feed = m.power ? route.nearest(...m.power).s : route.length;
    this.place(route.loop ? 0 : this.length, 1);
  }
  place(s, way = 1) {
    this.s = s;
    this.way = way;
    this.v = 0;
    this.rim = 0; // speed of the wheels at the tread, ahead being positive
    this.bounds = this.route.loop ? [-Infinity, Infinity] : [0, this.route.length];
    this.ctl = fresh();
    this.amps = 0; // in each motor
    this.volts = this.supply(0);
    this.push = 0;
    this.pole = "wire"; // "wire", "hook" while it is tied down, "wild" when it has jumped, "hand" on its way
    this.moment = 0; // seconds that the conductor still needs for the pole
    this.blown = false;
    this.fitting = 0;
    this.strain = 0; // of the fuse. It melts at 1.
    this.swing = 0; // seconds left of walking the pole round
    this.motor = this.rheostat = 18; // degrees
    this.box = 1; // sand
    this.jump = 0;
    this.lean = 0;
    this.jerk = 0;
    this.gonged = 0;
    this.flash = 0; // of a spark at the wire
    this.slipping = false;
    this.bucking = false;
    this.wrecked = null;
    this.man = { wait: 0 };
    this.clock = this.travelled = this.theta = this.left = 0;
    this.events = [];
    this.lastNotch = 0;
  }
  say(type, detail) {
    if (type === "spark") this.flash = max(this.flash, detail);
    if (this.events.length < 200) this.events.push([type, detail]);
  }
  take() {
    const { events } = this;
    this.events = [];
    return events;
  }

  // Volts in the wire where the car is, while it draws so many amperes.
  supply(amps) {
    const { machine: m, route } = this;
    let far = abs(route.wrap(this.s ?? 0) - this.feed);
    if (route.loop) far = min(far, route.length - far);
    // Other cars start and stop somewhere on the line.
    const t = this.clock ?? 0, rest = m.others * (0.7 + 0.22 * Math.sin(t * 0.23) + 0.18 * Math.sin(t * 0.61 + 2));
    const ohms = (d) => (m.ohms * min(d, 1000) + m.feeder * max(0, d - 1000)) / 1000;
    // They are spread along the line, so on the whole no farther out than the middle.
    return max(0, m.volts * 1.03 - ohms(far) * amps - ohms(min(far, route.length / 2)) * rest * 0.6 - 0.05 * amps);
  }
  // Volts that a motor makes for each metre a second.
  field(amps) { return (this.most * amps) / (amps + this.knee); }
  get onward() { return this.v * this.way; }
  get notch() { return clamp(round(this.ctl.handle), 0, POINTS); }
  get turn() { return abs(this.ctl.reverse) < 0.5 ? 0 : sign(this.ctl.reverse); }
  get live() { return this.pole === "wire" && !this.swing; }
  get closed() { return this.live && this.ctl.breaker && !this.blown; }
  get draw() { return this.closed ? this.amps * this.machine.motors : 0; }
  // How bright the lamps burn. Five in a row across the wire.
  get light() { return this.live ? min(1.15, (this.volts / 500) ** 3.5) : 0; }
  get moving() { return abs(this.v) > 0.01 || abs(this.rim) > 0.01; }
  get busy() { return this.moving || this.amps > 0.5 || this.notch > 0 && this.closed || this.moment > 0 || this.fitting > 0 || this.swing > 0 || this.ctl.gong > 0 || this.ctl.fuse || this.ctl.ends || (this.ctl.pole !== (this.pole === "wire") && this.pole !== "wild"); }
  get grade() { return this.route.grade(this.s - (this.way * this.length) / 2, 3) * this.way; }
  get bend() { return abs(this.route.curve(this.s - (this.way * this.length) / 2)); }
  get rear() { return this.s - this.way * this.length; }
  // Free road before her and behind her.
  get room() { return this.way > 0 ? this.bounds[1] - this.s : this.s - this.bounds[0]; }
  get roomBehind() { return this.way > 0 ? this.rear - this.bounds[0] : this.bounds[1] - this.rear; }

  secure() {
    Object.assign(this.ctl, { handle: 0, brake: 1, gong: 0, sand: false });
  }
  // The crew at the end of the line: the handles go to the other platform, and the
  // conductor walks the pole round.
  reverse() {
    if (this.wrecked) return "She will not go anywhere.";
    if (abs(this.v) > 0.05) return "Only at a stand.";
    if (this.swing > 0) return "The pole is still going round.";
    const { ctl } = this;
    this.s = this.rear;
    this.way = -this.way;
    this.v = this.rim = this.amps = 0;
    Object.assign(ctl, { handle: 0, reverse: 1, brake: 1, gong: 0, sand: false, pole: true });
    this.pole = "wire";
    this.moment = this.jump = 0;
    this.swing = 7;
    this.say("swing");
  }

  step(dt) {
    this.left += min(dt, 0.25);
    while (this.left >= STEP) {
      this.left -= STEP;
      this.clock += STEP;
      this.flash = max(0, this.flash - STEP * 7);
      this.hands(STEP);
      this.current(STEP);
      this.run(STEP);
    }
  }

  // What needs a man and a moment.
  hands(dt) {
    const { ctl } = this;
    if (ctl.ends) {
      ctl.ends = false;
      const why = this.reverse();
      if (why) this.say("say", why);
    }
    if (ctl.gong > 0.5) {
      if ((this.gonged -= dt) <= 0) { this.say("gong"); this.gonged = 0.42; }
    } else this.gonged = 0;
    if (this.notch !== this.lastNotch) {
      this.say("notch", this.notch);
      if (!this.notch && this.draw > 15) this.say("spark", min(1, this.draw / 90));
      this.lastNotch = this.notch;
    }
    if (this.swing > 0 && (this.swing -= dt) <= 0) { this.swing = 0; this.say("wheel"); }
    // The trolley rope. Nobody sets the wheel on the wire while the car runs.
    if (this.pole === "hand") {
      if ((this.moment -= dt) <= 0) {
        this.pole = ctl.pole ? "wire" : "hook";
        this.moment = 0;
        this.say(ctl.pole ? "wheel" : "hook");
        if (ctl.pole && this.notch && ctl.breaker && !this.blown) this.say("spark", 1);
      }
    } else if (this.pole === "wild" ? ctl.pole : ctl.pole !== (this.pole === "wire")) {
      if (abs(this.v) > 0.6 && ctl.pole) {
        ctl.pole = false;
        this.say("say", "Bring her to a stand, and we will set the wheel on the wire.");
      } else {
        this.pole = "hand";
        this.moment = ctl.pole ? 3 : 1;
        if (!ctl.pole && this.draw > 5) this.say("spark", 1);
      }
    }
    if (ctl.fuse) {
      ctl.fuse = false;
      if (this.fitting > 0) return;
      if (!this.blown) this.say("say", "The fuse is whole.");
      else if (abs(this.v) > 0.1) this.say("say", "The fuse box is under the car. Bring her to a stand.");
      else if (ctl.breaker && this.live) this.say("say", "That box is alive. Open the hood switch first. (K)");
      else this.fitting = 6;
    }
    if (this.fitting > 0 && (this.fitting -= dt) <= 0) {
      this.fitting = 0;
      this.blown = false;
      this.strain = 0;
      this.say("fitted");
    }
  }

  current(dt) {
    const { machine: m, notch, turn, ohm } = this, inside = this.rim * turn;
    const ohms = notch ? this.steps[notch - 1] : 0, loop = notch === POINTS ? LOOP : 1, sound = !this.wrecked || this.wrecked === "track";
    const on = notch > 0 && turn !== 0 && sound;
    let back = 0;
    this.bucking = false;
    this.volts = this.live ? this.supply(this.draw) : 0;
    if (on && this.closed) {
      // The iron makes the current rise and fall in a few hundredths of a second.
      const L = 0.06, k = dt / L;
      back = this.field(this.amps * loop) * inside;
      this.amps = max(0, (this.amps + k * (this.volts - back)) / (1 + k * (ohms * m.motors + ohm)));
      if (this.amps < 0.02 && this.volts > back) this.amps = 0.02;
      this.strain += ((this.draw / m.fuse) ** 2 - this.strain) * dt / 1.2;
      if (this.strain > 1) {
        this.blown = true;
        this.strain = 0;
        this.say("fuse");
        this.amps = 0;
      }
    } else if (on && m.motors > 1 && inside < -0.25) {
      // No current from the wire, and the switch reversed. One motor drives the
      // other as a dynamo, and the two fight until the car is almost still.
      this.bucking = true;
      const drive = this.field(max(1, this.amps)) * -inside;
      this.amps += (min(260, drive / ohm) - this.amps) * min(1, dt * 9);
    } else {
      this.amps = max(0, this.amps - this.amps * dt * 40);
      this.strain = max(0, this.strain - dt / 3);
    }
    this.push = turn * this.field(this.amps * loop) * this.amps * 0.84 * m.motors * +sound;
    // Heat. Standing with the current on burns the same few bars of the commutator.
    const stall = abs(this.rim) < 0.12 && this.amps > 5 ? 25 : 1, big = m.horsepower / 15;
    this.motor += dt * ((this.amps ** 2 * ohm * stall) / (52000 * big) - (this.motor - 18) / 2100);
    this.rheostat += dt * (this.draw ** 2 * ohms / (13500 * big) - (this.rheostat - 18) / 420);
    if (this.motor > CHARRED && sound && !this.wrecked) this.fail("motor");
    if (this.rheostat > RED && sound && !this.wrecked) this.fail("rheostat");
  }

  // Everything here is in the way the car looks: ahead is positive.
  run(dt) {
    const { ctl, mass: M, weight, rotor } = this, mid = this.s - (this.way * this.length) / 2, u = this.onward;
    // Mud and dust on a rail that lies in the street. Sand cures it while there is any.
    let grip = 0.215 - 0.018 * Math.sin(mid * 0.11) - 0.014 * Math.sin(mid * 0.031 + 1);
    if (ctl.sand && this.box > 0) {
      grip = 0.31;
      if (this.moving) this.box = max(0, this.box - dt / 300);
    }
    const hold = grip * weight, hill = -M * g * this.grade, bend = this.bend;
    const shoes = 0.25 * weight * ctl.brake ** 1.2;
    // Oil in the boxes is stiff at a stand, and the gears drag. A curve grinds on the flanges.
    const drag = M * g * (0.009 + 0.006 * exp(-abs(u) * 1.6) + 0.0004 * u * u + 0.4 * min(0.1, bend)) + (this.wrecked === "track" ? M * g * 0.5 : 0);
    const { push } = this, still = abs(u) < 0.004 && abs(this.rim) < 0.004;
    let a = 0, rest = false;
    if (!this.slipping) {
      const force = push + hill, resist = drag + shoes;
      if (still && abs(force) <= resist) rest = true;
      else {
        const way = still ? sign(force) : sign(u);
        a = (force - way * resist) / (M + rotor);
        if (abs(push - way * shoes - rotor * a) > hold) {
          this.slipping = true;
          this.say(abs(push) > shoes ? "slip" : "slide");
        }
      }
    }
    let next, rim;
    if (this.slipping) {
      // The wheels spin, or the brake has locked them and they slide.
      const over = this.rim - u, way = sign(over) || sign(push - sign(u) * shoes) || 1, rub = way * hold * 0.68;
      a = (rub + hill - (sign(u) || sign(rub + hill)) * min(drag, abs(rub + hill) + abs(u) * M)) / M;
      const turning = push - rub;
      if (abs(this.rim) < 0.01 && abs(turning) <= shoes) rim = 0;
      else {
        const r = this.rim + ((turning - (sign(this.rim) || sign(turning)) * shoes) / rotor) * dt;
        rim = this.rim && sign(r) !== sign(this.rim) && abs(turning) <= shoes ? 0 : r;
      }
      next = u + a * dt;
      if ((rim - next) * way <= 0 || abs(rim) < 0.01 && abs(next) < 0.02) {
        this.slipping = false;
        rim = next;
      }
    } else {
      next = rest ? 0 : u + a * dt;
      if (u && sign(next) !== sign(u) && abs(push + hill) <= drag + shoes) next = 0;
      rim = next;
    }
    // What throws the passengers.
    this.jerk += (a - this.jerk) * dt * 6;
    if (abs(a - this.jerk) > 1.5 && this.clock > (this.thrown ?? 0)) {
      this.thrown = this.clock + 2;
      this.say("jerk", min(1, abs(a - this.jerk) / 4));
    }
    this.v = next * this.way;
    this.rim = rim;
    const was = this.s;
    this.s += this.v * dt;
    this.travelled += abs(this.v) * dt;
    this.theta += (rim / this.machine.wheel) * dt;

    const side = bend * next * next;
    this.lean += (side - this.lean) * dt * 4;
    if (this.lean > TIP && !this.wrecked) this.fail("track");
    this.wire(dt, next, side, was);
    this.reachEnds();
  }

  // The wheel on the wire. It trails behind the car. Pushed ahead of her it soon jumps.
  wire(dt, u, side, was) {
    if (this.pole !== "wire" || this.swing) return;
    // The wire is hung every 36 metres or so. The wheel hops and draws a spark there.
    if (Math.floor(was / 36) !== Math.floor(this.s / 36) && this.draw > 8) this.say("spark", min(0.8, 0.1 + abs(u) * 0.08 + this.draw / 250));
    const risk = max(0, side - JUMP) * 3 + (u < -1.6 ? (-u - 1.6) * 0.3 + side * 2 : 0);
    this.jump = risk ? this.jump + risk * dt : max(0, this.jump - dt * 0.5);
    if (this.jump < 0.5) return;
    this.jump = 0;
    this.pole = "wild";
    this.ctl.pole = false;
    if (this.draw > 5) this.say("spark", 1);
    this.say("dewire");
  }

  // The last metre of the line at each end, or whatever stands on it.
  reachEnds() {
    const [low, high] = this.bounds, top = max(this.s, this.rear), foot = min(this.s, this.rear);
    const over = top > high ? top - high : foot < low ? foot - low : 0;
    if (!over || sign(this.v) !== sign(over) && this.v) return;
    const hit = abs(this.v);
    this.s -= over;
    if (hit > 0.02) this.say("bump", min(1, hit / 2));
    this.v = this.rim = 0;
    this.slipping = false;
    if (hit > 2.4 && !this.wrecked) this.fail("block");
  }
  fail(why) {
    this.wrecked = why;
    this.ctl.handle = 0;
    this.say("wreck", why);
  }

  // The fastest that the road within reach lets her go, with a brake that takes half a
  // metre a second each second.
  allowed(stop = Infinity, slow = 0.5) {
    const { route, way } = this, u = max(0, this.onward);
    let fast = this.machine.pace;
    const end = min(stop, this.room - 0.6);
    fast = min(fast, sqrt(2 * slow * 0.8 * max(0, end - 0.3)));
    for (let d = 0; d < u * u / slow + 14; d += 2) {
      const s = this.s - way * this.length / 2 + way * d, k = abs(route.curve(s));
      if (k > 0.004) fast = min(fast, sqrt(0.55 / k + 2 * slow * 0.8 * max(0, d - 4)));
      if (route.grade(s) * way < -0.05) fast = min(fast, sqrt(3.2 ** 2 + 2 * slow * 0.5 * d));
    }
    return fast;
  }
  // A man at the handles. running calls this before each step for cars that nobody rides.
  crew(dt, { stop = Infinity } = {}) {
    const { ctl, man } = this, u = this.onward;
    if (this.wrecked || this.swing > 0) return;
    man.wait -= dt;
    ctl.reverse = 1;
    const fast = this.allowed(stop), end = min(stop, this.room - 0.6);
    const halt = !this.closed || this.fitting > 0 || end < (abs(u) < 0.05 ? 3 : 0.35);
    if (halt || u > 0.05 && fast < 0.15) {
      ctl.handle = 0;
      ctl.sand = false;
      ctl.brake = min(0.8, ctl.brake + dt * (abs(u) > 0.05 ? 0.9 : 0.5));
      if (abs(u) > 0.02) return;
      // Set right whatever stops her.
      if (this.pole === "wild" || this.pole === "hook") ctl.pole = true;
      else if (this.blown && !this.fitting) {
        ctl.breaker = false;
        ctl.fuse = true;
      } else if (!this.blown && !ctl.breaker) ctl.breaker = true;
      return;
    }
    // On a slight fall the hill alone may not start her: then she needs the first points too.
    const stuck = u < 0.02 && !ctl.brake, needs = this.mass * g * max(this.grade + 0.016, stuck && this.grade > -0.06 ? 0.008 : -1);
    ctl.sand = this.slipping || ctl.sand && this.grade > 0.07 && u < 2.5;
    if (u < 0.1) {
      // Take up the weight on the first points, then let the brake off.
      const ready = this.push > needs * 0.9 || needs < 0;
      ctl.brake = max(0, min(1, ctl.brake + dt * (ready ? -1.6 : u < -0.02 ? 1 : 0)));
      // A slight fall may not start her by itself.
      const stuck = needs < 0 && ctl.brake === 0 && this.push < 500;
      if (man.wait <= 0 && (stuck || !(ready && this.push > needs * 1.25))) {
        ctl.handle = min(POINTS - 1, this.notch + 1);
        man.wait = this.grade > 0.04 ? 0.35 : 0.8;
      }
    } else if (u < fast - 0.25 || ctl.handle > 0 && u < fast + 0.15) {
      ctl.brake = max(0, ctl.brake - dt * 1.6);
      if (this.slipping && this.push > 0 && ctl.handle > 1) ctl.handle = 1;
      else if (man.wait <= 0 && u < fast - 0.25) {
        // The next point when the current has fallen, and the loop only on easy road.
        if (this.draw < this.rated * this.machine.motors * (this.grade > 0.04 ? 1.8 : 1.15)) ctl.handle = min(this.grade > 0.02 || u < 3.4 ? POINTS - 1 : POINTS, this.notch + 1);
        man.wait = 0.7;
      }
    } else {
      ctl.handle = 0;
      // Hold her back by as much as the hill pulls and as much as she runs too fast.
      const over = u - fast, want = over > 0 ? max(0, -this.grade * 4.4) + over * 0.5 : max(0, -this.grade * 4.4 - 0.12 + over * 0.4);
      ctl.brake += clamp(min(0.85, want) - ctl.brake, -dt * 0.9, dt * 0.9);
      if (this.slipping) ctl.brake *= 1 - dt * 2;
    }
  }

  // What the conductor calls forward.
  advice() {
    const { ctl } = this, u = this.onward, v = abs(u);
    if (this.wrecked || this.swing > 0) return this.swing > 0 ? "The conductor walks the pole round." : "";
    if (this.fitting > 0) return "A new fuse is going in.";
    if (this.pole === "hand") return ctl.pole ? "The conductor feels for the wire with the wheel." : "";
    if (this.pole === "wild") return v > 0.6 ? "The trolley is off the wire! Handle off, and brake. (↓, B)" : "The trolley is off. Handle off, and have it set on the wire. (T)";
    if (this.pole === "hook") return "The pole is tied down. Put it on the wire. (T)";
    if (this.blown) return v > 0.1 ? "The fuse has gone. Handle off, and bring her to a stand on the brake. (↓, B)" : ctl.breaker ? "Open the hood switch, before anyone touches the fuse box. (K)" : "Put in a new fuse. (R)";
    if (!ctl.breaker) return "Close the hood switch. (K)";
    if (this.slipping) return abs(this.push) > 500 && this.rim * sign(u || 1) > v ? (ctl.sand ? "The wheels spin. Handle back a point or two. (↓)" : "The wheels spin. Handle back, and give her sand. (G)") : ctl.sand ? "The wheels slide. Ease the brake. (V)" : "The wheels are locked and slide. Ease the brake, and sand. (V, G)";
    if (this.motor > 140) return "The motors smell of hot varnish. Shut off and let them cool, or they burn out.";
    if (this.rheostat > 380) return "The rheostat is glowing. Do not stay on the resistance points.";
    if (v < 0.05) {
      if (this.notch && this.closed && this.push * (this.turn || 1) > 500 && ctl.brake < 0.05 && this.notch >= POINTS - 1) return "She will not move. Look at the grade and the brake.";
      if (this.room < 1.5) return { car: "A car stands ahead. Wait for it.", walker: "Somebody stands on the track. Ring the gong. (Space)" }[this.ahead] ?? "This is as far as she goes. Change ends. (Q)";
      if (!this.turn) return "Put the reversing handle ahead. (→)";
      if (this.grade > 0.035 && !this.notch) return "On this hill take the third point first, and then let the brake off. (↑, V)";
      if (this.grade < -0.035 && !this.notch) return "The hill starts her. Ring the gong, and ease the brake. (Space, V)";
      if (ctl.brake > 0.05 && (this.grade <= 0.035 || this.notch >= 3)) return "Now wind the brake off. (hold V)";
      if (!this.notch) return "Ring the gong, and take the first point. (Space, ↑)";
      return "";
    }
    const room = u > 0 ? this.room : this.roomBehind;
    if (room < 8 + (v * v) / 0.8 && v > 0.6) return `${room < 3 ? "Stop her!" : `${{ car: "A car stands", walker: "Somebody stands on the track" }[u > 0 ? this.ahead : this.behind] ?? "The road ends"} in ${round(room / 0.9144 / 5) * 5} yards.`} ${this.notch ? "Handle off, and brake. (↓, B)" : "Wind on the brake. (B)"}`;
    if (u < -0.3 && this.turn > 0) return "She is rolling back! Brake. (B)";
    if (u < -1.5) return "Slowly. The pole is ahead of the car, and will jump.";
    const { route, way } = this;
    for (let d = 0; d < 8 + (v * v) / 0.8; d += 2) if (abs(route.curve(this.s - way * this.length / 2 + sign(this.v) * d)) * v * v > JUMP * 0.8) return "A corner. Slow down, or the trolley leaves the wire.";
    if (ctl.brake > 0.1 && this.notch) return "She pulls against the brake. (V)";
    if (this.grade < -0.04 && this.notch) return "Downhill. Shut the current off. (↓)";
    if (this.notch && this.notch < POINTS - 1 && v > 1 && this.draw < this.rated * this.machine.motors * 1.1) return "Another point. She should not run on the resistance. (↑)";
    if (this.volts < 400 && this.live && this.notch) return "The wire is weak out here. She cannot do better.";
    return "";
  }

  // No car carried a meter. A motorman read the lamps, the pull and his nose. The
  // figures in amperes and volts are reckoned for the panel.
  gauges() {
    const v = abs(this.v) * MPH;
    return [
      ["speed", "Speed, by eye", v < 0.1 ? "standing" : `${v.toFixed(v < 9 ? 1 : 0)} mph`],
      ["current", "Current", this.bucking ? "motors fighting" : this.draw < 0.5 ? "none" : `${round(this.draw)} amperes`],
      ["volts", "At the wire", this.live ? `${round(this.volts / 5) * 5} volts` : "dead"],
      ["motors", "Motors", this.wrecked === "motor" ? "burnt out" : this.motor > 140 ? "smoking" : this.motor > 95 ? "hot" : this.motor > 50 ? "warm" : "cool"],
      ["trolley", "Trolley", this.swing > 0 || this.pole === "hand" ? "in hand" : { wire: this.blown ? "on, fuse gone" : "on the wire", hook: "tied down", wild: "off the wire" }[this.pole]],
    ];
  }
}

// What stands on the platform, in the order a hand would look for it, and the key that
// works it: the form of src/engines/cabControls.js. A press sets ctl[id] to true, and
// the machine clears it when it has done it.
export const controls = () => [
  { id: "handle", name: "Rheostat handle", keys: ["↑", "↓"], kind: "slide", range: [0, POINTS], rate: 4, does: `Cuts the resistance out of the circuit, point by point. ${POINTS - 1} is full current, and ${POINTS} the loop, for more speed on a level road.` },
  { id: "reverse", name: "Reversing handle", keys: ["←", "→"], kind: "slide", range: [-1, 1], rate: 2.5, does: "Ahead, off, or back. Move it only with the other handle off, except to save a life." },
  { id: "brake", name: "Brake crank", keys: ["B", "V"], kind: "slide", range: [0, 1], rate: 0.8, does: "Winds the brake chain onto a staff. B winds it on, V lets it off." },
  { id: "gong", name: "Gong", keys: ["Space"], kind: "hold", does: "A pin in the floor, for the heel. Ring at every crossing." },
  { id: "sand", name: "Sand", keys: ["G"], kind: "switch", does: "Runs sand on the rail before the wheels, when they spin or slide." },
  { id: "breaker", name: "Hood switch", keys: ["K"], kind: "switch", does: "Cuts the motors off from the wire. It hangs under the hood, above your head." },
  { id: "lamps", name: "Car lamps", keys: ["L"], kind: "switch", does: "Five lamps in a row across the wire. They tell you how much pressure there is." },
  { id: "pole", name: "Trolley rope", keys: ["T"], kind: "switch", does: "Pulls the pole down to its hook, or lets it up to the wire. Only at a stand." },
  { id: "manual", name: "Rule book", keys: ["U"], kind: "press", head: true, does: "Hangs on the bulkhead behind you." },
  { id: "headlamp", name: "Headlamp", keys: ["X"], kind: "switch", apart: true, does: "Burns oil, so it stays alight when the wire is dead." },
  { id: "fuse", name: "New fuse", keys: ["R"], kind: "press", apart: true, does: "The box is on the frame under the car. Only at a stand, and with the hood switch open." },
  { id: "ends", name: "Change ends", keys: ["Q"], kind: "press", apart: true, does: "Carry the handles to the other platform, and have the pole walked round." },
  { id: "leave", name: "Step down", keys: ["E"], kind: "press", apart: true, head: true, does: "Only at a stand." },
];
export const words = (car, { id }, value) => {
  if (id === "handle") { const n = round(value); return !n ? "off" : n === POINTS ? "loop" : n === POINTS - 1 ? "full" : `point ${n}`; }
  if (id === "reverse") return abs(value) < 0.5 ? "off" : value > 0 ? "ahead" : "back";
  if (id === "brake") return value < 0.01 ? "off" : value > 0.99 ? "hard on" : `${round(value * 100)}%`;
  return value ? "on" : "off";
};
export const wrecks = {
  track: ["Off the rails", "She took the corner too fast. The flanges climbed the rail, and she went across the street. Shut off well before a corner, and go round it at a walk."],
  block: ["A hard stop", "She ran into what stood in her way. A hand brake needs time. Shut off early and wind it on before you need it."],
  motor: ["A motor has burnt out", "Too much current for too long. The varnish charred, and then the armature went. Do not hold her on a hill with the current, and shut off when you smell her."],
  rheostat: ["The rheostat has burnt through", "The resistance under the floor is for starting. It turns current into heat, and it has melted. Pass over the first points in a few seconds."],
};
