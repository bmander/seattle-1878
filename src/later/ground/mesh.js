// One square of the plan as arrays for the screen: faces, square timbers and round
// posts, each with the dates of its life.
import { gap } from "../../maths.js";
import { ASIDE, GAUGES, railway } from "../../rails/topology.js";
import { whole } from "../../spare.js";
import { SEA } from "./base.js";
import { SEAM, EDGE, CUT, box, slice, area } from "./clip.js";
import { M, SQUARE, between, drape, grid, middle, stilted, FROM } from "./plan.js";

const { min, max, abs, hypot, floor, ceil, round, PI, cos, sin } = Math;
// Paints of timbers and posts.
export const P = { wood: 0, pile: 1, iron: 2, pole: 3, tie: 4, rail: 5, lamp: 6, glass: 7, white: 8, fence: 9, stump: 10, steel: 11, bark: 12, stone: 13, hedge: 14, bulb: 15 };
// Heights of the fences by their kind, see pack.js. The shader has them too.
export const FENCES = { 2: 1.02, 3: 1.55, 4: 1.4, 5: 2.3, 6: 1.35, 7: 1.65, 8: 1.02, 9: 2.8 };
const chance = (a, b, c = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - floor(s);
};

class Rows {
  constructor(...sizes) {
    this.lists = sizes.map(() => []);
    this.count = 0;
  }
  add(...rows) {
    rows.forEach((r, i) => this.lists[i].push(...r));
    return this.count++;
  }
}

export function squareOf(x, y) {
  return floor(x / SQUARE) + "," + floor(y / SQUARE);
}

// How deep the ground may be cut under a plant that stays.
export const DUG = 0.4;
// The lives of a plant, [start, end, height of its foot] each. It goes with the ground that is cut away
// under it. Where a photograph shows it after that, it stands on the new ground from then on.
export function lives(plan, x, y, start, end, seen = 0) {
  const out = [];
  let from = start, z = plan.earth(x, y, max(start, FROM) + 0.01);
  if (z === null) return out;
  for (const day of plan.changes(x, y, max(start, FROM), end)) {
    const low = plan.earth(x, y, day + 0.01);
    if (low === null || low > z - DUG) continue;
    out.push([from, day, z]);
    if (!(seen > day)) return out;
    from = day, z = low;
  }
  return [...out, [from, end, z]];
}

// What each square will need, sorted at the start. The work itself waits for the eye.
export const squares = (plan, extra) => whole(sorting(plan, extra));
export function* sorting(plan, extra = {}) {
  const all = new Map(), of = (x, y) => {
    const key = squareOf(x, y);
    if (!all.has(key)) all.set(key, { key, i: floor(x / SQUARE), j: floor(y / SQUARE), zones: [], tracks: [], piles: [], poles: [], lamps: [], walls: [], fences: [], yards: [] });
    return all.get(key);
  };
  for (const zone of plan.zones) {
    yield;
    const [l, b, r, t] = zone.box;
    for (let i = floor(l / SQUARE); i <= floor(r / SQUARE); i++)
      for (let j = floor(b / SQUARE); j <= floor(t / SQUARE); j++) {
        if (zone.way && slice(slice([zone.poly], [i * SQUARE, (i + 1) * SQUARE], 0), [j * SQUARE, (j + 1) * SQUARE], 1).every((p) => squareOf(...middle(p)) !== i + "," + j)) continue;
        of((i + 0.5) * SQUARE, (j + 0.5) * SQUARE).zones.push(zone);
      }
  }
  for (const track of plan.tracks) {
    yield;
    const n = max(1, round(track.length / 3)), step = track.length / n;
    for (let k = 0; k < n; k++) {
      const [x, y] = track.at((k + 0.5) * step);
      of(x, y).tracks.push([track, k * step, (k + 1) * step, k]);
    }
  }
  for (const wall of plan.others)
    if (wall.record.kind === "wall") {
      const n = max(1, ceil(wall.length / 20));
      for (let k = 0; k < n; k++) of(...wall.at(((k + 0.5) * wall.length) / n)).walls.push([wall, (k * wall.length) / n, ((k + 1) * wall.length) / n]);
    }
  for (const fence of plan.others) if (fence.record.kind === "board fence") of(...fence.at(fence.length / 2)).fences.push(fence);
  for (const pole of yield* poles(plan)) of(pole.x, pole.y).poles.push(pole);
  for (const lamp of yield* lamps(plan)) of(lamp.x, lamp.y).lamps.push(lamp);
  for (const yard of extra.yards ?? []) of(yard[1], yard[2]).yards.push(yard);
  return all;
}

// The years between which a square has anything.
export function yearsOf({ zones, tracks, walls, fences, poles, lamps, yards }) {
  const all = [...zones, ...fences, ...poles, ...lamps, ...[...tracks, ...walls].map(([way]) => way), ...yards.map((yard) => ({ start: yard[5], end: yard[6] }))];
  return all.reduce(([from, to], { start, end }) => [min(from, start), max(to, end)], [Infinity, -Infinity]);
}

// Poles of the telegraph and the telephone from 1883, of the electric light from 1886,
// at the kerbs of the streets with shops, and those that the records have. The wires of the first
// electric station went only along the streets whose record has a `current`. The other streets got
// theirs from its rivals, whose franchise is of June 1886. LIGHT, half a year later, is a guess.
const LIGHT = 1886.9;
function* poles(plan) {
  const out = [];
  // Room for the cars of a railway, and for the pole.
  const steam = grid(30);
  for (const { record, start, end } of plan.tracks) if (railway(record)) record.line.slice(1).forEach((q, i) => {
    const p = record.line[i];
    steam.add([p, q, start, end], [min(p[0], q[0]) - 2, min(p[1], q[1]) - 2, max(p[0], q[0]) + 2, max(p[1], q[1]) + 2]);
  });
  const clear = (x, y, start, end) => !steam.at(x, y).some(([p, q, from, to]) => from < end && to > start && gap(x, y, p, q) < 1.95);
  const row = (way, side, gap, first, since, end, arms, kind, trade, current) => {
    const n = floor((way.length - 6) / gap);
    if (n < 1) return;
    const rest = (way.length - n * gap) / 2;
    let last = null;
    for (let k = 0; k <= n; k++) {
      const s = rest + k * gap;
      const [x, y, u, v] = way.at(s);
      let a = x - v * side, b = y + u * side;
      const own = current && s < (current.to ?? Infinity), shops = trade ? busy(trade, s) : way.start, start = max(way.start, own ? current.poles : since, way.record.wires ?? 0, shops ?? Infinity);
      if (!(start < end)) continue;
      // Where a railway crosses, a pole stands a few steps farther along the kerb.
      const step = clear(a, b, start, end) ? 0 : [2.5, -2.5, 5, -5, 8, -8].find((o) => clear(a + u * o, b + v * o, start, end));
      if (step === undefined) continue;
      (a += u * step), (b += v * step);
      const found = plan.top(a, b, max(start, FROM) + 0.01);
      if (kind !== "own" && found?.zone.kind !== "walk") continue;
      const pole = { x: a, y: b, u, v, z: found?.z ?? plan.ground.bottom(a, b), start, end, arms, first, kind, high: kind === "trolley" ? 6.6 : 11 + 2.2 * chance(a, b), last };
      if (own && k % current.every === 0) pole.bulb = max(start, current.lamps);
      if (last && hypot(last.x - a, last.y - b) > gap * 1.7) pole.last = null;
      last = pole;
      out.push(pole);
    }
  };
  for (const way of plan.ways) {
    yield;
    const { trade } = way.record;
    if (!trade || way.length < 30) continue;
    const wired = min(way.end, way.record.unwired ?? Infinity);
    const kerb = (side) => (side > 0 ? way.half - way.walks[0] + 0.4 : -(way.half - way.walks[1] + 0.4));
    if (way.walks[0]) row(way, kerb(1), 38, 1883, 1883.4, wired, 5, "wire", trade);
    if (way.walks[1] && way.half > 8) row(way, kerb(-1), 34, 1886, LIGHT, wired, 3, "light", trade, way.record.current);
  }
  for (const way of plan.others) if (way.record.high) {
    // Poles that a photograph shows, one at each point of the line, each with its height.
    way.record.line.forEach(([x, y], i, line) => {
      const [a, b] = line[max(0, i - 1)], [c, d] = line[min(line.length - 1, i + 1)], l = hypot(c - a, d - b);
      out.push({ x, y, u: (c - a) / l, v: (d - b) / l, z: plan.foot(x, y, max(way.start, FROM) + 0.01), start: way.start, end: way.end, arms: way.record.arms ?? 0, first: 1883, kind: "own", high: way.record.high[i], last: i && way.record.arms ? out.at(-1) : null });
    });
  } else if (way.record.kind === "pole line") row(way, 0, 42, way.start, way.start, way.end, way.record.arms ?? 2, "own");
  return out;
}
// The day from which there are shops at a place along a street, or null.
const busy = (trade, s) => trade.find(([from, to]) => s >= from && s <= to)?.[2] ?? null;
// How far from the edge of the street a lamp stands: 3 metres, or within the kerb of a narrower walk.
const inset = (way, hand) => min(3, max(1, (way.walks[hand > 0 ? 0 : 1] || 3.4) - 0.4));
function* lamps(plan) {
  const out = [], seen = new Set();
  for (const { way, other, x, y, s, t } of plan.corners) {
    yield;
    const day = way.record.trade && other.record.trade && (busy(way.record.trade, s) ?? busy(other.record.trade, t));
    if (day == null) continue;
    const start = max(way.start, other.start, day), end = min(way.end, other.end), key = [round(x / 6), round(y / 6), round(start * 4)].join();
    if (seen.has(key) || end <= start) continue;
    seen.add(key);
    const [, , u, v] = way.at(max(0, min(way.length, s))), [, , p, q] = other.at(max(0, min(other.length, t)));
    for (const e of [1, -1]) {
      const a = e * (way.half - inset(way, e)), b = e * (other.half - inset(other, -e));
      const px = x - v * a + u * b, py = y + u * a + v * b, found = plan.top(px, py, start + 0.01);
      if (found?.zone.kind === "walk") out.push({ x: px, y: py, z: found.z, start, end });
    }
  }
  return out;
}

