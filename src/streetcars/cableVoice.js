import { clamp } from "../maths.js";
import { Band, Ring, Source, TAU, settleAll, worklet } from "../machinery/voiceParts.js";
// The voice of a cable car, sample by sample. Runs in an audio worklet, and in plain
// Node for the tests. Every sound starts from what the machine does: the hum of the rope
// from its strands as they run over the pulleys, the grip from the strands that slip
// through the dies, the wheels from the joints in the rail. Nothing here is a recording,
// and the notes are estimates.
//
// Four outputs, each placed where it belongs: slot, running gear, the levers with the
// cord bell, and the gong under the floor.
const { abs, exp, floor, max, min, sin, tanh } = Math;
const JOINT = 9.1; // metres of rail between two joints
const STRAND = 0.036; // metres from one strand of the rope to the next, along it
const PULLEY = 10.7; // metres between the pulleys that carry the rope

export const quiet = () => ({
  speed: 0, rope: 0, caught: 0, bite: 0, slip: 0, heat: 0, strand: 0,
  wheel: 0, track: 0, rear: 0, bend: 0, trestle: 0, wedge: 0,
});

export class CableVoice extends Source {
  constructor(rate, { wheels = [0, 1.8], gong = 690, seed } = {}) {
    super(rate, seed);
    this.now = quiet();
    this.to = quiet();
    this.speed = this.metres = this.run = this.wander = this.slow = this.boom = this.crash = 0;
    this.pink = [0, 0, 0];
    this.phase = this.rasp = 0;
    this.wheels = wheels.map((x) => ({ x }));
    this.clear = [0, 0]; // no wheel meets a joint between these metres
    // The conduit under the slot is a long box of iron and concrete.
    this.box = [new Band(rate, 92, 2.4), new Band(rate, 176, 3), new Band(rate, 340, 2.2), new Band(rate, 910, 1.2)];
    this.sheave = new Ring(rate, [[142, 0.05, 1], [391, 0.06, 0.6], [977, 0.04, 0.35], [1810, 0.03, 0.2]]);
    this.dies = [new Band(rate, 460, 2.6), new Band(rate, 1320, 3), new Band(rate, 3100, 1.4)];
    this.roll = [new Band(rate, 88, 0.8), new Band(rate, 310, 0.7), new Band(rate, 1150, 0.6)];
    this.deck = [new Band(rate, 68, 2.2), new Band(rate, 131, 2.6), new Band(rate, 214, 2.2)];
    this.squeal = new Band(rate, 2350, 55);
    this.shoe = [new Band(rate, 330, 3), new Band(rate, 1560, 9)];
    this.pine = [new Band(rate, 128, 3.2), new Band(rate, 415, 2.4), new Band(rate, 1050, 1.3)];
    this.rail = new Ring(rate, [[236, 0.026, 1], [571, 0.02, 0.8], [1210, 0.015, 0.5], [2510, 0.009, 0.3]]);
    this.iron = new Ring(rate, [[188, 0.07, 1], [446, 0.1, 0.8], [983, 0.08, 0.5], [1670, 0.05, 0.3], [2890, 0.03, 0.2]]);
    this.latch = new Ring(rate, [[1420, 0.016, 0.8], [2780, 0.012, 0.6], [4350, 0.009, 0.4]]);
    this.wood = new Ring(rate, [[104, 0.05, 1.2], [247, 0.04, 1], [690, 0.025, 0.5]]);
    // A shallow gong of bell metal. Its partials lie wider than those of a bell.
    this.brass = new Ring(rate, [[gong, 2.2, 1], [gong * 1.004, 1.9, 0.5], [gong * 2.31, 1.1, 0.6], [gong * 3.93, 0.6, 0.42], [gong * 5.74, 0.32, 0.3], [gong * 7.7, 0.16, 0.2]]);
    this.small = new Ring(rate, [[1480, 0.7, 0.8], [3420, 0.35, 0.5], [5900, 0.16, 0.25]]);
  }
  set(state) {
    Object.assign(this.to, state);
    if (this.known) return;
    this.known = true;
    this.speed = this.to.speed;
  }
  trigger({ name, level }) {
    const r = this.noise();
    if (name === "gong") { this.brass.hit(level * (0.92 + 0.08 * r)); this.iron.hit(0.06 * level); }
    else if (name === "ting") this.small.hit(level * (0.9 + 0.1 * r));
    else if (name === "latch") this.latch.hit(0.5 * level * (0.8 + 0.2 * r));
    else if (name === "jaws") { this.iron.hit(0.6 * level); this.latch.hit(0.4 * level); this.sheave.hit(0.5 * level); }
    else if (name === "fall") { this.sheave.hit(0.9 * level); this.wood.hit(0.3 * level); }
    else if (name === "link") { this.iron.hit(level * (0.8 + 0.2 * r)); this.wood.hit(0.5 * level); }
    else if (name === "snap") { this.latch.hit(2.4 * level); this.iron.hit(1.2 * level); }
    else if (name === "crash") { this.iron.hit(4 * level); this.wood.hit(5 * level); this.sheave.hit(2 * level); this.crash = 1.3 * level; }
  }

