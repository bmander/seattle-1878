import { clamp } from "../maths.js";
import { boiling, steamMass } from "./powerBoilerSim.js";
import { engine as plan } from "./powerPlan.js";
// One Corliss engine of the power house: a cylinder with four valves that a wrist plate
// rocks, dash pots that drop the two steam valves when the governor trips them, and a wheel
// of ten feet. The pressure at each end of the piston is followed through every stroke, so
// the push, the steam, the beat of the exhaust and the indicator card all come from the same
// sum. No drawing. SI units, pressures of the cylinder in kPa from nothing, all others above the air.
const { abs, cos, max, min, PI, sin, sqrt } = Math;
const TURN = 2 * PI, AIR = 101;
export const SPEED = plan.rpm / 60; // turns a second
const R = plan.stroke / 2, AREA = [(PI * plan.bore ** 2) / 4, (PI * plan.bore ** 2) / 4 - 0.0046]; // the rod takes a little at the crank end
// Estimates from here on.
const CLEAR = 0.035; // of the stroke, left between the piston and the head
const LEAD = 0.35; // radians by which the eccentric runs ahead of a right angle
const LAP = 0.32, SPENT = 0.15; // how far the wrist plate turns before it opens a steam valve, and an exhaust valve
const PORT = 20, DRAIN = 28, PIPE = 6; // cubic metres a second for each full difference of pressure: steam valve, exhaust valve, stop valve
const CHEST = 0.16; // cubic metres in the pipe and the chest
const IRON = 190; // kJ to warm the inside of the cylinder by a degree
export const INERTIA = 10500; // kg m2 of the wheel, the crank and what swings with them
const FRICTION = 1050; // Nm, six in a hundred of the rated push
const GOVERNOR = [0.96, 1.042]; // of its speed: where the balls begin to lift, and where they are right up
const OIL = 1500; // seconds that one round with the can lasts
const BURST = 5; // how long and how far beyond 1.4 times its speed cast iron holds

export class Corliss {
  constructor(side) {
    this.side = side;
    this.reset();
  }
  reset(running = true) {
    Object.assign(this, {
      theta: this.side === "north" ? 0.9 : 2.4, omega: running ? TURN * SPEED : 0, turns: running ? SPEED : 0, ratio: +running,
      chest: running ? 620 : 0, ends: [AIR, AIR], beat: 0, cut: running ? 0.25 : 0, wrist: 0, governor: running ? 0.4 : 0, swing: 0, spindle: 0,
      pots: [0, 0], tripped: [false, false], spent: [false, false], room: [0, 0], hook: +running, cocks: 0, oil: 0.85, hot: 0, iron: running ? 160 : 35, water: running ? 0 : 0.36,
      knocking: false, trouble: 0, strain: 0, bar: 0, wrecked: null, card: null, pencil: null,
      steam: 0, used: 0, made: 0, work: 0, hp: running ? 150 : 0, lap: 0, load: 0, mass: 0, pull: 0, drew: false,
    });
    this.place();
    this.was = [...this.room];
  }
  // Where the piston stands, from the rod and the crank.
  place() {
    const c = cos(this.theta), s = sin(this.theta), root = sqrt(plan.rod ** 2 - R * R * s * s);
    this.at = (R + plan.rod - R * c - root) / (2 * R); // 0 at the head end, 1 at the crank end
    this.lever = R * s + (R * R * s * c) / root; // metres of piston for a radian of crank
    this.room[0] = 2 * R * AREA[0] * (this.at + CLEAR);
    this.room[1] = 2 * R * AREA[1] * (1 - this.at + CLEAR);
  }
  // How far the crank stands from its nearer dead centre.
  get off() {
    const a = ((this.theta % PI) + PI) % PI;
    return min(a, PI - a);
  }
  get onCentre() { return abs(this.omega) < 0.03 && this.off < 0.2; }

