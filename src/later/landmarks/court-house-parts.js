// The orders of the King County Court House: Ionic columns and pilasters, the entablature that
// runs round it, its pediments, its balustrades, the hoods over its windows, the clocks and the
// Justice on top. Their shapes are read off the photograph in the Museum of History and Industry
// (imlsmohai 5859), which is some 10 cm to the pixel. What is smaller than that is a guess.
import { corners } from "./public-parts.js";

const { PI, atan2, cos, hypot, max, sin } = Math;
export const STONE = "canvas", PLAIN = "plain/" + STONE;
const TAU = 2 * PI;

// A ring on a wall round the point (x, y) of its frame p, standing out by so much, with its
// inner edge running back to the wall. turn and share make it a part of a circle.
export function hoop(kit, p, x, y, r0, r1, out, { n = 16, skin = PLAIN, from = 0, share = 1 } = {}) {
  const at = (i, r, o) => { const w = from + (i * TAU * share) / n; return p(x + r * cos(w), y + r * sin(w), o); };
  for (let i = 0; i < n; i++) {
    kit.quad(at(i, r0, out), at(i, r1, out), at(i + 1, r1, out), at(i + 1, r0, out), skin);
    kit.quad(at(i, r1, out), at(i, r1, 0), at(i + 1, r1, 0), at(i + 1, r1, out), skin);
    kit.quad(at(i, r0, 0), at(i, r0, out), at(i + 1, r0, out), at(i + 1, r0, 0), skin);
  }
}
// A pane of glass from x0 to x1 and y0 to y1. A round window has one behind its ring.
export const glazed = (kit, p, x0, x1, y0, y1, out) => kit.quad(p(x0, y0, out), p(x1, y0, out), p(x1, y1, out), p(x0, y1, out), "glass/black", x1 - x0, y1 - y0);
export const disc = (kit, p, x, y, r, out, skin, n = 16) => kit.plane(Array.from({ length: n }, (_, i) => p(x + r * cos((i * TAU) / n), y + r * sin((i * TAU) / n), out)), skin);
// A scroll of a capital: a drum whose axis lies along the direction w, with a button on either face.
function scroll(kit, [u, v], z, r, half, w, skin) {
  const d = [cos(w), sin(w)], n = 8, at = (i, o, q = r) => [u + d[0] * o - d[1] * q * cos((i * TAU) / n), v + d[1] * o + d[0] * q * cos((i * TAU) / n), z + q * sin((i * TAU) / n)];
  for (let i = 0; i < n; i++) kit.quad(at(i, -half), at(i, half), at(i + 1, half), at(i + 1, -half), skin);
  for (const s of [-1, 1]) for (const [q, o] of [[r, half], [r * 0.4, half * 1.35]]) { const face = Array.from({ length: n }, (_, i) => at(i, s * o, q)); kit.plane(s > 0 ? face : face.reverse(), skin); }
}

