// The houses that the photographs DR and DS show about Marion and Terry in 1891: 804 Terry, the
// row at 1007 Marion with a house frame beside it, 1014 Marion, the houses on Columbia east of
// the alley, 813 Boren, the Ranke mansion, the row on Madison behind it, and the house on Marion
// west of Terry.
//
// Measured with the cameras of seattle/fits/fit_coppins.py: walls, eaves, ridges, chimneys and
// the windows of the sides that the photographs show, which are those to the south and west.
// Outlines follow the Sanborn map of 1893. The other sides, the doors and the colours are
// guesses. See docs/research/coppins-water-works.md.
//
// Places are those of the walk in metres and heights are elevations, as in the pictures.
import { register } from "./index.js";
import { door, opening, sides } from "./church-parts.js";
import { boards, chimney, guard, heap, inWalk, lights, part } from "./walk-parts.js";

const roof = "roof/shingle";
// The same windows in two rows, each row from sill to head.
const rows = (kit, y, box, side, places, levels, w, more) => { for (const [a, b] of levels) lights(kit, y, box, side, places, a, b, w, more); };

// 804 Terry. A gable with twin arched windows looks to Terry over a porch, a second one with a
// bay looks south.
register("terry-804", inWalk((kit, y, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "white", t = "plain/" + trim, wall = boards(kit, paint, trim, { foot: "wall" });
  const A = [588.9, -396.2, 594.5, -392.2], G = [588.9, -401, 596.8, -396.2], N = [594.5, -400.8, 599.4, -389.1], B = [595.4, -402.6, 599, -400.8], E = [599.4, -400.4, 604.5, -392.2];
  kit.body([
    part(y, N, 47.5, 50.4, { ridge: "in", trim }), part(y, G, 47.3, 50.2, { ridge: "across", trim }), part(y, A, 47.4, 49.8, { roof: "lean", up: "right", trim }),
    part(y, B, 47.4, 50.2, { ridge: "in", trim }), part(y, E, 47.2, 49.8, { ridge: "across", trim }),
  ], { dress: () => wall });
  const o = { trim, ring: 0.12, lit: 0.3 }, W = sides(...G)[3];
  lights(kit, y, A, "west", [-394.45], 45.1, 46.75, 1.05, o); lights(kit, y, G, "west", [-398.05, -399.3], 45.2, 46.85, 0.95, o);
  for (const v of [-398.3, -398.85]) opening(kit, ...W, { x: -396.2 - v, y: y(48.3), w: 0.42, h: 1, head: "round", bars: [1, 1], ...o });
  // The hood over the twin windows.
  kit.fine(() => { const p = kit.onWall(...W); for (const s of [-1, 1]) kit.beam(p(2.38 + s * 0.75, y(49), 0.15), p(2.38, y(49.6), 0.15), 0.12, 0.12, "plain/brown"); kit.bar(p, 0, 4.8, y(47.2) - 0.07, y(47.2) + 0.07, 0.07, t); });
  door(kit, ...sides(...A)[3], { x: 3.2, w: 1, h: 2.2, light: 0.5, trim, paint: "brown" }); lights(kit, y, G, "west", [-397, -399.4], 41.9, 43.7, 0.95, o);
  rows(kit, y, G, "south", [592.2], [[45, 47], [41.6, 44]], 1.05, o); rows(kit, y, E, "south", [602], [[45, 46.8], [41.8, 43.8]], 0.95, o);
  rows(kit, y, B, "south", [596.35, 597.55], [[45, 46.9], [41.8, 44.1]], 0.95, o);
  // Boards under the upper windows of the bay, and the hood over the window beside it.
  kit.fine(() => { const p = kit.onWall([B[0], B[1]], [B[2], B[1]]); kit.bar(p, -0.25, 3.85, y(44.45) - 0.1, y(44.45) + 0.1, 0.35, t); });
  kit.lean([591.4, -401.5, 593, -401], y(44.3), y(44.75), { up: "back", over: 0.1, trim });
  rows(kit, y, A, "north", [591.7], [[45, 46.8], [41.8, 43.8]], 0.9, o); rows(kit, y, E, "north", [601.9], [[45, 46.8], [41.8, 43.8]], 0.9, o); rows(kit, y, E, "east", [-394.5, -398.4], [[45, 46.8], [41.8, 43.8]], 0.9, o); rows(kit, y, N, "north", [596.75], [[45, 46.8], [41.8, 43.8]], 0.9, o);
  door(kit, [B[0], G[1]], [B[0], B[1]], { x: 0.8, w: 0.85, h: 2.1, light: 0.4, trim, paint: "brown" });
  kit.steps([594.9, -401.8], [-1, 0], { wide: 1.1, top: 0, skin: "plank" });
  kit.veranda([586.8, -401, 588.9, -391.2], { open: { left: true, front: true, back: true }, steps: "left", gap: -395.7, trim, eave: y(44.15), rise: 0.8, foot: "wall", posts: 4, style: "stick" });
  chimney(kit, y, [594.7, -400], 47.8, 50.7, 0.6);
  // A bent iron pipe behind the chimney.
  kit.fine(() => { kit.cylinder([595.6, -400.6], y(47.6), y(49.2), 0.11, 0.11, { sides: 6, skin: "iron" }); kit.beam([595.6, -400.6, y(49)], [596, -400.4, y(49.5)], 0.2, 0.2, "plain/iron"); });
  // Narrow boxes of slats along both sides of Terry and the south side of Columbia, and posts on
  // the north side with a plank between them.
  for (const v of [-347, -356.7, -365.3, -374.6, -379.8, -386, -392.2, -397.5, -403.4, -408.8, -414.4]) guard(kit, 571.4, v, 1.6);
  for (const v of [-346.2, -356.3, -365.5, -373.7, -383.8]) guard(kit, 558.3, v, 1.5);
  for (const u of [586.5, 593.5, 603.2, 611.4]) guard(kit, u, -431.6, 1.9);
  const posts = [575.3, 580.9, 586.8, 592.8, 598, 603.6, 610, 616.9, 622.6, 627.3, 633.3, 640.3, 647];
  kit.fine(() => posts.forEach((u, i) => {
    const z = kit.ground(u, -417.5), n = posts[i + 1]; kit.post([u, -417.5], z - 0.2, z + 1.35, 0.2, "pile");
    if (n && i !== 6) kit.beam([u, -417.45, z + 0.2], [n, -417.45, kit.ground(n, -417.5) + 0.2], 0.08, 0.3, "plain/pile", { ends: false });
  }));
  heap(kit, [594, -425], [6, 3], 26, { turn: 0.5, high: 0.9 }); heap(kit, [597.5, -420.3], [4, 0.8], 3);
  chimney(kit, y, [599, -395], 49.6, 51.4, 1);
}));

