import { drawing, plate } from "../machinery/workshop.js";
import { chance } from "../power/powerWalls.js";
import { abs, cos, hypot, lining, max, min, PI, piece, raised, round, sin, toned, without } from "../hotel/hotelWood.js";
import { photograph } from "./surfaces.js";
// The furniture of the house with the tower, as shops sold it about 1880. Every piece has a
// frame of its own: x to the right of who stands before it, y toward them, z up from its foot.
// Which pieces there were nobody knows: they are ours.
const sign = Math.sign, both = [-1, 1], M = "mahogany";

// Puts a piece down. turn is the way it looks to, in quarters: 0 east, 1 north, 2 west, 3 south.
export function set([X, Y, Z], turn = 0) {
  const w = (turn * PI) / 2, c = cos(w), s = sin(w);
  // Looking at a front that faces y, the right hand is on the side of -x.
  return (x, y, z = 0) => [X - x * c - y * s, Y - x * s + y * c, Z + z];
}
export const lathe = (b, paint, put, [x, y], z0, z1, profile, n = 0, ends = 0) => b.turned(paint, put(x, y, z0), put(x, y, z1), profile, n, ends);
const LEG = [[0, 0.5], [0.06, 0.75], [0.12, 0.45], [0.2, 0.55], [0.55, 0.9], [0.68, 0.6], [0.72, 1], [0.8, 1], [0.84, 0.7], [1, 1]];
const leg = (b, put, at, z0, z1, r, paint = M) => lathe(b, paint, put, at, z0, z1, LEG.map(([k, q]) => [k, q * r]), 10);
// Something stuffed: a box whose edges have all gone round.
export function cushion(b, paint, put, [x0, x1], [y0, y1], [z0, z1], { square = 0.32, n = 16, m = 8 } = {}) {
  const pow = (v, e) => sign(v) * abs(v) ** e, c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], rows = [];
  for (let i = 0; i <= m; i++) {
    const p = -PI / 2 + (PI * i) / m, k = pow(max(0, cos(p)), square * 1.5), row = [];
    for (let j = 0; j <= n; j++) { const w = (2 * PI * j) / n; row.push(put(c[0] + h[0] * k * pow(cos(w), square), c[1] + h[1] * k * pow(sin(w), square), c[2] + h[2] * pow(sin(p), square * 1.9))); }
    rows.push(row);
  }
  b.surface(paint, rows);
}
// Cloth that hangs in folds between two heights. wide(t) and mid(t) shape it on its way down.
export function hanging(x0, x1, z1, z0, { folds = 7, deep = 0.035, wide = () => 1, side = 0, n = 0, rows = 12 }) {
  const m = n || folds * 6, out = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, k = wide(t), c = x0 + (x1 - x0) * (0.5 + side * 0.5 * (1 - k)), h = ((x1 - x0) / 2) * k, row = [];
    for (let j = 0; j <= m; j++) { const u = (2 * j) / m - 1, w = (u * folds + 0.13 * sin(7 * t + j)) * PI; row.push([c + h * u, deep * sin(w) * (0.6 + 0.4 * t), z1 + (z0 - z1) * t]); }
    out.push(row);
  }
  return out;
}
const placed = (rows, put) => rows.map((row) => row.map((p) => put(...p)));
export const drape = (b, paint, put, x0, x1, z1, z0, how = {}) => b.surface(paint, placed(hanging(x0, x1, z1, z0, how), put));

