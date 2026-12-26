import { piece, without } from "../power/powerWalls.js";
import { shop } from "../machinery/workshop.js";
// Joinery of the Hotel Denny: panelled walls, doors, plaster, cornices, rails and posts.
// put(x, y, z) makes a point of the house from x along a wall, y out of it and z up.
export { piece, without };
export const { PI, cos, sin, abs, min, max, hypot, round, sqrt } = Math;
export const lining = () => { const b = shop(); b.open = 5; return b; };
export const WOOD = "oak", DARK = 0.62, PALE = 1.12; // the panelling, and the same in the shade of its varnish

// A wall from a to b with the room on its left.
export function side(a, b) {
  const long = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  return { a, b, long, put: (x, y, z) => [a[0] + d[0] * x - d[1] * y, a[1] + d[1] * x + d[0] * y, z] };
}
export function toned(b, tone, draw) {
  const was = b.shade;
  b.shade = tone;
  draw();
  b.shade = was;
}
// A panel that stands off its ground, its edges falling back.
export function raised(b, put, [x0, x1], [z0, z1], { y = 0.02, high = 0.018, edge = 0.03, paint = WOOD } = {}) {
  const e = min(edge, (x1 - x0) * 0.35, (z1 - z0) * 0.35), o = [put(x0, y, z0), put(x1, y, z0), put(x1, y, z1), put(x0, y, z1)];
  const i = [put(x0 + e, y + high, z0 + e), put(x1 - e, y + high, z0 + e), put(x1 - e, y + high, z1 - e), put(x0 + e, y + high, z1 - e)];
  b.face(paint, ...i);
  for (let k = 0; k < 4; k++) b.face(paint, o[k], o[(k + 1) % 4], i[(k + 1) % 4], i[k]);
}
// Panelling between two heights: a skirting, a row of tall panels, two rows of small squares
// under the cap, as on the feet of the columns.
export function panelled(b, put, [x0, x1], [z0, z1], { paint = WOOD, tone = 0.8, wide = 0.5, squares = 2, skirt = 0.2, rows = 1, y = 0, cap = 0.07 } = {}) {
  if (x1 - x0 < 0.02) return;
  toned(b, tone * 0.8, () => piece(b, paint, put, [x0, x1], [y, y + 0.02], [z0, z1], 1 + 2));
  toned(b, tone, () => {
    if (skirt) piece(b, paint, put, [x0, x1], [y, y + 0.055], [z0, z0 + skirt]);
    if (cap) { piece(b, paint, put, [x0, x1], [y, y + 0.075], [z1 - cap * 0.55, z1]); piece(b, paint, put, [x0, x1], [y, y + 0.05], [z1 - cap, z1 - cap * 0.55]); }
    const n = max(1, round((x1 - x0) / wide)), w = (x1 - x0) / n, small = 0.085, band = squares * small, top = z1 - cap - band - (squares ? 0.05 : 0.03), low = z0 + skirt;
    if (squares && top > low + 0.1) {
      piece(b, paint, put, [x0, x1], [y, y + 0.04], [top, top + 0.03]);
      const m = max(1, round((x1 - x0) / small)), s = (x1 - x0) / m;
      for (let i = 0; i < m; i++) for (let j = 0; j < squares; j++) raised(b, put, [x0 + i * s + s * 0.16, x0 + (i + 1) * s - s * 0.16], [top + 0.04 + (j + 0.14) * small, top + 0.04 + (j + 0.86) * small], { y: y + 0.02, high: 0.014, edge: 0.014, paint });
    }
    for (let i = 0; i <= n; i++) { const c = x0 + i * w; piece(b, paint, put, [max(x0, c - 0.035), min(x1, c + 0.035)], [y, y + 0.036], [low, top]); }
    const high = (top - low) / rows;
    for (let j = 0; j < rows; j++) {
      if (j) piece(b, paint, put, [x0, x1], [y, y + 0.036], [low + j * high - 0.03, low + j * high + 0.03]);
      for (let i = 0; i < n; i++) if (w > 0.16 && high > 0.16) raised(b, put, [x0 + i * w + 0.06, x0 + (i + 1) * w - 0.06], [low + j * high + 0.05, low + (j + 1) * high - 0.05], { y: y + 0.02, paint });
    }
  });
}
// Doors with panels, in their casing. x0 and x1 are the opening.
export function door(b, put, [x0, x1], [z0, z1], { leaves = 2, tone = 0.72, y = -0.05, rows = [0.3, 0.42, 0.28], casing = 0.14, cap = true } = {}) {
  toned(b, tone, () => {
    const w = (x1 - x0) / leaves;
    for (let k = 0; k < leaves; k++) leaf(b, (x, d, z) => put(x0 + k * w + x, y + d, z), w, [z0, z1], { rows, knob: k ? 0.08 : w - 0.08 });
    if (casing) frame(b, put, [x0, x1], [z0, z1], casing, cap);
    shut(b, put, [x0, x1], [z0, z1]);
  });
}
// What closes an opening behind its door, for the rooms beyond are not built.
export function shut(b, put, x, z) {
  piece(b, "walnut", put, x, [-0.21, -0.2], z);
  piece(b, WOOD, put, x, [-0.2, 0.01], [z[0] - 0.02, z[0] + 0.008]);
}
export function leaf(b, put, wide, [z0, z1], { rows = [0.3, 0.42, 0.28], glass = false, knob } = {}) {
  piece(b, WOOD, put, [0.004, wide - 0.004], [-0.025, 0.012], [z0 + 0.01, glass ? z0 + (z1 - z0) * glass : z1]);
  for (const way of [1, -1]) {
    const face = (x, d, z) => put(x, way > 0 ? d : -0.013 - d, z), stile = 0.11;
    for (const q of [[0.004, stile], [wide - stile, wide - 0.004]]) piece(b, WOOD, face, q, [0, 0.03], [z0 + 0.01, z1]);
    let z = z0 + 0.01;
    rows.forEach((share, i) => {
      const top = z + (z1 - z0) * share, open = glass && i === rows.length - 1;
      piece(b, WOOD, face, [stile, wide - stile], [0, 0.03], [z, z + (i ? 0.07 : 0.16)]);
      if (!open) for (const [a, c] of [[stile, wide / 2 - 0.02], [wide / 2 + 0.02, wide - stile]]) raised(b, face, [a + 0.02, c - 0.02], [z + (i ? 0.09 : 0.18), top - 0.02], { y: 0.012, high: 0.016 });
      if (!open) piece(b, WOOD, face, [wide / 2 - 0.03, wide / 2 + 0.03], [0, 0.03], [z, top]);
      z = top;
    });
    piece(b, WOOD, face, [stile, wide - stile], [0, 0.03], [z1 - 0.12, z1]);
    if (knob !== undefined) { b.ball("brass", face(knob, 0.075, z0 + 0.98), 0.03, 6); piece(b, "brass", face, [knob - 0.025, knob + 0.025], [0.03, 0.04], [z0 + 0.86, z0 + 1.08]); }
  }
}
export function frame(b, put, [x0, x1], [z0, z1], wide = 0.14, cap = true, foot = false, deep = 0.2) {
  for (const [a, c] of [[x0 - wide, x0], [x1, x1 + wide]]) { piece(b, WOOD, put, [a, c], [0, 0.05], [z0, z1 + wide]); piece(b, WOOD, put, [a + 0.03, c - 0.03], [0.05, 0.064], [z0 + 0.2, z1]); }
  piece(b, WOOD, put, [x0, x1], [0, 0.05], [z1, z1 + wide]);
  if (cap) { piece(b, WOOD, put, [x0 - wide - 0.04, x1 + wide + 0.04], [0, 0.1], [z1 + wide, z1 + wide + 0.045]); piece(b, WOOD, put, [x0 - wide - 0.02, x1 + wide + 0.02], [0, 0.07], [z1 + wide + 0.045, z1 + wide + 0.075]); }
  if (foot) piece(b, WOOD, put, [x0 - wide - 0.03, x1 + wide + 0.03], [0, 0.11], [z0 - 0.05, z0]);
  // The sides of the opening.
  piece(b, WOOD, put, [x0 - 0.01, x0 + 0.012], [-deep, 0], [z0, z1]);
  piece(b, WOOD, put, [x1 - 0.012, x1 + 0.01], [-deep, 0], [z0, z1]);
  piece(b, WOOD, put, [x0, x1], [-deep, 0], [z1 - 0.012, z1 + 0.01]);
}
// Plaster with openings [x0, x1, z0, z1] left free.
export function plaster(b, put, [x0, x1], [z0, z1], cuts = [], paint = "lime", y = 0) {
  for (const [a, c, e, f] of without([x0, x1, z0, z1], cuts)) b.face(paint, put(a, y, e), put(c, y, e), put(c, y, f), put(a, y, f));
}
// A cornice under a ceiling, in steps, along a wall.
const STEPS = [[0.055, 0.42, 0.36], [0.035, 0.36, 0.24], [0.1, 0.24, 0.17], [0.16, 0.17, 0.08], [0.24, 0.08, 0]];
// Round a corner that stands out it goes on by a share of its depth, at the start and at the end.
export function cornice(b, put, [x0, x1], z, paint = "cream", [start, end] = [0, 0]) {
  for (const [out, low, high] of STEPS) piece(b, paint, put, [x0 - out * start, x1 + out * end], [0, out], [z - low, z - high], 1 + 4 + 8 + 32);
}
// A beam in steps, wider toward the ceiling, from a to b.
export function girder(b, a, e, low, z, paint = "cream") {
  const { put, long } = side(a, e), h = z - low;
  for (const [half, from, to] of [[0.17, 0, 0.18], [0.21, 0.18, 0.26], [0.19, 0.26, 0.56], [0.25, 0.56, 0.68], [0.32, 0.68, 0.84], [0.4, 0.84, 1]]) piece(b, paint, put, [0, long], [-half, half], [low + h * from, low + h * to], 1 + 2 + 32);
}
// A rail between two points that lie at the foot of its balusters.
export function balustrade(b, p, q, { high = 0.84, foot = 0.1, every = 0.115, tone = 0.72, ends = 0.05 } = {}) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], flat = hypot(d[0], d[1]), u = [d[0] / flat, d[1] / flat], k = d[2] / flat;
  const put = (x, y, z) => [p[0] + u[0] * x - u[1] * y, p[1] + u[1] * x + u[0] * y, p[2] + k * x + z];
  toned(b, tone, () => {
    piece(b, WOOD, put, [0, flat], [-0.045, 0.045], [high - 0.03, high + 0.025]);
    piece(b, WOOD, put, [0, flat], [-0.03, 0.03], [high - 0.07, high - 0.03]);
    piece(b, WOOD, put, [0, flat], [-0.035, 0.035], [foot - 0.05, foot]);
    const n = max(1, round((flat - 2 * ends) / every));
    for (let i = 0; i <= n; i++) {
      const x = ends + ((flat - 2 * ends) * i) / n, a = put(x, 0, foot), c = put(x, 0, high - 0.07);
      b.turned(WOOD, a, c, [[0, 0.019], [0.14, 0.019], [0.16, 0.012], [0.24, 0.021], [0.5, 0.012], [0.76, 0.021], [0.84, 0.012], [0.86, 0.019], [1, 0.019]], 5);
    }
  });
}
// A post with a ball on its cap. tip is the height of the whole.
export function newel(b, [x, y], z0, tip, half = 0.06, tone = 0.72, ball = 0.055) {
  toned(b, tone, () => {
    const top = tip - ball * 2 - 0.05;
    b.block(WOOD, [x - half, x + half], [y - half, y + half], [z0, top], 0.008);
    b.block(WOOD, [x - half - 0.022, x + half + 0.022], [y - half - 0.022, y + half + 0.022], [top, top + 0.035], 0.008);
    b.turned(WOOD, [x, y, top + 0.035], [x, y, top + 0.06], [[0, half * 0.8], [1, ball * 0.5]], 10);
    b.ball(WOOD, [x, y, tip - ball], ball, 8);
  });
}
