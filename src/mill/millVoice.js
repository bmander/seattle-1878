import { clamp } from "../maths.js";
import { Band, Ring, Source, TAU, admit, settleAll, worklet } from "../machinery/voiceParts.js";
// The voice of Yesler's mill, sample by sample. As with the locomotives, every
// sound starts from what the machines do: the exhaust from the angle of the crank,
// the note of a saw from the teeth that pass, the rasp from the wood it takes.
// Nothing here is a recording. Each output belongs to one place in the mill, and a
// part that stands still costs nothing.
const { sin, cos, exp, abs, min, max, tanh, floor, sqrt } = Math;

export const outputs = ["exhaust", "exhaust2", "engine", "engine2", "boiler", "whistle", "saw", "carriage", "slip", "edger", "swing", "planer"];

// What the voice has to know. An engine or a saw is told in turns a second. cut,
// edging, swinging and planing say how hard a tool bites, from 0 to 1.
export const still = () => ({
  theta: 0, turns: 0, beat: 0, chest: 0, cutoff: 0.6, cocks: 0, knock: 0, dry: 0, governor: 0,
  theta2: 0, turns2: 0, beat2: 0, chest2: 0, cutoff2: 0.6, cocks2: 0, knock2: 0,
  shaft: 0, squeal: 0, line: 0,
  pressure: 0, glow: 0, door: 0, draft: 0, pumpTheta: 0, pumpTurns: 0, safety: 0, whistle: 0, plug: 0, head: 0, head2: 0,
  saw: 0, upper: 0, cut: 0, cutUpper: 0, rate: 0, wobble: 0,
  carriage: 0, carriageSpeed: 0, slip: 0, hauling: 0, turning: 0,
  edging: 0, swing: 0, swinging: 0, planer: 0, planing: 0,
});
// These are followed by the parts themselves, or have to be exact.
const direct = new Set(["theta", "theta2", "pumpTheta", "carriage", "whistle"]);

// The turning of a shaft between two messages. It is pulled gently to the true angle.
class Shaft {
  constructor() { this.theta = this.turns = this.aim = this.rate = 0; this.angles = new Float64Array(128); }
  join(theta, turns) { this.theta = this.aim = theta; this.turns = this.rate = turns; }
  tell(theta, turns) { this.aim = theta; this.rate = turns; }
  run(n, dt) {
    if (this.angles.length < n) this.angles = new Float64Array(n);
    let off = (this.aim - this.theta) % TAU;
    if (off > Math.PI) off -= TAU;
    if (off < -Math.PI) off += TAU;
    const chase = abs(this.rate) > 0.02 ? clamp(off, -0.6, 0.6) * 2 : 0;
    for (let i = 0; i < n; i++) {
      this.turns += (this.rate - this.turns) * dt * 24;
      this.angles[i] = this.theta += (this.turns * TAU + chase) * dt;
    }
    this.aim += this.rate * TAU * dt * n;
    if (abs(this.turns) < 1e-5) this.turns = 0;
  }
}

// The exhaust of one cylinder through a long pipe over the roof: two beats a turn.
class Exhaust extends Source {
  constructor(rate, seed, { pipe, tone, hiss, square, drain, gain, top }) {
    super(rate, seed);
    this.dull = new Band(rate, top, 0.6);
    Object.assign(this, { square, drain, gain, hiss });
    this.pipe = pipe.map(([f, q, level]) => [new Band(rate, f, q), level]);
    this.tone = new Band(rate, tone, 0.6);
    this.env = this.thump = this.puff = 0;
    this.age = 9;
  }
  add(out, n, shaft, beat) {
    const { angles, turns } = shaft, dt = 1 / this.rate;
    // The valve opens a little before the piston has reached its dead centre.
    const half = (x) => floor(x / Math.PI + 0.06);
    if (this.last === undefined || turns === 0) this.last = half(angles[0]);
    if (this.puff === 0 && half(angles[n - 1]) === this.last) return;
    const muffle = 1 / (1 + (turns / 3) ** 2), speed = abs(turns);
    for (let i = 0; i < n; i++) {
      const white = this.noise(), now = half(angles[i]);
      if (now !== this.last) {
        this.last = now;
        if (beat > 0.01 && speed > 0.01) {
          this.puff = beat ** 0.6 * this.square[((now % 2) + 2) % 2] * (0.95 + 0.05 * white);
          this.age = 0;
        }
      }
      // First the rush as the valve opens, then the piston sweeps out what is left.
      this.age += dt;
      const rise = 1 - exp(-this.age * (70 + 120 * speed)), t = this.age * speed * 2;
      const flow = this.puff * rise * (exp(-this.age * (3.2 + this.drain * speed + 3 * (1 - this.puff))) + (t < 1 ? 0.3 * sin(Math.PI * t) ** 1.5 : 0));
      this.env += (flow - this.env) * dt * 700;
      const rush = this.env > 1e-6 ? this.env ** 1.35 : 0, body = this.env - this.thump;
      this.thump += body * dt * 26;
      const a = this.smooth = (this.smooth ?? 0) * 0.93 + white * 0.25;
      const air = (a + 0.16 * white) * rush * 1.6 + body * (0.35 + 0.35 * muffle);
      let sum = 0;
      for (let k = 0; k < this.pipe.length; k++) sum += this.pipe[k][0].run(air) * this.pipe[k][1];
      this.tone.run(white * rush);
      this.dull.run(sum + this.tone.low * this.hiss);
      out[i] += this.dull.low * this.gain;
    }
    if (this.age > 1.5 && this.env < 1e-5) this.puff = this.env = 0;
    return true;
  }
}

