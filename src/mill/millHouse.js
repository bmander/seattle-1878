import * as T from "three";
import { lamps, plan } from "./millPlan.js";
import { lightLamps, millMaterial } from "./millPaint.js";
import { props } from "./millProps.js";
import { drawing, glowMaterial, shop } from "../machinery/workshop.js";
import { light } from "../daylight.js";
import { dusk } from "../horizon.js";
import { noise } from "../smoke.js";
// The inside of the mill hall: planks, boards, trusses, lamps, the stile over the rolls
// and the chalk board. mill.py bakes the outside, and the floor below these planks. All
// of it stands an inch clear of the baked walls. The frame follows common practice.
const { PI, cos, sin, abs, min, max, floor } = Math;
const both = [-1, 1];
const { length: L, half, peak, bays, open, bridge, hatch } = plan, holes = [...plan.holes, ...plan.traps], bay = L / bays;
const IN = half - 0.12, WALL = half - 0.09; // the inner face of the boards, and where they end
const EAVE = 3.68, PLATE = 4.13, SLOPE = 0.4365; // under the plate, over it, and how the roof falls
const roof = (l) => peak - 0.06 - SLOPE * abs(l);
const order = (a, b) => (a < b ? [a, b] : [b, a]);
// Steady random numbers from a place.
const chance = (a, b = 0) => { const x = sin(a * 127.1 + b * 311.7) * 43758.5453; return x - floor(x); };
// The parts of a rectangle around others.
const without = (box, cuts) => cuts.reduce((parts, [a, b, c, d]) => parts.flatMap((p) => {
  const [w, e, s, n] = p;
  if (a >= e || b <= w || c >= n || d <= s) return [p];
  const l = max(a, w), r = min(b, e);
  return [[w, l, s, n], [r, e, s, n], [l, r, s, c], [l, r, d, n]].filter((q) => q[1] - q[0] > 0.02 && q[3] - q[2] > 0.02);
}), [box]);
const windowed = (j, side) => j % 3 !== 0 && !open[side < 0 ? "south" : "north"].includes(j);
const PANE = [1.39, 2.97, 0.88]; // foot, head and half the width of a window
const PIPES = [[43.28, -5.02], [46.88, -5.78]]; // where the exhausts of the two engines pass the roof
const joined = (j, side) => open.noPost.some(([a, b]) => a === j && b === side);

// Where feet have gone: paths through the hall, and how wide they are. The planks are
// pale and hollow there, and dark with oil about the engines.
const paths = [[[1.5, -3.1], [27, -3.1], 0.75], [[27, -2.9], [31, -1.9], 0.6], [[31, -1.5], [60, -1.1], 0.8], [[1.8, -3], [2.6, 5], 0.8], [[2.6, 5], [8.6, 5.4], 0.6], [[18.6, 3.3], [21.5, 3.6], 0.6], [[21.5, 3.6], [30, 3.6], 0.5], [[29.9, 3.7], [41.3, 3.5], 0.6], [[41.3, 3.5], [51.5, 3.6], 0.6], [[51.8, 5.9], [60.5, 5.9], 0.35], [[34, -5.8], [45, -5.8], 0.45], [[48.8, -2], [48.8, -6.4], 0.5], [[53.5, -6.4], [59.5, -1], 0.7], [[56, -0.8], [62, 0], 1], [[30.9, -2.2], [30.9, -0.4], 0.45], [[30.9, 3.2], [30.9, 4.6], 0.45]];
const pools = [[40, -4.6, 2.4, 0.9], [47.2, -4.4, 1.7, 1.2], [38.6, -3.3, 2, 0.9], [33.4, 1.5, 1.3, 1.3], [51.3, 1.5, 1.2, 1.4], [20.7, 1.9, 1.1, 1.2], [42.3, -5.9, 1.4, 0.3]];
export const wear = (s, l) => min(1, max(...paths.map(([[a, c], [b, d], w]) => {
  const k = min(1, max(0, ((s - a) * (b - a) + (l - c) * (d - c)) / ((b - a) ** 2 + (d - c) ** 2)));
  return Math.exp(-((s - a - k * (b - a)) ** 2 + (l - c - k * (d - c)) ** 2) / (w * w));
})));
const oily = (s, l) => pools.reduce((k, [a, c, x, y]) => max(k, Math.exp(-(((s - a) / x) ** 2) - ((l - c) / y) ** 2)), 0);
const JOIST = 1.107, joists = Math.round((L - 0.2) / JOIST), onJoist = (k) => 0.1 + ((L - 0.2) * k) / joists;
const busy = (s, l, room = 0) => plan.solids.some(({ box: [a, b, c, d] }) => s > a + room && s < b - room && l > c + room && l < d - room);
const inHole = (s, l) => holes.some(({ box: [a, b, c, d] }) => s > a - 0.03 && s < b + 0.03 && l > c - 0.03 && l < d + 0.03);
// Fir planks as they came off the saw, none as wide as the next, that meet on the joists.
const boards = (() => {
  const all = [];
  for (let l = -half + 0.07, i = 0; l < half - 0.08; i++) {
    let wide = 0.205 + 0.15 * chance(i, 71);
    if (half - 0.07 - l - wide < 0.16) wide = half - 0.07 - l;
    for (let k = 0, n = 0; k < joists; n++) {
      const to = min(joists, k + (n ? 4 + floor(4 * chance(i, n)) : 2 + floor(5 * chance(i, 5)))), end = joists - to < 2 ? joists : to, dice = chance(i * 3.1, n + 1);
      const [paint, tone] = dice < 0.58 ? ["board", 1.25] : dice < 0.74 ? ["oak", 0.74] : dice < 0.95 ? ["grey", 0.95] : ["fir", 0.62];
      all.push({
        i, n, paint, tone: tone * (0.8 + 0.4 * chance(i * 1.7, n + 40)), s: [onJoist(k), onJoist(end)], l: [l, l + wide],
        gap: chance(i, 90) < 0.12 ? 0.013 : 0.003 + 0.004 * chance(i, 91), low: 0.004 * chance(i, n + 60), cup: 0.11 * (chance(i, n + 80) - 0.4), k: [k, end],
      });
      k = end;
    }
    l += wide;
  }
  return all;
})();
const topOf = (p, s, l) => 0.008 - p.low - 0.0045 * wear(s, l);
function planks() {
  const b = shop();
  b.along = "s";
  b.open = 6;
  for (const p of boards) for (const [w, e, c, d] of without([p.s[0], p.s[1] - 0.002 - 0.006 * chance(p.n, p.i), p.l[0], p.l[1] - p.gap], holes.map((h) => h.box))) {
    const n = max(1, Math.round((e - w) / 1.9)), m = (c + d) / 2, ring = [];
    for (let k = 0; k <= n; k++) {
      const s = w + ((e - w) * k) / n, foot = wear(s, m), z = topOf(p, s, m);
      // The edges are rounded off by boots and barrows, and split away here and there.
      const [x, y] = [3, 7].map((q) => 0.004 + 0.007 * foot * chance(s * 1.3, p.i + q) + (chance(s * 2.9, p.i * q) < 0.12 ? 0.012 : 0));
      ring.push({ at: [[s, c, z - 0.014], [s, c + x, z], [s, d - y, z], [s, d, z - 0.014]], shade: p.tone * (0.8 + 0.42 * foot) * (1 - 0.5 * oily(s, m)) });
    }
    const tilt = (y) => [0, y, 1 - abs(y) / 2], normals = [[tilt(-0.7), tilt(-0.4)], [tilt(-p.cup), tilt(p.cup)], [tilt(0.4), tilt(0.7)]];
    for (let k = 1; k <= n; k++) for (let j = 0; j < 3; j++) {
      const [q, r] = [ring[k - 1], ring[k]], [u, v] = normals[j], edge = j === 1 ? 1 : 0.62;
      for (const [o, i, t] of [[q, j, u], [r, j, u], [r, j + 1, v], [q, j, u], [r, j + 1, v], [q, j + 1, v]]) { b.shade = o.shade * edge; b.vertex(o.at[i], t, p.paint); }
    }
  }
  // It is dark between them.
  b.shade = 0.5;
  for (const [w, e, c, d] of without([0.1, L - 0.1, -half + 0.07, half - 0.07], holes.map((h) => h.box))) b.face("floor", [w, c, -0.016], [e, c, -0.016], [e, d, -0.016], [w, d, -0.016]);
  // Joists show at the edges of the pits, under the sawn ends of the planks.
  b.along = null;
  for (const { box: [w, e, s, n] } of holes) {
    b.shade = 0.6;
    for (const [a, c, d, f] of [[w - 0.1, w, s - 0.1, n + 0.1], [e, e + 0.1, s - 0.1, n + 0.1], [w, e, s - 0.1, s], [w, e, n, n + 0.1]]) b.box("board", [a, c], [d, f], [-0.36, -0.05]);
    b.shade = 0.9;
    const ring = [[w, s], [e, s], [e, n], [w, n]];
    ring.forEach((q, i) => { const r = ring[(i + 1) % 4]; b.face("oak", [...q, -0.05], [...r, -0.05], [...r, 0.004], [...q, 0.004]); });
  }
  return b;
}
// A flat scrap on the floor or a wall: put() makes a point of the hall from two measures.
const scrap = (b, paint, put, x, y, wide, high, turn = 0) => {
  const c = cos(turn), s = sin(turn);
  b.face(paint, ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => put(x + (i * wide * c - j * high * s) / 2, y + (i * wide * s + j * high * c) / 2)));
};
// What makes a floor of planks: nails in pairs over the joists, splinters, and the
// places that have been mended.
function floorTrim() {
  const b = shop();
  b.open = 6;
  b.along = "s";
  for (const p of boards) {
    const [c, d] = [p.l[0], p.l[1] - p.gap], m = (c + d) / 2;
    for (let k = p.k[0]; k <= p.k[1]; k++) for (const l of [c + 0.045, d - 0.045]) {
      const s = onJoist(k) + (k === p.k[0] ? 0.022 : k === p.k[1] ? -0.028 : 0) + 0.02 * (chance(k + l, p.i) - 0.5), at = l + 0.016 * (chance(k, l * 9) - 0.5);
      if (busy(s, at, 0.25) || inHole(s, at) || chance(s, at) < (k > p.k[0] && k < p.k[1] && wear(s, at) < 0.12 ? 0.72 : 0.1)) continue;
      const z = topOf(p, s, m) + 0.0012;
      b.shade = 0.55 + 0.5 * chance(at, s);
      scrap(b, chance(s * 3, at) < 0.3 ? "rust" : "iron", (x, y) => [x, y, z], s, at, 0.008, 0.0115);
    }
    // Splinters off the edges, where the work goes over them.
    for (let q = 0; q < 5; q++) {
      const s = p.s[0] + 0.1 + (p.s[1] - p.s[0] - 0.5) * chance(p.i + q * 3, p.n * 7), l = q % 2 ? c : d, way = q % 2 ? 1 : -1;
      if (chance(q, p.i * 3 + p.n) > 0.1 + 0.5 * wear(s, l) || busy(s, l, 0.2) || inHole(s, l) || inHole(s + 0.4, l)) continue;
      const long = 0.09 + 0.3 * chance(s, l), deep = way * (0.006 + 0.013 * chance(l, s)), z = topOf(p, s, m) + 0.001;
      b.shade = 0.45;
      b.face("floor", [s, l, z], [s + long * 0.7, l + deep * 0.75, z], [s + long, l + deep, z], [s + long, l, z]);
      b.shade = p.tone * 1.25;
      b.face(p.paint, [s + long * 0.1, l + deep * 0.18, z + 0.001], [s + long * 0.7, l + deep * 0.75, z + 0.001], [s + long, l + deep, z + 0.001], [s + long * 0.8, l + deep * 1.2, z + 0.001]);
    }
  }
  // Mended places: a sheet of iron, an old saw blade flattened, new pieces of plank let in.
  const flat = (z) => (x, y) => [x, y, z];
  const plate = (paint, s, l, wide, high, turn, tone) => {
    b.shade = tone;
    b.along = "l";
    scrap(b, "floor", flat(0.0095), s, l, wide + 0.012, high + 0.012, turn);
    b.shade = tone;
    scrap(b, paint, flat(0.0115), s, l, wide, high, turn);
    b.along = "s";
    b.shade = 0.8;
    const c = cos(turn), d = sin(turn), n = Math.round(wide / 0.12), m = max(2, Math.round(high / 0.12));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) if (i % n === 0 || j % m === 0) {
      const x = (i / n - 0.5) * (wide - 0.04), y = (j / m - 0.5) * (high - 0.04);
      scrap(b, "iron", flat(0.0128), s + x * c - y * d, l + x * d + y * c, 0.011, 0.011, i + j);
    }
  };
  plate("worn", 6.35, -2.75, 0.62, 0.4, 0.03, 0.42);
  plate("tin", 35.6, -1.35, 0.44, 0.52, -0.04, 0.6);
  plate("cast", 56.8, -0.35, 0.8, 0.36, 0.02, 1.15);
  plate("tin", 24.2, 3.75, 0.5, 0.32, 0.05, 0.5);
  for (const [s, l, long] of [[14.9, -3.4, 1.107], [3.9, 3.7, 1.66], [39.3, 3.75, 1.107], [55.1, -3.1, 2.21], [44.6, -1.35, 0.9]]) {
    const p = boards.find((q) => s > q.s[0] && s < q.s[1] && l > q.l[0] && l < q.l[1]);
    if (!p) continue;
    const [c, d] = [p.l[0] + 0.001, p.l[1] - p.gap - 0.001];
    b.shade = 0.35;
    b.face("floor", [s, c, 0.0092], [s + long, c, 0.0092], [s + long, d, 0.0092], [s, d, 0.0092]);
    b.shade = 0.95 + 0.2 * chance(s, l);
    b.block("fir", [s + 0.006, s + long - 0.006], [c + 0.004, d - 0.004], [0.002, 0.014], 0.003);
    b.shade = 0.8;
    for (const x of [s + 0.04, s + long / 2, s + long - 0.04]) for (const y of [c + 0.04, d - 0.04]) scrap(b, "iron", flat(0.0152), x, y, 0.009, 0.012);
  }
  return b;
}

