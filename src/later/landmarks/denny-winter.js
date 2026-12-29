// Houses between Union, Stewart, Third and Sixth, below the camera of the photographs CN and CB of
// about 1886, which look from Denny Hill over Pike and Pine to First Hill.
//
// Measured in CN and CB, whose cameras are solved in seattle/fits/fit_denny_winter.py: corners,
// eaves, ridges, windows, porches and chimneys of the sides that look north and west. The plan is
// that of the Sanborn map of 1888. Guessed: the south and east sides, the colours, and what is
// behind another house. See docs/research/denny-winter.md.
//
// Written in the metres of the scene and in elevations, as in valley-middle.js.
import { register } from "./index.js";
import { door, opening } from "./church-parts.js";
import { house } from "./valley-middle.js";

const SHINGLE = "roof/shingle";
const EAST = (h, x, y, sill, head, w = 0.8, more) => opening(h.kit, h.P(x, y - 3), h.P(x, y + 3), { x: 3, y: h.Z(sill), w, h: head - sill, trim: h.trim, bars: [2, 2], lit: 0.2, ...more });
const side = (h, names, dress, guess = (s) => h.guess(s.mass.storeys, s.long)) => (s) => (names.includes(s.side) ? dress : guess(s));
const northDoor = (h, y, x, z, w = 0.85, high = 2.05, more) => door(h.kit, h.P(x + 3, y), h.P(x - 3, y), { x: 3, y: h.Z(z), w, h: high, light: 0.25, trim: h.trim, paint: "brown", ...more });
const westDoor = (h, x, y, z, w = 0.85, high = 2.05, more) => door(h.kit, h.P(x, y + 3), h.P(x, y - 3), { x: 3, y: h.Z(z), w, h: high, light: 0.25, trim: h.trim, paint: "brown", ...more });
// A dark opening without a sash, as the door of a loft.
const dark = (h, a, b, x0, x1, z0, z1, out = 0.04) => {
  const p = h.kit.onWall(h.P(...a), h.P(...b));
  h.kit.plane([p(x0, h.Z(z0), out), p(x1, h.Z(z0), out), p(x1, h.Z(z1), out), p(x0, h.Z(z1), out)], "plain/iron");
};
const rough = (h, on = "boards", paint = "weathered") => h.kit.facade({ on, paint, trim: paint, bays: 0, belts: false, foot: "boards" });

