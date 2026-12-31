// The rope at the head of the incline on Pike Street. Loaded cars go down by their own weight, held by a
// band brake on the drum, and the hands on the wharf open their doors over the bunker. Steam winds the
// empty ones up again. A hired hoistman does it by himself. Whoever sends him away has the brake and the
// valve in their own hands. No drawing here. All of it is supposed: see docs/lake-line.md.
const { abs, max, min, sign, sqrt } = Math;
const g = 9.81, STEP = 1 / 60;
const DUMP = 2.4; // seconds for one car
const ROPE = { pace: 6, ease: 0.6, wait: 3, stop: 22.3 }; // stop: from the end of the wharf
const BUNKER = [21.5, 47.5]; // metres from the end of the wharf between which a car stands over it
export const WINDS = 45000; // newtons at the drum
const HOLDS = 60000, POWER = 75000; // newtons at the band, and watts
const ROLL = 0.0055, DRAG = 300, WALK = 2.8; // the wheels, the rope on its rollers at one metre a second, and how fast the hands push the cars where it is level
export const FAST = 9.5, HARD = 3.4, SOFT = 1.3; // metres a second: the rope parts, cars break, and it is felt

export class Hoist {
  constructor(yard) {
    this.yard = yard;
    this.clear();
  }
  clear() {
    this.rope = null;
    this.ctl = { brake: 1, steam: 0 };
    this.wait = 0;
    this.delivered = 0; // cars
    this.broken = null;
  }
  get most() { return HOLDS; }
  get line() { return this.yard.wharf; }
  get start() { return this.yard.pikeEnd.kip[0]; }
  // Metres that the first car still has to go to the chock.
  get left() { return this.rope ? this.rope.far - this.rope.d : 0; }
  get still() { return !!this.rope && abs(this.rope.v) < 0.02; }
  over({ w }) { const end = this.line.length - w - this.rope.d; return end > BUNKER[0] && end < BUNKER[1]; }
  get there() { return !!this.rope && this.rope.cars.every((q) => this.over(q)); }
  get loaded() { return !!this.rope && this.rope.cars.some(({ car }) => car.load > 0); }

  // The rope on the cars, or off them again. Answers why not, or true.
  hook() {
    const { yard, rope } = this;
    if (rope) {
      if (rope.d > 0 || !this.still) return "ropeOut";
      this.release();
      return true;
    }
    const cut = yard.ready();
    if (!cut) return yard.onKip() ? "notClear" : "noneOnKip";
    this.fasten(cut);
    return true;
  }
  fasten(cut) {
    const { yard, start, line } = this, cars = [...cut.cars].sort((a, b) => b.u - a.u); // the seaward one first
    yard.cuts = yard.cuts.filter((c) => c !== cut);
    const far = line.length - ROPE.stop - (cars[0].u - start) - yard.each / 2, hand = !yard.crew.hoist;
    this.rope = { phase: "down", cars: cars.map((car) => ({ car, w: car.u - start })), d: 0, v: 0, far, i: 0, loads: cars.filter((c) => c.load > 0.5).length, hand, open: [] };
    Object.assign(this.ctl, { brake: 1, steam: 0 });
    yard.relay();
    yard.say("lower", cars.length);
  }
  release() {
    const { rope, yard } = this;
    this.rope = null;
    yard.cuts.push({ cars: rope.cars.map(({ car }) => car) });
    yard.relay();
    yard.say("back", rope.cars.length);
  }
  // The bell to the wharf: the hands there knock open the doors of all that stand over the bunker.
  bell() {
    const { rope } = this;
    if (!rope) return "noRope";
    if (!this.still) return "carsMove";
    const open = rope.cars.filter((q) => q.car.load > 0 && this.over(q));
    if (!open.length) return this.loaded ? "notThere" : "carsEmpty";
    rope.open = open;
    return true;
  }
  // The door of one car, for whoever stands beside it.
  door(q) {
    if (!this.still) return "carsMove";
    if (!this.over(q)) return "notThere";
    if (!q.car.load) return "carsEmpty";
    if (!this.rope.open.includes(q)) this.rope.open.push(q);
    return true;
  }
  // Coal through the doors, one car after another. Tells whether any runs.
  dump(dt) {
    const { rope, yard } = this, [q] = rope.open;
    if (!q) return false;
    if (q.car.load === 1) yard.say("dump", q.car);
    rope.sent = (rope.sent ?? 0) + min(q.car.load, dt / DUMP);
    q.car.load = max(0, q.car.load - dt / DUMP);
    if (q.car.load) return true;
    rope.open.shift();
    this.delivered++;
    if (!rope.open.length) { yard.say("landed", rope.sent); rope.sent = 0; }
    return true;
  }

