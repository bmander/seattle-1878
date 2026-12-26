// What a safety bicycle of 1887 does under somebody who works for the telegraph. The machine
// is the Rudge Bicyclette, as Stoddard, Lovering & Co. of Boston sold it for $140. From their
// catalogue are the wheels of thirty inches, tyres of seven eighths, forty spokes to a wheel,
// cranks of up to six inches, the spoon brake, and that the pedals turn with the wheel. Its
// weight and its gear are those of the kind, see docs/telegraph.md. The rest is mechanics.
// Nothing here keeps it upright. That is left to whoever has the bar in hand.
import { clamp } from "../maths.js";
import { join, whipple } from "./balance.js";
const { abs, atan, atan2, ceil, cos, exp, floor, max, min, PI, sign, sin, sqrt, tan } = Math;
const inch = 0.0254, G = 9.81;

export const WHEEL = 15 * inch; // the radius, with the tyre
export const BASE = 1.03; // from hub to hub, in the engraving
export const HEAD = [0.893, 0.79], UP = [0.815, 1.07]; // the ends of the steering head, there too
export const CRANK = 6 * inch;
export const GEAR = 54; // inches: a high wheel of this size goes as far for a turn of the pedals
export const TURN = PI * GEAR * inch; // metres for a turn of the pedals
// kg, and metres from the rear hub and down from the street, for the frame, the boy on it,
// what turns with the bar, and the wheels. The boy sits upright and does not lean by himself.
const tilt = atan2(HEAD[0] - UP[0], UP[1] - HEAD[1]);
const boy = { m: 55, x: 0.3, z: -1.16, xx: 4.6, zz: 1.7, xz: 0.6 }, frame = { m: 12.8, x: 0.38, z: -0.6, xx: 0.9, zz: 0.9, xz: 0 };
const sizes = {
  base: BASE, tilt, trail: HEAD[0] + tan(tilt) * HEAD[1] - BASE,
  fork: { m: 3.4, x: 0.86, z: -0.86, xx: 0.17, zz: 0.06, xz: -0.03 },
  rear: { r: WHEEL, m: 3.6, xx: 0.2, yy: 0.38 }, front: { r: WHEEL, m: 3.2, xx: 0.18, yy: 0.35 },
};
export const balance = whipple({ ...sizes, body: join(boy, frame) }), alone = whipple({ ...sizes, body: frame }); // with the boy, and without him
export const RIDER = boy.m, MACHINE = balance.mass - RIDER;
const WEIGHT = balance.mass * G;
const ROLLS = 0.02, ROLL = ROLLS * WEIGHT; // solid tyres on planks and dirt, as a share of the weight
const AIR = 0.3, THIN = 0.08; // drag in N for a square metre a second, upright, and of the machine alone
// How hard he can tread: standing up, when he pulls at the bar as well and has about 1.3 times
// his weight on the crank. force is what comes to the ground of it in N, power in watts. What
// is above EASE costs his breath, and there is enough of it for HARD seconds of the utmost.
const MOST = { force: 100, power: 260 }, EASE = { force: 58, power: 110 }, HARD = 45;
export const TORQUE = (MOST.force * TURN) / (2 * PI); // N m at the pedals, the most of a whole turn
export const ease = (v) => min(EASE.force, EASE.power / max(v, 0.5)) / MOST.force; // the share of it that he can keep up
// What slows it. There is no freewheel, so his legs can lean against the pedals as they come up,
// with some 220 N at a walk, and less the faster they go round. At this gear that is little on
// the ground. The lever presses a spoon of steel on the rubber of the front tyre.
const HOLD = 50, SPOON = 80; // N on the ground
export const GRIP = 0.39; // of a solid tyre on such a street, as a share of the weight
const SLIDES = 0.85; // and what is left of that once it slides
const OVER = 0.87; // radians: at half of a right angle the pedal and the bar are in the street
// The hands: they pull the bar to its place like a spring, with no more than PULL. As stiff as
// this somebody holds it lightly. The front wheel then still turns by itself a little to the side
// where the machine falls, without which nobody would be quick enough. Without
// a rider it turns freely, and only the head rubs a little.
const STIFF = 40, DAMP = 3, PULL = 45, RUB = 0.25; // N m, N m s, N m, N m s
export const FAR = 0.9; // radians to which the bar goes round
// The foot on the street: up to a walk, and off it a little faster. With it he can push.
const DOWN = 1, UPON = 1.6, SHOVE = 30; // m/s, m/s, N
const KICK = 1.8, HASTE = 5; // m/s with which he pushes off on the level, and m/s² until then
// Astride it he can walk it about, a foot at a time: seconds for a step, m/s in the middle of
// one, ahead and back, radians a second round on the spot, and the angle of the bar in a bend.
const PACE = 0.5, AHEAD = 0.9, BACK = 0.6, ROUND = 1, BENT = 0.7;
const LEAP = 0.3; // radians a second to which the machine tips when somebody jumps off it
export const THUD = 3; // metres a second down on the street, about half a metre of fall: too hard
const FAST = 125, REST = 90; // turns of the pedals in a minute: the feet go to the rests, and come back
export const keeps = (v, slope) => (ROLL + slope * WEIGHT + AIR * v * v) / MOST.force; // the share of it that keeps a pace
export const steepest = (MOST.force - ROLL) / WEIGHT; // the slope on which it stops, whatever he does
export const runaway = (ROLL + SPOON) / WEIGHT; // the slope down which the brake alone cannot hold it