// What one hears beside a cylinder: the valve gear, the rod on its centres, leaks,
// the cocks, and water that has no way out.
class Machine extends Source {
  constructor(rate, seed, { size, wheel, laces }) {
    super(rate, seed);
    this.size = size;
    this.wheel = wheel;
    this.laces = laces.map(([every, at, level]) => ({ every, level, at }));
    this.way = 0;
    this.cocks = [new Band(rate, 2700 / size ** 0.3, 0.6), new Band(rate, 5600, 0.7)];
    this.leak = new Band(rate, 1500, 0.8);
    this.rumble = [new Band(rate, 72 / size ** 0.4, 0.9), new Band(rate, 240 / size ** 0.3, 0.7)];
    this.balls = new Band(rate, 900, 3);
    this.bark = new Band(rate, 780, 22);
    this.chirp = new Band(rate, 1730, 18);
    this.spin = 0;
    this.wander = 0;
  }
  add(out, n, shaft, voice, { chest, cutoff, cocks, knock, dry, governor, squeal, head }) {
    const { angles, turns } = shaft, speed = abs(turns), dt = 1 / this.rate, { size } = this;
    if (speed < 0.002 && cocks * chest < 0.01 && head < 0.01 && squeal < 0.01 && chest < 0.02) {
      this.quarter = undefined;
      return;
    }
    const where = size < 1 ? "engine2" : "engine", quarters = (x) => floor(x / (Math.PI / 2) - 0.04);
    if (this.quarter === undefined) this.quarter = quarters(angles[0]);
    const jets = cocks * max(0, chest) ** 0.6, pace = min(1, speed * 1.4), rub = clamp(dry * 1.6 - 0.35) * min(1, speed * 3);
    this.wander += (this.noise() - this.wander) * 0.03;
    for (let i = 0; i < n; i++) {
      const white = this.noise(), x = angles[i], q = quarters(x);
      if (q !== this.quarter) {
        this.quarter = q;
        if (speed > 0.015) {
          const r = 0.8 + 0.2 * white;
          if (q % 2 === 0) {
            // The push on the crosshead changes sides, and worn brasses let one hear it.
            voice.hit("rod", (0.03 + 0.1 * chest + 0.22 * dry) * pace * r * size, where);
            if (knock > 0.05) voice.hit("water", knock * (0.45 + 0.12 * white), where);
          } else voice.hit("valve", (0.07 + 0.05 * pace) * r * size, where);
        }
      }
      const pink = this.soft = (this.soft ?? 0) * 0.94 + white * 0.22;
      const hiss = admit(x, cutoff) * chest * (0.25 + 0.75 * min(1, speed * 3));
      let g = this.leak.run(white * hiss) * 0.09;
      const turn = pink * pace * (0.8 + 0.2 * sin(x));
      g += this.rumble[0].run(turn) * 0.34 + this.rumble[1].run(turn) * 0.19;
      if (governor > 0.01) {
        this.spin = (this.spin + speed * 2.6 * dt) % 1;
        const w = this.spin * TAU;
        g += (this.balls.run(white * (0.6 + 0.4 * sin(2 * w))) * 0.1 + 0.012 * sin(26 * w) + 0.008 * sin(52 * w + sin(w))) * governor * pace;
      }
      // Belts are laced with rawhide. The joint slaps on each pulley it comes to.
      this.way += speed * dt;
      for (const lace of this.laces)
        if (this.way > lace.at) {
          lace.at += lace.every;
          voice.hit("slap", 0.55 * lace.level * pace * (0.85 + 0.15 * white), where);
        }
      if (jets > 0.005) {
        const jet = jets * (0.25 + 0.75 * (0.55 * admit(x, cutoff) + 0.45 * admit(x + Math.PI, cutoff)));
        g += (this.cocks[0].run(white * jet) * 0.9 + this.cocks[1].run(white * jet) * 0.6) * 0.24;
      }
      if (head > 0.01) g += (pink + 0.4 * white) * head * chest * 0.5;
      // A belt that slips cries, and so does a bearing that has run dry.
      if (squeal > 0.01) g += this.bark.run(pink * squeal * (0.7 + 0.3 * sin(this.way * 40))) * 5 + this.leak.band * squeal * 0.5;
      if (rub > 0.001) g += this.chirp.run(white * rub * max(0, sin(x + 1)) ** 4) * 1.6;
      out[i] += g * (0.55 + 0.45 * size);
    }
    if (this.way > 1e6) { for (const lace of this.laces) lace.at -= this.way; this.way = 0; }
    return true;
  }
}

