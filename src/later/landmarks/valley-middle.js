// Houses in the middle of the valley, between Seneca and Pike, Sixth and Ninth, as David
// Judkins saw them from the tower of the Central School in the summer of 1887 (photograph BY).
//
// Measured in BY: eaves, ridges, the shape of the roofs, and the windows and porches of the
// sides that look south and west. The plan is that of the Sanborn map of 1888. CB and CN of
// about 1886 show some of the same houses from Denny Hill, on the north and west. Guessed:
// the east sides, and whatever is behind a tree or another house. See
// docs/research/valley-middle.md.
//
// Written in the metres of the scene and in elevations, as in below-the-school.js.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { door, opening, sides } from "./church-parts.js";

const SHINGLE = "roof/shingle";

export function house(draw) {
  return (kit, given) => {
    // The gallery stands a building at the origin and keeps the record itself in `was`.
    const record = given.was?.at ? given.was : given;
    const [ax, ay] = record.at, floor = record.floor;
    const X = (x) => x - ax, Y = (y) => y - ay, Z = (z) => z - floor, P = (x, y) => [X(x), Y(y)];
    const paint = record.paint ?? "white", trim = record.trim ?? "white";
    kit.at({ turn: -(record.turn ?? 0) }, () => {
      const plain = kit.facade({ on: "clapboard", paint, trim, bays: 0, belts: false, corners: true, foot: "boards" });
      const guess = (storeys, wide, first = 3) => kit.facade({ on: "clapboard", paint, trim, storeys, first, bays: Math.max(1, Math.round(wide / 3)), window: "cottage", corners: true, foot: "boards", lit: 0.3 });
      // A window in a wall that faces south, west or north: a place on the wall, sill and head.
      const pane = (a, b, sill, head, w, more) => opening(kit, a, b, { x: 3, y: Z(sill), w, h: head - sill, trim, bars: [2, 2], lit: 0.2, ...more });
      draw({
        kit, X, Y, Z, P, paint, trim, plain, guess,
        part: (x0, y0, x1, y1, eave, ridge, more) => mass({ at: P((x0 + x1) / 2, (y0 + y1) / 2), size: [x1 - x0, y1 - y0], high: Z(eave), rise: ridge - eave, trim, over: 0.45, ...more }),
        south: (y, x, sill, head, w = 0.85, more) => pane(P(x - 3, y), P(x + 3, y), sill, head, w, more),
        west: (x, y, sill, head, w = 0.85, more) => pane(P(x, y + 3), P(x, y - 3), sill, head, w, more),
        north: (y, x, sill, head, w = 0.85, more) => pane(P(x + 3, y), P(x - 3, y), sill, head, w, more),
        stack: (x, y, foot, top, more) => kit.chimney(P(x, y), Z(foot), Z(top), { wide: 0.55, deep: 0.55, ...more }),
        lean: (x0, y0, x1, y1, low, high, up, more) => kit.lean([X(x0), Y(y0), X(x1), Y(y1)], Z(low), Z(high), { up, over: 0.12, trim, skin: SHINGLE, ...more }),
        posts: (list, z0, z1, thick = 0.13) => kit.fine(() => { for (const [x, y] of list) kit.post(P(x, y), Z(z0), Z(z1), thick, trim); }),
        // From afar the depth of a porch does not show, so the wall in it gets the colour of its shade.
        shade: (y, x0, x1, z0, z1) => { if (!kit.near) kit.plane([[X(x0), Y(y), Z(z0)], [X(x1), Y(y), Z(z0)], [X(x1), Y(y), Z(z1)], [X(x0), Y(y), Z(z1)]], "plain/iron"); },
        // A board along a wall, from one elevation to another.
        belt: (a, b, z0, z1, out = 0.06, skin = "plain/" + trim) => kit.fine(() => kit.bar(kit.onWall(P(...a), P(...b)), 0, Math.hypot(b[0] - a[0], b[1] - a[1]), Z(z0), Z(z1), out, skin, { ends: false })),
        deck: (x0, y0, x1, y1, z) => {
          const skirt = kit.facade({ on: "boards", paint: trim, trim, foot: "boards" });
          kit.flat([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], Z(z), "deck/plank");
          for (const [a, b] of sides(X(x0), Y(y0), X(x1), Y(y1))) kit.wall(a, b, 0.02, skirt, { from: Z(z) - 0.04, foot: Math.min(-0.1, Math.min(kit.ground(...a), kit.ground(...b)) - 0.2 - Z(z)) });
          kit.solid(X(x0), Y(y0), X(x1), Y(y1));
        },
      }, record);
    });
  };
}

