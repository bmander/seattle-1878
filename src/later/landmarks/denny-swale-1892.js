// Houses in the hollow between the Denny Hotel and Terry Avenue, as A. J. McDonald saw them
// about 1892 from the slope below the hotel (photograph CT).
//
// Measured in CT: the west sides, their eaves, ridges, courses, windows and porches, to about
// half a metre near Sixth and a metre at Eighth. The plan is that of the Sanborn map of 1893.
// Guessed: the east sides and the fronts on Pike and Seventh, which the camera did not see,
// and the sashes. See docs/research/denny-swale-1892.md.
//
// Written in the metres of the scene and in elevations, as in valley-middle.js.
import { register } from "./index.js";
import { house } from "./valley-middle.js";
import { door } from "./church-parts.js";

const WEST = "left", EAST = "right", SOUTH = "front", NORTH = "back";

// A block with a flat roof. `low` is the height of the shops on the side `front`, `dress` gives
// the walls, and the wall over the shops is plain, for windows that are measured.
function block(h, [x0, y0, x1, y1], top, { front, low, shop, dress, cap = 0.35 }) {
  const { kit, P, Z } = h, path = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], at = [SOUTH, EAST, NORTH, WEST];
  at.forEach((side, i) => {
    const a = path[i], b = path[(i + 1) % 4], f = dress(side, Math.hypot(b[0] - a[0], b[1] - a[1]));
    if (side !== front) return kit.wall(a, b, Z(top), f);
    kit.wall(a, b, Z(low), shop);
    kit.wall(a, b, Z(top) - Z(low), f, { from: Z(low), foot: 0 });
  });
  kit.flat(path, Z(top) - cap, "tarroof/tar");
  kit.parapet(path, Z(top) - cap, cap, h.paint === "brick" ? "brick/brick" : "plain/" + h.paint, { cap: h.trim, thick: 0.25 });
}
const dark = (h, a, b, z0, z1, out = 0.04) => {
  const p = h.kit.onWall(h.P(...a), h.P(...b)), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  h.kit.plane([p(0, h.Z(z0), out), p(l, h.Z(z0), out), p(l, h.Z(z1), out), p(0, h.Z(z1), out)], "plain/iron");
};

// The German Evangelical Church: the pastor's house with its dormers to the west, the church
// behind it, the school in a low wing, and the belfry over the door on Seventh.
register("denny-swale-church", house((h) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, north, south, west, deck } = h;
  const nave = part(257, 489.2, 266.3, 497.7, -20.3, -15.8, { ridge: "across" });
  const home = part(250, 489.2, 257, 497.7, -19.3, -15.7, { ridge: "in", storeys: 1.5 });
  const school = part(250, 483.2, 256.1, 489.2, -22.4, -21.4, { roof: "lean", up: "back", over: 0.25 });
  kit.body([nave, home, school], { dress: (s) => (s.side === EAST && s.mass !== nave ? guess(1, s.long) : plain) });
  for (const y of [490.8, 493.9, 496.4]) west(250, y, -23.7, -21.7, 0.9);
  for (const y of [484.9, 487.4]) west(250, y, -23.6, -22.7, 0.8);
  kit.dormer(P(250.05, 495.7), WEST, { wide: 1.7, high: 0.9, rise: 0.65, deep: 2.2, z: Z(-19.4), facade: plain });
  kit.dormer(P(250.05, 492.4), WEST, { wide: 1.7, high: 1.4, rise: 0.75, deep: 2.6, z: Z(-19.4), facade: plain });
  for (const x of [259, 261.8, 264.6]) { north(497.7, x, -23, -21, 0.9, { head: "pointed" }); south(489.2, x, -23, -21, 0.9, { head: "pointed" }); }
  deck(248.2, 489.2, 250, 497.7, -24.6);
  // The tower. Its upper stage is white and open, under a square spire.
  const x = 267.9, y = 492.9, r = 1.55, ring = [P(x - r, y - r), P(x + r, y - r), P(x + r, y + r), P(x - r, y + r)];
  kit.walls(ring, Z(-12.1), plain);
  kit.solid(X(x - r), Y(y - r), X(x + r), Y(y + r));
  for (const side of [0, 1, 2, 3]) {
    const a = ring[side], b = ring[(side + 1) % 4], p = kit.onWall(a, b);
    kit.plane([p(0.75, Z(-14.6), 0.04), p(2.35, Z(-14.6), 0.04), p(2.35, Z(-12.9), 0.04), p(0.75, Z(-12.9), 0.04)], "plain/iron");
    kit.fine(() => { for (let i = 0; i < 5; i++) kit.bar(p, 0.75, 2.35, Z(-14.5) + i * 0.34, Z(-14.38) + i * 0.34, 0.1, "plain/" + trim); });
    kit.fine(() => kit.bar(p, -0.06, 3.16, Z(-15.2), Z(-14.95), 0.1, "plain/" + trim));
  }
  kit.pyramid(P(x, y), 2 * r, Z(-12.1), 5.1, { over: 0.35, trim });
  door(kit, ring[1], ring[2], { x: 1.55, w: 1.4, h: 2.5, trim, paint: "brown" });
}));

