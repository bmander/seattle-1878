// The engine houses of the railways at the foot of King Street, open so that an engine can run in.
//
// Outlines and tracks are those of the maps of 1888 and 1893, docs/research/engine-houses.md has the
// doorways. No picture shows an inside. The pits, the benches, the frames and the pipes over the stalls
// are guesses after what such houses had. The rails belong to data/later/ground/railways.json.
//
// A record that uses one of these has "open": true, so only what kit.solid names stops a walker.
import { register } from "./index.js";
import { corners } from "../build.js";
import { frame as placed } from "../plan.js";
import { opening } from "./church-parts.js";
import { onDeck, slider } from "./works-parts.js";

const { cos, hypot, max, min, PI, sin } = Math;
const RAIL = 0.17, OLD = "timber/weathered", THICK = 0.16;
// RAIL is the top of the rails over the floor, which lies at -51.6 in the records. Room for an engine: doorway and the width between the rails.
const NARROW = { wide: 3.2, high: 4.4, between: 0.78 }, STANDARD = { wide: 3.6, high: 4.9, between: 1.3 };
const boards = (kit, paint = "weathered", on = "boards") => kit.facade({ on, paint, trim: paint === "weathered" ? "weathered" : "white", bays: 0, storeys: 1, foot: "boards" });

