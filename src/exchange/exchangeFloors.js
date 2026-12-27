// Walking into the telephone exchange, from Second Street and back. One floor, one door.
import { holds, indoors } from "../machinery/floors.js";
import { smooth } from "../maths.js";
import { door, FLOOR, house, room, SIT, SITE, solids, stations } from "./exchangePlan.js";
const { hypot, max, abs } = Math;
const M = 0.22; // how near one comes to a wall or a table
const STOOP = { s: [house.s[1] - 0.05, house.s[1] + 0.52], l: [door.l - 0.62, door.l + 0.62], z: -0.17 }; // one step of wood before the door, until the street is raised
export const stoop = STOOP;
const [ox, oy] = SITE.origin;
// Between the town and the house: s east, l north of its middle.
export const inside = (x, y) => [x - ox, y - oy];
export const outside = (s, l) => [ox + s, oy + l];
const [s0, s1] = room.s, [l0, l1] = room.l;
// On the chair before the board one sits down, and gets up again with the step away from it.
const [seat] = stations, seated = (s, l) => SIT * (1 - smooth(0.24, 0.7, hypot(s - seat.at[0], l - seat.at[1])));

export function exchangeFloors(at, { stands = () => true, open = () => true } = {}) {
  const way = (l) => abs(l - door.l) < door.wide / 2 - M + 0.02;
  const near = (s, l) => stands() && s > s0 - 0.5 && s < STOOP.s[1] + 0.1 && l > l0 - 0.3 && l < house.l[1] + 0.1;
  // The height over the floor of the room, or null where the town has its own.
  function floor(s, l) {
    if (!near(s, l)) return null;
    if (s >= s0 && s <= s1 && l >= l0 && l <= l1) return seated(s, l);
    if (s > s1 && s <= house.s[1] + 0.05 && way(l)) return 0;
    return null;
  }
  function free(s, l) {
    if (s > s1 - M) return way(l) && open();
    if (s < s0 + M || l < l0 + M || l > l1 - M) return false;
    return !solids.some((box) => holds(box, s, l, M));
  }
  // Before the door lies a step, where the walk is lower.
  const extend = (town) => {
    const onStep = (s, l) => stands() && holds([...STOOP.s, ...STOOP.l], s, l);
    return indoors(town, at, {
      near: (x, y) => near(...inside(x, y)),
      look(x, y) { const [s, l] = inside(x, y), z = floor(s, l); return z === null ? null : [FLOOR + z, free(s, l)]; },
      ground: {
        height(x, y) { const z = town.height(x, y); return onStep(...inside(x, y)) ? max(z, FLOOR + STOOP.z) : z; },
        valid(x, y) { const [s, l] = inside(x, y); return town.valid(x, y) || (onStep(s, l) && way(l)); },
      },
    });
  };
  return { extend, floor, free };
}
// How far a place is from the room, in metres. 0 within.
export function distance(x, y, z) {
  const [s, l] = inside(x, y);
  return hypot(max(0, s0 - s, s - s1), max(0, l0 - l, l - l1), max(0, z - FLOOR - 5, FLOOR - 2 - z));
}
