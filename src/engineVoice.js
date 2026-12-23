// The voice of a steam locomotive, sample by sample. Runs in an audio worklet,
// and in plain Node for the tests. Every sound starts from what the machine does:
// the exhaust from the angle of the cranks, the wheels from the joints in the rail,
// the whistle from the pressure in the boiler. Nothing here is a recording.
//
// Four outputs, each placed where it belongs: stack, cab, running gear, and the
// bell, whistle and safety valve on top of the boiler.
const TAU = Math.PI * 2;
const { sin, cos, exp, abs, min, max, tanh, floor, tan } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));

// A state variable filter: band, low and high from one pass.
class Band {
  constructor(rate, f, q) { this.rate = rate; this.a = this.b = 0; this.tune(f, q); }
  tune(f, q = this.q) {
    this.q = q;
    const g = tan((Math.PI * min(f, this.rate * 0.45)) / this.rate), k = 1 / q;
    this.k = k;
    this.a1 = 1 / (1 + g * (g + k));
    this.a2 = g * this.a1;
    this.a3 = g * this.a2;
  }
  run(x) {
    const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3;
    this.a = 2 * v1 - this.a;
    this.b = 2 * v2 - this.b;
    this.low = v2;
    this.high = x - this.k * v1 - v2;
    return (this.band = v1 * this.k);
  }
}
// Metal that was struck: a few decaying partials. It costs nothing once it is still.
class Ring {
  constructor(rate, partials) {
    this.left = 0;
    this.long = Math.ceil(14 * rate * max(...partials.map((q) => q[1])));
    this.p = partials.map(([f, decay, level]) => {
      const r = exp(-1 / (decay * rate)), w = (TAU * f) / rate;
      return { c: 2 * r * cos(w), d: r * r, y1: 0, y2: 0, g: level * sin(w) };
    });
  }
  hit(x) {
    this.left = this.long;
    for (const q of this.p) q.y1 += x * q.g;
  }
  run() {
    if (!this.left) return 0;
    if (!--this.left) for (const q of this.p) q.y1 = q.y2 = 0;
    const { p } = this;
    let sum = 0;
    for (let i = 0; i < p.length; i++) {
      const q = p[i];
      const y = q.c * q.y1 - q.d * q.y2;
      q.y2 = q.y1;
      q.y1 = y;
      sum += y;
    }
    return sum;
  }
}

// Is steam let into this end of the cylinder at angle x?
const admit = (x, cutoff) => {
  const u = ((x / Math.PI) % 1 + 1) % 1;
  return u < cutoff ? 1 : max(0, 1 - (u - cutoff) * 6);
};

// What a voice has to know. train is 1 while the cars are coupled.
export const quiet = () => ({
  theta: 0, turns: 0, speed: 0, gear: 1, beat: 0, chest: 0, cutoff: 0, pressure: 1,
  cocks: 0, blower: 0, safety: 0, whistle: 0, injector: 0, pump: 0, door: 0, glow: 0,
  brake: 0, bend: 0, trestle: 0, knock: 0, slip: 0, wood: 0, blowdown: 0, train: 1,
});

