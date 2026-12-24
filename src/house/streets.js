import survey from "../../public/survey/streets.json" with { type: "json" };
import { LANE } from "../mill/lumberPile.js";
// The way of a wagon between the wharf and Fourth Street: the blocks from James to Madison,
// the corners between them, and the loop on the wharf that goes up the lane between the
// stacks and round behind them. A wagon keeps to the middle of the street, so all that its
// driver has to choose is where to turn.
const { abs, atan2, ceil, cos, floor, hypot, max, min, PI, sin, tan } = Math;
const CORNER = 7; // metres before the middle of a corner at which a turn begins
export const BEHIND = 7, AHEAD = 5; // what the front axle needs of its way: room for the wagon, and for the team
const wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
const mix = (a, b, k) => a + (b - a) * k;

// A line through corners that are rounded off, with a point every half metre or so.
// corners are [x, y, radius].
function rounded(corners) {
  const out = [];
  const add = (x, y) => { const p = out.at(-1); if (!p || hypot(x - p[0], y - p[1]) > 0.02) out.push([x, y]); };
  const line = (x, y) => { const p = out.at(-1), n = p ? ceil(hypot(x - p[0], y - p[1]) / 0.5) : 1, [u, v] = p ?? [x, y]; for (let i = 1; i <= n; i++) add(mix(u, x, i / n), mix(v, y, i / n)); };
  corners.forEach(([x, y, r], i) => {
    if (!r || !i || i === corners.length - 1) return line(x, y);
    const [a, b] = corners[i - 1], [c, d] = corners[i + 1], into = atan2(y - b, x - a), turn = wrap(atan2(d - y, c - x) - into);
    if (abs(turn) < 0.02) return line(x, y);
    const back = r * tan(abs(turn) / 2), way = Math.sign(turn), sx = x - back * cos(into), sy = y - back * sin(into);
    const mx = sx - way * r * sin(into), my = sy + way * r * cos(into), n = ceil((r * abs(turn)) / 0.4);
    line(sx, sy);
    for (let k = 1; k <= n; k++) { const w = into + (turn * k) / n; add(mx + way * r * sin(w), my - way * r * cos(w)); }
  });
  let far = 0;
  return out.map(([x, y], i) => { if (i) far += hypot(x - out[i - 1][0], y - out[i - 1][1]); return [x, y, far]; });
}
const onLine = (line, d) => {
  let a = 0, b = line.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (line[m][2] <= d) a = m; else b = m; }
  const [x, y, u] = line[a], [X, Y, v] = line[b], k = (d - u) / (v - u);
  return [mix(x, X, k), mix(y, Y, k)];
};

const across = ["James", "Cherry", "Columbia", "Marion", "Madison"], up = ["Front", "Second", "Third", "Fourth"];

export function streets({ origin: [ox, oy], angle }) {
  const ca = cos(angle), sa = sin(angle), wharf = (s, l, r = 0) => [ox + s * ca - l * sa, oy + s * sa + l * ca, r];
  // Corners by street, as "Front & James".
  const corner = new Map(), legs = [];
  for (const name of across) survey.roads.find((q) => q.name === name).points.slice(0, 4).forEach(([x, y], i) => corner.set(`${up[i]} & ${name}`, [x, y]));
  const leg = (street, from, to, points) => {
    const line = rounded(points);
    legs.push({ street, from, to, line, long: line.at(-1)[2], out: atan2(line[1][1] - line[0][1], line[1][0] - line[0][0]), into: atan2(line.at(-1)[1] - line.at(-2)[1], line.at(-1)[0] - line.at(-2)[0]) });
  };
  const block = (street, a, b) => {
    const p = corner.get(a), q = corner.get(b), d = hypot(q[0] - p[0], q[1] - p[1]), k = CORNER / d, at = (k) => [mix(p[0], q[0], k), mix(p[1], q[1], k)];
    leg(street, a, b, [at(k), at(1 - k)]);
    leg(street, b, a, [at(1 - k), at(k)]);
  };
  for (const [j, name] of across.entries()) for (let i = 0; i < 3; i++) block(name, `${up[i]} & ${name}`, `${up[i + 1]} & ${name}`);
  for (const name of up) for (let j = 0; j < 4; j++) block(name, `${name} & ${across[j]}`, `${name} & ${across[j + 1]}`);
  // From Front down Mill Street to the wharf, up the lane, round the stacks and back.
  const home = "Front & James", [fx, fy] = corner.get(home), mill = survey.roads.find((q) => q.name === "Mill").axis.find(([x, y]) => abs(x + 319.88) < 1 && abs(y + 612.43) < 1);
  const front = [mix(fx, mill[0], CORNER / hypot(mill[0] - fx, mill[1] - fy)), mix(fy, mill[1], CORNER / hypot(mill[0] - fx, mill[1] - fy))], lane = (LANE[0] + LANE[1]) / 2 + 0.44;
  leg("Mill", home, home, [front, [...mill, 4.6], wharf(150, -17.4, 30), wharf(lane, -17.4, 5), wharf(lane, 16.05, 2.6), wharf(88, 16.05, 4), wharf(88, 5, 4), wharf(75, 5, 4.5), wharf(75, -16.2, 5), wharf(150, -16.2, 30), [...mill, 4.6], front]);
  const yard = legs.at(-1);

  // The ways out of a corner for whoever comes by a leg, from left to right.
  const ways = legs.map((a) => legs.filter((b) => b.from === a.to && !(b.to === a.from && b !== a && a !== yard && b !== yard)).filter((b) => !(a === yard && b === yard))
    .map((b) => ({ leg: b, turn: wrap(b.out - a.into) })).sort((p, q) => q.turn - p.turn));
  legs.forEach((a, i) => { a.id = i; a.ways = ways[i]; });
  const bends = new Map();
  // The bend from one leg into another. The names of the street go with what follows.
  function bend(a, b) {
    const key = a.id * 100 + b.id;
    if (!bends.has(key)) {
      const [x, y] = corner.get(a.to), turn = abs(wrap(b.out - a.into)), line = rounded([a.line.at(-1), [x, y, turn < 0.3 ? 0 : (CORNER * 0.985) / tan(turn / 2)], b.line[0]]);
      bends.set(key, { street: b.street, line, long: line.at(-1)[2], bend: true, leg: b });
    }
    return bends.get(key);
  }
  // Where on a leg one is nearest to a point.
  const along = (q, x, y) => q.line.reduce((best, p) => (hypot(p[0] - x, p[1] - y) < best[0] ? [hypot(p[0] - x, p[1] - y), p[2]] : best), [1e9, 0]);
  const [lx, ly] = wharf(lane, 9);
  // The middle of the lane on the way in.
  const pile = { leg: yard, at: along({ line: yard.line.slice(0, floor(yard.line.length / 2)) }, lx, ly)[1] };
  const inside = (x, y) => [ca * (x - ox) + sa * (y - oy), ca * (y - oy) - sa * (x - ox)];
  return { legs, yard, inside, pile, bend, corner, along, wharf };
}

