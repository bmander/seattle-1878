// The electric cars of 1889 to 1893, one drawing for the fleet, seen from afar, and for
// src/streetcars/electricModel.js, which one boards. The first cars follow a photograph
// of No. 8 (MOHAI imlsmohai 2866), the later ones two of the Consolidated company (UW
// seattle 64 and 882). Metres by eye: a man is 1.75 m, the rails are 1.07 m apart.
//
// open: the windows are holes, for one who goes inside. bare: without what moves, that is
// the wheels, the pole and its rope, the handles, and without the headlamp.
import { randomSeries } from "../../evening.js";
import { arched, rect } from "../../machinery/workshop.js";
import { both, mix, post, rope, spar, toned } from "./kit.js";
import { wheel } from "./rolling.js";

const { PI, abs, cos, max, min, sin } = Math;
const order = (a, b) => (a < b ? [a, b] : [b, a]);

// Where things are, for the drawing, the model and the machine that carries the pole.
export function lines(o) {
  const h = o.long / 2, half = o.body / 2, w = o.wide / 2, z = o.floor, top = z + o.wall, deck = o.monitor ? 0.3 : 0;
  const rise = o.vestibule ? 0.17 : 0.27, m = w * 0.5, ms = o.vestibule ? half + 0.62 : half - 0.05;
  return {
    h, half, w, z, top, rise, m, ms, r: o.r ?? 0.38, gauge: o.gauge ?? 0.53,
    rocker: [z - 0.27, z + 0.24], panel: [z + 0.24, z + 0.7], sill: z + 0.77, head: top - (o.vestibule ? 0.28 : 0.3),
    platform: z - (o.vestibule ? 0 : 0.1), dash: h - 0.1, // the inner face of the dash
    crown: top + rise * 0.82 + deck, // of the deck roof
    // The foot of the trolley pole and its length. Twelve feet was common.
    base: [0, 0, top + rise * 0.82 + deck + (o.vestibule ? 0.3 : 0.42)], pole: 3.66,
  };
}
// Height of the roof at a place on it.
export function roofAt(o, s, l) {
  const { h, half, w, top, rise } = lines(o), over = max(0, (abs(s) - half) / (h - half));
  const x = min(1, abs(l) / (w + 0.1));
  return top + rise * (1 - x ** 2.3) - (o.vestibule ? 0.11 * over ** 3 * (1 - x) : 0.13 * over ** 2.2 + 0.05 * over * (1 - x));
}

function truck(b, o, fine) {
  const { r, gauge: g } = lines(o), a = o.base / 2, sill = o.floor - 0.27;
  for (const side of both) {
    const l = side * (g + 0.2), at = [l - 0.035, l + 0.035];
    if (!o.bare) for (const s of [-a, a]) wheel(b, s, side * g, r, side, fine, { arms: 8, wide: 0.08 });
    // One bar runs low from end to end, below the boxes, the other carries the springs.
    b.box("frame", [-a - 0.42, a + 0.42], at, [r + 0.12, r + 0.2]);
    if (fine) b.box("frame", [-a - 0.34, a + 0.34], at, [r - 0.24, r - 0.18]);
    for (const s of [-a, a]) {
      b.box("iron", [s - 0.09, s + 0.09], order(side * (g + 0.08), side * (g + 0.27)), [r - 0.1, r + 0.12]);
      if (!fine) continue;
      for (const x of both) b.box("frame", [s + x * 0.15 - 0.03, s + x * 0.15 + 0.03], at, [r - 0.2, r + 0.14]);
      // Coils between the truck and the sill of the car.
      for (const x of both) for (let i = 0; i < 2; i++) b.ring("iron", [s + x * 0.3, l, r + 0.22 + ((sill - r - 0.24) * (i + 0.5)) / 2], [0, 0, 1], 0.05, 0.02, 6, 3);
      b.rod("frame", [s - Math.sign(s) * 0.17, l, r + 0.12], [s - Math.sign(s) * 0.46, l, r - 0.2], 0.015, 0.015, 4);
      // The shoe and its hanger.
      const x = s - Math.sign(s) * (r + 0.04);
      b.box("cast", [x - 0.045, x + 0.045], order(side * (g - 0.05), side * (g + 0.05)), [r - 0.12, r + 0.12]);
      b.rod("iron", [x, side * g, r + 0.1], [x, side * g, r + 0.36], 0.012, 0.012, 4);
    }
    // A board before the wheels keeps off dogs and hats.
    b.box("frame", [-a - 0.46, -a - 0.42], order(0, side * (g + 0.24)), [0.1, 0.22]).box("frame", [a + 0.42, a + 0.46], order(0, side * (g + 0.24)), [0.1, 0.22]);
  }
  // A motor hangs on each axle, with its gears in a case beside it.
  for (const s of [-a, a]) {
    b.rod("iron", [s, -g - 0.2, r], [s, g + 0.2, r], 0.045, 0.045, 6);
    const x = s - Math.sign(s) * 0.36;
    if (o.motor) b.turned("cast", [x, -0.3, r + 0.02], [x, 0.34, r + 0.02], [[0, 0], [0, 0.2], [0.1, 0.25], [0.9, 0.25], [1, 0.2], [1, 0]], fine ? 12 : 7);
    if (o.motor && fine) b.box("cast", [min(x, s) - 0.1, max(x, s) + 0.1], [0.35, 0.45], [r - 0.2, r + 0.22]).box("cast", [x - 0.16, x + 0.16], [-0.28, 0.3], [r + 0.2, r + 0.31]);
  }
}

