import { DECK, boiler, plan } from "./millPlan.js";
import { shop } from "../machinery/workshop.js";
// What stands about the mill on the wharf, for those who come close: the posts under the
// lean-to and the floor as hewn timber with its bolts, the boards of the walls, the stairs,
// the gallery, the roof of the lean-to from below, the foot of the chimney, and the lumber in the yard board by board. mill.py bakes the
// same things in plain boxes for the view from afar. These lie around them like a coat.
const { sin, cos, floor, min, abs, hypot, PI } = Math;
const both = [-1, 1], bay = plan.length / plan.bays;
const chance = (a, b = 0) => { const x = sin(a * 91.3 + b * 47.77) * 43758.5453; return x - floor(x); };
// Middle and courses of the piles, as in mill.py. The rest of them lie too far off.
const piles = [[65, 2, 13], [68, 5, 10], [47, -14, 8], [32, -14, 13], [28.1, -16.2, 8], [4, -14, 14], [-4, -12, 11],
  [-12, -12, 6], [-15, -8, 17], [-24, 5, 12], [-21, 8, 8], [32, 12.4, 18], [25.4, 11, 11], [43, 10, 14]];
const STAIRS = [2, 7, 12];
const LONG = 3.02, WIDE = 0.775; // half of what has to be covered

