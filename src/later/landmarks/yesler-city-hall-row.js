// Yesler from the City Hall up to Fifth, as photograph EP of about 1895 has it behind the hall: the shops from 410 to 420 with the
// Baldwin, the tenement at Fourth, and south of the street the tenement on posts, the wash house, the Clifton and the General Arthur wall.
//
// Measured in EP, on the planes of the walls that the Sanborn map of 1893 gives: the sides toward the camera, which are those to the
// west. The fronts on Yesler are seen at a sharp angle. What looks east or south and the colours are guesses.
import { register } from "./index.js";
import { door, opening } from "./church-parts.js";

const tar = "tarroof/tar", white = "plain/white", brown = "plain/brown", black = "plain/black";
// Places of the scene in the frame of a record.
const here = ({ at: [x, y], turn }) => {
  const a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return ([X, Y]) => [(X - x) * c + (Y - y) * s, (Y - y) * c - (X - x) * s];
};
const far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const panel = (kit, a, b, x0, x1, y0, y1, out, skin) => { const p = kit.onWall(a, b); kit.plane([p(x0, y0, out), p(x1, y0, out), p(x1, y1, out), p(x0, y1, out)], skin); };
const write = (kit, a, b, text, x0, x1, y, high, more) => { const p = kit.onWall(a, b), q = (x) => p(x, 0, 0).slice(0, 2); kit.letters(text, q(x0), q(x1), y, high, { ink: "white", font: 0, ...more }); };
const sash = (kit, a, b, x, y, w, h, more) => opening(kit, a, b, { x, y, w, h, trim: "white", ring: 0.1, bars: [1, 2], ...more });
// Skin seen from both sides.
const both = (kit, path, skin) => { kit.plane(path, skin); kit.plane([...path].reverse(), skin); };
// An awning on the wall from a to b with closed ends.
const awning = (kit, a, b, x0, x1, top, low, out, skin = "canvas/canvas") => {
  const p = kit.onWall(a, b);
  both(kit, [p(x0, low, out), p(x1, low, out), p(x1, top, 0.04), p(x0, top, 0.04)], skin);
  for (const x of [x0, x1]) both(kit, [p(x, low, 0.04), p(x, low, out), p(x, top, 0.04)], skin);
};
// A gallery along the wall from a to b: floor, posts and rail. down: how far its posts go below the floor.
const gallery = (kit, a, b, { floor, out, posts, rail = 0.95, up = 0, down = 0, skin = white, deck = "deck/plank", x0 = 0, x1 = far(a, b) }) => {
  const p = kit.onWall(a, b), at = (x, z) => p(x, z, out);
  kit.plane([p(x0, floor, 0), p(x0, floor, out), p(x1, floor, out), p(x1, floor, 0)], deck); kit.plane([p(x0, floor - 0.16, out), p(x0, floor - 0.16, 0), p(x1, floor - 0.16, 0), p(x1, floor - 0.16, out)], "boards/brown");
  kit.bar(p, x0, x1, floor - 0.2, floor + 0.02, out + 0.03, skin);
  for (const x of posts) if (up || down) kit.beam(at(x, floor - down), at(x, floor + up), 0.12, 0.12, skin);
  if (rail) kit.fine(() => {
    for (const z of [rail, rail * 0.5, 0.12]) kit.beam(at(x0, floor + z), at(x1, floor + z), 0.06, 0.08, skin);
    for (const x of [x0, x1]) kit.beam(at(x, floor + rail), p(x, floor + rail, 0), 0.06, 0.08, skin);
  });
};

