import { clamp } from "../maths.js";
import { main as big, small as little } from "./millPlan.js";
// Steam in the mill: the boiler that is fired with slabs, and an engine that stands
// still and turns a fly wheel. No drawing and no sound, as in locomotive.js. SI units,
// pressures in kPa above the air. The figures are estimates that suit the sizes.
const { abs, cos, sin, min, max, PI } = Math;
export const psi = 6.895;

// Saturated steam, close enough between 1 and 12 bar.
export const boiling = (kPa) => 100 * ((kPa + 101) / 101) ** 0.25;
export const pressureAt = (c) => 101 * (c / 100) ** 4 - 101;
export const steamMass = (kPa) => 0.0053 * (kPa + 101); // kg per cubic metre

const FULL = 3000, GLASS = 320; // kg of water at half a glass, and from bottom to top of it
const BED = 120, HEAT = 5900; // kg of wood on a full grate, kJ in the water from a kg of wet slabs
export const ARMFUL = 10;

export class Boiler {
  constructor() {
    this.lifts = 80 * psi;
    this.reset();
  }
  reset(pressure = 74 * psi) {
    this.t = boiling(pressure);
    this.mass = FULL + 0.05 * GLASS;
    this.fire = { fuel: 0.72, green: 0.04, glow: 0.75 };
    this.pile = 420;
    this.popped = false;
    this.feeding = 0; // water into the boiler, kg a second
    this.pumpTheta = 0;
    this.pumping = 0; // strokes a second
    this.whistle = 0;
    this.steamed = this.burnt = this.fed = 0; // kg since the beginning
    this.failed = null;
  }
  get pressure() { return max(0, pressureAt(this.t)); }
  get water() { return (this.mass - FULL) / GLASS + 0.5; }

  // An armful of slabs. Returns why not.
  stoke(open) {
    if (!open) return "shut";
    if (this.pile < ARMFUL) return "noFuel";
    if (this.fire.fuel > 1.25) return "choked";
    this.pile -= ARMFUL;
    this.fire.fuel += ARMFUL / BED;
    this.fire.green += ARMFUL / BED;
    return null;
  }
  // engines is the steam that they draw, kg a second.
  tick(dt, ctl, engines) {
    const { fire } = this, p = this.pressure, level = this.water;
    // Nothing but the height of the chimney draws this fire.
    const draft = (0.35 + 0.65 * fire.glow) * (ctl.damper ? 1 : 0.07) * (ctl.door ? 0.42 : 1);
    fire.green = max(0, fire.green - dt * (0.2 + draft) * 0.0045);
    const thick = fire.fuel > 1 ? max(0.3, 1 - 1.3 * (fire.fuel - 1)) : min(1, fire.fuel / 0.45);
    const lively = thick * (1 - 0.55 * clamp(fire.green / max(0.05, fire.fuel)));
    fire.glow += (lively * (0.35 + 0.65 * min(1, draft * 1.3)) - fire.glow) * dt * 0.25;
    const burn = this.failed ? 0 : 0.185 * draft * lively;
    fire.fuel = max(0, fire.fuel - (burn * dt) / BED);
    this.burnt += burn * dt;
    let used = engines;
    this.whistle += ((ctl.whistle ? clamp(p / 350) * +ctl.whistle : 0) - this.whistle) * min(1, dt * 9);
    used += 0.13 * this.whistle;
    // The donkey pump has its own steam cylinder, and knocks along by itself.
    this.pumping += ((ctl.feed && p > 60 && level < 1.4 ? min(1.1, 0.4 + p / 700) : 0) - this.pumping) * dt * 2;
    this.pumpTheta += 2 * PI * this.pumping * dt;
    this.feeding = this.pumping < 0.02 ? 0 : 0.78 * this.pumping;
    used += 0.03 * this.feeding;
    // The safety valve opens at a pound or two over, and shuts well under.
    if (p > this.lifts * 1.02) this.popped = true;
    if (p < this.lifts * 0.965) this.popped = false;
    if (this.popped) used += 0.12 * (1 + 90 * max(0, p / this.lifts - 1.02));
    if (this.failed) {
      used += 3.4 * clamp(p / 200);
      fire.fuel = max(0, fire.fuel - dt * 0.06);
    }
    used = min(used, 4);
    this.drawn = used;
    // Flues that stand dry take up no heat.
    const heat = burn * HEAT * clamp((level + 0.4) / 0.4) - 38 * (this.t / 160) ** 2 * (ctl.door ? 1.8 : 1) - used * 2090 - this.feeding * 4.2 * (this.t - 25);
    this.t = clamp(this.t + (heat * dt) / (this.mass * 4.4), 15, 200);
    this.mass = max(FULL * 0.5, this.mass + (this.feeding - used) * dt);
    this.steamed += used * dt;
    this.fed += this.feeding * dt;
    if (level < -0.2 && fire.glow > 0.1 && !this.failed) this.failed = "plug";
    return this.failed;
  }
}

