// What the bicycles of bicycles.js do under somebody who rides them. What differs between them
// is in kind, and the rest is mechanics, see docs/telegraph.md. Nothing here keeps one upright.
// That is left to whoever has the bar in hand.
import { clamp } from "../maths.js";
import { bicycleOf } from "./bicycles.js";
const { abs, asin, atan, ceil, cos, exp, floor, max, min, PI, sign, sin, sqrt, tan } = Math;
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
// The rider on his legs and arms. For small things they are a spring with KNEES for its pace and
// STEADY for its damping. They bear no more than MUSCLE and pull no more than PULLS, as multiples of
// his weight. After DEEP he meets the machine, and after LONG his arms are straight: FLESH, N/m and N s/m.
const KNEES = 12, STEADY = 0.8, MUSCLE = 4, PULLS = 1, DEEP = 0.4, LONG = 0.25, FLESH = 4e4, SOFT = 900;
// He can also bring his weight back or ahead on it, and does so before a brink. In the air that turns
// the machine under him the other way: nothing else there does.
const REACH = 0.3, SHIFTS = 1.6, QUICK = 14; // metres, m/s and 1/s
const DEAD = 0.35; // how much of a blow stays in a wheel and the street, as a share of what would not let it spring at all
const TICK = 0.002; // seconds for one step of all this. The quickest of it takes some sixty for a swing
const FAST = 125, REST = 90; // turns of the pedals in a minute: the feet go to the rests, and come back
const weightOf = ({ balance }) => balance.mass * G;
export const keeps = (v, slope, kind) => ((kind.rolls + slope) * weightOf(kind) + AIR * v * v) / kind.most.force; // the share of it that keeps a pace
export const steepest = (kind) => kind.most.force / weightOf(kind) - kind.rolls; // the slope on which it stops, whatever he does
export const runaway = (kind) => kind.rolls + kind.spoon / weightOf(kind); // the slope down which the brake alone cannot hold it

// What may hold it back, as a share of its weight, before the rear wheel lifts. On a high wheel
// it is a fifth, and brake and legs together are more. On a safety the rider sits behind the
// front wheel, and no brake of the time comes near. ride() knows nothing of this number: there it follows.
export const header = ({ base, balance }) => (base - balance.x) / -balance.z;

// A wheel: how high it is and how fast it goes up, the ground under it and how that rises for a
// metre, seconds in the air, the most that it bore in the last step, in N, and how fast it came down.
const wheel = () => ({ z: 0, vz: 0, under: 0, slope: 0, air: 0, most: 0, hit: 0 });
// The ground for a round wheel. Slopes up to SMOOTH it follows. Over an edge its hub goes in an arc,
// steep at first and level at the top. An edge higher than WALL of its radius it cannot climb. Out of
// the upright a wheel bears less, by SIDE for a radian of lean.
const SMOOTH = 0.5, WALL = 0.7, SIDE = 2;
export const blocks = (w, { r }, ground) => ground - max(w.under, w.z) > WALL * r;
function follow(w, r, ground, way, hill) {
  // What it already flies over it does not have to climb.
  const from = max(w.under, min(w.z, ground)), rise = ground - from, go = abs(way), up = from - w.under + (rise <= SMOOTH * go ? rise : min(rise, go * max(SMOOTH, sqrt((2 * rise) / r))));
  w.slope = go > 1e-4 ? clamp(up / way, -1, 1.5) : hill;
  return up;
}