// A wall with doorways in it. top(x) is its height x metres from a, bends where that has a corner. gaps are
// { x, wide, high, leaf }: leaf "flat" folds the doors back on the wall, "half" folds them on themselves.
function pierced(kit, a, b, top, f, gaps = [], { bends = [], trim = "weathered", within = "boards/weathered" } = {}) {
  const long = hypot(b[0] - a[0], b[1] - a[1]), out = kit.onWall(a, b), at = (x, o = 0) => out(x, 0, o).slice(0, 2);
  const part = (x0, x1, from) => {
    if (x1 - x0 < 0.03) return;
    const xs = [x0, ...bends.filter((x) => x > x0 + 0.01 && x < x1 - 0.01), x1], line = xs.map((x) => [x, top(x) - from]).reverse();
    kit.wall(at(x0), at(x1), line[0][1], f, { from, top: line.map(([x, z]) => [x - x0, z]) });
    kit.wall(at(x1, -THICK), at(x0, -THICK), line[0][1], within, { from, foot: 0, relief: false, top: line.slice().reverse().map(([x, z]) => [x1 - x, z]) });
  };
  const rows = gaps.slice().sort((p, q) => p.x - q.x);
  let x = 0;
  const post = (x0, x1) => {
    part(x0, x1, 0);
    if (x1 - x0 < 0.05) return;
    const p = at(x0), q = at(x1, -THICK);
    if (Math.abs(a[0] - b[0]) < 0.6 || Math.abs(a[1] - b[1]) < 0.6) kit.solid(min(p[0], q[0]), min(p[1], q[1]), max(p[0], q[0]), max(p[1], q[1]));
  };
  rows.forEach((g, i) => {
    const l = g.x - g.wide / 2, r = g.x + g.wide / 2, h = g.high;
    post(x, l);
    part(l, r, h);
    for (const e of [l, r]) kit.quad(out(e, -0.1, 0), out(e, -0.1, -THICK), out(e, h, -THICK), out(e, h, 0), "plain/" + trim);
    kit.quad(out(l, h, 0), out(r, h, 0), out(r, h, -THICK), out(l, h, -THICK), "plain/" + trim);
    kit.fine(() => {
      kit.bar(out, l - 0.14, l, 0, h + 0.18, 0.07, "plain/" + trim);
      kit.bar(out, r, r + 0.14, 0, h + 0.18, 0.07, "plain/" + trim);
      kit.bar(out, l - 0.14, r + 0.14, h, h + 0.18, 0.09, "plain/" + trim);
    });
    if (!g.none) for (const [e, side, room] of [[l, -1, l - (i ? rows[i - 1].x + rows[i - 1].wide / 2 : 0)], [r, 1, (rows[i + 1] ? rows[i + 1].x - rows[i + 1].wide / 2 : long) - r]]) leaf(kit, out, e, side, g.wide / 2, h, room > g.wide / 2 + 0.1, trim);
    x = r;
  });
  post(x, long);
}
// One leaf of a door that stands open.
function leaf(kit, out, x, side, wide, high, flat, trim) {
  const h = high - 0.06, skin = "boards/weathered";
  if (flat) {
    const [l, r] = side < 0 ? [x - wide, x] : [x, x + wide];
    kit.bar((p, y, o) => out(p, y, o + 0.09), l, r, 0.1, h, 0.07, skin);
    kit.fine(() => {
      for (const y of [0.25, h / 2, h - 0.25]) kit.bar((p, z, o) => out(p, z, o + 0.16), l, r, y - 0.08, y + 0.08, 0.04, "plain/" + trim);
      kit.beam(out(l + 0.1, 0.35, 0.19), out(r - 0.1, h / 2 - 0.1, 0.19), 0.05, 0.14, "plain/" + trim, { ends: false });
      kit.beam(out(l + 0.1, h / 2 + 0.1, 0.19), out(r - 0.1, h - 0.35, 0.19), 0.05, 0.14, "plain/" + trim, { ends: false });
    });
  } else {
    // The two halves lie on each other and stand out from the post, clear of the cars.
    const s = x + side * 0.06, box = (x0, x1) => {
      const q = [out(x0, 0, 0.05), out(x1, 0, 0.05), out(x1, 0, wide / 2), out(x0, 0, wide / 2)].map(([u, v]) => [u, v]);
      q.forEach((c, i) => { const d = q[(i + 1) % 4]; kit.quad([...c, 0.1], [...d, 0.1], [...d, h], [...c, h], skin); });
      kit.quad(...q.map((c) => [...c, h]), "plain/" + trim);
    };
    box(min(s, s + side * 0.13), max(s, s + side * 0.13));
  }
}
// A pit between the rails: a dark strip with a curb on each side, a hand above the planks.
function pit(kit, p, q, { between }, end = true) {
  const l = hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], h = between / 2 - 0.1, at = (t, o, z) => [p[0] + d[0] * t - d[1] * o, p[1] + d[1] * t + d[0] * o, z];
  kit.quad(at(0, -h, 0.05), at(l, -h, 0.05), at(l, h, 0.05), at(0, h, 0.05), "plain/black");
  kit.fine(() => {
    for (const s of [-1, 1]) kit.beam(at(0, s * h, 0.06), at(l, s * h, 0.06), 0.1, 0.12, "timber/tar");
    for (const t of [0, l]) kit.beam(at(t, -h, 0.06), at(t, h, 0.06), 0.1, 0.12, "timber/tar");
    // A block across the rails where they end.
    if (end) kit.beam(at(l + 1.6, -1.1, 0.32), at(l + 1.6, 1.1, 0.32), 0.32, 0.34, "timber/tar");
  });
}
// A pipe of sheet iron that takes the smoke through the roof. z is the height of the roof there.
function jack(kit, at, z, up = 1.5) {
  kit.cylinder(at, z - 0.05, z + up, 0.24, 0.24, { sides: 8, skin: "plain/iron", cap: false });
  kit.cylinder(at, z + up + 0.12, z + up + 0.4, 0.42, 0.04, { sides: 8, skin: "plain/iron" });
  kit.cylinder(at, z - 0.75, z - 0.02, 0.62, 0.24, { sides: 8, skin: "plain/iron", cap: false });
}
// A bench of planks along a wall, with a vice and a box or two on it.
function bench(kit, [l, f, r, b]) {
  const along = r - l > b - f, [u, v] = [(l + r) / 2, (f + b) / 2];
  kit.box([l, f, 0.82], [r, b, 0.9], "timber/plank", { under: true });
  kit.solid(l, f, r, b);
  kit.fine(() => {
    for (const x of [l + 0.08, r - 0.08]) for (const y of [f + 0.08, b - 0.08]) kit.post([x, y], 0, 0.82, 0.12, OLD);
    kit.box([l, f, 0.28], [r, b, 0.33], "timber/weathered", { under: true });
    kit.box(along ? [l + 0.3, v - 0.12, 0.9] : [u - 0.12, f + 0.3, 0.9], along ? [l + 0.52, v + 0.12, 1.14] : [u + 0.12, f + 0.52, 1.14], "plain/iron");
    kit.box(along ? [r - 0.9, v - 0.2, 0.9] : [u - 0.2, b - 0.9, 0.9], along ? [r - 0.4, v + 0.2, 1.12] : [u + 0.2, b - 0.4, 1.12], "boards/brown");
  });
}
// The frame of a gable roof seen from below. It keeps clear of an engine: the ties lie at the eaves.
function frame(kit, [l, f, r, b], eave, rise, { along = "v", every = 3.4, tie = eave - 0.12 }) {
  const turn = along === "u", [x0, x1, y0, y1] = turn ? [f, b, l, r] : [l, r, f, b], mid = (x0 + x1) / 2, p = (x, y, z) => (turn ? [y, x, z] : [x, y, z]), n = max(2, Math.round((y1 - y0) / every)), top = eave + rise - 0.14;
  kit.fine(() => {
    for (let i = 1; i < n; i++) {
      const y = y0 + ((y1 - y0) * i) / n;
      const in_ = 0.1 + (max(0, tie - eave + 0.2) / rise) * (mid - x0);
      kit.beam(p(x0 + in_, y, tie), p(x1 - in_, y, tie), 0.16, 0.22, OLD);
      for (const x of [x0 + 0.1, x1 - 0.1]) kit.beam(p(x, y, eave - 0.1), p(mid, y, top), 0.12, 0.18, OLD, { ends: false });
      kit.beam(p(mid, y, tie), p(mid, y, top), 0.12, 0.12, OLD, { ends: false });
      for (const x of [x0 + 0.24, x1 - 0.24]) kit.post(p(x, y, 0).slice(0, 2), 0, min(tie, eave - 0.1), 0.18, OLD);
    }
    for (const t of [0.33, 0.67]) for (const s of [x0, x1]) kit.beam(p(s + (mid - s) * t, y0 + 0.2, eave + rise * t - 0.12), p(s + (mid - s) * t, y1 - 0.2, eave + rise * t - 0.12), 0.1, 0.14, OLD, { ends: false });
  });
}
// From a place on the map to one in the frame of the house. The page for a model alone keeps the record in `was`.
function mapped(record) {
  const { x: X, y: Y, c, s } = placed(record.was ?? record);
  return (x, y) => [(x - X) * c + (y - Y) * s, (y - Y) * c - (x - X) * s];
}
const windows = (kit, a, b, xs, { y = 1.3, w = 0.95, h = 1.5, trim = "weathered" } = {}) => xs.forEach((x) => {
  const look = { x, y, w, h, trim: trim === "weathered" ? "grey" : trim, ring: 0.09, bars: [3, 4], lit: 0.12 }, long = hypot(b[0] - a[0], b[1] - a[1]), inner = kit.onWall(b, a);
  opening(kit, a, b, look);
  // The same window from inside.
  opening(kit, inner(0, 0, THICK).slice(0, 2), inner(long, 0, THICK).slice(0, 2), { ...look, x: long - x });
});
// The planks of the floor, a finger above those of the wharf.
const planks = (kit, path) => kit.plane(path.map((p) => [p[0], p[1], 0.03]), "deck/weathered");
const spread = (long, n, m = 0) => Array.from({ length: n }, (_, i) => m + ((long - 2 * m) * (i + 0.5)) / n);

