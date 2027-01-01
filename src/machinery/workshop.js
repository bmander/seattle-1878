import * as T from "three";
import { beam, headlamp } from "../headlamp.js";
import { streetGLSL, streetLight } from "../streetLight.js";
import { light } from "../daylight.js";
import { dusk } from "../horizon.js";
import { noise } from "../smoke.js";
// Builds the metal and wood of the engines. Lengths are metres in the frame of
// the vehicle: s forward from the rear coupler, l to the left, z up from the rail.

// Paint in linear light, the share of the sky that it mirrors, and what it is made
// of: 0 smooth, 1 wood, 2 rough, 3 lit by the lamps of a coach, 4 cast, 5 machined, 6 leather.
const paints = {
  iron: [[0.05, 0.05, 0.055], 0.25],
  black: [[0.028, 0.028, 0.032], 0.38],
  frame: [[0.034, 0.032, 0.032], 0.12],
  soot: [[0.018, 0.017, 0.017], 0.05, 2],
  jacket: [[0.075, 0.095, 0.125], 0.9], // planished Russia iron
  steel: [[0.32, 0.33, 0.35], 0.9],
  worn: [[0.17, 0.165, 0.16], 0.45],
  brass: [[0.62, 0.4, 0.13], 0.85],
  copper: [[0.5, 0.22, 0.11], 0.7],
  walnut: [[0.13, 0.062, 0.032], 0.32, 1],
  oak: [[0.27, 0.165, 0.085], 0.14, 1],
  ash: [[0.36, 0.235, 0.12], 0.2, 1],
  board: [[0.17, 0.125, 0.085], 0.03, 1],
  floor: [[0.1, 0.078, 0.058], 0.02, 1],
  cream: [[0.62, 0.55, 0.4], 0.08],
  red: [[0.32, 0.045, 0.03], 0.3],
  wine: [[0.17, 0.028, 0.026], 0.38],
  claret: [[0.27, 0.062, 0.045], 0.38],
  green: [[0.03, 0.085, 0.05], 0.42],
  olive: [[0.055, 0.075, 0.036], 0.4],
  gold: [[0.6, 0.42, 0.12], 0.6],
  leather: [[0.12, 0.05, 0.03], 0.15],
  white: [[0.75, 0.74, 0.7], 0.2],
  coal: [[0.02, 0.02, 0.023], 0.42],
  bark: [[0.12, 0.08, 0.052], 0, 2],
  split: [[0.42, 0.28, 0.16], 0, 1],
  water: [[0.14, 0.34, 0.5], 0.6], wet: [[0.03, 0.036, 0.036], 0.95],
  lit: [[3.4, 1.75, 0.62], 0], // a window with a lamp behind it
  rope: [[0.36, 0.28, 0.17], 0, 2],
  roof: [[0.075, 0.062, 0.058], 0.1, 2],
  dust: [[0.12, 0.1, 0.08], 0, 2],
  // Inside a coach. These glow by themselves.
  inWood: [[0.62, 0.29, 0.1], 0, 3], inPale: [[1.15, 0.72, 0.32], 0, 3], inPlush: [[0.42, 0.05, 0.04], 0, 3],
  inDark: [[0.05, 0.035, 0.03], 0, 3], inSkin: [[0.95, 0.5, 0.27], 0, 3], inBlue: [[0.07, 0.085, 0.14], 0, 3],
  inGreen: [[0.1, 0.13, 0.07], 0, 3], inGrey: [[0.24, 0.19, 0.15], 0, 3], inLamp: [[5, 2.9, 1.1], 0],
  brick: [[0.21, 0.07, 0.042], 0.02, 2], mortar: [[0.2, 0.175, 0.14], 0, 2],
  // The mill. Castings are sandy under their paint, turned and planed steel has fine
  // marks, a saw is ground across, a belt is polished where it runs.
  cast: [[0.062, 0.058, 0.054], 0.16, 4], castGreen: [[0.032, 0.082, 0.05], 0.26, 4], castRed: [[0.25, 0.036, 0.024], 0.22, 4],
  rust: [[0.15, 0.062, 0.03], 0.03, 4], oiled: [[0.026, 0.023, 0.021], 0.62, 4], bright: [[0.36, 0.36, 0.37], 0.92, 5],
  blade: [[0.29, 0.295, 0.3], 0.95, 5], bronze: [[0.4, 0.23, 0.085], 0.6, 5], belt: [[0.13, 0.066, 0.036], 0.24, 6], duck: [[0.4, 0.35, 0.26], 0.02, 2],
  tin: [[0.27, 0.275, 0.28], 0.5, 5], sawdust: [[0.5, 0.35, 0.19], 0, 2], char: [[0.014, 0.012, 0.011], 0.06, 2], fir: [[0.4, 0.26, 0.135], 0.04, 1],
  grey: [[0.2, 0.175, 0.15], 0.02, 1], weather: [[0.29, 0.232, 0.168], 0.02, 1], stone: [[0.19, 0.18, 0.165], 0.02, 2],
  // The power house: slate and marble of the switchboard, porcelain, white-washed walls,
  // the shellacked cotton of a winding, hard rubber, fire brick, ashes, and matched boards.
  slate: [[0.045, 0.048, 0.055], 0.42], marble: [[0.55, 0.54, 0.5], 0.4], porcelain: [[0.62, 0.6, 0.54], 0.5], lime: [[0.5, 0.48, 0.42], 0.01, 2],
  winding: [[0.13, 0.045, 0.022], 0.4, 2], rubber: [[0.03, 0.026, 0.024], 0.3], firebrick: [[0.36, 0.22, 0.12], 0.01, 2], ashes: [[0.2, 0.19, 0.18], 0, 2],
  matched: [[0.3, 0.19, 0.1], 0.12, 1], drab: [[0.17, 0.165, 0.13], 0.2],
  // The house with the tower. Its boards, bricks and cloth are drawn in phonograph/surfaces.js:
  // 7 matched boards on edge, 8 level boards and floors along l, 9 floors along s, 10 even, 11 brick.
  beads: [[0.3, 0.17, 0.08], 0.16, 7], cottage: [[0.46, 0.43, 0.33], 0.2, 7], planks: [[0.3, 0.19, 0.1], 0.08, 8], limed: [[0.43, 0.37, 0.27], 0.03, 8],
  boards: [[0.36, 0.22, 0.11], 0.12, 8], across: [[0.36, 0.22, 0.11], 0.12, 9], plaster: [[0.6, 0.55, 0.45], 0.02, 10], linen: [[0.55, 0.5, 0.39], 0.02, 10], bricks: [[0.26, 0.085, 0.05], 0.02, 11],
  cement: [[0.235, 0.225, 0.2], 0.06, 10], plush: [[0.24, 0.028, 0.034], 0.05, 10], moss: [[0.05, 0.12, 0.075], 0.05, 10], mahogany: [[0.19, 0.06, 0.028], 0.42, 1], gilt: [[0.6, 0.4, 0.13], 0.55], ember: [[1.3, 0.17, 0.02], 0], fern: [[0.055, 0.16, 0.04], 0.14], crate: [[0.3, 0.2, 0.11], 0.04, 1],
  // The coats of two horses, their manes and legs, and their hooves.
  bay: [[0.15, 0.062, 0.03], 0.22], brown: [[0.075, 0.04, 0.026], 0.24], dapple: [[0.36, 0.345, 0.32], 0.12], mane: [[0.02, 0.016, 0.015], 0.1], hoof: [[0.07, 0.06, 0.05], 0.1],
};
const names = Object.keys(paints), number = Object.fromEntries(names.map((name, i) => [name, i]));
const palette = names.map((name) => new T.Vector4(...paints[name][0], paints[name][1] + 2 * (paints[name][2] ?? 0)));

