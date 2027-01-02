import { clamp } from "../maths.js";
import { boiling, pressureAt, psi } from "../mill/millEngine.js";
// The small boiler of the first mill: fire, water and steam. It burns slabs, as the one of 1869 in
// mill/millEngine.js does, but it has no donkey pump and no whistle. Water comes from a pump that the
// engine drives, so none comes while she stands. SI units, pressures in kPa above the air.
const { max, min } = Math;
const FULL = 1000, GLASS = 300; // kg of water at the middle cock, and from just dry to the top
export const BED = 42, ARMFUL = 8; // kg of wood on a full grate, and in two arms
const HEAT = 5600, BURNS = 0.046; // kJ in the water from a kg of wet slabs, and kg a second at the most
export const LIFTS = 85 * psi, WORKS = 72 * psi;
// What has to get hot before there is steam: a ton of water, 2,000 pounds of plates, heads and flues, and the
// brick around them, of which the fire reaches the inner hand's breadth or so. That takes as long as it did.
const WATER = 4.19, IRON = 420, BRICK = 3e5; // kJ for a degree in a kg of water, for one in all the iron, and for all the brick
const SOAKS = 0.5, COOLS = 1 / 6e4; // the share of the heat that cold brick keeps, and how fast it cools, by the second
const WOOD = 0.28; // of a full grate that an armful of split wood is worth

export class SlabBoiler {
  constructor() { this.reset(); }
  reset(pressure = WORKS, cold = false) {
    this.t = cold ? 15 : boiling(pressure);
    this.mass = FULL + 0.05 * GLASS;
    this.fuel = cold ? 0 : 0.75; // of a full grate, and how much of it is still green
    this.green = cold ? 0 : 0.05;
    this.glow = cold ? 0 : 0.75;
    this.brick = cold ? 0 : 1; // how hot the walls are, as a share
    this.door = this.damper = 0; // how far they stand open
    this.burning = this.burnt = this.steamed = this.fed = 0;
    this.popped = this.failed = false;
  }
  get pressure() { return max(0, pressureAt(this.t)); }
  get water() { return (this.mass - FULL) / GLASS + 0.5; }
  get fire() { return this.glow * min(1, this.fuel / 0.3); }
  lay() { this.fuel += WOOD; }
  light() { this.glow = 0.3; }
  // An armful of slabs. Tells true, or why not.
  stoke() {
    if (this.fuel > 1.15) return "choked";
    this.fuel += ARMFUL / BED;
    this.green += ARMFUL / BED;
    return true;
  }
  // drawn is the steam that the engine takes and feed the water that comes in, kg a second.
  tick(dt, { door, damper }, drawn, feed) {
    const p = this.pressure, level = this.water;
    this.door += clamp(+door - this.door, -2.6 * dt, 2.6 * dt);
    this.damper += clamp(+damper - this.damper, -2 * dt, 2 * dt);
    // Nothing but the height of the stack draws this fire, and little as long as brick and stack are cold.
    const draft = (0.4 + 0.6 * min(1, 2 * this.brick)) * (0.35 + 0.65 * this.glow) * (0.06 + 0.94 * this.damper) * (1 - 0.55 * this.door);
    this.green = max(0, this.green - dt * (0.2 + draft) * 0.006);
    const thick = this.fuel > 1 ? max(0.35, 1 - 1.2 * (this.fuel - 1)) : min(1, this.fuel / 0.4);
    const lively = this.glow > 0.02 ? thick * (1 - 0.5 * clamp(this.green / max(0.05, this.fuel))) : 0;
    this.glow = max(0, this.glow + (lively * (0.35 + 0.65 * min(1, draft * 1.4)) - this.glow) * dt * 0.2);
    this.burning = this.failed ? 0 : BURNS * draft * lively;
    this.fuel = max(0, this.fuel - (this.burning * dt) / BED);
    this.burnt += this.burning * dt;
    // The valve opens at its weight, and shuts a little under it.
    if (p > LIFTS * 1.01) this.popped = true;
    if (p < LIFTS * 0.96) this.popped = false;
    let used = drawn + (this.popped ? 0.05 * (1 + 60 * max(0, p / LIFTS - 1.01)) : 0);
    if (this.failed) { used += 1.6 * clamp(p / 200); this.fuel = max(0, this.fuel - dt * 0.06); }
    // Flues that stand dry take up no heat.
    const fire = this.burning * HEAT, kept = fire * SOAKS * (1 - this.brick);
    this.brick = clamp(this.brick + (kept / BRICK - (fire ? 0 : this.brick * COOLS)) * dt);
    const heat = (fire - kept) * clamp((level + 0.3) / 0.4) - 14 * (this.t / 160) ** 2 * (1 + this.door) - used * 2090 - feed * 4.2 * (this.t - 15);
    this.t = clamp(this.t + (heat * dt) / (this.mass * WATER + IRON), 12, 200);
    this.mass = max(FULL * 0.5, this.mass + (feed - used) * dt);
    this.steamed += used * dt;
    this.fed += feed * dt;
    return level < -0.12 && this.fire > 0.12 && !this.failed;
  }
}
