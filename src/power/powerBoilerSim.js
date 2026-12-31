import { clamp } from "../maths.js";
// Steam in the power house: five boilers fired with coal, the main that joins them, and the
// pumps and the heater that give them water. No drawing and no sound, as in mill/millEngine.js.
// SI units, pressures in kPa above the air. The figures are estimates that suit the sizes
// in powerPlan.js, and what was usual about 1890.
const { abs, max, min, sqrt } = Math;
export const psi = 6.895;

// Saturated steam, close enough between 1 and 12 bar.
export const boiling = (kPa) => 100 * ((kPa + 101) / 101) ** 0.25;
export const pressureAt = (c) => 101 * (c / 100) ** 4 - 101;
export const steamMass = (kPa) => 0.0051 * (kPa + 101); // kg per cubic metre
const LATENT = 2070, WARMTH = 4.25; // kJ to boil a kg at a hundred pounds, and to warm it by a degree

// One horizontal return tubular boiler, 66 inches by 20 feet, "a hundred horse power": 34.5 lb
// of water boiled in an hour for each, or 0.43 kg a second in all. A real one holds about
// 8 tons of water. This one has a third of that, so that steam rises in minutes and not in
// an hour. Nothing else is hurried.
export const RATED = 0.435;
export const GLASS = 330; // kg from the bottom to the top of the glass
const FULL = 2700; // kg of water at half a glass
const BED = 120; // kg of coal on a grate of 30 square feet that is well covered
export const SHOVEL = 9; // kg, twenty pounds
const HEAT = 17500; // kJ that reach the water from a kg of coal: 27,000 in it, two thirds used
const BURN = 0.086; // kg a second at the most, a third more than the boiler is rated for
export const LIFTS = 103 * psi, SEATS = 98 * psi; // the safety valve opens, and shuts again

export class Boiler {
  constructor(n) {
    this.n = n;
    this.reset();
  }
  reset(pressure = 97 * psi, banked = false) {
    Object.assign(this, {
      t: boiling(pressure), pressure, mass: FULL + 0.05 * GLASS, water: 0.55,
      fire: banked ? 0.2 : 0.8, coal: banked ? 0.5 : 0.7, green: 0, clinker: banked ? 0.22 : 0.12,
      door: 0, shine: 0, popped: false, blowing: 0, shovel: 0, rake: 0, stack: banked ? 0.2 : 0.75,
      mud: 0.1, valve: banked ? 0 : 1, giving: 0, feeding: 0, dry: 0, failed: false,
      burning: 0, burnt: 0, steamed: 0, fed: 0, blown: 0, heated: 0, // kg and kJ since the beginning
    });
  }
  // A shovel of coal. Returns why not.
  stoke() {
    if (this.door < 0.5) return "shut";
    if (this.coal > 1.12) return "choked";
    this.coal += SHOVEL / BED;
    this.green += SHOVEL / BED;
    this.shovel = 1;
    return true;
  }
  slice() {
    if (this.door < 0.5) return "shut";
    if (this.clinker < 0.06) return "clean";
    this.clinker = max(0, this.clinker - 0.4);
    this.coal *= 0.985; // a little falls through
    this.fire *= 0.97;
    this.rake = 1;
    return true;
  }
  // feed is the water that comes in, in kg a second and at so many degrees, and out the steam
  // that leaves through the valve. It may be negative, when the main pushes back.
  tick(dt, { door, damper, blow }, feed, warm, out) {
    this.door += clamp(door - this.door, -dt / 0.5, dt / 0.6);
    this.shovel = max(0, this.shovel - dt / 0.9);
    this.rake = max(0, this.rake - dt / 1.6);
    // The chimney draws by its heat. Clinker, a heaped grate and cold air over the fire hinder it.
    this.stack += (this.fire * (damper ? 1 : 0.25) - this.stack) * dt * 0.05;
    const draught = (0.4 + 0.6 * this.stack) * (damper ? 1 : 0.055) * (1 - 0.55 * this.door) * (1 - 0.65 * this.clinker);
    const thick = this.coal > 1 ? max(0.35, 1 - 1.6 * (this.coal - 1)) : min(1, this.coal / 0.42);
    const lively = thick * (1 - 0.6 * clamp(this.green / max(0.08, this.coal)));
    this.green = max(0, this.green - dt * (0.004 + 0.016 * this.fire * draught) * min(1, this.green * 9 + 0.2));
    // Under a shut damper a fire sinks to embers and stays there.
    const glow = this.coal < 0.015 ? 0 : lively * (0.2 + 0.8 * min(1, draught * 1.45));
    this.fire += (glow - this.fire) * dt * (glow > this.fire ? 0.045 : 0.03);
    const burn = this.failed ? 0 : BURN * draught * thick * (0.12 + 0.88 * this.fire) * (this.coal > 0.01 ? 1 : 0);
    this.coal = max(0, this.coal - (burn * dt) / BED);
    this.clinker = min(1, this.clinker + burn * dt * 0.0088); // full after a half hour of hard fire
    this.burnt += burn * dt;
    this.burning = burn;
    this.shine = this.fire * (0.06 + 0.94 * this.door);

    const p = this.pressure;
    if (p > LIFTS && !this.popped) this.popped = true;
    if (p < SEATS) this.popped = false;
    const pop = this.popped ? 0.16 * (1 + 55 * max(0, p / LIFTS - 1)) : 0;
    this.blowing += clamp((blow && p > 20 ? 1 : 0) - this.blowing, -dt * 4, dt * 3);
    const blown = this.blowing * 7 * sqrt(clamp(p / 690)); // water and mud, at the bottom
    this.mud = clamp(this.mud + dt * (feed * 0.0009 - this.blowing * 0.09));
    const burst = this.failed ? 3.2 * clamp(p / 200) : 0;
    const steam = out + pop + burst;
    this.drawn = steam;
    if (this.failed) this.coal = max(0, this.coal - dt * 0.03);
    // Tubes that stand dry take up no heat, and mud on the sheets keeps some of it out.
    const heat = burn * HEAT * clamp((this.water + 0.45) / 0.45) * (1 - 0.12 * this.mud);
    this.heated += heat * dt;
    const net = heat - 24 * (this.t / 165) ** 2 - 95 * this.door * this.fire - steam * LATENT - feed * WARMTH * (this.t - warm);
    this.t = clamp(this.t + (net * dt) / (this.mass * 4.4), 12, 196);
    this.mass = max(FULL * 0.5, this.mass + (feed - steam - blown) * dt);
    this.steamed += steam * dt;
    this.fed += feed * dt;
    this.blown += blown * dt;
    this.pressure = max(0, pressureAt(this.t));
    this.water = (this.mass - FULL) / GLASS + 0.5;
    this.giving = out;
    this.feeding = feed;
    this.dry = this.water < -0.2 && this.fire > 0.12 && !this.failed ? this.dry + dt : 0;
    return this.dry > 6; // the sheet over the fire is red, and gives way
  }
}

