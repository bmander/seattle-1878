// The houses below the court house as La Roche had them before him in the summer of 1891:
// between Jefferson and Cherry, Fifth and Seventh (photograph DA).
//
// Measured in DA: walls, eaves, ridges, and the windows of the sides that look south, with the
// camera of seattle/fits/fit_court_house_hill.py. The plan is that of the Sanborn map of 1893.
// The sun stands in the south-west there, so the walls that look east are dark, and of those
// only the larger openings can be read. Guessed: the north and west sides, the paint, and
// what a pole or a tree hides. See docs/research/court-house-hill.md.
//
// Everything here is written in the metres of the scene, x along James and y up toward Pike,
// and in elevations. A record gives the middle of its house and the floor.
import { register } from "./index.js";
import { house } from "./below-the-school.js";
import { door, opening, sides } from "./church-parts.js";

const SHINGLE = "roof/shingle";

// A window in an east wall at x: its middle, sill and head.
const east = ({ kit, X, Y, Z, trim }, x, y, sill, head, w = 0.85, more) =>
  opening(kit, [X(x), Y(y - 3)], [X(x), Y(y + 3)], { x: 3, y: Z(sill), w, h: head - sill, trim, bars: [2, 2], lit: 0.2, ...more });
// A roof of four sides that come to a point.
const point = ({ kit, X, Y, Z, trim }, [x0, y0, x1, y1], eave, top, over = 0.45, at = [(x0 + x1) / 2, (y0 + y1) / 2]) => {
  const drop = (over * (top - eave)) / (Math.min(x1 - x0, y1 - y0) / 2), z = Z(eave) - drop;
  const c = [[x0 - over, y0 - over], [x1 + over, y0 - over], [x1 + over, y1 + over], [x0 - over, y1 + over]].map(([x, y]) => [X(x), Y(y), z]);
  const peak = [X(at[0]), Y(at[1]), Z(top)];
  for (let i = 0; i < 4; i++) {
    const [a, b] = [c[i], c[(i + 1) % 4]];
    kit.plane([a, b, peak], SHINGLE);
    kit.fine(() => kit.beam([a[0], a[1], z - 0.09], [b[0], b[1], z - 0.09], 0.05, 0.18, "plain/" + trim));
  }
  kit.plane([...c].reverse().map(([u, v]) => [u, v, z - 0.16]), "plain/" + trim);
};
const ring = ({ X, Y }, [x0, y0, x1, y1]) => [[X(x0), Y(y0)], [X(x1), Y(y0)], [X(x1), Y(y1)], [X(x0), Y(y1)]];
// Boards along a deck, from its floor up to a hand rail.
const rails = ({ kit, P, Z, trim }, line, z, high = 0.85, pattern = "rail") => { for (let i = 1; i < line.length; i++) kit.rail(P(...line[i - 1]), P(...line[i]), Z(z), { high, skin: trim, pattern }); };