// The locomotive house of the Columbia & Puget Sound Railroad, with an iron warehouse in its south end. The front
// is the north end, so u runs west and v south. JX gives the west side, the ventilator and the north end. The map
// leads five tracks from the turntable into the long east side and a sixth right through the warehouse. No picture
// has that side: it is drawn as high as an engine needs, under a flatter slope of the roof.
register("king-street-locomotive-house", (kit, record) => {
  onDeck(kit);
  const [w, d] = record.size, l = w / 2, b = d / 2, west = 3.4, east = 4.98, top = 5.8, wide = l + 4, end = 9 - b, side = 3.15, part = 19.6 - b, up = RAIL, high = up + NARROW.high;
  const f = boards(kit, "grey", "clapboard"), path = corners([-l, -b, l, b]), roof = (u) => (u < 0 ? top + ((top - east) * u) / l : top + ((side - top) * u) / wide), body = (u) => (u < 0 ? roof(u) : top + ((west - top) * u) / l);
  pierced(kit, [-l, -b], [wide, -b], (x) => roof(x - l), f, [], { bends: [l], trim: "white" });
  pierced(kit, [wide, -b], [wide, end], () => side, f);
  pierced(kit, [wide, end], [l, end], (x) => roof(wide - x), f);
  const out = 7.95 + b;
  pierced(kit, [l, end], [l, b], () => west, f, [{ x: out - 9, wide: 2.9, high: 3.12, none: true }], { trim: "white" });
  pierced(kit, path[2], path[3], (x) => body(l - x), f, [], { bends: [l] });
  // Five stalls 3.8 m apart, and the way through the warehouse for cars. The tracks come in on a curve from the
  // turntable, so the doorways stand 0.25 m to the south of the stalls.
  pierced(kit, path[3], path[0], () => east, f, [1.95, 5.75, 9.55, 13.35, 17.15].map((v) => ({ x: d - v - 0.25, wide: NARROW.wide, high })).concat({ x: d - out, wide: 2.9, high }), { trim: "white" });
  // The slopes: the flat one to the stalls, that of JX to the west, and the longer one over the wide north end.
  const o = 0.35, e = (u, h) => [u, h], slope = (p, q, v0, v1) => kit.plane([[...p.slice(0, 1), v0, p[1]], [...p.slice(0, 1), v1, p[1]], [q[0], v1, q[1]], [q[0], v0, q[1]]], "roof/shingle");
  slope(e(-l - o, roof(-l - o)), e(0, top), -b - o, b + o);
  slope(e(l + o, body(l + o)), e(0, top), -b - o, b + o);
  slope(e(wide + o, roof(wide + o)), e(0, top + 0.03), -b - o, end + 0.2);
  kit.fine(() => {
    for (const [u, v0, v1, z] of [[-l - o, -b - o, b + o, roof(-l - o)], [l + o, end, b + o, body(l + o)], [wide + o, -b - o, end + 0.2, roof(wide + o)]]) kit.quad([u, v0, z - 0.18], [u, v1, z - 0.18], [u, v1, z + 0.02], [u, v0, z + 0.02], "plain/white");
    for (const [v, fn, r] of [[-b - o, roof, wide + o], [b + o, body, l + o]]) for (const [p, q] of [[-l - o, 0], [0, r]]) kit.quad([p, v, fn(p) - 0.2], [q, v, fn(q) - 0.2], [q, v, fn(q) + 0.03], [p, v, fn(p) + 0.03], "plain/white");
  });
  planks(kit, path), planks(kit, corners([l, -b, wide, end]));
  // The ventilator on the ridge.
  kit.box([-1.1, 16.4 - b, top - 0.6], [1.1, 20 - b, top + 0.75], "boards/weathered");
  kit.gable([-1.1, 16.4 - b, 1.1, 20 - b], top + 0.75, 0.3, { over: 0.25, trim: "weathered" });
  const small = []; for (let x = 13.64; x < d - 0.5; x += 1.812) if (Math.abs(x - out) > 1.9) small.push(x - 9);
  for (const x of small) opening(kit, [l, end], [l, b], { x, y: 1.1, w: 0.62, h: 1.12, ring: 0.08, bars: [2, 2], lit: 0.12 });
  // The boards between the stalls and the warehouse, broken on the map, with a door.
  kit.wall([-l + 0.2, part], [2.2, part], east - 0.1, "boards/weathered", { top: [[l + 2, body(2.2) - 0.05], [l - 0.2, top - 0.05], [0, east - 0.05]] });
  kit.wall([3.4, part], [l - 0.2, part], west, "boards/weathered", { top: [[l - 3.6, west - 0.05], [0, body(3.4) - 0.05]] });
  kit.solid(-l, part - 0.06, 2.2, part + 0.06), kit.solid(3.4, part - 0.06, l, part + 0.06);
  slider(kit, path[2], path[3], l, { wide: 3, high: 3, skin: "grey", trim: "white" });
  for (const v of [1.95, 5.75, 9.55, 13.35, 17.15]) pit(kit, [-l + 1.2, v - b], [4.0, v - b], NARROW, false);
  kit.fine(() => {
    for (const v of [3.85, 7.65, 11.45, 15.25, 28.4, 31.4]) {
      const y = v - b;
      for (const [u, z] of [[-2.2, roof(-2.2)], [2.2, body(2.2)]]) kit.post([u, y], 0, z - 0.2, 0.2, OLD);
      kit.beam([-l + 0.1, y, east - 0.14], [0, y, top - 0.16], 0.12, 0.18, OLD, { ends: false }), kit.beam([l - 0.1, y, west - 0.14], [0, y, top - 0.16], 0.12, 0.18, OLD, { ends: false });
    }
    for (const u of [-2.2, 2.2]) kit.beam([u, -b + 0.2, body(u) - 0.18], [u, b - 0.2, body(u) - 0.18], 0.18, 0.2, OLD, { ends: false });
    kit.beam([0, -b + 0.2, top - 0.14], [0, b - 0.2, top - 0.14], 0.12, 0.2, OLD, { ends: false });
  });
  for (const v of [3.85, 7.65, 11.45, 15.25, 28.4, 31.4]) for (const u of [-2.2, 2.2]) kit.solid(u - 0.1, v - b - 0.1, u + 0.1, v - b + 0.1);
  bench(kit, [wide - 0.9, -b + 0.8, wide - 0.2, -b + 6.4]);
});

