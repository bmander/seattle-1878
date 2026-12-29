// The houses between Fifth and Sixth, James to Columbia, behind the first row that CE and CM have
// at their feet. Both pictures were taken from the hill above Seventh, CE about 1885 and CM in the
// winter of 1887 to 1888, and both look at the south and east sides of these houses.
//
// Measured in CE and CM, which agree here to about 0.2 m: eaves, ridges and the windows and doors
// of the south and east sides. The plan is that of the Sanborn maps of 1888 and 1893. Guessed: the
// north and west sides, and what a tree or a nearer roof hides. docs/research/water-tower.md
//
// Metres of the scene and elevations, as in water-tower-james.js.
import { register } from "./index.js";
import { house } from "./below-the-school.js";
import { door, opening, porch } from "./church-parts.js";

// A window in an east wall at x: its middle, sill and head.
const east = ({ kit, P, Z, trim }, x, y, sill, head, w = 0.85, more) =>
  opening(kit, P(x, y - 3), P(x, y + 3), { x: 3, y: Z(sill), w, h: head - sill, trim, bars: [2, 2], lit: 0.2, ring: 0.1, ...more });
const south = (t, y, x, sill, head, w, more) => t.south(y, x, sill, head, w, { ring: 0.1, ...more });
// The two sides that the pictures show are bare and get their windows one by one.
const seen = ({ plain, guess }, storeys, first = 2.9) => ({ dress: (s) => (s.side === "front" || s.side === "right" ? plain : guess(s.mass?.storeys ?? storeys, s.long ?? 5, first)) });
const base = ({ kit, P, Z, X, Y }, x0, y0, x1, y1, high, skin = "boards/weathered") => {
  // Bare upright boards below the floor, on the two sides that show.
  for (const [a, b] of [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]]]) kit.bar(kit.onWall(P(...a), P(...b)), 0, Math.hypot(b[0] - a[0], b[1] - a[1]), Math.min(kit.ground(X(a[0]), Y(a[1])), kit.ground(X(b[0]), Y(b[1]))) - 0.3, Z(high), 0.05, skin, { ends: false });
};

// 617 Fifth. A tall narrow gable to the east with a lean-to along the south side. The west half of
// the lean-to stands open.
register("tower-fifth-617", house((t) => {
  const { kit, X, Y, Z, P, plain, part, stack, posts } = t, E = 61.7;
  kit.body([
    part(51.9, -543, E, -537.7, 2.2, 5.1, { ridge: "across", storeys: 2, over: 0.4 }),
    part(56.8, -548.1, E, -543, -2.2, 0.2, { roof: "lean", up: "back", storeys: 1, over: 0.3 }),
    part(E - 1, -541.2, E, -537.7, 3.4, 6.3, { ridge: "across", storeys: 2, over: 0.25 }),
  ], seen(t, 2));
  t.lean(51.7, -548.4, 56.8, -543, -2.35, 0.2, "back", { over: 0.2 });
  posts([[51.9, -548.1], [54.3, -548.1]], -5.9, -2.3);
  kit.bar(kit.onWall(P(54.3, -545.8), P(56.8, -545.8)), 0.3, 2.3, Z(-5.6), Z(-2.4), 0.04, "boards/weathered");
  for (const y of [-541.7, -539.15]) { east(t, E, y, y > -540 ? 1.43 : 1.45, y > -540 ? 2.9 : 3.15, 0.65); east(t, E, y, -1.47, -0.13, 0.72); }
  east(t, E, -541.7, -4.3, -2.75, 0.75);
  door(kit, P(E, -543), P(E, -537.7), { x: 4.3, y: Z(-5.15), w: 0.95, h: 2.4, light: 0, paint: "darkbrick" });
  east(t, E, -546.77, -4.33, -2.76, 0.7); east(t, E, -544.82, -4.35, -2.78, 0.75);
  east(t, E, -538.9, 4.75, 5.4, 0.42, { bars: [1, 1] });
  stack(56.5, -540.4, 4.6, 6.4, { wide: 0.5, deep: 0.5 });
}));