// An Ionic column from z0 to z1, r at its foot. From near it has its rounded base, the swelling of
// its shaft, and a capital with a scroll at each corner.
export function column(kit, at, z0, z1, r, { skin = PLAIN, sides = 14 } = {}) {
  const [u, v] = at, slab = (h0, h1, k, under = false) => kit.box([u - r * k, v - r * k, h0], [u + r * k, v + r * k, h1], skin, { under }), cap = z1 - r * 0.22, neck = z1 - r * 0.95, foot = z0 + r * 0.72;
  slab(z0, z0 + r * 0.28, 1.38);
  kit.lathe(at, [[r * 1.02, foot], [r, z0 + (z1 - z0) * 0.34], [r * 0.85, neck]], { sides, skin });
  slab(cap, z1, 1.2, true);
  kit.fine(() => {
    kit.lathe(at, [[r * 1.34, z0 + r * 0.28], [r * 1.36, z0 + r * 0.42], [r * 1.12, z0 + r * 0.5], [r * 1.2, z0 + r * 0.62], [r * 1.02, foot]], { sides, skin });
    kit.lathe(at, [[r * 0.85, neck], [r * 0.94, neck + r * 0.06], [r * 0.87, neck + r * 0.13], [r * 1.12, cap]], { sides, skin });
    for (let i = 0; i < 4; i++) { const w = PI / 4 + (i * PI) / 2; scroll(kit, [u + cos(w) * r * 1.22, v + sin(w) * r * 1.22], cap - r * 0.3, r * 0.36, r * 0.17, w + PI / 2, skin); }
  });
}
// A pilaster of the same order on a wall, its middle at x.
export function pilaster(kit, p, x, half, y0, y1, out = 0.2, scrolls = true) {
  kit.bar(p, x - half, x + half, y0 + 0.36, y1 - 0.5, out, PLAIN, { top: false, under: false });
  for (const [low, high, w, o, how] of [[y0, y0 + 0.2, 0.12, 0.13, { under: false }], [y0 + 0.2, y0 + 0.36, 0.06, 0.07, { under: false }], [y1 - 0.62, y1 - 0.55, 0.05, 0.05], [y1 - 0.13, y1, 0.17, 0.16, { top: false }]]) kit.bar(p, x - half - w, x + half + w, low, high, out + o, PLAIN, how);
  kit.bar(p, x - half - 0.04, x + half + 0.04, y1 - 0.5, y1 - 0.13, out + 0.05, PLAIN, { top: false, under: false });
  if (scrolls) for (const s of [-1, 1]) {
    const m = x + s * (half + 0.02), y = y1 - 0.3, n = 8, at = (i) => p(m + 0.18 * cos((i * TAU) / n), y + 0.18 * sin((i * TAU) / n), out + 0.15), rim = (i) => p(m + 0.18 * cos((i * TAU) / n), y + 0.18 * sin((i * TAU) / n), 0);
    for (let i = 0; i < n; i++) kit.quad(rim(i), rim(i + 1), at(i + 1), at(i), PLAIN);
    disc(kit, p, m, y, 0.18, out + 0.15, PLAIN, n), disc(kit, p, m, y, 0.07, out + 0.19, PLAIN, 6);
  }
}