// The side of the closed part, both ways from the middle.
function side(b, o, way, fine, random) {
  const q = lines(o), { half, w, sill, head, top } = q, at = (x) => way * x, n = o.windows, d = o.body / n;
  const strip = (paint, tone, rows) => toned(b, tone, () => b.surface(paint, rows.map(([y, l]) => [-half, half].map((s) => [s, at(l), y]))));
  const curve = (y0, y1, from, to, bulge) => Array.from({ length: fine ? 5 : 2 }, (_, i, all) => { const k = i / (fine ? 4 : 1); return [mix(y0, y1, k), mix(from, to, k) + bulge * sin(PI * k)]; });
  // The cream board flares out to the belt, the dark panel stands almost upright.
  strip(o.rocker ?? "cream", 1, curve(...q.rocker, w - 0.17, w - 0.035, -0.022));
  strip(o.panel, 1, curve(...q.panel, w - 0.03, w, 0.012));
  b.box(o.paint, [-half, half], order(at(w - 0.05), at(w + 0.012)), [q.panel[1], sill]);
  b.box("frame", [-half, half], order(at(w - 0.05), at(w - 0.02)), [q.panel[0] - 0.012, q.panel[0] + 0.012]);
  if (fine && !o.plain) {
    // Gilt corners round the panels.
    for (const [a, c] of o.vestibule ? [[-half, half]] : [[-half, -half + 2 * d], [-half + 2 * d, half - 2 * d], [half - 2 * d, half]]) {
      const [y0, y1] = q.panel;
      for (const [s, k] of [[a + 0.07, 1], [c - 0.07, -1]]) for (const [y, v] of [[y0 + 0.07, 1], [y1 - 0.06, -1]]) {
        const l = at(w + 0.015), dot = (x, u) => b.face("gold", ...rect(...order(s + k * x, s + k * (x + u[0])), ...order(y, y + v * u[1])).map(([a, c]) => [a, l, c]));
        dot(0, [0.012, 0.15]), dot(0, [0.07, 0.012]), dot(0.035, [0.012, 0.07]);
      }
    }
  }
  const hole = (i) => { const a = -half + i * d + 0.045, c = a + d - 0.09; return o.arch ? arched(a, c, sill, head, o.arch, fine ? 8 : 4) : rect(a, c, sill, head); };
  if (fine) b.cut(o.paint, "l", order(at(w - 0.05), at(w)), rect(-half, half, sill, top), { holes: Array.from({ length: n }, (_, i) => hole(i)) });
  else {
    for (let i = 0; i <= n; i++) b.box(o.paint, [-half + i * d - 0.045, -half + i * d + 0.045], order(at(w - 0.05), at(w)), [sill, head]);
    b.box(o.paint, [-half, half], order(at(w - 0.05), at(w)), [head, top]);
  }
  if (!o.open) for (let i = 0; i < n; i++) {
    const lit = random() < (o.lit ?? 0.7);
    toned(b, lit ? 0.18 : 0.8, () => b.face(lit ? "lit" : "jacket", ...rect(-half + i * d, -half + (i + 1) * d, sill, head).map(([s, y]) => [s, at(w - 0.035), y])));
  }
  if (o.band) b.box(o.band, [-half, half], order(at(w - 0.02), at(w + 0.02)), [head + 0.05, top]);
  // Corner posts from the sill of the car up.
  for (const s of [-half, half]) b.box(o.paint, [s - 0.045, s + 0.045], order(at(w - 0.08), at(w + 0.008)), [q.panel[0], top]);
}

