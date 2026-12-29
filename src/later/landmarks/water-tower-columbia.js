// 1016, 1020 to 1024, 1110 and 1122 Columbia, and the house of the Campbells on Boren, each from a
// photograph taken close by and from the plate that shows it from the water tower.
//
// HC looks at the two houses on Columbia from the street. Its camera was solved with the plan
// of the Sanborn map of 1893, and windows, posts, eaves and gables were measured in it.
// DR gives the same heights from the other side, to 0.2 m. HD shows the west front of the Campbell
// house, scaled by the heights that DT gives. Guessed: every side that looks north or east, the
// doors under the dark porches and the paint, since the pictures give only light and dark.
// docs/research/water-tower.md
//
// Metres of the scene and elevations, as in water-tower-james.js.
import { register } from "./index.js";
import { house } from "./below-the-school.js";
import { door, opening, porch, sides } from "./church-parts.js";

const long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// A window in the middle of the wall from a to b, or at x metres from a.
const pane = ({ kit, P, Z, trim }, a, b, sill, head, w, { x = long(a, b) / 2, ...more } = {}) =>
  opening(kit, P(...a), P(...b), { x, y: Z(sill), w, h: head - sill, trim, bars: [2, 2], lit: 0.2, ring: 0.14, ...more });
// A board along a wall, between two heights.
const board = ({ kit, P, Z }, a, b, low, high, skin, out = 0.05) => kit.fine(() => kit.bar(kit.onWall(P(...a), P(...b)), 0, long(a, b), Z(low), Z(high), out, skin, { ends: false }));
// A pale panel in a frame, as they sit under and between the windows of the row.
const panel = (t, a, b, low, high, w, x = long(a, b) / 2) => t.kit.fine(() => {
  const p = t.kit.onWall(t.P(...a), t.P(...b));
  t.kit.bar(p, x - w / 2 - 0.08, x + w / 2 + 0.08, t.Z(low) - 0.08, t.Z(high) + 0.08, 0.05, "plain/" + t.trim);
  t.kit.bar(p, x - w / 2, x + w / 2, t.Z(low), t.Z(high), 0.08, "clapboard/white");
});

// 1016 Columbia. A plain box under a hipped roof with a wide dark frieze. The porch goes round
// its corner to the east, and one-storey rooms stand behind it.
register("tower-columbia-1016", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, stack, lean, deck, posts } = t, floor = 41.9, dark = "plain/" + trim;
  const M = [619.4, -408.8, 625.9, -400.3], [l, f, r, b] = M;
  kit.body([
    part(...M, 47.85, 50.15, { roof: "hip", storeys: 2, over: 0.62 }),
    part(621.2, b, 625.9, -397, 44.3, 45.5, { roof: "hip", over: 0.35 }),
    part(r, -404.4, 627.4, -397, 44.3, 45.0, { roof: "lean", up: "left", over: 0.3 }),
  ], { dress: (s) => (s.side === "left" || s.side === "front" ? plain : guess(s.mass?.storeys ?? 1, s.long ?? 4, 2.95)) });
  for (const [p, q] of [[[l, b], [l, f]], [[l, f], [r, f]], [[r, f], [r, b]], [[r, b], [l, b]]]) {
    board(t, p, q, 47.08, 47.8, dark, 0.07);
    board(t, p, q, 46.98, 47.08, "plain/white", 0.11);
    board(t, p, q, floor - 0.1, floor + 0.16, dark, 0.06);
  }
  // To the west two windows above, a double one and a single one below. Cellar lights under them.
  const W = [[l, b], [l, f]], S = [[l, f], [r, f]], cap = { hood: 0.14 };
  pane(t, ...W, 45.62, 47.0, 0.86, { x: 1.5 });
  pane(t, ...W, 45.62, 47.0, 0.86, { x: 6.1 });
  for (const x of [1.62, 2.6]) pane(t, ...W, 42.5, 44.15, 0.82, { ...cap, x });
  pane(t, ...W, 42.5, 44.15, 0.84, { ...cap, x: 6.15 });
  kit.fine(() => { const p = kit.onWall(P(...W[0]), P(...W[1])); for (const x of [1.9, 7.5]) kit.bar(p, x - 0.42, x + 0.42, Z(41.15), Z(41.6), 0.06, "plain/black"); });
  // To the street two windows above, a double window and the door below.
  pane(t, ...S, 45.7, 47.0, 0.8, { x: 2.4 });
  pane(t, ...S, 45.7, 47.0, 0.8, { x: 5.65 });
  for (const x of [1.95, 2.83]) pane(t, ...S, 42.55, 44.05, 0.74, { x });
  door(kit, P(...S[0]), P(...S[1]), { x: 5.2, y: Z(floor), w: 0.95, h: 2.1, light: 0.35, trim, paint: "brown" });
  porch(kit, [P(619.5, f), P(619.5, -410.5), P(627.45, -410.5), P(627.45, -404.4)], [P(620.9, f + 0.02), P(620.9, f), P(r, f), P(r, -404.4)], {
    deck: Z(41.8), eave: 2.95, rise: 0.8, trim, every: 2, thick: 0.13, over: 0.5, frieze: false, rails: false, brackets: true, foot: "boards", ways: [[1, 0.86, 1.3]],
  });
  // The kitchen door has a porch of its own at the corner, and a wall of lattice.
  lean(619.9, b, 621.2, -397.4, 44.1, 44.6, "right", { over: 0.35 });
  deck(619.9, b, 621.2, -397.4, 41.75);
  posts([[620, -397.5], [620, -399.1]], 41.75, 44.1);
  kit.fine(() => kit.screen([...P(620, b), Z(41.8)], [...P(620, -399.1), Z(41.8)], 2.2, "lattice", "white"));
  kit.steps(P(619.9, -398.3), [-1, 0], { wide: 1.1, top: Z(41.7), skin: "plank", sides: "white" });
  // One big chimney in the west slope of the roof.
  stack(620.7, -403.7, 48.2, 50.25, { wide: 0.72, deep: 0.66 });
}));

