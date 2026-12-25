import { clamp } from "../maths.js";
import { Band, Ring, Source, TAU, admit, settleAll, worklet } from "../machinery/voiceParts.js";
// The voice of the power house, sample by sample, in the way of mill/millVoice.js. Every
// sound starts from what the machines do: the click of the trip from the angle of the crank
// and the cut-off, the slap of a lacing from the length of its belt, the note of a dynamo
// from the bars of its commutator. Nothing here is a recording. How loud each part is, and
// the notes of the bells, are estimates. Each output belongs to one group of machines, and
// a group that stands still costs nothing.
const { sin, cos, exp, abs, min, max, tanh, floor, acos, PI } = Math;

export const outputs = ["exhaust", "vent", "north", "south", "shaft", "dynamosN", "dynamosS", "board", "boilers", "stoker", "pumps", "firepump", "barn", "cars"];

// Metres of the belts, two straight runs and the wraps, and what one turn of the smaller
// pulley sends round. The measures are those of powerPlan.js.
const loop = (apart, a, b) => 2 * apart + PI * (a + b) + (a - b) ** 2 / apart;
export const belts = {
  engine: { long: loop(7.9, 1.52, 0.62), shaft: TAU * 0.62 }, // metres for one turn of the line shaft
  dynamo: { long: loop(4.15, 0.72, 0.19), armature: TAU * 0.19 }, // for one turn of the armature
};
export const BARS = 60; // of a commutator, as powerDynamos.js draws it, and four poles round it: ours
const POLES = 4, USUAL = 15.5; // turns a second of an armature at its work

// What the voice has to know. Engines, shafts and armatures are told in turns a second,
// pumps in double strokes. The rest runs from 0 to 1, if nothing else is said.
const machine = { theta: 0, turns: 0, beat: 0, chest: 0, cut: 0.3, trips: 0, cocks: 0, knock: 0, dry: 0, head: 0, wrist: 0, bar: 0 };
const generator = { spin: 0, load: 0, volts: 0, spark: 0, motoring: 0, rub: 0, burn: 0, share: 0 };
export const still = () => {
  const state = {
    heater: 0, line: 0, line2: 0, slip: 0, slip2: 0, clutch: 0, dry: 0, // the shaft, north and south half
    buzz: 0, arc: 0, // the switchboard
    glow: 0, door: 0, draft: 0, simmer: 0, crown: 0, safety: 0, blow: 0,
    pump1: 0, pump2: 0, pump3: 0, phase1: 0, phase2: 0, phase3: 0, gasp1: 0, gasp2: 0, gasp3: 0, hose: 0,
    ringing: 0, car: 0, pull: 0, doors: 0, // the speed of a car in metres a second, and of the doors
  };
  for (const side of ["N", "S"]) for (const key in machine) state[key + side] = machine[key];
  for (let n = 1; n <= 6; n++) for (const key in generator) state[key + n] = generator[key];
  return state;
};
const names = Object.keys(still());
const direct = new Set(["thetaN", "thetaS", "wristN", "wristS", "phase1", "phase2", "phase3"]);

// The turning of a shaft between two messages. It is pulled gently to the true angle.
class Shaft {
  constructor() { this.theta = this.turns = this.aim = this.rate = 0; this.angles = new Float64Array(128); }
  join(theta, turns) { this.theta = this.aim = theta; this.turns = this.rate = turns; }
  tell(theta, turns) { this.aim = theta; this.rate = turns; }
  run(n, dt) {
    if (this.angles.length < n) this.angles = new Float64Array(n);
    let off = (this.aim - this.theta) % TAU;
    if (off > PI) off -= TAU;
    if (off < -PI) off += TAU;
    const chase = abs(this.rate) > 0.02 ? clamp(off, -0.6, 0.6) * 2 : 0;
    for (let i = 0; i < n; i++) {
      this.turns += (this.rate - this.turns) * dt * 24;
      this.angles[i] = this.theta += (this.turns * TAU + chase) * dt;
    }
    this.aim += this.rate * TAU * dt * n;
    if (abs(this.turns) < 1e-5) this.turns = 0;
  }
}

// The spent steam of one engine at the top of the pipe. A Corliss engine cuts off early, so
// little pressure is left when the exhaust opens: she breathes, where a sawmill barks. The
// heater takes more of the edge away.
class Breath extends Source {
  constructor(rate, seed, pitch, uneven) {
    super(rate, seed);
    this.pipe = [[84 * pitch, 1.2, 2.2], [171 * pitch, 1.3, 1.7], [333 * pitch, 0.9, 1], [820, 0.7, 0.42]].map(([f, q, level]) => [new Band(rate, f, q), level]);
    this.dull = new Band(rate, 1300, 0.6);
    this.uneven = uneven;
    this.env = this.puff = 0;
    this.age = 9;
  }
  add(out, n, shaft, beat, heater) {
    const { angles, turns } = shaft, dt = 1 / this.rate, half = (x) => floor(x / PI + 0.05);
    if (this.last === undefined || turns === 0) this.last = half(angles[0]);
    if (this.puff === 0 && half(angles[n - 1]) === this.last) return;
    const speed = abs(turns), soft = 1 - 0.5 * heater;
    this.dull.tune(1500 - 800 * heater);
    for (let i = 0; i < n; i++) {
      const white = this.noise(), now = half(angles[i]);
      if (now !== this.last) {
        this.last = now;
        if (beat > 0.01 && speed > 0.01) { this.puff = beat ** 0.7 * (now % 2 ? this.uneven : 1) * (0.94 + 0.06 * white); this.age = 0; }
      }
      this.age += dt;
      const t = this.age * speed * 2;
      const flow = this.puff * (1 - exp(-this.age * (30 + 40 * speed))) * (exp(-this.age * (3.8 + 3 * speed)) + (t < 1 ? 0.35 * sin(PI * t) : 0));
      this.env += (flow - this.env) * dt * 300;
      const pink = this.soft = (this.soft ?? 0) * 0.94 + white * 0.24, air = (pink + 0.12 * white) * this.env;
      let sum = 0;
      for (let k = 0; k < this.pipe.length; k++) sum += this.pipe[k][0].run(air) * this.pipe[k][1];
      this.dull.run(sum);
      out[i] += this.dull.low * soft;
    }
    if (this.age > 1.5 && this.env < 1e-5) this.puff = this.env = 0;
    return true;
  }
}

