import { clamp } from "../maths.js";
import { widths } from "./millControls.js";
import { aside, carriage as bench, edger, foot, inch, pile, plan, planer, rolls, saw, SEA, slip, swing } from "./millPlan.js";
// The wood of the mill and its way through it: logs in the bay, on the slip and on the
// carriage, what the saws make of them, the rolls, the edger, the swing saw, the planer
// and the pile. Metres in the frame of the mill. No drawing here.
//
// A timber is a section (poly) that is as long as it is. Its points are [x, y, kind], x
// north and y up before it is turned, about its own axis. While it is being cut, split
// holds the sections of the part that is through, from its east end. They stand apart
// already by the kerf, in the same axes as poly.
const { abs, cos, sin, min, max, hypot, floor, round, PI } = Math;
export const KERF = saw.kerf, THIN = 0.006; // of the head saw, and of the smaller ones
export const DOG = 1.75 * inch; // how far the dogs stand out from the knees, into the log
export const SOUTH = saw.l - KERF / 2, NORTH = saw.l + KERF / 2; // what the saw leaves on each side
export const TOOTH = saw.s - 0.8 * saw.lower.r; // where the teeth meet the log
export const PAST = saw.s + saw.lower.r + 0.25; // clear of the saw to the east
export const REACH = saw.lower.z + saw.lower.r - 0.02; // the lower saw cuts no higher than this
export const TABLE = 6; // boards that may wait before the edger
const HEAVY = 6.2 * inch; // more than the edger takes
const LOW = plan.bridge.top - 0.09; // what may pass under the foot bridge
const WET = 760; // kg in a cubic metre of green fir

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Sections ---
export function area(poly) {
  let sum = 0;
  for (let i = 0, n = poly.length; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    sum += a[0] * b[1] - a[1] * b[0];
  }
  return sum / 2;
}
// What is left of a section where nx x + ny y <= c. The new edge gets its own kind.
export function clip(poly, nx, ny, c, kind = 1) {
  const out = [], n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c;
    if (da <= 0) out.push(a);
    if (da <= 0 !== db <= 0) {
      const u = da / (da - db);
      out.push([a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]), da <= 0 ? kind : a[2]]);
    }
  }
  const slim = out.filter((p, i) => { const q = out[(i + 1) % out.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
  return slim.length > 2 ? slim : [];
}
// The least of nx x + ny y over a section that is turned by t.
export function reach(poly, t, nx, ny) {
  const ux = nx * cos(t) + ny * sin(t), uy = ny * cos(t) - nx * sin(t);
  let low = Infinity;
  for (let i = 0; i < poly.length; i++) low = min(low, ux * poly[i][0] + uy * poly[i][1]);
  return low;
}
export const west = (t) => t.at[0] - t.long / 2, east = (t) => t.at[0] + t.long / 2;
const low = (t) => reach(t.poly, t.turn, 0, 1), high = (t) => -reach(t.poly, t.turn, 0, -1);
const south = (t) => reach(t.poly, t.turn, 1, 0), north = (t) => -reach(t.poly, t.turn, -1, 0);
export const thickness = (t) => high(t) - low(t), breadth = (t) => north(t) - south(t);
// Height of a section along an upright line at x, as [bottom, top].
function chord(poly, x) {
  let a = Infinity, b = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], d = q[0] - p[0];
    if ((p[0] - x) * (q[0] - x) > 0) continue;
    const y = abs(d) < 1e-9 ? [p[1], q[1]] : [p[1] + ((x - p[0]) / d) * (q[1] - p[1])];
    a = min(a, ...y);
    b = max(b, ...y);
  }
  return b > a ? [a, b] : [0, 0];
}
// A section as it stands in the mill, with its middle where the axis is. at moves with it.
function settle(poly, turn, at) {
  const c = cos(turn), s = sin(turn), out = poly.map(([x, y, k]) => [x * c - y * s, x * s + y * c, k]);
  let a = Infinity, b = -Infinity, d = Infinity, e = -Infinity;
  for (const [x, y] of out) {
    a = min(a, x);
    b = max(b, x);
    d = min(d, y);
    e = max(e, y);
  }
  const x = (a + b) / 2, y = (d + e) / 2;
  for (const p of out) {
    p[0] -= x;
    p[1] -= y;
  }
  return { poly: out, at: [at[0], at[1] + x, at[2] + y], pith: [-x, -y] };
}
// Is there a sawn face that looks along nx, ny?
export function sawn(t, nx, ny) {
  const c = cos(t.turn), s = sin(t.turn), { poly } = t;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    if (!p[2]) continue;
    const q = poly[(i + 1) % poly.length], dx = q[0] - p[0], dy = q[1] - p[1], long = hypot(dx, dy);
    if (long < 0.03) continue;
    const u = dy / long, v = -dx / long; // outward
    if ((u * c - v * s) * nx + (u * s + v * c) * ny > 0.996) return true;
  }
  return false;
}
// Between which lines a flat piece is as thick as it is anywhere, so that no bark is left.
export function clear(poly) {
  let thick = 0;
  const xs = poly.map((p) => p[0]).sort((a, b) => a - b), chords = xs.map((x) => { const [a, b] = chord(poly, x); thick = max(thick, b - a); return b - a; });
  // An upright edge has its height just inside it.
  chords[0] = max(chords[0], heightNear(poly, xs[0] + 1e-5));
  chords[xs.length - 1] = max(chords.at(-1), heightNear(poly, xs.at(-1) - 1e-5));
  const enough = 0.965 * thick;
  let a = null, b = null;
  for (let i = 0; i < xs.length; i++) {
    if (chords[i] >= enough) {
      if (a === null) a = i && chords[i - 1] < enough && xs[i] > xs[i - 1] + 2e-5 ? xs[i - 1] + ((enough - chords[i - 1]) / (chords[i] - chords[i - 1])) * (xs[i] - xs[i - 1]) : xs[i];
      b = xs[i];
    } else if (b !== null) {
      if (chords[i - 1] >= enough) b = xs[i - 1] + ((chords[i - 1] - enough) / (chords[i - 1] - chords[i])) * (xs[i] - xs[i - 1]);
    }
  }
  return [a, b, thick];
}
const heightNear = (poly, x) => { const [a, b] = chord(poly, x); return b - a; };
// Four sawn sides and hardly any bark between them. A heavy timber may keep a little.
export function square(poly, most = 0.03) {
  let bark = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    if (!p[2]) bark = max(bark, hypot(p[0] - q[0], p[1] - q[1]));
    x0 = min(x0, p[0]);
    x1 = max(x1, p[0]);
    y0 = min(y0, p[1]);
    y1 = max(y1, p[1]);
  }
  return area(poly) > (most > 0.03 ? 0.93 : 0.965) * (x1 - x0) * (y1 - y0) && bark < min(most, 0.4 * min(x1 - x0, y1 - y0));
}
// What the trade calls it, in halves of an inch and in whole ones.
const nominal = (m) => { const v = floor((m / inch) * 2 + 0.15) / 2; return max(0.5, v); };