// The house of 1878 at Fifth and Cherry. Two storeys under a hipped roof, with a porch to the
// south and a balcony over it. The east side has one window above and a wide opening at the back.
register("tower-cherry-fifth", house((t) => {
  const { kit, X, Y, Z, P, trim, part, stack } = t, S = -492.3, E = 40;
  kit.body([
    part(32.8, S, E, -482.3, 1.1, 2.75, { roof: "hip", storeys: 2, over: 0.5 }),
    part(33.4, -482.3, 39.4, -475.5, -2.3, -1.9, { roof: "lean", up: "front", storeys: 1, over: 0.25 }),
  ], seen(t, 2));
  for (const x of [35.66, 38.12]) for (const d of [-0.36, 0.36]) south(t, S, x + d, -1.6, 0.28, 0.6, { bars: [1, 2] });
  for (const x of [34, 35.9]) south(t, S, x, -4.4, -2.6, 0.85);
  door(kit, P(32.8, S), P(E, S), { x: 5.2, y: Z(-4.95), w: 0.95, h: 2.25, light: 0.4, trim, paint: "brown" });
  east(t, E, -486.83, -1.5, 0.25, 0.85);
  for (const d of [-0.4, 0.4]) east(t, E, -484.24 + d, -4.55, -2.6, 0.7, { bars: [1, 2] });
  // The porch, with a flat roof to walk on.
  porch(kit, [P(32.2, S), P(32.2, -494.6), P(40.7, -494.6), P(40.7, S)], [P(32.8, S), P(32.9, S), P(39.9, S), P(E, S)], { deck: Z(-4.95), eave: 2.75, rise: 0.12, trim, every: 2.1, over: 0.25, foot: "boards", rails: false, skin: "tinroof/tin", ways: [[1, 0.8, 1.5]] });
  const R = [P(32.3, S), P(32.3, -494.5), P(40.6, -494.5), P(40.6, S)];
  kit.fine(() => { for (let i = 0; i < 3; i++) kit.rail(R[i], R[i + 1], Z(-2.0), { high: 0.75, skin: trim }); });
  stack(36.6, -486.4, 2.2, 3.6, { wide: 0.55, deep: 0.55 });
}));

// 622 Fifth. White, two storeys under a wide hipped roof, and a low wing with a hipped roof of its
// own to the east.
register("tower-fifth-622", house((t) => {
  const { kit, P, Z, trim, part, stack } = t, S = -529.94, E = 96.3, W = 100.1;
  kit.body([
    part(87.05, S, E, -522.8, 5.6, 7.75, { roof: "hip", storeys: 2, over: 0.5 }),
    part(E, S, W, -523.6, 2.05, 4.35, { roof: "hip", storeys: 1, over: 0.4, flush: "left" }),
  ], seen(t, 2));
  for (const x of [90.1, 93.38]) { south(t, S, x, 2.92, 4.72, 0.82); south(t, S, x, -0.4, 1.4, 0.82); }
  east(t, E, -529.33, 3.16, 4.95, 0.8); east(t, E, -524.05, 3.5, 5.2, 0.8);
  south(t, S, 97.3, -0.87, 1.12, 0.8);
  east(t, W, -529.04, -0.45, 1.41, 0.8); east(t, W, -527.29, -0.45, 1.41, 0.85); east(t, W, -524.8, -0.2, 1.2, 0.7);
  porch(kit, [P(87.05, -530), P(85.6, -530), P(85.6, -522.8), P(87.05, -522.8)].reverse(), [P(87.05, -529.9), P(87.05, -528), P(87.05, -525), P(87.05, -522.9)].reverse(), { deck: Z(-0.9), eave: 2.6, rise: 0.4, trim, every: 2.4, over: 0.25, foot: "boards", ways: [[1, 0.5, 1.5]] });
  stack(92, -526, 7, 8.5);
}));

// South of it, white and two storeys, with a wide pale cornice and not one window to the east.
register("tower-fifth-618", house((t) => {
  const { kit, P, Z, part, trim } = t, S = -545.2, E = 98.7;
  kit.body([part(89.6, S, E, -538.8, 1.7, 3.3, { roof: "hip", storeys: 2, over: 0.6 })], seen(t, 2));
  kit.fine(() => { for (const [a, b, l] of [[[89.6, S], [E, S], 9.1], [[E, S], [E, -538.8], 6.4]]) kit.bar(kit.onWall(P(...a), P(...b)), 0, l, Z(1.2), Z(1.5), 0.07, "plain/" + trim, { ends: false }); });
  for (const x of [91.9, 96.18]) south(t, S, x, -0.63, 1.03, 0.62);
  south(t, S, 91.8, -3.9, -2.1, 0.7);
}));

// 616 Fifth. One long low storey with its gable to the east.
register("tower-fifth-616", house((t) => {
  const { kit, P, Z, trim, part, stack } = t, S = -554, E = 108.7;
  kit.body([part(98, S, E, -548.5, -2.75, -0.6, { ridge: "across", storeys: 1, over: 0.35 })], seen(t, 1, 2.6));
  south(t, S, 103.36, -5.15, -3.4, 0.7);
  door(kit, P(98, S), P(E, S), { x: 7.85, y: Z(-5.55), w: 0.8, h: 2.1, light: 0.4, trim, paint: "brown" });
  south(t, S, 106.8, -4.86, -3.5, 0.72);
  east(t, E, -551.68, -2.9, -1.65, 0.62);
  stack(103.6, -551.3, -1.1, 0.45, { wide: 0.45, deep: 0.45 });
}));