// Steam that gets away high up or outside: a safety valve, and the blow-off with its water.
class Vent extends Source {
  constructor(rate, seed) {
    super(rate, seed);
    this.valve = [new Band(rate, 640, 0.5), new Band(rate, 2100, 0.6)];
    this.water = [new Band(rate, 130, 0.7), new Band(rate, 470, 0.6)];
  }
  add(out, n, safety, blow) {
    if (safety < 0.003 && blow < 0.003) return;
    const dt = 1 / this.rate;
    for (let i = 0; i < n; i++) {
      this.time += dt;
      const white = this.noise(), pink = this.soft = (this.soft ?? 0) * 0.95 + white * 0.2;
      let g = 0;
      if (safety > 0.003) g += (this.valve[0].run(white) * 0.65 + this.valve[1].run(white) * 0.6) * safety * (0.93 + 0.07 * sin(this.time * TAU * 21));
      // It goes in lumps, for it is half water.
      if (blow > 0.003) {
        this.lump = (this.lump ?? 0) + (this.noise() * 9 - (this.lump ?? 0)) * dt * 45;
        g += (this.water[0].run(pink) * 2 + this.water[1].run(pink) * 1.3 + 0.1 * white) * 0.6 * blow * clamp(0.75 + this.lump, 0.3, 1.3);
      }
      out[i] += g;
    }
    return true;
  }
}

// One Corliss engine. The governor trips the steam valve somewhere on the stroke, and the
// dash pot pulls it shut: a click and a soft thud, twice in a turn.
class Corliss extends Source {
  constructor(rate, seed, where, pitch) {
    super(rate, seed);
    this.where = where;
    this.hiss = new Band(rate, 1300 * pitch, 0.8);
    this.breath = [new Band(rate, 118 * pitch, 0.9), new Band(rate, 310 * pitch, 0.7)];
    this.rumble = [new Band(rate, 62 * pitch, 0.9), new Band(rate, 205 * pitch, 0.7)];
    this.cocks = [new Band(rate, 2500 * pitch, 0.6), new Band(rate, 5400, 0.7)];
    this.wind = new Band(rate, 500, 5);
    this.chirp = new Band(rate, 1610 * pitch, 18);
    this.pitch = pitch;
    this.puff = this.whine = this.lever = 0;
    this.since = 9;
  }
  add(out, n, shaft, voice, now, side) {
    const get = (key) => now[key + side], { angles, turns } = shaft, speed = abs(turns), dt = 1 / this.rate, { where } = this;
    const beat = get("beat"), chest = get("chest"), cut = get("cut"), cocks = get("cocks"), knock = get("knock"), dry = get("dry"), head = get("head"), wrist = get("wrist"), bar = get("bar"), trips = get("trips") > 0.5 && cut < 0.62;
    const tooth = floor(wrist * 5);
    if (this.tooth !== undefined && tooth !== this.tooth) {
      // The plate and its four rods have play in every pin.
      voice.hit("arm", 0.2 + 0.05 * this.noise(), where);
      voice.hit("arm", 0.12, where, 0.035);
      if (chest > 0.05) this.puff = max(this.puff, 0.25 * chest);
    }
    this.tooth = tooth;
    if (speed < 0.002 && cocks * chest < 0.01 && head * chest < 0.01 && bar < 0.05 && this.puff < 1e-4 && chest < 0.02) { this.half = undefined; return; }
    const fall = acos(1 - 2 * clamp(cut, 0.02, 0.98)) / PI, half = (x) => floor(x / PI + 0.05), catches = (x) => floor(x / PI - fall);
    if (this.half === undefined) { this.half = half(angles[0]); this.caught = catches(angles[0]); }
    const pace = min(1, speed * 1.1), jets = cocks * max(0, chest) ** 0.6, rub = clamp(dry * 1.6 - 0.5) * min(1, speed * 3), race = clamp((speed - 1.95) / 1.2);
    this.wind.tune(230 * this.pitch * speed + 60);
    for (let i = 0; i < n; i++) {
      const white = this.noise(), x = angles[i], h = half(x), c = catches(x);
      this.since += dt;
      if (h !== this.half) {
        this.half = h;
        if (speed > 0.01) {
          const r = 0.85 + 0.15 * white;
          voice.hit("rod", (0.02 + 0.05 * chest + 0.24 * dry) * pace * r, where);
          if (knock > 0.05) voice.hit("water", knock * (0.42 + 0.1 * white), where);
          // The exhaust valve swings open with the plate.
          voice.hit("arm", 0.05 * pace * r, where, 0.03);
          this.puff = max(this.puff, beat);
        }
      }
      if (c !== this.caught) {
        this.caught = c;
        // While the governor feels for its place the cut-off moves too, so one trip in half a turn.
        if (trips && speed > 0.05 && this.since > 0.3 / speed) {
          this.since = 0;
          const r = 0.9 + 0.1 * white, late = 0.05;
          voice.hit("trip", 0.24 * r * (0.6 + 0.4 * pace), where);
          voice.hit("pot", 0.3 * r * (c % 2 ? 0.86 : 1), where, late);
        }
      }
      const pink = this.soft = (this.soft ?? 0) * 0.94 + white * 0.22;
      let g = this.hiss.run(white * admit(x, cut) * chest * (0.15 + 0.85 * min(1, speed * 2))) * 0.045;
      const turn = pink * pace * (0.82 + 0.18 * sin(x));
      g += this.rumble[0].run(turn) * 0.34 + this.rumble[1].run(turn) * 0.13;
      if (this.puff > 1e-4) {
        const air = pink * this.puff;
        g += (this.breath[0].run(air) * 0.8 + this.breath[1].run(air) * 0.45) * 0.55;
        this.puff *= 1 - dt * (3 + 4.5 * speed);
      }
      // The arms of the wheel howl in the air, and the gears of the governor with them.
      if (race > 0.001) {
        this.whine = (this.whine + 170 * this.pitch * speed * dt) % 1;
        const w = this.whine * TAU;
        g += (this.wind.run(pink) * 1.6 + 0.1 * sin(w) + 0.05 * sin(2 * w + sin(x))) * race * (0.8 + 0.2 * sin(3 * x));
      }
      if (jets > 0.005) {
        const jet = jets * (0.25 + 0.75 * (0.55 * admit(x, cut) + 0.45 * admit(x + PI, cut)));
        g += (this.cocks[0].run(white * jet) * 0.9 + this.cocks[1].run(white * jet) * 0.6) * 0.24;
      }
      if (head * chest > 0.01) g += (pink + 0.4 * white) * head * chest * 0.6;
      if (rub > 0.001) g += this.chirp.run(white * rub * max(0, sin(x + 1)) ** 4) * 3;
      out[i] += g;
    }
    if (bar > 0.05 && (this.lever += n * dt * 1.9) > 1) { this.lever -= 1; voice.hit("rod", 0.3, where); voice.hit("tick", 0.4, where, 0.16); }
    return true;
  }
}

