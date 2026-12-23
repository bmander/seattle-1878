import { Quaternion, Vector3 } from "three";
import { quiet } from "./engineVoice.js";
// Places the voices of the locomotives in the evening. Each engine near enough to
// hear is one worklet with four outputs. Each output has its own place on the
// machine, its own distance and its own share of the air between.
const { abs, exp, floor, max, min, PI, sign, sqrt } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));

const MOST = 3;
const NEAR = 90, FAR = 700; // metres, for an engine at rest and for one at work
const PATIENCE = 4; // seconds before a distant voice is let go
const SWING = 5.2; // the bell in engineModel swings as sin(time * SWING)
const RATE = 1 / 60;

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
function build({ spec, model }) {
  const { look = {}, places } = model, { boiler = [1.6, 0.45], axles = [3.7, 2.2], truck = [] } = look;
  const { kind, count, length, gap, load } = spec.cars;
  const under = kind === "coach" ? [-3.75, -2.65, 2.65, 3.75] : [-0.85, 0.85];
  const cars = [];
  for (let i = 0; i < count; i++)
    for (const s of under) {
      const back = i * (length + gap) + length / 2 + s;
      cars.push([-back, (load ? 0.9 : 0.7) / (1 + back / 7)]);
    }
  return {
    drivers: spec.drivers, bore: spec.bore, stack: places.stack.y - boiler[0] + boiler[1],
    pitch: spec.whistle.pitch, bell: spec.bell, wheels: [...axles, ...truck], cars,
  };
}

// What the machine does now, in the words of the voice.
function listen({ spec, loco, trestle = 0 }, state, held) {
  const { ctl, feeding = [], wrecked } = loco;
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
  state.brake = max(ctl.brake, loco.coupled ? 0.6 * loco.brakes : 0);
  state.bend = abs(loco.line.curve(loco.s - spec.length / 2));
  state.trestle = trestle;
  state.knock = loco.knocking ? clamp(0.35 + loco.trouble / 17) : 0;
  state.slip = loco.slipping ? 1 : 0;
  state.wood = spec.fuel.name === "cordwood" ? 1 : 0;
  // A dropped plug blows into the fire and up the stack, a broken head into the open.
  state.blowdown = wrecked === "plug" ? sqrt(state.pressure) : wrecked === "head" ? chest : 0;
  state.train = loco.coupled ? 1 : 0;
  // While the walk is paused she stands and simmers, wherever the cranks are.
  if (held) state.turns = state.speed = state.beat = state.whistle = state.pump = state.knock = 0;
  return state;
}

