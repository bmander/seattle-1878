// What the bicycles of bicycles.js do under somebody who rides them. What differs between them
// is in kind, and the rest is mechanics, see docs/telegraph.md. Nothing here keeps one upright.
// That is left to whoever has the bar in hand.
import { clamp } from "../maths.js";
import { bicycleOf } from "./bicycles.js";
const { abs, atan, ceil, cos, exp, floor, max, min, PI, sign, sin, sqrt, tan } = Math;
const G = 9.81;

const AIR = 0.3, THIN = 0.08; // drag in N for a square metre a second, upright, and of the machine alone
// Standing up he pulls at the bar as well and has about 1.3 times his weight on the crank. What is
// above the ease of a machine costs his breath, and there is enough of it for HARD seconds of the utmost.
const HARD = 45;
export const torque = ({ most, turn }) => (most.force * turn) / (2 * PI); // N m at the pedals, the most of a whole turn
export const ease = (v, { most, ease } = bicycleOf("safety")) => min(ease.force, ease.power / max(v, 0.5)) / most.force; // the share of it that he can keep up
// What slows it. There is no freewheel, so his legs can lean against the pedals as they come up,
// and less the faster they go round. The brake presses something on one of the tyres.
const SLIDES = 0.85; // what is left of the grip of a tyre once it slides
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
// A landing. No height is too much: what it does follows from here. The machine stops, and springs
// back by BOUNCE of its speed. The rider goes on down into his knees and elbows, a spring with KNEES
// for its pace and STEADY for its damping, until after DEEP he meets the machine. All of it presses
// on the tyres, within GIVES for the machine itself. Straight up that does no harm, and out of a lean it throws one down.
const BOUNCE = 0.3, KNEES = 12, STEADY = 0.8, DEEP = 0.45, GIVES = 0.01; // 1, 1/s, 1, m, s
const FAST = 125, REST = 90; // turns of the pedals in a minute: the feet go to the rests, and come back
const weightOf = ({ balance }) => balance.mass * G;
export const keeps = (v, slope, kind) => ((kind.rolls + slope) * weightOf(kind) + AIR * v * v) / kind.most.force; // the share of it that keeps a pace
export const steepest = (kind) => kind.most.force / weightOf(kind) - kind.rolls; // the slope on which it stops, whatever he does
export const runaway = (kind) => kind.rolls + kind.spoon / weightOf(kind); // the slope down which the brake alone cannot hold it

// What may hold it back, as a share of its weight, before the rear wheel lifts. On a high wheel
// it is a fifth, and brake and legs together are more. On a safety the rider sits behind the
// front wheel, and no brake of the time comes near.
export const header = ({ base, balance }) => (base - balance.x) / -balance.z;
const TIPS = 5; // how fast it goes over, as a share of the rest in a second

// Each wheel goes up and down by itself, as if half the weight sat on it. That is very nearly
// so for a machine whose weight reaches as far out as its hubs. The rider is over the rear one with
// his legs and over the front one with his arms: dip is how far he is down in them, dips how fast,
// and knees with what they push back, in m/s².
const wheel = () => ({ z: 0, vz: 0, under: 0, slope: 0, air: 0, dip: 0, dips: 0, knees: 0 });

