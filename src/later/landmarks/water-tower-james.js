// The houses on James and Cherry between Terry and Twelfth, as photograph DT shows them from
// the gallery of the water tower about the spring of 1891.
//
// Measured in DT: walls, eaves, ridges, chimneys, porches, and the windows of the sides that
// look north and west. The plan is that of the Sanborn map of 1893 where the picture does not
// say otherwise. The barn stands about two metres east of the map. Guessed: the south and east
// sides and the paint, since the picture gives only light and dark. docs/research/water-tower.md
//
// Everything here is written in the metres of the scene, x along Madison and y up toward
// Pike, and in elevations. A record gives the middle of its house and the floor.
import { register } from "./index.js";
import { house } from "./below-the-school.js";
import { door, opening, sides } from "./church-parts.js";

// A window in a north wall at y: its middle, sill and head.
const north = ({ kit, X, Y, Z, trim }, y, x, sill, head, w = 0.85, more) =>
  opening(kit, [X(x + 3), Y(y)], [X(x - 3), Y(y)], { x: 3, y: Z(sill), w, h: head - sill, trim, bars: [1, 2], lit: 0.2, ...more });
// The dark shingles in the head of a gable: from a to b along a wall, up to its peak.
const shingled = (t, a, b, low, peak, skin = "shingles/brown") => {
  const { kit, P, Z } = t, p = kit.onWall(P(...a), P(...b)), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  kit.plane([p(0, Z(low), 0.05), p(l, Z(low), 0.05), p(l / 2, Z(peak), 0.05)], skin);
  kit.fine(() => kit.bar(p, 0, l, Z(low) - 0.14, Z(low) + 0.04, 0.12, "plain/" + t.trim));
};
// A course of boards along a wall.
const course = (t, a, b, low, high, skin, out = 0.05) => t.kit.fine(() => t.kit.bar(t.kit.onWall(t.P(...a), t.P(...b)), 0, Math.hypot(b[0] - a[0], b[1] - a[1]), t.Z(low), t.Z(high), out, skin, { ends: false }));
const sash = { bars: [1, 2], ring: 0.12 };

