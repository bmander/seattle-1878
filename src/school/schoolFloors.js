// Walking in the Central School, from the steps of its four porches up to the hatch in the top of
// the clock tower.
import { indoors } from "../machinery/floors.js";
import { storeys } from "../machinery/storeys.js";
import { flights, floors, FLOOR, hatch, inside, levels, near, north, reach, south, tower, V, walls } from "./schoolPlan.js";
const { hypot, max } = Math;
const { height, free } = storeys({ floors, flights, walls });

export function schoolFloors(at, open = () => true) {
  const extend = (town) => indoors(town, at, {
    near: (X, Y) => open() && near(...inside(X, Y)),
    look(X, Y, h) {
      const [x, y] = inside(X, Y);
      if (!open() || !near(x, y)) return null;
      const z = height(x, y, h - FLOOR);
      // Beside the house there is the yard.
      return z === null ? null : [FLOOR + z, free(x, y, z)];
    },
  });
  return { extend, height, free };
}
// How far a place is from the halls, in metres. 0 within.
export function distance(X, Y, Z) {
  const [x, y] = inside(X, Y);
  return hypot(max(0, reach.x[0] - x, x - reach.x[1]), max(0, V[0] - y, y - V[1]), max(0, Z - FLOOR - 36, FLOOR - 2 - Z));
}
// Whether one is behind the doors, or up in the tower.
export function within(X, Y, Z) {
  const [x, y] = inside(X, Y), z = Z - FLOOR;
  if (z < -0.3 || z > hatch.z) return false;
  if (z > levels.clock - 1) return hypot(x - tower[0], y - tower[1]) < 4.6;
  return x > north.x[0] && x < south.x[1] && y > V[0] && y < V[1];
}