// The way of one wagon: the legs behind it and the one it is on. at is the front axle.
export class Way {
  constructor(town) {
    this.town = town;
    this.wish = 0; // which way to turn at the next corner: 1 left, 0 straight on, -1 right
  }
  put(leg, at) {
    this.chain = [{ part: leg, leg, from: 0, to: leg.long }];
    this.at = max(BEHIND, min(leg.long - AHEAD - 1, at));
    this.wish = 0;
    return this;
  }
  get leg() { return this.on(this.at).leg; }
  // The last leg that has been chosen, at whose end the next choice is due.
  get last() { return this.chain.at(-1); }
  on(d) { return this.chain.find((q) => d <= q.to) ?? this.last; }
  point(d) { const q = this.on(d); return onLine(q.part.line, max(0, min(q.part.long, d - q.from))); }
  heading(d, e = 0.4) { const [x, y] = this.point(d - e), [u, v] = this.point(d + e); return atan2(v - y, u - x); }
  // What the wish comes to at the next corner.
  get choice() {
    const { ways } = this.last.leg, want = this.wish > 0 ? PI / 2 : this.wish < 0 ? -PI / 2 : 0;
    return ways.reduce((a, b) => (abs(wrap(b.turn - want)) < abs(wrap(a.turn - want)) ? b : a));
  }
  get left() { return this.last.to - this.at; }
  // Goes on by d. Gives how far it went: it cannot back up farther than it came.
  move(d) {
    const was = this.at;
    this.at = max(this.chain[0].from + BEHIND, was + d);
    while (this.last.to - this.at < AHEAD) {
      const { leg } = this.last, next = this.choice.leg, bend = this.town.bend(leg, next), from = this.last.to;
      this.chain.push({ part: bend, leg: next, from, to: from + bend.long }, { part: next, leg: next, from: from + bend.long, to: from + bend.long + next.long });
      this.wish = 0;
    }
    // Backed out of a corner, one may choose again.
    while (this.chain.length > 2 && this.chain.at(-2).from - this.at > AHEAD + 1.5) this.chain.splice(-2);
    // What lies far behind is forgotten.
    while (this.chain.length > 8) this.chain.shift();
    return this.at - was;
  }
}

// The best way from a leg to a place, given what one metre costs on each. Tells which of
// the ways out of the first corner to take.
export function guide(town, from, goals, cost) {
  const best = new Map(), open = from.ways.map(({ leg, turn }) => ({ leg, turn, sum: cost(leg) }));
  while (open.length) {
    open.sort((a, b) => a.sum - b.sum);
    const q = open.shift();
    if (best.has(q.leg)) continue;
    best.set(q.leg, q.sum);
    if (goals.includes(q.leg)) return q;
    for (const { leg } of q.leg.ways) if (!best.has(leg)) open.push({ leg, turn: q.turn, sum: q.sum + cost(leg) });
  }
  return null;
}