export class EngineVoice {
  constructor(rate, spec) {
    this.rate = rate;
    this.now = quiet();
    this.to = quiet();
    this.theta = 0;
    this.turns = 0;
    this.speed = 0;
    this.seed = 18780501;
    this.time = 0;
    this.pink = [0, 0, 0];
    this.sounds = [];
    this.fit(spec);
  }
  fit({ drivers = 0.45, bore = 0.25, stack = 2.6, pitch = 440, bell = 1000, wheels = [1, 2, 3], cars = [], joint = 7.3 }) {
    const { rate } = this;
    Object.assign(this, { drivers, bore, joint });
    // The stack and smokebox ring like a stopped pipe of hot steam, about 470 m/s.
    const base = 470 / (4 * stack);
    this.pipe = [
      [new Band(rate, base, 1.4), 1.15], [new Band(rate, base * 2.9, 1.9), 1.35],
      [new Band(rate, base * 5.1, 1.6), 1.5], [new Band(rate, 640 * (0.3 / bore) ** 0.4, 0.9), 1.7],
      [new Band(rate, 1500, 0.6), 1.35],
    ];
    this.stackTone = new Band(rate, 2600, 0.6);
    this.blowTone = new Band(rate, 420, 0.5);
    this.thump = 0;
    this.env = 0;
    this.puff = 0;
    this.lastQuarter = 0;
    // No engine is quite square. Each of the four beats has its own weight.
    this.square = [1, 0.84, 0.95, 0.77];
    this.cockTone = [new Band(rate, 2900, 0.6), new Band(rate, 6100, 0.7)];
    this.valveTone = [new Band(rate, 900, 0.5), new Band(rate, 2700, 0.6)];
    this.fireTone = new Band(rate, 130, 0.7);
    this.roll = [new Band(rate, 95, 0.8), new Band(rate, 340, 0.7), new Band(rate, 1250, 0.6)];
    this.deck = [new Band(rate, 62, 2.2), new Band(rate, 118, 2.8), new Band(rate, 181, 2.4)];
    this.squeal = new Band(rate, 2650, 60);
    this.shoe = [new Band(rate, 310, 3), new Band(rate, 1450, 9)];
    this.jetTone = [new Band(rate, 1750, 6), new Band(rate, 4200, 0.8)];
    this.simmer = new Band(rate, 5200, 0.7);
    this.scrape = new Band(rate, 1900, 1.1);
    this.rail = new Ring(rate, [[212, 0.028, 1], [517, 0.02, 0.8], [1130, 0.016, 0.55], [2420, 0.009, 0.3]]);
    this.rod = new Ring(rate, [[388, 0.045, 0.7], [842, 0.04, 0.8], [1730, 0.03, 0.55], [2870, 0.022, 0.35]]);
    this.link = new Ring(rate, [[288, 0.06, 0.9], [671, 0.07, 0.8], [1210, 0.05, 0.6], [2130, 0.05, 0.4]]);
    this.iron = new Ring(rate, [[163, 0.09, 1], [402, 0.14, 0.8], [911, 0.1, 0.55], [1523, 0.08, 0.3], [2741, 0.04, 0.2]]);
    this.latch = new Ring(rate, [[1340, 0.018, 0.8], [2660, 0.014, 0.6], [4180, 0.01, 0.4]]);
    this.knockRing = new Ring(rate, [[96, 0.05, 1.2], [231, 0.045, 1], [720, 0.03, 0.5]]);
    // Brass bell: hum, prime, minor third, fifth, nominal and what lies above.
    this.brass = new Ring(rate, [[bell * 0.5, 3.4, 0.5], [bell * 1.0, 2.1, 0.75], [bell * 1.19, 1.7, 0.7], [bell * 1.51, 1, 0.35],
      [bell * 2.01, 1.4, 1], [bell * 2.52, 0.7, 0.5], [bell * 3.02, 0.6, 0.45], [bell * 4.1, 0.32, 0.3], [bell * 5.4, 0.18, 0.2]]);
    this.pitch = pitch;
    this.whistlePhase = 0;
    this.whistleBlow = 0;
    this.whistleTone = [new Band(rate, pitch, 14), new Band(rate, pitch * 3, 10), new Band(rate, 3600, 0.6)];
    this.wheels = wheels.map((x) => ({ x, k: 1 })).concat(cars.map(([x, k]) => ({ x, k, car: true })));
    this.clear = [0, 0]; // no wheel meets a joint between these metres
    this.metres = 0;
    this.wander = 0;
  }
  noise() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return this.seed / 2147483648;
  }
  // Single blows and strokes, by name, some seconds from now.
  strike(name, level = 1, wait = 0) {
    this.sounds.push({ name, level, at: this.time + wait });
  }
  set(state) {
    Object.assign(this.to, state);
    if (this.known) return;
    // Join a machine that is running already.
    this.known = true;
    for (const key of ["theta", "turns", "speed"]) this[key] = this.to[key];
    this.now.gear = this.to.gear;
    this.lastQuarter = this.quarter(this.theta);
  }
  quarter(theta) { return floor((theta * this.now.gear) / (Math.PI / 2) - 0.12); }

  trigger({ name, level }) {
    const r = this.noise();
    if (name === "bell") this.brass.hit(level * (0.9 + 0.1 * r));
    else if (name === "door") { this.iron.hit(0.8 * level); this.latch.hit(0.5 * level); }
    else if (name === "latch") this.latch.hit(0.55 * level * (0.8 + 0.2 * r));
    else if (name === "valve") { this.latch.hit(0.22 * level); this.iron.hit(0.05 * level); }
    else if (name === "link") { this.link.hit(level * (0.8 + 0.2 * r)); this.knockRing.hit(level * 0.5); }
    else if (name === "log") { this.knockRing.hit(level * 0.9); this.iron.hit(0.15 * level); }
    else if (name === "scoop") this.scoop = { t: 0, long: 0.42, level };
    else if (name === "tip") this.scoop = { t: 0, long: 0.2, level: level * 1.3 };
    else if (name === "crash") { this.link.hit(3 * level); this.iron.hit(4 * level); this.knockRing.hit(5 * level); this.crash = 1.4 * level; }
  }

  // Fill four arrays with the next stretch of sound.
  render(stack, cab, gear, dome) {
    const { rate, now, to } = this, n = stack.length, dt = 1 / rate, ease = 1 - exp(-n / (rate * 0.02));
    for (const key in now) now[key] += (to[key] - now[key]) * (key === "whistle" || key === "gear" ? 1 : ease);
    // Follow the machine. The angle is pulled gently to the true one between messages.
    const aim = to.turns;
    let off = (to.theta - this.theta) % TAU;
    if (off > Math.PI) off -= TAU;
    if (off < -Math.PI) off += TAU;
    const chase = abs(aim) > 0.02 ? clamp(off, -0.6, 0.6) * 0.9 : 0;
    const p = max(0, now.pressure), { sounds, pipe } = this;
    const blast = now.whistle * p ** 0.35, lift = p ** 0.5, jets = now.cocks * max(0, now.chest) ** 0.6;
    const muffle = 1 / (1 + (abs(this.turns) / 3.4) ** 2);
    this.wander += (this.noise() - this.wander) * 0.02;
    if (now.whistle > 0.01 || this.whistleBlow > 0.01) {
      this.whistleTone[0].tune(this.pitch * (0.985 + 0.02 * p));
    }
    for (let i = 0; i < n; i++) {
      this.time += dt;
      for (let k = sounds.length - 1; k >= 0; k--)
        if (sounds[k].at <= this.time) this.trigger(sounds.splice(k, 1)[0]);
      const white = this.noise(), pk = this.pink;
      pk[0] = 0.997 * pk[0] + 0.03 * white;
      pk[1] = 0.963 * pk[1] + 0.07 * white;
      pk[2] = 0.57 * pk[2] + 0.2 * white;
      const pink = pk[0] + pk[1] + pk[2] + 0.06 * white;
      this.turns += (aim - this.turns) * dt * 24;
      this.speed += (to.speed - this.speed) * dt * 24;
      this.theta += (this.turns * TAU + chase) * dt;

      // Exhaust. The valve opens a little past each dead centre of either crank.
      const quarter = this.quarter(this.theta);
      if (quarter !== this.lastQuarter) {
        if (now.beat > 0.012 && abs(this.turns) > 0.01) {
          const weight = this.square[((quarter % 4) + 4) % 4] * (0.93 + 0.07 * white);
          this.puff = now.beat ** 0.8 * weight;
          this.puffAge = 0;
        }
        // Worn brasses knock as each rod passes over its centre, more when she drifts.
        const slack = min(1, abs(this.turns) * 0.9) * (0.2 + 0.35 * (now.chest < 0.05) + 0.12 * now.beat);
        if (abs(this.turns) > 0.03) this.rod.hit(slack * (0.65 + 0.35 * this.noise()) * (quarter % 2 ? 1 : 0.6) * 0.16);
        if (now.knock > 0.05) this.knockRing.hit(now.knock * 1.5);
        if (now.pump > 0.05 && quarter % 4 === 0) { this.latch.hit(0.12 * now.pump); this.iron.hit(0.05 * now.pump); }
        this.lastQuarter = quarter;
      }
      // Pressure in the exhaust passage: a quick rise, then it runs out of the nozzle.
      const drain = 5.5 + 11 * abs(this.turns) + 5 * (1 - this.puff);
      this.puffAge = (this.puffAge ?? 9) + dt;
      const rise = 1 - exp(-this.puffAge * (90 + 260 * abs(this.turns)));
      const age = this.puffAge * drain;
      const flow = this.puff * rise * exp(-age * 0.85) * (this.puffAge < 1.5);
      this.env += (flow - this.env) * dt * 900;
      const rush = this.env > 1e-6 ? this.env ** 1.35 : 0;
      const body = this.env - this.thump;
      this.thump += body * dt * 34;
      const blowing = now.blower * p * (0.8 + 0.2 * this.wander);
      const air = (pink + 0.22 * white) * (rush * 1.5 + 0.1 * blowing + 0.8 * now.blowdown) + body * 0.55 * (0.5 + 0.5 * muffle);
      const hiss = white * rush * 0.55;
      let out = 0;
      for (let k = 0; k < pipe.length; k++) out += pipe[k][0].run(air) * pipe[k][1];
      this.stackTone.run(hiss + white * 0.012 * blowing);
      out += this.stackTone.low * (0.45 + 0.55 * muffle);
      this.blowTone.run(pink * blowing);
      out += this.blowTone.low * 0.35;
      stack[i] = tanh(out * 0.95);

      // Running gear.
      const v = abs(this.speed);
      let g = 0;
      const step = this.speed * dt;
      this.metres += step;
      if (v > 0.05 && (this.metres < this.clear[0] || this.metres >= this.clear[1])) {
        let low = -Infinity, high = Infinity;
        for (const w of this.wheels) {
          const a = floor((this.metres + w.x) / this.joint);
          if (w.last !== undefined && a !== w.last) {
            const jolt = w.k * (w.car ? now.train : 1) * min(1.1, 0.12 + v * 0.12) * (0.75 + 0.25 * white);
            this.rail.hit(jolt * 0.8);
            this.boom = (this.boom ?? 0) + jolt * (0.35 + 1.3 * now.trestle);
          }
          w.last = a;
          low = max(low, a * this.joint - w.x);
          high = min(high, (a + 1) * this.joint - w.x);
        }
        this.clear[0] = low;
        this.clear[1] = high;
      }
      g += this.rail.run() * 0.75 + this.rod.run() * 0.8 + this.link.run() * 0.8 + this.knockRing.run() * 0.9;
      const boom = (this.boom ?? 0);
      this.boom = boom * (1 - dt * 260);
      const rumble = pink * min(1, v * 0.11);
      g += (this.roll[0].run(rumble) * (1.2 + now.trestle) + this.roll[1].run(rumble) * 0.7 + this.roll[2].run(rumble) * 0.18) * 0.8;
      const planks = boom * 0.3 + rumble * 0.5 * now.trestle;
      g += (this.deck[0].run(planks) + this.deck[1].run(planks) * 0.8 + this.deck[2].run(planks) * 0.5) * (0.4 + now.trestle) * 1.1;
      // The flanges sing on a sharp curve, coming and going.
      const sing = clamp((now.bend - 0.012) * 55) * min(1, v * 0.35) * clamp(0.4 + 1.6 * this.wander * 8);
      if (sing > 0.001 || abs(this.squeal.a) > 1e-5) g += this.squeal.run(white * sing) * 2.2;
      // Iron shoes on iron tyres: a groan that grows as she comes to a stand.
      const rub = now.brake * min(1, v * 1.4) * (0.35 + 0.65 / (1 + v * 0.8));
      if (rub > 0.001) {
        const stick = 0.55 + 0.45 * sin(this.time * TAU * (11 + 9 * v) + 2 * this.wander * 9);
        g += this.shoe[0].run(pink * rub * stick) * 1.5 + this.shoe[1].run(white * rub * stick) * 0.45;
      }
      // Cylinder cocks: a jet at each end of each cylinder while steam is on that side.
      if (now.cocks > 0.01) {
        const c = this.theta * now.gear;
        const jet = jets * (0.3 + 0.7 * (0.55 * admit(c, now.cutoff) + 0.45 * admit(c + Math.PI / 2, now.cutoff)));
        g += (this.cockTone[0].run(white * jet) * 0.9 + this.cockTone[1].run(white * jet) * 0.7) * 0.42;
      }
      if (this.crash > 0.001) {
        g += pink * this.crash * 0.9;
        this.crash *= 1 - dt * 2.4;
      }
      gear[i] = tanh(g * 0.8);

      // In the cab.
      let c = this.iron.run() * 0.7 + this.latch.run() * 0.6;
      c += this.simmer.run(white) * 0.0045 * p;
      const crackle = this.noise();
      if (now.door > 0.02) {
        if (crackle > 1 - 0.0011 * (0.4 + now.wood) * now.glow) this.snap = 0.5 + 0.5 * white;
        c += this.fireTone.run(pink) * now.door * now.glow * (0.55 + 2.2 * this.env + 0.4 * now.blower) * 0.75;
      }
      if (this.snap > 0.001) {
        c += white * this.snap * 0.3 * now.door;
        this.snap *= 1 - dt * 420;
      }
      if (now.injector > 0.01) {
        const sung = 0.8 + 0.2 * sin(this.time * TAU * 6.1 + this.wander * 20);
        c += (this.jetTone[0].run(white) * 0.5 * sung + this.jetTone[1].run(white) * 0.085) * now.injector * lift * 0.5;
      }
      if (this.scoop) {
        const s = this.scoop, u = (s.t += dt) / s.long;
        if (u >= 1) this.scoop = null;
        else c += this.scrape.run(white * (0.6 + 0.4 * sin(s.t * 420 + 40 * this.wander))) * sin(Math.PI * u) ** 0.7 * 0.55 * s.level;
      }
      cab[i] = tanh(c);

      // On top of the boiler.
      let d = this.brass.run() * 0.2;
      this.whistleBlow += (blast - this.whistleBlow) * dt * (now.whistle > this.whistleBlow ? 13 : 20);
      const blow = this.whistleBlow;
      if (blow > 0.004) {
        // The bell of the whistle speaks low and spitting, then climbs into its note.
        const speak = clamp((blow - 0.12) / 0.6);
        const f = this.pitch * (0.9 + 0.1 * speak ** 0.6) * (1 + 0.0035 * sin(this.time * TAU * 5.3) + this.wander * 0.02);
        this.whistlePhase = (this.whistlePhase + f * dt) % 1;
        const w = this.whistlePhase * TAU, breath = 1 + 0.32 * pink;
        const tone = sin(w) + 0.16 * sin(2 * w + 0.4) + 0.42 * sin(3 * w + 0.9) + 0.07 * sin(4 * w) + 0.2 * sin(5 * w + 0.3) + 0.08 * sin(7 * w);
        d += speak * tone * breath * 0.34 * blow;
        d += (this.whistleTone[0].run(white) * 0.6 + this.whistleTone[1].run(white) * 0.35) * blow;
        d += this.whistleTone[2].run(white) * blow * (0.3 + 0.5 * (1 - speak));
      }
      if (now.safety > 0.01)
        d += (this.valveTone[0].run(white) * 0.6 + this.valveTone[1].run(white) * 0.75) * now.safety * (0.92 + 0.08 * sin(this.time * TAU * 27));
      dome[i] = tanh(d);
    }
    if (abs(this.theta) > 1e5) this.theta %= TAU * 100;
  }
}
/* global registerProcessor, AudioWorkletProcessor, sampleRate */
if (typeof registerProcessor === "function")
  registerProcessor("engine-voice", class extends AudioWorkletProcessor {
    constructor({ processorOptions }) {
      super();
      this.voice = new EngineVoice(sampleRate, processorOptions);
      this.port.onmessage = ({ data }) => {
        if (data.fit) this.voice = new EngineVoice(sampleRate, data.fit);
        if (data.set) this.voice.set(data.set);
        for (const [name, level, wait] of data.strike ?? []) this.voice.strike(name, level, wait);
        if (data.end) this.done = true;
      };
    }
    process(_, outputs) {
      this.voice.render(outputs[0][0], outputs[1][0], outputs[2][0], outputs[3][0]);
      return !this.done;
    }
  });