// One cylinder, double acting, with a fly wheel to carry it over the dead centres.
export class StationaryEngine {
  constructor(spec) {
    this.spec = spec;
    this.area = (PI * spec.bore ** 2) / 4;
    this.arm = spec.stroke / 2;
    this.speed = spec.rpm / 60; // what it is meant to run at, turns a second
    this.governor = { theta: 0, lift: 0 };
    this.reset();
  }
  // Warm and near its speed, or cold and standing.
  reset(running = true) {
    this.theta = 0.9;
    this.omega = running ? 2 * PI * this.speed : 0;
    this.chest = running ? 160 : 0;
    this.cylinders = running ? 150 : 30; // degrees
    this.condensate = running ? 0.03 : 0.35;
    Object.assign(this.governor, { lift: running ? 0.85 : 0, v: 0 });
    this.beat = 0;
    this.steam = 0; // kg a second
    this.pipe = 0; // the same, evened out, at the end of the exhaust
    this.load = 0; // watts that the work takes
    this.oil = 0.85;
    this.hot = 0;
    this.trouble = this.strain = 0;
    this.knocking = false;
    this.wrecked = null;
    this.made = 0; // joules from the piston
  }
  get turns() { return this.omega / (2 * PI); }
  get cutoff() { return this.spec.cutoff; }
  get ratio() { return this.omega / (2 * PI * this.speed); }
  // How far the crank stands from its nearer dead centre.
  get off() {
    const a = ((this.theta % PI) + PI) % PI;
    return min(a, PI - a);
  }
  get onCentre() { return abs(this.omega) < 0.05 && this.off < CENTRE; }