const PUMP = 2.2; // kg of water in a turn of a duplex pump that is full
const COLD = 11; // degrees of the water in the city main and in the well

// Everything that carries steam and water between the boilers and the engines.
export class SteamWorks {
  constructor(say) {
    this.say = say;
    this.boilers = [1, 2, 3, 4, 5].map((n) => new Boiler(n));
    this.reset();
  }
  reset(cold = false) {
    for (const b of this.boilers) b.reset(cold ? 40 * psi : (b.n === 1 ? 88 : 97) * psi, cold || b.n === 1);
    this.main = { pressure: cold ? 0 : 95 * psi, wet: 0, shake: 0, draw: cold ? 0 : 1.2 }; // wet: water that is carried along, shake: after a hammer
    this.feedWater = { pressure: cold ? 0 : 115 * psi, warm: cold ? 20 : 88, flow: 0 };
    this.pumps = [1, 2, 3].map((n) => ({ n, phase: 0, rate: 0, primed: true, prime: 1 }));
    this.source = 0;
    this.hose = 0;
    this.pumped = 0;
  }
  get fired() { return this.boilers.reduce((sum, b) => sum + b.burnt, 0); }

  // draw is what the engines took, in kg a second. Runs thirty times a second.
  tick(dt, ctl, draw) {
    const { main, feedWater: f, boilers } = this;
    // --- The pumps. Steam pushes on twice the surface that the water has.
    if (ctl.source !== this.source) {
      this.source = ctl.source;
      if (ctl.source) for (const p of this.pumps.slice(0, 2)) p.prime = min(p.prime, 0.45); // the long pipe has air in it
    }
    let into = 0, steam = 0;
    for (const p of this.pumps) {
      const last = p.n === 3, open = last ? +!!ctl.fire * (0.45 + 0.5 * this.hose) : +ctl["pump" + p.n];
      const against = last ? 500 : f.pressure, push = clamp((1.95 * main.pressure - 30 - against) / 240);
      // From the well the water is lifted some twenty feet. A pump that hurries tears it off.
      if (last || !this.source) p.prime = 1;
      else if (p.rate > 0.03) p.prime = clamp(p.prime + dt * (p.primed && p.rate > 0.86 ? -0.3 : p.primed || open < 0.65 ? 0.05 : -0.05));
      else p.prime = max(0, p.prime - dt / 200);
      const primed = p.prime > (p.primed ? 0.12 : 0.9);
      if (primed !== p.primed) this.say(primed ? "primed" : "unprimed", p.n);
      p.primed = primed;
      const want = open < 0.03 || main.pressure < 60 ? 0 : primed ? open * 1.15 * push : open * 1.7 * clamp(main.pressure / 300);
      p.rate += (want - p.rate) * min(1, dt * 2.5);
      if (p.rate < 0.004 && !want) p.rate = 0;
      p.phase += p.rate * dt;
      if (!last && primed) into += PUMP * p.rate;
      steam += 0.05 * p.rate;
    }
    this.hose += clamp((ctl.hose && this.pumps[2].rate > 0.2 ? 1 : 0) - this.hose, -dt * 2, dt * 1.5);
    // --- The feed main, with an air chamber on it. A check valve before each boiler.
    let flow = 0;
    const feeds = boilers.map((b) => {
      const d = f.pressure - b.pressure, q = d > 0 && b.water < 1.6 ? 0.085 * +ctl["feed" + b.n] * (d / sqrt(d + 25)) : 0;
      flow += q;
      return q;
    });
    const relief = max(0, f.pressure - 1150) * 0.02;
    f.pressure = max(0, f.pressure + ((into - flow - relief - 0.00002 * f.pressure) * dt) / 0.0045);
    f.flow = flow;
    this.pumped += flow * dt;
    // --- The heater takes its warmth from the spent steam.
    const best = ctl.heater ? COLD + 80 * min(1, (max(0, main.draw - steam) * 2.6) / (flow + 0.12)) : COLD;
    f.warm += (best - f.warm) * dt * (0.02 + 0.05 * min(1, flow));
    // --- The steam main. It holds little, so it is worked out together with what flows in.
    main.draw += (draw + steam - main.draw) * dt * 0.5;
    let k = 0, kp = 0, most = 0;
    for (const b of boilers) {
      const others = boilers.some((x) => x !== b && x.valve > 0.25), first = !others && main.pressure < 0.7 * b.pressure;
      const was = b.valve;
      b.valve = clamp(b.valve + dt * (ctl["steam" + b.n] ? (first ? 0.1 : 0.4) : -0.6));
      if (was === 0 && b.valve > 0) {
        const wrong = b.pressure - main.pressure;
        if (!first && abs(wrong) > 10 * psi) {
          // Steam rushes over, with whatever water lay in the pipe.
          main.wet = min(1.2, main.wet + abs(wrong) / 420);
          main.shake = clamp(abs(wrong) / 250, 0.3);
          this.say("hammer", b.n);
        } else this.say("cutIn", b.n);
      } else if (was > 0 && b.valve === 0) this.say("cutOut", b.n);
      const kb = 0.05 * b.valve ** 2;
      k += kb;
      kp += kb * b.pressure;
      most = max(most, b.valve);
    }
    const holds = 0.0042;
    main.pressure = max(0, (main.pressure * holds + dt * (kp - draw - steam)) / (holds + dt * k));
    if (!most) main.pressure = max(0, main.pressure - dt * (0.4 + main.pressure * 0.004));
    main.shake = max(0, main.shake - dt * 0.5);
    main.wet = max(0, main.wet - dt * 0.12);
    // --- Each boiler by itself.
    let failed = 0;
    boilers.forEach((b, i) => {
      const n = b.n, out = 0.05 * b.valve ** 2 * (b.pressure - main.pressure), popped = b.popped;
      if (b.tick(dt, { door: +!!ctl["door" + n], damper: ctl["damper" + n], blow: ctl["blow" + n] }, feeds[i], f.warm, out)) failed = n;
      if (b.popped && !popped) this.say("pop", n);
      // A boiler that is too full throws water over with the steam.
      if (b.water > 1.02 && out > 0.05) main.wet = min(1.2, main.wet + dt * (b.water - 1) * 1.6);
    });
    return failed;
  }
}