// 1008 and 1010 James. A long roof between two gables, a third one as high to the north, and
// before it two wings with a dark court between them.
register("tower-james-1008", house((t) => {
  const { kit, X, Y, Z, P, trim, dress, part, west, south, lean, posts, deck, stack } = t, white = "plain/" + trim, floor = 42.4;
  const M = [593.1, -594.9, 608.6, -588.0], W = [594.9, -588.0, 599.3, -583.8], E = [603.5, -588.0, 607.8, -583.8], seen = dress(["back", "left"], 2, 3);
  kit.body([
    part(...M, 47.9, 52.1, { roof: "gable", ridge: "across", storeys: 2, over: 0.45 }),
    part(597.6, -593, 606.4, -588.0, 47.9, 52.05, { roof: "gable", ridge: "in", storeys: 2, over: 0.4 }),
    part(...W, 47.4, 49.95, { roof: "gable", ridge: "in", storeys: 2, over: 0.4 }),
    part(...E, 47.5, 49.95, { roof: "gable", ridge: "in", storeys: 2, over: 0.4 }),
    part(596.6, -598.8, 605.1, -594.9, 47.9, 51.6, { roof: "gable", ridge: "in", storeys: 2, over: 0.4 }),
  ], { dress: seen });
  // The gables of the wings are dark above a white board.
  shingled(t, [599.3, -583.8], [594.9, -583.8], 47.45, 49.75);
  shingled(t, [607.8, -583.8], [603.5, -583.8], 47.5, 49.75);
  for (const x of [597.2, 605.95]) { north(t, W[3], x, 45.7, 47.2, 0.78, sash); north(t, W[3], x, 42.6, 44.65, 0.78, sash); }
  west(W[0], -586.75, 46.05, 47.25, 0.6, sash);
  west(E[0], -585.2, 45.75, 47.3, 0.72, sash);
  // The west gable: a course of shingles between the floors, a board under the gable.
  course(t, [593.1, -588], [593.1, -594.9], 45.1, 46.0, "shingles/grey");
  course(t, [593.1, -588], [593.1, -594.9], 48.05, 48.3, white, 0.16);
  west(M[0], -590.4, 46.1, 47.75, 0.85, sash);
  west(M[0], -593.2, 46.1, 47.75, 0.85, sash);
  west(M[0], -589.75, 42.7, 44.8, 0.6, sash);
  west(M[0], -591.2, 42.7, 44.8, 0.6, sash);
  west(M[0], -593.2, 42.7, 44.8, 0.85, sash);
  west(M[0], -591.5, 49.15, 50.25, 0.6, { ...sash, sill: false });
  // The porch in the corner, boarded to the west and open to the north.
  lean(592.9, -588, 594.9, -584.3, 44.95, 45.55, "right", { over: 0.3 });
  kit.wall(P(593, -584.4), P(593, -588), Z(44.95), t.plain, { relief: false });
  deck(593, -588, 594.9, -584.3, floor - 0.1);
  posts([[593.08, -584.4], [594.8, -584.4]], floor, 44.95, 0.14);
  door(kit, P(594.9, -583.8), P(594.9, -588), { x: 2.3, w: 0.9, h: 2.0, light: 0.3, trim, paint: "brown" });
  // The court between the wings has a low roof over the two back doors.
  lean(599.3, -588, 603.5, -586, 44.9, 45.5, "front", { over: 0.2 });
  deck(599.3, -588, 603.5, -586, floor - 0.1);
  posts([[599.4, -586.1], [601.4, -586.1], [603.4, -586.1]], floor, 44.9);
  for (const x of [600.5, 602.4]) door(kit, P(x + 0.8, -588), P(x - 0.8, -588), { x: 0.8, w: 0.85, h: 2.0, light: 0.3, trim, paint: "brown" });
  north(t, M[3], 602, 46.0, 47.4, 0.8, sash);
  north(t, M[3], 602, 49.3, 50.5, 0.7, sash);
  // The front to James, with a porch in each corner.
  for (const x of [598.4, 600.9, 603.4]) { south(-598.8, x, 42.9, 44.9, 0.85, sash); south(-598.8, x, 46, 47.7, 0.85, sash); }
  for (const [a, b] of [[593.1, 596.6], [605.1, 608.6]]) {
    lean(a, -597.2, b, -594.9, 45.0, 45.7, "back", { over: 0.25 });
    deck(a, -597.2, b, -594.9, floor - 0.05);
    posts([[a + 0.1, -597.1], [b - 0.1, -597.1]], floor, 45.0, 0.15);
    kit.steps(P((a + b) / 2, -597.2), [0, -1], { wide: 1.3, top: Z(floor) - 0.07, skin: "plank", sides: "white" });
  }
  stack(607.0, -590.4, 49.5, 53.0, { skin: "plain/white" });
  stack(601.2, -591.6, 51.4, 53.1);
}));