// 1402 Seventh. White, two storeys, with a steep hipped roof whose ridge runs along Union. The
// eastern half stands a little forward and ends in a hip of its own. Under it is a porch of
// two floors with a small pediment, and beside the house a low wing behind a veranda.
register("seventh-1402", house(({ kit, X, Y, Z, P, trim, plain, guess, part, south, west, north, stack, lean, deck, posts, belt, shade }) => {
  const e = -2.1, top = 2.75, f = 193.9, back = 194.9, l = 304.4, r = 312;
  const long = part(298.9, 194.9, r, 202.7, e, top, { roof: "none", storeys: 2 });
  const cross = part(l, back, r, 204.9, e, top, { roof: "none", storeys: 2 });
  const wing = part(r, back, 317.8, 202.6, -4.9, -3.7, { roof: "hip", storeys: 1, over: 0.3 });
  const seen = (s) => s.side === "front" || s.side === "left";
  kit.body([long, cross, wing], { dress: (s) => (seen(s) ? plain : guess(s.mass === wing ? 1 : 2, s.long, 3.1)) });
  kit.hip([X(298.9), Y(194.9), X(r), Y(202.7)], Z(e), top - e, { over: 0.6, trim, skin: SHINGLE });
  kit.hip([X(l), Y(f), X(r), Y(204.9)], Z(e), top - e, { over: 0.6, trim, skin: SHINGLE });
  // The front under the hip: a post on the left, the open porch, and a room over it on the right.
  const upper = -5.9;
  kit.walls([P(l, back), P(l, f), P(l + 0.75, f), P(l + 0.75, back)], Z(e), plain, { open: true });
  kit.walls([P(308.7, back), P(308.7, f), P(r, f), P(r, back)], Z(e) - Z(upper), plain, { open: true, from: Z(upper), foot: 0 });
  kit.flat([P(l, f), P(r, f), P(r, back), P(l, back)], Z(upper), "deck/plank");
  deck(l, f, r, back, -8.95);
  posts([[308.7, f + 0.1], [r - 0.1, f + 0.1]], -8.95, upper, 0.18);
  posts([[l + 0.85, f + 0.1], [308.6, f + 0.1]], upper, e, 0.16);
  belt([l, f], [r, f], upper - 0.12, upper + 0.12, 0.08);
  belt([298.9, 194.9], [l, 194.9], upper - 0.12, upper + 0.12);
  belt([298.9, 202.7], [298.9, 194.9], upper - 0.12, upper + 0.12);
  kit.fine(() => kit.rail(P(l + 0.75, f + 0.08), P(308.7, f + 0.08), Z(upper), { high: 0.85, skin: trim }));
  // The little pediment stands on the eave.
  kit.wall(P(305.9, f - 0.55), P(308.1, f - 0.55), 0.3, plain, { from: Z(-2.5), foot: 0, gable: 0.85, relief: false });
  kit.gable([X(305.9), Y(f - 0.55), X(308.1), Y(f + 0.9)], Z(-2.2), 0.85, { along: "v", over: 0.15, ends: [0.15, 0], trim, skin: SHINGLE });
  door(kit, P(305.2, back), P(308.7, back), { x: 1.1, y: Z(upper), w: 0.85, h: 2.1, light: 0.3, trim, paint: "brown" });
  door(kit, P(305.2, back), P(r, back), { x: 1.6, y: Z(-8.9), w: 0.95, h: 2.2, light: 0.3, trim, paint: "brown" });
  south(back, 307.7, -5, -3.2);
  south(back, 310.2, -8, -6.4);
  // CN shows windows in rows on the west and the north.
  for (const y of [197, 200.6]) { west(298.9, y, -5, -3.1); west(298.9, y, -8.1, -6.3); }
  for (const x of [306.6, 309.8]) { north(204.9, x, -5, -3.1); north(204.9, x, -8.1, -6.3); }
  // The veranda of the wing, with curved braces between its posts.
  lean(r, 193.3, 318, back, -5.15, -4.6, "back");
  deck(r, 193.4, 317.9, back, -8.95);
  const row = [312.15, 314, 315.9, 317.75];
  posts(row.map((x) => [x, 193.5]), -8.95, -5.2, 0.15);
  kit.fine(() => {
    for (let i = 1; i < row.length; i++) {
      kit.rail(P(row[i - 1], 193.5), P(row[i], 193.5), Z(-8.95), { high: 0.75, skin: trim });
      for (const [x, s] of [[row[i - 1], 1], [row[i], -1]]) kit.beam([X(x), Y(193.5), Z(-5.85)], [X(x + s * 0.6), Y(193.5), Z(-5.25)], 0.08, 0.1, "plain/" + trim, { ends: false });
    }
  });
  door(kit, P(312, back), P(317.8, back), { x: 2, y: Z(-8.9), w: 0.85, h: 2, light: 0.3, trim, paint: "brown" });
  south(back, 316.4, -8, -6.4);
  shade(back - 0.06, l + 0.75, 308.7, upper, e - 0.1);
  shade(back - 0.06, l + 0.75, r, -8.9, upper - 0.15);
  shade(back - 0.06, r + 0.2, 317.6, -8.9, -5.1);
  // A light chimney comes out of the roof just above the southern eave.
  stack(304.2, 195.5, -2.2, 1.35, { skin: "plain/white" });
}));

