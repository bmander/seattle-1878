import { Quaternion, Vector3 } from "three";
import { PlacedVoice, airTop, loader, pause, voicesByKey } from "../machinery/placedVoice.js";
import { clamp } from "../maths.js";
import { build } from "./electric.js";
import { quiet } from "./electricVoice.js";
// Places the voices of the electric cars in the street, as src/engines/engineSound.js
// does for the locomotives. Each car near enough to hear is one worklet with four
// outputs, and each output has its own place on the car.
const { exp, floor, min } = Math;
const MOST = 3; // voices at once
const NEAR = 40, FAR = 260; // metres, for a car at rest and for one that runs
const PATIENCE = 3; // seconds before a distant voice is let go

// In the order of the outputs of the voice. ref is the distance in metres where a sound
// begins to fall, and fall its power of distance. inside is the share that comes to
// those aboard, and shut the top of what floor and roof let through, in Hz.
const outlets = [
  { place: "wire", level: 0.42, ref: 2.2, fall: 1, inside: 0.6, shut: 5200 },
  { place: "gear", level: 0.62, ref: 2.2, fall: 1, inside: 0.72, shut: 3600 },
  { place: "cab", level: 0.9, ref: 1.4, fall: 1.1, inside: 1, shut: 18000 },
  { place: "gong", level: 0.8, ref: 3.2, fall: 0.85, inside: 0.75, shut: 9000 },
];

// What the voice has to know of the build of a car.
export function fit(spec) {
  const m = build(spec), o = spec.cars[0];
  // No two gongs are cast alike.
  const chance = [...String(spec.id ?? spec.key ?? "")].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) / 997;
  return { radius: m.wheel, gears: m.gears, gong: 520 + 90 * chance, wheels: [o.base / 2, -o.base / 2], seed: 1889 + floor(chance * 1e6) };
}
// What the machine does now, in the words of the voice.
export function listen(car, state = quiet(), held = false) {
  const { ctl } = car, on = held ? 0 : 1;
  state.speed = car.v * on;
  state.rim = car.rim * on;
  state.load = clamp(car.amps / car.rated, 0, 2) * on;
  state.wire = car.live ? 1 : 0;
  state.draw = clamp(car.draw / 100) * on;
  state.brake = ctl.brake;
  state.bend = car.moving ? car.bend : 0;
  state.slip = car.slipping ? on : 0;
  state.sand = ctl.sand && car.box > 0 ? 1 : 0;
  state.buck = car.bucking ? on * min(1, car.amps / 150) : 0;
  state.drag = car.wrecked === "track" ? 1 : 0;
  return state;
}
// The blows that belong to an event of the machine, as [name, level, wait].
export function strikesFor(type, detail) {
  const k = typeof detail === "number" ? detail : 1;
  switch (type) {
    case "gong": return [["gong", 0.8, 0]];
    case "notch": return [["notch", 0.7, 0]];
    case "spark": return [["spark", 0.25 + 0.75 * k, 0]];
    case "fuse": return [["fuse", 1, 0]];
    case "fitted": return [["switch", 0.6, 0]];
    case "wheel": return [["wheel", 1, 0]];
    case "hook": return [["wheel", 0.7, 0], ["clank", 0.15, 0.1]];
    case "dewire": return [["spark", 1, 0], ["clank", 0.3, 0.06], ["clank", 0.2, 0.31], ["clank", 0.12, 0.52]];
    case "jerk": return [["clank", 0.35 * k, 0]];
    case "bump": return [["clank", 0.3 + 0.7 * k, 0], ["clank", 0.3 * k, 0.12]];
    case "wreck":
      return detail === "motor" ? [["fuse", 0.7, 0], ["spark", 1, 0.05], ["clank", 0.4, 0.1]]
        : detail === "rheostat" ? [["fuse", 0.5, 0], ["spark", 1, 0.03], ["spark", 0.7, 0.3]]
          : detail === "block" ? [["crash", 1, 0], ["clank", 0.8, 0.25]]
            : [["crash", 0.7, 0], ["crash", 1, 0.4], ["clank", 1, 0.8]];
    default: return [];
  }
}
// The clicks of what a hand moves, that the machine does not tell. was keeps the last state.
export function clicks({ ctl }, was) {
  const now = { pawl: floor(ctl.brake * 24), breaker: +ctl.breaker, lamps: +ctl.lamps, reverse: Math.round(ctl.reverse) }, out = [];
  if (was.pawl !== undefined) {
    // The dog drops over the teeth only while the chain is wound on.
    if (now.pawl > was.pawl) out.push(["pawl", 0.7, 0]);
    if (now.breaker !== was.breaker) out.push(["switch", 1, 0]);
    if (now.lamps !== was.lamps) out.push(["switch", 0.35, 0]);
    if (now.reverse !== was.reverse) out.push(["notch", 0.9, 0]);
  }
  Object.assign(was, now);
  return out;
}

