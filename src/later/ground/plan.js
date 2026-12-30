// The records of data/later/ground as a plan: convex zones with a life, which one lies on
// top, and how high it is. No drawing here, so that check-ground.mjs can ask the same.
import { span } from "../../time.js";
import { whole } from "../../spare.js";
import { SEA } from "./base.js";
import { SEAM, EDGE, KERB, CUT, box, carve, holds, slice, split, area } from "./clip.js";

export const SQUARE = 250;
// The first day that anything here is seen. What the records have for 1878 and
// before is in the baked town already.
export const FROM = 1878.45;
export const M = { plank: 0, walk: 1, dirt: 2, brick: 3, path: 4, deck: 5, cross: 6, fill: 7, ballast: 8, ties: 9, street: 10, side: 11, wall: 12, cable: 13, gravel: 14 };
const LIFT = { plank: 0.055, dirt: 0.04, brick: 0.055, path: 0.03, gravel: 0.045 };
const KERBED = 0.16, LIP = 0.15;
const RANK = { yard: 0, fill: 0, deck: 1e4, walk: 2e4, road: 3e4, paved: 3.5e4, cross: 4e4 };
const WHARF = -51.6; // the decks of the waterfront
const DIG = 2.4;
const BANK = 30; // metres that the bank of a street may run at most, with the lots cut along it
const RISE = 0.4; // metres that such lots lie above the street
// The land of a yard or the bank of a cut street. A street that lies lower is cut through it.
const earthen = ({ kind }) => kind === "yard" || kind === "bank";
const { min, max, abs, hypot, floor } = Math;
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function life(record) {
  const [start, end] = span(record);
  return [start <= FROM ? FROM : start, end];
}

// A line with a mitre at each point, so that strips along it meet without gaps.
export class Way {
  constructor(points) {
    const at = this.points = points.filter(([x, y], i) => !i || hypot(x - points[i - 1][0], y - points[i - 1][1]) > 0.05);
    this.arc = [0];
    this.dirs = [];
    for (let i = 1; i < at.length; i++) {
      const dx = at[i][0] - at[i - 1][0], dy = at[i][1] - at[i - 1][1], l = hypot(dx, dy);
      this.arc.push(this.arc[i - 1] + l);
      this.dirs.push([dx / l, dy / l]);
    }
    this.length = this.arc.at(-1);
    // Metres left of the line for each metre of offset.
    this.mitres = at.map((_, i) => {
      const [a, b] = this.dirs[max(0, i - 1)], [c, d] = this.dirs[min(i, this.dirs.length - 1)];
      const k = max(0.35, 1 + a * c + b * d);
      return [-(b + d) / k, (a + c) / k];
    });
  }
  side(i, offset) {
    const [x, y] = this.points[i], [u, v] = this.mitres[i];
    return [x + u * offset, y + v * offset];
  }
  // The same s metres along in the segment i, with the mitres at its ends.
  spot(i, s, offset) {
    if (s <= this.arc[i]) return this.side(i, offset);
    if (s >= this.arc[i + 1]) return this.side(i + 1, offset);
    const [x, y] = this.points[i], [u, v] = this.dirs[i], d = s - this.arc[i];
    return [x + u * d - v * offset, y + v * d + u * offset];
  }
  // The point s metres along, its direction and the segment it is in.
  at(s) {
    const { arc, points, dirs } = this;
    let i = 0, j = arc.length - 1;
    while (j - i > 1) {
      const m = (i + j) >> 1;
      if (arc[m] <= s) i = m;
      else j = m;
    }
    const [a, b] = points[i], [u, v] = dirs[i], t = s - arc[i];
    return [a + u * t, b + v * t, u, v, i, t / (arc[i + 1] - arc[i])];
  }
}

// The tracks of a rail record. apart is the distance between the middles of two tracks,
// one number or one at each point of the line, which runs between them. Where it is 0
// the two are one, and each of them is drawn from the middle of the line outward.
export const apartAt = ({ apart }, i) => (Array.isArray(apart) ? apart[min(i, apart.length - 1)] : apart) ?? 0;
function rails(record) {
  const way = new Way(record.line);
  if (!record.line.some((_, i) => apartAt(record, i) > 0)) return [way];
  return [1, -1].map((hand) => {
    const one = new Way(way.points.map((_, i) => way.side(i, (hand * apartAt(record, i)) / 2)));
    return Object.assign(one, { hand, apart: way.points.map((_, i) => apartAt(record, i)) });
  });
}