// The entablature round a path, 2.05 m high from z on: the architrave in two steps, a frieze, a row
// of dentils, blocks under the eave, and the eave itself.
export function entablature(kit, path, z, { closed = true, every = 0.66 } = {}) {
  const band = (a, b, out, how = {}) => kit.band(path, z + a, z + b, out, PLAIN, { closed, ...how });
  band(0, 0.52, 0.22, { top: false });
  band(1.7, 2.05, 0.8);
  kit.fine(() => {
    band(0.26, 0.52, 0.27, { top: false }), band(0.52, 0.62, 0.38), band(0.62, 1.2, 0.2, { top: false, under: false });
    band(1.2, 1.27, 0.28), band(1.27, 1.46, 0.26, { top: false, under: false }), band(1.46, 1.54, 0.44, { top: false }), band(1.54, 1.72, 0.4, { top: false, under: false }), band(1.92, 2.09, 0.9);
    const n = path.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = path[i], b = path[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, z), m = max(1, Math.round(l / every)), t = max(2, Math.round(l / 0.36));
      for (let k = 0; k < t; k++) { const x = ((k + 0.5) * l) / t; kit.bar(p, x - 0.085, x + 0.085, 1.27, 1.46, 0.38, PLAIN, { top: false }); }
      for (let k = 0; k < m; k++) { const x = ((k + 0.5) * l) / m; kit.bar(p, x - 0.12, x + 0.12, 1.55, 1.7, 0.74, PLAIN, { top: false }); }
    }
  });
}
// A piece of roof, face up whichever way its points run.
export function slope(kit, points, skin = "slateroof/slateroof") {
  const area = points.reduce((sum, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return sum + x * v - u * y; }, 0);
  kit.plane(area < 0 ? [...points].reverse() : points, skin);
}
// A gable over the wall from a to b, whose eave lies at z and stands out by over. The slanting
// eave has the blocks and the dentils of the level one. back is how far its roof runs into the house.
export function pediment(kit, a, b, z, rise, back, { over = 0.8, dentils = true } = {}) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, z), top = (x) => rise * (1 - Math.abs((2 * x - l) / (l + 2 * over))), tilt = atan2(rise, l / 2 + over), long = hypot(rise, l / 2 + over);
  kit.plane([p(0, 0, 0.04), p(l, 0, 0.04), p(l, top(l), 0.04), p(l / 2, rise, 0.04), p(0, top(0), 0.04)], PLAIN);
  for (const x of [-over, l + over]) slope(kit, [p(x, 0, over), p(l / 2, rise, over), p(l / 2, rise, -back), p(x, 0, -back)]);
  kit.plane([p(l + over, 0, -back), p(-over, 0, -back), p(l / 2, rise, -back)], "slateroof/slateroof");
  for (const s of [-1, 1]) {
    // Along the slope from its foot, or from the top, and square to it.
    const q = (x, y, o) => (s < 0 ? p(-over + x * cos(tilt) - y * sin(tilt), x * sin(tilt) + y * cos(tilt), o) : p(l / 2 + x * cos(tilt) + y * sin(tilt), rise - x * sin(tilt) + y * cos(tilt), o));
    const along = (x0, x1) => (s < 0 ? [x0, x1] : [long - x1, long - x0]);
    kit.bar(q, 0, long, -0.34, 0.03, over, PLAIN, { ends: false });
    kit.fine(() => {
      kit.bar(q, ...along(0.5, long - 0.1), -0.13, 0.07, over + 0.1, PLAIN, { ends: false });
      kit.bar(q, ...along(1.3, long - 0.1), -0.62, -0.34, 0.42, PLAIN, { ends: false, top: false });
      const m = Math.floor((long - 1.9) / 0.62);
      for (let k = 0; k <= m; k++) { const x = along(1.6 + k * 0.62, 1.84 + k * 0.62); kit.bar(q, ...x, -0.5, -0.34, 0.72, PLAIN, { top: false }); }
      if (!dentils) return;
      kit.bar(q, ...along(1.9, long - 0.3), -0.84, -0.62, 0.2, PLAIN, { ends: false, top: false });
      const t = Math.floor((long - 2.6) / 0.31);
      for (let k = 0; k <= t; k++) { const x = along(2.1 + k * 0.31, 2.27 + k * 0.31); kit.bar(q, ...x, -0.82, -0.65, 0.3, PLAIN, { top: false }); }
    });
  }
  return { p, l, top };
}
// Balusters of stone between two rails, from a to b on the floor z.
export function balustrade(kit, a, b, z, high = 1, every = 0.32) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / every)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], h = high - 0.34;
  for (const [y, wide, thick] of [[0.08, 0.34, 0.16], [high - 0.09, 0.38, 0.18]]) kit.beam([...a, z + y], [...b, z + y], wide, thick, PLAIN);
  for (let i = 0; i < n; i++) kit.lathe(at((i + 0.5) / n), [[0.1, 0.16], [0.055, 0.16 + h * 0.12], [0.12, 0.16 + h * 0.38], [0.05, 0.16 + h * 0.8], [0.1, 0.16 + h]].map(([r, y]) => [r, z + y]), { sides: 5, skin: PLAIN });
}
// A pedestal that carries columns, at the height of the balustrade beside it.
export function pedestal(kit, [l, f, r, b], z0, z1) {
  kit.box([l, f, z0], [r, b, z1], PLAIN);
  kit.fine(() => { const path = corners([l, f, r, b]); kit.band(path, z0, z0 + 0.16, 0.07, PLAIN); kit.band(path, z1 - 0.18, z1 + 0.02, 0.12, PLAIN); });
}
// What frames the windows of the two floors in one bay, x its middle and half the width of its
// windows: strips with their caps, a shelf under the upper ones, a cornice over the lower, a hood
// on top. low and up are [sill, head] of either.
// The back goes without the strips, for no picture shows it.
export function framed(kit, p, x, half, low, up, strips = true) {
  const far = half + 0.58, y = up[1] + 0.16, bar = (a, b, y0, y1, out, how) => kit.bar(p, a, b, y0, y1, out, PLAIN, how);
  if (strips) for (const s of [-1, 1]) for (const [y0, y1] of [low, [up[0], y]]) {
    const m = x + s * (half + 0.32);
    for (const d of [-0.12, 0.12]) bar(m + d - 0.075, m + d + 0.075, y0, y1, 0.09, { top: false, under: false });
    bar(m - 0.22, m + 0.22, y1 - 0.13, y1, 0.13, { top: false }), bar(m - 0.22, m + 0.22, y0, y0 + 0.13, 0.13, { under: false });
  }
  bar(x - far, x + far, up[0] - 0.12, up[0], 0.24), bar(x - far + 0.05, x + far - 0.05, up[0] - 0.3, up[0] - 0.12, 0.15, { top: false });
  bar(x - far, x + far, low[1] + 0.3, low[1] + 0.42, 0.26), bar(x - far + 0.05, x + far - 0.05, low[1] + 0.1, low[1] + 0.3, 0.13, { top: false });
  // The hood is a flat arch over a level moulding.
  bar(x - far, x + far, y, y + 0.1, 0.2);
  const n = 8, rise = 0.6, at = (i, d, out) => { const t = (2 * i) / n - 1; return p(x + t * (far + d * 0.4), y + 0.1 + rise * (1 - t * t) + d, out); };
  for (let i = 0; i < n; i++) {
    kit.quad(at(i, 0, 0.26), at(i + 1, 0, 0.26), at(i + 1, 0.16, 0.26), at(i, 0.16, 0.26), PLAIN);
    kit.quad(at(i, 0.16, 0.26), at(i + 1, 0.16, 0.26), at(i + 1, 0.16, 0), at(i, 0.16, 0), PLAIN);
    kit.quad(at(i, 0, 0), at(i + 1, 0, 0), at(i + 1, 0, 0.26), at(i, 0, 0.26), PLAIN);
  }
  for (const [i, s] of [[0, 1], [n, -1]]) { const q = [at(i, 0, 0), at(i, 0, 0.26), at(i, 0.16, 0.26), at(i, 0.16, 0)]; kit.quad(...(s > 0 ? q : q.reverse()), PLAIN); }
}