// Tenements, 1626 Seventh. The back has three floors and two deep slots for light.
register("denny-swale-tenement", house((h) => {
  const { kit, P, Z, trim, plain, guess, west, belt, lean, deck, posts } = h, l = 295.7, r = 314.7, s = 522.3, n = 538.6;
  block(h, [l, s, r, n], -15.3, { dress: (side, long) => (side === WEST ? plain : guess(3, long, 3.2)) });
  belt([l, n], [l, s], -16.2, -15.4, 0.12);
  for (const y of [523.8, 526.4, 532.4, 535.7]) for (const [a, b] of [[-19.2, -17.8], [-22.1, -20.7], [-24.6, -23.2]]) west(l, y, a, b, 0.85);
  for (const y of [528, 529.7]) dark(h, [l, y + 0.4], [l, y - 0.4], -22.8, -16.5);
  door(kit, P(l, 530.2), P(l, 528.2), { x: 1, w: 0.9, h: 2, trim, paint: "brown", light: 0.2 });
  // The porch on Seventh stands on the map. How it looked is a guess.
  deck(r, 525.8, 316.1, 534.2, -24.9);
  lean(r, 525.8, 316.2, 534.2, -22.2, -21.7, "left");
  posts([526, 528.7, 531.4, 534].map((y) => [316, y]), -24.9, -22.2);
}));

// Stores, 1616 to 1620 Seventh, from behind: four windows, a course, an awning, an open porch.
register("denny-swale-stores", house((h) => {
  const { kit, X, Y, Z, P, paint, trim, plain, west, belt, posts } = h, l = 294.5, r = 309.1, s = 485.8, n = 501.3;
  const shop = kit.facade({ on: "clapboard", paint, trim, storeys: 1, first: Z(-18.4), bays: 3, ground: "shop", corners: true, foot: "boards" });
  const rooms = kit.facade({ on: "clapboard", paint, trim, storeys: 1, first: 3.4, bays: 6, window: "cottage", corners: true, lit: 0.3 });
  block(h, [l, s, r, n], -15, { front: EAST, low: -18.4, shop, dress: (side) => (side === EAST ? rooms : plain) });
  for (const y of [499.7, 496.7, 493.6, 490.6, 487.6]) west(l, y, -17.8, -15.9, 1);
  belt([l, n], [l, s], -18.55, -18.3, 0.12);
  belt([l, n], [l, s], -15.2, -14.95, 0.18);
  dark(h, [l, 500.8], [l, 494.8], -22.3, -18.9);
  posts([500.8, 498.8, 496.8, 494.8].map((y) => [l - 0.12, y]), -22.4, -18.6, 0.16);
  west(l, 492.6, -21.9, -20.4, 1.3);
  // The awning is of canvas or boards, light in the picture.
  kit.plane([[X(l - 1.5), Y(494.4), Z(-20.4)], [X(l - 1.5), Y(490.4), Z(-20.4)], [X(l), Y(490.4), Z(-18.9)], [X(l), Y(494.4), Z(-18.9)]], "boards/white");
}));

