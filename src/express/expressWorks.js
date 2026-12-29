import { Locomotive } from "../engines/locomotive.js";
import { psi } from "../engines/engines.js";
import { clamp } from "../maths.js";
import { STAND } from "./expressPlan.js";
// The engine of the Northern Pacific from a cold boiler to the end of her road and back. She is a
// Locomotive like those of 1878, with a fire that has to be lit, cups that want oil, and air brakes.
// No drawing and no sound. SI units, pressures in kPa above the air.
const { abs, max, min } = Math;
export const UP = 100 * psi; // steam enough to go
const AIR = 90 * psi; // what the pump holds in the reservoir
export const LINE = 70 * psi; // what belongs in the train pipe
const COLD = 12; // degrees, of a boiler that has stood for days
const WOOD = 420; // seconds that an armful burns
const KINDLING = 0.35; // of a full grate's heat from it
const FILL = 1 / 38, DRAWN = 1 / 26; // shares of LINE a second: by the pump at full steam, and from the reservoir into the pipe
const HARD = 0.32; // the share of the pipe's air that a full application lets out
const HANDS = 0.55; // what somebody at the hand wheel holds, beside a full application of the air
const RUN = 16000; // metres that a full cup lasts
export const cups = ["the right crosshead", "the right main rod", "the left main rod", "the left crosshead"];

export class Express extends Locomotive {
  constructor({ spec, line, home, cove }) {
    super(spec, line);
    Object.assign(this, { home, cove });
    this.cool();
  }
  // As she stands in the morning: no fire, water in the glass, yesterday's steam turned to water in the
  // cylinders, no air, dry cups, and the hand brake wound down.
  cool() {
    this.reset();
    this.boiler.t = COLD;
    this.boiler.water = this.spec.boiler * (0.8 + 0.4 * 0.56);
    this.fire = { fuel: 0, green: 0, glow: 0, wood: 0, lit: false };
    this.cylinders = COLD;
    this.condensate = 0.9;
    this.fireman = false;
    this.oil = cups.map(() => 0);
    this.air = { main: 0, pipe: 0, store: 0, shoes: 0, stroke: 0, theta: 0 };
    this.tried = false; // whether somebody has proved the water today
    this.leg = "out"; // "out" to the cove, "back" home, or "done"
    this.raising = true;
    this.warned = -Infinity; // when the whistle last blew
    this.hot = 0;
    Object.assign(this.ctl, { damper: 0, brake: 0, hand: 1, pump: 0, valve: 0, lamp: false });
    this.hold();
    return this;
  }
  hold() {
    this.ctl.brake = max(this.air.shoes, this.ctl.hand ? HANDS : 0);
    this.brakes = this.brakesTo = this.air.shoes;
  }
  // Nobody has a whistle for the brakes any more: the engineer has them in his hand.
  get crewed() { return false; }
  get steamUp() { return this.pressure >= UP; }
  get dry() { return this.oil.findIndex((x) => x < 0.12); }
  get charged() { return this.air.store > 0.9 * LINE; }
  // What is left of the way to the next stop, in metres the way she goes there.
  get togo() { return this.leg === "out" ? this.cove - this.s : this.s - this.home; }
  // Nobody is aboard any more, so she stands where she is.
  secure() {
    const { ctl } = this;
    this.v = this.rim = this.rake.v = 0;
    this.slipping = false;
    Object.assign(ctl, { throttle: 0, whistle: 0, bell: false, sand: false, blower: 0, door: false, hand: 1, valve: this.charged ? 0.6 : 0 });
    ctl.feeds.fill(0);
  }

  // --- What one brings. Each answers true, or a word for why not, see expressWords.js. ---
  lay() {
    const { fire } = this;
    if (fire.lit) return "burns";
    if (fire.wood) return "laid";
    if (this.water < 0.1) return "lowGlass";
    fire.wood = 1;
    this.say("log");
    return true;
  }
  light() {
    const { fire } = this;
    if (fire.lit) return "burns";
    if (!fire.wood) return "noWood";
    fire.lit = true;
    fire.glow = 0.12;
    this.say("lit");
    return true;
  }
  coal() {
    const { fire } = this;
    if (!fire.lit) return fire.wood ? "unlit" : "noWood";
    if (fire.fuel > 1.05) return "choked";
    if (!this.ctl.door) return "doorShut";
    if (this.bunker < this.spec.fuel.charge) return "noCoal";
    this.stoke();
    return true;
  }
  fill(i) {
    if (abs(this.v) > 0.05) return "underWay";
    if (this.oil[i] > 0.9) return "oiled";
    this.oil[i] = 1;
    this.say("oil", i);
    return true;
  }

