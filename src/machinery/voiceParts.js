// What the computed voices of the engines and of the mill are made of: noise,
// filters, struck metal and wood, and the way into an audio worklet.
export const TAU = Math.PI * 2;
const { sin, cos, exp, max, min, tan } = Math;

// What dies away never quite reaches zero. After half a minute it is a number so small that
// a processor takes many times longer over it, and a few machines that have stopped are then
// enough to choke the audio thread. So whatever is far below hearing becomes zero.
const FAINT = 1e-20;
export const settle = (x) => (x < FAINT && x > -FAINT ? 0 : x);
// The same for every number that an object keeps. A voice does it once in a stretch of sound.
export function settleAll(part) {
  for (const key in part) if (typeof part[key] === "number") part[key] = settle(part[key]);
}

// A state variable filter: band, low and high from one pass.
export class Band {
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
    this.a = settle(2 * v1 - this.a);
    this.b = settle(2 * v2 - this.b);
    this.low = v2;
    this.high = x - this.k * v1 - v2;
    return (this.band = v1 * this.k);
  }
}
// Metal that was struck: a few decaying partials. It costs nothing once it is still.
export class Ring {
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
export const admit = (x, cutoff) => {
  const u = ((x / Math.PI) % 1 + 1) % 1;
  return u < cutoff ? 1 : max(0, 1 - (u - cutoff) * 6);
};

// Whatever makes noise has a seed of its own, so that no two parts hiss alike.
export class Source {
  constructor(rate, seed = 18780501) {
    this.rate = rate;
    this.seed = seed;
    this.time = 0;
    this.sounds = [];
  }
  noise() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return this.seed / 2147483648;
  }
  // Single blows and strokes, by name, some seconds from now.
  strike(name, level = 1, wait = 0, where) {
    this.sounds.push({ name, level, at: this.time + wait, where });
  }
}

// In an audio worklet a voice gets its state and its strokes by message. The
// engines and the mill may share one worklet, so each has a name of its own.
/* global registerProcessor, AudioWorkletProcessor, sampleRate */
export function worklet(name, make) {
  if (typeof registerProcessor !== "function") return;
  registerProcessor(name, class extends AudioWorkletProcessor {
    constructor({ processorOptions }) {
      super();
      this.voice = make(sampleRate, processorOptions ?? {});
      this.port.onmessage = ({ data }) => {
        if (data.set) this.voice.set(data.set);
        for (const blow of data.strike ?? []) this.voice.strike(...blow);
        if (data.end) this.done = true;
      };
    }
    process(_, outputs) {
      this.voice.render(...outputs.map((out) => out[0]));
      return !this.done;
    }
  });
}