// A circular saw. The teeth that pass make its note, the chips they tear its rasp,
// and the plate rings when it is pressed.
class Blade extends Source {
  constructor(rate, seed, { teeth, full, wood, tones, idle, ring, gain, top }) {
    super(rate, seed);
    // A shed full of sawdust, and the length of a plank, take the edge off.
    this.dull = new Band(rate, top, 0.65);
    Object.assign(this, { teeth, full, tones, idle, ring, gain, top });
    this.wood = wood.map(([f, q, level]) => [f, new Band(rate, f, q), level]);
    this.air = new Band(rate, 1100, 0.7);
    this.plate = ring.map(([ratio, q, level]) => [ratio, new Band(rate, ratio * teeth * full, q), level]);
    this.rev = this.turns = this.load = this.wander = 0;
  }
  // turns and cut are what the machine says, press how fast the wood comes, from 0 to 1.
  add(out, n, turns, cut, press, wobble) {
    const { teeth, full, tones, top } = this, dt = 1 / this.rate, was = this.turns;
    if (turns < 0.01 && was < 0.01) { this.turns = turns; this.load = 0; return; }
    const pace = was / full, slow = 0.4 + 0.6 * min(1.2, pace), s = min(1, pace * 1.15), grip = 1 + 0.9 * clamp(1 - pace * 1.6);
    this.wander += (this.noise() - this.wander) * 0.025;
    for (const [f, band] of this.wood) band.tune(f * slow * (1 + 0.25 * (press - 0.4)));
    // The scream climbs as the wood is pushed harder.
    for (const [ratio, band] of this.plate) band.tune(ratio * teeth * was * (1 + 0.02 * this.wander * 8) + 40);
    this.dull.tune(top * (0.85 + 0.45 * press));
    const blow = this.idle * min(1.2, pace) ** 2.5, slack = 1 - exp(-dt * 14), bite = 1 - exp(-dt * 6), leave = 1 - exp(-dt * 6);
    for (let i = 0; i < n; i++) {
      const white = this.noise();
      this.turns += (turns - this.turns) * slack;
      this.load += (cut - this.load) * (cut > this.load ? bite : leave);
      this.rev += this.turns * dt;
      const { load } = this, w = this.rev * TAU, tooth = w * teeth + (0.24 + 1.2 * wobble) * sin(3 * w);
      const sn = sin(tooth), c2 = 2 * cos(tooth), round = sin(w);
      // One side of a plate that is out of true cuts deeper than the other.
      const uneven = 1 + (0.06 + 0.6 * wobble) * round;
      let sum = 0;
      if (load > 0.0005) {
        const chips = white * load * uneven * (1 + (0.12 + 0.5 * (grip - 1)) * sn) * s;
        for (let k = 0; k < this.wood.length; k++) sum += this.wood[k][1].run(chips) * this.wood[k][2];
        if (press > 0.02) {
          const sing = 1.5 * load * press * s * uneven;
          for (let k = 0; k < this.plate.length; k++) sum += this.plate[k][1].run((white * 0.7 + 0.12 * sn) * sing) * this.plate[k][2];
        }
      }
      let tone = 0, a = 0, b = sn;
      const level = (0.17 * blow * (1 + 0.5 * wobble * round) + load * grip * s * uneven) * tones[0];
      for (let j = 1; j < tones.length; j++) {
        tone += b * tones[j];
        const next = c2 * b - a;
        a = b;
        b = next;
      }
      sum += tone * level;
      if (blow > 0.001) sum += this.air.run(white) * blow * 0.24 * (1 + (0.1 + 0.6 * wobble) * round);
      this.dull.run(sum);
      out[i] += this.dull.low * this.gain;
    }
    if (this.rev > 1e4) this.rev -= 1e4;
    return true;
  }
}
// Wood and tones shared by the two big saws. They lie near those of the recorded bed.
const fir = [[200, 1.1, 2.6], [390, 0.9, 2], [800, 1.1, 1.9], [2300, 0.9, 0.5]];

// The fire, the feed pump and the water. Steam that blows off goes out by the whistle.
class Boiler extends Source {
  constructor(rate, seed) {
    super(rate, seed);
    this.fire = [new Band(rate, 95, 0.7), new Band(rate, 260, 0.6)];
    this.simmer = new Band(rate, 4600, 0.7);
    this.puffs = new Band(rate, 620, 0.8);
    this.snap = this.puff = this.wander = 0;
  }
  add(out, n, shaft, voice, { pressure, glow, door, draft, pumpTurns, plug }) {
    const dt = 1 / this.rate, half = (x) => floor(x / Math.PI);
    if (glow < 0.01 && pressure < 0.01 && pumpTurns < 0.01 && plug < 0.01 && this.puff < 1e-4) { this.last = undefined; return; }
    if (this.last === undefined) this.last = half(shaft.angles[0]);
    this.wander += (this.noise() - this.wander) * 0.02;
    const roar = glow * (0.1 + 0.55 * door + 0.22 * draft) * (0.9 + 1.5 * this.wander), open = 0.12 + 0.88 * door;
    for (let i = 0; i < n; i++) {
      const white = this.noise(), now = half(shaft.angles[i]);
      if (now !== this.last) {
        this.last = now;
        if (pumpTurns > 0.02) {
          voice.hit("click", 0.16 * (0.85 + 0.15 * white), "boiler");
          voice.hit("thud", 0.05, "boiler");
          this.puff = 1;
        }
      }
      const pink = this.soft = (this.soft ?? 0) * 0.95 + white * 0.2;
      let g = (this.fire[0].run(pink) * 1.3 + this.fire[1].run(pink) * 0.6) * roar;
      if (this.noise() > 1 - 0.0008 * glow) this.snap = (0.5 + 0.5 * white) * open;
      if (this.snap > 0.001) { g += white * this.snap * 0.28; this.snap *= 1 - dt * 420; }
      g += this.simmer.run(white) * 0.006 * pressure;
      if (this.puff > 1e-4) { g += this.puffs.run(white * this.puff) * 0.2 * (0.3 + 0.7 * pressure); this.puff *= 1 - dt * 16; }
      if (plug > 0.01) g += (pink + 0.3 * white) * plug * 0.7;
      out[i] += g;
    }
    return true;
  }
}

