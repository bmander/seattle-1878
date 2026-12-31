import { Quaternion, Vector3 } from "three";
import { clamp } from "../maths.js";
// Puts the voices of the machines at their places around the listener. A voice is one audio
// worklet with several outputs, and each output goes through the air to a place of its own.
// What a voice has to know, where its outputs stand and how they fall with distance is in
// the *Sound.js file of each machine.
const { abs, max, min, sqrt } = Math;
const RATE = 1 / 60; // seconds between two messages to a voice

// An audio parameter that is told only of what changes.
export function dial(param) {
  let was;
  return (value, now, ease) => {
    if (was === undefined) param.value = value;
    else if (abs(value - was) < 0.002 * abs(was) + 1e-5) return;
    else param.setTargetAtTime(value, now, ease);
    was = value;
  };
}

// How the water in a boiler sounds, for Boil in voiceParts.js: t degrees over a fire that glows so much, while so much of the
// steam that it can make is drawn off. It sings before it boils. With the fire out it is still.
const rise = (x, a, b) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export function waters(state, t, glow, drawn, share = 1) {
  const hot = clamp(1.6 * glow) * share;
  state.sing = hot * rise(t, 45, 85) * (1 - rise(t, 92, 104)) || 0;
  state.boil = hot * rise(t, 95, 110) * (0.35 + 0.65 * clamp(drawn)) || 0;
  return state;
}

// The top in Hz of what so many metres of air let through.
export const airTop = (ctx, far) => min(ctx.sampleRate * 0.45, 3490 / sqrt(max(0.001, far / 1000)));

// The way of one output: air, loudness and direction. The nodes head, level and tail are
// still to be connected.
export function makeChain(ctx) {
  const head = ctx.createBiquadFilter(), level = ctx.createGain(), tail = ctx.createPanner();
  head.type = "lowpass";
  head.Q.value = -3;
  tail.panningModel = "HRTF";
  tail.rolloffFactor = 0;
  const x = dial(tail.positionX), y = dial(tail.positionY), z = dial(tail.positionZ);
  // at is a direction in the axes of the head.
  const point = (at, now, ease) => {
    x(at.x, now, ease);
    y(at.y, now, ease);
    z(at.z, now, ease);
  };
  return {
    head, level, tail, air: dial(head.frequency), gain: dial(level.gain), point,
    // at leads from the ear to the sound in the axes of the scene, and inverse turns it into
    // those of the head. A sound right at the ear, with close at 1, has no direction. It is
    // drawn gently to the front.
    aim(at, inverse, close, now, ease = 0.03 + 0.12 * close) {
      at.applyQuaternion(inverse);
      at.z -= 0.8 * close;
      point(at.normalize(), now, ease);
    },
  };
}

export class PlacedVoice {
  constructor(ctx, name, count, processorOptions) {
    this.ctx = ctx;
    this.node = new AudioWorkletNode(ctx, name, { numberOfInputs: 0, numberOfOutputs: count, outputChannelCount: Array(count).fill(1), processorOptions });
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.chains = [];
    this.halls = []; // nodes that hang on out beside the chains
    this.sent = null;
    this.wait = this.away = 0;
  }
  // Fades in, with every output on a chain of its own.
  open(mix, outlets) {
    const { ctx, node, out } = this;
    out.gain.setTargetAtTime(1, ctx.currentTime, 0.12);
    out.connect(mix);
    this.chains = outlets.map((outlet, i) => {
      const way = makeChain(ctx);
      node.connect(way.head, i).connect(way.level).connect(way.tail).connect(out);
      return { outlet, ...way };
    });
  }
  // Is it time for the next message?
  due(dt) {
    this.wait -= dt;
    if (this.wait > 1e-3) return false;
    this.wait = max(0, this.wait) + RATE;
    return true;
  }
  // Tells the state, if anything in it has moved.
  send(state) {
    const { sent } = this;
    if (sent && Object.keys(state).every((key) => abs(state[key] - sent[key]) <= 0.003)) return;
    this.sent = Object.assign(sent ?? {}, state);
    this.node.port.postMessage({ set: state });
  }
  end(done) {
    const { ctx, out, node, chains, halls } = this;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => {
      node.port.postMessage({ end: true });
      node.disconnect();
      for (const { tail } of chains) tail.disconnect();
      for (const hall of halls) hall.disconnect();
      out.disconnect();
      done?.();
    }, 1200);
  }
}