// The row at 1007 to 1011 Marion: three houses under one flat roof, each with a wing of two
// floors behind it, and two sheds on a fence of boards.
register("marion-1007", inWalk((kit, y, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "grey", wall = boards(kit, paint, paint), back = boards(kit, "grey", paint), top = 48.5, o = { trim, ring: 0.1, lit: 0.3 };
  const M = [593.6, -352.2, 614, -342.8], wings = [[593.6, -357.2, 598, -352.2], [601.3, -357.2, 605.8, -352.2], [609.1, -357.2, 613.9, -352.2]];
  kit.body([part(y, M, top, top, { roof: "flat", trim }), ...wings.map((w) => part(y, w, top - 0.1, top - 0.1, { roof: "flat", trim }))], { dress: ({ side }) => (side === "front" ? back : wall) });
  // The moulding goes round the west side below the edge of the roof.
  kit.fine(() => { for (const [a, b] of [[[593.6, -342.8], [593.6, -357.2]], [[614, -342.8], [593.6, -342.8]]]) { const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]); kit.bar(p, -0.2, l + 0.2, y(top) - 0.05, y(top) + 0.12, 0.35, "plain/" + trim); kit.bar(p, 0, l, y(47.85), y(48), 0.08, "plain/" + trim); } });
  const W = [593.6, -357.2, 598, -342.8];
  lights(kit, y, W, "west", [-349.5, -353.5], 45.6, 47.55, 0.95, o); lights(kit, y, W, "west", [-345.85, -349.5, -352.85], 42.2, 44.25, 0.95, o);
  for (const [i, w] of wings.entries()) rows(kit, y, w, "south", [[594.6, 597.2], [601.9, 604.7], [609.6, 612.3]][i], [[45.7, 47.75], [42.2, 44.3]], 0.85, o);
  for (const [a, b] of [[598, 601.3], [605.8, 609.1]]) { lights(kit, y, [a, M[1], b, M[3]], "south", [(a + b) / 2], 45.7, 47.5, 0.8, o); door(kit, [a, M[1]], [b, M[1]], { x: 1.6, w: 0.85, h: 2.1, light: 0, trim, paint: "brown" }); kit.steps([(a + b) / 2, M[1]], [0, -1], { wide: 1.1, top: 0, skin: "plank" }); }
  // The fronts to Marion, a bay and a door for each house.
  for (const x of [596, 604.2, 611.6]) kit.bay([x, M[3]], "back", { wide: 2.8, out: 1, high: y(47.6), storeys: 2, facade: { ...wall, bays: 1, trim }, trim });
  for (const x of [599.4, 607.6, 609.3]) { const p = [[M[2], M[3]], [M[0], M[3]]]; door(kit, ...p, { x: M[2] - x, w: 0.95, h: 2.2, light: 0.5, trim, paint: "brown" }); opening(kit, ...p, { x: M[2] - x, y: y(45.7), w: 0.85, h: 1.8, bars: [1, 2], ...o }); kit.steps([x, M[3]], [0, 1], { wide: 1.2, top: 0, skin: "plank" }); }
  lights(kit, y, [609, -357.2, 614, -342.8], "east", [-346, -354], 45.7, 47.6, 0.85, o); lights(kit, y, [609, -357.2, 614, -342.8], "east", [-346, -354], 42.2, 44.2, 0.85, o);
  for (const [p, q, z] of [[594.6, -347, 50.1], [606.6, -347, 50.2], [612.9, -347, 50.2], [597.4, -355.5, 49.4], [604.8, -355.5, 49.5], [612.7, -355.5, 49.6]]) chimney(kit, y, [p, q], top - 0.4, z, 0.6);
  // The sheds. The west ends are white and the rest is bare.
  const rough = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" }), pale = kit.facade({ on: "boards", paint: "white", trim: "weathered", bays: 0, foot: "boards" });
  const S = [595.4, -361.4, 602.6, -357.6], T = [611, -361.3, 614, -357.4];
  heap(kit, [591, -369.4], [8, 3.4], 90, { stones: true, high: 0.6 }); heap(kit, [588.5, -361], [9, 7], 34, { stones: true, high: 0.2 }); heap(kit, [600, -368], [16, 5], 22); heap(kit, [605, -366], [18, 8], 40, { stones: true, high: 0.2 });
  for (const [b, low] of [[S, 42.95], [T, 43.2]]) kit.body([part(y, b, low, low + 0.45, { roof: "lean", up: "back", trim: "weathered", over: 0.2 })], { dress: ({ side }) => (side === "left" ? pale : rough) });
  door(kit, [S[0], S[3]], [S[0], S[1]], { x: 2, w: 0.85, h: 1.6, y: y(41), light: 0, trim: "weathered", paint: "weathered" });
  lights(kit, y, S, "south", [600.2], 42, 42.55, 0.9, { trim: "weathered", bars: [1, 1], lit: 0 }); lights(kit, y, T, "south", [611.8], 42.2, 42.75, 0.9, { trim: "weathered", bars: [1, 1], lit: 0 });
}));