// 621 Union. Two storeys to the street under a low hipped roof, with a frieze below the eave.
register("union-621", house(({ kit, Z, P, trim, plain, guess, part, south, west, stack, belt }) => {
  const main = part(251.8, 156.3, 258.3, 167.2, -4.25, -2.65, { roof: "hip", storeys: 2, over: 0.7 });
  const back = part(251.8, 152.3, 258.3, 156.3, -7.2, -6.2, { roof: "lean", up: "back", storeys: 1, over: 0.3 });
  kit.body([main, back], { dress: (s) => (s.side === "front" ? plain : guess(s.mass.storeys, s.long, 3)) });
  for (const [a, b] of [[[251.8, 156.3], [258.3, 156.3]], [[251.8, 167.2], [251.8, 156.3]], [[258.3, 156.3], [258.3, 167.2]], [[258.3, 167.2], [251.8, 167.2]]]) belt(a, b, -4.95, -4.3, 0.05, "plain/grey");
  door(kit, P(251.8, 152.3), P(258.3, 152.3), { x: 4.6, y: Z(-9.85), w: 0.85, h: 2, light: 0.3, trim, paint: "brown" });
  south(152.3, 253.6, -9.1, -7.7);
  stack(255.1, 163.4, -3, -1.5);
}));

// 1422 Seventh. Tall and narrow, with a gable to the south and one to the street. Two windows
// stand over two in the south gable. The kitchen is behind it.
register("seventh-1422", house(({ kit, Z, P, trim, plain, guess, part, south, west, north, stack, lean, deck, posts }) => {
  const main = part(298.4, 247, 304.6, 256.2, -5.7, -2.65, { ridge: "in", storeys: 2, over: 0.4 });
  const face = part(297.5, 249.4, 301.5, 253.8, -5.7, -3.4, { ridge: "across", storeys: 2, over: 0.35 });
  const kitchen = part(304.6, 247.7, 310.2, 254.9, -7.6, -6.2, { ridge: "across", storeys: 1, over: 0.35 });
  kit.body([main, face, kitchen], { dress: (s) => (s.side === "front" || s.side === "left" ? plain : guess(s.mass.storeys, s.long, 2.8)) });
  for (const [x, a, b] of [[300.4, -5.7, -4.2], [302.6, -5.7, -4.2], [300.4, -9.1, -7.4], [302.6, -9.1, -7.4]]) south(247, x, a, b, 0.75);
  for (const [a, b] of [[-5.9, -4.4], [-9.1, -7.4]]) west(297.5, 251.6, a, b, 0.85);
  door(kit, P(298.4, 249.4), P(298.4, 247), { x: 1.2, w: 0.85, h: 2.1, light: 0.3, trim, paint: "brown" });
  for (const x of [300, 303]) north(256.2, x, -9.1, -7.4);
  south(247.7, 307.3, -9.2, -7.9);
  stack(301.5, 253, -3.2, -1.7);
}));

