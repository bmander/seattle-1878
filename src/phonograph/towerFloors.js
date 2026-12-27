// Walking up to the room in the tower, from Second by the long stair, or from Marion over the
// terrace once the shops stand.
import { indoors } from "../machinery/floors.js";
import { bay, FLOOR, floors, front, GONE, hall, inside, levels, margin, outside, parlour, reach, solids, stairs, START, SWAP, terrace, tower } from "./towerPlan.js";
const { abs, hypot, max } = Math;

export const stands = (year) => year >= START && year < GONE;
const cell = (x, y) => Math.floor(x) * 64 + Math.floor(y);

export function towerFloors(at, now) {
  let known = {};
  // The outside stairs go down to the street, so they are made for the height that it has.
  const parts = (town) => {
    const late = now() >= SWAP, foot = town.height(...outside(...(late ? [18.15, 1.3] : [-2.06, -13.9]))) - FLOOR;
    if (known.late === late && abs(known.foot - foot) < 0.02) return known;
    const way = (late ? terrace : stairs)(Number.isFinite(foot) ? foot : -4.4);
    known = { late, foot, floors: [...floors, ...way.floors], solids: [...solids, ...way.solids], near: new Map() };
    return known;
  };
  // Only a few of them are near a place.
  const about = (all, x, y) => {
    const k = cell(x, y);
    if (!all.near.has(k)) {
      const [a, b] = [Math.floor(x), Math.floor(y)], by = (q) => q[0] < a + 1.3 && q[1] > a - 0.3 && q[2] < b + 1.3 && q[3] > b - 0.3;
      all.near.set(k, [all.floors.filter(by), all.solids.filter(by)]);
    }
    return all.near.get(k);
  };
  const near = (x, y) => stands(now()) && x > reach.x[0] && x < reach.x[1] && y > reach.y[0] && y < reach.y[1];
  function look(all, x, y, z) {
    const [floors, solids] = about(all, x, y);
    let best = null;
    for (const [a, b, c, d, h] of floors) if (x >= a && x <= b && y >= c && y <= d && (best === null || abs(h - z) < abs(best - z))) best = h;
    if (best === null) return null;
    const free = !solids.some(([a, b, c, d, from, to]) => x > a - margin && x < b + margin && y > c - margin && y < d + margin && best + 0.3 < to && best + 1.7 > from);
    return [best, free];
  }
  const extend = (town) => indoors(town, at, {
    near: (X, Y) => near(...inside(X, Y)),
    look(X, Y, h) {
      const [x, y] = inside(X, Y);
      if (!near(x, y)) return null;
      const got = look(parts(town), x, y, h - FLOOR);
      return got && [FLOOR + got[0], got[1]];
    },
  });
  return { extend };
}
// How far a place is from the house with the tower and the door before it, in metres.
export function distance(X, Y, Z) {
  const [x, y] = inside(X, Y);
  return hypot(max(0, hall.x[0] - x, x - 3.33), max(0, front - 1.2 - y, y - hall.y[1]), max(0, Z - FLOOR - 15, FLOOR - 1 - Z));
}
// Whether a place is in the front parlour or in its bay.
const parlours = (x, y, z) => z < parlour.high && x > parlour.x[0] - 0.05 && (x < parlour.x[1] && y > parlour.y[0] && y < parlour.y[1] || x > bay.x[0] && x < bay.x[1] && y > bay.y[0] && y <= parlour.y[0]);
// Whether one is within its walls.
export function within(X, Y, Z) {
  const [x, y] = inside(X, Y), z = Z - FLOOR, [p, q] = [x - tower.mid[0], y - tower.mid[1]];
  if (z < -0.6 || z > 15) return false;
  if (z > levels.attic - 0.3 && abs(p) < 1.55 && abs(q) < 1.5) return true;
  if (parlours(x, y, z)) return true;
  return z < levels.attic - 0.3 ? x > hall.x[0] && x < hall.x[1] && y > front && y < hall.y[1] : x > -3.4 && x < 3.4 && y > -3.45 && y < 3.05 && z < 10;
}
// The storey of the plan that one is on: 0 the hall, 1 the landing, 2 the attic, 3 the tower, 4 the bell, 5 the parlour.
export function storey(X, Y, Z) {
  const [x, y] = inside(X, Y), z = Z - FLOOR + 0.3;
  if (parlours(x, y, z)) return 5;
  return z < 3.5 ? 0 : z < levels.attic - 0.5 ? 1 : z > 12 ? 4 : y < -3.45 ? 3 : 2;
}
