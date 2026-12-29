import { clamp } from "../maths.js";
import { boiling, pressureAt, psi, steamMass } from "../mill/millEngine.js";
// Steam on the scow: an upright boiler that is fired with coal, and a small hoisting engine
// of two cylinders whose drum runs loose until a lever presses it against its friction. No drawing
// and no sound. SI units, pressures in kPa above the air. The figures are estimates that suit
// the sizes, as those of mill/millEngine.js.
const { PI, max, min } = Math;

const FULL = 520, GLASS = 56; // kg of water at half a glass, and from the bottom of it to the top
const BED = 17, HEAT = 10700; // kg of coal on a full grate, and kJ in the water from a kg of the coal behind Seattle
export const SHOVEL = 3; // kg
export const VALVE = 90; // pounds, at which it lifts
const BY_HAND = 2.6; // kg of water a second that somebody at the wheel of the pump puts in
// A boiler takes some hours to come up. Nobody waits for that here: until the first steam is up the
// heat counts for so many times what it is, and the coal goes so many times as fast.
const WARMS = 34, BURNS = 5, UP = 60 * psi;
const WOOD = 55; // seconds that an armful burns

export class UprightBoiler {
  constructor() {
    this.lifts = VALVE * psi;
    this.reset();
  }
  reset(pressure = 82 * psi) {
    this.t = boiling(pressure);
    this.mass = FULL + 0.12 * GLASS;
    this.fire = { fuel: 0.75, green: 0.04, glow: 0.75, wood: 0, lit: true };
    this.raising = false; // from a cold boiler to the first steam
    this.popped = false;
    this.pumping = 0; // strokes a second
    this.pumpTheta = 0;
    this.whistle = 0;
    this.failed = null;
    return this;
  }
  // As the crew leaves it on a Saturday: no fire, and water only just in the glass.
  cool() {
    this.reset(0);
    this.t = 14;
    this.mass = FULL + (0.1 - 0.5) * GLASS;
    Object.assign(this.fire, { fuel: 0, green: 0, glow: 0, lit: false });
    this.raising = true;
    return this;
  }
  get pressure() { return max(0, pressureAt(this.t)); }
  get water() { return (this.mass - FULL) / GLASS + 0.5; }
  // A shovelful of coal. Returns why not.
  stoke() {
    if (!this.fire.lit) return this.fire.wood ? "unlit" : "noWood";
    if (this.fire.fuel > 1.15) return "choked";
    this.fire.fuel += SHOVEL / BED;
    this.fire.green += (0.5 * SHOVEL) / BED;
    return null;
  }
  // Split wood on the bars, and a match to it.
  lay() {
    if (this.fire.lit) return "burns";
    if (this.fire.wood) return "laid";
    this.fire.wood = 1;
    return null;
  }
  light() {
    if (this.fire.lit) return "burns";
    if (!this.fire.wood) return "noWood";
    this.fire.lit = true;
    this.fire.glow = 0.12;
    if (this.pressure < UP / 3) this.raising = true;
    return null;
  }
  // drawn is the steam that the engine takes, kg a second. blast is its exhaust, which goes up
  // the stack and draws the fire. With its door open the fire draws cold air over it.
  tick(dt, ctl, drawn, blast) {
    const { fire } = this, p = this.pressure, level = this.water;
    const draft = ((0.4 + 0.3 * fire.glow) + 0.9 * blast) * (ctl.damper ? 1 : 0.08) * (ctl.door ? 0.45 : 1), quick = this.raising;
    fire.green = max(0, fire.green - dt * (0.25 + draft) * 0.008);
    const thick = fire.fuel > 1 ? max(0.4, 1 - 1.4 * (fire.fuel - 1)) : min(1, fire.fuel / 0.42);
    const lively = fire.lit ? max(thick * (1 - 0.5 * clamp(fire.green / max(0.05, fire.fuel))), min(0.75, 2 * fire.wood)) : 0;
    fire.glow += (lively * (0.4 + 0.6 * min(1, draft * 1.4)) - fire.glow) * dt * 0.3;
    const burn = this.failed ? 0 : 0.0222 * draft * lively;
    // Wood goes first, and coal only once that has made a bed for it.
    if (fire.lit) fire.wood = max(0, fire.wood - (dt / WOOD) * (0.3 + draft));
    fire.fuel = max(0, fire.fuel - (burn * dt * (quick ? BURNS : 1) * clamp(1 - fire.wood)) / BED);
    if (fire.lit && fire.fuel + fire.wood < 0.01) { fire.lit = false; fire.wood = 0; }
    this.whistle += ((ctl.whistle ? clamp(p / 350) : 0) - this.whistle) * min(1, dt * 9);
    // The pump goes by its own steam, or somebody turns its wheel.
    const turned = ctl.wheel && level < 1.3;
    this.pumping += ((turned ? 1.1 : ctl.feed && p > 60 && level < 1.3 ? min(1.3, 0.5 + p / 700) : 0) - this.pumping) * min(1, dt * (turned ? 4 : 2));
    this.pumpTheta += 2 * PI * this.pumping * dt;
    const feeding = this.pumping < 0.02 ? 0 : (turned && p < 60 ? BY_HAND : 0.17) * this.pumping;
    if (p > this.lifts * 1.02) this.popped = true;
    if (p < this.lifts * 0.955) this.popped = false;
    let used = drawn + 0.05 * this.whistle + 0.02 * feeding;
    if (this.popped) used += 0.05 * (1 + 60 * max(0, p / this.lifts - 1.02));
    if (this.failed) {
      used += 0.9 * clamp(p / 200);
      fire.fuel = max(0, fire.fuel - dt * 0.08);
    }
    // Tubes that stand dry take up no heat.
    const heat = burn * HEAT * clamp((level + 0.4) / 0.4) - 10 * (this.t / 160) ** 2 - used * 2090 - feeding * 4.2 * (this.t - 20);
    // Cold water comes in while the boiler is cold, and costs nothing then.
    if (quick && p > UP) this.raising = false;
    this.t = clamp(this.t + ((quick ? max(0, burn * HEAT * WARMS - 340 * (this.t / 160)) : heat) * dt) / (this.mass * 4.4 + 260), 14, 200);
    this.mass = max(FULL * 0.5, this.mass + (feeding - used) * dt);
    if (level < -0.18 && fire.glow > 0.1 && !this.failed) this.failed = "plug";
    return this.failed;
  }
}