// The mill whistle: three bells of one casting, a chord, slow to speak and deep.
class Whistle extends Source {
  constructor(rate, seed, chord = [174.6, 220, 261.6]) {
    super(rate, seed);
    this.bells = chord.map((f, i) => ({ f, phase: i / 3, wind: new Band(rate, f * 3, 9), late: 1 + 0.35 * i }));
    this.breath = new Band(rate, 2900, 0.6);
    this.valve = [new Band(rate, 760, 0.5), new Band(rate, 2300, 0.6)];
    this.blow = this.wander = 0;
  }
  add(out, n, whistle, pressure, safety) {
    const dt = 1 / this.rate, aim = whistle * max(0, pressure) ** 0.35;
    if (aim < 0.01 && this.blow < 0.002 && safety < 0.004) { this.blow = 0; return; }
    this.wander += (this.noise() - this.wander) * 0.02;
    const sharp = (0.985 + 0.02 * pressure) * (1 + this.wander * 0.02);
    for (let i = 0; i < n; i++) {
      this.time += dt;
      const white = this.noise(), pink = this.soft = (this.soft ?? 0) * 0.95 + white * 0.2;
      this.blow += (aim - this.blow) * dt * (aim > this.blow ? 7 : 9);
      const { blow } = this;
      let d = 0;
      if (blow > 0.001) {
        for (const q of this.bells) {
          const speak = clamp((blow - 0.1 * q.late) / 0.55);
          q.phase = (q.phase + q.f * sharp * (0.9 + 0.1 * sqrt(speak)) * (1 + 0.003 * sin(this.time * TAU * 4.6 * q.late)) * dt) % 1;
          const s = sin(q.phase * TAU), c = cos(q.phase * TAU), s3 = s * (3 - 4 * s * s), c3 = c * (4 * c * c - 3);
          d += speak * (s + 0.34 * s * c + 0.4 * (s3 * 0.6 + c3 * 0.8) + 0.12 * (s3 * (2 * c * c - 1) + c3 * 2 * s * c)) * (1 + 0.3 * pink) * 0.2 * blow;
          d += q.wind.run(white) * 0.13 * blow;
        }
        d += this.breath.run(white) * blow * (0.12 + 0.35 * clamp(1 - blow * 1.3));
      }
      if (safety > 0.004) d += (this.valve[0].run(white) * 0.65 + this.valve[1].run(white) * 0.7) * safety * (0.92 + 0.08 * sin(this.time * TAU * 23));
      out[i] += d;
    }
    return true;
  }
}

const JOINT = 3.66, axles = [-3.2, -1.1, 1.1, 3.2]; // metres: bars of the track, and the wheels of the carriage
class Carriage extends Source {
  constructor(rate, seed) {
    super(rate, seed);
    this.roll = [new Band(rate, 88, 0.8), new Band(rate, 330, 0.7), new Band(rate, 1150, 0.7)];
    this.rope = new Band(rate, 640, 1.6);
    this.metres = this.speed = this.drum = 0;
  }
  add(out, n, at, speed, turning, voice) {
    const dt = 1 / this.rate;
    // It is somewhere else after the mill was made anew.
    if (abs(at - this.metres) > 1.5) { this.metres = at; this.seats = undefined; }
    if (abs(speed) < 0.004 && abs(this.speed) < 0.004 && turning < 0.01) { this.speed = 0; this.metres = at; this.seats = undefined; return; }
    const pull = (at - this.metres) * 2;
    for (let i = 0; i < n; i++) {
      this.speed += (speed - this.speed) * dt * 24;
      this.metres += (this.speed + pull) * dt;
      const white = this.noise(), pink = this.soft = (this.soft ?? 0) * 0.95 + white * 0.2, v = abs(this.speed);
      const rumble = pink * min(1.1, v * 0.42) + pink * turning * 0.5;
      let g = this.roll[0].run(rumble) * 1.3 + this.roll[1].run(rumble) * 0.75 + this.roll[2].run(rumble) * 0.3;
      this.drum = (this.drum + v * dt * 5.5) % 1;
      if (v > 0.01) g += this.rope.run(white * min(1, v) * (0.5 + 0.5 * sin(this.drum * TAU))) * 0.08;
      out[i] += g;
    }
    const seats = axles.map((x) => floor((this.metres + x) / JOINT));
    const v = abs(this.speed);
    if (this.seats && v > 0.03) seats.forEach((a, k) => { if (a !== this.seats[k]) voice.hit("rail", min(0.42, 0.06 + 0.16 * v) * (k % 2 ? 0.8 : 1), "carriage", k * 0.004); });
    this.seats = seats;
    return true;
  }
}

