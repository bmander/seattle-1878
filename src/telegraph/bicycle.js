// What a safety bicycle of 1887 does under somebody who works for the telegraph. The machine
// is the Rudge Bicyclette, as Stoddard, Lovering & Co. of Boston sold it for $140. From their
// catalogue are the wheels of thirty inches, tyres of seven eighths, forty spokes to a wheel,
// cranks of up to six inches, the spoon brake, and that the pedals turn with the wheel. Its
// weight and its gear are those of the kind, see docs/telegraph.md. The rest is mechanics.
import { clamp } from "../maths.js";
const { abs, atan, cos, exp, max, min, PI, sign, sin, sqrt, tan } = Math;
const inch = 0.0254, G = 9.81;

export const WHEEL = 15 * inch; // the radius, with the tyre
export const BASE = 1.03; // from hub to hub, in the engraving
export const CRANK = 6 * inch;
export const GEAR = 54; // inches: a high wheel of this size goes as far for a turn of the pedals
export const TURN = PI * GEAR * inch; // metres for a turn of the pedals
export const MACHINE = 23, RIDER = 55; // kg. A boy
const MASS = MACHINE + RIDER, WEIGHT = MASS * G;
const ROLL = 0.02 * WEIGHT; // solid tyres on planks and dirt
const AIR = 0.3; // drag in N for a square metre a second, upright
// How he treads: at his ease, and standing up, when he pulls at the bar as well and has about
// 1.3 times his weight on the crank. force is what comes to the ground of it in N, power in watts.
const easy = { force: 58, power: 110 }, hard = { force: 100, power: 260 };
// What slows it. There is no freewheel, so his legs can lean against the pedals as they come up,
// with some 350 N at a walk, and less the faster they go round. At this gear that is little on
// the ground. The lever presses a spoon of steel on the rubber of the front tyre.
const HOLD = 50, SPOON = 80; // N on the ground
export const GRIP = 0.39; // of a solid tyre on such a street, as a share of the weight
const SPILL = 0.9; // metres a second sideways, from which nobody catches it any more
export const THUD = 3; // metres a second down on the street, about half a metre of fall: too hard
const FAST = 125, REST = 90; // turns of the pedals in a minute: the feet go to the rests, and come back
export const steepest = (hard.force - ROLL) / WEIGHT; // the slope on which it stops, whatever he does
export const runaway = (ROLL + SPOON) / WEIGHT; // the slope down which the brake alone cannot hold it

// The slowing, as a share of G, at which the rear wheel would lift. On a high wheel it is a
// fifth. Here the rider sits behind the front wheel, and no brake of the time comes near.
const AHEAD = 0.67, HIGH = 1.05; // metres from the weight to the front wheel, and to the ground
export const header = (slope = 0) => AHEAD / HIGH + min(0, slope);

// Each wheel goes up and down by itself, as if half the weight sat on it. That is very nearly
// so for a machine whose weight reaches as far out as its hubs.
const wheel = () => ({ z: 0, vz: 0, under: 0, slope: 0, air: 0 });

