import { Quaternion, Vector3 } from "three";
import { bellSwing } from "./engines.js";
import { quiet } from "./engineVoice.js";
import { PlacedVoice, airTop, loader, pause, voicesByKey, waters } from "../machinery/placedVoice.js";
import { clamp } from "../maths.js";
export { dial } from "../machinery/placedVoice.js";
// Places the voices of the locomotives in the evening. Each engine near enough to
// hear is one worklet with four outputs. Each output has its own place on the
// machine, its own distance and its own share of the air between.
const { abs, exp, floor, max, min, PI, sign, sqrt } = Math;

const MOST = 3;
const NEAR = 90, FAR = 700; // metres, for an engine at rest and for one at work
const PATIENCE = 4; // seconds before a distant voice is let go

// In the order of the outputs of the voice. ref is the distance in metres where
// a sound begins to fall, and fall its power of distance. inside is the share that
// comes into the cab, and shut the top of what the roof and floor let through, in Hz.
const outlets = [
  { place: "stack", level: 0.62, ref: 2.6, fall: 0.95, inside: 0.85, shut: 2600 },
  { place: "cab", level: 1.3, ref: 1.6, fall: 1, inside: 1, shut: 18000 },
  { place: "gear", level: 0.5, ref: 2.2, fall: 1, inside: 0.75, shut: 4200 },
  { place: "dome", level: 1, ref: 4, fall: 0.8, inside: 0.6, shut: 7500 },
];

// The whistle carries furthest. While it blows, the outlet it shares with the bell
// and the valve reaches this many times further.
const CARRY = 3.5;
// With these, a blow of level 1 is as loud as it should be beside the other sounds.
const blows = { bell: 0.27, door: 0.2, log: 0.4, crash: 0.45 };

// What the voice has to know of the build of an engine and its train.
function build({ spec, model, loco }) {
  const { boiler, axles, truck = [], guides = [] } = spec.look, cars = [], { trucks = [-0.32, 0.32], axles: pair = [-0.75, 0.75], length, gap, load = true, count } = spec.cars ?? {};
  // Cars that come and go sound as those with which she was first heard, or as four of the common kind.
  const string = spec.cars ? Array.from({ length: count }, () => ({ length, gap })) : loco.behind.length + loco.before.length ? [...loco.behind, ...loco.before] : Array(4).fill({ length: 10, gap: 0.7 });
  let front = 0;
  for (const car of string) {
    for (const s of trucks) for (const a of pair) {
      const back = front + car.length / 2 + (spec.cars ? s : s * car.length) + a;
      cars.push([-back, (load ? 0.9 : 0.7) / (1 + back / 7)]);
    }
    front += car.length + car.gap;
  }
  return {
    bore: spec.bore, stack: model.places.stack.y - boiler[0] + boiler[1],
    pitch: spec.whistle.pitch, bell: spec.bell, wheels: [...axles, ...truck, ...guides], cars,
  };
}

// What the machine does now, in the words of the voice.
function listen({ spec, loco, trestle }, state, held) {
  const { ctl, feeding, wrecked } = loco;
  const p = loco.pressure / spec.pressure, chest = clamp(loco.chest / spec.pressure);
  let injector = 0, pump = 0;
  for (let i = 0; i < feeding.length; i++)
    if (feeding[i] > 0) spec.feeds[i].kind === "pump" ? pump++ : (injector += 0.8);
  state.theta = loco.theta;
  state.turns = loco.turns;
  state.speed = loco.v;
  state.gear = sign(ctl.reverse) || 1;
  state.beat = loco.beat;
  state.chest = chest;
  state.cutoff = loco.cutoff;
  state.pressure = clamp(p);
  state.cocks = ctl.cocks || wrecked === "head" ? 1 : 0;
  state.blower = ctl.blower;
  // The valve roars as it lifts and sinks to a hiss before it shuts. Under good
  // pressure it always feathers a little. That is the simmer of a standing engine.
  state.safety = loco.popped ? 0.2 + 0.2 * clamp((p - 0.965) / 0.05) : 0.025 * clamp((p - 0.5) / 0.4);
  state.whistle = loco.pressure > 30 ? ctl.whistle : 0;
  state.injector = min(1, injector);
  state.pump = min(1, pump);
  state.door = ctl.door ? 0.5 : 0; // a full 1 drowns the engine
  state.glow = loco.fire.glow;
  waters(state, loco.boiler.t, loco.fire.glow, loco.drawn / (0.6 * spec.grate));
  state.brake = max(ctl.brake, loco.crewed ? 0.6 * loco.brakes : 0);
  state.bend = abs(loco.line.curve(loco.s - spec.length / 2));
  state.trestle = trestle;
  state.knock = loco.knocking ? clamp(0.35 + loco.trouble / 17) : 0;
  state.slip = loco.slipping ? 1 : 0;
  state.wood = spec.fuel.name === "cordwood" ? 1 : 0;
  // A dropped plug blows into the fire and up the stack, a broken head into the open.
  state.blowdown = wrecked === "plug" ? sqrt(state.pressure) : wrecked === "head" ? chest : 0;
  // Fewer cars make less noise, whichever end of her they are on.
  state.train = sqrt((loco.before.length + (loco.coupled ? loco.behind.length : 0)) / (spec.cars?.count ?? 6));
  // While the walk is paused she stands and simmers, wherever the cranks are.
  if (held) state.turns = state.speed = state.beat = state.whistle = state.pump = state.knock = 0;
  return state;
}