// A house of one stall. The doorway is in the front, in its middle unless off says how far from it. skew moves
// the doorway alone, for a track that comes in on a curve.
function single(kit, { size: [w, d], wall, rise, off = 0, skew = 0, long, room = STANDARD, louvre = true, back = 2, sides = 4, paint = "weathered" }) {
  const l = w / 2, b = d / 2, path = corners([-l, -b, l, b]), f = boards(kit, paint), high = RAIL + room.high, gable = (x) => wall + rise * (1 - Math.abs(x - l) / l), m = { bends: [l] };
  pierced(kit, path[0], path[1], gable, f, [{ x: l + off + skew, wide: room.wide, high }], m);
  pierced(kit, path[1], path[2], () => wall, f);
  pierced(kit, path[2], path[3], gable, f, [], m);
  pierced(kit, path[3], path[0], () => wall, f);
  windows(kit, path[1], path[2], spread(d, sides, 0.8)), windows(kit, path[3], path[0], spread(d, sides, 0.8)), windows(kit, path[2], path[3], spread(w, back, 0.8));
  kit.gable([-l, -b, l, b], wall, rise, { trim: "weathered", over: 0.4 });
  planks(kit, path);
  frame(kit, [-l, -b, l, b], wall, rise, { tie: max(wall - 0.12, high + 0.15) });
  pit(kit, [off, -b + 1.6], [off, -b + long - 2], room);
  const top = wall + rise;
  // Slats on the ridge, and the pipe over the place where the chimney of an engine stands.
  if (louvre) {
    kit.box([-0.7, b * 0.02, top - 0.45], [0.7, b * 0.45, top + 0.7], "boards/weathered");
    kit.gable([-0.7, b * 0.02, 0.7, b * 0.45], top + 0.7, 0.35, { over: 0.2, trim: "weathered" });
    kit.fine(() => { for (const s of [-1, 1]) for (let z = top - 0.05; z < top + 0.6; z += 0.16) kit.beam([s * 0.72, b * 0.05, z], [s * 0.72, b * 0.42, z], 0.05, 0.1, "plain/slate", { ends: false }); });
  }
  jack(kit, [off, -b + long - 4.2], gable(l + off));
  bench(kit, [-l + 0.3, b - 4.6, -l + 1.0, b - 0.6]);
}
register("railway-engine-house-1888", (kit, record, { q }) => { onDeck(kit); single(kit, { size: [q.w, q.d], wall: 5.3, rise: 2.2, skew: -0.25, long: 16.4 }); });