export class Bicycle {
  constructor(kind = bicycleOf("safety")) { this.kind = kind; this.crank = 0; this.reset(); }
  reset() {
    this.v = this.rate = this.time = this.short = this.tread = 0;
    this.lean = this.tips = this.steer = this.turns = 0; // to the left, and how fast
    this.wind = 1; // breath, from 1 to 0
    this.rests = false; // the feet on the rests of the front fork
    this.stalled = false; // the hill was too much
    this.slides = this.over = this.pitched = false; // the tyres have let go, it lies on its side, and that by way of the bar
    this.foot = 1; // on the street at the left, 1, at the right, -1, or up, 0
    this.spoon = this.gone = this.kick = this.heave = 0;
    this.stride = this.pivot = 0; // steps with the feet on the street, and how fast they turn it on the spot
    this.blow = this.press = 0; // what the tyres have yet to take of a landing, m/s, and what they bear beyond the weight, m/s²
    this.load = this.kind.balance;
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
    this.load = this.kind.alone;
    this.foot = this.kick = 0;
    for (const w of [this.rear, this.front]) w.dip = w.dips = w.knees = 0;
    this.tips -= side * LEAP;
  }
  get ridden() { return this.load === this.kind.balance; }
  get rider() { return this.ridden ? 1 - this.kind.alone.mass / this.kind.balance.mass : 0; } // his share of the weight
  get dip() { return (this.rear.dip + this.front.dip) / 2; }
  get rpm() { return (abs(this.v) / this.kind.turn) * 60; }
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
    const { kind } = this, { mass } = this.load, weight = mass * G, roll = kind.rolls * weight, { turn: TURN, most: MOST, ease: EASE } = kind;
    this.spoon += (brake - this.spoon) * (1 - exp(-dt * 14));
    if (this.rpm > FAST) this.rests = true;
    else if (this.rpm < REST) this.rests = false;
    const { v } = this, on = !this.rests;
    // A wheel in the air neither drives nor brakes.
    const drives = this[kind.drives].air > 0.02 ? 0 : 1, holds = this[kind.brakes].air > 0.02 ? 0 : 1;
    // The legs give their most when the cranks lie level, and little at the top.
    const pulse = 0.3 + 0.35 * PI * abs(cos(this.crank)), can = this.short ? EASE : MOST;
    const mean = push > 0 && on ? min(push * MOST.force, can.force, can.power / max(v, 0.5)) * clamp((FAST - this.rpm) / 25) : 0;
    const legs = push < 0 && on ? -push * kind.hold * clamp(1 - this.rpm / FAST) : 0, shoe = holds * kind.spoon * this.spoon;
    const shove = push > 0 && this.foot ? SHOVE * push : 0, tread = drives * (mean * pulse + shove);
    this.tread = ((mean - legs) * TURN) / (2 * PI);
    const over = max((mean - EASE.force) / (MOST.force - EASE.force), (mean * v - EASE.power) / (MOST.power - EASE.power));
    this.wind = clamp(this.wind + dt * (over > 0 ? -over / HARD : (1.2 - mean / EASE.force) / 60));
    if (this.wind === 0) this.short = 6; // seconds in which he has to get his breath
    this.short = max(0, this.short - dt);
    const down = this.flying ? 0 : -slope * weight, drag = (this.flying ? 0 : roll * (1 + this.press / G)) + (this.ridden ? AIR : THIN) * v * v, back = drives * legs * pulse + shoe;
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
    // Held back harder than that for more than a moment, he goes over the bar.
    this.heave += ((stands || !this.v ? 0 : back / weight) - this.heave) * (1 - exp(-dt * TIPS));
    if (this.ridden && this.heave > header(kind)) this.over = this.pitched = true;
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
    this.settle(dt);
    const { v, lean, tips, steer, turns } = this, { M, C, K0, K2, bend } = this.load, u = abs(v), light = this.load.mass / this.kind.balance.mass;
    if (!this.ridden) this.foot = 0;
    else if (this.foot ? v > UPON : u < DOWN && abs(lean) < 0.5) this.foot = this.foot ? 0 : lean < 0 ? -1 : 1;
    // What the tyres would have to hold across the street, and what the drive leaves of it.
    const curve = (bend * tan(steer)) / max(0.3, cos(lean)), wants = abs(v * v * curve), most = G * sqrt(max(0.01, (this.kind.grip * cos(atan(slope)) * (1 + this.press / G)) ** 2 - long * long));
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
    const g = air ? 0 : G + this.press, a = -(share * (u * C[0][1] * turns + v * v * K2[0][1] * tan(steer)) * cos(lean) + g * (K0[0][0] * sin(lean) + K0[0][1] * steer)) + (air ? 0 : sways);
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
  // The weight comes to rest after a landing.
  settle(dt) {
    const { rider } = this, took = this.blow * (1 - exp(-dt / GIVES));
    this.blow -= took;
    let bears = took / dt;
    if (rider) for (const w of [this.rear, this.front]) {
      w.knees = KNEES * (KNEES * w.dip + 2 * STEADY * w.dips);
      w.dips -= w.knees * dt;
      w.dip += w.dips * dt;
      const met = w.dip > DEEP ? max(0, w.dips) : 0;
      w.dips -= met;
      w.dip = min(w.dip, DEEP);
      bears += (rider * (w.knees + met / dt)) / 2;
    }
    this.press = max(-G, bears);
  }
  // A wheel over the ground that is under it now. If the street falls away faster than the
  // wheel can fall, it flies on. The answer is how fast it comes down again, in metres a second.
  roll(w, dt, ground, way) {
    const { rider } = this, fall = w.vz - (G + (w.knees * rider) / (1 - rider)) * dt, z = w.z + ((w.vz + fall) / 2) * dt;
    if (abs(way) > 1e-5) w.slope += (clamp((ground - w.under) / abs(way), -1, 1) - w.slope) * (1 - exp(-abs(way) / 0.8));
    w.under = ground;
    if (z > ground + 0.003) {
      Object.assign(w, { z, vz: fall, air: w.air + dt });
      return 0;
    }
    const climb = abs(this.v) * w.slope, hit = w.air > 0.03 ? max(0, climb - fall) : 0;
    Object.assign(w, { z: ground, vz: climb + BOUNCE * hit, air: 0 });
    if (hit) this.land(w, hit);
    return hit;
  }
  // One wheel comes down with half of the weight. The street pushes square to itself, so a slope
  // against him takes some of the pace, and one that falls away gives some. If that push goes
  // by behind the weight, it lifts the rear wheel.
  land(w, hit) {
    const push = (1 + BOUNCE) * hit, { slope } = w, square = push / 2 / (1 + slope * slope);
    this.v = sign(this.v) * max(0, abs(this.v) - square * slope);
    this.blow += ((1 - this.rider) * push) / 2;
    if (this.ridden) w.dips += push;
    if (w === this.front) this.heave += (TIPS * square * max(0, slope - header(this.kind))) / G;
  }
}

// What a rise before a wheel does, over so few centimetres that it is an edge. way is how far the
// wheel goes for it: a slope up to SMOOTH is no edge, and the weight alone slows him there. The
// answer is what is left of the speed, or null where he goes over. What falls away he flies off.
export const CURB = 0.16;
const SMOOTH = 0.5; // metres up for a metre ahead
export function edge(rise, v, way = 0) {
  if (rise > CURB) return v > 3.2 ? null : 0;
  const sharp = max(0, rise - SMOOTH * abs(way));
  if (sharp > 0.1 && v > 6) return null;
  return v * (1 - 2 * sharp);
}
export const WALLED = 3.2; // metres a second at which one runs into something and falls