// The two halves of the line shaft, the wide belts from the engines, the clutches and the
// bearings. Slip is a cry that depends on nothing but slip.
class Line extends Source {
  constructor(rate, seed) {
    super(rate, seed);
    this.air = [new Band(rate, 150, 0.7), new Band(rate, 430, 0.7), new Band(rate, 980, 0.8)];
    this.bark = [new Band(rate, 690, 22), new Band(rate, 1040, 16)];
    this.lining = [new Band(rate, 540, 3), new Band(rate, 1900, 2)];
    this.chirp = new Band(rate, 1870, 20);
    this.belts = [{ way: 0.4, shaft: 0 }, { way: 3.1, shaft: 0.37 }];
  }
  add(out, n, { line, line2, slip, slip2, clutch, dry }, voice) {
    const dt = 1 / this.rate, a = abs(line), b = abs(line2), fast = max(a, b), cry = max(slip * min(1, a + 0.4), slip2 * min(1, b + 0.4));
    if (fast < 0.004 && clutch < 0.01 && cry < 0.01) return;
    const { engine } = belts;
    [a, b].forEach((turns, k) => {
      const belt = this.belts[k], ahead = floor(belt.way / engine.long), over = floor((belt.way + 0.42 * engine.long) / engine.long);
      belt.way += turns * engine.shaft * n * dt;
      // The joint is laced with rawhide. It slaps on the small pulley, and later on the wheel.
      const hard = 0.5 * min(1, turns / 3) * (0.9 + 0.1 * this.noise());
      if (floor(belt.way / engine.long) !== ahead) voice.hit("slap", hard, "shaft");
      if (floor((belt.way + 0.42 * engine.long) / engine.long) !== over) voice.hit("slap", 0.6 * hard, k ? "south" : "north");
      if (belt.way > 1e4) belt.way %= engine.long;
    });
    const pace = (min(1.4, a / 4) + min(1.4, b / 4)) / 2, rub = clamp(dry * 1.6 - 0.5) * min(1, fast);
    this.wander = (this.wander ?? 0) + (this.noise() - (this.wander ?? 0)) * 0.03;
    this.bark[0].tune(690 * (1 + 0.5 * this.wander));
    for (let i = 0; i < n; i++) {
      const white = this.noise(), pink = this.soft = (this.soft ?? 0) * 0.93 + white * 0.24;
      for (let k = 0; k < 2; k++) this.belts[k].shaft = (this.belts[k].shaft + (k ? b : a) * dt) % 1;
      const u = sin(this.belts[0].shaft * TAU), v = sin(this.belts[1].shaft * TAU), wind = pink * pace * (1 + 0.16 * u + 0.14 * v);
      let g = (this.air[0].run(wind) * 0.6 + this.air[1].run(wind) * 0.42 + this.air[2].run(wind) * 0.12) * 0.62;
      if (cry > 0.005) g += (this.bark[0].run(pink * cry) * 4.6 + this.bark[1].run(white * cry) * 1.3) * (0.75 + 0.25 * u);
      // Maple blocks on iron. They chatter, till they hold.
      if (clutch > 0.005) { const grip = clutch * (0.6 + 0.4 * sin(this.belts[0].shaft * TAU * 6 + 9 * this.wander)); g += (this.lining[0].run(pink * grip) * 1.4 + this.lining[1].run(white * grip) * 0.3); }
      if (rub > 0.001) g += this.chirp.run(white * rub * max(0, u) ** 4) * 5;
      out[i] += g;
    }
    return true;
  }
}

