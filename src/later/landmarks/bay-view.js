// The Bay View Brewery and Grant Street before it, about 1901.
//
// bay-view-malt, bay-view-cellars, bay-view-boilers, bay-view-elevator, grant-street-saloon,
// south-canal-trestle: the plan is sheet 76 of the Sanborn map of 1904, and corners below are given in the
// pixels of that reading. Heights, windows, roofs and the trestle are read in photographs EL, EM and EN, whose
// cameras seattle/fits/fit_bay_view.py solves. Heights are good to about a metre. The sides to the hill
// and what stands behind other walls are guesses.
//
// `place` turns a point into the frame of a record: metres east and north of the middle of the road, and metres above its planks.
import { register } from "./index.js";
import { gap, pipe } from "./works-parts.js";

const COS = Math.cos((32.5 * Math.PI) / 180), SIN = Math.sin((32.5 * Math.PI) / 180), PLANKS = -51.5;
function place(kit, record, shift = [0, 0, 0]) {
  // The page for a model alone sets it down elsewhere and keeps its place in `was`.
  const { at: [px, py], turn, floor } = record.was?.at ? record.was : record, r = (turn * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const at = (x, y, ...z) => {
    const e = 967.5 + x, n = -3574 + y, a = COS * e + SIN * n - px, b = COS * n - SIN * e - py;
    return [a * c + b * s, b * c - a * s, ...z.map((h) => h + PLANKS - floor)];
  };
  at.map = (x, y, ...z) => {
    const n = (1000 - y) / 11.12;
    return at((x - 574) / 11.12 + shift[0] - shift[2] * (n - 5), n + shift[1], ...z);
  };
  at.z = (h) => h + PLANKS - floor;
  return at;
}
const brick = (kit, more = {}) => kit.facade({ on: "brick", paint: "pinkbrick", trim: "sandstone", window: "tall", foot: "stone", storeys: 1, first: 9, bays: 0, lit: 0.35, ...more });
const wood = (kit, more = {}) => kit.facade({ on: "clapboard", paint: "weathered", trim: "weathered", window: "sash", foot: "posts", storeys: 1, first: 9, bays: 0, lit: 0.35, ...more });
const long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const middle = (path) => [path.reduce((s, p) => s + p[0], 0) / path.length, path.reduce((s, p) => s + p[1], 0) / path.length];

// A window in a wall, with a round or a flat head.
function light(kit, a, b, x, z0, z1, { wide = 0.9, round = false, trim = "sandstone", skin = trim === "white" ? "plain/iron" : "glass/black" } = {}) {
  // Panes that mirror the sky would vanish in a white wall. The photographs have them dark.
  const p = kit.onWall(a, b), l = x - wide / 2, r = x + wide / 2, spring = round ? z1 - wide / 2 : z1;
  kit.quad(p(l, z0, 0.04), p(r, z0, 0.04), p(r, spring, 0.04), p(l, spring, 0.04), skin);
  if (round) kit.plane(Array.from({ length: 9 }, (_, i) => p(x + (wide / 2) * Math.cos((i * Math.PI) / 8), spring + (wide / 2) * Math.sin((i * Math.PI) / 8), 0.04)), skin);
  kit.fine(() => {
    kit.bar(p, l - 0.12, r + 0.12, z0 - 0.16, z0, 0.12, "plain/" + trim);
    if (round) kit.arch(a, b, { at: x, foot: z0, wide, high: z1 - z0, thick: 0.22, out: 0.1, skin: "brick/" + trim, head: 0 });
    else kit.bar(p, l - 0.12, r + 0.12, z1, z1 + 0.2, 0.1, "plain/" + trim);
    kit.bar(p, l, r, (z0 + spring) / 2 - 0.03, (z0 + spring) / 2 + 0.03, 0.07, "plain/white");
  });
}
// Brick walls up to z with a flat roof behind a corbelled cornice.
function mass(kit, path, z, { rise = 0.5, from = 0, f = brick(kit), cap = "sandstone", roof = true } = {}) {
  kit.walls(path, z - from, f, { from });
  if (roof) kit.flat(path, z - 0.35, "tarroof/tar");
  kit.cornice(path, z - 0.75, { high: 0.75, out: 0.28, skin: "brick/pinkbrick", style: "corbel" });
  if (rise) kit.parapet(path, z, rise, "brick/pinkbrick", { cap });
}
function piers(kit, a, b, z0, z1, n) {
  const p = kit.onWall(a, b), l = long(a, b);
  kit.fine(() => { for (let i = 0; i <= n; i++) { const x = Math.min(l - 0.3, Math.max(0.3, (l * i) / n)); kit.bar(p, x - 0.3, x + 0.3, z0, z1, 0.13, "brick/pinkbrick"); } });
}
// A roof of four slopes over any four corners.
function hipped(kit, path, z, rise, { over = 0.4, skin = "roof/shingle", trim = "weathered" } = {}) {
  const m = middle(path), out = path.map((q, i) => { const p = path[(i + 3) % 4], r = path[(i + 1) % 4], a = long(p, q), b = long(r, q); return [q[0] + ((q[0] - p[0]) / a + (q[0] - r[0]) / b) * over, q[1] + ((q[1] - p[1]) / a + (q[1] - r[1]) / b) * over]; });
  out.forEach((q, i) => kit.plane([[...q, z], [...out[(i + 1) % 4], z], [...m, z + rise]], skin));
  kit.band(path, z - 0.18, z, over, "plain/" + trim);
}
// A gable roof over four corners, its ridge from the middle of the first side to that of the third.
function gabled(kit, [a, b, c, d], z, rise, { over = 0.35, skin = "roof/shingle", f } = {}) {
  const half = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], m = half(a, b), n = half(c, d), l = long(m, n), w = long(a, b) / 2;
  const e = [(n[0] - m[0]) / l, (n[1] - m[1]) / l], g = [(b[0] - a[0]) / (2 * w), (b[1] - a[1]) / (2 * w)], drop = (over * rise) / w;
  const at = (s, o, y) => [m[0] + e[0] * s + g[0] * o, m[1] + e[1] * s + g[1] * o, y], lo = z - drop + 0.06, hi = z + rise + 0.06;
  kit.plane([at(-over, w + over, lo), at(l + over, w + over, lo), at(l + over, 0, hi), at(-over, 0, hi)], skin);
  kit.plane([at(l + over, -w - over, lo), at(-over, -w - over, lo), at(-over, 0, hi), at(l + over, 0, hi)], skin);
  if (f) { kit.wall(a, b, 0.02, f, { from: z, foot: 0, gable: rise }); kit.wall(c, d, 0.02, f, { from: z, foot: 0, gable: rise }); }
}

