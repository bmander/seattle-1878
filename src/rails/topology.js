import { alive } from "../time.js";
// How the tracks of one date hang together, found from where they lie. No drawing and no state here:
// test/check-railways.mjs asks the same questions of the records that the network asks of its tracks.
const { abs, atan2, hypot, PI, sign } = Math;

// Ends and points may lie so far apart, in metres, and turn by so much, in radians, and still be one track.
export const NEAR = 0.3, STRAIGHT = (15 * PI) / 180, RADIAL = (3 * PI) / 180;
const LEVEL = 0.5; // metres between a track and another that passes above it
// Metres between the rails. The street railways have gauges of their own.
export const GAUGES = { narrow: 0.914, standard: 1.435 };
export const railway = (r) => Object.hasOwn(GAUGES, r.gauge ?? "");
// On a track with a third rail the narrow cars share the rail on the right hand of the line, so their
// middle lies this far to the right of its middle.
export const ASIDE = (GAUGES.standard - GAUGES.narrow) / 2;

// The tracks for trains and the turntables that lie at a date.
export const lying = (records, date) => records.filter((r) => ((r.kind === "rail" && r.line?.length > 1 && (railway(r) || r.third)) || r.kind === "turntable") && alive(r, date));

export const fits = (a, b) => !!(a.third || b.third || a.gauge === b.gauge);