// The bulkhead between the closed part and a platform, with a door in the middle.
function bulkhead(b, o, way, fine) {
  const q = lines(o), { half, w, z, sill, head, top, rise } = q, s = way * half, high = head - 0.02, W = w - 0.06;
  const arc = Array.from({ length: 9 }, (_, i) => { const l = W * (1 - i / 4); return [l, roofAt(o, s, l) - 0.015]; });
  const low = (l, y) => [l, y];
  const glass = both.map((k) => { const [a, c] = order(k * 0.43, k * (w - 0.17)); return o.arch ? arched(a, c, sill, head - 0.06, o.arch * 0.8, fine ? 6 : 3) : rect(a, c, sill, head - 0.06); });
  if (fine) {
    b.cut(o.paint, "s", [s - 0.025, s + 0.025], [low(-W, sill - 0.05), low(-0.33, sill - 0.05), low(-0.33, high), low(0.33, high), low(0.33, sill - 0.05), low(W, sill - 0.05), ...arc], { holes: glass });
    for (const k of both) b.box(o.panel, [s - 0.025, s + 0.025], order(k * 0.33, k * (W - 0.02)), [z, sill - 0.05]);
    for (const k of both) b.box(o.paint, [s - 0.04, s + 0.04], order(k * 0.33, k * 0.39), [z, high]);
  } else b.box(o.paint, [s - 0.025, s + 0.025], [-W, W], [z, top + rise * 0.5]);
  if (o.open) return;
  for (const g of glass) toned(b, 0.18, () => b.face("lit", ...g.map(([l, y]) => [s + way * 0.03, l, y])));
  b.face("jacket", ...rect(-0.33, 0.33, z, high).map(([l, y]) => [s + way * 0.03, l, y]));
}