// An oil lamp about its flame: a font of glass or brass, the burner, and the chimney. shade: a
// cone of milk glass over it. g is the shop for what is of glass.
export function oilLamp(b, g, [x, y, z], { shade = false, font = "brass", foot = 0 } = {}) {
  const at = (h) => [x, y, z + h];
  b.turned(font, at(-0.17), at(-0.055), [[0, 0.03], [0.08, 0.05], [0.4, 0.068], [0.75, 0.058], [0.95, 0.026], [1, 0.026]], 20, 1);
  b.turned("brass", at(-0.056), at(-0.012), [[0, 0.024], [0.25, 0.03], [0.5, 0.03], [0.55, 0.022], [0.8, 0.034], [1, 0.034]], 18, 1);
  b.rod("brass", [x + 0.02, y, z - 0.045], [x + 0.062, y, z - 0.045], 0.0025, 0.0025, 5);
  b.turned("brass", [x + 0.06, y, z - 0.045], [x + 0.066, y, z - 0.045], [[0, 0.01], [1, 0.01]], 10, 1);
  b.turned("lit", at(-0.012), at(0.045), [[0, 0.009], [0.35, 0.0145], [0.7, 0.008], [1, 0.001]], 9);
  g.turned("white", at(-0.012), at(0.215), [[0, 0.03], [0.12, 0.036], [0.26, 0.041], [0.45, 0.031], [0.62, 0.024], [0.97, 0.0215], [1, 0.024]], 18);
  if (foot) b.turned(font === "brass" ? "brass" : "bronze", at(-0.17 - foot), at(-0.17), [[0, 0.075], [0.05, 0.078], [0.12, 0.05], [0.3, 0.018], [0.55, 0.026], [0.75, 0.016], [1, 0.03]], 20, 2);
  if (!shade) return;
  b.turned("porcelain", at(0.005), at(0.13), [[0, 0.15], [0.08, 0.142], [0.8, 0.05], [1, 0.043]], 28);
  b.ring("brass", at(0.005), [0, 0, 1], 0.15, 0.003, 28, 5);
  for (let i = 0; i < 3; i++) { const w = (i * 2 * PI) / 3; b.rod("brass", [x + 0.03 * cos(w), y + 0.03 * sin(w), z - 0.02], [x + 0.147 * cos(w), y + 0.147 * sin(w), z + 0.006], 0.002, 0.002, 4); }
}
// An arm from a wall at the side of the lamp, by, and a bright dish behind the flame.
export function bracketed(b, g, [x, y, z], by) {
  oilLamp(b, g, [x, y, z]);
  const X = x + by, way = sign(by);
  b.turned("iron", [X, y, z - 0.2], [X - way * 0.018, y, z - 0.2], [[0, 0.055], [0.5, 0.05], [1, 0.03]], 16, 3);
  b.pipe("iron", [[X, y, z - 0.2], [x + by * 0.55, y, z - 0.29], [x, y, z - 0.27], [x, y, z - 0.18]], 0.008, { bend: 0.05, n: 7 });
  b.ring("iron", [x + by * 0.6, y, z - 0.2], [0, 1, 0], 0.032, 0.005, 16, 5);
  b.turned("iron", [x, y, z - 0.185], [x, y, z - 0.168], [[0, 0.03], [1, 0.056]], 18, 1);
  b.turned("tin", [X - way * 0.03, y, z + 0.05], [X - way * 0.012, y, z + 0.05], [[0, 0.092], [0.05, 0.088], [0.7, 0.05], [1, 0]], 26);
  b.pipe("brass", [[X, y, z - 0.18], [X - way * 0.02, y, z - 0.09], [X - way * 0.014, y, z + 0.0]], 0.004, { n: 5 });
}
// A picture on a wall at x, its middle at the height z, on a cord from a nail above it.
export function framed(kit, b, g, put, x, z, w, h, name, { mat = 0.05, frame = "walnut", nail = 0.28, lean = 0.02 } = {}) {
  const on = (u, o, v) => put(x + u, o + 0.012 + lean * (0.5 + v / h), z + v), W = w / 2 + mat, H = h / 2 + mat, f = 0.045;
  // Cut a window in the mat. At an oblique view a solid backing can
  // otherwise win the depth test against the picture just above it.
  if (mat) for (const [a, c, lo, hi] of without([-W, W, -H, H], [[-w / 2, w / 2, -h / 2, h / 2]]))
    piece(b, "linen", on, [a, c], [0, 0.004], [lo, hi], 2);
  const picture = plate(kit.paper(photograph(name, kit.wake)), on(0, 0.008, 0), [0, 1, 2].map((i) => on(1, 0, 0)[i] - on(0, 0, 0)[i]), [0, 1, 2].map((i) => (on(0, 0, h)[i] - on(0, 0, 0)[i]) / h), w, h);
  picture.name = name;
  kit.hang(picture);
  // Two steps of moulding, the inner gilded.
  for (const [o, t, y, paint, tone] of [[0, f, 0.03, frame, 1], [-0.012, 0.012, 0.018, "gilt", 0.9]]) toned(b, tone, () => {
    for (const s of both) { piece(b, paint, on, s > 0 ? [W + o, W + o + t] : [-W - o - t, -W - o], [-0.006, y], [-H - o - t, H + o + t]); piece(b, paint, on, [-W - o, W + o], [-0.006, y], s > 0 ? [H + o, H + o + t] : [-H - o - t, -H - o]); }
  });
  if (nail) for (const s of both) b.rod("rope", on(s * W * 0.8, -0.004, H), put(x, 0.012, z + H + nail), 0.0018, 0.0018, 4);
  if (nail) b.ball("brass", put(x, 0.014, z + H + nail), 0.01, 6);
  g.face("white", on(-W, 0.012, -H), on(W, 0.012, -H), on(W, 0.012, H), on(-W, 0.012, H));
}
// What an old mirror shows of a room: the pale ceiling, the walls in the light of the lamp and the
// dusk below. The lamp in it is a real one, for the glass before it takes that up.
const dim = () => drawing(256, 512, (c, w, h) => {
  const down = c.createLinearGradient(0, 0, 0, h);
  for (const [k, color] of [[0, "#8d8068"], [0.2, "#7f7259"], [0.23, "#4d4a38"], [0.3, "#56553f"], [0.62, "#3a4236"], [0.86, "#2c2721"], [1, "#231c17"]]) down.addColorStop(k, color);
  c.fillStyle = down;
  c.fillRect(0, 0, w, h);
  // The door across the room, and the light through it.
  for (let i = 0; i < 12; i++) { c.fillStyle = "rgba(176,146,92,.05)"; c.fillRect(w * 0.56 + i * 2.5, h * 0.4 + i * 2.5, w * 0.3 - i * 5, h * 0.6); }
  const edge = c.createRadialGradient(w / 2, h / 2, w * 0.35, w / 2, h / 2, w * 1.1);
  edge.addColorStop(0, "rgba(20,16,12,0)"), edge.addColorStop(1, "rgba(20,16,12,.55)");
  c.fillStyle = edge;
  c.fillRect(0, 0, w, h);
});
// A mirror, which the old silver has dimmed.
export function mirror(kit, b, g, put, [x0, x1], [z0, z1], y = 0) {
  piece(b, "slate", put, [x0, x1], [y - 0.005, y - 0.004], [z0, z1], 2);
  const o = put(0, 0, 0), r = put(1, 0, 0).map((v, i) => v - o[i]);
  kit.hang(plate((kit.drawn.mirror ??= kit.paper(dim())), put((x0 + x1) / 2, y + 0.005, (z0 + z1) / 2), r, [0, 0, 1], x1 - x0, z1 - z0));
  g.face("white", put(x0, y + 0.006, z0), put(x1, y + 0.006, z0), put(x1, y + 0.006, z1), put(x0, y + 0.006, z1));
}