// 410 and 412 Yesler, a plumber and the Seattle Rubber Stamp Works on the map of 1893. Its blind west wall is a hoarding for the
// Baldwin next door, and a board for a man who repairs stoves stands out beyond the corner.
register("ych-stove-repairs", (kit, record) => {
  const o = here(record), H = 9.15, A = o([-66.3, -747.7]), B = o([-70.9, -756.7]), C = o([-72.1, -757.8]), E = o([-65.4, -762.9]), N = o([-60.6, -749.6]);
  const side = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" }), dark = kit.facade({ on: "boards", paint: "brown", trim: "brown", bays: 0, foot: "boards" });
  const front = kit.facade({ on: "clapboard", paint: "buff", trim: "white", bays: 0, foot: "boards" }), shop = kit.facade({ on: "boards", paint: "brown", trim: "white", bays: 3, ground: "shop", storeys: 1, foot: "boards" });
  kit.wall(A, B, H, side); kit.wall(B, C, H - 0.05, dark); kit.wall(E, N, H, side); kit.wall(N, A, H, side);
  kit.wall(C, E, 4.4, shop); kit.wall(C, E, H - 4.4, front, { from: 4.4, foot: 0 });
  kit.flat([A, B, C, E, N], H - 0.35, tar);
  const l = far(C, E), p = kit.onWall(C, E);
  for (const [y0, y1, d] of [[H - 0.25, H + 0.05, 0.42], [H - 0.55, H - 0.25, 0.25], [4.25, 4.5, 0.3]]) kit.bar(p, -0.05, l, y0, y1, d, brown);
  kit.bar(p, 0.2, l - 0.2, 7.55, 8.45, 0.06, white);
  for (const x of [2.1, 3.35, 5.1, 6.35]) sash(kit, C, E, x, 5.5, 1.0, 2.0);
  kit.fine(() => { kit.bar(p, 0.2, l - 0.2, 5.0, 5.35, 0.08, white); kit.bar(p, 0.2, l - 0.2, 4.55, 4.85, 0.12, white); });
  // The west wall. Its measures run from its north end, 1.9 m from the corner on the map.
  const x = (m) => m - 1.9;
  kit.fine(() => { for (const m of [2.72, 6.25, 9.1]) opening(kit, A, B, { x: x(m), y: 5.45, w: 0.72, h: 1.95, trim: "brown", ring: 0.08, bars: [1, 2] }); });
  panel(kit, A, B, 0, x(9.85), 7.6, 8.85, 0.05, black); write(kit, A, B, "BALDWIN HOUSE", x(2.1), x(9.7), 7.76, 0.95, { out: 0.07, fill: 1 });
  panel(kit, A, B, x(9.95), x(12.0), 7.9, 9.1, 0.05, white);
  write(kit, A, B, "FURNISHED", x(10.05), x(11.9), 8.58, 0.38, { ink: "black", out: 0.07, fill: 1 }); write(kit, A, B, "ROOMS", x(10.2), x(11.75), 8.05, 0.38, { ink: "black", out: 0.07, fill: 1 });
  write(kit, A, B, "BATHS", x(9.8), x(12.0), 6.5, 1.0, { out: 0.06, fill: 1 });
  // The board.
  const q = kit.onWall(A, B), a = q(x(9.4), 0, 0.62), b = q(x(14.5), 0, 0.62), k = [a, b].map((e) => e.slice(0, 2)), w = 5.1;
  const r = kit.onWall(...k); kit.bar(r, 0, w, 0.5, 4.5, 0.08, brown); both(kit, [r(0, 0.5, -0.02), r(w, 0.5, -0.02), r(w, 4.5, -0.02), r(0, 4.5, -0.02)], brown);
  panel(kit, ...k, 1.2, w - 0.05, 0.55, 4.45, 0.1, black);
  write(kit, ...k, "STOVE", 1.35, 5.0, 3.3, 0.95, { out: 0.12, fill: 1 }); write(kit, ...k, "REPAIRS", 1.35, 5.0, 2.2, 0.85, { out: 0.12, fill: 1 });
  kit.fine(() => { panel(kit, ...k, 0.1, 2.9, 0.62, 1.9, 0.12, white); panel(kit, ...k, 3.05, 5.0, 0.7, 1.95, 0.11, "plain/weathered"); });
  for (const e of [0.2, 2.6, 4.9]) kit.beam(r(e, 0.5, -0.12), r(e, -0.4, -0.12), 0.14, 0.14, "timber/weathered");
});

// The Baldwin, 414 to 418 Yesler. Its upper floor stands two metres out over the walk, with windows on three sides.
register("ych-baldwin", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = 8.35, up = 4.55, out = 2;
  const side = kit.facade({ on: "clapboard", paint: "weathered", trim: "white", bays: 3, storeys: 2, foot: "boards" }), shop = kit.facade({ on: "boards", paint: "brown", trim: "white", bays: 6, ground: "shop", storeys: 1, foot: "boards" });
  const pale = kit.facade({ on: "clapboard", paint: "buff", trim: "white", bays: 0, foot: "boards" });
  kit.wall([-W, -D], [W, -D], up, shop); kit.wall([W, -D], [W, D], H, side); kit.wall([W, D], [-W, D], H, side); kit.wall([-W, D], [-W, -D], H, side);
  const A = [-W, -D - out], B = [W, -D - out];
  kit.wall([-W, -D], A, H - up, pale, { from: up, foot: 0 }); kit.wall(A, B, H - up, pale, { from: up, foot: 0 }); kit.wall(B, [W, -D], H - up, pale, { from: up, foot: 0 });
  kit.plane([[-W, -D, up], [W, -D, up], [W, -D - out, up], [-W, -D - out, up]], "boards/brown");
  kit.flat([A, B, [W, D], [-W, D]], H - 0.3, tar);
  const p = kit.onWall(A, B), e = kit.onWall([-W, -D], A);
  for (const [y0, y1, d] of [[H - 0.25, H + 0.1, 0.4], [H - 0.6, H - 0.25, 0.22]]) { kit.bar(p, -0.4, 2 * W + 0.4, y0, y1, d, brown); kit.bar(e, 0, out, y0, y1, d, brown); }
  for (const x of [0.5, 1.5]) sash(kit, [-W, -D], A, x, 5.35, 0.62, 1.8);
  for (let i = 0; i < 8; i++) sash(kit, A, B, 1 + (i * (2 * W - 2)) / 7, 5.35, 1.05, 2.05);
  kit.fine(() => { for (let i = 0; i <= 8; i++) { const x = 0.08 + (i * (2 * W - 0.16)) / 8; kit.bar(p, x - 0.07, x + 0.07, up, H - 0.6, 0.07, white); } });
  for (let i = 0; i <= 4; i++) { const u = -W + 0.15 + (i * (2 * W - 0.3)) / 4; kit.beam([u, -D - out + 0.12, up], [u, -D - out + 0.12, Math.min(0, kit.ground(u, -D - out)) - 0.1], 0.16, 0.16, "timber/weathered"); }
  awning(kit, [-W, -D], [W, -D], 0.2, 6.2, up - 0.05, 1.75, 2.35, "canvas/white");
});