// Boards on end, side by side, on a wall across l or s, around the openings in it. No
// board is as wide as the next, and none has stayed quite flat.
function lining(b, put, from, to, foot, head, cuts = [], back = [0, 0]) {
  const high = (x, z1) => min(z1, typeof head === "function" ? head(x) : head);
  for (let a = from, i = 0; a < to - 0.01; i++) {
    let c = a + 0.19 + 0.16 * chance(a * 3.7, foot + 1);
    if (to - c < 0.15) c = to;
    const end = c - (chance(a, foot + 5) < 0.08 ? 0.012 : 0.004 + 0.003 * chance(a, 6)), dice = chance(a * 5.3, foot + 9), cup = 0.24 * (chance(a, foot + 11) - 0.5);
    const paint = dice < 0.68 ? "board" : dice < 0.88 ? "grey" : "floor";
    b.shade = (0.72 + 0.5 * chance(a * 7.7, foot + 3)) * (paint === "floor" ? 1.4 : paint === "grey" ? 0.8 : 1);
    for (const [w, e, z0, z1] of without([a, end, foot, 9], cuts)) {
      const q = [put(w, z0), put(e, z0), put(e, high(e, z1)), put(w, high(w, z1))];
      const run = [q[1][0] - q[0][0], q[1][1] - q[0][1]], size = Math.hypot(...run), [x, y] = run.map((v) => v / size), t = 1 - abs(cup) / 2;
      const n0 = [y * t - x * cup, -x * t - y * cup, 0], n1 = [y * t + x * cup, -x * t + y * cup, 0];
      b.quad(paint, ...q, n0, n1, n1, n0);
    }
    a = c;
  }
  // Something just behind, or from afar the gaps flicker as rows of black dots.
  b.shade = 0.6;
  const behind = (x, z) => { const p = put(x, z); return [p[0] + back[0] * 0.007, p[1] + back[1] * 0.007, p[2]]; };
  for (const [w, e, z0, z1] of without([from, to, foot, 9], cuts)) for (const [p, q] of w < 0 && e > 0 ? [[w, 0], [0, e]] : [[w, e]]) b.face("board", behind(p, z0), behind(q, z0), behind(q, high(q, z1)), behind(p, high(p, z1)));
}
function walls() {
  const b = shop();
  b.open = 5;
  b.along = "z";
  for (const side of both) {
    for (let j = 0; j < bays; j++) {
      if (open[side < 0 ? "south" : "north"].includes(j)) continue;
      const x = (j + 0.5) * bay, [z0, z1, w] = PANE;
      lining(b, (s, z) => [s, side * IN, z], j * bay, (j + 1) * bay, 0, EAVE + 0.05, windowed(j, side) ? [[x - w, x + w, z0, z1]] : [], [0, side]);
    }
    b.shade = 0.8;
    b.along = null;
    // The plate, and the posts that carry it.
    b.block("floor", [0.1, L - 0.1], order(side * (half - 0.19), side * WALL), [EAVE - 0.03, PLATE], 0.015);
    for (let j = 0; j <= bays; j++) if (!joined(j, side)) b.block("floor", [max(0.1, j * bay - 0.18), min(L - 0.1, j * bay + 0.18)], order(side * (half - 0.2), side * (half - 0.02)), [0, EAVE], 0.015);
    for (const [j] of open.noPost.filter(([, k]) => k === side)) b.block("floor", [(j - 1) * bay, (j + 1) * bay], order(side * (half - 0.18), side * (half - 0.02)), [3.23, EAVE], 0.015);
    b.along = "z";
  }
  // The gables. The wide door of the west one stands shut against the shed.
  for (const [s, east] of [[0.12, false], [L - 0.12, true]]) {
    const put = (l, z) => [s, l, z], out = [east ? 1 : -1, 0];
    for (const side of both) lining(b, put, ...order(side * 1.86, side * IN), 0, EAVE + 0.45, east ? [side < 0 ? [-4.07, -2.77, 1.17, 2.97] : [...hatch.l, ...hatch.z]] : [], out);
    lining(b, put, -1.86, 1.86, 3.1, EAVE + 0.45, [], out);
    lining(b, put, -IN, IN, EAVE + 0.45, (l) => max(EAVE + 0.45, roof(l)), [], out);
    b.shade = 0.8;
    b.along = null;
    const in2 = order(s, s + (east ? -0.09 : 0.09));
    for (const side of both) b.block("floor", in2, order(side * 1.86, side * 2.02), [0, 3.12], 0.012);
    b.block("floor", in2, [-2.3, 2.3], [3.1, 3.3], 0.012).block("floor", in2, [-IN, IN], [EAVE + 0.36, EAVE + 0.54], 0.012);
    b.along = "z";
    if (!east) {
      lining(b, (l, z) => [s + 0.02, l, z], -1.86, 1.86, 0.02, 3.1, [], out);
      b.shade = 0.9;
      b.along = "l";
      for (const side of both) for (const z of [0.45, 1.5, 2.6]) b.block("board", [s + 0.02, s + 0.06], order(side * 0.05, side * 1.8), [z, z + 0.16], 0.008);
      b.along = "z";
    }
  }
  return b;
}
function roofing() {
  const b = shop(), rows = 23, top = (l) => roof(l);
  b.open = 3;
  b.along = "s";
  for (const side of both) for (let i = 0; i < rows; i++) {
    const [u, v] = [(i * IN) / rows, ((i + 1) * IN) / rows - 0.008].map((l) => side * l);
    let s = 0.1;
    for (let k = 0; s < L - 0.1; k++) {
      const e = min(L - 0.1, s + 4.4 + 2 * chance(i + side * 40, k));
      b.shade = 0.65 + 0.5 * chance(i + side * 17, k * 3.3);
      b.face("board", [s, u, top(u)], [e - 0.006, u, top(u)], [e - 0.006, v, top(v)], [s, v, top(v)]);
      s = e;
    }
  }
  b.shade = 0.52;
  for (const side of both) b.face("board", [0.1, 0, top(0) + 0.007], [L - 0.1, 0, top(0) + 0.007], [L - 0.1, side * IN, top(IN) + 0.007], [0.1, side * IN, top(IN) + 0.007]);
  b.shade = 0.8;
  b.along = null;
  // A truss on every pair of posts: tie beam, king post, struts and two rafters.
  for (let j = 0; j <= bays; j++) {
    const [s0, s1] = [max(0.13, j * bay - 0.16), min(L - 0.13, j * bay + 0.16)], m = (s0 + s1) / 2;
    b.shade = 0.7 + 0.25 * chance(j, 9);
    for (const side of both) {
      const l = side * IN;
      b.along = [0, side, -SLOPE];
      b.cut("floor", "s", [s0, s1], [[0, top(0)], [l, top(l)], [l, top(l) - 0.3], [0, top(0) - 0.3]]);
      b.along = [0, side * 3, 1.2];
      if (j && j < bays) b.cut("floor", "s", [m - 0.07, m + 0.07], [[side * 0.08, 4.15], [side * 0.08, 4.42], [side * 3.1, top(3.1) - 0.25], [side * 3.45, top(3.45) - 0.25]]);
    }
    b.along = null;
    if (!j || j === bays) continue;
    b.block("floor", [m - 0.11, m + 0.11], [-IN, IN], [3.74, 4.0], 0.014);
    b.block("floor", [m - 0.09, m + 0.09], [-0.1, 0.1], [4.0, top(0) - 0.2], 0.012);
  }
  return b;
}
// Where the slabs and the trimmed ends go down to the wharf: iron on the edges and
// boards that lead the wood. The lumber leaves by a hatch in the east end.
function chutes() {
  const b = shop(), { l: [h0, h1], z: [z0, z1] } = hatch;
  for (const { box: [w, e, s, n] } of plan.traps) {
    b.shade = 0.8;
    for (const [a, c, d, f] of [[w - 0.05, e + 0.05, s - 0.05, s], [w - 0.05, w, s, n], [e, e + 0.05, s, n]]) b.box("iron", [a, c], [d, f], [0.004, 0.015]);
    b.along = "z";
    for (const l of [s - 0.03, n]) b.box("board", [w, e], [l, l + 0.03], [-1.15, -0.05]);
    for (const x of [w - 0.03, e]) b.box("board", [x, x + 0.03], [s, n], [-1.15, -0.05]);
    b.along = null;
  }
  b.shade = 0.8;
  const s = [L - 0.21, L - 0.1];
  for (const l of [h0 - 0.12, h1]) b.block("floor", s, [l, l + 0.12], [z0 - 0.12, z1 + 0.12], 0.01);
  for (const z of [z0 - 0.12, z1]) b.block("floor", s, [h0, h1], [z, z + 0.12], 0.01);
  // Iron on the sill, where the boards slide out.
  b.box("worn", [L - 0.22, L + 0.1], [h0, h1], [z0, z0 + 0.008]);
  return b;
}
// Sheet iron round the pipes, on the shingles and under the boards.
function flashings() {
  const b = shop(), out = (l) => peak + 0.012 - SLOPE * abs(l);
  for (const [s, l] of PIPES) {
    for (const [z, r] of [[out, 0.32], [(x) => roof(x) - 0.012, 0.24]]) b.face("iron", [s - r, l - r, z(l - r)], [s + r, l - r, z(l - r)], [s + r, l + r, z(l + r)], [s - r, l + r, z(l + r)]);
    b.turned("iron", [s, l, out(l) - 0.06], [s, l, out(l) + 0.2], [[0, 0.21], [0.6, 0.13], [1, 0.1]], 16);
  }
  return b;
}
// The lighter timber, which nobody sees from the wharf.
function framing() {
  const b = shop(), beam = (s, l, z) => b.block("floor", order(...s), order(...l), z, 0.008);
  b.open = 5;
  for (const side of both) {
    for (let j = 0; j < bays; j++) {
      const a = j * bay + 0.18, c = (j + 1) * bay - 0.18, name = side < 0 ? "south" : "north";
      b.shade = 0.75 + 0.3 * chance(j, side + 4);
      if (!open[name].includes(j)) {
        const [z0, z1, w] = PANE, m = (a + c) / 2;
        // Girts between the posts, and a frame about the window.
        for (const z of windowed(j, side) ? [0.55, z0 - 0.14, z1] : [0.55, 1.55, 2.6]) beam([a, c], [side * IN, side * (IN - 0.09)], [z, z + 0.14]);
        if (windowed(j, side)) {
          for (const q of both) beam([m + q * w, m + q * (w + 0.1)], [side * IN, side * (IN - 0.07)], [z0, z1]);
          sashes(b, (s, z) => [s, side * (IN - 0.012), z], m, z0, z1, w);
        }
        continue;
      }
      // Braces at the open bays, over the baked ones.
      const logs = side > 0 && (j === 2 || j === 3);
      for (const q of both) {
        if (logs && q === (j === 2 ? 1 : -1)) continue;
        const from = q < 0 ? a - 0.1 : c + 0.1, x = (z) => from - q * z;
        b.along = [-q, 0, 1];
        b.cut("floor", "l", order(side * (half - 0.17), side * (half - 0.02)), logs
          ? [[x(0), 2.12], [x(0), 2.5], [x(1.0), 3.5], [x(1.35), 3.5]]
          : [[x(0), 1.98], [x(0), 2.36], [x(1.26), 3.92], [x(1.58), 3.88]]);
        b.along = null;
      }
    }
  }
  // Common rafters and the purlins below them.
  for (let j = 0; j < bays; j++)
    for (const k of [1, 2, 3]) {
      let s = (j + k / 4) * bay;
      for (const [at] of PIPES) if (abs(s - at) < 0.3) s = at + 0.36 * (s < at ? -1 : 1);
      b.shade = 0.7 + 0.4 * chance(j, k + 20);
      for (const side of both) b.along = [0, side, -SLOPE], b.cut("board", "s", [s - 0.03, s + 0.03], [[0, roof(0)], [side * IN, roof(IN)], [side * IN, roof(IN) - 0.13], [0, roof(0) - 0.14]]);
    }
  b.along = null;
  b.shade = 0.75;
  for (const l of [-3.3, 3.3]) for (let j = 0; j < bays; j++) beam([j * bay + 0.16, (j + 1) * bay - 0.16], [l - 0.08, l + 0.08], [roof(3.3) - 0.34, roof(3.3) - 0.14]);
  sashes(b, (l, z) => [L - 0.135, l, z], -3.42, 1.17, 2.97, 0.65);
  return b;
}
// How the frame holds together: knees with their pegs, iron straps and rods with washers
// and nuts, bolted splices, the marks of saw and chalk, and the sill on the floor.
function joinery() {
  const b = shop(), name = (side) => (side < 0 ? "south" : "north");
  b.open = 5;
  const bolts = (points, out, r = 0.017) => {
    for (const p of points) {
      const q = p.map((x, i) => x + out[i] * 0.002);
      scrap(b, "iron", out[0] ? (x, y) => [q[0], x, y] : (x, y) => [x, q[1], y], out[0] ? q[1] : q[0], q[2], r * 3.2, r * 3.2, 0.1 * sin(p[0] * 9));
      b.studs("worn", [q], out, r, 0.9);
    }
  };
  const peg = (put, x, y, turn = 0.4) => { b.shade = 1.1; scrap(b, "ash", put, x, y, 0.024, 0.024, turn); b.shade = 0.8; };
  for (let j = 0; j <= bays; j++) {
    const m = (max(0.13, j * bay - 0.16) + min(L - 0.13, j * bay + 0.16)) / 2, inner = j && j < bays;
    for (const side of both) {
      if (joined(j, side)) continue;
      const face = side * (half - 0.202), wall = (y) => (x, z) => [x, y, z], s0 = max(0.1, j * bay - 0.18), s1 = min(L - 0.1, j * bay + 0.18);
      // The saw went up and down in these posts, a little askew.
      for (let k = 0; k < 9; k++) {
        const z = 0.25 + 3.2 * chance(j * 3 + side, k), high = 0.008 + 0.016 * chance(k, j);
        b.shade = 0.66 + 0.26 * chance(k * 3, j + side);
        b.face("floor", [s0 + 0.017, face, z], [s1 - 0.017, face, z + 0.018], [s1 - 0.017, face, z + 0.018 + high], [s0 + 0.017, face, z + high]);
      }
      if (inner) {
        // A knee under the tie beam, where neither steam pipes nor logs come through.
        if (!(side < 0 && j > 8 && j < 12)) {
          const K = [[half - 0.19, 2.8], [half - 0.19, 3.07], [half - 0.87, 3.75], [half - 1.14, 3.75]];
          b.shade = 0.7 + 0.3 * chance(j, side + 30);
          b.along = [0, -side, 1];
          b.cut("floor", "s", [m - 0.065, m + 0.065], K.map(([l, z]) => [side * l, z]), { bevel: 0.01 });
          b.along = null;
          for (const q of both) for (const [l, z] of [[0.93, 3.81], [1.05, 3.86]]) peg((x, y) => [m + q * 0.1125, x, y], side * (half - l), z);
          for (const q of both) if (j * bay + q * 0.18 > 0.2) for (const [l, z] of [[0.1, 2.9], [0.13, 3.02]]) peg((x, y) => [j * bay + q * 0.182, x, y], side * (half - l), z);
        }
        // One long rod beside the strut, from the rafter down through the tie.
        const at = [m + 0.094, side * 1.9];
        b.shade = 0.9;
        b.rod("iron", [...at, 3.69], [...at, roof(1.9) - 0.2], 0.011, 0.011, 6, 0);
        b.box("iron", [at[0] - 0.075, at[0] + 0.035], [at[1] - 0.055, at[1] + 0.055], [3.726, 3.739]);
        b.studs("worn", [[...at, 3.726]], [0, 0, -1], 0.022, 1);
      }
    }
    if (!inner) continue;
    // A stirrup carries the tie beam from the king post, drawn up with wedges.
    b.shade = 0.8;
    for (const q of both) {
      b.box("iron", order(m + q * 0.111, m + q * 0.119), [-0.032, 0.032], [3.726, 4.012]);
      b.box("iron", order(m + q * 0.0905, m + q * 0.119), [-0.032, 0.032], [4.004, 4.014]);
      b.box("iron", order(m + q * 0.0905, m + q * 0.098), [-0.032, 0.032], [4.01, 4.56]);
      bolts([[m + q * 0.098, 0, 4.2], [m + q * 0.098, 0, 4.48]], [q, 0, 0], 0.014);
      for (const l of [-0.055, 0.055]) peg((x, y) => [m + q * 0.0915, x, y], l, roof(0) - 0.42);
      for (const side of both) peg((x, y) => [m + q * 0.1125, x, y], side * (IN - 0.16), 3.87);
    }
    b.box("iron", [m - 0.119, m + 0.119], [-0.032, 0.032], [3.72, 3.728]);
    for (const l of [-0.052, 0.052]) b.box("worn", [m - 0.135, m + 0.135], order(l, l * 0.62), [4.05, 4.085]);
  }
  // The plate is made of lengths, cut slantwise and bolted between two irons.
  for (const side of both) for (const j of [1, 4, 8, 11]) {
    const s = (j + (side < 0 ? 0.62 : 0.4)) * bay, l = side * (half - 0.191);
    b.shade = 0.35;
    b.face("floor", [s - 0.46, l, 3.7], [s + 0.46, l, 4.07], [s + 0.46, l, 4.084], [s - 0.46, l, 3.714]);
    b.shade = 0.8;
    for (const z of [3.76, 4.01]) {
      b.box("iron", [s - 0.52, s + 0.52], order(l, l - side * 0.01), [z - 0.03, z + 0.03]);
      bolts([-0.42, -0.14, 0.14, 0.42].map((x) => [s + x, l - side * 0.01, z]), [0, -side, 0], 0.013);
    }
  }
  // Sills under the boards, and spikes where the girts meet the posts.
  for (const side of both) for (let j = 0; j < bays; j++) {
    if (open[name(side)].includes(j)) continue;
    const a = max(0.12, j * bay + 0.18), c = min(L - 0.12, (j + 1) * bay - 0.18), l = side * (IN - 0.0915);
    b.shade = 0.7 + 0.3 * chance(j, side + 50);
    b.box("floor", [a, c], order(side * IN, side * (IN - 0.1)), [0, 0.13]);
    b.shade = 0.7;
    for (const z of windowed(j, side) ? [0.62, PANE[0] - 0.07, PANE[1] + 0.07] : [0.62, 1.62, 2.67]) for (const x of [a + 0.05, a + 0.09, c - 0.05, c - 0.09])
      scrap(b, "rust", (x, y) => [x, l, y], x, z + 0.07 * (chance(x, z) - 0.5), 0.011, 0.014, 0.3);
  }
  // Braces of the open bays: two pegs at each end.
  for (const side of both) for (const j of open[name(side)]) for (const q of both) {
    if (side > 0 && (j === 2 || j === 3)) continue;
    const s = (q < 0 ? j * bay + 0.18 : (j + 1) * bay - 0.18) - q * 0.1;
    for (const x of [0.06, 0.13]) peg((u, z) => [u, side * (half - 0.1715), z], s - q * (x + 0.04), 2.24 + x * 1.2);
  }
  // Chalk on the posts: tallies, a cross, an arrow. Whoever made them knows what for.
  const stroke = (j, side, pts) => {
    for (let i = 1; i < pts.length; i++) {
      const [[x0, z0], [x1, z1]] = [pts[i - 1], pts[i]], d = Math.hypot(x1 - x0, z1 - z0), [u, v] = [(-(z1 - z0) / d) * 0.0035, ((x1 - x0) / d) * 0.0035], at = (x, z) => [j * bay + x, side * (half - 0.2035), z];
      b.shade = 0.42 + 0.3 * chance(x0 * 9, z0);
      b.face("white", at(x0 - u, z0 - v), at(x1 - u * 0.5, z1 - v * 0.5), at(x1 + u * 0.5, z1 + v * 0.5), at(x0 + u, z0 + v));
    }
  };
  const five = (j, side, x, z, n = 5) => {
    for (let i = 0; i < min(4, n); i++) stroke(j, side, [[x + i * 0.022, z + 0.006 * chance(i, z)], [x + i * 0.022 + 0.006, z + 0.075 + 0.01 * chance(i, x)]]);
    if (n > 4) stroke(j, side, [[x - 0.015, z + 0.015], [x + 0.09, z + 0.06]]);
  };
  five(4, 1, -0.12, 1.62); five(4, 1, 0.02, 1.61); five(4, 1, -0.12, 1.5); five(4, 1, 0.02, 1.49, 3);
  five(12, 1, -0.1, 1.55); five(12, 1, 0.03, 1.56, 2);
  five(9, -1, -0.09, 1.7, 4);
  stroke(4, -1, [[-0.06, 1.42], [0.05, 1.55]]); stroke(4, -1, [[-0.05, 1.55], [0.05, 1.43]]);
  stroke(2, 1, [[-0.1, 1.3], [0.09, 1.31]]); stroke(2, 1, [[0.03, 1.35], [0.09, 1.31], [0.03, 1.26]]);
  stroke(8, 1, [[-0.09, 1.2], [0.08, 1.2], [0.08, 1.24]]);
  return b;
}
// What has been done to the boards since: battens over the wide gaps, patches of plank
// and tin, a light of the window stopped with a shingle. And the door in the west end.
function mended() {
  const b = shop(), wall = (side, y) => (x, z) => [x, side * (IN - y), z];
  b.open = 5;
  const nails = (put, points) => { b.shade = 0.7; for (const [x, z] of points) scrap(b, "iron", put, x, z, 0.011, 0.011, x * 9 + z); };
  for (const side of both) for (let j = 0; j < bays; j++) {
    if (open[side < 0 ? "south" : "north"].includes(j)) continue;
    const tall = windowed(j, side), rows = tall ? [[0.14, 0.545], [0.695, 1.24]] : [[0.14, 0.545], [0.695, 1.545], [1.695, 2.595], [2.745, 3.64]];
    rows.forEach(([z0, z1], i) => {
      for (let q = 0; q < 2; q++) {
        if (chance(j * 3 + q, i + side * 7) > 0.34) continue;
        const s = j * bay + 0.4 + 3.5 * chance(j + q * 5, i * 3 + side);
        b.along = "z";
        b.shade = 0.9 + 0.5 * chance(s, i);
        b.box("board", [s - 0.03, s + 0.03], order(side * IN, side * (IN - 0.016)), [z0 + 0.004, z1 - 0.004]);
        nails(wall(side, 0.0175), [[s, z0 + 0.05], [s + 0.006, (z0 + z1) / 2], [s - 0.005, z1 - 0.05]]);
      }
    });
  }
  const patch = (side, s, z, wide, high, paint, tone) => {
    b.along = high > wide ? "z" : "s";
    b.shade = tone;
    b.box(paint, [s - wide / 2, s + wide / 2], order(side * IN, side * (IN - (paint === "tin" ? 0.004 : 0.02))), [z - high / 2, z + high / 2]);
    const y = paint === "tin" ? 0.0055 : 0.0215, n = max(1, Math.round(wide / 0.13));
    nails(wall(side, y), Array.from({ length: 2 * n + 2 }, (_, i) => [s + ((i >> 1) / n - 0.5) * (wide - 0.04), z + (i % 2 ? 0.5 : -0.5) * (high - 0.04)]));
  };
  patch(1, 3.95, 2.4, 0.3, 0.24, "tin", 0.5);
  patch(1, 28.2, 1.15, 0.9, 0.2, "fir", 0.7);
  patch(1, 28.5, 2.15, 0.34, 0.42, "tin", 0.42);
  patch(1, 47.9, 1.0, 0.62, 0.22, "grey", 1.1);
  patch(1, 54.2, 2.1, 0.26, 0.6, "fir", 0.6);
  patch(-1, 17.1, 1.15, 0.75, 0.2, "fir", 0.65);
  patch(-1, 10.0, 0.98, 0.3, 0.26, "tin", 0.5);
  patch(-1, 38.6, 0.95, 0.8, 0.18, "grey", 1.2);
  patch(-1, 57.0, 2.2, 0.36, 0.3, "tin", 0.55);
  // A light that broke: a shingle where the glass was.
  for (const [side, j, i, k] of [[1, 5, 0, 1], [-1, 8, 1, 2]]) {
    const [z0, z1, w] = PANE, m = (j + 0.5) * bay, x = i ? m + 0.02 : m - w + 0.03, z = z0 + ((z1 - z0) * k) / 3;
    b.along = "z";
    b.shade = 0.9;
    for (const [a, c] of [[0, 0.46], [0.465, 1]]) b.box("grey", [x + a * (w - 0.05), x + c * (w - 0.05) - 0.003], order(side * (IN - 0.001), side * (IN - 0.009)), [z + 0.02, z + (z1 - z0) / 3 - 0.02]);
  }
  // A sill under each window, and what has been put down on it and forgotten.
  for (const side of both) for (let j = 0; j < bays; j++) if (windowed(j, side) && !(side > 0 && j === 1)) {
    const m = (j + 0.5) * bay, z = PANE[0] + 0.02, y = (d) => side * (IN - d);
    b.along = "s";
    b.shade = 0.9 + 0.3 * chance(j, side + 70);
    b.box("board", [m - PANE[2] - 0.13, m + PANE[2] + 0.13], order(y(0.06), y(0.125)), [z - 0.024, z]);
    for (let i = 0; i < 3; i++) {
      const s = m - 0.75 + 1.5 * chance(j * 3 + i, side + 5), at = (h) => [s, y(0.088), z + h], kind = floor(7 * chance(i * 7 + j, side + 9));
      b.shade = 0.7;
      if (kind === 0) b.turned("green", at(0), at(0.2), [[0, 0.03], [0.55, 0.031], [0.75, 0.012], [1, 0.012]], 10, 1);
      if (kind === 1) b.turned("tin", at(0), at(0.075), [[0, 0.03], [1, 0.033]], 10, 1);
      if (kind === 2) b.rod("cream", at(0), at(0.05), 0.011, 0.01, 8).turned("tin", at(0), at(0.008), [[0, 0.03], [1, 0.034]], 10, 1);
      if (kind === 3) for (let k = 0; k < 4; k++) b.rod("rust", [s + 0.03 * k, y(0.08), z + 0.004], [s + 0.03 * k + 0.05, y(0.1 - 0.01 * k), z + 0.004], 0.003, 0.002, 4);
    }
  }
  b.along = null;
  // The west door: braces, long hinges, and a bar in two hooks.
  const s = 0.16;
  b.shade = 0.8;
  b.along = "l";
  for (const side of both) {
    for (const [z0, z1] of [[0.61, 1.5], [1.66, 2.6]]) b.along = [0, -side * 1.4, z1 - z0], b.cut("board", "s", [s - 0.018, s + 0.018], [[side * 1.7, z0], [side * 1.5, z0], [side * 0.12, z1], [side * 0.32, z1]]);
    b.along = null;
    for (const z of [0.53, 2.68]) {
      b.cut("iron", "s", [s + 0.021, s + 0.028], [[side * 1.86, z - 0.035], [side * 1.86, z + 0.035], [side * 0.75, z + 0.014], [side * 0.7, z], [side * 0.75, z - 0.014]]);
      b.studs("worn", [1.7, 1.35, 1.0].map((l) => [s + 0.028, side * l, z]), [1, 0, 0], 0.013, 0.5);
      b.rod("iron", [s + 0.036, side * 1.875, z - 0.07], [s + 0.036, side * 1.875, z + 0.07], 0.015, 0.015, 8);
    }
    b.pipe("iron", [[s + 0.02, side * 0.95, 1.16], [s + 0.13, side * 0.95, 1.16], [s + 0.13, side * 0.95, 1.33]], 0.013, { bend: 0.03, n: 6 });
  }
  b.shade = 0.9;
  b.along = "l";
  b.block("ash", [s + 0.026, s + 0.11], [-1.32, 1.34], [1.175, 1.275], 0.012);
  return b;
}
function sashes(b, put, m, z0, z1, w) {
  const bar = (x0, x1, a, c) => {
    const [p, q] = [put(x0, a), put(x1, c)], t = 0.012;
    b.box("cream", ...[0, 1, 2].map((i) => (abs(p[i] - q[i]) < 1e-9 ? [p[i] - t, p[i] + t] : order(p[i], q[i]))));
  };
  const shade = b.shade;
  b.shade = 0.55;
  for (const x of [-w, 0, w]) bar(m + x - (x ? 0.03 : 0.02), m + x + (x ? 0.03 : 0.02), z0, z1);
  for (const k of [0, 1, 2, 3]) { const z = z0 + ((z1 - z0) * k) / 3; bar(m - w, m + w, z - 0.02, z + 0.02); }
  b.shade = shade;
}

