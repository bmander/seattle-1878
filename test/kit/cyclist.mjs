// Somebody who rides the bicycle of the telegraph with a pointer, as a person does it: what they
// see is a fifth of a second old, the hand needs a while to follow, and it moves by whole pixels.
import { BASE } from "../../src/telegraph/bicycle.js";
import { angle } from "../../src/telegraph/barGrip.js";
const { exp, max, min, round } = Math;
const within = (x, most) => max(-most, min(most, x));
// The angle of the bar that carries a lean round a bend, at a pace.
const barFor = (lean, v) => (lean * 9.81 * BASE) / max(v, 1.5) ** 2;
// Where the hand has to be for an angle of the bar.
export function pixels(a) {
  let [low, high] = [-2000, 2000];
  for (let i = 0; i < 50; i++) { const px = (low + high) / 2; if (angle(px) < a) low = px; else high = px; }
  return low;
}

// off is how far the way that one wants lies to the left of the way one goes, in radians. The
// answer is where the hand is, in pixels to the left of the middle.
export function cyclist({ late = 0.2, lag = 0.08, gain = 1.35, damp = 0.6, eager = 0.4, most = 0.2 } = {}) {
  const seen = [];
  let hand = 0;
  return ({ lean, tips, v, foot }, off, dt) => {
    seen.push([lean, tips, v, off, foot]);
    if (seen.length > round(late / dt) + 1) seen.shift();
    const [l, t, u, o, stood] = seen[0], want = within(o * eager, most) * min(1, u / 4) ** 2;
    // Into the side to which it falls, and more than the lean needs that one wants to keep.
    // With a foot on the street there is nothing to balance, and the bar only shows the way.
    const bar = stood ? within(off, 0.3) : barFor(want + gain * (l - want) + damp * t, u);
    hand += (pixels(within(bar, 0.7)) - hand) * (1 - exp(-dt / lag));
    return round(hand);
  };
}