  // --- Time. ---
  // Why the hours cannot be sent by, or null.
  get stays() {
    const { fire } = this;
    if (this.wrecked) return "wrecked";
    if (this.moving) return "underWay";
    if (this.steamUp) return "hasSteam";
    return !fire.lit ? "noFire" : this.water < 0.1 ? "lowGlass" : fire.fuel < 0.3 ? "thinFire" : null;
  }
  // So many seconds more for the boiler alone, until it has steam. The watchman minds the fire meanwhile.
  pass(seconds) {
    const { ctl, fire } = this;
    let t = 0;
    ctl.door = false;
    ctl.damper = 1;
    for (; t < seconds && !this.steamUp && !this.wrecked && fire.lit; t += 0.5) {
      if (fire.fuel < 0.6 && fire.green < 0.05) { fire.fuel += 0.1; fire.green += 0.05; this.bunker -= 0.1 * this.spec.fuel.bed; }
      // The first steam goes to the blower, and draws the fire.
      if (this.pressure > 20 * psi && !ctl.blower) ctl.blower = 1;
      this.clock += 0.5;
      this.steam(0.5);
      this.watch();
    }
    return t;
  }
  watch() {
    if (!this.raising || !this.steamUp) return;
    this.raising = false;
    this.say("up");
  }

  tick(dt) {
    this.breathe(dt);
    super.tick(dt);
    this.watch();
    this.wear(dt);
    if (abs(this.v) > 0.02 || this.wrecked) return;
    if (this.leg !== "done" && this.travelled > 200 && this.togo < STAND && this.ctl.throttle < 0.02) this.arrive();
  }
  arrive() {
    this.say("arrive", this.leg);
    this.leg = this.leg === "out" ? "back" : "done";
    this.travelled = 0;
  }
  // The same day once more, with the steam that she has.
  again() {
    this.leg = "out";
    this.travelled = 0;
  }
  // The pump, the reservoir under the cab, the pipe along the train and a store of air under every car.
  // Air in the pipe holds the brakes off. Whatever lets it out puts them on.
  breathe(dt) {
    const { air, ctl } = this, p = this.pressure;
    const runs = ctl.pump && p > 25 * psi && air.main < AIR ? clamp(p / UP, 0.3, 1.2) : 0;
    air.stroke += (runs - air.stroke) * min(1, dt * 3);
    air.theta += air.stroke * dt * 9;
    air.main = min(AIR, air.main + LINE * FILL * 2.4 * runs * dt);
    const v = ctl.valve, want = v < 0.04 ? LINE : air.store * (1 - HARD * v);
    if (air.pipe < want && v < 0.04) {
      // What fills the pipe and the cars comes out of the reservoir.
      const d = min(LINE * DRAWN * dt, want - air.pipe, max(0, air.main - air.pipe) * 0.5);
      air.pipe += d;
      air.main -= d * 1.3;
    } else if (air.pipe > want) air.pipe = max(want, air.pipe - LINE * 0.55 * dt);
    const off = air.pipe >= min(air.store, LINE * 0.99) - LINE * 0.02 && v < 0.04;
    const to = off ? 0 : clamp((air.store - air.pipe) / (HARD * 0.92 * max(1, air.store))) * min(1, air.store / LINE);
    if (air.pipe > air.store) air.store = min(air.pipe, air.store + LINE * DRAWN * 1.2 * dt);
    // What goes into the brake cylinders is gone from the store. So somebody who pumps the brakes has none in the end.
    if (to > air.shoes) air.store = max(air.pipe, air.store - LINE * 0.1 * (to - air.shoes) * min(1, dt * 1.4));
    air.shoes += (to - air.shoes) * min(1, dt * (to > air.shoes ? 1.4 : 0.9));
    if (air.shoes < 0.004 && !to) air.shoes = 0;
    this.hold();
  }
  wear(dt) {
    const went = abs(this.v) * dt;
    if (went) this.oil = this.oil.map((x) => max(0, x - went / RUN));
    // The driest bearing tells how hot she runs.
    this.hot = clamp(this.hot + (this.dry >= 0 ? went / 900 : -dt / 40));
  }
  stiffness() { return super.stiffness() + (abs(this.v) > 0.05 ? this.spec.mass * 9.81 * 0.09 * this.hot : 0); }
  // Wood smokes as well, though the engines of 1878 count only what lies on the grate for good.
  get smoke() {
    const { fire } = this;
    return fire.lit ? { ...fire, fuel: fire.fuel + fire.wood * 0.35, green: max(fire.green, fire.wood * 0.5) } : { ...fire, fuel: 0 };
  }