// The ends of a course and its two outer boards. What lies between them is never seen.
function course(b, u, v, z, high, seed, top, age) {
  const n = 5 + floor(chance(seed, 1) * 3), w = (2 * WIDE + 0.03) / n, l0 = v - WIDE - 0.015;
  // Fresh from the saw a pile is yellow, after a winter outside it is grey.
  const tone = (i) => { const c = chance(seed, i + 3), old = age + (chance(seed, i + 90) - 0.5) * 0.35; b.shade = (old > 0.75 ? 0.85 : old > 0.4 ? 1.25 : 0.62) + 0.3 * c; return old > 0.75 ? "weather" : old > 0.4 ? "board" : "fir"; };
  for (let i = 0; i < n; i++) {
    const paint = tone(i), gap = 0.004 + 0.006 * chance(seed, i + 30), a = l0 + i * w + gap, c = l0 + (i + 1) * w - gap;
    b.along = "s";
    for (const e of both) {
      const x = u + e * (LONG + 0.015 + 0.14 * chance(seed * (e + 2), i + 11) ** 3), back = u + e * (LONG - 0.02);
      const p = (s, l, h) => [s, l, h];
      b.face(paint, p(x, a, z), p(x, c, z), p(x, c, z + high), p(x, a, z + high));
      b.face(paint, p(back, a, z + high), p(x, a, z + high), p(x, c, z + high), p(back, c, z + high));
      b.face(paint, p(back, a, z), p(x, a, z), p(x, a, z + high), p(back, a, z + high));
      b.face(paint, p(back, c, z), p(back, c, z + high), p(x, c, z + high), p(x, c, z));
      if (top) {
        // The uppermost boards lie open to the sky, none quite straight.
        const t = z + high + 0.002 + 0.006 * chance(seed, i + 50), k = (chance(seed, i + 60) - 0.5) * 0.02;
        if (e > 0) b.box(paint, [u - LONG - 0.02, x], [a + min(0, k), c + min(0, k)], [z, t]);
      }
    }
  }
  for (const e of both) {
    const paint = tone(e + 40), out = v + e * (WIDE + 0.012 + 0.02 * chance(seed, e + 70)), back = v + e * (WIDE - 0.02), a = u - LONG - 0.01, c = u + LONG + 0.01;
    b.face(paint, [a, out, z], [c, out, z], [c, out, z + high], [a, out, z + high]);
    b.face(paint, [a, back, z + high], [c, back, z + high], [c, out, z + high], [a, out, z + high]);
    b.face(paint, [a, back, z], [a, out, z], [a, out, z + high], [a, back, z + high]);
    b.face(paint, [c, back, z], [c, back, z + high], [c, out, z + high], [c, out, z]);
  }
  b.shade = 1;
}
function lumber() {
  const b = shop();
  piles.forEach(([u, v, rows], k) => {
    let z = DECK;
    const age = chance(k, 8);
    const bearers = (high) => {
      b.shade = 0.7;
      for (const e of both) for (const x of [0.37, 0.05]) b.box("board", [u + e * x * 5.6 - 0.095, u + e * x * 5.6 + 0.095], [v - WIDE - 0.03, v + WIDE + 0.03], [z, z + high]);
      b.shade = 1;
    };
    bearers(0.15);
    z += 0.15;
    const from = z + 0.004;
    for (let j = 0; j < rows; j++) {
      if (j && j % 5 === 0) {
        b.along = "l";
        bearers(0.065);
        z += 0.065;
      }
      // Two boards make what mill.py takes for one.
      for (const i of [0, 1]) course(b, u, v, z + i * 0.054, 0.046, k * 53 + j * 2 + i + 1, false, age);
      z += 0.108;
    }
    course(b, u, v, z - 0.001, 0.066, k * 53 + 41, true, age);
    // The dark between the boards.
    b.open = 1;
    b.shade = 0.5;
    b.box("char", [u - LONG, u + LONG], [v - WIDE, v + WIDE], [from, z]);
    b.open = 8;
    b.shade = 1;
    b.along = null;
  });
  return b;
}
// A squared post with its corners taken off, checked by the weather, and a bolt or two.
function post(b, s, l, z0, z1, w, d, k) {
  b.shade = 0.5 + 0.3 * chance(k, 5);
  b.along = "z";
  b.block("weather", [s - w / 2, s + w / 2], [l - d / 2, l + d / 2], [z0, z1], 0.022);
  b.shade = 0.24;
  // Checks run with the grain, open where the post has dried.
  for (let i = 0; i < 5; i++) {
    const side = both[i % 2], a = z0 + 0.1 + chance(k, i + 20) * (z1 - z0) * 0.6, long = (0.25 + 0.5 * chance(k, i + 30)) * min(1, z1 - z0), at = (chance(k, i + 40) - 0.5) * 0.6, half = 0.0025 + 0.003 * chance(k, i + 50);
    if (i < 3) { const y = l + side * (d / 2 + 0.0015), x = s + at * w; b.face("weather", [x, y, a], [x + half, y, a + long * 0.4], [x + half * 0.4, y, a + long], [x - half, y, a + long * 0.5]); }
    else { const x = s + side * (w / 2 + 0.0015), y = l + at * d; b.face("weather", [x, y, a], [x, y + half, a + long * 0.4], [x, y + half * 0.4, a + long], [x, y - half, a + long * 0.5]); }
  }
  b.along = null;
  b.shade = 1;
}
function timbers() {
  const b = shop(), { half } = plan, [na, nb] = plan.gallery.narrow.s;
  for (let j = 0; j <= plan.bays; j++) {
    const s = j * bay;
    // The front of the lean-to on its forked posts. The chimney has the place of one.
    if (j !== 9) {
      b.open = 7;
      post(b, s, -12.48, DECK, DECK + 3.74, 0.3, 0.3, j);
      for (const e of both) if (j + e >= 0 && j + e <= plan.bays) {
        // The foot of the brace is let in and bolted.
        b.studs("rust", [[s + e * 0.12, -12.48 - 0.151, 0.5], [s + e * 0.06, -12.48 - 0.151, 0.36]], [0, -1, 0], 0.017, 0.7);
        b.studs("rust", [[s + e * 0.12, -12.48 + 0.151, 0.5], [s + e * 0.06, -12.48 + 0.151, 0.36]], [0, 1, 0], 0.017, 0.7);
      }
      b.shade = 0.6;
      b.block("board", [s - 0.26, s + 0.26], [-12.74, -12.22], [DECK, DECK + 0.055], 0.012);
      b.shade = 1;
    }
    // Under the edge of the gallery.
    b.open = 5;
    post(b, s, na < s && s < nb ? plan.gallery.narrow.l - 0.15 : -9.43, DECK, DECK + 1.42, 0.3, 0.31, j + 20);
    if (j === 0) post(b, na - 0.14, -9.43, DECK, DECK + 1.42, 0.3, 0.31, 40);
    // Thick short piles under the hall, with the last of their bark.
    b.open = 4;
    for (const l of [-half, -2.22, j === 5 || j === 6 ? 1.9 : 2.22, half]) { // clear of the belt to the saw
      const k = j * 5 + l, lean = (chance(k, 1) - 0.5) * 0.02;
      b.shade = 0.55 + 0.35 * chance(k, 2);
      b.turned("weather", [s, l, DECK], [s + lean, l, -0.26], [[0, 0.285], [0.06, 0.262], [0.3, 0.254], [0.72, 0.244], [1, 0.236]], 14, 0);
      b.shade = 0.7;
      if (chance(k, 3) > 0.45) for (let i = 0; i < 3; i++) {
        const w = chance(k, i + 6) * 2 * PI, a = 0.2 + 0.3 * chance(k, i + 9), h = DECK + 0.02 + 0.35 * chance(k, i + 12), t = 0.35 + 0.4 * chance(k, i + 15), row = (x, z) => [s + x * cos(z), l + x * sin(z)];
        const ring = (z, f) => [-1, -0.5, 0, 0.5, 1].map((q) => [...row(0.268 + (abs(q) === 1 ? -0.018 : 0.006), w + q * a * f), z]);
        b.surface("bark", Array.from({ length: 8 }, (_, q) => ring(h + (t * 1.5 * q) / 7, sin(((q + 0.4) * PI) / 7.8) ** 0.4 * (0.45 + 0.75 * chance(k + i * 7, q + 20)))));
      }
      b.shade = 1;
    }
    // The posts of the walls, where they show outside.
    b.open = 7;
    for (const side of both) {
      if (plan.open.noPost.some(([a, c]) => a === j && c === side)) continue;
      b.shade = 0.5 + 0.3 * chance(j, side + 60);
      b.along = "z";
      const at = side * (half + 0.157);
      b.block("weather", [s - 0.168, s + 0.168], [at, at + side * 0.02], [-0.02, 4.12], 0.008);
      b.along = null;
      b.shade = 1;
      b.studs("rust", [[s, at + side * 0.02, 0.3], [s, at + side * 0.02, 3.7]], [0, side, 0], 0.017, 0.7);
    }
  }
  return b;
}
// The foot of the smoke stack, brick by brick, with a stepped cap and the ring of the stack.
function pedestal() {
  const b = shop(), { s, l } = boiler.chimney, a = 0.912, c = 0.902, top = DECK + 4.89, rows = 59, high = (top - DECK) / rows;
  b.open = 6;
  b.box("mortar", [s - a, s + a], [l - c, l + c], [DECK, top + 0.004]);
  for (const [axis, half, reach] of [["s", c, a], ["l", a, c]]) for (const way of both) for (let j = 0; j < rows; j++) {
    // Every sixth course is of headers, and the corners bind.
    const header = j % 6 === 5, n = header ? 16 : 8, w = (2 * reach) / n, out = j > rows - 4 ? 0.02 * (j - rows + 4) : 0, z0 = DECK + j * high + 0.005, z1 = z0 + high - 0.011, turn = (j + (axis === "s" ? 0 : 1)) % 2;
    for (let i = 0; i <= n; i++) {
      const x0 = Math.max(-reach, (i - (turn ? 0.5 : 0)) * w - reach) + 0.005, x1 = min(reach, (i + (turn ? 0.5 : 1)) * w - reach) - 0.005;
      if (x1 - x0 < 0.03) continue;
      const k = j * 37 + i + (axis === "s" ? 0 : 5000) + way * 900, q = chance(k), d = half + out + 0.003 + 0.007 * chance(k, 2), back = half - 0.01, up = j / rows;
      // Splashed and green below, sooty under the cap.
      b.shade = (q > 0.93 ? 1.35 : q < 0.12 ? 0.45 : 0.68 + 0.5 * q) * (0.6 + 0.4 * min(1, up * 7 + 0.3 * q)) * (1 - 0.35 * Math.max(0, up * 4 - 3));
      const point = (x, y, z) => (axis === "s" ? [s + x, l + way * y, z] : [s + way * y, l + x, z]), face = (...ring) => b.face("brick", ...((axis === "s") === (way < 0) ? ring : ring.reverse()));
      const e = chance(k, 7) > 0.9 ? 0.012 : 0.003;
      const f = [[x0 + e, d, z0 + 0.003], [x1 - 0.003, d, z0 + 0.003], [x1 - 0.003, d, z1 - 0.003], [x0 + 0.003, d, z1 - e]].map((v) => point(...v)), g = [[x0, back, z0], [x1, back, z0], [x1, back, z1], [x0, back, z1]].map((v) => point(...v));
      face(...f);
      for (const [m, o] of [[1, 2], [2, 3], [3, 0]]) face(g[m], g[o], f[o], f[m]);
    }
  }
  b.shade = 1;
  // A cast plate on top, and the lowest ring of the stack bolted to it.
  b.turned("cast", [s, l, top], [s, l, top + 0.05], [[0, 0.62], [0, 0.8], [0.7, 0.8], [1, 0.76], [1, 0.62]], 32);
  b.turned("cast", [s, l, top + 0.05], [s, l, top + 0.16], [[0, 0.615], [0, 0.7], [0.25, 0.7], [0.32, 0.635], [1, 0.632], [1, 0.61]], 32);
  const about = (n, r, z) => Array.from({ length: n }, (_, i) => { const t = (i * 2 * PI) / n; return [s + r * cos(t), l + r * sin(t), z]; });
  b.studs("rust", about(12, 0.735, top + 0.05), [0, 0, 1], 0.017, 0.8);
  b.studs("rust", about(12, 0.67, top + 0.077), [0, 0, 1], 0.011, 0.8);
  return b;
}
// Up from the wharf: ten treads of two planks each, worn hollow where everybody steps,
// between two strings, with a rail on one side.
function stairs() {
  const b = shop(), rise = 0.174, go = 0.3, n = 10;
  b.open = 7;
  for (const [mid, first, way, rail] of [...STAIRS.map((j) => [j * bay + 1.3, -11.14, 1, 1]), [7 * bay + 2.2, 9.32, -1, -1]]) {
    for (let i = 0; i < n; i++) {
      const l = first + way * go * i, z = DECK + rise * (i + 1), k = mid * 3 + i;
      // The baked step below is plain, so it gets a riser before it.
      b.shade = 0.55 + 0.2 * chance(k, 1);
      b.box("weather", [mid - 0.967, mid + 0.967], [l - way * 0.158, l - way * 0.15].sort((x, y) => x - y), [z - rise + 0.004, z - 0.004]);
      for (const h of [0, 1]) {
        const from = l - way * 0.185 + way * h * 0.168, to = from + way * 0.162, ends = [mid - 0.98 - 0.02 * chance(k, h + 3), mid + 0.98 + 0.02 * chance(k, h + 5)];
        b.shade = 0.8 + 0.35 * chance(k, h + 7);
        const row = (x) => {
          const worn = 0.011 * Math.exp(-(((x - mid) / 0.42) ** 2)) * (h ? 0.6 : 1), t = z + 0.014 - worn, e = 0.007 + worn * (h ? 0.3 : 1.6);
          return [[x, from, z - 0.02], [x, from, t - e], [x, from + way * e, t], [x, to - way * 0.004, t], [x, to, t - 0.004]];
        };
        b.along = "s";
        const xs = [ends[0], mid - 0.75, mid - 0.45, mid - 0.2, mid, mid + 0.2, mid + 0.45, mid + 0.75, ends[1]], grid = xs.map(row);
        b.surface("weather", way > 0 ? grid : grid.reverse());
        for (const x of ends) { const r = row(x); b.face("weather", ...((x > mid) === (way > 0) ? [r[0], [x, to, z - 0.02], r[4], r[2]] : [r[2], r[4], [x, to, z - 0.02], r[0]])); }
        b.along = null;
        b.studs("rust", both.flatMap((e) => [0.05, 0.11].map((y) => [mid + e * 0.9, from + way * y, z + 0.0135])), [0, 0, 1], 0.007, 0.35);
      }
    }
    // The strings, cut off level on the wharf.
    const slope = (l, dz) => DECK + ((l - first) * way / go) * rise + dz;
    for (const e of both) {
      const x = mid + e * 1.0, foot = first - way * 0.2, head = first + way * 2.72;
      b.shade = 0.62;
      b.along = [0, way * go, rise];
      const ring = [[foot, DECK + 0.004], [foot + way * 0.42, DECK + 0.004], [head, slope(head, -0.14)], [head, slope(head, 0.16)], [foot, slope(foot, 0.16)]];
      b.cut("weather", "s", [x - 0.024, x + 0.024], way > 0 ? ring : ring.reverse(), { bevel: 0.005 });
      b.along = null;
      b.shade = 1;
      b.studs("rust", [0.1, 1.2, 2.3].map((y) => [x + e * 0.024, first + way * y, slope(first + way * y, 0.02)]), [e, 0, 0], 0.013, 0.7);
      if (e !== rail) continue;
      const posts = [0.02, 1.32, 2.62].map((y) => first + way * y);
      for (const l of posts) {
        b.shade = 0.75;
        b.block("board", [x + e * 0.024, x + e * 0.094], [l - 0.035, l + 0.035], [slope(l, -0.06), slope(l, 1.02)], 0.006);
        b.studs("rust", [[x + e * 0.094, l, slope(l, 0.02)], [x + e * 0.094, l, slope(l, 0.1)]], [e, 0, 0], 0.01, 0.6);
      }
      const [a, c] = [posts[0] - way * 0.16, posts[2] + way * 0.12], line = [[a, slope(a, 1.02)], [c, slope(c, 1.02)], [c, slope(c, 1.07)], [a, slope(a, 1.07)]];
      b.shade = 0.95;
      b.along = [0, way * go, rise];
      b.cut("board", "s", [x + e * 0.059 - 0.05, x + e * 0.059 + 0.05], way > 0 ? line : line.reverse(), { bevel: 0.012 });
      b.along = null;
    }
    b.shade = 1;
  }
  return b;
}