  // Fill four arrays with the next stretch of sound.
  render(slot, gear, levers, gong) {
    const { rate, now, to, sounds, box, dies, roll, deck, pine, shoe } = this, n = slot.length, dt = 1 / rate, ease = 1 - exp(-n / (rate * 0.025));
    for (const key in now) now[key] += (to[key] - now[key]) * ease;
    settleAll(now);
    settleAll(this);
    // The note of the grip falls as the car comes up to the rope.
    const buzz = now.slip / STRAND, hum = now.rope / STRAND, press = now.bite * min(1, now.slip * 1.5) * (0.55 + 0.45 / (1 + now.slip));
    dies[0].tune(clamp(300 + buzz * 2.2, 200, 1100));
    dies[1].tune(clamp(900 + buzz * 6, 700, 2600));
    for (let i = 0; i < n; i++) {
      this.time += dt;
      for (let k = sounds.length - 1; k >= 0; k--)
        if (sounds[k].at <= this.time) this.trigger(sounds.splice(k, 1)[0]);
      const white = this.noise(), pk = this.pink;
      pk[0] = 0.997 * pk[0] + 0.03 * white;
      pk[1] = 0.963 * pk[1] + 0.07 * white;
      pk[2] = 0.57 * pk[2] + 0.2 * white;
      const pink = pk[0] + pk[1] + pk[2] + 0.06 * white;
      this.wander += (white - this.wander) * dt * 60;
      this.slow += (this.wander * 14 - this.slow) * dt * 9;
      this.speed += (to.speed - this.speed) * dt * 24;
      const v = abs(this.speed);

      // The rope. Each strand gives the pulley a small blow, and the conduit hums with it.
      this.phase = (this.phase + hum * dt) % 1;
      const lay = sin(this.phase * TAU) + 0.5 * sin(2 * this.phase * TAU + 0.7) + 0.24 * sin(3 * this.phase * TAU + 1.9);
      const going = min(1, now.rope / 3), breath = 0.75 + 0.35 * clamp(this.slow * 1.5, -1, 1);
      const line = (lay * 0.065 * breath + pink * 0.32) * going;
      let a = box[0].run(line) * 0.6 + box[1].run(line) * 0.75 + box[2].run(line) * 0.4 + box[3].run(line) * 0.13;
      // Now and then a pulley knocks: the ones that the grip runs over, too.
      this.run += (now.rope * 0.35 + v * now.caught) * dt;
      if (this.run > PULLEY) {
        this.run -= PULLEY * (0.85 + 0.15 * abs(white));
        this.sheave.hit(0.09 * going * (0.7 + 0.3 * pink) + 0.1 * now.caught * min(1, v * 0.4));
      }
      // Strands that slip through the dies, a rattle at first and a hiss of hot iron later.
      if (press > 0.002) {
        this.rasp = (this.rasp + buzz * (1 + 0.012 * this.slow) * dt) % 1;
        const tooth = (1 - this.rasp) ** 3, scrub = (white * (0.25 + 0.75 * tooth) + 0.8 * (tooth - 0.25)) * press;
        a += dies[0].run(scrub) * 2.6 + dies[1].run(scrub) * 1.4 + dies[2].run(white * press) * (0.3 + 0.7 * now.heat);
      }
      if (now.strand > 0.02 && this.noise() > 1 - 26 * dt) this.latch.hit(0.5 * now.strand);
      a += this.sheave.run() * 0.6;
      if (now.wedge > 0.01) a += shoe[1].run(white * now.wedge * min(1, v)) * 0.8;
      slot[i] = tanh(a * 1.1);

      // Wheels, and what presses on them.
      this.metres += this.speed * dt;
      if (v > 0.05 && (this.metres < this.clear[0] || this.metres >= this.clear[1])) {
        let low = -Infinity, high = Infinity;
        for (const w of this.wheels) {
          const k = floor((this.metres + w.x) / JOINT);
          if (w.last !== undefined && k !== w.last) {
            const jolt = min(0.8, 0.1 + v * 0.11) * (0.75 + 0.25 * white);
            this.rail.hit(jolt * 0.55);
            this.boom += jolt * (0.4 + 0.9 * now.trestle);
          }
          w.last = k;
          low = max(low, k * JOINT - w.x);
          high = min(high, (k + 1) * JOINT - w.x);
        }
        this.clear[0] = low;
        this.clear[1] = high;
      }
      let g = this.rail.run() * 0.7;
      const rumble = pink * min(1, v * 0.13), planks = this.boom * 0.3 + rumble * (0.25 + 0.4 * now.trestle);
      this.boom *= 1 - dt * 260;
      g += roll[0].run(rumble) * 0.95 + roll[1].run(rumble) * 0.6 + roll[2].run(rumble) * 0.14;
      g += (deck[0].run(planks) + deck[1].run(planks) * 0.8 + deck[2].run(planks) * 0.5) * (0.5 + 0.7 * now.trestle);
      const sing = clamp((now.bend - 0.02) * 22) * min(1, v * 0.4) * clamp(0.5 + this.slow * 1.6);
      if (sing > 0.001 || abs(this.squeal.a) > 1e-5) g += this.squeal.run(white * sing) * 1.9;
      const turn = min(1, v * 1.4) * (0.35 + 0.65 / (1 + v * 0.8));
      // Iron shoes on iron wheels groan.
      const rub = max(now.wheel, now.rear * 0.8) * turn;
      if (rub > 0.001) {
        const stick = 0.55 + 0.45 * sin(this.time * TAU * (10 + 9 * v) + 3 * this.slow);
        g += shoe[0].run(pink * rub * stick) * 1.3 + shoe[1].run(white * rub * stick) * 0.3;
      }
      // Pine on the rail howls low, and stutters as she comes to a stand.
      const block = now.track * turn;
      if (block > 0.001) {
        const chatter = 0.5 + 0.5 * sin(this.time * TAU * (17 + 21 * v) + 5 * this.slow) ** 3;
        g += pine[0].run(pink * block * chatter) * 2.1 + pine[1].run(pink * block * chatter) * 1.5 + pine[2].run(white * block * chatter) * 0.3;
      }
      if (this.crash > 0.001) {
        g += pink * this.crash * 0.9;
        this.crash *= 1 - dt * 2.6;
      }
      gear[i] = tanh(g * 0.8);

      // By the levers. The rods carry some of the grip up to the hand.
      levers[i] = tanh(this.iron.run() * 0.7 + this.latch.run() * 0.6 + this.wood.run() * 0.7 + this.small.run() * 0.3 + pink * press * 0.12);
      gong[i] = tanh(this.brass.run() * 0.3);
    }
  }
}
worklet("cable-voice", (rate, options) => new CableVoice(rate, options));