// The face of a clock with Roman figures, r its radius, the middle at p(0, 0). hour is what it shows.
const FIGURES = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
export function face(kit, p, r, hour) {
  const pale = "plain/white", ink = "plain/black", at = (w, s, x = 0, o = 0.03) => p(sin(w) * s + cos(w) * x, cos(w) * s - sin(w) * x, o);
  disc(kit, p, 0, 0, r * 1.02, 0.02, pale, 24);
  kit.fine(() => {
    hoop(kit, p, 0, 0, r, r * 1.13, 0.14, { n: 24, skin: PLAIN });
    // A stroke across the ring from (x0, s0) to (x1, s1), as wide as w.
    const stroke = (turn, x0, s0, x1, s1, w, o = 0.03) => kit.quad(at(turn, s1, x1 - w, o), at(turn, s1, x1 + w, o), at(turn, s0, x0 + w, o), at(turn, s0, x0 - w, o), ink);
    const [low, high] = [r * 0.63, r * 0.85];
    FIGURES.forEach((name, i) => {
      const wide = { I: 0.055, V: 0.12, X: 0.12 }, whole = [...name].reduce((s, c) => s + wide[c], 0) * r, turn = (i * TAU) / 12;
      let x = -whole / 2;
      for (const c of name) {
        const w = wide[c] * r, a = x + w * 0.14, b = x + w * 0.86, m = x + w / 2;
        if (c === "I") stroke(turn, m, high, m, low, r * 0.014);
        else if (c === "V") stroke(turn, a, high, m, low, r * 0.015), stroke(turn, b, high, m, low, r * 0.007);
        else stroke(turn, a, high, b, low, r * 0.015), stroke(turn, b, high, a, low, r * 0.007);
        x += w;
      }
    });
    for (let i = 0; i < 60; i++) stroke((i * TAU) / 60, 0, r * 0.95, 0, r * (i % 5 ? 0.92 : 0.89), r * (i % 5 ? 0.006 : 0.012));
    for (const [turn, long, w] of [[(hour * TAU) / 12, 0.52, 0.045], [(hour % 1) * TAU, 0.82, 0.03]]) kit.plane([at(turn, -r * 0.16, -r * w, 0.06), at(turn, r * long * 0.75, -r * w, 0.06), at(turn, r * long, 0, 0.06), at(turn, r * long * 0.75, r * w, 0.06), at(turn, -r * 0.16, r * w, 0.06)].reverse(), ink);
    disc(kit, p, 0, 0, r * 0.07, 0.07, ink, 10);
  });
}

