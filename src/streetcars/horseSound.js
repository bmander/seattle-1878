import { Quaternion, Vector3 } from "three";
import { PlacedVoice, airTop, loader, pause, voicesByKey } from "../machinery/placedVoice.js";
import { clamp } from "../maths.js";
import { quiet } from "./horseVoice.js";
// Places the voices of the horse cars in the street. Each car near enough to hear is one
// worklet with four outputs, each with its own place on the car and its own fall.
const { floor, min } = Math;
const MOST = 3; // voices at once
const NEAR = 35, FAR = 140; // metres, for a car at rest and for one on her way
const PATIENCE = 4; // seconds before a distant voice is let go

// In the order of the outputs of the voice. ref is the distance in metres where a sound
// begins to fall, and fall its power of distance.
const outlets = [
  { place: "team", level: 0.75, ref: 2.4, fall: 1 },
  { place: "gear", level: 0.5, ref: 2.2, fall: 1 },
  { place: "cab", level: 0.8, ref: 1.4, fall: 1.1 },
  { place: "gong", level: 0.75, ref: 3.2, fall: 0.85 },
];

// What the voice has to know of the build of a car. No two gongs are cast alike.
export function fit(spec) {
  const chance = [...String(spec.id ?? "")].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) / 997, { base } = spec.cars[0];
  return { gong: 610 + 90 * chance, wheels: [base / 2, -base / 2], seed: 1884 + floor(chance * 1e6) };
}
// What the car does now, in the words of the voice.
export function listen(car, state = quiet(), held = false) {
  state.speed = held ? 0 : car.v;
  state.brake = car.ctl.brake;
  state.bend = car.moving ? car.bend : 0;
  state.slip = car.sliding && !held ? 1 : 0;
  state.drag = car.wrecked === "track" ? 1 : 0;
  state.breath = held || car.wrecked ? 0 : clamp(1.1 - car.wind) * 0.9;
  return state;
}
// The blows that belong to an event of the machine, as [name, level, wait].
export function strikesFor(type, detail) {
  const k = typeof detail === "number" ? detail : 1;
  switch (type) {
    case "gong": return [["gong", 0.7, 0]];
    case "lines": return [["lines", k, 0], ["lines", 0.6 * k, 0.16]];
    case "jerk": return [["jingle", k, 0], ["clank", 0.25 * k, 0.02]];
    case "blown": return [["snort", 0.9, 0.2], ["snort", 0.7, 1.5]];
    case "stuck": return [["snort", 0.8, 0]];
    case "round": return [["jingle", 1, 0.2], ["jingle", 0.7, 0.8]];
    case "hitched": return [["jingle", 1, 0], ["clank", 0.15, 0.1], ["snort", 0.5, 1]];
    case "bump": return [["clank", 0.3 + 0.7 * k, 0], ["clank", 0.3 * k, 0.12]];
    case "wreck":
      return detail === "heels" ? [["crash", 0.7, 0], ["snort", 1, 0.1], ["crash", 0.5, 0.35], ["jingle", 1, 0.5]]
        : detail === "block" ? [["crash", 1, 0], ["clank", 0.8, 0.25]]
          : [["crash", 0.7, 0], ["crash", 1, 0.4], ["clank", 1, 0.8]];
    default: return [];
  }
}

const at = new Vector3(), inverse = new Quaternion();

class Voice extends PlacedVoice {
  constructor({ ctx, mix }, { spec }) {
    super(ctx, "horse-voice", outlets.length, fit(spec));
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
  tell(car, falls, dt) {
    // The dog drops over the teeth only while the chain is wound on.
    const pawl = floor(car.ctl.brake * 24), lamp = car.ctl.headlamp;
    if (pawl > (this.pawl ?? pawl)) this.strike("pawl", 0.7);
    if (lamp !== (this.lamp ?? lamp)) this.strike("switch", 0.5);
    this.pawl = pawl;
    this.lamp = lamp;
    // Hooves that came down in one frame came down at slightly different times.
    falls.forEach((level, i) => this.strike("hoof", level, i * min(0.03, dt / falls.length)));
    const held = this.paused(car.clock, dt);
    if (this.due(dt)) this.send(listen(car, this.state, held));
  }
  strike(name, level = 1, wait = 0) { this.node.port.postMessage({ strike: [[name, level, wait]] }); }
}

// getField gives { ctx, mix, camera }, or null while nothing can be heard.
export function sounds(getField) {
  const voices = voicesByKey(loader("horse-voice.js", "Sounds of the horse cars", "The voice of a horse car"), MOST, PATIENCE);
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
        const { falls } = car.model, voice = voices.near(ctx, car.spec.id, far, car.machine.busy ? FAR : NEAR, dt, () => new Voice(field, car));
        if (voice === null) return;
        if (!voice) continue;
        voice.place(car, camera);
        voice.tell(car.machine, falls, dt);
      }
    },
    hear(car, type, detail) {
      const voice = voices.get(car.spec.id);
      if (voice) for (const blow of strikesFor(type, detail)) voice.strike(...blow);
    },
  };
}