// The skin of the roof in strips, and the deck along its middle.
function roof(b, o, fine) {
  const q = lines(o), { h, half, w, m, ms, crown } = q, end = o.vestibule ? h + 0.06 : h + 0.12, W = w + 0.1, n = fine ? 6 : 3;
  // Rounded in plan where it runs out over the platforms.
  const wide = (s) => { const x = max(0, (abs(s) - half) / (end - half)); return W * (1 - (o.vestibule ? 0.13 * x ** 9 : 0.2 * x ** 6)); };
  const row = (s, l0, l1) => Array.from({ length: n + 1 }, (_, j) => { const u = mix(l0, l1, j / n), l = u * wide(s); return [s, l, roofAt(o, s, u * W)]; });
  const span = (a, c, k) => Array.from({ length: k + 1 }, (_, i) => mix(a, c, i / k));
  const skin = (list, l0, l1) => toned(b, 0.92, () => b.surface(o.roof, list.map((s) => row(s, l0, l1))));
  const e = m / W, outer = fine ? 7 : 4;
  for (const way of both) {
    skin(span(way * half, way * end, outer), -1, -e), skin(span(way * half, way * end, outer), e, 1);
    skin(o.monitor && ms < half ? [way * ms, ...span(way * half, way * end, outer)] : span(way * (o.monitor ? ms : half), way * end, outer), -e, e);
  }
  skin([-half, half], -1, -e), skin([-half, half], e, 1);
  if (!o.monitor) skin([-half, half], -e, e);
  // The edge: a board along the sides, thin iron round the hoods.
  if (fine) for (const way of both) {
    const list = [...span(half, end, 6).map((s) => row(way * s, 1, 1)[0]), ...span(1, -1, 8).slice(1, -1).map((u) => { const l = u * wide(end); return [way * (end + 0.05 * (1 - u * u)), l, roofAt(o, way * h, u * W)]; }), ...span(end, half, 6).map((s) => row(way * s, -1, -1)[0])];
    b.pipe(o.vestibule ? o.band : "iron", list, o.vestibule ? 0.03 : 0.013, { n: 4, bend: 0 });
  }
  for (const side of both) b.box(o.paint, [-half - 0.04, half + 0.04], order(side * (w - 0.02), side * (w + 0.09)), [q.top - 0.035, q.top + 0.012]);
  if (!o.monitor) return;
  const foot = roofAt(o, 0, m) - 0.02, k = o.panes ?? 6, l = 2 * ms / k;
  for (const side of both) {
    b.box(o.paint, [-ms, ms], order(side * (m - 0.03), side * m), [foot, foot + 0.07]).box(o.paint, [-ms, ms], order(side * (m - 0.03), side * m), [crown - 0.07, crown]);
    for (let i = 0; i <= k; i++) b.box(o.paint, [-ms + i * l - 0.03, -ms + i * l + 0.03], order(side * (m - 0.03), side * m), [foot, crown]);
    toned(b, 0.8, () => b.face("jacket", ...rect(-ms, ms, foot, crown).map(([s, y]) => [s, side * (m - 0.02), y])));
  }
  for (const way of both) {
    const s = way * ms;
    toned(b, 0.8, () => b.face("jacket", ...rect(-m, m, foot, crown).map(([x, y]) => [s, x, y])));
    for (const y of [foot + 0.05, crown - 0.03]) b.box(o.paint, [s - 0.02, s + 0.02], [-m, m], [y - 0.035, y + 0.035]);
  }
  const lid = (s) => Array.from({ length: n + 1 }, (_, j) => { const u = (j / n) * 2 - 1, x = max(0, (abs(s) - ms) / 0.22); return [s, u * (m + 0.1) * (1 - 0.12 * x * x), crown + 0.075 * (1 - u * u) - 0.05 * x * x]; });
  toned(b, 0.92, () => b.surface(o.roof, [-ms - 0.22, -ms - 0.1, -ms, ms, ms + 0.1, ms + 0.22].map(lid)));
  if (!fine) return;
  // Planks to walk on, and a bridge that carries the pole and keeps the thrust off the panes.
  for (const x of o.vestibule ? [-0.3, 0.3] : [-0.22, 0, 0.22]) b.box("board", [-ms * 0.95, ms * 0.95], [x - 0.07, x + 0.07], [crown + 0.1, crown + 0.125]);
  const [, , zb] = q.base;
  for (const side of both) for (const way of both) b.rod("iron", [way * 0.5, side * 0.26, crown + 0.1], [way * 0.12, side * 0.1, zb - 0.14], 0.016, 0.016, 5);
  b.box("ash", [-0.55, 0.55], [-0.32, 0.32], [crown + 0.12, crown + 0.16]);
  if (!o.vestibule) for (const way of both) {
    // A little dome over each platform lets the air out.
    const s = way * (half + 0.42), y = roofAt(o, s, 0) - 0.02;
    b.surface(o.roof, Array.from({ length: 5 }, (_, i) => Array.from({ length: 9 }, (_, j) => { const u = (i / 4) * PI / 2, v = (j / 8) * PI; return [s + way * 0.34 * sin(u), 0.3 * cos(v) * cos(u * 0.85), y + 0.15 * sin(v) * cos(u * 0.9)]; })));
    toned(b, 0.6, () => b.face("jacket", ...Array.from({ length: 9 }, (_, j) => [s + way * 0.01, 0.29 * cos((j * PI) / 8), y + 0.14 * sin((j * PI) / 8)])));
  } else for (const way of both) b.turned("iron", [way * (h - 0.55), 0, roofAt(o, h - 0.55, 0) - 0.01], [way * (h - 0.55), 0, roofAt(o, h - 0.55, 0) + 0.13], [[0, 0.07], [0.45, 0.07], [0.5, 0.13], [0.7, 0.12], [1, 0]], 12);
}

