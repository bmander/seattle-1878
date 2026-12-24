import { Quaternion, Vector3 } from "three";
import { dial } from "../engines/engineSound.js";
import { clamp } from "../maths.js";
import { outputs, quiet } from "./houseVoice.js";
// Places the voice of the wagon and of the carpenters around the listener: one worklet with
// four outputs, as src/streetcars/electricSound.js has for a car.
const { abs, exp, max, min, sqrt } = Math;
const FAR = 230; // metres from which one hears a hammer
const PATIENCE = 4; // seconds of quiet before the voice is let go
const RATE = 1 / 60;

// In the order of the outputs of the voice. ref is the distance in metres where a sound
// begins to fall, and fall its power of distance.
const outlets = [{ level: 0.5, ref: 2.4, fall: 1 }, { level: 0.62, ref: 2.6, fall: 1 }, { level: 0.6, ref: 4, fall: 1 }, { level: 0.7, ref: 4, fall: 1 }];

// --- What a piece of the house sounds like as it goes up: [name, level, wait, which]. ---
const nails = (n, level, from, gap) => Array.from({ length: n }, (_, i) => ["nail", level * (0.8 + 0.2 * i / max(1, n - 1)), from + i * gap, i]);
const heavy = [["knock", 0.9, 0], ...nails(3, 0.9, 0.3, 0.27)], board = nails(3, 0.75, 0, 0.23), light = nails(2, 0.5, 0, 0.21);
const heard = {
  sill: heavy, girder: heavy, joist: heavy, "corner post": heavy, plate: heavy, header: heavy, rafter: heavy, "ell rafter": heavy, "ridge board": heavy, "ceiling joist": heavy,
  stud: nails(3, 0.85, 0, 0.26), ribbon: board, "wall board": board, "roof board": board, "floor board": board,
  siding: light, "eave board": light, "corner board": light, casing: light,
  shingles: [0, 0.16, 0.34, 0.5].map((t) => ["tack", 0.7, t]),
  bricks: [["trowel", 0.7, 0], ["brick", 0.8, 0.28], ["brick", 0.5, 0.46]],
  window: [["knock", 0.4, 0], ...nails(2, 0.35, 0.4, 0.24)], door: [["knock", 0.5, 0], ["knock", 0.3, 0.3], ...nails(2, 0.4, 0.55, 0.24)], steps: heavy,
};
export const strikesFor = (name) => heard[name] ?? board;
// Three carpenters. A piece is heard if one of them has a hand free, so that a house that
// goes up in a hurry does not rattle. Now and then one cuts a stick to length first.
export class Carpenters {
  constructor() { this.free = [0, 0, 0]; this.count = 0; }
  put(name, now) {
    const i = this.free.findIndex((t) => t <= now);
    if (i < 0) return [];
    const saw = ++this.count % 6 === 0 && heard[name] !== heard.shingles && name !== "bricks";
    const list = saw ? [0, 0.42, 0.84, 1.26].map((t) => ["saw", 0.8, t]).concat(strikesFor(name).map(([a, b, t, k]) => [a, b, t + 1.9, k])) : strikesFor(name);
    this.free[i] = now + max(...list.map((q) => q[2])) + 0.35;
    return list;
  }
}
// Lumber that is laid or thrown down.
export const clatter = (n, level = 0.8) => Array.from({ length: n }, (_, i) => ["board", level * (0.7 + 0.3 * abs(Math.sin(i * 2.4))), i * 0.17 + 0.05 * Math.sin(i * 5), i]);

