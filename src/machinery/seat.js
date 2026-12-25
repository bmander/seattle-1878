import { clamp } from "../maths.js";
// Where somebody stands in a cab or on a platform, and the way down from it.
const { abs, atan2, cos, hypot, max, min, sin } = Math;

// One step in the cab. held tells which keys are down, and a is where the eye looks,
// from the way the vehicle faces. One can lean out where the side is open, between the
// posts that cab.lean gives.
export function shift(seat, held, a, dt, cab) {
  const k = (x) => +held.has(x), f = k("w") - k("s"), r = k("d") - k("a");
  if (!f && !r) return seat;
  const d = (dt * 1.1) / max(1, hypot(f, r));
  let s = clamp(seat[0] + d * (f * cos(a) + r * sin(a)), cab.back + 0.28, cab.front - 0.42);
  let l = clamp(seat[1] + d * (f * sin(a) - r * cos(a)), -cab.half - 0.42, cab.half + 0.42);
  const inside = cab.half - 0.24, wide = s > cab.lean[0] + 0.08 && s < cab.lean[1] - 0.08;
  if (abs(l) > inside && !wide) l = abs(seat[1]) > inside ? seat[1] : Math.sign(l) * inside;
  // Between the benches only the aisle is free, and one enters it only from its end.
  const { aisle } = cab, among = (x) => aisle && x > aisle.back && x < aisle.front;
  if (among(s)) {
    if (among(seat[0])) l = clamp(l, -aisle.half, aisle.half);
    else if (abs(l) > aisle.half) s = seat[0];
  }
  return abs(l) <= inside || wide ? [s, l] : seat;
}

// Looking round with Shift and the arrows, which held has under "look".
export function lookRound({ pose, held, rotate }, dt) {
  const k = (x) => +held.has("lookarrow" + x), turn = k("left") - k("right"), nod = k("up") - k("down");
  if (turn || nod) rotate(pose.yaw + turn * dt * 1.5, clamp(pose.pitch + nod * dt, -1.3, 1.32));
}
// A step to either side of the place at home, on the floor there. One stays within reach of
// it. Tells whether a key for it is down.
const STRAY = 1.2; // metres
export function stray({ pose, held, home, terrain }, dt) {
  const k = (x) => +held.has(x), f = k("w") - k("s"), r = k("d") - k("a");
  if (!f && !r) return false;
  const d = (dt * 1.5) / max(1, hypot(f, r)), c = cos(pose.yaw), s = sin(pose.yaw), dx = d * (c * f + s * r), dy = d * (s * f - c * r);
  for (const [x, y] of [[pose.x + dx, pose.y + dy], [pose.x + dx, pose.y], [pose.x, pose.y + dy]])
    if (hypot(x - home[0], y - home[1]) < STRAY && terrain.clear(pose.x, pose.y, x, y)) {
      Object.assign(pose, { x, y, z: terrain.height(x, y) });
      break;
    }
  return true;
}

// The floor under the seat. The one of an aisle may lie higher, and a step leads up to it.
export function floorAt(cab, s) {
  const { aisle } = cab;
  if (!aisle) return cab.floor;
  const up = clamp(min(s - aisle.back, aisle.front - s) / 0.3, 0, 1);
  return cab.floor + (aisle.floor - cab.floor) * up;
}

// The nearest ground beside a track to step down to, or along it as far as it takes.
// at(d) gives [x, y, z of the rail, heading] d metres from the step. outs are the sides
// to try, metres to the left. The answer looks back at the vehicle.
export function stepDown({ at, terrain, fills, outs, most = 700 }) {
  for (let far = 0; far < most; far += far < 8 ? 1 : 3)
    for (const d of far ? [-far, far] : [0]) {
      const [x, y, z, a] = at(d);
      for (const out of outs) {
        const u = x - out * sin(a), v = y + out * cos(a), ground = terrain.height(u, v);
        if (Number.isFinite(ground) && ground > z - 2.4 && ground < z + 1 && !fills(u, v) && terrain.valid(u, v)) return { at: [u, v], far, to: atan2(y - v, x - u) };
      }
    }
  return null;
}
