import { clamp } from "../maths.js";
import { pile, scow } from "./driverPlan.js";
// How a pile comes up into the leads. It hangs alongside with its butt to the bow. The line takes
// it by the butt and hoists, the foot stays in the water and follows, first along the side and
// then round the bow, until the pile hangs upright under the hammer.
const { asin, cos, min, PI, sin, max } = Math;
const S = scow.leads, B = scow.wide / 2;
const soft = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); };
// up from 0 to 1, and the water in the frame of the scow. Gives the butt and the way from there
// to the foot.
export function bending(up, sea) {
  const swing = soft(up / 0.16), l = (-B - 0.24) * (1 - swing), s = 7.2 + (S - 7.2) * swing;
  const high = max(0, pile.long * 1.0) * min(1, max(0, (up - 0.02) / 0.98)), z = sea + high;
  const steep = asin(min(1, high / pile.long)), flat = cos(steep);
  // Along the side at first, and at the end straight out to starboard, where nothing stands.
  const turn = PI + (PI / 2) * (0.18 * swing + 0.82 * soft((up - 0.12) / 0.6));
  return { head: [s, l, z], along: [flat * cos(turn), flat * sin(turn), -sin(steep) - 1e-6] };
}