// Two endless chains over their sprockets, and what the log brings up from the bay.
class Slip extends Source {
  constructor(rate, seed) {
    super(rate, seed);
    this.drag = [new Band(rate, 130, 0.8), new Band(rate, 420, 0.8)];
    this.links = this.wet = this.drop = 0;
  }
  add(out, n, speed, hauling, voice) {
    const dt = 1 / this.rate, v = abs(speed);
    if (hauling > 0.5) this.wet = 1;
    if (v < 0.004 && this.wet < 0.02 && this.drop < 1e-4) return;
    this.wet *= exp((-n * dt) / 9);
    const was = floor(this.links);
    this.links += (v * n * dt) / 0.075;
    // A link drops into each sprocket in turn.
    if (floor(this.links) !== was) {
      const k = floor(this.links) % 4, r = this.noise();
      voice.hit(k % 2 ? "link" : "pin", (0.3 + 0.12 * r) * (k < 2 ? 1 : 0.7) * min(1, 0.4 + v * 2), "slip");
    }
    if (this.noise() > 1 - this.wet * 9 * n * dt * 2) { this.drop = 0.5 + 0.5 * abs(this.noise()); this.note = 700 + 900 * abs(this.noise()); }
    for (let i = 0; i < n; i++) {
      const white = this.noise(), pink = this.soft = (this.soft ?? 0) * 0.95 + white * 0.2;
      const scrape = pink * min(1, v * 2.4) * (0.35 + 0.65 * hauling);
      let g = this.drag[0].run(scrape) * 0.32 + this.drag[1].run(scrape) * 0.2;
      if (this.drop > 1e-4) {
        // A drop closes over a bubble, and the bubble rings upward as it shrinks.
        this.phase = ((this.phase ?? 0) + this.note * dt) % 1;
        this.note *= 1 + dt * 9;
        g += sin(this.phase * TAU) * this.drop * 0.05;
        this.drop *= 1 - dt * 48;
      }
      out[i] += g;
    }
    return true;
  }
}

// The line shaft with its belts and gears, and the rolls it keeps turning.
class Line extends Source {
  constructor(rate, seed) {
    super(rate, seed);
    this.bands = [[205, 0.8, 0.75], [520, 0.7, 1], [1150, 0.8, 0.22]].map(([f, q, level]) => [new Band(rate, f, q), level]);
    this.phase = 0;
  }
  add(out, n, turns, gain) {
    const v = abs(turns) / 3.08, dt = 1 / this.rate;
    if (v < 0.004) return;
    const pace = min(1.3, v) ** 1.4 * gain;
    for (let i = 0; i < n; i++) {
      const white = this.noise(), pink = this.soft = (this.soft ?? 0) * 0.9 + white * 0.28;
      this.phase = (this.phase + abs(turns) * dt) % 1000;
      const w = this.phase * TAU, mesh = w * 25 + 0.14 * sin(w), s = sin(mesh), c = cos(mesh);
      let g = 0;
      for (const [band, level] of this.bands) g += band.run(pink) * level;
      const s2 = 2 * s * c, c2 = c * c - s * s, s3 = s2 * c + c2 * s;
      g += 0.035 * s + 0.05 * s2 + 0.065 * s3 + 0.04 * 2 * s2 * c2;
      out[i] += g * pace * (1 + 0.05 * sin(w * 0.4) + 0.04 * sin(w));
    }
    return true;
  }
}

