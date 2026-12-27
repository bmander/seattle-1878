// Somebody who rides the bicycle of the telegraph with a pointer, as a person does it: what they
// see is a fifth of a second old, the hand needs a while to follow, and it moves by whole pixels.
import { reach } from "../../src/telegraph/barGrip.js";
import { Bicycle } from "../../src/telegraph/bicycle.js";
import { Guide } from "../../src/telegraph/guide.js";
const { exp, max, min, round } = Math;
const within = (x, most) => max(-most, min(most, x));
// The angle of the bar that carries a lean round a bend, at a pace.
const barFor = (lean, v, base) => (lean * 9.81 * base) / max(v, 1.5) ** 2;

// off is how far the way that one wants lies to the left of the way one goes, in radians. The
// answer is where the hand is, in pixels to the left of the middle.
export function cyclist({ late = 0.2, lag = 0.08, gain = 1.35, damp = 0.6, eager = 0.4, most = 0.2 } = {}) {
  const seen = [];
  let hand = 0;
  return ({ lean, tips, v, foot, kind }, off, dt) => {
    seen.push([lean, tips, v, off, foot]);
    if (seen.length > round(late / dt) + 1) seen.shift();
    const [l, t, u, o, stood] = seen[0], want = within(o * eager, most) * min(1, u / 4) ** 2;
    // Into the side to which it falls, and more than the lean needs that one wants to keep.
    // With a foot on the street there is nothing to balance, and the bar only shows the way.
    const bar = stood ? within(off, 0.3) : barFor(want + gain * (l - want) + damp * t, u, kind.base);
    hand += (reach(within(bar, 0.7)) - hand) * (1 - exp(-dt / lag));
    return round(hand);
  };
}

// A ride from a stand by somebody who goes after the dot of the guide with a hand that is late,
// slow and shaky, and goes only a share of the way or too far. bend(t) is what the keys ask for.
// yaw is how far it has turned after eleven seconds, and late what the guide has found out.
export function follower({ kind, help, late = 0.45, share = 1, pace = 4, seconds = 20, bend = () => 0, seed }) {
  const b = new Bicycle(kind), g = new Guide(b), seen = [], dt = 1 / 30;
  let hand = 0, yaw = 0;
  b.gone = seed * 137;
  b.begin(0, 0);
  for (let t = 0; t < seconds && !b.over; t += dt) {
    seen.push(g.look(dt, { hand, help, bend: bend(t) }));
    const shake = 1 + 0.2 * Math.sin(t * 5 + seed) * Math.sin(t * 1.7);
    hand += (share * shake * seen[max(0, seen.length - 1 - round(late / dt))] - hand) * (1 - exp(-dt / 0.08));
    for (let i = 0; i < 2; i++) { b.step(dt / 2, { push: within((pace - b.v) * 0.8, 1), bar: g.bar(hand, help) }); if (t < 11) yaw += (b.rate * dt) / 2; }
  }
  return { b, yaw, late: g.late };
}