// 507 to 511 Seventh. Three houses under flat roofs, each a step lower than the one before it.
// To the south a high bare wall of pale boards. Each front has a porch on the left and on the
// right a bay of two storeys under a steep little gable.
register("court-hill-terrace", house((t) => {
  const { kit, X, Y, Z, P, trim, part } = t;
  const front = kit.facade({ on: "clapboard", paint: "brown", trim, bays: 0, corners: true, foot: "boards" });
  // The boards of the south wall go down to the ground.
  const bare = kit.facade({ on: "clapboard", paint: t.paint, trim, bays: 0, corners: true, foot: "wall" });
  const E = 255.3, W = 246.3, first = -671.2, wide = 6.03, step = 1.25;
  for (let i = 0; i < 3; i++) {
    const y0 = first + i * wide, y1 = y0 + wide, top = 27.5 - i * step, floor = 19.9 - i * step;
    const main = part(W, y0, E, y1, top, top, { roof: "flat", storeys: 2, skin: "tarroof/tin", over: 0 });
    // Behind, the kitchens stand apart from each other, with a gallery along their west end.
    const back = part(242.0, y0 + 0.6, W, y1 - (i === 2 ? 0 : 1.1), top - 0.5, top - 0.5, { roof: "flat", storeys: 3, skin: "tarroof/tin", over: 0 });
    kit.body([main, back], { dress: (s) => (s.side === "front" ? bare : s.side === "right" ? front : t.guess(s.mass === back ? 3 : 2, s.long, 3)) });
    // The dark cornice all round.
    for (const r of [[W, y0, E, y1, top], [242.0, y0 + 0.6, W, y1 - (i === 2 ? 0 : 1.1), top - 0.5]]) kit.cornice(ring(t, r), Z(r[4]) - 0.12, { high: 0.3, out: r[0] === W ? 0.3 : 0.18, skin: "plain/brown", style: "plain" });
    const [b0, b1, out] = [y0 + 3.0, y1 - 0.45, 256.35];
    kit.walls([P(E, b0), P(out, b0), P(out, b1), P(E, b1)], Z(top - 0.95), front, { open: true });
    kit.gable([X(W + 5.5), Y(b0), X(out), Y(b1)], Z(top - 0.95), 1.55, { along: "u", over: 0.4, trim, skin: SHINGLE });
    kit.wall(P(out, b0), P(out, b1), 0.02, front, { from: Z(top - 0.95), foot: 0, gable: 1.5, relief: false });
    for (const [sill, head] of [[floor + 4.6, floor + 6.3], [floor + 0.8, floor + 2.8]]) for (const s of [0.28, 0.72]) east(t, out, b0 + (b1 - b0) * s, sill, head, 0.8, { bars: [1, 2] });
    for (const [sill, head] of [[floor + 4.6, floor + 6.3], [floor + 0.8, floor + 2.8]]) opening(kit, P(E, b0), P(out, b0), { x: 0.52, y: Z(sill), w: 0.5, h: head - sill, trim, bars: [1, 2], lit: 0.2 });
    kit.fine(() => { for (const y of [b0, b1]) kit.box([X(out) - 0.1, Y(y) - 0.1, Z(floor)], [X(out) + 0.04, Y(y) + 0.1, Z(top - 1)], "plain/" + trim); });
    // The porch: a flat light roof on turned posts, and a window over it.
    const p = [E, y0 + 0.15, 256.6, b0];
    kit.box([X(p[0]), Y(p[1]), Z(floor + 2.75)], [X(p[2]), Y(p[3]), Z(floor + 2.95)], "plain/white");
    kit.flat(ring(t, p), Z(floor + 2.96), "tinroof/canvas");
    t.deck(p[0], p[1], p[2], p[3], floor);
    t.posts([[p[2] - 0.12, p[1] + 0.12], [p[2] - 0.12, p[3] - 0.12]], floor, floor + 2.75, 0.14);
    rails(t, [[p[0], p[1] + 0.1], [p[2] - 0.1, p[1] + 0.1]], floor, 0.8, "spindles");
    kit.steps([X(p[2]), Y((p[1] + p[3]) / 2)], [1, 0], { wide: 1.5, top: Z(floor), skin: "plank", sides: "weathered" });
    door(kit, P(E, y0), P(E, y1), { x: 1.0, y: Z(floor), w: 0.95, h: 2.2, light: 0.35, trim, paint: "maroon" });
    east(t, E, y0 + 1.5, floor + 4.6, floor + 6.3, 0.85, { bars: [1, 2] });
    kit.chimney(P(251 + 0.4 * i, y0 + 4.6), Z(top - 0.2), Z(top + 1.1), { wide: 0.5, deep: 0.5 });
  }
  // The one window of the south side, in the wall of the kitchen, and a corner board where the
  // two parts meet.
  t.south(first + 0.6, 242.65, 24.1, 26.2, 1.0, { bars: [1, 2], ring: 0.12 });
  kit.fine(() => kit.bar(kit.onWall(P(242, first), P(E, first)), 4.3, 4.45, Z(14.2), Z(27.4), 0.05, "plain/grey"));
}));