// The blows. Partials as frequency, decay and level, then a burst of noise as
// frequency, sharpness, decay, level and how long it takes to come.
const kinds = {
  thud: [[[52, 0.12, 1.2], [87, 0.1, 1], [148, 0.07, 0.7], [262, 0.045, 0.45], [505, 0.025, 0.2]], [420, 0.6, 0.05, 0.5]],
  wood: [[[186, 0.05, 0.9], [341, 0.04, 0.8], [655, 0.028, 0.6], [1180, 0.018, 0.4], [2050, 0.011, 0.25]], [1500, 0.7, 0.012, 0.6]],
  clap: [[[142, 0.05, 0.8], [318, 0.035, 0.8], [735, 0.022, 0.6], [1460, 0.014, 0.4]], [1100, 0.5, 0.03, 1.3]],
  rail: [[[176, 0.035, 1], [434, 0.026, 0.8], [960, 0.02, 0.5], [2100, 0.011, 0.25]]],
  rod: [[[214, 0.06, 0.9], [492, 0.05, 0.8], [1090, 0.035, 0.5], [1970, 0.025, 0.25]]],
  valve: [[[640, 0.02, 0.8], [1320, 0.018, 0.6], [2490, 0.013, 0.4]]],
  water: [[[78, 0.07, 1.3], [203, 0.05, 1], [610, 0.035, 0.6], [1480, 0.02, 0.3]], [900, 0.6, 0.02, 0.4]],
  link: [[[262, 0.05, 0.8], [598, 0.07, 0.8], [1130, 0.05, 0.6], [1990, 0.05, 0.4]]],
  pin: [[[347, 0.04, 0.7], [811, 0.05, 0.7], [1540, 0.045, 0.5], [2710, 0.03, 0.3]]],
  iron: [[[163, 0.09, 1], [402, 0.14, 0.8], [911, 0.1, 0.55], [1523, 0.08, 0.3], [2741, 0.04, 0.2]]],
  click: [[[1180, 0.016, 0.8], [2310, 0.012, 0.6], [3650, 0.008, 0.35]]],
  tooth: [[[760, 0.016, 0.8], [1720, 0.014, 0.7], [2930, 0.01, 0.4]]],
  slap: [[[118, 0.03, 0.7], [255, 0.02, 0.5]], [620, 0.6, 0.014, 0.9]],
  rolling: [[[60, 0.05, 0.1]], [115, 0.7, 0.4, 2.4, 0.16]],
  running: [[[90, 0.04, 0.15]], [260, 0.6, 0.55, 1.1, 0.2]],
  scrape: [[[420, 0.02, 0.1]], [1500, 0.9, 0.12, 0.7, 0.05]],
  steam: [[[90, 0.03, 0.1]], [1300, 0.5, 0.5, 0.9, 0.01]],
  tear: [[[95, 0.1, 1]], [500, 0.5, 0.45, 3, 0.004]],
  zing: [[[1310, 0.5, 0.35], [2230, 0.35, 0.35], [3470, 0.22, 0.25], [642, 0.3, 0.3]]],
};
class Blow extends Source {
  constructor(rate, [partials, noise], seed) {
    super(rate, seed);
    this.ring = new Ring(rate, partials);
    this.burst = 0;
    this.swell = 0;
    if (!noise) return;
    const [f, q, decay, level, rise = 0.0015] = noise;
    this.band = new Band(rate, f, q);
    this.level = level;
    this.fade = exp(-1 / (decay * rate));
    this.rise = 1 / (rise * rate);
  }
  // No two blows fall alike.
  hit(x) {
    this.ring.left = this.ring.long;
    for (const q of this.ring.p) q.y1 += x * q.g * (0.85 + 0.25 * this.noise());
    if (this.band) this.burst = min(3, this.burst + x);
  }
  add(out, n) {
    const { ring } = this;
    if (ring.left) for (let i = 0; i < n; i++) out[i] += ring.run();
    if (this.burst > 1e-4 || this.swell > 1e-4) for (let i = 0; i < n; i++) {
      this.swell += (this.burst - this.swell) * this.rise;
      this.burst *= this.fade;
      out[i] += this.band.run(this.noise()) * this.swell * this.level;
    }
    else this.burst = this.swell = 0;
    return ring.left > 0 || this.burst > 0;
  }
}

// What happens at one stroke, as [kind, level, seconds later], and where it is heard.
const blows = {
  latch: ["boiler", [["click", 0.6]]], door: ["boiler", [["iron", 0.55], ["click", 0.4], ["iron", 0.12, 0.09]]],
  slabs: ["boiler", [["wood", 0.55], ["wood", 0.35, 0.07], ["iron", 0.1, 0.1], ["wood", 0.5, 0.31], ["thud", 0.3, 0.33], ["wood", 0.3, 0.42], ["wood", 0.45, 0.66], ["wood", 0.2, 0.75]]],
  valve: ["engine", [["click", 0.35], ["iron", 0.06]]], bar: ["engine", [["rod", 0.4]]],
  shift: ["engine", [["wood", 0.4], ["slap", 0.7, 0.12], ["slap", 0.45, 0.3], ["scrape", 0.4, 0.1]]],
  water: ["engine", [["water", 1]]],
  hook: ["slip", [["link", 0.6], ["pin", 0.45, 0.12], ["link", 0.35, 0.21], ["thud", 0.2, 0.05]]],
  arrive: ["slip", [["thud", 0.9], ["wood", 0.35, 0.01], ["rolling", 0.4], ["thud", 0.3, 0.33]]],
  roll: ["slip", [["rolling", 0.7], ["wood", 0.3]]],
  land: ["carriage", [["thud", 1.2], ["wood", 0.5, 0.004], ["link", 0.25, 0.02], ["thud", 0.55, 0.24], ["rolling", 0.35, 0.05]]],
  turn: ["carriage", [["pin", 0.3], ["rolling", 0.6, 0.1], ["thud", 0.85, 0.75], ["wood", 0.35, 0.76]]],
  // The ratchet of the set works, and the knees that come after it.
  set: ["carriage", [["tooth", 0.8], ["tooth", 0.7, 0.075], ["tooth", 0.8, 0.15], ["tooth", 0.66, 0.225], ["pin", 0.5, 0.3], ["wood", 0.35, 0.31]]],
  tick: ["carriage", [["tooth", 0.6]]],
  dogs: ["carriage", [["iron", 0.32], ["wood", 0.45, 0.004], ["iron", 0.28, 0.27], ["wood", 0.4, 0.274], ["iron", 0.3, 0.55], ["wood", 0.42, 0.554]]],
  undog: ["carriage", [["pin", 0.4], ["pin", 0.3, 0.16], ["pin", 0.35, 0.31]]],
  bump: ["carriage", [["thud", 1], ["link", 0.6], ["rail", 0.7, 0.02], ["link", 0.3, 0.14]]],
  loose: ["carriage", [["thud", 0.8], ["wood", 0.8, 0.02], ["link", 0.4, 0.09], ["thud", 0.5, 0.2]]],
  bite: ["saw", [["wood", 0.25], ["zing", 0.05]]], ping: ["saw", [["zing", 0.35]]],
  slab: ["saw", [["clap", 0.5], ["thud", 0.5], ["wood", 0.4, 0.13]]],
  drop: ["saw", [["clap", 0.6], ["wood", 0.35, 0.09], ["running", 0.45, 0.1]]],
  edge: ["edger", [["iron", 0.12], ["running", 0.6]]], drop2: ["edger", [["clap", 0.3], ["wood", 0.25, 0.1]]],
  run: ["swing", [["running", 0.8]]], pull: ["swing", [["pin", 0.12]]],
  end: ["swing", [["wood", 0.4], ["wood", 0.25, 0.14]]],
  plane: ["planer", [["iron", 0.15], ["running", 0.5]]],
  pile: ["planer", [["clap", 0.85], ["wood", 0.3, 0.07], ["clap", 0.2, 0.12]]],
  crash: ["engine", [["tear", 1], ["iron", 2.2], ["link", 1.6], ["thud", 2], ["iron", 1, 0.35], ["link", 0.7, 0.6]]],
  teeth: ["saw", [["zing", 0.9], ["tear", 0.6], ["iron", 1.1], ["pin", 0.8, 0.05], ["pin", 0.5, 0.17], ["zing", 0.4, 0.22]]],
};
export const strokes = Object.keys(blows);
// A stroke must not tower over the work of its own machine.
const soften = { boiler: 0.25, engine: 0.18, engine2: 0.3, slip: 0.22, carriage: 0.13 };