const at = new Vector3(), inverse = new Quaternion();
class Voice {
  constructor({ ctx, mix }) {
    this.ctx = ctx;
    this.node = new AudioWorkletNode(ctx, "house-voice", { numberOfInputs: 0, numberOfOutputs: outputs.length, outputChannelCount: outputs.map(() => 1), processorOptions: { seed: 18780604 } });
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.gain.setTargetAtTime(1, ctx.currentTime, 0.12);
    this.out.connect(mix);
    this.chains = outlets.map((outlet, i) => {
      const air = ctx.createBiquadFilter(), gain = ctx.createGain(), pan = ctx.createPanner();
      air.type = "lowpass";
      air.Q.value = -3;
      gain.gain.value = 0;
      pan.panningModel = "HRTF";
      pan.rolloffFactor = 0;
      this.node.connect(air, i).connect(gain).connect(pan).connect(this.out);
      return { outlet, pan, air: dial(air.frequency), gain: dial(gain.gain), x: dial(pan.positionX), y: dial(pan.positionY), z: dial(pan.positionZ) };
    });
    this.wait = this.away = 0;
    this.sent = null;
  }
  place(places, camera) {
    const { ctx } = this, now = ctx.currentTime;
    inverse.copy(camera.quaternion).invert();
    this.chains.forEach(({ outlet, air, gain, x, y, z }, i) => {
      const spot = places[outputs[i]];
      if (!spot) return void gain(0, now, 0.1);
      at.copy(spot).sub(camera.position);
      const far = at.length(), close = clamp(1 - far / 0.7);
      air(min(ctx.sampleRate * 0.45, 3490 / sqrt(max(0.001, far / 1000))), now, 0.04);
      gain(outlet.level * (1 + (far / outlet.ref) ** 2) ** (-outlet.fall / 2), now, 0.04);
      at.applyQuaternion(inverse);
      at.z -= 0.8 * close;
      at.normalize();
      x(at.x, now, 0.04);
      y(at.y, now, 0.04);
      z(at.z, now, 0.04);
    });
  }
  tell(state, dt) {
    this.wait -= dt;
    if (this.wait > 1e-3) return;
    this.wait = max(0, this.wait) + RATE;
    if (this.sent && Object.keys(state).every((key) => abs(state[key] - this.sent[key]) <= 0.003)) return;
    this.sent = { ...state };
    this.node.port.postMessage({ set: this.sent });
  }
  end() {
    const { ctx, out, node, chains } = this;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => {
      node.port.postMessage({ end: true });
      node.disconnect();
      for (const { pan } of chains) pan.disconnect();
      out.disconnect();
    }, 1200);
  }
}

// getField gives { ctx, mix, camera }, or null while nothing can be heard.
export function houseSounds(getField = () => null) {
  const modules = new WeakMap(), state = quiet(), crew = new Carpenters();
  // Where each output is now, in the axes of the scene. Null for one that is not there.
  const places = Object.fromEntries(outputs.map((name) => [name, null])), spots = Object.fromEntries(outputs.map((name) => [name, new Vector3()]));
  let voice = null, waiting = [], clock = 0, told = 0, last = 0;
  function ready(ctx) {
    if (!modules.has(ctx)) {
      modules.set(ctx, false);
      const fail = (error) => console.warn("Sounds of the house unavailable", error);
      if (!ctx.audioWorklet || typeof AudioWorkletNode === "undefined") fail("No AudioWorklet");
      else ctx.audioWorklet.addModule("house-voice.js").then(() => modules.set(ctx, true), fail);
    }
    return modules.get(ctx);
  }
  function start(field) {
    try {
      voice = new Voice(field);
      voice.node.onprocessorerror = () => {
        console.warn("The voice of the house failed");
        modules.set(field.ctx, false);
        voice?.end();
        voice = null;
      };
    } catch (error) {
      console.warn("Sounds of the house unavailable", error);
      modules.set(field.ctx, false);
      voice = null;
    }
  }
  return {
    state,
    // Puts an output at a point of the scene, or takes it away.
    put(name, x, y, z) { places[name] = x === null ? null : spots[name].set(x, y, z); },
    // Blows as [name, level, wait, which], in the order of the voice.
    strike(list) { if (list.length) { waiting.push(...list); last = clock; } },
    // One more piece of the house.
    piece(name) { this.strike(crew.put(name, clock)); },
    // Once for every picture, after the wagon and the house have moved.
    update(dt) {
      clock += dt;
      const list = waiting.splice(0), field = getField();
      if (!field) return;
      const { ctx, camera } = field, now = ctx.currentTime, gone = clamp(now - told, 0, 0.25);
      told = now;
      const near = outputs.some((name) => places[name] && places[name].distanceTo(camera.position) < FAR), busy = list.length || state.speed || state.breath > 0.02 || clock - last < 3;
      // The worklet is fetched when there is a wagon or a house to hear.
      if (!voice && near && ready(ctx) && busy) start(field);
      if (!voice) return;
      voice.away = near && busy ? 0 : voice.away + gone;
      if (voice.away > PATIENCE || !near) { voice.end(); voice = null; return; }
      voice.place(places, camera);
      voice.tell(state, gone);
      if (list.length) voice.node.port.postMessage({ strike: list });
    },
  };
}