// --- To sit on. ---
export function upholstered(b, put, wide, { backs = 1, paint = "plush", high = 1.02, deep = 0.64 } = {}) {
  const W = wide / 2, D = deep / 2;
  for (const s of both) { leg(b, put, [s * (W - 0.06), D - 0.07], 0, 0.3, 0.032); leg(b, put, [s * (W - 0.07), -D + 0.09], 0, 0.3, 0.026); b.ball("brass", put(s * (W - 0.06), D - 0.07, 0.018), 0.018, 5); }
  piece(b, M, put, [-W + 0.02, W - 0.02], [D - 0.08, D - 0.03], [0.27, 0.37]);
  for (const s of both) piece(b, M, put, s > 0 ? [W - 0.07, W - 0.02] : [-W + 0.02, -W + 0.07], [-D + 0.05, D - 0.05], [0.27, 0.37]);
  cushion(b, paint, put, [-W + 0.03, W - 0.03], [-D + 0.08, D - 0.02], [0.32, 0.5], { square: 0.22 });
  // The backs: ovals of plush with buttons, in frames of carved wood, leaning a little.
  const on = (x, y, z) => put(x, -D + 0.12 + y - 0.2 * (z - 0.42), z), w = (2 * W - 0.08) / backs;
  for (let i = 0; i < backs; i++) {
    const c = -W + 0.04 + (i + 0.5) * w, top = high - (backs > 1 && i !== (backs - 1) / 2 ? 0.08 : 0), r = [w / 2 - 0.035, (top - 0.5) / 2], m = 0.5 + r[1], round_ = (k) => Array.from({ length: 28 }, (_, j) => { const q = (j * 2 * PI) / 28, e = (v) => sign(v) * abs(v) ** 0.72; return on(c + r[0] * k * e(cos(q)), 0, m + r[1] * k * e(sin(q))); });
    cushion(b, paint, on, [c - r[0] * 0.95, c + r[0] * 0.95], [-0.05, 0.07], [m - r[1] * 0.95, m + r[1] * 0.95], { square: 0.5, n: 20, m: 10 });
    b.pipe(M, round_(1), 0.02, { closed: true, bend: 0.01, n: 7 });
    for (const [x, z] of [[0, 0], [-0.5, 0], [0.5, 0], [-0.25, 0.42], [0.25, 0.42], [-0.25, -0.42], [0.25, -0.42]]) b.ball(paint, on(c + x * r[0], 0.066 - 0.018 * hypot(x, z), m + z * r[1]), 0.011, 5);
    // A carved crest.
    for (const s of both) b.pipe(M, [on(c, 0.01, top + 0.045), on(c + s * 0.05, 0.01, top + 0.035), on(c + s * 0.1, 0.01, top - 0.005)], 0.014, { bend: 0.03, n: 6 });
    b.ball(M, on(c, 0.012, top + 0.04), 0.024, 6);
  }
  for (const s of both) {
    b.pipe(M, [on(s * (W - 0.03), 0, 0.74), put(s * (W + 0.0), 0.02, 0.69), put(s * (W - 0.01), D - 0.12, 0.67), put(s * (W - 0.05), D - 0.06, 0.55), put(s * (W - 0.045), D - 0.055, 0.34)], 0.021, { bend: 0.09, n: 8 });
    cushion(b, paint, put, s > 0 ? [W - 0.04, W + 0.025] : [-W - 0.025, -W + 0.04], [-0.1, D - 0.18], [0.67, 0.725], { n: 12, m: 6 });
  }
}
export function rocker(b, put) {
  const lean = (x, y, z) => put(x, y - 0.2 * max(0, z - 0.42), z);
  toned(b, 0.9, () => {
    piece(b, "ash", put, [-0.24, 0.24], [-0.22, 0.24], [0.4, 0.43]);
    cushion(b, "moss", put, [-0.2, 0.2], [-0.18, 0.2], [0.415, 0.475], { square: 0.25 });
    for (const s of both) {
      b.pipe("ash", [-0.42, -0.25, 0, 0.22, 0.36].map((y) => put(s * 0.24, y, 0.02 + 0.32 * y * y)), 0.014, { bend: 0.08, n: 6 });
      for (const y of [-0.18, 0.2]) b.turned("ash", put(s * 0.24, y * 1.1, 0.03 + 0.3 * y * y), put(s * 0.2, y, 0.4), [[0, 0.012], [0.45, 0.021], [0.55, 0.013], [1, 0.018]], 8);
      b.turned("ash", lean(s * 0.21, -0.2, 0.42), lean(s * 0.23, -0.2, 1.0), [[0, 0.016], [0.4, 0.021], [0.45, 0.014], [0.9, 0.016], [1, 0.022]], 8, 3);
      b.pipe("ash", [lean(s * 0.225, -0.2, 0.67), put(s * 0.27, 0.0, 0.655), put(s * 0.27, 0.22, 0.65)], 0.016, { n: 7 });
      b.turned("ash", put(s * 0.23, 0.16, 0.43), put(s * 0.268, 0.17, 0.645), [[0, 0.01], [0.5, 0.017], [1, 0.01]], 7);
    }
    for (let i = 0; i < 7; i++) b.turned("ash", lean(-0.165 + i * 0.055, -0.2, 0.42), lean(-0.18 + i * 0.06, -0.2, 0.92), [[0, 0.007], [0.4, 0.011], [1, 0.006]], 6);
    piece(b, "ash", lean, [-0.23, 0.23], [-0.215, -0.19], [0.9, 1.02]);
    for (const y of [-0.17, 0.2]) b.rod("ash", put(-0.22, y, 0.2), put(0.22, y, 0.2), 0.009, 0.009, 6);
  });
}
export function stool(b, put, high = 0.5) {
  lathe(b, M, put, [0, 0], 0.12, high - 0.07, [[0, 0.03], [0.2, 0.055], [0.5, 0.03], [0.8, 0.04], [1, 0.03]], 14);
  for (let i = 0; i < 3; i++) { const w = (i * 2 * PI) / 3 + 0.4, o = (r, z) => put(r * cos(w), r * sin(w), z); b.pipe(M, [o(0.02, 0.2), o(0.12, 0.17), o(0.2, 0.02)], 0.018, { bend: 0.06, n: 7 }); }
  b.turned(M, put(0, 0, high - 0.08), put(0, 0, high - 0.05), [[0, 0.15], [1, 0.17]], 22, 1);
  b.turned("plush", put(0, 0, high - 0.05), put(0, 0, high), [[0, 0.17], [0.4, 0.172], [0.8, 0.14], [1, 0.0]], 22);
}
// A round table on three feet, its cloth with a fringe.
export function table(b, put, r = 0.5, high = 0.76) {
  lathe(b, M, put, [0, 0], 0.16, high - 0.04, [[0, 0.05], [0.1, 0.085], [0.3, 0.05], [0.55, 0.07], [0.62, 0.045], [0.9, 0.05], [1, 0.1]], 18);
  for (let i = 0; i < 3; i++) { const w = (i * 2 * PI) / 3 + 0.5, o = (q, z) => put(q * cos(w), q * sin(w), z); b.pipe(M, [o(0.03, 0.24), o(0.2, 0.24), o(0.32, 0.03), o(0.38, 0.03)], 0.027, { bend: 0.09, n: 8 }); }
  b.turned(M, put(0, 0, high - 0.04), put(0, 0, high - 0.012), [[0, r - 0.03], [0.5, r], [1, r - 0.005]], 40, 1);
  const n = 72, fall = [[0, 0, 0], [r * 0.5, 0, 0], [r - 0.01, 0, 0], [r + 0.012, -0.018, 0.2], [r + 0.02, -0.11, 0.8], [r + 0.026, -0.23, 1]];
  b.surface("moss", fall.map(([q, z, k]) => Array.from({ length: n + 1 }, (_, j) => { const w = (j * 2 * PI) / n, e = q + k * 0.022 * sin(w * 13); return put(e * cos(w), e * sin(w), high + z); })));
  toned(b, 1.1, () => { for (let j = 0; j < 90; j++) { const w = (j * 2 * PI) / 90, e = r + 0.026 + 0.022 * sin(w * 13); b.rod("gilt", put(e * cos(w), e * sin(w), high - 0.225), put(e * cos(w), e * sin(w), high - 0.275), 0.003, 0.004, 4); } });
}
// Books that stand side by side from x0 to x1. Some lean on the next.
const SPINES = ["claret", "wine", "green", "olive", "walnut", "leather", "black", "drab", "frame"];
export function books(b, put, [x0, x1], y, z, high = 0.22, seed = 1) {
  let x = x0;
  for (let i = 0; x < x1 - 0.02 && i < 60; i++) {
    const w = 0.018 + 0.03 * chance(i, seed), h = high * (0.72 + 0.28 * chance(seed, i)), d = 0.13 + 0.04 * chance(i, 5), paint = SPINES[(chance(i + 3, seed) * SPINES.length) | 0];
    if (x + w > x1) break;
    toned(b, 0.9 + 0.5 * chance(i, 8), () => { piece(b, paint, put, [x, x + w - 0.0015], [y - d, y], [z, z + h]); });
    if (chance(i, seed + 2) > 0.45) for (const k of [0.14, 0.2, 0.8]) piece(b, "gilt", put, [x + 0.001, x + w - 0.0025], [y, y + 0.0012], [z + h * k, z + h * k + 0.004], 2);
    x += w;
  }
}
export function bookcase(b, g, put, wide = 1.15, high = 2.15) {
  const W = wide / 2, D = 0.28, on = (x, y, z) => put(x, y - D / 2, z);
  toned(b, 0.95, () => {
    piece(b, M, on, [-W, W], [0, D], [0, 0.1]);
    for (const s of both) piece(b, M, on, s > 0 ? [W - 0.03, W] : [-W, -W + 0.03], [0, D], [0.1, high]);
    piece(b, M, on, [-W, W], [0, 0.015], [0.1, high]);
    for (const z of [0.1, 0.62, 0.94, 1.27, 1.6, 1.9]) piece(b, M, on, [-W, W], [0, D - (z > 0.7 ? 0.04 : 0)], [z, z + 0.022]);
    piece(b, M, on, [-W - 0.03, W + 0.03], [0, D + 0.035], [0.62, 0.66]);
    for (const [o, z0, z1] of [[0.02, high - 0.12, high - 0.05], [0.05, high - 0.05, high]]) piece(b, M, on, [-W - o, W + o], [0, D + o], [z0, z1]);
    for (const s of both) {
      const face = (u, o, z) => on(s * u, D + o, z);
      piece(b, M, face, [0.004, W - 0.004], [-0.018, 0], [0.1, 0.62]);
      raised(b, face, [0.05, W - 0.05], [0.16, 0.57], { y: 0, high: 0.012, paint: M });
      b.ball("brass", face(0.03, 0.016, 0.4), 0.011, 6);
      for (const q of [[0.004, 0.045], [W - 0.045, W - 0.004]]) piece(b, M, face, q, [-0.018, 0.004], [0.66, high - 0.12]);
      for (const q of [[0.66, 0.71], [high - 0.18, high - 0.12]]) piece(b, M, face, [0.045, W - 0.045], [-0.018, 0.004], q);
      g.face("white", face(0.045, -0.006, 0.71), face(W - 0.045, -0.006, 0.71), face(W - 0.045, -0.006, high - 0.18), face(0.045, -0.006, high - 0.18));
      b.ball("brass", face(0.024, 0.016, 1.25), 0.009, 6);
    }
  });
  [0.682, 0.962, 1.292, 1.622].forEach((z, i) => books(b, on, [-W + 0.04, W - 0.04 - 0.2 * chance(i, 4)], D - 0.07, z, i < 1 ? 0.24 : 0.25, i * 3 + 2));
}