// The house at Weller Street, a five sided plan: its south end is cut to a point beside the tracks. The sand house leans on its north side.
register("railway-engine-house-1893", (kit, record, plan) => {
  onDeck(kit);
  const f = boards(kit), wall = 5, { ring } = plan.q, high = RAIL + STANDARD.high, rise = 1.5;
  // The ridge runs from the doorway to the point of the plan.
  const n = ring.length, [a, b] = ring, head = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], low = ring[3], long = hypot(b[0] - a[0], b[1] - a[1]), top = max(wall, high + 0.25);
  const eave = (x) => top + rise * (1 - Math.abs(2 * x / long - 1));
  pierced(kit, a, b, eave, f, [{ x: 3.1, wide: 4.1, high }], { bends: [long / 2] });
  for (let i = 1; i < n; i++) {
    const p = ring[i], q = ring[(i + 1) % n], m = hypot(q[0] - p[0], q[1] - p[1]);
    pierced(kit, p, q, () => top, f);
    if (m > 4) windows(kit, p, q, spread(m, Math.round(m / 3.6), 0.6));
    if (Math.abs(p[0] - q[0]) > 0.01 && Math.abs(p[1] - q[1]) > 0.01) for (let t = 0.3; t < m; t += 0.6) { const c = [p[0] + ((q[0] - p[0]) * t) / m, p[1] + ((q[1] - p[1]) * t) / m]; kit.solid(c[0] - 0.3, c[1] - 0.3, c[0] + 0.3, c[1] + 0.3); }
  }
  // Two slopes from the ridge, and a hip over the point.
  const crown = [head[0] + (low[0] - head[0]) * 0.72, head[1] + (low[1] - head[1]) * 0.72, top + rise], first = [...head, top + rise], z = (p) => [...p, top];
  for (const s of [[z(b), first, crown, z(ring[2])], [z(ring[2]), crown, z(ring[3])], [z(ring[3]), crown, z(ring[4])], [z(ring[4]), crown, first, z(a)]]) kit.plane(s, "roof/shingle");
  kit.fine(() => ring.forEach((p, i) => { const q = ring[(i + 1) % n]; if (i) kit.bar(kit.onWall(p, q), 0, hypot(q[0] - p[0], q[1] - p[1]), top - 0.16, top + 0.04, 0.1, "plain/weathered"); }));
  planks(kit, ring);
  const u = a[0] + 2.78, v = a[1];
  pit(kit, [u + 0.4, v + 1.5], [u + 0.05, v + 10.4], STANDARD);
  jack(kit, [u, v + 8.2], top + rise * 0.55);
  // The sand house on its north side, a bin of planks under a slope of its own.
  const here = mapped(record), sand = [[-542.85, -997.85], [-544.35, -992.15], [-547.5, -993], [-545.9, -998.7]].map((p) => here(...p)), tall = [3.4, 2.7, 2.7, 3.4];
  sand.forEach((p, i) => { const j = (i + 1) % 4, s = sand[j], m = hypot(s[0] - p[0], s[1] - p[1]); kit.wall(p, s, tall[i], f, { top: [[m, tall[j]], [0, tall[i]]] }); });
  kit.plane(sand.map((p, i) => [...p, tall[i] + 0.04]), "roof/shingle");
  const [us, vs] = [sand.map((p) => p[0]), sand.map((p) => p[1])];
  kit.solid(min(...us), min(...vs), max(...us), max(...vs));
});

// The round house of the Columbia & Puget Sound Railroad of the map of 1893: eleven stalls round the turntable, and
// the engine room at the north. No picture shows it. at is the middle of the turntable, which the record names.
const TABLE = [-438.1, -1026.9], FIRST = 145.8, STEP = 9.3, STALLS = 11, NEAR = 22.4, FAR = 42;
register("railway-round-house", (kit, record) => {
  onDeck(kit);
  const f = boards(kit), high = RAIL + NARROW.high, front = high + 0.7, back = high - 0.1, here = mapped(record);
  const at = (deg, r) => here(TABLE[0] + r * cos((deg * PI) / 180), TABLE[1] + r * sin((deg * PI) / 180)), z = (r) => front + ((back - front) * (r - NEAR)) / (FAR - NEAR), slope = (deg0, deg1, r0, r1) => kit.quad([...at(deg0, r1), z(r1)], [...at(deg0, r0), z(r0)], [...at(deg1, r0), z(r0)], [...at(deg1, r1), z(r1)], "roof/shingle");
  // Walls that stand askew stop a walker by a row of small blocks.
  const stop = (p, s, gaps = []) => { const m = hypot(s[0] - p[0], s[1] - p[1]); for (let t = 0.15; t < m; t += 0.4) if (!gaps.some(([x, w]) => Math.abs(t - x) < w / 2 + 0.05)) { const c = [p[0] + ((s[0] - p[0]) * t) / m, p[1] + ((s[1] - p[1]) * t) / m]; kit.solid(c[0] - 0.2, c[1] - 0.2, c[0] + 0.2, c[1] + 0.2); } };
  for (let i = 0; i < STALLS; i++) {
    const deg = FIRST + STEP * i, l = deg - STEP / 2, r = deg + STEP / 2, p = [at(r, NEAR), at(l, NEAR)], o = [at(l, FAR), at(r, FAR)], wide = hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), far = hypot(o[1][0] - o[0][0], o[1][1] - o[0][1]);
    pierced(kit, ...p, () => front, f, [{ x: wide / 2, wide: 3.0, high }]);
    pierced(kit, ...o, () => back, f);
    stop(...p, [[wide / 2, 3.0]]), stop(...o);
    windows(kit, ...o, [far * 0.28, far * 0.72], { w: 1.3, h: 1.9, y: 1.4 });
    slope(l, r, NEAR - 0.45, FAR + 0.45), planks(kit, [at(l, FAR), at(r, FAR), at(r, NEAR), at(l, NEAR)]);
    pit(kit, at(deg, NEAR + 2), at(deg, NEAR + 14), NARROW);
    jack(kit, at(deg, 36), z(36));
    // Posts on the line between two stalls, and the beams they carry.
    kit.fine(() => {
      if (i) for (const s of [NEAR + 5.5, NEAR + 11, NEAR + 16]) kit.post(at(l, s), 0, z(s) - 0.25, 0.2, OLD);
      for (const g of i === STALLS - 1 ? [l, r] : [l]) kit.beam([...at(g, NEAR + 0.2), front - 0.2], [...at(g, FAR - 0.2), back - 0.2], 0.16, 0.26, OLD, { ends: false });
      for (const s of [NEAR + 5.5, NEAR + 11, NEAR + 16]) kit.beam([...at(l, s), z(s) - 0.12], [...at(r, s), z(s) - 0.12], 0.12, 0.2, OLD, { ends: false });
    });
    if (i) for (const s of [NEAR + 5.5, NEAR + 11, NEAR + 16]) { const c = at(l, s); kit.solid(c[0] - 0.1, c[1] - 0.1, c[0] + 0.1, c[1] + 0.1); }
  }
  // The south end, and the engine room between the first stall and the car shops.
  const flat = (p, s, zp, zs) => { const m = hypot(s[0] - p[0], s[1] - p[1]); pierced(kit, p, s, (x) => zp + ((zs - zp) * x) / m, f); stop(p, s); };
  const lo = FIRST - STEP / 2, hi = FIRST + STEP * (STALLS - 0.5);
  flat(at(hi, FAR), at(hi, NEAR), back, front);
  const A = here(-450.6, -1003.2), B = here(-467.2, -992.6), C = here(-478.3, -1013.3), P = at(lo, NEAR), O = at(lo, FAR);
  flat(P, A, front, front), flat(A, B, front, back), flat(B, C, back, back), flat(C, O, back, back);
  for (const t of [[[...P, front], [...A, front], [...B, back]], [[...P, front], [...B, back], [...C, back]], [[...P, front], [...C, back], [...O, back]]]) kit.plane(t, "roof/shingle");
  planks(kit, [P, A, B, C, O]);
  // The boards between the stalls and the engine room, with a doorway near the back.
  const w0 = at(lo, NEAR + 0.2), w1 = at(lo, FAR - 3), m = hypot(w1[0] - w0[0], w1[1] - w0[1]);
  kit.wall(w0, w1, front, "boards/weathered", { top: [[m, z(FAR - 3) - 0.05], [0, front - 0.05]] });
  stop(w0, w1);
});