// The boards of the walls outside, upright, each with its own colour, a little cupped and
// not quite as long as the next. at(u, out, z) is a place on the wall, holes are left free.
function clad(b, at, way, [from, to], bottom, top, holes, seed) {
  const cuts = [from, to, ...holes.flatMap(([a, c]) => [a, c])].filter((u) => u >= from && u <= to).sort((x, y) => x - y);
  const paint = (u, out, z, shade, n) => { b.shade = shade; b.vertex(at(u, out, z), n, "weather"); };
  const [o, x1, y1] = [at(0, 0, 0), at(1, 0, 0), at(0, 1, 0)], N = y1.map((v, i) => v - o[i]), U = x1.map((v, i) => v - o[i]), back = U.map((v) => -v), down = [0, 0, -1];
  // Corners go round as seen from outside, whichever way the wall faces.
  const quad = (c, n) => { for (const i of way > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) paint(...c[i], n); };
  b.along = "z";
  for (let k = 1, i = 0; k < cuts.length; k++) {
    const [a, c] = [cuts[k - 1], cuts[k]], n = Math.max(1, Math.round((c - a) / 0.235));
    if (c - a < 0.02) continue;
    const edge = Array.from({ length: n + 1 }, (_, j) => a + ((c - a) * (j + (j && j < n ? (chance(seed + k, j) - 0.5) * 0.5 : 0))) / n);
    for (let j = 0; j < n; j++, i++) {
      const g = seed * 7 + i, u0 = edge[j] + 0.002 + 0.003 * chance(g, 1), u1 = edge[j + 1] - 0.002 - 0.003 * chance(g, 2), mid = (u0 + u1) / 2;
      const free = holes.filter(([p, q]) => mid > p && mid < q).map((h) => [h[2], h[3]]).sort((p, q) => p[0] - q[0]);
      let z = bottom - 0.015 * chance(g, 3);
      const age = chance(g, 4), tone = age > 0.94 ? 1.35 : 0.62 + 0.5 * age, e0 = 0.1 + 0.012 * chance(g, 5), e1 = 0.1 + 0.012 * chance(g, 6);
      const piece = (z0, high) => {
        const t0 = high(u0), t1 = high(u1);
        if (min(t0, t1) - z0 < 0.05) return;
        // Rain splashes the foot, the eaves keep the head brown and dark.
        const wet = z0 < 0.3 ? 0.62 : 0.9, knee = min(z0 + 0.55, (z0 + min(t0, t1)) / 2);
        quad([[u0, e0, z0, tone * wet], [u1, e1, z0, tone * wet], [u1, e1, knee, tone], [u0, e0, knee, tone]], N);
        quad([[u0, e0, knee, tone], [u1, e1, knee, tone], [u1, e1, t1, tone * 0.72], [u0, e0, t0, tone * 0.72]], N);
        quad([[u0, 0.08, z0, tone * 0.5], [u0, e0, z0, tone * 0.5], [u0, e0, t0, tone * 0.5], [u0, 0.08, t0, tone * 0.5]], back);
        quad([[u1, e1, z0, tone * 0.5], [u1, 0.08, z0, tone * 0.5], [u1, 0.08, t1, tone * 0.5], [u1, e1, t1, tone * 0.5]], U);
        quad([[u0, 0.08, z0, tone * 0.4], [u1, 0.08, z0, tone * 0.4], [u1, e1, z0, tone * 0.4], [u0, e0, z0, tone * 0.4]], down);
        // Two nails wherever a rail runs behind, and the rust that weeps from some.
        for (const h of [0.12, 1.2, 2.3, 3.4, 4.6, 5.7]) if (h > z0 + 0.03 && h < min(t0, t1) - 0.03) for (const f of [0.18, 0.82]) {
          const u = u0 + (u1 - u0) * f, y = e0 + (e1 - e0) * f + 0.0015, r = 0.0055;
          b.shade = 0.8;
          b.face("rust", ...(way > 0 ? [[u - r, h - r], [u + r, h - r], [u + r, h + r], [u - r, h + r]] : [[u - r, h + r], [u + r, h + r], [u + r, h - r], [u - r, h - r]]).map(([p, q]) => at(p, y, q)));
          const run = chance(g, h * 10 + f);
          if (run > 0.6) { b.shade = 0.34 * tone + 0.1; const w = 0.003, tail = h - 0.05 - 0.22 * (run - 0.6), bit = [[u - w, h - r], [u + w, h - r], [u + w * 0.2, tail], [u - w * 0.2, tail]]; b.face("weather", ...(way > 0 ? bit.reverse() : bit).map(([p, q]) => at(p, y - 0.0005, q))); }
        }
      };
      for (const [low, high] of free) { if (low > z) piece(z, () => low); z = high; }
      piece(z, top);
    }
  }
  b.along = null;
  b.shade = 1;
}
function siding() {
  const b = shop(), { half, open, hatch, length } = plan, eave = plan.peak - 2.82;
  b.open = 8;
  for (const side of both) {
    const at = (u, out, z) => [u, side * (half + out), z];
    for (let j = 0; j < plan.bays; j++) {
      if (open[side < 0 ? "south" : "north"].includes(j)) continue;
      const mid = (j + 0.5) * bay, glass = j % 3 ? [[mid - 0.955, mid + 0.955, 1.335, 3.07]] : [];
      clad(b, at, -side, [mid - bay / 2 + 0.172, mid + bay / 2 - 0.172], 0.004, () => 3.665, glass, j * 2 + (side > 0 ? 60 : 1));
      // Four battens over the joints of the older boards.
      for (const x of [-1.8, -1.32, 1.32, 1.8]) {
        const k = j * 9 + x * side;
        b.shade = 0.55 + 0.4 * chance(k, 1);
        b.along = "z";
        b.block("weather", [mid + x - 0.036, mid + x + 0.036], [side * (half + 0.09), side * (half + 0.151)], [0.02 * chance(k, 2), 3.66], 0.006);
        b.along = null;
        b.shade = 0.9;
        b.studs("rust", [0.4, 1.5, 2.6, 3.5].map((z) => [mid + x, side * (half + 0.151), z]), [0, side, 0], 0.007, 0.4);
      }
    }
  }
  // The posts at the corners, and those of the doors.
  for (const [u, way] of [[0, -1], [length, 1]]) for (const side of both) {
    b.along = "z";
    b.shade = 0.6 + 0.2 * chance(u, side);
    b.block("weather", [u + way * 0.157, u + way * 0.18].sort((x, y) => x - y), [side * half - 0.17, side * half + 0.17], [-0.02, 4.0], 0.008);
    b.shade = 0.7 + 0.2 * chance(u, side + 9);
    b.block("weather", [u + way * 0.12 - 0.102, u + way * 0.12 + 0.102], [side * 1.88 - 0.117, side * 1.88 + 0.117], [0.006, 3.068], 0.012);
    b.along = null;
    b.shade = 0.9;
    b.studs("rust", [0.4, 1.6, 2.8].map((z) => [u + way * 0.222, side * 1.88, z]), [way, 0, 0], 0.015, 0.6);
  }
  b.shade = 1;
  // The gables, up to the rafters, around the doors, the louvres, the hatch and the window.
  const top = (l) => eave + 2.82 * (1 - abs(l) / half) - 0.17, louvre = [-0.9, 0.9, eave + 0.24, eave + 1.05], door = [-1.99, 1.99, -1, 3.25];
  clad(b, (l, out, z) => [-out, l, z], -1, [-half + 0.17, half - 0.17], 0.004, top, [door, louvre], 131);
  clad(b, (l, out, z) => [length + out, l, z], 1, [-half + 0.17, half - 0.17], 0.004, top, [door, louvre, [-4.13, -2.71, 1.11, 3.03], [hatch.l[0] - 0.15, hatch.l[1] + 0.15, hatch.z[0] - 0.15, hatch.z[1] + 0.15]], 171);
  return b;
}

