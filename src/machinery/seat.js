import { clamp } from "../maths.js";
// Where somebody stands in a cab or on a platform, and the way down from it.
const { abs, atan2, cos, hypot, max, sin } = Math;

// One step in the cab. held tells which keys are down, and a is where the eye looks,
// from the way the vehicle faces. One can lean out where the side is open, between the
// posts that cab.lean gives.
export function shift(seat, held, a, dt, cab) {
  const k = (x) => +held.has(x), f = k("w") - k("s"), r = k("d") - k("a");
  if (!f && !r) return seat;
  const d = (dt * 1.1) / max(1, hypot(f, r));
  const s = clamp(seat[0] + d * (f * cos(a) + r * sin(a)), cab.back + 0.28, cab.front - 0.42);
  let l = clamp(seat[1] + d * (f * sin(a) - r * cos(a)), -cab.half - 0.42, cab.half + 0.42);
  const inside = cab.half - 0.24, wide = s > cab.lean[0] + 0.08 && s < cab.lean[1] - 0.08;
  if (abs(l) > inside && !wide) l = abs(seat[1]) > inside ? seat[1] : Math.sign(l) * inside;
  return abs(l) <= inside || wide ? [s, l] : seat;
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