// 1014 James. Tall and narrow, its end to the west, on a dark foot, with a room and an open
// porch under a pointed roof on the side to the north.
register("tower-james-1014", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, dress, part, west, posts, deck, stack } = t, white = "plain/" + trim, floor = 43.7;
  const M = [622.3, -586.9, 632.0, -582.2], N = [624.8, -582.2, 630.4, -578.1];
  kit.body([
    part(...M, 49.65, 52.3, { roof: "gable", ridge: "across", storeys: 2, over: 0.4 }),
    part(...N, 46.9, 49.1, { roof: "pyramid", over: 0.4 }),
    part(627.5, -590.2, 631.6, -586.9, 49.5, 51.6, { roof: "gable", ridge: "in", storeys: 2, over: 0.4 }),
  ], { dress: (s) => (s.side === "left" || s.side === "back" ? plain : dress([], 2, 3)(s)) });
  for (const [x, y0, y1] of [[622.3, -582.2, -586.9]]) {
    course(t, [x, y0], [x, y1], 46.75, 47.0, white, 0.12);
    course(t, [x, y0], [x, y1], 49.4, 49.62, white, 0.14);
    for (const o of [-0.42, 0.42]) { west(x, -584.55 + o, 47.7, 49.25, 0.68, { ...sash, sill: false }); west(x, -584.55 + o, 44.5, 46.45, 0.68, { ...sash, sill: false }); }
    west(x, -584.55, 50.2, 51.45, 0.62, sash);
  }
  west(N[0], -579.65, 44.7, 46.3, 0.72, sash);
  north(t, M[3], 623.4, 47.5, 48.9, 0.75, sash);
  north(t, M[3], 631.2, 47.5, 48.9, 0.75, sash);
  // The north side of the room: a window, and the dark mouth of the porch at its corner.
  north(t, N[3], 627.9, 44.4, 46.5, 1.2, { bars: [2, 2], ring: 0.12 });
  kit.quad([X(626.6), Y(-578.05), Z(43.8)], [X(625.0), Y(-578.05), Z(43.8)], [X(625.0), Y(-578.05), Z(46.4)], [X(626.6), Y(-578.05), Z(46.4)], "plain/black");
  kit.fine(() => { for (const x of [625, 626.6]) kit.post(P(x, -578.0), Z(43.7), Z(46.5), 0.14, trim); });
  // Stairs climb along the wall from the east.
  deck(625.0, -578.1, 627.0, -576.9, floor - 0.05);
  kit.steps(P(627.0, -577.5), [1, 0], { wide: 1.1, top: Z(floor) - 0.07, skin: "plank", sides: "white", rails: "white" });
  stack(628.9, -583.5, 50.4, 53.5, { skin: "plain/white" });
  stack(626.0, -584.6, 51.6, 53.7, { skin: "plain/white" });
}));

// The barn behind 506 Tenth. Dark, with the top of its gable cut back, and a white side under
// the eave to the west.
register("tower-tenth-barn", house((t) => {
  const { kit, X, Y, Z, P, trim, part } = t, B = [594.1, -635.3, 604.7, -627.3], floor = 41.4;
  const dark = kit.facade({ on: "boards", paint: "brown", trim: "brown", bays: 0, belts: false, corners: true, foot: "boards" });
  const pale = kit.facade({ on: "boards", paint: "white", trim: "white", bays: 0, belts: false, corners: true, foot: "boards" });
  kit.body([part(...B, 45.9, 52.0, { roof: "gable", ridge: "in", storeys: 1, over: 0.5, clip: 2.35, trim: "brown" })], { dress: () => dark });
  for (const [a, b] of [[P(594.1, -627.3), P(592.3, -627.3)], [P(592.3, -627.3), P(592.3, -635.3)], [P(592.3, -635.3), P(594.1, -635.3)]]) kit.wall(a, b, Z(45.35), pale, { relief: false });
  kit.lean([X(592.3), Y(-635.3), X(594.1), Y(-627.3)], Z(45.2), Z(45.95), { up: "right", over: 0.35, trim: "brown", skin: "roof/shingle" });
  kit.solid(X(592.3), Y(-635.3), X(594.1), Y(-627.3));
  const p = kit.onWall(P(592.3, -627.3), P(592.3, -635.3));
  kit.fine(() => {
    for (const x of [1.6, 5.2]) kit.bar(p, x - 0.55, x + 0.55, Z(floor) + 0.05, Z(floor + 2.1), 0.05, "boards/weathered");
    const q = kit.onWall(P(604.7, -627.3), P(594.1, -627.3));
    // The doors to the yard, as dark as the wall, and the door of the loft over them.
    for (const x of [4.2, 6.4]) kit.bar(q, x - 1.05, x + 1.05, Z(floor) + 0.05, Z(floor + 2.7), 0.06, "boards/weathered");
    kit.bar(q, 4.7, 5.9, Z(46.3), Z(48.0), 0.06, "boards/weathered");
  });
}));

