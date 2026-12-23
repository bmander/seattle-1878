import * as T from "three";
import { edger, foot, lamps, plan, planer, saw, swing } from "./millPlan.js";
import { lightLamps, millMaterial } from "./millPaint.js";
import { drawing, glowMaterial, shop } from "./workshop.js";
import { dusk } from "./horizon.js";
import { noise } from "./smoke.js";
// The inside of the mill hall: planks, boards, trusses, lamps, the stile over the rolls
// and the chalk board. mill.py bakes the outside, and the floor below these planks. All
// of it stands an inch clear of the baked walls. The frame follows common practice.
const { PI, cos, sin, abs, min, max, floor, ceil } = Math;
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

function planks() {
  const b = shop(), wide = (2 * (half - 0.07)) / 46;
  b.along = "s";
  b.open = 6;
  for (let i = 0; i < 46; i++) {
    const l = -half + 0.07 + i * wide;
    let s = 0.1;
    for (let k = 0; s < L - 0.1; k++) {
      const end = min(L - 0.1, s + (k ? 5.2 : 1.8 + 3 * chance(i, 5)) + 0.8 * chance(i, k)), last = end > L - 1.2 ? L - 0.1 : end;
      // Worn pale where people walk and dark with oil about the engines.
      const oil = l < -2 && s > 34 && s < 49 ? 0.72 : 1;
      b.shade = (0.78 + 0.5 * chance(i * 3.1, k + 1)) * oil;
      for (const [w, e, c, d] of without([s, last - 0.004, l, l + wide - 0.005], holes.map((h) => h.box))) b.box("oak", [w, e], [c, d], [-0.05, 0.008]);
      s = last;
    }
  }
  // Joists show at the edges of the pits.
  b.along = null;
  b.shade = 0.6;
  for (const { box: [w, e, s, n] } of holes)
    for (const [a, c, d, f] of [[w - 0.1, w, s - 0.1, n + 0.1], [e, e + 0.1, s - 0.1, n + 0.1], [w, e, s - 0.1, s], [w, e, n, n + 0.1]]) b.box("board", [a, c], [d, f], [-0.36, -0.05]);
  return b;
}