// The Western House at James and Sixth. Three storeys to James under a broad hipped roof, and
// behind it a kitchen wing of the same height. Galleries fill the corner between them.
register("court-hill-western-house", house((t) => {
  const { kit, X, Y, Z, P, trim, part, dress, south, posts, deck, lean } = t, eave = 12.35;
  const main = part(183.4, -626.8, 199.2, -618.4, eave, 15.05, { roof: "hip", storeys: 3, over: 0.75 });
  const wing = part(183.4, -633.0, 192.7, -626.8, eave, 14.3, { roof: "hip", storeys: 3, over: 0.75 });
  const usual = dress(["front"], 3, 3.4);
  kit.body([main, wing], { dress: (s) => (s.side === "right" ? t.guess(3, s.long, 3.4) : usual(s)) });
  // The south end of the wing: two windows above, one below at the west corner.
  for (const x of [188.15, 191.1]) south(-633, x, 9.7, 11.75, 1.0, { bars: [2, 2], ring: 0.1 });
  south(-633, 184.7, 6.85, 8.95, 0.95, { bars: [2, 2], ring: 0.1 });
  // A small porch with a lean roof at the south-east corner of the wing.
  lean(190.6, -634.6, 192.9, -633, 7.6, 8.3, "back");
  posts([[190.75, -634.5], [192.75, -634.5]], 5.3, 7.6);
  // A frieze in the shade of the eave.
  kit.fine(() => { for (const [a, b] of sides(X(183.4), Y(-633), X(192.7), Y(-626.8)).slice(0, 2)) kit.bar(kit.onWall(a, b), 0, Math.hypot(b[0] - a[0], b[1] - a[1]), Z(eave) - 0.62, Z(eave) - 0.03, 0.05, "plain/grey"); });
  // Two windows one over the other in the white wall behind the corner.
  for (const [a, b] of [[9.7, 11.7], [6.6, 8.6]]) south(-626.8, 197.6, a, b, 0.95, { bars: [2, 2] });
  // The galleries in the corner, a floor and a rail at each storey.
  for (const z of [3.2, 6.2, 9.2]) {
    kit.flat([P(192.7, -628.6), P(195.4, -628.6), P(195.4, -626.8), P(192.7, -626.8)], Z(z), "deck/plank");
    kit.box([X(192.7), Y(-628.6), Z(z) - 0.18], [X(195.4), Y(-626.8), Z(z) - 0.02], "plain/" + trim);
    rails(t, [[192.8, -628.55], [195.3, -628.55], [195.3, -626.9]], z);
  }
  posts([[195.25, -628.5]], 0.2, 12.0, 0.15);
  // To James a full porch with a balcony on it, as Koch draws it.
  deck(183.5, -618.4, 199.1, -616.6, 3.1);
  kit.flat([P(183.5, -618.4), P(199.1, -618.4), P(199.1, -616.6), P(183.5, -616.6)], Z(6.35), "deck/plank");
  kit.box([X(183.5), Y(-618.4), Z(6.1)], [X(199.1), Y(-616.6), Z(6.33)], "plain/" + trim);
  lean(183.4, -618.4, 199.2, -616.5, 9.0, 9.6, "front");
  const row = Array.from({ length: 7 }, (_, i) => [183.65 + i * 2.55, -616.7]);
  posts(row, 3.1, 6.1, 0.14); posts(row, 6.35, 9.0, 0.14);
  for (const z of [6.35]) rails(t, [[199.05, -616.7], [183.6, -616.7]], z, 0.85, "spindles");
  // Above the ridge of the house below, the brick chimney of the kitchen.
  t.stack(184.7, -629.2, 12.4, 14.95, { wide: 0.6, deep: 0.6 });
}));