// Change selected finishes without duplicating vertex buffers or altering
// the gloss and material flags stored in the fourth component.
export function finishes(colours) {
  const local = palette.slice();
  for (const [name, rgb] of Object.entries(colours)) {
    const i = number[name];
    local[i] = new T.Vector4(...rgb, palette[i].w);
  }
  return local;
}

const { min, max, cos, sin, abs, hypot, round, PI } = Math;
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a) => { const n = hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
export const mixed = (a, u, x, v = u, y = 0) => [a[0] + u[0] * x + v[0] * y, a[1] + u[1] * x + v[1] * y, a[2] + u[2] * x + v[2] * y];
// A point of a drawing that lies across an axis: s sees (l, z), l sees (s, z), z sees (s, l).
const onto = { s: (k, [x, y]) => [k, x, y], l: (k, [x, y]) => [x, k, y], z: (k, [x, y]) => [x, y, k] };
// Drawings in a plane, as rings of points: a rectangle, one with a segment of a circle
// on top, a disc, and a bar with an eye at each end.
export const rect = (x0, x1, y0, y1, q = 0) => {
  if (!q) return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  return [[x1 - q, y0 + q, -1], [x1 - q, y1 - q, 0], [x0 + q, y1 - q, 1], [x0 + q, y0 + q, 2]]
    .flatMap(([x, y, k]) => [0, 1, 2, 3].map((i) => { const w = (k + i / 3) * PI / 2; return [x + q * cos(w), y + q * sin(w)]; }));
};
export const arched = (x0, x1, y0, y1, rise = 0.08, n = 8) => {
  const h = (x1 - x0) / 2, r = (h * h + rise * rise) / (2 * rise), w = Math.asin(min(1, h / r));
  return [[x0, y0], [x1, y0], ...Array.from({ length: n + 1 }, (_, i) => { const a = w - (2 * w * i) / n; return [x0 + h + r * sin(a), y1 - r + r * cos(a)]; })];
};
export const disc = (x, y, r, n = 24, tall = 1) => Array.from({ length: n }, (_, i) => [x + r * cos((i * 2 * PI) / n), y + r * tall * sin((i * 2 * PI) / n)]);
export const bar = ([x0, y0], [x1, y1], r0, r1 = r0, n = 7) => {
  const w = Math.atan2(y1 - y0, x1 - x0), end = (x, y, r, from) => Array.from({ length: n + 1 }, (_, i) => [x + r * cos(from + (i * PI) / n), y + r * sin(from + (i * PI) / n)]);
  return [...end(x1, y1, r1, w - PI / 2), ...end(x0, y0, r0, w + PI / 2)];
};
const area = (ring) => ring.reduce((sum, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return sum + x * v - u * y; }, 0);
// Each point of a ring moves in by d, along the mean of the two edges that meet there.
const inset = (ring, d) => ring.map((p, i) => {
  const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length];
  const d0 = hypot(p[0] - a[0], p[1] - a[1]) || 1, d1 = hypot(b[0] - p[0], b[1] - p[1]) || 1;
  const n0 = [(p[1] - a[1]) / d0, (a[0] - p[0]) / d0], n1 = [(b[1] - p[1]) / d1, (p[0] - b[0]) / d1];
  const k = d / max(0.4, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
  return { p, n0, n1, in: [p[0] - (n0[0] + n1[0]) * k, p[1] - (n0[1] + n1[1]) * k] };
});
// The direction of the grain in one byte: 0 to 2 for s, l and z, then half a turn in 84
// steps in each of the planes sz, lz and sl, whichever a slanting piece lies nearest to.
const heading = (d) => {
  if (!d || d === "s") return 0;
  if (d === "l" || d === "z") return d === "l" ? 1 : 2;
  const [x, y, z] = d.map(Math.abs), plane = y <= x && y <= z ? 0 : x <= z ? 1 : 2;
  const a = Math.atan2(plane === 2 ? d[1] : d[2], plane === 1 ? d[1] : d[0]);
  return 3 + plane * 84 + (round(((a + 2 * PI) % PI) / PI * 84) % 84);
};
// Wood is cut so that its grain runs the long way.
const longest = (...d) => { const [x, y, z] = d.map(Math.abs); return x >= y && x >= z ? "s" : y >= z ? "l" : "z"; };
const SMOOTH = 0.74; // the cosine of the sharpest bend that still looks round
const sides = (r) => min(44, round(5 + 60 * r ** 0.75));

class Shop {
  constructor(at = [0, 0, 0]) {
    this.count = 0;
    this.room(1536);
    this.at = at; // where the pivot of a moving part lies
    this.open = 8; // how much of the sky it sees, in eighths
    this.along = null; // the grain: s, l or z, or a direction [s, l, z]. A bar has it along itself.
    this.shade = 1; // paint of this piece, darker or lighter than the pot. Under two.
  }
  room(n) {
    const grow = (old, Kind, wide) => { const a = new Kind(n * wide); if (old) a.set(old); return a; };
    this.pos = grow(this.pos, Float32Array, 3);
    this.normal = grow(this.normal, Int16Array, 4);
    this.look = grow(this.look, Uint8Array, 4);
    this.size = n;
  }
  vertex(p, n, paint) {
    if (this.count === this.size) this.room(this.size * 2);
    const i = this.count++, j = i * 3, k = i * 4;
    this.pos[j] = p[0] - this.at[0];
    this.pos[j + 1] = p[2] - this.at[2];
    this.pos[j + 2] = this.at[1] - p[1];
    this.normal[k] = n[0] * 32767;
    this.normal[k + 1] = n[2] * 32767;
    this.normal[k + 2] = -n[1] * 32767;
    this.look[k] = number[paint];
    this.look[k + 1] = this.open * 31;
    this.look[k + 2] = heading(this.along);
    this.look[k + 3] = this.shade * 127;
  }
  tri(paint, a, b, c, na, nb = na, nc = na) {
    this.vertex(a, na, paint);
    this.vertex(b, nb, paint);
    this.vertex(c, nc, paint);
  }
  quad(paint, a, b, c, d, na, nb, nc, nd) {
    this.tri(paint, a, b, c, na, nb, nc);
    this.tri(paint, a, c, d, na, nc, nd);
  }
  // A flat face around its points.
  face(paint, ...q) {
    const n = unit(cross(sub(q[1], q[0]), sub(q[2], q[0])));
    for (let i = 1; i < q.length - 1; i++) this.tri(paint, q[0], q[i], q[i + 1], n);
    return this;
  }
  // From corner to corner, with an optional other paint for the top.
  box(paint, [s0, s1], [l0, l1], [z0, z1], top = paint) {
    const c = (i, j, k) => [i ? s1 : s0, j ? l1 : l0, k ? z1 : z0], along = this.along;
    this.along ??= longest(s1 - s0, l1 - l0, z1 - z0);
    this.face(paint, c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1));
    this.face(paint, c(1, 1, 0), c(0, 1, 0), c(0, 1, 1), c(1, 1, 1));
    this.face(paint, c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1));
    this.face(paint, c(0, 1, 0), c(0, 0, 0), c(0, 0, 1), c(0, 1, 1));
    this.face(top, c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1));
    this.face(paint, c(0, 1, 0), c(1, 1, 0), c(1, 0, 0), c(0, 0, 0));
    this.along = along;
    return this;
  }
  // A box whose edges are taken off, as on anything cast, forged or planed.
  block(paint, s, l, z, bevel = 0.008) {
    const span = [s, l, z].map(([a, b]) => (a < b ? [a, b] : [b, a]));
    const e = min(bevel, ...span.map(([a, b]) => (b - a) * 0.45)), along = this.along;
    this.along ??= longest(...span.map(([a, b]) => b - a));
    // The corner on side i, j, k, moved in from its edges except along one axis.
    const c = (side, flat) => span.map((q, k) => q[side[k] > 0 ? 1 : 0] - (k === flat ? 0 : side[k] * e));
    for (let k = 0; k < 3; k++) {
      const u = (k + 1) % 3, v = (k + 2) % 3, n = [0, 0, 0], at = (d, x, y) => { const q = []; q[k] = d; q[u] = x; q[v] = y; return q; };
      for (const d of [-1, 1]) {
        n[k] = d;
        const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => c(at(d, x, y), k));
        this.quad(paint, ...ring, n, n, n, n);
        // The edges on the side where v is d.
        for (const x of [-1, 1]) {
          const n0 = at(d * 0.7071, x * 0.7071, 0), a = c(at(d, x, -1), k), b = c(at(d, x, 1), k), g = c(at(d, x, 1), u), h = c(at(d, x, -1), u);
          this.quad(paint, a, b, g, h, n0, n0, n0, n0);
          if (k === 0) for (const y of [-1, 1]) this.tri(paint, c(at(d, x, y), 0), c(at(d, x, y), 1), c(at(d, x, y), 2), [d * 0.577, x * 0.577, y * 0.577]);
        }
      }
    }
    this.along = along;
    return this;
  }
  // A plate or casting of any outline, cut out along an axis, with holes if need be.
  cut(paint, axis, [from, to], outline, { holes = [], bevel = 0, edge = paint, back = paint } = {}) {
    const rings = [outline, ...holes].map((ring, i) => (area(ring) > 0 === (i === 0) ? ring : [...ring].reverse()));
    const put = onto[axis], flat = onto[axis](1, [0, 0]).map((x) => (x === 1 ? 1 : 0));
    const cuts = rings.map((ring) => inset(ring, bevel)), along = this.along;
    this.along ??= axis === "s" ? "z" : "s";
    const all = cuts.flat(), v2 = (q) => new T.Vector2(...q.in);
    const faces = T.ShapeUtils.triangulateShape(cuts[0].map(v2), cuts.slice(1).map((ring) => ring.map(v2)));
    const [lo, hi] = from < to ? [from, to] : [to, from], mean = (a, b) => (a[0] * b[0] + a[1] * b[1] > SMOOTH ? unit([a[0] + b[0], a[1] + b[1], 0]) : null);
    for (const [k, way, color] of [[lo, -1, from < to ? back : paint], [hi, 1, from < to ? paint : back]]) {
      const n = flat.map((x) => x * way);
      for (const f of faces) this.tri(color, ...f.map((i) => put(k, all[i].in)), n);
      if (bevel)
        for (const ring of cuts) ring.forEach((a, i) => {
          const b = ring[(i + 1) % ring.length], m = put(way, a.n1).map((x) => x * 0.7071), e = k - way * bevel;
          this.quad(edge, put(k, a.in), put(k, b.in), put(e, b.p), put(e, a.p), m, m, m, m);
        });
    }
    for (const ring of cuts) ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], na = put(0, mean(a.n0, a.n1) ?? a.n1), nb = put(0, mean(b.n0, b.n1) ?? a.n1);
      this.quad(edge, put(lo + bevel, a.p), put(lo + bevel, b.p), put(hi - bevel, b.p), put(hi - bevel, a.p), na, nb, nb, na);
    });
    this.along = along;
    return this;
  }
  // A painted line along a ring, on a face that looks to that side of an axis.
  stripe(paint, axis, at, side, ring, wide = 0.012) {
    const put = onto[axis], n = put(side, [0, 0]), line = inset(area(ring) > 0 ? ring : [...ring].reverse(), wide);
    line.forEach((a, i) => {
      const b = line[(i + 1) % line.length];
      this.quad(paint, put(at, a.p), put(at, b.p), put(at, b.in), put(at, a.in), n, n, n, n);
    });
    return this;
  }
  // A moulding: a raised frame along a ring, wide in the plane and high off the face.
  moulding(paint, axis, at, side, ring, wide = 0.03, high = 0.014) {
    const line = area(ring) > 0 ? ring : [...ring].reverse();
    return this.cut(paint, axis, [at, at + side * high], line, { holes: [inset(line, wide).map((q) => q.in)], bevel: min(high, wide) * 0.45 });
  }
  // A skin through rows of points, smooth all over.
  surface(paint, rows) {
    const m = rows.length, k = rows[0].length;
    const loop = hypot(...sub(rows[0][0], rows[0][k - 1])) < 1e-6;
    const normals = rows.map((row, i) => row.map((_, j) => {
      const u = sub(row[j + 1] ?? (loop ? row[1] : row[j]), row[j - 1] ?? (loop ? row[k - 2] : row[j]));
      return unit(cross(u, sub(rows[min(m - 1, i + 1)][j], rows[max(0, i - 1)][j])));
    }));
    for (let i = 1; i < m; i++)
      for (let j = 1; j < k; j++)
        this.quad(paint, rows[i - 1][j - 1], rows[i][j - 1], rows[i][j], rows[i - 1][j], normals[i - 1][j - 1], normals[i][j - 1], normals[i][j], normals[i - 1][j]);
    return this;
  }
  frame(a, b) {
    const d = unit(sub(b, a)), e = abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u = unit(cross(d, e));
    return [d, u, cross(d, u)];
  }
  // A round bar, or a cone. ends: 0 open, 1 both, 2 the first, 3 the last.
  rod(paint, a, b, r, r2 = r, n = 0, ends = 1) {
    return this.turned(paint, a, b, [[0, r], [1, r2]], n, ends);
  }
  // A turned shape: radii along the axis from a to b. It looks round where the
  // profile bends little, and keeps the edges where it bends more.
  turned(paint, a, b, profile, n = 0, ends = 0) {
    n ||= sides(max(...profile.map(([, r]) => r)));
    const [d, u, v] = this.frame(a, b), long = hypot(...sub(b, a)), along = this.along;
    this.along ??= abs(d[2]) > 0.999 ? "z" : abs(d[1]) > 0.999 ? "l" : abs(d[0]) > 0.999 ? "s" : d;
    // The directions around the axis, then every corner of the shape.
    const around = Array.from({ length: n + 1 }, (_, j) => [cos((j * 2 * PI) / n), sin((j * 2 * PI) / n)]);
    const ring = profile.map(([k]) => mixed(a, d, k * long, d, 0));
    const spots = profile.map(([, r], i) => around.map(([x, y]) => mixed(ring[i], u, r * x, v, r * y)));
    const out = around.map(([x, y]) => mixed([0, 0, 0], u, x, v, y));
    const lean = [];
    for (let i = 1; i < profile.length; i++) {
      const run = (profile[i][0] - profile[i - 1][0]) * long, rise = profile[i][1] - profile[i - 1][1], size = hypot(run, rise);
      lean.push(size > 1e-9 ? [run / size, -rise / size] : null);
    }
    const slope = (x, y) => { // the normals where two parts of the profile meet
      const [p, q] = y && x[0] * y[0] + x[1] * y[1] > SMOOTH ? unit([x[0] + y[0], x[1] + y[1], 0]) : x;
      return out.map((o) => mixed([0, 0, 0], o, p, d, q));
    };
    for (let i = 1; i < profile.length; i++) {
      const here = lean[i - 1];
      if (!here) continue;
      const n0 = slope(here, lean[i - 2]), n1 = slope(here, lean[i]), from = spots[i - 1], to = spots[i];
      for (let j = 0; j < n; j++) {
        // At a point, as on a ball, one of the two triangles has no size.
        if (profile[i][1] > 1e-9) this.tri(paint, from[j], to[j], to[j + 1], n0[j], n1[j], n1[j + 1]);
        if (profile[i - 1][1] > 1e-9) this.tri(paint, from[j], to[j + 1], from[j + 1], n0[j], n1[j + 1], n0[j + 1]);
      }
    }
    const lid = (i, way) => {
      const face = [d[0] * way, d[1] * way, d[2] * way];
      for (let j = 1; j < n - 1; j++) this.tri(paint, spots[i][0], spots[i][j], spots[i][j + 1], face);
    };
    if (ends === 1 || ends === 2) lid(0, -1);
    if (ends === 1 || ends === 3) lid(profile.length - 1, 1);
    this.along = along;
    return this;
  }
  // A pipe or a rail bent to a line. bend is the radius of its corners.
  pipe(paint, points, r, { bend = 0.06, n = 0, closed = false } = {}) {
    n ||= sides(r);
    const line = [], m = points.length;
    points.forEach((p, i) => {
      if (!closed && (i === 0 || i === m - 1)) return line.push(p);
      const a = points[(i + m - 1) % m], b = points[(i + 1) % m], u = sub(a, p), v = sub(b, p), x = hypot(...u), y = hypot(...v);
      const back = min(bend, x * 0.45, y * 0.45);
      if (back < 1e-4 || dot(u, v) / (x * y) < -0.995) return line.push(p);
      const from = mixed(p, u, back / x, v, 0), to = mixed(p, v, back / y, u, 0);
      for (let k = 0; k <= 4; k++) { const t = k / 4; line.push([0, 1, 2].map((j) => from[j] * (1 - t) ** 2 + 2 * p[j] * t * (1 - t) + to[j] * t * t)); }
    });
    if (closed) line.push(line[0]);
    const way = (i) => {
      if (closed && (i === 0 || i === line.length - 1)) return unit(mixed(unit(sub(line[1], line[0])), unit(sub(line[0], line.at(-2))), 1, [0, 0, 0], 0));
      return unit(sub(line[min(line.length - 1, i + 1)], line[max(0, i - 1)]));
    };
    let [d, u] = this.frame(line[0], line[1]), last = null;
    line.forEach((p, i) => {
      const next = way(i);
      // The ring keeps its turn as the line bends.
      u = unit(mixed(u, next, -dot(u, next), next, 0));
      d = next;
      const v = cross(d, u);
      const ring = Array.from({ length: n + 1 }, (_, j) => { const q = mixed([0, 0, 0], u, cos((j * 2 * PI) / n), v, sin((j * 2 * PI) / n)); return [mixed(p, q, r, q, 0), q]; });
      if (last) for (let j = 0; j < n; j++) this.quad(paint, last[j][0], ring[j][0], ring[j + 1][0], last[j + 1][0], last[j][1], ring[j][1], ring[j + 1][1], last[j + 1][1]);
      last = ring;
    });
    if (!closed) this.ball(paint, line[0], r, 4).ball(paint, line.at(-1), r, 4);
    return this;
  }
  // A ring around an axis, for tyres, hand wheels and rims.
  ring(paint, at, axis, r, thick, n = 24, m = 6) {
    const d = unit(axis), [, u, v] = this.frame([0, 0, 0], d);
    const spots = Array.from({ length: n + 1 }, (_, i) => {
      const o = mixed([0, 0, 0], u, cos((i * 2 * PI) / n), v, sin((i * 2 * PI) / n));
      return Array.from({ length: m + 1 }, (_, j) => {
        const w = (j * 2 * PI) / m, normal = mixed([0, 0, 0], o, cos(w), d, sin(w));
        return [mixed(mixed(at, o, r, d, 0), normal, thick, d, 0), normal];
      });
    });
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const [a, na] = spots[i][j], [b, nb] = spots[i + 1][j], [c, nc] = spots[i + 1][j + 1], [e, ne] = spots[i][j + 1];
        this.quad(paint, a, b, c, e, na, nb, nc, ne);
      }
    return this;
  }
  ball(paint, at, r, n = 8) {
    const profile = Array.from({ length: n + 1 }, (_, i) => [(1 - cos((i * PI) / n)) / 2, r * sin((i * PI) / n)]);
    return this.turned(paint, [at[0], at[1], at[2] - r], [at[0], at[1], at[2] + r], profile, n + 2);
  }
  // Heads of rivets or bolts, on a face that looks along out.
  studs(paint, points, out, r = 0.009, high = 0.7) {
    const [d, u, v] = this.frame([0, 0, 0], out), n = 6;
    for (const p of points) {
      const spot = (j, q, h) => { const w = (j * 2 * PI) / n; return mixed(mixed(p, d, h, d, 0), u, q * cos(w), v, q * sin(w)); };
      const lean = (j) => { const w = (j * 2 * PI) / n; return unit(mixed(mixed([0, 0, 0], d, 0.6, d, 0), u, cos(w), v, sin(w))); };
      for (let j = 0; j < n; j++) {
        this.quad(paint, spot(j, r, 0), spot(j + 1, r, 0), spot(j + 1, r * 0.62, r * high), spot(j, r * 0.62, r * high), lean(j), lean(j + 1), lean(j + 1), lean(j));
        if (j > 0 && j < n - 1) this.tri(paint, spot(0, r * 0.62, r * high), spot(j, r * 0.62, r * high), spot(j + 1, r * 0.62, r * high), d);
      }
    }
    return this;
  }
  // The same on a circle about a point.
  circle(paint, at, axis, r, count, size = 0.009, high = 0.7, turn = 0) {
    const [, u, v] = this.frame([0, 0, 0], unit(axis));
    return this.studs(paint, Array.from({ length: count }, (_, i) => { const w = turn + (i * 2 * PI) / count; return mixed(at, u, r * cos(w), v, r * sin(w)); }), axis, size, high);
  }
  // A lump of coal, a block with its corners knocked about.
  lump(paint, at, r, random) {
    const a = random() * PI, t = (random() - 0.5) * 1.6, [ca, sa, ct, st] = [cos(a), sin(a), cos(t), sin(t)];
    const long = 0.6 + 0.5 * random(), high = 0.45 + 0.35 * random();
    const q = Array.from({ length: 8 }, (_, i) => {
      const [x, y, z] = [(i & 1 ? 1 : -1) * long, (i & 2 ? 1 : -1) * 0.62, (i & 4 ? 1 : -1) * high].map((v) => v * r * (0.62 + 0.55 * random()));
      const u = x * ct - z * st, w = x * st + z * ct;
      return [at[0] + u * ca - y * sa, at[1] + u * sa + y * ca, at[2] + w];
    });
    const was = this.shade;
    this.shade = 0.65 + 0.7 * random();
    for (const [i, j, k, l] of [[0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5], [4, 5, 7, 6]])
      for (const [x, y, z] of [[q[i], q[j], q[k]], [q[i], q[k], q[l]]]) this.tri(paint, x, y, z, unit(cross(sub(y, x), sub(z, x))));
    this.shade = was;
    return this;
  }
  // A wheel on a cross axle, its face at l: a steel tyre with its flange, a rim,
  // oval arms, a hub, and a counterweight cast between the arms. Without arms it is
  // a plate wheel with a curved web.
  wheel(paint, [s, l, z], r, side, { arms = 12, holes = 0, weight = 0, crank = 0, throw: arm = 0 } = {}) {
    const wide = 0.1, a = l - (side * wide) / 2, b = l + (side * wide) / 2;
    const at = (x) => [s, x, z], spot = (w, q, x) => [s + q * cos(w), x, z + q * sin(w)];
    this.turned("worn", at(a), at(b), [[0, r - 0.02], [0, r + 0.02], [0.1, r + 0.028], [0.22, r + 0.024], [0.3, r + 0.002], [0.94, r - 0.006], [1, r - 0.014], [1, r - 0.034]], 44);
    const rim = r - 0.036, inner = r * (arms ? 0.83 : 0.8);
    this.turned(paint, at(a), at(b), [[0.04, inner], [0.04, r - 0.02], [0.97, r - 0.03], [0.97, rim], [0.93, rim - 0.004], [0.93, inner + 0.006], [0.88, inner], [0.04, inner]], 44);
    if (holes) {
      // A plate with square holes in place of spokes.
      const open = Array.from({ length: holes }, (_, i) => { const w = crank + 0.62 + (i * 2 * PI) / holes, h = r * 0.09; return [0, 1, 2, 3].map((k) => { const q = w + PI / 4 + (k * PI) / 2; return [s + inner * 0.82 * cos(w) + h * Math.SQRT2 * cos(q), z + inner * 0.82 * sin(w) + h * Math.SQRT2 * sin(q)]; }); });
      this.cut(paint, "l", [l - 0.02, l + 0.02], disc(s, z, inner + 0.012, 40), { holes: open });
      this.turned(paint, at(l + side * 0.01), at(b + side * 0.02), [[0, r * 0.36], [0.85, r * 0.34], [1, r * 0.3], [1, 0]], 28);
    } else if (!arms) {
      this.turned(paint, at(a), at(b), [[0.5, inner + 0.01], [0.62, inner * 0.86], [0.78, inner * 0.6], [0.8, inner * 0.38], [1.12, inner * 0.33], [1.14, 0]], 24);
      this.turned(paint, at(a), at(b), [[0.4, inner + 0.01], [0.42, inner * 0.6], [0.1, inner * 0.36], [0, 0]], 24);
      for (let i = 0; i < 6; i++) this.studs(paint, [spot((i * PI) / 3, inner * 0.62, l + side * 0.026)], [0, side, 0], 0.016, 0.4);
      return this;
    }
    if (!holes) this.turned(paint, at(a), at(b + side * 0.028), [[0, r * 0.16], [0.1, r * 0.19], [0.9, r * 0.185], [1, r * 0.165], [1, r * 0.11]], 24, 0);
    this.turned("worn", at(b), at(b + side * 0.03), [[0, r * 0.11], [0.9, r * 0.11], [1, r * 0.095]], 18, 3);
    const n = this.coarse ? 4 : 8;
    for (let i = 0; i < (holes ? 0 : arms); i++) {
      const w = ((i + 0.5) * 2 * PI) / arms, d = [cos(w), 0, sin(w)], e = [-sin(w), 0, cos(w)];
      const rings = [[0.15, 0.062, 0.042], [0.24, 0.05, 0.036], [0.7, 0.042, 0.03], [0.8, 0.052, 0.036], [0.86, 0.075, 0.042]].filter((_, i) => !this.coarse || i === 1 || i === 4).map(([q, x, y]) => Array.from({ length: n + 1 }, (_, j) => {
        const c = cos((j * 2 * PI) / n), k = sin((j * 2 * PI) / n);
        return [mixed(mixed([s, l, z], d, q * r, d, 0), e, x * r * c, [0, 1, 0], y * k * 0.95), unit(mixed([0, 0, 0], e, c * y, [0, 1, 0], k * x * r))];
      }));
      for (let k = 1; k < rings.length; k++)
        for (let j = 0; j < n; j++) {
          const [p, q] = [rings[k - 1], rings[k]];
          this.quad(paint, p[j][0], q[j][0], q[j + 1][0], p[j + 1][0], p[j][1], q[j][1], q[j + 1][1], p[j + 1][1]);
        }
    }
    const web = (points, x0, x1) => this.cut(paint, "l", [l + side * x0, l + side * x1], points, { bevel: 0.006 });
    if (weight) {
      // Opposite the crank pin, a crescent against the rim.
      const w0 = PI + crank, m = 12, ring = [];
      for (let i = 0; i <= m; i++) { const w = w0 - weight + (2 * weight * i) / m; ring.push([s + inner * 1.01 * cos(w), z + inner * 1.01 * sin(w)]); }
      for (let i = m; i >= 0; i--) { const x = -1 + (2 * i) / m, w = w0 + weight * x; const q = inner * (0.98 - 0.38 * (1 - x * x)); ring.push([s + q * cos(w), z + q * sin(w)]); }
      web(ring, -0.034, 0.042);
    }
    if (arm) {
      // The boss that carries the pin grows out of the hub.
      const ring = [], big = r * 0.2, small = max(0.062, r * 0.135);
      for (let i = 0; i <= 8; i++) { const w = crank + PI / 2 + (i * PI) / 8; ring.push([s + big * cos(w), z + big * sin(w)]); }
      for (let i = 0; i <= 8; i++) { const w = crank - PI / 2 + (i * PI) / 8; ring.push([s + arm * cos(crank) + small * cos(w), z + arm * sin(crank) + small * sin(w)]); }
      web(ring, -0.03, 0.06);
    }
    return this;
  }
  // Leaves of steel, bent up at the ends and held by a buckle.
  spring(paint, [s, l, z], long, { leaves = 6, wide = 0.07, sag = 0.1, thick = 0.011 } = {}) {
    for (let k = 0; k < leaves; k++) {
      const half = (long / 2) * (1 - k / (leaves + 0.6)), top = [], low = [];
      for (let i = 0; i <= 10; i++) {
        const x = -1 + i / 5, rise = z - k * thick + sag * ((x * half) / (long / 2)) ** 2;
        top.push([s + x * half, rise]);
        low.unshift([s + x * half, rise - thick * 0.86]);
      }
      this.cut(paint, "l", [l - wide / 2, l + wide / 2], [...top, ...low]);
    }
    return this.block(paint, [s - 0.03, s + 0.03], [l - wide / 2 - 0.012, l + wide / 2 + 0.012], [z - leaves * thick - 0.012, z + 0.014], 0.006);
  }
  // Split wood, ends out.
  billet(at, long, r, n = 5) {
    this.rod("bark", [at[0] - long / 2, at[1], at[2]], [at[0] + long / 2, at[1], at[2]], r, r, n, 0);
    for (const [s, way] of [[-long / 2, -1], [long / 2, 1]]) {
      const p = (i) => [at[0] + s, at[1] + r * cos((i * 2 * PI) / n), at[2] + r * sin((i * 2 * PI) / n)];
      for (let j = 1; j < n - 1; j++) this.tri("split", p(0), p(j), p(j + 1), [way, 0, 0]);
    }
    return this;
  }
  mesh(material, name = "") {
    const geometry = new T.BufferGeometry(), n = this.count;
    geometry.setAttribute("position", new T.BufferAttribute(this.pos.slice(0, n * 3), 3));
    geometry.setAttribute("normal", new T.BufferAttribute(this.normal.slice(0, n * 4), 4, true));
    geometry.setAttribute("look", new T.BufferAttribute(this.look.slice(0, n * 4), 4));
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(this.at[0], this.at[2], -this.at[1]);
    mesh.name = name;
    // Handlers in engineModel.js keep hold of the shop, but it is done.
    this.pos = this.normal = this.look = null;
    return mesh;
  }
}
// The same with a coarse hand, for what stands so far off that a bolt is less than a point of the
// picture: few sides to what is round, no edges taken off, and nothing that is thinner than a finger.
const FINE = 0.02; // metres by which an outline may be off
class Coarse extends Shop {
  coarse = true;
  block(paint, s, l, z) { return this.box(paint, ...[s, l, z].map(([a, b]) => (a < b ? [a, b] : [b, a]))); }
  cut(paint, axis, span, outline, { holes = [], ...how } = {}) {
    return super.cut(paint, axis, span, plainer(outline, true), { ...how, holes: holes.map((ring) => plainer(ring, true)), bevel: 0 });
  }
  surface(paint, rows) {
    const some = (all) => all.filter((_, i) => i % 4 === 0 || i === all.length - 1);
    return super.surface(paint, (rows.length > 6 ? some(rows) : rows).map((row) => (row.length > 12 ? some(row) : row)));
  }
  turned(paint, a, b, profile, n, ends) {
    const r = max(...profile.map(([, r]) => r)), long = hypot(...sub(b, a));
    if (r < 0.012 || r < 0.03 && long < 0.2) return this;
    let line = plainer(profile.map(([k, r]) => [k * long, r])).map(([k, r]) => [k / long, r]);
    if (line.length === 2 && profile.length > 2 && r < 1.05 * max(line[0][1], line[1][1])) line = line.map(([k]) => [k, r]); // a band about something
    return super.turned(paint, a, b, line, r > 0.25 ? 16 : r > 0.1 ? 10 : 5, ends);
  }
  pipe(paint, points, r, how) { return r < 0.012 ? this : super.pipe(paint, points, r, { ...how, bend: 0, n: 4 }); }
  ring(paint, at, axis, r, thick) { return super.ring(paint, at, axis, r, thick, 10, 3); }
  ball() { return this; }
  studs() { return this; }
  lump() { return this; }
  spring() { return this; }
}
// A line with fewer points, none of which it misses by more than FINE. A ring goes on to its beginning.
function plainer(line, ring = false) {
  const keep = new Set([0, line.length - 1]), split = (i, j) => {
    const [a, b] = [line[i], line[j]], [x, y] = [b[0] - a[0], b[1] - a[1]], long = hypot(x, y);
    let most = FINE, at = 0;
    for (let k = i + 1; k < j; k++) {
      const [u, v] = [line[k][0] - a[0], line[k][1] - a[1]], off = long < 1e-9 ? hypot(u, v) : abs(u * y - v * x) / long;
      if (off > most) [most, at] = [off, k];
    }
    if (at) keep.add(at), split(i, at), split(at, j);
  };
  split(0, line.length - 1);
  return ring && keep.size < 4 ? line : line.filter((_, i) => keep.has(i));
}
let Hand = Shop;
export const shop = (at) => new Hand(at);
// Does something with the coarse hand, and gives what it returns.
export function coarsely(make) {
  Hand = Coarse;
  try {
    return make();
  } finally {
    Hand = Shop;
  }
}

