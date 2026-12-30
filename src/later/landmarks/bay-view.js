// The Bay View Brewery and Grant Street before it, about 1901.
//
// bay-view-malt, bay-view-cellars, bay-view-boilers, bay-view-elevator, grant-street-saloon,
// south-canal-trestle: the plan is sheet 76 of the Sanborn map of 1904, and corners below are given in the
// pixels of that reading. Heights, windows, roofs and the trestle are read in photographs EL, EM, EN and FC and
// in a view of about 1915, whose cameras seattle/fits/fit_bay_view.py solves together. Two views agree on a
// window to about 15 cm. `SHIFT` is how far each group moved in that solution. The sides to the yard and what
// stands behind other walls are guesses.
//
// `place` turns a point into the frame of a record: metres east and north of the middle of the road, and metres above its planks.
import { register } from "./index.js";
import { gap, pipe } from "./works-parts.js";

const COS = Math.cos((32.5 * Math.PI) / 180), SIN = Math.sin((32.5 * Math.PI) / 180), PLANKS = -51.5;
// East, north and turn of each group, and the point it turns about.
const SHIFT = { malt: [0.81, -0.78, -0.017, 48, 5], cellar: [1.02, -0.02, 0, 66, 5], brew: [1.85, 0.29, 0, 66, 5], elevator: [-1.19, 1.29, 0.039, 17, 4], saloon: [-1.6, -0.17, -0.019, -12, 28] };
function place(kit, record, group) {
  // The page for a model alone sets it down elsewhere and keeps its place in `was`.
  const { at: [px, py], turn, floor } = record.was?.at ? record.was : record, r = (turn * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const at = (x, y, ...z) => {
    const e = 967.5 + x, n = -3574 + y, a = COS * e + SIN * n - px, b = COS * n - SIN * e - py;
    return [a * c + b * s, b * c - a * s, ...z.map((h) => h + PLANKS - floor)];
  };
  at.by = (group) => (x, y, ...z) => {
    const [dx, dy, t, ox, oy] = SHIFT[group] ?? [0, 0, 0, 0, 0], u = (x - 574) / 11.12, v = (1000 - y) / 11.12;
    return at(u + dx - t * (v - oy), v + dy + t * (u - ox), ...z);
  };
  at.map = at.by(group);
  at.z = (h) => h + PLANKS - floor;
  return at;
}
const brick = (kit, more = {}) => kit.facade({ on: "brick", paint: "pinkbrick", trim: "sandstone", window: "tall", foot: "stone", storeys: 1, first: 9, bays: 0, lit: 0.35, ...more });
const wood = (kit, more = {}) => kit.facade({ on: "clapboard", paint: "weathered", trim: "weathered", window: "sash", foot: "posts", storeys: 1, first: 9, bays: 0, lit: 0.35, ...more });
const long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const middle = (path) => [path.reduce((s, p) => s + p[0], 0) / path.length, path.reduce((s, p) => s + p[1], 0) / path.length];

// A window in a wall, with a round or a flat head.
function light(kit, a, b, x, z0, z1, { wide = 0.9, round = false, trim = "sandstone", skin = "plain/iron" } = {}) {
  // Panes that mirror the sky would show pale. The photographs have them dark.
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

// A square pier with a cap in four slopes.
function turret(kit, [u, v], half, z0, z1, skin = "brick/sandstone") {
  kit.box([u - half, v - half, z0], [u + half, v + half, z1], skin);
  kit.pyramid([u, v], 2 * half, z1, half * 1.1, { over: 0.1, skin });
}
// Panes set in a wall by their middle, their foot and their head.
const lights = (kit, a, b, rows, more) => rows.forEach(([x, lo, hi, wide]) => light(kit, a, b, x, lo, hi, { ...more, ...(wide && { wide }) }));

register("bay-view-malt", (kit, record) => {
  // From the north: the engine house, the malt kiln under its ventilator, and the malt house of three floors.
  const at = place(kit, record, "malt"), q = (...p) => p.map(([x, y]) => at.map(x, y)), z = at.z, up = (rows) => rows.map(([x, lo, hi, wide]) => [x, z(lo), z(hi), wide]);
  // Corners run north west, south west, south east, north east.
  const E = q([1058, 650], [1042, 762], [1192, 783], [1207, 667]), K = q([1042, 760], [1030, 865], [1178, 887], [1190, 785]), M = q([1030, 865], [990, 1155], [1137, 1175], [1175, 887]);
  const south = brick(kit, { paint: "buff" });
  mass(kit, E, z(15.33), { rise: 0 });
  mass(kit, K, z(20.79), { rise: 0, roof: false });
  // The end of the malt house to the south was whitewashed or lighter brick, as EL has it.
  kit.wall(M[1], M[2], z(15.6), south);
  for (const [a, b] of [[M[0], M[1]], [M[2], M[3]], [M[3], M[0]]]) kit.wall(a, b, z(15.6), brick(kit));
  kit.flat(M, z(15.15), "tarroof/tar");
  kit.cornice(M, z(14.85), { high: 0.65, out: 0.16, skin: "brick/pinkbrick", style: "corbel" });
  kit.parapet(M, z(15.5), 0.38, "brick/pinkbrick", { cap: "sandstone" });
  // The engine house. Three round windows in a row, a door in an arch and one low window to the track, and two to the north.
  lights(kit, E[0], E[1], up([[2.9, 11.3, 13.45], [5.3, 11.3, 13.45], [7.7, 11.3, 13.45]]), { round: true, wide: 0.95 });
  lights(kit, E[0], E[1], up([[2.57, 5.5, 6.8, 0.95]]));
  light(kit, E[0], E[1], 5.05, z(4.6), z(7.7), { round: true, wide: 1.5 });
  lights(kit, E[3], E[0], up([[3.4, 11.3, 13.4], [7.4, 11.3, 13.4], [11.3, 11.3, 13.4]]), { wide: 1.05 });
  light(kit, E[3], E[0], 10.2, z(4.6), z(8), { round: true, wide: 1.5 });
  // The kiln. Its front has four round windows, a round one below them, and a door between two small lights.
  lights(kit, K[0], K[1], up([[3.7, 17.7, 19.1], [6.3, 17.7, 19.1], [3.7, 15.2, 16.65], [6.3, 15.2, 16.65]]), { round: true, wide: 0.8 });
  lights(kit, K[0], K[1], up([[3.25, 5.5, 6.8, 0.7], [6.95, 5.5, 6.8, 0.7]]));
  light(kit, K[0], K[1], 5.1, z(4.7), z(7.8), { round: true, wide: 1.45 });
  const k = kit.onWall(K[0], K[1]), eye = (r, out) => Array.from({ length: 14 }, (_, i) => k(5.03 + r * Math.cos((i * Math.PI) / 7), z(12.2) + r * Math.sin((i * Math.PI) / 7), out));
  kit.plane(eye(0.72, 0.05), "brick/sandstone"), kit.plane(eye(0.52, 0.08), "glass/black");
  lights(kit, K[3], K[0], up([[7.5, 17.6, 19.05], [10.1, 17.6, 19.05]]), { wide: 1.15 });
  // Pilasters, plain on the two tall houses and close together on the malt house.
  const strip = (a, b, x0, x1, z1, out = 0.14) => kit.fine(() => kit.bar(kit.onWall(a, b), x0, x1, 0, z(z1), out, "brick/pinkbrick"));
  for (const [x0, x1] of [[0, 1.06], [8.2, 9.4]]) strip(K[0], K[1], x0, x1, 20);
  for (const [x0, x1] of [[0, 1], [9.15, 10.1]]) strip(E[0], E[1], x0, x1, 14.5);
  for (let i = 0; i <= 7; i++) strip(M[0], M[1], Math.max(0.05, i * 3.6 - 0.05), Math.min(26.2, i * 3.6 + 0.35), 14.9);
  // Seven small windows on each of three floors.
  for (let i = 0; i < 7; i++) lights(kit, M[0], M[1], up([[2.55 + i * 3.6, 12.45, 14, 0.85], [2.55 + i * 3.6, 9.3, 10.4, 0.8], [2.55 + i * 3.6, 5.9, 6.9, 0.75]]));
  // A gable with lettering stands on the west wall of the kiln, between urns.
  const g = (x, h, o = 0) => k(x, z(h), o), [l, r, m] = [2.6, 9.3, 5.95];
  kit.plane([g(l, 20.8, 0.12), g(r, 20.8, 0.12), g(r, 21.15, 0.12), g(m, 23.4, 0.12), g(l, 21.15, 0.12)], "brick/pinkbrick");
  kit.plane([g(l, 21.15, -0.35), g(m, 23.4, -0.35), g(r, 21.15, -0.35), g(r, 20.8, -0.35), g(l, 20.8, -0.35)], "brick/pinkbrick");
  for (const [x, y] of [[l, r], [r, l]]) kit.beam(g(x, 21.15, -0.1), g(m, 23.45, -0.1), 0.62, 0.2, "plain/sandstone", { ends: false });
  kit.fine(() => {
    // The three lines cannot be read. Bars stand for them.
    for (const [w, h] of [[1.3, 22.35], [2.6, 21.85], [3.6, 21.35]]) for (let x = m - w / 2; x < m + w / 2 - 0.1; x += 0.32) kit.bar(k, x, x + 0.2, z(h), z(h + 0.3), 0.16, "plain/sandstone");
    const urn = (x, h, s) => kit.lathe(g(x, 0, -0.1).slice(0, 2), [[0.16 * s, z(h)], [0.1 * s, z(h + 0.25 * s)], [0.27 * s, z(h + 0.5 * s)], [0.24 * s, z(h + 0.75 * s)], [0.05 * s, z(h + s)]], { sides: 8, skin: "plain/sandstone" });
    urn(0.35, 20.85, 1.2), urn(9.25, 20.85, 1.2), urn(m, 23.45, 0.7);
    for (const x of [3.7, 8.2]) urn(x, 21.95, 0.6);
  });
  // The south end of the malt house, with a ladder, a pipe and a door.
  lights(kit, M[1], M[2], up([[2.5, 12.8, 13.9], [6.05, 12.8, 13.9], [9.6, 12.8, 13.9]]), { wide: 1 });
  light(kit, M[1], M[2], 9.85, z(8.9), z(11), { wide: 0.95, skin: "boards/buff" });
  gap(kit, M[1], M[2], 11.75, { from: z(7.9), wide: 1, high: 3.3, trim: "weathered" });
  const s = kit.onWall(M[1], M[2]);
  kit.fine(() => {
    for (const x of [4.35, 4.75]) kit.bar(s, x, x + 0.07, z(7.4), z(13.9), 0.14, "plain/weathered");
    for (let h = 7.8; h < 13.8; h += 0.42) kit.bar(s, 4.35, 4.8, z(h), z(h + 0.06), 0.13, "plain/weathered");
    kit.beam(s(7.3, z(9), 0.22), s(7.3, z(16.3), 0.22), 0.34, 0.34, "plain/iron");
    kit.beam(s(7.3, z(9), 0.22), s(8.6, z(8.2), 0.22), 0.2, 0.2, "plain/iron");
  });
  // The roof of the kiln and its ventilator: a shaft of boards, an open lantern and a bell of a roof with a tall point.
  hipped(kit, K, z(20.8), 2.3, { over: 0.35, skin: "slateroof/slateroof", trim: "sandstone" });
  const v = at.map(1089, 818);
  kit.cylinder(v, z(21.6), z(30.3), 1.42, 1.3, { sides: 8, skin: "boards/white" });
  kit.lathe(v, [[1.3, z(30)], [1.72, z(30.35)], [1.72, z(30.6)], [0.9, z(30.65)]], { sides: 8, skin: "plain/weathered" });
  kit.cylinder(v, z(30.6), z(32.2), 0.75, 0.75, { sides: 8, skin: "plain/black" });
  kit.fine(() => { for (let i = 0; i < 8; i++) { const t = ((i + 0.5) * Math.PI) / 4; kit.post([v[0] + 1.42 * Math.cos(t), v[1] + 1.42 * Math.sin(t)], z(30.6), z(32.25), 0.16, "plain/white"); } });
  kit.spire(v, 1.75, z(32.2), 1.4, { sides: 8, over: 0.35, bell: 0.15, skin: "slateroof/slateroof", trim: "white", finial: 1.7 });
  // Two boxes of white boards on the roofs, for the head of the lift and the grain.
  const box = (corner, from, top, rise, over) => { const b = q(...corner); kit.walls(b, z(top) - z(from), wood(kit, { paint: "white", trim: "white" }), { from: z(from), foot: 0 }); hipped(kit, b, z(top), rise, { over, skin: "roof/weathered", trim: "white" }); return b; };
  const T = box([[1067, 872], [1060, 920], [1132, 929], [1138, 882]], 15.1, 27.4, 1.25, 0.55), B = box([[1037, 1102], [1030, 1158], [1090, 1167], [1097, 1110]], 15.1, 22.3, 0.7, 0.2);
  const dark = { trim: "white", skin: "plain/iron" };
  lights(kit, T[1], T[2], up([[1.68, 24.45, 25.75], [4.34, 24.45, 25.75], [2.85, 17.4, 18.75]]), { ...dark, wide: 0.85 });
  lights(kit, T[2], T[3], up([[2.6, 24.5, 25.75]]), { ...dark, wide: 0.8 });
  lights(kit, B[2], B[3], up([[1.4, 19.9, 21], [3.2, 19.9, 21], [1.1, 16.85, 18.15], [2.8, 16.85, 18.15]]), { ...dark, wide: 0.75 });
  kit.fine(() => { kit.band(T, z(23.4), z(23.6), 0.05, "plain/white"); });
  // The condenser house on the roof of the engines, with its tanks, and the iron stack that thins above a collar.
  const C = q([1097, 718], [1090, 768], [1180, 779], [1187, 730]);
  kit.walls(C, 2.1, wood(kit), { from: z(15), foot: 0 });
  hipped(kit, C, z(17.05), 1, { over: 0.7, skin: "roof/weathered" });
  const i = at(50.4, 27);
  pipe(kit, i, z(14.9), z(24.8), { wide: 1.65, guys: 0 });
  kit.lathe(i, [[0.82, z(24.5)], [0.95, z(25)], [0.95, z(26)], [0.4, z(26.6)]], { sides: 12, skin: "plain/iron" });
  pipe(kit, i, z(26.4), z(33.6), { wide: 0.76, guys: 0 });
});

register("bay-view-cellars", (kit, record) => {
  // From the north: the brew house, the high cellars of five floors with their tall merlons, and the fermenting cellars.
  const at = place(kit, record, "cellar"), brew = at.by("brew"), q = (...p) => p.map(([x, y]) => at.map(x, y)), z = at.z, up = (rows) => rows.map(([x, lo, hi, wide]) => [x, z(lo), z(hi), wide]);
  const H = [[1300, 690], [1287, 852], [1418, 872], [1432, 706]].map((p) => brew(...p)), F = q([1240, 850], [1226, 938], [1406, 962], [1419, 873]), S = q([1226, 936], [1190, 1185], [1365, 1210], [1406, 960]);
  mass(kit, H, z(18.21), { rise: 0 });
  // The brew house faces the yard: tall round windows over a band, two wide arches with panes, and a gable over the middle whose foot curves down to the cornice.
  const [a, b] = H, w = long(a, b), p = kit.onWall(a, b), g = (x, h, o = 0.1) => p(x, z(h), o), [g0, g1, gm] = [5.2, 10.6, 7.9];
  const edge = [[1.6, 18.25], [2.9, 18.35], [4.1, 18.7], [g0, 19.4], [g0, 19.75], [gm, 21.25], [g1, 19.75], [g1, 19.4], [11.7, 18.7], [12.9, 18.35], [14.1, 18.25]];
  for (let i = 1; i < edge.length; i++) {
    const [u, v] = [edge[i - 1], edge[i]];
    if (v[0] - u[0] < 0.05) continue;
    kit.quad(g(u[0], 18.1), g(v[0], 18.1), g(...v), g(...u), "brick/pinkbrick");
    kit.quad(g(v[0], 18.1, -0.3), g(u[0], 18.1, -0.3), g(...u, -0.3), g(...v, -0.3), "brick/pinkbrick");
    kit.quad(g(...u), g(...v), g(...v, -0.3), g(...u, -0.3), "plain/sandstone");
  }
  for (const [x, y] of [[g0 - 0.25, gm], [g1 + 0.25, gm]]) kit.beam(g(x, 19.65, 0.05), g(y, 21.35, 0.05), 0.7, 0.24, "plain/sandstone", { ends: true });
  kit.fine(() => { kit.bar(p, g0, g1, z(19.55), z(19.8), 0.25, "plain/sandstone"); kit.band([a, b], z(13.05), z(13.35), 0.12, "brick/sandstone", { closed: false }); });
  lights(kit, a, b, up([[1.95, 14.05, 16.4], [4.4, 13.4, 16.45], [6.62, 14.05, 16.45], [10.15, 14.1, 16.5], [12.5, 14.1, 16.5]]), { round: true, wide: 0.85 });
  for (const x of [4.4, 11.4]) {
    light(kit, a, b, x, z(7.5), z(12.45), { round: true, wide: 5 });
    kit.fine(() => { for (const d of [-1.5, -0.5, 0.5, 1.5]) kit.bar(p, x + d - 0.05, x + d + 0.05, z(7.5), z(12.3 - 0.35 * d * d), 0.08, "plain/white"); });
  }
  // The north wall: three small windows on the stairs, two tall ones, a band and pilasters.
  lights(kit, H[3], H[0], up([[9.1, 14.8, 16.9, 1.05], [3.2, 15.5, 16.95, 0.8], [4.4, 13.8, 14.65, 0.5], [5.1, 13.8, 14.65, 0.5], [5.8, 13.8, 14.65, 0.5]]));
  const n = kit.onWall(H[3], H[0]);
  kit.fine(() => { kit.bar(n, 0, 11.9, z(13.3), z(13.55), 0.1, "brick/sandstone"); for (const [x0, x1] of [[0, 0.7], [6.3, 6.95], [11.2, 11.9]]) kit.bar(n, x0, x1, 0, z(17.4), 0.12, "brick/pinkbrick"); });
  kit.chimney(at(67.8, 25.6), z(17.8), z(24.2), { wide: 1.15, deep: 1.15, skin: "brick/darkbrick" });
  // The high cellars. The wall to the west rises in merlons as slim as chimneys, and a frieze of small arches runs round the rest.
  const [c, d] = F, f = kit.onWall(c, d), l = long(c, d);
  kit.walls(F, z(30.7), brick(kit));
  kit.flat(F, z(30.6), "tarroof/tar");
  kit.cornice([d, F[2], F[3], c], z(30.2), { high: 1.05, out: 0.2, skin: "brick/pinkbrick", style: "corbel", closed: false });
  // The parapet to the north steps up toward the street.
  const N = kit.onWall(F[3], F[0]), side = (on, x0, x1, top) => {
    kit.quad(on(x0, z(30.7), 0), on(x1, z(30.7), 0), on(x1, z(top), 0), on(x0, z(top), 0), "brick/pinkbrick");
    kit.quad(on(x1, z(30.6), -0.35), on(x0, z(30.6), -0.35), on(x0, z(top), -0.35), on(x1, z(top), -0.35), "brick/pinkbrick");
    kit.quad(on(x0, z(top), 0.06), on(x1, z(top), 0.06), on(x1, z(top), -0.4), on(x0, z(top), -0.4), "plain/sandstone");
  };
  side(N, 0, 5.6, 31.4), side(N, 5.6, long(F[3], F[0]), 31.9), side(kit.onWall(F[1], F[2]), 0, long(F[1], F[2]), 31.7), side(kit.onWall(F[2], F[3]), 0, long(F[2], F[3]), 31.4);
  for (const [x, half, top] of [[0.35, 0.35, 32], [2, 0.3, 32.75], [4, 0.45, 33.5], [6, 0.3, 32.75], [l - 0.35, 0.35, 32.05]]) {
    const pier = (o, w, z0, z1, skin) => {
      const c = (s, d) => f(x + s * w, 0, -0.25 + d * o).slice(0, 2), ring = [c(-1, 1), c(1, 1), c(1, -1), c(-1, -1)];
      ring.forEach((u, i) => kit.quad([...u, z(z0)], [...ring[(i + 1) % 4], z(z0)], [...ring[(i + 1) % 4], z(z1)], [...u, z(z1)], skin));
      kit.flat(ring, z(z1), "plain/sandstone");
    };
    pier(0.3, half, 30.3, top, "brick/pinkbrick");
    kit.fine(() => pier(0.38, half + 0.08, top - 0.02, top + 0.16, "plain/sandstone"));
  }
  kit.fine(() => {
    kit.bar(f, 0.6, l - 0.6, z(29.95), z(30.2), 0.12, "brick/sandstone");
    for (const [x0, x1] of [[0, 0.62], [l - 0.62, l]]) kit.bar(f, x0, x1, 0, z(30.7), 0.12, "brick/pinkbrick");
  });
  lights(kit, c, d, up([[2, 26.9, 29.4, 1.2], [5.25, 26.9, 29.4, 1.2]]), { round: true });
  lights(kit, c, d, up([[1.7, 24.5, 25.6, 0.85], [5.2, 24.5, 25.6, 0.85]]), { round: true });
  gap(kit, c, d, 3.36, { from: z(22.5), wide: 0.95, high: 1.9, trim: "sandstone" });
  lights(kit, F[3], F[0], up([[3.52, 28.45, 29.6, 0.9], [6.6, 28.45, 29.6, 0.9], [9.6, 28.4, 29.6, 0.9], [12.6, 28.3, 29.6, 0.9], [7.1, 23.9, 24.3, 0.7], [14.2, 20.5, 21.5, 0.9]]));
  lights(kit, F[1], F[2], up([[2.87, 29.2, 30, 0.75], [6.2, 29.2, 30, 0.75], [9.6, 29.2, 30, 0.75], [12.85, 29.2, 30, 0.75]]));
  // Two iron flues at the south wall, steaming in FC. EN of about 1900 has none.
  kit.during(1901, 1915, () => {
    const s = kit.onWall(F[1], F[2]);
    for (const x of [7.33, 15.6]) { const o = s(x, 0, -0.7).slice(0, 2); kit.cylinder(o, z(30.6), z(34.4), 0.2, 0.2, { sides: 8, skin: "plain/iron" }); kit.lathe(o, [[0.2, z(34.3)], [0.34, z(34.45)], [0.05, z(34.75)]], { sides: 8, skin: "plain/iron" }); kit.smoke(...o, z(34.7), 0.32); }
  });
  // The fermenting cellars: blank walls under a flat roof, with few small openings.
  mass(kit, S, z(24.6), { rise: 0.22, f: brick(kit) });
  lights(kit, S[1], S[2], up([[6.66, 22.65, 23.45, 0.6], [6.7, 21.05, 22, 0.85], [12.23, 22.6, 23.3, 0.6], [12.25, 20.95, 21.95, 0.85]]));
  lights(kit, S[2], S[3], up([[3.8, 22.5, 23.3, 0.8], [10.3, 20.1, 20.9, 0.8], [4.1, 16.6, 17.8, 0.9], [10.5, 16.9, 18, 0.9]]));
  const m = long(S[0], S[1]), t = kit.onWall(S[1], S[2]);
  piers(kit, S[0], S[1], 0, z(23.6), 5);
  piers(kit, S[2], S[3], 0, z(23.6), 3);
  for (let i = 0; i < 5; i++) light(kit, S[0], S[1], (m * (i + 0.5)) / 5, z(19.5), z(21), { round: true, wide: 0.8 });
  // White boards nailed in a point at the foot of the south wall, in EL.
  kit.quad(t(0.45, z(12.8), 0.06), t(3.7, z(13), 0.06), t(3.75, z(16.4), 0.06), t(0.5, z(16.1), 0.06), "boards/white");
  kit.fine(() => { for (const [x, h] of [[0.6, 13.2], [0.6, 14.4], [3.6, 13.3], [3.6, 14.5]]) kit.beam(t(x, z(h), 0.1), t(2.1, z(h + 1.5), 0.1), 0.05, 0.12, "plain/grey", { ends: false }); });
  kit.fine(() => { for (const [x, y] of [[62.9, 0], [65, -0.6], [66.4, 1.6]]) kit.cylinder(at(x, y), z(24.2), z(25.8), 0.12, 0.12, { sides: 6, skin: "plain/white" }); });
});

register("bay-view-boilers", (kit, record) => {
  // One floor behind a front with five capped piers, and the chimney of a hundred feet at its north end.
  const at = place(kit, record, "malt"), q = (...p) => p.map(([x, y]) => at.map(x, y)), z = at.z, up = (rows) => rows.map(([x, lo, hi, wide]) => [x, z(lo), z(hi), wide]);
  const R = q([1090, 490], [1077, 600], [1213, 620], [1228, 508]), w = long(R[0], R[1]), p = kit.onWall(R[0], R[1]);
  mass(kit, R, z(9.6), { rise: 0.2 });
  // The middle of the front stands higher.
  kit.quad(p(3.4, z(9.5), 0.05), p(6.6, z(9.5), 0.05), p(6.6, z(10.6), 0.05), p(3.4, z(10.6), 0.05), "brick/pinkbrick");
  kit.quad(p(6.6, z(9.5), -0.35), p(3.4, z(9.5), -0.35), p(3.4, z(10.6), -0.35), p(6.6, z(10.6), -0.35), "brick/pinkbrick");
  kit.quad(p(3.4, z(10.6), 0.1), p(6.6, z(10.6), 0.1), p(6.6, z(10.6), -0.4), p(3.4, z(10.6), -0.4), "plain/sandstone");
  for (const [x, foot, top] of [[0.2, 3, 10.6], [3.5, 8.4, 11.35], [6.5, 8.4, 11.4], [w - 0.2, 3, 10.6]]) turret(kit, p(x, 0, 0).slice(0, 2), 0.33, z(foot), z(top), "brick/pinkbrick");
  lights(kit, R[0], R[1], up([[3.4, 6.45, 7.4], [6.4, 6.45, 7.3]]), { round: true, wide: 0.95 });
  lights(kit, R[0], R[1], up([[1.6, 4.4, 6]]), { wide: 0.9 });
  gap(kit, R[0], R[1], 6.65, { from: z(4.1), wide: 1.3, high: 1.85, trim: "sandstone" });
  gap(kit, R[3], R[0], 3.4, { from: z(6.1), wide: 1.2, high: 1.7, trim: "sandstone" });
  light(kit, R[3], R[0], 11.2, z(4.5), z(6.1), { wide: 0.9 });
  // The chimney, on a square foot, eight-sided, with a cap that flares.
  const c = at(53.17, 47), foot = 1.54;
  kit.box([c[0] - foot, c[1] - foot, -1.5], [c[0] + foot, c[1] + foot, z(9.3)], "brick/pinkbrick");
  kit.cornice([[c[0] - foot, c[1] - foot], [c[0] + foot, c[1] - foot], [c[0] + foot, c[1] + foot], [c[0] - foot, c[1] + foot]], z(8.5), { high: 0.85, out: 0.16, skin: "brick/pinkbrick", style: "corbel" });
  kit.pyramid(c, 2 * foot, z(9.35), 0.5, { over: 0.16, skin: "brick/sandstone" });
  kit.cylinder(c, z(9.4), z(31), 1.36, 1.12, { sides: 8, skin: "brick/pinkbrick" });
  kit.lathe(c, [[1.12, z(30.9)], [1.2, z(31.05)], [1.12, z(31.3)], [1.12, z(32.4)], [1.32, z(33.1)], [1.34, z(34.1)], [1.18, z(34.64)], [0.8, z(34.64)], [0.75, z(33.5)]], { sides: 8, skin: "brick/pinkbrick" });
  kit.smoke(...c, z(34.64), 0.5, { coal: true });
});

register("bay-view-elevator", (kit, record) => {
  // Bins of planks laid flat, sheathed, with a lean-to at each end and two heads, and the way to the malt house.
  const at = place(kit, record, "elevator"), z = at.z, f = wood(kit, { on: "boards", paint: "weathered" }), up = (rows) => rows.map(([x, lo, hi, wide]) => [x, z(lo), z(hi), wide]);
  // West and east corners at a row of the map. The east side stands 0.3 m farther in than the map has it.
  const row = (y) => { const t = (y - 795) / 322; return [at.map(737 - 34 * t, y), at.map(814.1 - 37 * t, y + 10 + t)]; };
  const [n0, n1, n2, s2, s1, s0] = [795, 837, 895, 1030, 1075, 1117].map(row), eave = 10.27, back = 11.95;
  kit.walls([n0[0], s0[0], s0[1], n0[1]], z(eave), f, { foot: -0.6 });
  // Side walls between the ends, higher in the middle.
  for (const [p, q] of [[n1[0], s1[0]], [s1[1], n1[1]]]) kit.wall(p, q, 1.6, f, { from: z(eave), foot: 0 });
  const lean = (lo, hi) => {
    const up = (p, h) => [...p, z(h)], out = (p, q) => [p[0] + (p[0] - q[0]) * 0.08, p[1] + (p[1] - q[1]) * 0.08];
    const [a, b] = [out(lo[0], hi[0]), out(lo[1], hi[1])];
    kit.plane([up(a, eave - 0.1), up(b, eave - 0.1), up(hi[1], back), up(hi[0], back)], "roof/weathered");
    kit.plane([up(hi[0], back), up(hi[0], eave), up(lo[0], eave)], "boards/weathered");
    kit.plane([up(hi[1], back), up(lo[1], eave), up(hi[1], eave)], "boards/weathered");
    kit.fine(() => kit.beam(up(a, eave - 0.15), up(b, eave - 0.15), 0.1, 0.18, "plain/weathered"));
  };
  lean(s0, s1), lean([n0[1], n0[0]], [n1[1], n1[0]]);
  gabled(kit, [n2[1], n2[0], s2[0], s2[1]], z(11.9), 1.1, { over: 0.25, skin: "roof/weathered" });
  // The heads, where the lifts end, with their gables to the street and small windows to the north and south.
  for (const [p, q, top] of [[n1, n2, 14.82], [s2, s1, 15.41]]) {
    const path = [p[0], q[0], q[1], p[1]];
    kit.walls(path, z(top) - z(11.6), f, { from: z(11.6), foot: 0 });
    gabled(kit, path, z(top), 0.95, { over: 0.4, f, skin: "roof/weathered" });
    lights(kit, p[1], p[0], up([[2.05, 12.35, 13.2], [5.35, 12.45, 13.3]]), { wide: 0.95, trim: "white", skin: "glass/slate" });
    if (top > 15) lights(kit, q[0], q[1], up([[1.85, 12.75, 13.8], [5.7, 12.85, 13.95]]), { wide: 0.85, trim: "weathered" });
    else light(kit, q[1], p[1], 4.1, z(10.8), z(11.8), { wide: 0.8, trim: "white" });
  }
  // The covered way of the grain belt over the tracks, from the south head to the malt house.
  const a = at(18.2, -5, 13.7), b = at(38.4, -5.6, 14.95);
  kit.beam(a, b, 1.6, 1.15, "boards/weathered");
  kit.fine(() => {
    for (const s of [-1, 1]) kit.beam([a[0], a[1], a[2] + 0.65], [b[0], b[1], b[2] + 0.65], 1.8, 0.08, "roof/weathered");
    for (const x of [28.05, 34]) for (const y of [-6.1, -4.7]) kit.post(at(x, y), kit.ground(...at(x, y)) - 0.3, z(13.6), 0.2, "timber/weathered");
    kit.beam(at(21, -5.1, 11.6), at(24, -5.2, 13.6), 0.16, 0.16, "timber/weathered");
  });
});

register("grant-street-saloon", (kit, record) => {
  // A white house of two floors with a stepped wall to the south, and behind it a cottage on piles over the flats.
  const at = place(kit, record, "saloon"), z = at.z, white = wood(kit, { paint: "white", trim: "white", storeys: 2, first: 4 }), up = (rows) => rows.map(([x, lo, hi, wide]) => [x, z(lo), z(hi), wide]);
  const [nw, ne, se, sw] = [at.map(406, 600), at.map(495, 598), at.map(495, 794), at.map(406, 794)], path = [ne, nw, sw, se];
  kit.wall(se, ne, z(9.2), white);
  kit.wall(ne, nw, z(9), white);
  kit.wall(nw, sw, z(8.2), { ...white, bays: 3 });
  kit.wall(sw, se, z(8.3), white);
  const p = kit.onWall(sw, se), l = long(sw, se);
  // The wall to the south goes up in three steps, each with a dark cap.
  for (const [x0, x1, top] of [[0, 3.03, 9.1], [3.03, 6.32, 9.6], [6.32, l, 10.05]]) {
    kit.quad(p(x0, z(8.25), 0), p(x1, z(8.25), 0), p(x1, z(top), 0), p(x0, z(top), 0), "clapboard/white");
    kit.quad(p(x1, z(8), -0.12), p(x0, z(8), -0.12), p(x0, z(top), -0.12), p(x1, z(top), -0.12), "boards/weathered");
    kit.fine(() => { kit.bar(p, x0, x1 + 0.08, z(top), z(top) + 0.13, 0.1, "plain/slate"); kit.bar(p, x1 - 0.06, x1 + 0.06, z(top), z(top + (x1 < l ? 0.5 : 0)), 0.08, "plain/slate"); });
  }
  // The roof falls to the west behind the wall of the street front.
  kit.plane([[...ne, z(9)], [...nw, z(8.15)], [...sw, z(8.15)], [...se, z(9)]], "tarroof/tar");
  const front = kit.onWall(se, ne), w = long(se, ne);
  kit.quad(front(0, z(9.1), 0), front(w, z(9.1), 0), front(w, z(10.05), 0), front(0, z(10.05), 0), "clapboard/white");
  kit.quad(front(w, z(8.9), -0.12), front(0, z(8.9), -0.12), front(0, z(10.05), -0.12), front(w, z(10.05), -0.12), "boards/weathered");
  kit.cornice([se, ne], z(9.55), { high: 0.5, out: 0.4, skin: "white", closed: false });
  kit.plane([front(6.8, z(10.05), 0), front(10.2, z(10.05), 0), front(9.4, z(10.75), 0), front(7.6, z(10.75), 0)], "clapboard/white");
  kit.plane([front(7.6, z(10.75), -0.12), front(9.4, z(10.75), -0.12), front(10.2, z(10.05), -0.12), front(6.8, z(10.05), -0.12)], "boards/weathered");
  // Windows with heavy heads.
  const pane = (a, b, x, lo, hi) => {
    light(kit, a, b, x, z(lo), z(hi), { wide: 0.95, trim: "white", skin: "plain/iron" });
    const on = kit.onWall(a, b);
    kit.fine(() => {
      for (const o of [-0.6, 0.47]) kit.bar(on, x + o, x + o + 0.13, z(lo), z(hi), 0.09, "plain/slate");
      kit.bar(on, x - 0.62, x + 0.62, z(hi), z(hi + 0.14), 0.1, "plain/slate"), kit.bar(on, x - 0.72, x + 0.72, z(hi + 0.14), z(hi + 0.25), 0.2, "plain/slate");
      kit.bar(on, x - 0.66, x + 0.66, z(lo - 0.12), z(lo), 0.13, "plain/slate");
      kit.quad(on(x - 0.4, z(hi - 1), 0.045), on(x + 0.4, z(hi - 1), 0.045), on(x + 0.4, z(hi - 0.05), 0.045), on(x - 0.4, z(hi - 0.05), 0.045), "canvas/white");
    });
  };
  for (const x of [1.75, 6.2]) pane(sw, se, x, 5.85, 7.65), pane(sw, se, x, 1.45, 3.2);
  for (const x of [1.85, 4.15, 6.95, 10, 12.9, 15.8]) pane(se, ne, x, 5.8, 7.6);
  gap(kit, se, ne, 1.55, { from: z(0.05), wide: 1.1, high: 3.1, trim: "white" });
  for (const x of [5.4, 9.9]) { light(kit, se, ne, x, z(0.8), z(3.1), { wide: 2.6, trim: "white" }); }
  gap(kit, se, ne, 7.65, { from: z(0.05), wide: 1.3, high: 2.9, trim: "white" });
  pane(se, ne, 14.6, 1.2, 3.1);
  kit.plane([front(3.9, z(3.7), 1.7), front(11.4, z(3.7), 1.7), front(11.4, z(4.55), 0.05), front(3.9, z(4.55), 0.05)], "canvas/canvas");
  kit.fine(() => kit.letters("SALOON", front(w * 0.3, 0, 0).slice(0, 2), front(w * 0.65, 0, 0).slice(0, 2), z(4.7), 0.5, { ink: "black", out: 0.06 }));
  for (const [x, y, h] of [[-12.7, 25, 11], [-12, 31, 11.3]]) kit.cylinder(at(x, y), z(8.3), z(h), 0.17, 0.17, { sides: 8, skin: "plain/tin" }), kit.lathe(at(x, y), [[0.17, z(h - 0.05)], [0.27, z(h + 0.05)], [0.05, z(h + 0.3)]], { sides: 8, skin: "plain/tin" });
  // Slats for the feet run over the tar to the scuttle.
  kit.fine(() => { for (let i = 0; i < 7; i++) kit.beam(at(-10.4 + i * 0.12, 24 + i * 1.1, 9), at(-9.7 + i * 0.12, 24 + i * 1.1, 9.05), 0.14, 0.08, "plain/weathered"); });
  kit.piles(path, 0, { thick: 0.34, every: 3 });
  // Low rooms against the back, under a roof of rough boards with gaps between them.
  const back = [at.map(406, 680), at.map(363, 680), at.map(352, 806), at.map(406, 806)];
  kit.walls(back, z(1.2), wood(kit, { on: "boards" }));
  kit.plane([[...back[1], z(1.4)], [...back[2], z(1.4)], [...back[3], z(3)], [...back[0], z(3)]], "deck/weathered");
  kit.fine(() => {
    for (let i = 0; i <= 24; i++) { const t = i / 24, m = (a, b, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z(h)]; kit.beam(m(back[1], back[2], 1.38), m(back[0], back[3], 3.06), 0.22, 0.07, i % 3 ? "timber/weathered" : "timber/pile"); }
  });
  kit.piles(back, 0, { thick: 0.3, every: 3 });
  // The deck and the cottage: a gable from east to west with a lean room at its west end.
  const deck = [at.map(406, 617), at.map(214, 617), at.map(214, 695), at.map(406, 695)], floor = z(0.5);
  kit.walls(deck.slice(), 0.25, "timber/weathered", { from: floor - 0.27, foot: 0 });
  kit.flat(deck, floor, "deck/plank");
  for (let i = 0; i < 8; i++) for (const [j, y] of [619, 655, 693].entries()) { const [u, v] = at.map(217 + i * 27 - j * 2, y); kit.cylinder([u, v], kit.ground(u, v) - 0.6, floor - 0.2, 0.2, 0.18, { sides: 7, skin: "timber/pile" }); }
  kit.fine(() => { for (const y of [619, 655, 693]) { const [u, v] = [at.map(214, y), at.map(406, y)]; kit.beam([...u, floor - 0.35], [...v, floor - 0.35], 0.3, 0.3, "timber/pile"); } });
  // A post with a cross piece, a low shed with a flat roof and a heap of boards lie between the house and the cottage.
  kit.post(at(-21.7, 33), z(0.6), z(5.8), 0.24, "plain/white"), kit.fine(() => kit.beam(at(-23.4, 33.2, 5.85), at(-20.6, 32.8, 5.85), 0.2, 0.3, "timber/weathered"));
  const low = [at(-17.2, 32.4), at(-17.6, 40.8), at(-22.4, 39.4), at(-22.4, 31.6)];
  kit.walls(low, z(1.1), wood(kit, { on: "boards" })), kit.flat(low, z(1.15), "tarroof/tar");
  kit.fine(() => { for (let i = 0; i < 14; i++) kit.beam(at(-23.6 + (i % 5) * 0.5, 40.6 + i * 0.28, 0.4 + (i % 4) * 0.45), at(-19.4 + (i % 3) * 0.7, 41.6 + ((i * 5) % 7) * 0.5, 0.7 + ((i * 3) % 5) * 0.4), 0.1, 0.25, "timber/weathered"); });
  const mud = [at(-17, 41), at(-17, 53), at(-25, 53), at(-24.5, 40)];
  kit.walls(mud, 0.25, "timber/weathered", { from: z(0.1), foot: 0 }), kit.flat(mud, z(0.35), "deck/weathered"), kit.piles(mud, z(0.15), { thick: 0.3, every: 2.6 });
  // A fence of boards runs along the south side.
  kit.fine(() => { for (let i = 0; i < 46; i++) { const x = -22 + i * 0.3; kit.beam(at(x, 17.2, -0.3), at(x, 17.2, 1.35 + ((i * 7) % 5) * 0.05), 0.25, 0.04, i % 6 ? "boards/weathered" : "boards/tan", { ends: false }); } });
  for (const [a, b] of [[deck[1], deck[2]], [deck[2], at.map(340, 695)]]) {
    const on = kit.onWall(a, b, floor), m = long(a, b), n = Math.round(m / 2.4);
    kit.fine(() => { for (const y of [0.12, 0.45, 0.78]) kit.bar(on, 0, m, y, y + 0.16, 0.04, "timber/weathered"); for (let i = 0; i <= n; i++) kit.bar(on, Math.min(m - 0.1, (i * m) / n), Math.min(m, (i * m) / n + 0.1), 0, 1.02, 0.1, "timber/weathered"); });
  }
  const home = [at.map(321, 680), at.map(321, 633), at.map(240, 633), at.map(240, 680)], paint = wood(kit, { paint: "canvas", trim: "white", foot: "boards" });
  kit.walls(home, z(3.45) - floor, paint, { from: floor, foot: 0 });
  gabled(kit, home, z(3.5), 1.9, { over: 0.45, f: paint });
  const west = [at.map(240, 676), at.map(240, 638), at.map(215, 638), at.map(215, 676)];
  kit.walls(west, 2, paint, { from: floor, foot: 0 });
  kit.plane([[...west[0], z(3.3)], [...west[1], z(3.3)], [...west[2], z(2.6)], [...west[3], z(2.6)]], "tarroof/tin");
  lights(kit, home[3], home[0], up([[2.93, 0.95, 2.8], [4.76, 0.95, 2.8]]), { wide: 0.85, trim: "white" });
  kit.chimney(at(-27.5, 30.7), z(4.6), z(6.85), { wide: 0.5, deep: 0.5 });
});

register("south-canal-trestle", (kit, record) => {
  // Two trestles, one on the other, along the edge of the flats, and the flume from the hill that ran out on them.
  // Both decks fall gently to the north, as the water needs. EL and EM agree on their heights to about 0.3 m
  // if the line runs 52 m west of the middle of the road.
  const at = place(kit, record), wood = "timber/pile", low = (y) => 6.1 - 0.033 * y, top = (y) => 14.6 - 0.027 * y, each = 3.4;
  const foot = (x, y) => kit.ground(...at(x, y)) - 0.6;
  const post = (x, y, z0, x1, y1, z1, t = 0.3) => kit.beam([...at(x, y), z0], at(x1, y1, z1), t, t, wood, { ends: false });
  const stick = (p, q, w = 0.08, h = 0.22, skin = wood) => kit.beam(at(...p), at(...q), w, h, skin, { ends: false });
  // One bent of the lower trestle: four piles, a cap, and in the near view girts and braces.
  const under = (y, z, xs = [-50.3, -52.7, -55.3, -58]) => {
    const pile = (x) => post(x + (x === xs[0] ? 0.5 : x === xs.at(-1) ? -0.5 : 0), y, foot(x, y), x, y, z - 0.3);
    for (const x of xs) if (x !== xs[2]) pile(x);
    kit.fine(() => {
      pile(xs[2]), stick([xs[0] + 0.7, y, z - 0.15], [xs.at(-1) - 0.7, y, z - 0.15], 0.3, 0.32);
      stick([xs[0] + 0.5, y + 0.17, 1.2], [xs.at(-1) - 0.5, y + 0.17, 1.2], 0.1, 0.26);
      stick([xs[0], y - 0.17, z - 0.5], [xs[2], y - 0.17, -1.5]), stick([xs.at(-1), y - 0.17, z - 0.5], [xs[1], y - 0.17, -1.5]);
    });
  };
  const n = Math.round((153 + 29) / each);
  for (let i = 0; i <= n; i++) { const y = -29 + ((153 + 29) * i) / n; under(y, low(y)); }
  for (const x of [-50.4, -52.6, -55.2, -57.9]) stick([x, -30, low(-30) + 0.1], [x, 154, low(154) + 0.1], 0.24, 0.3);
  // Loose planks lie on the lower deck, and a trough runs along its west side.
  for (let i = 0; i < 12; i++) { const a = -34 + i * 15.6, b = a + 15.6; kit.quad(at(-52.6, a, low(a) + 0.28), at(-54.4, a, low(a) + 0.28), at(-54.4, b, low(b) + 0.28), at(-52.6, b, low(b) + 0.28), "deck/weathered", { both: true }); }
  const trough = (x0, x1, y0, y1, z, high, near = 1.1) => {
    const p = (x, y, h) => at(x, y, z(y) + h);
    kit.quad(p(x1, y0, 0), p(x0, y0, 0), p(x0, y1, 0), p(x1, y1, 0), "deck/plank", { both: true });
    for (const x of [x0, x1]) kit.beam(p(x, y0, high / 2), p(x, y1, high / 2), 0.1, high, "boards/pile");
    kit.fine(() => { for (let y = y0 + 0.4; y < y1; y += near) for (const [x, o] of [[x0, -0.1], [x1, 0.1]]) kit.beam(p(x + o, y, -0.1), p(x + o, y, high + 0.12), 0.1, 0.12, wood, { ends: false }); });
  };
  trough(-58, -56.2, -28, 153, (y) => low(y) + 0.3, 1.45, 2.3);
  // The upper bents: legs that lean together under a cap.
  const over = (y, z0, z1) => {
    for (const [a, b] of [[-50.6, -51.7], [-56.1, -55.1]]) post(a, y, at.z(z0), b, y, z1 - 0.3, 0.28);
    kit.fine(() => { post(-53.4, y, at.z(z0), -53.4, y, z1 - 0.3, 0.28), stick([-51, y, z1 - 0.15], [-55.8, y, z1 - 0.15], 0.28, 0.32); });
  };
  const m = Math.round((153 + 17) / each), bents = Array.from({ length: m + 1 }, (_, i) => -17 + ((153 + 17) * i) / m);
  bents.forEach((y, i) => {
    over(y, low(y) + 0.2, top(y));
    const next = bents[i + 1];
    if (!next) return;
    kit.fine(() => {
      // Braces along the line, on both faces, one way and then the other.
      for (const [a, b] of [[-50.6, -51.7], [-56.1, -55.1]]) i % 2 ? stick([a, y, low(y) + 0.4], [b, next, top(next) - 0.4]) : stick([b, y, top(y) - 0.4], [a, next, low(next) + 0.4]);
      if (i % 2) stick([-50.8, y + 0.16, low(y) + 0.5], [-54.6, y + 0.16, top(y) - 0.6]);
      else stick([-56, y + 0.16, low(y) + 0.5], [-52.2, y + 0.16, top(y) - 0.6]);
      // A brace that reaches out to the end of the cap below.
      stick([-49.6, y, low(y) + 0.1], [-51.2, y, low(y) + 4.2], 0.12, 0.16, "timber/weathered");
    });
  });
  for (const x of [-52, -54.8]) stick([x, -17.5, top(-17.5) + 0.12], [x, 153.5, top(153.5) + 0.12], 0.16, 0.24);
  // In EL a row of piles leads off to the road beyond the end, and more stand far out.
  const north = Array.from({ length: 34 }, (_, i) => 157.5 + i * 4.5), branch = Array.from({ length: 28 }, (_, i) => [-68 + i * 2.1, 192 + i * 0.85]);
  for (let i = 0; i < 9; i++) { const y = 298 + i * 12, x = -118 + i * i * 0.17; for (const o of [0, 5]) kit.cylinder(at(x + o, y), foot(x + o, y), at.z(6.6), 0.17, 0.15, { sides: 6, skin: wood }); stick([x - 0.5, y, 6.6], [x + 5.5, y, 6.6], 0.28, 0.3); }
  const row = (z) => { for (const [x, y] of branch) for (const o of [0, 2.2]) post(x, y + o, foot(x, y + o), x, y + o, z(x, o)); };
  kit.during(1850, 1901.95, () => row((x, o) => 7.3 - (o ? 0.8 : 0) + ((x * 7) % 1.3) * 0.5));
  // By EM, about the turn of the year, planks and a second trough lay on top, and earth from the hill filled the flats.
  kit.during(1901.95, 1915, () => {
    for (const y of north) { for (const x of [-51.4, -55.2]) post(x, y, foot(x, y), x, y, top(y)); kit.fine(() => stick([-50.9, y, top(y)], [-55.7, y, top(y)], 0.28, 0.3)); }
    kit.fine(() => north.forEach((y, i) => { if (i % 2) stick([-51.4, y, top(y) - 0.4], [-51.4, y + 4.5, 0.5]); else stick([-51.4, y, 0.5], [-51.4, y + 4.5, top(y) - 0.4]); stick([-51.4, y, top(y) - 0.6], [-55.2, y, 0.6]); }));
    const end = 112;
    for (let y = -17; y < end - 1; y += 16) { const b = Math.min(end, y + 16); kit.quad(at(-50.9, y, top(y) + 0.32), at(-52.7, y, top(y) + 0.32), at(-52.7, b, top(b) + 0.32), at(-50.9, b, top(b) + 0.32), "deck/plank", { both: true }); }
    stick([-50.85, -17, top(-17) + 0.22], [-50.85, end, top(end) + 0.22], 0.12, 0.26, "timber/weathered");
    const box = (y) => top(y) + 1.15;
    for (let y = -17; y < 305; y += 23) trough(-55.1, -53.3, y, Math.min(305, y + 23), box, 1.15, 2.4);
    kit.fine(() => { for (const y of [...bents, ...north]) { for (const x of [-53.4, -55]) post(x, y, at.z(top(y)), x, y, box(y) - 0.1, 0.2); stick([-52.8, y, box(y) - 0.1], [-55.7, y, box(y) - 0.1], 0.24, 0.22); } });
    kit.fine(() => bents.forEach((y, i) => { const next = bents[i + 1]; if (next) { stick([-53.35, y, top(y) + 0.1], [-53.35, next, box(next) - 0.2], 0.07, 0.14); stick([-53.35, y, box(y) - 0.2], [-53.35, next, top(next) + 0.1], 0.07, 0.14); } }));
    // The row of piles is cut down, and a trough on bents goes to the road farther out.
    kit.fine(() => row((x) => 0.6 + ((x * 7) % 1.3) * 0.7));
    const [p, q] = [[-52, 270], [-8.5, 351]], arms = 24, l = Math.hypot(q[0] - p[0], q[1] - p[1]), side = [(p[1] - q[1]) / l, (q[0] - p[0]) / l];
    const arm = (t, o, z) => [p[0] + (q[0] - p[0]) * t + side[0] * o, p[1] + (q[1] - p[1]) * t + side[1] * o, z], deck = (t) => 6.7 - 3.1 * t * t;
    for (let i = 0; i < arms; i += 3) {
      const s = i / arms, e = (i + 3) / arms;
      kit.quad(at(...arm(s, 1, deck(s))), at(...arm(s, -1, deck(s))), at(...arm(e, -1, deck(e))), at(...arm(e, 1, deck(e))), "deck/plank", { both: true });
      for (const o of [-1, 1]) kit.beam(at(...arm(s, o, deck(s) + 0.45)), at(...arm(e, o, deck(e) + 0.45)), 0.1, 0.9, "boards/pile", { ends: false });
    }
    for (let i = 0; i < arms; i++) {
      const s = i / arms, e = (i + 1) / arms, z = deck(s);
      for (const o of [-1, 1]) { const [x, y] = arm(s, o * 1.5, 0), [u, v] = arm(s, o * 0.8, 0); post(x, y, foot(x, y), u, v, z - 0.1, 0.24); }
      kit.fine(() => { stick(arm(s, -1.3, z - 0.15), arm(s, 1.3, z - 0.15), 0.24, 0.26), stick(arm(s, 1.4, i % 2 ? 0 : z - 0.5), arm(e, 1.4, i % 2 ? deck(e) - 0.5 : 0)); });
    }
    // The wall of planks and piles that kept the earth from the cove behind the saloon.
    const wall = [[-54.8, 91], [-43, 89.6], [-34, 89], [-26, 90.5], [-17, 94], [-8.2, 97]];
    for (let i = 1; i < wall.length; i++) {
      const [a, b] = [wall[i - 1], wall[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), on = (t, o = 0) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + o];
      kit.beam(at(...a, -2.4), at(...b, -2.4), 0.14, 3.8, "boards/pile");
      kit.fine(() => {
        kit.beam(at(a[0], a[1] - 1.1, -2.6), at(b[0], b[1] - 1.1, -2.6), 0.3, 0.24, wood);
        for (let s = 0; s < l; s += 1.55) { const tall = [1.8, 0.9, 3.2, 0.5, 2.4, 1.2, 4.4, 0.7][Math.round(s * 3 + i * 5) % 8], w = on(s / l, s % 3 < 1.5 ? -0.3 : -1.3); kit.cylinder(at(...w), foot(...w), at.z(tall - 0.9), 0.2, 0.17, { sides: 6, skin: wood }); }
      });
    }
  });
  // The flume. A box open at the top with ribs close together, on bents, over Grant Street and the tracks. It comes down from the hill in two bends.
  const flume = [[-52, -32.3, 8.6], [-1, -47.5, 10.2], [28.5, -59.6, 12], [41.4, -70.3, 13.5], [48, -84, 15], [54, -92, 16.5]];
  for (let i = 1; i < flume.length; i++) {
    const [p, q] = [flume[i - 1], flume[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const on = (s, o, h = 0) => at(p[0] + e[0] * s - e[1] * o, p[1] + e[1] * s + e[0] * o, p[2] + ((q[2] - p[2]) * s) / l + h);
    kit.quad(on(0, 0.85), on(0, -0.85), on(l, -0.85), on(l, 0.85), "deck/plank", { both: true });
    for (const o of [-0.85, 0.85]) kit.beam(on(0, o, 0.55), on(l, o, 0.55), 0.1, 1.1, "boards/plank"), kit.beam(on(0, o * 0.8, -0.2), on(l, o * 0.8, -0.2), 0.22, 0.3, wood);
    const n = Math.max(1, Math.round(l / 4.2));
    for (let k = 0; k <= n; k++) {
      let s = (l * k) / n, x = p[0] + e[0] * s;
      // Two tracks pass at 21.4 and 25.7 m from the middle of the road. One bent stands between them, and the next ones clear of them.
      if (x > 23.7 && x < 27.4) continue;
      if (x > 19.4 && x < 23.7) (s = (23.68 - p[0]) / e[0]), (x = 23.68);
      const ground = kit.ground(...on(s, 0).slice(0, 2)) - 0.6, z = on(s, 0)[2], tall = z - ground;
      // No legs in the roadway.
      if (tall < 1 || Math.abs(x) < 6.4) continue;
      for (const o of [-1, 1]) kit.beam(on(s, o * 0.9, -0.3), [...on(s, o * (0.9 + tall * 0.1)).slice(0, 2), ground], 0.26, 0.26, wood, { ends: false });
      kit.fine(() => {
        kit.beam(on(s, -1.7, -0.35), on(s, 1.7, -0.35), 0.24, 0.26, wood);
        for (let d = 0.6; d < tall - 2; d += 3.4) for (const o of [-1, 1]) kit.beam(on(s, o * (0.9 + d * 0.1), -d), on(s, -o * (0.9 + (d + 3.2) * 0.1), -Math.min(tall - 0.7, d + 3.2)), 0.07, 0.2, wood, { ends: false });
        if (x < -8 && k < n) for (const o of [-1, 1]) kit.beam(on(s, o * 1.3, -4), on(Math.min(l, s + l / n), o * 1.3, -4), 0.1, 0.22, wood, { ends: false });
      });
    }
    kit.fine(() => { for (let s = 0.4; s < l; s += 0.75) for (const o of [-0.97, 0.97]) kit.beam(on(s, o, -0.3), on(s, o, 1.18), 0.13, 0.15, wood, { ends: false }); });
  }
  // The narrow walk beside it to the north, with a landing over the edge of the road.
  const walk = (x, o, h) => at(x, -29.6 - (x + 45) * 0.31 + o, 8.6 + (x + 45) * 0.036 + h);
  for (const o of [-0.45, 0.45]) kit.beam(walk(-45, o, 0), walk(26, o, 0), 0.16, 0.24, "timber/weathered");
  kit.quad(walk(-45, 0.4, 0.14), walk(-45, -0.4, 0.14), walk(26, -0.4, 0.14), walk(26, 0.4, 0.14), "deck/weathered", { both: true });
  kit.quad(walk(-13, 1.6, 0.18), walk(-13, -1.4, 0.18), walk(-5.5, -1.4, 0.18), walk(-5.5, 1.6, 0.18), "deck/plank", { both: true });
  for (const x of [-38, -30, -22, -14, -7, 8, 14, 20, 26]) for (const o of [-0.5, 0.5]) { const g = kit.ground(...walk(x, o, 0).slice(0, 2)) - 0.5; kit.beam(walk(x, o, 0), [...walk(x, o * 3, 0).slice(0, 2), g], 0.2, 0.2, wood, { ends: false }); }
  // The landing at the corner, with a mast, and the lone bents beyond it.
  for (const y of [-29.5, -26.5, -23.5, -20.5]) under(y + 1.5, low(y), [-46.5, -49.2, -58, -60.5]);
  kit.quad(at(-46, -30, low(-30) + 0.3), at(-60.4, -30, low(-30) + 0.3), at(-60.4, -20, low(-20) + 0.3), at(-46, -20, low(-20) + 0.3), "deck/weathered", { both: true });
  kit.post(at(-54, -19), at.z(6.5), at.z(17.2), 0.3, wood);
  kit.fine(() => { stick([-54, -19, 14.5], [-49, -22, 9], 0.16, 0.16), stick([-56.5, -19, 14.4], [-51.5, -19, 14.4], 0.2, 0.24); });
  for (const [x, y, z] of [[-53.5, -33.5, 5.6], [-51.5, -38, 5], [-49.5, -42.5, 4.6]]) {
    for (const o of [-1.9, 1.9]) kit.cylinder(at(x + o, y + o * 0.3), foot(x + o, y), at.z(z), 0.17, 0.15, { sides: 6, skin: wood });
    stick([x - 2.3, y - 0.7, z], [x + 2.3, y + 0.7, z], 0.28, 0.3), kit.fine(() => stick([x - 2.1, y - 0.6, -1.5], [x + 2.1, y + 0.6, -1.5], 0.14, 0.24));
  }
  for (const [x, y] of [[-49, -47.5], [-47.6, -48.5], [-46, -48]]) kit.cylinder(at(x, y), foot(x, y), at.z(4), 0.17, 0.15, { sides: 6, skin: wood });
});

register("bay-view-villa", (kit, record) => {
  // The house on the hill above the brewery. The map of 1904 has its plan: two floors and a basement, round bays at the two corners to the west,
  // a bay in the middle of three sides, and a veranda all round. EN shows the north-west corner over the trees.
  const at = place(kit, record), z = at.z, X0 = 110.5, X1 = 128, Y0 = -33.7, Y1 = -21, floor = 25.2, eave = 34.8, foot = -6;
  const f = kit.facade({ on: "clapboard", paint: "cream", trim: "white", window: "sash", foot: "stone", storeys: 2, first: 4.4, bays: 0, lit: 0.4 });
  const c = (list) => list.map(([x, y]) => at(x, y)), body = c([[X1, Y0], [X1, Y1], [X0, Y1], [X0, Y0]]);
  kit.walls(body, z(eave) - z(floor), f, { from: z(floor), foot: 0 });
  kit.walls(c([[X1 + 1.8, Y0 - 1.8], [X1 + 1.8, Y1 + 1.8], [X0 - 1.8, Y1 + 1.8], [X0 - 1.8, Y0 - 1.8]]), z(floor) - z(foot + 18), kit.facade({ on: "ashlar", paint: "sandstone", trim: "sandstone", window: "none", foot: "stone", storeys: 1, first: 4, bays: 0 }), { from: z(foot + 18) });
  const deck = c([[X1 + 2, Y0 - 2], [X1 + 2, Y1 + 2], [X0 - 2, Y1 + 2], [X0 - 2, Y0 - 2]]);
  kit.flat(deck, z(floor), "deck/plank");
  // The roof of the veranda and its posts.
  const inner = body, lo = z(28.9), hi = z(29.9);
  deck.forEach((p, i) => { const q = deck[(i + 1) % 4]; kit.quad([...p, lo], [...q, lo], [...inner[(i + 1) % 4], hi], [...inner[i], hi], "tinroof/tin"); });
  kit.band(deck, z(28.45), lo, 0.05, "plain/white");
  deck.forEach((p, i) => {
    const q = deck[(i + 1) % 4], l = long(p, q), n = Math.round(l / 2.7);
    for (let k = 0; k < n; k++) kit.post([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n], z(floor), z(28.5), 0.24, "plain/white");
    kit.rail(p, q, z(floor), { high: 0.85, skin: "white" });
  });
  // Round bays at the corners to the west, one bay in the middle of the west and one to the north and the south.
  const bay = (x, y, r, sides, roof) => {
    const ring = Array.from({ length: sides }, (_, i) => { const t = ((i + 0.5) * 2 * Math.PI) / sides; return at(x + r * Math.cos(t), y + r * Math.sin(t)); }), m = at(x, y);
    kit.walls(ring, z(eave + 0.3) - z(floor), kit.facade({ on: "clapboard", paint: "cream", trim: "white", window: "sash", foot: "stone", storeys: 2, first: 4.4, bays: 1, lit: 0.4 }), { from: z(floor), foot: 0 });
    kit.band(ring, z(eave - 0.35), z(eave + 0.3), 0.28, "plain/white");
    if (roof) kit.lathe(m, [[r + 0.45, z(eave + 0.3)], [r + 0.1, z(eave + 0.9)], [r * 0.85, z(eave + 1.9)], [r * 0.5, z(eave + 2.9)], [0.12, z(eave + 3.7)], [0.05, z(eave + 4.9)]], { sides: 12, skin: "slateroof/slateroof" });
  };
  bay(X0 + 0.6, Y1 - 0.6, 1.9, 8, true), bay(X0 + 0.6, Y0 + 0.6, 1.9, 8, true);
  for (const [a, b, o, d] of [[[X0, -29.2], [X0, -25.6], [-0.9, 0], 0], [[X0 + 10.3, Y1], [X0 + 5.9, Y1], [0, 0.9], 1], [[X0 + 5.9, Y0], [X0 + 10.3, Y0], [0, -0.9], 1]]) {
    const p = [a, b].map(([x, y]) => [x + o[0], y + o[1]]), path = c(d ? [a, p[0], p[1], b] : [b, p[1], p[0], a]);
    kit.walls(d ? path.slice().reverse() : path, z(eave) - z(floor), kit.facade({ on: "clapboard", paint: "cream", trim: "white", window: "sash", foot: "stone", storeys: 2, first: 4.4, bays: 1, lit: 0.4 }), { from: z(floor), foot: 0 });
    gabled(kit, d ? [path[1], path[2], path[3], path[0]].reverse() : [path[1], path[2], path[3], path[0]], z(eave + 0.2), 1.7, { over: 0.4, f, skin: "roof/shingle" });
  }
  kit.cornice(body, z(eave - 0.7), { high: 0.75, out: 0.5, skin: "white" });
  // A hip with a flat top, and two chimneys.
  const top = c([[X1 - 4.6, Y0 + 4.4], [X1 - 4.6, Y1 - 4.4], [X0 + 4.6, Y1 - 4.4], [X0 + 4.6, Y0 + 4.4]]), out = c([[X1 + 0.6, Y0 - 0.6], [X1 + 0.6, Y1 + 0.6], [X0 - 0.6, Y1 + 0.6], [X0 - 0.6, Y0 - 0.6]]);
  out.forEach((p, i) => kit.quad([...p, z(eave)], [...out[(i + 1) % 4], z(eave)], [...top[(i + 1) % 4], z(eave + 3.7)], [...top[i], z(eave + 3.7)], "roof/shingle"));
  kit.flat(top, z(eave + 3.7), "tarroof/tar");
  kit.rail(top[2], top[3], z(eave + 3.7), { high: 0.7 }), kit.rail(top[1], top[2], z(eave + 3.7), { high: 0.7 });
  for (const [x, y] of [[X1 - 5, -24], [X0 + 7, -31]]) kit.chimney(at(x, y), z(eave + 1), z(eave + 5.4), { wide: 0.8, deep: 0.8 });
  // Stairs down the slope to the west, in two arms.
  kit.fine(() => { for (const y of [-31, -23.8]) kit.beam(at(X0 - 2, -27.4, 25), at(X0 - 7, y, 20.8), 1.6, 0.22, "deck/plank"); });
});

register("bay-view-yard", (kit, record) => {
  // What stood in the yard of the brewery in EN of about 1900: cordwood in a long stack, a car with stakes on the siding, a shed with a weighing booth.
  const at = place(kit, record), g = (x, y) => kit.ground(...at(x, y)), on = (x, y, h) => [...at(x, y), g(x, y) + h];
  // The stack: three rows, its long face to the north-west.
  const a = [67.6, 53.2], b = [64.9, 42.6], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (s, o, h) => on(a[0] + e[0] * s + e[1] * o, a[1] + e[1] * s - e[0] * o, h);
  const face = [p(0, 0, -0.2), p(l, 0, -0.2), p(l, 0, 2.4), p(0, 0, 2.5)], rear = [p(0, -2.6, -0.2), p(l, -2.6, -0.2), p(l, -2.6, 2.4), p(0, -2.6, 2.5)];
  kit.quad(...face, "plain/brown"), kit.quad(rear[1], rear[0], rear[3], rear[2], "boards/brown"), kit.quad(rear[0], face[0], face[3], rear[3], "timber/brown"), kit.quad(face[1], rear[1], rear[2], face[2], "timber/brown"), kit.quad(face[3], face[2], rear[2], rear[3], "timber/brown");
  kit.fine(() => {
    for (let r = 0; r < 9; r++) for (let i = 0; i < 38; i++) {
      const s = 0.18 + i * 0.285 + (r % 2) * 0.12, h = 0.12 + r * 0.265, k = 0.11 + ((i * 7 + r * 3) % 5) * 0.008, c = p(s, 0.05 + ((i * 5 + r) % 4) * 0.03, h), d = [e[0], e[1]];
      kit.plane(Array.from({ length: 5 }, (_, j) => { const t = ((j + ((i + r) % 3) / 3) * 2 * Math.PI) / 5, q = at(a[0] + e[0] * (s + k * Math.cos(t)) + e[1] * 0.1, a[1] + e[1] * (s + k * Math.cos(t)) - e[0] * 0.1); return [q[0], q[1], c[2] + k * Math.sin(t)]; }), (i + r * 2) % 3 ? "plain/tan" : "plain/buff");
    }
  });
  // The flat car.
  const m = [53.9, 60.6], n = [50.6, 48.4], w = Math.hypot(n[0] - m[0], n[1] - m[1]), v = [(n[0] - m[0]) / w, (n[1] - m[1]) / w], base = Math.max(g(...m), g(...n)), q = (s, o, h) => [...at(m[0] + v[0] * s + v[1] * o, m[1] + v[1] * s - v[0] * o), base + h];
  kit.beam(q(0, 0, 1.05), q(w, 0, 1.05), 2.6, 0.3, "boards/brown");
  for (const s of [1.7, w - 1.7]) kit.beam(q(s - 1.1, 0, 0.5), q(s + 1.1, 0, 0.5), 1.7, 0.7, "plain/iron");
  kit.fine(() => { for (let i = 0; i < 8; i++) for (const o of [-1.33, 1.33]) kit.beam(q(0.5 + (i * (w - 1)) / 7, o, 0.95), q(0.5 + (i * (w - 1)) / 7, o, 2.5), 0.1, 0.1, "plain/weathered"); });
  // The shed at the wall of the brew house and the booth before it, with a hood on two posts.
  const shed = [[69.2, 35.4], [63.4, 34.6], [63.9, 30.4], [69.7, 31.2]].map(([x, y]) => at(x, y)), foot = g(66, 33), f = wood(kit, { on: "boards", paint: "brown" });
  kit.walls(shed, foot + 3.5, f), kit.plane(shed.map((r, i) => [...r, foot + (i === 1 || i === 2 ? 3.4 : 3.9)]), "roof/weathered");
  const booth = [[64.9, 42.1], [62.7, 41.8], [63, 39.6], [65.2, 39.9]].map(([x, y]) => at(x, y)), z = g(64, 41);
  for (const r of booth) kit.post(r, z - 0.3, z + 2.3, 0.14, "plain/weathered");
  kit.walls([booth[2], booth[3], booth[0]].slice(), z + 2.3, f, { closed: false });
  gabled(kit, booth, z + 2.3, 0.75, { over: 0.5, skin: "roof/weathered", f });
});

register("bay-view-washed", (kit, record) => {
  // What lay on the hill south of the brewery after the giants had washed it, read in FC: a flume on bents, logs and a white boulder.
  const at = place(kit, record), g = (x, y) => kit.ground(...at(x, y)), line = [[64.3, -46.5], [71, -53.5], [79, -63], [88, -75], [97, -86]], top = (i) => at.z(17.4 + i * 0.12);
  line.slice(1).forEach(([x, y], i) => {
    const [a, b] = line[i], p = at(a, b), q = at(x, y);
    kit.beam([...p, top(i)], [...q, top(i + 1)], 1.1, 0.12, "deck/plank");
    const l = long(p, q), n = [(-(q[1] - p[1]) / l) * 0.55, ((q[0] - p[0]) / l) * 0.55];
    for (const s of [1, -1]) kit.beam([p[0] + n[0] * s, p[1] + n[1] * s, top(i) + 0.35], [q[0] + n[0] * s, q[1] + n[1] * s, top(i + 1) + 0.35], 0.08, 0.7, "plain/white");
    const many = Math.max(2, Math.round(l / 3.4));
    for (let k = 0; k < many; k++) {
      const t = k / many, u = a + (x - a) * t, v = b + (y - b) * t, z = top(i + t) - 0.1, low = g(u, v), [m, o] = at(u, v);
      if (z - low < 0.4) continue;
      for (const s of [1, -1]) kit.beam([m + n[0] * s * 2.2, o + n[1] * s * 2.2, low - 0.3], [m + n[0] * s, o + n[1] * s, z], 0.18, 0.18, "timber/weathered");
      kit.fine(() => kit.beam([m + n[0] * 1.8, o + n[1] * 1.8, low + (z - low) * 0.35], [m - n[0] * 1.5, o - n[1] * 1.5, low + (z - low) * 0.6], 0.06, 0.18, "timber/weathered"));
    }
  });
  for (const [a, b, r] of [[[103.5, -284.2], [102.6, -271.3], 0.3], [[101.2, -258.2], [105.6, -275.2], 0.28], [[55.3, -79.5], [62, -92], 0.35], [[93.7, -230.5], [88.2, -192.6], 0.3], [[98.4, -290.8], [100.3, -292.6], 0.11], [[104, -297.3], [105.5, -299.6], 0.05], [[105.8, -297.8], [106.7, -298.6], 0.05]])
    {
    // Six sides, so that a log is round near the camera.
    const p = at(...a), q = at(...b), s = long(p, q), n = [-(q[1] - p[1]) / s, (q[0] - p[0]) / s], ring = ([x, y], z) => Array.from({ length: 6 }, (_, i) => { const t = (i * Math.PI) / 3; return [x + n[0] * r * Math.cos(t), y + n[1] * r * Math.cos(t), z + r * 0.7 + r * Math.sin(t)]; });
    const u = ring(p, g(...a)), v = ring(q, g(...b));
    u.forEach((_, i) => { const k = (i + 1) % 6; kit.quad(u[i], u[k], v[k], v[i], "timber/weathered", { both: true }); });
    kit.plane(u, "plain/tan"), kit.plane(v.slice().reverse(), "plain/tan");
  }
  const c = at(107.5, -297.7), z = g(107.5, -297.7);
  kit.lathe(c, [[0.26, z - 0.1], [0.34, z + 0.1], [0.27, z + 0.26], [0.05, z + 0.34]], { sides: 7, skin: "plain/white" });
});

register("frye-bruhn", (kit, record) => {
  // The packing house of Frye and Bruhn from the south, as EM shows it 750 m off. The outline, the stacks and the windows are read there.
  // The map of 1904 has a larger plant, with the row of low sheds along the south edge, and gives the depth of the blocks.
  const at = place(kit, record), z = at.z, deck = 3, f = wood(kit, { on: "boards", paint: "brown", trim: "brown" });
  const ring = (x0, x1, y0, y1) => [at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0)], pier = ring(-105.5, -1.9, 688, 762), arm = ring(-121, -105.5, 694, 704);
  for (const [p, t] of [[pier, 4], [arm, 3.4]]) kit.flat(p, z(deck), "deck/plank"), kit.piles(p, z(deck - 0.1), { thick: 0.5, every: t });
  const block = (x0, x1, y0, y1, high, skin = "tarroof/tar") => { const p = ring(x0, x1, y0, y1); kit.walls(p, z(high) - z(deck), f, { from: z(deck) }), kit.flat(p, z(high - 0.02), skin); return p; };
  const ridge = (x0, x1, y0, y1, eave, top) => { const p = ring(x0, x1, y0, y1); kit.walls(p, z(eave) - z(deck), f, { from: z(deck) }), gabled(kit, [p[3], p[0], p[1], p[2]], z(eave), top - eave, { over: 0.4, skin: "roof/weathered", f }); };
  // The low sheds along the edge, and one with a gable at the road.
  const lean = ring(-96, -13.3, 690, 698);
  kit.walls(lean, z(7) - z(deck), f, { from: z(deck) }), kit.plane([[...lean[3], z(6.8)], [...lean[0], z(6.8)], [...lean[1], z(8.4)], [...lean[2], z(8.4)]], "roof/weathered");
  ridge(-13.3, -3.1, 690, 706, 9.4, 12.2), ridge(-108.1, -96.4, 692, 704, 6.4, 8.6);
  // The house for killing, the tall block at its west end, and the block to the east with two rows of windows.
  block(-84.5, -77.2, 712, 728, 11.6), block(-77.4, -69.8, 712, 722, 17), block(-69.8, -61.8, 712, 740, 13.2);
  const long1 = block(-62.3, -41.2, 713, 742, 16.2), front = block(-53.2, -38.4, 704, 713, 11), east = block(-38.4, -24.7, 712, 742, 14.1);
  for (const x of [-60.4, -57.9, -55.2]) for (const y of [9.3, 12.2]) light(kit, long1[3], long1[0], x + 62.3, z(y), z(y + 1.5), { wide: 1.1, trim: "white", skin: "plain/white" });
  for (const x of [2.2, 4.6, 7, 9.4, 11.7]) for (const y of [8.7, 11.7]) light(kit, east[3], east[0], x, z(y), z(y + 1.5), { wide: 1, trim: "white", skin: y > 10 && x > 6 ? "plain/white" : "plain/iron" });
  for (const x of [3, 7.4, 11.8]) light(kit, front[3], front[0], x, z(8.8), z(10.2), { wide: 1, trim: "brown" });
  // Two iron stacks from the boilers, and a third farther back.
  for (const [x, y, top, coal] of [[-70.6, 709.5, 24.4, true], [-63.5, 709.5, 23.2, false], [-48.5, 730, 21.7, true]]) {
    const c = at(x, y);
    kit.cylinder(c, z(deck), z(top), 0.55, 0.5, { sides: 10, skin: "plain/iron" });
    if (coal) kit.smoke(...c, z(top + 0.2), 0.6, { coal: true });
  }
  kit.fine(() => { for (const y of [688.2, 761.8]) kit.rail(at(-105, y), at(-2, y), z(deck), { high: 0.9 }); });
});