  // Returns true while something moves.
  step(dt) {
    const { rope, yard } = this, { hoist: hired } = yard.crew;
    if (this.broken) return false;
    if (!rope) {
      const cut = hired && yard.ready();
      this.wait = cut ? this.wait + dt : 0;
      if (this.wait < ROPE.wait) return false;
      this.wait = 0;
      this.fasten(cut);
      return true;
    }
    if (rope.hand === hired) this.change(hired);
    if (rope.hand) {
      const was = rope.d, pours = this.dump(dt);
      for (let left = dt; left > 1e-9 && !this.broken; left -= STEP) this.roll(min(STEP, left));
      return pours || rope.d !== was;
    }
    if (rope.phase === "dump") {
      if (!rope.open.length) {
        rope.open = rope.cars.filter(({ car }) => car.load);
        if (!rope.open.length) { rope.phase = "up"; yard.say("raise", rope.cars.length); }
      }
      this.dump(dt);
      return true;
    }
    const way = rope.phase === "down" ? 1 : -1, left = way > 0 ? rope.far - rope.d : rope.d;
    rope.v = min(rope.v + ROPE.ease * dt, ROPE.pace, sqrt(2 * ROPE.ease * left) + 0.05);
    rope.d += way * min(left, rope.v * dt);
    if (left > 0.01) return true;
    rope.v = 0;
    if (way > 0) Object.assign(rope, { phase: "dump", d: rope.far });
    else this.release();
    return true;
  }
  // Somebody else takes the levers over, with the cars wherever they are.
  change(hired) {
    const { rope } = this;
    rope.hand = !hired;
    if (hired) {
      rope.v = abs(rope.v);
      rope.phase = this.loaded ? "down" : "up";
    } else {
      if (rope.phase === "up") rope.v = -rope.v;
      Object.assign(this.ctl, { brake: 1, steam: 0 });
    }
  }
  // What the hill, the brake and the steam do to the cars on the rope.
  forces(v = this.rope.v) {
    const { rope, line, ctl, yard: { spec: { cars: { mass, tare } } } } = this;
    let M = 0, hill = 0;
    for (const { car, w } of rope.cars) {
      const m = tare + (mass - tare) * car.load;
      M += m;
      hill -= m * g * line.grade(w + rope.d, 2);
    }
    const winds = ctl.steam * min(WINDS, POWER / max(0.5, -v));
    return { M, push: hill - winds, resist: M * g * ROLL + DRAG * v ** 2 + ctl.brake ** 1.3 * HOLDS };
  }
  roll(dt) {
    const { rope, ctl } = this, { M, push, resist } = this.forces(), way = abs(rope.v) > 1e-3 ? sign(rope.v) : sign(push);
    if (abs(rope.v) <= 1e-3 && abs(push) <= resist) rope.v = 0;
    else {
      const v = rope.v + ((push - way * resist) / M) * dt;
      rope.v = sign(v) !== way && abs(push) <= resist ? 0 : v;
    }
    // With the brake off the hands push loaded cars over the brow, and along the wharf.
    if (ctl.brake < 0.1 && ctl.steam < 0.05 && this.loaded && rope.v >= 0 && rope.d < rope.far && push > -M * g * 0.012) rope.v = max(rope.v, min(WALK, rope.v + 0.5 * dt));
    rope.d += rope.v * dt;
    const hit = abs(rope.v);
    if (hit > FAST) return this.fail("rope");
    if (rope.d < rope.far && rope.d > 0 || !hit) return;
    if (rope.d >= rope.far && rope.v > 0) rope.d = rope.far;
    else if (rope.d <= 0 && rope.v < 0) rope.d = 0;
    else return;
    rope.v = 0;
    if (hit > HARD) this.fail("cars");
    else this.yard.say(hit > SOFT ? "jolt" : "stop", rope.d ? "chock" : "kip");
  }
  fail(why) {
    this.broken = why;
    this.rope.v = 0;
    this.yard.say("ruin", why);
  }
  // Everything made good, with the cars back on the kip and what was in them gone.
  mend() {
    if (!this.broken) return;
    this.broken = null;
    for (const { car } of this.rope.cars) car.load = 0;
    Object.assign(this.ctl, { brake: 1, steam: 0 });
    this.release();
  }
  // Seconds until a hired man has the cars back, more or less.
  get secondsLeft() {
    const { rope } = this;
    if (!rope) return 0;
    const run = (d) => d / ROPE.pace + ROPE.pace / ROPE.ease / 2, pour = DUMP * rope.cars.reduce((sum, { car }) => sum + car.load, 0);
    return (rope.phase === "down" ? run(rope.far - rope.d) : 0) + pour + run(rope.phase === "up" ? rope.d : rope.far);
  }
}