export class MillVoice extends Source {
  constructor(rate, { chord } = {}) {
    super(rate);
    this.now = still();
    this.to = still();
    this.main = new Shaft();
    this.small = new Shaft();
    this.donkey = new Shaft();
    this.stack = new Exhaust(rate, 11, {
      pipe: [[108, 1.5, 2.1], [186, 1.7, 1.9], [318, 1.5, 1.5], [640, 0.8, 0.9], [1350, 0.7, 0.55]],
      tone: 1900, hiss: 0.16, square: [1, 0.84], drain: 7, gain: 1.15, top: 1900,
    });
    this.stack2 = new Exhaust(rate, 23, {
      pipe: [[245, 1.6, 1.3], [455, 1.3, 1.25], [860, 0.9, 1.1], [1900, 0.7, 0.6]],
      tone: 3000, hiss: 0.18, square: [0.88, 1], drain: 6, gain: 1, top: 2600,
    });
    // One lace for each belt, once round for so many turns of the crank.
    this.gear = new Machine(rate, 37, { size: 1, laces: [[2.35, 0.4, 0.5], [2.35, 1.3, 0.35], [1.62, 0.2, 0.25]] });
    this.gear2 = new Machine(rate, 41, { size: 0.6, laces: [[2.2, 0.5, 0.4], [2.2, 1.5, 0.3]] });
    this.kiln = new Boiler(rate, 53);
    this.pipes = new Whistle(rate, 61, chord);
    const tones = [0.17, 1, 0.75, 0.55, 0.42, 0.33, 0.28, 0.2];
    this.lower = new Blade(rate, 71, { teeth: 42, full: 7, wood: fir, tones, idle: 1, ring: [[4.6, 16, 1.6], [7.3, 14, 0.8]], gain: 0.62, top: 2400 });
    this.upper = new Blade(rate, 73, { teeth: 36, full: 9.8, wood: fir.map(([f, q, g]) => [f * 1.25, q, g]), tones, idle: 0.7, ring: [[4.9, 16, 1.4]], gain: 0.6, top: 2800 });
    this.edger = new Blade(rate, 79, { teeth: 24, full: 20, wood: [[420, 0.7, 0.8], [1050, 0.7, 1.1], [2700, 0.7, 0.9], [5200, 0.8, 0.3]], tones, idle: 0.8, ring: [[3.1, 14, 1.2]], gain: 0.6, top: 3300 });
    this.pendulum = new Blade(rate, 83, { teeth: 48, full: 14.2, wood: [[380, 0.8, 0.8], [1150, 0.7, 1.1], [2900, 0.7, 0.9]], tones, idle: 0.6, ring: [[2.6, 12, 1.3]], gain: 0.6, top: 3300 });
    // The planer has a few long knives and no teeth. So it hums low, and howls in the board.
    this.knives = new Blade(rate, 89, { teeth: 6, full: 27.7, wood: [[640, 0.8, 1], [1650, 0.7, 1.15], [3300, 0.8, 0.6]], tones: [0.42, 1, 0.85, 0.8, 0.55, 0.45, 0.3, 0.2], idle: 1.1, ring: [[6, 12, 1.1]], gain: 0.55, top: 3000 });
    this.track = new Carriage(rate, 97);
    this.chain = new Slip(rate, 101);
    this.overhead = new Line(rate, 103);
    this.rolls = new Line(rate, 107);
    this.parts = Object.values(this).flat().filter((part) => part instanceof Source);
    this.struck = new Map(); // every kind of blow at every place where it has fallen
    this.sounding = [];
  }
  set(state) {
    Object.assign(this.to, state);
    const { to } = this;
    this.main.tell(to.theta, to.turns);
    this.small.tell(to.theta2, to.turns2);
    this.donkey.tell(to.pumpTheta, to.pumpTurns);
    if (this.known) return;
    // Join a mill that is running already.
    this.known = true;
    this.main.join(to.theta, to.turns);
    this.small.join(to.theta2, to.turns2);
    this.donkey.join(to.pumpTheta, to.pumpTurns);
    for (const [blade, key] of [[this.lower, "saw"], [this.upper, "upper"], [this.edger, "line"], [this.pendulum, "swing"], [this.knives, "planer"]]) blade.turns = to[key] * (key === "line" ? 6.5 : 1);
    for (const key of ["saw", "upper", "line", "swing", "planer"]) this.now[key] = to[key];
  }
  // One blow, now or soon.
  hit(kind, level, where, wait = 0) {
    if (wait > 0) return void this.sounds.push({ kind, level, at: this.time + wait, where });
    const key = kind + " " + where;
    let blow = this.struck.get(key);
    if (!blow) this.struck.set(key, (blow = new Blow(this.rate, kinds[kind], 131 * (this.struck.size + 1))));
    if (!blow.on) { blow.on = true; blow.where = where; this.sounding.push(blow); }
    blow.hit(level);
  }
  trigger({ name, kind, level, where }) {
    if (kind) return this.hit(kind, level, where);
    if (!blows[name]) return;
    const [place, list] = blows[name], to = where ?? place, soft = level * (soften[to] ?? 0.65);
    for (const [kind, k, wait = 0] of list) this.hit(kind, k * soft * (1 + 0.08 * this.noise()), to, wait);
  }