// --- The slip. A log rolls over a bent line, so its middle runs along another one. ---
const legs = slip.path.slice(1).map(([l, z], i) => {
  const [a, b] = slip.path[i], long = hypot(l - a, z - b), d = [(l - a) / long, (z - b) / long];
  return { from: [a, b], long, d, n: [d[1], -d[0]], tilt: Math.atan2(-d[0], d[1]) };
});
const bends = legs.slice(1).map((leg, i) => Math.acos(clamp(leg.d[0] * legs[i].d[0] + leg.d[1] * legs[i].d[1], -1, 1)));
const middle = [0, 0], normal = [0, 0];
// The place d metres up from the foot, for the middle of a log of radius r.
function rest(t, d) {
  const r = t.r;
  let i = 0, n = null, x = 0, y = 0;
  for (; i < legs.length; i++) {
    const { from, long, d: way } = legs[i];
    if (d <= long || i === legs.length - 1) {
      x = from[0] + way[0] * d;
      y = from[1] + way[1] * d;
      n = legs[i].n;
      break;
    }
    d -= long;
    const arc = bends[i] * r;
    if (d < arc) {
      const u = d / arc, a = legs[i].n, b = legs[i + 1].n, k = hypot(a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]));
      normal[0] = (a[0] + u * (b[0] - a[0])) / k;
      normal[1] = (a[1] + u * (b[1] - a[1])) / k;
      [x, y] = legs[i + 1].from;
      n = normal;
      break;
    }
    d -= arc;
  }
  const h = -reach(t.poly, t.turn, n[0], n[1]);
  middle[0] = x + n[0] * h;
  middle[1] = y + n[1] * h;
  return middle;
}
const crest = (r) => legs[0].long + legs[1].long + (bends[0] + bends[1]) * r;
const footing = (r) => (SEA - 0.12 * r - legs[0].from[1] - legs[0].n[1] * r) / legs[0].d[1];

const flat = (rolls.l[0] + rolls.l[1]) / 2, TOP = rolls.z;
const ease = (u) => u * u * (3 - 2 * u);
const HEAPS = [4.86, 5.35, 5.84]; // rows of slabs side by side
export const lift = (t) => -low(t); // how high its axis lies over what it rests on

export class Yard {
  constructor(mill) {
    this.mill = mill;
  }
  reset(seed) {
    this.random = seeded(seed);
    this.ids = 0;
    this.timbers = [];
    this.pond = [];
    this.deck = []; // from the stop outward, with the one on the chains last
    this.foot = null; // the log that is being poled in, or lies ready
    this.table = []; // before the edger, the lowest first
    this.aside = []; // behind the edger, what it left of wide boards, the lowest first
    this.loose = []; // whatever is carried, or falls
    this.line = []; // from the edger to the pile, the foremost first
    this.slabs = [];
    this.ends = [];
    this.stack = { rows: [], sticks: [], n: 0, carting: false, wait: 0 };
    this.slip = { chain: 0, v: 0, turns: 0, hooked: null };
    this.carriage = { s: bench.home, v: 0, knee: -0.1, aim: -0.1, log: null, coming: null, dogs: 0, home: true, turning: 0, stuck: false, balk: false };
    this.edgers = { width: 8 * inch, busy: null, turns: 0 };
    this.swing = { out: 0, turns: 0, t: 0 };
    this.planers = { busy: null, turns: 0 };
    this.loader = 0;
    this.cart = 0;
    this.drift = 0;
    this.depth = 0;
    this.cuts = 0;
    this.wood = { made: 0, waste: 0, kerf: 0 }; // cubic metres
    this.quote = null;
    this.away = 0;
    this.cutPower = this.linePower = 0;
  }
  say(type, detail) { this.mill.say(type, detail); }

  // --- Things of wood ---
  add(kind, where, poly, long, at, more) {
    const t = { id: ++this.ids, kind, where, wood: 0, seed: floor(this.random() * 1e6), long, at, turn: 0, yaw: 0, poly, split: null, rev: 0, ...more };
    this.timbers.push(t);
    return t;
  }
  drop(t) {
    const i = this.timbers.indexOf(t);
    if (i >= 0) this.timbers.splice(i, 1);
  }
  log(at, want) {
    const { random } = this, feet = want ?? 14 + 2 * floor(random() * 6), r = 0.24 + 0.22 * random() ** 1.5, a = random() * 6.3, b = random() * 6.3, n = 22;
    const poly = Array.from({ length: n }, (_, i) => {
      const u = (i / n) * 2 * PI, k = r * (0.985 + 0.012 * sin(2 * u + a) + 0.007 * sin(3 * u + b));
      return [k * cos(u), k * sin(u), 0];
    });
    // A hand's breadth over, to be cut off square.
    return this.add("log", "pond", poly, feet * foot + (feet > 22 ? 0.12 : 0.2), at, { r, feet, turn: random() * 6.28, yaw: (random() - 0.5) * 0.3, wood: random() < 0.12 ? 1 : 0, v: [0, 0], go: [0, 0] });
  }
  // A new log, afloat at the western edge.
  float(near = false) {
    const { s, l } = slip.pond, { random } = this, long = this.mill.open.map((q) => q.long).filter((v) => v >= 14);
    // The boom men look for what is wanted. If no log is long enough for the oldest order, they send for one.
    const short = long.length && ![...this.pond, ...this.deck].some((t) => t.feet >= long[0]);
    const t = this.log([0, 0, 0], short ? long[0] : random() < 0.65 && long.length ? long[floor(random() * long.length)] : undefined);
    t.at[0] = near ? s[0] + 4 + random() * (s[1] - s[0] - 8) : s[0] - 6;
    t.at[1] = l[0] + 2.5 + random() * (near ? 14 : 10);
    t.at[2] = SEA - 0.12 * t.r;
    t.go = [near ? t.at[0] : s[0] + 3 + random() * (s[1] - s[0] - 9), t.at[1]];
    this.pond.push(t);
    return t;
  }
  mass(t) { return area(t.poly) * t.long * WET; }

  // --- One step ---
  tick(dt) {
    this.water(dt);
    this.chains(dt);
    this.loading(dt);
    this.ride(dt);
    this.carry(dt);
    this.wait(dt);
    this.run(dt);
    this.heap(dt);
  }