// 1020, 1022 and 1024 Columbia, three houses under one roof. The two at the ends step forward
// under a gable, over corners that are cut back. Between them a tall pointed roof with a small
// dormer covers an oriel and an open balcony.
register("tower-columbia-1020", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, stack } = t, floor = 42.2, eave = 48.4, wood = "plain/" + trim, F = -410.3;
  const M = [631.4, F, 652.6, -400.4];
  const scales = kit.facade({ on: "shingles", paint: "tan", trim, bays: 0, corners: false, belts: false });
  const back = (n) => guess(n, 3.8, 3);
  kit.body([
    part(...M, eave, 51.9, { roof: "hip", storeys: 2, over: 0.55 }),
    part(630.9, -406.2, 636, -401.5, eave, 50.2, { roof: "hip", storeys: 2, over: 0.55 }),
    part(648, -406.2, 653.4, -401.5, eave, 50.2, { roof: "hip", storeys: 2, over: 0.55 }),
    ...[[632.9, 636.8], [640.3, 644.2], [647.5, 651.6]].map(([a, b]) => part(a, -400.4, b, -397.1, 45, 45.8, { roof: "lean", up: "front", over: 0.3 })),
  ], { dress: (s) => (s.side === "left" || s.side === "front" ? plain : back(s.mass?.storeys ?? 1)) });
  board(t, [631.4, -406.2], [631.4, F], 47.4, 48.3, wood, 0.07);
  board(t, [630.9, -401.5], [630.9, -406.2], 47.4, 48.3, wood, 0.07);
  pane(t, [630.9, -401.5], [630.9, -406.2], 42.9, 44.6, 0.9, { x: 3.4 });
  // The two ends. The corner of the cut is under the eave, with a bracket.
  for (const [m, a, b, c, d, cut] of [[633.3, [631.4, F], [632.5, -411.2], [635.1, -411.2], [635.1, F], 631.7], [650.7, [648.9, F], [648.9, -411.2], [651.5, -411.2], [652.6, F], 652.3]]) {
    for (const [p, q] of [[a, b], [b, c], [c, d]]) {
      kit.wall(P(...p), P(...q), Z(eave), plain, { relief: false });
      board(t, p, q, 47.4, 48.3, wood, 0.06);
      if (long(p, q) < 1) continue;
      const w = long(p, q) < 2 ? 0.88 : 0.95, lower = { hood: 0.12 };
      pane(t, p, q, 45.62, 47.25, w);
      pane(t, p, q, 42.8, 44.75, w, lower);
      if (long(p, q) < 2) { panel(t, p, q, 44.95, 45.4, 1); panel(t, p, q, 42.35, 42.6, 1); }
    }
    const l = m - 2.15, r = m + 2.15;
    kit.gable([X(l), Y(-411.2), X(r), Y(-405.4)], Z(eave), 1.95, { along: "v", trim, over: 0.42, ends: [0.42, 0] });
    kit.flat([P(l, -411.2), P(r, -411.2), P(r, F), P(l, F)], Z(eave) - 0.03, "deck/tan");
    kit.wall(P(l, -411.2), P(r, -411.2), 0.02, scales, { from: Z(eave) - 0.02, foot: 0, gable: 1.95, relief: false });
    pane(t, [l, -411.2], [r, -411.2], 48.6, 49.55, 0.6, { bars: [1, 2] });
    kit.fine(() => {
      const p = kit.onWall(P(l, -411.2), P(r, -411.2));
      kit.bar(p, 0, r - l, Z(eave) - 0.08, Z(eave) + 0.1, 0.12, wood);
      kit.bar(p, 1.75, 2.55, Z(49.62), Z(49.72), 0.1, wood);
      kit.beam([...P(cut, F - 0.05), Z(47.2)], [...P(cut, -411.1), Z(48.1)], 0.1, 0.12, wood);
      kit.post(P(cut, -411.1), Z(47.6), Z(48.35), 0.12, trim);
    });
  }
  // The middle: an oriel with three faces, and beside it the balcony, under the pointed roof.
  const O = [[639.7, F], [640.6, -411.2], [641.7, -411.2], [642.6, F]];
  for (let i = 0; i < 3; i++) {
    kit.wall(P(...O[i]), P(...O[i + 1]), Z(eave), plain, { relief: false });
    pane(t, O[i], O[i + 1], 45.9, 47.5, i === 1 ? 0.75 : 0.88);
    pane(t, O[i], O[i + 1], 42.85, 44.4, i === 1 ? 0.75 : 0.88);
    panel(t, O[i], O[i + 1], 42.35, 42.6, 0.85);
  }
  kit.spire(P(642.0, -410), 2.45, Z(48.2), 3.75, { sides: 8, over: 0.3, bell: 0, trim, finial: 0.95 });
  kit.dormer(P(642.75, -411.6), "front", { wide: 1.05, high: 1.25, rise: 0.55, deep: 1.7, over: 0.24, out: 0.3, z: Z(48.85), facade: scales });
  pane(t, [642.25, -411.62], [643.25, -411.62], 49.05, 49.95, 0.5, { bars: [1, 2], ring: 0.1 });
  const B = [641.75, -412.2, 643.95, F];
  kit.flat([P(B[0], B[1]), P(B[2], B[1]), P(B[2], B[3]), P(B[0], B[3])], Z(45.38), "deck/plank");
  for (const [a, b] of [[[B[0], F], [B[0], B[1]]], [[B[0], B[1]], [B[2], B[1]]], [[B[2], B[1]], [B[2], F]]]) {
    // The foot of the balcony flares out over the porch below it.
    kit.wall(P(...a), P(...b), 0.02, scales, { from: Z(45.38), foot: -0.4, relief: false });
    kit.fine(() => {
      kit.screen([...P(...a), Z(47.35)], [...P(...b), Z(47.35)], 0.5, "spindles", trim);
      kit.screen([...P(...a), Z(44.5)], [...P(...b), Z(44.5)], 0.5, "spindles", trim);
    });
    kit.rail(P(...a), P(...b), Z(45.4), { high: 0.8, skin: trim });
  }
  const turned = (x, y, low, high) => kit.fine(() => {
    kit.post(P(x, y), Z(low), Z(low + 0.9), 0.17, trim);
    kit.lathe(P(x, y), [[0.05, Z(low + 0.9)], [0.085, Z(low + 1.05)], [0.05, Z(low + 1.2)], [0.075, Z(low + 1.5)], [0.05, Z(high - 0.55)]], { sides: 6, skin: wood });
    kit.post(P(x, y), Z(high - 0.55), Z(high), 0.15, trim);
  });
  for (const x of [B[0] + 0.08, B[2] - 0.08]) { turned(x, B[1] + 0.08, 42.25, 45); turned(x, B[1] + 0.08, 45.4, 48); }
  door(kit, P(642.7, F), P(645, F), { x: 0.65, y: Z(45.4), w: 0.85, h: 2.0, light: 0.3, trim, paint: "brown" });
  // One floor runs along the porches. Two of them carry little gables with a frieze of spindles.
  const skirt = kit.facade({ on: "boards", paint: "brown", trim: "brown", foot: "boards" }), D = [635.1, -411.95, 648.9, F];
  kit.flat([P(D[0], D[1]), P(D[2], D[1]), P(D[2], D[3]), P(D[0], D[3])], Z(floor), "deck/plank");
  kit.wall(P(D[0], D[1]), P(D[2], D[1]), 0.02, skirt, { from: Z(floor) - 0.04, foot: Math.min(-0.2, kit.ground(...P(642, D[1])) - 0.3 - Z(floor)) });
  kit.solid(X(D[0]), Y(D[1]), X(D[2]), Y(D[3]));
  kit.lean([X(638.2), Y(D[1]), X(644.5), Y(F)], Z(45.0), Z(45.35), { up: "back", over: 0.12, trim, skin: "roof/shingle" });
  for (const [a, b] of [[634.5, 638.2], [644.5, 648.1]]) {
    kit.gable([X(a), Y(D[1]), X(b), Y(F)], Z(45.0), 0.95, { along: "v", trim, over: 0.28, ends: [0.3, 0] });
    kit.wall(P(a, D[1]), P(b, D[1]), 0.02, scales, { from: Z(45.0), foot: -0.05, gable: 0.95, relief: false });
    kit.fine(() => kit.screen([...P(a, D[1]), Z(44.5)], [...P(b, D[1]), Z(44.5)], 0.5, "spindles", trim));
    for (const x of [a + 0.1, b - 0.1]) turned(x, D[1] + 0.1, floor, 45);
  }
  for (const [x, d] of [[636.1, 637.7], [645.7, 647.4]]) {
    pane(t, [x - 1, F], [x + 1, F], 42.95, 44.5, 0.95); panel(t, [x - 1, F], [x + 1, F], 42.4, 42.65, 0.95);
    door(kit, P(d - 1, F), P(d + 1, F), { x: 1, y: Z(floor), w: 0.9, h: 2.1, light: 0.35, trim, paint: "maroon" });
    pane(t, [d - 1, F], [d + 1, F], 45.65, 47.2, 0.8);
  }
  door(kit, P(642.6, F), P(644.4, F), { x: 0.65, y: Z(floor), w: 0.9, h: 2.1, light: 0.35, trim, paint: "maroon" });
  for (const x of [637.3, 643, 647.1]) kit.steps(P(x, D[1]), [0, -1], { wide: 1.5, top: Z(floor) - 0.05, skin: "plank", sides: "white" });
  stack(633, -405.6, 48.8, 50.5, { wide: 0.5, deep: 0.55, skin: "brick/pinkbrick" });
  for (const [x, z] of [[635.9, 51.2], [642.9, 53], [649.6, 53]]) stack(x, -403.4, 50.2, z, { wide: 0.62, deep: 0.8 });
}));

