// Walking into the gallery of Sammis, through the front door of the Felker House.
import { holds, indoors } from "../machinery/floors.js";
import { camera, floors, FLOOR, hall, inside, reach, room, solids, stands } from "./studioPlan.js";
const { abs, hypot, max } = Math;
const M = 0.2; // how near one comes to a wall

export function studioFloors(at, open = () => stands()) {
  const near = (x, y) => open() && holds([...reach.x, ...reach.y], x, y, 0.4);
  // Whoever has just looked through the camera may step out of it, but nobody into it.
  const behind = () => holds(camera, ...inside(at.x, at.y), M);
  const free = (x, y) => !solids.some((s) => holds(s, x, y, M)) && (behind() || !holds(camera, x, y, M));
  const extend = (town) => indoors(town, at, {
    near: (X, Y) => near(...inside(X, Y)),
    look(X, Y, h) {
      const [x, y] = inside(X, Y);
      // Upstairs, and on the roof, one is not in it.
      if (!open() || abs(h - FLOOR) > 1.4 || !floors.some((f) => holds(f, x, y))) return null;
      return [FLOOR, free(x, y)];
    },
  });
  return { extend, free };
}
// How far a place is from the gallery, in metres. 0 within.
export function distance(X, Y, Z) {
  const [x, y] = inside(X, Y);
  return hypot(max(0, reach.x[0] - x, x - reach.x[1]), max(0, reach.y[0] - y, y - reach.y[1]), max(0, Z - FLOOR - 3, FLOOR - 3 - Z));
}
// Whether one is behind the front door.
export function within(X, Y, Z) {
  const [x, y] = inside(X, Y);
  return abs(Z - FLOOR) < 1.4 && (holds([...hall.x, ...hall.y], x, y) || holds([hall.x[1], room.x[1], ...room.y], x, y));
}
