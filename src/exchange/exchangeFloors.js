// Walking into the telephone exchange, from Second Street and back. One floor, one door. The
// way of power/powerFloors.js.
import { door, FLOOR, house, room, SITE, solids } from "./exchangePlan.js";
const { ceil, hypot, max, abs } = Math;
const M = 0.22; // how near one comes to a wall or a table
const STEP = 0.38; // the highest step, as in the rest of the town
const STOOP = { s: [house.s[1] - 0.05, house.s[1] + 0.52], l: [door.l - 0.62, door.l + 0.62], z: -0.17 }; // one step of wood before the door, until the street is raised
export const stoop = STOOP;
const [ox, oy] = SITE.origin;
// Between the town and the house: s east, l north of its middle.
export const inside = (x, y) => [x - ox, y - oy];
export const outside = (s, l) => [ox + s, oy + l];
const holds = ([a, b, c, d], s, l, m = 0) => s > a - m && s < b + m && l > c - m && l < d + m;
const [s0, s1] = room.s, [l0, l1] = room.l;

export function exchangeFloors(at, { stands = () => true, open = () => true } = {}) {
  const way = (l) => abs(l - door.l) < door.wide / 2 - M + 0.02;
  const near = (s, l) => stands() && s > s0 - 0.5 && s < STOOP.s[1] + 0.1 && l > l0 - 0.3 && l < house.l[1] + 0.1;
  // The height over the floor of the room, or null where the town has its own.
  function floor(s, l) {
    if (!near(s, l)) return null;
    if (s >= s0 && s <= s1 && l >= l0 && l <= l1) return 0;
    if (s > s1 && s <= house.s[1] + 0.05 && way(l)) return 0;
    return null;
  }
  function free(s, l) {
    if (s > s1 - M) return way(l) && open();
    if (s < s0 + M || l < l0 + M || l > l1 - M) return false;
    return !solids.some((box) => holds(box, s, l, M));
  }
  function extend(town) {
    // The step before the door, where the walk lies lower.
    const ground = (x, y, s, l) => { const z = town.height(x, y); return stands() && holds([...STOOP.s, ...STOOP.l], s, l) ? max(z, FLOOR + STOOP.z) : z; };
    const look = (x, y) => { const [s, l] = inside(x, y), z = floor(s, l); return z === null ? null : [FLOOR + z, free(s, l)]; };
    const height = (x, y) => look(x, y)?.[0] ?? ground(x, y, ...inside(x, y));
    const valid = (x, y) => { const here = look(x, y); if (here) return here[1]; const [s, l] = inside(x, y); return town.valid(x, y) || (stands() && holds([STOOP.s[0], STOOP.s[1], ...STOOP.l], s, l) && way(l)); };
    function clear(x, y, X, Y) {
      if (!near(...inside(x, y)) && !near(...inside(X, Y))) return town.clear(x, y, X, Y);
      let h = height(x, y);
      const n = max(1, ceil(hypot(X - x, Y - y) / 0.1));
      for (let i = 1; i <= n; i++) {
        const a = x + ((X - x) * i) / n, b = y + ((Y - y) * i) / n, k = height(a, b);
        if (!valid(a, b) || !Number.isFinite(k) || abs(h - k) > STEP) return false;
        h = k;
      }
      return true;
    }
    return { ...town, height, valid, clear };
  }
  return { extend, floor, free };
}
// How far a place is from the room, in metres. 0 within.
export function distance(x, y, z) {
  const [s, l] = inside(x, y);
  return hypot(max(0, s0 - s, s - s1), max(0, l0 - l, l - l1), max(0, z - FLOOR - 5, FLOOR - 2 - z));
}