export class Bicycle {
  constructor() { this.reset(); }
  reset() {
    this.v = this.rate = this.lean = this.steer = this.time = this.short = this.bar = this.slip = 0;
    this.wind = 1; // breath, from 1 to 0
    this.rests = false; // the feet on the rests of the front fork
    this.stalled = false; // the hill was too much
    this.slid = false;
    this.spoon = 0;
    this.rear = wheel();
    this.front = wheel();
  }
  // Puts both wheels on the ground.
  stand(rear, front) {
    for (const [w, z] of [[this.rear, rear], [this.front, front]]) Object.assign(w, wheel(), { z, under: z });
  }
  get rpm() { return (abs(this.v) / TURN) * 60; }
  // Whether it flies, with both wheels.
  get flying() { return this.rear.air > 0.02 && this.front.air > 0.02; }
  // One step of time. slope is the rise of the street for a metre, pedal, hold and brake are 0
  // or 1, and turn is from -1, right, to 1. The answer is the way it has gone, in metres.
  step(dt, { slope = 0, pedal = 0, stand = 0, hold = 0, brake = 0, turn = 0 }) {
    this.time += dt;
    this.spoon += (brake - this.spoon) * (1 - exp(-dt * 14));
    if (this.rpm > FAST) this.rests = true;
    else if (this.rpm < REST) this.rests = false;
    const { v } = this, on = !this.rests, push = pedal && !hold && on, { force, power } = stand && this.wind > 0 ? hard : easy;
    this.wind = clamp(this.wind + dt * (push && stand ? -1 / 45 : push ? 1 / 150 : 1 / 50));
    if (this.wind === 0) this.short = 6; // seconds in which he has to get his breath
    this.short = max(0, this.short - dt);
    // A wheel in the air neither drives nor brakes.
    const drives = this.rear.air > 0.02 ? 0 : 1, steers = this.front.air > 0.02 ? 0 : 1, quick = clamp((FAST - this.rpm) / 25);
    const tread = push ? drives * min(this.short ? easy.force : force, (this.short ? easy.power : power) / max(v, 0.5)) * quick : 0;
    const legs = hold && on ? drives * HOLD * clamp(1 - this.rpm / FAST) : 0, shoe = steers * SPOON * this.spoon;
    const down = this.flying ? 0 : -slope * WEIGHT, drag = (this.flying ? 0 : ROLL) + AIR * v * v;
    // Standing, he has a foot on the ground.
    if (v <= 0) {
      this.rests = false;
      this.slip = this.bar = 0;
      this.stalled = push && tread + down <= ROLL;
      this.v = push && !brake && !this.stalled ? ((tread + down - ROLL) / MASS) * dt : hold && !pedal ? -0.6 : 0;
      this.rate = this.lean = 0;
      this.steer += (turn * 0.5 - this.steer) * (1 - exp(-dt * 6));
      if (this.v < 0) this.rate = (this.v * tan(this.steer)) / BASE;
      return this.v * dt;
    }
    this.stalled = false;
    this.v = max(0, v + ((tread + down - drag - legs - shoe) / MASS) * dt);
    if (this.v === 0) this.stalled = !!push && tread + down <= ROLL;
    // In the air it goes straight on, and leans as it did.
    if (!steers) { this.rate = 0; return this.v * dt; }
    this.bend(dt, turn, { long: (tread - legs - shoe) / WEIGHT, slope });
    return this.v * dt;
  }
  // He brings the bar round, and at a good pace not at once. At his ease he asks for no more
  // than the tyres give. The faster he goes, the more a turned bar asks of them. What they have
  // to hold along the street is no longer there for the bend, and when it is too little, the
  // machine drifts to the outside until he straightens up, or lies down.
  bend(dt, turn, { long, slope }) {
    const { v } = this, away = turn - this.bar, brisk = turn && turn * this.bar >= 0 ? 1.1 + 4 * clamp(1 - v / 4) : 4.5;
    this.bar += clamp(away, -brisk * dt, brisk * dt);
    const asks = min((v * tan(0.6)) / BASE, (3.5 + 3.2 * clamp((v - 4.6) / 3)) / max(v, 0.5));
    const wobble = clamp(1.6 - v, 0, 1) * 0.12 * sin(this.time * 4.1) * clamp(v), want = this.bar * asks + wobble;
    const holds = G * sqrt(max(0.01, (GRIP * cos(atan(slope))) ** 2 - long * long)), over = abs(want * v) - holds;
    this.rate = over > 0 ? (sign(want) * holds) / v : want;
    // Rubber that slides holds less than rubber that rolls.
    this.slip = over > 0 && v > 2 ? this.slip + (over + 0.5) * dt : max(0, this.slip - 2.5 * dt);
    if (this.slip > SPILL) this.slid = true;
    this.lean = atan((v * this.rate) / G) + 0.45 * this.slip * sign(this.rate);
    this.steer = atan((want * BASE) / max(v, 0.7));
  }
  // A wheel over the ground that is under it now. If the street falls away faster than the
  // wheel can fall, it flies on. The answer is how fast it comes down again, in metres a second.
  roll(w, dt, ground, way) {
    const fall = w.vz - G * dt, z = w.z + ((w.vz + fall) / 2) * dt;
    if (abs(way) > 1e-5) w.slope += (clamp((ground - w.under) / abs(way), -1, 1) - w.slope) * (1 - exp(-abs(way) / 0.8));
    w.under = ground;
    if (z > ground + 0.003) {
      Object.assign(w, { z, vz: fall, air: w.air + dt });
      return 0;
    }
    const climb = abs(this.v) * w.slope, hit = w.air > 0.03 ? max(0, climb - fall) : 0;
    Object.assign(w, { z: ground, vz: climb, air: 0 });
    return hit;
  }
}

// What a rise before a wheel does, over so few centimetres that it is an edge. The answer is
// what is left of the speed, or null where he goes over. What falls away he flies off.
export const CURB = 0.16;
export function edge(rise, v) {
  if (rise > CURB) return v > 3.2 ? null : 0;
  if (rise > 0.1 && v > 6) return null;
  return v * (1 - 2 * max(0, rise));
}
export const WALLED = 3.2; // metres a second at which one runs into something and falls