// 515 Cherry. A white cottage across the alley. The ridge stands near the west wall, and the east
// slope runs out long and flat to a porch. Below the floor it has a storey of bare boards.
register("tower-cherry-515", house((t) => {
  const { kit, P, Z, trim, part, stack, posts, deck } = t, S = -531, E = 133.2, B = -522.5;
  kit.body([
    part(126.05, S, 129.65, B, 2.6, 3.9, { ridge: "in", storeys: 1, over: 0.35 }),
    part(129.65, S, E, B, 1.45, 2.6, { roof: "lean", up: "left", storeys: 1, over: 0.3 }),
  ], seen(t, 1, 2.6));
  base(t, 126.05, S, E, B, -0.45);
  kit.fine(() => kit.bar(kit.onWall(P(126.05, S), P(E, S)), 0, E - 126.05, Z(-0.5), Z(-0.38), 0.09, "plain/" + trim));
  south(t, S, 127.58, 0.07, 1.8, 0.8); south(t, S, 131.65, 0.04, 1.2, 0.66);
  south(t, S, 127.13, -1.6, -1.12, 0.4, { bars: [1, 1] }); south(t, S, 131.4, -1.8, -1.2, 0.45, { bars: [1, 1] });
  // The porch along the east side, on posts, with its rail.
  t.lean(E, -530.6, 136.3, -523.4, 1.0, 1.45, "left", { over: 0.25 });
  deck(E, -530.6, 136.3, -523.4, -0.7);
  posts([[136.2, -530.5], [136.2, -527], [136.2, -523.5]], -0.7, 1.05);
  kit.fine(() => { for (const [a, b] of [[P(E, -530.5), P(136.2, -530.5)], [P(136.2, -530.5), P(136.2, -523.5)]]) kit.rail(a, b, Z(-0.7), { high: 0.8, skin: trim }); });
  door(kit, P(E, S), P(E, B), { x: 4.85, y: Z(-0.68), w: 0.95, h: 2, light: 0.4, trim, paint: "brown" });
  stack(130.6, -526, 1.9, 3.5, { wide: 0.45, deep: 0.45 });
}));

// 614 Sixth. White, with four windows in a row to the south and a blank wall over them.
register("tower-sixth-614", house((t) => {
  const { kit, P, Z, trim, part } = t, S = -553.1;
  kit.body([
    part(188.5, S, 196.5, -547.6, 4.6, 6.7, { ridge: "across", storeys: 2, over: 0.35 }),
    part(196.5, S, 200.9, -546.6, 2.6, 3.7, { roof: "lean", up: "left", storeys: 1, over: 0.3 }),
  ], seen(t, 2));
  for (const x of [190.63, 193.56, 195.47, 197.34]) south(t, S, x, 0.95, 2.6, 0.64);
}));

// The dark house at Sixth and Cherry, low and wide under a hipped roof. Its basement shows to the
// south, where the ground falls, with two windows.
register("tower-sixth-cherry", house((t) => {
  const { kit, P, Z, part, stack, guess } = t, S = -529.3, N = -521.7;
  kit.body([part(184.9, S, 198.6, N, 7.05, 8.6, { roof: "hip", storeys: 2, over: 0.5 })], seen(t, 2));
  // The first pane is as pale in CM as it is dark in CE. A broad opening stands beside it in CE.
  for (const d of [-0.5, 0.5]) south(t, S, 189.6 + d, 4.4, 6, 0.8);
  south(t, S, 192.88, 4.07, 5.95, 0.76); south(t, S, 195.87, 4.15, 5.95, 0.76);
  south(t, S, 192.88, 1.5, 2.65, 0.7); south(t, S, 195.81, 1.4, 2.65, 0.8);
  kit.bay(P(191.45, N), "back", { wide: 3, out: 0.9, high: Z(5.6), facade: { ...guess(1, 3), corners: false } });
  stack(188.4, -525.5, 8.1, 9.8, { wide: 0.6, deep: 0.6 });
}));

// 712 Sixth and the small house south of it, the first two of three roofs in steps.
register("tower-sixth-712", house((t) => {
  const { kit, P, part, Z, trim } = t, S = -462, R = 195.9;
  kit.body([part(187, S, R, -456.3, 8.55, 10.7, { ridge: "across", storeys: 2, over: 0.35 })], seen(t, 2));
  for (const x of [190.73, 192.41]) south(t, S, x, 6.17, 7.85, 0.76);
  porch(kit, [P(R, -461.6), P(198, -461.6), P(198, -456.6), P(R, -456.6)], [P(R, -461.5), P(R, -460), P(R, -458), P(R, -456.7)], { deck: Z(4.4), eave: 2.4, rise: 0.4, trim, every: 2.5, over: 0.25, foot: "boards", rails: false, ways: [[1, 0.5, 1.4]] });
}));

register("tower-sixth-708", house((t) => {
  const { part } = t, S = -480;
  t.kit.body([part(184.9, S, 192.7, -475.2, 7.5, 9.3, { ridge: "across", storeys: 1, over: 0.3 })], seen(t, 1, 2.6));
  south(t, S, 186.06, 5.64, 6.54, 0.66); south(t, S, 189.06, 5.2, 6.23, 0.66);
}));

// The plain white box on the hillside at Columbia: two windows over two.
register("tower-sixth-columbia", house((t) => {
  const { part } = t, S = -406.3;
  t.kit.body([part(202, S, 209.4, -398.3, 17, 19.6, { roof: "hip", storeys: 2, over: 0.35 })], seen(t, 2));
  for (const x of [204.03, 206.8]) { south(t, S, x, 15.38, 16.42, 0.62); south(t, S, x, 12.66, 13.78, 0.62); }
}));