// A house of two floors going up at 1013 Marion. The lower floor is closed with rough boards,
// the upper one is bare studs with braces, and there is no roof yet.
register("marion-1013-frame", inWalk((kit, y, record) => {
  const [l, f, r, b] = [619.5, -356.9, 626.4, -342.6], wood = "plain/plank", low = y(41.6), mid = y(45.8), top = y(49);
  kit.solid(l, f, r, b);
  for (const z of [low, mid]) kit.quad([l, f, z], [r, f, z], [r, b, z], [l, b, z], "deck/plank");
  for (const [p, q] of sides(l, f, r, b)) kit.wall(p, q, low, kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0 }));
  // Plates, studs and braces of both floors, and of one wall inside.
  for (const [p, q] of [...sides(l, f, r, b), [[l, -350], [r, -350]]]) for (const [z0, z1] of [[low, mid - 0.2], [mid, top]]) {
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(long / 0.9), at = (s, z) => [p[0] + ((q[0] - p[0]) * s) / long, p[1] + ((q[1] - p[1]) * s) / long, z];
    for (const z of [z0 + 0.06, z1]) kit.beam(at(0, z), at(long, z), 0.14, 0.2, wood);
    for (let i = 0; i <= n; i++) kit.beam(at((i * long) / n, z0), at((i * long) / n, z1), 0.14, 0.14, wood, { ends: false });
    const lean = Math.min(long * 0.3, 2.4);
    kit.beam(at(0.1, z0 + 0.2), at(lean, z1 - 0.2), 0.1, 0.14, wood, { ends: false }); kit.beam(at(long - 0.1, z0 + 0.2), at(long - lean, z1 - 0.2), 0.1, 0.14, wood, { ends: false });
  }
  // A pole leans on the corner, and lumber lies beside it.
  kit.beam([626.7, -357.1, y(46.5)], [627.4, -358.8, y(41.2)], 0.12, 0.12, wood);
  kit.fine(() => { for (let i = 0; i < 7; i++) { const z = kit.ground(630, -354) + 0.1 + (i % 3) * 0.12; kit.beam([628.4 + (i % 4) * 0.35, -358 + (i % 2) * 0.4, z], [629.6 + (i % 4) * 0.35, -351.5 + (i % 3) * 0.3, z + 0.05], 0.24, 0.08, wood); } });
  heap(kit, [626, -363], [12, 6], 46, { turn: 0.35, high: 0.5 }); heap(kit, [636, -357], [14, 7], 40, { turn: 0.2, high: 0.4 }); heap(kit, [645, -359], [14, 6], 20, { turn: 0.1 });
}));

// 1014 Marion, white, with a gable to the street and a narrow wing behind it to the west.
register("marion-1014", inWalk((kit, y, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "grey", wall = boards(kit, paint, paint), M = [621.6, -315.9, 627.9, -308], N = [619.6, -307.2, 629.8, -303], o = { trim, ring: 0.1, lit: 0.3 };
  kit.body([part(y, M, 47.4, 51.4, { ridge: "in", trim: paint }), part(y, N, 47.8, 49.7, { ridge: "across", trim: paint }), part(y, [621.6, -308, 627.9, -307.2], 47.4, 51.4, { ridge: "in", trim: paint })], { dress: () => wall });
  lights(kit, y, N, "west", [-304.95], 48.2, 48.9, 0.55, o); lights(kit, y, N, "west", [-304.95], 45.4, 47.1, 0.75, o); lights(kit, y, N, "west", [-303.7], 42.9, 43.7, 0.6, o);
  lights(kit, y, M, "west", [-308.5], 45.5, 47.1, 0.75, o); lights(kit, y, M, "west", [-309.8], 44.2, 46, 0.75, o); lights(kit, y, M, "west", [-313.5], 42.5, 44.2, 0.85, o);
  lights(kit, y, M, "south", [624.6], 48.4, 49.9, 0.8, o); lights(kit, y, M, "south", [622.7, 624.75, 626.8], 45.5, 47.2, 0.8, o); lights(kit, y, M, "south", [623.1], 42.5, 44.4, 1.1, { ...o, bars: [2, 2] });
  rows(kit, y, M, "east", [-310.5, -313.8], [[45.4, 47], [42.5, 44.3]], 0.8, o); rows(kit, y, N, "north", [622, 627], [[45.4, 47], [42.5, 44.3]], 0.8, o);
  door(kit, [M[0], M[1]], [M[2], M[1]], { x: 5, w: 0.95, h: 2.2, light: 0.4, trim, paint: "brown" });
  kit.veranda([621.6, -317.8, 627.9, -315.9], { open: { front: true, left: true, right: true }, gap: 626.6, trim: paint, eave: 2.7, foot: "boards" });
  // Two white pipes stand on the ridge.
  for (const v of [-309.5, -313.2]) kit.cylinder([624.75, v], y(51), y(52.6), 0.17, 0.17, { sides: 6, skin: "white" });
}));

// The cottage behind it on the alley, with a carved porch to the west.
register("marion-alley-cottage", inWalk((kit, y, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "white", wall = boards(kit, paint, trim), dark = boards(kit, "grey", trim), M = [622.4, -281.5, 636, -274.9], X = [626.2, -283, 631.1, -281.5], o = { trim, ring: 0.1, lit: 0.3 };
  const dress = ({ side }) => (side === "left" ? wall : dark);
  kit.body([part(y, M, 46.3, 49.3, { ridge: "across", trim }), part(y, X, 46.1, 49, { ridge: "in", trim })], { dress });
  for (const [a, b] of [[624, 626.2], [631.1, 635.4]]) kit.body([part(y, [a, -283, b, -281.5], 45.1, 45.9, { roof: "lean", up: "back", trim })], { dress });
  for (const v of [-277.6, -278.9]) opening(kit, ...sides(...M)[3], { x: M[3] - v, y: y(46.2), w: 0.6, h: 1.4, head: "round", bars: [1, 2], ...o });
  lights(kit, y, M, "west", [-276.5, -280.3], 42.2, 44.2, 0.85, o); door(kit, ...sides(...M)[3], { x: 3.5, w: 0.9, h: 2.1, light: 0.4, trim, paint: "brown" });
  lights(kit, y, X, "south", [628.65], 46.6, 48, 0.8, o); lights(kit, y, X, "south", [627.7, 629.6], 42.6, 44.4, 0.8, o); lights(kit, y, [631.1, -283, 635.4, -281.5], "south", [633.3], 42.6, 44.2, 0.8, o);
  lights(kit, y, M, "north", [625.4, 629, 632.8], 42.5, 44.3, 0.85, o); lights(kit, y, M, "east", [-278.2], 42.5, 44.3, 0.85, o);
  kit.veranda([620.4, -282, 622.4, -274.7], { open: { left: true, front: true, back: true }, steps: "left", gap: -278.4, trim, eave: y(44.9), rise: 0.5, foot: "lattice", posts: 4, style: "stick" });
}));

