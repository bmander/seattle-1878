import { clamp } from "../maths.js";
import { Band, Pink, Ring, Source, TAU, settleAll, worklet } from "../machinery/voiceParts.js";
// The voice of a horse car, sample by sample, in an audio worklet or in plain Node for the
// tests. Nothing here is a recording. How loud each part is, and the note of the gong, are
// estimates.
//
// Four outputs, each placed where it belongs: the horses, the wheels, the platform, and the
// gong under the floor.
const { abs, exp, floor, max, min, sin, tanh } = Math;
const JOINT = 9.14; // metres of rail between two joints, thirty feet

// What a voice has to know. speed is that of the car, breath how hard the horses breathe.
export const quiet = () => ({ speed: 0, brake: 0, bend: 0, slip: 0, drag: 0, breath: 0 });

export class HorseVoice extends Source {
  // gong: its note. wheels: metres of the axles ahead of the middle.
  constructor(rate, { gong = 640, wheels = [0.83, -0.83], seed } = {}) {
    super(rate, seed);
    this.now = quiet();
    this.to = quiet();
    this.pink = new Pink();
    // A shoe on earth is a thud with a little grit, and a ring when it finds a stone.
    this.soil = [new Band(rate, 78, 1.4), new Band(rate, 190, 0.9), new Band(rate, 1700, 0.7)];
    this.shoe = new Ring(rate, [[1960, 0.012, 1], [3370, 0.008, 0.7]]);
    this.chain = new Ring(rate, [[3120, 0.05, 1], [4480, 0.038, 0.8], [6150, 0.022, 0.5]]);
    this.nose = [new Band(rate, 620, 1.1), new Band(rate, 1500, 1.4)];
    this.leather = new Ring(rate, [[410, 0.012, 1], [980, 0.008, 0.7]]);
    // A light car of wood on two axles.
    this.roll = [new Band(rate, 96, 0.8), new Band(rate, 340, 0.7), new Band(rate, 1250, 0.6)];
    this.body = [new Band(rate, 72, 2), new Band(rate, 151, 2.6), new Band(rate, 236, 2.2)];
    this.rail = new Ring(rate, [[262, 0.024, 1], [640, 0.017, 0.8], [1330, 0.013, 0.5], [2700, 0.008, 0.3]]);
    this.squeal = new Band(rate, 2520, 55);
    this.block = [new Band(rate, 310, 3), new Band(rate, 1240, 8)];
    this.skid = [new Band(rate, 760, 5), new Band(rate, 1850, 6)];
    this.iron = new Ring(rate, [[190, 0.07, 1], [466, 0.09, 0.8], [1040, 0.07, 0.5], [1790, 0.05, 0.3]]);
    this.wood = new Ring(rate, [[126, 0.05, 1.1], [281, 0.04, 0.8], [720, 0.02, 0.4]]);
    this.latch = new Ring(rate, [[1480, 0.014, 0.8], [2890, 0.011, 0.6], [4550, 0.008, 0.4]]);
    this.bronze = new Ring(rate, [[gong, 1, 1], [gong * 1.012, 0.85, 0.5], [gong * 2.32, 0.55, 0.7], [gong * 4.03, 0.28, 0.45], [gong * 6.1, 0.14, 0.25], [gong * 8.6, 0.06, 0.15]]);
    this.wheels = wheels.map((x) => ({ x }));
    this.speed = this.metres = this.boom = this.wander = this.lungs = this.thud = this.grit = this.snort = this.crash = 0;
  }
  set(state) {
    Object.assign(this.to, state);
    if (this.known) return;
    // Join a car that is running already.
    this.known = true;
    this.speed = this.to.speed;
  }
  trigger({ name, level }) {
    const r = 0.88 + 0.12 * this.noise(), x = level * r;
    if (name === "hoof") {
      this.thud += x;
      this.grit = max(this.grit, 0.7 * x);
      this.shoe.hit(x * (0.05 + 0.25 * max(0, this.noise()) ** 3));
      this.chain.hit(0.05 * x);
    } else if (name === "jingle") this.chain.hit(0.35 * x);
    else if (name === "snort") this.snort = max(this.snort, x);
    else if (name === "lines") { this.leather.hit(0.9 * x); this.chain.hit(0.12 * x); }
    else if (name === "gong") { this.bronze.hit(x); this.latch.hit(0.12 * level); }
    else if (name === "pawl") this.latch.hit(0.32 * x);
    else if (name === "switch") this.latch.hit(0.5 * x);
    else if (name === "clank") { this.iron.hit(x); this.wood.hit(0.6 * x); }
    else if (name === "crash") { this.crash = 1.4 * level; this.iron.hit(2.5 * level); this.wood.hit(4 * level); }
  }

