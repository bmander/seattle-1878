// Walking in a house that stands in the town. The town knows one height for every place, but
// a house has its own floors, and they may lie over each other. So the height is that of the
// floor nearest to the feet, and a way is followed step by step.
const { abs, ceil, hypot, max } = Math;
const STEP = 0.38; // the highest step, as in the rest of the town

// Whether a place lies in a box [s0, s1, l0, l1], or no further than m from it.
export const holds = ([a, b, c, d], s, l, m = 0) => s > a - m && s < b + m && l > c - m && l < d + m;

// The town with the house in it. at is the pose, near(x, y) tells whether the house can matter
// there, look(x, y, h) gives [height, free] of a place for one who comes from the height h, or
// null where the ground counts, and ground is the town as it is about this house.
export function indoors(town, at, { near, look, ground = town }) {
  const height = (x, y) => look(x, y, at.z)?.[0] ?? ground.height(x, y);
  const valid = (x, y) => look(x, y, at.z)?.[1] ?? ground.valid(x, y);
  function clear(x, y, X, Y) {
    if (!near(x, y) && !near(X, Y)) return town.clear(x, y, X, Y);
    let h = height(x, y);
    const n = max(1, ceil(hypot(X - x, Y - y) / 0.1));
    for (let i = 1; i <= n; i++) {
      const a = x + ((X - x) * i) / n, b = y + ((Y - y) * i) / n, here = look(a, b, h), k = here ? here[0] : ground.height(a, b);
      if (!(here ? here[1] : ground.valid(a, b)) || !Number.isFinite(k) || abs(h - k) > STEP) return false;
      h = k;
    }
    return true;
  }
  // Whether the ground counts at a place, and no floor.
  const outdoors = (x, y) => !look(x, y, at.z) && (town.outdoors?.(x, y) ?? true);
  return { ...town, height, valid, clear, outdoors };
}