// Boards on end, side by side, on a wall across l or s, around the openings in it.
function lining(b, put, from, to, foot, head, cuts = []) {
  const n = max(1, Math.round((to - from) / 0.27));
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / n, c = from + ((to - from) * (i + 1)) / n - 0.006;
    b.shade = 0.75 + 0.5 * chance(a * 7.7, foot + 3);
    for (const [w, e, z0, z1] of without([a, c, foot, 9], cuts)) {
      const top = (x) => min(z1, typeof head === "function" ? head(x) : head);
      b.face("board", put(w, z0), put(e, z0), put(e, top(e)), put(w, top(w)));
    }
  }
}
function walls() {
  const b = shop();
  b.open = 5;
  b.along = "z";
  for (const side of both) {
    for (let j = 0; j < bays; j++) {
      if (open[side < 0 ? "south" : "north"].includes(j)) continue;
      const x = (j + 0.5) * bay, [z0, z1, w] = PANE;
      lining(b, (s, z) => [s, side * IN, z], j * bay, (j + 1) * bay, 0, EAVE + 0.05, windowed(j, side) ? [[x - w, x + w, z0, z1]] : []);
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
    const put = (l, z) => [s, l, z];
    for (const side of both) lining(b, put, ...order(side * 1.86, side * IN), 0, EAVE + 0.45, east ? [side < 0 ? [-4.07, -2.77, 1.17, 2.97] : [...hatch.l, ...hatch.z]] : []);
    lining(b, put, -1.86, 1.86, 3.1, EAVE + 0.45);
    lining(b, put, -IN, IN, EAVE + 0.45, (l) => max(EAVE + 0.45, roof(l)));
    b.shade = 0.8;
    b.along = null;
    const in2 = order(s, s + (east ? -0.09 : 0.09));
    for (const side of both) b.block("floor", in2, order(side * 1.86, side * 2.02), [0, 3.12], 0.012);
    b.block("floor", in2, [-2.3, 2.3], [3.1, 3.3], 0.012).block("floor", in2, [-IN, IN], [EAVE + 0.36, EAVE + 0.54], 0.012);
    b.along = "z";
    if (!east) {
      lining(b, (l, z) => [s + 0.02, l, z], -1.86, 1.86, 0.02, 3.1);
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
  b.shade = 0.8;
  b.along = null;
  // A truss on every pair of posts: tie beam, king post, struts and two rafters.
  for (let j = 0; j <= bays; j++) {
    const [s0, s1] = [max(0.13, j * bay - 0.16), min(L - 0.13, j * bay + 0.16)], m = (s0 + s1) / 2;
    b.shade = 0.7 + 0.25 * chance(j, 9);
    for (const side of both) {
      const l = side * IN;
      b.cut("floor", "s", [s0, s1], [[0, top(0)], [l, top(l)], [l, top(l) - 0.3], [0, top(0) - 0.3]]);
      if (j && j < bays) b.cut("floor", "s", [m - 0.07, m + 0.07], [[side * 0.08, 4.15], [side * 0.08, 4.42], [side * 3.1, top(3.1) - 0.25], [side * 3.45, top(3.45) - 0.25]]);
    }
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
        if (windowed(j, side)) for (const q of both) {
          beam([m + q * w, m + q * (w + 0.1)], [side * IN, side * (IN - 0.07)], [z0, z1]);
          sashes(b, (s, z) => [s, side * (IN - 0.012), z], m, z0, z1, w);
        }
        continue;
      }
      // Braces at the open bays, over the baked ones.
      const logs = side > 0 && (j === 2 || j === 3);
      for (const q of both) {
        if (logs && q === (j === 2 ? 1 : -1)) continue;
        const from = q < 0 ? a - 0.1 : c + 0.1, x = (z) => from - q * z;
        b.cut("floor", "l", order(side * (half - 0.17), side * (half - 0.02)), logs
          ? [[x(0), 2.12], [x(0), 2.5], [x(1.0), 3.5], [x(1.35), 3.5]]
          : [[x(0), 1.98], [x(0), 2.36], [x(1.26), 3.92], [x(1.58), 3.88]]);
      }
    }
  }
  // Common rafters and the purlins below them.
  for (let j = 0; j < bays; j++)
    for (const k of [1, 2, 3]) {
      let s = (j + k / 4) * bay;
      for (const [at] of PIPES) if (abs(s - at) < 0.3) s = at + 0.36 * (s < at ? -1 : 1);
      b.shade = 0.7 + 0.4 * chance(j, k + 20);
      for (const side of both) b.cut("board", "s", [s - 0.03, s + 0.03], [[0, roof(0)], [side * IN, roof(IN)], [side * IN, roof(IN) - 0.13], [0, roof(0) - 0.14]]);
    }
  b.shade = 0.75;
  for (const l of [-3.3, 3.3]) for (let j = 0; j < bays; j++) beam([j * bay + 0.16, (j + 1) * bay - 0.16], [l - 0.08, l + 0.08], [roof(3.3) - 0.34, roof(3.3) - 0.14]);
  sashes(b, (l, z) => [L - 0.135, l, z], -3.42, 1.17, 2.97, 0.65);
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
  b.open = 3;
  for (let i = 0; i < 44; i++) for (let j = 0; j < 9; j++) {
    const l = -6.2 + i * 0.283, s = 0.3 + j * 6.8 + 0.9 * chance(i, 2);
    b.shade = 0.3 + 0.25 * chance(i, j);
    b.face("floor", [s, l, z], [s + 6.79, l, z], [s + 6.79, l + 0.277, z], [s, l + 0.277, z]);
  }
  return b;
}

// Up three steps, over the rolls and down again.
function stile() {
  const b = shop(), { s: [s0, s1], top, platform: [l0, l1], tread, steps } = bridge, rise = top / steps;
  b.open = 6;
  const board = (l, r, z) => { b.shade = 0.95 + 0.4 * chance(l, z); b.along = "s"; b.block("oak", [s0, s1], [l, r], [z - 0.045, z], 0.006); b.along = null; };
  for (let i = 0; i < 7; i++) board(l0 + ((l1 - l0) * i) / 7, l0 + ((l1 - l0) * (i + 1)) / 7 - 0.008, top);
  for (const side of both) {
    const edge = side < 0 ? l0 : l1, out = (k) => edge + side * k * tread;
    for (let i = 1; i < steps; i++) for (const k of [0, 0.5]) board(...order(out(i - 1 + k) + side * 0.004, out(i - 0.5 + k) - side * 0.004), top - i * rise);
    b.shade = 0.85;
    // Strings, and legs under the platform.
    for (const s of [s0 + 0.05, (s0 + s1) / 2, s1 - 0.05]) {
      b.cut("ash", "s", [s - 0.03, s + 0.03], [[out(0), top - 0.05], [out(0), top - 0.42], [out(steps - 1.4), 0.008], [out(steps - 1) - side * 0.02, 0.008], [out(steps - 1) - side * 0.02, rise - 0.05], [out(steps - 2) - side * 0.02, rise - 0.05], [out(steps - 2) - side * 0.02, 2 * rise - 0.05], [out(1) - side * 0.02, 2 * rise - 0.05], [out(1) - side * 0.02, 3 * rise - 0.05], [out(0), 3 * rise - 0.05]]);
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
      b.cut("ash", "s", [s - 0.03, s + 0.03], [[edge, top + 0.92], [edge, top + 0.98], [end + side * 0.06, rise + 0.96], [end + side * 0.06, rise + 0.9]]);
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
    for (const q of both) b.pipe("iron", [[s, l + q * 0.08, z - 0.14], [s, l + q * 0.13, z + 0.02], [s, l + q * 0.13, z + 0.17], [s, l, z + 0.31]], 0.004, { bend: 0.03, n: 5 });
    b.turned("iron", [s, l, z + 0.28], [s, l, z + 0.13], [[0, 0.03], [0.25, 0.035], [0.3, 0.06], [1, 0.24], [1, 0.236], [0.32, 0.05]], 24);
    b.shade = 1.7;
    b.turned("cream", [s, l, z + 0.22], [s, l, z + 0.125], [[0, 0.05], [1, 0.232]], 24);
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

// Drifts of sawdust and chips where they fall and where the broom leaves them.
function sawdust() {
  const b = shop();
  b.open = 6;
  const drift = (s, l, a, c, high, paint = "rope", turn = 0) => {
    const n = 26, rows = Array.from({ length: 7 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => {
      const w = ((j % n) * 2 * PI) / n, q = max(0.01, i / 6), r = q * (0.78 + 0.22 * sin(w * 3 + s) + 0.13 * sin(w * 5 + l * 3) + 0.07 * sin(w * 9 + s * 2));
      const x = a * r * cos(w), y = c * r * sin(w);
      return [s + x * cos(turn) - y * sin(turn), l + x * sin(turn) + y * cos(turn), 0.006 + high * (1 - q * q) ** 1.6 * (0.85 + 0.15 * sin(j * 2.1 + i))];
    }));
    b.shade = 0.8 + 0.3 * chance(s, l);
    b.surface(paint, rows);
  };
  drift(saw.s + 0.9, saw.l - 0.75, 1.5, 0.32, 0.09);
  drift(saw.s - 1.1, saw.l + 0.55, 0.9, 0.35, 0.07);
  drift(24.6, 3.0, 2.4, 0.26, 0.05);
  drift(edger.s + 0.2, edger.l[0] - 0.3, 1.0, 0.3, 0.08);
  drift(edger.s + 0.6, edger.l[1] + 0.35, 0.8, 0.22, 0.06);
  drift(swing.s + 1.6, swing.l + 1.0, 0.5, 0.26, 0.06);
  drift(swing.s, swing.l - 0.85, 0.7, 0.28, 0.07);
  drift(planer.s, planer.l[0] - 0.55, 1.2, 0.5, 0.2, "split");
  drift(planer.s + 0.8, planer.l[1] + 0.25, 0.6, 0.2, 0.07, "split");
  // Swept against the walls.
  for (const [s, l, a] of [[19.6, 6.12, 1.6], [37.4, 6.15, 1.5], [47, 6.12, 2.1], [12.5, -6.12, 1.8], [16.4, -6.15, 1.3], [33.6, -6.13, 1.5], [55.8, -6.12, 1.9]]) drift(s, l, a, 0.24, 0.13);
  // Bark off the logs, by the deck and along the track.
  for (let i = 0; i < 90; i++) {
    const s = 8.8 + 14 * chance(i, 1), l = chance(i, 2) < 0.5 ? -2.1 - 1.4 * chance(i, 3) ** 2 : 1.0 + 0.4 * chance(i, 4), w = chance(i, 5) * PI, r = 0.03 + 0.07 * chance(i, 6), q = 0.012 + 0.02 * chance(i, 7);
    b.shade = 0.7 + 0.6 * chance(i, 8);
    b.face("bark", [s - r * cos(w) + q * sin(w), l - r * sin(w) - q * cos(w), 0.012], [s + r * cos(w) + q * sin(w), l + r * sin(w) - q * cos(w), 0.022], [s + r * cos(w) - q * sin(w), l + r * sin(w) + q * cos(w), 0.012], [s - r * cos(w) - q * sin(w), l - r * sin(w) + q * cos(w), 0.02]);
  }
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
 gl_FragColor=vec4(shown(col),1.);
}`,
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
  b.block("white", [s - 0.055, s - 0.04], [l - 0.3, l - 0.21], [z - h / 2, z - h / 2 + 0.014], 0.003);
  return b;
}
const number = (n) => Math.round(n).toLocaleString("en-US");
// What the board says by itself.
export function tallyLines({ tally, order: wanted } = {}) {
  const lines = ["YESLER’S MILL"];
  if (wanted) lines.push(`For ${wanted.vessel ?? "the yard"}`, `${wanted.thick} × ${wanted.wide} in, ${wanted.long} ft: ${wanted.have} of ${wanted.want}`);
  if (tally) lines.push(`Logs ${number(tally.logs)}   Boards ${number(tally.pieces)}`, `${number(tally.feet)} feet`);
  return lines;
}

export function buildHouse(kit) {
  const { add, group, uniforms, label } = kit;
  add(planks(), "planks");
  add(walls(), "boards");
  add(roofing(), "trusses");
  const glass = panes();
  glass.name = "panes";
  group.add(glass);
  const flame = glowMaterial([1.0, 0.62, 0.22], 2.6), burning = flames().mesh(flame, "flames");
  burning.geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(burning.geometry.attributes.position.count * 2).fill(0.5), 2));
  group.add(burning);

  // Three hands of chalk: the head, the order and the count.
  let text = null, own = true;
  const texture = drawing(768, 518, () => {});
  const update = (lines) => {
    if (text === (text = lines.join("\n"))) return false;
    const ctx = texture.image.getContext("2d"), { width: w, height: h } = texture.image;
    ctx.fillStyle = "#171a19";
    ctx.fillRect(0, 0, w, h);
    // Old sums, badly wiped.
    for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(200,205,196,${0.012 + 0.022 * chance(i, 3)})`; ctx.beginPath(); ctx.ellipse(w * chance(i, 1), h * chance(i, 2), 60 + 130 * chance(i, 4), 14 + 26 * chance(i, 5), chance(i, 6) - 0.5, 0, 2 * PI); ctx.fill(); }
    ctx.fillStyle = "#e4e2d6";
    ctx.textAlign = "center";
    const step = (h - 56) / max(4, lines.length);
    lines.forEach((line, i) => {
      ctx.font = `${i ? "" : "bold "}${Math.round(step * (i ? 0.66 : 0.6))}px Georgia,serif`;
      ctx.fillText(line, w / 2, 28 + step * (i + 0.72), w - 70);
      if (!i) ctx.fillRect(w * 0.2, 28 + step * 0.92, w * 0.6, 3);
    });
    // Chalk does not reach into the grain of the wood.
    ctx.fillStyle = "rgba(23,26,25,.34)";
    for (let i = 0; i < 900; i++) ctx.fillRect(w * chance(i, 11), h * chance(i, 12), 3 + 22 * chance(i, 13), 1.4);
    texture.needsUpdate = true;
    return true;
  };
  update(tallyLines());
  const tally = label(texture, [BOARD.s - 0.004, BOARD.l, BOARD.z], [0, -1, 0], [0, 0, 1], BOARD.wide, BOARD.high);
  tally.name = "chalk";

  const lazy = [[framing, "framing"], [flashings, "flashings"], [chutes, "chutes"], [stile, "stile"], [lampParts, "lamps"], [boardFrame, "board"], [cellar, "cellar"], [sawdust, "sawdust"], [chimneys, "chimneys"]], small = [tally];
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