// 506 Tenth, dark under a high roof, with a gabled bay to the north. The tower at its corner is
// round. Its foot is wide, a skirt of shingles draws it in, and a tall cone hangs over the open
// room at the top.
register("tower-tenth-506", house((t) => {
  const { kit, X, Y, Z, P, trim, part, west, south, posts, deck, stack } = t, floor = 41.9, body = "brown";
  const wall = kit.facade({ on: "shingles", paint: body, trim, bays: 0, belts: false, corners: false, foot: "stone" });
  const other = (n) => kit.facade({ on: "shingles", paint: body, trim, storeys: 2, first: 3.2, bays: n, window: "cottage", corners: false, foot: "stone", lit: 0.3 });
  kit.body([
    part(585.0, -675.4, 603.6, -667.0, 48.35, 52.3, { roof: "hip", storeys: 2, over: 0.55 }),
    part(591.0, -670, 597.1, -666.4, 48.35, 51.5, { roof: "gable", ridge: "in", storeys: 2, over: 0.5 }),
    part(588.6, -678.6, 594.0, -675.4, 48.35, 51.2, { roof: "gable", ridge: "in", storeys: 2, over: 0.5 }),
  ], { dress: (s) => (s.side === "back" || s.side === "left" ? wall : other(Math.max(1, Math.round((s.long ?? 4) / 3)))) });
  for (const [x, y] of [[592.6, -666.4], [595.5, -666.4], [598.6, -667], [601.6, -667]]) { north(t, y, x, 46.1, 47.7, 0.8, sash); north(t, y, x, 42.8, 44.9, 0.8, sash); }
  north(t, -666.4, 594.05, 49.2, 50.3, 0.6, sash);
  for (const y of [-671.2, -673.8]) { west(585, y, 46.1, 47.7, 0.8, sash); west(585, y, 42.8, 44.9, 0.8, sash); }
  // The tower.
  const at = P(585.6, -667.1), light = kit.facade({ on: "shingles", paint: "buff", trim, bays: 0, belts: false, corners: false, foot: "stone" });
  kit.turret({ at, wide: 4.2, sides: 24, from: 0, high: Z(48.4), facade: light, roof: "none" });
  kit.lathe(at, [[2.45, Z(48.3)], [2.2, Z(48.75)], [1.85, Z(49.4)], [1.65, Z(50.2)]], { sides: 24, skin: "roof/shingle" });
  kit.turret({ at, wide: 3.3, sides: 24, from: Z(50.15), high: 0.75, facade: wall, roof: "none", foot: 0 });
  kit.fine(() => { for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; kit.post([at[0] + 1.55 * Math.cos(a), at[1] + 1.55 * Math.sin(a)], Z(50.8), Z(51.5), 0.2, trim); } });
  kit.cylinder(at, Z(50.85), Z(51.5), 0.9, 0.9, { sides: 8, skin: "plain/black" });
  kit.spire(at, 1.65, Z(51.45), 5.4, { sides: 24, over: 1.0, bell: 0.1, trim, finial: 0.7 });
  // Tall windows round its foot and small ones over them, on the sides that look west and north.
  const around = (deg, sill, head, w) => {
    const a = (deg * Math.PI) / 180, r = 2.12, m = [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)], s = [-Math.sin(a), Math.cos(a)];
    opening(kit, [m[0] - s[0], m[1] - s[1]], [m[0] + s[0], m[1] + s[1]], { x: 1, y: Z(sill), w, h: head - sill, trim, ...sash });
  };
  for (const a of [100, 135, 165, 195, 225]) { around(a, 42.9, 45.1, 0.72); around(a, 46.2, 47.3, 0.55); }
  // The porch along Tenth.
  kit.lean([X(582.9), Y(-675.4), X(585), Y(-669)], Z(44.9), Z(45.7), { up: "right", over: 0.3, trim, skin: "roof/shingle" });
  deck(582.9, -675.4, 585, -669, floor - 0.05);
  posts([[583, -669.2], [583, -672.2], [583, -675.3]], floor, 44.9, 0.18);
  door(kit, P(585, -669), P(585, -675.4), { x: 1.1, w: 1.0, h: 2.15, light: 0.4, trim, paint: "brown" });
  kit.steps(P(582.9, -670.7), [-1, 0], { wide: 1.6, top: Z(floor) - 0.07, skin: "plank", sides: "white" });
  stack(602.2, -669.4, 49.2, 53.0);
  stack(592.8, -672.4, 51.4, 53.9);
}));