// One dynamo. The bars that pass under the brushes make its note, the iron hums with the
// load, and the belt whirrs over the small pulley.
class Dynamo extends Source {
  constructor(rate, k) {
    super(rate, 211 + 17 * k);
    this.where = k < 3 ? "dynamosN" : "dynamosS";
    // No two belts creep alike, so the notes of the six lie a hair apart and beat.
    this.creep = 1 - 0.0013 * ((k * 5) % 6);
    this.gauze = new Band(rate, 2900 + 130 * k, 0.8);
    this.whirr = [new Band(rate, 260 + 9 * k, 0.7), new Band(rate, 900, 0.8)];
    this.arc = new Band(rate, 3900, 0.6);
    this.chirp = new Band(rate, 2050 + 70 * k, 20);
    this.bar = this.turn = 0.17 * k;
    this.way = 1.9 * k;
    this.spit = this.wander = 0;
  }
  add(out, n, now, k, voice) {
    const turns = abs(now["spin" + k]) * this.creep, share = now["share" + k], burn = now["burn" + k], dt = 1 / this.rate;
    if ((turns < 0.02 && burn < 0.01) || share < 0.003) return;
    const load = now["load" + k], volts = now["volts" + k], spark = now["spark" + k], groan = now["motoring" + k], pace = min(1.5, turns / USUAL), rub = clamp(now["rub" + k] * 1.6 - 0.5) * min(1, pace * 2);
    const { dynamo } = belts, was = floor(this.way / dynamo.long);
    this.way += turns * dynamo.armature * n * dt;
    if (floor(this.way / dynamo.long) !== was) voice.hit("lace", 0.26 * share * min(1, pace) * (0.9 + 0.1 * this.noise()), this.where);
    if (this.way > 1e4) this.way %= dynamo.long;
    this.wander += (this.noise() - this.wander) * 0.03;
    const hum = share * pace * (0.25 + 0.75 * load) * (0.3 + 0.7 * volts), brush = share * pace * 0.05 * (0.5 + 0.5 * load), wind = share * pace ** 1.5;
    for (let i = 0; i < n; i++) {
      const white = this.noise(), pink = this.soft = (this.soft ?? 0) * 0.9 + white * 0.28;
      this.turn = (this.turn + turns * dt) % 1;
      this.bar = (this.bar + turns * BARS * dt) % 1;
      const round = sin(this.turn * TAU), p = this.bar * TAU, s = sin(p), c = cos(p), s2 = 2 * s * c;
      const bars = s + 0.42 * s2 + 0.2 * (s2 * c + (c * c - s * s) * s);
      let g = bars * share * pace * (0.02 + 0.045 * load) * (1 + 0.12 * round);
      if (hum > 0.002) { const w = this.turn * TAU * POLES, m = sin(w); g += (0.05 * m + 0.07 * sin(2 * w + 0.4 * m) + 0.04 * sin(6 * w + 0.3 * round)) * hum; }
      g += this.gauze.run(white * (0.7 + 0.3 * s)) * brush;
      const air = pink * wind * (1 + 0.1 * round);
      g += this.whirr[0].run(air) * 0.11 + this.whirr[1].run(air) * 0.045;
      if (spark > 0.01 || this.spit > 1e-3) {
        // It spits as the worst bars come round.
        if (this.noise() > 1 - 0.0035 * spark * (1 + round)) this.spit = (0.4 + 0.6 * abs(white)) * share;
        g += this.arc.run(white) * (this.spit * 0.85 + 0.09 * spark * share * (s > 0.6));
        this.spit *= 1 - dt * 260;
      }
      if (groan > 0.01) { const w = this.turn * TAU * 2; g += (sin(w + 1.4 * sin(w * 0.5)) * 0.22 + this.whirr[0].run(pink * (1 + sin(w))) * 0.3) * groan * share * (0.7 + 3 * this.wander); }
      if (rub > 0.001) g += this.chirp.run(white * rub * max(0, round) ** 4) * 4 * share;
      if (burn > 0.01) { if (this.noise() > 1 - 0.0016 * burn) this.spit = 0.5 * share; g += (this.arc.run(white) * this.spit + pink * 0.05 * share) * burn; this.spit *= 1 - dt * 180; }
      out[i] += g;
    }
    return true;
  }
}

// Marble, copper and the current that goes through them. An arc roars till the horns break it.
class Board extends Source {
  constructor(rate, seed) {
    super(rate, seed);
    this.flame = [new Band(rate, 310, 0.6), new Band(rate, 1900, 0.5)];
    this.a = this.b = 0;
  }
  add(out, n, buzz, arc) {
    if (buzz < 0.003 && arc < 0.003) return;
    const dt = 1 / this.rate;
    for (let i = 0; i < n; i++) {
      const white = this.noise();
      this.a = (this.a + 62 * dt) % 1;
      this.b = (this.b + USUAL * BARS * dt) % 1;
      const s = sin(this.a * TAU);
      let g = (0.05 * s + 0.07 * sin(this.a * TAU * 4 + s) + 0.024 * sin(this.b * TAU) + 0.014 * white) * buzz;
      if (arc > 0.003) { const pink = this.soft = (this.soft ?? 0) * 0.95 + white * 0.2; g += (this.flame[0].run(pink) * 1.2 + this.flame[1].run(white) * 0.5) * arc * (0.7 + 0.3 * sin(this.a * TAU * 2 + 5 * pink)); }
      out[i] += g;
    }
    return true;
  }
}

// The fires under five boilers, the draught to the chimneys, and the water that simmers.
class Furnaces extends Source {
  constructor(rate, seed) {
    super(rate, seed);
    this.fire = [new Band(rate, 74, 0.7), new Band(rate, 210, 0.6)];
    this.flue = new Band(rate, 390, 0.8);
    this.hush = new Band(rate, 4300, 0.7);
    this.snap = this.wander = 0;
  }
  add(out, n, { glow, door, draft, simmer, crown }) {
    if (glow < 0.004 && simmer < 0.004 && crown < 0.01) return;
    const dt = 1 / this.rate;
    this.wander += (this.noise() - this.wander) * 0.02;
    const roar = glow * (0.16 + 0.6 * door + 0.3 * draft) * (0.9 + 1.6 * this.wander), pull = draft * glow * 0.16 * (1 + 2 * this.wander), open = 0.1 + 0.9 * door;
    for (let i = 0; i < n; i++) {
      const white = this.noise(), pink = this.soft = (this.soft ?? 0) * 0.95 + white * 0.2;
      let g = (this.fire[0].run(pink) * 1.5 + this.fire[1].run(pink) * 0.7) * roar + this.flue.run(pink) * pull;
      if (this.noise() > 1 - 0.0006 * glow) this.snap = (0.5 + 0.5 * white) * open;
      if (this.snap > 0.001) { g += white * this.snap * 0.24; this.snap *= 1 - dt * 420; }
      g += this.hush.run(white) * 0.008 * simmer;
      if (crown > 0.01) g += (pink * 1.1 + 0.3 * white) * crown * 0.75;
      out[i] += g;
    }
    return true;
  }
}

