import { Band, Ring, Source, TAU, settleAll, worklet } from "../machinery/voiceParts.js";
// The voice of the lumber wagon and of the carpenters, sample by sample, in an audio worklet
// or in plain Node for the tests. Nothing here is a recording. How loud each part is and
// what note it has are estimates.
//
// Four outputs, each placed where it belongs: the horses, the wagon, the hammers and saws at
// the house, and lumber that is thrown down.
const { abs, exp, max, min, sin, tanh } = Math;

export const outputs = ["horses", "wagon", "work", "lumber"];
// What the voice has to know. speed is that of the wagon in metres a second, planks 1 on the
// deck of the wharf and 0 on earth, load 1 for a full wagon, brake how hard the shoes rub,
// breath how hard the horses breathe.
export const quiet = () => ({ speed: 0, planks: 0, load: 0, brake: 0, breath: 0 });
export const blows = ["hoof", "jingle", "snort", "nail", "tack", "knock", "saw", "brick", "trowel", "board", "crash"];
const SEAM = 0.26; // metres from one plank of the deck to the next
const BASE = 3.6; // metres from axle to axle
const STROKE = 0.3; // seconds that a handsaw takes on its way down

export class HouseVoice extends Source {
  constructor(rate, { seed } = {}) {
    super(rate, seed);
    this.now = quiet();
    this.to = quiet();
    this.pink = [0, 0, 0];
    this.wander = this.metres = this.tour = this.lungs = this.thud = this.grit = this.snort = this.crash = this.saws = this.dust = this.scrape = 0;
    // A shoe on earth is a thud with a little grit, and on planks a knock on a hollow box.
    this.soil = [new Band(rate, 78, 1.4), new Band(rate, 190, 0.9), new Band(rate, 1700, 0.7)];
    this.deck = new Ring(rate, [[118, 0.045, 1], [247, 0.034, 0.9], [523, 0.018, 0.6], [1130, 0.008, 0.35]]);
    this.shoe = new Ring(rate, [[1960, 0.012, 1], [3370, 0.008, 0.7]]);
    this.chain = new Ring(rate, [[3120, 0.05, 1], [4480, 0.038, 0.8], [6150, 0.022, 0.5]]);
    this.nose = [new Band(rate, 620, 1.1), new Band(rate, 1500, 1.4)];
    // The wagon: tyres on the street, hubs that knock on their axles, loose iron.
    this.roll = [new Band(rate, 66, 0.9), new Band(rate, 210, 0.8), new Band(rate, 980, 0.6)];
    this.hub = new Ring(rate, [[205, 0.03, 1], [468, 0.024, 0.7], [890, 0.013, 0.4]]);
    this.iron = new Ring(rate, [[1240, 0.03, 1], [2310, 0.024, 0.7], [3890, 0.012, 0.4]]);
    this.block = [new Band(rate, 240, 4), new Band(rate, 760, 6)];
    // A nail rings higher the less of it stands out. The frame answers low.
    this.nails = [0, 1, 2].map((i) => new Ring(rate, [[1900 + 520 * i, 0.016, 0.7], [3300 + 840 * i, 0.012, 0.6], [5600 + 900 * i, 0.006, 0.4]]));
    this.frame = new Ring(rate, [[176, 0.05, 1], [331, 0.04, 0.8], [612, 0.022, 0.5]]);
    this.sheet = new Ring(rate, [[420, 0.022, 0.8], [905, 0.014, 0.6]]);
    this.teeth = [new Band(rate, 2100, 1.2), new Band(rate, 640, 2.4)];
    this.clay = new Ring(rate, [[2380, 0.014, 1], [3740, 0.01, 0.7], [5210, 0.006, 0.4]]);
    this.steel = new Band(rate, 4200, 1.6);
    this.boards = [0, 1, 2].map((i) => new Ring(rate, [[142 + 37 * i, 0.06, 1], [387 + 71 * i, 0.045, 0.8], [840 + 130 * i, 0.022, 0.5]]));
  }
  set(state) {
    Object.assign(this.to, state);
    if (!this.known) Object.assign(this.now, this.to);
    this.known = true;
  }
  trigger({ name, level, where = 0 }) {
    const r = 0.88 + 0.12 * this.noise(), x = level * r;
    if (name === "hoof") {
      const p = this.now.planks;
      this.thud += x * (1 - p);
      this.grit = max(this.grit, 0.7 * x * (1 - p));
      this.deck.hit(1.1 * x * p);
      this.shoe.hit(x * (0.05 + 0.3 * p));
      this.chain.hit(0.05 * x);
    } else if (name === "jingle") this.chain.hit(0.35 * x);
    else if (name === "snort") this.snort = max(this.snort, x);
    else if (name === "nail") { this.nails[where % 3].hit(0.42 * x); this.frame.hit(0.75 * x); }
    else if (name === "tack") { this.nails[2].hit(0.2 * x); this.sheet.hit(0.55 * x); }
    else if (name === "knock") { this.frame.hit(0.9 * x); this.sheet.hit(0.3 * x); }
    else if (name === "saw") { this.saws = STROKE; this.dust = x; }
    else if (name === "brick") { this.clay.hit(0.5 * x); this.frame.hit(0.2 * x); }
    else if (name === "trowel") { this.scrape = max(this.scrape, x); this.clay.hit(0.12 * x); }
    else if (name === "board") this.boards[where % 3].hit(x);
    else if (name === "crash") { this.crash = 1.3 * x; this.boards.forEach((b) => b.hit(1.6 * x)); this.iron.hit(1.5 * x); }
  }