// The saloon at 420 Yesler, one floor in the sharp corner to Fourth, with an awning over the walk.
register("ych-corner-saloon", (kit, record) => {
  const o = here(record), H = 4.1, P = [[-49.1, -772.6], [-44.4, -775.7], [-36.2, -776.0], [-35.4, -752.4], [-39.3, -752.0]].map(o);
  const shop = kit.facade({ on: "boards", paint: "buff", trim: "white", bays: 2, ground: "shop", storeys: 1, foot: "boards" }), side = kit.facade({ on: "clapboard", paint: "weathered", trim: "white", bays: 3, storeys: 1, foot: "boards" });
  P.forEach((a, i) => kit.wall(a, P[(i + 1) % 5], H, i < 2 ? shop : side));
  kit.flat(P, H - 0.3, tar);
  for (const i of [0, 1]) kit.bar(kit.onWall(P[i], P[i + 1]), 0, far(P[i], P[i + 1]), H - 0.25, H + 0.08, 0.3, brown);
  awning(kit, P[0], P[1], 0.1, 5.4, 3.6, 1.7, 2.6, "canvas/white");
});

// The tenement at Fourth and Yesler. Two galleries run along its west side, the upper one bright with a white wall behind it, and the
// roof falls away to the east behind a shingled strip.
register("ych-fourth-tenement", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, top = 12.3, low = 10.9, eave = 10.4;
  const wall = (bays) => kit.facade({ on: "clapboard", paint: "white", trim: "white", bays, storeys: 3, first: 4.3, foot: "boards" }), grey = kit.facade({ on: "clapboard", paint: "weathered", trim: "white", bays: 0, foot: "boards" });
  const A = [-W, D], B = [-W, -D], l = 2 * D;
  kit.wall(A, B, eave - 4.35, kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0 }), { from: 4.35, foot: 0 }); kit.wall(A, B, 4.35, kit.facade({ on: "boards", paint: "brown", trim: "white", bays: 5, ground: "shop", storeys: 1, foot: "boards" }));
  kit.wall(B, [W, -D], eave, wall(5)); kit.wall([W, -D], [W, D], low, wall(5)); kit.wall([W, D], A, low, grey, { top: [[2 * W, top], [0, low]] });
  kit.wall(B, [W, -D], low - eave, grey, { from: eave, foot: 0, top: [[2 * W, low - eave], [0, top - eave]] });
  kit.plane([[-W, -D, top], [W, -D, low], [W, D, low], [-W, D, top]], tar);
  // The strip of shingles, as deep as the galleries, which goes round the corner to Yesler.
  const p = kit.onWall(A, B), z = 10.75;
  kit.quad(p(0, z, 0.7), p(l + 1.6, z, 0.7), p(l + 1.6, top, -0.05), p(0, top, -0.05), "roof/shingle"); kit.quad(p(l + 1.6, z, 0.7), p(0, z, 0.7), p(0, z, 0), p(l + 1.6, z, 0), "boards/brown");
  kit.quad([-W - 0.7, -D - 1.6, z], [W, -D - 1.6, z - 0.4], [W, -D, low + 0.1], [-W, -D, top], "roof/shingle"); kit.quad([W, -D - 1.6, z - 0.4], [-W - 0.7, -D - 1.6, z], [-W, -D, z], [W, -D, z - 0.4], "boards/brown");
  for (const [m, w] of [[2.0, 0], [5.5, 0], [8.35, 1], [11.2, 0], [14.9, 0]]) for (const f of [7.65, 4.4]) {
    if (w) door(kit, A, B, { x: m, y: f, w: 1.05, h: 2.15, trim: "white", paint: "brown" });
    else for (const e of [-0.45, 0.45]) sash(kit, A, B, m + e, f + 0.5, 0.72, 1.7);
  }
  gallery(kit, A, B, { floor: 7.6, out: 1.3, posts: [0.1], rail: 0, skin: white });
  gallery(kit, A, B, { floor: 4.35, out: 1.3, posts: [0.1, 4.2, 8.3, 12.4, l - 0.1], rail: 0, up: 3.1, down: 4.3, skin: brown });
  // On Yesler the galleries have rails.
  for (const f of [7.6, 4.35]) gallery(kit, B, [W, -D], { floor: f, out: 1.5, posts: [0.1, 5, 10, 2 * W - 0.1], rail: 1, up: f > 5 ? 2.75 : 3.1, down: f > 5 ? 0 : 4.3 });
});