// Justice, twelve feet of copper after West Shore. The photographs show one arm stretched out and
// up. That it holds the scales is in the engraving, the sword is a guess. way is where she looks.
export function justice(kit, [u, v], z, way) {
  const s = [-way[1], way[0]], skin = "plain/brown", at = (x, y, h) => [u + s[0] * x + way[0] * y, v + s[1] * x + way[1] * y, z + h], ball = (p, r) => kit.lathe(p, [[0, p[2] - r], [r * 0.8, p[2] - r * 0.6], [r, p[2]], [r * 0.75, p[2] + r * 0.65], [0, p[2] + r]], { sides: 8, skin });
  kit.lathe([u, v], [[0.62, z], [0.56, z + 0.5], [0.4, z + 1.35], [0.34, z + 1.95], [0.27, z + 2.2], [0.36, z + 2.6], [0.34, z + 2.95], [0.12, z + 3.1], [0.1, z + 3.22]], { sides: 10, skin });
  kit.fine(() => {
    // Folds of the robe, the head with its knot of hair, and a mantle over one shoulder.
    for (let i = 0; i < 9; i++) { const w = (i * TAU) / 9; kit.beam([u + 0.62 * cos(w), v + 0.62 * sin(w), z], [u + 0.31 * cos(w + 0.1), v + 0.31 * sin(w + 0.1), z + 2.1], 0.09, 0.09, skin, { ends: false }); }
    ball(at(0, 0.03, 3.4), 0.2), ball(at(0, -0.17, 3.47), 0.1);
    kit.beam(at(-0.3, 0.12, 2.9), at(0.32, 0.2, 1.7), 0.16, 0.1, skin);
    // The arm with the scales.
    kit.beam(at(0.28, 0, 2.86), at(0.78, 0.08, 2.95), 0.17, 0.17, skin), kit.beam(at(0.76, 0.08, 2.94), at(1.2, 0.14, 3.3), 0.13, 0.13, skin);
    const hand = 3.3;
    kit.beam(at(1.2, -0.26, hand), at(1.2, 0.54, hand), 0.035, 0.05, skin);
    for (const y of [-0.24, 0.52]) { for (const x of [-0.12, 0.12]) kit.beam(at(1.2, y, hand), at(1.2 + x, y, hand - 0.6), 0.015, 0.015, skin, { ends: false }); const [a, b] = at(1.2, y, 0); kit.lathe([a, b], [[0.02, z + hand - 0.68], [0.15, z + hand - 0.6]], { sides: 8, skin }); }
    // The other hangs down and rests on the sword.
    kit.beam(at(-0.3, 0, 2.86), at(-0.5, 0.06, 2.3), 0.16, 0.16, skin), kit.beam(at(-0.5, 0.06, 2.32), at(-0.44, 0.34, 1.86), 0.12, 0.12, skin);
    kit.beam(at(-0.44, 0.36, 2), at(-0.5, 0.46, 0.05), 0.07, 0.025, skin), kit.beam(at(-0.6, 0.36, 1.84), at(-0.28, 0.36, 1.84), 0.05, 0.05, skin);
  });
}