// The Ranke mansion from the south-west: a porch of two floors under a pale gable, a dormer, a
// round tower with an open top, and a higher roof behind.
register("ranke-mansion", inWalk((kit, y, record) => {
  const paint = record.paint ?? "brown", trim = record.trim ?? "white", t = "plain/" + trim, wall = boards(kit, paint, trim, { storeys: 2, belts: true, foot: "stone" }), pale = kit.facade({ on: "shingles", paint: trim, trim, bays: 0 });
  const A = [592.1, -274.5, 600.2, -258], B = [600.2, -274.2, 609, -258.4], o = { trim, ring: 0.14, lit: 0.4 };
  kit.body([part(y, B, 47.6, 55.1, { roof: "hip", trim, over: 0.5 }), part(y, A, 47.8, 52.1, { ridge: "across", trim, over: 0.5 })], { dress: () => wall });
  // The porch to Terry. Its upper floor is closed by arches under the gable.
  const P = [589, -276.4, 592.1, -265.3], G = [589, -275.6, 592.1, -266], up = y(44.9);
  kit.veranda([P[0], -277.4, P[2], P[3]], { open: { left: true, front: true, back: true }, steps: "left", gap: -270.8, trim, eave: y(44.3), rise: 0.25, foot: "lattice", style: "stick" });
  kit.veranda([P[2], -277.4, 598, A[1]], { open: { front: true }, steps: "none", trim, eave: y(44.3), rise: 0.35, foot: "lattice" });
  for (const [a, b] of [[[G[2], G[3]], [G[0], G[3]]], [[G[0], G[3]], [G[0], G[1]]], [[G[0], G[1]], [G[2], G[1]]]]) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = long > 5 ? 3 : 1;
    kit.wall(a, b, 0.9, pale, { from: up - 0.3, foot: 0 }); kit.wall(a, b, 0.4, pale, { from: y(47.2), foot: 0 });
    for (let i = 0; i <= n; i++) kit.post([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], up, y(47.6), 0.24, t);
    kit.fine(() => { for (let i = 0; i < n; i++) kit.arch(a, b, { at: ((i + 0.5) * long) / n, foot: up, wide: long / n - 0.35, high: y(47.2) - up, thick: 0.14, out: 0.04, skin: t, sides: 10, head: 2 }); });
  }
  kit.quad([G[0], G[1], up], [G[2], G[1], up], [G[2], G[3], up], [G[0], G[3], up], "deck/plank");
  const F = [[G[0], G[3]], [G[0], G[1]]];
  kit.wall(...F, 0.02, pale, { from: y(47.6), foot: 0, gable: 4.4, relief: false }); kit.gable([G[0], G[1], 596, G[3]], y(47.6), 4.4, { along: "u", trim, over: 0.4, ends: [0.4, 0] });
  for (const s of [-0.8, 0.8]) opening(kit, ...F, { x: 4.8 + s, y: y(48.3), w: 0.8, h: 1.6, bars: [1, 2], ...o });
  door(kit, ...sides(...A)[3], { x: 12.8, w: 1.4, h: 2.5, light: 0.5, trim, paint: "brown" });
  // A square turret with a flared roof behind the gable.
  kit.turret({ at: [594, -264.6], wide: 2.8, sides: 4, from: y(49), high: 3.2, facade: { ...wall, storeys: 1, belts: false }, roof: "cone", rise: 3.4, skin: roof, trim, over: 0.35, finial: 0.8, foot: 0 });
  // The dormer over the south wall.
  kit.body([part(y, [593.8, -274.7, 597.1, -270.5], 49.8, 51.7, { ridge: "in", trim, over: 0.4 })], { dress: () => ({ ...wall, storeys: 1, belts: false, foot: "boards" }) });
  lights(kit, y, [593.8, -274.7, 597.1, -270.5], "south", [595.4], 48.6, 50.1, 0.95, o);
  // The round tower. Its top floor stands open between white posts.
  const c = [599.9, -276.2], w = 3.5;
  kit.turret({ at: c, wide: w, sides: 16, high: y(47.3), facade: { ...wall, bays: 0, corners: false }, roof: "none", trim });
  kit.belfry({ at: c, wide: w + 0.1, from: y(47.3), high: 2.9, skin: trim, roof: "spire", rise: 3.5, roofing: roof, posts: 1, base: 0.5, finial: 0.9, sides: 8, bell: false });
  for (const [z0, z1] of [[41.8, 43.8], [45, 47]]) for (const a of [-1.9, -0.95]) { const p = [c[0] + 1.86 * Math.cos(a - 0.22), c[1] + 1.86 * Math.sin(a - 0.22)], q = [c[0] + 1.86 * Math.cos(a + 0.22), c[1] + 1.86 * Math.sin(a + 0.22)]; opening(kit, p, q, { x: Math.hypot(q[0] - p[0], q[1] - p[1]) / 2, y: y(z0), w: 0.7, h: z1 - z0, bars: [1, 2], ...o }); }
  kit.fine(() => { for (const [z, r] of [[44.4, 1.8], [47.35, 1.8], [50.2, 2.15]]) kit.band(Array.from({ length: 16 }, (_, i) => [c[0] + r * Math.cos((i * Math.PI) / 8), c[1] + r * Math.sin((i * Math.PI) / 8)]), y(z) - 0.12, y(z) + 0.12, 0.1, t); });
  const E = [600.2, -274.2, 609, -258.4];
  rows(kit, y, A, "south", [593.6, 596.4], [[45.2, 47], [41.9, 43.8]], 1, o); rows(kit, y, E, "south", [603.4, 606.6], [[45.2, 47], [41.9, 43.9]], 1, o); rows(kit, y, A, "west", [-260.2, -263], [[45.2, 47], [41.9, 43.9]], 1, o);
  rows(kit, y, E, "east", [-261, -266.3, -271.6], [[45.2, 47], [41.9, 43.9]], 1, o); rows(kit, y, E, "north", [602.6, 606.6], [[45.2, 47], [41.9, 43.9]], 1, o); rows(kit, y, A, "north", [594.2, 598], [[45.2, 47], [41.9, 43.9]], 1, o);
  chimney(kit, y, [606.4, -270.4], 50, 56, 0.8); chimney(kit, y, [598.4, -263.5], 49.5, 54.6, 0.8);
}));