// 418 Pike. Two storeys over a basement, with a long low hipped roof. The north part is narrower and
// has a veranda on the west. South of it a gallery of two floors stands out between closed corners.
register("denny-winter-418-pike", house((h) => {
  const { kit, X, Y, Z, P, trim, plain, part, north, west, lean, posts, deck, belt, stack, shade } = h;
  const e = -10, [l, r, s, n] = [49.5, 56.5, 325.6, 343.7], L = 47.2;
  const back = part(l, s, r, n, e, -8.05, { roof: "none", storeys: 2 }), wide = part(L, s, r + 0.3, 331.9, e, -8.05, { roof: "none", storeys: 2 });
  kit.body([back, wide], { dress: side(h, ["back", "left"], plain, (q) => h.guess(2, q.long, 3.2)) });
  kit.hip([X(l), Y(s), X(r), Y(n)], Z(e), 1.95, { over: 0.45, trim, skin: SHINGLE });
  kit.hip([X(L), Y(s), X(r + 0.3), Y(336)], Z(e), 1.98, { over: 0.45, trim, skin: SHINGLE });
  // The gallery: its north corner is cut off, and closed in both floors.
  const g = 46.3;
  kit.walls([P(l, 337.7), P(g, 335.6), P(g, 335.1)], Z(e), plain, { open: true });
  kit.wall(P(g, 332.1), P(L, 331.6), Z(e), plain, {});
  for (const z of [-17.35, -14.2]) {
    kit.flat([P(g, 332.1), P(l, 331.6), P(l, 336.8), P(g, 335.6)], Z(z), "deck/plank");
    kit.fine(() => kit.bar(kit.onWall(P(g, 335.6), P(g, 332.1)), 0, 3.5, Z(z) - 0.32, Z(z), 0.06, "plain/" + trim));
  }
  posts([[g + 0.1, 334.05], [g + 0.1, 333.1]], -17.35, -10.9, 0.14);
  posts([[g + 0.12, 335.5], [g + 0.12, 332.2]], -17.35, e, 0.3);
  belt([g, 335.6], [g, 332.1], -11, e, 0.05);
  kit.fine(() => { for (const z of [-17.35, -14.2]) kit.rail(P(g + 0.1, 335.4), P(g + 0.1, 332.2), Z(z), { high: 0.85, skin: trim }); });
  shade(334, l - 0.05, l, -14, -11);
  west(l, 334.6, -13.5, -12.3, 0.9); west(l, 333, -13.5, -12, 0.8);
  westDoor(h, l, 334.4, -17.3); west(l, 332.8, -16.8, -15, 0.8);
  // Upper windows are tall. The door in the back has a small gable over it.
  north(n, 55, -13.35, -11.5, 0.75); north(n, 54.85, -16.55, -15.05, 0.75);
  northDoor(h, n, 52.7, -17.2, 0.95, 2.05);
  kit.fine(() => {
    const p = kit.onWall(P(53.5, n), P(51.9, n));
    kit.plane([p(0, Z(-14.95), 0.1), p(1.6, Z(-14.95), 0.1), p(0.8, Z(-14.5), 0.1)], "plain/" + trim);
    kit.bar(p, 0, 1.6, Z(-15.05), Z(-14.92), 0.16, "plain/" + trim);
  });
  for (const y of [341.5, 338.75, 336.3 + 0.9]) west(l, y, -13.45, -11.4, 0.75);
  dark(h, [r, n], [l, n], 1.4, 2.1, -18.7, -18);
  // The veranda along the west side of the north part.
  lean(47.7, 337.4, l, 343.5, -14.35, -13.95, "right", { over: 0.2 });
  deck(47.8, 337.5, l, 343.3, -17.35);
  posts([[47.9, 343.2], [47.9, 341.3], [47.9, 339.4], [47.9, 337.7]], -17.35, -14.4);
  kit.fine(() => kit.rail(P(47.9, 343.2), P(47.9, 337.7), Z(-17.35), { high: 0.8, skin: trim }));
  west(l, 341.8, -16.7, -15, 0.75); westDoor(h, l, 339.8, -17.3);
  stack(52.9, 338.3, -9, -7);
}));