  // Steam through the valves. c holds what the hands do: throttle, wrist, hook, cocks,
  // governor, bar. Returns the turning push in newton metres.
  admit(dt, c, main, wet, clock) {
    const { ends, pots, tripped, room, was } = this, broken = this.wrecked;
    // --- The balls fly out by the square of the speed, a little late.
    const r = this.ratio, want = c.governor ? clamp((r * r - GOVERNOR[0] ** 2) / (GOVERNOR[1] ** 2 - GOVERNOR[0] ** 2)) : 0;
    this.swing += (70 * (want - this.governor) - 13 * this.swing) * dt;
    this.governor += this.swing * dt;
    if (this.governor < 0 || this.governor > 1) { this.governor = clamp(this.governor); this.swing = 0; }
    if (c.governor) this.spindle += this.omega * 2.2 * dt;
    // --- The wrist plate follows the eccentric by the hook rod, or the bar in the hand.
    this.hook += clamp((c.hook ? 1 : 0) - this.hook, -dt / 0.25, dt / 0.25);
    const hooked = this.hook > 0.95, wrist = hooked ? sin(this.theta + LEAD) : c.wrist;
    this.wrist += clamp(wrist - this.wrist, -14 * dt, 14 * dt) * (hooked && abs(wrist - this.wrist) < 0.2 ? 1 : 0.4);
    if (hooked && abs(wrist - this.wrist) < 0.1) this.wrist = wrist;
    this.cocks += clamp((c.cocks ? 1 : 0) - this.cocks, -4 * dt, 4 * dt);
    const Pc = this.chest + AIR, trip = sin(min(PI / 2, LEAD + 1.3 * (1 - this.governor))), low = Pc < AIR + 2;
    // --- Each end of the cylinder.
    let drawn = 0, open = 0;
    const back = AIR + 2 + (c.heater ? 2.5 : 0);
    for (let i = 0; i < 2; i++) {
      const w = i ? -this.wrist : this.wrist;
      if (w < LAP - 0.02) tripped[i] = false;
      const lift = clamp((w - LAP) / (1 - LAP));
      if (lift > 0 && !tripped[i] && trip < 0.9999 && w >= trip) { tripped[i] = true; this.cut = i ? 1 - this.at : this.at; }
      const before = pots[i];
      pots[i] = tripped[i] ? max(0, before - dt / 0.032) : lift; // the dash pot sucks the valve shut
      if (before >= 0.17 && pots[i] < 0.17) this.cut = i ? 1 - this.at : this.at;
      const a = broken === "head" && i === 0 ? 0 : min(1, pots[i] * 3), b = clamp((-w - SPENT) / 0.4);
      if (b > 0 && !this.spent[i]) this.beat = clamp((ends[i] - AIR) / 230, 0.03);
      this.spent[i] = b > 0;
      // Steam that is shut in spreads with the room it has. What flows is reckoned at the end of the step.
      const k = dt / room[i], ks = PORT * a, ke = DRAIN * b, kl = 0.005 + 0.035 * this.cocks + (broken === "head" && i === 0 ? 60 : 0);
      const p = ((ends[i] * was[i]) / room[i] + k * (ks * Pc + ke * back + kl * AIR)) / (1 + k * (ks + ke + kl));
      drawn += (dt * ks * (Pc - p)) / Pc;
      open = max(open, a);
      ends[i] = p;
      was[i] = room[i];
    }
    // --- The chest, behind the stop valve. A cold cylinder turns steam to water.
    const hot = boiling(this.chest), chill = low ? 0 : clamp((hot - this.iron) / 130), dense = steamMass(this.chest);
    const soak = 0.32 * chill * open, valve = broken === "head" ? 0 : PIPE * max(0, c.throttle) ** 1.6;
    const taken = (drawn * Pc) / CHEST + (dt * soak * Pc) / (dense * CHEST), flow = (dt * valve) / CHEST;
    this.chest = max(0, (Pc - taken + flow * (main + AIR)) / (1 + flow) - AIR);
    if (c.throttle < 0.01) this.chest *= 1 - 0.05 * dt;
    // Of the steam that goes in, a part turns to water on the walls at every stroke, the
    // more the earlier it is cut off. That is why such an engine takes 27 pounds and not 20.
    const admitted = max(0, drawn) * dense, missing = 0.23 / sqrt(clamp(this.cut, 0.02) + 0.03);
    const mass = admitted * (1 + missing) + dt * (soak + 0.012 * this.cocks * open * (this.chest / 600));
    this.used += mass;
    this.steam += (mass / dt - this.steam) * dt * 1.6; // evened out, as it leaves the exhaust pipe
    this.mass = mass;
    this.iron += ((soak * 2100 * dt + admitted * 900 * chill) / IRON) - dt * 0.0006 * (this.iron - 25);
    this.water += dt * max(0, chill - 0.12) * (0.1 * open) + admitted * max(0, chill - 0.12) * 0.3 + admitted * wet * 0.6;
    this.water = clamp(this.water - dt * this.water * (this.cocks > 0.5 ? 0.3 : 0.014), 0, 1.6);
    // --- The push on the crank.
    const push = broken ? 0 : (ends[0] * AREA[0] - ends[1] * AREA[1] - AIR * (AREA[0] - AREA[1])) * 1000 * this.lever;
    this.draw(clock);
    return push;
  }
  // The pencil of the indicator, through one turn from the head end.
  draw(clock) {
    const { pencil: p } = this;
    if (!p) return;
    const turn = this.theta / TURN;
    if (p.from === null) {
      if (Math.floor(turn) === p.seen) return;
      p.from = Math.floor(turn);
      p.next = p.from;
    }
    if (turn >= p.next) {
      p.points.push([this.at, this.ends[0] - AIR]);
      p.crank.push([this.at, this.ends[1] - AIR]);
      p.next = p.from + p.points.length / 72;
    }
    if (p.points.length <= 72 && turn < p.from + 1.02) return;
    // The mean push is the area of the card.
    const mean = (list, way) => way * list.reduce((sum, [x, y], i) => { const [x1, y1] = list[(i + 1) % list.length]; return sum + ((y + y1) / 2) * (x1 - x); }, 0);
    const mep = (mean(p.points, 1) + mean(p.crank, -1)) / 2;
    this.card = { points: p.points, crank: p.crank, at: clock, mep, hp: (mep * (AREA[0] + AREA[1]) * 2 * R * abs(this.turns)) / 0.7457, side: this.side };
    this.pencil = null;
    this.drew = true;
  }
  indicate() {
    if (abs(this.turns) < 0.25) return "stands";
    if (this.pencil) return "cardOn";
    this.pencil = { points: [], crank: [], from: null, seen: Math.floor(this.theta / TURN), next: 0 };
    return true;
  }
  get drag() { return FRICTION * (1 + 5 * this.hot * this.hot + (this.wrecked ? 8 : 0) + 0.8 * Math.exp(-abs(this.omega) * 4) + 0.7 * max(0, this.ratio ** 2 - 1.2)); }