export class Bicycle {
  constructor(kind = bicycleOf("safety")) { this.kind = kind; this.crank = 0; this.reset(); }
  reset() {
    this.v = this.rate = this.time = this.short = this.tread = 0;
    this.lean = this.tips = this.steer = this.turns = 0; // to the left, and how fast
    this.wind = 1; // breath, from 1 to 0
    this.rests = false; // the feet on the rests of the front fork
    this.stalled = false; // the hill was too much
    this.slides = this.over = this.pitched = this.looped = false; // the tyres have let go, it lies on its side, and that by way of the bar, or over the rear wheel
    this.broken = 0; // 1 when the rear wheel has folded, 2 when the front one has
    this.foot = 1; // on the street at the left, 1, at the right, -1, or up, 0
    this.spoon = this.gone = this.kick = 0;
    this.stride = this.pivot = 0; // steps with the feet on the street, and how fast they turn it on the spot
    this.pulls = this.hill = this.graded = 0; // what drive and brake pull at the street, in N, the hill, and the pace that it gave in the last step
    this.load = this.kind.balance;
    this.body = this.kind.ridden;
    this.rear = wheel();
    this.front = wheel();
    this.stand(0, 0);
  }
  // Puts both wheels on the ground, and everything at rest.
  stand(rear, front) {
    const { base, wheels: [{ r }, { r: f }] } = this.kind, { rear: R, front: F, body: { x, h, ahead, over } } = this, hill = (front - rear) / base;
    R.z = R.under = rear;
    F.z = F.under = front;
    R.slope = F.slope = this.hill = hill;
    R.vz = R.air = R.most = R.hit = F.vz = F.air = F.most = F.hit = 0;
    this.press = 0; // what the tyres bear beyond the weight, in m/s²
    this.jammed = false; // the front wheel is at a wall
    this.nods = this.rises = this.boys = this.dip = 0; // how fast the nose goes up, the machine and the rider, and how far he is down on his legs
    this.back = this.backs = 0; // how far he has brought his weight back, in metres, and how fast
    this.pitch = 0; // nose up, in radians
    for (let i = 0; i < 3; i++) this.pitch = asin(clamp(hill + ((f - r) * (1 - cos(this.pitch))) / base, -0.9, 0.9));
    const sn = sin(this.pitch), cs = cos(this.pitch);
    this.high = rear + r + x * sn - (r - h) * cs; // the middle of the machine
    this.boy = this.high + ahead * sn + over * cs; // and that of the rider
  }
  // Pushes off from the street. Uphill that gives less, and who holds back wants none of it.
  begin(push, slope) {
    this.kick = KICK * clamp(1 - 4 * slope) * clamp(1 + push);
    this.stride = this.pivot = 0; // or a turn on the spot would go on at the next stop
  }
  // The rider has jumped off to one side, 1 for the left, and it goes on without him.
  abandon(side) {
    this.load = this.kind.alone;
    this.foot = this.kick = this.dip = 0;
    this.body = this.kind.loose;
    this.tips -= side * LEAP;
  }
  get ridden() { return this.load === this.kind.balance; }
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
    this.pulls = tread - back;
    this.hill = slope;
    this.graded = 0;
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
    } else {
      this.graded = (down / mass) * dt;
      this.v = max(0, v + kick + ((tread + down - drag - back) / mass) * dt);
    }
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
    const { v, lean, tips, steer, turns } = this, { M, C, K0, K2, bend } = this.load, u = abs(v), light = this.load.mass / this.kind.balance.mass;
    const up = this.front.air > 0.02, air = this.flying;
    if (!this.ridden || air) this.foot = 0; // no foot reaches the street from up there
    else if (this.foot ? v > UPON : u < DOWN && abs(lean) < 0.5) this.foot = this.foot ? 0 : lean < 0 ? -1 : 1;
    // What the tyres would have to hold across the street, and what the drive leaves of it.
    const curve = (bend * tan(steer)) / max(0.3, cos(lean)), wants = abs(v * v * curve), most = G * sqrt(max(0.01, (this.kind.grip * cos(atan(slope)) * (1 + this.press / G)) ** 2 - long * long));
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
  // Up and down, and lengthwise. rear and front are the ground under the wheels now, and way is how
  // far it went for that. The street pushes at a wheel as far as that is pressed in, and square to
  // itself, so a rise takes pace and a fall gives it. The rider hangs on by legs and arms. The rest
  // follows: the hop over a crest, the nose that sinks when only the front wheel has nothing under
  // it, landings, and going over the bar. shift is where he wants his weight, from 1, all the way
  // back, to -1. All this runs some ten times for a picture, and makes no garbage.
  ride(dt, rear, front, way, shift = 0) {
    const { body, rear: R, front: F, pulls } = this, { base, stiff, wheels } = this.kind, { r } = wheels[0], f = wheels[1].r, { m, x, h, rider, over, all } = body;
    const upR = follow(R, r, rear, way, this.hill), upF = follow(F, f, front, way, this.hill), n = ceil(dt / TICK), t = dt / n, sR = R.slope, sF = F.slope, vR = upR / dt, vF = upF / dt;
    const restF = (G * (m * x + rider * (x + body.ahead))) / base / stiff, restR = (G * all) / stiff - restF, soft = 2 * DEAD * sqrt((stiff * m) / 2), airR = R.air, airF = F.air;
    // At a wall the hub stays where it is, and the whole weight turns about it.
    const arm = body.high - f, turns = body.turns + (this.jammed ? all * arm * arm : 0);
    const lever = rider ? (((m * rider) / all) * over) / turns : 0, aim = clamp(shift, -1, 1) * REACH;
    let { high, rises, pitch, nods, boy, boys, dip, back, backs } = this, gR = R.under + restR, gF = F.under + restF, bears = 0, slows = 0, onR = false, onF = false, mostR = 0, mostF = 0, hitR = 0, hitF = 0;
    for (let i = 0; i < n; i++) {
      gR += upR / n;
      gF += upF / n;
      // Both hubs, from the middle of the machine, ahead, and how deep the tyres are in the street.
      const sn = sin(pitch), cs = cos(pitch), aR = -x * cs - (r - h) * sn, aF = (base - x) * cs - (f - h) * sn;
      const inR = gR - (high - x * sn + (r - h) * cs - r), inF = gF - (high + (base - x) * sn + (f - h) * cs - f), toR = vR - rises - nods * aR, toF = vF - rises - nods * aF;
      const nR = inR > 0 ? max(0, stiff * inR + soft * toR) : 0, nF = inF > 0 ? max(0, stiff * inF + soft * toF) : 0;
      if (nR) { if (!onR && airR > 0.03) hitR = max(0, toR); onR = true; }
      if (nF) { if (!onF && airF > 0.03) hitF = max(0, toF); onF = true; }
      let holds = 0, aS = 0;
      if (rider) {
        const goes = backs + (clamp((aim - back) * QUICK, -SHIFTS, SHIFTS) - backs) * min(1, QUICK * t), ahead = body.ahead - back;
        nods -= lever * (goes - backs);
        back += goes * t;
        backs = goes;
        aS = ahead * cs - over * sn;
        dip = high + ahead * sn + over * cs - boy;
        const dips = rises + nods * aS - boys;
        holds = rider * clamp(G + KNEES * (KNEES * dip + 2 * STEADY * dips), -PULLS * G, MUSCLE * G);
        if (dip > DEEP) holds += max(0, FLESH * (dip - DEEP) + SOFT * dips);
        else if (dip < -LONG) holds += min(0, FLESH * (dip + LONG) + SOFT * dips);
        boys += (holds / rider - G) * t;
        boy += boys * t;
      }
      const slow = nR * sR + nF * sF;
      nods += ((nR * aR + nF * aF - holds * aS + (pulls - slow) * (body.high - (rider / all) * dip)) / turns) * t;
      rises += ((nR + nF - holds) / m - G) * t;
      pitch += nods * t;
      high += rises * t;
      bears += nR + nF;
      slows += slow;
      if (nR > mostR) mostR = nR;
      if (nF > mostF) mostF = nF;
    }
    this.high = high; this.rises = rises; this.pitch = pitch; this.nods = nods; this.boy = boy; this.boys = boys; this.dip = dip; this.back = back; this.backs = backs;
    const sn = sin(pitch), cs = cos(pitch);
    R.under += upR; R.z = max(R.under, high - x * sn + (r - h) * cs - r); R.vz = rises - nods * x * cs; R.air = onR ? 0 : airR + dt; R.most = mostR; R.hit = hitR;
    F.under += upF; F.z = max(F.under, high + (base - x) * sn + (f - h) * cs - f); F.vz = rises + nods * (base - x) * cs; F.air = onF ? 0 : airF + dt; F.most = mostF; F.hit = hitF;
    this.press = bears / n / all - G;
    // step() has reckoned with the hill as a whole. In its place comes what the wheels had under
    // them. From a stand no plank stops him.
    if (this.v > 0 && way > 0) this.v = max(0, this.v - ((slows * t) / all + this.graded) * clamp(this.v / 0.5));
    if (this.jammed && (this.v > 0.05 || abs(nods) < 0.05 && onR)) this.jammed = false;
    const tilt = pitch - atan(this.hill);
    if (abs(tilt) > OVER) { this.over = true; this.pitched = tilt < 0; this.looped = tilt > 0; }
    if (max(mostR, mostF) * (1 + SIDE * abs(this.lean)) > this.kind.strong) this.broken = mostR > mostF ? 1 : 2;
    return max(hitR, hitF);
  }
  // The front wheel meets a wall, and stops. What the rest still has of its pace turns it about the hub.
  strike() {
    const arm = this.body.high - this.kind.wheels[1].r, { all, turns } = this.body;
    this.nods -= (all * abs(this.v) * arm) / (turns + all * arm * arm);
    this.v = 0;
    this.jammed = true;
  }
}
