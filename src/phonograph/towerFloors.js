import { slidingDoors } from "./slidingDoors.js";
import { offsets, offsetAt, rear, wing, pitch } from "./residencePlan.js";
// Walking up to the room in the tower, from Second by the long stair, or from Marion over the
// terrace once the shops stand.
import { indoors } from "../machinery/floors.js";
import {
  bay,
  FLOOR,
  floors,
  front,
  GONE,
  inside,
  levels,
  margin,
  outside,
  parlour,
  reach,
  solids,
  stairs,
  START,
  SWAP,
  terrace,
  tower,
} from "./towerPlan.js";
const { abs, hypot, max } = Math;

export const stands = (year) => year >= START && year < GONE;
const cell = (x, y) => Math.floor(x) * 64 + Math.floor(y);

export function towerFloors(at, now, doors = slidingDoors()) {
  let known = {};
  // The outside stairs go down to the street, so they are made for the height that it has.
  const parts = (town) => {
    const year = now(),
      late = year >= SWAP;
    if (known.town === town && known.year === year) return known;
    const feet = (late ? [[18.53, 1.3]] : offsets.map((x) => [x - 2.06, -13.9])).map((p) => {
      const h = town.height(...outside(...p)) - FLOOR;
      return Number.isFinite(h) ? h : -4.4;
    });
    if (known.town === town && known.late === late && feet.every((h, i) => abs(known.feet[i] - h) < 0.02)) {
      known.year = year;
      return known;
    }
    const way = late ? terrace(feet[0]) : { floors: [], solids: [] };
    const repeat = (x, part) => {
      for (const k of ["floors", "solids"]) for (const [a, b, ...rest] of part[k]) way[k].push([a + x, b + x, ...rest]);
    };
    offsets.forEach((x, i) => {
      if (!late) repeat(x, stairs(feet[i]));
      // Above the common attic floor only the middle house continues.
      repeat(x, x ? { floors: floors.filter(([, , c, , z]) => z < levels.attic || (z === levels.attic && c >= -3.36)), solids } : { floors, solids });
      if (x) {
        // The four ordinary attics have a closed end in place of the tower.
        way.solids.push([x - 3.4, x + 3.4, -3.49, -3.36, 7.1, 10]);
        // A conservative walking boundary at the splayed cheeks of the bays.
        for (const s of [-1, 1])
          for (let k = 0; k < 6; k++) {
            const c = x + 1.19 + s * (1.27 - 0.07 * k);
            way.solids.push([c - 0.08, c + 0.08, front - 0.19 * (k + 1), front - 0.19 * k, 0, 6.9]);
          }
      }
    });
    known = { town, year, late, feet, ...way, near: new Map() };
    return known;
  };
  // Only a few of them are near a place.
  const about = (all, x, y) => {
    const k = cell(x, y);
    if (!all.near.has(k)) {
      const [a, b] = [Math.floor(x), Math.floor(y)],
        by = (q) => q[0] < a + 1.3 && q[1] > a - 0.3 && q[2] < b + 1.3 && q[3] > b - 0.3;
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
    const free = !doors.blocks(x, y, best, margin) && !solids.some(
      ([a, b, c, d, from, to]) => x > a - margin && x < b + margin && y > c - margin && y < d + margin && best + 0.3 < to && best + 1.7 > from,
    );
    return [best, free];
  }
  const extend = (town) =>
    indoors(town, at, {
      near: (X, Y) => near(...inside(X, Y)),
      look(X, Y, h) {
        const [x, y] = inside(X, Y);
        if (!near(x, y)) return null;
        const got = look(parts(town), x, y, h - FLOOR);
        return got && [FLOOR + got[0], got[1]];
      },
    });
  return { extend, doors };
}
// How far a place is from the house with the tower and the door before it, in metres.
export function distance(X, Y, Z) {
  const [x, y] = inside(X, Y);
  return hypot(max(0, abs(x) - pitch * 2.5), max(0, front - 1.2 - y, y - wing[3]), max(0, Z - FLOOR - 15, FLOOR - 1 - Z));
}
const inBay = (x, y) => x > bay.x[0] && x < bay.x[1] && y > bay.y[0] && y <= front;
export function within(X, Y, Z) {
  const [u, y] = inside(X, Y),
    offset = offsetAt(u),
    x = u - offset,
    z = Z - FLOOR;
  if (z < -0.6 || z > 15) return false;
  if (!offset && abs(x - tower.mid[0]) < 1.55 && abs(y - tower.mid[1]) < 1.5 && z > 6.9) return true;
  if (z >= levels.attic - 0.25) return abs(x) < 3.4 && y > -3.45 && y < 5.25 && z < 10;
  return (abs(x) < pitch / 2 && y > front && y < rear) || inBay(x, y) || (z < 2.75 && x > wing[0] && x < wing[1] && y >= rear && y < wing[3]);
}
// Acoustic zones. The new ground-floor rooms share the parlour or hall response.
export function storey(X, Y, Z) {
  const [u, y] = inside(X, Y),
    x = u - offsetAt(u),
    z = Z - FLOOR + 0.3;
  if (z < 3.5) return x > parlour.x[0] - 0.05 && y < rear ? 5 : 0;
  return z < levels.attic - 0.5 ? 1 : z > 12 ? 4 : y < -3.45 ? 3 : 2;
}
