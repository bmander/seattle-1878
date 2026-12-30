// The ground of 1878 without the boardwalks on it, and the bottom of the bay: what
// the later streets lie on and what their piles stand in.
import { lives } from "../../lives.js";
import { WALK } from "../../time.js";
import { SEA } from "../../tide.js";
export { SEA };

export function base(walked, city) {
  const { walks, docks, xs, ys } = city, outland = walked.outland;
  const size = 10, square = (v) => Math.floor(v / size), boards = new Map();
  for (const [a, b, c, d, w] of walks) {
    const r = w / 2 + 0.2, row = [a, b, c - a, d - b, 1 / ((c - a) ** 2 + (d - b) ** 2), w / 2];
    for (let i = square(Math.min(a, c) - r); i <= square(Math.max(a, c) + r); i++)
      for (let j = square(Math.min(b, d) - r); j <= square(Math.max(b, d) + r); j++) {
        const key = i * 10000 + j;
        if (!boards.has(key)) boards.set(key, []);
        boards.get(key).push(row);
      }
  }
  // As plankRise() in city.js.
  function rise(x, y) {
    let most = 0;
    for (const [a, b, dx, dy, k, half] of boards.get(square(x) * 10000 + square(y)) ?? []) {
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) * k));
      const s = Math.max(0, Math.min(1, (Math.hypot(x - a - t * dx, y - b - t * dy) - half + 0.18) / 0.31));
      most = Math.max(most, 0.111 * (1 - s * s * (3 - 2 * s)));
    }
    return most;
  }
  const piers = new Map();
  for (const row of docks)
    for (let i = square(row[0]); i <= square(row[2]); i++)
      for (let j = square(row[1]); j <= square(row[3]); j++) (piers.get(i * 10000 + j) ?? piers.set(i * 10000 + j, []).get(i * 10000 + j)).push(row);
  const dock = (x, y) => !!piers.get(square(x) * 10000 + square(y))?.some(([l, b, r, t]) => x >= l && x <= r && y >= b && y <= t);
  // Dry ground, or null over water. Neighbouring faces ask for the same corners.
  const seen = new Map();
  function ground(x, y) {
    // To the millimetre, so that the answer does not hang on which of two near points asked first.
    const across = Math.round(x * 1000), along = Math.round(y * 1000), key = across * 1e8 + along;
    x = across / 1000, y = along / 1000;
    let z = seen.get(key);
    if (z !== undefined) return z;
    if (seen.size > 60000) seen.clear();
    z = find(x, y);
    // On a seam between two of the old grids neither may answer.
    if (z === null) {
      const p = find(x + 0.03, y + 0.02), q = find(x - 0.03, y - 0.02);
      if (p !== null && q !== null) z = (p + q) / 2;
    }
    seen.set(key, z);
    return z;
  }
  function find(x, y) {
    let z = lives.during(WALK, () => walked.height(x, y));
    if (z === null || !Number.isFinite(z)) return null;
    // The walk calls all of the bay this high where no wharf is.
    if (z === -51.65 && x < xs[0] && !dock(x, y)) z = Math.min(outland.height(x, y) ?? SEA, x > -560 && y > ys[0] && y < 304 ? SEA + 0.4 : Infinity);
    // Nor is a high deck ground, like that of the coal wharf. The peninsula is: it stands well
    // above the bottom of the bay around it.
    if (x < xs[0] && !dock(x, y)) {
      const h = outland.height(x, y);
      if (h !== null && z > h + 2) z = walked.peninsula?.(x, y) ?? h;
    }
    if (z === null || z < SEA + 0.05 || outland.wet(x, y)) return null;
    return z - rise(x, y);
  }
  function bottom(x, y) {
    const z = ground(x, y);
    if (z !== null) return z;
    const h = outland.height(x, y);
    return h === null || h > SEA ? SEA - 2.5 : h;
  }

  // The lines along which the ground bends, for a mesh that lies on it.
  const relief = outland.axes, inTown = (l, b, r, t) => r > xs[0] && l < xs.at(-1) && t > ys[0] && b < ys.at(-1);
  const beach = (l, b, r, t) => l < xs[0] && r > -560 && t > -1160 && b < 304;
  const south = (l, b, r, t) => t < ys[0] && b > -2100 && r > -400 && l < 460;
  function lines([l, b, r, t]) {
    const pick = (axis, from, to) => axis.filter((v) => v > from && v < to);
    const even = (from, to, step) => {
      const out = [];
      for (let v = Math.ceil(from / step) * step; v < to; v += step) out.push(v);
      return out;
    };
    let across = [], along = [], corners = null;
    if (inTown(l, b, r, t)) across = pick(xs, l, r), along = pick(ys, b, t), corners = [xs, ys];
    else if (beach(l, b, r, t) || south(l, b, r, t)) across = even(l, r, 5), along = even(b, t, 5);
    else across = pick(relief.x, l, r), along = pick(relief.y, b, t), corners = [relief.x, relief.y];
    return { across, along, corners };
  }
  // How far a street may be graded: 1 inside the surveyed town, 0 at its edge and beyond.
  const [west, east, low, high] = [xs[0], xs.at(-1), ys[0], ys.at(-1)];
  const town = (x, y) => Math.max(0, Math.min(1, Math.min(x - west + 14, east - x, y - low, high - y) / 14));
  return { ground, bottom, lines, wet: outland.wet, town, bounds: [west, low, east, high] };
}