// --- The parlour organ, with pedals for the bellows, two rows of stops and a tall back. ---
export function organ(kit, b, g, put) {
  const W = 0.58, D = 0.52, on = (x, y, z) => put(x, y - D / 2, z), wood = (tone, draw) => toned(b, tone, draw), box = (x, y, z, paint = M) => piece(b, paint, on, x, y, z);
  wood(0.95, () => {
    box([-W, W], [0, D - 0.1], [0.05, 0.7]);
    box([-W - 0.02, W + 0.02], [0, D - 0.06], [0, 0.07]);
    // Cheeks, with the brackets under the keys.
    for (const s of both) {
      const q = s > 0 ? [W - 0.05, W + 0.01] : [-W - 0.01, -W + 0.05];
      box(q, [0, D], [0.62, 0.9]);
      leg(b, on, [s * (W - 0.02), D - 0.04], 0.0, 0.62, 0.032);
      const e = s * (W - 0.02);
      b.pipe(M, [on(e, D - 0.1, 0.34), on(e, D - 0.05, 0.42), on(e, D - 0.12, 0.5), on(e, D - 0.03, 0.6)], 0.016, { bend: 0.05, n: 6 });
    }
    const face = (x, o, z) => on(x, D - 0.1 + o, z);
    raised(b, face, [-W + 0.06, -0.24], [0.14, 0.62], { y: 0, high: 0.014, paint: M });
    raised(b, face, [0.24, W - 0.06], [0.14, 0.62], { y: 0, high: 0.014, paint: M });
    raised(b, face, [-0.2, 0.2], [0.36, 0.62], { y: 0, high: 0.014, paint: M });
    box([-W + 0.05, W - 0.05], [D - 0.12, D - 0.005], [0.66, 0.7]);
    box([-W + 0.05, W - 0.05], [0.08, 0.26], [0.7, 0.93]);
    box([-W - 0.03, W + 0.03], [-0.0, 0.28], [0.93, 0.96]);
  });
  // The pedals, in carpet.
  for (const s of both) { const f = (x, y, z) => on(s * 0.1 + x, y, z + 0.09 + (D - y) * 0.45); piece(b, "claret", f, [-0.075, 0.075], [D - 0.12, D + 0.1], [0, 0.015]); piece(b, "brass", f, [-0.078, 0.078], [D + 0.09, D + 0.103], [-0.002, 0.018]); }
  // Five octaves, with the black keys where they belong.
  const n = 36, k = (2 * W - 0.12) / n;
  for (let i = 0; i < n; i++) {
    const x = -W + 0.06 + i * k;
    toned(b, 1.1 + 0.08 * chance(i, 4), () => box([x + 0.0008, x + k - 0.0008], [0.3, D - 0.035], [0.7, 0.728], "cream"));
    if (![2, 6].includes(i % 7) && i < n - 1) box([x + k * 0.68, x + k * 1.32], [0.3, D - 0.09], [0.728, 0.74], "black");
  }
  for (let i = 0; i < 11; i++) { const x = -0.42 + i * 0.084; b.turned("walnut", on(x, 0.26, 0.815), on(x, 0.3, 0.815), [[0, 0.007], [0.4, 0.008], [0.5, 0.017], [0.9, 0.018], [1, 0.012]], 12, 3); b.turned("porcelain", on(x, 0.3, 0.815), on(x, 0.3015, 0.815), [[0, 0.011], [1, 0.011]], 10, 3); }
  // The tall back: a mirror between turned posts, shelves for lamps, fretwork, and a crest.
  wood(0.95, () => {
    box([-W, W], [0.02, 0.05], [0.96, 1.9]);
    for (const s of both) {
      for (const x of [0.3, W - 0.03]) b.turned(M, on(s * x, 0.13, 0.96), on(s * x, 0.13, 1.5), [[0, 0.02], [0.08, 0.026], [0.12, 0.014], [0.5, 0.022], [0.88, 0.014], [0.92, 0.026], [1, 0.02]], 10);
      const f = (x, o, z) => on(s * x, 0.05 + o, z);
      raised(b, f, [0.32, W - 0.03], [1.02, 1.42], { y: 0, high: 0.012, paint: M });
      box(s > 0 ? [0.27, W + 0.03] : [-W - 0.03, -0.27], [0.02, 0.2], [1.5, 1.525]);
      b.turned(M, on(s * (W - 0.03), 0.1, 1.9), on(s * (W - 0.03), 0.1, 2.06), [[0, 0.03], [0.2, 0.014], [0.5, 0.032], [0.8, 0.012], [1, 0.002]], 10);
      for (let i = 0; i < 4; i++) b.ring(M, on(s * (0.33 + i * 0.066), 0.052, 1.74), [on(0, 1, 0)[0] - on(0, 0, 0)[0], on(0, 1, 0)[1] - on(0, 0, 0)[1], 0], 0.028, 0.005, 14, 4);
    }
    box([-W - 0.03, W + 0.03], [0.0, 0.16], [1.87, 1.9]);
    // The music lies on a rest that leans back.
    const rest = (x, y, z) => on(x, 0.2 - 0.3 * z + y, 0.97 + z);
    piece(b, M, rest, [-0.22, 0.22], [0, 0.01], [0, 0.26]);
    piece(b, M, rest, [-0.22, 0.22], [0.01, 0.035], [0, 0.015]);
    for (let i = 0; i < 9; i++) { const t = (i - 4) / 4, x = t * 0.3; b.turned(M, on(x, 0.07, 1.9), on(x, 0.07, 1.99 + 0.09 * (1 - t * t)), [[0, 0.012], [0.5, 0.017], [1, 0.006]], 7); }
    b.pipe(M, Array.from({ length: 9 }, (_, i) => { const t = (i - 4) / 4; return on(t * 0.32, 0.07, 1.99 + 0.09 * (1 - t * t)); }), 0.016, { bend: 0.03, n: 7 });
  });
  mirror(kit, b, g, (x, y, z) => on(x, 0.052 + y, z), [-0.24, 0.24], [1.3, 1.8]);
  for (const [x, z] of [[[-0.265, 0.265], [1.8, 1.825]], [[-0.265, 0.265], [1.275, 1.3]], [[-0.265, -0.24], [1.3, 1.8]], [[0.24, 0.265], [1.3, 1.8]]]) box(x, [0.05, 0.075], z, "gilt");
  return on;
}
// Two sheets of music as one sees them from a stool.
export const score = () => drawing(512, 384, (c, w, h) => {
  c.fillStyle = "#ddd2b4";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(80,60,30,.3)";
  c.fillRect(w / 2 - 2, 0, 4, h);
  c.strokeStyle = c.fillStyle = "#2a2118";
  c.textAlign = "center";
  c.font = 'bold 20px Georgia, serif';
  c.fillText("SILVER THREADS", w / 4, 30);
  c.fillText("AMONG THE GOLD", w / 4, 52);
  for (const page of [0, 1]) for (let r = page ? 0 : 1; r < 6; r++) {
    const y = 26 + r * 58, x0 = page * (w / 2) + 20, x1 = x0 + w / 2 - 40;
    c.lineWidth = 1;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x0, y + i * 6); c.lineTo(x1, y + i * 6); c.stroke(); }
    for (let i = 0; i < 13; i++) { const x = x0 + 14 + i * 15.5, q = y + 3 * ((chance(i, r + page * 7) * 8) | 0); c.beginPath(); c.ellipse(x, q, 4, 3, -0.3, 0, 2 * PI); c.fill(); c.beginPath(); c.moveTo(x + 4, q); c.lineTo(x + 4, q - 18); c.stroke(); }
  }
});

