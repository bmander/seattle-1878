// Nothing stands in the way of a train: every house, fence, pole, tree and wagon that is there in the
// same years as a track lies clear of the room that a car needs, unless its record says how the
// track passes it. Without a screen.
//   node test/check-clearance.mjs [word of a check] [-v]    -v lists what is let off, too
//
// Houses are asked by the triangles that are drawn. So an open doorway is open here, a trestle high
// above a roof is clear of it, and a porch that reaches farther than its record is found. A record is
// let off with a field `rails`, and its `why` has a word on that:
//   "through"  a track runs into it or through it on its own level
//   "over"     a track runs above it, on it          "under"  a track runs below a part of it
import assert from "node:assert/strict";
import { surface, unpackFirst } from "../src/first/surface.js";
import { gather, modelNames, models } from "../src/later/bundle.mjs";
import { model } from "../src/later/fleet/models.js";
import { foot, radians } from "../src/later/fleet/place.js";
import { read as records } from "../src/later/ground/bake.js";
import { FENCES, squares } from "../src/later/ground/mesh.js";
import { unpack } from "../src/later/ground/pack.js";
import { base } from "../src/later/ground/base.js";
import { unpack as unpackKnown } from "../src/later/ground/known.js";
import { plan as draw } from "../src/later/ground/plan.js";
import { yearOfDay } from "../src/later/days.js";
import { floors, standing, survey } from "../src/later/layout.js";
import { Kit, Sink, raise } from "../src/later/town.js";
import { lives } from "../src/lives.js";
import { LOWER } from "../src/mill.js";
import { FIRST, LAST, evening, span } from "../src/time.js";
import { check, finish, loud } from "./kit/check.mjs";
import { json, meshes, read } from "./kit/files.mjs";
import "./kit/page.mjs";

for (const file of models()) await import("../src/later/landmarks/" + file);
const { abs, ceil, floor, hypot, max, min, round } = Math;

// The room of a car: metres to each side of the middle, and from where to where above the rails. What
// is lower than that is a platform, a step or a plank, and the cars pass over its edge. `first` is
// for the coal cars and engines of 1878, which were narrower.
const ROOM = { standard: { side: 1.7, low: 0.35, high: 4.6 }, narrow: { side: 1.4, low: 0.35, high: 4.1 }, first: { side: 1.3, low: 0.35, high: 4.1 } };
const LEAST = 0.03; // metres that nobody sees

// ---- the tracks, as short straight pieces in a grid
const { city, town } = (await import("../src/first/town1878.mjs")).town1878(LOWER);
lives.load(city);
// The ground as the build has packed it, with what it has measured. Making it anew takes a minute.
const { records: ground, yards } = unpack(read("dist/later/ground.gz")), plan = draw(ground, base(town, city), unpackKnown(read("dist/later/known.gz")).measured);
const height = floors(town, standing(plan, surface(unpackFirst(read("dist/first/land.gz"))).height));
const CELL = 12, grid = new Map(), tracks = [];
function lay(id, line, level, gauge, [start, end]) {
  const track = { id, gauge, start: max(start, FIRST), end: min(end, LAST + 1), ...ROOM[gauge] };
  if (!(track.start < track.end)) return;
  const z = line.map(([x, y], i) => (Array.isArray(level) ? level[i] : level) ?? height(x, y, track.start + 0.05) + 0.17);
  let run = 0;
  line.slice(1).forEach(([c, d], i) => {
    const [a, b] = line[i], long = hypot(c - a, d - b);
    for (let k = 0, n = max(1, ceil(long / 8)); k < n && long > 0; k++) {
      const p = k / n, s = { track, x: a + (c - a) * p, y: b + (d - b) * p, u: (c - a) / long, v: (d - b) / long, long: long / n, z: z[i] + (z[i + 1] - z[i]) * p, up: (z[i + 1] - z[i]) / long, at: run + long * p }, r = track.side + 0.1;
      const [e, f] = [s.x + s.u * s.long, s.y + s.v * s.long];
      for (let g = floor((min(s.x, e) - r) / CELL); g <= floor((max(s.x, e) + r) / CELL); g++) for (let h = floor((min(s.y, f) - r) / CELL); h <= floor((max(s.y, f) + r) / CELL); h++) {
        const key = g * 100003 + h;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(s);
      }
    }
    run += long;
  });
  tracks.push(track);
}
const steam = records("data/later/ground").filter((r) => r.kind === "rail" && r.gauge in ROOM);
for (const r of steam) lay(r.id, r.line, r.level, r.gauge, span(r));
// Those of 1878 have their trains in the evenings around the walk.
const { railways } = city.place, there = (id) => lives.span(lives.number(id));
for (const [name, id] of [["mines", "rails:king"], ["town", "rails:king"], ["lake", "rails:town"], ["lakeLoop", "rails:lake"], ["pikeLoop", "rails:pike"]])
  lay("1878 " + name, railways[name], railways[name].map((p) => p[2]), "first", [max(there(id)[0], 1877.5), min(there(id)[1], 1879.5)]);