// The distance along a track to each of its points.
export function arcs(points) {
  const far = [0];
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return far;
}
// The nearest point of a track: how far off it is, metres along, height and the direction of the track there.
export function nearest(points, [x, y], far = arcs(points)) {
  let best = null;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], u = b[0] - a[0], v = b[1] - a[1], long = hypot(u, v);
    if (!long) continue;
    const k = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (long * long))), off = hypot(a[0] + u * k - x, a[1] + v * k - y);
    if (!best || off < best.off - 1e-9) best = { off, at: far[i - 1] + long * k, z: a[2] + (b[2] - a[2]) * k, dir: [u / long, v / long] };
  }
  return best;
}
// The end of a track, 0 for its first point and 1 for its last, and the direction in which a train leaves the track there.
export function endOf(points, end) {
  const p = end ? points.at(-1) : points[0];
  let i = 1, q;
  do q = points[end ? points.length - 1 - i : i]; while (hypot(p[0] - q[0], p[1] - q[1]) < 0.5 && ++i < points.length);
  const l = hypot(p[0] - q[0], p[1] - q[1]) || 1;
  return { p, out: [(p[0] - q[0]) / l, (p[1] - q[1]) / l] };
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const turn = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
const level = (p, z) => !(abs(p - z) > LEVEL); // a height that nobody knows fits any

// tracks = [{ id, name, gauge, third, points: [[x, y, z], …] }], tables = [{ id, name, gauge, at: [x, y], radius }].
//   joints    two ends that meet and run on in one direction, each [index of the track, 0 for its first end or 1 for its last]
//   switches  { track, at, way, branch, end, point }. The end of the branch lies `at` metres along the main track.
//             way is the direction along the main, +1 or -1, in which a train meets the points and can take the branch
//   spokes    { table, track, end, angle } for the ends at the rim of a turntable, angle as seen from its middle
//   loose     the ends that lie at nothing
// Where three ends meet, the straightest pair is a joint. The third is the branch of a switch, whose main is
// the one of the two that lies alone on its side.
export function joined(tracks, tables = []) {
  const ends = tracks.flatMap(({ points }, t) => [0, 1].map((e) => ({ t, e, ...endOf(points, e) }))), far = tracks.map(({ points }) => arcs(points));
  const joints = [], switches = [], spokes = [], loose = [], taken = new Map(), key = ({ t, e }) => 2 * t + e;

  for (const end of ends) tables.forEach((table, n) => {
    const [u, v] = [end.p[0] - table.at[0], end.p[1] - table.at[1]], r = hypot(u, v);
    if (taken.has(key(end)) || abs(r - table.radius) > NEAR || !fits(table, tracks[end.t]) || turn(end.out, [-u / r, -v / r]) > RADIAL) return;
    taken.set(key(end), "table");
    spokes.push({ table: n, track: end.t, end: end.e, angle: atan2(v, u) });
  });

  // Ends that meet head to head, the straightest first.
  const pairs = [], cell = new Map(), square = (x, y) => Math.floor(x) + "," + Math.floor(y);
  for (const end of ends) if (!taken.has(key(end))) {
    const [x, y, z] = end.p;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const other of cell.get(square(x + i, y + j)) ?? []) {
      const bend = PI - turn(end.out, other.out);
      if (hypot(other.p[0] - x, other.p[1] - y) <= NEAR && level(z, other.p[2]) && bend <= STRAIGHT && fits(tracks[end.t], tracks[other.t])) pairs.push({ a: other, b: end, bend });
    }
    const list = cell.get(square(x, y)) ?? [];
    list.push(end);
    cell.set(square(x, y), list);
  }
  pairs.sort((p, q) => p.bend - q.bend);
  for (const { a, b } of pairs) if (!taken.has(key(a)) && !taken.has(key(b))) {
    taken.set(key(a), b), taken.set(key(b), a);
    joints.push({ a: [a.t, a.e], b: [b.t, b.e] });
  }

  // What is left lies on another track, or at nothing.
  const boxes = tracks.map(({ points }) => points.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]));
  for (const end of ends) if (!taken.has(key(end))) {
    const { p, out } = end, into = [-out[0], -out[1]];
    let best = null;
    tracks.forEach((track, t) => {
      const [a, b, c, d] = boxes[t];
      if (t === end.t || !fits(track, tracks[end.t]) || p[0] < a - NEAR || p[1] < b - NEAR || p[0] > c + NEAR || p[1] > d + NEAR) return;
      const near = nearest(track.points, p, far[t]), way = sign(dot(near.dir, into)) || 1, bend = turn([near.dir[0] * way, near.dir[1] * way], into);
      if (near.off > NEAR || !level(p[2], near.z) || bend > STRAIGHT) return;
      let found = { track: t, at: near.at, way, point: [p[0], p[1]] };
      // At the very end of a track there are points only if another goes on from it.
      const long = far[t].at(-1), at = near.at < NEAR ? 0 : near.at > long - NEAR ? 1 : null;
      if (at !== null) {
        const here = { t, e: at }, there = taken.get(key(here));
        if (!there || there === "table" || there.t === end.t) return;
        const stem = dot(endOf(track.points, at).out, into) > 0 ? here : there;
        if (!fits(tracks[stem.t], tracks[end.t])) return;
        found = { track: stem.t, at: stem.e ? far[stem.t].at(-1) : 0, way: stem.e ? 1 : -1, point: [p[0], p[1]] };
      }
      const cost = near.off + bend;
      if (!best || cost < best.cost) best = { ...found, cost };
    });
    if (best) switches.push({ track: best.track, at: best.at, way: best.way, branch: end.t, end: end.e, point: best.point });
    else loose.push([end.t, end.e]);
  }
  return { joints, switches, spokes, loose };
}

// The pieces that hang together, as lists of indices of tracks, the largest first.
export function pieces(tracks, { joints, switches, spokes }) {
  const root = tracks.map((_, i) => i), find = (i) => (root[i] === i ? i : (root[i] = find(root[i]))), tie = (a, b) => { root[find(a)] = find(b); };
  for (const { a, b } of joints) tie(a[0], b[0]);
  for (const { track, branch } of switches) tie(track, branch);
  const first = new Map();
  for (const { table, track } of spokes) first.has(table) ? tie(track, first.get(table)) : first.set(table, track);
  const lists = new Map();
  tracks.forEach((_, i) => { const r = find(i); lists.has(r) ? lists.get(r).push(i) : lists.set(r, [i]); });
  return [...lists.values()].sort((a, b) => b.length - a.length);
}
