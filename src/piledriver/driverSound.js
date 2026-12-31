import { Vector3 } from "three";
import { SpotVoice, loader, waters } from "../machinery/placedVoice.js";
import { clamp } from "../maths.js";
import { outputs, quiet } from "./driverVoice.js";
import { LINES } from "./mooring.js";
// Places the voice of the pile driver around the listener: one worklet with four outputs, as
// house/houseSound.js has for the wagon and the carpenters.
const { max } = Math;
const FAR = 420; // metres from which one hears the hammer
const PATIENCE = 4; // seconds out of hearing before the voice is let go
const AIR = 330; // metres that a sound goes in a second
// In the order of the outputs of the voice. ref is the distance in metres where a sound begins to fall.
const outlets = [{ level: 0.8, ref: 9 }, { level: 0.42, ref: 3 }, { level: 0.5, ref: 5 }, { level: 0.55, ref: 3 }];

// What each thing that happens sounds like: [name, level, wait].
export const heard = {
  blow: ({ v, ring, soft }) => { const x = clamp(v / 9); return [["blow", (0.35 + 0.65 * x) * (1 - 0.45 * soft), 0], ...(ring ? [["clang", x * (1 - 0.6 * soft), 0]] : [])]; },
  sill: (v) => [["sill", clamp(v / 6), 0]],
  caught: () => [["catch", 0.8, 0]], dogs: () => [["catch", 0.4, 0]],
  ring: () => [0, 0.34, 0.66, 0.96].map((t) => ["ring", 1, t]),
  coal: () => [["shovel", 0.8, 0], ["shovel", 0.5, 0.75], ["lever", 0.5, 1.1]],
  wood: () => [["wood", 0.9, 0], ["wood", 0.6, 0.22], ["wood", 0.7, 0.4]], match: () => [["shovel", 0.22, 0]],
  oil: () => [["lever", 0.35, 0], ["splash", 0.08, 0.15]], up: () => [["lever", 0.5, 0]], dry: () => [["lever", 0.6, 0]],
  hook: () => [["splash", 0.5, 0.2], ["wood", 0.4, 0.3]], slung: () => [["bump", 0.6, 0], ["splash", 0.6, 0.1]],
  pitch: () => [["splash", 0.7, 0], ["lever", 0.6, 0]], stands: () => [["splash", 0.8, 0], ["ring", 0.4, 0.1]],
  slips: () => [["bump", 0.4, 0], ["lever", 0.8, 0.1]], split: () => [["part", 1, 0]], bump: (v) => [["bump", clamp(0.4 + v), 0]], fast: () => [["wood", 0.5, 0], ["lever", 0.6, 0.2], ["wood", 0.6, 0.45]], loose: () => [["wood", 0.4, 0], ["splash", 0.3, 0.9]], turns: () => [["wood", 0.45, 0], ["wood", 0.35, 0.22]], slack: () => [["wood", 0.35, 0], ["splash", 0.18, 0.6]],
  wreck: (what) => (what === "line" ? [["part", 1.2, 0], ["sill", 1, 1.5]] : what === "head" ? [["part", 1.3, 0], ["clang", 1, 0.05], ["burst", 0.5, 0.05]] : [["burst", 1.3, 0]]),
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
      const far = hammer.distanceTo(camera.position), near = !!d && far < FAR;
      if (!voice && near && ready(ctx)) voice = start(ctx, () => new SpotVoice(field, "driver-voice", outputs, outlets, 18780819), release);
      if (!voice) return;
      voice.away = near ? 0 : voice.away + gone;
      if (voice.away > PATIENCE) return release();
      const { engine, boiler, ctl } = d ?? {};
      Object.assign(state, d && dt > 0 ? {
        turns: engine.turns, beat: engine.beat, steam: clamp(boiler.pressure / 550), pop: +boiler.popped, whistle: boiler.whistle, pump: boiler.pumping, spit: engine.spit,
        haul: ctl.pitch ? 1 : ctl.fast ? 0 : max(0.5 * d.hauling, clamp(max(...LINES.map((id) => d.moor.lines[id].pull)) / 9000)), run: d.hammer.v, ...waters({}, boiler.t, boiler.fire.glow, boiler.used / 0.1),
      } : quiet());
      voice.place(places, camera);
      voice.tell(state, gone);
      // One sees the hammer fall before one hears it.
      if (list.length && near) voice.node.port.postMessage({ strike: list.map(([name, level, wait]) => [name, level, wait + far / AIR]) });
    },
  };
}