// The Portland Cracker Company, a brick bakery with its name in a band below the cornice.
register("denny-swale-cracker", house((h) => {
  const { kit, P, Z, trim } = h, l = 193, s = 408.9, n = 427.6;
  const wall = (bays, more) => kit.facade({ on: "brick", paint: "brick", trim: "sandstone", storeys: 2, first: 3.8, bays, window: "brick", foot: "stone", lit: 0.4, ...more });
  block({ ...h, paint: "brick", trim: "sandstone" }, [l, s, 217.2, n], -17.2, {
    front: WEST, low: -20.7, shop: wall(3, { storeys: 1, ground: "shop" }), dress: (side, long) => wall(side === SOUTH || side === WEST ? 0 : Math.round(long / 5)),
  });
  const a = P(l, n), b = P(l, s);
  kit.cornice([a, b], Z(-17.9), { high: 0.6, out: 0.4, skin: "sandstone", style: "dentil", closed: false });
  kit.fine(() => kit.bar(kit.onWall(a, b), 0, n - s, Z(-19.3), Z(-19.15), 0.12, "ashlar/sandstone"));
  kit.letters("PORTLAND CRACKER CO.", P(l, 426), P(l, 410.5), Z(-19), 0.7, { ink: "black", board: "cream", out: 0.06 });
}));

// Seattle Steam Candy Company. The name runs over the six windows of the upper floor.
register("denny-swale-candy", house((h) => {
  const { kit, Z, P, paint, trim, plain, guess, west, belt } = h, l = 193, s = 386.4, n = 408.9;
  const shop = kit.facade({ on: "clapboard", paint, trim, storeys: 1, first: Z(-20.2), bays: 3, ground: "shop", corners: true, foot: "boards" });
  block(h, [l, s, 224, n], -15, { front: WEST, low: -20.2, shop, dress: (side, long) => (side === WEST ? plain : guess(2, long, 4)) });
  for (const y of [407.2, 403.5, 399.8, 396.2, 392.4, 388.7]) west(l, y, -19.5, -17.6, 1.3);
  belt([l, n], [l, s], -20.35, -20, 0.16);
  belt([l, n], [l, s], -15.3, -14.95, 0.25);
  kit.letters("SEATTLE STEAM CANDY CO.", P(l, 406.6), P(l, 388.4), Z(-17), 1.45, { ink: "black", board: "white", out: 0.07 });
}));

// The Crescent Manufacturing Company. Its name is on the map, the letters on the course are ours.
register("denny-swale-crescent", house((h) => {
  const { kit, Z, P, paint, trim, plain, guess, west, belt } = h, l = 193.8, s = 353.5, n = 365.9;
  const shop = kit.facade({ on: "clapboard", paint, trim, storeys: 1, first: Z(-19), bays: 3, ground: "shop", corners: true, foot: "boards" });
  block(h, [l, s, 224.3, n], -14.9, { front: WEST, low: -19, shop, dress: (side, long) => (side === WEST ? plain : guess(2, long, 3.6)) });
  for (const y of [364.8, 362.7, 360.6, 358.6, 356.5, 354.5]) west(l, y, -17.8, -15.9, 0.95);
  belt([l, n], [l, s], -19.05, -18.95, 0.2);
  belt([l, n], [l, s], -18.25, -18.1, 0.14);
  belt([l, n], [l, s], -15.4, -14.85, 0.25);
  kit.letters("CRESCENT MFG. CO.", P(l, 364.4), P(l, 355), Z(-18.9), 0.6, { ink: "black", board: "white", out: 0.06 });
}));

// 1601 Seventh, white, under a hipped roof.
register("denny-swale-seventh-1601", house((h) => {
  const { kit, P, trim, plain, guess, part, west, north, belt } = h, l = 265.8, s = 448, n = 457.1;
  const main = part(l, s, 273.2, n, -17.1, -14.6, { roof: "hip", storeys: 2 });
  const low = part(l, n, 271.2, 460.5, -19.7, -19.1, { roof: "lean", up: "front", over: 0.2 });
  kit.body([main, low], { dress: (q) => (q.side === WEST || q.side === NORTH ? plain : guess(q.mass.storeys, q.long)) });
  for (const y of [455.1, 453, 449.8]) for (const [a, b] of [[-19.2, -17.6], [-21.8, -20]]) west(l, y, a, b, 0.8);
  north(n, 272.2, -19.2, -17.6, 0.8);
  belt([l, n], [l, s], -17.4, -17.1, 0.08);
  door(kit, P(l, 459), P(l, 457.1), { x: 1, w: 0.85, h: 2, trim, paint: "brown", light: 0.2 });
}));

