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

export class UprightBoiler {
  constructor() {
    this.lifts = VALVE * psi;
    this.reset();
  }
  reset(pressure = 82 * psi) {
    this.t = boiling(pressure);
    this.mass = FULL + 0.12 * GLASS;
    this.fire = { fuel: 0.75, green: 0.04, glow: 0.75 };
    this.popped = false;
    this.pumping = 0; // strokes a second
    this.pumpTheta = 0;
    this.whistle = 0;
    this.failed = null;
  }
  get pressure() { return max(0, pressureAt(this.t)); }
  get water() { return (this.mass - FULL) / GLASS + 0.5; }
  // A shovelful of coal. Returns why not.
  stoke() {
    if (this.fire.fuel > 1.15) return "choked";
    this.fire.fuel += SHOVEL / BED;
    this.fire.green += (0.5 * SHOVEL) / BED;
    return null;
  }
  // drawn is the steam that the engine takes, kg a second. blast is its exhaust, which goes up
  // the stack and draws the fire.
  tick(dt, ctl, drawn, blast) {
    const { fire } = this, p = this.pressure, level = this.water;
    const draft = ((0.4 + 0.3 * fire.glow) + 0.9 * blast) * (ctl.damper ? 1 : 0.08);
    fire.green = max(0, fire.green - dt * (0.25 + draft) * 0.008);
    const thick = fire.fuel > 1 ? max(0.4, 1 - 1.4 * (fire.fuel - 1)) : min(1, fire.fuel / 0.42);
    const lively = thick * (1 - 0.5 * clamp(fire.green / max(0.05, fire.fuel)));
    fire.glow += (lively * (0.4 + 0.6 * min(1, draft * 1.4)) - fire.glow) * dt * 0.3;
    const burn = this.failed ? 0 : 0.0222 * draft * lively;
    fire.fuel = max(0, fire.fuel - (burn * dt) / BED);
    this.whistle += ((ctl.whistle ? clamp(p / 350) : 0) - this.whistle) * min(1, dt * 9);
    this.pumping += ((ctl.feed && p > 60 && level < 1.3 ? min(1.3, 0.5 + p / 700) : 0) - this.pumping) * min(1, dt * 2);
    this.pumpTheta += 2 * PI * this.pumping * dt;
    const feeding = this.pumping < 0.02 ? 0 : 0.17 * this.pumping;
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
    this.t = clamp(this.t + (heat * dt) / (this.mass * 4.4 + 260), 15, 200);
    this.mass = max(FULL * 0.5, this.mass + (feeding - used) * dt);
    if (level < -0.18 && fire.glow > 0.1 && !this.failed) this.failed = "plug";
    return this.failed;
  }
}

export const DRUM = 0.4; // metres of line for a turn of the engine
const SWEPT = 0.0201, PUSH = 1500, MOST = 5, INERTIA = 38; // m³ and newton metres at 80 pounds, turns a second with nothing to do, kg m²
export class HoistingEngine {
  constructor() { this.reset(); }
  reset() {
    this.turns = 0; // a second
    this.theta = 0.4;
    this.steam = 0;
    this.beat = 0;
  }
  // load is what pulls at the drum, in newtons.
  tick(dt, p, throttle, load) {
    const open = p * clamp(throttle * 1.15), w = this.turns, push = PUSH * (open / 550) * (1 - w / MOST), hold = (load * DRUM) / (2 * PI) + (w > 0.02 ? 50 + 22 * w : 0);
    this.turns = max(0, w + ((push - hold) * dt) / (INERTIA * 2 * PI));
    if (open < 5 && this.turns < 0.03) this.turns = 0;
    this.theta = (this.theta + 2 * PI * this.turns * dt) % (2 * PI * 1000);
    this.steam = SWEPT * 0.72 * this.turns * steamMass(open);
    this.beat = clamp((open - 40) / 420) * clamp(0.35 + load / 9000);
  }
}
