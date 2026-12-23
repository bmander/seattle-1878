// Parts that ships, cars and wagons share. All of it is drawn with the shop of
// the engines, workshop.js, in its frame: s forward from the stern or the rear,
// l to the left, z up from the water or the rail. Metres.
import { rect } from "../../machinery/workshop.js";

export const both = [-1, 1];
const { PI, abs, ceil, cos, floor, hypot, max, min, sin } = Math;
export const mix = (a, b, k) => a + (b - a) * k;
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
const pair = (a, b) => (a < b ? [a, b] : [b, a]);
const number = (f) => (typeof f === "function" ? f : () => f);

// A piece in another tone than the pot of paint.
export function toned(b, shade, draw) {
  const was = b.shade;
  b.shade = shade;
  draw();
  b.shade = was;
}
// Ropes, spars and rails without lids, three to six sided.
export const rope = (b, a, c, r = 0.02, paint = "iron") => b.turned(paint, a, c, [[0, r], [1, r]], 3);
export const spar = (b, paint, a, c, r, r2 = r, n = 6) => b.turned(paint, a, c, [[0, r], [1, r2]], n, 1);
export const post = (b, paint, s, l, z0, z1, r = 0.04) => b.turned(paint, [s, l, z0], [s, l, z1], [[0, r], [1, r]], 4);

// --- Hulls ---
// long and beam at the water. free is the height of the rail above it at the
// stern, amidships and at the bow. rake is how far the stem leans out, over how
// far the stern hangs over. stern is "counter", "square" or "double" for a boat
// with two bows. bands are [paint, up to which share of the height, shade].
export function hull(b, o, fine) {
  const { long, beam, free: [aft, mid, fore], bulwark = 0.9, sharp = 0.26, run = 0.3, rake = 0, over = 0, stern = "counter", flat = 0.8, bow = 1, fill = 0.94, deck = "board", rail = "walnut" } = o;
  const bands = o.bands ?? [["red", 0.12], ["black", 1]];
  const n = fine ? 30 : 13, half = beam / 2, two = stern === "double";
  const us = Array.from({ length: n + 1 }, (_, i) => { const x = i / n; return mix(x, (1 - cos(PI * x)) / 2, 0.75); });
  const height = (u) => mid + (u > 0.45 ? (fore - mid) * ((u - 0.45) / 0.55) ** 2 : (aft - mid) * ((0.45 - u) / 0.45) ** 2);
  const nose = (x, e) => max(0, 1 - x ** e) ** 0.8; // x from the shoulder to the stem
  const top = (u) => {
    if (u > 1 - sharp) return nose((u - 1 + sharp) / sharp, 1.9);
    if (two) return u < sharp ? nose((sharp - u) / sharp, 1.9) : 1;
    if (stern === "square") return mix(flat, 1, Math.sqrt(clamp(u / 0.3)));
    return u < 0.14 ? flat * Math.sqrt(clamp(1 - (1 - u / 0.14) ** 2)) + (1 - flat) * clamp(u / 0.14) : 1;
  };
  const water = (u) => {
    const a = sharp * 1.3;
    if (u > 1 - a) return fill * nose((u - 1 + a) / a, 1.5) * bow;
    if (two) return u < a ? fill * nose((a - u) / a, 1.5) : fill;
    return u < run ? fill * max(stern === "square" ? flat * 0.6 : 0.015, 1 - (1 - u / run) ** 1.9) : fill;
  };
  // A point of the side: u along it, t from the water to the rail.
  const point = (u, t, side) => {
    const lean = t > 0 ? t ** (o.clipper ? 1.7 : 1) * rake * clamp((u - 0.82) / 0.18) - t ** 1.3 * over * clamp((0.2 - u) / 0.2) : t * -rake * 0.4 * clamp((u - 0.82) / 0.18);
    const wide = t > 0 ? mix(water(u), top(u), t ** (o.flare ?? 0.62)) : water(u) * (1 + t * 0.4);
    return [u * long + lean, side * wide * half, t * height(u)];
  };
  for (const side of both) {
    let from = -0.12;
    for (const [paint, to, shade = 1] of bands) {
      const m = max(1, ceil((to - max(0, from)) / (fine ? 0.17 : 0.4)));
      toned(b, shade, () => b.surface(paint, Array.from({ length: m + 1 }, (_, i) => us.map((u) => point(u, mix(from, to, i / m), side)))));
      from = to;
    }
    // Inside of the bulwark and the cap of the rail.
    const inner = (u, dz) => { const [s, l, z] = point(u, 1, side); return [s, side * max(0, abs(l) - 0.14), z + dz]; };
    if (bulwark > 0.3) b.surface(o.inside ?? "white", [us.map((u) => inner(u, 0)), us.map((u) => inner(u, -bulwark))]);
    b.surface(rail, [us.map((u) => { const [s, l, z] = point(u, 1, side); return [s, l + side * 0.05, z + 0.03]; }), us.map((u) => inner(u, 0.03))]);
  }
  const flatly = us.map((u) => { const [s, l, z] = point(u, 1, 1); return [s, max(0, l - 0.1), z - bulwark]; });
  b.along = "s";
  b.surface(deck, [flatly, flatly.map(([s, l, z]) => [s, -l, z])]);
  b.along = null;
  if (stern === "square") {
    let from = -0.12;
    for (const [paint, to, shade = 1] of bands) {
      toned(b, shade, () => b.face(paint, point(0, from, -1), point(0, from, 1), point(0, to, 1), point(0, to, -1)));
      from = to;
    }
  }
  const at = (s) => clamp(s / long);
  return {
    // Half the width at the rail, height of the rail and of the deck at s.
    half: (s) => abs(point(at(s), 1, 1)[1]), rail: (s) => height(at(s)), deck: (s) => height(at(s)) - bulwark,
    point, stem: point(1, 1, 1), tail: point(0, 1, 1), long, beam,
  };
}
// Round lights along the side at a height t.
export function ports(b, h, from, to, count, t, r = 0.16, paint = "jacket") {
  for (let i = 0; i < count; i++)
    for (const side of both) {
      const u = mix(from, to, count > 1 ? i / (count - 1) : 0), [s, l, z] = h.point(u, t, side), [s2, l2] = h.point(u + 0.01, t, side), d = hypot(s2 - s, l2 - l);
      const way = [(s2 - s) / d, (l2 - l) / d], out = side * 0.03;
      b.face(paint, ...Array.from({ length: 6 }, (_, j) => { const a = (j * PI) / 3; return [s + way[0] * r * cos(a) - way[1] * out * side, l + way[1] * r * cos(a) + out, z + r * sin(a)]; }));
    }
}

