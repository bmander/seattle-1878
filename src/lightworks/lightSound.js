import { Vector3 } from "three";
import { SpotVoice, loader, waters } from "../machinery/placedVoice.js";
import { boiling } from "../power/powerBoilerSim.js";
import { clamp } from "../maths.js";
import { RATIO } from "./lightWorks.js";
import { RATED, VOLTS } from "./lightElectric.js";
import { outputs, quiet } from "./lightVoice.js";
// Places the voice of the first station around the listener, see machinery/placedVoice.js.
const FAR = 70, PATIENCE = 4; // metres within which one hears it, and seconds before the voice is let go
const outlets = [{ level: 0.62, ref: 1.6 }, { level: 0.6, ref: 1.4 }, { level: 0.6, ref: 1.5 }, { level: 0.5, ref: 1 }, { level: 0.55, ref: 3 }];
// What a hand does at a control, heard.
export const strikes = { feed: "valve", door: "door", coal: "shovel", rake: "slice", damper: "latch", steam: "valve", blow: "valve", throttle: "valve", cocks: "valve", bar: "rod", cups: "oil", cup: "oil", oil: "latch", wood: "latch", match: "latch", brushes: "latch", sand: "sand", field: "latch", main: "switch", stores: "switch", hotels: "switch", streets: "switch", shed: "switch", tube: "switch", renew: "latch", ladder: "latch", hatch: "latch", tag: "latch", book: "latch" };
export function lightSounds(getField = () => null) {
  const { ready, start } = loader("light-voice.js", "Sounds of the first station", "The voice of the first station");
  const state = quiet(), at = Object.fromEntries(outputs.map((name) => [name, new Vector3()])), heat = {};
  let voice = null, waiting = [], told = 0;
  const release = () => { voice?.end(); voice = null; };
  const strike = (name, level = 0.8, wait = 0) => { if (waiting.length < 60) waiting.push([name, level, wait]); };
  return {
    strike,
    touch(id, level = 0.8) { const name = strikes[id.replace(/^roof-|\d$|(?<=^tag)-.*/g, "")]; if (name) strike(name, level); },
    hear(type) { if (type === "melted" || type === "surge") strike("bang", 1); else if (type === "wreck") { strike("bang", 1); strike("water", 1, 0.1); } else if (type === "stoke") strike("cast", 0.8, 0.45); else if (type === "slice") strike("slice"); },
    update(w, model, dt, far) {
      const field = getField(), list = waiting.splice(0);
      if (!field || !model?.ready) return;
      const { ctx, camera } = field, now = ctx.currentTime, gone = clamp(now - told, 0, 0.25), near = far < FAR;
      told = now;
      if (near && !voice && ready(ctx) && dt) voice = start(ctx, () => new SpotVoice(field, "light-voice", outputs, outlets, 1886), release);
      if (!voice) return;
      voice.away = near ? 0 : voice.away + gone;
      if (voice.away > PATIENCE) return release();
      const { places: p } = model, m = model.group.matrixWorld, { engine: e, boiler: b, machines } = w, set = (name, v) => at[name].copy(v).applyMatrix4(m);
      set("engine", p.cylinder); set("dynamos", p.dynamo1).lerp(new Vector3().copy(p.dynamo2).applyMatrix4(m), 0.5); set("boiler", p.boiler); set("board", p.board); set("exhaust", p.exhaust);
      waters(heat, boiling(b.pressure), b.fire, clamp(e.steam / 0.2));
      Object.assign(state, {
        theta: e.theta, turns: dt ? e.turns : 0, chest: clamp(e.chest / 600), beat: e.beat * clamp(e.turns * 2), cut: e.cut, cocks: e.cocks, knock: +e.knocking, dry: e.hot,
        spin: dt ? e.turns * RATIO : 0, load: clamp(w.mains.amps / (2 * RATED)), volts: clamp(w.volts / VOLTS), spark: Math.max(...machines.map((x) => x.spark)),
        fire: b.fire, door: b.door, jet: w.jet > 0.5 ? w.ctl.feed : 0, pop: b.popped ? 1 : 0, blow: b.blowing, sing: heat.sing, boil: heat.boil, arc: w.flash?.power ?? 0,
      });
      voice.place(at, camera);
      voice.tell(state, gone);
      if (list.length) voice.node.port.postMessage({ strike: list });
    },
    get playing() { return !!voice; },
  };
}
