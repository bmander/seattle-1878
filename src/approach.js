// Where to stand to see a building: outdoors, on ground that one can walk, near a street and
// with nothing in between.
import { inside } from "./footprints.js";
import { FIRST, LAST } from "./time.js";

// A year in which a building stood, as near as can be to the one asked for. Not its very first
// days or its last, when it was still going up or already coming down.
export function during({ from, to }, year) {
  const first = Math.max(from, FIRST), last = Math.min(to, LAST), rest = Math.min(0.5, (last - first) / 4);
  return year >= from && year < to ? year : Math.max(first + rest, Math.min(last - rest, year));
}

const { min, max, hypot, abs } = Math;
function toLine([x, y], [a, b], [c, d]) {
  const t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
  return hypot(x - a - t * (c - a), y - b - t * (d - b));
}

// `row` is one of footprints(), `town` all of them, `roads` lines of points, and `good` says
// whether one can stand at a place. Gives { at, look, lens } for stand() of main.js, or null.
export function approach(row, { town, roads, year, good }) {
  const [west, south, east, north] = row.box, [x, y] = row.at, size = hypot(east - west, north - south), FAR = 30;
  const around = [west - size / 2 - FAR, south - size / 2 - FAR, east + size / 2 + FAR, north + size / 2 + FAR];
  const others = town.within(around, year).filter((r) => r !== row).flatMap((r) => r.shapes);
  const near = roads.flatMap((line) => line.slice(1).map((p, i) => [line[i], p]))
    .filter(([p, q]) => min(p[0], q[0]) < around[2] + 60 && max(p[0], q[0]) > around[0] - 60 && min(p[1], q[1]) < around[3] + 60 && max(p[1], q[1]) > around[1] - 60);
  let best = null, least = Infinity;
  for (const far of [9, 14, 20, 28]) for (let k = 0; k < 32; k++) {
    const turn = (k * Math.PI) / 16, d = size / 2 + far, at = [x + d * Math.cos(turn), y + d * Math.sin(turn)];
    let cost = abs(far - 19) + near.reduce((least, [p, q]) => min(least, toLine(at, p, q)), 60);
    if (cost >= least || others.some((s) => inside(s, ...at)) || !good(...at)) continue;
    // What stands in between hides it.
    for (let t = 0.05; t < 1; t += 0.05) {
      const p = [at[0] + (x - at[0]) * t, at[1] + (y - at[1]) * t];
      if (row.shapes.some((s) => inside(s, ...p))) break;
      if (others.some((s) => inside(s, ...p))) cost += 30;
    }
    if (cost < least) (least = cost), (best = { at, d });
  }
  if (!best) return null;
  const wide = (2 * Math.atan((0.75 * size) / best.d) * 180) / Math.PI;
  return {
    at: best.at, look: [Math.atan2(y - best.at[1], x - best.at[0]), 0.13],
    lens: { least: max(66, min(84, wide)), tangent: 0 },
  };
}
