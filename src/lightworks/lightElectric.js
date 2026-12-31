import { clamp } from "../maths.js";
import { saturation, shunt } from "../power/powerElectric.js";
import { LAMPS, circuitOf, lampsOn } from "../later/customers.js";
import { dynamo as plate, dynamos as places, engine } from "./lightPlan.js";
import { SPEED } from "./lightEngineSim.js";
// The electric side of the first station: two shunt wound dynamos of 110 volts, the two bars of the
// board, three wires out and one over the head of the tender, and the lamps on them. No drawing.
// The curves are estimates after what is known of such machines and lamps.
const { abs, floor, max, min, PI } = Math;
export const VOLTS = plate.volts, RATED = plate.amps;
export const FAST = 2 * PI * SPEED * (engine.r / plate.r); // radians a second at which the plate is right
const OHMS = 0.022; // of the armature, the brushes and the leads
const YOKE = 1.6; // seconds in which the big magnets follow the field
const FILM = 1.1, TRACE = 0.035; // volts that the brushes take, and the trace of magnetism that a machine keeps
const MELTS = 370, AT_ONCE = 1100; // amperes that the lead of its safety catch bears for a second or two, and what no lead bears
export const LAMP = 0.85; // amperes of a lamp of sixteen candles at 110 volts: eight of them take a horsepower
const FAR = { stores: 0.05, hotels: 0.035, streets: 0.03, shed: 0 }; // of the volts, lost on the way out when all lamps burn
export const wires = ["stores", "hotels", "streets", "shed"];

// The light of a carbon lamp against the right one, for its volts against the right ones. It falls and
// climbs much faster than they do.
export const glow = (v) => (v < 0.3 ? 0 : min(2.6, v ** 6));

export class Machine {
  constructor(n) {
    this.n = n;
    this.reset();
  }
  reset(on = true) {
    Object.assign(this, { theta: 0.7 * this.n, flux: on ? 1.03 : TRACE, volts: on ? VOLTS : 0, amps: 0, rocker: on ? 0.3 : 0, spark: 0, black: 0.12, heat: on ? 0.35 : 0.1, hot: 0, oil: 0.85, ball: 0, strain: 0, torque: 0, joined: on, burnt: false, blown: false });
  }
  worth(omega) { return (VOLTS * this.flux * omega) / FAST; }
  // The place of the brushes where they do not spark.
  get neutral() { return clamp((0.6 * this.amps) / RATED, -1, 1); }
  // field is where the regulator stands, bus the volts of the bars or null, amps what it gives.
  settle(dt, omega, field, bus, amps) {
    this.amps = amps;
    this.volts = bus ?? this.worth(omega);
    const f = (max(0, this.volts - FILM) / VOLTS) * shunt(field) - (0.03 * max(0, amps)) / RATED;
    this.flux += ((this.burnt ? 0 : TRACE + saturation(max(0, f))) - this.flux) * (dt / YOKE);
    this.torque = (VOLTS * this.flux * amps) / FAST;
    this.theta += omega * dt;
  }
  tick(dt, omega, brushes) {
    const load = abs(this.amps) / RATED, moving = clamp(omega / FAST);
    this.rocker += clamp(brushes - this.rocker, -1.5 * dt, 1.5 * dt);
    const wrong = max(0, abs(this.rocker - this.neutral) - 0.24);
    const want = clamp((1.2 * wrong + 0.5 * max(0, this.black - 0.35) + 0.5 * max(0, load - 1.35)) * moving * clamp(this.volts / 50) * (0.25 + 0.75 * min(1.2, load)));
    this.spark += (want - this.spark) * min(1, dt * 7);
    this.black = clamp(this.black + dt * (0.008 * this.spark + 0.0001 * load * moving));
    this.ball = this.spark > 0.85 ? this.ball + dt : max(0, this.ball - dt);
    this.heat = max(0, this.heat + dt * ((0.62 * load * load + 0.25 * this.spark) / 170 - ((this.heat - 0.1) * (0.35 + 0.65 * moving)) / 170));
    this.oil = max(0, this.oil - (dt * moving) / 1500);
    const dry = max(0, 0.2 - this.oil) / 0.2;
    this.hot = clamp(this.hot + dt * ((dry * moving) / 200 - (this.hot / 350) * (dry ? 0.25 : 3)));
    return this.heat > 1.2 && !this.burnt;
  }
  drag(omega) { return (1.6 + 2.4 * (omega / FAST) ** 2 + 26 * this.hot ** 2 + (this.burnt ? 6 : 0)) * (omega > 0.1 ? 1 : 0); }
}

