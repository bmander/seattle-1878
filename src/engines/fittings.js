// Parts of an engine that both of her drawings share: the one from afar in src/later/fleet/rolling.js and
// the one bolt by bolt in engineBody.js. Metres, s forward, l to the left, z up. n is how many sides a round has.
const { sqrt, sin, cos, max, PI } = Math;

// A dome without mouldings: a skirt on the round of the boiler, a straight side, a round shoulder and a flange.
// w is its radius, high how far it stands over the boiler, whose axis is at C and whose radius is R.
export function plainDome(b, s, C, R, w, high, paint, n) {
  const z = C + R + 0.05, q = (k) => 0.6 + 0.4 * sin(k), top = max(0, high - 0.05 - w * 0.8);
  const foot = [1, 0.5, 0].map((t) => Array.from({ length: n + 1 }, (_, i) => {
    const a = (i * 2 * PI) / n, out = w * (1 + 0.24 * t * t), low = C + sqrt(max(0, R * R - (out * sin(a)) ** 2));
    return [s + out * cos(a), out * sin(a), low + (z - low) * (1 - t)];
  }));
  b.surface(paint, foot);
  const all = high - 0.05, round = Array.from({ length: 6 }, (_, i) => { const a = (i * PI) / 10; return [(top + w * 0.62 * sin(a)) / all, w * (0.55 + 0.45 * cos(a))]; });
  b.turned(paint, [s, 0, z], [s, 0, z + all], [[0, w], ...round, [(all - 0.05) / all, w * 0.5], [(all - 0.04) / all, w * 0.62], [1, w * 0.62], [1, 0]], n);
  return z + all;
}
// A straight stack under a cap that opens like a bell and closes again to its mouth.
export function cappedStack(b, s, foot, top, pipe, wide, lip, n) {
  const d = wide - pipe;
  b.turned("black", [s, 0, foot], [s, 0, top], [
    [0, pipe * 1.2], [0.06, pipe], [0.69, pipe], [0.695, pipe + 0.035], [0.72, pipe + 0.035], [0.725, pipe + 0.004], [0.77, pipe + d * 0.1], [0.82, pipe + d * 0.3], [0.87, pipe + d * 0.62], [0.905, pipe + d * 0.95],
    [0.912, wide], [0.925, wide], [0.93, wide * 0.97], [0.955, lip * 1.18], [0.96, lip * 1.02], [1, lip], [1, lip * 0.88], [0.93, lip * 0.8], [0.8, lip * 0.7], [0.8, 0],
  ], n);
}
// The pump for the air of the brakes: its steam cylinder over the one for the air. It stands from z0 to z1.
export function airPump(b, s, l, z0, z1, n) {
  const high = z1 - z0, at = (k) => [s, l, z0 + high * k];
  b.turned("steel", at(0), at(0.46), [[0, 0], [0, 0.09], [0.06, 0.125], [0.14, 0.125], [0.16, 0.108], [0.84, 0.108], [0.86, 0.125], [1, 0.125], [1, 0]], n);
  b.turned("steel", at(0.56), at(0.94), [[0, 0], [0, 0.11], [0.1, 0.11], [0.12, 0.097], [0.88, 0.097], [0.9, 0.11], [1, 0.11], [1, 0]], n);
  b.turned("brass", at(0.94), at(1), [[0, 0.05], [0.6, 0.045], [1, 0.02], [1, 0]], 8);
  for (const x of [-0.07, 0.07]) b.rod("black", [s + x, l, z0 + high * 0.44], [s + x, l, z0 + high * 0.58], 0.02, 0.02, 6);
}