// At once, or in small steps so that no picture waits for it.
//
// Most of the time goes into asking the old ground for its height: along each street, up its
// banks and around the yards. What came of that is in `measured`, lists of numbers in the order
// in which they were needed. Who plans the same records on the same ground gives them as `known`,
// and is done in a tenth of the time. See known.js.
export const plan = (records, ground, known) => whole(planning(records, ground, known));
export function* planning(records, ground, known = null) {
  const zones = [], ways = [], tracks = [], others = [], terraces = [], measured = [];
  let serial = 0;
  // The next list, if it is known, or null for one that is to be measured and kept.
  const next = () => {
    if (!known) return null;
    if (measured.length === known.length) throw Error("The ground was measured for other streets");
    return known[measured.push(known[measured.length]) - 1];
  };
  const keep = (list) => (measured.push(list), list);
  const spotted = records.filter((r) => r.kind === "yard" && r.outline && r.spots).flatMap((r) => {
    const [from, to] = life(r);
    return plate(r, from, to, 0).map(({ poly }) => ({ from, to, poly, box: box(poly) }));
  });
  for (const record of records) {
    yield;
    const [start, end] = life(record);
    if (!(end > max(start, FROM))) continue;
    if (record.kind === "street" && record.line?.length > 1) {
      const way = new Way(record.line);
      if (way.points.length < 2) continue;
      const walks = record.walks ?? [0, 0], half = (record.width ?? 10) / 2;
      Object.assign(way, {
        record, start, end, half, walks: typeof walks === "number" ? [walks, walks] : walks,
        surface: record.surface in LIFT ? record.surface : "dirt",
        level: record.level ?? null, ties: [],
        // Metres that its banks run for each metre of height, if it was cut to its level.
        bank: record.level != null && record.bank > 0 ? record.bank : 0,
        // How deep the lots on its left and right were cut with it.
        lots: record.lots ?? [0, 0],
      });
      ways.push(way);
    } else if (record.outline && ["deck", "fill"].includes(record.kind)) {
      zones.push(...plate(record, start, end, serial++));
    } else if (record.kind === "yard" && record.outline) {
      zones.push(...terrace(record, start, end, serial++));
    } else if (record.kind === "deck" && record.line?.length > 1) {
      // A bridge, as wide as it says along its line.
      const way = new Way(record.line), wide = (record.width ?? 6) / 2, high = (i) => (Array.isArray(record.level) ? record.level[min(i, record.level.length - 1)] : record.level ?? SEA + 3.4);
      way.dirs.forEach((_, i) => {
        const outline = [...way.side(i, -wide), ...way.side(i + 1, -wide), ...way.side(i + 1, wide), ...way.side(i, wide)];
        zones.push(...plate({ ...record, outline, level: [high(i), high(i + 1), high(i + 1), high(i)] }, start, end, serial++));
      });
    } else if (record.kind === "rail" && record.line?.length > 1) {
      for (const track of rails(record)) tracks.push(Object.assign(track, { record, start, end, half: 0, level: record.level ?? null }));
    } else if (["wall", "board fence", "pole line"].includes(record.kind) && record.line?.length > 1)
      others.push(Object.assign(new Way(record.line), { record, start, end, level: record.level ?? null }));
  }
  // A deck or a fill as triangles or, if it is convex, in one piece.
  function plate(record, start, end, n) {
    const ring = [];
    for (let i = 0; i < record.outline.length; i += 2) {
      const x = record.outline[i], y = record.outline[i + 1], k = ring.length;
      if (!k || hypot(x - ring[k - 1][0], y - ring[k - 1][1]) > 0.03) ring.push([x, y]);
    }
    if (ring.length > 1 && hypot(ring[0][0] - ring.at(-1)[0], ring[0][1] - ring.at(-1)[1]) < 0.03) ring.pop();
    if (ring.length < 3) return [];
    let sum = 0, long = 0, dir = [1, 0];
    ring.forEach(([x, y], i) => {
      const [a, b] = ring[(i + 1) % ring.length], l = hypot(a - x, b - y);
      sum += x * b - a * y;
      if (l > long) long = l, dir = [(a - x) / l, (b - y) / l];
    });
    if (sum < 0) ring.reverse();
    const levels = Array.isArray(record.level) ? record.level : null;
    const plane = levels ? fit(ring, sum < 0 ? levels.slice().reverse() : levels) : null;
    const flat = levels ? 0 : record.level ?? SEA + 3.4;
    const body = {
      record, start, end, kind: record.kind, dir, origin: ring[0], ring,
      mat: record.kind === "deck" ? M.deck : record.surface === "plank" ? M.deck : record.surface === "dirt" || record.surface === "gravel" ? M.gravel : M.fill,
      rank: RANK[record.kind] + n, piles: record.piles ?? record.kind === "deck",
      z: plane ? (x, y) => plane[0] * x + plane[1] * y + plane[2] : () => flat,
    };
    return parts(ring).map((poly) => ({ ...body, body, poly, box: box(poly) }));
  }

  // A yard cut and filled to one level, with banks of earth from its outline to the old
  // ground. bank is how far they run for each metre of height.
  function terrace(record, start, end, n) {
    const flat = plate(record, start, end, n);
    if (!flat.length) return [];
    if (record.spots) return relief(record, flat);
    const { body } = flat[0], { ring } = body, level = record.level, run = record.bank ?? 1.5;
    const z = (x, y) => {
      const under = ground.ground(x, y), d = apart(ring, x, y) / run;
      return LIFT.dirt + (under === null || !d ? level : max(level - d, min(level + d, under)));
    };
    // On each side as far as the longest bank.
    const far = next(), outer = far ?? box(ring.flatMap(([x, y]) => [x, y, 0])), [l, b, r, t] = outer;
    for (let side = 0; side < 4 && !far; side++) {
      const upright = side % 2 === 0, [from, to] = upright ? [b, t] : [l, r], way = side < 2 ? -1 : 1, edge = outer[side];
      let far = 0;
      for (let k = 0; k <= 40; k++) {
        const v = from + ((to - from) * k) / 40;
        for (let d = 0; d < 12; d += 0.25) {
          const under = upright ? ground.ground(edge + way * d, v) : ground.ground(v, edge + way * d);
          if (under === null || abs(under - level) <= d / run) { far = max(far, d); break; }
        }
      }
      outer[side] = edge + way * (far + 0.3);
    }
    if (!far) keep(outer);
    const [w, s, e, h] = outer;
    let rest = [[w, s, EDGE, e, s, EDGE, e, h, EDGE, w, h, EDGE]];
    for (const { poly } of flat) rest = rest.flatMap((p) => carve(p, poly, SEAM)[0]);
    // The bank ends where the measured land of a yard with spots begins.
    for (const { from, to, box: [a, c, d, f], poly } of spotted)
      if (from <= start && end <= to && a < e && d > w && c < h && f > s) rest = rest.flatMap((p) => carve(p, poly, SEAM)[0]);
    const nearby = spotted.filter(({ from, to, box: [a, c, d, f] }) => from <= start && end <= to && a < e && d > w && c < h && f > s);
    const taken = (x, y) => nearby.some(({ poly }) => holds(poly, x, y)) && apart(ring, x, y) > 0;
    Object.assign(body, { z, outer, covers: (x, y) => x > outer[0] && x < outer[2] && y > outer[1] && y < outer[3] && !taken(x, y) });
    terraces.push(body);
    const seams = { x: ring.map((p) => p[0]), y: ring.map((p) => p[1]), step: record.step };
    return [
      ...flat.map((zone) => ({ ...zone, poly: zone.poly.map((v, i) => (i % 3 === 2 ? SEAM : v)), z })),
      ...rest.map((poly) => ({ ...body, body, poly, box: box(poly), bank: seams })),
    ];
  }

  // Uneven land whose heights are known at a number of spots. A smooth surface goes
  // through them, and over the last metres inside the outline it returns to the old ground.
  // With walled it keeps its heights up to the outline, for a wall stands there.
  function relief(record, flat) {
    const { body } = flat[0], { ring } = body, outer = box(ring.flatMap(([x, y]) => [x, y, 0])), fade = record.fade ?? 10, step = record.step ?? 2.5;
    const surface = through(record.spots, next() ?? keep(weights(record.spots))), nodes = new Map();
    const node = (i, j) => {
      const key = i * 100003 + j;
      let z = nodes.get(key);
      if (z === undefined) {
        const x = i * step, y = j * step, under = ground.ground(x, y), k = record.walled ? 1 : ease(-apart(ring, x, y, true) / fade), wanted = surface(x, y);
        // Beyond the squares of trenches() nothing takes the old ground away, so a yard there only fills.
        nodes.set(key, z = under === null ? (k > 0 ? wanted : SEA) : under + (record.above ? max(wanted - under, 0.09) : wanted - under) * k);
      }
      return z;
    };
    const z = (x, y) => {
      const i = floor(x / step), j = floor(y / step), s = x / step - i, t = y / step - j;
      return LIFT.dirt + (node(i, j) * (1 - s) + node(i + 1, j) * s) * (1 - t) + (node(i, j + 1) * (1 - s) + node(i + 1, j + 1) * s) * t;
    };
    Object.assign(body, { z, outer, inside: (x, y) => -apart(ring, x, y, true), covers: (x, y) => x >= outer[0] && x <= outer[2] && y >= outer[1] && y <= outer[3] && apart(ring, x, y, true) < 0 });
    terraces.push(body);
    return flat.map((zone) => ({ ...zone, poly: zone.poly.map((v, i) => (i % 3 === 2 ? SEAM : v)), z, bank: { x: [], y: [], step } }));
  }
  // The land on a date where the old ground is under: with the yards that were levelled by
  // then, and the banks of the streets that were cut.
  function land(x, y, year, under) {
    const yard = terraces.find(({ start, end, covers }) => start <= year && year < end && covers(x, y)), z = yard ? yard.z(x, y) : under;
    return z === null ? null : min(z, bankAt(x, y, year));
  }
  // The old ground, or the uneven land of a yard with spots, which its own heights shape.
  function soil(x, y, year) {
    const yard = terraces.find(({ start, end, covers, inside }) => inside && start <= year && year < end && covers(x, y));
    return yard ? yard.z(x, y) - LIFT.dirt : ground.ground(x, y);
  }
  // The land under a street on the day it was made.
  const before = (way, x, y) => land(x, y, way.start, ground.ground(x, y));
  // How high the banks of the cut streets let the land rise at a place. Where two of them
  // meet the lower one counts.
  function bankAt(x, y, year) {
    let z = Infinity;
    for (const way of cuts) {
      const { start, end, box: [l, b, r, t], half, bank } = way, room = half + BANK;
      if (!(start <= year && year < end) || x < l - room || x > r + room || y < b - room || y > t + room) continue;
      const [d, p, q, i] = toward(way, x, y);
      if (d >= BANK) continue;
      // Behind the lots, and past the last of them, the bank begins again.
      const [a, c] = way.points[i], [u, v] = way.dirs[i], along = way.arc[i] + (x - a) * u + (y - c) * v, past = max(0, -along, along - way.length);
      const lot = way.lots[(y - c) * u - (x - a) * v > 0 ? 0 : 1], up = lot ? min(d, RISE * bank + hypot(max(0, d - lot), past)) : d;
      z = min(z, height(way, p, q, i) + min(d, LIP) + up / bank + LIFT.dirt);
    }
    return z;
  }

  // Which street lies on top where two meet.
  const worth = { path: 0, dirt: 10, gravel: 15, plank: 30, brick: 40 };
  // The others meet a street that was cut, for the land around it follows that one. Of two
  // that were cut the one with the cars goes on evenly.
  const carries = (w) => tracks.some((track) => [0.2, 0.5, 0.8].every((k) => toward(track, ...w.at(w.length * k).slice(0, 2))[0] < w.half));
  const value = (w) => (w.bank ? (carries(w) ? 400 : 200) : 0) + (w.level !== null ? 100 : 0) + worth[w.surface] + min(30, w.half);
  for (const way of ways) {
    yield;
    way.value = value(way);
  }
  ways.sort((a, b) => a.value - b.value || (a.record.id < b.record.id ? -1 : 1));
  ways.forEach((way, i) => {
    way.order = i;
    way.box = box(way.points.flatMap(([x, y]) => [x, y, 0]));
  });
  const cuts = ways.filter((way) => way.bank);

  // In the surveyed town a street without a height of its own is level from side to
  // side and even along its length. It leaves the slope by no more than DIG metres.
  for (const way of ways) {
    if (way.surface === "path") continue;
    const n = max(1, Math.round(way.length / 4)), step = way.length / n, raw = [], told = next();
    if (told) {
      if (told.length) way.profile = { step, z: told };
      yield;
      continue;
    }
    let any = false;
    for (let k = 0; k <= n; k++) {
      const [x, y, u, v] = way.at(k * step);
      const found = [];
      for (const e of [-0.85, -0.45, 0, 0.45, 0.85]) {
        const a = x - v * e * way.half, b = y + u * e * way.half;
        if (!(ground.town(a, b) > 0)) continue;
        const z = soil(a, b, way.start);
        if (z !== null) found.push(z);
      }
      // The middle one, so that the edge of a bluff does not pull the street down.
      raw.push(found.length > 2 ? found.sort((p, q) => p - q)[found.length >> 1] : null), any ||= found.length > 2;
    }
    yield;
    if (any) way.profile = { step, z: raw.map((z, i) => {
      if (z === null) return null;
      let sum = 0, all = 0;
      for (let k = -4; k <= 4; k++) if (raw[i + k] != null) sum += raw[i + k] * (5 - abs(k)), all += 5 - abs(k);
      return sum / all;
    }) };
    keep(way.profile?.z ?? []);
  }
  function graded(way, x, y, i, under) {
    const { step, z } = way.profile, fade = ground.town(x, y);
    if (!fade) return under;
    const [a, b] = way.points[i], [u, v] = way.dirs[i], s = max(0, min(way.length, way.arc[i] + (x - a) * u + (y - b) * v)) / step;
    const k = min(z.length - 2, floor(s)), p = z[k], q = z[k + 1];
    if (p === null || q === null) return under;
    const even = p + (q - p) * (s - k), off = under - even;
    // Over the edge of a bluff it goes on level, on a fill or on posts.
    const over = -off - DIG, down = over > 0 ? over * (1 - ease(over / 1.9)) : 0;
    return under + (even + (off > DIG ? off - DIG : -down) - under) * fade;
  }

  const near = grid(50);
  for (const way of ways)
    for (let i = 0; i < way.dirs.length; i++) {
      const [a, b] = way.points[i], [c, d] = way.points[i + 1], r = way.half + 2;
      near.add([way, i], [min(a, c) - r, min(b, d) - r, max(a, c) + r, max(b, d) + r]);
    }
  // Where the axes of two streets cross, or where one ends in the other.
  const corners = [];
  for (const way of ways) {
    yield;
    const seen = new Set();
    for (let i = 0; i < way.dirs.length; i++) {
      const [a, b] = way.points[i], [c, d] = way.points[i + 1], r = way.half + 2;
      for (const [other, j] of near.over([min(a, c) - r, min(b, d) - r, max(a, c) + r, max(b, d) + r])) {
        if (other === way || min(way.end, other.end) <= max(way.start, other.start)) continue;
        if (other.order > way.order && (other.level !== null || way.level !== null || (way.profile && other.profile)) && !seen.has(other)) {
          seen.add(other);
          way.ties.push(other);
        }
        const [e, f] = other.points[j], [u, v] = way.dirs[i], [p, q] = other.dirs[j], turn = u * q - v * p;
        if (abs(turn) > 0.35) {
          const s = ((e - a) * q - (f - b) * p) / turn, t = ((e - a) * v - (f - b) * u) / turn;
          const long = way.arc[i + 1] - way.arc[i], far = other.arc[j + 1] - other.arc[j];
          if (s < -other.half - 2 || s > long + other.half + 2 || t < -way.half - 2 || t > far + way.half + 2) continue;
          const first = i === 0, last = i === way.dirs.length - 1, begin = j === 0, stop = j === other.dirs.length - 1;
          // Inside a line the next segment takes over at the bend.
          if ((s < -0.01 && !first) || (s > long + 0.01 && !last) || (t < -0.01 && !begin) || (t > far + 0.01 && !stop)) continue;
          const mark = [other.order, Math.round((a + u * s) / 2), Math.round((b + v * s) / 2)].join();
          if (seen.has(mark)) continue;
          seen.add(mark);
          corners.push({ way, i, s: way.arc[i] + s, other, j, t: other.arc[j] + t, x: a + u * s, y: b + v * s, turn: abs(turn) });
        }
      }
    }
  }

  const plates = grid(50);
  for (const z of zones) plates.add(z, z.box);
  function deckAt(x, y, a, b) {
    let top = null;
    for (const z of plates.at(x, y))
      if (z.start < b && z.end > a && holds(z.poly, x, y)) top = max(top ?? -Infinity, z.z(x, y));
    return top;
  }
  function own(way, x, y, i) {
    const under = way.bank ? null : before(way, x, y);
    let z = null;
    if (way.level !== null) {
      if (typeof way.level === "number") z = way.level;
      else {
        const [a, b] = way.points[i], [u, v] = way.dirs[i], long = way.arc[i + 1] - way.arc[i];
        const t = max(0, min(1, ((x - a) * u + (y - b) * v) / long));
        const from = way.level[min(i, way.level.length - 1)], to = way.level[min(i + 1, way.level.length - 1)];
        if (from != null && to != null) z = from + (to - from) * t;
      }
    }
    // Never into the bay, whatever the ground at the end of the line. Planks lie no lower
    // than the wharves they run between, though the printed heights are 1.5 m less there.
    const low = way.surface === "path" ? -Infinity : way.surface === "plank" ? WHARF : SEA + 1.35;
    if (z !== null) z = max(z, low, SEA + 1.35);
    // A survey says where the street was raised. Between its corners the ground may be higher.
    if (z !== null) return under === null ? z : max(z, way.profile ? graded(way, x, y, i, under) : under);
    if (under !== null) return max(low, way.profile ? graded(way, x, y, i, under) : under);
    return deckAt(x, y, way.start, way.end) ?? max(low, SEA + 1.35);
  }
  // The nearest place in the strip of a street, and how far it is.
  function toward(way, x, y) {
    let best = null;
    for (let i = 0; i < way.dirs.length; i++) {
      const [a, b] = way.points[i], [u, v] = way.dirs[i], long = way.arc[i + 1] - way.arc[i];
      const s = (x - a) * u + (y - b) * v, o = (y - b) * u - (x - a) * v;
      const t = max(0, min(long, s)), h = max(-way.half, min(way.half, o)), d = hypot(s - t, o - h);
      if (!best || d < best[0]) best = [d, a + u * t - v * h, b + v * t + u * h, i];
      if (!d) break;
    }
    return best;
  }
  function height(way, x, y, i) {
    const z = own(way, x, y, i);
    let add = 0, all = 0, most = 0;
    for (const other of way.ties) {
      const far = way.level !== null || other.level !== null ? 80 : 45, r = other.half + far, [l, b, e, t] = other.box;
      if (x < l - r || x > e + r || y < b - r || y > t + r) continue;
      const [d, p, q, j] = toward(other, x, y);
      if (d > far) continue;
      const gap = height(other, p, q, j) - own(way, p, q, toward(way, p, q)[3]);
      if (abs(gap) > 11) continue;
      const w = 1 - ease(d / max(4, min(far, abs(gap) * 9)));
      const pull = w / (1.0001 - w) * (1 + other.order * 0.01);
      add += pull * gap, all += pull, most = max(most, w);
    }
    return all ? z + (add * most) / all : z;
  }
  // Whether a street climbs to another at a corner, where the bends of the old ground
  // are too far apart for its curve.
  function curved(way) {
    if (way.curved !== undefined) return way.curved;
    way.curved = way.ties.some((other) => {
      for (let s = 0; s <= way.length; s += min(20, way.length / 2)) {
        const [x, y, , , i] = way.at(s), [d, p, q, j] = toward(other, x, y);
        if (d < other.half + 20 && abs(height(other, p, q, j) - own(way, p, q, i)) > 0.8) return true;
      }
      return false;
    });
    return way.curved;
  }
  // How wide the bank of a cut street is, s metres along it on its left, 0, or its right, 1.
  // It is the same between the ends of the pieces above and in trenches().
  function reachAt(way, hand, s) {
    const { step, far } = way.reach[hand], k = max(0, min(far.length - 1, s / step)), i = min(far.length - 2, floor(k));
    return far[i] + (far[i + 1] - far[i]) * (k - i);
  }
  const strip = (way, i, from, to) => {
    const a = way.side(i, from), b = way.side(i + 1, from), c = way.side(i + 1, to), d = way.side(i, to);
    return [...a, SEAM, ...b, i === way.dirs.length - 1 ? EDGE : SEAM, ...c, SEAM, ...d, i ? SEAM : EDGE];
  };
  for (const way of ways) {
    yield;
    const { half, walks: [left, right], surface } = way, common = { way, start: way.start, end: way.end, record: way.record };
    const l = half - left, r = right - half;
    for (let i = 0; i < way.dirs.length; i++) {
      const z = (lift) => (x, y) => height(way, x, y, i) + lift, dir = way.dirs[i], origin = way.points[i], arc = way.arc[i];
      const lay = (from, to, marks, more) => {
        const poly = strip(way, i, from, to);
        poly[2] = marks[0], poly[8] = marks[1];
        if (area(poly) > 0.05) zones.push({ ...common, i, dir, origin, arc, poly, box: box(poly), half: to - from, ...more });
      };
      // A stretch of a planked street can still be earth.
      const [from, to] = way.record.unpaved ?? [0, 0], bare = arc + 0.5 * (way.arc[i + 1] - arc);
      lay(r, l, [right ? SEAM : EDGE, left ? SEAM : EDGE], { kind: "road", mat: bare > from && bare < to ? M.gravel : M[surface], rank: RANK.road + way.order, z: z(LIFT[surface]) });
      const walk = { kind: "walk", mat: M.walk, rank: RANK.walk + way.order, z: z(LIFT[surface] + KERBED) };
      if (left) lay(l, half, [KERB, EDGE], walk);
      if (right) lay(-half, r, [EDGE, KERB], walk);
    }
    // Paving that came later lies on the street from its date on, at the height of the old
    // surface, and goes on through the corners.
    for (const paved of way.record.paved ?? []) {
      const [from, to] = paved.along ?? [0, way.length], [a, b] = paved.across ?? [r, l], start = max(way.start, life(paved)[0]);
      if (!(start < way.end)) continue;
      for (let i = 0; i < way.dirs.length; i++) {
        const [s, t] = [max(from, way.arc[i]), min(to, way.arc[i + 1])];
        if (t - s < 0.05) continue;
        const poly = [...way.spot(i, s, a), SEAM, ...way.spot(i, t, a), SEAM, ...way.spot(i, t, b), SEAM, ...way.spot(i, s, b), SEAM];
        zones.push({
          ...common, start, i, dir: way.dirs[i], origin: way.points[i], arc: way.arc[i], poly, box: box(poly), half: b - a, laid: true,
          kind: "road", mat: M[paved.surface], rank: RANK.paved + way.order, z: (x, y) => height(way, x, y, i) + LIFT[surface],
        });
      }
    }
  }
  // The banks of a street that was cut. On each side a strip of earth goes from its edge to
  // where the old ground begins, and is as wide as it has to be there.
  for (const way of cuts) {
    way.reach = [];
    for (const hand of [1, -1]) {
      const n = max(1, Math.round(way.length)), step = way.length / n, far = [], told = next();
      if (told) {
        way.reach.push({ step, far: told });
        continue;
      }
      for (let k = 0; k <= n; k++) {
        const [x, y, u, v] = way.at(k * step);
        let d = 0;
        for (let e = 0; e < BANK; e += 0.25) {
          const a = x - v * hand * (way.half + e), b = y + u * hand * (way.half + e), under = soil(a, b, way.start);
          if (under !== null && under > bankAt(a, b, way.start) + 0.02) d = e + 0.6;
        }
        far.push(min(d, BANK - 0.1));
        yield;
      }
      // Even along the street, and never narrower than the bank.
      way.reach.push({ step, far: keep(far.map((_, k) => max(...far.slice(max(0, k - 4), k + 5)))) });
    }
    const z = (x, y) => min((soil(x, y, way.start) ?? Infinity) + LIFT.dirt, bankAt(x, y, way.start));
    const body = { record: way.record, start: way.start, end: way.end, kind: "bank", mat: M.gravel, rank: RANK.yard + serial++, piles: false, z, bank: { x: [], y: [], step: way.record.step } };
    for (const hand of [0, 1]) for (let i = 0; i < way.dirs.length; i++) {
      const long = way.arc[i + 1] - way.arc[i], n = max(1, Math.round(long / 4)), sign = hand ? -1 : 1, dir = way.dirs[i], origin = way.points[i];
      const at = (k, room) => {
        const o = sign * (way.half + room);
        if (k === 0 || k === n) return way.side(k ? i + 1 : i, o);
        return [origin[0] + (dir[0] * long * k) / n - dir[1] * o, origin[1] + (dir[1] * long * k) / n + dir[0] * o];
      };
      for (let k = 0; k < n; k++) {
        const [a, b] = [k, k + 1].map((m) => reachAt(way, hand, way.arc[i] + (long * m) / n));
        if (a < 0.05 && b < 0.05) continue;
        const quad = [at(k, 0), at(k + 1, 0), at(k + 1, b), at(k, a)], marks = [SEAM, SEAM, EDGE, SEAM];
        const poly = (hand ? [1, 0, 3, 2] : [0, 1, 2, 3]).flatMap((m, j) => [...quad[m], marks[j]]);
        if (area(poly) > 0.05) zones.push({ ...body, body, dir, origin, poly, box: box(poly) });
      }
    }
  }
  // Planks to cross on, from walk to walk.
  for (const { way, s, other, j, t, turn, x, y } of corners) {
    yield;
    const roll = other.half - max(...other.walks);
    if (way.record.crossings === false) continue;
    if (other.surface === "path" || way.surface === "path" || !(way.walks[0] || way.walks[1]) || !other.walks.some(Boolean) || roll < 2 || turn < 0.6) continue;
    // Not where the street merely ends short of the other or its line bends.
    const open = other.record.crossings === true && (t < 1 || t > other.length - 1);
    if (s < -1 || s > way.length + 1 || (!open && (t < 1 || t > other.length - 1))) continue;
    const [u, v, i] = way.at(max(0, min(way.length, s))).slice(2);
    for (const side of [0, 1]) {
      const walk = way.walks[side];
      if (!walk) continue;
      const o = (side ? -1 : 1) * (way.half - walk / 2), w = min(1.7, walk) / 2, long = roll / turn;
      // Skewed streets: the ends follow the kerb of the other.
      const [p, q] = other.dirs[j], along = t + o * (u * q - v * p);
      // A street with `crossings` that begins or ends here has planks on the side on which it runs.
      if (open && (along < walk || along > other.length - walk)) continue;
      const lean = (u * p + v * q) / (u * q - v * p);
      const at = (e, h) => [x + u * (e - h * lean) - v * h, y + v * (e - h * lean) + u * h];
      const from = other.half - other.walks[0], to = other.half - other.walks[1], up = u * q - v * p > 0;
      const near = -(up ? from : to) / turn, far = (up ? to : from) / turn;
      const poly = [at(near, o - w), at(far, o - w), at(far, o + w), at(near, o + w)].flatMap(([a, b], k) => [a, b, k % 2 ? SEAM : EDGE]);
      if (area(poly) < 0.5 || long > 40) continue;
      const start = max(way.start, other.start), end = min(way.end, other.end);
      zones.push({
        way: other, start, end, record: other.record, i: j, dir: [u, v], origin: [x, y], arc: 0, poly, box: box(poly), half: 2 * w, kind: "cross", mat: M.cross,
        rank: RANK.cross + way.order, z: ((lift) => (a, b) => height(other, a, b, toward(other, a, b)[3]) + lift)(LIFT[other.surface] + 0.035),
      });
    }
  }
  zones.forEach((z, i) => (z.id = i));
  if (known && measured.length !== known.length) throw Error("The ground was measured for more streets");

  const index = grid(25);
  for (const z of zones) index.add(z, z.box);
  // Track on a bed or a bridge of its own. One walks on its ties where nothing else is.
  const beds = grid(25);
  for (const track of tracks)
    for (let i = 0; i < track.dirs.length; i++) {
      const [a, b] = [track.side(i, -1.35), track.side(i + 1, -1.35)], [c, d] = [track.side(i + 1, 1.35), track.side(i, 1.35)], poly = [...a, 0, ...b, 0, ...c, 0, ...d, 0];
      const [p, q] = track.points[i], [u, v] = track.dirs[i], long = track.arc[i + 1] - track.arc[i], at = (k) => (typeof track.level === "number" ? track.level : track.level?.[min(k, track.level.length - 1)]);
      const z = (x, y) => {
        const from = at(i), to = at(i + 1), t = max(0, min(1, ((x - p) * u + (y - q) * v) / long));
        return (from == null || to == null ? (ground.ground(x, y) ?? SEA + 3.2) + 0.34 : from + (to - from) * t) - 0.12;
      };
      const bed = { kind: "track", record: track.record, start: track.start, end: track.end, poly, box: box(poly), rank: -1, z };
      beds.add(bed, bed.box);
    }
  function bedAt(x, y, year) {
    for (const bed of beds.at(x, y)) {
      if (!(bed.start <= year && year < bed.end) || !holds(bed.poly, x, y)) continue;
      const z = bed.z(x, y), under = ground.ground(x, y);
      // Well above dry ground it is a bridge, and one passes below.
      if (under === null || (z > under - 0.3 && z < under + 1.6)) return { zone: bed, z };
    }
    return null;
  }
  // The surface that one stands on at a date, or null.
  function top(x, y, year) {
    let best = null, high = -Infinity;
    for (const z of index.at(x, y)) {
      if (!(z.start <= year && year < z.end) || !holds(z.poly, x, y)) continue;
      const h = z.z(x, y);
      // The higher rank lies on top, but a deck may pass well above a street.
      if (!best || (z.rank > best.rank ? h > high - 2 || (z.way && earthen(best)) : h > high + 0.7 && !(best.way && earthen(z)))) best = z, high = h;
    }
    return best ? { zone: best, z: high } : bedAt(x, y, year);
  }
  // The land itself, with the yards that were levelled and the streets that were cut by then.
  function earth(x, y, year) {
    return land(x, y, year, ground.ground(x, y));
  }
  // The years between a and b in which a yard is levelled or a street is cut at a place, or ends.
  function changes(x, y, a, b) {
    const found = new Set(), put = (o) => [o.start, o.end].forEach((t) => t > a && t < b && found.add(t));
    for (const yard of terraces) if (yard.start < b && yard.end > a && yard.covers(x, y)) put(yard);
    for (const way of cuts) {
      const { start, end, box: [l, s, r, t], half } = way, room = half + BANK;
      if (start < b && end > a && x > l - room && x < r + room && y > s - room && y < t + room) put(way);
    }
    return [...found].sort((p, q) => p - q);
  }
  // The same, or the bed of the bay.
  function foot(x, y, year) {
    return land(x, y, year, ground.bottom(x, y));
  }
  // The dates between a and b at which the street under a point changes.
  function phases(x, y, a, b, want = () => true) {
    const cuts = [a, b], here = index.at(x, y).filter((z) => want(z) && z.start < b && z.end > a && holds(z.poly, x, y));
    for (const z of here) for (const t of [z.start, z.end]) if (t > a && t < b) cuts.push(t);
    cuts.sort((p, q) => p - q);
    const out = [];
    for (let i = 1; i < cuts.length; i++) {
      if (cuts[i] - cuts[i - 1] < 1e-6) continue;
      const mid = cuts[i] === Infinity ? cuts[i - 1] + 0.01 : (cuts[i] + cuts[i - 1]) / 2, found = top(x, y, mid), last = out.at(-1);
      if (last && last.found?.zone === found?.zone) last.end = cuts[i];
      else out.push({ start: cuts[i - 1], end: cuts[i], found });
    }
    return out;
  }

  // The heights and the years of the streets and the yards, for the shader that takes the old
  // ground away from above them. There are three layers, for at one place a street may burn, another
  // follow a year later and a yard be laid out around it: the first street, the last one and
  // the yards. A second yard at a place, years apart from the first, goes where the last street
  // would lie, if there is none or it is the first one too. Rests now and then for the page.
  function* trenches({ x: west, y: south, wide, high, cell, first, layers }) {
    const layer = 2 * wide * high, heights = new Float32Array(layers * layer), days = new Float32Array(layers * layer).fill(99);
    for (let k = 1; k < heights.length; k += 2) heights[k] = -9;
    // Of two that lie at a place together or one after the other the lower counts, from the first
    // day of the one to the last of the other.
    const cover = (k, z, within, start, end, keep = false) => {
      let from = start - first, to = min(end - first, 99);
      const old = heights[k + 1], joins = from <= days[k + 1] + 0.01 && to >= days[k] - 0.01;
      if ((within <= 0 && within <= old) || (keep && old > -9 && !joins)) return;
      if (old > 0 && within > 0 && joins) z = min(z, heights[k]), from = min(from, days[k]), to = max(to, days[k + 1]);
      heights[k] = z, heights[k + 1] = max(old, within), days[k] = from, days[k + 1] = to;
    };
    const street = (k, z, within, { start, end }) => {
      cover(k, z, within, start, end, true);
      cover(k + layer, z, within, start, end);
    };
    for (const way of ways) {
      if (way.surface === "path") continue;
      for (let n = 0; n < way.dirs.length; n++) {
        const [p, q] = way.points[n], [u, v] = way.dirs[n], long = way.arc[n + 1] - way.arc[n], room = way.half + 3;
        const [e, f] = way.points[n + 1], start = n === 0, stop = n === way.dirs.length - 1;
        for (let j = max(0, floor((min(q, f) - room - south) / cell)); j <= min(high - 1, floor((max(q, f) + room - south) / cell)); j++) {
          yield;
          for (let i = max(0, floor((min(p, e) - room - west) / cell)); i <= min(wide - 1, floor((max(p, e) + room - west) / cell)); i++) {
            const x = west + (i + 0.5) * cell, y = south + (j + 0.5) * cell;
            const s = (x - p) * u + (y - q) * v, o = (y - q) * u - (x - p) * v;
            // Past a bend the next piece goes on.
            const within = min(way.half - abs(o), start ? s : s + 2, stop ? long - s : long - s + 2);
            const k = 2 * (j * wide + i);
            if (within < -3 || (within <= 0 && within <= min(heights[k + 1], heights[k + layer + 1]))) continue;
            street(k, height(way, x, y, n) + LIFT[way.surface], within, way);
          }
        }
      }
    }
    // A cut street goes on beyond the town, and its banks take the old ground with them.
    for (const way of cuts) {
      const { box: [l, b, r, t], half } = way, room = half + BANK + 3;
      for (let j = max(0, floor((b - room - south) / cell)); j <= min(high - 1, floor((t + room - south) / cell)); j++) {
        yield;
        for (let i = max(0, floor((l - room - west) / cell)); i <= min(wide - 1, floor((r + room - west) / cell)); i++) {
          const x = west + (i + 0.5) * cell, y = south + (j + 0.5) * cell, [d, , , n] = toward(way, x, y);
          if (d > BANK + 3) continue;
          const [e, f] = way.points[n], [u, v] = way.dirs[n], s = (x - e) * u + (y - f) * v, o = (y - f) * u - (x - e) * v;
          const edge = min(n ? Infinity : s, n < way.dirs.length - 1 ? Infinity : way.length - way.arc[n] - s), run = reachAt(way, o > 0 ? 0 : 1, way.arc[n] + s);
          const within = min(edge, half + max(0, run - 0.3) - abs(o)), k = 2 * (j * wide + i);
          if (within < -3 || within <= heights[k + layer + 1]) continue;
          street(k, d ? land(x, y, way.start, ground.bottom(x, y)) + LIFT.dirt : height(way, x, y, n) + LIFT[way.surface], within, way);
        }
      }
    }
    const spareAt = (k) => heights[k + 1] === -9 || [heights, days].every((list) => list[k] === list[k - layer] && list[k + 1] === list[k + 1 - layer]);
    for (const { outer: [l, b, r, t], z, start, end, inside } of terraces)
      for (let j = max(0, floor((b - south) / cell) - 1); j <= min(high - 1, floor((t - south) / cell) + 1); j++) {
        yield;
        for (let i = max(0, floor((l - west) / cell) - 1); i <= min(wide - 1, floor((r - west) / cell) + 1); i++) {
          const x = west + (i + 0.5) * cell, y = south + (j + 0.5) * cell, k = 2 * (layer + j * wide + i);
          const within = inside ? inside(x, y) : min(x - l, r - x, y - b, t - y);
          if (inside ? within <= 0 : terraces.some((o) => o.inside && o.start <= start && end <= o.end && o.covers(x, y))) continue;
          const apart = heights[k + 1] > 0 && (start - first > days[k + 1] + 0.01 || min(end - first, 99) < days[k] - 0.01);
          cover(apart && spareAt(k - layer) ? k - layer : k, z(x, y), within, start, end);
        }
      }
    // Only the last metres inside an edge matter, and no more than a few parts of a metre. So the file is small.
    for (let k = 0; k < heights.length; k += 2) heights[k] = Math.round(heights[k] * 64) / 64, heights[k + 1] = Math.round(min(heights[k + 1], 3) * 64) / 64;
    return [heights, days];
  }

  // What lies just beyond an edge, for one that joins it at another height.
  function beside(x, y, zone, start, end) {
    const day = min(end - 0.01, max(start, FROM) + 0.3);
    let best = null, high = 0;
    for (const z of index.at(x, y)) {
      if (z === zone || !(z.start <= day && day < z.end) || (best && z.rank < best.rank) || !holds(z.poly, x, y)) continue;
      best = z, high = z.z(x, y);
    }
    // What is cut out of a street splits the rest of it along the whole line of the cut. Past the
    // cut the street goes on beyond the edge, and what lies there is hidden under it.
    if (best && best.rank < zone.rank && holds(zone.poly, x, y) && high < zone.z(x, y) + 0.7) return null;
    return best && high;
  }

  // The first day after those that beside() looks at on which another street or its planks lie
  // just beyond an edge.
  function joined(x, y, zone, start, end) {
    const days = index.at(x, y).filter((z) => z !== zone && z.way && z.start > max(start, FROM) + 0.3 && z.start < end - 0.01 && holds(z.poly, x, y)).map((z) => z.start);
    return days.length ? min(...days) : null;
  }

  // The day in the middle of a life on which a yard with a wall round it was laid out at a place.
  const walling = (x, y, start, end) => terraces.find((o) => o.record.walled && o.start > start + 0.01 && o.start < end - 0.01 && o.covers(x, y))?.start ?? null;

  // What is left of a zone under those that lie on top of it, in pieces with a life each.
  function pieces(zone) {
    if (zone.pieces) return zone.pieces;
    let list = [{ poly: zone.poly, start: zone.start, end: zone.end }];
    const above = index.over(zone.box).filter((k) => k.rank > zone.rank && k !== zone && !(k.way && k.way === zone.way && k.kind !== "cross" && (!k.laid || zone.laid)) && !(k.body && k.body === zone.body) &&
      k.start < zone.end && k.end > zone.start).sort((a, b) => b.rank - a.rank);
    for (const k of above) {
      const next = [];
      for (const p of list) {
        const a = max(p.start, k.start), b = min(p.end, k.end);
        const [outside, inside] = a < b ? carve(p.poly, k.poly, zone.kind === "walk" && k.kind === "road" ? KERB : zone.way || k.way ? CUT : SEAM) : [[p.poly], null];
        if (!inside) { next.push(p); continue; }
        const [x, y] = middle(inside), gap = abs(zone.z(x, y) - k.z(x, y));
        // A street lies in the earth of a yard or on it, unless it stands on posts.
        const bedded = k.way && earthen(zone) && !k.way.record.piles && !stilted(k, x, y);
        if (!bedded && gap > (zone.way ? 2.5 : 0.7)) { next.push(p); continue; }
        for (const poly of outside) if (area(poly) > 1e-3) next.push({ poly, start: p.start, end: p.end });
        if (p.start < a) next.push({ poly: inside, start: p.start, end: a });
        if (p.end > b) next.push({ poly: inside, start: b, end: p.end });
      }
      list = next;
      if (!list.length) break;
    }
    return (zone.pieces = list);
  }
  return { zones, ways, tracks, others, terraces, corners, top, earth, changes, foot, phases, pieces, index, ground, trenches, beside, joined, walling, curved, cuts, measured };
}

