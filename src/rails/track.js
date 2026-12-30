import { Line } from "../engines/rails.js";
const { abs, hypot, max, min } = Math;

// The tracks under a train, end to end. No drawing here.
export class Path extends Line {
  constructor(tracks, parts) {
    const points = [], from = [];
    let s = 0;
    for (const { track, a, b } of parts) {
      const { arc, points: all, at } = tracks[track], way = b >= a ? 1 : -1;
      from.push(s);
      s += abs(b - a);
      const inner = all.filter((_, i) => arc[i] > min(a, b) + 0.05 && arc[i] < max(a, b) - 0.05);
      if (way < 0) inner.reverse();
      for (const p of [at.call(tracks[track], a), ...inner, at.call(tracks[track], b)]) {
        const last = points.at(-1);
        if (!last || hypot(p[0] - last[0], p[1] - last[1]) > 0.01) points.push([...p]);
      }
    }
    super(points);
    Object.assign(this, { parts, from });
  }
  // The place on a track that lies s along the line, and which way the line runs there.
  spot(s) {
    let i = this.parts.length - 1;
    while (i > 0 && this.from[i] > s) i--;
    const { track, a, b } = this.parts[i], way = b >= a ? 1 : -1;
    return { track, u: a + way * (s - this.from[i]), way };
  }
  // The other way round. Null for a place that the line does not touch.
  find(track, u) {
    for (const [i, p] of this.parts.entries())
      if (p.track === track && u >= min(p.a, p.b) - 0.02 && u <= max(p.a, p.b) + 0.02) return this.from[i] + abs(u - p.a);
    return null;
  }
}