register("bay-view-malt", (kit, record) => {
  // From the north: the engine house of two floors, the malt kiln of four under its ventilator, and the malt house of three.
  const at = place(kit, record, [1.15, -0.8, -0.03]), q = (...p) => p.map(([x, y]) => at.map(x, y)), z = at.z;
  const engine = q([1042, 762], [1058, 650], [1207, 667], [1192, 783]), kiln = q([1030, 865], [1042, 760], [1190, 785], [1178, 887]), malt = q([990, 1155], [1030, 865], [1175, 887], [1137, 1175]);
  // Corners run counterclockwise seen from above: south west, south east, north east, north west.
  const turn = ([sw, nw, ne, se]) => [nw, sw, se, ne], E = turn(engine), K = turn(kiln), M = turn(malt);
  mass(kit, E, z(15.4));
  mass(kit, K, z(20.65), { rise: 0, roof: false });
  mass(kit, M, z(14.75), { rise: 0.4 });
  hipped(kit, K, z(20.7), 2.3, { over: 0.35, skin: "slateroof/slateroof", trim: "sandstone" });
  // The west front along the track, and the north end.
  const wall = ([a, b]) => long(a, b), we = wall(E), wk = wall(K), wm = wall(M);
  for (const k of [0.2, 0.4, 0.6]) light(kit, E[0], E[1], we * k + 0.8, z(10.3), z(12.7), { round: true, wide: 0.75 });
  for (const k of [0.25, 0.75]) light(kit, E[0], E[1], we * k, z(6.2), z(8.3), { round: true });
  for (const k of [0.36, 0.66]) for (const [lo, hi] of [[8, 9.7], [11.6, 13.2], [14.7, 16.3], [16.9, 18.5]]) light(kit, K[0], K[1], wk * k, z(lo), z(hi), { wide: 0.6 });
  for (let i = 0; i < 5; i++) {
    const x = 1.6 + i * 5.7;
    light(kit, M[0], M[1], x, z(11.2), z(13.4), { round: true, wide: 1 });
    light(kit, M[0], M[1], x, z(6.6), z(8.4), { wide: 0.9 });
  }
  piers(kit, E[0], E[1], 0, z(14.5), 2), piers(kit, K[0], K[1], 0, z(19.8), 1), piers(kit, M[0], M[1], 0, z(13.9), 5);
  light(kit, E[3], E[0], wall([E[3], E[0]]) * 0.18, z(11.2), z(13), { wide: 0.95 });
  light(kit, E[3], E[0], wall([E[3], E[0]]) * 0.62, z(11.2), z(13), { wide: 0.95 });
  // The south end, pale in EL, with small windows under the roof and a door.
  const s = wall([M[1], M[2]]);
  for (const x of [2.8, 6.8, 10.8]) light(kit, M[1], M[2], x, z(10.6), z(11.7), { wide: 1 });
  gap(kit, M[1], M[2], s - 2.6, { from: z(5.4), wide: 1.7, high: 2.3, trim: "white" });
  // The ventilator of the kiln: a shaft of boards, an open lantern and a bell of a roof with a tall point.
  const v = at.map(1089, 818);
  kit.cylinder(v, z(21.2), z(29.6), 1.42, 1.3, { sides: 8, skin: "boards/white" });
  kit.lathe(v, [[1.3, z(29.4)], [1.75, z(29.7)], [1.75, z(29.95)], [0.9, z(30)]], { sides: 8, skin: "plain/weathered" });
  kit.cylinder(v, z(29.9), z(31.4), 0.75, 0.75, { sides: 8, skin: "plain/black" });
  kit.fine(() => { for (let i = 0; i < 8; i++) { const t = ((i + 0.5) * Math.PI) / 4; kit.post([v[0] + 1.45 * Math.cos(t), v[1] + 1.45 * Math.sin(t)], z(29.9), z(31.5), 0.16, "plain/white"); } });
  kit.spire(v, 1.75, z(31.4), 1.5, { sides: 8, over: 0.35, bell: 0.15, skin: "slateroof/slateroof", trim: "white", finial: 1.4 });
  // Two boxes of boards on the roof, for the head of the lift and the grain.
  const box = (corner, top, rise, skin) => { const [a, b, c, d] = q(...corner); kit.walls([a, b, c, d], z(top) - z(14.4), wood(kit, { on: "clapboard", paint: "buff", trim: "brown" }), { from: z(14.4), foot: 0 }); hipped(kit, [a, b, c, d], z(top), rise, { over: 0.45, skin, trim: "brown" }); return [a, b, c, d]; };
  const T = box([[1067, 872], [1060, 920], [1132, 929], [1138, 882]], 27.1, 1.3, "roof/shingle"), B = box([[1037, 1102], [1030, 1158], [1090, 1167], [1097, 1110]], 21.8, 0.9, "roof/shingle");
  for (const x of [1.8, 4.6]) light(kit, T[1], T[2], x, z(23.8), z(25.2), { wide: 0.8, trim: "brown" });
  light(kit, T[1], T[2], 2.9, z(18), z(19.4), { wide: 0.8, trim: "brown" });
  light(kit, T[2], T[3], 2.2, z(23.8), z(25.2), { wide: 0.7, trim: "brown" });
  for (const x of [1.4, 3.4]) for (const y of [15.5, 18.8]) light(kit, B[2], B[3], x, z(y), z(y + 1.4), { wide: 0.7, trim: "brown" });
  // The condenser house on the roof of the engines.
  const C = q([1097, 718], [1090, 768], [1180, 779], [1187, 730]);
  kit.walls(C, 2.4, wood(kit), { from: z(15.05), foot: 0 });
  kit.flat(C, z(17.45), "tarroof/tar");
});

