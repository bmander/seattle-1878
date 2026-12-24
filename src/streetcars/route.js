import { Line } from "../engines/rails.js";
import { alive } from "../time.js";
import { apartAt } from "../later/ground/plan.js";
// The way of a street car line on a date: the tracks of data/later/ground/carlines.json
// that data/later/streetcars.json strings together, as one Line in metres from its first
// end. No drawing here, so that the tests can lay the same routes.
//
// Where a line has two tracks the route runs in the middle between them, and rail(s, way)
// is the place on the track of the cars that run that way. They keep to the right.
const { abs, floor, hypot, max, min } = Math;
const APART = 0.8; // metres between the level on record and a street that carries the rail
const STEP = 2; // metres between points
export const PASS = 2.8; // metres between two tracks on which cars can pass each other
const CELL = 4;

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

// What a rail lies on: the street or the deck of the date, or the bare ground beside it.
// plan is that of src/later/ground/plan.js, as mesh.js asks it, and old the walk of 1878.
const soft = new Set(["walk", "track", "fill"]);
export const bedOf = (plan, old) => (x, y, year) => {
  const found = plan.top(x, y, year);
  if (found && !soft.has(found.zone.kind)) return { z: found.z, paved: true };
  const z = plan.ground.ground(x, y) ?? old(x, y);
  return Number.isFinite(z) ? { z, paved: false } : null;
};

// height(x, y) gives { z, paved } of the ground on that date, or null where there is none.
export function layRoute(line, byId, year, height) {
  const tracks = tracksOn(line, byId, year);
  if (!tracks) return null;
  const corners = []; // x, y, the level on record or null, metres between the two tracks
  for (const [record, back] of tracks) {
    const { line: points, level } = record;
    const own = points.map(([x, y], i) => [x, y, Array.isArray(level) ? level[i] : level ?? null, apartAt(record, i)]);
    for (const p of back ? own.reverse() : own) {
      const last = corners.at(-1);
      if (last && hypot(p[0] - last[0], p[1] - last[1]) < 0.5) last[2] ??= p[2];
      else corners.push([...p]);
    }
  }
  const out = [], sides = []; // sides holds what a metre to the right is at each point
  const dirs = corners.slice(1).map((b, i) => { const a = corners[i], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  for (let i = 1; i < corners.length; i++) {
    const a = corners[i - 1], b = corners[i], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / STEP));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      const t = k / n;
      const own = a[2] === null || b[2] === null ? null : a[2] + (b[2] - a[2]) * t;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, own, a[3] + (b[3] - a[3]) * t]);
      // At a corner the tracks meet as those of plan.js do.
      const [u, v] = dirs[i - 1], [p, q] = dirs[k === n && i < dirs.length ? i : i - 1], m = max(0.35, 1 + u * p + v * q);
      sides.push([(v + q) / m, -(u + p) / m]);
    }
  }
  const rails = out.some((p) => p[3] > 0) ? [1, -1] : [0];
  const laid = rails.map((way) => level(out.map(([x, y, own, apart], i) => [x + (sides[i][0] * way * apart) / 2, y + (sides[i][1] * way * apart) / 2, own]), height));
  if (laid.some((points) => !points)) return null;
  const middle = laid.length === 1 ? laid[0] : laid[0].map((p, i) => [out[i][0], out[i][1], (p[2] + laid[1][i][2]) / 2]);
  return new Route(middle, line, out.map((p) => p[3]), laid, tracks.map(([r]) => r.id));
}

// Gives each point the height of its rail.
function level(points, height) {
  for (const p of points) {
    const [x, y, own] = p, found = height(x, y);
    // As mesh.js lays them: flush in a street, on ties elsewhere, else at their own level.
    p[2] = found && (own === null || abs(found.z - own) < APART) ? found.z + (found.paved ? 0.02 : 0.34) : own;
  }
  if (!points.some((p) => Number.isFinite(p[2]))) return null;
  // Over a gap the rail runs straight, and nowhere does it follow every bump.
  let known = -1;
  points.forEach((p, i) => {
    if (!Number.isFinite(p[2])) return;
    for (let j = known + 1; j < i; j++) points[j][2] = known < 0 ? p[2] : points[known][2] + ((p[2] - points[known][2]) * (j - known)) / (i - known);
    known = i;
  });
  for (let j = known + 1; j < points.length; j++) points[j][2] = points[known][2];
  const rough = points.map((p) => p[2]), reach = 4;
  points.forEach((p, i) => {
    let sum = 0, n = 0;
    const r = min(reach, i, points.length - 1 - i);
    for (let j = i - r; j <= i + r; j++) sum += rough[j], n++;
    p[2] = sum / n;
  });
  return points;
}

export class Route extends Line {
  constructor(points, line, apart = points.map(() => 0), rails = [points], tracks = []) {
    super(points);
    Object.assign(this, { line, apart, tracks });
    // A loop has no ends. Metres go on past the last point into the next round.
    this.loop = !!line.loop;
    // All of them share the metres of the middle.
    this.rails = rails.map((own) => { const one = new Line(points); one.points = own; return one; });
    this.cells = [];
  }
  wrap(s) { return this.loop ? s - Math.floor(s / this.length) * this.length : s; }
  at(s, out) { return super.at(this.wrap(s), out); }
  // The place on the track of the cars that run that way.
  rail(s, way, out) { return this.rails[way < 0 && this.rails.length > 1 ? 1 : 0].at(this.wrap(s), out); }
  // Metres between the two tracks.
  gap(s) {
    const { arc, apart } = this, u = max(0, min(this.length, this.wrap(s)));
    let i = 0, j = arc.length - 1;
    while (j - i > 1) { const m = (i + j) >> 1; if (arc[m] <= u) i = m; else j = m; }
    return apart[i] + ((apart[j] - apart[i]) * (u - arc[i])) / (arc[j] - arc[i]);
  }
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
  // Calls fn with the metres of every point of the track of that way that lies within
  // room of a place, and not on another level.
  near(way, x, y, z, room, fn) {
    const which = way < 0 && this.rails.length > 1 ? 1 : 0, { points } = this.rails[which];
    const cells = this.cells[which] ??= sort(points), n = Math.ceil(room / CELL), a = floor(x / CELL), b = floor(y / CELL);
    for (let i = a - n; i <= a + n; i++) for (let j = b - n; j <= b + n; j++)
      for (const k of cells.get(i * 100003 + j) ?? []) {
        const p = points[k];
        if (hypot(p[0] - x, p[1] - y) < room && abs(p[2] - z) < 3.5) fn(this.arc[k]);
      }
  }
}
function sort(points) {
  const cells = new Map();
  points.forEach(([x, y], i) => {
    const key = floor(x / CELL) * 100003 + floor(y / CELL), list = cells.get(key);
    if (list) list.push(i);
    else cells.set(key, [i]);
  });
  return cells;
}
