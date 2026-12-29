import { spec } from "./expressPlan.js";
import { clamp } from "../maths.js";
// Where one can stand on the engine and beside her, as [s, l] in her own frame: metres forward from her
// rear end, and to the left. In the cab one stands on the footplate, elsewhere on the ground. A door on
// either side leads from the one to the other, while she stands still. No drawing.
const { abs, cos, hypot, max, min, sin } = Math;
const { look: { back, half, door }, length } = spec;
export const CAB = { s: [0.72, back - 0.36], l: half - 0.36 };
export const SIDE = 1.86; // from her middle to where one walks beside her
export const STEP = (door[0] + door[1]) / 2;
const OUT = 1.3, CLEAR = 1.62; // half the width of the engine for whoever stands on the ground, and what one keeps clear of
export const NOSE = length + 0.5; // before the pilot
const FAR = { s: [-5, NOSE + 4], l: 3.6 };
const PACE = [1.2, 2.1]; // metres a second, in the cab and on the ground
export const outside = ([s, l]) => abs(l) > OUT || s > length;
const inCab = (s, l) => s >= CAB.s[0] && s <= CAB.s[1] && abs(l) <= CAB.l && !(l > 0.6 && s > 1.12); // the table with the book
const inDoor = (s, l) => abs(s - STEP) < 0.24 && abs(l) <= SIDE;
const onGround = (s, l) => s >= FAR.s[0] && s <= FAR.s[1] && abs(l) <= FAR.l && (abs(l) >= CLEAR || s >= NOSE);
// ground(s, l) tells whether there is anything to stand on. Without it nobody climbs down.
export const free = ([s, l], ground) => inCab(s, l) || !!ground && (inDoor(s, l) || onGround(s, l)) && (!outside([s, l]) || ground(s, l));
// One step. f and r are the way forward and to the right, a where the eyes look from the way she faces.
export function stroll(seat, [f, r], a, dt, ground) {
  if (!f && !r) return seat;
  const d = (dt * PACE[+outside(seat)]) / max(1, hypot(f, r)), ds = d * (f * cos(a) + r * sin(a)), dl = d * (f * sin(a) - r * cos(a));
  for (const to of [[seat[0] + ds, seat[1] + dl], [seat[0] + ds, seat[1]], [seat[0], seat[1] + dl]]) if (free(to, ground)) return to;
  return seat;
}
// The way from one place to another, by the door and round the pilot, or null while she runs.
export function way(from, to, ground) {
  const [a, b] = [outside(from), outside(to)], side = (l) => (l < 0 ? -1 : 1);
  if (!a && !b) return [to];
  if (!ground) return null;
  const list = [];
  let at = side(from[1]);
  if (!a) { at = side(to[1]); list.push([STEP, 0.5 * at], [STEP, SIDE * at]); }
  const goal = b ? side(to[1]) : at;
  if (a && from[0] >= NOSE && b && to[0] >= NOSE) return [to];
  if (goal !== at) list.push([NOSE + 0.6, SIDE * at], [NOSE + 0.6, SIDE * goal]);
  if (!b) list.push([STEP, SIDE * goal], [STEP, 0.5 * goal]);
  return [...list, to];
}
// Into the cab again, for whoever hangs on to the step as she starts.
export const hauled = ([s, l]) => [clamp(s, CAB.s[0], 1.1), clamp(l, -0.5, 0.5)];