// The front of the dash in plan, as far as x from -1 to 1 across it.
export const dashAt = (o, x) => [o.long / 2 - 0.1 - 0.4 * abs(x) ** 5, x * (o.wide / 2 - 0.1)];
function platform(b, o, way, fine, sign) {
  const q = lines(o), { h, half, w, z, top, platform: f } = q, at = (s) => way * s;
  const xs = Array.from({ length: fine ? 13 : 7 }, (_, i) => (i / (fine ? 12 : 6)) * 2 - 1);
  const across = (y, out = 0) => xs.map((x) => { const [s, l] = dashAt(o, x); return [at(s + out), l * (1 + out * 0.5), y]; });
  if (o.vestibule) {
    b.box("board", order(at(half), at(h - 0.28)), [-w + 0.07, w - 0.07], [z - 0.06, z]);
    const plan = [[h - 0.3, -(w - 0.06)], [h - 0.04, -0.4], [h - 0.04, 0.4], [h - 0.3, w - 0.06]];
    b.cut("board", "z", [z - 0.06, z], plan.map(([s, l]) => [at(s - 0.05), l * 0.98]));
    for (let i = 1; i < 4; i++) {
      const [a, c] = [plan[i - 1], plan[i]], p = (k, y, out = 0) => [at(mix(a[0], c[0], k) + out), mix(a[1], c[1], k), y], y1 = z + 0.86, y2 = z + 0.98, y3 = q.head - 0.02;
      const wall = (paint, k0, k1, lo, hi, tone = 1) => toned(b, tone, () => { for (const out of [0, -0.045]) b.face(paint, p(k0, lo, out), p(k1, lo, out), p(k1, hi, out), p(k0, hi, out)); });
      wall(o.panel, 0, 1, z + 0.02, y1), wall("cream", 0, 1, z - 0.24, z + 0.02), wall(o.paint, 0, 1, y1, y2), wall(o.paint, 0, 1, y3, q.head + 0.05), wall(o.band, 0, 1, q.head + 0.05, top + 0.015);
      if (fine) for (const [k0, k1, lo, hi] of [[0.1, 0.9, z + 0.09, z + 0.1], [0.1, 0.9, y1 - 0.08, y1 - 0.07], [0.1, 0.115, z + 0.1, y1 - 0.08], [0.885, 0.9, z + 0.1, y1 - 0.08]]) b.face("gold", p(k0, lo, 0.004), p(k1, lo, 0.004), p(k1, hi, 0.004), p(k0, hi, 0.004));
      for (const k of [0, 1]) b.box(o.paint, order(at(plan[i - 1 + k][0] - 0.06), at(plan[i - 1 + k][0] + 0.012)), [plan[i - 1 + k][1] - 0.035, plan[i - 1 + k][1] + 0.035], [z, top - 0.02]);
      if (!o.open) toned(b, 0.8, () => b.face("jacket", p(0, y2, -0.02), p(1, y2, -0.02), p(1, y3, -0.02), p(0, y3, -0.02)));
    }
    // The letter board runs on over the open part, and boards to step on all along it.
    for (const side of both) {
      b.box(o.band, order(at(half), at(h - 0.28)), order(side * (w - 0.02), side * (w + 0.02)), [q.head + 0.05, top]);
      b.box("cream", order(at(half), at(h - 0.3)), order(side * (w - 0.1), side * (w - 0.05)), [z - 0.24, z - 0.02]);
      for (const s of [half + 0.09, h - 1.2, h - 0.42]) post(b, "brass", at(s), side * (w - 0.03), 0.34, top, 0.017);
      for (const [y, out] of [[0.33, 0.24], [0.62, 0.1]]) b.box("weather", order(0, at(h - 0.34)), order(side * (w - 0.12 + out - 0.1), side * (w + out)), [y - 0.035, y]);
      if (fine) for (const s of [0.5, half, h - 0.6]) b.rod("iron", [at(s), side * (w - 0.12), z - 0.2], [at(s), side * (w + 0.14), 0.3], 0.014, 0.014, 4);
    }
    // Slats before the wheels, that pick up whoever falls.
    if (fine) for (const [y, out] of [[0.62, 0.06], [0.44, 0.16], [0.26, 0.24]]) b.box("weather", order(at(h + out - 0.03), at(h + out)), [-w + 0.12, w - 0.12], [y - 0.05, y]);
    if (fine) for (const l of [-0.6, 0.6]) b.rod("iron", [at(h - 0.1), l, 0.66], [at(h + 0.22), l, 0.22], 0.014, 0.014, 4);
    sign?.({ text: o.number, at: [at(h + 0.012), 0, z + 0.74], face: way, side: 1, wide: 0.26, high: 0.17, ink: "#d2ab55" });
    if (o.front) {
      if (fine) b.cut("black", "s", order(at(h - 0.03), at(h + 0.005)), rect(-0.29, 0.29, z + 0.12, z + 0.64, 0.05));
      sign?.({ text: o.front.replace(" ", "|"), at: [at(h + 0.012), 0, z + 0.38], face: way, side: 1, wide: 0.54, high: 0.46, ink: "#e9e2cc" });
    }
    return;
  }
  // The open platform of the first cars: a dash of sheet iron with a rail on top, a step
  // on each side, and a hood that hangs free over it.
  const floor = [[at(half), -w + 0.14], ...xs.map((x) => { const [s, l] = dashAt(o, x); return [at(s - 0.02), l]; }), [at(half), w - 0.14]];
  b.cut("board", "z", [f - 0.07, f], floor);
  toned(b, o.dashTone ?? 1, () => b.surface(o.dash ?? "black", [across(f - 0.02), across(z + 0.74)]));
  b.pipe("iron", across(z + 0.82), 0.016, { n: fine ? 6 : 4, bend: 0 });
  if (fine) {
    for (const i of [0, 3, 9, 12]) { const p = across(0)[i]; post(b, "iron", p[0], p[1], f - 0.02, z + 0.82, 0.011); }
    b.pipe("worn", across(z + 0.74, 0.006), 0.006, { n: 4, bend: 0 });
    // The crown timber under it, and an iron bar that takes the knocks.
    const beam = xs.map((x) => { const [s, l] = dashAt(o, x); return [s, l * 0.92]; });
    b.surface("frame", [f - 0.2, f - 0.02].map((y) => beam.map(([s, l]) => [at(s + 0.02), l, y])));
  }
  for (const side of both) {
    b.box("frame", order(at(half - 0.1), at(h - 0.35)), order(side * 0.42, side * 0.5), [f - 0.2, f - 0.07]);
    b.box("weather", order(at(half + 0.1), at(half + 0.6)), order(side * (w - 0.24), side * (w + 0.06)), [0.37, 0.41]);
    for (const s of [half + 0.13, half + 0.57]) b.rod("iron", [at(s), side * (w - 0.2), f - 0.06], [at(s), side * (w - 0.08), 0.37], 0.014, 0.014, 4);
    // Handles on the corner post and at the end of the dash.
    if (fine) for (const s of [half + 0.065]) b.pipe("brass", [[at(half + 0.02), side * (w - 0.05), z + 0.45], [at(s + 0.02), side * (w - 0.02), z + 0.5], [at(s + 0.02), side * (w - 0.02), z + 1.2], [at(half + 0.02), side * (w - 0.05), z + 1.25]], 0.012, { n: 5, bend: 0.03 });
  }
  b.box("iron", order(at(h - 0.14), at(h + 0.12)), [-0.08, 0.08], [f - 0.2, f - 0.11]);
  // Brackets that carry the hood.
  if (fine) for (const l of [-w + 0.25, w - 0.25]) b.pipe("iron", [[at(half + 0.02), l, top - 0.25], [at(half + 0.2), l, top - 0.05], [at(half + 0.6), l, roofAt(o, half + 0.6, l * 1.12) - 0.03]], 0.012, { n: 4, bend: 0.15 });
  if (o.front) sign?.({ text: o.front, at: [at(h - 0.092), 0, z + 0.56], face: way, side: 1, wide: 1.15, high: 0.2, ink: o.dashInk ?? "#cfc6ae" });
  if (o.front && o.board) {
    // A board with the end of the line stands on the deck.
    const s = at(q.ms - 0.02), y = q.crown + 0.12;
    b.box("cream", order(s, s + way * 0.03), [-0.52, 0.52], [y, y + 0.21]);
    sign?.({ text: o.front, at: [s + way * 0.036, 0, y + 0.105], face: way, side: 1, wide: 1.0, high: 0.18, ink: "#3a2a1c" });
  }
}

