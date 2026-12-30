import { Line } from "../engines/rails.js";
import { whole } from "../spare.js";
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
// minus before it is run from its last point to its first. Where line.back names another
// track in the same place of the list, the cars come back by that one, through another
// street. Each entry is the way out and the way back.
export function tracksOn(line, byId, year) {
  const find = (names) => names.map((name) => {
    const record = byId.get(name.replace(/^-/, ""));
    if (!record) throw new Error(`${line.id} runs on ${name}, which is not in carlines.json`);
    return [record, name.startsWith("-")];
  });
  for (const [i, names] of line.routes.entries()) {
    const out = find(names), back = line.back?.[i] ? find(line.back[i]) : out;
    if (out.every(([r]) => alive(r, year))) return out.map((one, k) => [one, back[k] && alive(back[k][0], year) ? back[k] : one]);
  }
  return null;
}

// What a rail lies on: the street or the deck of the date, or the bare ground beside it.
// plan is that of src/later/ground/plan.js, as mesh.js asks it, and old the walk of 1878.
const soft = new Set(["walk", "track", "fill", "bank"]);
export const bedOf = (plan, old) => (x, y, year) => {
  const found = plan.top(x, y, year);
  if (found && !soft.has(found.zone.kind)) return { z: found.z, paved: true };
  const z = plan.ground.ground(x, y) ?? old(x, y);
  return Number.isFinite(z) ? { z, paved: false } : null;
};

// The points of tracks that follow on each other: x, y, the level on record or null, and
// the metres between two tracks.
function corners(tracks) {
  const list = [];
  for (const [record, back] of tracks) {
    const { line: points, level } = record;
    const own = points.map(([x, y], i) => [x, y, Array.isArray(level) ? level[i] : level ?? null, apartAt(record, i)]);
    for (const p of back ? own.reverse() : own) {
      const last = list.at(-1);
      if (last && hypot(p[0] - last[0], p[1] - last[1]) < 0.5) last[2] ??= p[2];
      else list.push([...p]);
    }
  }
  return list;
}
const between = (a, b, t) => a.map((v, i) => (v === null || b[i] === null ? null : v + (b[i] - v) * t));
// The same every two metres, each with what a metre to the right is there.
function fine(list) {
  const out = [], dirs = list.slice(1).map((b, i) => { const a = list[i], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / STEP));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      // At a corner the tracks meet as those of plan.js do.
      const [u, v] = dirs[i - 1], [p, q] = dirs[k === n && i < dirs.length ? i : i - 1], m = max(0.35, 1 + u * p + v * q);
      out.push({ p: between(a, b, k / n), side: [(v + q) / m, -(u + p) / m] });
    }
  }
  return out;
}

// height(x, y) gives { z, paved } of the ground on that date, or null where there is none.
export const layRoute = (...of) => whole(laying(...of));
// The same in small steps, for the spare time of the page.
export function* laying(line, byId, year, height) {
  const tracks = tracksOn(line, byId, year);
  if (!tracks) return null;
  // Tracks that both ways share go together. A pair in two streets stands alone.
  const groups = [];
  for (const [out, back] of tracks) {
    const split = out[0] !== back[0], last = groups.at(-1);
    if (split || !last || last.split) groups.push({ split, out: [out], back: [back] });
    else last.out.push(out);
  }
  // Each step has a place in the middle, on the rail out and on the rail back.
  const steps = [];
  for (const { split, out, back } of groups) {
    const list = fine(corners(out)), last = steps.at(-1), own = [];
    if (split) {
      // The two ways count the same metres, those of the way out.
      const there = new Line(list.map(({ p }) => [p[0], p[1], 0])), other = corners(back), home = new Line(other.map(([x, y]) => [x, y, 0]));
      list.forEach(({ p }, i) => {
        const s = (there.arc[i] / there.length) * home.length;
        let k = 1;
        while (k < home.arc.length - 1 && home.arc[k] < s) k++;
        const q = between(other[k - 1], other[k], (s - home.arc[k - 1]) / (home.arc[k] - home.arc[k - 1]));
        own.push({ middle: p, rails: [p.slice(0, 3), q.slice(0, 3)], apart: hypot(p[0] - q[0], p[1] - q[1]) });
      });
    } else for (const { p, side } of list)
      own.push({ middle: p, apart: p[3], rails: [1, -1].map((way) => [p[0] + (side[0] * way * p[3]) / 2, p[1] + (side[1] * way * p[3]) / 2, p[2]]) });
    const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
    own.forEach((step, i) => { step.on = i ? far(step.middle, own[i - 1].middle) : last ? far(step.rails[0], last.rails[0]) : 0; });
    // Where one group ends the next begins.
    if (last && own[0].on < 0.5) own[1].on += own.shift().on;
    steps.push(...own);
  }
  const two = steps.some(({ apart }) => apart > 0), laid = [];
  for (const k of two ? [0, 1] : [0]) laid.push(yield* level(steps.map(({ rails }) => rails[k]), height));
  if (laid.some((points) => !points)) return null;
  let s = 0;
  const points = steps.map(({ middle: [x, y] }, i) => [x, y, laid.reduce((sum, own) => sum + own[i][2], 0) / laid.length]);
  return new Route(points, line, {
    rails: laid, apart: steps.map(({ apart }) => apart), arc: steps.map(({ on }) => (s += on)),
    tracks: tracks.flatMap(([out, back]) => (out[0] === back[0] ? [out[0].id] : [out[0].id, back[0].id])),
  });
}

// Gives each point the height of its rail.
export function* level(points, height) {
  for (const [i, p] of points.entries()) {
    if (i % 8 === 7) yield;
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
  constructor(points, line, { arc, apart = points.map(() => 0), rails = [points], tracks = [] } = {}) {
    super(points);
    arc ??= this.arc;
    Object.assign(this, { line, apart, tracks, arc, length: arc.at(-1) });
    // A loop has no ends. Metres go on past the last point into the next round.
    this.loop = !!line.loop;
    // All of them share the metres of the middle.
    this.rails = rails.map((own) => Object.assign(new Line(own), { arc, length: this.length }));
    this.cells = [];
    this.views = {};
  }
  // The same route with the places, curves and grades of the track of one way.
  view(way) {
    if (this.rails.length < 2) return this;
    return this.views[way] ??= Object.assign(Object.create(this), { at: (s, out) => this.rail(s, way, out) });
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
    const { arc } = this;
    let best = Infinity, s = 0;
    for (const { points } of [this, ...(this.rails.length > 1 ? this.rails : [])]) for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1], [c, d] = points[i], l = (c - a) ** 2 + (d - b) ** 2 || 1e-9;
      const t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)), off = hypot(x - a - (c - a) * t, y - b - (d - b) * t);
      if (off < best) [best, s] = [off, arc[i - 1] + (arc[i] - arc[i - 1]) * t];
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
