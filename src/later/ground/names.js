// Where one is in the later town: the crossing nearest by, under its names of the time.
import { whole } from "../../spare.js";

const MEET = 14; // a street that ends at another often stops at its edge
const short = (name) => name.replace(/ (Street|Avenue|Road|Place|Way)$/, "");

function closest([a, b], [c, d]) {
  // The two points of two pieces of street that lie nearest to each other.
  const on = ([x, y], [p, q]) => {
    const u = q[0] - p[0], v = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * u + (y - p[1]) * v) / (u * u + v * v || 1)));
    return [p[0] + t * u, p[1] + t * v];
  };
  const u = b[0] - a[0], v = b[1] - a[1], s = d[0] - c[0], t = d[1] - c[1], k = u * t - v * s;
  if (k) {
    const i = ((c[0] - a[0]) * t - (c[1] - a[1]) * s) / k, j = ((c[0] - a[0]) * v - (c[1] - a[1]) * u) / k;
    if (i >= 0 && i <= 1 && j >= 0 && j <= 1) return [[a[0] + i * u, a[1] + i * v], 0];
  }
  let best = [null, Infinity];
  for (const [p, line] of [[a, [c, d]], [b, [c, d]], [c, [a, b]], [d, [a, b]]]) {
    const q = on(p, line), far = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (far < best[1]) best = [q, far];
  }
  return best;
}
// ways: { record, start, end } of the streets.
export const crossings = (ways) => whole(crossing(ways));
export function* crossing(ways) {
  const streets = ways.filter((w) => w.record.kind === "street" && w.record.name && w.record.line?.length > 1).map(({ record: r, start, end }) => {
    const x = r.line.map((p) => p[0]), y = r.line.map((p) => p[1]);
    return { name: short(r.name), line: r.line, start, end, box: [Math.min(...x) - MEET, Math.min(...y) - MEET, Math.max(...x), Math.max(...y)] };
  });
  const out = [];
  for (const [n, s] of streets.entries()) {
    yield;
    for (const t of streets.slice(0, n)) {
      if (s.name === t.name || s.box[0] > t.box[2] || t.box[0] > s.box[2] || s.box[1] > t.box[3] || t.box[1] > s.box[3]) continue;
      const start = Math.max(s.start, t.start), end = Math.min(s.end, t.end);
      if (!(start < end)) continue;
      for (let i = 1; i < s.line.length; i++)
        for (let j = 1; j < t.line.length; j++) {
          const [at, far] = closest([s.line[i - 1], s.line[i]], [t.line[j - 1], t.line[j]]);
          if (far < MEET) out.push({ at, name: `${s.name} & ${t.name}`, start, end });
        }
    }
  }
  return out;
}
