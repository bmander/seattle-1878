import { clamp } from "../maths.js";
import { Band, Ring, Source, TAU, settleAll, worklet } from "../machinery/voiceParts.js";
// The voice of an electric street car, sample by sample, in an audio worklet or in plain
// Node for the tests. Nothing here is a recording, and no recording of a car of 1889 is
// known to us. The pitch of the gears follows from their teeth and the speed. How loud
// each part is, and the note of the gong, are estimates.
//
// Four outputs, each placed where it belongs: the wheel at the wire, the truck with its
// motors and gears, the platform, and the gong under the floor.
const { sin, exp, abs, min, max, tanh, floor } = Math;
const JOINT = 9.14; // metres of rail between two joints, thirty feet
const TROLLEY = 0.058; // radius of the wheel at the wire

// What a voice has to know. speed is that of the car, rim that of the tread of its wheels.
export const quiet = () => ({
  speed: 0, rim: 0, load: 0, wire: 0, draw: 0, brake: 0, bend: 0, slip: 0, sand: 0, buck: 0, drag: 0,
});

export class ElectricVoice extends Source {
  // radius: of a car wheel. gears: turns of a motor for one of that wheel. double: over
  // two pairs of gears. wheels: metres of the axles ahead of the middle.
  constructor(rate, { radius = 0.38, gears = 12, double = gears > 7, gong = 560, wheels = [0.9, -0.9], seed } = {}) {
    super(rate, seed);
    this.now = quiet();
    this.to = quiet();
    this.speed = this.rim = 0;
    this.pink = [0, 0, 0];
    // Teeth that meet in a second, for each metre a second. The pinion has fourteen.
    const turn = 1 / (TAU * radius);
    this.mesh = [turn * gears * 14, double ? turn * 58 : 0];
    this.slots = turn * gears * 47; // coils of the armature that pass a pole
    this.phase = [0, 0.3, 0];
    this.rough = [0, 0];
    this.case = [new Band(rate, 240, 1.6), new Band(rate, 610, 2), new Band(rate, 1420, 2.2)];
    this.roll = [new Band(rate, 88, 0.8), new Band(rate, 320, 0.7), new Band(rate, 1300, 0.6)];
    this.body = [new Band(rate, 58, 2), new Band(rate, 127, 2.6), new Band(rate, 204, 2.2)];
    this.squeal = new Band(rate, 2380, 55);
    this.shoe = [new Band(rate, 290, 3), new Band(rate, 1320, 8)];
    this.grit = new Band(rate, 3300, 0.8);
    this.skid = [new Band(rate, 760, 5), new Band(rate, 1850, 6)];
    this.sing = [new Band(rate, 1750, 5), new Band(rate, 4300, 1.1)];
    this.mast = new Band(rate, 71, 7); // the pole hums on its base
    this.arc = new Band(rate, 3900, 0.6);
    this.rail = new Ring(rate, [[224, 0.028, 1], [561, 0.02, 0.8], [1190, 0.016, 0.5], [2510, 0.009, 0.3]]);
    this.iron = new Ring(rate, [[171, 0.08, 1], [433, 0.11, 0.8], [980, 0.08, 0.5], [1710, 0.06, 0.3]]);
    this.latch = new Ring(rate, [[1480, 0.014, 0.8], [2890, 0.011, 0.6], [4550, 0.008, 0.4]]);
    this.wood = new Ring(rate, [[118, 0.05, 1.1], [263, 0.04, 0.8], [690, 0.02, 0.4]]);
    this.snap = new Ring(rate, [[2100, 0.004, 1], [5200, 0.003, 0.9]]);
    // A shallow bell of bronze: its partials lie far apart, and it rings on for a second.
    this.bronze = new Ring(rate, [[gong, 1.15, 1], [gong * 1.012, 0.95, 0.5], [gong * 2.32, 0.62, 0.7], [gong * 4.03, 0.32, 0.45], [gong * 6.1, 0.16, 0.25], [gong * 8.6, 0.07, 0.15]]);
    this.wheels = wheels.map((x) => ({ x }));
    this.metres = this.boom = this.wander = this.sparks = this.blast = this.crash = 0;
  }
  set(state) {
    Object.assign(this.to, state);
    if (this.known) return;
    // Join a machine that is running already.
    this.known = true;
    this.speed = this.to.speed;
    this.rim = this.to.rim;
  }
  trigger({ name, level }) {
    const r = 0.9 + 0.1 * this.noise();
    if (name === "gong") { this.bronze.hit(level * r); this.latch.hit(0.12 * level); }
    else if (name === "notch") { this.latch.hit(0.5 * level * r); this.wood.hit(0.12 * level); }
    else if (name === "pawl") this.latch.hit(0.32 * level * r);
    else if (name === "switch") { this.latch.hit(0.9 * level); this.wood.hit(0.35 * level); }
    else if (name === "spark") { this.sparks = max(this.sparks, level); this.snap.hit(1.6 * level * r); }
    else if (name === "wheel") { this.iron.hit(0.25 * level); this.snap.hit(0.6 * level); }
    else if (name === "clank") { this.iron.hit(level * r); this.wood.hit(0.6 * level); }
    else if (name === "fuse") { this.blast = level; this.wood.hit(2.2 * level); this.snap.hit(2 * level); this.sparks = max(this.sparks, 0.5 * level); }
    else if (name === "crash") { this.crash = 1.4 * level; this.iron.hit(3.5 * level); this.wood.hit(4 * level); }
  }