// The large house at James and Eleventh. A first floor of stone, light boards over it, and
// a high roof with a steep gable to the north, a gable to the west and a pointed turret at the
// far corner over an open balcony.
register("tower-eleventh-james", house((t) => {
  const { kit, X, Y, Z, P, trim, part, west, south, lean, posts, deck, stack } = t, floor = 47.4, white = "plain/" + trim;
  const bare = kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, belts: false, corners: true, foot: "stone" });
  const other = (n) => kit.facade({ on: "clapboard", paint: "white", trim, storeys: 2, first: 3.4, bays: n, window: "cottage", corners: true, foot: "stone", lit: 0.3 });
  kit.body([
    part(629.2, -650.5, 642.4, -638.6, 53.85, 60.4, { roof: "hip", storeys: 2, over: 0.55 }),
    part(630.6, -644, 637.0, -636.8, 53.85, 61.6, { roof: "gable", ridge: "in", storeys: 2, over: 0.45, clip: 2.1 }),
    part(629.0, -652.6, 637.4, -644.4, 53.85, 58.3, { roof: "gable", ridge: "across", storeys: 2, over: 0.45 }),
  ], { dress: (s) => (s.side === "back" || s.side === "left" ? bare : other(Math.max(1, Math.round((s.long ?? 4) / 3.2)))) });
  // Stone to the height of the first floor.
  kit.fine(() => {
    for (const [a, b] of [[[642.4, -638.6], [637, -638.6]], [[637, -636.8], [630.6, -636.8]], [[630.6, -636.8], [630.6, -638.6]], [[629.2, -638.6], [629.2, -644.4]], [[629, -644.4], [629, -652.6]]]) {
      const p = kit.onWall(P(...a), P(...b)), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      kit.bar(p, 0, l, Z(47.0), Z(50.5), 0.06, "ashlar/sandstone");
      kit.bar(p, 0, l, Z(50.5), Z(50.75), 0.12, white);
      kit.bar(p, 0, l, Z(53.4), Z(53.8), 0.08, white);
    }
    // Two white boards across the steep gable.
    const g = kit.onWall(P(637, -636.8), P(630.6, -636.8));
    kit.bar(g, 0.1, 6.3, Z(53.8), Z(54.05), 0.2, white);
    kit.bar(g, 1.35, 5.05, Z(56.95), Z(57.25), 0.16, white);
  });
  for (const x of [632.4, 633.8, 635.2]) north(t, -636.8, x, 54.6, 56.4, 0.85, sash);
  for (const x of [632.3, 635.3]) { north(t, -636.8, x, 51.4, 53.1, 1.0, sash); north(t, -636.8, x, 48.2, 50.1, 1.1, { ...sash, out: 0.1 }); }
  north(t, -638.6, 640, 51.4, 53.1, 0.9, sash);
  // West: a band of three windows, a round one, and the gable.
  for (const y of [-639.5, -640.5, -641.5]) west(629.2, y, 51.45, 52.75, 0.86, { ...sash, sill: false });
  west(629.2, -643.3, 51.75, 52.65, 0.75, { head: "round", bars: [1, 1], ring: 0.12, sill: false });
  for (const y of [-646.6, -650.4]) { west(629, y, 51.4, 53.1, 0.9, sash); west(629, y, 48.2, 50.1, 0.95, { ...sash, out: 0.1 }); }
  west(629, -648.45, 55.0, 56.6, 0.8, sash);
  // A low light in the slope over the band.
  kit.dormer(P(630.9, -641.6), "left", { z: Z(55.6), wide: 1.9, high: 0.55, rise: 0.5, deep: 1.6, facade: { ...bare, corners: false, foot: undefined } });
  // The porch in the angle of the west front, under a white eave.
  lean(626.9, -648.4, 629.1, -639.4, 50.15, 50.75, "right", { over: 0.3 });
  deck(626.9, -648.4, 629.1, -639.4, floor - 0.05);
  posts([[627.05, -639.55], [627.05, -642.5], [627.05, -645.4], [627.05, -648.25]], floor, 50.15, 0.24);
  kit.rail(P(627.05, -642.5), P(627.05, -648.25), Z(floor), { high: 0.8, skin: trim });
  door(kit, P(629.2, -638.6), P(629.2, -644.4), { x: 2.2, w: 1.2, h: 2.3, light: 0.45, trim, paint: "brown" });
  kit.steps(P(626.9, -641), [-1, 0], { wide: 2.0, top: Z(floor) - 0.07, skin: "plank", sides: "white" });
  // The turret at the far corner: an open balcony on a white box, and a point.
  const c = P(640.3, -638.4);
  kit.turret({ at: c, wide: 2.4, sides: 8, from: Z(51.2), high: 3.4, facade: bare, roof: "none", foot: 0 });
  kit.fine(() => { for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4; kit.post([c[0] + 1.2 * Math.cos(a), c[1] + 1.2 * Math.sin(a)], Z(54.6), Z(56.3), 0.16, trim); } });
  kit.cylinder(c, Z(54.5), Z(56.3), 0.7, 0.7, { sides: 8, skin: "plain/black" });
  kit.spire(c, 1.2, Z(56.25), 4.3, { sides: 8, over: 0.3, bell: 0.08, trim, finial: 0.5 });
  stack(633.6, -650.9, 57.0, 60.6, { wide: 0.9, deep: 1.5 });
  stack(636.6, -642.4, 59.5, 61.8, { wide: 0.7, deep: 0.7 });
}));