// Whether a street is open underneath here: all of it, or from where to where along its line.
export function stilted({ way }, x, y) {
  const { trestle } = way?.record ?? {};
  return Array.isArray(trestle) ? between(way.record, trestle, x, y) : trestle;
}
// Whether a place lies along the line of a record between two distances, in metres.
export function between(record, [from, to], x, y) {
  let before = 0, best = Infinity, along = 0;
  record.line.slice(1).forEach(([c, d], i) => {
    const [a, b] = record.line[i], l = hypot(c - a, d - b), f = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / (l * l)));
    const off = hypot(x - a - (c - a) * f, y - b - (d - b) * f);
    if (off < best) best = off, along = before + f * l;
    before += l;
  });
  return along >= from && along <= to;
}

export const middle = (poly) => {
  let x = 0, y = 0;
  for (let i = 0; i < poly.length; i += 3) x += poly[i], y += poly[i + 1];
  return [(3 * x) / poly.length, (3 * y) / poly.length];
};

// A piece cut along the bends of the ground.
export function drape(poly, lines) {
  const { across, along, corners } = lines(box(poly));
  const cells = slice(slice([poly], across, 0), along, 1);
  if (!corners) return cells;
  const out = [], [xs, ys] = corners;
  for (const cell of cells) {
    const [x, y] = middle(cell), i = below(xs, x), j = below(ys, y);
    if (i < 0 || j < 0 || i >= xs.length - 1 || j >= ys.length - 1) { out.push(cell); continue; }
    out.push(...slant(cell, xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j]));
  }
  return out;
}
const slant = (cell, a, b, dx, dy) => split(cell, a, b, dx, dy).filter(Boolean);
function below(axis, v) {
  if (v < axis[0] || v > axis.at(-1)) return -1;
  let i = 0, j = axis.length - 1;
  while (j - i > 1) {
    const m = (i + j) >> 1;
    if (axis[m] <= v) i = m;
    else j = m;
  }
  return i;
}

