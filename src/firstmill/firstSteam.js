import * as T from "three";
import { clamp } from "../maths.js";
import { under } from "../power/powerSteam.js";
import { FLOOR, roofAt } from "./firstPlan.js";
// What the first mill gives off: wood smoke at the stack, a puff over the roof at every half turn of the engine, the
// safety valve, and wet steam at the cocks. See power/powerSteam.js.
const { PI, exp, floor, min, random, sqrt } = Math, either = () => random() * 2 - 1;
export function firstSteam() {
  const p = new T.Vector3(), m = { half: null, stack: 0, cock: 0, valve: 0, soot: 0, thrown: 0 };
  return (w, { places, group }, { puff, mixed, due }, dt) => {
    const { boiler: b, engine: e, ctl } = w, set = (at) => p.copy(at).applyMatrix4(group.matrixWorld), ground = FLOOR - 1;
    const indoors = (v, r, wide, life, opacity, lift, u = 0, q = 0) => { const [speed, rise] = under(FLOOR + roofAt(0) - 0.6 - p.y, v, 2.6, lift, life, wide); puff(p.x, p.y, p.z, u, v > 0 ? speed : v, q, r, wide, life, opacity, rise, 2.6, FLOOR - 0.05, random() * dt); };
    // Wet slabs smoke thickly for a while after every armful.
    if (w.thrown > m.thrown) m.soot = min(1, m.soot + 0.3);
    m.thrown = w.thrown;
    m.soot *= exp(-dt / 12);
    const strong = clamp(b.fire * (ctl.damper ? 1 : 0.25)), thick = clamp(0.2 + 0.7 * m.soot);
    if (strong > 0.03) {
      set(places.stack);
      for (let n = due(m, "stack", 2 + 3 * strong + 3 * thick, dt); n > 0; n--) { mixed(clamp(0.35 + 0.25 * thick), true, 1.5 - 0.55 * thick); puff(p.x + either() * 0.1, p.y + 0.1, p.z + either() * 0.1, either() * 0.2, (1 + 1.3 * strong) * (0.8 + 0.4 * random()), either() * 0.2, 0.22, 0.8 + 0.8 * thick, 4 + 3 * random(), 0.12 + 0.36 * thick * (0.5 + 0.5 * strong), 0.8, 1.3, ground, random() * dt); }
    }
    mixed(0, false);
    const half = floor(e.theta / PI);
    if (half !== m.half && m.half !== null && e.beat > 0.02) {
      set(places.exhaust);
      const hit = clamp(e.beat * 1.3);
      for (let i = 0; i < 3; i++) puff(p.x, p.y + 0.1, p.z, either() * 0.25, (1.6 + 3 * sqrt(hit)) * (0.7 + 0.5 * random()), either() * 0.25, 0.08, 0.4 + 0.6 * hit, 1.5 + 1.5 * hit, 0.25 + 0.3 * hit, 0.7, 1.7, ground, random() * dt);
    }
    m.half = half;
    if (ctl.cocks && e.chest > 12) {
      const force = clamp(e.chest / 420);
      for (let n = due(m, "cock", 10 + 12 * force, dt); n > 0; n--) { set(places.cocks[floor(e.theta / PI) % 2 ? 0 : 1]); indoors(-0.2, 0.05, 0.3 + 0.3 * force, 1 + 0.5 * force, 0.3 + 0.3 * force, 0.35, either() * 0.5, (0.5 + 1.4 * random()) * force); }
    }
    if (b.popped) { set(places.safety); for (let n = due(m, "valve", 16, dt); n > 0; n--) indoors(4 + random(), 0.07, 0.7, 1.4, 0.7, 0.6, either() * 0.5, either() * 0.5); }
  };
}
