// Walking in the King County Court House, from the lawn before the portico up to the lookout in
// the lantern of its dome.
import { indoors } from "../machinery/floors.js";
import { storeys } from "../machinery/storeys.js";
import { ceilings, drum, entry, far, flights, floors, FLOOR, front, inside, levels, near, reach, walls, wing, wings } from "./courtPlan.js";
const { hypot, max } = Math;
const { height, free } = storeys({ floors, flights, walls });

export function courtFloors(at, open = () => true) {
  const extend = (town) => indoors(town, at, {
    near: (X, Y) => open() && near(...inside(X, Y)),
    look(X, Y, h) {
      const [x, y] = inside(X, Y);
      if (!open() || !near(x, y)) return null;
      const z = height(x, y, h - FLOOR);
      // Beside the house there is the lawn.
      return z === null ? null : [FLOOR + z, free(x, y, z)];
    },
  });
  return { extend, height, free };
}
// How far a place is from the house, in metres. 0 within.
export function distance(X, Y, Z) {
  const [x, y] = inside(X, Y);
  return hypot(max(0, reach.x[0] - x, x - reach.x[1]), max(0, reach.y[0] - y, y - reach.y[1]), max(0, Z - FLOOR - 45, FLOOR - 2 - Z));
}
// Whether one is behind the front door, or up in the tower.
export function within(X, Y, Z) {
  const [x, y] = inside(X, Y), z = Z - FLOOR;
  if (z < -0.5 || z > 45) return false;
  if (z > levels.tower) return far(x, y) < drum.out / 0.9;
  if (y > front.face && x > entry.x[0] && x < entry.x[1] && y < wing.y[0]) return true;
  if (z < levels.offices - 0.3 || y > wing.y[1]) return false;
  return (y > entry.y[1] && x > -5.1 && x < 5.9) || (y > wing.y[0] && x > wings[0][0] && x < wings[1][1] && z < ceilings.courts);
}