// The four houses at 501 to 507 Pike, built from one plan. Three windows in the upper floor, a low
// hipped roof, and a porch with four posts and arched braces across the whole front.
register("denny-winter-pike-row", house((h, record) => {
  const { kit, X, Y, Z, P, trim, plain, part, north, posts, deck, belt, stack } = h;
  const [cx] = record.at, half = 3.3, [l, r] = [cx - half, cx + half], [f, n] = [289, 298], e = -12, floor = -18.35;
  const main = part(l, f, r, n, e, -10.35, { roof: "hip", storeys: 2, over: 0.5 }), rear = part(l, 285.6, r, f, -15.6, -14.7, { roof: "lean", up: "back", storeys: 1, over: 0.25 });
  kit.body([main, rear], { dress: side(h, ["back", "left", "right"], plain) });
  for (const d of [-2.05, 0, 2.3]) north(n, cx - d * -1, -14.6, -12.85, 0.72);
  // Below, two long windows and the door.
  northDoor(h, n, cx + 2.05, floor + 0.05, 0.9, 2.1);
  for (const d of [0.1, -2.1]) north(n, cx + d, -17.6, -15.75, 0.75);
  for (const z of [-12.5, e]) belt([r, n], [l, n], z - 0.03, z + 0.05, 0.05);
  const w = 299.75, [p, q] = [l + 0.15, r - 0.05], top = -15.35;
  deck(p, n, q, w, floor);
  // The roof of the porch has three slopes.
  const o = 0.28, [a, b, c, d] = [[p - o, n], [p - o, w + o], [q + o, w + o], [q + o, n]].map(([x, y]) => [...P(x, y), Z(top)]), [i, j] = [[p + 1.5, n], [q - 1.5, n]].map(([x, y]) => [...P(x, y), Z(-14.55)]);
  kit.plane([c, b, i, j], SHINGLE); kit.plane([b, a, i], SHINGLE); kit.plane([d, c, j], SHINGLE);
  const row = [0.1, 2.18, 4.27, q - p - 0.1].map((x) => p + x), skin = "plain/" + trim;
  posts(row.map((x) => [x, w - 0.1]), floor, top, 0.14);
  kit.fine(() => {
    const P0 = kit.onWall(P(q, w), P(p, w));
    kit.bar(P0, -0.05, q - p + 0.05, Z(top) - 0.22, Z(top), 0.02, skin);
    // Each arch is cut from two boards that meet in the middle.
    for (let k = 1; k < row.length; k++) for (const s of [0, 1]) {
      const x0 = q - row[k - s], x1 = q - (row[k] + row[k - 1]) / 2, z = Z(top) - 0.2, line = [];
      for (let t = 0; t <= 6; t++) { const u = t / 6; line.push([x0 + (x1 - x0) * u, z - 0.42 * (1 - Math.sqrt(1 - (1 - u) ** 2))]); }
      for (let t = 1; t < line.length; t++) kit.quad(P0(line[t - 1][0], line[t - 1][1], -0.03), P0(line[t][0], line[t][1], -0.03), P0(line[t][0], z, -0.03), P0(line[t - 1][0], z, -0.03), skin);
      for (let t = 1; t < line.length; t++) kit.quad(P0(line[t][0], line[t][1], -0.05), P0(line[t - 1][0], line[t - 1][1], -0.05), P0(line[t - 1][0], z, -0.05), P0(line[t][0], z, -0.05), skin);
    }
    for (const x of [p + 0.1, q - 0.1]) kit.rail(P(x, w - 0.1), P(x, n), Z(floor), { high: 0.75, skin: trim });
    kit.rail(P(row[0], w - 0.1), P(row[2], w - 0.1), Z(floor), { high: 0.75, skin: trim });
  });
  kit.steps(P((row[2] + row[3]) / 2, w), [0, 1], { wide: 1.5, top: Z(floor), skin: "plank", sides: "weathered" });
  stack(cx - 1.6, 293.2, -11.4, -9.75, { skin: "plain/tan", wide: 0.6, deep: 0.6 });
}));

// 425 Pike. A store under a hall, with a front that is taller than the roof behind it. CB shows
// DRUGS in large letters across the front. The west side is one blank white wall.
register("denny-winter-425-pike", house((h) => {
  const { kit, X, Y, Z, P, trim, plain, part, north, belt } = h;
  const [l, r, s, n] = [67, 74.5, 282.3, 300], e = -10.75, top = -8.75;
  kit.body([part(l, s, r, n - 0.12, e, -9.3, { roof: "gable", ridge: "in", storeys: 2, over: 0.12, flush: "back" })], { dress: (q) => (q.side === "left" ? plain : q.side === "back" ? null : h.guess(2, q.long, 4)) });
  const front = kit.facade({ on: "clapboard", paint: "tan", trim: "brown", bays: 0, corners: true, foot: "boards" });
  kit.wall(P(r + 0.05, n), P(l - 0.05, n), Z(top), front, {});
  kit.wall(P(l - 0.05, n - 0.14), P(r + 0.05, n - 0.14), top - e + 0.3, front, { from: Z(e) - 0.3, foot: 0 });
  belt([r + 0.05, n], [l - 0.05, n], top - 0.12, top + 0.1, 0.32, "plain/brown");
  belt([r, n], [l, n], top - 0.55, top - 0.42, 0.1, "plain/brown");
  belt([r, n], [l, n], -11.05, -10.92, 0.1, "plain/brown");
  belt([r, n], [l, n], -15, -14.7, 0.3, "plain/brown");
  kit.letters("DRUGS", P(r - 0.6, n), P(l + 0.6, n), Z(-10.75), 1.05, { ink: "black", out: 0.06 });
  for (const x of [72.4, 68.8]) north(n, x, -13.4, -11.4, 0.95, { trim: "white" });
  // The shop below: a door between two windows under one long beam.
  for (const x of [72.75, 68.75]) north(n, x, -18.1, -15.1, 2.1, { trim: "brown", bars: [3, 2], lit: 0.5 });
  northDoor(h, n, 70.75, -19, 1.3, 2.5, { light: 0.9, trim: "brown" });
}));