  // Steam into the chest and out again. Returns what it draws from the boiler.
  admit(dt, p, throttle, cocks, governed) {
    const { spec, governor: g, area } = this, size = (spec.bore / 0.25) ** 2, volume = 0.012 * size, r = this.ratio;
    // Two balls on a spindle: they fly out, a little late, and swing about their place.
    const want = governed ? clamp((r * r - 0.84) / 0.235) : 0;
    g.v += (34 * (want - g.lift) - 6 * g.v) * dt;
    g.lift += g.v * dt;
    if (g.lift < 0 || g.lift > 1) {
      g.lift = clamp(g.lift);
      g.v = 0;
    }
    g.theta += this.omega * 2.6 * dt * (governed ? 1 : 0);
    const valve = this.wrecked ? 0 : throttle ** 1.6 * (1 - g.lift) ** 1.7;
    const swept = 2 * area * spec.stroke * abs(this.turns);
    const into = valve * spec.port * swept0(this), out = swept * (spec.cutoff + 0.06) + (cocks ? volume : 0) + 0.25 * volume;
    this.chest = (this.chest + (dt * into * p) / volume) / (1 + (dt * (into + out)) / volume);
    // Cold iron turns the first of the steam to water.
    const live = this.chest > 12;
    const admitted = swept * (spec.cutoff + 0.06) * steamMass(this.chest);
    const chill = clamp((boiling(this.chest) - this.cylinders) / 130);
    const leaks = (cocks ? 0.03 : 0.002) * (this.chest / 900) * size;
    this.steam = live ? (admitted + leaks) * (1 + 1.2 * chill) : 0;
    this.cylinders += dt * ((this.steam * 150 * chill) / size ** 0.75 + (live ? 1.1 * chill : 0) - 0.0009 * (this.cylinders - 15));
    const cold = max(0, chill - 0.16);
    this.condensate += dt * cold * ((5 * admitted) / size + (live ? 0.03 : 0));
    this.condensate -= dt * this.condensate * (cocks ? 0.22 + 0.2 * clamp(this.chest / 100) : 0.012);
    this.condensate = clamp(this.condensate, 0, 1.6);
    this.pipe += (this.steam - this.pipe) * dt * 2;
    return this.steam;
  }
  // The turning push of the piston, in newton metres.
  torque() {
    const cut = this.spec.cutoff, a = ((this.theta % PI) + PI) % PI, u = (1 - cos(a)) / 2, w = abs(this.turns) / this.spec.choke;
    const back = 5 + 1.2 * w * cut * this.chest * 0.1 + this.chest * 0.02;
    const head = this.chest / (1 + w * w) + 101;
    const inside = u < cut ? head : (head * (cut + 0.06)) / (u + 0.06);
    let push = u > 0.94 ? ((inside - 101) * (1 - u)) / 0.06 : inside - 101;
    // Near the dead centre the port is hardly open, and a standing engine gets nothing.
    if (abs(this.omega) < 0.5) push *= clamp((this.off - CENTRE) / 0.12 + abs(this.omega) * 2);
    // What is left in the cylinder when the valve opens makes the beat of the exhaust.
    this.beat = this.chest < 2 ? 0 : clamp((((this.chest + 101) * (cut + 0.06)) / 1.06 - 101 + 40 * cut - back * 0.5) / 260, 0.02);
    return this.wrecked ? 0 : max(-back, push - back) * 1000 * this.area * this.arm * sin(a) * 0.95;
  }
  // What its own bearings hold against it. A racing wheel fans the air besides.
  get drag() { return this.spec.friction * (1 + 5 * this.hot * this.hot + (this.wrecked ? 6 : 0) + 0.8 * Math.exp(-abs(this.omega) * 4) + 0.7 * max(0, this.ratio ** 2 - 1.2)); }

  // After the shafts have settled how fast it goes. Returns what broke.
  run(dt, omega, push, cocks) {
    const { spec } = this;
    this.omega = omega;
    this.theta += omega * dt;
    this.made += push * omega * dt;
    const r = abs(this.ratio);
    if (spec.oil) {
      this.oil = max(0, this.oil - (dt * r) / spec.oil);
      const dry = max(0, 0.22 - this.oil) / 0.22;
      this.hot = clamp(this.hot + dt * (dry * r / 170 - this.hot / 420 * (dry ? 0.25 : 3)));
    }
    if (this.wrecked) return null;
    // Water does not squeeze. It knocks, and then it breaks something.
    if (this.condensate > 0.3 && r > 0.1 && this.chest > 25 && !cocks) this.trouble += dt * (this.condensate - 0.2) * (0.6 + min(2, 1.6 * r));
    else this.trouble = max(0, this.trouble - dt);
    this.knocking = this.trouble > 0.4;
    // Cast iron in a fly wheel holds only so much.
    this.strain = max(0, this.strain + dt * (r > 1.7 ? r - 1.5 : -0.5));
    return this.trouble > 11 ? "head" : this.strain > 9 ? "wheel" : null;
  }
  fail(what) {
    this.wrecked = what;
    this.knocking = false;
  }
}
const CENTRE = 0.2; // radians
const swept0 = (e) => 2 * e.area * e.spec.stroke * e.speed;

// friction in Nm, inertia of wheel and shaft in kg m2, port as volumes a second against
// those of the piston, choke the turns a second at which the ports halve the pressure,
// oil the seconds that one round with the can lasts.
export const engines = {
  main: { ...big, cutoff: 0.66, friction: 950, inertia: 9200, port: 9, choke: 3.6, oil: 780 },
  small: { ...little, cutoff: 0.66, friction: 95, inertia: 620, port: 6, choke: 6, oil: 0 },
};