// The headlamp: a box of sheet iron with an oil burner, hooked on the dash.
export function headlampAt(o) { const { h, z } = lines(o); return o.vestibule ? [h + 0.01, 0, z + 1.0 - 0.02, true] : [h - 0.09, 0, z + 0.86, false]; }
export function headlamp(b, o, way = 1, fine = true) {
  const [s, , z] = headlampAt(o), at = (x) => way * (s + x);
  b.box("black", order(at(0), at(0.17)), [-0.11, 0.11], [z - 0.12, z + 0.12]);
  b.turned("black", [at(0.085), 0, z + 0.12], [at(0.085), 0, z + 0.22], [[0, 0.05], [0.6, 0.045], [0.62, 0.075], [1, 0.03]], fine ? 12 : 6);
  if (fine) b.ring("brass", [at(0.172), 0, z], [1, 0, 0], 0.095, 0.009, 14, 4);
}

function handles(b, o, way) {
  const { dash, z } = lines(o);
  for (const [l, y] of [[-0.42, 1.08], [0.36, 1.05]]) b.rod("brass", [way * (dash - 0.2), way * l, z - 0.05], [way * (dash - 0.2), way * l, z + y], 0.018, 0.018, 6).rod("brass", [way * (dash - 0.2), way * l, z + y], [way * (dash - 0.42), way * l, z + y + 0.03], 0.013, 0.013, 5);
}