// A voice whose outputs stand at places of their own, by their names, in the axes of the scene. One
// without a place is silent.
const at = new Vector3(), inverse = new Quaternion();
export class SpotVoice extends PlacedVoice {
  constructor({ ctx, mix }, name, outputs, outlets, seed) {
    super(ctx, name, outputs.length, { seed });
    this.outputs = outputs;
    this.open(mix, outlets);
    for (const { level } of this.chains) level.gain.value = 0;
  }
  place(places, camera) {
    const { ctx, outputs } = this, now = ctx.currentTime;
    inverse.copy(camera.quaternion).invert();
    this.chains.forEach(({ outlet, air, gain, aim }, i) => {
      const spot = places[outputs[i]];
      if (!spot) return void gain(0, now, 0.1);
      at.copy(spot).sub(camera.position);
      const far = at.length();
      air(airTop(ctx, far), now, 0.04);
      gain(outlet.level / sqrt(1 + (far / outlet.ref) ** 2), now, 0.04);
      aim(at, inverse, clamp(1 - far / 0.7), now, 0.04);
    });
  }
  tell(state, dt) { if (this.due(dt)) this.send(state); }
}

// The file of a worklet, fetched when it is first asked for. sounds and voice are its names
// in the warnings.
export function loader(file, sounds, voice) {
  const modules = new WeakMap(), fail = (error) => console.warn(`${sounds} unavailable`, error);
  return {
    ready(ctx) {
      if (!modules.has(ctx)) {
        modules.set(ctx, false);
        if (!ctx.audioWorklet || typeof AudioWorkletNode === "undefined") fail("No AudioWorklet");
        else ctx.audioWorklet.addModule(file).then(() => modules.set(ctx, true), fail);
      }
      return modules.get(ctx);
    },
    // The voice that make() gives, or null if there is none to be had. release is called if
    // it fails later.
    start(ctx, make, release) {
      try {
        const made = make();
        made.node.onprocessorerror = () => {
          console.warn(`${voice} failed`);
          modules.set(ctx, false);
          release();
        };
        return made;
      } catch (error) {
        fail(error);
        modules.set(ctx, false);
        return null;
      }
    },
  };
}

// The voices of machines that come and go, by their keys. Only the first few within hearing
// get one, and a voice is let go after some seconds of patience out of hearing.
export function voicesByKey({ ready, start }, most, patience) {
  const voices = new Map();
  let alive = 0;
  function release(key) {
    const voice = voices.get(key);
    if (voices.delete(key)) voice.end(() => alive--);
  }
  return {
    get: (key) => voices.get(key),
    // The voice of a machine far metres away that is heard within reach. Undefined if it has
    // none now, and null if the worklet fails.
    near(ctx, key, far, reach, dt, make) {
      let voice = voices.get(key);
      const heard = far < reach * (voice ? 1.1 : 1);
      if (!voice) {
        if (!heard || !ready(ctx) || alive >= most) return;
        voice = start(ctx, make, () => release(key));
        if (!voice) return null;
        alive++;
        voices.set(key, voice);
      }
      voice.away = heard ? 0 : voice.away + dt;
      if (voice.away > patience) return release(key);
      return voice;
    },
    // Lets go of all whose key is not in this set.
    keep(keys) { for (const key of [...voices.keys()]) if (!keys.has(key)) release(key); },
  };
}

// Has a clock stood still for a while, as it does while the walk is paused?
export function pause() {
  let was, still = 0;
  return (clock, dt) => {
    still = clock === was ? still + dt : 0;
    was = clock;
    return still > 0.25;
  };
}
