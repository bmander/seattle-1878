import { Line } from "../engines/rails.js";
const { abs, hypot, max, min } = Math;

// The tracks under a train, end to end. No drawing here. aside(track) is how far to the right of the
// middle of a track the train runs: narrow cars share one rail of a wider track with its own.
export class Path extends Line {
  constructor(tracks, parts, aside = null) {
    const points = [], ends = [];
    for (const { track, a, b } of parts) {
      const line = tracks[track], { arc, points: all, at } = line, way = b >= a ? 1 : -1, right = aside?.(line) ?? 0;
      const beside = (p, u) => {
        if (!right) return [...p];
        const [c, d] = at.call(line, max(0, u - 0.5)), [e, f] = at.call(line, min(line.length, u + 0.5)), l = hypot(e - c, f - d) || 1;
        return [p[0] + ((f - d) / l) * right, p[1] - ((e - c) / l) * right, p[2]];
      };
      const inner = all.flatMap((p, i) => (arc[i] > min(a, b) + 0.05 && arc[i] < max(a, b) - 0.05 ? [beside(p, arc[i])] : []));
      if (way < 0) inner.reverse();
      let first = points.length;
      for (const [i, p] of [beside(at.call(line, a), a), ...inner, beside(at.call(line, b), b)].entries()) {
        const last = points.at(-1);
        if (!last || hypot(p[0] - last[0], p[1] - last[1]) > 0.01) points.push(p);
        else if (!i) first--;
      }
      ends.push([first, points.length - 1]);
    }
    super(points);
    this.parts = parts;
    this.from = ends.map(([i]) => this.arc[i]);
    // Metres of track to a metre of this line, 1 but for a hair.
    this.rate = parts.map(({ a, b }, i) => abs(b - a) / (this.arc[ends[i][1]] - this.from[i]) || 1);
  }
  // The place on a track that lies s along the line, and which way the line runs there.
  spot(s) {
    let i = this.parts.length - 1;
    while (i > 0 && this.from[i] > s) i--;
    const { track, a, b } = this.parts[i], way = b >= a ? 1 : -1;
    return { track, u: a + way * (s - this.from[i]) * this.rate[i], way };
  }
  // The other way round. Null for a place that the line does not touch.
  find(track, u) {
    for (const [i, p] of this.parts.entries())
      if (p.track === track && u >= min(p.a, p.b) - 0.02 && u <= max(p.a, p.b) + 0.02) return this.from[i] + abs(u - p.a) / this.rate[i];
    return null;
  }
}