// The tenement on posts below Yesler. m runs south along its west wall from the north corner of the map, e into the building toward Fourth.
// A gable stands over its north half, the lettered board of a wire works on the other. A veranda and two galleries below it look west.
// Long timbers and poles that lie about the lot west of the tenement in EP: both ends in the scene and the height of the middle.
const DRIFT = [[-72.2, -802.6, -84.3, -800.8, -38.8], [-72.1, -808, -91.2, -801.5, -40.2], [-70.6, -810.8, -89.3, -803.7, -39.8], [-73.6, -809.3, -83.1, -807.3, -39.2], [-81.3, -794.8, -83.2, -798.4, -39.2], [-82.4, -794.6, -86.2, -797, -39.6], [-87.4, -792.2, -85.9, -795.7, -39.7], [-90.5, -789.8, -89.5, -794.9, -40], [-91, -789.3, -93.8, -793.5, -40.3], [-109.9, -782.1, -111.4, -785.2, -39.3], [-111.8, -778.7, -118.8, -782.9, -39.5], [-117.9, -776.3, -123.2, -778, -39.7], [-82.6, -801.2, -95.8, -798.4, -41.4], [-82.1, -801.8, -94.4, -797.8, -41.2], [-87.4, -799.8, -82.2, -805.5, -40.8], [-84, -803.7, -94, -799.8, -41.7], [-85.8, -804.7, -86.4, -807.6, -41.5], [-106.5, -793.9, -111.3, -792.1, -39.4], [-104.2, -782.5, -112.2, -779.8, -39.1], [-105, -784.1, -108.9, -786.1, -39.1], [-77.6, -800.7, -80.5, -803, -39], [-78, -802.8, -84, -803.6, -39.8], [-82, -809.5, -85.7, -811.6, -40.9], [-108.3, -794, -113.2, -793, -39.4], [-72.5, -799.6, -77.1, -802.1, -37.6], [-76.7, -793.6, -76, -797.2, -37.4], [-79, -791.3, -79.8, -795.2, -37.8], [-73.2, -785.8, -69.2, -790.4, -35], [-77.3, -784.5, -72.3, -789.4, -35.7]];
register("ych-wire-works", (kit, record, plan) => {
  kit.during(1894.4, 1899.5, () => {
    const h = here(record), way = ([x, y, z]) => [...h([x, y]), z - record.floor];
    for (const [x0, y0, x1, y1, z] of DRIFT) { const [a, b] = [[x0, y0], [x1, y1]].map((q) => { const [u, v] = h(q); return [u, v, Math.max(kit.ground(u, v) + 0.15, z - record.floor)]; }), r = 0.16 + 0.1 * kit.rand(); kit.beam(a, b, r, r, kit.chance(0.6) ? "timber/plank" : "timber/weathered"); }
    // Two props that lean from the street into the lot.
    for (const [a, b] of [[[-72.6, -783.5, -32.8], [-82.7, -780.8, -37.1]], [[-69.4, -785.8, -32.5], [-77.8, -784.7, -36.7]]]) kit.beam(way(a), way(b), 0.22, 0.22, "timber/plank");
  });
  const D = plan.q.d / 2, o = (m, e) => [6.7 - m, D - e], [n0, n1, s1] = [-0.8, 5.55, 14.2], deep = 12.4, gut = -1.05;
  // Heights from the floor of the veranda.
  const eave = 4.65, peak = 2.4, flat = 4.9, wall = (bays) => kit.facade({ on: "clapboard", paint: "weathered", trim: "white", bays, storeys: 1, foot: "posts" }), dark = kit.facade({ on: "boards", paint: "brown", trim: "brown", bays: 0, foot: "posts" });
  const A = o(n0, 0), M = o(n1, 0), S = o(s1, 0), lower = -5.9;
  kit.wall(A, M, eave - 3.4, wall(0), { from: 3.4, foot: 0, gable: peak }); kit.wall(M, S, flat - 3.4, wall(0), { from: 3.4, foot: 0 });
  const grey = kit.facade({ on: "clapboard", paint: "brown", trim: "white", bays: 6, storeys: 1, foot: "boards" });
  kit.wall(A, S, 3.4, grey, { foot: 0 }); kit.wall(A, S, -lower, kit.facade({ on: "boards", paint: "brown", trim: "brown", bays: 6, storeys: 2, foot: "posts" }), { from: lower, foot: 0 });
  kit.wall(S, o(s1, deep), flat, dark, { foot: lower }); kit.wall(o(s1, deep), o(n1, deep), flat, wall(3)); kit.wall(o(n1, deep), o(n0, deep), eave, wall(2), { gable: peak }); kit.wall(o(n0, deep), A, eave, wall(3), { foot: lower });
  kit.gable([6.7 - n1, D - deep, 6.7 - n0, D], eave, peak, { along: "v", over: 0.45, ends: [0.45, 0.55], skin: "roof/shingle", trim: "brown" });
  kit.flat([o(n1, 0), o(n1, deep), o(s1, deep), S].reverse(), flat, tar);
  for (const m of [1.75, 4.1]) sash(kit, A, S, m - n0, 3.55, 0.95, 1.45);
  kit.solid(6.7 - s1, D - deep, 6.7 - n0, D);
  // The board: the first letters are lost behind the gable.
  panel(kit, M, S, 0.1, 8.5, 3.45, 4.75, 0.08, black); write(kit, M, S, "WASH. WIRE WORKS", 0.2, 8.0, 3.72, 0.8, { out: 0.1, fill: 1 });
  // Veranda.
  const x0 = 0, x1 = 14.65, V = o(x0, -1.7), Z = o(x1, -1.7), v0 = o(x0, 0), v1 = o(x1, 0), p = kit.onWall(v0, v1), l = x1 - x0;
  kit.quad(p(-0.2, 2.75, 2), p(l + 0.2, 2.75, 2), p(l + 0.2, 3.4, 0), p(-0.2, 3.4, 0), "roof/shingle"); kit.quad(p(l + 0.2, 2.72, 2), p(-0.2, 2.72, 2), p(-0.2, 3.36, 0), p(l + 0.2, 3.36, 0), "boards/brown");
  kit.bar(kit.onWall(V, Z), 0, l, 2.55, 2.78, 0.08, brown);
  const posts = Array.from({ length: 7 }, (_, i) => 0.08 + (i * (l - 0.16)) / 6);
  gallery(kit, v0, v1, { floor: 0, out: 1.7, posts, up: 2.6, rail: 0.9 });
  for (const f of [-2.75, -5.95]) gallery(kit, v0, v1, { floor: f, out: 1.7, posts, up: f > -3 ? 2.6 : 3.05, down: f > -3 ? 0 : 3.5, rail: 0.9, skin: "timber/weathered" });
  // Three flights of stairs outside the galleries.
  for (const [m0, z0, m1, z1] of [[5.65, 0, 9.65, -2.75], [6.75, -2.75, 10.75, -5.95], [6.85, -5.95, 10.5, -8.3]]) for (const e of [1.8, 2.7]) {
    const q = kit.onWall(v0, v1), a = q(m0 - x0, z0, e), b = q(m1 - x0, z1, e); kit.beam(a, b, 0.08, 0.26, "timber/weathered");
    kit.fine(() => { kit.beam([a[0], a[1], a[2] + 0.95], [b[0], b[1], b[2] + 0.95], 0.06, 0.08, "timber/plank"); if (e < 2) for (let i = 1; i < 14; i++) { const t = i / 14, c = q(m0 - x0 + (m1 - m0) * t, z0 + (z1 - z0) * t, 1.8), d = q(m0 - x0 + (m1 - m0) * t, z0 + (z1 - z0) * t, 2.7); kit.beam(c, d, 0.26, 0.05, "timber/plank"); } });
  }
});