// --- The fire: a mantel of slate and marble, an iron arch, coals in a basket. ---
// put looks into the room from the breast. The opening is dark behind.
export function fireplace(b, g, put) {
  const face = (paint, x, y, z, tone = 1) => toned(b, tone, () => piece(b, paint, put, x, y, z));
  // The body of the mantel.
  for (const s of both) {
    const q = (a, c) => (s > 0 ? [a, c] : [-c, -a]);
    face("marble", q(0.46, 0.66), [0, 0.1], [0, 0.12], 0.62), face("marble", q(0.48, 0.64), [0, 0.075], [0.12, 1.06], 0.62);
    raised(b, (x, y, z) => put(s * x, y, z), [0.505, 0.615], [0.2, 0.9], { y: 0.075, high: 0.012, paint: "slate" });
    b.pipe("marble", [[0.0, 0.92], [0.1, 0.98], [0.14, 1.05]].map(([y, z]) => put(s * 0.56, 0.07 + y, z)), 0.045, { bend: 0.05, n: 9 });
  }
  face("marble", [-0.64, 0.64], [0, 0.07], [0.9, 1.06], 0.62), raised(b, put, [-0.42, 0.42], [0.93, 1.03], { y: 0.07, high: 0.01, paint: "slate" });
  face("marble", [-0.76, 0.76], [0, 0.24], [1.08, 1.115], 0.66), face("marble", [-0.72, 0.72], [0, 0.2], [1.06, 1.08], 0.6);
  // The iron plate with its arch, the fireback, and the basket.
  const n = 14, R = 0.27, spring = 0.46, arc = (r, o) => Array.from({ length: n + 1 }, (_, i) => { const w = PI - (PI * i) / n; return put(r * cos(w), o, spring + r * sin(w)); });
  const inner = [put(-R, 0.03, 0.05), ...arc(R, 0.03), put(R, 0.03, 0.05)], rim = [put(-0.48, 0.03, 0.05), ...Array.from({ length: n + 1 }, (_, i) => { const w = PI - (PI * i) / n, k = min(0.48 / max(0.01, abs(cos(w))), 0.45 / max(0.01, abs(sin(w)))); return put(k * cos(w), 0.03, spring + k * sin(w)); }), put(0.48, 0.03, 0.05)], deep = [put(-0.19, -0.26, 0.05), ...arc(0.19, -0.26).map((p) => p), put(0.19, -0.26, 0.05)];
  toned(b, 1.3, () => { for (let i = 1; i < inner.length; i++) b.face("cast", inner[i - 1], inner[i], rim[i], rim[i - 1]); });
  for (let i = 1; i < inner.length; i++) b.face("soot", inner[i - 1], inner[i], deep[i], deep[i - 1]);
  b.face("soot", ...deep);
  b.pipe("cast", [put(-R, 0.035, 0.06), ...arc(R, 0.035), put(R, 0.035, 0.06)], 0.014, { bend: 0.02, n: 7 });
  for (let i = 0; i < 4; i++) b.pipe("cast", [put(-0.22, -0.05, 0.19 + i * 0.045), put(-0.14, 0.035, 0.19 + i * 0.045), put(0.14, 0.035, 0.19 + i * 0.045), put(0.22, -0.05, 0.19 + i * 0.045)], 0.008, { bend: 0.05, n: 5 });
  for (const s of both) b.rod("cast", put(s * 0.16, 0.03, 0.05), put(s * 0.16, 0.03, 0.36), 0.012, 0.012, 6);
  let seed = 7;
  const random = () => chance(seed++, 11);
  for (let i = 0; i < 46; i++) { const x = -0.18 + 0.36 * random(), y = -0.17 + 0.18 * random(), z = 0.19 + 0.13 * random() * (1 - 2 * abs(x)); toned(b, 1, () => b.lump(random() < 0.6 ? "ember" : "coal", put(x, y, z), 0.032 + 0.014 * random(), random)); }
  // Tiles before it, with a brass fender round them.
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) toned(b, 0.8 + 0.4 * chance(i, j), () => piece(b, (i + j) % 2 ? "castGreen" : "brick", put, [-0.54 + i * 0.12 + 0.002, -0.54 + (i + 1) * 0.12 - 0.002], [0.1 + j * 0.09 + 0.002, 0.19 + j * 0.09 - 0.002], [0, 0.012], 16 + 2));
  const fender = [put(-0.6, 0.06, 0.12), put(-0.6, 0.4, 0.12), put(0.6, 0.4, 0.12), put(0.6, 0.06, 0.12)];
  b.pipe("brass", fender, 0.011, { bend: 0.09, n: 8 });
  b.pipe("brass", fender.map(([x, y, z]) => [x, y, z - 0.1]), 0.014, { bend: 0.09, n: 8 });
  for (let i = 0; i <= 20; i++) { const x = -0.5 + i * 0.05; b.rod("brass", put(x, 0.4, 0.02), put(x, 0.4, 0.12), 0.003, 0.003, 5); }
  void g;
}
export function vase(b, put, at, z, high = 0.24, paint = "porcelain", tone = 1) {
  toned(b, tone, () => lathe(b, paint, put, at, z, z + high, [[0, 0.3], [0.04, 0.32], [0.1, 0.2], [0.4, 0.42], [0.62, 0.36], [0.82, 0.16], [0.93, 0.17], [1, 0.27]].map(([k, r]) => [k, r * high]), 20, 2));
}
// A clock for the mantel in the shape of a temple. Its dial is drawn, and stands still.
export function dial(size = 512) {
  return drawing(size, size, (c, w) => {
    const m = w / 2, NUM = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    c.clearRect(0, 0, w, w);
    c.fillStyle = "#e6dcc0";
    c.beginPath(); c.arc(m, m, m - 2, 0, 2 * PI); c.fill();
    c.strokeStyle = c.fillStyle = "#1c1610";
    c.lineWidth = w * 0.006;
    for (const r of [0.93, 0.87]) { c.beginPath(); c.arc(m, m, m * r, 0, 2 * PI); c.stroke(); }
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `bold ${round(w * 0.105)}px Georgia, "Times New Roman", serif`;
    for (let i = 0; i < 60; i++) {
      c.save();
      c.translate(m, m);
      c.rotate((i * PI) / 30);
      c.fillRect(-w * (i % 5 ? 0.002 : 0.006), -m * 0.93, w * (i % 5 ? 0.004 : 0.012), m * 0.06);
      if (i % 5 === 0) c.fillText(NUM[i / 5], 0, -m * 0.72);
      c.restore();
    }
    c.font = `italic ${round(w * 0.05)}px Georgia, serif`;
    c.fillText("Eight Day", m, m * 1.32);
  });
}
// Hands on a dial that looks along the frame of put. Returns what turns them to an hour.
export function clockHands(kit, moves, put, at, r) {
  const [x, y, z] = at, o = put(x, y, z), n = [0, 1].map((i) => put(x, y + 1, z)[i] - o[i]), across = [0, 1].map((i) => put(x + 1, y, z)[i] - o[i]);
  const hands = [[0.52, 0.045, 0.004], [0.8, 0.028, 0.007]].map(([long, wide, out]) => {
    const p = [o[0] + n[0] * out, o[1] + n[1] * out, o[2]], outer = kit.pivot(...p, moves), node = outer.clone(false), b = lining();
    outer.rotation.y = Math.atan2(across[1], across[0]);
    node.position.set(0, 0, 0);
    outer.add(node);
    // Drawn with the right hand of the viewer on x, for the pivot turns it.
    const q = (u, v) => [u * r, 0, v * r];
    b.face("black", q(-wide * 0.5, -0.16), q(wide * 0.5, -0.16), q(wide, long * 0.72), q(0, long), q(-wide, long * 0.72));
    node.add(b.mesh(kit.metal, "Hand"));
    return node;
  });
  return (hour) => { hands[0].rotation.z = -((hour % 12) / 12) * 2 * PI; hands[1].rotation.z = -(hour % 1) * 2 * PI; };
}
export function fern(b, put, high = 0.85, fronds = 30, seed = 3) {
  lathe(b, M, put, [0, 0], 0, high, [[0, 0.13], [0.03, 0.13], [0.06, 0.04], [0.3, 0.03], [0.5, 0.05], [0.7, 0.028], [0.95, 0.04], [0.97, 0.14], [1, 0.14]], 18, 3);
  lathe(b, "bricks", put, [0, 0], high, high + 0.17, [[0, 0.075], [0.8, 0.105], [0.82, 0.118], [1, 0.12], [0.98, 0.1], [0.9, 0.0]], 20);
  for (let i = 0; i < fronds; i++) {
    const w = i * 2.4, long = 0.26 + 0.2 * chance(i, seed), up = 0.32 * (0.35 + 0.65 * chance(seed, i)), n = 11;
    const at = (t, s) => { const r = 0.03 + long * t, z = high + 0.15 + up * (2.4 * t - 2.1 * t * t) - 0.05 * t; return put(r * cos(w) - s * sin(w), r * sin(w) + s * cos(w), z - abs(s) * 0.35); };
    toned(b, 0.75 + 0.6 * chance(i, 9), () => { for (let k = 1; k < n; k++) { const t = k / n, e = 0.062 * sin(PI * min(1, t * 1.02 + 0.06)) + 0.006; for (const s of both) b.face("fern", at(t - 0.036, 0), at(t + 0.036, 0), at(t + 0.075, s * e), at(t + 0.02, s * e * 0.9)); } });
  }
}
// A stand for hats and coats, with a mirror and a tray for umbrellas.
export function hats(kit, b, g, put) {
  const W = 0.36, on = (x, y, z) => put(x, y - 0.13, z);
  toned(b, 0.95, () => {
    for (const s of both) { piece(b, M, on, s > 0 ? [W - 0.05, W] : [-W, -W + 0.05], [0, 0.04], [0, 2.0]); b.turned(M, on(s * (W - 0.025), 0.02, 2.0), on(s * (W - 0.025), 0.02, 2.14), [[0, 0.03], [0.25, 0.014], [0.55, 0.032], [1, 0.002]], 10); b.pipe(M, [on(s * (W - 0.03), 0.04, 0.72), on(s * (W + 0.0), 0.16, 0.74), on(s * (W - 0.03), 0.26, 0.6), on(s * (W - 0.03), 0.24, 0.05)], 0.014, { bend: 0.07, n: 7 }); }
    for (const [z0, z1] of [[0.08, 0.14], [0.82, 0.9], [1.76, 1.86]]) piece(b, M, on, [-W + 0.05, W - 0.05], [0, 0.035], [z0, z1]);
    raised(b, on, [-W + 0.06, W - 0.06], [0.16, 0.7], { y: 0.0, high: 0.014, paint: M });
    piece(b, M, on, [-W + 0.05, W - 0.05], [0.0, 0.012], [0.14, 0.82]);
    piece(b, M, on, [-0.17, 0.17], [0.03, 0.24], [0.72, 0.745]);
    raised(b, on, [-0.3, 0.3], [1.87, 1.98], { y: 0.01, high: 0.02, paint: M });
    b.pipe(M, Array.from({ length: 9 }, (_, i) => { const t = (i - 4) / 4; return on(t * 0.3, 0.025, 2.0 + 0.12 * (1 - t * t)); }), 0.02, { bend: 0.03, n: 7 });
  });
  mirror(kit, b, g, (x, y, z) => on(x, 0.012 + y, z), [-0.2, 0.2], [0.96, 1.7]);
  for (const [x, z] of [[[-0.225, 0.225], [1.7, 1.73]], [[-0.225, 0.225], [0.93, 0.96]], [[-0.225, -0.2], [0.96, 1.7]], [[0.2, 0.225], [0.96, 1.7]]]) piece(b, M, on, x, [0, 0.035], z);
  piece(b, "iron", on, [-W + 0.06, W - 0.06], [0.03, 0.23], [0.03, 0.045]);
  const hook = (x, z) => { b.pipe("brass", [on(x, 0.03, z), on(x, 0.13, z - 0.015), on(x, 0.15, z + 0.05)], 0.006, { bend: 0.03, n: 6 }); b.ball("brass", on(x, 0.15, z + 0.055), 0.012, 6); };
  for (const s of both) for (const z of [1.1, 1.62]) hook(s * 0.285, z);
  // A bowler, a straw hat, a dark coat, an umbrella and a stick.
  const hat = (paint, x, z, crown, brim, high, tone = 1) => toned(b, tone, () => { b.turned(paint, on(x, 0.17, z), on(x, 0.17, z + high), [[0, brim], [0.06, brim], [0.08, crown], [0.6, crown * 0.96], [0.86, crown * 0.72], [1, 0]], 24, 2); b.turned("black", on(x, 0.17, z + high * 0.1), on(x, 0.17, z + high * 0.32), [[0, crown + 0.002], [1, crown + 0.001]], 24); });
  hat("soot", -0.285, 1.66, 0.085, 0.135, 0.13, 2), hat("split", 0.285, 1.655, 0.085, 0.15, 0.09);
  toned(b, 0.9, () => drape(b, "frame", (x, y, z) => on(x, 0.12 + y, z), 0.17, 0.4, 1.12, 0.38, { folds: 3, deep: 0.03, wide: (t) => 0.45 + 0.55 * min(1, t * 3) }));
  b.rod("black", on(-0.2, 0.13, 0.05), on(-0.23, 0.16, 0.78), 0.012, 0.034, 10), b.rod("bronze", on(-0.23, 0.16, 0.78), on(-0.235, 0.165, 0.9), 0.006, 0.006, 6), b.ball("brass", on(-0.236, 0.166, 0.91), 0.02, 6);
  b.rod("walnut", on(-0.08, 0.12, 0.05), on(-0.1, 0.17, 0.92), 0.009, 0.011, 7), b.ball("bright", on(-0.1, 0.17, 0.93), 0.02, 7);
}
// A chest of drawers.
export function drawers(b, put, wide, deep, high, { rows = 3, paint = M, foot = 0.08, split = true } = {}) {
  const W = wide / 2, D = deep / 2, h = (high - foot - 0.05) / rows;
  piece(b, paint, put, [-W, W], [-D, D - 0.02], [foot, high - 0.03]);
  piece(b, paint, put, [-W - 0.02, W + 0.02], [-D, D + 0.015], [high - 0.03, high]);
  for (const s of both) for (const y of [-D + 0.04, D - 0.05]) lathe(b, paint, put, [s * (W - 0.04), y], 0, foot, [[0, 0.02], [0.5, 0.035], [1, 0.03]], 10);
  for (let i = 0; i < rows; i++) {
    const two = split && i === rows - 1, z = [foot + 0.015 + i * h, foot + (i + 1) * h];
    for (const [a, c] of two ? [[-W + 0.03, -0.01], [0.01, W - 0.03]] : [[-W + 0.03, W - 0.03]]) {
      toned(b, b.shade * (0.9 + 0.2 * chance(i, a)), () => { piece(b, paint, put, [a, c], [D - 0.03, D - 0.004], z); raised(b, put, [a + 0.012, c - 0.012], [z[0] + 0.012, z[1] - 0.012], { y: D - 0.004, high: 0.007, edge: 0.012, paint }); });
      for (const x of two ? [(a + c) / 2] : [a + (c - a) * 0.22, c - (c - a) * 0.22]) b.turned("brass", put(x, D, (z[0] + z[1]) / 2), put(x, D + 0.028, (z[0] + z[1]) / 2), [[0, 0.007], [0.4, 0.007], [0.7, 0.016], [1, 0.006]], 10, 3);
    }
  }
}
// A glass of brass on three legs. The tube is a thing of its own, for it turns about the top of
// the stand. It looks along y.
export function spyglass(b, tube, put, high = 1.25, bead = 0.075) {
  const at = (s) => put(0, s, high);
  for (let i = 0; i < 3; i++) { const w = (i * 2 * PI) / 3 + PI / 2, o = (r, z) => put(r * cos(w), r * sin(w), z); b.rod("mahogany", o(0.28, 0), o(0.03, high - 0.13), 0.011, 0.017, 8); b.rod("brass", o(0.29, 0), o(0.272, 0.05), 0.006, 0.013, 8); b.rod("brass", o(0.0, 0.62), o(0.16, 0.56), 0.004, 0.004, 5); }
  b.turned("brass", put(0, 0, high - 0.15), put(0, 0, high - 0.03), [[0, 0.045], [0.3, 0.045], [0.4, 0.016], [1, 0.02]], 16, 1);
  // From the eyepiece to the object glass: its cup, the eyepiece, the draw with its collar, the
  // barrel in leather between two rings, and the cap. The steps are sharp, for one looks along them.
  const rings = [[-0.44, 0.0205], [-0.437, 0.0225], [-0.415, 0.0225], [-0.413, 0.0195], [-0.413, 0.0165], [-0.372, 0.0165], [-0.372, 0.018], [-0.235, 0.018], [-0.235, 0.0245], [-0.232, 0.026], [-0.222, 0.026], [-0.219, 0.0245], [-0.075, 0.0245], [-0.075, 0.032], [-0.071, 0.0335], [-0.06, 0.0335], [-0.056, 0.031], [0.345, 0.031], [0.345, 0.035], [0.35, 0.037], [0.42, 0.037], [0.42, 0.033]];
  tube.turned("brass", at(0), at(1), rings, 32);
  tube.turned("black", at(0), at(1), [[-0.434, 0], [-0.434, 0.007], [-0.44, 0.0165], [-0.44, 0.0205]], 32);
  tube.turned("leather", at(-0.05), at(0.34), [[0, 0.031], [0, 0.0325], [1, 0.0325], [1, 0.031]], 32);
  tube.turned("jacket", at(0.417), at(0.419), [[0, 0.033], [1, 0.0]], 24);
  // The bead on its far end, over which one points it.
  tube.rod("brass", put(0, 0.405, high + 0.034), put(0, 0.405, high + bead - 0.003), 0.0022, 0.0014, 6), tube.ball("bright", put(0, 0.405, high + bead), 0.0034, 8);
}
// A wooden case with lettering burnt into its side, or a lid.
export function crate(kit, b, put, wide, deep, high, words, { paint = "crate", tone = 0.8 } = {}) {
  const W = wide / 2, D = deep / 2, n = max(2, round(high / 0.13));
  toned(b, 0.3, () => piece(b, paint, put, [-W + 0.012, W - 0.012], [-D + 0.012, D - 0.012], [0, high - 0.012]));
  for (let i = 0; i < n; i++) toned(b, tone * (0.75 + 0.4 * chance(i, wide)), () => piece(b, paint, put, [-W, W], [-D, D], [(i * high) / n + 0.005, ((i + 1) * high) / n - 0.005]));
  toned(b, tone * 1.05, () => { for (const s of both) piece(b, paint, put, s > 0 ? [W - 0.07, W + 0.003] : [-W - 0.003, -W + 0.07], [-D - 0.014, D + 0.014], [0, high]); });
  if (!words) return;
  const text = drawing(512, 160, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#1d130b";
    c.textAlign = "center";
    c.textBaseline = "middle";
    words.forEach((t, i) => { c.font = `bold ${i ? 40 : 58}px Rockwell, "Courier New", Georgia, serif`; c.fillText(t, w / 2, words.length > 1 ? 50 + i * 62 : h / 2, w - 20); });
  });
  const lw = min(wide - 0.17, high * 2.6);
  kit.hang(plate(kit.paper(text), put(0, D + 0.004, high * 0.5), [0, 1, 2].map((i) => put(-1, 0, 0)[i] - put(0, 0, 0)[i]).map((v) => -v), [0, 0, 1], lw, (lw * 160) / 512));
}
export function hatBox(b, put, at, z, r, high, paint) {
  b.turned(paint, put(...at, z), put(...at, z + high * 0.78), [[0, r], [1, r]], 24, 2);
  b.turned(paint, put(...at, z + high * 0.74), put(...at, z + high), [[0, r + 0.006], [0.94, r + 0.006], [1, r]], 24, 3);
  b.pipe("rope", [put(at[0] - r - 0.007, at[1], z), put(at[0] - r - 0.007, at[1], z + high + 0.004), put(at[0] + r + 0.007, at[1], z + high + 0.004), put(at[0] + r + 0.007, at[1], z)], 0.0025, { bend: 0.01, n: 4 });
}
// A form on which somebody made dresses.
export function dressForm(b, put) {
  const waist = [[0.86, 0.17, 0.12], [0.92, 0.18, 0.13], [1.02, 0.125, 0.1], [1.1, 0.13, 0.105], [1.24, 0.17, 0.135], [1.34, 0.165, 0.12], [1.42, 0.15, 0.085], [1.47, 0.06, 0.055], [1.54, 0.05, 0.05]];
  b.surface("linen", waist.map(([z, x, y]) => Array.from({ length: 25 }, (_, j) => { const w = (j * 2 * PI) / 24; return put(x * cos(w), y * sin(w) + (z > 1.15 && z < 1.35 && sin(w) > 0 ? 0.02 : 0), z); })));
  lathe(b, "walnut", put, [0, 0], 1.54, 1.6, [[0, 0.05], [0.3, 0.052], [0.6, 0.02], [1, 0.012]], 14, 3);
  lathe(b, "walnut", put, [0, 0], 0.1, 0.9, [[0, 0.03], [0.1, 0.022], [0.5, 0.028], [1, 0.018]], 10);
  for (let i = 0; i < 3; i++) { const w = (i * 2 * PI) / 3; b.pipe("walnut", [put(0, 0, 0.18), put(0.13 * cos(w), 0.13 * sin(w), 0.14), put(0.24 * cos(w), 0.24 * sin(w), 0.015)], 0.015, { bend: 0.05, n: 6 }); }
  // A skirt that hangs from its waist.
  const fold = (r, z, k) => Array.from({ length: 61 }, (_, j) => { const w = (j * 2 * PI) / 60, e = r + k * 0.018 * sin(w * 15); return put(e * cos(w), e * 0.85 * sin(w), z); });
  toned(b, 1.2, () => b.surface("wine", [fold(0.128, 1.03, 0), fold(0.17, 0.9, 0.5), fold(0.21, 0.6, 1), fold(0.24, 0.28, 1.4)]));
}
export function cradle(b, put) {
  const lean = (s) => (x, y, z) => put(x, s * (0.16 + 0.35 * (z - 0.12)) + y, z);
  toned(b, 0.95, () => {
    for (const s of both) piece(b, "walnut", lean(s), [-0.42, 0.42], [-0.01, 0.01], [0.12, 0.44]);
    piece(b, "walnut", put, [-0.42, 0.42], [-0.16, 0.16], [0.11, 0.13]);
    for (const [x, h] of [[-0.42, 0.44], [0.42, 0.66]]) b.face("walnut", put(x, -0.16, 0.12), put(x, 0.16, 0.12), put(x, 0.27, 0.44), put(x, 0.2, h), put(x, -0.2, h), put(x, -0.27, 0.44));
    for (const x of [-0.3, 0.3]) b.pipe("walnut", [-0.34, -0.17, 0, 0.17, 0.34].map((y) => put(x, y, 0.025 + 0.7 * y * y)), 0.02, { bend: 0.08, n: 6 });
  });
  cushion(b, "linen", put, [-0.38, 0.38], [-0.17, 0.17], [0.13, 0.27], { square: 0.3 });
}
export function wheel(b, put) {
  // For spinning: the wheel, its bench on three legs, and the distaff.
  const c = [-0.18, 0, 0.62], across = [0, 1].map((i) => put(0, 1, 0)[i] - put(0, 0, 0)[i]);
  b.ring("ash", put(...c), [...across, 0], 0.26, 0.018, 34, 7);
  b.turned("ash", put(c[0], -0.05, c[2]), put(c[0], 0.05, c[2]), [[0, 0.02], [0.3, 0.038], [0.7, 0.038], [1, 0.02]], 14, 1);
  for (let i = 0; i < 10; i++) { const w = (i * PI) / 5; b.turned("ash", put(c[0] + 0.03 * cos(w), 0, c[2] + 0.03 * sin(w)), put(c[0] + 0.25 * cos(w), 0, c[2] + 0.25 * sin(w)), [[0, 0.008], [0.4, 0.014], [0.6, 0.008], [1, 0.01]], 7); }
  const top = (x, y, z) => put(x, y, 0.36 - x * 0.22 + z);
  piece(b, "ash", top, [-0.42, 0.42], [-0.07, 0.07], [0, 0.03]);
  for (const s of both) b.turned("ash", top(c[0], s * 0.06, 0.02), put(c[0], s * 0.055, 0.67), [[0, 0.018], [0.5, 0.012], [1, 0.018]], 8);
  for (const [x, y] of [[-0.36, 0.13], [-0.36, -0.13], [0.36, 0]]) b.turned("ash", put(x * 1.15, y, 0), top(x * 0.9, y * 0.35, 0), [[0, 0.012], [0.5, 0.02], [1, 0.014]], 8);
  b.turned("ash", top(0.3, 0, 0.02), put(0.33, 0, 0.98), [[0, 0.014], [0.5, 0.009], [1, 0.012]], 8);
  b.turned("sawdust", put(0.325, 0, 0.72), put(0.33, 0, 0.98), [[0, 0.012], [0.3, 0.05], [0.7, 0.045], [1, 0.008]], 14);
}