// 813 Boren from behind: a square dark house with a pyramid roof, and a lower part with one of
// its own toward the alley.
register("boren-813", inWalk((kit, y, record) => {
  const paint = record.paint ?? "brown", trim = record.trim ?? "brown", wall = boards(kit, paint, trim), M = [643.4, -376, 651.4, -369.8], L = [634, -376.7, 643.4, -371.2], o = { trim, ring: 0.12, lit: 0.3 };
  kit.body([part(y, M, 48.6, 50.9, { roof: "hip", trim, over: 0.6 }), part(y, L, 45.9, 47.4, { roof: "hip", trim, over: 0.5 })], { dress: () => wall });
  lights(kit, y, M, "west", [-371.1], 46.3, 48.2, 0.8, o); lights(kit, y, M, "south", [646.7], 46.1, 47.4, 1.1, { ...o, bars: [2, 2] }); lights(kit, y, M, "south", [649.4], 42.8, 44.6, 0.9, o);
  rows(kit, y, M, "east", [-371.4, -374.4], [[46, 47.8], [42.7, 44.6]], 0.9, o); rows(kit, y, M, "north", [645.6, 649.2], [[46, 47.8], [42.7, 44.6]], 0.9, o);
  lights(kit, y, L, "south", [637, 640.6], 42.7, 44.5, 0.9, o); lights(kit, y, L, "west", [-374], 42.7, 44.4, 0.9, o); lights(kit, y, L, "north", [636.6, 640.8], 42.7, 44.4, 0.9, o);
  door(kit, [M[2], M[1]], [M[2], M[3]], { x: 3.1, w: 0.95, h: 2.1, light: 0.4, trim, paint: "tan" });
  kit.veranda([651.4, -376, 653, -369.8], { open: { right: true, front: true, back: true }, steps: "right", trim, eave: 2.7, foot: "boards" });
}));

// 1016 Columbia, a plain house of two floors with a hipped roof and a porch to the south.
register("columbia-1016", inWalk((kit, y, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "grey", wall = boards(kit, paint, paint), M = [619.4, -408.6, 627.2, -400.5], R = [621.6, -400.5, 626.6, -397], o = { trim, ring: 0.12, lit: 0.3 };
  kit.body([part(y, M, 47.5, 50.2, { roof: "hip", trim: "brown", over: 0.5 }), part(y, R, 44.6, 45.8, { roof: "lean", up: "front", trim: "brown" })], { dress: () => wall });
  lights(kit, y, M, "west", [-402.1, -406.2], 45.45, 47, 1.1, o); lights(kit, y, M, "west", [-402.7], 42.3, 44, 2.2, { ...o, bars: [4, 2] }); lights(kit, y, M, "west", [-406.3], 42.25, 44, 1.1, o);
  lights(kit, y, M, "south", [621.4, 625], 45.4, 47, 1, o); lights(kit, y, M, "south", [624.8], 42.3, 44.1, 1.2, { ...o, bars: [2, 2] });
  rows(kit, y, M, "east", [-403, -406.4], [[45.4, 47], [42.3, 44]], 1, o); lights(kit, y, M, "north", [621.2, 625.4], 46, 47.2, 0.9, o);
  door(kit, [M[0], M[1]], [M[2], M[1]], { x: 1.7, w: 0.95, h: 2.2, light: 0.4, trim, paint: "brown" });
  // The skirting is dark, with two openings.
  kit.fine(() => { const p = kit.onWall([619.4, -400.5], [619.4, -408.6]); kit.bar(p, 0, 8.1, y(40.6), y(41.9), 0.05, "plain/weathered"); for (const x of [1.4, 6.6]) kit.bar(p, x - 0.45, x + 0.45, y(41.25), y(41.7), 0.07, "plain/black"); });
  kit.veranda([619.6, -410.6, 627.4, -408.6], { open: { front: true, left: true, right: true }, gap: 625.9, trim, eave: y(44.5), rise: 0.8, foot: "boards", posts: 5 });
  chimney(kit, y, [621.6, -404.2], 48.6, 49.9, 0.5);
}));

// The row at 1020 to 1024 Columbia: a tall roof cut off flat over three fronts, each with a bay
// under a steep pointed gable, and porches between them.
register("columbia-1020", inWalk((kit, y, record) => {
  const paint = record.paint ?? "brown", trim = record.trim ?? "brown", wall = boards(kit, paint, trim), M = [631.4, -410.3, 652.6, -400.4], o = { trim: "tan", ring: 0.12, lit: 0.35 };
  const back = [[636.7, -400.4, 640, -397.4], [644.2, -400.4, 647.6, -397.5], [632.6, -400.4, 634.6, -397.4]];
  kit.body([part(y, M, 48, 53.4, { roof: "hip", deck: 0.42, trim, over: 0.6 }), ...back.map((b) => part(y, b, 44.8, 45.6, { roof: "lean", up: "front", trim }))], { dress: ({ side }) => (side === "left" ? boards(kit, "white", trim) : wall) });
  const pale = kit.facade({ on: "shingles", paint: "tan", trim, bays: 0 });
  for (const x of [633, 641.2, 649.4]) {
    kit.bay([x, M[1]], "front", { wide: 2.9, out: 1.2, high: y(47.9), storeys: 2, facade: { ...wall, bays: 1, trim: "tan" }, trim, roof: "flat" });
    kit.wall([x - 1.35, M[1] - 1.1], [x + 1.35, M[1] - 1.1], 0.02, pale, { from: y(47.9), foot: 0, gable: 2.7 }); kit.gable([x - 1.35, M[1] - 1.1, x + 1.35, M[1] + 2.6], y(47.9), 2.7, { along: "v", trim, over: 0.3, ends: [0.3, 0] });
    door(kit, [M[0], M[1]], [M[2], M[1]], { x: x + 2.5 - M[0], w: 0.95, h: 2.2, light: 0.5, trim: "tan", paint: "maroon" }); if (x < 648) lights(kit, y, M, "south", [x + 3.9], 45.3, 47.2, 1, o);
    if (x < 645) kit.veranda([x + 1.6, M[1] - 2, x + 6.5, M[1]], { open: { front: true }, gap: x + 2.6, trim, eave: 2.9, rise: 0.6, foot: "lattice", style: "stick" }); else kit.veranda([x + 1.6, M[1] - 2, M[2], M[1]], { open: { front: true, right: true }, gap: x + 2.5, trim, eave: 2.9, rise: 0.6, foot: "lattice", style: "stick" });
    chimney(kit, y, [x + 1.2, -404], 50.5, 53.2, 0.6);
  }
  rows(kit, y, M, "north", [634.2, 642, 650], [[45.3, 47], [42.4, 44.3]], 0.9, o); rows(kit, y, M, "east", [-403.4, -407.6], [[45.3, 47], [42.4, 44.3]], 0.9, o); lights(kit, y, M, "west", [-403.2], 45.3, 47, 0.9, o);
}));

