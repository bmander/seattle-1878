import { Band, Blow, Boil, Shaft, Source, TAU, admit, settleAll, worklet } from "../machinery/voiceParts.js";
// The voice of the first mill, sample by sample. Five outputs, each at its place: the engine, the saw, the
// boiler, the spent steam over the roof, and the carriage with its log. Levels and notes are guessed.
const { abs, exp, floor, max, min, sin, tanh } = Math;
export const outputs = ["engine", "saw", "boiler", "exhaust", "carriage"];
// turns and saw in turns a second, the rest from 0 to 1.
export const quiet = () => ({ theta: 0, turns: 0, chest: 0, beat: 0, cut: 0, cocks: 0, knock: 0, dry: 0, saw: 0, bite: 0, slip: 0, pace: 0, feed: 0, fire: 0, door: 0, pop: 0, sing: 0, boil: 0 });
const metal = [[640, 0.03, 1], [1370, 0.022, 0.7], [2460, 0.012, 0.5]], TEETH = 36, FULL = 9.3;
export const blows = {
  latch: ["boiler", [[[900, 0.01, 0.7], [2100, 0.008, 0.6]], [3000, 0.8, 0.005, 0.3]]],
  door: ["boiler", [metal, [900, 0.6, 0.03, 0.5]]],
  wood: ["boiler", [[[310, 0.03, 0.9], [560, 0.02, 0.7], [920, 0.012, 0.4]], [1100, 0.6, 0.05, 0.5]]],
  bang: ["saw", [[[190, 0.05, 1], [520, 0.03, 0.6]], [1700, 0.4, 0.07, 1.6]]],
  ping: ["saw", [[[2050, 0.16, 0.5], [3320, 0.1, 0.3]], [2600, 0.8, 0.02, 0.4]]],
  slab: ["saw", [[[140, 0.06, 1], [380, 0.03, 0.8], [840, 0.015, 0.4]], [900, 0.5, 0.06, 0.8]]],
  valve: ["engine", [[[980, 0.02, 0.6], [2250, 0.015, 0.5]], [1500, 1, 0.03, 0.3]]],
  water: ["engine", [[[88, 0.09, 1.3], [236, 0.06, 1], [610, 0.03, 0.6]], [500, 0.6, 0.03, 0.7]]],
  rod: ["engine", [[[130, 0.04, 0.9], [360, 0.02, 0.5]], [800, 0.7, 0.014, 0.25]]],
  clack: ["engine", [[[1450, 0.008, 0.4], [2700, 0.006, 0.3]], null]],
  oil: ["engine", [[[760, 0.02, 0.4]], null]],
  log: ["carriage", [[[68, 0.16, 1.4], [150, 0.09, 1], [330, 0.04, 0.5]], [420, 0.5, 0.25, 1]]],
  dog: ["carriage", [[[1180, 0.03, 0.9], [2640, 0.02, 0.6], [240, 0.03, 0.8]], [2200, 0.7, 0.01, 0.5]]],
  screw: ["carriage", [[[1700, 0.008, 0.3]], [2600, 0.8, 0.22, 0.25, 0.04]]],
  stop: ["carriage", [[[110, 0.07, 1.1], [290, 0.04, 0.7]], [700, 0.5, 0.04, 0.6]]],
};
export class FirstVoice extends Source {
  constructor(rate, { seed } = {}) {
    super(rate, seed);
    this.now = quiet(); this.to = quiet();
    this.shaft = new Shaft();
    this.blows = Object.fromEntries(Object.entries(blows).map(([name, [, how]], i) => [name, new Blow(rate, how, 191 + i)]));
    this.kettle = new Boil(rate, 7, 0.9);
    const B = (f, q) => new Band(rate, f, q);
    this.b = { hiss: B(1500, 0.8), low: B(70, 0.8), mid: B(230, 0.7), cock: B(2500, 0.6), puff: B(110, 0.8), puff2: B(310, 0.7), fire: B(80, 0.7), roar: B(230, 0.6), rush: B(1300, 0.6), air: B(900, 0.7), rip: B(560, 0.7), rasp: B(1500, 0.7), high: B(3300, 0.8), edge: B(330, 12), squeal: B(1150, 9), roll: B(130, 0.8), creak: B(540, 6) };
    this.turn = this.puff = this.soft = this.way = 0;
  }
  set(state) { Object.assign(this.to, state); this.shaft[this.known ? "tell" : "join"](state.theta ?? this.to.theta, this.to.turns); if (!this.known) Object.assign(this.now, this.to); this.known = true; }
  trigger({ name, level }) { this.blows[name]?.hit(level * (0.9 + 0.1 * this.noise())); }
  render(...out) {
    const { rate, now, to, b, shaft } = this, n = out[0].length, dt = 1 / rate, ease = 1 - exp(-n / (rate * 0.05)), [engine, saw, boiler, exhaust, carriage] = out;
    for (const key in now) now[key] += (to[key] - now[key]) * ease;
    settleAll(now); settleAll(this);
    shaft.run(n, dt);
    for (const o of out) o.fill(0);
    this.kettle.add(boiler, n, 0.5 * now.sing, 0.5 * now.boil);
    const speed = abs(shaft.turns), pace = min(1.3, speed / 1.67), p = now.saw / FULL, tooth = max(20, now.saw * TEETH);
    // The plate rings with the teeth that pass.
    b.edge.tune(tooth); b.rip.tune(300 + 320 * p); b.rasp.tune(700 + 900 * p);
    for (let i = 0; i < n; i++) {
      this.tick(dt);
      const white = this.noise(), pink = (this.soft = this.soft * 0.94 + white * 0.22), x = shaft.angles[i], half = floor(x / Math.PI + 0.05);
      if (half !== this.half) {
        this.half = half;
        if (speed > 0.03) { this.puff = max(this.puff, now.beat); this.blows.rod.hit((0.08 + 0.2 * now.chest + 0.4 * now.dry) * min(1, pace)); if (now.feed > 0.03) this.blows.clack.hit(0.25 + 0.3 * now.feed); if (now.knock > 0.1) this.blows.water.hit(now.knock * 0.6); }
      }
      let g = b.hiss.run(white * admit(x, now.cut) * now.chest * min(1, 0.2 + pace)) * 0.09 + (b.low.run(pink) * 0.5 + b.mid.run(pink) * 0.14) * pace * (0.75 + 0.25 * sin(x));
      if (now.cocks * now.chest > 0.01) g += b.cock.run(white * (0.4 + 0.6 * admit(x, now.cut))) * now.cocks * now.chest * 0.3;
      if (now.slip > 0.3) g += b.squeal.run(white) * (now.slip - 0.3) * 0.5;
      engine[i] += g;
      exhaust[i] += (b.puff.run(pink * this.puff) + b.puff2.run(pink * this.puff) * 0.5) * 1.1;
      this.puff *= 1 - dt * (5 + 6 * speed);
      // Idle it hums and fans the air. In the wood it screams and tears.
      this.turn = (this.turn + now.saw * dt) % 1;
      const w = this.turn * TAU, t = sin(w * TEETH + 0.3 * sin(w)), uneven = 1 + 0.16 * sin(w), chips = white * now.bite * uneven * min(1, p) * (1 + 0.25 * t);
      saw[i] += (b.air.run(white) * 0.1 * p * p + 0.014 * p * t) * uneven + b.rip.run(chips) * 0.55 + b.rasp.run(chips) * 0.5 + b.high.run(chips) * 0.16 + b.edge.run(chips) * 0.5 + 0.07 * (t + 0.5 * sin(2 * w * TEETH) + 0.3 * sin(3 * w * TEETH)) * now.bite * p;
      let k = (b.fire.run(pink) * 1.5 + b.roar.run(pink) * 0.7) * now.fire * (0.16 + 0.7 * now.door);
      if (now.pop > 0.01) k += (b.rush.run(white) * 0.8 + white * 0.15) * now.pop * 0.7;
      boiler[i] += k;
      this.way = (this.way + now.pace * 1.4 * dt) % 1;
      carriage[i] += now.pace > 0.01 ? (b.roll.run(pink) * 0.8 + b.creak.run(white) * 0.06 * max(0, sin(this.way * TAU))) * min(1, now.pace * 1.4) : 0;
    }
    for (const [name, [where]] of Object.entries(blows)) this.blows[name].add(out[outputs.indexOf(where)], n);
    for (const o of out) for (let i = 0; i < n; i++) o[i] = tanh(o[i]);
  }
}
worklet("first-mill-voice", (rate, options) => new FirstVoice(rate, options));