// 519 to 525 Cherry. Four like cottages of two floors on the slope, close together, each under
// a low roof that comes to a point with a pale chimney on it. One long porch joins them.
register("court-hill-cherry-row", house((t, record) => {
  const { kit, X, Y, Z, P, trim, plain, part, south, guess } = t;
  const [cx, cy] = record.at, [w, d] = record.size, x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - d / 2, y1 = cy + d / 2, eave = 6.05;
  kit.body([part(x0, y0, x1, y1, eave, eave, { roof: "none", storeys: 2 })], { dress: (s) => (s.side === "front" ? plain : guess(2, s.long, 3)) });
  point(t, [x0, y0, x1, y1], eave, 7.35, 0.5);
  // Four windows above: one at each end, with a wide blank wall between them.
  for (const x of [x0 + 0.85, x1 - 0.85]) south(y0, x, 4.1, 5.75, 0.95, { bars: [1, 2], ring: 0.1 });
  const y = -535.9;
  t.lean(x0 - 0.35, y, x1 + 0.35, y0, 2.95, 3.75, "back", { over: 0.05 });
  t.deck(x0 - 0.3, y + 0.1, x1 + 0.3, y0, 0.2);
  t.posts([[x0, y + 0.2], [x0 + w * 0.33, y + 0.2], [x0 + w * 0.67, y + 0.2], [x1, y + 0.2]], 0.2, 2.95, 0.13);
  rails(t, [[x0 - 0.2, y + 0.18], [x0 + w * 0.33, y + 0.18]], 0.2); rails(t, [[x0 + w * 0.67, y + 0.18], [x1 + 0.2, y + 0.18]], 0.2);
  door(kit, P(x0, y0), P(x1, y0), { x: w * 0.5, y: Z(0.2), w: 0.95, h: 2.15, light: 0.3, trim, paint: "brown" });
  for (const x of [x0 + 1.05, x1 - 1.05]) south(y0, x, 0.9, 2.6, 0.95, { bars: [1, 2] });
  kit.chimney(P(cx, cy), Z(7.0), Z(8.35), { wide: 0.45, deep: 0.45, skin: "plain/white" });
}));

// 517 Cherry, a tall tenement of three storeys under a mansard, with rooms along galleries.
register("court-hill-tenement", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, part, south } = t, [x0, y0, x1, y1] = [113.3, -538, 121, -519.5];
  const side = kit.facade({ on: "clapboard", paint: "white", trim, storeys: 4, first: 2.9, bays: 6, window: "cottage", foot: "boards", lit: 0.3 });
  kit.body([part(x0, y0, x1, y1, 7.95, 7.95, { roof: "none", storeys: 4 })], { dress: (s) => (s.side === "front" ? plain : side) });
  kit.mansard([X(x0), Y(y0), X(x1), Y(y1)], Z(7.95), 2.75, { inset: 0.75, over: 0.25, skin: "tinroof/white", trim, rise: 0.25 });
  for (const [sill, head] of [[5.6, 7.3], [2.6, 4.3], [-0.4, 1.3]]) for (const x of [115.6, 118.9]) south(y0, x, sill, head, 0.95, { bars: [1, 2], ring: 0.1 });
  for (const z of [4.95, 1.95]) kit.fine(() => kit.bar(kit.onWall(P(x0, y0), P(x1, y0)), 0, x1 - x0, Z(z), Z(z) + 0.22, 0.06, "plain/grey"));
  // Windows stand in the steep roof on the east side.
  kit.fine(() => { for (let i = 0; i < 6; i++) { const y = y0 + 1.8 + i * 3; kit.box([X(x1) - 0.55, Y(y) - 0.45, Z(8.55)], [X(x1) + 0.02, Y(y) + 0.45, Z(10.1)], "plain/" + trim); kit.plane([[X(x1) + 0.03, Y(y) - 0.32, Z(8.65)], [X(x1) + 0.03, Y(y) + 0.32, Z(8.65)], [X(x1) + 0.03, Y(y) + 0.32, Z(9.95)], [X(x1) + 0.03, Y(y) - 0.32, Z(9.95)]], "plain/iron"); } });
}));