// 1105 and 1107 Cherry. A broad house on a white foot, with four white chimneys, a shallow bay
// of two floors to the west, and a porch of two floors to the street.
register("tower-cherry-1105", house((t) => {
  const { kit, X, Y, Z, P, trim, dress, plain, part, west, lean, posts, deck } = t, white = "plain/" + trim, floor = 49.2, W = 692.65;
  kit.body([part(W, -554.6, 707.15, -536.2, 55.7, 59.0, { roof: "hip", storeys: 2, over: 0.6 })], { dress: dress(["left"], 2, 3.4) });
  const p = kit.onWall(P(W, -536.2), P(W, -554.6)), o = 0.35;
  // The bay stands out a little, from the foot to the eave.
  const B = [-544.1, -548.6];
  for (const [a, b] of [[[W, B[0]], [W - o, B[0]]], [[W - o, B[0]], [W - o, B[1]]], [[W - o, B[1]], [W, B[1]]]]) kit.wall(P(...a), P(...b), Z(55.55), plain, { relief: false });
  const row = [[-537.95, 0.95, 0], [-543.1, 0.85, 0], [-545.15, 1.2, o], [-546.8, 1.2, o], [-548.05, 0.55, o], [-549.4, 0.95, 0], [-551.5, 0.95, 0]];
  for (const [y, w, out] of row) { west(W - out, y, 53.35, 55.15, w, { ...sash, ring: 0.17 }); west(W - out, y, 49.85, 51.9, w, { ...sash, ring: 0.17 }); }
  kit.fine(() => {
    kit.bar(p, 0, 18.4, Z(49.0), Z(49.25), 0.1, white, { ends: false });
    kit.bar(p, 0, 18.4, Z(55.25), Z(55.65), 0.1, white, { ends: false });
    // White corner boards, and white strips the height of the bay between its windows.
    for (const x of [0.12, 18.28]) kit.bar(p, x - 0.12, x + 0.12, Z(49.2), Z(55.3), 0.07, white);
    for (const y of [-544.2, -545.97, -547.6, -548.5]) kit.bar(p, -536.2 - y - 0.1, -536.2 - y + 0.1, Z(49.2), Z(55.3), o + 0.07, white);
    // The small lights of the cellar.
    for (const y of [-538, -543.1, -546.6, -549.3, -551.4]) kit.plane([p(-536.2 - y - 0.4, Z(48.35), 0.06 + (y < -544 && y > -548.6 ? o : 0)), p(-536.2 - y + 0.4, Z(48.35), 0.06 + (y < -544 && y > -548.6 ? o : 0)), p(-536.2 - y + 0.4, Z(48.8), 0.06 + (y < -544 && y > -548.6 ? o : 0)), p(-536.2 - y - 0.4, Z(48.8), 0.06 + (y < -544 && y > -548.6 ? o : 0))], "plain/black");
  });
  for (const [x, y, z, top] of [[694.8, -542.0, 56.0, 60.0], [702, -549.1, 57.6, 61.1], [702, -552.0, 56.6, 61.0], [695.6, -553.2, 56.0, 60.55]]) kit.chimney(P(x, y), Z(z), Z(top), { wide: 0.8, deep: 0.8, skin: "plain/white" });
  // A flat light in the roof.
  kit.fine(() => kit.box([X(693.7), Y(-549.2), Z(56.0)], [X(694.5), Y(-546), Z(56.6)], "plain/white"));
  // The porch: glazed at the corner, open along the street, with a second floor over the middle.
  lean(W, -536.2, 707.15, -533.1, 52.35, 53.0, "front", { over: 0.35, skin: "tarroof/tar" });
  deck(W, -536.2, 707.15, -533.1, floor - 0.05);
  posts([W + 0.1, 695.4, 698.2, 701.6, 704.4, 707.05].map((x) => [x, -533.2]), floor, 52.35, 0.18);
  kit.fine(() => {
    kit.beam([X(W), Y(-533.2), Z(52.2)], [X(707.15), Y(-533.2), Z(52.2)], 0.2, 0.34, white);
    kit.beam([X(W + 0.05), Y(-533.2), Z(52.2)], [X(W + 0.05), Y(-536.2), Z(52.2)], 0.2, 0.34, white);
  });
  const g = kit.onWall(P(W + 0.05, -533.2), P(W + 0.05, -536.2));
  kit.fine(() => {
    kit.bar(g, 0, 3, Z(49.2), Z(50.1), 0.05, white);
    for (const x of [0.08, 1.05, 2.0, 2.92]) kit.bar(g, x - 0.08, x + 0.08, Z(50.1), Z(52.1), 0.05, white);
  });
  kit.plane([g(0.1, Z(50.1), 0.01), g(2.9, Z(50.1), 0.01), g(2.9, Z(52.05), 0.01), g(0.1, Z(52.05), 0.01)], "plain/grey");
  for (const [a, b] of [[695.4, 698.2], [701.6, 704.4]]) kit.rail(P(b, -533.2), P(a, -533.2), Z(floor), { high: 0.85, skin: trim });
  deck(695.4, -536.2, 704.4, -533.3, 52.95);
  lean(695.4, -536.2, 704.4, -533.2, 55.2, 55.65, "front", { over: 0.3 });
  posts([695.5, 698.2, 701.6, 704.3].map((x) => [x, -533.35]), 53, 55.2, 0.16);
  kit.rail(P(704.3, -533.35), P(695.5, -533.35), Z(53), { high: 0.85, skin: trim });
  for (const x of [697, 703]) door(kit, P(x + 1, -536.2), P(x - 1, -536.2), { x: 1, w: 1.0, h: 2.2, light: 0.4, trim, paint: "brown" });
  kit.steps(P(699.9, -533.1), [0, 1], { wide: 3, top: Z(floor) - 0.07, skin: "plank", sides: "white", rails: "white" });
}));

