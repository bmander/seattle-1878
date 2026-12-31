import { cornice, cos, DARK, hypot, max, min, panelled, PI, piece, plaster, round, side, sin, toned, WOOD } from "../hotel/hotelWood.js";
import { onFlight } from "./courtPlan.js";
// What the halls and the tower of the court house are put together from: iron stairs with treads
// of slate, their rails, floors, walls with their panelling, arches and lamps. All of it is a
// guess, after what public buildings of about 1890 had.
export const IRON = "castGreen", TREAD = "slate";

// A rail of iron with a grip of oak between two points at the foot of its bars. `posts` puts one
// at the first end, the last or both.
export function railing(b, p, q, { high = 0.95, every = 0.15, posts = 3 } = {}) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], flat = hypot(d[0], d[1]);
  if (flat < 0.03) return;
  const u = [d[0] / flat, d[1] / flat], k = d[2] / flat, put = (x, y, z) => [p[0] + u[0] * x - u[1] * y, p[1] + u[1] * x + u[0] * y, p[2] + k * x + z];
  toned(b, 0.8, () => { piece(b, WOOD, put, [0, flat], [-0.036, 0.036], [high - 0.03, high + 0.015]); piece(b, WOOD, put, [0, flat], [-0.024, 0.024], [high - 0.05, high - 0.03]); });
  for (const z of [[0.09, 0.115], [high - 0.2, high - 0.18]]) piece(b, IRON, put, [0, flat], [-0.012, 0.012], z);
  const n = max(1, round(flat / every));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * flat) / n;
    b.turned(IRON, put(x, 0, k ? -0.03 : 0), put(x, 0, high - 0.05), [[0, 0.013], [0.42, 0.009], [0.46, 0.022], [0.5, 0.009], [1, 0.011]], 4);
    if (flat / n > 0.1) b.ring(IRON, put(x, 0, high - 0.115), [-u[1], u[0], 0], 0.05, 0.007, 8, 3);
  }
  for (const [bit, at] of [[1, p], [2, q]]) if (posts & bit) post(b, at, high);
}
const post = (b, [x, y, z], high) => b.turned(IRON, [x, y, z - 0.05], [x, y, z + high + 0.13], [[0, 0.05], [0.09, 0.05], [0.11, 0.032], [0.5, 0.028], [0.52, 0.04], [0.55, 0.028], [0.84, 0.03], [0.87, 0.05], [0.89, 0.03], [0.93, 0.052], [0.98, 0.038], [1, 0]], 10);

// A flight after its measures in the plan: risers, treads, strings at its sides, and what closes
// it below. sides: 1 the left of the way up, 2 the right, for the strings.
export function flight(b, f, { sides = 3, soffit = true, riser = IRON, tread = TREAD, string = IRON, under = "cream" } = {}) {
  const at = (s, c, h) => onFlight(f, s, c, h), { half, n, rise, tread: long } = f, slope = rise / long, inner = half - (sides ? 0.02 : 0);
  for (let k = 0; k < n; k++) {
    piece(b, riser, at, [k * long - 0.012, k * long], [-inner, inner], [k * rise - 0.02, (k + 1) * rise - (k < n - 1 ? 0.035 : 0)], 4 + 8 + 16);
    if (k < n - 1) toned(b, 0.95 + 0.1 * (k % 2), () => piece(b, tread, at, [k * long - 0.025, (k + 1) * long + 0.012], [-inner, inner], [(k + 1) * rise - 0.035, (k + 1) * rise]));
  }
  const line = (s, c, h) => at(s, c, h + s * slope), end = f.run + 0.012;
  for (const [bit, c] of [[1, half], [2, -half]]) if (sides & bit) { piece(b, string, line, [0, end], [c - 0.02, c + 0.02], [-0.16, rise + 0.03]); piece(b, string, line, [0, end], [c - 0.035, c + 0.035], [rise, rise + 0.035]); }
  if (soffit) piece(b, under, line, [0, end], [-inner, inner], [-0.1, -0.08], 16 + 32);
}
// The rail at one side of a flight.
export const banister = (b, f, way, how) => railing(b, onFlight(f, 0, way * f.half, f.rise), onFlight(f, f.run, way * f.half, f.top - f.z), how);