// 1529 Eighth, the house with the round turret. Behind, a porch runs along the ground floor on
// a basement of light stone, which has an arched opening in the middle.
register("denny-swale-eighth-1529", house((h) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west, north, lean, posts, stack, belt } = h;
  const main = part(344.2, 402.9, 360.2, 412.7, -0.9, 3.9, { roof: "hip", storeys: 2 });
  const back = part(339.8, 403.2, 344.2, 412.8, -0.8, 2.1, { roof: "hip", storeys: 2, over: 0.4 });
  const right = part(347.8, 399.4, 358, 402.9, -0.9, 2.6, { ridge: "in", storeys: 2 });
  const left = part(347.6, 412.7, 358.1, 414.5, -0.9, 1.6, { ridge: "in", storeys: 2 });
  kit.body([main, back, right, left], { dress: (q) => (q.side === WEST ? plain : guess(2, q.long, 3.2)) });
  for (const y of [409.4, 405.1]) west(339.8, y, -2.6, -1.15, 0.8);
  for (const y of [411.4, 409, 406.6, 404.4]) west(339.8, y, -6.4, -4.8, 0.8);
  west(347.6, 413.6, -2.8, -1.4, 0.7);
  belt([339.8, 412.8], [339.8, 403.2], -3.4, -3.1, 0.08);
  // The porch on its basement.
  const o = 338, s = 403.4, n = 413.6, floor = -7.2, stone = kit.facade({ on: "ashlar", paint: "cream", trim: "cream", foot: "stone" });
  lean(o, s, 339.8, n, -4.3, -3.7, "right");
  kit.walls([P(339.8, n), P(o, n), P(o, s), P(339.8, s)], 0.02, stone, { open: true, from: Z(floor) - 0.02, foot: Z(-10.6) });
  kit.flat([P(o, s), P(339.8, s), P(339.8, n), P(o, n)], Z(floor), "deck/plank");
  kit.solid(X(o), Y(s), X(339.8), Y(n));
  posts([n - 0.1, 411.2, 408.6, 406, s + 0.1].map((y) => [o + 0.1, y]), floor, -4.3, 0.16);
  kit.fine(() => kit.rail(P(o + 0.1, n), P(o + 0.1, s), Z(floor), { high: 0.8, skin: trim }));
  const a = P(o, 411), b = P(o, 408.8), p = kit.onWall(a, b), arc = Array.from({ length: 9 }, (_, i) => [1.1 - 0.85 * Math.cos((Math.PI * i) / 8), Z(-9) + 0.85 * Math.sin((Math.PI * i) / 8)]);
  kit.plane([p(0.25, Z(-10.2), 0.04), p(1.95, Z(-10.2), 0.04), ...arc.reverse().map(([x, y]) => p(x, y, 0.04))], "plain/iron");
  kit.arch(a, b, { at: 1.1, foot: Z(-10.2), wide: 1.7, high: 2.05, thick: 0.3, skin: "ashlar/cream" });
  // The round turret at the corner on Eighth, of which CT has the cone.
  kit.turret({ at: P(358.8, 412.9), wide: 3.4, sides: 24, from: 0, high: Z(2.6), facade: guess(3, 3.4, 3.2), roof: "cone", rise: 4.6, trim });
  stack(346, 405.1, 0.8, 3.4);
}));

// 1603 Eighth: a white gable, a square upper room beside it, a porch, and a low addition.
register("denny-swale-eighth-1603", house((h) => {
  const { kit, Z, P, trim, plain, guess, part, west, lean, posts, deck } = h, l = 358.6;
  const main = part(l, 456.9, 367.6, 462.1, -1.4, 1.5, { ridge: "across", storeys: 2 });
  const side = part(l, 453.5, 367.6, 456.9, -1.9, -1.1, { roof: "lean", up: "back", storeys: 2, over: 0.25 });
  const low = part(358.3, 462.1, 367.6, 467.2, -5, -4.4, { roof: "lean", up: "front", over: 0.25 });
  kit.body([main, side, low], { dress: (q) => (q.side === WEST ? plain : guess(q.mass === low ? 1 : 2, q.long)) });
  // The upper room, which Koch draws as a square tower.
  const q = [P(l + 0.2, 454.6), P(l + 3.2, 454.6), P(l + 3.2, 457.6), P(l + 0.2, 457.6)];
  kit.walls(q, Z(1.1) - Z(-1.9), plain, { from: Z(-1.9), foot: 0 });
  kit.pyramid([(q[0][0] + q[1][0]) / 2, (q[0][1] + q[2][1]) / 2], 3, Z(1.1), 0.9, { over: 0.3, trim });
  west(l + 0.2, 456.2, -0.9, 0.35, 0.9);
  west(l, 459.6, -4.1, -2.3, 0.9);
  west(l, 460.8, -7.4, -5.4, 0.85);
  west(l, 459.2, -7.4, -5.4, 0.85);
  west(358.3, 464.7, -7.3, -5.6, 0.9);
  lean(l - 1.5, 453.5, l, 458, -4.7, -3.9, "right");
  deck(l - 1.5, 453.5, l, 458, -8.3);
  posts([453.6, 455.7, 457.9].map((y) => [l - 1.4, y]), -8.3, -4.7);
}));