// 1104 to 1110 James. Two double houses of one build: a long roof along the lot, a lower wing
// behind it, and a lean porch at the back doors with the hatch of the cellar under it.
register("tower-james-double", house((t) => {
  const { kit, X, Y, Z, P, trim, dress, plain, part, west, lean, posts, deck, stack } = t, white = "plain/" + trim;
  const west0 = -X(0) - 4, z = (v) => v - Z(0) - 47.8, x = (v) => west0 + v;
  // Written for 1104, whose floor is 47.8. The other house lies as far above its street.
  const M = [x(0), -597.2, x(8), -589.2], N = [x(1), -589.2, x(7), -583.3];
  kit.body([
    part(...M, z(54.4), z(57.9), { roof: "gable", ridge: "in", storeys: 2, over: 0.45 }),
    part(...N, z(54.0), z(57.1), { roof: "gable", ridge: "in", storeys: 2, over: 0.4 }),
  ], { dress: dress(["left", "back"], 2, 3.4) });
  for (const o of [-0.5, 0.5]) { west(M[0], -592.0 + o, z(49.0), z(50.6), 0.72, sash); }
  west(M[0], -592.3, z(51.95), z(53.85), 0.95, sash);
  west(M[0], -595.6, z(51.95), z(53.85), 0.85, sash);
  west(N[0], -586.0, z(52.0), z(53.7), 0.8, sash);
  for (const u of [2.4, 5.6]) { north(t, N[3], x(u), z(52.0), z(53.7), 0.8, sash); north(t, N[3], x(u), z(48.7), z(50.6), 0.8, sash); }
  course(t, [M[0], -589.2], [M[0], -597.2], z(47.7), z(47.95), white, 0.1);
  for (const side of [0, 1]) {
    const a = side ? x(7) : x(-0.9), b = side ? x(8.9) : x(1);
    lean(a, -589.1, b, -583.4, z(51.0), z(52.0), side ? "left" : "right", { over: 0.25 });
    deck(a, -589.1, b, -583.4, z(47.75));
    const e = side ? b - 0.1 : a + 0.1;
    posts([[e, -583.5], [e, -586.2], [e, -589]], z(47.8), z(51.0));
    kit.fine(() => { for (let i = 0; i < 18; i++) kit.beam([X(e), Y(-583.6 - i * 0.31), Z(z(47.8))], [X(e), Y(-583.6 - i * 0.31), Z(z(49.5))], 0.05, 0.1, white); });
    if (!side) { // The hatch of the cellar, a slope of white boards.
      const g = kit.ground(X(a - 1.6), Y(-586)) - 0.05;
      kit.plane([[X(a - 1.6), Y(-588.6), g], [X(a - 0.05), Y(-588.6), Z(z(47.4))], [X(a - 0.05), Y(-583.7), Z(z(47.4))], [X(a - 1.6), Y(-583.7), g]].reverse(), "boards/white");
    }
  }
  // The porch of the two front doors.
  lean(M[0], -599, M[2], -597.2, z(51.0), z(51.7), "back", { over: 0.3 });
  deck(M[0], -599, M[2], -597.2, z(47.75));
  posts([0.1, 2.7, 5.3, 7.9].map((u) => [x(u), -598.9]), z(47.8), z(51.0), 0.16);
  kit.steps(P(x(4), -599), [0, -1], { wide: 2.4, top: Z(z(47.7)), skin: "plank", sides: "white" });
  stack(x(4), -590.6, z(57.2), z(59.0), { skin: "plain/white" });
  stack(x(4), -596.0, z(57.2), z(59.3));
}));