// 511½ Seventh, on the alley. A white wall without windows, a gable at each end, and a porch
// along the east end.
register("court-hill-alley-house", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, part, dress, posts, deck } = t, W = [222.8, -659.7, 232.6, -653.0];
  const white = kit.facade({ on: "boards", paint: "white", trim, bays: 0, corners: true, foot: "boards" });
  const usual = dress([], 1.5);
  kit.body([part(...W, 16.75, 18.75, { roof: "gable", ridge: "across", over: 0.5, storeys: 1.5 })], { dress: (s) => (s.side === "front" ? white : usual(s)) });
  kit.fine(() => kit.bar(kit.onWall(P(W[0], W[1]), P(W[2], W[1])), 0, W[2] - W[0], Z(16.15), Z(16.7), 0.04, "plain/grey"));
  // The porch under the end of the roof.
  kit.gable([X(W[2]), Y(W[1]), X(234.1), Y(W[3])], Z(16.75), 2.0, { along: "u", over: 0.5, ends: [0, 0.2], trim, skin: SHINGLE });
  deck(W[2], W[1], 234.1, W[3], 13.9);
  posts([[234.0, W[1] + 0.1], [234.0, -657.4], [234.0, -655.3], [234.0, W[3] - 0.1]], 13.9, 16.7, 0.14);
  door(kit, P(W[2], W[1]), P(W[2], W[3]), { x: 3.2, y: Z(13.95), w: 0.9, h: 2.1, light: 0.3, trim, paint: "brown" });
  // Two dark chimneys behind the ridge.
  for (const x of [230.0, 232.4]) t.stack(x, -655.4, 18.2, 19.75, { wide: 0.6, deep: 0.6, skin: "brick/darkbrick" });
}));

// 513 Seventh, below the terrace. Two storeys to the street under a hipped roof.
register("court-hill-513", house((t) => {
  const { kit, X, Y, Z, P, trim, part, dress, deck, posts } = t, floor = 17.6;
  kit.body([
    part(248.2, -652.4, 256.0, -646.0, 22.85, 24.0, { roof: "hip", storeys: 2, over: 0.5 }),
    part(244.0, -652.4, 248.2, -646.0, 20.6, 21.6, { roof: "lean", up: "right", storeys: 2, over: 0.3 }),
  ], { dress: dress(["right"], 2) });
  // The bay on the right of the front, and the porch beside it.
  const [b0, b1] = [-649.2, -646.5], bay = kit.facade({ on: "clapboard", paint: t.paint, trim, bays: 0, corners: true, foot: "boards" });
  kit.walls([P(256, b0), P(256.9, b0 + 0.5), P(256.9, b1 - 0.5), P(256, b1)], Z(22.8), bay, { open: true });
  for (const [a, b] of [[18.4, 20.2], [21.0, 22.5]]) east(t, 256.9, (b0 + b1) / 2, a, b, 1.0, { bars: [1, 2] });
  east(t, 256, -651, 21.0, 22.5, 0.85, { bars: [1, 2] });
  kit.box([X(256), Y(-652.3), Z(20.5)], [X(257.1), Y(b0), Z(20.72)], "plain/white");
  deck(256, -652.3, 257.1, b0, floor);
  posts([[257.0, -652.2], [257.0, b0 - 0.1]], floor, 20.5, 0.14);
  door(kit, P(256, -652.4), P(256, -646), { x: 1.4, y: Z(floor), w: 0.95, h: 2.15, light: 0.35, trim, paint: "brown" });
  t.stack(251.5, -648.3, 23.4, 24.9);
}));

// 623 James. A long low house. White boards below, a dark band of shingles under the eave.
register("court-hill-james-623", house((t) => {
  const { kit, Y, Z, P, X, trim, part, dress, south } = t, W = [250.6, -633.6, 256.7, -621.8];
  kit.body([part(...W, 19.55, 21.0, { roof: "hip", storeys: 1, over: 0.5 })], { dress: dress(["front", "right"], 1, 3.6) });
  for (const [a, b] of sides(X(W[0]), Y(W[1]), X(W[2]), Y(W[3]))) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
    kit.plane([p(0, Z(18.45), 0.04), p(l, Z(18.45), 0.04), p(l, Z(19.5), 0.04), p(0, Z(19.5), 0.04)], "shingles/brown");
  }
  for (const y of [-631.6, -627, -624]) east(t, W[2], y, 16.0, 17.9, 0.85);
  door(kit, P(W[2], W[1]), P(W[2], W[3]), { x: 4.2, y: Z(15.6), w: 0.9, h: 2.1, light: 0.3, trim, paint: "brown" });
  t.stack(253.6, -625.5, 20.4, 21.8);
}));