// --- Houses ---
// The outline of a cabin from s0 to s1, half as wide as half(s). nose and tail are
// how far its ends round out. Points run from the rear right corner forward.
export function plan(s0, s1, half, { nose = 0, tail = 0, step = 3 } = {}) {
  const w = number(half), right = [], m = max(1, ceil((s1 - nose - s0 - tail) / step));
  const ends = (s, d, way) => Array.from({ length: 4 }, (_, i) => { const a = ((i + 1) * PI) / 10; return [s + way * d * sin(a), w(s) * cos(a)]; });
  if (tail) right.push(...ends(s0 + tail, tail, -1).reverse());
  for (let i = 0; i <= m; i++) { const s = mix(s0 + tail, s1 - nose, i / m); right.push([s, w(s)]); }
  if (nose) right.push(...ends(s1 - nose, nose, 1));
  return right;
}
// Walls on a plan with windows, and a roof that stands out from them.
// win: { step, wide, high, sill, lit, arch, only(s) }
export function house(b, o, fine) {
  const { s0, s1, half, high, paint = "white", roof = "roof", over = 0.35, trim = "cream", win, random = () => 1, base } = o;
  const z = number(o.z), right = plan(s0, s1, half, o), ring = [...right.map(([s, l]) => [s, -l]), ...[...right].reverse()];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], long = hypot(q[0] - p[0], q[1] - p[1]);
    if (long < 1e-3) return;
    const up = (r, h) => [r[0], r[1], z(r[0]) + h];
    if (!o.open) b.face(paint, up(p, 0), up(q, 0), up(q, high), up(p, high));
    if (base) b.face(base, ...[[p, 0], [q, 0], [q, 0.22], [p, 0.22]].map(([r, h]) => [r[0], r[1] + Math.sign(r[1]) * 0.015, z(r[0]) + h]));
    if (!win || o.open) return;
    const count = floor(long / win.step + (long > 0.6 * win.step ? 0.4 : 0)), way = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], out = [way[1], -way[0]];
    for (let k = 0; k < count; k++) {
      const at = ((k + 0.5) * long) / count, s = p[0] + way[0] * at;
      if (win.only && !win.only(s, p[1] + way[1] * at)) continue;
      const put = (x, y, d) => [p[0] + way[0] * (at + x) + out[0] * d, p[1] + way[1] * (at + x) + out[1] * d, z(s) + y];
      const w = min(win.wide, long * 0.8) / 2, y0 = win.sill, y1 = win.sill + win.high;
      if (fine) b.face(win.frame ?? trim, put(-w - 0.07, y0 - 0.07, 0.015), put(w + 0.07, y0 - 0.07, 0.015), put(w + 0.07, y1 + 0.07, 0.015), put(-w - 0.07, y1 + 0.07, 0.015));
      const lit = random() < (win.lit ?? 0);
      toned(b, lit ? 0.22 : 0.8, () => b.face(lit ? "lit" : "jacket", put(-w, y0, 0.03), put(w, y0, 0.03), put(w, y1, 0.03), put(-w, y1, 0.03)));
      if (fine) b.face(win.frame ?? trim, put(-w, (y0 + y1) / 2 - 0.02, 0.04), put(w, (y0 + y1) / 2 - 0.02, 0.04), put(w, (y0 + y1) / 2 + 0.02, 0.04), put(-w, (y0 + y1) / 2 + 0.02, 0.04));
    }
  });
  if (roof) lid(b, { ...o, z: (s) => z(s) + high, roof, over, trim });
  return right;
}
// A roof or a deck on a plan: a flat skin with a band round its edge.
export function lid(b, o) {
  const { s0, s1, half, over = 0.35, roof = "roof", trim = "cream", thick = 0.14, crown = 0.1 } = o, z = number(o.z), w = number(half);
  const right = plan(s0 - over, s1 + over, (s) => w(clamp(s, s0, s1)) + over, o), top = (s) => z(s) + thick;
  b.surface(roof, [right.map(([s, l]) => [s, l, top(s)]), right.map(([s]) => [s, 0, top(s) + crown]), right.map(([s, l]) => [s, -l, top(s)])]);
  const ring = [...right.map(([s, l]) => [s, -l]), ...[...right].reverse()];
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; b.face(trim, [...p, z(p[0])], [...q, z(q[0])], [...q, top(q[0])], [...p, top(p[0])]); });
  b.surface(trim, [right.map(([s, l]) => [s, l, z(s)]), right.map(([s, l]) => [s, -l, z(s)])]);
}
// A door, or any plain panel, on a side of a cabin.
export function door(b, paint, s, l, z, wide = 0.75, high = 1.9) {
  const d = Math.sign(l) * 0.035;
  b.face(paint, [s - wide / 2, l + d, z], [s + wide / 2, l + d, z], [s + wide / 2, l + d, z + high], [s - wide / 2, l + d, z + high]);
}
// Stanchions and rails along a line of points [s, l, z].
export function railing(b, points, high = 1, { every = 1.6, bars = 2, paint = "white", r = 0.03 } = {}, fine = true) {
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1], points[i]], long = hypot(q[0] - p[0], q[1] - p[1]);
    if (long < 0.05) continue;
    const m = max(1, Math.round(long / (fine ? every : every * 3))), at = (k, h) => [mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k) + h];
    for (let k = 0; k < m; k++) b.turned(paint, at(k / m, 0), at(k / m, high), [[0, r], [1, r]], fine ? 4 : 3);
    for (let j = 1; j <= (fine ? bars : 1); j++) b.turned(paint, at(0, fine ? (high * j) / bars : high), at(1, fine ? (high * j) / bars : high), [[0, r * 0.8], [1, r * 0.8]], fine ? 4 : 3);
  }
}
// The same along both edges of a deck, closed at the ends that are asked for.
export function rails(b, s0, s1, half, z, high = 1, o = {}, fine = true) {
  const w = number(half), y = number(z), m = max(1, ceil((s1 - s0) / 5)), line = (side) => Array.from({ length: m + 1 }, (_, i) => { const s = mix(s0, s1, i / m); return [s, side * w(s), y(s)]; });
  for (const side of both) railing(b, line(side), high, o, fine);
  if (o.front) railing(b, [[s1, -w(s1), y(s1)], [s1, w(s1), y(s1)]], high, o, fine);
  if (o.back) railing(b, [[s0, -w(s0), y(s0)], [s0, w(s0), y(s0)]], high, o, fine);
}
// Posts that carry a deck above another.
export function stanchions(b, s0, s1, half, z, high, every = 2.4, paint = "white") {
  const w = number(half), y = number(z), m = max(1, Math.round((s1 - s0) / every));
  for (let i = 0; i <= m; i++) for (const side of both) { const s = mix(s0, s1, i / m); post(b, paint, s, side * w(s), y(s), y(s) + high, 0.055); }
}