// 1514 and 1518 Seventh, two houses of one builder, each the mirror of the other. A bay of two
// floors, a heavy white cornice with a small gable over the bay, and a porch at the side.
register("denny-swale-twin", house((h, record) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west, belt, lean, posts, deck } = h, first = record.at[1] > 362;
  const l = 301.55, y0 = record.at[1] - record.size[0] / 2, y1 = y0 + record.size[0], m = first ? 367.3 : 355.1, [p0, p1] = first ? [y0 - 0.2, m - 1.8] : [m + 1.8, y1 + 0.2], side = (p0 + p1) / 2;
  const main = part(l, y0, 313.6, y1, -4.8, -2, { roof: "hip", storeys: 2, over: 0.35 });
  const back = part(313.6, y0 + 1.8, 316.1, y0 + 4.6, -6, -5.4, { roof: "lean", up: "left", storeys: 2, over: 0.2 });
  kit.body([main, back], { dress: (s) => (s.side === WEST ? plain : guess(2, s.long, 3.5)) });
  const f = kit.facade({ on: "clapboard", paint: record.paint, trim, window: "cottage", first: 3.7, foot: "boards", lit: 0.3 });
  kit.bay(P(l, m), WEST, { wide: 3.4, out: 1, from: 0, high: Z(-5), facade: f, storeys: 2, rise: 0.3 });
  // White boards at the corners, a course between the floors and the cornice.
  for (const y of [y1, y0 + 0.55]) belt([l, y], [l, y - 0.55], -12.6, -5.1, 0.07);
  belt([l, y1], [l, y0], -9.35, -8.95, 0.1);
  kit.cornice([P(l, y1), P(l, y0)], Z(-5.1), { high: 1.1, out: 0.6, skin: trim, style: "bracket", closed: false });
  kit.wall(P(l - 0.75, m + 1.5), P(l - 0.75, m - 1.5), 0.1, plain, { from: Z(-4), foot: 0, gable: 1.1, relief: false });
  kit.gable([X(l - 0.75), Y(m - 1.5), X(l + 1.6), Y(m + 1.5)], Z(-3.9), 1.1, { along: "u", over: 0.12, trim });
  west(l, side, -8.2, -6.2, 0.9);
  lean(l - 1.5, p0, l, p1, -9.6, -9, "right");
  deck(l - 1.5, p0, l, p1, -12.6);
  posts([p0 + 0.1, p1 - 0.1].map((y) => [l - 1.4, y]), -12.6, -9.6, 0.15);
  door(kit, P(l, p1), P(l, p0), { x: (p1 - p0) / 2, y: 0.1, w: 0.95, h: 2.2, trim, paint: "brown", light: 0.4 });
}));

// 1522 Seventh: a white gable with two windows and a vent, over a porch on a boarded skirt.
register("denny-swale-seventh-1522", house((h) => {
  const { kit, Z, P, trim, plain, guess, part, west, lean, deck, posts } = h, l = 301.8;
  const main = part(l, 383.4, 313.9, 388.9, -6.4, -4, { ridge: "across", storeys: 1.5 });
  const right = part(306, 379.6, 313, 383.4, -6.6, -3.9, { ridge: "in", storeys: 1.5 });
  const left = part(306, 388.9, 312.5, 392.6, -6.6, -3.6, { ridge: "in", storeys: 1.5 });
  kit.body([main, right, left], { dress: (s) => (s.side === WEST && s.mass === main ? plain : guess(1.5, s.long)) });
  for (const y of [387.9, 385.7]) west(l, y, -8.2, -6.7, 0.75);
  west(l, 386.5, -5.7, -4.9, 0.35, { bars: [1, 1] });
  lean(l - 2, 381.2, l, 389.1, -9.8, -8.7, "right");
  deck(l - 2, 381.2, l, 389.1, -11.9);
  posts([389, 387, 385, 383.2, 381.3].map((y) => [l - 1.9, y]), -11.9, -9.8);
  kit.fine(() => kit.rail(P(l - 1.9, 385), P(l - 1.9, 381.3), Z(-11.9), { high: 0.8, skin: trim }));
  door(kit, P(l, 388.6), P(l, 386.6), { x: 1, y: 0.02, w: 0.85, h: 2, trim, paint: "brown", light: 0.3 });
  west(l, 384.8, -11.2, -9.9, 0.9);
}));