// The stable of 418 Pike. Dark shingles, bare boards, and the door of the loft open in the west gable.
register("denny-winter-pike-stable", house((h) => {
  const { kit, part } = h, raw = rough(h);
  kit.body([part(38.9, 347.6, 45.8, 356.4, -17.05, -14.35, { ridge: "across", over: 0.35, trim: "weathered", storeys: 1 })], { dress: () => raw });
  dark(h, [38.9, 356.4], [38.9, 347.6], 1.95, 3.1, -17.75, -16);
  dark(h, [45.8, 356.4], [38.9, 356.4], 5.2, 5.75, -18.8, -18.35);
  dark(h, [38.9, 356.4], [38.9, 347.6], 4.6, 7, -20.4, -18);
}));

// The square outhouse behind it, white, under a low hipped roof.
register("denny-winter-pike-hip", house((h) => {
  const { kit, part, plain, west } = h;
  kit.body([part(38.6, 338.4, 44.7, 346.6, -15.85, -13.95, { roof: "hip", over: 0.4, storeys: 1 })], { dress: () => plain });
  west(38.6, 345.2, -17.85, -17.1, 0.55); west(38.6, 340, -18.1, -17.25, 0.7);
  h.north(346.6, 44, -18.1, -17.4, 0.55);
  westDoor(h, 38.6, 342.6, -19.35);
}));

// 1510 Fifth. A steep roof along the lot with a white gable to the west, and a low room before it
// under one long slope. The door and two windows of that room look west.
register("denny-winter-1510-fifth", house((h) => {
  const { kit, X, Y, Z, P, trim, plain, part, north, west, stack, lean } = h;
  const main = part(62.4, 347.1, 70, 354.9, -16.75, -12.65, { ridge: "across", over: 0.42, storeys: 1.5 });
  const low = part(57.8, 347.6, 62.4, 356.7, -17.1, -15.9, { roof: "lean", up: "right", over: 0.3, storeys: 1 });
  kit.body([main, low], { dress: side(h, ["back", "left"], plain) });
  west(62.4, 352.2, -16.05, -14.7, 0.8); west(62.4, 350.5, -16.05, -14.7, 0.8);
  north(354.9, 68.2, -18.85, -17.15, 0.85); northDoor(h, 354.9, 65.3, -19.4);
  west(57.8, 354.7, -18.4, -17.2, 0.85); westDoor(h, 57.8, 353.3, -19.45); west(57.8, 351.3, -18.5, -17.3, 0.85);
  stack(67.3, 351.2, -13.7, -11.9, { skin: "plain/tan" });
  // The porch toward Fifth is on the map.
  lean(70, 347.4, 72.2, 354.4, -17, -16.4, "left"); h.deck(70, 347.4, 72.1, 354.4, -19.4);
  h.posts([[72, 347.5], [72, 351], [72, 354.3]], -19.4, -17.05);
  EAST(h, 70, 349, -18.8, -17.3); EAST(h, 70, 351, -15.9, -14.6);
}));

// 1516 Fifth. Two low white parts, one with its gable to the north and one to the west.
register("denny-winter-1516-fifth", house((h) => {
  const { kit, part, plain, north, stack, lean, deck, posts } = h;
  const long = part(66, 358.4, 70.6, 369.5, -19, -17.05, { ridge: "in", over: 0.3, storeys: 1 }), west = part(64.7, 359.1, 70.6, 364.4, -18.75, -16.95, { ridge: "across", over: 0.3, storeys: 1 });
  kit.body([long, west], { dress: side(h, ["back", "left"], plain) });
  lean(70.6, 363, 72.6, 369.4, -19.2, -18.7, "left"); deck(70.6, 363, 72.6, 369.4, -21.3); posts([[72.5, 369.3], [72.5, 366.2], [72.5, 363.1]], -21.3, -19.25);
  EAST(h, 70.6, 361, -20.8, -19.3); EAST(h, 70.6, 367.5, -20.8, -19.4);
  stack(68.2, 364.6, -17.7, -16.2);
}));