// A duplex pump: two pistons, each of which works the valve of the other, a quarter turn
// apart. So there are four clacks to a double stroke, and never a dead centre.
class Duplex extends Source {
  constructor(rate, seed, where, size, side = 1) {
    super(rate, seed);
    Object.assign(this, { where, size, side });
    this.wheeze = new Band(rate, 760 / size, 0.8);
    this.gush = new Band(rate, 310 / size, 0.9);
    this.puff = this.flow = 0;
  }
  add(out, n, shaft, strokes, gasp, voice) {
    const quarter = (x) => floor(x / (PI / 2)), { angles } = shaft, { where, size } = this, dt = 1 / this.rate;
    if (strokes < 0.01 && this.puff < 1e-4) { this.last = undefined; return; }
    this.last ??= quarter(angles[0]);
    for (let i = 0; i < n; i++) {
      const white = this.noise(), now = quarter(angles[i]);
      if (now !== this.last) {
        this.last = now;
        if (strokes > 0.01) {
          const r = 0.88 + 0.12 * white, own = now % 2 ? 0.82 : 1;
          voice.hit("clack", 0.2 * r * own * size * this.side, where);
          voice.hit("clack", 0.1 * r * size * this.side, where, 0.045); // the water valves drop on their seats
          voice.hit(gasp > 0.5 ? "clank" : "knock", (gasp > 0.5 ? 0.12 : 0.08) * size * size, where);
          this.puff = 1;
        }
      }
      const pink = this.soft = (this.soft ?? 0) * 0.94 + white * 0.22;
      let g = 0;
      if (this.puff > 1e-4) { g += (this.wheeze.run(white * this.puff) * 0.12 + this.gush.run(pink * this.puff) * (0.24 - 0.2 * gasp)) * size; this.puff *= 1 - dt * (5 + 5 * strokes); }
      out[i] += g;
    }
    return true;
  }
}
class Jet extends Source {
  constructor(rate, seed) { super(rate, seed); this.water = [new Band(rate, 1500, 0.5), new Band(rate, 420, 0.7)]; }
  add(out, n, hose) {
    if (hose < 0.003) return;
    for (let i = 0; i < n; i++) { const white = this.noise(), pink = this.soft = (this.soft ?? 0) * 0.93 + white * 0.24; out[i] += (this.water[0].run(white) * 0.32 + this.water[1].run(pink) * 0.5) * hose; }
    return true;
  }
}

// The telephone has two small bells and a clapper between them. Somebody turns the crank of
// a magneto at the other end, a second and a half at a time.
class Telephone extends Source {
  constructor(rate, seed) {
    super(rate, seed);
    this.bells = [2210, 2620].map((f) => new Ring(rate, [[f, 0.3, 0.7], [f * 2.63, 0.13, 0.4], [f * 4.9, 0.05, 0.2]]));
    this.crank = this.clapper = 0;
  }
  add(out, n, ringing) {
    const dt = 1 / this.rate, [a, b] = this.bells;
    if (ringing < 0.5) { this.crank = 0; if (!a.left && !b.left) return; }
    else {
      this.crank = (this.crank + n * dt) % 3.4;
      if (this.crank < 1.5) {
        const was = floor(this.clapper);
        this.clapper += n * dt * 31 * min(1, 0.6 + this.crank);
        if (floor(this.clapper) !== was) this.bells[floor(this.clapper) % 2].hit(0.34 * (0.9 + 0.1 * this.noise()));
      }
    }
    for (let i = 0; i < n; i++) out[i] += a.run() + b.run();
    return true;
  }
}

const JOINT = 9.14, WHEEL = 0.38, GEARS = 12; // as in streetcars/electricVoice.js
// A car that rolls through the house on its motors, and the big doors on their rollers.
class Barn extends Source {
  constructor(rate, seed) {
    super(rate, seed);
    this.case = [new Band(rate, 240, 1.6), new Band(rate, 610, 2), new Band(rate, 1420, 2.2)];
    this.roll = [new Band(rate, 88, 0.8), new Band(rate, 320, 0.7)];
    this.wheels = [new Band(rate, 170, 0.9), new Band(rate, 730, 1.2)];
    this.metres = this.speed = this.teeth = this.whine = this.track = this.push = 0;
  }
  add(out, n, car, pull, doors, voice) {
    const dt = 1 / this.rate;
    if (car < 0.01 && this.speed < 0.01 && doors < 0.005 && this.push < 0.005) { this.speed = this.push = 0; return; }
    const joint = [0.9, -0.9].map((x) => floor((this.metres + x) / JOINT)), roller = floor(this.track / 0.31);
    for (let i = 0; i < n; i++) {
      const white = this.noise(), pink = this.soft = (this.soft ?? 0) * 0.95 + white * 0.2;
      this.speed += (car - this.speed) * dt * 12;
      this.push += (doors - this.push) * dt * 14;
      let g = 0;
      const v = this.speed;
      if (v > 0.01) {
        const turn = v / (TAU * WHEEL), run = min(1, v * 0.7), load = 0.25 + 0.75 * pull;
        this.teeth = (this.teeth + turn * GEARS * 14 * dt) % 1;
        this.whine = (this.whine + turn * GEARS * 47 * dt) % 1;
        const w = this.teeth * TAU, tooth = (sin(w) + 0.55 * sin(2 * w + 0.7) + 0.3 * sin(3 * w + 1.9)) * load * run * (1 + 0.6 * pink);
        g += tooth * 0.07 + this.case[0].run(tooth) * 0.28 + this.case[1].run(tooth) * 0.32 + this.case[2].run(tooth) * 0.2 + sin(this.whine * TAU) * 0.04 * pull * run;
        const rumble = pink * min(1, v * 0.4);
        g += this.roll[0].run(rumble) * 0.9 + this.roll[1].run(rumble) * 0.5;
      }
      if (this.push > 0.005) { const rumble = pink * min(1.2, this.push * 2.4); g += this.wheels[0].run(rumble) * 0.8 + this.wheels[1].run(rumble) * 0.3; }
      this.metres += v * dt;
      this.track += this.push * dt * 4;
      out[i] += g;
    }
    [0.9, -0.9].forEach((x, k) => { if (floor((this.metres + x) / JOINT) !== joint[k]) voice.hit("rail", 0.12 + 0.12 * min(2, this.speed), "cars"); });
    if (floor(this.track / 0.31) !== roller) voice.hit("wood", 0.07 + 0.05 * abs(this.noise()), "cars");
    return true;
  }
}