// 601 to 605 Seventh, at the corner of James. Three houses in one, white to the south, under a
// flat roof with a deep cornice.
register("court-hill-corner-terrace", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, part, dress } = t, R = [248.4, -595.4, 256.3, -575.9], top = 16.95, floor = 10.6;
  const front = kit.facade({ on: "clapboard", paint: "tan", trim, bays: 0, corners: true, foot: "boards" });
  const main = part(...R, top, top, { roof: "flat", storeys: 2, over: 0, skin: "tarroof/white" });
  const back = [[-595.4, -590.2], [-588.8, -583.8], [-582.2, -577.6]].map(([a, b]) => part(243.2, a, R[0], b, top - 0.5, top - 0.5, { roof: "flat", storeys: 2, over: 0, skin: "tarroof/white" }));
  kit.body([main, ...back], { dress: (s) => (s.side === "front" && s.mass !== back[1] && s.mass !== back[2] ? plain : s.side === "right" ? front : t.guess(2, s.long, 3)) });
  // The cornice: a dark frieze, then a broad light shelf.
  const path = ring(t, R);
  kit.band(path, Z(16.15), Z(16.95), 0.05, "plain/slate", { closed: true, top: false });
  kit.band(path, Z(16.95), Z(17.2), 0.75, "plain/" + trim, { closed: true });
  kit.flat(ring(t, [R[0] - 0.7, R[1] - 0.7, R[2] + 0.7, R[3] + 0.7]), Z(17.22), "tarroof/white");
  const wide = (R[3] - R[1]) / 3;
  for (let i = 0; i < 3; i++) {
    const y0 = R[1] + i * wide, [b0, b1] = [y0 + 3.1, y0 + wide - 0.5], out = 257.2;
    kit.walls([P(R[2], b0), P(out, b0 + 0.6), P(out, b1 - 0.6), P(R[2], b1)], Z(16.2), front, { open: true });
    kit.flat([P(R[2], b0), P(out, b0 + 0.6), P(out, b1 - 0.6), P(R[2], b1)], Z(16.2), "tarroof/white");
    for (const [a, b] of [[floor + 0.8, floor + 2.6], [floor + 3.8, floor + 5.3]]) {
      east(t, out, (b0 + b1) / 2, a, b, 1.0, { bars: [1, 2] });
      opening(kit, P(R[2], b0), P(out, b0 + 0.6), { x: 0.54, y: Z(a), w: 0.55, h: b - a, trim, bars: [1, 2], lit: 0.2 });
    }
    east(t, R[2], y0 + 1.6, floor + 3.8, floor + 5.3, 0.85, { bars: [1, 2] });
    kit.box([X(R[2]), Y(y0 + 0.2), Z(floor + 2.75)], [X(257.5), Y(b0), Z(floor + 2.95)], "plain/white");
    t.deck(R[2], y0 + 0.2, 257.5, b0, floor);
    t.posts([[257.4, y0 + 0.3], [257.4, b0 - 0.1]], floor, floor + 2.75, 0.14);
    door(kit, P(R[2], y0), P(R[2], y0 + wide), { x: 1.6, y: Z(floor), w: 0.95, h: 2.2, light: 0.35, trim, paint: "maroon" });
    kit.chimney(P(252, y0 + 5), Z(17.0), Z(18.3), { wide: 0.5, deep: 0.5 });
  }
}));