// The small house on the alley. The roof runs on over a porch to the west, so that the gable has one long side.
register("denny-winter-alley-cottage", house((h) => {
  const { kit, X, Y, Z, P, trim, plain, part, west, stack, posts, deck } = h;
  const [l, r, s, n, e, top, c, w] = [29.6, 33.7, 358.6, 366.1, -18.95, -16.85, 31.55, 28.15];
  const gable = (a, b) => kit.wall(P(...a), P(...b), Z(e), plain, { top: a[0] > b[0] ? [[r - l, Z(e)], [r - c, Z(top)], [0, Z(e)]].map(([x, z]) => [r - l - (r - l - x), z]) : [[r - l, Z(e)], [c - l, Z(top)], [0, Z(e)]] });
  gable([r, n], [l, n]); gable([l, s], [r, s]);
  kit.wall(P(l, n), P(l, s), Z(e), plain, {}); kit.wall(P(r, s), P(r, n), Z(e), h.guess(1, n - s), {});
  const slope = (x0, z0, x1, z1) => kit.quad([X(x0), Y(s - 0.35), Z(z0)], [X(x1), Y(s - 0.35), Z(z1)], [X(x1), Y(n + 0.35), Z(z1)], [X(x0), Y(n + 0.35), Z(z0)], SHINGLE);
  slope(w - 0.2, -19.25, c, top); slope(c, top, r + 0.4, e - 0.35);
  kit.fine(() => {
    for (const y of [s - 0.35, n + 0.35]) for (const [x0, z0, x1, z1] of [[w - 0.2, -19.25, c, top], [r + 0.4, e - 0.35, c, top]]) kit.beam([X(x0), Y(y), Z(z0) - 0.08], [X(x1), Y(y), Z(z1) - 0.08], 0.05, 0.16, "plain/" + trim);
    kit.bar(kit.onWall(P(w, n), P(w, s)), 0, n - s, Z(-19.55), Z(-19.25), 0.03, "plain/" + trim);
  });
  deck(w, s, l, n, -20.7); posts([[w + 0.1, s + 0.1], [w + 0.1, 361.1], [w + 0.1, 363.6], [w + 0.1, n - 0.1]], -20.7, -19.3);
  westDoor(h, l, 362.4, -20.65, 0.85, 1.75); west(l, 364.6, -20.2, -19.2, 0.75); west(l, 360, -20.2, -19.2, 0.75);
  stack(31.8, 361, -17.4, -16, { skin: "plain/tan", wide: 0.45, deep: 0.45 });
}));

// The board barn at Fifth and Stewart. Upright boards, a steep roof with its gable to the north, and one
// low door in the corner.
register("denny-winter-board-barn", house((h) => {
  const { kit, part, stack } = h, raw = kit.facade({ on: "boards", paint: "grey", trim: "weathered", bays: 0, foot: "boards" });
  kit.body([part(67.7, 547.3, 75.6, 556.6, -15.05, -10.95, { ridge: "in", over: 0.35, trim: "weathered", storeys: 2 })], { dress: () => raw });
  dark(h, [75.6, 556.6], [67.7, 556.6], 0.85, 1.3, -18.3, -17.5);
  dark(h, [67.7, 556.6], [67.7, 547.3], 5.6, 8.2, -17.9, -15.6);
}));