  // Fill twelve arrays with the next stretch of sound, in the order of outputs.
  render(...out) {
    const { rate, now, to, sounds } = this, n = out[0].length, dt = 1 / rate, ease = 1 - exp(-n / (rate * 0.02));
    for (const key in now) now[key] = direct.has(key) ? to[key] : abs(to[key] - now[key]) < 1e-5 ? to[key] : now[key] + (to[key] - now[key]) * ease;
    for (const part of this.parts) settleAll(part);
    this.time += n * dt;
    for (let k = sounds.length - 1; k >= 0; k--) if (sounds[k].at < this.time) this.trigger(sounds.splice(k, 1)[0]);
    for (const x of out) x.fill(0);
    const [exhaust, exhaust2, engine, engine2, boiler, whistle, saw, carriage, slip, edger, swing, planer] = out;
    this.main.run(n, dt);
    this.small.run(n, dt);
    this.donkey.run(n, dt);
    const on = [
      this.stack.add(exhaust, n, this.main, now.beat), this.stack2.add(exhaust2, n, this.small, now.beat2),
      this.gear.add(engine, n, this.main, this, now),
      this.gear2.add(engine2, n, this.small, this, { chest: now.chest2, cutoff: now.cutoff2, cocks: now.cocks2, knock: now.knock2, dry: 0, governor: 0.6, squeal: 0, head: now.head2 }),
      this.kiln.add(boiler, n, this.donkey, this, now), this.pipes.add(whistle, n, now.whistle, now.pressure, now.safety),
      this.lower.add(saw, n, now.saw, now.cut, now.rate, now.wobble),
      this.track.add(carriage, n, now.carriage, now.carriageSpeed, now.turning, this), this.chain.add(slip, n, now.slip, now.hauling, this),
      this.edger.add(edger, n, now.line * 6.5, now.edging, 0.5 * now.edging, 0), this.pendulum.add(swing, n, now.swing, now.swinging, 0.6 * now.swinging, 0),
      this.knives.add(planer, n, now.planer, now.planing, 0.5 * now.planing, 0),
    ];
    if (this.upper.add(saw, n, now.upper, now.cutUpper, now.rate, now.wobble * 0.5)) on[6] = true;
    if (this.overhead.add(engine2, n, now.line, 0.34)) on[3] = true;
    if (this.rolls.add(edger, n, now.line * 0.7, 0.09)) on[9] = true;
    for (let k = this.sounding.length - 1; k >= 0; k--) {
      const blow = this.sounding[k], i = outputs.indexOf(blow.where);
      on[i] = true;
      if (!blow.add(out[i], n)) { blow.on = false; this.sounding.splice(k, 1); }
    }
    // Whatever happens, no sample passes full scale.
    for (let k = 0; k < out.length; k++) if (on[k]) for (let i = 0, x = out[k]; i < n; i++) x[i] = tanh(x[i]);
  }
}
worklet("mill-voice", (rate, options) => new MillVoice(rate, options));