function* near([l, b, r, t]) {
  const seen = new Set();
  for (let i = floor(l / CELL); i <= floor(r / CELL); i++) for (let j = floor(b / CELL); j <= floor(t / CELL); j++)
    for (const s of grid.get(i * 100003 + j) ?? []) if (!seen.has(s)) seen.add(s), yield s;
}

// ---- what of a polygon, as points [x, y, z], lies in the room over a piece of track: its places
// across the track, left of the middle first, or nothing.
function cut(points, axis, limit, sign) {
  const out = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], a = sign * (p[axis] - limit), b = sign * (q[axis] - limit);
    if (a <= 0) out.push(p);
    if (a < 0 !== b < 0 && a !== b) { const k = a / (a - b); out.push(p.map((v, n) => v + (q[n] - v) * k)); }
  });
  return out;
}
function within(points, s) {
  const { side, low, high } = s.track;
  let p = points.map(([x, y, z]) => { const a = (x - s.x) * s.u + (y - s.y) * s.v; return [a, (y - s.y) * s.u - (x - s.x) * s.v, z - s.z - a * s.up]; });
  for (const [axis, limit, sign] of [[0, 0, -1], [0, s.long, 1], [1, -side + LEAST, -1], [1, side - LEAST, 1], [2, low, -1], [2, high, 1]]) if ((p = cut(p, axis, limit, sign)).length < 2) return null;
  const across = p.map((q) => q[1]), along = p.map((q) => q[0] + s.at), up = p.map((q) => q[2]);
  return { across: [min(...across), max(...across)], along: [min(...along), max(...along)], up: [min(...up), max(...up)] };
}
// Things in the way, by what they are and the track: [id, words, track, hit].
const join = (a, b) => [min(a[0], b[0]), max(a[1], b[1])];
class Finds {
  constructor() { this.all = new Map(); }
  add(id, name, s, hit, start, end) {
    const from = max(start, s.track.start), to = min(end, s.track.end);
    if (!hit || !(to - from > 0.02)) return;
    const key = id + " " + s.track.id, old = this.all.get(key);
    if (!old) return void this.all.set(key, { id, name, track: s.track, piece: s, years: [from, to], ...hit });
    for (const k of ["across", "along", "up"]) old[k] = join(old[k], hit[k]);
    old.years = join(old.years, [from, to]);
  }
  // A thing that is in the way of a track, and the nearest place for it beside that.
  words({ id, name, track, piece: { u, v }, years, across: [a, b], along: [c, d], up }) {
    // Out to the side from which it comes, or right across.
    const left = track.side - a, right = b + track.side, way = left < right ? [-v * left, u * left] : [v * right, -u * right];
    return `${id}${name ? ` (${name})` : ""} stands in the way of ${track.id} from ${years[0].toFixed(2)} to ${years[1].toFixed(2)}, ${(d - c).toFixed(1)} m of the track, ${a > 0 || b < 0 ? "beside" : "across"} its middle, ${up[0].toFixed(1)} to ${up[1].toFixed(1)} m over the rails. ${min(left, right).toFixed(1)} m aside would clear it, by [${way.map((w) => w.toFixed(1))}]`;
  }
  tell(let_ = () => null) {
    const bad = [], fine = [];
    for (const f of [...this.all.values()].sort((a, b) => (a.id < b.id ? -1 : 1))) (let_(f) ? fine : bad).push(this.words(f));
    if (loud && fine.length) console.log("Let off:\n  " + fine.join("\n  "));
    assert(!bad.length, `${bad.length} in the way:\n  ${bad.join("\n  ")}\nMove the house or the track, or mend their years. If the track is meant to run through, over or under it, say so with "rails" in its record.`);
  }
}