// The blows. Partials as frequency, decay and level, then a burst of noise as
// frequency, sharpness, decay, level and how long it takes to come.
const kinds = {
  trip: [[[1240, 0.012, 0.7], [2380, 0.01, 0.6], [3900, 0.007, 0.35]]],
  pot: [[[71, 0.05, 1.1], [138, 0.04, 0.8], [262, 0.02, 0.3]], [340, 0.6, 0.035, 0.7, 0.004]],
  arm: [[[540, 0.02, 0.7], [1180, 0.018, 0.6], [2310, 0.012, 0.35]]],
  rod: [[[214, 0.06, 0.9], [492, 0.05, 0.8], [1090, 0.035, 0.5], [1970, 0.025, 0.25]]],
  water: [[[78, 0.07, 1.3], [203, 0.05, 1], [610, 0.035, 0.6], [1480, 0.02, 0.3]], [900, 0.6, 0.02, 0.4]],
  tick: [[[1480, 0.013, 0.8], [2890, 0.01, 0.6], [4550, 0.007, 0.3]]],
  slap: [[[112, 0.03, 0.7], [240, 0.02, 0.5]], [560, 0.6, 0.015, 0.9]],
  lace: [[[205, 0.018, 0.5]], [980, 0.6, 0.009, 0.8]],
  clack: [[[830, 0.018, 0.7], [1710, 0.014, 0.6], [2960, 0.009, 0.3]]],
  clank: [[[262, 0.05, 0.8], [598, 0.07, 0.8], [1130, 0.05, 0.6], [1990, 0.05, 0.4]]],
  knock: [[[64, 0.05, 1], [131, 0.04, 0.7]]],
  iron: [[[163, 0.09, 1], [402, 0.14, 0.8], [911, 0.1, 0.55], [1523, 0.08, 0.3], [2741, 0.04, 0.2]]],
  copper: [[[1050, 0.02, 0.8], [2470, 0.03, 0.5], [3820, 0.014, 0.4]], [2600, 0.8, 0.01, 0.5]],
  thud: [[[52, 0.12, 1.2], [87, 0.1, 1], [148, 0.07, 0.7], [262, 0.045, 0.45], [505, 0.025, 0.2]], [420, 0.6, 0.05, 0.5]],
  wood: [[[186, 0.05, 0.9], [341, 0.04, 0.8], [655, 0.028, 0.6], [1180, 0.018, 0.4], [2050, 0.011, 0.25]], [1500, 0.7, 0.012, 0.6]],
  rail: [[[176, 0.035, 1], [434, 0.026, 0.8], [960, 0.02, 0.5], [2100, 0.011, 0.25]]],
  scoop: [[[310, 0.04, 0.12], [870, 0.05, 0.1]], [1900, 0.6, 0.13, 1.1, 0.05]],
  lumps: [[[120, 0.04, 0.3]], [640, 0.5, 0.17, 1.4, 0.02]],
  scrape: [[[420, 0.02, 0.1], [1130, 0.12, 0.06]], [1450, 0.9, 0.22, 0.9, 0.08]],
  rasp: [[[90, 0.02, 0.05]], [3600, 0.8, 0.16, 0.6, 0.05]],
  steam: [[[90, 0.03, 0.1]], [1300, 0.5, 0.5, 0.9, 0.01]],
  sigh: [[[70, 0.03, 0.05]], [520, 0.6, 0.28, 0.6, 0.06]],
  crack: [[[2100, 0.004, 1.2], [5200, 0.003, 1], [310, 0.02, 0.8]], [2500, 0.4, 0.03, 2.4, 0.0006]],
  tear: [[[95, 0.1, 1]], [500, 0.5, 0.45, 3, 0.004]],
  boom: [[[31, 0.35, 1.6], [47, 0.28, 1.3], [83, 0.16, 0.9]], [170, 0.5, 0.6, 2.6, 0.006]],
  bronze: [[[388, 1.25, 0.8], [394, 1.05, 0.4], [905, 0.8, 0.6], [1570, 0.42, 0.4], [2380, 0.2, 0.22], [3350, 0.09, 0.14]]],
  drop: [[[1650, 0.03, 0.3], [2240, 0.022, 0.2]]],
};
class Blow extends Source {
  constructor(rate, [partials, noise], seed) {
    super(rate, seed);
    this.ring = new Ring(rate, partials);
    this.burst = this.swell = 0;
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
  // At the fires.
  door: ["stoker", [["iron", 0.7], ["clank", 0.4, 0.02], ["iron", 0.2, 0.11]]],
  latch: ["stoker", [["tick", 0.45], ["arm", 0.3, 0.03]]],
  shovel: ["stoker", [["scoop", 0.8], ["clank", 0.12, 0.05], ["lumps", 0.8, 0.62], ["iron", 0.12, 0.64], ["tick", 0.2, 0.9]]],
  slice: ["stoker", [["clank", 0.4], ["scrape", 0.7, 0.05], ["scrape", 0.8, 0.5], ["clank", 0.3, 0.78], ["scrape", 0.6, 1], ["lumps", 0.4, 1.1], ["iron", 0.3, 1.5]]],
  damper: ["stoker", [["clank", 0.4], ["iron", 0.35, 0.2]]],
  // The slug of water runs along the main and meets the elbow.
  hammer: ["boilers", [["boom", 0.35], ["iron", 1.2], ["water", 1.1], ["iron", 0.7, 0.19], ["water", 0.6, 0.2], ["iron", 0.35, 0.43]]],
  rush: ["boilers", [["steam", 0.5], ["sigh", 0.7, 0.12]]],
  lift: ["vent", [["crack", 0.3], ["steam", 0.8]]], seat: ["vent", [["arm", 0.5]]],
  // At the engines and the pumps.
  valve: ["north", [["tick", 0.35], ["arm", 0.12, 0.05]]], cock: ["north", [["tick", 0.5], ["steam", 0.05, 0.02]]],
  hook: ["north", [["clank", 0.5], ["rod", 0.4, 0.01], ["tick", 0.3, 0.06]]], unhook: ["north", [["tick", 0.5], ["clank", 0.25, 0.08]]],
  belt: ["north", [["slap", 0.7], ["slap", 0.45, 0.13], ["rasp", 0.3, 0.05]]],
  oil: ["north", [["drop", 0.5], ["sigh", 0.08, 0.05], ["drop", 0.4, 0.5], ["drop", 0.35, 0.95], ["tick", 0.2, 1.3]]],
  card: ["north", [["tick", 0.5], ["rasp", 0.25, 0.15], ["rasp", 0.25, 0.45], ["rasp", 0.25, 0.75], ["tick", 0.4, 1.1]]],
  bar: ["north", [["rod", 0.5], ["tick", 0.4, 0.15]]], water: ["north", [["water", 1]]],
  gulp: ["pumps", [["knock", 1], ["sigh", 0.7, 0.05], ["clack", 0.4, 0.12]]],
  // At the shaft.
  clutch: ["shaft", [["wood", 0.4], ["rasp", 0.3, 0.02], ["clank", 0.25, 0.06]]], coupling: ["shaft", [["iron", 0.9], ["thud", 0.5, 0.01], ["clank", 0.4, 0.12]]],
  // The jaws meet at unlike speeds and are thrown back.
  clash: ["shaft", [["iron", 1.5], ["clank", 1.2, 0.01], ["iron", 1.1, 0.07], ["clank", 0.9, 0.13], ["iron", 0.6, 0.21], ["thud", 0.8, 0.02]]],
  dress: ["shaft", [["rasp", 0.7], ["rasp", 0.6, 0.4], ["rasp", 0.6, 0.8]]],
  clank: ["shaft", [["clank", 0.7], ["iron", 0.2, 0.01]]],
  // At the dynamos and the switchboard.
  sand: ["dynamosN", [["rasp", 0.7], ["rasp", 0.6, 0.35], ["rasp", 0.7, 0.7], ["rasp", 0.5, 1.05]]], flash: ["dynamosN", [["copper", 0.4], ["crack", 0.16, 0.02], ["knock", 0.7, 0.05]]],
  rocker: ["dynamosN", [["tick", 0.4], ["wood", 0.12]]], ring: ["dynamosN", [["crack", 0.7], ["tear", 0.35, 0.01], ["crack", 0.4, 0.09]]],
  knife: ["board", [["copper", 0.7], ["wood", 0.35, 0.004]]], switch: ["board", [["tick", 0.6], ["copper", 0.15]]], dial: ["board", [["tick", 0.35]]],
  breaker: ["board", [["crack", 1], ["iron", 0.6, 0.003], ["wood", 0.7, 0.012], ["tear", 0.3, 0.004]]], spark: ["board", [["crack", 0.35]]], surge: ["board", [["knock", 0.8], ["crack", 0.25]]],
  // In the car house.
  gong: ["barn", [["bronze", 0.85], ["tick", 0.12]]], answer: ["barn", [["tick", 0.7], ["wood", 0.25, 0.01], ["tick", 0.4, 0.14]]], chalk: ["barn", [["tick", 0.2], ["rasp", 0.12, 0.05], ["tick", 0.15, 0.22]]],
  bell: ["cars", [["bronze", 0.4], ["bronze", 0.35, 0.34]]], start: ["cars", [["tick", 0.6], ["clank", 0.3, 0.05], ["knock", 0.6, 0.08]]], bolt: ["cars", [["iron", 0.5], ["wood", 0.6, 0.02]]], shut: ["cars", [["thud", 0.8], ["wood", 0.7, 0.01], ["clank", 0.3, 0.05]]],
  // What breaks.
  wheel: ["north", [["boom", 1.6], ["tear", 1], ["iron", 2.2], ["clank", 1.7, 0.02], ["thud", 2.2, 0.16], ["iron", 1.6, 0.24], ["wood", 1.6, 0.31], ["clank", 1.1, 0.5], ["thud", 1.3, 0.72], ["iron", 0.8, 0.95], ["lumps", 1, 1.1], ["clank", 0.4, 1.5]]],
  head: ["north", [["water", 2], ["tear", 1.2], ["iron", 2, 0.01], ["thud", 1.4, 0.05], ["clank", 1.2, 0.4], ["iron", 0.7, 0.7]]],
  crown: ["boilers", [["boom", 2], ["tear", 1.3], ["steam", 1.4, 0.05], ["iron", 1.4, 0.08], ["lumps", 1.2, 0.3], ["clank", 0.7, 0.6]]],
  armature: ["dynamosN", [["crack", 1.6], ["tear", 1.1, 0.02], ["crack", 1.1, 0.14], ["knock", 1.4, 0.03], ["crack", 0.7, 0.4], ["crack", 0.5, 0.75]]],
  seize: ["shaft", [["scrape", 1.4], ["iron", 1.7, 0.2], ["boom", 0.7, 0.21], ["slap", 1.8, 0.3], ["slap", 1.4, 0.44], ["slap", 1.2, 0.62], ["thud", 1, 0.66], ["wood", 0.8, 0.8]]],
};
export const strokes = Object.keys(blows);
// A stroke must not tower over the work of its own machines.
const soften = { exhaust: 0.4, vent: 0.5, north: 0.3, south: 0.3, shaft: 0.3, dynamosN: 0.32, dynamosS: 0.32, board: 0.45, boilers: 0.35, stoker: 0.45, pumps: 0.35, firepump: 0.4, barn: 0.42, cars: 0.35 };

export class PowerVoice extends Source {
  constructor(rate) {
    super(rate);
    this.now = still();
    this.to = still();
    this.turning = { N: new Shaft(), S: new Shaft(), 1: new Shaft(), 2: new Shaft(), 3: new Shaft() };
    this.pipes = [new Breath(rate, 11, 1, 0.86), new Breath(rate, 13, 1.09, 0.92)];
    this.valves = new Vent(rate, 17);
    this.engines = [new Corliss(rate, 37, "north", 1), new Corliss(rate, 41, "south", 1.06)];
    this.overhead = new Line(rate, 47);
    this.dynamos = Array.from({ length: 6 }, (_, k) => new Dynamo(rate, k));
    this.marble = new Board(rate, 61);
    this.fires = new Furnaces(rate, 53);
    this.feeds = [new Duplex(rate, 67, "pumps", 1), new Duplex(rate, 71, "pumps", 0.94), new Duplex(rate, 73, "firepump", 1.5)];
    this.jet = new Jet(rate, 79);
    this.telephone = new Telephone(rate, 83);
    this.house = new Barn(rate, 89);
    this.parts = Object.values(this).flat().filter((part) => part instanceof Source);
    this.struck = new Map(); // every kind of blow at every place where it has fallen
    this.sounding = [];
    this.on = outputs.map(() => false);
  }
  // A number that is none leaves the last one as it was.
  set(state) {
    const { to, now, turning } = this;
    for (const key of names) if (Number.isFinite(state[key])) to[key] = state[key];
    for (const side of ["N", "S"]) turning[side].tell(to["theta" + side], to["turns" + side]);
    for (const n of [1, 2, 3]) turning[n].tell(to["phase" + n] * TAU, to["pump" + n]);
    if (this.known) return;
    // Join a house that is at work already.
    this.known = true;
    for (const side of ["N", "S"]) turning[side].join(to["theta" + side], to["turns" + side]);
    for (const n of [1, 2, 3]) turning[n].join(to["phase" + n] * TAU, to["pump" + n]);
    for (const key of names) if (/^(line|spin|cut|trips|share)/.test(key)) now[key] = to[key];
  }
  // One blow, now or soon.
  hit(kind, level, where, wait = 0) {
    if (!(level > 0)) return;
    if (wait > 0) return void this.sounds.push({ kind, level, at: this.time + wait, where });
    const key = kind + " " + where;
    let blow = this.struck.get(key);
    if (!blow) this.struck.set(key, (blow = new Blow(this.rate, kinds[kind], 131 * (this.struck.size + 1))));
    if (!blow.on) { blow.on = true; blow.where = outputs.indexOf(where); this.sounding.push(blow); }
    blow.hit(min(level, 4));
  }
  trigger({ name, kind, level, where }) {
    if (kind) return this.hit(kind, level, where);
    if (!blows[name]) return;
    const [place, list] = blows[name], to = outputs.includes(where) ? where : place, soft = clamp(level, 0, 1.5) * soften[to];
    for (const [kind, k, wait = 0] of list) this.hit(kind, k * soft * (1 + 0.08 * this.noise()), to, wait);
  }

