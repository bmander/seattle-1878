import { clamp } from "../maths.js";
import { boiling, steamMass } from "../power/powerBoilerSim.js";
import { engine as plan } from "./lightPlan.js";
// The engine of the first station: a small one that runs fast, of the kind that Armington and Sims
// made for Edison. One piston valve lets the steam in and out at both ends, and a governor in the
// fly wheel shifts its eccentric, so that it shuts sooner when the engine runs faster. No drawing.
// SI units, pressures in kPa above the air. The figures are estimates.
const { abs, cos, exp, log, max, min, PI, sin } = Math;
const TURN = 2 * PI, AIR = 101;
export const SPEED = plan.rpm / 60; // turns a second
const AREA = (PI * plan.bore ** 2) / 4, SWEEP = AREA * plan.stroke; // cubic metres of one stroke
const CLEAR = 0.09, BACK = 11; // of the stroke, for the ports, and kPa that the spent steam still presses
const IDLE = (CLEAR / (1 + CLEAR)) * (1 - log(CLEAR / (1 + CLEAR)));
const LONGEST = 0.68; // of the stroke, the latest that the valve shuts
const GOVERNOR = [0.965, 1.03]; // of its speed: where the weights begin to move, and where they are right out
export const INERTIA = 118; // kg m2 of the two wheels, with the armatures behind their belts
const FRICTION = 78; // Nm, a little over one in twenty of the rated push
const PORT = 0.0052, LEAK = 0.0016; // kg a second for each kPa through the open stop valve, and what drips away
const OIL = 1100; // seconds that one round with the can lasts
const BURST = 4;

export class QuickEngine {
  constructor() { this.reset(); }
  reset(running = true) {
    Object.assign(this, {
      theta: 0.9, omega: running ? TURN * SPEED : 0, turns: running ? SPEED : 0, ratio: +running, chest: running ? 560 : 0, governor: running ? 0.6 : 0,
      cut: 0.2, cocks: 0, oil: 0.85, hot: 0, iron: running ? 155 : 30, water: running ? 0 : 0.34, knocking: false, trouble: 0, strain: 0,
      beat: 0, steam: 0, used: 0, hp: 0, wrecked: null,
    });
  }
  // How far the crank stands from its nearer dead centre.
  get off() { const a = ((this.theta % PI) + PI) % PI; return min(a, PI - a); }
  get onCentre() { return abs(this.omega) < 0.05 && this.off < 0.22; }
  get at() { return (1 - cos(this.theta)) / 2; }

  // c holds what the hands do: throttle, cocks, bar. main is the steam in the pipe, load what the
  // belts pull, in Nm at the crank. Returns what broke.
  tick(dt, c, main, wet, load) {
    const r = abs(this.ratio), broken = !!this.wrecked;
    // --- The weights fly out against their spring, a little late.
    this.governor += (clamp((r - GOVERNOR[0]) / (GOVERNOR[1] - GOVERNOR[0])) - this.governor) * min(1, dt * 14);
    this.cut = LONGEST * (1 - this.governor);
    this.cocks += clamp((c.cocks ? 1 : 0) - this.cocks, -4 * dt, 4 * dt);
    // --- The chest gets what the stop valve lets by, and gives what the strokes take.
    const Pc = this.chest + AIR, dense = steamMass(this.chest), hot = boiling(this.chest), chill = this.chest < 2 ? 0 : clamp((hot - this.iron) / 130);
    const strokes = 2 * abs(this.turns), fill = this.cut + CLEAR * 0.6, missing = 1 + 0.2 / (fill + 0.25);
    const eats = (strokes * SWEEP * fill * dense * missing) / Pc + LEAK / 100 + (0.012 * this.cocks + 0.02 * chill) / Pc; // kg a second for each kPa
    const lets = broken && this.wrecked === "head" ? 0 : PORT * max(0, c.throttle) ** 1.5;
    const there = (lets * (main + AIR) + LEAK * AIR * 0.1) / (lets + eats + LEAK * 0.1);
    this.chest = max(0, this.chest + (max(AIR, there) - Pc) * min(1, dt / (0.12 + 0.5 * exp(-lets * 900))));
    this.steam = eats * Pc;
    if (this.chest < 1) this.steam = 0;
    this.used += this.steam * dt;
    // --- A cold cylinder turns steam to water, and grows warm by it.
    this.iron += dt * (4.6 * chill * (0.25 + min(1, this.chest / 200)) - 0.0008 * (this.iron - 25));
    this.water = clamp(this.water + dt * (0.055 * max(0, chill - 0.1) + 0.05 * wet * min(1, strokes) - this.water * (this.cocks > 0.5 ? 0.3 : 0.012)), 0, 1.6);
    // --- The push on the crank: full steam until the valve shuts, then it spreads. With the valve
    // shut all the time the steam in the ports only spreads and is pressed together again.
    const q = (this.cut + CLEAR) / (1 + CLEAR), some = min(1, this.cut / 0.12);
    const mean = broken || this.chest < 1 ? 0 : max(-60, 0.93 * Pc * (q * (1 - log(q)) - 0.88 * IDLE * (1 - this.cut)) - (AIR + BACK) * some - 14 * (1 - some));
    const lever = abs(sin(this.theta)), push = mean * 1000 * AREA * (plan.stroke / 2) * lever;
    this.beat = clamp((Pc * q - AIR) / 260);
    const drag = FRICTION * (1 + 6 * this.hot ** 2 + (broken ? 9 : 0) + 0.5 * exp(-abs(this.omega) * 3) + 0.6 * max(0, r * r - 1.1));
    const by = c.bar && abs(this.omega) < 1.2 ? 260 : 0; // two hands on the rim
    let omega = this.omega + ((push + by - load) * dt) / INERTIA;
    const brake = (drag * dt) / INERTIA;
    omega = abs(omega) < brake ? 0 : omega - Math.sign(omega) * brake;
    this.omega = max(0, omega);
    this.theta += this.omega * dt;
    this.turns = this.omega / TURN;
    this.ratio = this.turns / SPEED;
    this.hp += ((push * this.omega) / 745.7 - this.hp) * min(1, dt * 1.5);
    // --- Oil.
    this.oil = max(0, this.oil - (dt * r) / OIL);
    const dry = max(0, 0.22 - this.oil) / 0.22;
    this.hot = clamp(this.hot + dt * ((dry * r) / 160 - (this.hot / 300) * (dry ? 0.25 : 3)));
    if (broken) return null;
    // Water does not squeeze, and there is little room for it in so quick an engine.
    if (this.water > 0.28 && r > 0.12 && this.chest > 20 && this.cocks < 0.5) this.trouble += dt * (this.water - 0.18) * (1 + 2 * min(1.2, r));
    else this.trouble = max(0, this.trouble - dt);
    this.knocking = this.trouble > 0.3;
    this.strain = max(0, this.strain + dt * (r > 1.4 ? r - 1.2 : -0.3));
    return this.trouble > 9 ? "head" : this.hot >= 1 ? "bearing" : this.strain > BURST ? "wheel" : null;
  }
  fail(what) {
    this.wrecked = what;
    this.knocking = false;
  }
}
