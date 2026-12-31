import { Band, Blow, Boil, Shaft, Source, TAU, admit, settleAll, worklet } from "../machinery/voiceParts.js";
// The voice of the first station, sample by sample. Five outputs, each at its place: the engine,
// the dynamos, the boiler, the board, and the spent steam over the roof. Levels and notes are guessed.
const { abs, exp, floor, max, min, sin, tanh } = Math;
export const outputs = ["engine", "dynamos", "boiler", "board", "exhaust"];
export const quiet = () => ({ theta: 0, turns: 0, chest: 0, beat: 0, cut: 0, cocks: 0, knock: 0, dry: 0, spin: 0, load: 0, volts: 0, spark: 0, fire: 0, door: 0, jet: 0, pop: 0, blow: 0, sing: 0, boil: 0, arc: 0 });
const metal = [[640, 0.03, 1], [1370, 0.022, 0.7], [2460, 0.012, 0.5]];
export const blows = {
  switch: ["board", [[[1180, 0.012, 1], [2900, 0.01, 0.8], [410, 0.02, 0.6]], [2600, 0.8, 0.008, 0.5]]],
  latch: ["board", [[[900, 0.01, 0.7], [2100, 0.008, 0.6]], [3000, 0.8, 0.005, 0.3]]],
  bang: ["board", [[[190, 0.05, 1], [520, 0.03, 0.6]], [1700, 0.4, 0.07, 1.6]]],
  valve: ["engine", [[[980, 0.02, 0.6], [2250, 0.015, 0.5]], [1500, 1, 0.03, 0.3]]],
  water: ["engine", [[[88, 0.09, 1.3], [236, 0.06, 1], [610, 0.03, 0.6]], [500, 0.6, 0.03, 0.7]]],
  rod: ["engine", [[[170, 0.03, 0.8], [430, 0.02, 0.5]], [900, 0.7, 0.012, 0.25]]],
  lace: ["dynamos", [[[330, 0.012, 0.7]], [1500, 0.7, 0.012, 0.5]]],
  door: ["boiler", [metal, [900, 0.6, 0.03, 0.5]]],
  shovel: ["boiler", [[[1900, 0.02, 0.4], [3100, 0.015, 0.3]], [2300, 0.5, 0.16, 0.8, 0.03]]],
  cast: ["boiler", [[[220, 0.05, 0.6]], [700, 0.5, 0.2, 0.8, 0.02]]],
  slice: ["boiler", [metal, [1800, 0.5, 0.25, 0.7, 0.04]]],
  oil: ["engine", [[[760, 0.02, 0.4]], null]],
  sand: ["dynamos", [[[2400, 0.01, 0.1]], [4200, 0.7, 0.35, 0.6, 0.05]]],
};
export class LightVoice extends Source {
  constructor(rate, { seed } = {}) {
    super(rate, seed);
    this.now = quiet(); this.to = quiet();
    this.shaft = new Shaft();
    this.blows = Object.fromEntries(Object.entries(blows).map(([name, [, how]], i) => [name, new Blow(rate, how, 91 + i)]));
    this.kettle = new Boil(rate, 7, 0.9);
    const B = (f, q) => new Band(rate, f, q);
    this.b = { hiss: B(1700, 0.8), low: B(95, 0.8), mid: B(280, 0.7), wind: B(620, 0.8), gauze: B(3000, 0.8), arc: B(3900, 0.6), fire: B(80, 0.7), roar: B(230, 0.6), jet: B(3300, 0.8), rush: B(1300, 0.6), cock: B(2700, 0.6), puff: B(150, 0.8), puff2: B(390, 0.7), flame: B(420, 0.6) };
    this.bar = this.turn = this.puff = this.spit = this.soft = this.lap = 0;
  }
  set(state) { Object.assign(this.to, state); this.shaft[this.known ? "tell" : "join"](state.theta ?? this.to.theta, this.to.turns); if (!this.known) Object.assign(this.now, this.to); this.known = true; }
  trigger({ name, level }) { this.blows[name]?.hit(level * (0.9 + 0.1 * this.noise())); }
  render(...out) {
    const { rate, now, to, b, shaft } = this, n = out[0].length, dt = 1 / rate, ease = 1 - exp(-n / (rate * 0.04)), [engine, dynamos, boiler, board, exhaust] = out;
    for (const key in now) now[key] += (to[key] - now[key]) * ease;
    settleAll(now); settleAll(this);
    shaft.run(n, dt);
    for (const o of out) o.fill(0);
    this.kettle.add(boiler, n, 0.5 * now.sing, 0.5 * now.boil);
    const speed = abs(shaft.turns), pace = min(1.3, speed / 4.75), spin = now.spin;
    for (let i = 0; i < n; i++) {
      this.tick(dt);
      const white = this.noise(), pink = (this.soft = this.soft * 0.94 + white * 0.22), x = shaft.angles[i], half = floor(x / Math.PI + 0.05);
      if (half !== this.half) {
        this.half = half;
        if (speed > 0.03) { this.puff = max(this.puff, now.beat); this.blows.rod.hit((0.05 + 0.13 * now.chest + 0.3 * now.dry) * min(1, pace)); if (now.knock > 0.1) this.blows.water.hit(now.knock * 0.5); }
      }
      let g = b.hiss.run(white * admit(x, now.cut) * now.chest * min(1, 0.2 + pace)) * 0.06 + (b.low.run(pink) * 0.5 + b.mid.run(pink) * 0.16) * pace * (0.8 + 0.2 * sin(x));
      if (now.cocks * now.chest > 0.01) g += b.cock.run(white * (0.4 + 0.6 * admit(x, now.cut))) * now.cocks * now.chest * 0.3;
      engine[i] += g;
      exhaust[i] += (b.puff.run(pink * this.puff) + b.puff2.run(pink * this.puff) * 0.5) * 0.9;
      this.puff *= 1 - dt * (6 + 5 * speed);
      // Forty bars pass the brushes seventeen times in a second. That is the note of the dynamos.
      this.turn = (this.turn + spin * dt) % 1; this.bar = (this.bar + spin * 40 * dt) % 1;
      const p = spin / 17.6, s = sin(this.bar * TAU), r = sin(this.turn * TAU);
      let d = (s + 0.4 * sin(2 * this.bar * TAU)) * p * (0.015 + 0.035 * now.load) * (1 + 0.12 * r) + 0.07 * sin(2 * this.turn * TAU + 0.4 * r) * p * (0.3 + 0.7 * now.load * now.volts);
      d += b.gauze.run(white * (0.7 + 0.3 * s)) * p * 0.05 + b.wind.run(pink) * 0.12 * p ** 1.5;
      if (now.spark > 0.02) { if (white > 1 - 0.006 * now.spark) this.spit = 0.8; d += b.arc.run(white) * (this.spit * 0.8 + 0.08 * now.spark); this.spit *= 1 - dt * 260; }
      if ((this.lap += spin * dt) > 9.1) { this.lap -= 9.1; this.blows.lace.hit(0.2 * min(1, p)); }
      dynamos[i] += d;
      let k = (b.fire.run(pink) * 1.5 + b.roar.run(pink) * 0.7) * now.fire * (0.16 + 0.7 * now.door) + b.jet.run(white) * now.jet * 0.09 + b.mid.low * 0;
      if (now.pop + now.blow > 0.01) k += (b.rush.run(white) * 0.8 + white * 0.15) * max(now.pop, now.blow) * 0.7;
      boiler[i] += k;
      board[i] += 0.02 * sin(4 * this.turn * TAU) * now.load + (now.arc > 0.01 ? (b.flame.run(pink) + white * 0.2) * now.arc : 0);
    }
    for (const [name, [where]] of Object.entries(blows)) this.blows[name].add(out[outputs.indexOf(where)], n);
    for (const o of out) for (let i = 0; i < n; i++) o[i] = tanh(o[i]);
  }
}
worklet("light-voice", (rate, options) => new LightVoice(rate, options));