register("bay-view-cellars", (kit, record) => {
  // From the north: the brew house, the high cellars of five floors with battlements, and the fermenting cellars.
  const at = place(kit, record, [0.6, -0.1, 0]), q = (...p) => p.map(([x, y]) => at.map(x, y)), z = at.z;
  const H = q([1300, 690], [1287, 852], [1418, 872], [1432, 706]), F = q([1240, 850], [1226, 938], [1406, 962], [1419, 873]), S = q([1226, 936], [1190, 1185], [1365, 1210], [1406, 960]);
  mass(kit, H, z(18.4), { rise: 0.35 });
  mass(kit, F, z(30.6), { rise: 0.5 });
  mass(kit, S, z(24.3), { rise: 0, roof: false });
  // The brew house faces the yard with a gable over its middle, slim round windows and a wide arch below.
  const [a, b] = H, w = long(a, b), p = kit.onWall(a, b);
  kit.fine(() => kit.band([a, b], z(13.2), z(13.55), 0.12, "brick/sandstone", { closed: false }));
  const g0 = w * 0.16, g1 = w * 0.68;
  kit.plane([p(g0, z(18.7), 0.12), p(g1, z(18.7), 0.12), p((g0 + g1) / 2, z(20.9), 0.12)], "brick/pinkbrick");
  const top = p((g0 + g1) / 2, z(20.9), 0.3), back = p((g0 + g1) / 2, z(20.9), -5);
  kit.plane([p(g0 - 0.2, z(18.6), 0.3), top, back, p(g0 - 0.2, z(18.6), -5)], "tarroof/tar");
  kit.plane([top, p(g1 + 0.2, z(18.6), 0.3), p(g1 + 0.2, z(18.6), -5), back], "tarroof/tar");
  kit.fine(() => { for (const [x, y] of [[g0, g1], [g1, g0]]) kit.beam(p(x, z(18.7), 0.2), p((x + y) / 2, z(20.95), 0.2), 0.3, 0.22, "plain/sandstone", { ends: false }); });
  for (const k of [0.12, 0.31, 0.5, 0.75, 0.9]) light(kit, a, b, w * k, z(14.3), z(17.2), { round: true, wide: 0.75 });
  light(kit, a, b, w * 0.3, z(8.7), z(12.2), { round: true, wide: 3.6 });
  gap(kit, a, b, w * 0.72, { from: z(6.6), wide: 2.4, high: 3, trim: "sandstone" });
  light(kit, H[3], H[0], 4.6, z(14.6), z(16.6), { wide: 1 });
  for (const x of [3.2, 5.6, 8]) light(kit, H[3], H[0], x, z(12.2), z(13), { wide: 0.6 });
  kit.chimney(at.map(1334, 722), z(18), z(24.3), { wide: 1.35, deep: 1.35, skin: "brick/pinkbrick" });
  // The high cellars: battlements to the west, and few windows, for they were kept cold.
  const [c, d] = F, f = kit.onWall(c, d), l = long(c, d);
  for (let i = 0; i < 4; i++) { const x = 0.45 + ((l - 0.9) * i) / 3; kit.box([...f(x - 0.45, 0, 0.18).slice(0, 2), z(29)].map((v, k) => v - (k < 2 ? 0.45 : 0)), [...f(x - 0.45, 0, 0.18).slice(0, 2), z(32.4)].map((v, k) => v + (k < 2 ? 0.45 : 0)), "brick/pinkbrick"); }
  for (const x of [2.2, 5.6]) { light(kit, c, d, x, z(25.4), z(28.6), { round: true, wide: 1 }); light(kit, c, d, x, z(20.6), z(23), { round: true, wide: 1 }); }
  for (const x of [4.4, 9.6]) light(kit, F[3], F[0], x, z(26.8), z(28.6), { wide: 1 });
  light(kit, F[3], F[0], 8.6, z(20.4), z(21.2), { wide: 0.7 });
  // The long roof of the fermenting cellars, seen from its end in EL.
  gabled(kit, [S[1], S[2], S[3], S[0]], z(24.35), 3.7, { over: 0.3, skin: "tarroof/tar", f: brick(kit) });
  for (const [x, y] of [[9.2, 21.6], [9.2, 18.9]]) light(kit, S[1], S[2], x, z(y), z(y + 1.2), { wide: 0.9 });
  const m = long(S[0], S[1]);
  piers(kit, S[0], S[1], 0, z(23.4), 5);
  for (let i = 0; i < 5; i++) light(kit, S[0], S[1], (m * (i + 0.5)) / 5, z(19.5), z(21), { round: true, wide: 0.8 });
});