// The car shop of the Columbia & Puget Sound Railroad, after the map of 1888. BX has its gable to the cove, 7.4 m high, with a dark
// opening in it, and the wing beside it. u runs south east along the shop. A track runs in at the other gable, off its middle.
register("railway-car-shop", (kit, record) => {
  const [w, d] = record.size, [x, y, a, b] = record.wings[0], l = w / 2, e = d / 2, high = 3.3, rise = 4.1, back = y + b / 2, f = boards(kit), gable = (g) => (s) => high + rise * (1 - Math.abs(s - g) / g), door = RAIL + NARROW.high, skin = "roof/weathered";
  const [p, r, s, t] = corners([-l, -e, l, e]);
  pierced(kit, p, r, () => high, f), windows(kit, p, r, spread(w, 12), { w: 1.5, h: 1.5 });
  // The gable to the cove with its dark opening, a door half as high shut in it.
  pierced(kit, r, s, gable(e), f, [], { bends: [e] });
  kit.quad([l + 0.03, -1.4, 1.5], [l + 0.03, 1.4, 1.5], [l + 0.03, 1.4, 5.4], [l + 0.03, -1.4, 5.4], "plain/black");
  slider(kit, r, s, e, { wide: 5.6, high: 1.45, brace: "none" });
  pierced(kit, s, [x + a / 2, e], () => high, f), windows(kit, s, [x + a / 2, e], spread(l - x - a / 2, 3), { w: 1.5, h: 1.5 });
  pierced(kit, [x - a / 2, e], t, () => high, f, [{ x: 9.5, wide: 3.4, high: 2.9 }]);
  windows(kit, [x - a / 2, e], t, [3.5, 15.5, 19.5, 23.5], { w: 1.5, h: 1.5 });
  // The track runs in here.
  const v = 1.54;
  pierced(kit, t, p, gable(e), f, [{ x: e - v - 0.25, wide: NARROW.wide, high: door }], { bends: [e] });
  // The wing, open to the shop.
  pierced(kit, [x + a / 2, e], [x + a / 2, back], () => high, f);
  pierced(kit, [x + a / 2, back], [x - a / 2, back], (q) => high + 2.9 * (1 - Math.abs(q - a / 2) / (a / 2)), f, [{ x: a / 2, wide: 4, high: 3 }], { bends: [a / 2] });
  pierced(kit, [x - a / 2, back], [x - a / 2, e], () => high, f);
  kit.gable([-l, -e, l, e], high, rise, { along: "u", skin, trim: "weathered", over: 0.4 });
  planks(kit, [p, r, s, t]), planks(kit, corners([x - a / 2, e, x + a / 2, back]));
  // The roof of the wing runs into that of the shop.
  const o = 0.4, fall = 2.9 / (a / 2), into = e - (2.9 / rise) * e;
  for (const k of [-1, 1]) kit.plane([[x + k * (a / 2 + o), e + o * 0.2, high - o * fall], [x + k * (a / 2 + o), back + o, high - o * fall], [x, back + o, high + 2.9], [x, into, high + 2.9]], skin);
  frame(kit, [-l, -e, l, e], high, rise, { along: "u", every: 4.2, tie: door + 0.2 > high ? high + rise * 0.42 : high });
  pit(kit, [-l + 6, v], [-l + 26, v], NARROW, false);
  kit.fine(() => kit.beam([-l + 48, v - 1.1, 0.32], [-l + 48, v + 1.1, 0.32], 0.32, 0.34, "timber/tar"));
  bench(kit, [-l + 4, -e + 0.35, -l + 16, -e + 1.1]), bench(kit, [-l + 20, -e + 0.35, -l + 30, -e + 1.1]);
  // Planks and trucks by the wall.
  kit.box([4, -e + 0.6, 0], [10, -e + 2.0, 0.7], "boards/plank"), kit.solid(4, -e + 0.6, 10, -e + 2.0);
});

