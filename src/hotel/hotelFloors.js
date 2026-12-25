// Walking in the Hotel Denny, from the drive up to the balcony of the stairs and into the
// dining hall.
import { indoors } from "../machinery/floors.js";
import * as hall from "./hallPlan.js";
import * as plan from "./hotelPlan.js";
import { back, door, ends, FLOOR, front, inside, MID, reach } from "./hotelPlan.js";
const { abs, hypot, max } = Math;
const M = 0.2; // how near one comes to a wall
export const [floors, solids, lines] = ["floors", "solids", "lines"].map((k) => [...plan[k], ...hall[k]]);
const box = ({ x: [a, b], y: [c, d] }, x, y) => x > a && x < b && y > c && y < d;

export function hotelFloors(at, stands = () => true) {
  const near = (x, y) => stands() && (box(reach, x, y) || box(hall.reach, x, y));
  function floor(x, y, z) {
    let best = null;
    for (const [a, b, c, d, h] of floors) if (x >= a && x <= b && y >= c && y <= d && (best === null || abs(h - z) < abs(best - z))) best = h;
    return best;
  }
  function free(x, y, z) {
    const meets = (from, to) => z + 0.3 < to && z + 1.7 > from;
    if (solids.some(([a, b, c, d, from, to]) => x > a - M && x < b + M && y > c - M && y < d + M && meets(from, to))) return false;
    return !lines.some(([a, b, c, d, from, to]) => {
      const l = hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l, along = (x - a) * u + (y - b) * v, off = (y - b) * u - (x - a) * v;
      return along > -0.05 && along < l + 0.05 && off < M && off > -1.2 && meets(from, to);
    });
  }
  const extend = (town) => indoors(town, at, {
    near: (X, Y) => near(...inside(X, Y)),
    look(X, Y, h) {
      const [x, y] = inside(X, Y);
      if (!near(x, y)) return null;
      const z = floor(x, y, h - FLOOR);
      // Who passes below a deck keeps to the ground.
      if (z === null || h < FLOOR + z - 1.2 && town.height(X, Y) < FLOOR + z - 1.2) return null;
      return [FLOOR + z, free(x, y, z)];
    },
  });
  return { extend, floor, free };
}
// How far a place is from the lobby and its porch, in metres. 0 within, and in the hall, into
// which nobody sees from outside.
export function distance(X, Y, Z) {
  const [x, y] = inside(X, Y);
  if (hall.inHall(x, y) && abs(Z - FLOOR - 3) < 4) return 0;
  return hypot(max(0, reach.x[0] - x, x - reach.x[1]), max(0, reach.y[0] - y, y - reach.y[1]), max(0, Z - FLOOR - 6, FLOOR - 5 - Z));
}
// Whether one is behind the front door.
export function within(X, Y, Z) {
  const [x, y] = inside(X, Y);
  if (hall.inHall(x, y) && abs(Z - FLOOR - 1.5) < 3) return true;
  return x > ends[0] && x < ends[1] && y > door && y < back && (y > front || abs(x - MID) < 6.4) && abs(Z - FLOOR - 1.5) < 3;
}