// ---- the houses of the later town
const HOW = ["through", "over", "under"], marks = new Map();
for (const r of records("data/later/records")) if (r.rails !== undefined) marks.set(r.id, r);
await check("a record says how a track passes it", () => {
  for (const [id, r] of marks) {
    assert(HOW.includes(r.rails), `${id}: rails is ${JSON.stringify(r.rails)}, but has to be one of ${HOW.join(", ")}`);
    assert(/\b(track|rail|railway|spur|siding|cars)/i.test(r.why ?? ""), `${id}: its why does not tell of the track`);
  }
});
await check("the houses of the later town", () => {
  const { records: houses } = gather("data/later/records/", modelNames()), finds = new Finds(), kit = new Kit(new Sink(1 << 14));
  const reach = (e) => e.reach + 12;
  let asked = 0;
  const shut = [];
  for (const e of survey(houses, height)) {
    const { x, y } = e.q, r = reach(e), pieces = [...near([x - r, y - r, x + r, y + r])].filter(({ track }) => min(track.end, e.life[1]) - max(track.start, e.life[0]) > 0.02);
    if (!pieces.length) continue;
    asked++;
    for (const fine of [false, true]) {
      const { sink } = kit;
      sink.reset();
      raise(kit, e, fine);
      const { position: p, index, life } = sink;
      for (let i = 0; i < sink.indices; i += 3) {
        const tri = [0, 1, 2].map((k) => { const j = 3 * index[i + k]; return [p[j], -p[j + 2], p[j + 1]]; });
        const years = life[index[i]], start = yearOfDay(years & 0xffff), end = yearOfDay(years >>> 16);
        for (const s of near([min(tri[0][0], tri[1][0], tri[2][0]), min(tri[0][1], tri[1][1], tri[2][1]), max(tri[0][0], tri[1][0], tri[2][0]), max(tri[0][1], tri[1][1], tri[2][1])])) finds.add(e.r.id, e.r.name, s, within(tri, s), start, end);
      }
    }
    // In a house that stands open nobody who rides on an engine is stopped by a wall.
    if (e.r.open && marks.has(e.r.id)) for (const s of pieces) for (let a = 0; a < s.long; a += 0.5) {
      const dx = s.x + s.u * a - x, dy = s.y + s.v * a - y, u = dx * e.q.c + dy * e.q.s, v = dy * e.q.c - dx * e.q.s;
      if (e.solids?.some(([m, n, w, d]) => Math.abs(u - m) < w / 2 + 1.2 && Math.abs(v - n) < d / 2 + 1.2)) { shut.push(`${e.r.id} on ${s.track.id} at ${(s.x + s.u * a).toFixed(1)}, ${(s.y + s.v * a).toFixed(1)}`); break; }
    }
  }
  assert(asked > 100, "Hardly a house near a track");
  assert(!shut.length, "Closed to an engine: " + shut.join("; "));
  finds.tell(({ id }) => marks.has(id));
  const found = new Set([...finds.all.values()].map((f) => f.id));
  for (const id of marks.keys()) if (!found.has(id) && loud) console.log(`${id} is marked, and no track meets a wall of it`);
});