register("bay-view-boilers", (kit, record) => {
  // One floor, with a turret at each corner, and the chimney of a hundred feet at its north end.
  const at = place(kit, record, [1.15, -0.8, -0.03]), q = (...p) => p.map(([x, y]) => at.map(x, y)), z = at.z;
  const R = q([1090, 490], [1077, 600], [1213, 620], [1228, 508]), w = long(R[0], R[1]);
  mass(kit, R, z(9.7), { rise: 0.25 });
  const turret = ([u, v], top) => { kit.box([u - 0.42, v - 0.42, z(5)], [u + 0.42, v + 0.42, z(top)], "brick/sandstone"); kit.pyramid([u, v], 0.84, z(top), 0.5, { over: 0.1, skin: "brick/sandstone" }); };
  const p = kit.onWall(R[0], R[1]);
  for (const r of R) turret(r, 10.5);
  for (const k of [0.36, 0.64]) turret(p(w * k, 0, 0).slice(0, 2), 11.3);
  light(kit, R[0], R[1], w * 0.5, z(7.8), z(9.6), { round: true, wide: 0.8 });
  gap(kit, R[0], R[1], w * 0.5, { from: z(4.9), wide: 1.4, high: 2.3, trim: "sandstone" });
  light(kit, R[3], R[0], w * 0.4, z(6.7), z(8), { wide: 1.3 });
  // The chimney, on a square foot, eight-sided to the eye and a little narrower at the top.
  const c = at(53.6, 48.2), foot = 2.5;
  kit.box([c[0] - foot, c[1] - foot, -1.5], [c[0] + foot, c[1] + foot, z(9.6)], "brick/pinkbrick");
  kit.fine(() => kit.box([c[0] - foot - 0.15, c[1] - foot - 0.15, z(9.4)], [c[0] + foot + 0.15, c[1] + foot + 0.15, z(9.75)], "brick/sandstone", { under: true }));
  kit.cylinder(c, z(9.7), z(32.1), 1.5, 1.16, { sides: 16, skin: "brick/pinkbrick" });
  kit.lathe(c, [[1.16, z(32)], [1.48, z(32.4)], [1.48, z(33.6)], [1.25, z(34.2)], [0.85, z(34.2)], [0.8, z(33)]], { sides: 16, skin: "brick/pinkbrick" });
  kit.smoke(...c, z(34.2), 0.5, { coal: true });
  // The iron stack beside it, thinner above a collar.
  const i = at(48.8, 36.4);
  pipe(kit, i, z(9.4), z(24.6), { wide: 1.1, guys: 0 });
  kit.lathe(i, [[0.55, z(23.2)], [0.75, z(24)], [0.75, z(25)], [0.3, z(25.4)]], { sides: 12, skin: "plain/iron" });
  pipe(kit, i, z(25), z(31.4), { wide: 0.56, guys: 0 });
});