// 1530 Eighth, under a steep hipped roof. A bay of two floors at the right, a porch at the left.
register("denny-swale-eighth-1530", house((h) => {
  const { kit, Z, P, trim, plain, guess, part, west, belt, lean, deck, posts } = h, l = 403.2, b = 400.3;
  const main = part(l, 407.1, 420, 415.3, 1.6, 6.7, { roof: "hip", storeys: 2 });
  const bay = part(b, 405.7, 405, 410.3, 1.6, 4.1, { roof: "hip", storeys: 2 });
  const wing = part(410.7, 415.3, 414.7, 419.1, 1.4, 3.6, { ridge: "in", storeys: 2 });
  kit.body([main, bay, wing], { dress: (s) => (s.side === WEST ? plain : guess(2, s.long, 4)) });
  for (const y of [409.2, 408, 406.8]) { west(b, y, -1, 0.95, 0.85); west(b, y, -5, -2.7, 0.85); }
  west(l, 414, -0.9, 0.9, 0.9);
  west(l, 414.3, -4.9, -2.9, 0.9);
  for (const y of [410.3, 406.25]) belt([b, y], [b, y - 0.55], -6, 1.5, 0.07);
  belt([b, 410.3], [b, 405.7], -1.85, -1.4, 0.1);
  belt([b, 410.3], [b, 405.7], 1.25, 1.6, 0.1);
  belt([l, 415.3], [l, 410.3], 1.25, 1.6, 0.1);
  lean(401, 410.3, l, 416.3, -2.1, -1.6, "right");
  deck(401, 410.3, l, 416.3, -6.1);
  posts([416.2, 413.3, 410.5].map((y) => [401.1, y]), -6.1, -2.1, 0.2);
  door(kit, P(l, 413), P(l, 411), { x: 1, y: 0.02, w: 1, h: 2.3, trim, paint: "brown", light: 0.4 });
}));

// 602 and 604 Pike from Sixth: two parts under roofs of their own, with a dark recess between.
register("denny-swale-pike-602", house((h) => {
  const { kit, plain, guess, part, west } = h, l = 195.1, r = 206.8;
  const north = part(l, 334.4, r, 339.4, -12.6, -11, { roof: "hip", storeys: 2 });
  const south = part(l, 320.4, r, 332, -13, -10.6, { roof: "hip", storeys: 2 });
  const joint = part(l + 2.5, 332, r, 334.4, -13.2, -12.6, { roof: "lean", up: "right", storeys: 2, over: 0 });
  kit.body([north, south, joint], { dress: (s) => (s.side === WEST ? plain : guess(2, s.long, 3.4)) });
  dark(h, [l + 2.5, 334.4], [l + 2.5, 332], -18.1, -13.3);
  for (const y of [329.5, 325.5, 322.2]) { west(l, y, -14.7, -13.4, 0.85); west(l, y, -18.3, -16.4, 0.85); }
  west(l, 336.9, -14.7, -13.4, 0.85);
  west(l, 336.9, -17.6, -15.9, 0.85);
}));

