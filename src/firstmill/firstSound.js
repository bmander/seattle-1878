import { Vector3 } from "three";
import { SpotVoice, loader, waters } from "../machinery/placedVoice.js";
import { boiling } from "../mill/millEngine.js";
import { clamp } from "../maths.js";
import { GIG, WORKS } from "./firstWorks.js";
import { outputs, quiet } from "./firstVoice.js";
// Places the voice of the first mill around the listener, see machinery/placedVoice.js.
const FAR = 90, PATIENCE = 4; // metres within which one hears it, and seconds before the voice is let go
const outlets = [{ level: 0.6, ref: 1.6 }, { level: 0.7, ref: 2 }, { level: 0.6, ref: 1.5 }, { level: 0.6, ref: 3 }, { level: 0.55, ref: 1.6 }];
// What a hand does at a thing, heard.
export const strikes = { wood: "wood", slab: "wood", match: "latch", door: "door", damper: "latch", trials: "valve", valve: "latch", pump: "valve", oil: "latch", cups: "oil", cocks: "valve", bar: "rod", throttle: "valve", lever: "latch", log: "log", dogs: "dog", screws: "screw", tag: "latch", book: "latch" };
const told = { bite: ["ping", 0.5], slab: ["slab", 1], board: ["slab", 0.7], stop: ["stop", 0.7], stoke: ["wood", 0.9], rolled: ["log", 1], sawn: ["slab", 0.6], stuck: ["bang", 0.4] };
export function firstSounds(getField = () => null) {
  const { ready, start } = loader("first-mill-voice.js", "Sounds of the first mill", "The voice of the first mill");
  const state = quiet(), at = Object.fromEntries(outputs.map((name) => [name, new Vector3()])), heat = {};
  let voice = null, waiting = [], last = 0;
  const release = () => { voice?.end(); voice = null; };
  const strike = (name, level = 0.8, wait = 0) => { if (waiting.length < 60) waiting.push([name, level, wait]); };
  return {
    strike,
    touch(id, level = 0.8) { const name = strikes[id.replace(/(?<=^tag)-.*/, "")]; if (name) strike(name, level); },
    hear(type) { if (type === "wreck") { strike("bang", 1); strike("water", 1, 0.1); } else if (told[type]) strike(...told[type]); },
    update(w, model, dt, far) {
      const field = getField(), list = waiting.splice(0);
      if (!field || !model?.ready) return;
      const { ctx, camera } = field, now = ctx.currentTime, gone = clamp(now - last, 0, 0.25), near = far < FAR;
      last = now;
      if (near && !voice && ready(ctx) && dt) voice = start(ctx, () => new SpotVoice(field, "first-mill-voice", outputs, outlets, 1853), release);
      if (!voice) return;
      voice.away = near ? 0 : voice.away + gone;
      if (voice.away > PATIENCE) return release();
      const { places: p } = model, m = model.group.matrixWorld, { engine: e, boiler: b, ctl } = w, set = (name, v) => at[name].copy(v).applyMatrix4(m);
      set("engine", p.cylinder); set("saw", p.saw); set("boiler", p.boiler); set("exhaust", p.exhaust); set("carriage", p.carriage);
      at.carriage.addScaledVector(new Vector3(1, 0, 0).transformDirection(m), w.at - 2.5);
      waters(heat, boiling(b.pressure), b.fire, clamp(e.steam / 0.08));
      Object.assign(state, {
        theta: e.theta, turns: dt ? e.turns : 0, chest: clamp(e.chest / WORKS), beat: e.beat * clamp(e.turns * 2), cut: e.cutoff, cocks: +!!ctl.cocks, knock: +e.knocking, dry: e.hot,
        saw: dt ? w.turns : 0, bite: dt ? clamp(w.biting / 12000, 0, 1.3) : 0, slip: w.slip, pace: dt ? clamp(Math.abs(w.pace) / GIG) : 0, feed: ctl.pump,
        fire: b.fire, door: b.door, pop: b.popped ? 1 : 0, sing: heat.sing, boil: heat.boil,
      });
      voice.place(at, camera);
      voice.tell(state, gone);
      if (list.length) voice.node.port.postMessage({ strike: list });
    },
    get playing() { return !!voice; },
  };
}