// The lean-to from below: boards on rafters, and what light the lamp of the boiler throws up.
function shed() {
  const b = shop(), low = -13.15, drop = 1.87 / 6.83, roof = (l) => 3.87 + drop * (l + 6.4), rows = 25, from = -6.44, wide = (from - low) / rows, slope = hypot(1, drop);
  b.open = 8;
  for (let i = 0; i < rows; i++) {
    const l1 = from - i * wide - 0.004, l0 = l1 - wide + 0.008;
    // Lengths of three bays and less, broken over a rafter.
    for (let s = -0.4, k = 0; s < plan.length + 0.4; k++) {
      const next = k ? s + bay * (1 + floor(chance(i, k) * 3)) : bay * (1 + (i % 3)), end = min(plan.length + 0.45, next), sag = 0.024 + 0.006 * chance(i, k + 5);
      b.shade = 0.55 + 0.6 * chance(i, k + 9);
      b.along = "s";
      b.face("board", [s + 0.002, l0, roof(l0) - sag], [s + 0.002, l1, roof(l1) - sag], [end - 0.002, l1, roof(l1) - sag], [end - 0.002, l0, roof(l0) - sag]);
      s = end;
    }
  }
  // Lighter rafters between the ones that stand on the posts.
  for (let j = 0; j < plan.bays; j++) for (const x of [1 / 3, 2 / 3]) {
    const s = (j + x) * bay;
    if (abs(s - boiler.chimney.s) < 1.05) continue;
    b.shade = 0.6 + 0.3 * chance(j, x * 9);
    b.along = [0, 1 / slope, drop / slope];
    const ring = [[low, roof(low) - 0.17], [from, roof(from) - 0.17], [from, roof(from) - 0.026], [low, roof(low) - 0.026]];
    b.cut("board", "s", [s - 0.032, s + 0.032], ring, { bevel: 0.004 });
  }
  b.along = null;
  b.shade = 1;
  return b;
}