  // The crank has moved. Returns what broke.
  run(dt, omega, push) {
    const before = Math.floor(this.theta / TURN);
    this.omega = omega;
    this.theta += omega * dt;
    this.place();
    this.turns = omega / TURN;
    this.ratio = this.turns / SPEED;
    this.made += push * omega * dt;
    this.work += push * omega * dt;
    this.lap += dt;
    if (Math.floor(this.theta / TURN) !== before || this.lap > 6) {
      this.hp += (this.work / this.lap / 745.7 - this.hp) * 0.4;
      this.work = this.lap = 0;
    }
    if (abs(omega) < 0.05) this.beat = 0;
    const r = abs(this.ratio);
    this.oil = max(0, this.oil - (dt * r) / OIL);
    const dry = max(0, 0.22 - this.oil) / 0.22;
    this.hot = clamp(this.hot + dt * ((dry * r) / 200 - (this.hot / 400) * (dry ? 0.25 : 3)));
    if (this.wrecked) return null;
    // Water does not squeeze. It knocks, and then it breaks something.
    if (this.water > 0.3 && r > 0.07 && this.chest > 20 && this.cocks < 0.5) this.trouble += dt * (this.water - 0.2) * (0.7 + min(2, 1.6 * r));
    else this.trouble = max(0, this.trouble - dt);
    this.knocking = this.trouble > 0.35;
    // Cast iron in the rim of a wheel holds only so much.
    this.strain = max(0, this.strain + dt * (r > 1.4 ? r - 1.2 : -0.3));
    return this.trouble > 9 ? "head" : this.strain > BURST ? "wheel" : null;
  }
  fail(what) {
    this.wrecked = what;
    this.knocking = false;
    this.pencil = null;
  }
}