// The blows that belong to an event of the locomotive, as [name, level, wait].
export function strikesFor(type, detail, spec) {
  const wood = spec?.fuel.name === "cordwood", k = detail ?? 1;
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

// An audio parameter that is told only of what changes.
function dial(param) {
  let was;
  return (value, now, ease) => {
    if (was === undefined) param.value = value;
    else if (abs(value - was) < 0.002 * abs(was) + 1e-5) return;
    else param.setTargetAtTime(value, now, ease);
    was = value;
  };
}

const at = new Vector3(), inverse = new Quaternion();

class Voice {
  constructor({ ctx, mix }, engine) {
    this.ctx = ctx;
    this.node = new AudioWorkletNode(ctx, "engine-voice", {
      numberOfInputs: 0, numberOfOutputs: 4, outputChannelCount: [1, 1, 1, 1], processorOptions: build(engine),
    });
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
    this.wait = 0;
    this.away = 0;
    this.still = 0;
    this.inside = engine.aboard ? 1 : 0;
    this.swing = 0;
    this.blow = 0;
  }
  place({ model, loco, aboard }, camera, dt) {
    const { ctx } = this, now = ctx.currentTime, { matrixWorld } = model.group;
    this.inside += ((aboard ? 1 : 0) - this.inside) * (1 - exp(-dt * 5));
    this.blow = loco.ctl.whistle > 0 ? 1 : this.blow * exp(-dt * 3);
    const { inside, blow } = this;
    for (const { outlet, air, gain, x, y, z } of this.chains) {
      at.copy(model.places[outlet.place]).applyMatrix4(matrixWorld).sub(camera.position);
      // Under a roof the stack is heard from above, and the wheels through the floor.
      if (outlet.place === "stack") at.y += 1.3 * inside;
      if (outlet.place === "gear") {
        at.x *= 1 - 0.6 * inside;
        at.z *= 1 - 0.6 * inside;
      }
      const far = at.length(), km = max(0.001, far / 1000);
      const ref = outlet.ref * (outlet.place === "dome" ? 1 + (CARRY - 1) * blow : 1);
      const open = min(ctx.sampleRate * 0.45, 3490 / sqrt(km));
      air(min(open, 22000 * (outlet.shut / 22000) ** inside), now, 0.04);
      gain(outlet.level * (1 + (outlet.inside - 1) * inside) * (1 + (far / ref) ** 2) ** (-outlet.fall / 2), now, 0.04);
      // A sound right at the ear has no direction. Draw it gently to the front.
      const close = clamp(1 - far / 0.7);
      at.applyQuaternion(inverse);
      at.z -= 0.8 * close;
      at.normalize();
      const ease = 0.03 + 0.12 * close;
      x(at.x, now, ease);
      y(at.y, now, ease);
      z(at.z, now, ease);
    }
  }
  tell(engine, dt) {
    // The clock of the simulation stands still while the walk is paused.
    const { clock } = engine.loco;
    this.still = clock === this.clock ? this.still + dt : 0;
    this.clock = clock;
    this.wait -= dt;
    if (this.wait > 1e-3) return;
    this.wait = max(0, this.wait) + RATE;
    const { sent } = this, state = listen(engine, this.state, this.still > 0.25);
    if (sent) {
      let same = true;
      for (const key in state) if (abs(state[key] - sent[key]) > 0.003) { same = false; break; }
      if (same) return;
    }
    this.sent = Object.assign(sent ?? {}, state);
    this.node.port.postMessage({ set: state });
  }
  // The clapper meets the bell at each end of its swing.
  ring(on, dt, time) {
    this.swing += ((on ? 1 : 0) - this.swing) * min(1, dt * 2.4);
    const k = floor(((time + 0.12) * SWING) / PI - 0.5), wait = ((k + 0.5) * PI) / SWING - time;
    if (k === this.stroke) return;
    this.stroke = k;
    if (on && this.swing > 0.15 && wait > -0.1) this.strike("bell", (k % 2 ? 0.8 : 1) * this.swing, max(0, wait));
  }
  strike(name, level = 1, wait = 0) {
    this.node.port.postMessage({ strike: [[name, level * (blows[name] ?? 1), wait]] });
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
export function engineSounds(getField, url = "engine-voice.js") {
  const voices = new Map(), modules = new WeakMap();
  let alive = 0, clock = 0;
  // The worklet is fetched when the first engine comes within hearing.
  function ready(ctx) {
    if (!modules.has(ctx)) {
      modules.set(ctx, false);
      const fail = (error) => console.warn("Engine sounds unavailable", error);
      if (!ctx.audioWorklet || typeof AudioWorkletNode === "undefined") fail("No AudioWorklet");
      else ctx.audioWorklet.addModule(url).then(() => modules.set(ctx, true), fail);
    }
    return modules.get(ctx);
  }
  function start(field, engine) {
    try {
      const voice = new Voice(field, engine);
      alive++;
      voice.node.onprocessorerror = () => {
        console.warn("An engine voice failed");
        modules.set(field.ctx, false);
        release(engine.spec.key);
      };
      voices.set(engine.spec.key, voice);
      return voice;
    } catch (error) {
      console.warn("Engine sounds unavailable", error);
      modules.set(field.ctx, false);
    }
  }
  function release(key) {
    const voice = voices.get(key);
    if (!voices.delete(key)) return;
    voice.end(() => alive--);
  }
  return {
    // time is the clock that engineModel.show is given, so that ear and eye agree.
    update(engines, dt, time) {
      clock = time ?? clock + dt;
      const field = getField?.();
      if (!field) return;
      const { ctx, camera } = field;
      inverse.copy(camera.quaternion).invert();
      for (const engine of engines) {
        const { spec: { key }, loco, model, aboard } = engine;
        const far = at.setFromMatrixPosition(model.group.matrixWorld).distanceTo(camera.position);
        const working = loco.busy || loco.popped || loco.ctl.whistle > 0 || loco.ctl.bell;
        let voice = voices.get(key);
        const near = aboard || far < (working ? FAR : NEAR) * (voice ? 1.1 : 1);
        if (!voice) {
          if (!near || !ready(ctx) || alive >= MOST) continue;
          voice = start(field, engine);
          if (!voice) return;
        }
        voice.away = near ? 0 : voice.away + dt;
        if (voice.away > PATIENCE) {
          release(key);
          continue;
        }
        voice.place(engine, camera, dt);
        voice.tell(engine, dt);
        voice.ring(loco.ctl.bell, dt, clock);
      }
    },
    // A single blow: bell, door, latch, valve, link, log, scoop, tip or crash.
    strike(engine, name, level, wait) {
      voices.get(engine.spec.key)?.strike(name, level, wait);
    },
    get voices() { return voices.size; },
  };
}