// A lean-to or a small house beside a shop, closed, with a flat slope that falls away from it.
function annex(kit, [l, f, r, b], high, fall, side, look) {
  const path = corners([l, f, r, b]), out = { back: ([, v]) => (v - f) / (b - f), right: ([u]) => (u - l) / (r - l) }[side], z = (p) => high - fall * out(p);
  path.forEach((p, i) => { const q = path[(i + 1) % 4], m = hypot(q[0] - p[0], q[1] - p[1]); kit.wall(p, q, min(z(p), z(q)), look, { top: [[m, z(q)], [0, z(p)]] }); if (m > 3.5) windows(kit, p, q, [m / 2], { y: 0.95, h: 1.2 }); });
  kit.plane(path.map((p) => [...p, z(p) + 0.05]), "roof/shingle");
  kit.solid(l, f, r, b);
}

// The machine shop of the Columbia & Puget Sound Railroad, on the map of 1888. BX and CH show the long side to the cove. The
// map leads a track to the north end of the other side, which no picture shows. It is drawn as high as an engine needs.
register("railway-machine-shop", (kit, record) => {
  onDeck(kit);
  const [w, d] = record.size, l = w / 2, b = d / 2, { wall, rise } = record, high = RAIL + NARROW.high, west = high + 0.3, top = wall + rise, f = boards(kit), path = corners([-l, -b, l, b]), roof = (v) => (v < 0 ? wall + (rise * (v + b)) / b : top + ((west - top) * v) / b), door = 8.98;
  pierced(kit, path[0], path[1], () => wall, f), windows(kit, path[0], path[1], spread(w, 6), { y: 1.0, w: 1.3, h: 1.5 });
  pierced(kit, path[1], path[2], (x) => roof(x - b), f, [], { bends: [b] });
  pierced(kit, path[2], path[3], () => west, f, [{ x: l - door, wide: NARROW.wide, high }]), windows(kit, path[2], path[3], [7.2]);
  pierced(kit, path[3], path[0], (x) => roof(b - x), f, [], { bends: [b] }), windows(kit, path[3], path[0], [3.2, 10.3]);
  const o = 0.35, low = wall - (rise / b) * o, edge = west + ((west - top) / b) * o;
  kit.plane([[-l - o, -b - o, low], [l + o, -b - o, low], [l + o, 0, top], [-l - o, 0, top]], "roof/shingle"), kit.plane([[l + o, b + o, edge], [-l - o, b + o, edge], [-l - o, 0, top], [l + o, 0, top]], "roof/shingle");
  planks(kit, path);
  for (const [u, v, a, c] of record.wings) u > l ? annex(kit, [u - a / 2, v - c / 2, u + a / 2, v + c / 2], 2.9, 0.5, "right", f) : annex(kit, [u - a / 2, b, u + a / 2, v + c / 2], 3.1, 0.6, "back", f);
  pit(kit, [door, b - 1.4], [door, -b + 4.4], NARROW, false);
  kit.fine(() => {
    for (const u of [-7.8, -3.9, 0, 3.9]) {
      kit.beam([u, -b + 0.1, wall - 0.12], [u, b - 0.1, wall - 0.12], 0.16, 0.22, OLD), kit.beam([u, 0, wall], [u, 0, top - 0.1], 0.14, 0.14, OLD, { ends: false });
      kit.beam([u, -b + 0.1, wall - 0.1], [u, 0, top - 0.14], 0.12, 0.18, OLD, { ends: false }), kit.beam([u, b - 0.1, west - 0.1], [u, 0, top - 0.14], 0.12, 0.18, OLD, { ends: false });
    }
    kit.beam([-l + 0.1, 0, top - 0.14], [l - 0.1, 0, top - 0.14], 0.12, 0.2, OLD, { ends: false });
  });
  bench(kit, [-l + 1, -b + 0.3, 5, -b + 1.0]);
});

// The engine house at Interbay, known from Koch: red, with a rounded roof and five windows beside the tracks, and a
// turntable at its west end. The doorway toward that is a guess, like the inside.
register("railway-engine-house-interbay", (kit, { size: [w, d] }) => {
  onDeck(kit);
  const l = w / 2, b = d / 2, high = RAIL + STANDARD.high, wall = high + 0.3, rise = 2.2, f = kit.facade({ on: "boards", paint: "barn", trim: "white", bays: 0, storeys: 1, foot: "boards" }), path = corners([-l, -b, l, b]);
  const n = 12, arch = (x) => wall + rise * Math.sqrt(max(0, 1 - (1 - (2 * x) / d) ** 2)), bends = Array.from({ length: n - 1 }, (_, i) => (d / 2) * (1 - cos(((i + 1) * PI) / n))), m = { bends, trim: "white" };
  pierced(kit, path[0], path[1], () => wall, f), windows(kit, path[0], path[1], spread(w, 5), { y: 1.5, w: 1.3, h: 2.2, trim: "white" });
  pierced(kit, path[1], path[2], arch, f, [{ x: b, wide: STANDARD.wide, high }], m);
  pierced(kit, path[2], path[3], () => wall, f), windows(kit, path[2], path[3], spread(w, 5), { y: 1.5, w: 1.3, h: 2.2, trim: "white" });
  pierced(kit, path[3], path[0], arch, f, [], m), windows(kit, path[3], path[0], [3.5, 12.5], { y: 1.5, w: 1.3, h: 2.2, trim: "white" });
  kit.barrel([-l, -b, l, b], wall, rise, { along: "u", skin: "tinroof/tin" });
  planks(kit, path);
  pit(kit, [l - 1.6, 0], [-l + 4.6, 0], STANDARD);
  kit.fine(() => { for (let u = -l + 3.5; u < l - 1; u += 3.5) { kit.beam([u, -b + 0.1, wall - 0.08], [u, b - 0.1, wall - 0.08], 0.2, 0.26, OLD); for (const s of [-1, 1]) kit.post([u, s * (b - 0.26)], 0, wall - 0.1, 0.2, OLD), kit.beam([u, s * b * 0.5, wall], [u, 0, wall + rise - 0.15], 0.12, 0.16, OLD, { ends: false }); } });
  for (const u of [-l + 8, l - 6]) jack(kit, [u, 0], wall + rise);
  bench(kit, [-l + 2, b - 1.1, -l + 9, b - 0.35]);
});