// The wash house south of it, sheathed in dark iron on the map. Its gable to the west is as wide as the map has it.
register("ych-wash-house", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = 3.1, iron = (bays) => kit.facade({ on: "corrugated", paint: "slate", trim: "brown", bays, storeys: 1, foot: "posts" });
  kit.wall([-W, -D], [W, -D], H, iron(2), { gable: 1.6, peak: 0.5 }); kit.wall([W, -D], [W, D], H, iron(3)); kit.wall([W, D], [-W, D], H, iron(2), { gable: 1.6 }); kit.wall([-W, D], [-W, -D], H, iron(3));
  kit.gable([-W, -D, W, D], H, 1.6, { along: "v", over: 0.3, ends: [0.3, 0.3], skin: "tinroof/iron", trim: "brown" });
});

// The Clifton. A white gable of two floors to South Fourth, with the low kitchen north of it, both on stilts that are half boarded.
register("ych-clifton", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, m = (x) => x - W, [k0, k1, g1] = [0.25, 5, 14.1], eave = 5.75, peak = 2.6;
  const wall = (bays, storeys = 2) => kit.facade({ on: "clapboard", paint: "white", trim: "white", bays, storeys, foot: "posts" });
  const A = [m(k1), -D], B = [m(g1), -D];
  kit.wall(A, B, eave, wall(0), { gable: peak }); kit.wall(B, [m(g1), D], eave, wall(5)); kit.wall([m(g1), D], [m(k1), D], eave, wall(3), { gable: peak }); kit.wall([m(k1), D], A, eave, wall(5));
  kit.gable([m(k1), -D, m(g1), D], eave, peak, { along: "v", over: 0.4, ends: [0.35, 0.35], skin: "roof/shingle", trim: "white" });
  for (const x of [1.85, 4.45, 7.3]) { for (const y of [3.95]) sash(kit, A, B, x, y, 0.9, 2.05); sash(kit, A, B, x, 0.7, 0.9, 2.05); }
  // The kitchen: a low eave to the street and a roof that rises to its middle.
  const K = [m(k0), -D], low = 2.2, ridge = 5.1, back = D - 3;
  kit.wall(K, A, low, wall(0, 1)); kit.wall([m(k0), back], K, low, wall(2, 1), { gable: ridge - low }); kit.wall([m(k1), back], [m(k0), back], low, wall(1, 1));
  kit.gable([m(k0), -D, m(k1), back], low, ridge - low, { along: "u", over: 0.3, ends: [0.3, 0], skin: "roof/shingle", trim: "white" });
  opening(kit, K, A, { x: 4.0, y: 0, w: 1.1, h: 1.75, ring: 0.06, trim: "white", bars: [1, 2] });
  // White boards below the floor between openings.
  const F = [m(k0), -D], under = (x0, x1, y0, y1, skin = "boards/white") => kit.bar(kit.onWall(F, B), x0 - k0, x1 - k0, y0, y1, 0.05, skin);
  under(2.9, 5.0, -2.75, -2.45); under(2.9, 3.5, -2.75, 0); under(4.55, 5.3, -2.75, 0); under(5.9, 7.3, -2.75, 0); under(5.0, g1, -0.35, 0.05);
  kit.solid(-W, -D, W, D);
});