// The house of the Campbells on Boren. A tall gable to the street, a lower house beside it with
// a long porch, and one small window under its eave.
register("tower-campbell", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, stack, lean, deck, posts } = t, floor = 52.4, wood = "plain/" + trim;
  const G = [727.0, -648.5, 736.9, -644.1], H = [729.1, -644.1, 734.7, -638.1];
  kit.body([
    part(...G, 59.8, 61.95, { roof: "gable", ridge: "across", storeys: 2, over: 0.55 }),
    part(...H, 58.6, 61.1, { roof: "gable", ridge: "in", storeys: 2, over: 0.7 }),
    part(736.9, -648.4, 738.4, -644.3, 55, 55.8, { roof: "lean", up: "left", over: 0.25 }),
  ], { dress: (s) => (s.side === "left" ? plain : guess(s.mass?.storeys ?? 1, s.long ?? 4, 3.6)) });
  // The gable: a tall window under a small pediment, and a double one below it.
  const A = [727.0, -644.1], B = [727.0, -648.5];
  pane(t, A, B, 56.8, 58.75, 0.86, { x: 2.15 });
  for (const x of [1.72, 2.68]) pane(t, A, B, 53.2, 55.45, 0.86, { x });
  kit.fine(() => {
    const p = kit.onWall(P(...A), P(...B));
    kit.bar(p, 1.0, 3.4, Z(55.62), Z(55.74), 0.16, wood);
    kit.bar(p, 1.5, 2.8, Z(58.9), Z(58.99), 0.14, wood);
    kit.plane([p(1.5, Z(58.99), 0.12), p(2.8, Z(58.99), 0.12), p(2.15, Z(59.27), 0.12)], wood);
    // Boards along the slope of the gable and at its corners.
    for (const x of [0.07, 4.33]) kit.bar(p, x - 0.08, x + 0.08, Z(floor), Z(59.7), 0.05, wood);
    for (const s of [0, 4.4]) kit.beam(p(s, Z(59.62), 0.04), p(2.2, Z(61.77), 0.04), 0.05, 0.2, wood);
  });
  // Behind the porch a double window and the door with its light, above it the little window.
  const C = [729.1, -638.1], E = [729.1, -644.1];
  for (const x of [0.95, 1.85]) pane(t, C, E, 53.1, 55.2, 0.82, { x });
  door(kit, P(...C), P(...E), { x: 4.5, y: Z(floor), w: 0.9, h: 2.1, light: 0.55, trim, paint: "brown" });
  pane(t, C, E, 56.75, 57.35, 0.95, { x: 4.5, bars: [2, 1] });
  board(t, C, E, 57.55, 58.5, wood, 0.06);
  const Q = [727.2, -644.1, 729.1, -638.3];
  deck(...Q, floor - 0.02);
  lean(...Q, 56.1, 56.45, "right", { over: 0.35 });
  const row = [-638.4, -641.2, -643.95];
  posts(row.map((y) => [727.3, y]), floor, 56.05, 0.17);
  kit.fine(() => {
    kit.beam([...P(727.3, -638.3), Z(55.9)], [...P(727.3, -644.1), Z(55.9)], 0.16, 0.36, wood);
    // Scrolls beside every post, a base and a cap on it.
    for (const [i, y] of row.entries()) {
      kit.post(P(727.3, y), Z(floor), Z(floor + 0.35), 0.24, trim);
      kit.post(P(727.3, y), Z(55.3), Z(55.42), 0.25, trim);
      for (const s of [i < 2 && -1, i > 0 && 1].filter(Boolean)) kit.beam([...P(727.3, y + s * 0.1), Z(55.42)], [...P(727.3, y + s * 0.62), Z(55.74)], 0.06, 0.1, wood);
    }
  });
  kit.rail(P(727.3, -638.4), P(727.3, -641.2), Z(floor), { high: 0.62, skin: trim });
  kit.rail(P(729.1, -638.4), P(727.3, -638.4), Z(floor), { high: 0.62, skin: trim });
  kit.steps(P(727.2, -642.65), [-1, 0], { wide: 2.2, top: Z(floor) - 0.05, skin: "plank" });
  // The bay to the south, with its flat cornice.
  const S = [[729.1, -648.5], [729.1, -649.5], [731.8, -649.5], [731.8, -648.5]];
  for (let i = 0; i < 3; i++) {
    kit.wall(P(...S[i]), P(...S[i + 1]), Z(55.65), plain, { relief: false });
    board(t, S[i], S[i + 1], 55.4, 55.75, wood, 0.16);
    if (i === 0) pane(t, S[0], S[1], 53.0, 55.0, 0.55); else if (i === 1) for (const x of [0.8, 1.9]) pane(t, S[1], S[2], 53.0, 55.0, 0.75, { x });
    else pane(t, S[2], S[3], 53.0, 55.0, 0.55);
  }
  kit.flat(S.map((p) => P(...p)), Z(55.75), "tinroof/tin");
  // The covered way to the shed on the alley.
  lean(734.7, -644.1, 744.6, -642.5, 54.6, 55.2, "front", { over: 0.15 });
  kit.wall(P(744.6, -642.5), P(734.7, -642.5), Z(54.6), plain, { relief: false });
  stack(731.9, -641.2, 60.6, 62.75, { wide: 0.5, deep: 0.5 });
}));