  // Fill fourteen arrays with the next stretch of sound, in the order of outputs.
  render(...out) {
    const { rate, now, to, sounds, turning, on } = this, n = out[0].length, dt = 1 / rate, ease = 1 - exp(-n / (rate * 0.02));
    for (let k = 0; k < names.length; k++) {
      const key = names[k], a = now[key], b = to[key];
      if (a !== b) now[key] = direct.has(key) || abs(b - a) < 1e-5 ? b : a + (b - a) * ease;
    }
    for (const part of this.parts) settleAll(part);
    this.time += n * dt;
    for (let k = sounds.length - 1; k >= 0; k--) if (sounds[k].at < this.time) this.trigger(sounds.splice(k, 1)[0]);
    for (const x of out) x.fill(0);
    for (const key in turning) turning[key].run(n, dt);
    const [exhaust, vent, north, south, shaft, dynamosN, dynamosS, board, boilers, , pumps, firepump, barn, cars] = out;
    on.fill(false);
    on[0] = [this.pipes[0].add(exhaust, n, turning.N, now.beatN, now.heater), this.pipes[1].add(exhaust, n, turning.S, now.beatS, now.heater)].some(Boolean);
    on[1] = this.valves.add(vent, n, now.safety, now.blow);
    on[2] = this.engines[0].add(north, n, turning.N, this, now, "N");
    on[3] = this.engines[1].add(south, n, turning.S, this, now, "S");
    on[4] = this.overhead.add(shaft, n, now, this);
    for (let k = 0; k < 6; k++) if (this.dynamos[k].add(k < 3 ? dynamosN : dynamosS, n, now, k + 1, this)) on[k < 3 ? 5 : 6] = true;
    on[7] = this.marble.add(board, n, now.buzz, now.arc);
    on[8] = this.fires.add(boilers, n, now);
    for (let k = 0; k < 3; k++) if (this.feeds[k].add(k < 2 ? pumps : firepump, n, turning[k + 1], now["pump" + (k + 1)], now["gasp" + (k + 1)], this)) on[k < 2 ? 10 : 11] = true;
    if (this.jet.add(firepump, n, now.hose)) on[11] = true;
    on[12] = this.telephone.add(barn, n, now.ringing);
    on[13] = this.house.add(cars, n, now.car, now.pull, now.doors, this);
    for (let k = this.sounding.length - 1; k >= 0; k--) {
      const blow = this.sounding[k];
      on[blow.where] = true;
      if (!blow.add(out[blow.where], n)) { blow.on = false; this.sounding.splice(k, 1); }
    }
    // Whatever happens, no sample passes full scale.
    for (let k = 0; k < out.length; k++) if (on[k]) for (let i = 0, x = out[k]; i < n; i++) x[i] = tanh(x[i]);
  }
}
worklet("power-voice", (rate) => new PowerVoice(rate));