// The wharf runs on below the floor. Down there it is dark.
function cellar() {
  const b = shop(), z = plan.deck + 0.02;
  b.along = "s";
  b.open = 7;
  for (let i = 0; i < 44; i++) for (let j = 0; j < 9; j++) {
    const l = -6.2 + i * 0.283, s = 0.3 + j * 6.8 + (j ? 0.9 * chance(i, 2) : 0), e = j < 8 ? 0.3 + (j + 1) * 6.8 + 0.9 * chance(i, 2) - 0.006 : 61.7;
    b.shade = 0.75 + 0.5 * chance(i, j);
    b.face("weather", [s, l, z], [e, l, z], [e, l + 0.277, z], [s, l + 0.277, z]);
  }
  return b;
}

// Up three steps, over the rolls and down again.
function stile() {
  const b = shop(), { s: [s0, s1], top, platform: [l0, l1], tread, steps } = bridge, rise = top / steps;
  b.open = 6;
  // Treads hollowed by boots, most in the middle and at the edge where they land.
  const board = (l, r, z, front = 0) => {
    const n = 10, tone = 0.72 + 0.3 * chance(l, z), rows = [];
    b.along = "s";
    for (let k = 0; k <= n; k++) {
      const s = s0 + ((s1 - s0) * k) / n, foot = 0.8 * Math.exp(-(((s - (s0 + s1) / 2 + 0.24) / 0.22) ** 2)) + Math.exp(-(((s - (s0 + s1) / 2 - 0.2) / 0.25) ** 2));
      const dip = (y) => z - 0.011 * foot * (0.45 + 0.55 * (front ? (front > 0 ? y : 1 - y) : 0.6)), e = 0.005 + 0.008 * foot * abs(front);
      rows.push([[[s, l, z - 0.045], [0, -1, 0], 0.7], [[s, l, dip(0) - e], [0, -0.9, 0.4], 0.8], [[s, l + e, dip(0)], [0, -0.3, 0.95], 1], [[s, (l + r) / 2, dip(0.5)], [0, 0, 1], 1], [[s, r - e, dip(1)], [0, 0.3, 0.95], 1], [[s, r, dip(1) - e], [0, 0.9, 0.4], 0.8], [[s, r, z - 0.045], [0, 1, 0], 0.7]].map(([p, q, t]) => [p, q, tone * t * (0.85 + 0.45 * foot)]));
    }
    for (let k = 1; k <= n; k++) for (let i = 1; i < 7; i++) for (const [p, q, t] of [rows[k - 1][i - 1], rows[k][i - 1], rows[k][i], rows[k - 1][i - 1], rows[k][i], rows[k - 1][i]]) { b.shade = t; b.vertex(p, q, "oak"); }
    b.shade = tone * 0.7;
    for (const s of [s0, s1]) b.face("split", [s, l, z - 0.045], [s, r, z - 0.045], [s, r, z - 0.006], [s, l, z - 0.006]);
    b.face("oak", [s0, l, z - 0.045], [s1, l, z - 0.045], [s1, r, z - 0.045], [s0, r, z - 0.045]);
    b.shade = 0.7;
    for (const s of [s0 + 0.05, (s0 + s1) / 2, s1 - 0.05]) for (const y of [l + 0.035, r - 0.035]) scrap(b, "iron", (x, y) => [x, y, z + (s === (s0 + s1) / 2 ? -0.003 : 0.0008)], s + 0.012 * (chance(s, y) - 0.5), y, 0.009, 0.012);
    b.along = null;
  };
  for (let i = 0; i < 7; i++) board(l0 + ((l1 - l0) * i) / 7, l0 + ((l1 - l0) * (i + 1)) / 7 - 0.008, top);
  for (const side of both) {
    const edge = side < 0 ? l0 : l1, out = (k) => edge + side * k * tread;
    for (let i = 1; i < steps; i++) for (const k of [0, 0.5]) board(...order(out(i - 1 + k) + side * 0.004, out(i - 0.5 + k) - side * 0.004), top - i * rise, k ? side : 0);
    b.shade = 0.85;
    // Strings, and legs under the platform.
    for (const s of [s0 + 0.05, (s0 + s1) / 2, s1 - 0.05]) {
      b.along = [0, side * tread, -rise];
      b.cut("ash", "s", [s - 0.03, s + 0.03], [[out(0), top - 0.05], [out(0), top - 0.42], [out(steps - 1.4), 0.008], [out(steps - 1) - side * 0.02, 0.008], [out(steps - 1) - side * 0.02, rise - 0.05], [out(steps - 2) - side * 0.02, rise - 0.05], [out(steps - 2) - side * 0.02, 2 * rise - 0.05], [out(1) - side * 0.02, 2 * rise - 0.05], [out(1) - side * 0.02, 3 * rise - 0.05], [out(0), 3 * rise - 0.05]]);
      b.along = null;
      b.block("ash", [s - 0.045, s + 0.045], order(edge - side * 0.01, edge - side * 0.1), [0, top - 0.045], 0.006);
    }
  }
  for (const s of [s0 + 0.05, s1 - 0.05]) {
    b.block("ash", [s - 0.03, s + 0.03], [l0, l1], [top - 0.16, top - 0.045], 0.006);
    for (const l of [l0 + 0.05, l1 - 0.05]) b.block("ash", [s - 0.035, s + 0.035], [l - 0.035, l + 0.035], [top, top + 0.92], 0.008);
    b.block("ash", [s - 0.045, s + 0.045], [l0 - 0.05, l1 + 0.05], [top + 0.92, top + 0.98], 0.012).block("ash", [s - 0.018, s + 0.018], [l0, l1], [top + 0.44, top + 0.54], 0.006);
    // Hand rails down to a post by the lowest step.
    for (const side of both) {
      const edge = side < 0 ? l0 : l1, end = edge + side * (steps - 1.1) * tread;
      b.block("ash", [s - 0.035, s + 0.035], [end - 0.035, end + 0.035], [0, rise + 0.94], 0.008);
      b.along = [0, end + side * 0.06 - edge, rise - top];
      b.cut("ash", "s", [s - 0.03, s + 0.03], [[edge, top + 0.92], [edge, top + 0.98], [end + side * 0.06, rise + 0.96], [end + side * 0.06, rise + 0.9]]);
      b.along = null;
      // Bolted through the strings, pegged under the rail, and shod where barrows strike.
      const out = s < (s0 + s1) / 2 ? -1 : 1;
      for (const [l, z] of [[edge - side * 0.05, top - 0.1], [edge - side * 0.05, top - 0.3], [end, 0.22]]) { b.rod("iron", [s + out * 0.034, l, z], [s + out * 0.052, l, z], 0.024, 0.024, 8, 3); b.studs("worn", [[s + out * 0.052, l, z]], [out, 0, 0], 0.014, 0.9); }
      b.shade = 1.15;
      for (const [l, z] of [[edge - side * 0.05, top + 0.86], [edge - side * 0.05, top + 0.49], [end, rise + 0.87]]) scrap(b, "ash", (x, y) => [s + out * 0.0365, x, y], l, z, 0.02, 0.02, 0.5);
      b.shade = 0.7;
      b.box("iron", [s - 0.038, s + 0.038], [end - 0.038, end + 0.038], [0.01, 0.07]);
    }
  }
  return b;
}