register("bay-view-elevator", (kit, record) => {
  // Bins of planks laid flat, sheathed, with a lean-to at each end and two heads, and the way to the malt house.
  const at = place(kit, record), z = at.z, f = wood(kit, { on: "boards", paint: "weathered" });
  // West and east corners at a row of the map.
  const row = (y) => { const t = (y - 795) / 322; return [at.map(737 - 34 * t, y), at.map(817.4 - 37 * t, y + 10 + t)]; };
  const [n0, n1, n2, s2, s1, s0] = [795, 837, 895, 1030, 1075, 1117].map(row);
  kit.walls([n0[0], s0[0], s0[1], n0[1]], z(10), f, { foot: -0.6 });
  // Side walls between the ends, higher in the middle.
  for (const [p, q] of [[n1[0], s1[0]], [s1[1], n1[1]]]) kit.wall(p, q, 1.6, f, { from: z(10), foot: 0 });
  const lean = (lo, hi) => {
    const up = (p, h) => [...p, z(h)];
    kit.plane([up(lo[0], 9.95), up(lo[1], 9.95), up(hi[1], 11.65), up(hi[0], 11.65)], "roof/shingle");
    kit.plane([up(hi[0], 11.65), up(hi[0], 9.95), up(lo[0], 9.95)], "boards/weathered");
    kit.plane([up(hi[1], 11.65), up(lo[1], 9.95), up(hi[1], 9.95)], "boards/weathered");
  };
  lean(s0, s1), lean([n0[1], n0[0]], [n1[1], n1[0]]);
  gabled(kit, [n2[1], n2[0], s2[0], s2[1]], z(11.6), 1.1, { over: 0.25 });
  // The heads, where the lifts end, with small windows to the north.
  for (const [p, q] of [[n1, n2], [s2, s1]]) {
    const path = [p[0], q[0], q[1], p[1]];
    kit.walls(path, z(14.5) - z(11.4), f, { from: z(11.4), foot: 0 });
    gabled(kit, [path[3], path[0], path[1], path[2]], z(14.5), 0.7, { over: 0.35, f });
    for (const x of [2.1, 5.4]) light(kit, p[1], p[0], x, z(12.4), z(13.2), { wide: 0.8, trim: "weathered" });
  }
  // The covered way of the grain belt over the tracks.
  const a = at(18, -5.2, 14.2), b = at(39.4, -6.2, 14.5);
  kit.beam(a, b, 1.5, 1.05, "boards/weathered");
  kit.fine(() => { for (const x of [28, 34]) for (const y of [-6.6, -5.4]) kit.post(at(x, y), kit.ground(...at(x, y)) - 0.3, z(13.9), 0.2, "timber/weathered"); });
});