const common = `
varying vec3 at;
varying vec3 face;
`;
// How the engines are lit: the dusk, one oil lamp, the fire and the shared headlamp.
// light() is what a paint shows, glint() what a pane of glass mirrors. The mill has
// the same two functions with more lamps in millPaint.js.
const lantern = `
uniform vec3 lamp,fire;
uniform float lampPower,firePower,flicker;
${beam}
${dusk}
${streetGLSL}
vec3 light(vec4 paint,vec3 at,vec3 n,float open){
 vec3 v=normalize(cameraPosition-at);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 float sky=clamp(.50+.46*n.y-.08*n.x+.05*n.z,.09,1.);
 vec3 col=paint.rgb*outside(at,n,sky)*open*open;
 col+=mirrored(reflect(-v,n))*open*paint.a*(.16+.84*edge)*mix(vec3(1.),paint.rgb*2.2,.6);
 vec3 a=lamp-at;float d=dot(a,a);a/=sqrt(d);
 float g=lampPower*flicker/(.12+d);
 col+=vec3(1.,.56,.21)*g*(paint.rgb*max(0.,dot(n,a)*.85+.15)+paint.a*.5*pow(max(0.,dot(normalize(a+v),n)),42.)*mix(vec3(1.),paint.rgb,.5));
 vec3 b=fire-at;float e=dot(b,b);b/=sqrt(e);
 float h=firePower/(.1+e);
 col+=vec3(1.,.33,.07)*h*(paint.rgb*max(0.,dot(n,b)*.8+.2)+paint.a*.35*pow(max(0.,dot(normalize(b+v),n)),18.));
 col+=paint.rgb*streetLight(at,n);
 if(headlight.w>0.)col+=beam(at,n)*(paint.rgb+paint.a*.35*pow(max(0.,dot(normalize(normalize(headlight.xyz-at)+v),n)),24.));
 return col;
}
vec3 glint(vec3 at,vec3 n){
 vec3 v=normalize(cameraPosition-at);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 a=lamp-at;float d=dot(a,a);
 return mirrored(reflect(-v,n))*(.05+.5*edge)+vec3(1.,.56,.21)*lampPower*flicker/(.12+d)*.6*pow(max(0.,dot(normalize(a/sqrt(d)+v),n)),160.);
}
`;
// The dusk of shaders.js, with an oil lamp, the fire and a sky for the brass to mirror.
// With a map it is lettering or a dial. As glass it only adds what it mirrors.
export function engineMaterial(uniforms, map = null, inside = 1, glass = false, lighting = lantern) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: { ...(glass ? { GLASS: 1 } : map && { DRAWN: 1 }), ...(lighting !== lantern && { MILL: 1 }) },
    // The alpha of the picture belongs to what stands behind the glass.
    ...(glass && { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }),
    uniforms: { ...uniforms, ...headlamp, ...streetLight, ...light, palette: { value: palette }, lift: uniforms.lift ?? { value: 0 }, drawn: { value: map }, inside: { value: inside } },
    vertexShader: `${common}
#if defined(DRAWN)||defined(GLASS)
varying vec2 st;
#else
attribute vec4 look;
uniform vec4 palette[${palette.length}];
varying vec4 tinted;
varying vec3 grain; // what it is made of, how far a face looks along the grain, the open sky
varying vec3 part,q; // the place in the piece, and the same with x along the grain
#endif
void main(){
 mat4 place=modelMatrix;
#ifdef USE_INSTANCING
 place*=instanceMatrix;
#endif
 vec4 p=place*vec4(position,1.);
 at=p.xyz;
 face=mat3(place)*normal;
#if defined(DRAWN)||defined(GLASS)
 st=uv;
#else
 tinted=palette[int(look.x+.5)];
 float kind=floor(tinted.w*.5);
 tinted=vec4(tinted.rgb*look.w/127.,tinted.w-2.*kind);
 vec3 way=look.z<.5?vec3(1.,0.,0.):look.z<1.5?vec3(0.,0.,1.):vec3(0.,1.,0.);
 q=look.z<.5?position.xyz:look.z<1.5?position.zyx:position.yxz;
 if(look.z>2.5){
  float turn=mod(look.z-3.,84.)*${(PI / 84).toFixed(8)},c=cos(turn),s=sin(turn),plane=floor((look.z-3.)/84.+.001);
  way=plane<.5?vec3(c,s,0.):plane<1.5?vec3(0.,s,-c):vec3(c,0.,-s);
  vec3 off=plane<.5?vec3(0.,0.,1.):plane<1.5?vec3(1.,0.,0.):vec3(0.,1.,0.);
  q=vec3(dot(position,way),dot(position,cross(way,off)),dot(position,off));
 }
 grain=vec3(kind,abs(dot(normal,way)),look.y/248.);
 part=position;
#endif
 gl_Position=projectionMatrix*viewMatrix*p;
}`,
    fragmentShader: `${common}
#if defined(DRAWN)||defined(GLASS)
varying vec2 st;
uniform sampler2D drawn;
uniform float inside;
#else
varying vec4 tinted;
varying vec3 grain;
varying vec3 part,q;
#endif
uniform float lift;
${noise}
${lighting}
void main(){
 vec3 v=cameraPosition-at;
 float depth=length(v);
 v/=depth;
 vec3 n=normalize(face);
 if(dot(n,v)<0.)n=-n;
#ifdef GLASS
 gl_FragColor=vec4(glint(at,n)*4.5,0.);
 return;
#else
#ifdef DRAWN
 vec4 t=texture2D(drawn,st);
#ifdef SHEER
 if(t.a<.02)discard;
 vec4 paint=vec4(t.rgb/t.a,.02);
#else
 if(t.a<.35)discard;
 vec4 paint=vec4(t.rgb,.08);
#endif
 float open=inside;
#else
 float open=grain.z;
 vec4 paint=tinted;
 float near=1./(1.+depth*.22);
 float kind=grain.x;
 if(kind>.5&&kind<1.5){
  // Grain, drawn out along the piece.
  float w=noise(vec2(q.x*1.6,(q.y+q.z*1.31)*46.))*.6+noise(vec2(q.x*7.,(q.y+q.z*1.31)*190.))*.4;
#ifdef MILL
  // Where the wood is cut across, its rings show.
  if(grain.y>.8)w=.3+.3*sin(noise(q.yz*4.3)*150.+noise(q.yz*31.)*2.)*smoothstep(5.,1.,depth)+.25*noise(q.yz*150.);
#endif
  paint.rgb*=1.+(w-.5)*.75*near;
 }else if(kind>1.5&&kind<2.5){
#ifdef MILL
  // From three sides, so that no slope shows stripes.
  paint.rgb*=1.+(noise(q.xy*31.)+noise(q.yz*47.+3.)+noise(q.zx*39.+7.)-1.5)*.5*near;
#else
  paint.rgb*=1.+(noise(q.xy*31.+q.z*23.)-.5)*.9*near;
#endif
 }
 // Smoke, oil and dust dull the paint and the polish unevenly.
 float worn=noise(part.xy*2.3+part.z*1.7+7.)*.6+noise(part.xz*9.1+part.y*6.3)*.4;
 if(kind<2.5||kind>3.5){
  paint.rgb*=.8+.4*worn;
  paint.a*=.62+.7*worn;
 }else{
  // Lamps hang along the middle of the coach.
  vec3 k=vec3(mod(part.x,2.6)-1.3,part.y-2.95,part.z);
  float far=dot(k,k);
  gl_FragColor=vec4(shown(haze(paint.rgb*(.24+1.15*max(0.,dot(normalize(n),-k*inversesqrt(far)))/(.55+far)),depth)),1.);
  return;
 }
#ifdef MILL
 wear(paint,n,at,part,q,kind,depth);
#endif
#endif
 vec3 col=light(paint,at,n,open);
 col+=(paint.rgb*.16+.012)*lift;
#ifdef SHEER
 gl_FragColor=vec4(shown(haze(col,depth)),t.a);
#else
 gl_FragColor=vec4(shown(haze(col,depth)),1.);
#endif
#endif
}`,
  });
}
// Thin cloth, which the material of a drawing becomes: one sees through it as its alpha says.
export function sheer(material) {
  material.defines.SHEER = 1;
  return Object.assign(material, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
}
// Lettering or a dial on a flat plate, seen from the side that right and up make.
export function plate(material, at, right, up, wide, high) {
  const n = unit(cross(right, up)), pos = [], normal = [], uv = [];
  for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    const p = mixed(at, right, (i - 0.5) * wide, up, (j - 0.5) * high);
    pos.push(p[0], p[2], -p[1]);
    normal.push(n[0], n[2], -n[1]);
    uv.push(i, j);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute("normal", new T.BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  geometry.computeBoundingSphere();
  return new T.Mesh(geometry, material);
}
// Things that shine by themselves: the fire, a flame, the lens of the headlamp.
export function glowMaterial(color, power = 1) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { color: { value: new T.Vector3(...color) }, power: { value: power }, time: { value: 0 } },
    vertexShader: "varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 st;uniform vec3 color;uniform float power,time;
${noise}void main(){
 float w=noise(st*vec2(7.,5.)-vec2(0.,time*3.1))*.6+noise(st*vec2(15.,9.)-vec2(time,time*5.3))*.4;
 gl_FragColor=vec4(pow(color*power*(.55+.9*w),vec3(1./2.2)),1.);
}`,
  });
}
// Lettering and dials, drawn on a canvas.
export function drawing(wide, high, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = wide;
  canvas.height = high;
  draw(canvas.getContext("2d"), wide, high);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