// Things by squares.
export function grid(size) {
  const cells = new Map(), key = (i, j) => i * 100003 + j, f = (v) => Math.floor(v / size), none = [];
  return {
    cells,
    add(thing, [l, b, r, t]) {
      for (let i = f(l); i <= f(r); i++)
        for (let j = f(b); j <= f(t); j++) {
          const k = key(i, j), list = cells.get(k);
          if (list) list.push(thing);
          else cells.set(k, [thing]);
        }
    },
    at: (x, y) => cells.get(key(f(x), f(y))) ?? none,
    over([l, b, r, t]) {
      const found = new Set();
      for (let i = f(l); i <= f(r); i++) for (let j = f(b); j <= f(t); j++) for (const thing of cells.get(key(i, j)) ?? none) found.add(thing);
      return [...found];
    },
  };
}

// How far a place lies outside a ring, 0 inside or, if asked, below 0.
function apart(ring, x, y, signed = false) {
  let least = Infinity, inside = false;
  for (let i = 0, n = ring.length; i < n; i++) {
    const p = ring[i], q = ring[i + 1 === n ? 0 : i + 1], a = p[0], b = p[1], u = q[0] - a, v = q[1] - b, t = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v)));
    least = min(least, hypot(x - a - t * u, y - b - t * v));
    if (b > y !== q[1] > y && x < a + (u * (y - b)) / v) inside = !inside;
  }
  return inside ? (signed ? -least : 0) : least;
}

