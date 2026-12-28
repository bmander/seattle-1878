import { Quaternion, Vector3 } from "three";
import { PlacedVoice, airTop, loader } from "../machinery/placedVoice.js";
import { clamp } from "../maths.js";
import { outputs, quiet } from "./driverVoice.js";
// Places the voice of the pile driver around the listener: one worklet with four outputs, as
// house/houseSound.js has for the wagon and the carpenters.
const { hypot, sqrt } = Math;
const FAR = 420; // metres from which one hears the hammer
const PATIENCE = 4; // seconds out of hearing before the voice is let go
const AIR = 330; // metres that a sound goes in a second
// In the order of the outputs of the voice. ref is the distance in metres where a sound begins to fall.
const outlets = [{ level: 0.8, ref: 9 }, { level: 0.42, ref: 3 }, { level: 0.5, ref: 5 }, { level: 0.55, ref: 3 }];

const at = new Vector3(), inverse = new Quaternion();
class Voice extends PlacedVoice {
  constructor({ ctx, mix }) {
    super(ctx, "driver-voice", outputs.length, { seed: 18780819 });
    this.open(mix, outlets);
    for (const { level } of this.chains) level.gain.value = 0;
  }
  place(places, camera) {
    const { ctx } = this, now = ctx.currentTime;
    inverse.copy(camera.quaternion).invert();
    this.chains.forEach(({ outlet, air, gain, aim }, i) => {
      at.copy(places[outputs[i]]).sub(camera.position);
      const far = at.length();
      air(airTop(ctx, far), now, 0.04);
      gain(outlet.level / sqrt(1 + (far / outlet.ref) ** 2), now, 0.04);
      aim(at, inverse, clamp(1 - far / 0.7), now, 0.04);
    });
  }
  tell(state, dt) { if (this.due(dt)) this.send(state); }
}

// What each thing that happens sounds like: [name, level, wait].
export const heard = {
  blow: ({ v, ring, soft }) => { const x = clamp(v / 9); return [["blow", (0.35 + 0.65 * x) * (1 - 0.45 * soft), 0], ...(ring ? [["clang", x * (1 - 0.6 * soft), 0]] : [])]; },
  sill: (v) => [["sill", clamp(v / 6), 0]],
  caught: () => [["catch", 0.8, 0]], dogs: () => [["catch", 0.4, 0]],
  ring: () => [0, 0.34, 0.66, 0.96].map((t) => ["ring", 1, t]),
  coal: () => [["shovel", 0.8, 0], ["shovel", 0.5, 0.75], ["lever", 0.5, 1.1]],
  hook: () => [["splash", 0.5, 0.2], ["wood", 0.4, 0.3]], slung: () => [["bump", 0.6, 0], ["splash", 0.6, 0.1]],
  pitch: () => [["splash", 0.7, 0], ["lever", 0.6, 0]], stands: () => [["splash", 0.8, 0], ["ring", 0.4, 0.1]],
  split: () => [["part", 1, 0]], bump: (v) => [["bump", clamp(0.4 + v), 0]], fast: () => [["lever", 1, 0]], loose: () => [["lever", 1, 0], ["splash", 0.3, 0.4]],
  wreck: (what) => (what === "line" ? [["part", 1.2, 0], ["sill", 1, 1.5]] : [["burst", 1.3, 0]]),
};

// getField gives { ctx, mix, camera }, or null while nothing can be heard.
export function driverSounds(getField = () => null) {
  const { ready, start } = loader("driver-voice.js", "Sounds of the pile driver", "The voice of the pile driver");
  const state = quiet(), places = Object.fromEntries(outputs.map((name) => [name, new Vector3()]));
  let voice = null, waiting = [], told = 0;
  function release() {
    voice?.end();
    voice = null;
  }
  return {
    state, places,
    strike(list) { waiting.push(...list); },
    hear(what, detail) { if (heard[what]) this.strike(heard[what](detail)); },
    // Once for every picture, with the works, or null while nothing of them is to be heard.
    update(d, dt) {
      const list = waiting.splice(0), field = getField();
      if (!field) return;
      const { ctx, camera } = field, now = ctx.currentTime, gone = clamp(now - told, 0, 0.25), { hammer } = places;
      told = now;
      const far = hypot(hammer.x - camera.position.x, hammer.y - camera.position.y, hammer.z - camera.position.z), near = !!d && far < FAR;
      if (!voice && near && ready(ctx)) voice = start(ctx, () => new Voice(field), release);
      if (!voice) return;
      voice.away = near ? 0 : voice.away + gone;
      if (voice.away > PATIENCE) return release();
      const { engine, boiler, ctl } = d ?? {};
      Object.assign(state, d && dt > 0 ? {
        turns: engine.turns, beat: engine.beat, steam: clamp(boiler.pressure / 550), pop: +boiler.popped, whistle: boiler.whistle, pump: boiler.pumping,
        haul: +!!(!ctl.fast && (ctl.ahead || ctl.astern || ctl.port || ctl.starboard) || ctl.pitch), run: d.hammer.v,
      } : quiet());
      voice.place(places, camera);
      voice.tell(state, gone);
      // One sees the hammer fall before one hears it.
      if (list.length && near) voice.node.port.postMessage({ strike: list.map(([name, level, wait]) => [name, level, wait + far / AIR]) });
    },
  };
}