// 1614 Fifth. White, two storeys under a wide low hip, with a gallery and a porch toward the street
// and a kitchen under a dark steep roof behind.
register("denny-winter-1614-fifth", house((h) => {
  const { kit, X, Y, Z, P, trim, plain, part, north, west, stack, posts, deck, belt } = h;
  const e = -18.7, [l, r, s, n] = [101.9, 110, 497.6, 504.6];
  const main = part(l, s, r, n, e, -16.45, { roof: "hip", storeys: 2, over: 0.7 }), wing = part(r, 498.9, 117.9, n, -22.7, -20.2, { ridge: "across", storeys: 1, over: 0.25 });
  kit.body([main, wing], { dress: side(h, ["back", "left"], plain) });
  belt([r, n], [l, n], e - 0.22, e, 0.06, "plain/brown");
  north(n, 107.5, -21.15, -19.15, 1); for (const x of [108.95, 107.3]) north(n, x, -24.25, -22.25, 1);
  north(n, 115.6, -24.1, -23, 0.95); north(n, 112.4, -24.6, -23.1, 0.7);
  // Toward the street: a balcony on the roof of the porch, with a boarded railing.
  const q = 100.15, f = -24.05, z = -21.55;
  deck(q, s, l, n, f);
  kit.flat([P(q, s), P(l, s), P(l, n), P(q, n)], Z(z), "deck/plank");
  const solid = kit.facade({ on: "boards", paint: trim, trim, bays: 0 });
  for (const [a, b] of [[[q, n], [q, s]], [[l, n], [q, n]], [[q, s], [l, s]]]) kit.wall(P(...a), P(...b), Z(z) + 0.8, solid, { from: Z(z) - 0.3, foot: 0, relief: false });
  posts([[q + 0.1, n - 0.1], [q + 0.1, 502.3], [q + 0.1, 499.9], [q + 0.1, s + 0.1]], f, z - 0.3, 0.15);
  posts([[l - 0.15, n - 0.15]], f, z - 0.3, 0.15);
  for (const y of [503, 499.9]) west(l, y, -20.7, -19.4, 0.8);
  westDoor(h, l, 501.4, z + 0.03); westDoor(h, l, 500.9, f + 0.05); west(l, 503.1, -23.6, -21.95, 0.85); west(l, 498.8, -23.6, -21.95, 0.85);
  stack(106.3, 502.4, -17.9, -15.6, { skin: "plain/tan", wide: 0.7, deep: 0.7 });
  stack(113.4, 501.7, -20.7, -19.2, { wide: 0.45, deep: 0.45 });
}));

// The little barn on the lane. Upright boards. The west half is a shed open to the yard.
register("denny-winter-lane-barn", house((h) => {
  const { kit, part, posts } = h, raw = kit.facade({ on: "boards", paint: "grey", trim: "weathered", bays: 0, foot: "boards" });
  kit.body([part(137.1, 484.3, 143.3, 492.4, -25.85, -22.35, { ridge: "in", over: 0.3, trim: "weathered", storeys: 1 })], { dress: () => raw });
  dark(h, [137.1, 492.4], [137.1, 484.3], 1.5, 2.1, -28.3, -26.3); dark(h, [137.1, 492.4], [137.1, 484.3], 4.2, 7, -28.3, -26.2);
}));

// A house of the table in denny-winter-table.js. The numbers there are places in the scene and
// elevations, read in CN or CB on the planes of the walls of the map.
//   parts  [x0, y0, x1, y1, eave, ridge, {roof, ridge, storeys, up}]
//   n, w, s  windows to the north, west and south: [y or x of the wall, place along it, sill, head, width]
//   nd, wd doors: [y or x of the wall, place along it, threshold]
//   lean   roofs of porches and sheds: [x0, y0, x1, y1, low, high, up]
//   deck, posts, stack, front (a wall taller than its roof), dark (an opening without a sash)
export const plainHouse = (spec) => house((h) => {
  const { kit, X, Y, Z, P, trim, part, north, west, south, stack, lean, deck, posts, belt } = h, seen = spec.seen ?? ["back", "left"];
  const bare = spec.skin ? rough(h, spec.skin, spec.tint) : h.plain;
  const parts = spec.parts.map(([x0, y0, x1, y1, eave, ridge, more]) => part(x0, y0, x1, y1, eave, ridge, { over: 0.35, storeys: 1, ...more, ...(spec.roofing && { skin: spec.roofing }) }));
  kit.body(parts, { dress: side(h, seen, bare, spec.skin ? () => bare : undefined) });
  for (const a of spec.n ?? []) north(...a);
  for (const a of spec.w ?? []) west(...a);
  for (const a of spec.s ?? []) south(...a);
  for (const a of spec.nd ?? []) northDoor(h, ...a);
  for (const a of spec.wd ?? []) westDoor(h, ...a);
  for (const a of spec.lean ?? []) lean(...a);
  for (const a of spec.deck ?? []) deck(...a);
  for (const [list, z0, z1] of spec.posts ?? []) posts(list, z0, z1);
  for (const [x, y, foot, top] of spec.stack ?? []) stack(x, y, foot, top, { ...(spec.brick && { skin: spec.brick }) });
  for (const [a, b, x0, x1, z0, z1] of spec.dark ?? []) dark(h, a, b, x0, x1, z0, z1);
  for (const [a, b, z0, z1, out, skin] of spec.belt ?? []) belt(a, b, z0, z1, out, skin);
  for (const [a, b, z0, z1, paint] of spec.front ?? []) {
    const skin = kit.facade({ on: "boards", paint, trim: paint, bays: 0, belts: false });
    kit.wall(P(...a), P(...b), z1 - z0, skin, { from: Z(z0), foot: 0, relief: false });
    kit.wall(P(...b), P(...a), z1 - z0, skin, { from: Z(z0), foot: 0, relief: false });
  }
});