// The west wall of 507 and 509 Yesler, which stands free above the lower roofs of the corner: a board for General Arthur cigars, and few windows.
register("ych-general-arthur", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, A = [W, -D], B = [W, D], tall = 0.65, back = H - 0.55;
  const wall = (bays, more) => kit.facade({ on: "clapboard", paint: "buff", trim: "white", bays, storeys: 2, foot: "boards", ...more });
  kit.wall([-W, -D], A, H, wall(5, { on: "clapboard", ground: "shop" })); kit.wall(A, B, H, wall(0), { top: [[2 * D, back], [0, H]] }); kit.wall(B, [-W, D], back, wall(6)); kit.wall([-W, D], [-W, -D], back, wall(4), { top: [[2 * D, H], [0, back]] });
  kit.plane([[-W, -D, H - 0.25], [W, -D, H - 0.25], [W, D, back - 0.2], [-W, D, back - 0.2]], tar);
  const p = kit.onWall(A, B);
  // The front stands higher and turns the corner for a few metres.
  kit.bar(p, 0, 6.35, H - 0.05, H + tall, 0.03, white); kit.quad(p(6.35, H - 0.05, -0.12), p(0, H - 0.05, -0.12), p(0, H + tall, -0.12), p(6.35, H + tall, -0.12), white);
  kit.wall([-W, -D], A, tall, wall(0), { from: H, foot: 0 }); kit.wall(A.map((e, i) => (i ? e + 0.12 : e)), [-W, -D + 0.12], tall, wall(0), { from: H, foot: 0 });
  kit.bar(kit.onWall([-W, -D], A), -0.1, 2 * W + 0.3, H + tall - 0.2, H + tall + 0.05, 0.35, brown);
  panel(kit, A, B, 0.02, 5.5, H - 4.05, H - 1.0, 0.05, black);
  write(kit, A, B, "GENERAL", 0.3, 5.2, H - 2.3, 1.05, { out: 0.07, fill: 1 }); write(kit, A, B, "ARTHUR", 0.3, 5.2, H - 3.6, 1.05, { out: 0.07, fill: 1 });
  for (const [x, w] of [[6.4, 1.15], [8.25, 0.85], [9.15, 0.85], [10.7, 0.95]]) opening(kit, A, B, { x, y: H - 3.4, w, h: 1.95, ring: 0.07, trim: "white", bars: [1, 2] });
  opening(kit, A, B, { x: 7.8, y: H - 5.5, w: 0.5, h: 1.2, ring: 0.06, trim: "white", bars: [1, 1] });
  // The two bays of the front that the map draws.
  for (const x of [0.35, 0.7]) kit.bay([-W + x * 2 * W, -D], "front", { wide: 2.4, out: 0.75, high: H - 0.15, storeys: 2, facade: wall(1), skin: "roof/shingle", trim: "white" });
});

