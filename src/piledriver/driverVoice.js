import { Band, Boil, Pink, Ring, Source, TAU, settleAll, worklet } from "../machinery/voiceParts.js";
// The voice of the pile driver, sample by sample, in an audio worklet or in plain Node for the
// tests. Nothing here is a recording. How loud each part is and what note it has are estimates.
//
// Four outputs, each placed where it belongs: the hammer at the head of the pile, the hoisting
// engine, the stack of the boiler, and the deck with its lines and the water beside it.
const { abs, exp, max, min, sin, tanh } = Math;

export const outputs = ["hammer", "engine", "stack", "deck"];
// What the voice has to know. turns are those of the engine a second, beat how hard it works,
// steam 1 at full pressure, pop 1 while the valve lifts, pump its strokes a second, spit 1 while the drain cocks blow, haul 1 while the
// winch heads pull, run how fast the hammer moves in the leads, metres a second, and sing and boil how the
// water does in the boiler.
export const quiet = () => ({ turns: 0, beat: 0, steam: 0, pop: 0, whistle: 0, pump: 0, spit: 0, haul: 0, run: 0, sing: 0, boil: 0 });
export const blows = ["blow", "clang", "sill", "catch", "ring", "wood", "shovel", "splash", "bump", "lever", "part", "burst"];

