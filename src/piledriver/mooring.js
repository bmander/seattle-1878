import { clamp } from "../maths.js";
import { A, B, bitts, S } from "./driverDeck.js";
import { boom, deck, pile, stakes } from "./driverPlan.js";
// The scow as a body on the water, and the four lines that move her. She has a place, a heading and
// her way, and nothing pushes her but what pulls or stands against her: the lines, the water, the
// tide, and whatever she touches. A line can only pull. It runs from the bitts at its corner over the
// rail, round the hull if it has to, and on to where it is made fast. It stretches a little, and what
// counts is how much of it is out. No drawing, no steam and no crew.
const { abs, cos, hypot, max, min, sign, sin, sqrt } = Math;
const MASS = 90000, TURNS = 1.75e6; // kg, with the water that goes along, and kg m² about her middle
const EA = 500000; // newtons for a line stretched to twice its length, if it could be
const LEAST = 4; // metres that always stay out
const WOOD = 1.6e6, SOFT = 1.6e5; // newtons for a metre into a pile or a wall, and for a metre a second
const KNOCK = 0.2; // metres a second from which a touch is a knock
export const TIGHT = 600; // newtons with which the hands leave a line when they make fast

// The lines by their corners, to the right all the way round.
const corner = (s, l, name) => ({ s, l, at: [s * bitts[0].at[0], l * B], name });
export const lines = {
  pq: corner(-1, 1, "port quarter line"), pb: corner(1, 1, "port bow line"),
  sb: corner(1, -1, "starboard bow line"), sq: corner(-1, -1, "starboard quarter line"),
};
export const LINES = Object.keys(lines);
// Each goes to a cask that rides over an anchor, and is made fast to its ring. Those of the quarters lie out in the bay.
// Those of the bow lie to the north and the south of the bent that is to be driven, a little ahead
// of it, so that they run clear of all that stands, and the skiff shifts them for every new bent.
const OUT = [-470, 22, -62], IN = [7, 26, -63.5], LAST = -422; // and never so far out that nothing pulls ahead at the boom
export function led(i) {
  const x = max(LAST, stakes[min(i, stakes.length - 1)].x + IN[0]);
  return { pq: [OUT[0], OUT[1]], pb: [x, IN[1]], sb: [x, IN[2]], sq: [OUT[0], OUT[2]] };
}

// Between the town and the frame of the scow, for one that lies at {x, y, a}. a is her heading, from east to the left.
export const local = ({ x, y, a = 0 }, [e, n]) => { const c = cos(a), s = sin(a); return [c * (e - x) + s * (n - y), c * (n - y) - s * (e - x)]; };
export const abroad = ({ x, y, a = 0 }, [s, l]) => [x + cos(a) * s - sin(a) * l, y + sin(a) * s + cos(a) * l];

// --- The way of a line. ---
// The outline of the scow with the foot of the leads, to the left all the way round.
const outline = [[A, -B], [S + 0.25, -0.55], [S + 0.25, 0.55], [A, B], [-A, B], [-A, -B]];
const cross = ([a, b], [c, d], [e, f]) => (c - a) * (f - b) - (d - b) * (e - a);
// Tight round her from the rail to a point, one way or the other.
function round(from, to, way) {
  const n = outline.length, path = [from];
  let k = outline.findIndex((p, i) => { const q = outline[(i + 1) % n]; return abs(cross(p, q, from)) < 1e-6 && (from[0] - p[0]) * (from[0] - q[0]) + (from[1] - p[1]) * (from[1] - q[1]) <= 0; });
  if (way > 0) k++;
  for (let i = 0; i < n; i++) {
    const next = outline[(k + n + way * i) % n];
    if (way * cross(path.at(-1), next, to) <= 0) break;
    path.push(next);
  }
  path.push(to);
  return path;
}
const long = (path) => { let sum = 0; for (let i = 1; i < path.length; i++) sum += hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); return sum; };
// From the rail to where it is made fast, in the frame of the scow: { path, long }.
export function leading(id, pose, to) {
  const { at, l } = lines[id], end = local(pose, to);
  if (l * end[1] >= B) return { path: [at, end], long: hypot(end[0] - at[0], end[1] - at[1]) };
  const [p, q] = [1, -1].map((way) => { const path = round(at, end, way); return { path, long: long(path) }; });
  return p.long < q.long ? p : q;
}