// Dark walls of shingles, flared a little over a course at the level of the upper floor.
const shingles = (kit, trim) => kit.facade({ on: "shingles", paint: "brown", trim, bays: 0, belts: false, corners: false, foot: "stone" });
const dark = (kit, trim, n, storeys = 2) => kit.facade({ on: "shingles", paint: "brown", trim, storeys, first: 3, bays: n, window: "cottage", belts: false, corners: false, foot: "stone", lit: 0.3 });

// 1110 Columbia. One steep roof covers its side to the west down to the lower floor. HC and DR
// both show that side with all its windows. A narrow gable looks to the street.
register("tower-columbia-1110", house((t) => {
  const { kit, X, Y, Z, P, trim, part, stack, lean, deck, posts } = t, wall = shingles(kit, trim), M = [702, -407.7, 710.5, -397.2];
  kit.body([
    part(...M, 47.6, 53.4, { roof: "gable", ridge: "across", storeys: 1, over: 0.45, trim: "brown" }),
    part(702, -408.4, 706.2, -402, 49.5, 52.3, { roof: "gable", ridge: "in", storeys: 2, over: 0.35, trim: "brown" }),
  ], { dress: (s) => (s.side === "left" || s.side === "front" ? wall : dark(kit, trim, 2, 1)) });
  const A = [702, -397.2], B = [702, -408.4], w = (y, low, high, wide, more) => pane(t, A, B, low, high, wide, { x: A[1] - y, ring: 0.09, ...more });
  // From the top: a pair, a broad window, a low one under the eave, then the lower floor and the cellar.
  for (const y of [-401.15, -402.05]) w(y, 50.8, 52, 0.55, { bars: [2, 2] });
  w(-401.6, 48.3, 49.95, 1.25, { bars: [4, 2] });
  w(-405.95, 48.25, 48.9, 0.85, { bars: [1, 1] });
  w(-397.95, 46, 46.55, 0.55, { bars: [1, 1] });
  for (const y of [-400.45, -401.45]) w(y, 45.5, 47.05, 0.85, { bars: [2, 2] });
  for (const y of [-402.6, -405.2]) w(y, 44.05, 44.4, 0.5, { bars: [1, 1], sill: false });
  for (const [a, b] of [[A, B], [B, [706.2, -408.4]], [[706.2, -407.7], [710.5, -407.7]], [[710.5, -407.7], [710.5, -397.2]], [[710.5, -397.2], A]]) board(t, a, b, 47.2, 47.36, "shingles/brown", 0.12);
  const F = [B, [706.2, -408.4]];
  for (const [low, high] of [[45.2, 47], [47.7, 49.4]]) for (const x of [1.3, 2.9]) pane(t, ...F, low, high, 0.8, { x, ring: 0.09 });
  pane(t, ...F, 50.1, 51.1, 0.55, { x: 2.1, ring: 0.09 });
  // The porch in the corner, and a small dormer to the north.
  deck(706.2, -409.2, 710.5, -407.7, 44.85);
  lean(706.2, -409.2, 710.5, -407.7, 47.3, 47.9, "back", { over: 0.3, trim: "brown" });
  kit.fine(() => { for (const x of [706.4, 708.4, 710.35]) kit.post(P(x, -409.05), Z(44.85), Z(47.3), 0.16, "brown"); });
  kit.steps(P(707.3, -409.2), [0, -1], { wide: 1.3, top: Z(44.8), skin: "plank" });
  door(kit, P(706.2, -407.7), P(710.5, -407.7), { x: 1.1, y: Z(44.9), w: 0.95, h: 2.1, light: 0.3, trim, paint: "maroon" });
  kit.dormer(P(705, -398.3), "back", { wide: 1.6, high: 0.9, rise: 0.7, deep: 2.2, z: Z(49.6), facade: wall });
  stack(707.5, -401.2, 52, 54.6);
}));