  // Logs that float keep clear of each other, and drift.
  water(dt) {
    const { pond } = this, { l } = slip.pond;
    this.drift += dt;
    while (pond.length < 6) this.float();
    for (let i = 0; i < pond.length; i++) {
      const t = pond[i], [vs, vl] = t.v, poled = t === this.foot;
      let fs = 0, fl = 0;
      if (poled) {
        // Round the others on the open side, then in to the skids.
        const ds = footS(t) - t.at[0], dl = t.footL - t.at[1];
        fs = clamp(ds * 0.9, -0.95, 0.95) - vs;
        fl = clamp((abs(ds) > 1.5 ? max(dl, t.at[1] < 20 ? 20 - t.at[1] : dl) : dl) * 0.9, -0.8, 0.8) - vl;
        if (abs(ds) + abs(dl) < 0.03 && abs(t.yaw) < 1e-4) {
          t.ready = true;
          t.at[0] = footS(t);
          t.at[1] = t.footL;
          t.v[0] = t.v[1] = t.yaw = 0;
          t.turned = null;
          continue;
        }
        t.yaw += clamp(-t.yaw, -0.06 * dt, 0.06 * dt); // square to the skids before it is hooked
        fs *= 1.6;
        fl *= 1.6;
      } else {
        fs = clamp((t.go[0] - t.at[0]) * 0.1, -0.22, 0.22) + 0.03 * sin(this.drift * 0.07 + t.id) - vs * 0.8;
        fl = clamp((t.go[1] - t.at[1]) * 0.08, -0.15, 0.15) + 0.03 * sin(this.drift * 0.05 + t.id * 2.4) - vl * 0.8;
        if (t.at[1] < l[0] + 1.5) fl += 0.2 * (l[0] + 1.5 - t.at[1]);
        t.yaw += 0.004 * dt * sin(this.drift * 0.09 + t.id * 1.7);
      }
      for (let j = 0; j < pond.length; j++) {
        const o = pond[j];
        if (o === t || poled) continue;
        const ds = t.at[0] - o.at[0], dl = t.at[1] - o.at[1], a = (t.long + o.long) / 2 + 0.3 - abs(ds), b = t.r + o.r + 0.45 + 0.5 * (abs(t.yaw) * t.long / 2 + abs(o.yaw) * o.long / 2) - abs(dl);
        if (a > 0 && b > 0) {
          if (b * 3 < a) fl += (dl >= 0 ? 1 : -1) * (0.3 + 2.5 * b);
          else fs += (ds >= 0 ? 1 : -1) * (0.15 + a);
        }
      }
      t.v[0] += fs * dt;
      t.v[1] += fl * dt;
      t.at[0] += t.v[0] * dt;
      t.at[1] += t.v[1] * dt;
      if (!poled && t.at[1] < l[0] - 0.3) t.at[1] = l[0] - 0.3;
      t.at[2] = SEA - 0.12 * t.r + 0.02 * sin(this.drift * 1.1 + t.id * 2);
    }
  }
  pick() {
    if (this.foot || this.slip.hooked) return this.slip.hooked ? "onChains" : "atFoot";
    if (this.deck.length > 2) return "deckFull";
    const { order } = this.mill;
    let best = null, least = Infinity;
    for (const t of this.pond) {
      const far = hypot(t.at[0] - footS(t), t.at[1] - slip.pond.l[0]) + (order && t.feet < order.long ? 30 : 0);
      if (t.at[0] > slip.pond.s[0] && far < least) [best, least] = [t, far];
    }
    if (!best) return "noLogs";
    this.foot = best;
    best.ready = false;
    const d = footing(best.r);
    best.up = d;
    best.footL = rest(best, d)[0];
    return true;
  }
  hook() {
    if (this.slip.hooked) return "hooked";
    if (!this.foot) return "noLog";
    if (!this.foot.ready) return "coming";
    const t = this.foot;
    this.foot = null;
    this.pond.splice(this.pond.indexOf(t), 1);
    this.deck.push(t);
    this.slip.hooked = t;
    t.where = "slip";
    this.say("hook");
    return true;
  }
  chains(dt) {
    const { slip: c, deck, mill } = this, t = c.hooked;
    let v = mill.ctl.haul ? 0.62 * clamp(mill.saws.ratio, 0, 1.15) : 0;
    if (t && v && t.up > crest(t.r) - 0.6 && deck.length > 3) v = 0; // no room above
    c.v += clamp(v - c.v, -2 * dt, 1.2 * dt);
    c.chain += c.v * dt;
    c.turns = c.v / (2 * PI * 0.22);
    mill.haulPower = t && c.v > 0 ? this.mass(t) * 9.81 * (t.up < legs[0].long ? 0.9 : 0.4) * c.v : 0.4e3 * c.v;
    if (t && c.v > 0) {
      this.roll(t, c.v * dt);
      if (t.up >= crest(t.r)) {
        c.hooked = null;
        t.where = "deck";
        this.say("arrive");
      }
    }
    // Over the crest they roll down to the stop by themselves.
    for (let i = 0; i < deck.length; i++) {
      const o = deck[i], ahead = deck[i - 1];
      if (o === c.hooked || o === this.carriage.coming) continue;
      const free = ahead && ahead !== this.carriage.coming ? o.at[1] - ahead.at[1] - ahead.r - o.r - 0.02 : o.at[1] + reach(o.poly, o.turn, 1, 0) - slip.deck[0];
      if (free > 0.004) {
        o.speed = min(0.6, (o.speed ?? 0.3) + 0.5 * dt);
        this.roll(o, min(free, o.speed * min(1, 0.15 + free * 3) * dt));
      } else o.speed = 0;
    }
  }
  roll(t, d) {
    t.yaw = 0;
    t.up += d;
    t.turn += d / t.r;
    const m = rest(t, t.up);
    t.at[1] = m[0];
    t.at[2] = m[1];
  }