// All of a square at once, or in small steps so that no picture waits for it.
export function build(square, plan, note) {
  return whole(steps(square, plan, note));
}
// note hears of each piece that one walks on, for ready.js: its first corner, how many they
// are, and what gives their metres along and across.
export function* steps(square, plan, note) {
  const { ground } = plan, west = square.i * SQUARE, south = square.j * SQUARE;
  // position, metres along and across, look, life
  const faces = new Rows(3, 2, 4, 2), index = [], sides = [];
  const beams = { near: new Rows(3, 3, 2, 4, 2), mid: new Rows(3, 3, 2, 4, 2) }, posts = { near: new Rows(3, 3, 2, 4, 2), mid: new Rows(3, 3, 2, 4, 2) };
  const wires = new Rows(3, 2), leaves = new Rows(4, 2, 2);
  const heights = new Map();
  let low = Infinity, high = -Infinity;
  const beam = (a, b, w, h, paint, start, end, where = "near", rows = beams) => {
    rows[where].add(a, b, [w, h], [paint, floor(255 * chance(a[0], a[1], b[2])), 0, 0], [start, end]);
    low = min(low, a[2], b[2]), high = max(high, a[2], b[2]);
  };
  const post = (x, y, foot, top, r, paint, start, end, where = "mid", lean = [0, 0]) =>
    beam([x + lean[0], y + lean[1], foot], [x, y, top], 2 * r, 2 * r, paint, start, end, where, posts);
  const point = (x, y, z, along, across, look, start, end) => {
    low = min(low, z), high = max(high, z);
    return faces.add([x, y, z], [along, across], look, [start, end]);
  };
  // What one walks on comes first in the index, then the sides, which are left out from afar.
  const fan = (first, n, into = index) => {
    for (let i = 2; i < n; i++) into.push(first, first + i - 1, first + i);
  };
  const quad = (a, b, c, d, uv, look, start, end) => {
    const k = point(...a, ...uv[0], look, start, end);
    point(...b, ...uv[1], look, start, end), point(...c, ...uv[2], look, start, end), point(...d, ...uv[3], look, start, end);
    fan(k, 4, sides);
  };

  // The lines of the ground and others every 12 m. A record with a step has its own lines alone.
  const closer = (own) => (box) => {
    const step = own ?? 12, { across, along, corners } = own ? { across: [], along: [], corners: null } : ground.lines(box), more = (list, from, to) => {
      const out = [...list];
      for (let v = ceil(from / step) * step; v < to; v += step) if (!list.some((w) => abs(w - v) < 0.5)) out.push(v);
      return out.sort((p, q) => p - q);
    };
    return { across: more(across, box[0], box[2]), along: more(along, box[1], box[3]), corners };
  };
  // Only the lines every 12 m, for a street that is open underneath in a part and stands clear.
  const twelves = ([l, b, r, t]) => {
    const every = (from, to) => Array.from({ length: max(0, ceil(to / 12) - ceil(from / 12)) }, (_, i) => (ceil(from / 12) + i) * 12);
    return { across: every(l, r), along: every(b, t), corners: null };
  };
  // The banks of a yard, in steps of a metre and along its rim, and uneven land in its own steps.
  const banks = (seams) => ([l, b, r, t]) => {
    const step = seams.step ?? 1;
    const lines = (list, from, to) => {
      const out = list.filter((v) => v > from && v < to);
      for (let v = ceil(from / step) * step; v < to; v += step) if (!out.some((w) => abs(w - v) < 0.05)) out.push(v);
      return [...new Set(out)].sort((p, q) => p - q);
    };
    return { across: lines(seams.x, l, r), along: lines(seams.y, b, t), corners: null };
  };
  const inside = (poly) => slice(slice([poly], [west, west + SQUARE], 0), [south, south + SQUARE], 1).filter((p) => {
    const [x, y] = middle(p);
    return x >= west && x < west + SQUARE && y >= south && y < south + SQUARE;
  });
  for (const zone of square.zones) {
    yield;
    const { origin: [ox, oy], dir: [u, v], mat } = zone, arc = zone.arc ?? 0, seed = zone.id % 251;
    const tall = heights.get(zone) ?? new Map(), worn = mat === M.fill && zone.record?.worn;
    const z = (x, y) => {
      const key = round(x * 50) * 1e7 + round(y * 50);
      if (!tall.has(key)) tall.set(key, zone.z(x, y));
      return tall.get(key);
    };
    for (const piece of plan.pieces(zone)) {
      yield;
      const { start, end } = piece;
      for (const part of inside(piece.poly)) {
        // A deck and a street at a height of its own over the bay are flat.
        const level = zone.body ? !zone.bank : (zone.way.level !== null && !zone.way.ties.length && clear(zone, part));
        for (const cell of level ? [part] : drape(part, zone.bank ? banks(zone.bank) : partly(zone) && clear(zone, part) ? twelves : zone.way && (zone.way.record.step || plan.curved(zone.way)) ? closer(zone.way.record.step) : ground.lines)) {
          if (area(cell) < 2e-4) continue;
          const n = cell.length / 3, first = faces.count, look = [mat, floor(min(255, (zone.half ?? 0) * 8)), mat === M.dirt ? (zone.record?.gravel ? 2 : zone.record?.trade || zone.record?.bare ? 1 : 0) : 0, seed], top = [];
          for (let i = 0; i < cell.length; i += 3) {
            const x = cell[i], y = cell[i + 1], h = z(x, y);
            top.push(h);
            point(x, y, h, arc + (x - ox) * u + (y - oy) * v, (y - oy) * u - (x - ox) * v, worn ? [mat, max(rim(zone.record.outline, x, y), zone.record.green ? 140 : 0), bare(worn, x, y), seed] : look, start, end);
          }
          fan(first, n);
          note?.(first, n, ox, oy, u, v, arc);
          for (let i = 0; i < n; i++) {
            const mark = cell[3 * i + 2];
            if (mark === SEAM) continue;
            const j = (i + 1) % n, a = [cell[3 * i], cell[3 * i + 1], top[i]], b = [cell[3 * j], cell[3 * j + 1], top[j]];
            if (hypot(a[0] - b[0], a[1] - b[1]) > 0.01) skirt(zone, a, b, mark, start, end);
          }
        }
      }
    }
  }
  function clear(zone, poly) {
    const [l, b, r, t] = box(poly), n = max(1, ceil((r - l) / 6)), m = max(1, ceil((t - b) / 6));
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const x = l + ((r - l) * i) / n, y = b + ((t - b) * j) / m, z = ground.ground(x, y);
        if (z !== null && z > zone.z(x, y) - 0.25) return false;
      }
    return true;
  }
  // The side of a street, a walk or a deck: a kerb, a stringer over piles, or a
  // bulkhead of timber down to the ground.
  function skirt(zone, a, b, mark, start, end) {
    let paint = M.side, deep = [0.24, 0.24];
    if (zone.way && zone.kind !== "cross") {
      // The step to a yard that came later is another one than that to the old ground.
      const far = 0.06 / hypot(b[0] - a[0], b[1] - a[1]), day = plan.walling((a[0] + b[0]) / 2 + far * (b[1] - a[1]), (a[1] + b[1]) / 2 - far * (b[0] - a[0]), start, end);
      if (day) return skirt(zone, a, b, mark, start, day), skirt(zone, a, b, mark, day, end);
      // Whatever joins here, the step between the two is closed.
      const l = hypot(b[0] - a[0], b[1] - a[1]), p = (0.06 * (b[1] - a[1])) / l, q = (-0.06 * (b[0] - a[0])) / l, year = [start, end];
      const other = [a, b].map(([x, y], i) => {
        const o = i ? a : b;
        return plan.beside(x + p + (o[0] - x) * 0.02, y + q + (o[1] - y) * 0.02, zone, ...year);
      });
      if ((other[0] === null) !== (other[1] === null) && l > 0.12) {
        // The neighbour ends on the way along this edge. Each part for itself.
        let lo = 0, hi = 1;
        while ((hi - lo) * l > 0.03) {
          const m = (lo + hi) / 2, there = plan.beside(a[0] + (b[0] - a[0]) * m + p, a[1] + (b[1] - a[1]) * m + q, zone, ...year);
          if ((there === null) === (other[0] === null)) lo = m;
          else hi = m;
        }
        const f = (lo + hi) / 2;
        if (f * l > 0.05 && (1 - f) * l > 0.05) {
          const c = a.map((v, i) => v + (b[i] - v) * f);
          skirt(zone, a, c, mark, start, end);
          skirt(zone, c, b, mark, start, end);
          return;
        }
      }
      // A street on posts is open towards the land that it crosses.
      const open = mark === EDGE && stilted(zone, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) && [a, b].every((c, i) => c[2] - (other[i] ?? -Infinity) > 0.5);
      if (!open && (other[0] !== null || other[1] !== null)) {
        const [h, k] = [a, b].map((c, i) => c[2] - (other[i] ?? other[1 - i]));
        if (max(h, k) < 0.02 && min(h, k) > -0.02) return;
        side(zone, [a[0], a[1], max(a[2], a[2] - h)], [b[0], b[1], max(b[2], b[2] - k)], [abs(h) + 0.05, abs(k) + 0.05], zone.way.surface === "path" ? M.fill : max(abs(h), abs(k)) > 0.6 ? M.wall : M.side, start, end);
        return;
      }
    }
    if (mark === CUT) {
      // What joins later, as planks over a street that was laid after this one, closes its step then.
      const l = hypot(b[0] - a[0], b[1] - a[1]), p = (0.06 * (b[1] - a[1])) / l, q = (-0.06 * (b[0] - a[0])) / l;
      const day = zone.way && zone.kind !== "cross" ? plan.joined((a[0] + b[0]) / 2 + p, (a[1] + b[1]) / 2 + q, zone, start, end) : null;
      if (day) skirt(zone, a, b, mark, day, end);
      return;
    }
    if (mark === EDGE) {
      if (zone.way && zone.kind !== "cross") bank(zone, a, b, start, end);
      const out = [a, b].map(([x, y, z]) => z - plan.foot(x, y, start + 0.01));
      const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], wet = ground.bottom(x, y) < SEA + 0.9;
      const trestle = stilted(zone, x, y);
      // The rail of a trestle is seen from afar, one beside a walk only from near. So are the
      // timbers where a street is open for a part of its length, in the middle of the town.
      if ((trestle || railed(zone.way?.record, x, y)) && zone.kind !== "cross" && min(...out) > 0.5 && !opens(zone, a, b)) handrail(a, b, start, end, trestle && !partly(zone) ? "mid" : "near");
      if (max(...out) < 0.4) deep = out.map((h) => max(0.12, h + 0.15));
      else if (wet || zone.piles || (zone.way?.record.piles ?? trestle)) deep = [0.42, 0.42];
      else paint = M.wall, deep = out.map((h) => max(0.12, h + 0.2));
      // A rim along the water, unless something joins there.
      if (zone.kind === "deck" && !zone.record.stairs && (wet || zone.piles) && max(...out) > 1) {
        const l = hypot(b[0] - a[0], b[1] - a[1]), p = (b[1] - a[1]) / l, q = -(b[0] - a[0]) / l, year = min(end - 0.01, max(start, FROM) + 0.3);
        const next = plan.top(x + p * 0.7, y + q * 0.7, year);
        if (!(next && abs(next.z - a[2]) < 1.2)) {
          const t = 0.16, at = (c) => [c[0] - p * t, c[1] - q * t, c[2] + 0.17];
          if (l > 1.5) beam(at(a), at(b), 0.28, 0.26, P.wood, start, end, "mid");
          for (let k = 0.5; k < floor(l / 11); k++) {
            const f = (k * 11 + (l % 11) / 2) / l, c = [a[0] + (b[0] - a[0]) * f - p * 0.55, a[1] + (b[1] - a[1]) * f - q * 0.55];
            post(c[0], c[1], a[2] - 0.1, a[2] + 0.62, 0.15, P.pile, start, end, "near");
          }
        }
      }
    }
    side(zone, a, b, deep, paint, start, end);
  }
  // Whether an edge lies on the side that the record leaves open, as a plank road is towards the tracks beside it.
  function opens({ way, i }, a, b) {
    if (!way?.record.open) return false;
    const [e, f] = way.dirs[i ?? 0], left = (b[1] - a[1]) * -f - (b[0] - a[0]) * e > 0;
    return way.record.open === (left ? "left" : "right");
  }
  // Whether a street has its rail here: `rail` is from where to where, in metres along the line.
  function railed(record, x, y) {
    return !!record?.rail && between(record, record.rail, x, y);
  }
  function partly({ way }) {
    return Array.isArray(way?.record.trestle);
  }
  // Two rails on posts along a street that stands clear of the ground.
  function handrail(a, b, start, end, from) {
    const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 2.4)), p = (-0.12 * (b[1] - a[1])) / l, q = (0.12 * (b[0] - a[0])) / l;
    const at = (f, h) => [a[0] + (b[0] - a[0]) * f + p, a[1] + (b[1] - a[1]) * f + q, a[2] + (b[2] - a[2]) * f + h];
    for (const h of [0.5, 0.98]) beam(at(0, h), at(1, h), 0.05, 0.13, P.wood, start, end, from);
    for (let k = 0; k < n; k++) beam(at(k / n, -0.2), at(k / n, 1), 0.1, 0.1, P.wood, start, end, from);
  }
  function side(zone, a, b, deep, paint, start, end) {
    const l = hypot(b[0] - a[0], b[1] - a[1]), s = (a[0] + a[1]) * 0.7;
    quad([a[0], a[1], a[2] - deep[0]], [b[0], b[1], b[2] - deep[1]], b, a, [[s, deep[0]], [s + l, deep[1]], [s + l, 0], [s, 0]], [paint, 0, zone.record?.gravel || zone.record?.worn ? 2 : 0, zone.id % 251], start, end);
  }

  // Where the street was cut into the slope, a low wall holds the ground beside it, as far as
  // that street or another one beside it has left it.
  function bank(zone, a, b, start, end) {
    const l = hypot(b[0] - a[0], b[1] - a[1]), p = (b[1] - a[1]) / l, q = -(b[0] - a[0]) / l;
    const up = [a, b].map(([x, y, z]) => (plan.earth(x + p * 0.12, y + q * 0.12, start + 0.01) ?? z) + 0.04 - z);
    if (max(...up) < 0.14 || max(...up) > 4) return;

    const [h, k] = up.map((v) => max(0.02, v)), s = (a[0] + a[1]) * 0.7;
    quad([a[0], a[1], a[2] - 0.05], [b[0], b[1], b[2] - 0.05], [b[0], b[1], b[2] + k], [a[0], a[1], a[2] + h], [[s, h], [s + l, k], [s + l, 0], [s, 0]], [M.wall, 0, 0, zone.id % 251], start, end);
    // The top reaches back over the edge of the old ground.
    quad([a[0], a[1], a[2] + h], [b[0], b[1], b[2] + k], [b[0] + p * 0.45, b[1] + q * 0.45, b[2] + k - 0.03], [a[0] + p * 0.45, a[1] + q * 0.45, a[2] + h - 0.03], [[s, 0], [s + l, 0], [s + l, 0.4], [s, 0.4]], [M.side, 0, 0, 1], start, end);
  }

  // Steps on a slope of planks from one end of its line to the other, with a rail on each side.
  function flight({ ring, z, start, end }) {
    // The ring runs along the right side, over the head and back.
    const [a, b, c, d] = ring, mid = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4];
    if (!mine(...mid)) return;
    const n = max(2, round(abs(z(...b) - z(...a)) / 0.19)), at = (p, q, f, h = 0) => { const x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f; return [x, y, z(x, y) + h]; };
    const run = hypot(b[0] - a[0], b[1] - a[1]) / n;
    for (let k = 0; k < n; k++) beam(at(a, b, (k + 0.5) / n, 0.04), at(d, c, (k + 0.5) / n, 0.04), run * 0.92, 0.05, P.fence, start, end);
    const m = max(1, round((n * run) / 2.2));
    for (const [p, q] of [[a, b], [d, c]]) {
      for (const h of [0.5, 0.95]) beam(at(p, q, 0, h), at(p, q, 1, h), 0.06, 0.09, P.wood, start, end, "mid");
      for (let k = 0; k <= m; k++) {
        const [x, y, h] = at(p, q, k / m);
        beam([x, y, min(h - 0.2, plan.foot(x, y, start + 0.01) - 0.2)], [x, y, h + 0.97], 0.11, 0.11, P.wood, start, end, "mid");
      }
    }
  }
  // Piles under what stands clear of the ground, in rows.
  const mine = (x, y) => x >= west && x < west + SQUARE && y >= south && y < south + SQUARE;
  const done = new Set();
  function bent(zone, x, y, start, end, where = "mid", r = 0.17) {
    if (!mine(x, y)) return;
    const z = zone.z(x, y), foot = plan.foot(x, y, start + 0.01);
    if (z - foot < (stilted(zone, x, y) ? 0.6 : 1.1)) return;
    post(x + 0.2 * (chance(x, y) - 0.5), y + 0.2 * (chance(y, x) - 0.5), max(foot - 0.4, SEA - 1.6), z - 0.36, r * (0.85 + 0.3 * chance(x, y, 3)), P.pile, start, end, where);
  }
  for (const zone of square.zones) {
    yield;
    if (zone.record.stairs && !done.has(zone.body)) {
      done.add(zone.body);
      flight(zone);
    } else if (zone.kind === "deck" && zone.piles !== false && !done.has(zone.body)) {
      done.add(zone.body);
      const { ring, dir: [u, v], origin: [ox, oy], start, end } = zone;
      // Close rows at the rim, and those that one sees between them.
      ring.forEach(([x, y], i) => {
        const [a, b] = ring[(i + 1) % ring.length], l = hypot(a - x, b - y), n = max(1, round(l / 3.2));
        const p = -(b - y) / l, q = (a - x) / l;
        if (l > 2) for (let k = 0; k < n; k++) bent(zone, x + ((a - x) * k) / n + p * 0.3, y + ((b - y) * k) / n + q * 0.3, start, end);
      });
      const all = ring.map(([x, y]) => [(x - ox) * u + (y - oy) * v, (y - oy) * u - (x - ox) * v]);
      const [l, r] = [min(...all.map((p) => p[0])), max(...all.map((p) => p[0]))], [b, t] = [min(...all.map((p) => p[1])), max(...all.map((p) => p[1]))];
      const apart = zone.record.piles > 1 ? zone.record.piles : 6.4;
      for (let s = l + 5; s < r - 1; s += apart)
        for (let o = b + 5; o < t - 1; o += apart) {
          const x = ox + u * s - v * o, y = oy + v * s + u * o;
          if (mine(x, y) && within(ring, x, y)) bent(zone, x, y, start, end, "near");
        }
    } else if (zone.kind === "road" && zone.way.record.piles !== false) {
      const { way, i, start, end } = zone, long = way.arc[i + 1] - way.arc[i], n = max(1, round(long / (way.record.bents ?? 4.8))), across = max(2, ceil((2 * way.half) / 3.8));
      const [a, b] = way.points[i], [u, v] = way.dirs[i];
      for (let k = 0; k < n; k++) {
        const s = ((k + 0.5) * long) / n, x = a + u * s, y = b + v * s;
        if (abs(x - west - SQUARE / 2) > SQUARE / 2 + way.half || abs(y - south - SQUARE / 2) > SQUARE / 2 + way.half) continue;
        const z = zone.z(x, y), trestle = stilted(zone, x, y);
        if (!trestle && z - ground.bottom(x, y) < 1.1) continue;
        const wet = (o) => way.record.piles || trestle || ground.bottom(x - v * o, y + u * o) < SEA + 0.9;
        for (let c = 0; c <= across; c++) {
          const o = (c / across - 0.5) * 2 * (way.half - 0.3);
          if (wet(o)) bent(zone, x - v * o, y + u * o, start, end, c % across || partly(zone) ? "near" : "mid");
        }
        // The cap that joins them, seen from the beach.
        if (mine(x, y) && wet(0)) {
          const w = way.half - 0.05, h = z - 0.5;
          beam([x + v * w, y - u * w, h], [x - v * w, y + u * w, h], 0.32, 0.32, P.wood, start, end, partly(zone) ? "near" : "mid");
          // Two boards crossed on the piles, from under the cap down to the ground or some 5 m.
          if (way.record.braced && between(way.record, way.record.braced, x, y)) {
            const t = h - 0.3, deep = min(5, t - max(plan.foot(x, y, start + 0.01), SEA) - 0.3), at = (e, z) => [x - v * w * 0.94 * e, y + u * w * 0.94 * e, z];
            if (deep > 0.8) for (const e of [-1, 1]) beam([at(e, t)[0] + u * 0.22 * e, at(e, t)[1] + v * 0.22 * e, t], [at(-e, t)[0] + u * 0.22 * e, at(-e, t)[1] + v * 0.22 * e, t - deep], 0.09, 0.28, P.wood, start, end, "mid");
          }
        }
      }
    }
  }

  for (const [track, from, to, k] of square.tracks) {
    yield;
    rails(track, from, to, k);
  }
  function near(track, s, [x, y]) {
    const [a, b] = track.at(s);
    return railway(track.record) && hypot(a - x, b - y) < 3.2;
  }
  function layer(id) {
    let sum = 0;
    for (const c of id) sum = (sum * 3 + c.charCodeAt(0)) % 7;
    return sum;
  }
  // Whether a walk begins or ends within a piece of a railway.
  function straddles(track, from, to) {
    if (to - from < 0.5 || track.level === null || !railway(track.record)) return false;
    const walk = [0.02, 0.5, 0.98].map((t) => {
      const [x, y] = track.at(from + (to - from) * t);
      return plan.phases(x, y, max(track.start, FROM), track.end, (z) => z.kind === "road" || z.kind === "deck" || z.kind === "cross").some(({ found }) => found?.zone.kind === "walk");
    });
    return walk.some((w) => w !== walk[0]);
  }
  function rails(track, from, to, k) {
    if (straddles(track, from, to)) {
      const half = (from + to) / 2;
      rails(track, from, half, k), rails(track, half, to, k);
      return;
    }
    const { record } = track, wide = record.wide ?? (record.third ? GAUGES.standard : null) ?? { ...GAUGES, cable: 1.067, electric: 1.067, horse: 1.435 }[record.gauge] ?? 1.435;
    const a = track.at(from), b = track.at(to), m = track.at((from + to) / 2);
    const level = (c, s) => {
      if (track.level === null) return null;
      if (typeof track.level === "number") return track.level;
      const i = c[4], p = track.level[min(i, track.level.length - 1)], q = track.level[min(i + 1, track.level.length - 1)];
      return p == null || q == null ? null : p + (q - p) * ((s - track.arc[i]) / (track.arc[i + 1] - track.arc[i]));
    };
    const across = (c, o) => {
      // The mean direction at the end of a piece, so that the next one joins.
      const s = c === a ? from : to, [, , p, q] = track.at(max(0, s - 0.8)), [, , e, f] = track.at(min(track.length, s + 0.8)), l = hypot(p + e, q + f) || 1;
      return [c[0] - ((q + f) / l) * o, c[1] + ((p + e) / l) * o];
    };
    const own = level(m, (from + to) / 2);
    // Of two tracks that run together each keeps to its own side of the middle.
    const { hand = 0 } = track, half = ([, , , , i, t]) => (track.apart[i] + (track.apart[i + 1] - track.apart[i]) * t) / 2;
    const keep = (c, o) => (hand > 0 ? max(o, -half(c)) : hand < 0 ? min(o, half(c)) : o), room = hand ? min(half(a), half(b)) : 9;
    const lines = [-wide / 2, wide / 2].filter((o) => o * hand >= 0 || room > wide / 2);
    // Cars of both gauges share the rail on the right, and the narrow ones have a rail of their own between the two.
    const third = record.third ? GAUGES.narrow / 2 - ASIDE : null, every = third === null ? lines : [...lines, third];
    for (const { start, end, found } of plan.phases(m[0], m[1], max(track.start, FROM), track.end, (z) => z.kind === "road" || z.kind === "deck" || z.kind === "cross")) {
      const steam = railway(record);
      if (steam && own !== null && found?.zone.kind === "walk" && abs(found.z - own) < 0.8) {
        // Where a walk crosses it only the rails show, and they go up on it and down again.
        const n = 6, year = max(start, FROM) + 0.01, top = (c) => plan.top(c[0], c[1], year)?.z ?? found.z;
        for (const o of every) for (let i = 0, p = null; i <= n; i++) {
          const [x, y, u, v] = track.at(from + ((to - from) * i) / n), q = [x - v * o, y + u * o, 0];
          q[2] = top(q) - 0.02;
          if (p) beam(p, q, 0.06, 0.13, P.rail, start, end, "mid");
          p = q;
        }
        continue;
      }
      const paved = found && !["walk", "track", "fill", "yard", "bank"].includes(found.zone.kind) && (own === null || abs(found.z - own) < 0.8);
      if (paved) {
        // Rails in the street, with its own paving between them, planks or brick.
        const w = wide / 2 + 0.42, corners = [across(a, keep(a, -w)), across(b, keep(b, -w)), across(b, keep(b, w)), across(a, keep(a, w))];
        const poly = corners.flatMap(([x, y]) => [x, y, SEAM]), year = end === Infinity ? start + 0.01 : (start + end) / 2;
        const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l;
        const look = [record.gauge === "cable" ? M.cable : M.street, round(wide * 100), found.zone.mat, 7];
        // Where tracks meet, the planks of one lie on those of the other, and the rails of all lie on top.
        const busy = steam && square.tracks.some(([t, f, e]) => t !== track && t.start < track.end && track.start < t.end && near(t, (f + e) / 2, m)), up = busy ? 0.02 + 0.003 * layer(record.id) : 0.02;
        for (const cell of found.zone.body ? [poly] : drape(poly, ground.lines)) {
          const first = faces.count;
          for (let i = 0; i < cell.length; i += 3) {
            const x = cell[i], y = cell[i + 1];
            point(x, y, found.zone.z(x, y) + up, from + (x - a[0]) * u + (y - a[1]) * v, (y - a[1]) * u - (x - a[0]) * v, look, start, end);
          }
          fan(first, cell.length / 3);
        }
        for (const o of [...(busy ? lines : []), ...(third === null ? [] : [third])]) beam([...across(a, o), found.zone.z(a[0], a[1]) - 0.02], [...across(b, o), found.zone.z(b[0], b[1]) - 0.02], 0.06, 0.13, P.rail, start, end, "mid");
        if (record.gauge === "electric" && k % 12 === 6) trolley(m, found.zone, start, end, track, hand, 2 * room);
        continue;
      }
      const bed = (c) => ground.ground(c[0], c[1]);
      // Where the heights of the record end within a piece, the rest of it lies on the ground.
      const rest = (c, s) => (own === null ? null : level(c, s)) ?? (bed(c) ?? SEA + 3.2) + 0.34;
      const za = rest(a, from), zb = rest(b, to), zm = (za + zb) / 2;
      const foot = ground.bottom(m[0], m[1]), high = record.trestle ? zm - foot > 0.9 : zm - foot > (bed(m) === null ? 0 : 1.8);
      const place = (c, o, z) => [...across(c, o), z];
      for (const o of every) beam(place(a, o, za - 0.06), place(b, o, zb - 0.06), 0.07, 0.13, P.rail, start, end, "mid");
      const n = record.piles === false ? 0 : max(1, round((to - from) / 0.62));
      for (let i = 0; i < n; i++) {
        const s = from + ((i + 0.5) * (to - from)) / n, c = track.at(s), [x, y, u, v] = c, z = za + ((zb - za) * (i + 0.5)) / n - 0.21, w = wide / 2 + 0.52 + 0.06 * chance(x, y);
        const p = hand ? keep(c, -w) : -w, q = hand ? keep(c, w) : w;
        beam([x - v * p, y + u * p, z], [x - v * q, y + u * q, z], 0.2, 0.17, P.tie, start, end);
      }
      const strip = (c1, c2, o1, o2, drop, mat) => {
        if (hand) [o1, o2] = [o1, o2].map((o) => keep(b, keep(a, o)));
        if (o2 - o1 < 0.01) return;
        const p = place(a, o1, za - drop[0]), q = place(b, o1, zb - drop[0]), r = place(b, o2, zb - drop[1]), t = place(a, o2, za - drop[1]);
        if (drop[2] !== undefined) {
          const down = (e, z) => min(z, (ground.ground(e[0], e[1]) ?? ground.bottom(e[0], e[1])) - 0.05);
          if (drop[2] === 0) p[2] = down(p, p[2]), q[2] = down(q, q[2]);
          else r[2] = down(r, r[2]), t[2] = down(t, t[2]);
        }
        quad(p, q, r, t, [[from, o1], [to, o1], [to, o2], [from, o2]], [mat, round(wide * 100), 0, 7], start, end);
      };
      strip(a, b, -wide / 2 - 0.55, wide / 2 + 0.55, [0.125, 0.125], M.ties);
      // piles: false is a track between the planks of a dock, which has the piles. Its ties are flat.
      if (record.piles === false) continue;
      if (!high) {
        const w = wide / 2 + 0.75;
        strip(a, b, -w, w, [0.19, 0.19], M.ballast);
        strip(a, b, -w - 0.95, -w, [0.55, 0.19, 0], M.ballast);
        strip(a, b, w, w + 0.95, [0.19, 0.55, 1], M.ballast);
      } else {
        for (const o of lines) beam(place(a, o, za - 0.5), place(b, o, zb - 0.5), 0.3, 0.4, P.wood, start, end, "mid");
        if (k % 2 === 0) {
          // A bent: cap, four legs and, when it is high, braces crossed on it.
          const [x, y, u, v] = a, t = za - 0.72, side = (o, z) => [x - v * o, y + u * o, z], f = max(ground.bottom(x, y) - 0.4, SEA - 1.4), tall = t - f;
          beam(side(-wide / 2 - 0.9, t), side(wide / 2 + 0.9, t), 0.32, 0.32, P.wood, start, end, "mid");
          for (const o of hand ? [hand] : [-1, 1]) {
            post(...side(o * 0.45, 0).slice(0, 2), f, t, 0.15, P.pile, start, end);
            const out = o * (wide / 2 + 0.55), lean = min(1.6, tall * 0.13) * o;
            post(...side(out, 0).slice(0, 2), f, t, 0.15, P.pile, start, end, "mid", [-v * lean, u * lean]);
            if (tall > 3.4) for (let h = f + 0.7; h < t - 2.2; h += 5) {
              const e = min(t, h + 4.6), reach = (z) => out + (lean * (t - z)) / tall;
              beam(side(reach(h), h), side(-reach(e), e), 0.08, 0.24, P.wood, start, end, "mid");
            }
          }
        }
      }
      if (record.gauge === "electric" && k % 12 === 6) trolley(m, null, start, end, track, hand, 2 * room, zm, record.arms);
    }
  }
  // Two poles, the wire between them, and the wire that the car runs under.
  function trolley([x, y, u, v], zone, start, end, track, hand, apart, level, arms) {
    let reach = 3.2;
    if (zone?.way) {
      const w = zone.way, i = zone.i, [p, q] = w.points[i], [e, f] = w.dirs[i], o = (y - q) * e - (x - p) * f;
      reach = [w.half - w.walks[0] + 0.35 - o, w.half - w.walks[1] + 0.35 + o];
      if (e * u + f * v < 0) reach.reverse();
    } else reach = [reach, hand ? reach + apart : reach];
    const z = (level ?? zone.z(x, y)) + 5.7, ends = [1, -1].map((e, i) => [x - v * e * reach[i], y + u * e * reach[i]]);
    // Two tracks hang from one pair of poles.
    if (hand < 0) return line(track, start, end, x, y, z);
    // With `arms`, two tracks have one pole between them, with a bracket to either side.
    if (hand && arms) {
      const at = (o, high) => [x + v * (apart / 2 + o), y - u * (apart / 2 + o), z + high], [a, b] = at(0, 0);
      post(a, b, z - 7.2, z + 2.4, 0.13, P.pole, start, end);
      beam(at(-2.1, 0.9), at(2.1, 0.9), 0.09, 0.11, P.pole, start, end, "mid");
      for (const e of [-1, 1]) for (const [o, low] of [[0.85, 0], [0.5, 0.3]]) beam(at(e * o, 0.86), at(0, low), 0.07, 0.09, P.pole, start, end, "mid");
      wires.add([x, y, z + 0.86], [start, end]), wires.add([x, y, z + 0.1], [start, end]);
      return line(track, start, end, x, y, z);
    }
    for (const [a, b] of ends) post(a, b, z - 7.2, z + 1, 0.12, P.pole, start, end);
    wires.add([ends[0][0], ends[0][1], z + 0.7], [start, end]), wires.add([x, y, z + 0.1], [start, end]);
    wires.add([x, y, z + 0.1], [start, end]), wires.add([ends[1][0], ends[1][1], z + 0.7], [start, end]);
    line(track, start, end, x, y, z);
  }
  function line(track, start, end, x, y, z) {
    // As far as the next pair of poles, or the end of the track.
    let near = 0, best = Infinity;
    for (let i = 0; i < track.dirs.length; i++) {
      const [a, b] = track.points[i], [u, v] = track.dirs[i], l = track.arc[i + 1] - track.arc[i], t = max(0, min(l, (x - a) * u + (y - b) * v)), d = hypot(a + u * t - x, b + v * t - y);
      if (d < best) best = d, near = track.arc[i] + t;
    }
    const base = plan.top(x, y, start + 0.01)?.z ?? ground.bottom(x, y), step = 6;
    let last = null;
    for (let s = near; s <= min(track.length, near + 36.1); s += step) {
      const [a, b] = track.at(s), here = (ground.ground(a, b) ?? base) - (ground.ground(x, y) ?? base), p = [a, b, z + here * +(track.level === null)];
      if (last) wires.add(last, [start, end]), wires.add(p, [start, end]);
      last = p;
    }
  }

  // Walls of stone with a coping, or of timber with a cap. level is the top at each point of
  // the line, height counts from the ground beside it. posts are places of square piers, in
  // metres along the line, and width is the thickness.
  for (const [wall, from, to] of square.walls) {
    yield;
    const { start, end, record, level } = wall, stone = record.surface === "stone", thick = record.width ?? 0.35, cap = stone ? P.stone : P.wood, deep = min(0.2, (record.height ?? 1) * 0.6);
    const beside = (c) => [-0.5, 0.5].map((d) => { const x = c[0] - c[3] * d, y = c[1] + c[2] * d; return plan.top(x, y, max(start, FROM) + 0.01)?.z ?? ground.bottom(x, y); });
    const top = (c) => (typeof level === "number" ? level : level ? level[c[4]] + (level[c[4] + 1] - level[c[4]]) * c[5] : max(...beside(c)) + (record.height ?? 1.5));
    const n = max(1, ceil((to - from) / 4)), marks = [...new Set([...Array.from({ length: n + 1 }, (_, k) => from + ((to - from) * k) / n), ...wall.arc.filter((s) => s > from && s < to)])].sort((a, b) => a - b);
    for (let k = 1; k < marks.length; k++) {
      const [s, t] = [marks[k - 1], marks[k]];
      if (t - s < 0.02) continue;
      const p = wall.at(s + 0.001), q = wall.at(t - 0.001), z = [top(p), top(q)], f = [min(...beside(p)) - 0.3, min(...beside(q)) - 0.3];
      if (z[0] <= f[0] && z[1] <= f[1]) continue;
      // At a corner of the line each face ends on the line that halves it, and the copings meet.
      const bent = [[s, wall.at(s - 0.001), p], [t, q, wall.at(t + 0.001)]].map(([m, u, v]) => (m < 0.01 || m > wall.length - 0.01 ? 0 : max(-1, min(1, (u[2] * v[3] - u[3] * v[2]) / (1 + u[2] * v[2] + u[3] * v[3])))));
      for (const side of stone ? [-1, 1] : [0]) {
        const d = side * (thick / 2 - 0.04), [e, o] = [d * bent[0], -d * bent[1]], g = [p[0] - p[3] * d + p[2] * e, p[1] + p[2] * d + p[3] * e], h = [q[0] - q[3] * d + q[2] * o, q[1] + q[2] * d + q[3] * o];
        quad([...g, min(f[0], z[0])], [...h, min(f[1], z[1])], [...h, z[1]], [...g, z[0]], [[s, z[0] - f[0]], [t, z[1] - f[1]], [t, 0], [s, 0]], [M.wall, stone ? 1 : 0, 0, 3], start, end);
      }
      const [e, o] = bent.map((v) => (stone ? (abs(v) * thick) / 2 : 0));
      beam([p[0] - p[2] * e, p[1] - p[3] * e, z[0] - deep / 2], [q[0] + q[2] * o, q[1] + q[3] * o, z[1] - deep / 2], thick, deep, cap, start, end, "mid");
    }
    for (const s of (record.posts ?? []).filter((s) => s >= from && (s < to || to === wall.length))) {
      const c = wall.at(max(0.001, min(wall.length - 0.001, s))), z = top(c) + 0.42, foot = min(...beside(c)) - 0.3, at = (h) => [c[0], c[1], h];
      beam(at(foot), at(z - 0.2), 0.46, 0.46, cap, start, end, "mid");
      beam(at(z - 0.2), at(z - 0.08), 0.62, 0.62, cap, start, end, "mid");
      beam(at(z - 0.08), at(z + 0.06), 0.36, 0.36, cap, start, end, "mid");
    }
  }

  // A close fence of upright boards. Each board is a face of its own, sawn off a little
  // higher or lower than the next, with its foot some way above the ground. The rails
  // and the posts are behind, to the left of the line. A record may add what faces the street:
  // a ledge so many metres below the top, a base board so high, and capped posts at metres along it,
  // or a band, one broad board along the top, and posts so thick, without a cap.
  // With `board` and `gap` it is one of palings, so many metres wide and apart.
  for (const fence of square.fences) {
    yield;
    const { start, end, record } = fence, rise = record.foot ?? 0.05, wide = record.board ?? 0.19, n = max(1, round(fence.length / (wide + (record.gap ?? 0)))), pitch = fence.length / n, step = record.gap ? wide : pitch;
    const base = (x, y) => plan.top(x, y, max(start, FROM) + 0.01)?.z ?? plan.ground.bottom(x, y);
    const top = (c) => {
      const { level } = fence;
      if (typeof level === "number") return level;
      return level ? level[c[4]] + (level[c[4] + 1] - level[c[4]]) * c[5] : base(c[0], c[1]) + (record.height ?? 1.8);
    };
    // Only a heavy timber from point to point, on square posts.
    if (record.timber) {
      const t = record.timber, thick = record.thick ?? t, c = fence.at(0.001), d = fence.at(fence.length - 0.001);
      beam([c[0], c[1], top(c)], [d[0], d[1], top(d)], 0.12, t, P.wood, start, end);
      for (const s of record.posts ?? []) { const [x, y, ...e] = fence.at(max(0.001, s)); beam([x, y, base(x, y) - 0.3], [x, y, top([x, y, ...e]) + t / 2], thick, thick, P.wood, start, end); }
      continue;
    }
    for (let k = 0; k < n; k++) {
      const p = fence.at(k * pitch), q = fence.at(k * pitch + step), luck = chance(p[0], p[1], 3), off = 0.05 * (luck - 0.5);
      const f = [p, q].map((c) => base(c[0], c[1]) + rise + 0.09 * (chance(p[1], p[0], 5) - 0.5)), z = [top(p) + off, top(q) + off];
      quad([p[0], p[1], f[0]], [q[0], q[1], f[1]], [q[0], q[1], z[1]], [p[0], p[1], z[0]], [[0, 0], [step, 0], [step, z[1] - f[1]], [0, z[0] - f[0]]], [M.wall, record.paint === "grey" ? 8 : 9, 0, floor(luck * 250)], start, end);
    }
    const m = max(1, round(fence.length / 2.4)), behind = (s, d) => ((c) => [c[0] - c[3] * d, c[1] + c[2] * d, c])(fence.at(s));
    for (let k = 0; k <= m; k++) {
      const [x, y, c] = behind(min(fence.length - 0.05, max(0.05, (k * fence.length) / m)), 0.12), foot = base(c[0], c[1]);
      beam([x, y, foot - 0.3], [x, y, top(c) - 0.12], 0.1, 0.1, P.wood, start, end);
      if (k === m) break;
      const [u, v, d] = behind(((k + 1) * fence.length) / m - 0.001, 0.045), [s, t] = behind((k * fence.length) / m, 0.045);
      for (const h of [0.2, 0.75]) {
        const at = (e) => { const g = base(e[0], e[1]) + rise; return g + (top(e) - g) * h; };
        beam([s, t, at(fence.at((k * fence.length) / m))], [u, v, at(d)], 0.05, 0.1, P.wood, start, end);
      }
    }
    const face = (s, d, z) => ((c) => [c[0] + c[3] * d, c[1] - c[2] * d, z(c)])(fence.at(s));
    if (record.band) for (let k = 0, m = max(1, round(fence.length / 4)); k < m; k++) {
      const z = (c) => top(c) - record.band / 2;
      beam(face(max(0.01, (k * fence.length) / m), 0.05, z), face(min(fence.length - 0.01, ((k + 1) * fence.length) / m), 0.05, z), 0.06, record.band, P.wood, start, end);
    }
    if (record.ledge || record.base) for (let k = 0, m = max(1, round(fence.length / 4)); k < m; k++) {
      const a = max(0.01, (k * fence.length) / m), b = min(fence.length - 0.01, ((k + 1) * fence.length) / m);
      if (record.ledge) for (const h of [0, record.ledge]) { const z = (c) => top(c) - h; beam(face(a, 0.05, z), face(b, 0.05, z), 0.14, 0.05, P.white, start, end, "mid"); }
      if (record.base) { const z = (c) => base(c[0], c[1]) + rise + record.base / 2; beam(face(a, 0.02, z), face(b, 0.02, z), 0.05, record.base, P.white, start, end, "mid"); }
    }
    for (const s of record.posts ?? []) {
      const at = (d) => face(s, 0.06, (c) => (d === null ? base(c[0], c[1]) - 0.2 : top(c) + d));
      if (record.thick) { beam(at(null), at(0.05), record.thick, record.thick, P.white, start, end); continue; }
      beam(at(null), at(0.14), 0.2, 0.2, P.white, start, end, "mid");
      beam(at(0.14), at(0.22), 0.42, 0.42, P.white, start, end, "mid");
      beam(at(0.22), at(0.3), 0.26, 0.26, P.white, start, end, "mid");
    }
  }

  // Poles stand a while with fewer arms than they have at last.
  const armAt = (pole, i) => pole.z + pole.high - 0.45 - 0.62 * i;
  for (const pole of square.poles) {
    yield;
    const { x, y, u, v, z, start, end, arms, high: tall } = pole;
    if (!(end > start)) continue;
    post(x, y, z - 1.2, z + tall, 0.15, P.pole, start, end);
    if (pole.bulb < end) {
      // A lamp of the first electric street lights: a bare bulb under a shade, on an arm over the street.
      const from = pole.bulb, q = (out, h) => [x - v * out, y + u * out, z + h], h = 4.9;
      beam(q(0, h + 0.3), q(1.5, h + 0.3), 0.05, 0.05, P.iron, from, end, "mid");
      beam(q(0, h - 0.5), q(0.8, h + 0.28), 0.035, 0.035, P.iron, from, end);
      post(...q(1.5, 0).slice(0, 2), z + h + 0.16, z + h + 0.22, 0.27, P.white, from, end, "near");
      post(...q(1.5, 0).slice(0, 2), z + h + 0.2, z + h + 0.3, 0.05, P.iron, from, end, "near");
      post(...q(1.5, 0).slice(0, 2), z + h - 0.06, z + h + 0.16, 0.09, P.bulb, from, end);
    }
    for (let i = 0; i < arms; i++) {
      const since = max(start, pole.first + 1.3 * i), h = armAt(pole, i), w = 1.35;
      if (since >= end) break;
      beam([x + v * w, y - u * w, h], [x - v * w, y + u * w, h], 0.09, 0.12, P.wood, since, end, "mid");
      for (const o of [-1.2, -0.5, 0.5, 1.2]) {
        post(x - v * o, y + u * o, h + 0.05, h + 0.2, 0.035, P.glass, since, end, "near");
        const last = pole.last;
        if (!last) continue;
        const g = armAt(last, i) + 0.18, a = [last.x - last.v * o, last.y + last.u * o], b = [x - v * o, y + u * o], sag = 0.45 + 0.35 * chance(i, o, x);
        let from = [...a, g];
        for (let k = 1; k <= 4; k++) {
          const f = k / 4, to = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, g + (h + 0.18 - g) * f - 4 * sag * f * (1 - f)];
          wires.add(from, [since, end]), wires.add(to, [since, end]);
          from = to;
        }
      }
    }
  }
  for (const { x, y, z, start, end } of square.lamps) {
    yield;
    post(x, y, z - 0.2, z + 3.1, 0.06, P.iron, start, end);
    post(x, y, z - 0.05, z + 0.7, 0.11, P.iron, start, end, "near");
    beam([x, y, z + 3.1], [x, y, z + 3.52], 0.24, 0.24, P.lamp, start, end, "mid");
    beam([x, y, z + 3.52], [x, y, z + 3.62], 0.34, 0.34, P.iron, start, end, "near");
  }
  // A young street tree: a bare stem, limbs that rise and fork, and a spray of leaves on the end of
  // each. The limbs are the same in winter, when the sprays are twigs.
  function limbed(x, y, z, tall, wide, start, end) {
    const luck = (k) => chance(x, y, k), foot = 0.035 + tall * 0.011, bend = [0.03 * tall * (luck(1) - 0.5), 0.03 * tall * (luck(2) - 0.5)];
    const stem = (t) => [x + bend[0] * t * t * 2, y + bend[1] * t * t * 2, z + tall * t], many = tall < 4.5 ? 5 : 8;
    const rod = (p, q, r, where) => post(q[0], q[1], p[2], q[2], r, P.bark, start, end, where, [p[0] - q[0], p[1] - q[1]]);
    const spray = ([u, v, w], size, k) => leaves.add([u, v, w - size * 0.42, size], [16 + min(0.99, (size * 1.2) / 40), luck(k)], [start, end]);
    const joints = [-0.03, 0.2, 0.42, 0.62, 0.84];
    for (let k = 0; k < 4; k++) rod(stem(joints[k]), stem(joints[k + 1]), foot * [1, 0.82, 0.56, 0.3][k], "mid");
    for (let k = 0; k < many; k++) {
      const from = 0.27 + (0.36 * k) / many, turn = 2.4 * k + 6.28 * luck(3), out = (wide / 2) * (0.62 + 0.3 * luck(k + 10)) * (1 - 0.35 * (k / many)), up = from + 0.2 + 0.2 * luck(k + 20);
      const p = stem(from), way = (r, a = 0) => [p[0] + cos(turn + a) * r, p[1] + sin(turn + a) * r];
      // First out, then up.
      const elbow = [...way(out * 0.55), z + tall * (from + 0.09)], tip = [...way(out), z + tall * up], r = foot * (0.48 - 0.026 * k);
      rod(p, elbow, r, "mid"), rod(elbow, tip, r * 0.66, "mid");
      for (const s of [-1, 1]) {
        const q = [...way(out * (0.86 + 0.24 * luck(k + 30)), s * 0.55), z + tall * (up - 0.03 + 0.1 * luck(k + 40 + s))];
        rod(elbow, q, r * 0.42, "near");
        spray(q, tall * 0.19, k + 60 + s);
      }
      spray(tip, tall * 0.24, k + 50);
    }
    spray(stem(0.88), tall * 0.25, 5), spray(stem(0.72), tall * 0.24, 6);
  }
  // A clipped hedge is a solid mass with a rough skin of twigs.
  function hedge(x, y, a, b, start, end, at) {
    const l = hypot(a - x, b - y), n = max(1, round(l / 1.6)), tall = FENCES[9], wide = 1.05, on = (t) => [x + (a - x) * t, y + (b - y) * t];
    for (let k = 0; k < n; k++) {
      const p = on(k / n), q = on((k + 1) / n), zp = at(...p), zq = at(...q);
      if (zp === null || zq === null) continue;
      const mid = (tall - 0.3) / 2;
      beam([...p, zp + mid], [...q, zq + mid], wide, tall + 0.3, P.hedge, start, end, "mid");
    }
    for (let k = 0, m = ceil(l / 0.16); k < m; k++) {
      const luck = chance(x, y, k), [u, v] = on((k + 0.5) / m), side = (k % 3) - 1, z = at(u, v), size = 0.5 + 0.25 * luck;
      if (z === null) continue;
      const [p, q] = [u + (((b - y) / l) * side * wide) / 2, v - (((a - x) / l) * side * wide) / 2];
      leaves.add([p, q, z + (side ? 0.1 + (tall - 0.55) * chance(y, x, k) : tall - size * 0.72), size], [22 + (size * 1.5) / 40, 0.5 + 0.49 * luck], [start, end]);
    }
  }
  // What yards.js planted and fenced.
  const plant = (kind, x, y, a, b, z, start, end) => {
    if (kind > 9) {
      // What a record plants. The width of a tree is that of its crown, of a trunk that of its foot.
      const luck = chance(x, y);
      if (kind < 13) leaves.add([x, y, z - 0.12, a], [kind + min(0.99, b / 40), luck], [start, end]);
      // The herbs of open ground, see herbs.js.
      if (kind > 19) leaves.add([x, y, z - 0.03, a], [kind + min(0.99, b / 40), luck], [start, end]);
      // A stone lies deep in the ground.
      if (kind === 16) {
        // Rounds that shrink and lean over one another. A wide one is a heap of earth, or an old root.
        const r = (b || a * 1.7) / 2, turn = 6.28 * luck, paint = b > 0.4 ? P.stump : P.stone;
        for (const [wide, from, to, off] of [[0.96, -0.2, 0.42, 0], [0.8, 0.3, 0.7, 0.16], [0.52, 0.6, 1, 0.3]]) {
          const [u, v] = [cos(turn + off * 9) * r * off, sin(turn + off * 9) * r * off];
          post(x + u * 1.6, y + v * 1.6, z + a * from, z + a * to, r * wide, paint, start, end, "near", [-u * 0.9, -v * 0.9]);
          post(x - v - u * 0.8, y + u - v * 0.8, z + a * from, z + a * (to - 0.13), r * wide * 0.72, paint, start, end, "near", [v * 0.6, u * 0.6]);
        }
      }
      // A garden tree is in leaf down to the grass: a second card without a trunk, a step aside.
      if (kind === 10) leaves.add([x + 0.3, y - 0.3, z + 0.1, a * 0.8], [15 + min(0.99, ((b || a) * 0.92) / 40), chance(y, x)], [start, end]);
      if (kind === 15) limbed(x, y, z, a, b || a * 0.7, start, end);
      if (kind === 10) post(x, y, z - 0.2, z + a * 0.42, 0.05 + a * 0.011, P.stump, start, end);
      if (kind === 12) post(x, y, z - 0.2, z + a * 0.3, 0.06 + a * 0.009, P.stump, start, end);
      // A fir of the old wood that was left standing: the boughs begin above the middle of the trunk.
      if (kind === 17) {
        const foot = 0.08 + a * 0.011;
        post(x, y, z - 0.2, z + a * 0.3, foot, P.bark, start, end), post(x, y, z + a * 0.3, z + a * 0.62, foot * 0.8, P.bark, start, end);
        // Round trunks end nearer to the eye than crowns. A square core in them goes as far, or the crown hangs in the sky.
        beam([x, y, z - 0.2], [x, y, z + a * 0.62], foot * 1.1, foot * 1.1, P.bark, start, end, "mid");
        leaves.add([x, y, z + a * 0.42, a * 0.58], [12 + min(0.99, (b || a * 0.2) / 40), luck], [start, end]);
      }
      if (kind === 14) post(x, y, z - 0.2, z + a, (b || 0.5 + 0.5 * luck) / 2, P.stump, start, end, "mid");
      if (kind === 13) {
        // Thinner in steps, with the stubs of a few boughs.
        const foot = (b || 0.25 + a * 0.016) / 2;
        for (let k = 0; k < 4; k++) post(x, y, k ? z + (a * k) / 4 : z - 0.2, z + (a * (k + 1)) / 4, foot * (1 - 0.23 * k), P.stump, start, end);
        for (let k = 0; k < 7; k++) {
          const turn = 2.4 * k + 6 * luck, up = z + a * (0.45 + 0.075 * k), l = (0.5 + chance(y, x, k)) * 0.05 * a;
          beam([x, y, up], [x + cos(turn) * l, y + sin(turn) * l, up + l * 0.25], min(0.07, foot), min(0.07, foot), P.stump, start, end, "mid");
        }
      }
      low = min(low, z), high = max(high, z + a);
    } else {
      leaves.add([x, y, z - 0.12, a], [kind, chance(x, y)], [start, end]);
      low = min(low, z), high = max(high, z + a);
      if (!kind && a > 2.5) post(x, y, z - 0.2, z + a * 0.42, 0.05 + a * 0.011, P.stump, start, end);
    }
  };
  for (const [kind, x, y, a, b, start, end, seen] of square.yards) {
    yield;
    if (kind < 2 || kind > 9) {
      for (const [from, to, z] of lives(plan, x, y, start, end, seen)) plant(kind, x, y, a, b, z, from, to);
    } else {
      const at = (p, q) => plan.earth(p, q, max(start, FROM) + 0.01);
      if (at(x, y) === null) continue;
      // A fence from a point to another, two rails and its boards as one face.
      if (kind === 9) { hedge(x, y, a, b, start, end, at); continue; }
      const l = hypot(a - x, b - y), n = max(1, ceil(l / 5)), tall = FENCES[kind], look = [M.wall, kind === 8 ? 2 : kind, 0, floor(chance(x, y) * 250)];
      for (let k = 0; k < n; k++) {
        const p = [x + ((a - x) * k) / n, y + ((b - y) * k) / n], q = [x + ((a - x) * (k + 1)) / n, y + ((b - y) * (k + 1)) / n], zp = at(...p), zq = at(...q);
        if (zp === null || zq === null) continue;
        quad([...p, zp], [...q, zq], [...q, zq + tall], [...p, zp + tall], [[(l * k) / n, tall], [(l * (k + 1)) / n, tall], [(l * (k + 1)) / n, 0], [(l * k) / n, 0]], look, start, end);
      }
      // The posts of the high boards stand on the right of the line.
      if (kind > 4 && kind < 8) for (let k = 0, m = max(1, round(l / 2.4)); k <= m; k++) {
        const p = x + ((a - x) * k) / m + ((b - y) / l) * 0.08, q = y + ((b - y) * k) / m - ((a - x) / l) * 0.08, foot = at(p, q);
        if (foot !== null) beam([p, q, foot - 0.1], [p, q, foot + tall - 0.12], 0.12, 0.12, kind === 7 ? P.bark : P.fence, start, end, "mid");
      }
    }
  }

  // The last row is always the life. Not every driver takes an infinite attribute.
  const flat = (rows, types) => ({ count: rows.count, lists: rows.lists.map((l, i) => new types[i](i === types.length - 1 ? l.map((v) => min(v, 9999)) : l)) });
  const solid = [Float32Array, Float32Array, Float32Array, Uint8Array, Float32Array];
  return {
    faces: { ...flat(faces, [Float32Array, Float32Array, Uint8Array, Float32Array]), index: Uint32Array.from(index.concat(sides)), tops: index.length },
    beams: { near: flat(beams.near, solid), mid: flat(beams.mid, solid) },
    posts: { near: flat(posts.near, solid), mid: flat(posts.mid, solid) },
    wires: flat(wires, [Float32Array, Float32Array]),
    leaves: flat(leaves, [Float32Array, Float32Array, Float32Array]),
    low, high,
  };
}

// How bare the ground of a yard is trodden, 0 to 255. Each row is a line, how many metres to each
// side of it and how bare. Over as much again it goes back to grass.
function bare(worn, x, y) {
  let most = 0;
  for (const { line, wide, share = 1 } of worn) for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], u = line[i][0] - a, v = line[i][1] - b, t = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v)));
    most = max(most, share * min(1, max(0, 2 - hypot(x - a - t * u, y - b - t * v) / wide)));
  }
  return round(255 * most);
}

// How near a place is to the outline of its yard, 255 on it and 0 from eight metres inside.
function rim(outline, x, y) {
  let near = 8;
  for (let i = 0, n = outline.length; i < n; i += 2) {
    const a = outline[i], b = outline[i + 1], u = outline[(i + 2) % n] - a, v = outline[(i + 3) % n] - b, t = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v)));
    near = min(near, hypot(x - a - t * u, y - b - t * v));
  }
  return round(255 * (1 - near / 8));
}

function within(ring, x, y) {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd;
  }
  return odd;
}