// Tin reflector, chimney and font, hung from the roof on a wire.
function lampParts() {
  const b = shop();
  for (const [s, l, z] of lamps) {
    const inside = abs(l) < half, up = inside ? (abs(s / bay - Math.round(s / bay)) * bay < 0.2 ? 3.74 : roof(l) - 0.01) : 3.85 - 0.2738 * (-l - 6.4);
    b.open = 4;
    b.rod("iron", [s, l, z + 0.3], [s, l, up], 0.005, 0.005, 5);
    // The font below, held by two wires that come down past the reflector.
    b.turned("brass", [s, l, z - 0.2], [s, l, z - 0.06], [[0, 0], [0, 0.04], [0.12, 0.075], [0.45, 0.085], [0.75, 0.06], [0.88, 0.028], [1, 0.03]], 16);
    for (const q of both) {
      const w = [[0.08, -0.14], [0.125, -0.02], [0.13, 0.17], [0, 0.31]].map(([y, h]) => [s, l + q * y, z + h]);
      for (let i = 1; i < 4; i++) b.rod("iron", w[i - 1], w[i], 0.004, 0.004, 5, 0);
    }
    b.turned("iron", [s, l, z + 0.28], [s, l, z + 0.13], [[0, 0.03], [0.25, 0.035], [0.3, 0.06], [1, 0.24], [1, 0.236], [0.32, 0.05]], 40);
    // The burner with the wheel that raises the wick, a bell against the smoke, a hook.
    b.turned("brass", [s, l, z - 0.085], [s, l, z - 0.045], [[0, 0.031], [0.3, 0.036], [0.6, 0.03], [0.62, 0.04], [1, 0.043]], 12);
    b.rod("brass", [s, l, z - 0.066], [s + 0.062, l, z - 0.066], 0.003, 0.003, 5).rod("brass", [s + 0.06, l, z - 0.066], [s + 0.065, l, z - 0.066], 0.012, 0.012, 9);
    b.turned("tin", [s, l, z + 0.235], [s, l, z + 0.275], [[0, 0.055], [0.5, 0.045], [1, 0.008]], 12);
    if (inside) b.ring("iron", [s, l, up - 0.018], [0, 1, 0], 0.016, 0.004, 9, 4);
    b.shade = 1.7;
    b.turned("cream", [s, l, z + 0.22], [s, l, z + 0.125], [[0, 0.05], [1, 0.232]], 40);
    b.shade = 1;
  }
  return b;
}
function flames() {
  const b = shop();
  for (const [s, l, z] of lamps) b.turned("white", [s, l, z - 0.05], [s, l, z + 0.045], [[0, 0.006], [0.25, 0.019], [0.55, 0.015], [1, 0.001]], 8);
  return b;
}
function chimneys() {
  const b = shop();
  for (const [s, l, z] of lamps) b.turned("white", [s, l, z - 0.07], [s, l, z + 0.19], [[0, 0.026], [0.12, 0.044], [0.3, 0.046], [0.5, 0.03], [1, 0.024]], 14);
  return b;
}