// 715 Union. A steep white gable to the south with two small windows one over the other, and a
// dark roof of boards. A porch runs round the street corner, and the kitchen is low.
register("union-715", house(({ kit, Z, P, trim, plain, guess, part, south, stack, lean, deck, posts }) => {
  const main = part(335.4, 155.2, 340.4, 162, -5.1, -2.25, { ridge: "in", storeys: 1.5, over: 0.35 });
  const kitchen = part(336.4, 150.5, 340.9, 155.2, -6.6, -5.7, { roof: "lean", up: "back", storeys: 1, over: 0.25 });
  kit.body([main, kitchen], { dress: (s) => (s.side === "front" ? plain : guess(s.mass === main ? 1.5 : 1, s.long, 2.8)) });
  south(155.2, 337.8, -4.1, -3.3, 0.6);
  south(155.2, 337.8, -5.5, -4.6, 0.6);
  door(kit, P(336.4, 150.5), P(340.9, 150.5), { x: 1, w: 0.85, h: 1.9, light: 0.2, trim, paint: "brown" });
  south(150.5, 339.4, -8.1, -7.2, 0.8);
  lean(340.4, 155.2, 342, 163.8, -6.5, -6, "left");
  lean(335.4, 162, 340.4, 163.8, -6.5, -6, "front");
  deck(340.4, 155.2, 342, 163.8, -8.95);
  deck(335.4, 162, 340.4, 163.8, -8.95);
  posts([[335.5, 163.7], [337.7, 163.7], [339.9, 163.7], [341.9, 163.7], [341.9, 160.8], [341.9, 158], [341.9, 155.3]], -8.95, -6.5);
  stack(337.9, 160, -2.6, -1.3);
}));

// 721 and 723 Union, two dwellings under one low hipped roof. The roof also covers a porch at
// the south-west corner.
register("union-721", house(({ kit, X, Y, Z, P, trim, plain, guess, part, south, deck, posts }) => {
  const l = 355.4, r = 367, w = 357.4, f = 155, m = 158, b = 163.4, e = -4.5;
  kit.walls([P(w, f), P(r, f), P(r, b), P(l, b), P(l, m), P(w, m)], Z(e), (i) => ([0, 4, 5].includes(i) ? plain : guess(1, 6)));
  kit.hip([X(l), Y(f), X(r), Y(b)], Z(e), 1.55, { over: 0.5, trim, skin: SHINGLE });
  deck(l, f, w, m, -8.15);
  posts([[l + 0.1, f + 0.1], [w - 0.15, f + 0.1], [l + 0.1, m - 0.15]], -8.15, e, 0.16);
  south(f, 359.7, -6.7, -5.1, 0.8);
  south(f, 365.7, -6.9, -5.1, 0.8);
  south(f, 362.8, -5.9, -5.2, 0.45);
  door(kit, P(l, m), P(w, m), { x: 1, w: 0.85, h: 2.1, light: 0.3, trim, paint: "brown" });
  kit.chimney(P(362.8, 159.4), Z(-3.3), Z(-2), { wide: 0.6, deep: 0.6 });
}));