  // The whistle is for the street. No brakeman listens to it.
  signals(dt) {
    this.tooting = this.ctl.whistle > 0.3 && this.pressure > 60 ? this.tooting + dt : 0;
    if (this.tooting > 0.4) this.warned = this.clock;
  }
  // The fireman. A cold grate wants wood and a match first, and he sees to that as well.
  tend(dt) {
    const { fire, hands, ctl } = this;
    if (fire.lit) return super.tend(dt);
    if ((hands.wait -= dt) > 0) return;
    hands.wait = 3;
    ctl.damper = 1;
    ctl.door = !fire.wood;
    if (fire.wood) this.light(); else this.lay();
  }
  steam(dt) {
    const { fire, boiler, ctl, spec } = this;
    super.steam(dt);
    // What has turned to water in cold cylinders stays in there until the cocks let it out.
    if (this.cylinders < 60 && !ctl.cocks) this.condensate = max(this.condensate, 0.7);
    if (!fire.lit) return;
    if (fire.wood) {
      const draft = (ctl.damper ? 1 : 0.1) * (ctl.door ? 0.6 : 1);
      const went = min(fire.wood, (dt / WOOD) * (0.35 + 0.65 * draft));
      fire.wood -= went;
      fire.glow = max(fire.glow, KINDLING * min(1, fire.wood * 4) * (0.6 + 0.4 * draft));
      boiler.t += (went * 60 * 14500 * 0.4) / (boiler.water * 4.4);
      // What has burned lies there as embers, and the coal on it catches.
      fire.green = max(0, fire.green - (dt * 0.5) / spec.fuel.catches);
    }
    if (fire.fuel + fire.wood < 0.015) { fire.lit = false; fire.wood = 0; this.say("out"); }
  }

  // --- What somebody finds who comes back within the half hour. ---
  get kept() {
    const { boiler, fire, oil, air, condensate, cylinders, raising, tried, tank, bunker, ctl: { damper, hand, pump } } = this;
    return { boiler: { ...boiler }, fire: { ...fire }, oil: [...oil], air: { ...air }, condensate, cylinders, raising, tried, tank, bunker, damper, hand, pump };
  }
  recall(was) {
    const { boiler, fire, oil, air, condensate, cylinders, raising, tried, tank, bunker, damper, hand, pump } = was ?? {};
    const sound = (o, like) => o && Object.keys(like).every((k) => typeof o[k] === typeof like[k] && (typeof o[k] !== "number" || Number.isFinite(o[k])));
    if (!sound(boiler, this.boiler) || !sound(fire, this.fire) || !sound(air, this.air) || oil?.length !== cups.length || ![...oil, condensate, cylinders, tank, bunker].every(Number.isFinite)) return false;
    Object.assign(this, { boiler: { ...boiler }, fire: { ...fire }, oil: oil.map((x) => clamp(x)), air: { ...air }, condensate: clamp(condensate, 0, 1.6), cylinders, raising: !!raising, tried: !!tried, tank, bunker });
    Object.assign(this.ctl, { damper: +!!damper, hand: +!!hand, pump: +!!pump });
    this.hold();
    return true;
  }
}