register("grant-street-saloon", (kit, record) => {
  // A white house of two floors with a stepped wall to the south, and behind it a cottage on piles over the flats.
  const at = place(kit, record), z = at.z, white = wood(kit, { paint: "white", trim: "white", storeys: 2, first: 4 });
  const [nw, ne, se, sw] = [at.map(406, 600), at.map(495, 598), at.map(495, 794), at.map(406, 794)], path = [ne, nw, sw, se];
  kit.wall(se, ne, z(8.6), { ...white, bays: 6, ground: "shop" });
  kit.wall(ne, nw, z(8.2), white);
  kit.wall(nw, sw, z(7.7), { ...white, bays: 3 });
  kit.wall(sw, se, z(7.9), white);
  const p = kit.onWall(sw, se), l = long(sw, se);
  for (const [x0, x1, top] of [[0, l * 0.42, 8.55], [l * 0.42, l * 0.78, 9], [l * 0.78, l, 9.45]]) {
    kit.quad(p(x0, z(7.85), 0), p(x1, z(7.85), 0), p(x1, z(top), 0), p(x0, z(top), 0), "clapboard/white");
    kit.quad(p(x1, z(7.85), -0.12), p(x0, z(7.85), -0.12), p(x0, z(top), -0.12), p(x1, z(top), -0.12), "clapboard/white");
    kit.fine(() => kit.bar(p, x0, x1, z(top), z(top) + 0.14, 0.16, "plain/white"));
  }
  // The roof falls to the west behind a false front.
  kit.plane([[...ne, z(8.55)], [...nw, z(7.65)], [...sw, z(7.65)], [...se, z(8.55)]], "tarroof/tar");
  const front = kit.onWall(se, ne), w = long(se, ne);
  kit.quad(front(0, z(8.55), 0), front(w, z(8.55), 0), front(w, z(9.5), 0), front(0, z(9.5), 0), "clapboard/white");
  kit.quad(front(w, z(8.55), -0.12), front(0, z(8.55), -0.12), front(0, z(9.5), -0.12), front(w, z(9.5), -0.12), "clapboard/white");
  kit.cornice([se, ne], z(9.1), { high: 0.5, out: 0.35, skin: "white", closed: false });
  kit.fine(() => kit.letters("SALOON", front(w * 0.3, 0, 0).slice(0, 2), front(w * 0.7, 0, 0).slice(0, 2), z(4.15), 0.5, { ink: "black", out: 0.06 }));
  for (const x of [1.75, 6.4]) for (const y of [0.9, 5.2]) light(kit, sw, se, x, z(y), z(y + 2), { wide: 0.95, trim: "white" });
  for (const [x, y] of [[-10.6, 26], [-12.2, 31]]) kit.cylinder(at(x, y), z(7.8), z(9.9), 0.17, 0.17, { sides: 8, skin: "plain/tin" });
  kit.piles(path, 0, { thick: 0.34, every: 3 });
  // Low rooms against the back, under a roof of boards.
  const back = [at.map(406, 680), at.map(363, 680), at.map(352, 806), at.map(406, 806)];
  kit.walls(back, 1.5, wood(kit, { on: "boards" }));
  kit.plane([[...back[1], z(1.8)], [...back[2], z(1.8)], [...back[3], z(3.4)], [...back[0], z(3.4)]], "roof/plank");
  kit.piles(back, 0, { thick: 0.3, every: 3 });
  // The deck and the cottage: a gable from east to west with a lean room at its west end.
  const deck = [at.map(406, 617), at.map(214, 617), at.map(214, 695), at.map(406, 695)], floor = z(0.67);
  kit.walls(deck.slice(), 0.25, "timber/weathered", { from: floor - 0.27, foot: 0 });
  kit.flat(deck, floor, "deck/plank");
  kit.piles(deck, floor - 0.2, { thick: 0.34, every: 2.7 });
  for (const [a, b] of [[deck[1], deck[2]], [deck[2], at.map(350, 695)]]) kit.rail(a, b, floor, { high: 0.95, skin: "weathered" });
  const home = [at.map(321, 680), at.map(321, 633), at.map(240, 633), at.map(240, 680)], paint = wood(kit, { paint: "cream", trim: "white", foot: "boards" });
  kit.walls(home, 2.3, paint, { from: floor, foot: 0 });
  gabled(kit, home, floor + 2.3, 2.15, { over: 0.45, f: paint });
  const west = [at.map(240, 676), at.map(240, 638), at.map(215, 638), at.map(215, 676)];
  kit.walls(west, 1.95, paint, { from: floor, foot: 0 });
  kit.plane([[...west[0], floor + 2.75], [...west[1], floor + 2.75], [...west[2], floor + 1.95], [...west[3], floor + 1.95]], "tarroof/tar");
  for (const x of [2.7, 4.7]) light(kit, home[3], home[0], x, floor + 0.25, floor + 2.1, { wide: 0.8, trim: "white" });
  kit.chimney(at(-26.2, 31), floor + 4, floor + 5.7, { wide: 0.5, deep: 0.5 });
});