// A smooth surface through spots [x, y, z]: one hyperbola on each, and a mean. First how much
// each of them weighs.
const near = (x, y, [a, b]) => Math.sqrt((x - a) ** 2 + (y - b) ** 2 + 16);
function weights(spots) {
  const n = spots.length;
  const rows = spots.map(([x, y, z]) => [...spots.map((p) => near(x, y, p)), 1, z]);
  rows.push([...spots.map(() => 1), 0, 0]);
  for (let i = 0; i <= n; i++) {
    let best = i;
    for (let j = i + 1; j <= n; j++) if (abs(rows[j][i]) > abs(rows[best][i])) best = j;
    [rows[i], rows[best]] = [rows[best], rows[i]];
    for (let j = i + 1; j <= n; j++) {
      const k = rows[j][i] / rows[i][i];
      if (k) for (let m = i; m <= n + 1; m++) rows[j][m] -= k * rows[i][m];
    }
  }
  const w = new Array(n + 1);
  for (let i = n; i >= 0; i--) {
    let v = rows[i][n + 1];
    for (let j = i + 1; j <= n; j++) v -= rows[i][j] * w[j];
    w[i] = v / rows[i][i];
  }
  return w;
}
function through(spots, w) {
  const n = spots.length;
  return (x, y) => spots.reduce((s, p, i) => s + w[i] * near(x, y, p), w[n]);
}