// The rail fence in the foreground of CB. Its posts and what is left of its rails are placed one by
// one: [x, y, foot, top] and [from, to] as places on the way between two posts.
register("denny-winter-rail", house((h) => {
  const { kit, P, Z } = h, posts = [[53.1, 656.4, -13.6, -12.4], [49.9, 651, -13.45, -12.24], [48.3, 648, -13.35, -12.13], [46.8, 644.8, -13.2, -12], [45, 642.2, -13, -11.77], [43, 639.3, -12.75, -11.53], [41, 636.2, -12.9, -11.7]];
  for (const [x, y, foot, top] of posts) kit.post(P(x, y), Z(foot - 0.2), Z(top), 0.17, "white");
  const at = (k, t, down) => { const [a, b, , c] = posts[k], [d, e, , f] = posts[k + 1]; return [...P(a + (d - a) * t, b + (e - b) * t), Z(c + (f - c) * t - down)]; };
  for (const [k, t0, t1, d0, d1] of [[0, 0, 1, 0.05, 0.05], [1, 0, 1, 0.05, 0.05], [2, 0, 1, 0.05, 0.12], [3, 0.03, 0.6, 0.56, 0.6], [3, 0.65, 0.95, 0.58, 0.6], [4, 0.03, 0.95, 0.48, 0.65], [4, 0.5, 0.95, 1.12, 1.14], [5, 0, 1, 0.3, 0.3]])
    kit.beam(at(k, t0, d0), at(k, t1, d1), 0.05, 0.1, "white");
}));

// The tent on Pike in CB, one gable of canvas over low walls, with an open door.
register("denny-winter-tent", house((h) => {
  const { kit, P, Z } = h, [l, r, s, n] = [239.8, 255.4, 280, 292], [z, e, t] = [-17.8, -14.6, -7.6].map(Z), m = (l + r) / 2, skin = "white";
  const at = (x, y, up) => [...P(x, y), up];
  const face = (...p) => { for (let i = 2; i < p.length; i++) for (const q of [[p[0], p[i - 1], p[i]], [p[0], p[i], p[i - 1]]]) kit.quad(q[0], q[1], q[2], q[2], skin); };
  for (const y of [s, n]) face(at(l, y, z), at(r, y, z), at(r, y, e), at(m, y, t), at(l, y, e));
  for (const [a, b] of [[l, m], [r, m]]) face(at(a, s, e), at(b, s, t), at(b, n, t), at(a, n, e));
  for (const a of [l, r]) face(at(a, s, z), at(a, n, z), at(a, n, e), at(a, s, e));
  const w = kit.onWall(P(r, n), P(l, n));
  kit.plane([w(8.3, z, 0.05), w(12, z, 0.05), w(10.1, z + 2.6, 0.05)], "plain/iron");
  for (const x of [l, r]) for (const y of [s, n]) kit.beam(at(x, y, e), at(x + (x === l ? -3 : 3), y + (y === s ? -1 : 1), z), 0.04, 0.04, "weathered");
}));