register("south-canal-trestle", (kit, record) => {
  // Two trestles, one on the other, along the edge of the flats, and the flume from the hill that ran out on them.
  const at = place(kit, record), wood = "timber/pile", low = 8, top = 16.4;
  const line = [[-39.5, -26], [-36, 27], [-33.6, 71], [-28.4, 112]], onward = [[-28.4, 112], [-20, 188], [-12.5, 262]];
  const foot = (p) => kit.ground(...p) - 0.8;
  const run = (points, z, wide, every, more = {}) => kit.trestle(points.map(([x, y]) => at(x, y, z)), { wide, every, skin: wood, deck: "deck/weathered", ...more });
  run(line, low, 7, 4.6);
  run(onward, low, 4.5, 4.6);
  // The upper bents: two legs and a cap, a little over two metres apart, tied by a thin rail, for nothing lay on them yet at the south end.
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = Math.round(l / 4.6);
    for (let k = 0; k < n; k++) {
      const x = p[0] + (e[0] * l * k) / n, y = p[1] + (e[1] * l * k) / n, leg = (o, z) => at(x - e[1] * o, y + e[0] * o, z);
      for (const s of [-1, 1]) kit.beam(leg(s * 1.9, low), leg(s * 1.1, top), 0.3, 0.3, wood, { ends: false });
      kit.beam(leg(-1.7, top), leg(1.7, top), 0.32, 0.32, wood);
      kit.fine(() => { for (const s of [-1, 1]) kit.beam(leg(s * 1.7, low + 0.6), leg(-s * 1.1, top - 0.6), 0.07, 0.22, wood, { ends: false }); });
    }
    for (const s of [-1, 1]) kit.beam(at(p[0] - e[1] * s, p[1] + e[0] * s, top + 0.3), at(q[0] - e[1] * s, q[1] + e[0] * s, top + 0.3), 0.16, 0.3, wood);
  }
  // The flume. A box open at the top, on bents, over Grant Street and the tracks.
  const flume = [[-44, -36, 9], [38.5, -68.6, 10.4], [44, -83, 12], [58, -101, 15.5]];
  for (let i = 1; i < flume.length; i++) {
    const [p, q] = [flume[i - 1], flume[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const on = (s, o, h = 0) => at(p[0] + e[0] * s - e[1] * o, p[1] + e[1] * s + e[0] * o, p[2] + ((q[2] - p[2]) * s) / l + h);
    kit.quad(on(0, 0.75), on(0, -0.75), on(l, -0.75), on(l, 0.75), "deck/plank", { both: true });
    for (const o of [-0.75, 0.75]) kit.beam(on(0, o, 0.35), on(l, o, 0.35), 0.1, 0.8, "boards/plank");
    const n = Math.max(1, Math.round(l / 5.5));
    for (let k = 0; k <= n; k++) {
      const s = (l * k) / n, x = p[0] + e[0] * s;
      const ground = foot(on(s, 0).slice(0, 2)), z = on(s, 0)[2];
      // No legs in the roadway.
      if (z - ground < 1.2 || (i === 1 && Math.abs(x) < 7)) continue;
      for (const o of [-1, 1]) kit.beam(on(s, o * 0.8, -0.1), [...on(s, o * (0.8 + (z - ground) * 0.1)).slice(0, 2), ground], 0.26, 0.26, wood, { ends: false });
      kit.fine(() => { kit.beam(on(s, -1.1, -0.2), on(s, 1.1, -0.2), 0.24, 0.26, wood); kit.beam(on(s, 1, -0.5), [...on(s, -1.3).slice(0, 2), Math.max(ground + 0.6, z - 5)], 0.07, 0.2, wood, { ends: false }); });
    }
    kit.fine(() => { for (let s = 1.2; s < l; s += 1.2) for (const o of [-0.85, 0.85]) kit.beam(on(s, o, -0.1), on(s, o, 0.8), 0.09, 0.09, "timber/weathered", { ends: false }); });
  }
  // Where it ends stand the bents of a landing, wider than the rest.
  kit.trestle([at(-46, -20, low), at(-46, -46, low)], { wide: 8, every: 4.4, skin: wood, deck: "deck/weathered" });
  // Lone bents and piles to the south, not yet joined.
  for (const y of [-52, -58, -64]) for (const x of [-42, -38]) kit.cylinder(at(x, y), foot(at(x, y)), at(x, y, 4)[2], 0.16, 0.14, { sides: 6, skin: wood });
});