// 1110 Columbia, a dark house under a steep roof. Its broad gable looks west over an open yard.
register("columbia-1110", inWalk((kit, y, record) => {
  const paint = record.paint ?? "brown", trim = record.trim ?? "brown", t = "plain/tan", wall = boards(kit, paint, trim), M = [702, -407.4, 710.6, -396.4], S = [702.3, -408.8, 706.7, -404], o = { trim: "tan", ring: 0.12, lit: 0.5 };
  kit.body([part(y, M, 47.6, 53.4, { ridge: "across", trim, over: 0.5 }), part(y, S, 48.6, 52.2, { ridge: "in", trim, over: 0.4 })], { dress: () => wall });
  lights(kit, y, M, "west", [-401.4, -402.4], 51, 52.2, 0.6, o); lights(kit, y, M, "west", [-401.1, -402.2], 48.9, 50.2, 0.75, o); lights(kit, y, M, "west", [-400.4, -401.8], 45.8, 47, 0.95, o); lights(kit, y, M, "west", [-405.4], 45.4, 47, 0.9, o);
  kit.fine(() => { const p = kit.onWall([M[0], M[3]], [M[0], M[1]]); kit.bar(p, 0, 11, y(47.55) - 0.07, y(47.55) + 0.07, 0.08, t); });
  rows(kit, y, S, "south", [704.5], [[48.9, 50.5], [45.6, 47.3]], 1, o); lights(kit, y, M, "south", [708.8], 45.6, 47.3, 0.9, o); lights(kit, y, M, "north", [704.3, 708], 45.6, 47.3, 0.9, o); lights(kit, y, M, "east", [-400, -404], 45.6, 47.3, 0.9, o); lights(kit, y, M, "east", [-401.9], 49, 50.6, 0.9, o);
  door(kit, [M[0], M[1]], [M[2], M[1]], { x: 5.6, w: 0.95, h: 2.1, light: 0.4, trim: "tan", paint: "maroon" });
  kit.veranda([706.7, -409.3, 710.6, -407.4], { open: { front: true, right: true }, gap: 707.8, trim: "tan", eave: 2.6, foot: "lattice" });
}));