export function trolleyCar(b, o, fine, sign) {
  const q = lines(o), { h, half, w, z, top } = q, random = randomSeries(o.seed ?? 3);
  truck(b, o, fine);
  b.box("frame", [-half, half], [-w + 0.3, w - 0.3], [z - 0.14, z - 0.03]);
  for (const way of both) {
    side(b, o, way, fine, random);
    bulkhead(b, o, way, fine);
    platform(b, o, way, fine, sign);
  }
  roof(b, o, fine);
  for (const s of both) {
    const l = w - 0.1, put = (text, y, wide, high, ink, out = 0) => { if (text) sign?.({ text, at: [0, s * (l + out), y], side: s, wide, high, ink }); };
    put(o.company, (q.rocker[0] + q.rocker[1]) / 2, o.body * 0.86, 0.23, o.companyInk ?? "#2b1b12", 0.02);
    put(o.number, (q.panel[0] + q.panel[1]) / 2, 0.3, 0.22, "#d2ab55", 0.122);
    put(o.line, q.head + (top - q.head) / 2 + 0.025, o.vestibule ? o.long * 0.72 : o.body * 0.9, o.vestibule ? 0.19 : 0.17, o.band ? "#e8dcb8" : "#3a1d14", o.band ? 0.128 : 0.108);
    if (o.above && o.monitor) {
      const y = q.crown - 0.06, m = q.m + 0.13;
      if (fine) b.box("cream", [-half * 0.9, half * 0.35], order(s * (m - 0.02), s * m), [y - 0.1, y + 0.1]);
      sign?.({ text: o.above, at: [-half * 0.275, s * (m + 0.008), y], side: s, wide: half * 1.2, high: 0.17, ink: "#3a2a1c" });
    }
  }
  if (o.bare) return;
  for (const way of both) {
    if (fine) handles(b, o, way);
    headlamp(b, o, way, fine);
    const [s, , y] = headlampAt(o);
    toned(b, 0.35, () => b.turned("lit", [way * (s + 0.172), 0, y], [way * (s + 0.18), 0, y], [[0, 0.088], [1, 0]], fine ? 14 : 7));
  }
  // The pole, up at the wire, and its rope.
  const [bs, , bz] = q.base, up = o.pole - bz, tip = [bs - Math.sqrt(q.pole ** 2 - up * up), 0, o.pole];
  b.box("iron", [-0.16, 0.16], [-0.09, 0.09], [bz - 0.16, bz + 0.05]);
  spar(b, "ash", [bs, 0, bz], tip, 0.026, 0.016, 5);
  b.rod("brass", [tip[0], -0.02, tip[2] + 0.02], [tip[0], 0.02, tip[2] + 0.02], 0.055, 0.055, 8);
  rope(b, tip, [-h + 0.2, 0.25, z + 0.95], 0.008, "rope");
}
