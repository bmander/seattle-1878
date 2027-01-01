import * as T from "three";
import { clamp } from "../maths.js";
import { FLOOR, roofAt } from "./lightPlan.js";
import { under } from "../power/powerSteam.js";
// What the station gives off: smoke at the stack, the spent steam over the roof, the safety valve, and
// wet steam at the cocks. See power/powerSteam.js.
const { PI, exp, floor, max, min, random, sqrt } = Math, either = () => random() * 2 - 1;
export function lightSteam() {
  const p = new T.Vector3(), m = { half: null, stack: 0, cock: 0, valve: 0, blow: 0, soot: 0, thrown: 0 };
  return (w, { places, group }, { puff, mixed, due }, dt) => {
    const { boiler: b, engine: e, ctl } = w, set = (at) => p.copy(at).applyMatrix4(group.matrixWorld), ground = FLOOR - 1;
    const indoors = (v, r, wide, life, opacity, lift, u = 0, q = 0) => { const [speed, rise] = under(FLOOR + roofAt(0) - 0.6 - p.y, v, 2.6, lift, life, wide); puff(p.x, p.y, p.z, u, v > 0 ? speed : v, q, r, wide, life, opacity, rise, 2.6, FLOOR - 0.05, random() * dt); };
    if (w.thrown > m.thrown) m.soot = min(1, m.soot + 0.35);
    m.thrown = w.thrown;
    m.soot *= exp(-dt / 9);
    const strong = clamp(b.fire * (ctl.damper ? 1 : 0.25)), thick = clamp(0.14 + 0.75 * m.soot);
    if (strong > 0.03) {
      set(places.stack);
      for (let n = due(m, "stack", 2 + 3 * strong + 3 * thick, dt); n > 0; n--) { mixed(clamp(0.72 + 0.28 * thick), true, 1.5 - 0.55 * thick); puff(p.x + either() * 0.15, p.y + 0.1, p.z + either() * 0.15, either() * 0.2, (1 + 1.6 * strong) * (0.8 + 0.4 * random()), either() * 0.2, 0.3, 0.8 + 0.9 * thick, 4 + 3 * random(), 0.12 + 0.42 * thick * (0.5 + 0.5 * strong), 0.8, 1.3, ground, random() * dt); }
    }
    mixed(0, false);
    // Nine puffs a second run together, so they are drawn as a few.
    if (e.beat * e.turns > 0.05) {
      set(places.exhaust);
      const hit = clamp(e.beat * 1.4);
      for (let n = due(m, "half", min(9, 2 * e.turns), dt); n > 0; n--) puff(p.x, p.y + 0.1, p.z, either() * 0.25, (1.6 + 3.4 * sqrt(hit)) * (0.8 + 0.4 * random()), either() * 0.25, 0.09, 0.45 + 0.7 * hit, 1.6 + 1.6 * hit, 0.3 + 0.3 * hit, 0.7, 1.7, ground, random() * dt);
    }
    if (e.cocks > 0.5 && e.chest > 12) {
      const force = clamp(e.chest / 480);
      for (let n = due(m, "cock", 10 + 12 * force, dt); n > 0; n--) { set(places.cocks[floor(e.theta / PI) % 2 ? 0 : 1]); indoors(-0.2, 0.05, 0.3 + 0.3 * force, 1 + 0.5 * force, 0.3 + 0.3 * force, 0.35, -(0.5 + 1.4 * random()) * force, either() * 0.5); }
    }
    if (b.popped) { set(places.safety); for (let n = due(m, "valve", 16, dt); n > 0; n--) indoors(4 + random(), 0.07, 0.7, 1.4, 0.7, 0.6, either() * 0.5, either() * 0.5); }
    if (b.blowing > 0.05) { set(places.door); for (let n = due(m, "blow", 14 * b.blowing, dt); n > 0; n--) { p.y = FLOOR + 0.1; indoors(0.4, 0.08, 0.5, 1.2, 0.5, 0.4, either(), either()); } }
    void max;
  };
}