// The car and machine shops of 1893, round two sides of the yard. One of the tracks that curve to their west side runs in.
register("railway-shops-1893", (kit, record, plan) => {
  onDeck(kit);
  const { ring } = plan.q, high = RAIL + NARROW.high, wall = high + 0.35, f = boards(kit), long = (p, q) => hypot(q[0] - p[0], q[1] - p[1]), door = 8.65;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], m = long(p, q);
    pierced(kit, p, q, () => wall, f, i === 1 ? [{ x: door, wide: NARROW.wide, high }] : []);
    windows(kit, p, q, spread(m, Math.max(1, Math.round(m / 4.4)), 0.8).filter((x) => i !== 1 || Math.abs(x - door) > 4.2), { y: 1.2, w: 1.4, h: 1.9 });
  });
  kit.flat(ring, wall + 0.05, "tarroof/tar"), kit.eaves(ring, wall + 0.12, { trim: "weathered", deep: 0.25, over: 0 });
  kit.flat(ring, 0.03, "deck/weathered");
  // Down into the house, square to its west side.
  const [p, q] = [ring[1], ring[2]], m = long(p, q), u = [(q[0] - p[0]) / m, (q[1] - p[1]) / m], at = (x, o) => [p[0] + u[0] * x - u[1] * o, p[1] + u[1] * x + u[0] * o];
  pit(kit, at(door, 3), at(door + 0.4, 14), NARROW, false);
  for (const [a, c, wide, up] of record.stack) kit.stack([a, c], -0.3, up, { wide, skin: "iron" });
  bench(kit, [ring[5][0] + 4, ring[5][1] - 1.2, ring[5][0] + 12, ring[5][1] - 0.4]);
});

// Between which places from land to wharf its bents stand, clear of the tracks, and the middle of the lift.
const BENTS = [-31, -27.4, -23.8, -18, -13.1, -8.4, -4.1, 0.8, 6.1, 11, 15.8, 20.6, 25.4, 30.6], LIFT = 10.4;
// The gallery of the Seattle Coal and Iron Company over Railroad Avenue, from the bunker on land to that on the wharf. The map
// of 1893 has the railroad tracks run under it, so the bents leave each of them room. u runs along the front, v from land to wharf.
register("coal-gallery", (kit, record, plan) => {
  const { w, d } = plan.q, l = w / 2, b = d / 2, high = record.wall, f = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", window: "barn", bays: 0, storeys: 1 }), path = corners([-l, -b, l, b]), rise = 2.4;
  path.forEach((p, i) => { const q = path[(i + 1) % 4], end = i % 2 === 0; kit.wall(p, q, high, end ? f : { ...f }, { foot: -0.5, gable: end ? rise : 0 }); if (!end) windows(kit, p, q, spread(d, 14), { w: 0.9, h: 0.9, y: 1.7 }); });
  kit.gable([-l, -b, l, b], high, rise, { trim: "weathered" });
  kit.box([-l, -b, -0.7], [l, b, -0.05], "timber/pile", { under: true });
  // Between two bents lies the room of a train: v of each bent, off the map.
  for (const v of BENTS) if (Math.abs(v) < b) {
    for (const u of [-l + 0.4, -l / 3, l / 3, l - 0.4]) kit.beam([u + 0.06 * u, v, kit.ground(u, v) - 0.4], [u, v, -0.6], 0.36, 0.36, "timber/pile", { ends: false });
    kit.beam([-l, v, -0.85], [l, v, -0.85], 0.36, 0.36, "timber/pile");
    kit.fine(() => { for (const k of [-1, 1]) kit.beam([-k * (l - 0.5), v + 0.2, kit.ground(0, v) + 0.4], [k * (l - 0.5), v + 0.2, -1.1], 0.09, 0.28, "timber/pile", { ends: false }); });
  }
  // The hydraulic lift, wider than the gallery, with cut corners and its eaves 35 feet up.
  const h = 10.7 - 7.6, g = [[-l - 1.5, -2.8], [-l - 1.5, 2.8], [-l, 6], [l, 6], [l + 1.5, 2.8], [l + 1.5, -2.8], [l, -6], [-l, -6]].map(([u, v]) => [u, v + LIFT]).reverse();
  kit.walls(g, h + 1.4, f, { foot: -0.5 });
  kit.flat(g, h + 1.4, "tarroof/tar");
});
