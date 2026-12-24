import { Quaternion, Vector3 } from "three";
import { quiet } from "./cableVoice.js";
import { BITE } from "./cable.js";
import { dial } from "../engines/engineSound.js";
import { axles } from "../later/fleet/streetcars.js";
import { clamp } from "../maths.js";
// Places the voices of the cable cars in the town. Each car near enough to hear is one
// worklet with four outputs, each with its own place on the car and its own fall.
const { abs, max, min, sqrt } = Math;
const MOST = 3;
const NEAR = 45, FAR = 160; // metres, for a car at rest and for one on her way
const PATIENCE = 4; // seconds before a distant voice is let go
const RATE = 1 / 60;
const TEETH = 18; // clicks of the latch from one end of a quadrant to the other

// In the order of the outputs of the voice. ref is the distance in metres where a sound
// begins to fall, and fall its power of distance.
const outlets = [
  { place: "grip", level: 0.5, ref: 1.8, fall: 1.05 },
  { place: "gear", level: 0.5, ref: 2.2, fall: 1 },
  { place: "cord", level: 0.8, ref: 1.4, fall: 1.1 },
  { place: "gong", level: 0.9, ref: 3.2, fall: 0.85 },
];

// The blows that belong to an event of the car, as [name, level, wait].
export function strikesFor(type, detail) {
  const k = detail ?? 1;
  switch (type) {
    case "gong": return [["gong", 0.55, 0]];
    // The conductor's bell: one stroke puts the brake on, two take it off.
    case "cord": return k ? [["ting", 0.6, 0]] : [["ting", 0.6, 0], ["ting", 0.55, 0.32]];
    case "take": return [["jaws", 0.5, 0]];
    case "miss": return [["latch", 0.8, 0], ["jaws", 0.25, 0.03]];
    case "drop": return [["fall", 0.6, 0.05]];
    case "slot": return [["crash", 0.4, 0], ["snap", 0.6, 0]];
    case "strand": return [["snap", 0.6, 0]];
    case "turn": return [["link", 0.3, 0], ["fall", 0.4, 0.5], ["link", 0.4, 1.1]];
    case "jolt": return [["link", 0.6 * k, 0], ["link", 0.35 * k, 0.12]];
    case "bump": return [["link", 0.7 * k, 0], ["crash", 0.25 * k, 0.02]];
    case "wreck": return k === "burnt" ? [["snap", 1, 0]] : k === "thrown" ? [["link", 1, 0], ["crash", 0.3, 0.1]] : [["crash", 0.9, 0], ["link", 0.9, 0.25], ["crash", 0.35, 0.7]];
    default: return [];
  }
}

// What the car does now, in the words of the voice.
export function listen(car, state = quiet(), held = false) {
  const { ctl } = car, bite = car.caught ? clamp((car.bite - BITE) / (1 - BITE)) : 0;
  state.speed = car.v * car.way;
  state.rope = car.rope;
  state.caught = car.caught ? 1 : 0;
  state.bite = bite;
  state.slip = car.slipping ? abs(car.slip) : 0;
  state.heat = clamp(car.heat / 330);
  state.strand = car.strand ? min(1, car.rope) : 0;
  state.wheel = ctl.wheel;
  state.track = ctl.track;
  state.rear = car.rear;
  state.bend = abs(car.route.curve(car.s - (car.way * car.length) / 2));
  state.wedge = car.wedged ? 1 : 0;
  if (held) state.speed = state.rope = state.slip = 0;
  return state;
}

const at = new Vector3(), inverse = new Quaternion();

