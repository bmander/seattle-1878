// Walking in the power house, where one floor lies over the other, up the stairs and out of
// the doors.
import { holds, indoors } from "../machinery/floors.js";
import { cross, doors, doorways, FLOOR, floors, hole, house, inner, SITE, solids, step, UP } from "./powerPlan.js";
const { abs, cos, hypot, max, sin } = Math;

const M = 0.22; // how near one comes to a wall or a machine
const [s0, s1] = inner.s, [l0, l1] = inner.l, { origin: [ox, oy], angle } = SITE, ca = cos(angle), sa = sin(angle);
// Between the town and the house: s east along it, l north of its middle.
export const inside = (x, y) => [ca * (x - ox) + sa * (y - oy), ca * (y - oy) - sa * (x - ox)];
export const outside = (s, l) => [ox + s * ca - l * sa, oy + s * sa + l * ca];

// The ways through the outer walls. shut names the barn door that may close one.
const through = ({ l, wide }) => [l - wide / 2 + M, l + wide / 2 - M];
const passages = [
  ...doors.cars.map((door, i) => ({ s: [-0.45, s0 + M], l: through(door), z: UP, shut: i ? "south" : "north" })),
  { s: [-0.12, s0 + M], l: through(doors.office), z: UP },
  { s: [step.s[0], -0.12], l: step.l, z: step.z },
  { s: [doors.drive.s[0] + M, doors.drive.s[1] - M], l: [l1 - M, house.half + 0.45], z: UP },
  { s: [s1 - M, 78.55], l: [doors.stoke.l[0] + M, doors.stoke.l[1] - M], z: 0.2 },
];

// at is the pose, stands whether the house is there, shut whether a barn door is closed, and
// more gives what else stands in the way on the car floor, such as the cars.
export function powerFloors(at, { stands = () => true, shut = () => false, more = () => [] } = {}) {
  const near = (s, l) => stands() && s > -1 && s < 78.7 && abs(l) < house.half + 0.5;
  const passage = (s, l, z) => passages.find((p) => s >= p.s[0] && s <= p.s[1] && l >= p.l[0] && l <= p.l[1] && (z === undefined || abs(p.z - z) < 0.25)); // a sill counts too
  // The floor nearest to z over the engine room, or null outside. Who comes from neither of
  // the two, by a link or a new date, stands on the upper one.
  function floor(s, l, z) {
    let best = null, upper = false;
    const take = (q) => { if (best === null || abs(q - z) < abs(best - z)) best = q; };
    if (!near(s, l)) return null;
    const p = passage(s, l);
    if (p) take(p.z);
    if (s >= s0 && s <= s1 && l >= l0 && l <= l1) {
      if (s < cross.fire[0] && !holds([...hole.s, ...hole.l], s, l)) take(UP), (upper = true);
      const low = floors.low.find((f) => s >= f[0] && s <= f[1] && l >= f[2] && l <= f[3]);
      if (low) take(low[4]);
    }
    return upper && abs(best - z) > 1.5 ? UP : best;
  }
  function free(s, l, z) {
    const p = passage(s, l, z);
    if (p) return !(p.shut && shut(p.shut));
    if (s < s0 + M || s > s1 - M || l < l0 + M || l > l1 - M) return false;
    const level = z > 2 ? "up" : "low";
    if (level === "up" && more().some((box) => holds(box, s, l, M))) return false;
    // A doorway takes away the wall and what one keeps from it, not the jambs.
    if (doorways[level].some(([a, b, c, d]) => s > a + M && s < b - M && l > c - 0.1 && l < d + 0.1)) return true;
    return !solids[level].some((box) => holds(box, s, l, M));
  }
  // The town with this house in it.
  const extend = (town) => indoors(town, at, {
    near: (x, y) => near(...inside(x, y)),
    look(x, y, h) {
      const [s, l] = inside(x, y), z = floor(s, l, h - FLOOR);
      return z === null ? null : [FLOOR + z, free(s, l, z)];
    },
  });
  return { extend, floor, free };
}
// How far a place is from the house, in metres. 0 within.
export function distance(x, y, z) {
  const [s, l] = inside(x, y);
  return hypot(max(0, -s, s - house.long), max(0, abs(l) - house.half), max(0, z - FLOOR - 12, FLOOR - 3 - z));
}
