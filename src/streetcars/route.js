import { Line } from "../engines/rails.js";
import { alive } from "../time.js";
// The way of a street car line on a date: the tracks of data/later/ground/carlines.json
// that data/later/streetcars.json strings together, as one Line in metres from its first
// end. No drawing here, so that the tests can lay the same routes.
const { abs, hypot, max, min } = Math;
const APART = 0.8; // metres between the level on record and a street that carries the rail
const STEP = 2; // metres between points

// The tracks in use on a date: the first list whose tracks are all there. A name with a
// minus before it is run from its last point to its first.
export function tracksOn(line, byId, year) {
  for (const names of line.routes) {
    const found = names.map((name) => [byId.get(name.replace(/^-/, "")), name.startsWith("-")]);
    const lost = names.find((_, i) => !found[i][0]);
    if (lost) throw new Error(`${line.id} runs on ${lost}, which is not in carlines.json`);
    if (found.every(([r]) => alive(r, year))) return found;
  }
  return null;
}

// height(x, y) gives { z, paved } of the ground on that date, or null where there is none.
export function layRoute(line, byId, year, height) {
  const tracks = tracksOn(line, byId, year);
  if (!tracks) return null;
  const corners = [];
  for (const [{ line: points, level }, back] of tracks) {
    const own = points.map(([x, y], i) => [x, y, Array.isArray(level) ? level[i] : level ?? null]);
    for (const p of back ? own.reverse() : own) {
      const last = corners.at(-1);
      if (last && hypot(p[0] - last[0], p[1] - last[1]) < 0.5) last[2] ??= p[2];
      else corners.push([...p]);
    }
  }
  const out = [];
  for (let i = 1; i < corners.length; i++) {
    const a = corners[i - 1], b = corners[i], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / STEP));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      const own = a[2] === null || b[2] === null ? null : a[2] + (b[2] - a[2]) * t, found = height(x, y);
      // As mesh.js lays them: flush in a street, on ties elsewhere, else at their own level.
      const z = found && (own === null || abs(found.z - own) < APART) ? found.z + (found.paved ? 0.02 : 0.34) : own;
      out.push([x, y, z]);
    }
  }
  if (!out.some((p) => Number.isFinite(p[2]))) return null;
  // Over a gap the rail runs straight, and nowhere does it follow every bump.
  let known = -1;
  out.forEach((p, i) => {
    if (!Number.isFinite(p[2])) return;
    for (let j = known + 1; j < i; j++) out[j][2] = known < 0 ? p[2] : out[known][2] + ((p[2] - out[known][2]) * (j - known)) / (i - known);
    known = i;
  });
  for (let j = known + 1; j < out.length; j++) out[j][2] = out[known][2];
  const rough = out.map((p) => p[2]), reach = 4;
  out.forEach((p, i) => {
    let sum = 0, n = 0;
    const r = min(reach, i, out.length - 1 - i);
    for (let j = i - r; j <= i + r; j++) sum += rough[j], n++;
    p[2] = sum / n;
  });
  return new Route(out, line);
}

export class Route extends Line {
  constructor(points, line) {
    super(points);
    this.line = line;
    // A loop has no ends. Metres go on past the last point into the next round.
    this.loop = !!line.loop;
  }
  wrap(s) { return this.loop ? s - Math.floor(s / this.length) * this.length : s; }
  at(s, out) { return super.at(this.wrap(s), out); }
  // The metres along the route that lie nearest to a place, and how far off it is.
  nearest(x, y) {
    const { points, arc } = this;
    let best = Infinity, s = 0;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1], [c, d] = points[i], l = arc[i] - arc[i - 1];
      const t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / (l * l))), off = hypot(x - a - (c - a) * t, y - b - (d - b) * t);
      if (off < best) [best, s] = [off, arc[i - 1] + l * t];
    }
    return { s, off: best };
  }
}
