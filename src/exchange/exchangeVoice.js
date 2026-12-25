import { Band, Ring, Source, TAU, settleAll, worklet } from "../machinery/voiceParts.js";
// The voice of the telephone exchange, sample by sample, in an audio worklet or in plain Node
// for the tests. Nothing here is a recording, and the people on the wires say no words: one
// hears the tune of speech through a carbon transmitter and an iron plate, and reads the rest.
//
// Five outputs, each placed where it belongs: the board, the generator, the telephone at the
// ear, the night bell, and the sounder of the telegraph. All levels and notes are guessed.
const { exp, max, min, sin, tanh, floor } = Math;

export const outputs = ["board", "generator", "ear", "bell", "sounder"];
// turn is the speed of the generator, 0 to 1. line is 1 while a line hums at the ear, and
// night 1 while the night bell rings.
export const quiet = () => ({ turn: 0, line: 0, night: 0 });
export const blows = ["drop", "raise", "plug", "pull", "home", "cam", "key", "ring", "rattle", "speech", "down", "up", "page"];
// The mouth: vowels as pairs of what rings in it, in hertz.
const VOWELS = [[660, 1720], [570, 840], [300, 2250], [440, 1020], [530, 1850], [490, 1350], [640, 1190], [390, 1990]];

export class ExchangeVoice extends Source {
  constructor(rate, { seed } = {}) {
    super(rate, seed);
    this.now = quiet();
    this.to = quiet();
    this.turns = this.hum = this.beat = this.scratch = this.pulse = 0;
    this.shutter = new Ring(rate, [[2870, 0.016, 1], [4630, 0.012, 0.7], [7100, 0.006, 0.4]]);
    this.case = new Ring(rate, [[236, 0.03, 1], [512, 0.02, 0.6], [1130, 0.009, 0.4]]);
    this.jack = new Ring(rate, [[1680, 0.008, 1], [3920, 0.007, 0.8], [5900, 0.004, 0.4]]);
    this.lead = new Ring(rate, [[168, 0.022, 1], [394, 0.012, 0.5]]);
    this.lever = new Ring(rate, [[940, 0.012, 1], [2260, 0.009, 0.7]]);
    this.gears = [new Band(rate, 480, 1.6), new Band(rate, 1750, 2.2)];
    this.gong = new Ring(rate, [[1460, 0.75, 0.5], [2930, 0.5, 0.42], [4870, 0.3, 0.3], [7320, 0.12, 0.2]]);
    this.brass = new Ring(rate, [[1240, 0.02, 1], [3060, 0.018, 0.9], [5480, 0.01, 0.6]]);
    this.box = new Ring(rate, [[620, 0.014, 1], [1330, 0.01, 0.6]]);
    // What the ear gets has passed through a wire: nothing low, nothing high, and a peak where
    // the plate rings.
    this.mouth = [new Band(rate, 500, 7), new Band(rate, 1500, 9)];
    this.wire = [new Band(rate, 1000, 0.75), new Band(rate, 1150, 2.6)];
    this.breath = new Band(rate, 1900, 0.8);
    this.paper = [new Band(rate, 2600, 0.7), new Band(rate, 6200, 0.9)];
    this.leaf = 0; // how much of a turning leaf is still to come
    this.words = []; // syllables that wait: [start, length, note, vowel, how loud]
    this.throat = 0;
  }
  set(state) { Object.assign(this.to, state); if (!this.known) Object.assign(this.now, this.to); this.known = true; }
  trigger({ name, level, where }) {
    const x = level * (0.9 + 0.1 * this.noise());
    if (name === "drop") { this.shutter.hit(0.8 * x); this.case.hit(0.35 * x); }
    else if (name === "raise") { this.shutter.hit(0.3 * x); this.lever.hit(0.12 * x); }
    else if (name === "plug") { this.jack.hit(0.75 * x); this.case.hit(0.5 * x); }
    else if (name === "pull") { this.jack.hit(0.4 * x); this.case.hit(0.14 * x); }
    else if (name === "home") { this.lead.hit(0.6 * x); this.case.hit(0.25 * x); }
    else if (name === "cam") { this.lever.hit(0.8 * x); this.case.hit(0.2 * x); }
    else if (name === "key") this.lever.hit(0.35 * x);
    else if (name === "ring") this.scratch = max(this.scratch, 0.35 * x); // the current, heard faintly
    else if (name === "rattle") this.scratch = max(this.scratch, x);
    else if (name === "down") { this.brass.hit(0.9 * x); this.box.hit(0.7 * x); }
    else if (name === "up") { this.brass.hit(0.35 * x); this.box.hit(0.55 * x); }
    else if (name === "page") { this.leaf = 1; this.soft = x; }
    else if (name === "speech") {
      // where is [syllables, note of the voice in hertz, whether it asks]. A new voice waits for the old.
      const [n, note, asks] = where ?? [6, 180, 0];
      let t = max(this.time, this.free ?? 0);
      for (let i = 0; i < n; i++) {
        const long = 0.105 + 0.055 * (0.5 + 0.5 * this.noise()) + (i === n - 1 ? 0.09 : 0), fall = asks ? (i > n - 3 ? 1.2 : 1) : 1.1 - (0.24 * i) / n;
        this.words.push([t, long, note * fall * (1 + 0.09 * this.noise()), floor((0.5 + 0.49 * this.noise()) * VOWELS.length), x * (0.75 + 0.25 * this.noise())]);
        t += long + (this.noise() > 0.55 ? 0.09 : 0.014);
      }
      this.free = t + 0.12;
    }
  }
  render(board, generator, ear, bell, sounder) {
    const { rate, now, to, sounds, gears, mouth, wire, words } = this, n = board.length, dt = 1 / rate, ease = 1 - exp(-n / (rate * 0.04));
    for (const key in now) now[key] += (to[key] - now[key]) * ease;
    settleAll(now);
    settleAll(this);
    let turned = -1;
    for (let i = 0; i < n; i++) {
      this.time += dt;
      for (let k = sounds.length - 1; k >= 0; k--) if (sounds[k].at <= this.time) this.trigger(sounds.splice(k, 1)[0]);
      const white = this.noise();
      board[i] = tanh(this.shutter.run() * 0.45 + this.case.run() * 0.8 + this.jack.run() * 0.4 + this.lead.run() * 0.8 + this.lever.run() * 0.42);
      // A leaf of paper: it slides, hangs in the air, and falls flat.
      if (this.leaf > 0) {
        const u = 1 - this.leaf, w = white * this.soft * (0.55 * exp(-(((u - 0.18) / 0.13) ** 2)) + 0.12 + 0.9 * exp(-(((u - 0.84) / 0.07) ** 2))) * min(1, this.leaf * 14, u * 14);
        board[i] += (this.paper[0].run(w) + this.paper[1].run(w)) * 0.34;
        this.leaf -= dt / 0.52;
      }
      // The gear wheels of the generator, tooth by tooth.
      let g = 0;
      if (now.turn > 0.004) {
        this.turns += dt * 215 * now.turn;
        const tooth = this.turns % 1, knock = exp(-tooth * 9) * (0.55 + 0.45 * sin((this.turns / 38) * TAU));
        g = (gears[0].run(white * knock) * 1.1 + gears[1].run(white * knock) * 0.7 + 0.1 * sin(this.turns * TAU) * knock) * min(1, now.turn * 1.3);
      }
      generator[i] = tanh(g);

      // --- The telephone. ---
      let e = 0, voiced = 0, hiss = 0;
      const w = words[0];
      if (w && this.time >= w[0]) {
        const u = (this.time - w[0]) / w[1];
        if (u >= 1) { words.shift(); turned = -1; }
        else {
          if (turned !== w[3]) { mouth[0].tune(VOWELS[w[3]][0]); mouth[1].tune(VOWELS[w[3]][1]); turned = w[3]; }
          this.throat = (this.throat + (w[2] * (1.04 - 0.1 * u)) * dt) % 1;
          voiced = ((1 - this.throat) ** 3 - 0.25) * sin(Math.PI * min(1, u * 1.15)) * w[4];
          hiss = u < 0.22 ? white * (0.22 - u) * w[4] : 0; // a consonant before the vowel
        }
      }
      e = mouth[0].run(voiced) * 1.5 + mouth[1].run(voiced) * 1.0 + this.breath.run(hiss) * 0.9;
      if (now.line > 0.01) {
        this.hum = (this.hum + dt * 97) % 1;
        this.beat += dt;
        // Other wires on the same poles, and the crackle of the carbon.
        e += now.line * (0.012 * white + 0.01 * sin(this.hum * TAU * 3) + (white > 0.9994 ? 0.25 : 0));
      }
      if (this.scratch > 1e-3) { this.pulse = (this.pulse + dt * 17) % 1; e += this.scratch * (this.pulse < 0.5 ? 1 : -1) * exp(-(this.pulse % 0.5) * 12) * 0.8; this.scratch *= 1 - dt * 3.2; }
      e = tanh(e * 2.2);
      ear[i] = wire[0].run(e) * 0.75 + wire[1].run(e) * 0.5;

      // --- The night bell trembles fifteen times in a second. ---
      if (now.night > 0.5) { this.strikes = (this.strikes ?? 0) + dt * 15; if (this.strikes > 1) { this.strikes -= 1; this.gong.hit(0.3 + 0.05 * white); } }
      bell[i] = tanh(this.gong.run() * 0.6);
      sounder[i] = tanh(this.brass.run() * 0.42 + this.box.run() * 0.8);
    }
  }
}
worklet("exchange-voice", (rate, options) => new ExchangeVoice(rate, options));