// --- Fittings ---
export function funnel(b, s, z0, z1, r, { rake = 0, paint = "black", band = null, cap = true } = {}, fine = true) {
  const n = fine ? 24 : 12, lean = -rake * (z1 - z0), at = (k) => [s + lean * k, 0, mix(z0, z1, k)];
  b.turned(paint, at(0), at(1), [[0, r * 1.12], [0.06, r * 1.12], [0.065, r], [1, r]], n);
  if (band) b.turned(band, at(0.68), at(0.82), [[0, r * 1.02], [1, r * 1.02]], n);
  if (cap) b.turned(paint, at(0.955), at(1), [[0, r * 1.07], [1, r * 1.1], [1, r * 0.92]], n);
  b.turned("soot", at(0.93), at(0.94), [[0, r * 0.98], [1, 0]], n);
}
// A cowl that takes in air for the stokehold.
export function vent(b, s, l, z, high, r, paint = "white", way = 1) {
  b.turned(paint, [s, l, z], [s, l, z + high], [[0, r], [1, r]], 10).turned(paint, [s, l, z + high - r * 0.3], [s + way * r * 2.3, l, z + high + r * 0.9], [[0, r * 0.8], [0.45, r * 1.25], [1, r * 1.75]], 10).turned("red", [s + way * r * 1.2, l, z + high + r * 0.4], [s + way * r * 2.2, l, z + high + r * 0.86], [[0, 0], [1, r * 1.7]], 10);
}
// A ship's boat, upright on chocks or in the water, with a cover if paint asks for it.
export function boat(b, s, l, z, long, { beam = long * 0.27, paint = "white", cover = "cream", turn = 0, deep = beam * 0.42, davits = 0 } = {}, fine = true) {
  const m = fine ? 9 : 5, c = cos(turn), d = sin(turn), at = (x, y, h) => [s + x * c - y * d, l + x * d + y * c, z + h];
  const wide = (x) => (beam / 2) * max(0, 1 - abs(x) ** 2.4) ** 0.8, sheer = (x) => deep * (1 + 0.28 * x * x), keel = (x) => deep * 0.75 * abs(x) ** 5;
  const xs = Array.from({ length: m + 1 }, (_, i) => -1 + (2 * i) / m);
  for (const side of both) b.surface(paint, [0, 0.45, 0.8, 1].map((t) => xs.map((x) => at((x * long) / 2, side * wide(x) * sin((t * PI) / 2), mix(keel(x), sheer(x), t ** 1.6)))));
  if (cover) b.surface(cover, [1, 0, -1].map((t) => xs.map((x) => at((x * long) / 2, t * wide(x), sheer(x) + 0.02 + 0.13 * (1 - t * t)))));
  else {
    b.surface("ash", [1, -1].map((t) => xs.map((x) => at((x * long) / 2, t * wide(x) * 0.86, mix(keel(x), sheer(x), 0.35)))));
    for (const x of [-0.5, 0, 0.45]) b.face("ash", at((x * long) / 2 - 0.12, -wide(x), sheer(x) * 0.8), at((x * long) / 2 + 0.12, -wide(x), sheer(x) * 0.8), at((x * long) / 2 + 0.12, wide(x), sheer(x) * 0.8), at((x * long) / 2 - 0.12, wide(x), sheer(x) * 0.8));
  }
  if (davits) for (const x of [-0.72, 0.72]) {
    const y = -Math.sign(l) * beam * 0.62, foot = at((x * long) / 2, y, -0.5), head = at((x * long) / 2, y * 0.4, deep + 1.5), end = at((x * long) / 2, 0, deep + 1.35);
    b.pipe("iron", [foot, [foot[0], foot[1], head[2] - 0.3], head, end], 0.045, { bend: 0.4, n: 4 });
    rope(b, end, at((x * long) / 2, 0, sheer(x)), 0.018);
  }
}
// A mast with its topmast, cross trees and rigging to both sides. half is where
// the shrouds come down, z the deck there.
export function mast(b, { s, z, high, lower = 0.62, r = 0.24, rake = 0.02, half = 0, foot = z, shrouds = 4, ratlines = true, paint = "ash", topmast = "ash", spread = 0.9 }, fine = true) {
  const top = z + high, mid = z + high * lower, at = (h) => [s - (h - z) * rake, 0, h];
  spar(b, paint, at(z), at(mid), r, r * 0.8, fine ? 10 : 5);
  if (lower < 1) {
    spar(b, topmast, [at(mid)[0] + r * 1.3, 0, mid - high * 0.06], [at(top)[0] + r * 0.4, 0, top], r * 0.55, r * 0.2, fine ? 8 : 4);
    b.box("walnut", [at(mid)[0] - 0.5, at(mid)[0] + 0.7], [-0.75, 0.75], [mid - high * 0.06, mid - high * 0.06 + 0.1]);
  }
  if (half && shrouds) for (const side of both) {
    const head = at(mid - high * 0.07), feet = Array.from({ length: fine ? shrouds : 2 }, (_, i) => [s - 0.3 - i * spread * (fine ? 1 : shrouds / 2), side * half, foot]);
    for (const a of feet) rope(b, a, head, fine ? 0.024 : 0.04);
    if (fine && ratlines) for (let k = 1; k < 20; k++) {
      const t = k / 21, on = (p) => p.map((x, j) => mix(x, head[j], t));
      rope(b, on(feet[0]), on(feet.at(-1)), 0.012);
    }
    rope(b, [feet.at(-1)[0] - 1.6, side * half, foot], at(top - high * 0.03), 0.02);
  }
  return { at, top: at(top), mid: at(mid), hounds: at(mid - high * 0.07) };
}
// A yard with its sail furled on top.
export function yard(b, [s, , z], half, fine = true, { sail = true, r = 0.14, brace = 0, paint = "walnut" } = {}) {
  for (const side of both) {
    b.turned(paint, [s, 0, z], [s + brace * side * half, side * half, z], [[0, r], [1, r * 0.45]], fine ? 7 : 4);
    if (sail) b.turned("cream", [s, side * 0.2, z + r * 1.4], [s + brace * side * half * 0.9, side * half * 0.92, z + r * 1.2], fine ? [[0, r * 1.5], [0.24, r * 1.25], [0.27, r * 1.4], [0.5, r * 1.1], [0.53, r * 1.25], [0.76, r * 0.9], [0.79, r * 1.05], [1, r * 0.5]] : [[0, r * 1.4], [1, r * 0.6]], fine ? 7 : 4);
  }
}
// A gaff or a boom with canvas rolled along it.
export function furled(b, a, c, r = 0.2, fine = true) {
  spar(b, "ash", a, c, 0.12, 0.07, fine ? 7 : 4);
  const up = (p) => [p[0], p[1], p[2] + r + 0.05];
  b.turned("cream", up(a), up(c), fine ? [[0, 0.02], [0.03, r], [0.2, r * 1.1], [0.23, r * 0.95], [0.45, r * 1.08], [0.48, r * 0.9], [0.7, r], [0.73, r * 0.82], [0.96, r * 0.55], [1, 0]] : [[0, r], [1, r * 0.4]], fine ? 8 : 4);
}
export function anchor(b, h, side, u = 0.95) {
  const [s, l, z] = h.point(u, 0.86, side), y = l + side * 0.12;
  b.rod("iron", [s, y, z], [s - 0.2, y, z - 1.9], 0.07, 0.07, 5).rod("iron", [s - 1, y, z - 1.5], [s - 0.2, y, z - 1.95], 0.06, 0.05, 5).rod("iron", [s + 0.6, y, z - 1.5], [s - 0.2, y, z - 1.95], 0.06, 0.05, 5).rod("walnut", [s, y - 0.8, z - 0.1], [s, y + 0.8, z - 0.1], 0.07, 0.07, 5);
}
export function capstan(b, s, z, r = 0.35) {
  b.turned("walnut", [s, 0, z], [s, 0, z + r * 2.6], [[0, r * 1.2], [0.2, r], [0.7, r * 0.72], [0.72, r * 1.1], [1, r * 1.05], [1, 0]], 10);
}
export function hatch(b, s, l, z, long, wide) {
  b.box("walnut", [s - long / 2, s + long / 2], [l - wide / 2, l + wide / 2], [z, z + 0.55], "cream");
}