// The white tents beyond Broadway that DR shows before the firs: canvas over a ridge, sloping at
// both ends, with low walls that lie in the shade.
register("tower-tent", (kit, record) => {
  const [w, d] = record.size, u = w / 2, v = d / 2, canvas = "plain/white", n = Math.max(2, Math.round(w / 4));
  for (const [a, b] of sides(-u, -v, u, v)) {
    const g = Math.min(kit.ground(...a), kit.ground(...b)) - 0.2;
    kit.plane([[...a, g], [...b, g], [...b, record.wall], [...a, record.wall]], "plain/grey");
  }
  kit.hip([-u, -v, u, v], record.wall, record.rise, { over: 0.5, skin: canvas, trim: "white", deep: 0.05 });
  kit.solid(-u, -v, u, v);
  kit.fine(() => {
    // Poles through the ridge, and ropes to the pegs.
    for (let i = 0; i <= n; i++) {
      const x = -u + 0.4 + ((w - 0.8) * i) / n;
      for (const s of [-1, 1]) kit.beam([x, s * (v + 0.45), record.wall], [x, s * (v + 2), kit.ground(x, s * (v + 2))], 0.03, 0.03, "plain/tan");
    }
    for (const x of [-(u - v), 0, u - v]) if (u > v) kit.post([x, 0], record.wall + record.rise - 0.1, record.wall + record.rise + 0.7, 0.1, "weathered");
  });
});