export class DriverVoice extends Source {
  constructor(rate, { seed } = {}) {
    super(rate, seed);
    this.now = quiet();
    this.to = quiet();
    this.pink = new Pink();
    this.theta = this.stroke = this.scrape = this.thump = this.chuff = this.gush = this.crack = this.creak = this.blast = this.tone = this.wander = 0;
    // A ton of iron on the end of a log: a thud that one feels, the note of the wood, and a crack.
    this.low = [new Band(rate, 58, 1.6), new Band(rate, 130, 1.1)];
    this.trunk = new Ring(rate, [[96, 0.09, 1], [214, 0.07, 0.9], [371, 0.05, 0.7], [745, 0.025, 0.4]]);
    this.slap = new Band(rate, 1500, 0.7);
    this.band = new Ring(rate, [[1130, 0.09, 1], [1890, 0.07, 0.8], [3240, 0.045, 0.6], [4820, 0.02, 0.4]]);
    this.leads = new Ring(rate, [[168, 0.05, 1], [402, 0.03, 0.7], [911, 0.014, 0.5]]);
    this.slide = [new Band(rate, 340, 1.4), new Band(rate, 1150, 1.2)];
    this.gear = new Ring(rate, [[610, 0.012, 1], [1420, 0.008, 0.7], [2630, 0.004, 0.4]]);
    this.rods = new Ring(rate, [[240, 0.03, 1], [530, 0.02, 0.6]]);
    this.pipe = [new Band(rate, 150, 0.9), new Band(rate, 620, 0.7), new Band(rate, 2600, 0.6)];
    this.valve = [new Band(rate, 1900, 0.6), new Band(rate, 5200, 0.7)];
    this.cock = new Band(rate, 3300, 0.6);
    this.wood = new Ring(rate, [[310, 0.03, 1], [690, 0.02, 0.7], [1240, 0.01, 0.4]]);
    this.grit = new Band(rate, 2700, 0.8);
    this.water = [new Band(rate, 480, 0.8), new Band(rate, 1900, 0.8)];
    this.rope = new Band(rate, 520, 9);
    this.kettle = new Boil(rate, 18780820, 0.85);
    this.wet = new Float32Array(128);
  }
  set(state) {
    Object.assign(this.to, state);
    if (!this.known) Object.assign(this.now, this.to);
    this.known = true;
  }
  trigger({ name, level }) {
    const x = level * (0.9 + 0.1 * this.noise());
    if (name === "blow") { this.thump += 1.5 * x; this.trunk.hit(1.1 * x); this.crack = max(this.crack, 0.8 * x); }
    else if (name === "clang") this.band.hit(0.5 * x);
    else if (name === "sill") { this.thump += x; this.leads.hit(1.4 * x); this.crack = max(this.crack, x); }
    else if (name === "catch") { this.leads.hit(0.7 * x); this.band.hit(0.25 * x); }
    else if (name === "ring") { this.band.hit(0.3 * x); this.trunk.hit(0.35 * x); }
    else if (name === "wood") this.wood.hit(0.8 * x);
    else if (name === "shovel") this.scrape = max(this.scrape, x);
    else if (name === "lever") { this.wood.hit(0.2 * x); this.gear.hit(0.4 * x); }
    else if (name === "splash") this.gush = max(this.gush, x);
    else if (name === "bump") { this.wood.hit(1.2 * x); this.thump += 0.5 * x; }
    else if (name === "part") { this.crack = 1.6 * x; this.leads.hit(2 * x); }
    else if (name === "burst") this.blast = max(this.blast, x);
  }
  // Fills four arrays with the next stretch of sound.
  render(hammer, engine, stack, deck) {
    const { rate, now, to, low, slide, pipe, valve, water } = this, n = engine.length, dt = 1 / rate, ease = 1 - exp(-n / (rate * 0.04));
    for (const key in now) now[key] += (to[key] - now[key]) * ease;
    settleAll(now);
    settleAll(this);
    this.wander += (this.noise() - this.wander) * 0.02;
    if (this.wet.length !== n) this.wet = new Float32Array(n);
    const { wet } = this, boils = this.kettle.add(wet.fill(0), n, now.sing, now.boil);
    for (let i = 0; i < n; i++) {
      this.tick(dt);
      const white = this.noise(), pink = this.pink.run(white);

      // --- The hammer. ---
      let h = this.trunk.run() * 0.8 + this.band.run() * 0.4 + this.leads.run() * 0.55;
      const t = this.thump * (0.6 + 0.8 * pink);
      h += low[0].run(t) * 2.4 + low[1].run(t) * 1.4 + this.slap.run(white) * this.crack * 0.7;
      this.thump *= 1 - dt * 26;
      this.crack *= 1 - dt * 75;
      // Iron that slides on iron, and the sheaves that rattle as it falls.
      const run = min(1.4, abs(now.run) / 6);
      h += (slide[0].run(pink) * 0.5 + slide[1].run(white) * 0.16) * run * (0.7 + 0.3 * sin(this.time * TAU * (9 + 30 * run)));
      hammer[i] = tanh(h);

      // --- The engine: teeth, rods and knocking brasses. ---
      const was = this.theta;
      this.theta += now.turns * dt;
      const crossed = (k) => Math.floor(this.theta * k) !== Math.floor(was * k);
      if (now.turns > 0.05) {
        const quick = min(1, now.turns / 3);
        if (crossed(16)) this.gear.hit((0.07 + 0.14 * now.beat) * (0.5 + 0.5 * quick) * (0.75 + 0.25 * white));
        if (crossed(4)) { this.rods.hit(0.16 * quick * (0.8 + 0.2 * white)); this.chuff = 0.25 + 0.95 * now.beat; }
      }
      // Water and steam out of the cocks, in time with the pistons.
      const hiss = now.spit > 0.01 ? this.cock.run(white) * now.spit * (0.22 + 0.3 * abs(sin(this.theta * TAU))) : 0;
      engine[i] = tanh(this.gear.run() * 0.8 + this.rods.run() * 0.7 + pink * 0.03 * min(1, now.turns) + hiss);

      // --- The stack: four beats to a turn, the valve and the whistle. ---
      const c = this.chuff * (0.3 + 0.7 * now.steam);
      let s = (pipe[0].run(pink) * 1.2 + pipe[1].run(pink) * 0.72 + pipe[2].run(white) * 0.09) * c;
      this.chuff *= 1 - dt * (9 + 8 * min(3, now.turns));
      s += (valve[0].run(white) * 0.3 + valve[1].run(white) * 0.2) * now.pop;
      if (now.whistle > 0.01) {
        this.tone += dt * 742 * (0.94 + 0.06 * min(1, now.whistle)) * (1 + 0.004 * this.wander);
        s += (sin(TAU * this.tone) * 0.4 + sin(TAU * this.tone * 1.503) * 0.16 + sin(TAU * this.tone * 2) * 0.1 + white * 0.07) * now.whistle * 0.6;
      }
      if (this.blast > 0.002) { s += (pink * 1.2 + valve[0].run(white) * 0.4) * this.blast; this.blast *= 1 - dt * 0.35; }
      stack[i] = tanh(s);

      // --- The deck. ---
      let d = this.wood.run() * 0.6 + (boils ? wet[i] * 0.4 : 0);
      // Iron under coal, and the lumps that fall off it.
      if (this.scrape > 0.002) { d += this.grit.run(white) * this.scrape * (0.35 + 0.65 * (abs(pink) > 0.25)); this.scrape *= 1 - dt * 5; }
      if (now.pump > 0.05) {
        const at = this.stroke;
        this.stroke = (at + now.pump * dt) % 1;
        if (this.stroke < at || (at < 0.5 && this.stroke >= 0.5)) this.wood.hit(0.14);
        d += valve[0].run(white) * 0.03 * max(0, sin(this.stroke * TAU));
      }
      if (this.gush > 0.002) { d += (water[0].run(white) * 0.6 + water[1].run(white) * 0.3) * this.gush * (0.8 + 4 * this.wander); this.gush *= 1 - dt * 3; }
      if (now.haul > 0.02) { this.creak = (this.creak + dt * (3 + 9 * abs(this.wander))) % 1; d += this.rope.run(pink) * now.haul * 0.35 * (this.creak < 0.4); }
      deck[i] = tanh(d);
    }
    if (this.theta > 1e5) this.theta = 0;
    if (this.tone > 1e5) this.tone = 0;
  }
}
worklet("driver-voice", (rate, options) => new DriverVoice(rate, options));
