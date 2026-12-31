// Walking in the King County Court House, from the lawn before the portico up to the lookout in
// the lantern of its dome.
import { indoors } from "../machinery/floors.js";
import { drum, encloses, entry, far, flights, floors, FLOOR, front, inside, levels, near, onFlight, reach, treadAt, walls, wing, wings, ceilings } from "./courtPlan.js";
const { abs, hypot, max, min, floor } = Math;
const M = 0.2; // how near one comes to a wall
const HEAD = 2.02; // what one needs to stand under

const steps = Object.values(flights);
// Only a few of the floors, flights and walls are near a place.
const known = new Map();
function about(x, y) {
  const a = floor(x), b = floor(y), key = a * 1000 + b;
  let here = known.get(key);
  if (!here) {
    const meets = (list, m) => { const [x0, x1] = ends(list.map((p) => p[0])), [y0, y1] = ends(list.map((p) => p[1])); return x0 < a + 1 + m && x1 > a - m && y0 < b + 1 + m && y1 > b - m; };
    here = {
      lines: walls.filter(([p, q, r, s]) => meets([[p, q], [r, s]], 0.3)), levels: floors.filter(([, path]) => meets(path, 0.01)),
      flights: steps.filter((f) => meets([[0, 1], [0, -1], [f.run, 1], [f.run, -1]].map(([s, c]) => onFlight(f, s, c * f.half, 0)), 0.02)),
    };
    known.set(key, here);
  }
  return here;
}
const ends = (list) => [min(...list), max(...list)];

export function courtFloors(at, open = () => true) {
  // The floor of the house next to a height. Nothing counts that has another too close above it.
  function height(x, y, z) {
    const all = [], here = about(x, y);
    for (const [h, path, holes = []] of here.levels) if (encloses(path, x, y) && !holes.some((hole) => encloses(hole, x, y))) all.push(h);
    for (const f of here.flights) { const h = treadAt(f, x, y); if (h !== null) all.push(h); }
    let best = null;
    for (const h of all) if (!all.some((k) => k > h + 1e-6 && k < h + HEAD) && (best === null || abs(h - z) < abs(best - z))) best = h;
    return best;
  }
  const free = (x, y, z) => !about(x, y).lines.some(([a, b, c, d, from, to]) => {
    if (z + 0.3 >= to || z + 1.7 <= from) return false;
    const u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v)));
    return hypot(x - a - t * u, y - b - t * v) < M;
  });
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