// --- The hands on them. ---
// At every corner a line comes in between two horns and round a pair of posts, the bitts. Whoever hauls
// walks away with it, hand over hand, and a turn round the post keeps what is won. Turns that are left
// on the posts hold it, and slack ones let it run as far as something pulls at it.
export const STRONG = 600; // newtons, 135 pounds, that one of them can put on a line without moving
const HASTE = 0.7; // metres a second at which a slack line comes in
export const SLIPS = 15000; // newtons that make a line slip round its posts
const SNUB = 4000; // and when they check her with fewer turns
const DRAG = 80, RUNS = 3000; // what a line takes that is let run, and newtons more for a metre a second of one that slips
// How fast a line goes out under more than its turns hold. strain is what it would pull if nothing gave way, or less than
// nothing where she comes on faster than that,
// and gives how much of that every metre a second takes off, so both are of the same moment.
const runs = ({ pull, strain = pull, gives = 0 }, holds, more = RUNS) => min(2, max(0, strain - holds) / (more + gives));
// Metres a second at which so many of them win some of it, against all that comes on it by that.
export function wins(men, { pull, strain = pull, gives = 0, slack = 0 }) {
  const force = men * STRONG;
  return slack > 0.02 ? HASTE : force > strain ? (HASTE * (force - strain)) / (force + HASTE * gives) : 0;
}
// Metres that go out in dt, less than nothing for what comes in. way is 1 to haul, 0 to hold and -1 to let
// run, less than 1 to haul with less haste, and more to haul with more. men is how many haul.
export const working = (way, q, men, dt) => (way > 0 && men > 0 && !runs(q, SLIPS) ? -min(1.6, way) * wins(men, q) : way < 0 ? runs(q, DRAG, 200) : runs(q, SLIPS)) * dt;
// The same when they check her: a line slips round the posts under a strain, and they take in what is slack.
export const snubbing = (q, men, dt) => (runs(q, SNUB) || -min(0.3, wins(men, q))) * dt;
// And when they work it to a length that it has to have.
export const trimming = (q, long, men, dt) => runs(q, SNUB) * dt || clamp(long - q.out, -wins(men, q) * dt, 0.3 * dt);

// --- What she touches. ---
const box = [-A, 7.2, -B, B], jaws = [1, -1].map((l) => [6.7, S + 0.18, min(l * 0.29, l * 0.53), max(l * 0.29, l * 0.53)]);
// Her corners and the foot of the leads, against walls.
const corners = [[A, B], [A, -B], [-A, B], [-A, -B], [S + 0.18, 0.5], [S + 0.18, -0.5]];
// The old deck, the wharf to the south of it, the beach, and the piles in their boom.
const walls = [[...deck.x, ...deck.y], [-406, -360, -100, -65.5], [-404, -360, 4, 60], [boom.x[0] - 0.4, boom.x[1] + 0.4, boom.y[0] - 0.4, boom.y[1] + 0.2]];
// How deep a point is in a box, and the shortest way out of it, or null.
function inside([x0, x1, y0, y1], [x, y]) {
  const ways = [[x - x0, -1, 0], [x1 - x, 1, 0], [y - y0, 0, -1], [y1 - y, 0, 1]];
  let best = ways[0];
  for (const w of ways) { if (w[0] <= 0) return null; if (w[0] < best[0]) best = w; }
  return best;
}
// Every touch of a scow at this pose with the walls and the piles, [x, y], in her own frame: where,
// how deep, and the way in which it pushes her.
export function touches(pose, piles) {
  const out = [], { a = 0 } = pose, c = cos(a), s = sin(a), turned = ([, x, y]) => [c * x + s * y, c * y - s * x];
  for (const wall of walls) {
    for (const p of corners) { const w = inside(wall, abroad(pose, p)); if (w) out.push({ at: p, deep: w[0], way: turned(w) }); }
    for (const p of [[0, 2], [0, 3], [1, 2], [1, 3]]) { const at = local(pose, p.map((i) => wall[i])), w = inside(box, at); if (w) out.push({ at, deep: w[0], way: [-w[1], -w[2]] }); }
  }
  const r = pile.butt;
  for (const q of piles) {
    if (abs(q[0] - pose.x) > 8.6 || abs(q[1] - pose.y) > 8.6) continue;
    const at = local(pose, q);
    for (const b of [box, ...jaws]) {
      const w = inside(b, at);
      if (w) { out.push({ at, deep: w[0] + r, way: [-w[1], -w[2]] }); continue; }
      const d = [at[0] - clamp(at[0], b[0], b[1]), at[1] - clamp(at[1], b[2], b[3])], far = hypot(...d);
      if (far < r) out.push({ at, deep: r - far, way: [-d[0] / far, -d[1] / far] });
    }
  }
  return out;
}