// 601 and 605 University, two houses of one builder. They are tall to the street, and the roof
// runs down behind to a low eave. CB shows the fronts. x is the middle of the house.
register("university-601", house(({ kit, X, Y, Z, P, trim, plain, guess, south, north, stack }, record) => {
  const half = record.size[0] / 2, l = record.at[0] - half, r = record.at[0] + half, f = 22.3, b = 32.9, y = 29.5, low = 5.1, top = 9.75, high = 8.1;
  kit.wall(P(l, f), P(r, f), Z(low), plain);
  kit.wall(P(r, b), P(l, b), Z(high), plain);
  kit.wall(P(r, f), P(r, b), Z(low), guess(1, 9), { top: [[b - f, Z(high)], [y - f, Z(top)], [0, Z(low)]] });
  kit.wall(P(l, b), P(l, f), Z(low), guess(1, 9), { top: [[b - f, Z(low)], [b - y, Z(top)], [0, Z(high)]] });
  const s = (top - low) / (y - f), n = (top - high) / (b - y), o = 0.45, a = l - o, c = r + o;
  kit.plane([[X(a), Y(f - o), Z(low - s * o)], [X(c), Y(f - o), Z(low - s * o)], [X(c), Y(y), Z(top)], [X(a), Y(y), Z(top)]], SHINGLE);
  kit.plane([[X(c), Y(b + o), Z(high - n * o)], [X(a), Y(b + o), Z(high - n * o)], [X(a), Y(y), Z(top)], [X(c), Y(y), Z(top)]], SHINGLE);
  kit.fine(() => {
    for (const x of [a, c]) {
      kit.beam([X(x), Y(f - o), Z(low - s * o) - 0.09], [X(x), Y(y), Z(top) - 0.09], 0.08, 0.2, "plain/" + trim);
      kit.beam([X(x), Y(b + o), Z(high - n * o) - 0.09], [X(x), Y(y), Z(top) - 0.09], 0.08, 0.2, "plain/" + trim);
    }
    kit.beam([X(a), Y(b + o), Z(high - n * o) - 0.09], [X(c), Y(b + o), Z(high - n * o) - 0.09], 0.08, 0.2, "plain/" + trim);
  });
  const mid = (l + r) / 2;
  for (const x of [mid - 1.5, mid + 1.5]) north(b, x, 5.3, 7.1);
  north(b, mid - 1.5, 2.3, 4.1);
  door(kit, P(r, b), P(l, b), { x: half - 1.5, y: Z(1.6), w: 0.95, h: 2.2, light: 0.4, trim, paint: "brown" });
  kit.steps(P(mid + 1.5, b), [0, 1], { wide: 1.4, top: Z(1.6), skin: "plank", sides: trim });
  south(f, mid + 1, 3.3, 4.5, 0.75);
  stack(mid - 0.8, 28.2, 8.7, 10.7);
  kit.solid(X(l), Y(f), X(r), Y(b));
}));

// 1207 and 1209 Seventh, one storey each and side by side, with long roofs from west to east.
register("seventh-1207", house(({ kit, Z, P, trim, plain, guess, part, south, stack }, record) => {
  const [x, y] = record.at, [w, d] = record.size, e = record.floor + record.wall, f = y - w / 2;
  kit.body([part(x - d / 2, f, x + d / 2, y + w / 2, e, e + record.rise, { ridge: "across", storeys: 1, over: 0.45 })], { dress: (s) => (s.side === "front" || s.side === "left" ? plain : guess(1, s.long)) });
  south(f, x - 1, e - 1.95, e - 1.05, 0.6);
  door(kit, P(x - d / 2, f), P(x + d / 2, f), { x: d / 2 + 2, w: 0.85, h: 2, light: 0.2, trim, paint: "brown" });
  stack(x + 1.6, y + 0.3, e + record.rise - 0.5, e + record.rise + 0.8);
}));