  // Fills four arrays with the next stretch of sound.
  render(horses, wagon, work, lumber) {
    const { rate, now, to, sounds, pink: pk, soil, roll, nose, block, teeth } = this, n = wagon.length, dt = 1 / rate, ease = 1 - exp(-n / (rate * 0.05));
    for (const key in now) now[key] += (to[key] - now[key]) * ease;
    settleAll(now);
    settleAll(this);
    if (abs(now.speed) < 1e-3 && !to.speed) now.speed = 0;
    this.wander += (this.noise() - this.wander) * 0.02;
    const v = abs(now.speed), light = 1 - 0.6 * now.load, { planks } = now;
    for (let i = 0; i < n; i++) {
      this.time += dt;
      for (let k = sounds.length - 1; k >= 0; k--)
        if (sounds[k].at <= this.time) this.trigger(sounds.splice(k, 1)[0]);
      const white = this.noise();
      pk[0] = 0.997 * pk[0] + 0.03 * white;
      pk[1] = 0.963 * pk[1] + 0.07 * white;
      pk[2] = 0.57 * pk[2] + 0.2 * white;
      const pink = pk[0] + pk[1] + pk[2] + 0.06 * white;

      // --- The horses. ---
      let h = this.deck.run() * 0.5 + this.shoe.run() * 0.3 + this.chain.run() * 0.24;
      if (this.thud > 1e-4) { const t = this.thud * (0.5 + pink); h += soil[0].run(t) * 1.7 + soil[1].run(t) * 0.9; this.thud *= 1 - dt * 55; } else h += soil[0].run(0) * 1.7 + soil[1].run(0) * 0.9;
      if (this.grit > 1e-4) { h += soil[2].run(white) * this.grit * 0.25; this.grit *= 1 - dt * 38; }
      // Out and in, quicker the more they have done.
      if (now.breath > 0.01) {
        this.lungs = (this.lungs + dt * (0.45 + 1.1 * now.breath)) % 1;
        const out = this.lungs < 0.5, puff = max(0, sin(this.lungs * 2 * TAU)) ** 1.5 * (out ? 1 : 0.45);
        h += (nose[0].run(white) * (out ? 1 : 0.5) + nose[1].run(white) * 0.4) * puff * now.breath * 0.17;
      }
      // Lips that flutter.
      if (this.snort > 0.002) { h += nose[0].run(white + pink) * this.snort * (0.35 + 0.65 * (sin(this.time * TAU * 26) > -0.1)) * 0.75; this.snort *= 1 - dt * 3.4; }
      horses[i] = tanh(h);

      // --- The wagon. ---
      let w = 0;
      if (v > 0.01) {
        const run = pink * min(1.3, v * 0.42) * (0.75 + 0.25 * now.load) * (1 + 6 * this.wander);
        w += roll[0].run(run) * (1.1 + 0.7 * planks) + roll[1].run(run) * (0.75 + 0.5 * planks) + roll[2].run(run) * 0.3 * (1 - 0.5 * planks);
        const was = this.metres, far = (this.metres += v * dt), seam = (x) => Math.floor(x / SEAM);
        // Every plank gives a little under each axle, and every other turn a hub slides on its arm.
        if (planks > 0.3) for (const back of [0, BASE]) if (seam(far + back) !== seam(was + back)) this.hub.hit((0.16 + 0.1 * now.load) * planks * min(1.2, v * 0.7) * (0.7 + 0.3 * white));
        if ((this.tour += (v * dt) / 2.7) > 1) { this.tour -= 0.8 + 0.3 * abs(white); this.hub.hit(0.6 * light * min(1, v * 0.7)); }
        if (white > 1 - 0.00011 * v * light) this.iron.hit(0.35 * light * min(1, v * 0.6));
        // Shoes of oak on iron tyres.
        const rub = now.brake * min(1, v * 2);
        if (rub > 0.001) { const stick = 0.6 + 0.4 * sin(this.time * TAU * (7 + 9 * v) + 20 * this.wander); w += (block[0].run(pink) * 1.6 + block[1].run(white) * 0.5) * rub * stick; }
      }
      w += this.hub.run() * 0.55 + this.iron.run() * 0.25;
      wagon[i] = tanh(w * 0.8);

      // --- The house. ---
      let c = this.frame.run() * 0.6 + this.sheet.run() * 0.5 + this.clay.run() * 0.45;
      for (const nail of this.nails) c += nail.run() * 0.55;
      if (this.saws > 0) {
        const u = 1 - this.saws / STROKE, push = sin(Math.PI * min(1, u)) * this.dust, rip = 0.45 + 0.55 * abs(sin(this.time * TAU * (52 + 60 * sin(Math.PI * u))));
        c += (teeth[0].run(white) * 0.55 + teeth[1].run(pink) * 0.7) * push * rip;
        this.saws -= dt;
      }
      if (this.scrape > 0.002) { c += this.steel.run(white) * this.scrape * 0.3; this.scrape *= 1 - dt * 14; }
      work[i] = tanh(c);

      // --- Lumber. ---
      let l = 0;
      for (const board of this.boards) l += board.run() * 0.6;
      if (this.crash > 0.001) { l += pink * this.crash; this.crash *= 1 - dt * 3; }
      lumber[i] = tanh(l);
    }
    if (this.metres > 1e5) this.metres = 0;
  }
}
worklet("house-voice", (rate, options) => new HouseVoice(rate, options));