// The German House, 315 Jefferson, a dark front with two square bays under one skirt of shingles, measured in GY from Third. The board that
// sells meals stands on its roof: ES and GY have three of its corners within 0.2 m of each other. The roof falls to the west and to the back.
register("ych-german-house", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, l = 2 * W, d = 2 * D, A = [-W, -D], B = [W, -D], p = kit.onWall(A, B), z = { fw: 8.7, fe: 10.1, bw: 6.7, be: 7.7 };
  const wall = (bays) => kit.facade({ on: "clapboard", paint: "weathered", trim: "weathered", bays, storeys: 2, foot: "boards" }), front = kit.facade({ on: "clapboard", paint: "brown", trim: "buff", bays: 0, foot: "boards" });
  kit.wall(A, B, 3.8, kit.facade({ on: "boards", paint: "brown", trim: "buff", bays: 4, ground: "shop", storeys: 1, foot: "boards" }));
  kit.wall(A, B, z.fw - 3.8, front, { from: 3.8, foot: 0, top: [[l, z.fw - 3.8], [0, z.fe - 3.8]] });
  kit.wall(B, [W, D], z.fw, wall(0), { top: [[d, z.bw], [0, z.fw]] }); kit.wall([W, D], [-W, D], z.bw, wall(3), { top: [[l, z.be], [0, z.bw]] }); kit.wall([-W, D], A, z.fe, wall(0), { top: [[d, z.fe], [0, z.be]] });
  kit.plane([[-W - 0.1, -D - 0.1, z.fe], [W + 0.2, -D - 0.1, z.fw], [W + 0.2, D + 0.2, z.bw]], "tinroof/tin"); kit.plane([[-W - 0.1, -D - 0.1, z.fe], [W + 0.2, D + 0.2, z.bw], [-W - 0.1, D + 0.2, z.be]], "tinroof/tin");
  kit.bar(p, 0, l, 3.7, 3.95, 0.2, brown);
  // The bays: two windows to the street and one at each side, over a panelled foot.
  const out = 0.9, half = 1.1, sheet = "roof/shingle", glazed = kit.facade({ on: "boards", paint: "buff", trim: "buff", bays: 0 });
  for (const c of [4.6, 9.4]) {
    const q = [p(c - half, 0, 0), p(c - half, 0, out), p(c + half, 0, out), p(c + half, 0, 0)].map((e) => e.slice(0, 2));
    for (let i = 0; i < 3; i++) { kit.wall(q[i], q[i + 1], 3.6, glazed, { from: 3.85, foot: 0 }); for (const x of i === 1 ? [0.6, 1.6] : [0.45]) sash(kit, q[i], q[i + 1], x, 4.7, i === 1 ? 0.72 : 0.62, 2.15, { trim: "buff" }); }
    kit.plane([...q].reverse().map((e) => [...e, 3.85]), "boards/brown");
    kit.fine(() => { kit.bar(p, c - half - 0.05, c + half + 0.05, 4.5, 4.62, out + 0.08, brown); for (const x of [-0.5, 0.5]) kit.bar(p, c + x - 0.35, c + x + 0.35, 4, 4.4, out + 0.03, brown); });
  }
  // The skirt goes out over each bay and back between them.
  const near = 0.35, over = 1.3, edge = [[-0.1, near], [3.2, near], [3.2, over], [6, over], [6, near], [8, near], [8, over], [10.8, over], [10.8, near], [l + 0.1, near]];
  for (const [x0, x1, o] of [[-0.05, 3.2, near], [3.2, 6, over], [6, 8, near], [8, 10.8, over], [10.8, l, near]]) {
    const low = o === over ? 7.5 : 8.35;
    both(kit, [p(x0, low, o), p(x1, low, o), p(x1, 8.7, 0.02), p(x0, 8.7, 0.02)], sheet); kit.bar(p, x0, x1, low - 0.18, low, o, brown);
    if (o === over) for (const x of [x0, x1]) both(kit, [p(x, low, 0.02), p(x, low, o), p(x, 8.7, 0.02)], sheet);
  }
  kit.fine(() => { for (let i = 1; i < edge.length; i++) kit.beam(p(edge[i - 1][0], edge[i - 1][1] === near && edge[i][1] === near ? 8.3 : 7.45, edge[i - 1][1]), p(edge[i][0], edge[i - 1][1] === near && edge[i][1] === near ? 8.3 : 7.45, edge[i][1]), 0.12, 0.14, brown); });
  // The board stands on posts and looks down the street.
  const E = [-W + 3.4, -D + 1.75], F = [-W + 3.4, -D - 0.1];
  kit.plane([[E[0], F[1], 9.95], [E[0], E[1], 9.95], [E[0], E[1], 11.1], [E[0], F[1], 11.1]], black); kit.plane([[E[0], E[1], 9.95], [E[0], F[1], 9.95], [E[0], F[1], 11.1], [E[0], E[1], 11.1]], "boards/weathered");
  kit.fine(() => {
    for (const v of [F[1] + 0.1, E[1] - 0.1]) kit.post([E[0] - 0.08, v], 9, 11.05, 0.1, "weathered");
    kit.letters("TABLE BOARD", F, E, 10.6, 0.36, { ink: "white", font: 0, out: 0.03 }); kit.letters("MEALS 15c", F, E, 10.08, 0.38, { ink: "white", font: 0, out: 0.03 });
  });
});