// A floor of any outline with holes, its top, and the ceiling of the room below.
export function slab(b, outline, [z0, z1], holes = [], { top = "cement", under = "plaster", edge = "cream" } = {}) {
  b.cut(top, "z", [z0, z1], outline, { holes, back: under, edge });
}
// A wall between two heights, plastered over a dado of panels, around openings [x0, x1, z0, z1].
export function lined(b, wall, [z0, z1], cuts = [], { dado = 1.25, crown = true, paint = "plaster", from = 0, to = wall.long } = {}) {
  plaster(b, wall.put, [from, to], [z0, z1], cuts, paint);
  if (crown) cornice(b, wall.put, [from, to], z1);
  if (!dado) return;
  let x = from;
  for (const [a, c, low] of [...cuts.filter(([, , low]) => low < z0 + dado).sort((p, q) => p[0] - q[0]), [to, to, z0]]) {
    const low_ = low > z0 + 0.3;
    if (min(a - (low_ ? 0 : 0.14), to) > x) panelled(b, wall.put, [x, min(a - (low_ ? 0 : 0.14), to)], [z0, z0 + dado], { tone: DARK, wide: 0.75, squares: 0 });
    if (low_) panelled(b, wall.put, [a, c], [z0, low], { tone: DARK, wide: 0.75, squares: 0 });
    x = c + (low_ ? 0 : 0.14);
  }
}
// An arch between two piers, with the wall over it up to the ceiling.
export function archway(b, p, q, z, { rise = 1.15, thick = 0.62, foot = 0.4, over = 0.3, paint = "plaster" } = {}) {
  const w = side(p, q), n = 14, mid = w.long / 2, half = mid - foot, crown = z - over;
  const curve = Array.from({ length: n + 1 }, (_, i) => [mid - half * cos((i * PI) / n), crown - rise + rise * sin((i * PI) / n)]);
  for (const s of [-1, 1]) {
    const y = (s * thick) / 2;
    for (let i = 1; i <= n; i++) { const [a, c] = [curve[i - 1], curve[i]]; b.face(paint, w.put(a[0], y, a[1]), w.put(c[0], y, c[1]), w.put(c[0], y, z), w.put(a[0], y, z)); }
    // A moulding round the arch.
    for (let i = 1; i <= n; i++) { const [a, c] = [curve[i - 1], curve[i]], off = ([x, h]) => { const e = [(x - mid) / half, (h - crown + rise) / rise], l = hypot(...e) || 1; return [x + (e[0] / l) * 0.16, h + (e[1] / l) * 0.16]; }, [A, C] = [off(a), off(c)], o = y + s * 0.04; b.face("cream", w.put(a[0], o, a[1]), w.put(c[0], o, c[1]), w.put(C[0], o, C[1]), w.put(A[0], o, A[1])); b.face("cream", w.put(A[0], o, A[1]), w.put(C[0], o, C[1]), w.put(C[0], y, C[1]), w.put(A[0], y, A[1])); }
  }
  b.surface("cream", [-1, 1].map((s) => curve.map(([x, h]) => w.put(x, s * (thick / 2 + 0.04), h))));
}
// A square pier with a base and a capital.
export function pillar(b, [x, y], [z0, z1], half) {
  const at = (r, low, high, paint, e = 0.012) => b.block(paint, [x - r, x + r], [y - r, y + r], [low, high], e);
  b.box("plaster", [x - half, x + half], [y - half, y + half], [z0, z1]);
  at(half + 0.07, z0, z0 + 0.3, "marble"), at(half + 0.035, z0 + 0.3, z0 + 0.38, "marble");
  const top = z1 - 1.5;
  at(half + 0.03, top - 0.32, top - 0.26, "cream"), at(half + 0.05, top - 0.12, top - 0.04, "cream"), at(half + 0.1, top - 0.04, top + 0.06, "cream");
}
// A lamp for gas: from the ceiling on a pipe, or out from a wall when `from` is given.
export function lamp(b, [x, y, z], from, { globe = true } = {}) {
  if (Array.isArray(from)) { b.pipe("brass", [from, [x, y, from[2] - 0.05], [x, y, z - 0.09]], 0.011, { bend: 0.08, n: 6 }); b.turned("brass", from, [from[0] + (x - from[0]) * 0.06, from[1] + (y - from[1]) * 0.06, from[2]], [[0, 0.07], [1, 0.04]], 12); }
  else { b.rod("brass", [x, y, from], [x, y, z + 0.42], 0.012, 0.012, 6); b.turned("brass", [x, y, from], [x, y, from - 0.09], [[0, 0.09], [1, 0.02]], 12); for (const s of [-1, 1]) b.pipe("brass", [[x, y, z + 0.44], [x + s * 0.17, y, z + 0.3], [x + s * 0.15, y, z - 0.12], [x, y, z - 0.12]], 0.008, { bend: 0.06, n: 5 }); }
  b.turned("brass", [x, y, z - 0.14], [x, y, z - 0.05], [[0, 0.014], [0.4, 0.034], [0.6, 0.02], [1, 0.05]], 10);
  b.ball("lit", [x, y, z], 0.03, 6);
  if (globe) b.turned("porcelain", [x, y, z - 0.05], [x, y, z + 0.17], [[0, 0.05], [0.15, 0.07], [0.5, 0.1], [0.55, 0.1]], 14);
}