// --- Under way. ---
export class Mooring {
  constructor(i, pose) {
    this.lines = Object.fromEntries(LINES.map((id) => [id, { to: null, out: 0, pull: 0, long: 0, ran: 0 }]));
    this.rubs = 0; // seconds since she last touched something, or 0
    this.lie(i, pose);
  }
  // At rest at a pose, with the lines led for a stake and just taut.
  lie(i, { x, y, a = 0 }) {
    Object.assign(this, { x, y, a, vx: 0, vy: 0, w: 0 });
    this.lead(i, true);
  }
  // The bow lines for a stake. Tells whether they had to be shifted.
  lead(i, anew = false) {
    const to = led(i);
    let shifted = false;
    for (const id of LINES) {
      const q = this.lines[id];
      if (!anew && q.to && q.to[0] === to[id][0]) continue;
      shifted = true;
      q.to = to[id];
      Object.assign(q, { long: this.leads(id), pull: TIGHT });
      q.out = q.long / (1 + TIGHT / EA);
    }
    return shifted;
  }
  // How long a line would be from a pose, or is from here.
  leads(id, pose = this) { return leading(id, pose, this.lines[id].to).long; }
  // How much of it would be out if she lay there, with the lines tight.
  want(id, pose) { return max(LEAST, this.leads(id, pose) / (1 + TIGHT / EA)); }
  get pace() { return hypot(this.vx, this.vy) + 5 * abs(this.w); }
  // One step. work(id, line, dt) gives the metres that go out over the rail in that time, less than
  // nothing for what comes in. set is how the tide goes, north. Gives how fast she met something, or 0.
  step(dt, work, set = 0, piles = []) {
    if (!(dt > 0)) return 0;
    const c = cos(this.a), s = sin(this.a);
    let fs = 0, fl = 0, m = 0, met = 0;
    const push = ([ps, pl], [ds, dl], f) => { fs += f * ds; fl += f * dl; m += f * (ps * dl - pl * ds); };
    for (const id of LINES) {
      const q = this.lines[id], { path, long: now } = leading(id, this, q.to), k = EA / max(LEAST, q.out);
      // What is let out or taken in changes the pull at once. A little of it goes to heat in the fibres.
      const c = 0.5 * sqrt(k * MASS), strains = (out, grows) => (now > out ? k * (now - out) + c * clamp(grows, -1, 1) : 0);
      q.slack = q.out - now;
      q.strain = strains(q.out, (now - q.long) / dt);
      q.gives = c + k * dt;
      const goes = work(id, q, dt), out = max(LEAST, q.out + goes);
      const was = q.long;
      q.ran += out - q.out; // metres that have gone out over the rail in all, or come in
      q.out = out;
      q.long = now;
      q.pull = clamp(strains(out, (now - was - goes) / dt), 0, 60000);
      if (!q.pull) continue;
      const [p, t] = path.slice(-2), far = hypot(t[0] - p[0], t[1] - p[1]) || 1;
      push(p, [(t[0] - p[0]) / far, (t[1] - p[1]) / far], q.pull);
    }
    // The water, by the way that she makes through it: she goes easier ahead than to the side.
    const vs = c * this.vx + s * (this.vy - set), vl = c * (this.vy - set) - s * this.vx;
    fs -= (3200 * abs(vs) + 300) * vs;
    fl -= (9000 * abs(vl) + 500) * vl;
    m -= (7.7e5 * abs(this.w) + 5e4) * this.w;
    const ways = [c * this.vx + s * this.vy, c * this.vy - s * this.vx];
    for (const { at, deep, way } of touches(this, piles)) {
      const v = (ways[0] - this.w * at[1]) * way[0] + (ways[1] + this.w * at[0]) * way[1];
      push(at, way, max(0, WOOD * deep - SOFT * v));
      met = max(met, -v);
    }
    this.vx += ((c * fs - s * fl) / MASS) * dt;
    this.vy += ((s * fs + c * fl) / MASS) * dt;
    this.w += (m / TURNS) * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.a += this.w * dt;
    const first = met > KNOCK && !this.rubs;
    this.rubs = met > KNOCK ? 2 : max(0, this.rubs - dt);
    return first ? met : 0;
  }
}