// The house on Marion west of Terry, seen in DS from the south: two dark gables of unlike size
// with a third between them, a hipped roof with tall chimneys, and a porch along the front.
register("marion-near-terry", inWalk((kit, y, record) => {
  const paint = record.paint ?? "cream", trim = record.trim ?? "white", t = "plain/" + trim, dark = kit.facade({ on: "shingles", paint: "shingle", trim, bays: 0 }), pale = boards(kit, paint, trim), belt = 45.1;
  const M = [531, -305.3, 543.4, -296.5], W = [527.6, -300.2, 531, -293.7], N = [534.4, -296.5, 540.8, -291.4], o = { trim, ring: 0.13, lit: 0.3 };
  const skin = ({ mass: m, side }) => (side === "front" && m.l > 530 ? { ...dark, foot: "boards" } : pale);
  kit.body([part(y, M, 48, 53.5, { roof: "hip", trim, over: 0.4 }), part(y, W, 48.1, 52.6, { ridge: "across", trim, over: 0.35 }), part(y, N, 47.6, 50.8, { ridge: "in", trim })], { dress: skin });
  // The front below the belt is of pale boards behind the porch.
  const F = [[M[0], M[1]], [M[2], M[1]]], p = kit.onWall(...F);
  kit.wall([M[0], M[1] - 0.05], [M[2], M[1] - 0.05], y(belt), pale, { relief: false });
  kit.fine(() => { kit.bar(p, 0, 12.4, y(belt), y(belt) + 0.18, 0.12, t); for (const [a, b, z0, z1] of [[3.4, 5.9, 45.4, 46.9], [8.6, 9.6, 45.4, 46.9]]) kit.bar(p, a, b, y(z0), y(z1), 0.06, "plain/" + paint); });
  // The gables stand a little before the wall.
  for (const [a, b, top, eave, v] of [[530.8, 534.1, 50.1, 48.2, -305.65], [536.7, 543.5, 52.3, 47.9, -305.65]]) {
    kit.wall([a, v], [b, v], y(eave) - y(47.2), dark, { from: y(47.2), foot: 0, gable: top - eave, relief: false }); kit.quad([a, v, y(47.2)], [a, M[1], y(47.2)], [b, M[1], y(47.2)], [b, v, y(47.2)], t);
    kit.gable([a, v, b, -300.6], y(eave), top - eave, { along: "v", trim, over: 0.35, ends: [0.35, 0] });
  }
  kit.body([part(y, [533.7, -303.5, 538.2, -299.6], 50.3, 52.45, { ridge: "in", trim, over: 0.3 })], { dress: () => ({ ...dark, foot: "boards" }) });
  opening(kit, [533.7, -303.5], [538.2, -303.5], { x: 2.2, y: y(50.35), w: 1.1, h: 0.9, bars: [2, 1], ...o });
  opening(kit, ...F, { x: 1.55, y: y(45.4), w: 0.95, h: 1.75, bars: [1, 2], ...o }); opening(kit, ...F, { x: 11.1, y: y(45.3), w: 1.7, h: 1.7, bars: [2, 2], ...o });
  opening(kit, [536.7, -305.65], [543.5, -305.65], { x: 4.2, y: y(48.5), w: 2.1, h: 1.35, bars: [3, 1], ...o });
  // A bay with a white frame between the pale panels.
  kit.bay([537.6, M[1]], "front", { wide: 1.5, out: 0.6, from: y(45.3), high: 2, facade: { ...pale, bays: 1, foot: "boards" }, trim, rise: 0.5 });
  for (const x of [2.2, 4.7, 9.3, 11.2]) opening(kit, [M[0], M[1] - 0.05], [M[2], M[1] - 0.05], { x, y: y(40.9), w: 0.95, h: 1.9, bars: [1, 2], ...o });
  door(kit, [M[0], M[1] - 0.05], [M[2], M[1] - 0.05], { x: 6.9, w: 1.05, h: 2.3, light: 0.5, trim, paint: "brown" });
  kit.veranda([M[0] + 0.2, -307.5, M[2] + 0.2, M[1]], { open: { front: true, left: true, right: true }, gap: 537.9, trim, eave: y(43.8), rise: 1.4, foot: "boards", posts: 6 });
  // The side entrance at the south-west corner has a gable of its own.
  const E = [528.2, -304.9, 531, -300.2];
  kit.veranda(E, { open: { front: true, left: true }, steps: "none", trim, eave: y(44.5), rise: 0.1, foot: "boards", roof: false }); kit.gable(E, y(44.5), 1.2, { along: "v", trim, over: 0.3, ends: [0.3, 0] }); kit.wall([E[0], E[1]], [E[2], E[1]], 0.3, dark, { from: y(44.2), foot: 0, gable: 1.2 });
  door(kit, [W[0], W[1]], [W[2], W[1]], { x: 1.9, w: 0.95, h: 2.1, light: 0.4, trim, paint: "brown" });
  lights(kit, y, W, "south", [529.9], 45.6, 47.6, 0.85, o); rows(kit, y, W, "west", [-297], [[45.6, 47.4], [41, 43]], 0.9, o); lights(kit, y, M, "west", [-302.8], 45.5, 47.2, 0.85, o);
  rows(kit, y, M, "east", [-299, -303], [[45.5, 47.3], [40.9, 42.9]], 0.95, o); rows(kit, y, N, "north", [536, 539.2], [[45.5, 47.2], [40.9, 42.8]], 0.9, o); lights(kit, y, N, "west", [-294], 45.5, 47.2, 0.85, o); lights(kit, y, N, "east", [-294], 45.5, 47.2, 0.85, o);
  // Stones and lumber lie along Marion, in the open lots to the west and on Terry.
  heap(kit, [525.8, -326.5], [6.5, 4], 40, { stones: true, high: 0.3 });
  // A stack of cordwood stands beside the planks to the stable, with the ends of the wood to Marion.
  kit.fine(() => { for (let j = 0; j < 6; j++) for (let i = 0; i < 26 - (j % 2); i++) { const s = (i + (j % 2) / 2) * 0.27, p = 523.6 + s * 0.86, q = -319.6 - s * 0.51, z = kit.ground(p, q) + 0.14 + j * 0.24; kit.beam([p, q, z], [p + 0.6, q + 1.05, z], 0.22, 0.2, i % 5 === 2 ? "plain/plank" : "plain/canvas"); } }); heap(kit, [519, -346], [12, 4], 70, { stones: true, high: 0.3 }); heap(kit, [510, -304], [16, 10], 26, { turn: 0.2, high: 0.4 }); heap(kit, [517, -285], [5, 34], 22, { turn: 1.4 });
  heap(kit, [560.5, -296], [4, 20], 50, { stones: true, high: 0.4 }); heap(kit, [561.5, -315], [5, 16], 50, { stones: true, high: 0.4 }); heap(kit, [574.6, -270], [3, 22], 40, { stones: true, high: 0.4 }); heap(kit, [551, -297], [9, 6], 10);
  chimney(kit, y, [534.9, -300.3], 52, 55.2, 0.95); chimney(kit, y, [540.2, -301.6], 51.4, 54.2, 0.95);
}));

// The stable behind it: pale boards below, dark shingles above, and a gable to the south
// whose peak is cut off.
register("marion-stable", inWalk((kit, y, record) => {
  const paint = record.paint ?? "cream", trim = record.trim ?? "white", pale = boards(kit, paint, trim), dark = kit.facade({ on: "shingles", paint: "shingle", trim, bays: 0 }), M = [522.6, -289.1, 529.2, -282.2], G = [525.6, -289.4, 529.4, -285.6], o = { trim, ring: 0.12, lit: 0.3 };
  kit.body([part(y, M, 45.8, 50, { ridge: "across", trim, over: 0.3 }), part(y, G, 46.6, 49.2, { ridge: "in", clip: 0.6, trim, over: 0.3 })], { dress: ({ side }) => (side === "front" ? { ...dark, foot: "boards" } : pale) });
  // Boards below the belt.
  for (const [a, b, v] of [[M[0], G[0], M[1] - 0.05], [G[0], G[2], G[1] - 0.05]]) { kit.wall([a, v], [b, v], y(44.1), pale, { relief: false }); kit.fine(() => kit.bar(kit.onWall([a, v], [b, v]), 0, b - a, y(44.1), y(44.3), 0.12, "plain/" + trim)); }
  opening(kit, [G[0], G[1]], [G[2], G[1]], { x: 2.1, y: y(44.45), w: 0.95, h: 1.6, bars: [1, 2], ...o });
  opening(kit, [M[0], M[1] - 0.05], [M[2], M[1] - 0.05], { x: 2.25, y: y(40.9), w: 0.9, h: 1.8, bars: [1, 2], ...o }); door(kit, [G[0], G[1] - 0.05], [G[2], G[1] - 0.05], { x: 2.4, y: y(40.2), w: 0.9, h: 2.1, light: 0.4, trim, paint: "brown" });
  kit.steps([528, -289.5], [0, -1], { wide: 1.2, top: y(40.2), skin: "plank" });
  lights(kit, y, M, "west", [-285.6], 46.6, 48.1, 0.85, o); rows(kit, y, M, "west", [-284, -287.3], [[41, 42.8]], 0.85, o); lights(kit, y, M, "north", [524.4, 527.4], 41, 42.8, 0.85, o); lights(kit, y, M, "east", [-284], 41, 42.8, 0.85, o);
}));