// 701 to 707 Seventh, tenements over stores at the corner of Cherry. White, two storeys to the
// street with a porch along it, and a third below on the slope.
register("court-hill-stores", house((t) => {
  const { kit, X, Y, Z, P, trim, part, dress, south } = t, R = [244.6, -501.6, 259.2, -480.4], top = 16.2;
  const front = kit.facade({ on: "clapboard", paint: "white", trim, storeys: 2, first: 3.6, bays: 8, window: "cottage", ground: "shop", foot: "boards", lit: 0.3 });
  kit.body([part(...R, top, top, { roof: "flat", storeys: 2, over: 0, skin: "tarroof/tin" })], { dress: (s) => (s.side === "front" ? t.plain : s.side === "right" ? front : t.guess(2, s.long, 3.6)) });
  kit.band(ring(t, R), Z(15.2), Z(16.25), 0.06, "plain/slate", { closed: true, top: false });
  kit.band(ring(t, R), Z(16.25), Z(16.65), 0.5, "plain/" + trim, { closed: true });
  for (const [x, w] of [[249.8, 1.15], [251.4, 0.85], [255.4, 1.0]]) south(R[1], x, 12.75, 14.85, w, { bars: [1, 2], ring: 0.1 });
  south(R[1], 246.5, 13.4, 14.1, 0.5, { bars: [1, 1], ring: 0.08 });
  // A long shed roof runs along the wall to Cherry, over the walk.
  kit.fine(() => kit.bar(kit.onWall(P(R[0], R[1]), P(R[2], R[1])), 0, R[2] - R[0], Z(11.6), Z(12.2), 0.3, "plain/" + trim));
  t.lean(R[2], R[1], R[2] + 2.4, R[3], 11.6, 12.3, "left", { skin: "tinroof/tin" });
  t.posts(Array.from({ length: 7 }, (_, i) => [R[2] + 2.3, R[1] + 0.15 + i * 3.48]), 8.7, 11.55, 0.14);
}));

// 722 Fifth. White, two storeys under a low hipped roof. The south side has a blank wall on
// the left, an open porch of two floors in the middle, and on the right two windows over two.
register("court-hill-fifth-722", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, part, dress, south, posts } = t, eave = 13.3, S = -438.2;
  const usual = dress(["front"], 2, 3.7);
  kit.body([
    part(93.2, S, 98.1, -433.2, eave, eave, { roof: "none", storeys: 2 }),
    part(98.1, S + 1.8, 102.3, -433.2, eave, eave, { roof: "none", storeys: 2 }),
    part(102.3, S, 109.4, -433.2, eave, eave, { roof: "none", storeys: 2 }),
  ], { dress: (s) => (s.side === "front" ? plain : usual(s)) });
  kit.hip([X(93.2), Y(S), X(109.4), Y(-433.2)], Z(eave), 2.4, { over: 0.75, trim, skin: SHINGLE });
  for (const x of [104.2, 106.95]) { south(S, x, 9.7, 11.9, 1.0, { bars: [2, 2] }); south(S, x, 6.3, 8.5, 1.0, { bars: [2, 2] }); }
  for (const z of [5.7, 9.3]) {
    kit.box([X(98.1), Y(S), Z(z) - 0.22], [X(102.3), Y(S + 1.8), Z(z)], "plain/" + trim);
    kit.rail(P(98.1, S + 0.06), P(102.3, S + 0.06), Z(z), { high: 0.85, skin: trim });
    door(kit, P(98.1, S + 1.8), P(102.3, S + 1.8), { x: 1.3, y: Z(z), w: 0.9, h: 2.1, light: 0.3, trim, paint: "brown" });
    south(S + 1.8, 101.2, z + 0.8, z + 2.4, 0.8, { bars: [1, 2] });
  }
  posts([[99.5, S + 0.08], [100.9, S + 0.08]], 5.7, eave - 0.1, 0.13);
  kit.fine(() => kit.bar(kit.onWall(P(102.3, S), P(109.4, S)), 0, 7.1, Z(8.95), Z(9.15), 0.05, "plain/grey"));
}));