// The slowing, as a share of G, at which the rear wheel would lift. On a high wheel it is a
// fifth. Here the rider sits behind the front wheel, and no brake of the time comes near.
export const header = (slope = 0) => (BASE - balance.x) / -balance.z + min(0, slope);

// Each wheel goes up and down by itself, as if half the weight sat on it. That is very nearly
// so for a machine whose weight reaches as far out as its hubs.
const wheel = () => ({ z: 0, vz: 0, under: 0, slope: 0, air: 0 });

export class Bicycle {
  constructor() { this.crank = 0; this.reset(); }
  reset() {
    this.v = this.rate = this.time = this.short = this.tread = 0;
    this.lean = this.tips = this.steer = this.turns = 0; // to the left, and how fast
    this.wind = 1; // breath, from 1 to 0
    this.rests = false; // the feet on the rests of the front fork
    this.stalled = false; // the hill was too much
    this.slides = this.over = false; // the tyres have let go, and it lies on its side
    this.foot = 1; // on the street at the left, 1, at the right, -1, or up, 0
    this.spoon = this.gone = this.kick = 0;
    this.stride = this.pivot = 0; // steps with the feet on the street, and how fast they turn it on the spot
    this.load = balance;
    this.rear = wheel();
    this.front = wheel();
  }
  // Puts both wheels on the ground.
  stand(rear, front) {
    for (const [w, z] of [[this.rear, rear], [this.front, front]]) Object.assign(w, wheel(), { z, under: z });
  }
  // Pushes off from the street. Uphill that gives less, and who holds back wants none of it.
  begin(push, slope) {
    this.kick = KICK * clamp(1 - 4 * slope) * clamp(1 + push);
    this.stride = this.pivot = 0; // or a turn on the spot would go on at the next stop
  }
  // The rider has jumped off to one side, 1 for the left, and it goes on without him.
  abandon(side) {
    this.load = alone;
    this.foot = this.kick = 0;
    this.tips -= side * LEAP;
  }
  get ridden() { return this.load === balance; }
  get rpm() { return (abs(this.v) / TURN) * 60; }
  // Whether it flies, with both wheels.
  get flying() { return this.rear.air > 0.02 && this.front.air > 0.02; }
  // Feet on the street, and the saddle in the way of both. Every step heaves it on a little, and
  // then it nearly stands again while the other foot comes. go is 1 ahead and -1 back, and turn
  // is 1 for the nose to the left. The answer is the angle for the bar. Backward that is the other one.
  scoot(dt, go, turn, slope) {
    let wants = 0;
    this.pivot = 0;
    if (go || turn) {
      const steps = floor(this.stride);
      this.stride += dt / PACE;
      if (floor(this.stride) > steps) this.foot = this.foot === 1 ? -1 : 1;
      const heave = sin(PI * this.stride) ** 2;
      if (go) wants = go * (go > 0 ? AHEAD : BACK) * clamp(1 - 3 * slope * go, 0.3, 1) * heave;
      else this.pivot = turn * ROUND * heave;
    } else this.stride = 0;
    this.v += (wants - this.v) * (1 - exp(-dt * 12));
    if (!go && abs(this.v) < 0.02) this.v = 0;
    return turn * (go || 1) * BENT;
  }
  // One step of time. slope is the rise of the street for a metre, and push what the feet do,
  // from -1, against the pedals, to 1. bar is the angle at which the hands hold it, to the left,
  // or null when nobody turns it. brake is 0 or 1. With stands he has both feet on the street,
  // and go and turn are where they walk it, see scoot(). The answer is the way it has gone, in metres.
  step(dt, { slope = 0, push = 0, brake = 0, bar = null, stands = false, go = 0, turn = 0 }) {
    this.time += dt;
    const { mass } = this.load, weight = mass * G, roll = ROLLS * weight;
    this.spoon += (brake - this.spoon) * (1 - exp(-dt * 14));
    if (this.rpm > FAST) this.rests = true;
    else if (this.rpm < REST) this.rests = false;
    const { v } = this, on = !this.rests;
    // A wheel in the air neither drives nor brakes.
    const drives = this.rear.air > 0.02 ? 0 : 1, holds = this.front.air > 0.02 ? 0 : 1;
    // The legs give their most when the cranks lie level, and little at the top.
    const pulse = 0.3 + 0.35 * PI * abs(cos(this.crank)), can = this.short ? EASE : MOST;
    const mean = push > 0 && on ? min(push * MOST.force, can.force, can.power / max(v, 0.5)) * clamp((FAST - this.rpm) / 25) : 0;
    const legs = push < 0 && on ? -push * HOLD * clamp(1 - this.rpm / FAST) : 0, shoe = holds * SPOON * this.spoon;
    const shove = push > 0 && this.foot ? SHOVE * push : 0, tread = drives * (mean * pulse + shove);
    this.tread = ((mean - legs) * TURN) / (2 * PI);
    const over = max((mean - EASE.force) / (MOST.force - EASE.force), (mean * v - EASE.power) / (MOST.power - EASE.power));
    this.wind = clamp(this.wind + dt * (over > 0 ? -over / HARD : (1.2 - mean / EASE.force) / 60));
    if (this.wind === 0) this.short = 6; // seconds in which he has to get his breath
    this.short = max(0, this.short - dt);
    const down = this.flying ? 0 : -slope * weight, drag = (this.flying ? 0 : roll) + (this.ridden ? AIR : THIN) * v * v, back = drives * legs * pulse + shoe;
    const kick = min(this.kick, HASTE * dt);
    this.kick -= kick;
    if (stands) {
      const bent = this.scoot(dt, brake ? 0 : go, turn, slope);
      bar ??= bent;
    }
    else if (v <= 0) {
      // From a stand it rolls when more pulls at it than holds it. Else a foot can push it back.
      this.rests = false;
      const more = tread + down - roll - shoe - drives * legs;
      this.v = kick + (more > 0 ? (more / mass) * dt : legs > down && !brake ? 0.6 * push : 0);
    } else this.v = max(0, v + kick + ((tread + down - drag - back) / mass) * dt);
    this.stalled = push > 0 && this.v === 0;
    const way = this.v * dt;
    this.gone += way;
    this.crank = (this.crank + (way * 2 * PI) / TURN) % (2 * PI);
    const n = ceil(dt / 0.004), long = (tread - back) / weight, rock = mean * pulse * sign(sin(this.crank));
    for (let i = 0; i < n; i++) this.sway(dt / n, { bar, long, slope, rock });
    return way;
  }
  // Lean and steer, over a few thousandths of a second. The equations of balance.js are for
  // small angles, so the weight gets the sine of the lean, the bend the tangent of the bar, and
  // both the end of what the tyres can hold.
  sway(dt, { bar, long, slope, rock }) {
    const { v, lean, tips, steer, turns } = this, { M, C, K0, K2, bend } = this.load, u = abs(v), light = this.load.mass / balance.mass;
    if (!this.ridden) this.foot = 0;
    else if (this.foot ? v > UPON : u < DOWN && abs(lean) < 0.5) this.foot = this.foot ? 0 : lean < 0 ? -1 : 1;
    // What the tyres would have to hold across the street, and what the drive leaves of it.
    const curve = (bend * tan(steer)) / max(0.3, cos(lean)), wants = abs(v * v * curve), most = G * sqrt(max(0.01, (GRIP * cos(atan(slope))) ** 2 - long * long));
    const up = this.front.air > 0.02, air = this.flying;
    if (wants > most) this.slides = true;
    else if (wants < most * SLIDES) this.slides = false;
    const share = up ? 0 : this.slides ? min(1, (most * SLIDES) / wants) : 1;
    this.rate = v * curve * share;
    // The street is not smooth, and a boy who treads hard throws the machine about.
    const rough = min(1, u / 3), jog = 0.3 * light * rough * (sin(this.gone * 4.3) + sin(this.gone * 11.9 + 1)), sways = 1.6 * light * rough * (sin(this.gone * 1.7) + sin(this.gone * 0.61 + 2)) + 0.02 * rock;
    // Who stands over it holds it straight, or the wheel would fall to one side.
    if (bar === null && this.ridden) bar = 0;
    const held = bar === null ? -RUB * turns : clamp(STIFF * (clamp(bar, -FAR, FAR) - steer) - DAMP * turns, -PULL, PULL);
    const g = air ? 0 : G, a = -(share * (u * C[0][1] * turns + v * v * K2[0][1] * tan(steer)) * cos(lean) + g * (K0[0][0] * sin(lean) + K0[0][1] * steer)) + (air ? 0 : sways);
    const b = held - share * (u * (C[1][0] * tips + C[1][1] * turns) + v * v * K2[1][1] * steer) - (up ? 0 : g * (K0[1][0] * sin(lean) + K0[1][1] * steer)) + (up ? 0 : jog);
    const det = M[0][0] * M[1][1] - M[0][1] * M[1][0];
    let tip = (M[1][1] * a - M[0][1] * b) / det;
    const turn = (M[0][0] * b - M[1][0] * a) / det;
    // The foot holds it a little to its side, and up while he pushes off.
    if (this.foot) tip = 60 * (this.foot * (this.tread > 0 ? 0.015 : this.stride ? 0.04 : 0.07) - lean) - 15 * tips;
    else if (air) tip = 0;
    this.tips = tips + tip * dt;
    this.lean = lean + this.tips * dt;
    this.turns = turns + turn * dt;
    this.steer = steer + this.turns * dt;
    if (abs(this.steer) > FAR) { this.steer = FAR * sign(this.steer); this.turns = 0; }
    if (abs(this.lean) > OVER) this.over = true;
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