// The dark house at Terry and Madison, with a white gallery of two floors to the west and a roof
// that comes down low behind.
register("terry-madison-house", inWalk((kit, y, record) => {
  const paint = record.paint ?? "brown", trim = record.trim ?? "white", wall = boards(kit, paint, "brown"), M = [587.9, -220, 597.8, -211.5], R = [597.8, -219.8, 603, -211.6], o = { trim: "tan", ring: 0.12, lit: 0.3 };
  kit.body([part(y, M, 46.9, 50, { roof: "hip", trim: "brown", over: 0.6 }), part(y, R, 43.4, 46.9, { roof: "lean", up: "left", trim: "brown", over: 0.4 })], { dress: () => wall });
  rows(kit, y, M, "south", [595.7], [[44.6, 46.3], [41.2, 43]], 1, o); rows(kit, y, M, "west", [-213.4, -217.6], [[44.5, 46.2], [41, 43]], 0.95, o); rows(kit, y, M, "north", [590.6, 594.8], [[44.6, 46.2], [41.2, 43]], 0.95, o); lights(kit, y, R, "south", [600.6], 41.4, 42.8, 0.9, o); lights(kit, y, R, "east", [-215.6], 41.4, 42.8, 0.9, o);
  door(kit, ...sides(...M)[3], { x: 4, w: 1, h: 2.2, light: 0.4, trim, paint: "maroon" });
  kit.veranda([585.4, -220, 587.9, -211.5], { open: { left: true, front: true, back: true }, storeys: 2, steps: "left", gap: -215.8, trim, eave: 3, each: 3, rise: 0.5, foot: "lattice" });
}));

// A tall pale tower beyond the houses on Madison, with a flat top and a small wind wheel.
register("spring-tower", inWalk((kit, y, record) => {
  const [x, v] = record.at, wall = kit.facade({ on: "clapboard", paint: record.paint ?? "white", trim: record.trim ?? "white", bays: 0, corners: true, foot: "boards" }), z = y(49.5), a = 1.35, b = 1.15;
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (s, o, k) => [x + s * k, v + o * k], foot = Math.min(...c.map(([s, o]) => kit.ground(...at(s, o, a)))) - 0.2;
  for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; kit.quad([...at(...p, a), foot], [...at(...q, a), foot], [...at(...q, b), z], [...at(...p, b), z], wall); }
  kit.solid(x - a, v - a, x + a, v + a);
  kit.box([x - 1.4, v - 1.4, z], [x + 1.4, v + 1.4, z + 0.4], "plain/brown");
  opening(kit, [x - a, v - a], [x + a, v - a], { x: a, y: y(41.6), w: 0.8, h: 1.5, trim: "white", bars: [1, 2], ring: 0.1, lit: 0 });
  // The wheel on its mast.
  kit.fine(() => {
    const hub = z + 2.9; kit.beam([x, v, z + 0.4], [x, v, hub], 0.14, 0.14, "plain/grey");
    for (let i = 0; i < 12; i++) { const w = (i * Math.PI) / 6; kit.beam([x, v - 0.25, hub], [x + Math.cos(w) * 0.95, v - 0.25, hub + Math.sin(w) * 0.95], 0.24, 0.04, "plain/grey"); }
    kit.beam([x, v - 0.25, hub], [x, v + 1.3, hub], 0.08, 0.08, "plain/grey");
  });
}));

// The row at 1015 to 1019 Madison from behind, dark but for its white west end. A low kitchen
// stands behind each house.
register("madison-1015", inWalk((kit, y, record) => {
  const paint = record.paint ?? "brown", trim = record.trim ?? "white", wall = boards(kit, paint, "brown"), pale = boards(kit, trim, trim), M = [620.3, -259.6, 638, -249.2], o = { trim: "tan", ring: 0.1, lit: 0.3 };
  const back = [[621.4, -263.3, 624.6, -259.6], [627.6, -263.3, 630.8, -259.6], [633.5, -263.3, 636.7, -259.6]];
  kit.body([part(y, M, 47.1, 50.6, { ridge: "across", trim: "brown", over: 0.5 }), ...back.map((b) => part(y, b, 44.4, 45.4, { roof: "lean", up: "back", trim: "brown" }))], { dress: ({ side }) => (side === "left" ? pale : wall) });
  rows(kit, y, M, "west", [-256.4], [[44.9, 46.5], [42.1, 43.7]], 0.7, o); rows(kit, y, M, "south", [622.8, 629, 635], [[45, 46.5]], 0.9, o); rows(kit, y, M, "south", [626, 632.2], [[45, 46.5], [42.4, 44]], 0.9, o);
  for (const b of back) { lights(kit, y, b, "south", [b[0] + 1.1], 42.4, 43.8, 0.8, o); door(kit, [b[0], b[1]], [b[2], b[1]], { x: 2.4, w: 0.85, h: 2, light: 0.3, trim: "tan", paint: "tan" }); }
  for (const x of [623.2, 629.2, 635.1]) {
    kit.bay([x, M[3]], "back", { wide: 2.6, out: 1, high: y(46.8), storeys: 2, facade: { ...wall, bays: 1, trim: "tan" }, trim: "tan" });
    door(kit, [M[2], M[3]], [M[0], M[3]], { x: M[2] - x + 2.2, w: 0.95, h: 2.2, light: 0.5, trim: "tan", paint: "maroon" }); kit.steps([x - 2.2, M[3]], [0, 1], { wide: 1.2, top: 0, skin: "plank" });
  }
  rows(kit, y, M, "east", [-254.4], [[45, 46.6], [42.3, 44]], 0.9, o);
  for (const x of [626.2, 632.2]) chimney(kit, y, [x, -254.4], 49.8, 51.8, 0.6);
}));
