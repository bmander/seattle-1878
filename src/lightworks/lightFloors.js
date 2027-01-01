// Walking in the first station, in at the door on Jackson Street and round the machines. The
// platform on its ridge one reaches only from the switchboard.
import { holds, indoors } from "../machinery/floors.js";
import { apron, door, FLOOR, inner, lookout, SITE, solids } from "./lightPlan.js";
const { abs, cos, hypot, max, sin } = Math;
const M = 0.22; // how near one comes to a wall or a machine
const [s0, s1] = inner.s, [l0, l1] = inner.l, { origin: [ox, oy], angle } = SITE, ca = cos(angle), sa = sin(angle);
// Between the town and the shed: s in from the door, l to the left of whoever walks in.
export const inside = (x, y) => [ca * (x - ox) + sa * (y - oy), ca * (y - oy) - sa * (x - ox)];
export const outside = (s, l) => [ox + s * ca - l * sa, oy + s * sa + l * ca];
const way = (l) => abs(l) < door.half - M;
const aloft = (z) => z > lookout.z - 1.2;

export function lightFloors(at, { stands = () => true } = {}) {
  const near = (s, l) => stands() && s > apron.s[0] - 0.1 && s < s1 + 0.3 && abs(l) < 3.8;
  function floor(s, l, z = 0) {
    if (!near(s, l)) return null;
    if (aloft(z)) return holds([...lookout.s, -lookout.half, lookout.half], s, l) ? lookout.z : null;
    if (s >= s0 && s <= s1 && l >= l0 && l <= l1) return 0;
    if (s < s0 && s > -7.1 && way(l)) return 0;
    return null;
  }
  function free(s, l, z = 0) {
    if (aloft(z)) return s > lookout.s[0] + M && s < lookout.s[1] - M && abs(l) < lookout.half - M;
    if (s < s0 + M) return way(l);
    if (s > s1 - M || l < l0 + M || l > l1 - M) return false;
    return !solids.some((box) => holds(box, s, l, M));
  }
  const extend = (town) => {
    const onStep = (s, l) => stands() && s >= apron.s[0] && s <= -7 && abs(l) < apron.half;
    return indoors(town, at, {
      near: (x, y) => near(...inside(x, y)),
      look(x, y, h) { const [s, l] = inside(x, y), z = floor(s, l, h - FLOOR); return z === null ? null : [FLOOR + z, free(s, l, z)]; },
      ground: {
        height(x, y) { const z = town.height(x, y); return onStep(...inside(x, y)) ? max(z, FLOOR + apron.z) : z; },
        valid(x, y) { const [s, l] = inside(x, y); return town.valid(x, y) || (onStep(s, l) && way(l)); },
      },
    });
  };
  return { extend, floor, free };
}
// How far a place is from the shed, in metres. 0 within, and on the roof.
export function distance(x, y, z) {
  const [s, l] = inside(x, y);
  return hypot(max(0, s0 - s, s - s1), max(0, abs(l) - 3.5), max(0, z - FLOOR - 7.5, FLOOR - 2 - z));
}
