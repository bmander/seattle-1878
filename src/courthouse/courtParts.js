import { cornice, cos, DARK, hypot, max, min, panelled, PI, piece, plaster, raised, round, side, sin, toned, without, WOOD } from "../hotel/hotelWood.js";
import { onFlight } from "./courtPlan.js";
// What the halls and the tower of the court house are put together from: iron stairs with treads
// of slate, their rails, floors, walls with their panelling, arches and lamps. All of it is a
// guess, after what public buildings of about 1890 had.
export const IRON = "castGreen", TREAD = "slate";

// A rail of iron with a grip of oak between two points at the foot of its bars. `posts` puts one
// at the first end, the last or both.
export function railing(b, p, q, { high = 0.95, every = 0.15, posts = 3, drop = 0 } = {}) {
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
  for (const [bit, at] of [[1, p], [2, q]]) if (posts & bit) post(b, at, high, bit === 1 ? drop : 0);
}
// drop is how much deeper the floor lies than the foot of the rail.
const post = (b, [x, y, z], high, drop) => b.turned(IRON, [x, y, z - drop], [x, y, z + high + 0.13], [[0, 0.05], [0.09, 0.05], [0.11, 0.032], [0.5, 0.028], [0.52, 0.04], [0.55, 0.028], [0.84, 0.03], [0.87, 0.05], [0.89, 0.03], [0.93, 0.052], [0.98, 0.038], [1, 0]], 10);

// A flight after its measures in the plan: risers, treads, strings at its sides, and what closes
// it below. sides: 1 the left of the way up, 2 the right, for the strings.
export function flight(b, f, { sides = 3, soffit = true, riser = IRON, tread = TREAD, string = IRON, under = "cream" } = {}) {
  const at = (s, c, h) => onFlight(f, s, c, h), { half, n, rise, tread: long } = f, slope = rise / long, inner = half - (sides ? 0.02 : 0);
  for (let k = 0; k < n; k++) {
    piece(b, riser, at, [k * long - 0.012, k * long], [-inner, inner], [k * rise - 0.02, (k + 1) * rise - (k < n - 1 ? 0.035 : 0)], 4 + 8 + 16);
    // A sunk panel in each riser of iron, which shows as a frame round it.
    if (riser === IRON && half > 0.7) toned(b, 1.35, () => { const [z0, z1] = [k * rise + 0.03, (k + 1) * rise - 0.06], m = half > 1.3 ? 3 : 2, w = (2 * inner) / m; for (let i = 0; i < m; i++) raised(b, (x, y, z) => at(k * long - 0.012 - y, -x, z), [-inner + i * w + 0.07, -inner + (i + 1) * w - 0.07], [z0, z1], { y: 0, high: 0.012, edge: 0.022, paint: riser }); });
    if (k < n - 1) toned(b, 0.95 + 0.1 * (k % 2), () => piece(b, tread, at, [k * long - 0.025, (k + 1) * long + 0.012], [-inner, inner], [(k + 1) * rise - 0.035, (k + 1) * rise]));
  }
  const line = (s, c, h) => at(s, c, h + s * slope), end = f.run + 0.012;
  for (const [bit, c] of [[1, half], [2, -half]]) if (sides & bit) { piece(b, string, line, [0, end], [c - 0.02, c + 0.02], [-0.16, rise + 0.03]); piece(b, string, line, [0, end], [c - 0.035, c + 0.035], [rise, rise + 0.035]); }
  if (soffit) piece(b, under, line, [0, end], [-inner, inner], [-0.1, -0.08], 16 + 32);
}
// The rail at one side of a flight.
export const banister = (b, f, way, how) => railing(b, onFlight(f, 0, way * f.half, f.rise), onFlight(f, f.run, way * f.half, f.top - f.z), { drop: f.rise, ...how });