// ---- streets, fences, poles and what grows, of the later town
// The room that a thing takes up on the ground, as a square, from its foot to its top.
function* box(x, y, r, z, top) {
  for (const q of [[[-r, -r], [r, -r]], [[r, -r], [r, r]], [[r, r], [-r, r]], [[-r, r], [-r, -r]]]) yield [[x + q[0][0], y + q[0][1], z], [x + q[1][0], y + q[1][1], z], [x + q[1][0], y + q[1][1], top], [x + q[0][0], y + q[0][1], top]];
}
const reachOf = (p) => [min(...p.map((q) => q[0])), min(...p.map((q) => q[1])), max(...p.map((q) => q[0])), max(...p.map((q) => q[1]))];
await check("the fences, poles, walls, lamps and plants of the later ground", () => {
  const finds = new Finds(), put = (id, name, p, start, end) => { for (const s of near(reachOf(p))) finds.add(id, name, s, within(p, s), start, end); };
  const at = (x, y) => `${x.toFixed(1)}, ${y.toFixed(1)}`, round_ = (id, name, x, y, r, z, top, start, end) => { for (const side of box(x, y, r, z, top)) put(id, name, side, start, end); };
  const fence = (id, name, [x, y], [a, b], tall, start, end, level) => {
    for (let k = 0, n = max(1, ceil(hypot(a - x, b - y) / 4)); k < n; k++) {
      const p = [x + ((a - x) * k) / n, y + ((b - y) * k) / n], q = [x + ((a - x) * (k + 1)) / n, y + ((b - y) * (k + 1)) / n], [zp, zq] = [p, q].map(([c, d]) => plan.earth(c, d, max(start, 1856.1) + 0.01) ?? plan.ground.bottom(c, d));
      put(id, name, [[...p, zp], [...q, zq], [...q, level ?? zq + tall], [...p, level ?? zp + tall]], start, end);
    }
  };
  for (const { poles, lamps, walls, fences, yards: grown } of squares(plan, { yards }).values()) {
    for (const p of poles) round_(`pole at ${at(p.x, p.y)}`, p.kind, p.x, p.y, 0.15, p.z - 1, p.z + p.high, p.start, p.end);
    for (const p of lamps) round_(`lamp at ${at(p.x, p.y)}`, "", p.x, p.y, 0.3, p.z - 1, p.z + 4, p.start, p.end);
    for (const [wall, from, to] of walls) { const [p, q] = [wall.at(from), wall.at(to)]; fence(wall.record.id, wall.record.name, p, q, wall.record.height ?? 0, wall.start, wall.end, typeof wall.level === "number" ? wall.level : undefined); }
    for (const f of fences) { const [p, q] = [f.at(0), f.at(f.length)]; fence(f.record.id, f.record.name, p, q, f.record.height ?? 1.8, f.start, f.end, typeof f.level === "number" ? f.level : undefined); }
    for (const [kind, x, y, a, b, start, end] of grown) {
      if (kind > 1 && kind < 10) { fence(`fence at ${at(x, y)}`, "", [x, y], [a, b], FENCES[kind], start, end); continue; }
      if (kind > 19 || a < 0.5) continue; // herbs
      const z = plan.earth(x, y, max(start, 1856.1) + 0.01), wide = kind === 13 || kind === 14 || kind === 16 ? (b || 0.6) / 2 : kind === 1 || kind === 11 ? max(0.4, 0.4 * min(a, b || a)) : (b || a * 0.5) * 0.4;
      // A garden tree has its boughs low, a street tree on a bare stem.
      if (z !== null) round_(`${{ 0: "tree", 1: "shrub", 10: "tree", 11: "shrub", 12: "fir", 13: "snag", 14: "stump", 15: "tree", 16: "stone" }[kind]} at ${at(x, y)}`, "", x, y, kind === 15 ? 0.3 : min(wide, 2.5), z, z + a, start, end);
    }
  }
  finds.tell();
});

// ---- the town of 1878, which goes on into the later years: every corner knows its owner
await check("what is left of the town of 1878", () => {
  const finds = new Finds(), names = new Map(city.inventory.map((s) => [s.id, s.name])), later = new Set(ground.map((r) => r.id));
  const own = /^(rails|wharf|cars):/;
  for (const mesh of meshes("public/coast/base.bin")[0].children) {
    const { position: { array: p }, owner } = mesh.geometry.attributes, index = mesh.geometry.index.array;
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [3 * index[i], 3 * index[i + 1], 3 * index[i + 2]], box_ = [min(p[a], p[b], p[c]), min(-p[a + 2], -p[b + 2], -p[c + 2]), max(p[a], p[b], p[c]), max(-p[a + 2], -p[b + 2], -p[c + 2])];
      if (box_[2] - box_[0] > 200 || box_[3] - box_[1] > 200) continue;
      const o = owner.getX(index[i]), id = lives.id(o);
      if (!id || own.test(id)) continue;
      const [start, end] = lives.span(o);
      for (const s of near(box_)) finds.add(id, names.get(id), s, within([a, b, c].map((k) => [p[k], -p[k + 2], p[k + 1]]), s), start, end);
    }
  }
  finds.tell();
});

// ---- wagons, boats and ships
await check("the wagons and the vessels", () => {
  const finds = new Finds();
  for (const r of json("data/later/fleet.json").fleet) {
    if (r.cars || !r.at) continue;
    const { spec } = model(r.model, r.spec), [start, end] = span(r), z = spec.floats ? -55 : height(...r.at, max(start, FIRST) + 0.05);
    const ring = foot(r.at, radians(r.turn), spec.long ?? 4, spec.beam ?? 2), high = spec.floats ? spec.high ?? 5 : 2.5;
    ring.forEach((p, i) => { const q = ring[(i + 1) % 4], side = [[...p, z], [...q, z], [...q, z + high], [...p, z + high]]; for (const s of near(reachOf(side))) finds.add(r.id, r.name ?? r.model, s, within(side, s), start, end); });
  }
  finds.tell();
});
finish("Clearance of the tracks");