export class Mains {
  constructor(random, say) {
    this.random = random;
    this.say = say;
    this.machines = places.map(({ n }) => new Machine(n));
    this.reset();
  }
  reset(on = true) {
    this.volts = on ? VOLTS : 0;
    this.amps = 0;
    for (const m of this.machines) m.reset(on);
    // v is the pressure at the lamps of a wire against the right one, dead the share of its lamps that burnt out.
    this.wires = Object.fromEntries(wires.map((id) => [id, { amps: 0, v: +on, dead: 0, busy: 1, dark: on ? 0 : 999, lamps: 0 }]));
    this.renewing = 0;
    this.next = 0;
    this.sent = 0; // watt seconds since the beginning
  }
  // One small step. omega is the speed of the armatures.
  tick(dt, ctl, year, omega, flash) {
    const { machines } = this;
    let g = 0, e = 0, k = 0;
    for (const id of wires) {
      const w = this.wires[id];
      w.lamps = lampsOn(id, year);
      const burning = w.lamps * (1 - w.dead) * w.busy, far = FAR[id] / (1 + FAR[id] * w.busy * (1 - w.dead));
      w.g = ctl[id] && burning ? ((burning * LAMP) / VOLTS) * (1 - far) : 0;
      w.far = far * w.busy;
      g += w.g;
    }
    for (const m of machines) if (ctl["main" + m.n]) { e += m.worth(omega) / OHMS; k += 1 / OHMS; }
    const volts = k ? e / (k + g) : 0;
    this.volts = k ? volts : this.volts * (1 - min(1, 25 * dt));
    this.amps = 0;
    for (const m of machines) {
      const on = !!ctl["main" + m.n], amps = on ? (m.worth(omega) - volts) / OHMS : 0;
      if (on && !m.joined) {
        const wrong = abs(amps);
        m.blown = false;
        if (wrong > 260) { this.say("surge", m.n); flash("main", m.n, clamp(wrong / 900, 0.3)); }
        else this.say("onBars", m.n);
      }
      if (!on && m.joined && abs(m.amps) > 15) flash("main", m.n, clamp(abs(m.amps) / 250, 0.15, 0.8));
      m.joined = on;
      m.settle(dt, omega, ctl["field" + m.n], on ? volts : null, amps);
      if (amps > 0) this.amps += amps;
      m.strain = on ? max(0, m.strain + dt * max(-1, (amps / MELTS) ** 2 - 1)) : 0;
      if (on && (m.strain > 1 || abs(amps) > AT_ONCE)) {
        ctl["main" + m.n] = 0;
        m.joined = false;
        m.blown = true;
        m.strain = 0;
        flash("main", m.n, 1);
        this.say("melted", m.n);
      }
    }
    for (const id of wires) {
      const w = this.wires[id], live = ctl[id] && w.lamps;
      w.amps = w.g * this.volts;
      w.v = live ? (this.volts / VOLTS) * (1 - w.far + 0.75 * FAR[id]) : 0; // the right pressure at the lamps is that of a common evening
    }
    this.sent += this.volts * this.amps * dt;
  }
  // What goes slowly.
  settle(dt) {
    if ((this.next -= dt) < 0) {
      this.next = 8 + 14 * this.random();
      const id = wires[floor(this.random() * 3)];
      this.wires[id].want = id === "streets" ? 1 : 0.86 + 0.14 * this.random();
    }
    if (this.renewing > 0 && (this.renewing -= dt) <= 0) { for (const id of wires) this.wires[id].dead = 0; this.say("renewed"); }
    for (const id of wires) {
      const w = this.wires[id];
      w.busy += ((w.want ?? 1) - w.busy) * dt * 0.4;
      // A thread that is too bright grows thin. In truth it took hours, here minutes.
      const before = w.dead;
      if (w.v > 1.055) w.dead = min(0.92, w.dead + dt * (1 - w.dead) * 1.5 * (w.v - 1.055) ** 1.5);
      if (floor(before * 5) < floor(w.dead * 5)) this.say("burnt", id);
      w.dark = w.v > 0.55 ? max(0, min(w.dark, 60) - dt * 4) : min(999, w.dark + dt);
    }
  }
  // For each wire: how bright its lamps are, how many of them are left, and how many people have lit a flame instead.
  light(id) {
    const w = this.wires[id];
    return [glow(w.v), 1 - w.dead, clamp((w.dark - 12) / 40)];
  }
}
export { LAMPS, circuitOf };