// The gallery floor: planks laid across, grey from the weather, brown and hollow where
// people walk along the open bays, sawn off none too exactly at the edge.
function gallery() {
  const b = shop(), { l: [out, back], narrow } = plan.gallery;
  b.open = 7;
  b.along = "l";
  for (let s = 0.004, i = 0; s < plan.length - 0.05; i++) {
    let e = min(plan.length, s + 0.17 + 0.13 * chance(i, 3));
    // Saw cuts at the wells of the stairs and beside the boiler.
    for (const x of [...STAIRS.flatMap((j) => [j * bay + 0.32, j * bay + 2.28]), ...narrow.s]) if (s < x - 0.02 && e > x - 0.05) e = x;
    const mid = (s + e) / 2, well = STAIRS.some((j) => mid > j * bay + 0.32 && mid < j * bay + 2.28);
    const edge = (mid > narrow.s[0] && mid < narrow.s[1] ? narrow.l : well ? -8.3 : out) - 0.012 - 0.03 * chance(i, 8), wall = back - 0.05;
    const z = 0.011 + 0.006 * chance(i, 5), tone = 0.75 + 0.4 * chance(i, 6), x0 = s + 0.003, x1 = e - 0.003, r = 0.007, n = 5;
    const row = (x, dz) => Array.from({ length: n + 1 }, (_, k) => {
      const l = edge + ((wall - edge) * k) / n, path = Math.exp(-(((l + 7.35) / 0.55) ** 2));
      return { at: [x, l, z - dz - 0.005 * path], shade: tone * (1 - 0.22 * path) };
    });
    const rows = [row(x0, r), row(x0 + r, 0), row(x1 - r, 0), row(x1, r)];
    for (let q = 0; q < 3; q++) for (let k = 0; k < n; k++) {
      const a = rows[q], c = rows[q + 1];
      b.shade = (a[k].shade + a[k + 1].shade) / 2;
      b.face("weather", a[k].at, c[k].at, c[k + 1].at, a[k + 1].at);
    }
    b.shade = 0.7 * tone;
    b.face("weather", [x0, edge, -0.05], [x1, edge, -0.05], [x1, edge, z - 0.002], [x0, edge, z - 0.002]);
    // Heads of the nails, small and square.
    b.shade = 0.7;
    if (e - s > 0.12) for (const l of [edge + 0.16, (edge + wall) / 2, wall - 0.14]) for (const x of [s + 0.045, e - 0.045]) {
      const y = l + 0.02 * chance(i, x), h = z + 0.0006;
      b.face("rust", [x - 0.005, y - 0.005, h], [x + 0.005, y - 0.005, h], [x + 0.005, y + 0.005, h], [x - 0.005, y + 0.005, h]);
    }
    s = e;
  }
  b.along = null;
  b.shade = 1;
  return b;
}

export function buildYard(kit) {
  const lazy = [[timbers, "yardTimbers"], [lumber, "yardLumber"], [stairs, "yardStairs"], [siding, "yardSiding"], [shed, "yardShed"], [gallery, "yardGallery"], [pedestal, "yardPedestal"]];
  return {
    detail(near) {
      // Once made it stays, or the posts would change as one walks away.
      if (!near || !lazy.length) return false;
      const [make, name] = lazy.shift();
      kit.add(make(), name);
      return true;
    },
  };
}