// The plane through the corners of a ring, by least squares.
function fit(ring, levels) {
  const n = ring.length, mx = ring.reduce((s, p) => s + p[0], 0) / n, my = ring.reduce((s, p) => s + p[1], 0) / n;
  const z = ring.map((_, i) => levels[min(i, levels.length - 1)]), mz = z.reduce((s, v) => s + v, 0) / n;
  let xx = 0, xy = 0, yy = 0, xz = 0, yz = 0;
  ring.forEach(([x, y], i) => {
    const a = x - mx, b = y - my, c = z[i] - mz;
    xx += a * a, xy += a * b, yy += b * b, xz += a * c, yz += b * c;
  });
  const det = xx * yy - xy * xy;
  if (abs(det) < 1e-6) return [0, 0, mz];
  const p = (xz * yy - yz * xy) / det, q = (yz * xx - xz * xy) / det;
  return [p, q, mz - p * mx - q * my];
}

// A ring as convex pieces: ears joined again as long as they stay convex.
export function parts(ring) {
  const n = ring.length, turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const convex = (r) => r.every((q, i) => turn(ring[r.at(i - 1)], ring[q], ring[r[(i + 1) % r.length]]) > -1e-6);
  const all = ring.map((_, i) => i), out = [];
  if (convex(all)) out.push(all);
  else {
    const left = all.slice();
    let guard = 4 * n * n;
    while (left.length > 3 && guard-- > 0) {
      let best = -1;
      for (let i = 0; i < left.length; i++) {
        const a = ring[left.at(i - 1)], b = ring[left[i]], c = ring[left[(i + 1) % left.length]];
        if (turn(a, b, c) <= 1e-9) continue;
        if (left.some((k) => ring[k] !== a && ring[k] !== b && ring[k] !== c && turn(a, b, ring[k]) >= 0 && turn(b, c, ring[k]) >= 0 && turn(c, a, ring[k]) >= 0)) continue;
        best = i;
        break;
      }
      // Points in one line make no ear and may go.
      if (best < 0) best = left.findIndex((_, i) => abs(turn(ring[left.at(i - 1)], ring[left[i]], ring[left[(i + 1) % left.length]])) < 1e-9);
      if (best < 0) break;
      const tri = [left.at(best - 1), left[best], left[(best + 1) % left.length]];
      if (turn(...tri.map((k) => ring[k])) > 1e-9) out.push(tri);
      left.splice(best, 1);
    }
    if (left.length === 3 && turn(...left.map((k) => ring[k])) > 1e-9) out.push(left);
    // Join two pieces with an edge in common if the whole is convex.
    for (let again = true; again; ) {
      again = false;
      search: for (let p = 0; p < out.length; p++)
        for (let q = p + 1; q < out.length; q++)
          for (let i = 0; i < out[p].length; i++) {
            const a = out[p][i], b = out[p][(i + 1) % out[p].length], j = out[q].indexOf(b);
            if (j < 0 || out[q][(j + 1) % out[q].length] !== a) continue;
            const first = [...out[p].slice(i + 1), ...out[p].slice(0, i + 1)], second = [...out[q].slice(j + 1), ...out[q].slice(0, j + 1)];
            const whole = [...first, ...second.slice(1, -1)];
            if (new Set(whole).size !== whole.length || !convex(whole)) continue;
            out[p] = whole;
            out.splice(q, 1);
            again = true;
            break search;
          }
    }
  }
  return out.map((piece) => piece.flatMap((k, i) => [...ring[k], (k + 1) % n === piece[(i + 1) % piece.length] ? EDGE : SEAM]));
}