// Old panes with the last of the evening behind them.
function panes() {
  const pos = [], quad = (put, x0, x1, z0, z1) => { for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z0], [x1, z1], [x0, z1]]) { const [s, l, h] = put(x, z); pos.push(s, h, -l); } };
  for (const side of both) for (let j = 0; j < bays; j++) if (windowed(j, side)) quad((s, z) => [s, side * (IN + 0.005), z], (j + 0.5) * bay - PANE[2], (j + 0.5) * bay + PANE[2], PANE[0], PANE[1]);
  quad((l, z) => [L - 0.115, l, z], -4.07, -2.77, 1.17, 2.97);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  geometry.computeBoundingSphere();
  return new T.Mesh(geometry, new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: "varying vec3 at,part;void main(){part=position;vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader: `varying vec3 at,part;
${dusk}${noise}void main(){
 vec3 v=normalize(at-cameraPosition);
 // Sky above, the hills and the wharf below, and years of dust in the corners.
 float up=smoothstep(-.16,.12,v.y+.03*noise(part.xz*3.));
 float grime=noise(vec2(part.x+part.z,part.y)*2.7)*.6+noise(vec2(part.x+part.z,part.y)*11.)*.4;
 vec3 col=mix(vec3(.012,.013,.017),vec3(.062,.079,.137),up)*(.45+.6*grime);
 gl_FragColor=vec4(shown(col*skyShare()),1.);
}`,
    uniforms: { ...light },
  }));
}

// The tally, in chalk, on a board that stands at the end of the pile.
const BOARD = { s: 52.4, l: 4.4, z: 1.72, wide: 1.72, high: 1.16 };
function boardFrame() {
  const b = shop(), { s, l, z, wide: w, high: h } = BOARD;
  b.open = 6;
  b.along = "l";
  b.shade = 0.9;
  b.box("soot", [s, s + 0.03], [l - w / 2, l + w / 2], [z - h / 2, z + h / 2]);
  for (const q of both) b.block("ash", [s - 0.02, s + 0.04], [l - w / 2 - 0.06, l + w / 2 + 0.06], order(z + q * (h / 2), z + q * (h / 2 + 0.07)), 0.008);
  b.block("ash", [s - 0.08, s], [l - w / 2, l + w / 2], [z - h / 2 - 0.02, z - h / 2], 0.004);
  b.along = "z";
  for (const q of both) {
    b.block("ash", [s - 0.02, s + 0.05], order(l + q * (w / 2), l + q * (w / 2 + 0.07)), [0, z + h / 2 + 0.07], 0.008);
    b.rod("ash", [s + 0.04, l + q * (w / 2 + 0.035), z], [s + 0.16, l + q * (w / 2 + 0.035), 0], 0.02, 0.02, 6);
  }
  // The back is three boards with two battens screwed across.
  b.along = "l";
  for (const [i, tone] of [[0, 0.9], [1, 0.72], [2, 1.05]]) { b.shade = tone; b.box("board", [s + 0.03, s + 0.04], [l - w / 2, l + w / 2], [z - h / 2 + (i * h) / 3 + 0.002, z - h / 2 + ((i + 1) * h) / 3 - 0.002]); }
  b.along = "z";
  b.shade = 0.85;
  for (const q of both) { b.block("ash", [s + 0.04, s + 0.06], [l + q * 0.52 - 0.04, l + q * 0.52 + 0.04], [z - h / 2 + 0.03, z + h / 2 - 0.03], 0.004); b.studs("iron", [0, 1, 2].flatMap((i) => [-0.09, 0.09].map((k) => [s + 0.06, l + q * 0.52 + 0.1 * k, z - h / 2 + ((i + 0.5) * h) / 3 + k])), [1, 0, 0], 0.006, 0.3); }
  b.shade = 0.9;
  // Tenons show at the corners. A rag hangs on a nail, and the chalk lies on the ledge.
  b.shade = 1.1;
  for (const q of both) for (const z1 of [z - h / 2 - 0.035, z + h / 2 + 0.035]) scrap(b, "fir", (x, y) => [s - 0.0215, x, y], l + q * (w / 2 + 0.035), z1, 0.018, 0.018, 0.5);
  b.shade = 0.75;
  b.along = null;
  const rag = Array.from({ length: 7 }, (_, i) => Array.from({ length: 7 }, (_, j) => { const y = i / 6, x = (j / 6 - 0.5) * (0.05 + 0.15 * y ** 0.6); return [s - 0.032 - 0.018 * abs(sin(j * 1.7)) * y, l + w / 2 + 0.03 + x, z - 0.32 - 0.34 * y * (0.86 + 0.14 * cos(j * 1.3))]; }));
  b.surface("duck", rag);
  b.rod("iron", [s - 0.02, l + w / 2 + 0.03, z - 0.325], [s - 0.05, l + w / 2 + 0.03, z - 0.317], 0.003, 0.004, 5);
  b.shade = 1;
  for (const [y, long, turn] of [[0.32, 0.05, 0.3], [0.41, 0.035, -0.4]]) b.rod("white", [s - 0.05, l + y, z - h / 2 + 0.006], [s - 0.05 + long * sin(turn), l + y + long * cos(turn), z - h / 2 + 0.006], 0.006, 0.005, 7);
  b.block("white", [s - 0.055, s - 0.04], [l - 0.3, l - 0.21], [z - h / 2, z - h / 2 + 0.014], 0.003);
  return b;
}
const number = (n) => Math.round(n).toLocaleString("en-US");
// What the board says by itself.
export function tallyLines({ tally, open = [], bill } = {}) {
  const lines = ["YESLER’S MILL"];
  // The tally man has all that is wanted before him, or as much of it as the board holds.
  for (const q of open.slice(0, 4)) lines.push(`${q.thick} × ${q.wide} in, ${q.long} ft: ${q.have} of ${q.want}`);
  if (bill) lines.push(`Sizes done: ${bill.done} of ${bill.lines.length}`);
  else if (tally) lines.push(`Logs ${number(tally.logs)}   Boards ${number(tally.pieces)}`, `${number(tally.feet)} feet`);
  return lines;
}

// The hand that keeps the board: strokes on a grid seven high from the line to the top
// of a capital, each point as x and y with the line at 2. A tilde makes them round.
const hand = Object.fromEntries(`A02 39 62,15 55|B02 09,~09 49 58 47 06,~06 57 54 42 02|C~68 49 18 05 13 32 53 63|D02 09,~09 48 66 64 42 02|E59 09 02 52,06 46|F59 09 02,06 46|G~68 49 18 05 13 32 52 64 65,65 35|H02 09,62 69,06 66|I02 09|J49 44,~44 42 12 03 04|K02 09,59 05,16 62|L09 02 52|M02 19 44 79 82|N02 09 62 69|O~39 19 07 04 12 42 63 67 59 39 29|P02 09,~09 49 68 56 05|Q~39 19 07 04 12 42 63 67 59 39 29,44 72|R02 09,~09 49 68 56 05,25 62|S~58 39 08 07 36 55 53 32 03|T09 69,39 32|U~09 05 02 52 64 69|V09 32 69|W09 22 47 62 89|X09 62,69 02|Y09 35 69,35 32|Z09 69 02 62
a~45 36 06 03 12 32 44,46 42|b09 02,~04 26 46 54 32 12 03|c~45 26 06 03 12 32 43|d~45 26 06 03 12 32 44,49 42|e~04 44 46 16 04 02 32 43|f~49 29 17 15 12,06 36|g~45 26 06 03 22 44,~46 43 40 10 01|h09 02,~04 26 46 44 42|i06 02,08 08|j~26 22 20 00,28 28|k09 02,45 04,15 42|l09 02|m06 02,~04 16 36 34 32,~34 46 66 64 62|n06 02,~04 26 46 44 42|o~26 06 04 02 32 44 46 26 16|p06 00,~05 26 46 44 42 12 03|q~45 26 06 03 22 44,46 40|r06 02,~04 16 36|s~36 16 05 04 34 43 32 12 03|t19 13,~14 12 32,06 36|u~06 04 02 22 44,46 42|v06 22 46|w06 12 35 52 66|x06 42,46 02|y06 22,46 10|z06 46 02 42
0~29 09 06 02 32 56 49 29 19|107 19 12|2~08 29 58 36 02,02 52|3~08 19 49 47 26,~26 56 43 32 03|439 04 54,37 32|549 09 06,~06 36 55 53 32 02|6~49 17 04 02 42 55 36 04|709 59 22|8~26 06 09 49 46 26 05 02 52 55 26|9~46 06 08 39 48 46 22|,13 01|.02 02|:02 02,05 05|’09 07|'09 07|×13 46,16 43|-05 35|–05 45|/02 49|½07 18 15,12 58,~53 64 63 50,50 70|(~29 07 04 20|)~09 27 24 00|&~62 07 29 47 04 12 42 65`.split(/[|\n]/).map((x) => [x[0], x.slice(1).split(",").map((q) => ({ round: q[0] === "~", points: q.replace("~", "").split(" ").map((p) => [+p[0], +p[1] - 2]) }))]));
const reach = (c) => (hand[c] ? max(...hand[c].flatMap((q) => q.points.map(([x]) => x))) + 1.9 : 3.4);
export const written = (line) => [...line].reduce((x, c) => x + reach(c), 0);
// One line from x on, u the size of a square of the grid. No two letters come out alike.
export function write(ctx, line, x, y, u, seed, press = 1) {
  for (const [i, c] of [...line].entries()) {
    const any = (k) => chance(seed * 7.7 + i, k + 3) - 0.5, size = u * (1 + 0.14 * any(1)), lean = 0.12 + 0.1 * any(2), up = y + u * 0.7 * any(4) + u * 0.5 * sin(i * 0.5 + seed);
    const at = ([a, b], k) => [x + (a + b * lean + 0.35 * any(k + 9)) * size, up - (b + 0.3 * any(k + 23)) * size];
    for (const { round, points } of hand[c] ?? []) {
      const p = points.map(at);
      if (points.length === 2 && points[0].join() === points[1].join()) { ctx.beginPath(); ctx.arc(...p[0], u * 0.62, 0, 2 * PI); ctx.fill(); continue; }
      // The chalk goes over it twice, and wears to one side.
      for (const [wide, off, strong] of [[1.12, 0, 0.68], [0.6, 0.18, 0.62]]) {
        ctx.globalAlpha = press * strong * (0.85 + 0.3 * any(5));
        ctx.lineWidth = u * wide * (1 + 0.4 * any(6));
        ctx.beginPath();
        ctx.moveTo(p[0][0] + off * u, p[0][1]);
        for (let k = 1; k < p.length; k++) {
          const [a, b] = p[k], next = p[k + 1];
          if (round && next && k < p.length - 1) { const e = k === p.length - 2 ? next : [(a + next[0]) / 2, (b + next[1]) / 2]; ctx.quadraticCurveTo(a + off * u, b, e[0] + off * u, e[1]); }
          else if (!round || p.length === 2) ctx.lineTo(a + off * u, b);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    x += reach(c) * size;
  }
}
// A slate that has been wiped with a rag since the mill was built.
function slate(ctx, w, h) {
  ctx.fillStyle = "#191c1b";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = ctx.fillStyle = "#e4e2d6";
  ctx.lineCap = ctx.lineJoin = "round";
  write(ctx, "2 × 12  16", w * 0.12, h * 0.36, 11, 4, 0.1); write(ctx, "1140", w * 0.62, h * 0.62, 13, 8, 0.08); write(ctx, "36  8", w * 0.16, h * 0.86, 10, 12, 0.1);
  // Each wipe is an arc of the arm, streaked by the folds of the rag.
  for (let i = 0; i < 9; i++) {
    const x = w * (0.1 + 0.8 * chance(i, 1)), y = h * (0.5 + 0.9 * chance(i, 2)), r = h * (0.35 + 0.5 * chance(i, 3)), from = -PI * (0.95 - 0.35 * chance(i, 4)), to = from + 0.6 + 0.9 * chance(i, 5);
    for (let k = 0; k < 16; k++) {
      ctx.globalAlpha = 0.012 + 0.03 * chance(i, k + 9);
      ctx.lineWidth = 2 + 9 * chance(k, i + 7);
      ctx.beginPath();
      ctx.arc(x, y, r + k * 6.5, from + 0.1 * chance(k, i), to - 0.14 * chance(i + 3, k));
      ctx.stroke();
    }
  }
  // Dust has run down to the ledge.
  for (let i = 0; i < 40; i++) { ctx.globalAlpha = 0.02 + 0.03 * chance(i, 31); ctx.fillRect(w * chance(i, 32), h * (0.86 + 0.1 * chance(i, 33)), 20 + 90 * chance(i, 34), h * 0.14); }
  ctx.globalAlpha = 1;
}

export function* buildHouse(kit) {
  const { add, group, uniforms, label } = kit;
  add(planks(), "planks");
  yield;
  add(walls(), "boards");
  yield;
  add(roofing(), "trusses");
  yield;
  const glass = panes();
  glass.name = "panes";
  group.add(glass);
  const flame = glowMaterial([1.0, 0.62, 0.22], 2.6), burning = flames().mesh(flame, "flames");
  burning.geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(burning.geometry.attributes.position.count * 2).fill(0.5), 2));
  group.add(burning);

  let text = null, own = true;
  const texture = drawing(1024, 690, () => {});
  const update = (lines) => {
    if (text === (text = lines.join("\n"))) return false;
    const ctx = texture.image.getContext("2d"), { width: w, height: h } = texture.image;
    slate(ctx, w, h);
    const step = (h - 70) / max(4, lines.length);
    lines.forEach((line, i) => {
      const u = min((step * (i ? 0.56 : 0.6)) / 7, (w - 110) / written(line)), wide = written(line) * u, y = 30 + step * (i + 0.74);
      const x = i ? min(70 + 26 * chance(i, 51), w - wide - 40) : (w - wide) / 2;
      write(ctx, line, x, y, u, i + line.length);
      if (!i) { ctx.globalAlpha = 0.75; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(w * 0.16, y + step * 0.2); ctx.quadraticCurveTo(w * 0.5, y + step * 0.13, w * 0.85, y + step * 0.17); ctx.stroke(); ctx.globalAlpha = 1; }
    });
    // Chalk does not reach into the grain of the wood.
    for (let i = 0; i < 2600; i++) { ctx.fillStyle = `rgba(25,28,27,${0.2 + 0.4 * chance(i, 14)})`; ctx.fillRect(w * chance(i, 11), h * chance(i, 12), 2 + 14 * chance(i, 13) ** 3, 1.3); }
    texture.needsUpdate = true;
    return true;
  };
  yield;
  update(tallyLines());
  const tally = label(texture, [BOARD.s - 0.004, BOARD.l, BOARD.z], [0, -1, 0], [0, 0, 1], BOARD.wide, BOARD.high);
  tally.name = "chalk";

  const lazy = [[framing, "framing"], [floorTrim, "floorTrim"], [joinery, "joinery"], [mended, "mended"], ...props, [flashings, "flashings"], [chutes, "chutes"], [stile, "stile"], [lampParts, "lamps"], [boardFrame, "board"], [cellar, "cellar"], [chimneys, "chimneys"]], small = [tally];
  let near = null;
  return {
    grabs: [], moving: {}, places: { chalk: new T.Vector3(BOARD.s, BOARD.z, -BOARD.l) },
    // Whoever keeps the tally may write lines of their own. Without them it keeps itself.
    board: { texture, update(lines) { own = !lines; return lines ? update(lines) : false; } },
    show(mill, time = 0) {
      lightLamps(uniforms, group.matrixWorld, time);
      flame.uniforms.time.value = time;
      if (own && mill?.tally) update(tallyLines(mill));
    },
    detail(on) {
      if (near !== on) for (const mesh of small) mesh.visible = on;
      near = on;
      if (!on || !lazy.length) return false;
      const [make, name] = lazy.shift(), mesh = add(make(), name);
      if (name === "chimneys") {
        mesh.material = millMaterial(uniforms, null, 1, true);
        mesh.renderOrder = 1;
      }
      small.push(mesh);
      return true;
    },
  };
}