// A floor of any outline with holes, its top, and the ceiling of the room below.
export function slab(b, outline, [z0, z1], holes = [], { top = "cement", under = "plaster", edge = "cream" } = {}) {
  b.cut(top, "z", [z0, z1], outline, { holes, back: under, edge });
}
// Plaster in two tones with a rail for pictures between them, as walls were painted then.
export const DADO = 0.8, FRIEZE = 1.06;
export function twoTone(b, put, [x0, x1], [z0, z1], cuts, rail, paint = "plaster") {
  toned(b, DADO, () => plaster(b, put, [x0, x1], [z0, rail], cuts.map(([a, c, e, f]) => [a, c, e, min(f, rail)]).filter(([, , e, f]) => f > e), paint));
  toned(b, FRIEZE, () => plaster(b, put, [x0, x1], [rail, z1], cuts.map(([a, c, e, f]) => [a, c, max(e, rail), f]).filter(([, , e, f]) => f > e), paint));
  toned(b, 0.72, () => { for (const [a, c] of without([x0, x1, rail - 0.03, rail + 0.03], cuts)) { piece(b, WOOD, put, [a, c], [0, 0.03], [rail - 0.035, rail + 0.02]); piece(b, WOOD, put, [a, c], [0, 0.05], [rail + 0.02, rail + 0.04]); } });
}
// A wall between two heights, plastered over a dado of panels, around openings [x0, x1, z0, z1].
export function lined(b, wall, [z0, z1], cuts = [], { dado = 1.25, crown = true, paint = "plaster", from = 0, to = wall.long, rail = z1 - max(0.86, (z1 - z0) * 0.24) } = {}) {
  twoTone(b, wall.put, [from, to], [z0, z1], cuts, rail, paint);
  if (crown) cornice(b, wall.put, [from, to], z1);
  if (!dado) return;
  let x = from;
  const panels = (a, c, top) => c > a && panelled(b, wall.put, [a, c], [z0, top], { tone: DARK, wide: 0.75, squares: 0 });
  for (const [a, c, low] of cuts.filter(([, , low]) => low < z0 + dado).sort((p, q) => p[0] - q[0])) {
    // A window has panels under it, a door its frame beside it.
    const window = low > z0 + 0.3, gap = window ? 0 : 0.14;
    panels(x, a - gap, z0 + dado);
    if (window) panels(a, c, low);
    x = c + gap;
  }
  panels(x, to, z0 + dado);
}
// An arch between two piers, with the wall over it up to the ceiling.
export function archway(b, p, q, z, { rise = 1.15, thick = 0.62, foot = 0.4, over = 0.3, paint = "plaster", stone = true } = {}) {
  const w = side(p, q), n = 14, mid = w.long / 2, half = mid - foot, crown = z - over;
  const curve = Array.from({ length: n + 1 }, (_, i) => [mid - half * cos((i * PI) / n), crown - rise + rise * sin((i * PI) / n)]);
  for (const s of [-1, 1]) {
    const y = (s * thick) / 2;
    for (let i = 1; i <= n; i++) { const [a, c] = [curve[i - 1], curve[i]]; b.face(paint, w.put(a[0], y, a[1]), w.put(c[0], y, c[1]), w.put(c[0], y, z), w.put(a[0], y, z)); }
    // A moulding round the arch.
    for (let i = 1; i <= n; i++) { const [a, c] = [curve[i - 1], curve[i]], off = ([x, h]) => { const e = [(x - mid) / half, (h - crown + rise) / rise], l = hypot(...e) || 1; return [x + (e[0] / l) * 0.16, h + (e[1] / l) * 0.16]; }, [A, C] = [off(a), off(c)], o = y + s * 0.04; b.face("cream", w.put(a[0], o, a[1]), w.put(c[0], o, c[1]), w.put(C[0], o, C[1]), w.put(A[0], o, A[1])); b.face("cream", w.put(A[0], o, A[1]), w.put(C[0], o, C[1]), w.put(C[0], y, C[1]), w.put(A[0], y, A[1])); }
  }
  // Its keystone.
  const key = (x, y, h) => w.put(mid + x, y, crown + h);
  if (stone) for (const s of [-1, 1]) { const y = s * (thick / 2 + 0.075), q = [key(-0.09, y, -0.05), key(0.09, y, -0.05), key(0.15, y, min(0.26, over - 0.02)), key(-0.15, y, min(0.26, over - 0.02))], back = (p) => { const n = w.put(0, 1, 0).map((v, i) => v - w.put(0, 0, 0)[i]); return p.map((v, i) => v - n[i] * s * 0.08); }; b.face("cream", ...q); for (let i = 0; i < 4; i++) b.face("cream", q[i], q[(i + 1) % 4], back(q[(i + 1) % 4]), back(q[i])); }
  b.surface("cream", [-1, 1].map((s) => curve.map(([x, h]) => w.put(x, s * (thick / 2 + 0.04), h))));
}
// A square pier with a base and a capital.
export function pillar(b, [x, y], [z0, z1], half) {
  const at = (r, low, high, paint, e = 0.012) => b.block(paint, [x - r, x + r], [y - r, y + r], [low, high], e);
  b.box("plaster", [x - half, x + half], [y - half, y + half], [z0, z1]);
  at(half + 0.07, z0, z0 + 0.3, "marble"), at(half + 0.035, z0 + 0.3, z0 + 0.38, "marble");
  const top = z1 - 1.5;
  // A raised border on each of its faces.
  for (const [u, v] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const put = (a, o, h) => [x + u * (half + o) - v * a, y + v * (half + o) + u * a, h], w = half - 0.1, [low, high] = [z0 + 0.52, top - 0.44]; for (const [a, c, e, f] of [[-w, w, low, low + 0.045], [-w, w, high - 0.045, high], [-w, -w + 0.045, low, high], [w - 0.045, w, low, high]]) piece(b, "cream", put, [a, c], [0, 0.016], [e, f]); }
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

// A lantern of glass on the post at the foot of the great stair.
export function newelLamp(b, [x, y, z]) {
  b.block(IRON, [x - 0.12, x + 0.12], [y - 0.12, y + 0.12], [z, z + 0.16], 0.01);
  b.turned(IRON, [x, y, z + 0.16], [x, y, z + 1.32], [[0, 0.1], [0.04, 0.1], [0.07, 0.062], [0.12, 0.08], [0.16, 0.055], [0.62, 0.046], [0.65, 0.075], [0.69, 0.05], [0.84, 0.055], [0.87, 0.1], [0.96, 0.11], [1, 0.06]], 14);
  b.turned("brass", [x, y, z + 1.32], [x, y, z + 1.86], [[0, 0.05], [0.12, 0.022], [0.5, 0.018], [0.56, 0.045], [0.62, 0.02], [0.9, 0.018], [1, 0.07]], 12);
  b.ball("lit", [x, y, z + 1.94], 0.03, 6);
  b.turned("porcelain", [x, y, z + 1.86], [x, y, z + 2.14], [[0, 0.07], [0.25, 0.125], [0.5, 0.14], [0.75, 0.12], [1, 0.06]], 16);
}
// The rose of plaster from which a lamp hangs.
export const rose = (b, [x, y], z) => b.turned("cream", [x, y, z], [x, y, z - 0.09], [[0, 0.46], [0.18, 0.46], [0.3, 0.4], [0.32, 0.33], [0.55, 0.3], [0.6, 0.2], [0.95, 0.15], [1, 0.02]], 28);
// A radiator of iron tubes on feet, with its pipe and valve.
export function radiator(b, { at: [x, y], way, half, z }) {
  const n = round((2 * half) / 0.095), long = (2 * half) / n;
  for (let i = 0; i < n; i++) for (const d of [0.09, 0.2]) { const v = y - half + (i + 0.5) * long, u = x + way * d; b.turned("tin", [u, v, z + 0.12], [u, v, z + 0.84], [[0, 0.03], [0.03, 0.044], [0.08, 0.032], [0.92, 0.032], [0.97, 0.044], [1, 0.02]], 7); }
  for (const h of [[0.13, 0.17], [0.79, 0.825]]) b.box("tin", [min(x + way * 0.065, x + way * 0.225), max(x + way * 0.065, x + way * 0.225)], [y - half, y + half], [z + h[0], z + h[1]]);
  for (const s of [-1, 1]) for (const d of [0.09, 0.2]) b.rod("tin", [x + way * d, y + s * (half - 0.08), z], [x + way * d, y + s * (half - 0.08), z + 0.13], 0.028, 0.02, 6);
  const v = y + half + 0.09, u = x + way * 0.145;
  b.pipe("bronze", [[u, y + half - 0.02, z + 0.15], [u, v, z + 0.15], [u, v, z]], 0.02, { bend: 0.04, n: 7 });
  b.turned("brass", [u, v, z + 0.14], [u, v, z + 0.27], [[0, 0.03], [0.4, 0.024], [0.45, 0.012], [0.75, 0.012], [0.76, 0.045], [1, 0.045]], 10);
}
export const spittoon = (b, [x, y, z]) => b.turned("brass", [x, y, z], [x, y, z + 0.17], [[0, 0.085], [0.1, 0.09], [0.35, 0.12], [0.62, 0.1], [0.75, 0.055], [0.86, 0.06], [1, 0.135]], 18);
// Three red pails of water on hooks, against fire.
export function pails(b, wall, x, z) {
  toned(b, 0.7, () => piece(b, WOOD, wall.put, [x - 0.55, x + 0.55], [0, 0.03], [z + 0.33, z + 0.43]));
  for (const d of [-0.36, 0, 0.36]) {
    const at = (h, o = 0.17) => wall.put(x + d, o, z + h);
    b.turned("castRed", at(-0.12), at(0.15), [[0, 0.09], [0.04, 0.095], [0.92, 0.13], [0.94, 0.138], [1, 0.138]], 14, 1);
    b.pipe(IRON, [wall.put(x + d - 0.13, 0.17, z + 0.13), wall.put(x + d - 0.06, 0.13, z + 0.33), wall.put(x + d + 0.06, 0.13, z + 0.33), wall.put(x + d + 0.13, 0.17, z + 0.13)], 0.006, { bend: 0.05, n: 4 });
    b.pipe(IRON, [wall.put(x + d, 0.02, z + 0.38), wall.put(x + d, 0.13, z + 0.31), wall.put(x + d, 0.15, z + 0.36)], 0.009, { bend: 0.03, n: 5 });
  }
}
// A border of dark tiles between two lines in a floor of cement.
export function inlay(b, [x0, x1, y0, y1], z, sides = 15) {
  const strip = (paint, a, c, d, e) => b.face(paint, [a, d, z + 0.004], [c, d, z + 0.004], [c, e, z + 0.004], [a, e, z + 0.004]);
  for (const [near, far, paint] of [[0.3, 0.42, "slate"], [0.5, 0.53, "slate"]]) {
    if (sides & 1) strip(paint, x0 + (sides & 4 ? near : 0), x1 - (sides & 8 ? near : 0), y0 + near, y0 + far);
    if (sides & 2) strip(paint, x0 + (sides & 4 ? near : 0), x1 - (sides & 8 ? near : 0), y1 - far, y1 - near);
    const v0 = y0 + (sides & 1 ? far : 0), v1 = y1 - (sides & 2 ? far : 0);
    if (sides & 4) strip(paint, x0 + near, x0 + far, v0, v1);
    if (sides & 8) strip(paint, x1 - far, x1 - near, v0, v1);
  }
}