class Voice {
  constructor({ ctx, mix }, { spec }) {
    this.ctx = ctx;
    const wheels = [];
    let back = 0;
    for (const o of spec.cars) {
      for (const [s] of axles(o)) wheels.push(s - back - o.long / 2);
      back += o.long + (o.gap ?? 0.7);
    }
    this.node = new AudioWorkletNode(ctx, "cable-voice", { numberOfInputs: 0, numberOfOutputs: 4, outputChannelCount: [1, 1, 1, 1], processorOptions: { wheels } });
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.gain.setTargetAtTime(1, ctx.currentTime, 0.12);
    this.out.connect(mix);
    this.chains = outlets.map((outlet, i) => {
      const air = ctx.createBiquadFilter(), gain = ctx.createGain(), pan = ctx.createPanner();
      air.type = "lowpass";
      air.Q.value = -3;
      pan.panningModel = "HRTF";
      pan.rolloffFactor = 0;
      this.node.connect(air, i).connect(gain).connect(pan).connect(this.out);
      return { outlet, pan, air: dial(air.frequency), gain: dial(gain.gain), x: dial(pan.positionX), y: dial(pan.positionY), z: dial(pan.positionZ) };
    });
    this.state = quiet();
    this.sent = null;
    this.wait = this.away = this.still = 0;
  }
  place({ model }, camera) {
    const { ctx } = this, now = ctx.currentTime, { matrixWorld } = model.bodies[0];
    for (const { outlet, air, gain, x, y, z } of this.chains) {
      at.copy(model.places[outlet.place]).applyMatrix4(matrixWorld).sub(camera.position);
      const far = at.length(), km = max(0.001, far / 1000), close = clamp(1 - far / 0.7);
      air(min(ctx.sampleRate * 0.45, 3490 / sqrt(km)), now, 0.04);
      gain(outlet.level * (1 + (far / outlet.ref) ** 2) ** (-outlet.fall / 2), now, 0.04);
      at.applyQuaternion(inverse);
      at.z -= 0.8 * close; // what is right at the ear has no direction
      at.normalize();
      const ease = 0.03 + 0.12 * close;
      x(at.x, now, ease);
      y(at.y, now, ease);
      z(at.z, now, ease);
    }
  }
  tell({ car }, dt) {
    // The latches click over their teeth, and the cord rings the bell of the conductor.
    const teeth = ["grip", "wheel", "track"].map((id) => Math.round(car.ctl[id] * TEETH));
    if (this.teeth && teeth.some((n, i) => n !== this.teeth[i])) this.strike("latch", 0.32);
    this.teeth = teeth;
    if (this.cord !== undefined && this.cord !== car.ctl.rear) this.strike("cord", car.ctl.rear ? 1 : 0);
    this.cord = car.ctl.rear;
    // The clock of the machine stands still while the walk is paused.
    this.still = car.clock === this.clock ? this.still + dt : 0;
    this.clock = car.clock;
    this.wait -= dt;
    if (this.wait > 1e-3) return;
    this.wait = max(0, this.wait) + RATE;
    const { sent } = this, state = listen(car, this.state, this.still > 0.25);
    if (sent && Object.keys(state).every((key) => abs(state[key] - sent[key]) <= 0.003)) return;
    this.sent = Object.assign(sent ?? {}, state);
    this.node.port.postMessage({ set: state });
  }
  // By the name of an event of the machine, or of a single blow of the voice.
  strike(name, level = 1, wait = 0) {
    const blows = strikesFor(name, level);
    this.node.port.postMessage({ strike: blows.length ? blows.map(([n, l, w]) => [n, l, w + wait]) : [[name, level, wait]] });
  }
  end(done) {
    const { ctx, out, node, chains } = this;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => {
      node.port.postMessage({ end: true });
      node.disconnect();
      for (const { pan } of chains) pan.disconnect();
      out.disconnect();
      done();
    }, 1200);
  }
}

// getField gives { ctx, mix, camera }, or null while nothing can be heard.
export function sounds(getField) {
  const voices = new Map(), modules = new WeakMap();
  let alive = 0;
  // The worklet is fetched when the first car comes within hearing.
  function ready(ctx) {
    if (!modules.has(ctx)) {
      modules.set(ctx, false);
      const fail = (error) => console.warn("Cable car sounds unavailable", error);
      if (!ctx.audioWorklet || typeof AudioWorkletNode === "undefined") fail("No AudioWorklet");
      else ctx.audioWorklet.addModule("cable-voice.js").then(() => modules.set(ctx, true), fail);
    }
    return modules.get(ctx);
  }
  function release(key) {
    const voice = voices.get(key);
    if (voices.delete(key)) voice.end(() => alive--);
  }
  function start(field, thing) {
    try {
      const voice = new Voice(field, thing), { key } = thing.spec;
      alive++;
      voice.node.onprocessorerror = () => {
        console.warn("A cable car voice failed");
        modules.set(field.ctx, false);
        release(key);
      };
      voices.set(key, voice);
      return voice;
    } catch (error) {
      console.warn("Cable car sounds unavailable", error);
      modules.set(field.ctx, false);
    }
  }
  return {
    update(cars, dt) {
      const field = getField();
      if (!field) return;
      const { ctx, camera } = field, seen = new Set();
      inverse.copy(camera.quaternion).invert();
      // The nearest first, so that they get the voices.
      const near = cars.map((thing) => ({ thing, far: thing.aboard ? 0 : at.setFromMatrixPosition(thing.model.bodies[0].matrixWorld).distanceTo(camera.position) })).sort((a, b) => a.far - b.far);
      for (const { thing, far } of near) {
        const { spec: { key }, car } = thing;
        let voice = voices.get(key);
        const heard = far < (car.busy ? FAR : NEAR) * (voice ? 1.1 : 1);
        seen.add(key);
        if (!voice) {
          if (!heard || !ready(ctx) || alive >= MOST) continue;
          voice = start(field, thing);
          if (!voice) return;
        }
        voice.away = heard ? 0 : voice.away + dt;
        if (voice.away > PATIENCE) { release(key); continue; }
        voice.place(thing, camera);
        voice.tell(thing, dt);
      }
      // Cars that are no longer there.
      for (const key of [...voices.keys()]) if (!seen.has(key)) release(key);
    },
    // name is an event of the machine (gong, take, drop, wreck ...) with its detail, or a
    // single blow: gong, ting, latch, jaws, fall, link, snap or crash.
    strike(thing, name, level, wait) { voices.get(thing.spec.key)?.strike(name, level, wait); },
  };
}