// 317 Jefferson, between the German House and Turner Hall, a light house of two floors with a small gable in the middle of its cornice. The
// front is measured in GY. ET has the same line over the roof of the German House, and the west wall below it dark.
register("ych-jefferson-317", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, l = 2 * W, d = 2 * D, A = [-W, -D], B = [W, -D], p = kit.onWall(A, B), top = 8.2, back = 7.2, peak = 9.5, g0 = 1.4, g1 = 6.1, m = (g0 + g1) / 2;
  const light = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0, foot: "boards" }), dark = (bays) => kit.facade({ on: "clapboard", paint: "weathered", trim: "weathered", bays, storeys: 2, foot: "boards" });
  kit.wall(A, B, top, light);
  kit.wall(B, [W, D], top, dark(0), { top: [[d, back], [0, top]] }); kit.wall([W, D], [-W, D], back, dark(3)); kit.wall([-W, D], A, top, dark(0), { top: [[d, top], [0, back]] });
  kit.plane([[-W - 0.1, -D, top], [W + 0.1, -D, top], [W + 0.1, D + 0.2, back], [-W - 0.1, D + 0.2, back]], "tarroof/tar");
  // The gable is a piece of roof 0.8 m deep. The cornice runs on level at both sides of it.
  kit.plane([p(g0, top, 0), p(g1, top, 0), p(m, peak, 0)], "clapboard/white"); kit.plane([p(g1, top, -0.4), p(g0, top, -0.4), p(m, peak, -0.4)], "boards/weathered");
  for (const [x, s] of [[g0 - 0.1, -1], [g1 + 0.1, 1]]) {
    const q = [p(x, top - 0.02, 0.4), p(m, peak + 0.05, 0.4), p(m, peak + 0.05, -0.45), p(x, top - 0.02, -0.45)]; kit.plane(s < 0 ? q.reverse() : q, "roof/shingle"); kit.plane((s < 0 ? q : [...q].reverse()).map(([u, v, z]) => [u, v, z - 0.1]), brown);
    kit.beam(p(x, top - 0.1, 0.38), p(m, peak - 0.03, 0.38), 0.08, 0.2, white);
  }
  for (const [x0, x1] of [[-0.05, g0], [g1, l + 0.05]]) kit.bar(p, x0, x1, top - 0.22, top + 0.03, 0.4, white);
  for (const x of [1.35, 4.8, 8.2]) sash(kit, A, B, x, 4.5, 0.85, 1.98, { trim: "brown" });
  kit.bar(p, 0, l, 3.6, 3.85, 0.3, white);
  // The shop: a door, a window, the way up to the lodgings with a blind and a gate, and a second window over the basement.
  kit.bar(p, 0.2, 1.25, 0.05, 3.4, 0.03, brown); kit.bar(p, 1.6, 4.05, 0.95, 3.45, 0.03, black); kit.bar(p, 4.4, 6.4, -0.1, 3.45, 0.02, black); kit.bar(p, 6.95, 8.75, 0.95, 3.45, 0.03, black);
  kit.fine(() => {
    for (const [x, w] of [[0.02, 0.18], [1.3, 0.25], [4.08, 0.28], [6.45, 0.45], [8.72, 0.18]]) kit.bar(p, x, x + w, 0, 3.6, 0.08, white);
    kit.bar(p, 0.2, 1.25, 2.5, 2.6, 0.06, white); kit.bar(p, 1.6, 4.05, 0.7, 0.95, 0.1, white); kit.bar(p, 6.95, 8.75, 0.7, 0.95, 0.1, white);
    for (const [x0, x1] of [[1.6, 4.05], [6.95, 8.75]]) { kit.bar(p, x0, x1, 2.55, 2.62, 0.05, brown); kit.bar(p, (x0 + x1) / 2 - 0.03, (x0 + x1) / 2 + 0.03, 0.95, 3.45, 0.05, brown); }
    kit.bar(p, 4.95, 6.1, 0.85, 2.35, 0.05, white); kit.bar(p, 4.4, 6.3, 0, 0.12, 0.06, brown); for (let x = 4.45; x < 6.3; x += 0.2) kit.bar(p, x, x + 0.05, 0, 0.75, 0.06, brown);
    kit.bar(p, 7.9, 8.7, -0.75, -0.3, 0.04, black);
    kit.bar(p, 3.4, 6.5, 2.85, 3.55, 0.5, black); const q = (x) => p(x, 0, 0.5).slice(0, 2);
    kit.letters("LODGING", q(3.55), q(6.35), 3.2, 0.28, { ink: "white", font: 0, out: 0.03 }); kit.letters("15 25 50c", q(3.75), q(6.15), 2.9, 0.22, { ink: "white", font: 0, out: 0.03 });
  });
});