  // --- The carriage ---
  get clearWest() { const { log, s } = this.carriage; return !log || s + log.on + log.long / 2 < saw.s - saw.lower.r - 0.02; }
  get clearEast() { const { log, s } = this.carriage; return !log || s + log.on - log.long / 2 > PAST - 0.2; }
  load() {
    const c = this.carriage, t = this.deck[0];
    if (c.coming) return "coming";
    if (c.log) return "occupied";
    if (!c.home || abs(c.v) > 0.05) return "notHome";
    if (!t || t === this.slip.hooked) return "noDeck";
    if (t.at[1] + reach(t.poly, t.turn, 1, 0) > slip.deck[0] + 0.03) return "rolling";
    if (this.mill.ctl.dogs) return "dogsIn";
    if (c.knee > this.room(t)) return "knees";
    c.coming = t;
    t.t = 0;
    this.say("load");
    return true;
  }
  // How far north the knees may stand while a log comes aboard.
  room(t) { return min(0.3, 0.66 - t.r); }
  loading(dt) {
    const c = this.carriage, t = c.coming, on = t ? clamp(t.t * 4) * clamp((1.5 - t.t) * 5) : 0;
    this.loader += clamp(on - this.loader, -4 * dt, 5 * dt);
    if (!t) return;
    if (!t.t) t.path = [t.at[1], t.at[2], t.turn];
    t.t += dt / 1.0;
    const u = clamp((t.t - 0.25) / 1.35), k = u * u * (1.6 - 0.6 * u), [l, z, turn] = t.path;
    const far = l - c.knee - t.r;
    t.turn = turn + (far * k) / t.r;
    const to = c.knee - south(t), floor = bench.bed - low(t);
    t.at[1] = l + (to - l) * k;
    t.at[2] = max(floor, z + (floor - z) * clamp((k - 0.35) / 0.65) ** 2 + 0.05 * sin(PI * clamp(k * 3)));
    if (u < 1) return;
    c.coming = null;
    c.log = t;
    c.aim = c.knee;
    this.deck.shift();
    t.on = t.at[0] - c.s;
    t.where = "carriage";
    t.turn %= 2 * PI;
    t.whole = area(t.poly);
    this.quote = null;
    this.place();
    this.say("land");
    this.mill.tally.logs++;
  }
  // Lay the log against the knees and on the head blocks.
  place() {
    const c = this.carriage, t = c.log;
    t.at[0] = c.s + t.on;
    t.at[1] = c.knee - south(t);
    t.at[2] = bench.bed - low(t);
  }
  set(thick) {
    const c = this.carriage;
    if (c.coming || c.turning) return "turning";
    if (c.log?.split) return "inCut";
    if (!this.clearWest) return "atSaw";
    if (c.aim >= bench.knee[1] - 1e-4) return "reach";
    c.aim = min(bench.knee[1], c.aim + thick + KERF);
    this.say("set");
    return true;
  }
  turnLog() {
    const c = this.carriage, t = c.log;
    if (!t) return "noLogOn";
    if (c.turning) return "turning";
    if (t.split) return "inCut";
    if (!this.clearWest) return "atSaw";
    if (abs(c.v) > 0.3) return "moving";
    if (this.mill.ctl.dogs || c.dogs > 0.3) return "dogsIn";
    // A quarter over, so that the face just sawn lies down on the blocks.
    let to = t.turn - PI / 2;
    if (t.base !== undefined) to = t.base + (PI / 2) * Math.ceil((t.turn - PI / 2 - 0.35 - t.base) / (PI / 2));
    t.from = t.turn;
    t.to = to;
    c.turning = 1e-6;
    this.say("turn");
    return true;
  }
  // The next cut as the log lies now: how thick, how wide, what the knees still keep.
  offer() {
    const c = this.carriage, t = c.log;
    if (!t) return NOTHING;
    if (this.quote && this.quote.rev === t.rev && this.quote.knee === c.knee && this.quote.turn === t.turn) return this.quote;
    const cs = cos(t.turn), sn = sin(t.turn);
    let bottom = Infinity, top = -Infinity;
    const thick = t.at[1] + north(t) - NORTH;
    if (thick > 1e-3) {
      // The chord of the section on the saw line.
      const { poly } = t, c0 = SOUTH - t.at[1];
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i], q = poly[(i + 1) % poly.length], a = p[0] * cs - p[1] * sn - c0, b = q[0] * cs - q[1] * sn - c0;
        if (a * b > 0) continue;
        const u = a === b ? 0 : a / (a - b), za = p[0] * sn + p[1] * cs, z = za + u * (q[0] * sn + q[1] * cs - za);
        bottom = min(bottom, z);
        top = max(top, z);
      }
    }
    const wide = top > bottom ? top - bottom : 0, least = SOUTH - c.knee;
    return this.quote = { thick: wide > 0.004 ? thick : min(0, thick), wide, least, upper: wide > 0 && t.at[2] + top > REACH, bark: !sawn(t, 1, 0), rev: t.rev, knee: c.knee, turn: t.turn };
  }
  // Is there room behind the saw for what comes next?
  get full() {
    const next = this.carriage.log ? this.offer() : NOTHING;
    return !this.takes(next.bark ? 0 : min(next.thick, next.wide));
  }
  // Is there room for one more before the edger?
  takes(deep) {
    const { table } = this;
    let h = this.drawn, n = 0;
    for (const t of table) h += t.deep;
    for (const t of this.loose) if (t.next === "table") {
      n++;
      h += t.deep;
    }
    return (!table.length && !n) || (table.length + n < TABLE && TOP + h + deep <= LOW);
  }
  ride(dt) {
    const c = this.carriage, { mill } = this, { ctl, saws } = mill, t = c.log;
    // The dogs, the knees and the cant hook.
    c.dogs = clamp(c.dogs + (ctl.dogs && !c.turning ? dt : -dt) / 0.35);
    if (!!ctl.dogs !== c.bitten) {
      c.bitten = !!ctl.dogs;
      this.say("dogs", +c.bitten);
    }
    let moved = false;
    if (ctl.back && !t?.split && !c.coming && !c.turning && (this.clearWest || this.clearEast)) c.aim = max(bench.knee[0], c.aim - 0.3 * dt);
    if (c.knee !== c.aim) {
      c.knee += clamp(c.aim - c.knee, -0.34 * dt, 0.26 * dt);
      moved = true;
    }
    if (c.turning) {
      c.turning = min(1, c.turning + dt / 1.2);
      t.turn = t.from + (t.to - t.from) * ease(c.turning);
      moved = true;
      if (c.turning >= 1) {
        t.turn = t.to;
        c.turning = 0;
      }
    }
    // It is driven by friction from the saw, so both slow down together.
    let x = clamp(+ctl.carriage || 0, -1, 1), v = 0;
    if (abs(x) < 0.05) x = 0;
    if (!x) c.balk = false;
    const pace = clamp(saws.ratio, 0, 1.3);
    if (x > 0) v = x ** 1.35 * pace;
    if (x < 0) v = -2.5 * abs(x) ** 1.2 * pace;
    if (c.stuck) v = x < 0 ? -0.22 : 0; // by hand, with bars
    else if (c.coming || c.turning || (x > 0 && c.balk) || mill.wrecked) v = 0;
    if (x < 0) c.balk = false;
    const quick = v === 0 && c.balk ? 9 : abs(v) > abs(c.v) ? 1.7 : 2.6;
    c.v += clamp(v - c.v, -quick * dt, quick * dt);
    this.depth = 0;
    this.cutPower = 0;
    if (c.v) {
      const was = c.s;
      c.s += c.v * dt;
      const end = clamp(c.s, bench.home, bench.end);
      if (end !== c.s) {
        if (abs(c.v) > 0.08) this.say("bump", min(1, abs(c.v) / 2));
        c.s = end;
        c.v = 0;
      }
      if (t) this.cut(t, was, dt);
      if (c.stuck && was - c.s > 0) {
        c.freed = (c.freed ?? 0) + was - c.s;
        if (c.freed > 0.05) c.stuck = false;
      }
      moved = true;
    } else if (t?.split && x > 0 && !c.balk) this.depth = 0;
    c.home = c.s < bench.home + 0.12;
    if (moved && c.log) this.place();
    if (c.log && !c.log.split && !ctl.dogs && c.dogs < 0.05 && this.clearEast && abs(c.v) < 0.25 && !c.turning) this.unload();
  }
  cut(t, was, dt) {
    const c = this.carriage, { mill } = this, done = min(t.long, c.s + t.on + t.long / 2 - TOOTH), before = t.split ? t.split.done : 0;
    if (done <= before || done <= 0) return;
    const next = this.offer();
    if (next.thick <= 0.0015 || !next.wide) return;
    const hold = () => {
      c.s = was;
      c.v = 0;
      c.balk = true;
    };
    if (!t.split) {
      // The teeth meet it. Is everything as it should be?
      if (this.full) {
        hold();
        return this.say("full");
      }
      if (mill.ctl.dogs && c.dogs > 0.6 && next.least < DOG - 1e-4) {
        hold();
        return mill.fail("saw", "teeth");
      }
      const n = [cos(t.turn), -sin(t.turn)], at = SOUTH - t.at[1];
      const rest = clip(t.poly, n[0], n[1], at), off = clip(t.poly, -n[0], -n[1], -(at + KERF));
      if (!rest.length || !off.length) return;
      if (c.dogs < 0.6) {
        // Nothing holds it. The saw throws it round.
        hold();
        t.from = t.turn;
        t.to = t.turn - 0.45 - 0.3 * this.random();
        c.s -= 0.12;
        c.turning = 1e-6;
        return this.say("loose");
      }
      t.split = { done: 0, polys: [rest, off], gap: KERF };
      t.base ??= t.turn;
      this.say("bite");
    } else if (c.dogs < 0.6) {
      hold();
      c.stuck = true;
      c.freed = 0;
      return this.say("loose");
    }
    if (next.upper && !mill.saws.both) {
      // More wood than the lower saw can clear.
      hold();
      return this.jam("upper");
    }
    if (mill.saws.ratio < 0.3) {
      hold();
      return this.jam();
    }
    this.depth = next.wide;
    t.split.done = done;
    this.cuts += (done - before) * next.wide;
    this.cutPower = mill.saws.bite(next.wide, (done - before) / dt);
    if (done >= t.long) this.through(t, next);
  }
  jam(why) {
    const c = this.carriage;
    if (c.stuck) return;
    c.stuck = true;
    c.freed = 0;
    this.say("stall", why);
  }
  through(t, next) {
    const c = this.carriage, [rest, off] = t.split.polys, s = settle(off, t.turn, t.at);
    const board = !next.bark, thick = next.thick;
    const kind = !board ? "slab" : thick > 4.6 * inch ? "cant" : "board";
    const piece = this.add(kind, "rolls", s.poly, t.long, s.at, { pith: s.pith, wood: t.wood, seed: t.seed, feet: t.feet, next: board ? "table" : "slabs" });
    this.wood.kerf += (area(t.poly) - area(rest) - area(off)) * t.long;
    t.poly = rest;
    t.split = null;
    t.rev++;
    this.quote = null;
    if (!board) this.waste(piece);
    this.shed(piece);
    this.say("through", { kind, long: t.long, thick });
  }
  waste(t) { this.wood.waste += area(t.poly) * t.long; }
  // The off-bearers take the last of a log from the carriage.
  unload() {
    const c = this.carriage, t = c.log, both = sawn(t, 1, 0) && sawn(t, -1, 0), thick = breadth(t);
    if (!(both || thick < 0.16) || min(thick, thickness(t)) > LOW - TOP) return;
    c.log = null;
    const s = settle(t.poly, t.turn, t.at);
    const kind = !both ? "slab" : min(thick, thickness(t)) > 4.6 * inch ? "cant" : "board";
    Object.assign(t, { kind, where: "rolls", poly: s.poly, turn: 0, at: s.at, pith: s.pith, rev: t.rev + 1, next: both ? "table" : "slabs", split: null });
    if (!both) this.waste(t);
    this.shed(t);
  }
  // A piece leaves the saw on edge, and falls outward onto the rolls.
  shed(t) {
    const w = breadth(t), h = thickness(t);
    t.flop = h > w ? -PI / 2 : 0;
    t.deep = min(w, h);
    t.stage = "leave";
    t.t = 0;
    this.loose.push(t);
  }
  // It comes down on what lies there already.
  bed(t) {
    let z = TOP + this.height;
    for (const o of this.loose) if (o !== t && (o.stage === "fall" || o.stage === "lie") && o.level >= z - 1e-6) z = o.level + o.deep;
    return z;
  }
  get height() {
    let h = this.drawn;
    for (const t of this.table) h += t.deep;
    return h;
  }
  // The rolls draw the lowest board out from under the rest.
  get drawn() {
    const { busy } = this.edgers;
    return busy && west(busy) < rolls.green[1] ? busy.deep : 0;
  }

  // --- Whatever is on its way through the air ---
  fly(t, points, speed, then) {
    t.way = { points, i: 0, speed, gone: 0, left: 0, then };
    this.measure(t);
    if (!this.loose.includes(t)) this.loose.push(t);
    t.stage = "carried";
  }
  measure({ at, way }) {
    let [x, y, z] = at;
    way.left = 0;
    for (const p of way.points) {
      way.left += hypot(p[0] - x, p[1] - y, p[2] - z);
      [x, y, z] = p;
    }
  }
  carry(dt) {
    const { loose } = this;
    for (let i = loose.length - 1; i >= 0; i--) {
      const t = loose[i];
      if (t.stage === "leave") {
        t.at[0] += min(1.4 * dt, max(0, PAST + t.long / 2 - t.at[0]));
        if (t.at[0] >= PAST + t.long / 2 - 1e-6) {
          t.stage = "fall";
          t.t = 0;
          t.path = [t.at[1], t.at[2]];
          t.level = this.bed(t);
        }
      } else if (t.stage === "fall") {
        t.t = min(1, t.t + dt / 0.75);
        const u = ease(t.t);
        t.turn = t.flop * t.t * t.t;
        t.at[0] += 0.5 * dt * (1 - t.t);
        t.at[1] = t.path[0] + (flat - t.path[0]) * u;
        const bed = t.level - low(t);
        t.at[2] = max(TOP - low(t), t.path[1] + (bed - t.path[1]) * ease(min(1, t.t * 1.3)));
        if (t.t >= 1) {
          t.at[2] = bed;
          t.stage = "lie";
          t.t = 0;
          this.flatten(t);
          if (t.next === "slabs") this.say("slab");
        }
      } else if (t.stage === "lie") {
        t.t += dt;
        if (t.next === "table") {
          loose.splice(i, 1);
          this.table.push(t);
          t.stage = "table";
        } else if (t.t > 0.5) {
          const z = max(1.05, t.at[2] + 0.25);
          t.where = "slabs";
          this.fly(t, [[t.at[0], t.at[1], z], [rolls.slabs.s + (this.random() - 0.5) * 0.4, 3.9, z + 0.1], ...this.heapPlace(t)], 1.9, "slabs");
        }
      } else if (t.stage === "carried") {
        const { way } = t, v = min(way.speed, 0.25 + 3 * way.gone, 0.25 + 3 * way.left);
        let d = v * dt;
        way.gone += d;
        way.left = max(0, way.left - d);
        while (d > 0 && way.i < way.points.length) {
          const p = way.points[way.i], x = p[0] - t.at[0], y = p[1] - t.at[1], z = p[2] - t.at[2], far = hypot(x, y, z);
          if (far <= d) {
            t.at[0] = p[0];
            t.at[1] = p[1];
            t.at[2] = p[2];
            d -= far;
            way.i++;
          } else {
            const k = d / far;
            t.at[0] += x * k;
            t.at[1] += y * k;
            t.at[2] += z * k;
            d = 0;
          }
        }
        if (way.i >= way.points.length) {
          loose.splice(i, 1);
          const { then } = way;
          t.way = null;
          t.stage = then;
          this.landed(t, then);
        }
      }
    }
  }
  // Once it lies flat its section is counted from there.
  flatten(t) {
    if (!t.turn) return;
    const s = settle(t.poly, t.turn, t.at), p = t.pith;
    if (p) {
      const c = cos(t.turn), n = sin(t.turn);
      t.pith = [p[0] * c - p[1] * n, p[0] * n + p[1] * c];
    }
    t.poly = s.poly;
    t.at = s.at;
    t.turn = 0;
    t.rev++;
  }
  landed(t, then) {
    if (then === "slabs") t.landing = false;
    else if (then === "return") {
      // Let go over the rolls, it falls like a board from the saw.
      Object.assign(t, { stage: "fall", t: 0, path: [t.at[1], t.at[2]], level: this.bed(t) });
      this.loose.push(t);
    }
    else if (then === "sink" || then === "gone") {
      if (then === "sink") this.mill.boiler.pile += t.weight ?? this.mass(t);
      this.drop(t);
    } else if (then === "piled") {
      const { size } = t, { tally } = this.mill;
      tally.pieces++;
      tally.feet += size.feet;
      const name = `${size.thick}x${size.wide}x${size.long}`;
      tally.sizes[name] = (tally.sizes[name] ?? 0) + 1;
      this.wood.made += area(t.poly) * t.long;
      this.say("piled", { size: name, ...size });
      this.mill.piled(t);
    }
  }

  // --- Slabs and edgings, and the way they go to the boiler ---
  heapPlace(t) {
    // Onto the lowest of three rows.
    const heights = [0, 0, 0];
    for (const o of this.slabs) heights[o.row] = max(heights[o.row], o.top);
    const row = heights.indexOf(min(...heights)), z = heights[row];
    Object.assign(t, { row, top: z + thickness(t), landing: true, yaw: (this.random() - 0.5) * 0.03 });
    this.slabs.push(t);
    this.mill.tally.slabs++;
    const s = rolls.slabs.s + (this.random() - 0.5) * 0.3, l = HEAPS[row] + (t.kind === "edging" ? (this.random() - 0.5) * clamp(HEAPS[1] - HEAPS[0] - breadth(t), 0, 0.24) : 0);
    return [[s, l, max(z + 0.3, 1.1)], [s, l, z - low(t)]];
  }
  // Down a chute by the wall to the wharf, where the barrow takes them to the boiler.
  heap(dt) {
    this.cart -= dt;
    const { slabs, ends, mill } = this, { boiler } = mill;
    if (this.cart > 0) return;
    this.cart = 1.4;
    // The wood of other days is brought when nothing is sawn.
    if (boiler.pile < 90) boiler.pile += 4;
    // More than the fires need goes over the edge of the wharf.
    if (boiler.pile > 1400) boiler.pile = 1400;
    if (ends.length > 5 || (ends.length && boiler.pile < 200)) {
      if (ends.at(-1).way) return;
      const t = ends.pop();
      t.where = "fuel";
      return this.fly(t, [[t.at[0], 2.5, t.at[2]], [t.at[0], 2.5, -0.7]], 1.2, "sink");
    }
    if (slabs.length < (boiler.pile < 300 ? 1 : 14)) return;
    let best = null;
    for (const t of slabs) if (!t.landing && (!best || t.top > best.top)) best = t;
    if (!best || slabs.some((t) => t.landing && t.row === best.row)) return;
    slabs.splice(slabs.indexOf(best), 1);
    best.where = "fuel";
    this.fly(best, [[best.at[0], best.at[1], best.at[2] + 0.2], [best.at[0], 6.12, max(0.5, best.at[2] + 0.2)], [best.at[0], 6.12, -0.8]], 1.3, "sink");
  }

  // --- Before the edger ---
  wait(dt) {
    const { table, mill } = this, pace = max(0.4, 1.15 * mill.line.ratio); // by hand if the rolls stand
    const first = TOP + this.drawn;
    let z = first;
    for (let i = 0; i < table.length; i++) {
      const t = table[i], to = rolls.green[1] - 0.1 - t.long / 2;
      t.at[0] = min(to, t.at[0] + pace * dt);
      const rest = z + t.deep / 2;
      if (t.at[2] > rest) t.at[2] = max(rest, t.at[2] - 0.5 * dt);
      z += t.deep;
      t.settled = t.at[0] >= to - 1e-6 && abs(t.at[2] - rest) < 1e-6 && first === TOP;
    }
    // Heavy timbers have no business with the edger, nor what is square and as wide as it should be. They run straight through.
    const t = table[0];
    if (t?.settled && !this.edgers.busy && this.gap(t) && mill.line.ratio > 0.5) {
      if (t.plain === undefined) {
        const heavy = t.deep > HEAVY, even = square(t.poly, heavy ? 0.07 : 0.03);
        t.plain = heavy || (even && !mill.divides(t));
        t.wany = !even;
      }
      if (t.plain) this.enter(t, null);
    }
    this.edgers.turns = 4.2 * mill.line.turns;
    this.edgers.width += clamp(mill.ctl.width * inch - this.edgers.width, -0.35 * dt, 0.35 * dt);
  }
  gap(t) { const last = this.line.at(-1); return !last || west(last) > edger.s + 1.2 || last.stage === "out" && west(last) > edger.s + 0.8; }
  edge() {
    const { table, mill } = this, t = table[0];
    if (this.edgers.busy) return "busy";
    if (!t) return "noBoard";
    if (mill.line.ratio < 0.5) return "still";
    if (!t.settled) return "coming";
    if (!this.gap(t)) return "ahead";
    if (this.aside.length >= aside.most) return "leftovers";
    const w = mill.ctl.width * inch;
    if (abs(this.edgers.width - w) > 0.004) return "setting";
    const [a, b, thick] = clear(t.poly), xs = t.poly.map((p) => p[0]), x0 = min(...xs), x1 = max(...xs);
    if (w > x1 - x0 + 0.003) return "narrow";
    // As much clean wood between the saws as there is.
    let from = (a + b - w) / 2;
    // Of a wide board only the bark is taken off beside the fence, so that what is left over
    // stays in one piece. If that would not make a board, both edges get their share.
    if (b - a > w) from = b - a - w - THIN > widths[0] * inch ? a : min(from, max(a, x0 + 0.08));
    from = clamp(from, x0, max(x0, x1 - w));
    const inner = clip(clip(t.poly, 1, 0, from + w), -1, 0, -from);
    const polys = [inner, clip(t.poly, 1, 0, from - THIN), clip(t.poly, -1, 0, -(from + w + THIN))].filter((p, i) => !i || (p.length && area(p) > 1e-5));
    t.wany = w > b - a + 0.012;
    t.wide = mill.ctl.width;
    this.enter(t, { done: 0, polys, gap: THIN }, edger.guide - from, thick);
    this.say("edge");
    return true;
  }
  enter(t, split, l = flat, thick = t.deep) {
    this.table.shift();
    this.line.push(t);
    this.edgers.busy = t;
    Object.assign(t, { stage: "edging", where: "edger", split, lane: l, goal: swing.s - 0.12, slow: clamp((2.2 * inch) / thick, 0.35, 1) });
  }
  // Has a board gone through the edger, or not yet?
  edging(t, dt, moved) {
    const e = this.edgers, done = clamp(east(t) - edger.s, 0, t.long);
    if (t.split) {
      t.split.done = done;
      if (done > 0 && moved) this.linePower += (t.split.polys.length - 1) * t.deep * THIN * (moved / dt) * 12e6;
    }
    if (west(t) < edger.s + 0.48) return; // clear of the saws
    e.busy = null;
    t.where = "rolls";
    t.stage = "bay";
    if (!t.split) return this.say("edged");
    const { polys } = t.split, before = area(t.poly);
    let after = 0;
    for (const [i, p] of polys.entries()) {
      after += area(p);
      if (!i) continue;
      const s = settle(p, 0, t.at), [a, b, deep] = clear(s.poly), more = (b - a) / inch >= widths[0];
      const o = this.add(more ? "board" : "edging", "rolls", s.poly, t.long, s.at, { wood: t.wood, seed: t.seed, feet: t.feet, deep, pith: t.pith && [t.pith[0] + s.pith[0], t.pith[1] + s.pith[1]] });
      if (more) {
        this.setAside(o);
        continue;
      }
      this.waste(o);
      o.where = "slabs";
      // On from under the rear roll, up, and round the edger.
      const z = 1.3 + 0.12 * i, e = o.at[0] + 0.5;
      this.fly(o, [[e, o.at[1], o.at[2]], [e, o.at[1], z], [e, 3.2, z], [e - 1.1, 4.2, z], [rolls.slabs.s, 4.3, z], ...this.heapPlace(o)], 2.5, "slabs");
    }
    this.wood.kerf += (before - after) * t.long;
    const s = settle(polys[0], 0, t.at);
    if (t.pith) t.pith = [t.pith[0] + s.pith[0], t.pith[1] + s.pith[1]];
    t.poly = s.poly;
    t.at = s.at;
    t.split = null;
    t.rev++;
    this.say("edged");
  }

  // What is wide enough for another board is laid down beside the rolls. Somebody has to
  // say whether it is worth another pass.
  setAside(o) {
    let z = aside.z;
    for (const p of this.aside) z += p.deep;
    this.aside.push(o);
    o.where = "aside";
    const e = o.at[0] + 0.5, s = aside.s - o.long / 2, l = aside.l - south(o), up = max(1.1, z + 0.4);
    this.fly(o, [[e, o.at[1], o.at[2]], [e, o.at[1], up], [s, l, up], [s, l, z - low(o)]], 2.2, "aside");
  }
  // The uppermost of them, once it lies still.
  get left() {
    const o = this.aside.at(-1);
    return o && !o.way ? o : null;
  }
  again() {
    const o = this.left;
    if (!o) return this.aside.length ? "coming" : "nothingLeft";
    if (!this.takes(o.deep)) return "tableFull";
    this.aside.pop();
    Object.assign(o, { where: "rolls", next: "table", flop: 0, plain: undefined });
    const [s, l] = o.at, to = plan.bridge.s[0] - 0.4 - o.long / 2, z = 2.05;
    // Over the head of the edgerman, and down on the rolls this side of the foot bridge.
    this.fly(o, [[s, l, z], [to, 3.0, z], [to, flat, z], [to, flat, 1.75]], 2.8, "return");
    this.say("again");
    return true;
  }
  scrap() {
    const o = this.left;
    if (!o) return this.aside.length ? "coming" : "nothingLeft";
    this.aside.pop();
    Object.assign(o, { kind: "edging", where: "slabs" });
    this.waste(o);
    const [s, l] = o.at, z = max(1.3, o.at[2] + 0.4);
    this.fly(o, [[s, l, z], [s - 1.1, 4.2, z], [rolls.slabs.s, 4.3, z], ...this.heapPlace(o)], 2.5, "slabs");
    this.say("scrap");
    return true;
  }

  // --- From there to the pile ---
  run(dt) {
    const { line, mill, swing: w } = this, pace = mill.line.ratio, { ctl } = mill;
    this.linePower = 0;
    w.turns = 4.6 * mill.line.turns;
    this.planers.turns = 9 * mill.line.turns;
    for (let i = 0; i < line.length; i++) {
      const t = line[i], ahead = line[i - 1];
      let v = 0;
      if (t.stage === "edging") v = 0.85 * t.slow * pace;
      else if (t.stage !== "dry") v = (t.planing ? 0.5 : 1.15) * pace;
      // Before the edger it is brought into line with the saws.
      const askew = t.stage === "edging" && abs(t.lane - t.at[1]) > 1e-4;
      if (askew) t.at[1] += clamp(t.lane - t.at[1], -0.45 * dt, 0.45 * dt);
      const was = t.at[0], stop = min(askew && t.split ? edger.s - 0.2 : t.goal, ahead ? west(ahead) - 0.12 : Infinity) - t.long / 2;
      const d = clamp(stop - was, 0, v * min(1, 0.25 + 2.5 * (t.goal - t.long / 2 - was)) * dt);
      t.at[0] += d;
      t.rests = t.goal - t.long / 2 - t.at[0] < 0.002;
      if (d) {
        if (t.stage !== "edging") t.at[1] += clamp(swing.l - t.at[1], -0.25 * dt, 0.25 * dt);
        const rest = TOP - low(t);
        if (t.at[2] > rest) t.at[2] = max(rest, t.at[2] - 0.3 * dt);
      }
      if (t.stage === "edging") this.edging(t, dt, d);
      if (t.stage === "out") this.dress(t, dt, d);
    }
    // The swing saw comes across and goes back by its own weight.
    if (w.t > 0) {
      const was = w.t;
      w.t += dt / 2.2;
      w.out = sin(PI * min(1, w.t)) ** 2;
      const t = this.under;
      if (t && w.t < 0.5 && w.out > 0.15) this.linePower += 3500;
      if (was < 0.5 && w.t >= 0.5 && t) this.sever(t);
      if (w.t >= 1) w.t = w.out = 0;
    }
    // What has come to the end is lifted over to the pile.
    const first = line[0];
    if (first && first.goal === DRY && first.rests && !this.stack.carting) {
      first.t = (first.t ?? 0) + dt;
      if (first.t > 0.5) {
        line.shift();
        this.pileUp(first);
      }
    }
    if (this.stack.carting) this.clearPile(dt);
  }
  // The board that the trimmer has in hand.
  get trimming() {
    for (const t of this.line) if (t.stage !== "out") return t.stage === "edging" ? null : t;
    return null;
  }
  get under() {
    const t = this.trimming;
    return t && (t.stage === "square" || t.stage === "length") ? t : null;
  }
  advance() {
    const t = this.trimming, { mill } = this, want = mill.ctl.length * foot;
    if (!t) return "noBoard";
    if (mill.line.ratio < 0.5) return "still";
    if (this.swing.out > 0.03) return "sawOut";
    if (!t.rests) return "coming";
    if (t.stage === "square" || t.stage === "length") return "underSaw";
    t.where = "trim";
    if (!t.squared) {
      t.stage = "square";
      t.goal = swing.s + 0.09;
      t.rests = false;
      return true;
    }
    if (want > t.long + 0.012) return "short";
    if (want > t.long - 0.05) {
      // It is the right length already.
      this.finish(t, mill.ctl.length);
      return true;
    }
    t.stage = "length";
    t.goal = swing.s + want;
    t.rests = false;
    return true;
  }
  pull() {
    const t = this.under;
    if (this.swing.t) return "sawOut";
    if (this.mill.line.ratio < 0.5) return "still";
    if (!t) return "noBoard";
    if (!t.rests) return "coming";
    this.swing.t = 1e-6;
    this.say("pull");
    return true;
  }
  sever(t) {
    const cut = swing.s, e = east(t), w = west(t), { mill } = this, sizeOf = mill.ctl.length;
    this.wood.kerf += area(t.poly) * THIN;
    if (t.stage === "square") {
      const long = e - cut - THIN / 2;
      this.end(t, long, cut + THIN / 2 + long / 2);
      t.long = cut - THIN / 2 - w;
      t.at[0] = w + t.long / 2;
      t.stage = "bay";
      t.goal = cut - THIN / 2;
      t.squared = true;
      t.rev++;
    } else {
      // The part beyond the saw is the board. What is left may make another.
      const long = cut - THIN / 2 - w, make = round((e - cut) / foot);
      if (long >= 8 * foot - 0.012) {
        const o = this.add(t.kind, "trim", t.poly, long, [w + long / 2, t.at[1], t.at[2]], { wood: t.wood, seed: t.seed, pith: t.pith, stage: "bay", goal: cut - THIN / 2, squared: true, plain: t.plain, wide: t.wide, wany: t.wany, deep: t.deep, feet: t.feet, rests: true });
        this.line.splice(this.line.indexOf(t) + 1, 0, o);
      } else if (long > 0.01) this.end(t, long, w + long / 2);
      t.long = e - cut - THIN / 2;
      t.at[0] = e - t.long / 2;
      t.rev++;
      this.finish(t, make || sizeOf);
    }
    this.say("trimmed");
  }
  // The odd end goes under the rolls.
  end(t, long, s) {
    if (long < 0.004) return;
    const o = this.add("end", "trim", t.poly, long, [s, t.at[1], t.at[2]], { wood: t.wood, seed: t.seed, pith: t.pith });
    this.waste(o);
    if (long > 0.55) {
      // Too long for that. It is lifted off, clear of saw and lever, and goes with the slabs.
      o.where = "slabs";
      return void this.fly(o, [[s - 0.22, t.at[1], t.at[2] + 0.02], [s - 0.22, t.at[1], 1.6], [s - 0.5, 4.2, 1.6], [rolls.slabs.s, 4.3, 1.6], ...this.heapPlace(o)], 2.5, "slabs");
    }
    let z = 0;
    for (const p of this.ends) z = max(z, p.top);
    o.top = z + t.deep;
    o.where = "slabs";
    const up = lift(o);
    if (o.top > 0.4) {
      // No room below. It goes down to the barrow at once.
      o.where = "fuel";
      return void this.fly(o, [[s, 2.5, t.at[2] + 0.1], [s, 2.5, -0.7]], 1.8, "sink");
    }
    this.ends.push(o);
    this.fly(o, long > 0.4 ? [[s, 2.5, t.at[2] + 0.1], [s, 2.5, z + up + 0.02], [s, 1.5, z + up]] : [[s, t.at[1], z + up]], 1.8, "ends");
  }
  finish(t, long) {
    const thick = nominal(t.deep), wide = t.wide ?? floor(breadth(t) / inch + 0.15);
    t.size = { thick, wide, long, feet: (thick * wide * long) / 12 * (t.wany ? 0.5 : 1), wany: !!t.wany, dressed: false };
    t.stage = "out";
    t.goal = DRY;
    t.rests = false;
    t.where = "rolls";
  }
  // Through the planer, or past its knives when they are lifted.
  dress(t, dt, moved) {
    const { mill } = this;
    const p = this.planers, e = east(t);
    if (e < planer.s - 0.3) return;
    if (t.planing === undefined) {
      // The trimmer knows which boards are to be planed, and sees to the lever as they come.
      if (mill.crew.trim && t.dressing !== undefined) mill.ctl.dress = +t.dressing;
      t.planing = !!this.mill.ctl.dress && !t.wany && t.deep < 0.17 && breadth(t) < 0.64;
      if (t.planing) {
        const x0 = south(t) + 0.004, x1 = north(t) - 0.004, y0 = low(t) + 0.003, y1 = high(t) - 0.003;
        t.split = { done: 0, polys: [clip(clip(clip(clip(t.poly, 0, -1, -y0, 2), 1, 0, x1, 2), 0, 1, y1, 2), -1, 0, -x0, 2)], gap: 0 };
        p.busy = t;
        t.where = "planer";
        this.say("plane");
      }
    }
    if (!t.planing) return;
    t.split.done = clamp(e - planer.s, 0, t.long);
    if (moved) this.linePower += 4200 * mill.line.ratio;
    if (west(t) < planer.s + 0.25) return;
    this.wood.kerf += (area(t.poly) - area(t.split.polys[0])) * t.long;
    t.poly = t.split.polys[0];
    t.split = null;
    t.rev++;
    t.planing = false;
    t.size.dressed = true;
    t.at[2] = TOP - low(t);
    t.where = "rolls";
    p.busy = null;
  }

  // --- The pile, in layers with sticks between them for the air ---
  spot(t) {
    const { stack } = this, w = breadth(t), h = thickness(t);
    let row = stack.rows.at(-1);
    if (!row || row.used + w > pile.l[1] - pile.l[0] || abs(h - row.h) > 0.03) {
      const z = row ? row.z + row.h : 0, deep = row ? inch : 4 * inch;
      if (z + deep + h > 1.62) return null;
      row = { z: z + deep, h, used: 0, items: [] };
      stack.rows.push(row);
      const long = pile.l[1] - pile.l[0], a = deep / 2;
      for (const s of [-1.05, 0, 1.05]) {
        const poly = [[-a, -a, 1], [a, -a, 1], [a, a, 1], [-a, a, 1]];
        row.items.push(this.add("edging", "pile", poly, long, [pile.s + s, (pile.l[0] + pile.l[1]) / 2, z + a], { yaw: PI / 2, stick: true }));
      }
    }
    const l = pile.l[0] + row.used + w / 2;
    row.used += w + 0.02;
    row.h = max(row.h, h);
    row.items.push(t);
    return [pile.s + (this.random() - 0.5) * 0.1, l, row.z - low(t)];
  }
  pileUp(t) {
    const to = this.spot(t);
    if (!to) {
      this.stack.carting = true;
      this.stack.wait = 1.5;
      this.line.unshift(t);
      return;
    }
    t.where = "pile";
    const z = max(1.0, to[2] + 0.3);
    this.fly(t, [[t.at[0], t.at[1], z], [to[0], to[1], z], to], 1.5, "piled");
  }
  // When it is high enough a truck takes it out to the wharf, from the top down.
  clearPile(dt) {
    const { stack } = this;
    stack.wait -= dt;
    if (stack.wait > 0) return;
    stack.wait = 0.45;
    const row = stack.rows.at(-1);
    if (!row) return void (stack.carting = false);
    const t = row.items.pop();
    if (!row.items.length) stack.rows.pop();
    if (!t) return;
    const z = max(1.3, t.at[2] + 0.25);
    this.fly(t, [[t.at[0], t.at[1], z], [66.5, t.at[1], z]], 2.6, "gone");
    this.away++;
  }

  // A piece that lies finished on the pile, for the state that the mill begins with.
  lay(thick, wide, long, wood = 0) {
    const a = (wide * inch) / 2, b = (thick * inch) / 2;
    const t = this.add("board", "pile", [[-a, -b, 1], [a, -b, 1], [a, b, 1], [-a, b, 1]], long * foot, [pile.s, 0, 0], { wood, deep: thick * inch, size: { thick, wide, long, feet: (thick * wide * long) / 12 }, pith: [(this.random() - 0.5) * 0.3, 0.1 + this.random() * 0.2] });
    t.at = this.spot(t);
    t.stage = "piled";
    return t;
  }
}
const DRY = rolls.dry[1] - 0.15;
const footS = (t) => slip.s + clamp(4.88 - t.long, 0, 0.35) * 0.35; // a short log lies a little to the east, where it finds two head blocks
const NOTHING = Object.freeze({ thick: 0, wide: 0, least: 0, upper: false, bark: true });
