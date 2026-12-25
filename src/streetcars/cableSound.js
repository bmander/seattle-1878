import { Quaternion, Vector3 } from "three";
import { quiet } from "./cableVoice.js";
import { BITE } from "./cable.js";
import { axles } from "../later/fleet/streetcars.js";
import { PlacedVoice, airTop, loader, pause, voicesByKey } from "../machinery/placedVoice.js";
import { clamp } from "../maths.js";
// Places the voices of the cable cars in the town. Each car near enough to hear is one
// worklet with four outputs, each with its own place on the car and its own fall.
const { abs, min } = Math;
const MOST = 3;
const NEAR = 45, FAR = 160; // metres, for a car at rest and for one on her way
const PATIENCE = 4; // seconds before a distant voice is let go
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

class Voice extends PlacedVoice {
  constructor({ ctx, mix }, { spec }) {
    const wheels = [];
    let back = 0;
    for (const o of spec.cars) {
      for (const [s] of axles(o)) wheels.push(s - back - o.long / 2);
      back += o.long + (o.gap ?? 0.7);
    }
    super(ctx, "cable-voice", outlets.length, { wheels });
    this.open(mix, outlets);
    this.state = quiet();
    this.paused = pause();
  }
  place({ model }, camera) {
    const { ctx } = this, now = ctx.currentTime, { matrixWorld } = model.bodies[0];
    for (const { outlet, air, gain, aim } of this.chains) {
      at.copy(model.places[outlet.place]).applyMatrix4(matrixWorld).sub(camera.position);
      const far = at.length();
      air(airTop(ctx, far), now, 0.04);
      gain(outlet.level * (1 + (far / outlet.ref) ** 2) ** (-outlet.fall / 2), now, 0.04);
      aim(at, inverse, clamp(1 - far / 0.7), now);
    }
  }
  tell({ machine: car }, dt) {
    // The latches click over their teeth, and the cord rings the bell of the conductor.
    const teeth = ["grip", "wheel", "track"].map((id) => Math.round(car.ctl[id] * TEETH));
    if (this.teeth && teeth.some((n, i) => n !== this.teeth[i])) this.strike("latch", 0.32);
    this.teeth = teeth;
    if (this.cord !== undefined && this.cord !== car.ctl.rear) this.hear("cord", car.ctl.rear ? 1 : 0);
    this.cord = car.ctl.rear;
    const held = this.paused(car.clock, dt);
    if (this.due(dt)) this.send(listen(car, this.state, held));
  }
  hear(type, detail) { for (const blow of strikesFor(type, detail)) this.strike(...blow); }
  strike(name, level = 1, wait = 0) { this.node.port.postMessage({ strike: [[name, level, wait]] }); }
}

// getField gives { ctx, mix, camera }, or null while nothing can be heard.
export function sounds(getField) {
  const voices = voicesByKey(loader("cable-voice.js", "Cable car sounds", "A cable car voice"), MOST, PATIENCE);
  return {
    update(cars, dt) {
      const field = getField();
      if (!field) return;
      const { ctx, camera } = field;
      inverse.copy(camera.quaternion).invert();
      // The nearest first, so that they get the voices.
      const near = cars.map((thing) => ({ thing, far: thing.aboard ? 0 : at.setFromMatrixPosition(thing.model.bodies[0].matrixWorld).distanceTo(camera.position) })).sort((a, b) => a.far - b.far);
      for (const { thing, far } of near) {
        const voice = voices.near(ctx, thing.spec.key, far, thing.machine.busy ? FAR : NEAR, dt, () => new Voice(field, thing));
        if (voice === null) return;
        if (!voice) continue;
        voice.place(thing, camera);
        voice.tell(thing, dt);
      }
      voices.keep(new Set(cars.map(({ spec }) => spec.key)));
    },
    // An event of the machine, as take() gives it.
    hear(thing, type, detail) { voices.get(thing.spec.key)?.hear(type, detail); },
    // A single blow: gong, ting, latch, jaws, fall, link, snap or crash.
    strike(thing, name, level, wait) { voices.get(thing.spec.key)?.strike(name, level, wait); },
  };
}