  // Fills four arrays with the next stretch of sound.
  render(wire, gear, cab, gong) {
    const { rate, now, to, phase, mesh, rough, sounds, pink: pk } = this, n = gear.length, dt = 1 / rate, ease = 1 - exp(-n / (rate * 0.03));
    for (const key in now) now[key] += (to[key] - now[key]) * ease;
    settleAll(now);
    settleAll(this);
    this.wander += (this.noise() - this.wander) * 0.02;
    for (let i = 0; i < n; i++) {
      this.time += dt;
      for (let k = sounds.length - 1; k >= 0; k--)
        if (sounds[k].at <= this.time) this.trigger(sounds.splice(k, 1)[0]);
      const white = this.noise();
      pk[0] = 0.997 * pk[0] + 0.03 * white;
      pk[1] = 0.963 * pk[1] + 0.07 * white;
      pk[2] = 0.57 * pk[2] + 0.2 * white;
      const pink = pk[0] + pk[1] + pk[2] + 0.06 * white;
      this.speed += (to.speed - this.speed) * dt * 20;
      this.rim += (to.rim - this.rim) * dt * 20;
      const v = abs(this.speed), u = abs(this.rim);

      // Teeth of cast iron, never quite true. Under load they growl, and without it they rattle.
      let g = 0;
      if (u > 0.02) {
        const load = 0.16 + 0.84 * min(1.6, now.load), run = min(1, u * 0.45);
        let teeth = 0;
        for (let k = 0; k < 2; k++) {
          if (!mesh[k]) continue;
          phase[k] = (phase[k] + mesh[k] * u * dt) % 1;
          rough[k] += (white * 9 - rough[k]) * dt * 60;
          const w = phase[k] * TAU, a = (k ? 0.75 : 0.6) * (1 + 0.5 * rough[k]);
          teeth += a * (sin(w) + 0.55 * sin(2 * w + 0.7) + 0.32 * sin(3 * w + 1.9) + 0.16 * sin(5 * w));
          // One tooth strikes the next when nothing presses them together.
          teeth += pink * 0.7 * (1 - min(1, now.load * 3)) * max(0, sin(w)) ** 6;
        }
        const tooth = teeth * load * run;
        g += tooth * 0.1 + this.case[0].run(tooth) * 0.34 + this.case[1].run(tooth) * 0.42 + this.case[2].run(tooth) * 0.3;
        // The armature: a thin whine that grows with the current.
        phase[2] = (phase[2] + this.slots * u * dt) % 1;
        g += sin(phase[2] * TAU) * 0.075 * min(1.5, now.load) * run;
        // Brushes on copper.
        g += this.grit.run(white) * 0.05 * run * (0.4 + now.load);
      }
      if (now.buck > 0.01) g += (pink * 0.7 + sin(this.time * TAU * 47) * 0.4) * now.buck;

      // Wheels and rails.
      this.metres += this.speed * dt;
      if (v > 0.05) for (const w of this.wheels) {
        const a = floor((this.metres + w.x) / JOINT);
        if (w.last !== undefined && a !== w.last) {
          const jolt = min(1.1, 0.12 + v * 0.13) * (0.8 + 0.2 * white);
          this.rail.hit(jolt * 0.85);
          this.boom += jolt * 0.6;
        }
        w.last = a;
      }
      const { boom } = this;
      this.boom *= 1 - dt * 260;
      const rumble = pink * min(1, v * 0.12);
      g += (this.roll[0].run(rumble) * 1.3 + this.roll[1].run(rumble) * 0.7 + this.roll[2].run(rumble) * 0.16) * 0.7;
      const planks = boom * 0.3 + rumble * 0.12;
      g += this.body[0].run(planks) * 0.5 + this.body[1].run(planks) * 0.45 + this.body[2].run(planks) * 0.3;
      g += this.rail.run() * 0.75 + this.iron.run() * 0.6 + this.wood.run() * 0.7;
      // The flanges sing on a sharp curve, coming and going.
      const sing = clamp((now.bend - 0.015) * 40) * min(1, v * 0.4) * clamp(0.4 + 12 * this.wander);
      if (sing > 0.001 || abs(this.squeal.a) > 1e-5) g += this.squeal.run(white * sing) * 2;
      // Shoes on the treads: a groan that grows as she comes to a stand.
      const rub = now.brake * min(1, u * 1.5) * (0.35 + 0.65 / (1 + u * 0.8));
      if (rub > 0.001) {
        const stick = 0.55 + 0.45 * sin(this.time * TAU * (10 + 8 * u) + 18 * this.wander);
        g += this.shoe[0].run(pink * rub * stick) * 1.4 + this.shoe[1].run(white * rub * stick) * 0.42;
      }
      // Wheels that spin or slide on the rail, sand that is ground to flour, and a car
      // that ploughs along the street.
      if (now.slip > 0.01) g += (this.skid[0].run(white) * 0.7 + this.skid[1].run(white) * 0.5) * now.slip * min(1, abs(u - v) * 0.6);
      if (now.sand > 0.01) g += this.grit.run(white) * 0.2 * now.sand * min(1, max(u, v));
      if (now.drag > 0.01) g += (pink * 1.1 + this.skid[0].run(white) * 0.4) * now.drag * min(1, v * 0.5);
      if (this.crash > 0.001) { g += pink * this.crash * 0.9; this.crash *= 1 - dt * 2.4; }
      if (this.blast > 0.001) { g += (white * 0.9 + pink) * this.blast; this.blast *= 1 - dt * 22; }
      gear[i] = tanh(g * 0.85);

      // The little wheel runs under the wire, ten turns and more in a second.
      let w = 0;
      if (now.wire > 0.01 && v > 0.03) {
        const run = now.wire * min(1, v * 0.2), beat = 0.75 + 0.25 * sin((this.metres / TROLLEY));
        w += (this.sing[0].run(white) * 0.5 + this.sing[1].run(white) * 0.22) * run * beat + this.mast.run(pink) * 0.6 * run;
      }
      if (this.sparks > 0.002) {
        // An arc spits. It is not a steady hiss.
        if (this.noise() > 1 - 0.02 * this.sparks) this.snap.hit(0.7 * this.sparks);
        w += this.arc.run(white) * this.sparks * (0.35 + 0.65 * (sin(this.time * 700 + 60 * this.wander) > 0.2));
        this.sparks *= 1 - dt * 9;
      }
      wire[i] = tanh(w + this.snap.run() * 0.5);
      cab[i] = tanh(this.latch.run() * 0.7);
      gong[i] = tanh(this.bronze.run() * 0.45);
    }
    if (abs(this.metres) > 1e5) { this.metres = 0; for (const w of this.wheels) w.last = undefined; }
  }
}
worklet("electric-voice", (rate, options) => new ElectricVoice(rate, options));