export const DRUM = 0.4; // metres of line for a turn of the engine
const SPIT = 0.07, KNOCK = 2.2; // the share of the water that the open cocks let out in a second, and how long the heads bear it when they are shut
const SWEPT = 0.0201, PUSH = 1500, MOST = 5, INERTIA = 38; // m³ and newton metres at 80 pounds, turns a second with nothing to do, kg m²
export class HoistingEngine {
  constructor() { this.reset(); }
  reset() {
    this.turns = 0; // a second
    this.theta = 0.4;
    this.steam = 0;
    this.beat = 0;
    this.wet = 0; // water that stands in the cylinders, from 0 to 1
    this.cups = [1, 1, 1]; // the oil in them, full or dry
    this.knock = 0;
    this.spit = 0; // what comes out of the cocks
  }
  // As it stands on a Monday, with all the steam of last week turned to water in it.
  cool() {
    this.reset();
    this.wet = 1;
    this.cups.fill(0);
    return this;
  }
  // The driest of them tells how it runs.
  get oil() { return min(...this.cups); }
  // load is what pulls at the drum, in newtons. cocks are open or shut. Tells when a cylinder head goes.
  tick(dt, p, throttle, load, cocks = 0) {
    const open = p * clamp(throttle * 1.15), w = this.turns, dry = this.oil < 0.08;
    const push = PUSH * (open / 550) * (1 - w / MOST) * (cocks ? 0.55 : 1), hold = (load * DRUM) / (2 * PI) + (w > 0.02 ? 50 + 22 * w : 0) * (dry ? 5 : 1);
    this.spit = cocks ? clamp(open / 150) : 0;
    if (cocks && open > 20) this.wet = max(0, this.wet - SPIT * (0.5 + clamp(open / 300)) * 2 * dt);
    // Water does not give way. A piston that runs against it takes the head off.
    const strain = this.wet > 0.25 && !cocks && w > 0.15;
    this.knock = strain ? this.knock + dt * clamp(w, 0.4, 1.5) : max(0, this.knock - dt);
    this.cups = this.cups.map((x) => max(0, x - this.turns * dt * 0.00035));
    this.turns = max(0, w + ((push - hold) * dt) / (INERTIA * 2 * PI));
    if (open < 5 && this.turns < 0.03) this.turns = 0;
    this.theta = (this.theta + 2 * PI * this.turns * dt) % (2 * PI * 1000);
    this.steam = SWEPT * 0.72 * this.turns * steamMass(open) + 0.012 * this.spit;
    this.beat = clamp((open - 40) / 420) * clamp(0.35 + load / 9000);
    return this.knock > KNOCK ? "head" : null;
  }
}