// --- Paddles ---
export function paddleWheel(b, s, [l0, l1], z, r, { arms = 14, paint = "red" } = {}, fine = true) {
  const n = fine ? arms : 9, planes = fine && l1 - l0 > 3 ? [l0, (l0 + l1) / 2, l1] : [l0, l1];
  b.rod("iron", [s, l0 - 0.3, z], [s, l1 + 0.3, z], 0.13, 0.13, 6);
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * PI) / n, c = (k, l) => [s + r * k * cos(a), l, z + r * k * sin(a)], e = (2 * PI) / n;
    b.face(paint, c(1, l0), c(1, l1), c(0.78, l1), c(0.78, l0));
    for (const l of planes) {
      b.turned(paint, [s, l, z], c(0.98, l), [[0, 0.06], [1, 0.05]], 3);
      for (const k of fine ? [0.95, 0.62] : [0.95]) b.turned(paint, c(k, l), [s + r * k * cos(a + e), l, z + r * k * sin(a + e)], [[0, 0.045], [1, 0.045]], 3);
    }
  }
}
// The box over a side wheel, with its open fan of rays. Returns the middle of its face.
export function paddleBox(b, { s, l0, wide, z, r, side, fan = true, paint = "white", rays = 15, inner = 0.34, slot = 0.86, back = "black", foot = 0.9, top = "white" }, fine = true) {
  const n = fine ? 24 : 10, l1 = side * (l0 + wide), arc = (k, x) => { const a = (PI * x) / n; return [s - r * k * cos(a), z + r * k * sin(a)]; };
  const ring = Array.from({ length: n + 1 }, (_, i) => arc(1, i));
  const face = [[s - r, z - foot], ...ring, [s + r, z - foot]];
  b.cut(paint, "l", pair(l1 - side * 0.12, l1), face, { bevel: fine ? 0.03 : 0 });
  b.cut(paint, "l", pair(side * l0, side * (l0 + 0.1)), face);
  b.surface(top, [ring.map(([x, y]) => [x, side * l0, y]), ring.map(([x, y]) => [x, l1 + side * 0.05, y])]);
  if (fan) {
    const m = fine ? rays : 9, gap = 0.17;
    for (let i = 0; i < m; i++) {
      const a0 = ((i + gap) * PI) / m, a1 = ((i + 1 - gap) * PI) / m, p = (k, a) => [s - r * k * cos(a), l1 + side * 0.02, z + r * k * sin(a)];
      b.face(back, p(inner, a0), p(inner, a1), p(slot, a1), p(slot, a0));
    }
    if (fine) {
      const hoop = (k, w, tone) => toned(b, tone, () => { for (let i = 0; i < n; i++) { const p = (q, x) => { const [u, v] = arc(q, x); return [u, l1 + side * 0.03, v]; }; b.face(paint, p(k, i), p(k, i + 1), p(k + w, i + 1), p(k + w, i)); } });
      hoop(0.6, 0.035, 0.9);
      hoop(slot, 0.03, 0.8);
      toned(b, 0.8, () => hoop(inner - 0.03, 0.03, 0.8));
    }
  }
  return [s, l1, z];
}
// The diamond of a walking beam on its A frame, rocking a little.
export function walkingBeam(b, s, z, long, tilt = 0.12, fine = true) {
  for (const side of both) for (const way of both) spar(b, "ash", [s + way * long * 0.36, side * 1.15, z - long * 0.72], [s, side * 0.42, z], 0.17, 0.13, 4);
  const at = (x, y) => [s + x * cos(tilt) - y * sin(tilt), z + x * sin(tilt) + y * cos(tilt)], h = long / 2, tall = long * 0.17;
  const outer = [at(-h, 0), at(0, -tall), at(h, 0), at(0, tall)], k = 0.68;
  for (const l of fine ? [-0.18, 0.18] : [0]) b.cut("iron", "l", [l - 0.05, l + 0.05], outer, { holes: fine ? [[at(-h * k, 0), at(-0.18, -tall * k), at(-0.18, tall * k)], [at(h * k, 0), at(0.18, tall * k), at(0.18, -tall * k)]] : [] });
  for (const x of [-h * 0.97, h * 0.97]) { const [u, v] = at(x, 0); b.rod("steel", [u, 0, v], [u + x * 0.02, 0, z - long * 0.75], 0.075, 0.075, 6); }
  b.rod("iron", [s, -0.6, z], [s, 0.6, z], 0.16, 0.16, 8);
}
// Lights that hang at a rail, for the evening.
export function lantern(b, s, l, z, paint = "lit") {
  b.turned("iron", [s, l, z], [s, l, z + 0.36], [[0, 0.1], [0.1, 0.1], [0.12, 0.02], [0.86, 0.02], [0.88, 0.1], [1, 0.03]], 6);
  toned(b, 0.8, () => b.turned(paint, [s, l, z + 0.05], [s, l, z + 0.31], [[0, 0.065], [1, 0.065]], 6));
}
export { rect };