  // Fills four arrays with the next stretch of sound.
  render(team, gear, cab, gong) {
    const { rate, now, to, soil, nose } = this, n = gear.length, dt = 1 / rate, ease = 1 - exp(-n / (rate * 0.04));
    for (const key in now) now[key] += (to[key] - now[key]) * ease;
    settleAll(now);
    settleAll(this);
    this.wander += (this.noise() - this.wander) * 0.02;
    for (let i = 0; i < n; i++) {
      this.tick(dt);
      const white = this.noise(), pink = this.pink.run(white);
      this.speed += (to.speed - this.speed) * dt * 20;
      const v = abs(this.speed);

      // --- The horses. ---
      const t = this.thud * (0.5 + pink);
      let h = this.shoe.run() * 0.3 + this.chain.run() * 0.24 + soil[0].run(t) * 1.7 + soil[1].run(t) * 0.9;
      if (this.thud > 1e-4) this.thud *= 1 - dt * 55; else this.thud = 0;
      if (this.grit > 1e-4) { h += soil[2].run(white) * this.grit * 0.25; this.grit *= 1 - dt * 38; }
      // Out and in, quicker the more they have done.
      if (now.breath > 0.01) {
        this.lungs = (this.lungs + dt * (0.45 + 1.1 * now.breath)) % 1;
        const out = this.lungs < 0.5, puff = max(0, sin(this.lungs * 2 * TAU)) ** 1.5 * (out ? 1 : 0.45);
        h += (nose[0].run(white) * (out ? 1 : 0.5) + nose[1].run(white) * 0.4) * puff * now.breath * 0.17;
      }
      // Lips that flutter.
      if (this.snort > 0.002) { h += nose[0].run(white + pink) * this.snort * (0.35 + 0.65 * (sin(this.time * TAU * 26) > -0.1)) * 0.75; this.snort *= 1 - dt * 3.4; }
      team[i] = tanh(h);

      // --- Wheels and rails. ---
      this.metres += this.speed * dt;
      if (v > 0.05) for (const w of this.wheels) {
        const a = floor((this.metres + w.x) / JOINT);
        if (w.last !== undefined && a !== w.last) {
          const jolt = min(0.9, 0.1 + v * 0.13) * (0.8 + 0.2 * white);
          this.rail.hit(jolt * 0.8);
          this.boom += jolt * 0.5;
        }
        w.last = a;
      }
      const { boom } = this, rumble = pink * min(1, v * 0.16), planks = boom * 0.3 + rumble * 0.14;
      this.boom *= 1 - dt * 260;
      let g = (this.roll[0].run(rumble) * 1.2 + this.roll[1].run(rumble) * 0.7 + this.roll[2].run(rumble) * 0.2) * 0.7;
      g += this.body[0].run(planks) * 0.5 + this.body[1].run(planks) * 0.45 + this.body[2].run(planks) * 0.3;
      g += this.rail.run() * 0.7 + this.iron.run() * 0.6 + this.wood.run() * 0.7;
      const sing = clamp((now.bend - 0.015) * 40) * min(1, v * 0.4) * clamp(0.4 + 12 * this.wander);
      if (sing > 0.001 || abs(this.squeal.a) > 1e-5) g += this.squeal.run(white * sing) * 1.6;
      // Shoes on the treads: a groan that grows as she comes to a stand.
      const rub = now.brake * min(1, v * 1.5) * (0.35 + 0.65 / (1 + v * 0.8));
      if (rub > 0.001) {
        const stick = 0.55 + 0.45 * sin(this.time * TAU * (10 + 8 * v) + 18 * this.wander);
        g += this.block[0].run(pink * rub * stick) * 1.3 + this.block[1].run(white * rub * stick) * 0.4;
      }
      if (now.slip > 0.01) g += (this.skid[0].run(white) * 0.7 + this.skid[1].run(white) * 0.5) * now.slip * min(1, v * 0.5);
      if (now.drag > 0.01) g += (pink * 1.1 + this.skid[0].run(white) * 0.4) * now.drag * min(1, v * 0.5);
      if (this.crash > 0.001) { g += pink * this.crash * 0.9; this.crash *= 1 - dt * 2.4; }
      gear[i] = tanh(g * 0.8);
      cab[i] = tanh(this.latch.run() * 0.7 + this.leather.run() * 0.5);
      gong[i] = tanh(this.bronze.run() * 0.45);
    }
    if (abs(this.metres) > 1e5) { this.metres = 0; for (const w of this.wheels) w.last = undefined; }
  }
}
worklet("horse-voice", (rate, options) => new HorseVoice(rate, options));
