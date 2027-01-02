// Walking in the first mill: over the planks from the slope to its door, and round the machines.
import { holds, indoors } from "../machinery/floors.js";
import { door, FLOOR, gangway, inner, SITE, solids } from "./firstPlan.js";
const { abs, cos, hypot, max, sin } = Math;
const M = 0.22; // how near one comes to a wall or a machine
const [s0, s1] = inner.s, [l0, l1] = inner.l, { origin: [ox, oy], angle } = SITE, ca = cos(angle), sa = sin(angle);
// Between the town and the mill: s from the door toward the bay, l to the left of whoever walks in.
export const inside = (x, y) => [ca * (x - ox) + sa * (y - oy), ca * (y - oy) - sa * (x - ox)];
export const outside = (s, l) => [ox + s * ca - l * sa, oy + s * sa + l * ca];
const way = (l) => abs(l) < door.half - M;

export function firstFloors(at, { stands = () => true } = {}) {
  const near = (s, l) => stands() && s > gangway.s[0] - 0.5 && s < s1 + 0.3 && abs(l) < 4.3;
  const planks = (s, l) => s >= gangway.s[0] && s < s0 && abs(l) < gangway.half;
  function floor(s, l) {
    if (!near(s, l)) return null;
    return (s >= s0 && s <= s1 && l >= l0 && l <= l1) || planks(s, l) ? 0 : null;
  }
  function free(s, l) {
    if (s < s0 - 0.3) return true;
    if (s < s0 + M) return way(l);
    if (s > s1 - M || l < l0 + M || l > l1 - M) return false;
    return !solids.some((box) => holds(box, s, l, M));
  }
  const extend = (town) => indoors(town, at, {
    near: (x, y) => near(...inside(x, y)),
    // Where the slope is higher than the planks one walks on the slope.
    look(x, y) { const [s, l] = inside(x, y), z = floor(s, l); return z === null || (s < s0 && town.height(x, y) > FLOOR + z) ? null : [FLOOR + z, free(s, l)]; },
  });
  return { extend, floor, free };
}
// How far a place is from the mill, in metres. 0 within.
export function distance(x, y, z) {
  const [s, l] = inside(x, y);
  return hypot(max(0, s0 - s, s - s1), max(0, abs(l) - 4), max(0, z - FLOOR - 7, FLOOR - 2 - z));
}