// 701 to 711 Pike. The north side is dark. The end on Seventh is light, with two rows of
// windows over a course, and a blank wall with a painted sign below it, which cannot be read.
register("denny-swale-pike-701", house((h) => {
  const { kit, P, Z, trim, plain, guess, west, belt } = h, l = 290.6, r = 327.1, s = 277.1, n = 294.9;
  const pale = kit.facade({ on: "clapboard", paint: "cream", trim, corners: true, foot: "boards" });
  const shop = kit.facade({ on: "clapboard", paint: "cream", trim, storeys: 1, first: Z(-7.7), bays: 6, ground: "shop", corners: true, foot: "boards" });
  const rooms = kit.facade({ on: "clapboard", paint: "cream", trim, storeys: 2, first: 4.6, bays: 12, window: "cottage", corners: true, lit: 0.35 });
  block(h, [l, s, r, n], 1.5, { front: SOUTH, low: -7.7, shop, dress: (side, long) => (side === SOUTH ? rooms : side === WEST ? pale : side === NORTH ? plain : guess(3, long, 4.7)) });
  for (const y of [293.4, 291.8, 289.8, 286.9, 284, 279.6]) for (const [a, b] of [[-3.2, -1.6], [-7, -5]]) west(l, y, a, b, 0.9);
  belt([l, n], [l, s], -8.3, -7.7, 0.14);
  belt([l, n], [l, s], 0.1, 0.4, 0.12);
  belt([l, n], [l, s], 1.1, 1.55, 0.25);
  kit.box([...P(l - 0.06, 291.6), Z(-10.7)], [...P(l, 294.8), Z(-9.2)], "plain/white");
  for (const y of [283, 278.4]) belt([l, y + 0.2], [l, y - 0.2], -12, -8.3, 0.12);
}));

// The First Unitarian Church. A white gable on Seventh with a tall pointed window, a tower at
// the corner with an open belfry and a square spire, and a gabled porch before its door.
register("denny-swale-unitarian", house((h) => {
  const { kit, X, Y, Z, P, trim, plain, part, west, north, belt } = h, l = 296;
  const nave = part(l, 224, 326.5, 239, -3.3, 3.4, { ridge: "across" });
  const annex = part(318.5, 239, 326.5, 241, -4.4, -3.5, { roof: "lean", up: "front", over: 0.2 });
  kit.body([nave, annex], { dress: () => plain });
  west(l, 232.6, -6.4, -1, 3.2, { head: "pointed", bars: [4, 4] });
  belt([l, 234.8], [l, 228.8], 0.2, 0.5, 0.1);
  west(l, 236.8, -6.2, -4.1, 0.9, { head: "pointed" });
  for (const x of [300.5, 305, 309.5, 314]) north(239, x, -6.4, -4, 1.1, { head: "pointed" });
  const x = 296.8, y = 225.9, r = 2.8, ring = [P(x - r, y - r), P(x + r, y - r), P(x + r, y + r), P(x - r, y + r)];
  kit.walls(ring, Z(3.2), plain);
  kit.solid(X(x - r), Y(y - r), X(x + r), Y(y + r));
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4], p = kit.onWall(a, b);
    // The arched openings of the belfry, dark.
    const arc = Array.from({ length: 9 }, (_, k) => [r - 1.25 * Math.cos((Math.PI * k) / 8), Z(-2) + 1.15 * Math.sin((Math.PI * k) / 8)]);
    kit.plane([p(r - 1.25, Z(-2.5), 0.04), p(r + 1.25, Z(-2.5), 0.04), ...arc.reverse().map(([u, v]) => p(u, v, 0.04))], "plain/iron");
    kit.fine(() => {
      for (const [z0, z1] of [[1.1, 1.4], [-0.3, 0], [-3.3, -3]]) kit.bar(p, -0.08, 2 * r + 0.08, Z(z0), Z(z1), 0.12, "plain/" + trim);
      kit.bar(p, r - 0.06, r + 0.06, Z(-2.5), Z(-0.9), 0.1, "plain/" + trim);
    });
  });
  kit.pyramid(P(x, y), 2 * r, Z(3.2), 8.7, { over: 0.35, trim });
  // The porch before the door.
  const f = x - r, o = f - 1.7;
  kit.gable([X(o), Y(222.8), X(f), Y(226.6)], Z(-5.6), 1.6, { along: "u", over: 0.2, trim });
  kit.wall(P(o, 226.6), P(o, 222.8), 0.05, plain, { from: Z(-5.65), foot: 0, gable: 1.6, relief: false });
  for (const q of [222.9, 226.5]) kit.post(P(o + 0.1, q), Math.min(-0.2, kit.ground(...P(o, q)) - 0.2), Z(-5.6), 0.22, trim);
  door(kit, P(f, 226.4), P(f, 223), { x: 1.7, w: 1.6, h: 2.4, head: "pointed", trim, paint: "brown" });
}));