const at = new Vector3(), inverse = new Quaternion();

class Voice extends PlacedVoice {
  constructor({ ctx, mix }, car) {
    super(ctx, "electric-voice", outlets.length, fit(car.spec));
    this.open(mix, outlets);
    this.state = quiet();
    this.paused = pause();
    this.was = {};
    this.inside = car.aboard ? 1 : 0;
  }
  place({ model, aboard }, camera, dt) {
    const { ctx } = this, now = ctx.currentTime, { matrixWorld } = model.bodies[0];
    this.inside += ((aboard ? 1 : 0) - this.inside) * (1 - exp(-dt * 5));
    const { inside } = this;
    for (const { outlet, air, gain, aim } of this.chains) {
      at.copy(model.places[outlet.place]).applyMatrix4(matrixWorld).sub(camera.position);
      const far = at.length();
      air(min(airTop(ctx, far), 22000 * (outlet.shut / 22000) ** inside), now, 0.04);
      gain(outlet.level * (1 + (outlet.inside - 1) * inside) * (1 + (far / outlet.ref) ** 2) ** (-outlet.fall / 2), now, 0.04);
      aim(at, inverse, clamp(1 - far / 0.7), now);
    }
  }
  tell(car, dt) {
    for (const blow of clicks(car, this.was)) this.strike(...blow);
    const held = this.paused(car.clock, dt);
    if (this.due(dt)) this.send(listen(car, this.state, held));
  }
  strike(name, level = 1, wait = 0) { this.node.port.postMessage({ strike: [[name, level, wait]] }); }
}

// getField gives { ctx, mix, camera }, or null while nothing can be heard.
export function sounds(getField) {
  const voices = voicesByKey(loader("electric-voice.js", "Sounds of the electric cars", "The voice of an electric car"), MOST, PATIENCE);
  const machine = (car) => car.car ?? car.machine;
  const strike = (car, name, level, wait) => {
    const voice = voices.get(car.spec.id);
    if (!voice) return;
    // name may be an event of the machine, with its detail.
    const blows = strikesFor(name, level);
    if (blows.length) for (const blow of blows) voice.strike(...blow);
    else voice.strike(name, typeof level === "number" ? level : 1, wait);
  };
  return {
    update(cars, dt) {
      const field = getField();
      if (!field) return;
      const { ctx, camera } = field;
      voices.keep(new Set(cars.map((c) => c.spec.id)));
      inverse.copy(camera.quaternion).invert();
      const reach = (car) => at.setFromMatrixPosition(car.model.bodies[0].matrixWorld).distanceTo(camera.position);
      // The nearest first, since only a few have a voice.
      for (const [car, far] of cars.map((c) => [c, c.aboard ? 0 : reach(c)]).sort((a, b) => a[1] - b[1])) {
        const voice = voices.near(ctx, car.spec.id, far, machine(car).busy ? FAR : NEAR, dt, () => new Voice(field, car));
        if (voice === null) return;
        if (!voice) continue;
        voice.place(car, camera, dt);
        voice.tell(machine(car), dt);
      }
    },
    strike, hear: strike,
  };
}