// 1122 Columbia, large and dark, with the long side of its roof to the west. HC and DR show a
// broad gable there over an arched window on the stair, and two small dormers beside it. A
// porch goes round the side to the street.
register("tower-columbia-1122", house((t) => {
  const { kit, X, Y, Z, P, trim, part, stack, posts } = t, wall = shingles(kit, trim), floor = 47.2;
  const M = [738.2, -406.3, 748.6, -393.8];
  kit.body([
    part(...M, 54.1, 59.5, { roof: "gable", ridge: "in", storeys: 2, over: 0.5, trim: "brown" }),
    part(738.15, -401.9, 743.4, -395.2, 54.1, 58.4, { roof: "gable", ridge: "across", storeys: 2, over: 0.4, trim: "brown" }),
    part(739.6, -393.8, 743.5, -391.6, 50, 50.8, { roof: "lean", up: "front", over: 0.2, trim: "brown" }),
  ], { dress: (s) => (s.side === "left" || s.side === "front" ? wall : dark(kit, trim, 3)) });
  const A = [738.15, -393.8], B = [738.15, -406.3], w = (y, low, high, wide, more) => pane(t, A, B, low, high, wide, { x: A[1] - y, ring: 0.09, ...more });
  for (const y of [-397.65, -398.5, -399.35]) w(y, 54.4, 55.35, 0.42, { bars: [1, 2] });
  w(-394.4, 52.3, 53.3, 0.5); w(-396.4, 52.45, 53.15, 0.6, { bars: [1, 1] }); w(-401.6, 52.4, 53.35, 0.7);
  // The window on the stair, with a round head between two narrow lights.
  w(-398.75, 50.7, 52.85, 0.85, { head: "round", bars: [2, 3], ring: 0.12 });
  for (const y of [-398.05, -399.45]) w(y, 50.8, 52.1, 0.36, { bars: [1, 2] });
  w(-395.6, 48.3, 50.1, 0.9); w(-402.6, 48.3, 50.1, 0.9);
  board(t, A, B, 50.45, 50.6, "shingles/brown", 0.12);
  for (const y of [-395, -403.4]) {
    kit.dormer(P(739.95, y), "left", { wide: 1.35, high: 0.55, rise: 0.65, deep: 1.8, over: 0.22, z: Z(55.65), facade: wall });
    kit.fine(() => pane(t, [739.93, y + 0.6], [739.93, y - 0.6], 55.75, 56.15, 0.75, { bars: [1, 1], ring: 0.07, sill: false }));
  }
  // The street side has a round bay of two floors.
  kit.turret({ at: P(742.3, -406.3), wide: 2.9, sides: 12, high: Z(53.6), facade: wall, roof: "none", trim });
  kit.spire(P(742.3, -406.3), 1.5, Z(53.6), 1.3, { sides: 12, over: 0.25, bell: 0, trim: "brown", finial: 0 });
  const S = [[738.2, -406.3], [748.6, -406.3]];
  for (const x of [1.4, 7.4, 9.1]) pane(t, ...S, 51.7, 53.3, 0.85, { x, ring: 0.09 });
  pane(t, ...S, 48.2, 50, 1.1, { x: 1.5, ring: 0.09 }); door(kit, P(...S[0]), P(...S[1]), { x: 7.4, y: Z(floor), w: 1.05, h: 2.2, light: 0.35, trim, paint: "maroon" });
  kit.fine(() => { for (const x of [-0.95, 0.15]) pane(t, [742.3 + x, -407.78], [742.3 + x + 0.8, -407.78], 51.6, 53.2, 0.7, { ring: 0.08 }); });
  pane(t, ...S, 55.2, 56.9, 0.8, { x: 4.6, ring: 0.09 }); pane(t, ...S, 55.2, 56.9, 0.8, { x: 5.8, ring: 0.09 });
  porch(kit, [P(737.4, -402.5), P(737.4, -408.4), P(750.3, -408.4), P(750.3, -400.2)], [P(738.2, -402.5), P(738.2, -406.3), P(748.6, -406.3), P(748.6, -400.2)], {
    deck: Z(floor), eave: 3.25, rise: 1.0, trim: "brown", every: 3.1, thick: 0.17, over: 0.35, frieze: false, foot: "boards", ways: [[1, 0.6, 1.8]],
  });
  // Panes close the porch at its middle.
  for (const x of [741.6, 742.5, 743.4, 744.3]) pane(t, [x - 0.45, -408.3], [x + 0.45, -408.3], 48.2, 50, 0.7, { bars: [2, 3], ring: 0.08, sill: false });
  stack(743.4, -395.9, 58.8, 60.6, { wide: 0.8, deep: 0.8 });
  stack(741.4, -393.4, 47, 58.3, { wide: 0.9, deep: 0.55 });
  stack(743.4, -403.6, 58.8, 60.4, { wide: 0.6, deep: 0.6 });
}));