// The blows that belong to an event of the locomotive, as [name, level, wait].
export function strikesFor(type, detail, spec) {
  const wood = spec.fuel.name === "cordwood", k = detail ?? 1;
  switch (type) {
    case "stoke": return wood ? [["log", 0.8, 0], ["log", 0.6, 0.27], ["log", 0.75, 0.6]] : [["scoop", 1, 0], ["tip", 1, 0.55]];
    case "noFuel": return wood ? [] : [["scoop", 0.5, 0]];
    case "shut": return [["latch", 0.5, 0]];
    // The slack runs back through the train.
    case "slack": return [["link", 0.7 * k, 0], ["link", 0.42 * k, 0.11], ["link", 0.26 * k, 0.2], ["link", 0.16 * k, 0.28]];
    case "couple": return [["link", k, 0], ["link", 0.5 * k, 0.09], ["link", 0.3 * k, 0.21]];
    case "pin": return [["link", 0.3, 0], ["latch", 0.8, 0.07]];
    case "bump": return [["link", k, 0], ["crash", 0.3 * k, 0.02], ["link", 0.5 * k, 0.16]];
    case "wreck":
      return detail === "head" ? [["crash", 0.6, 0]]
        : detail === "plug" ? [["door", 1, 0], ["crash", 0.25, 0.03]]
          : detail === "block" ? [["crash", 1, 0], ["link", 1, 0.2], ["link", 0.6, 0.45]]
            : [["crash", 0.7, 0], ["crash", 1, 0.45], ["link", 1, 0.8], ["crash", 0.4, 1.3]];
    default: return [];
  }
}

const at = new Vector3(), inverse = new Quaternion();

class Voice extends PlacedVoice {
  constructor({ ctx, mix }, engine) {
    super(ctx, "engine-voice", outlets.length, build(engine));
    this.open(mix, outlets);
    this.state = quiet();
    this.paused = pause();
    this.inside = engine.aboard ? 1 : 0;
    this.swing = 0;
    this.blow = 0;
  }
  place({ model, loco, aboard }, camera, dt) {
    const { ctx } = this, now = ctx.currentTime, { matrixWorld } = model.group;
    this.inside += ((aboard ? 1 : 0) - this.inside) * (1 - exp(-dt * 5));
    this.blow = loco.ctl.whistle > 0 ? 1 : this.blow * exp(-dt * 3);
    const { inside, blow } = this;
    for (const { outlet, air, gain, aim } of this.chains) {
      at.copy(model.places[outlet.place]).applyMatrix4(matrixWorld).sub(camera.position);
      // Under a roof the stack is heard from above, and the wheels through the floor.
      if (outlet.place === "stack") at.y += 1.3 * inside;
      if (outlet.place === "gear") {
        at.x *= 1 - 0.6 * inside;
        at.z *= 1 - 0.6 * inside;
      }
      const far = at.length();
      const ref = outlet.ref * (outlet.place === "dome" ? 1 + (CARRY - 1) * blow : 1);
      air(min(airTop(ctx, far), 22000 * (outlet.shut / 22000) ** inside), now, 0.04);
      gain(outlet.level * (1 + (outlet.inside - 1) * inside) * (1 + (far / ref) ** 2) ** (-outlet.fall / 2), now, 0.04);
      aim(at, inverse, clamp(1 - far / 0.7), now);
    }
  }
  tell(engine, dt) {
    const held = this.paused(engine.loco.clock, dt);
    if (this.due(dt)) this.send(listen(engine, this.state, held));
  }
  // The clapper meets the bell at each end of its swing.
  ring(on, dt, time) {
    this.swing += ((on ? 1 : 0) - this.swing) * min(1, dt * 2.4);
    const k = floor(((time + 0.12) * bellSwing) / PI - 0.5), wait = ((k + 0.5) * PI) / bellSwing - time;
    if (k === this.stroke) return;
    this.stroke = k;
    if (on && this.swing > 0.15 && wait > -0.1) this.strike("bell", (k % 2 ? 0.8 : 1) * this.swing, max(0, wait));
  }
  strike(name, level = 1, wait = 0) {
    this.node.port.postMessage({ strike: [[name, level * (blows[name] ?? 1), wait]] });
  }
}

// getField gives { ctx, mix, camera }, or null while nothing can be heard.
export function engineSounds(getField) {
  const voices = voicesByKey(loader("engine-voice.js", "Engine sounds", "An engine voice"), MOST, PATIENCE);
  return {
    // time is the clock that engineModel.show is given, so that ear and eye agree.
    update(engines, dt, time) {
      const field = getField();
      if (!field) return;
      const { ctx, camera } = field;
      inverse.copy(camera.quaternion).invert();
      for (const engine of engines) {
        const { spec: { key }, loco, model, aboard } = engine;
        const far = aboard ? 0 : at.setFromMatrixPosition(model.group.matrixWorld).distanceTo(camera.position);
        const working = loco.busy || loco.popped || loco.ctl.whistle > 0 || loco.ctl.bell;
        const voice = voices.near(ctx, key, far, working ? FAR : NEAR, dt, () => new Voice(field, engine));
        if (voice === null) return;
        if (!voice) continue;
        voice.place(engine, camera, dt);
        voice.tell(engine, dt);
        voice.ring(loco.ctl.bell, dt, time);
      }
    },
    // A single blow: bell, door, latch, valve, link, log, scoop, tip or crash.
    strike(engine, name, level, wait) {
      voices.get(engine.spec.key)?.strike(name, level, wait);
    },
  };
}
