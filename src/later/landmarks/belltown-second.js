// The houses on Second Street above and below Lenora as Watkins's plate 5226 shows them, photograph IA,
// taken from the brow of Denny Hill in 1882: the cottage with white pickets at Virginia, the house
// behind it, the white houses about Lenora and the long house at Third.
//
// Measured in IA with the camera of seattle/fits/fit_belltown.py: south sides, roofs, windows and
// chimneys. IA sees no north side, and what stands there is a guess. How far away a house stands comes
// from its foot on the ground and from the maps of 1884 and 1888.
//
// The frame is that of belltown-parts.js.
import { register } from "./index.js";
import { battens, courses, house, shingle } from "./belltown-parts.js";
import { door } from "./church-parts.js";

const old = "roof/weathered", pale = "boards/canvas";
// The rows of shingles on both slopes of a roof whose ridge runs west to east.
const shingled = (kit, Q, [W, S, E, N], eave, ridge, n, skin, over = 0.25) => {
  const m = (S + N) / 2;
  courses(kit, [Q(W - over, S - over, eave - 0.18), Q(E + over, S - over, eave - 0.18), Q(E + over, m, ridge), Q(W - over, m, ridge)], n, skin);
  courses(kit, [Q(E + over, N + over, eave - 0.18), Q(W - over, N + over, eave - 0.18), Q(W - over, m, ridge), Q(E + over, m, ridge)], n, skin);
};

// The cottage at Virginia: a long roof of pale shingles, a chimney with a tall pipe, one window to the
// south, and a kitchen with a dark recess before it.
register("cottage-virginia", house(({ kit, P, Q, Z, part, white, side, stick }) => {
  const [W, E, S, N, eave, ridge] = [113.2, 121, 134, 140.6, 2.35, 4.85], m = (S + N) / 2;
  kit.body([part(W, S, E, N, eave, ridge, { ridge: "across", over: 0.25, skin: old })], { facade: white });
  shingled(kit, Q, [W, S, E, N], eave, ridge, 14, old);
  const kitchen = part(E, 135.6, 124.6, 139.8, 2.0, 3.4, { ridge: "across", over: 0.25, skin: old });
  kit.body([kitchen], { facade: white });
  shingled(kit, Q, [E + 0.2, 135.6, 124.6, 139.8], 2.0, 3.4, 8, old, 0.2);
  side([W, S], [E, S], 5.95, 0.35, 0.85, 1.7, { bars: [2, 3] });
  const p = kit.onWall(P(E, 135.6), P(124.6, 135.6));
  kit.plane([p(0.1, Z(-0.9), 0.05), p(1.15, Z(-0.9), 0.05), p(1.15, Z(1.8), 0.05), p(0.1, Z(1.8), 0.05)], "plain/pile");
  side([E, 135.6], [124.6, 135.6], 2.25, 0.7, 0.75, 0.75, { bars: [2, 1] });
  side([W, N], [W, S], 1.8, 0.3, 0.85, 1.7);
  side([W, N], [W, S], 5.0, 0.3, 0.85, 1.7);
  door(kit, P(W, N), P(W, S), { x: 3.4, y: Z(-0.7), w: 0.9, h: 2.1, light: 0.1, trim: "white", paint: "brown" });
  kit.chimney(P(117.3, m), Z(3.6), Z(5.5), { wide: 0.45, deep: 0.45 });
  stick([117.05, m, 5.4], [117.05, m, 7.3], 0.2, "plain/tan");
  // Steps and a bench of boards along the south wall.
  kit.fine(() => {
    kit.box(Q(W - 1.1, 136.4, -1.5), Q(W, 137.8, -0.75), "boards/canvas", {});
    stick([W + 0.2, S - 0.5, -0.75], [E + 1.2, S - 0.5, -0.65], 0.35, "plain/tan", 0.06);
    for (const e of [W + 0.4, 116, 118.5, E + 1]) stick([e, S - 0.5, -1.6], [e, S - 0.5, -0.75], 0.09, "plain/tan");
  });
}));

register("closet-virginia", house(({ kit, P, Z, part, white }) => {
  kit.body([part(125.3, 142, 126.8, 143.6, 2.55, 2.95, { roof: "lean", up: "back", over: 0.12, skin: pale })], { facade: white });
  door(kit, P(125.3, 142), P(126.8, 142), { x: 0.62, y: Z(0.55), w: 0.6, h: 1.4, light: 0, trim: "white", paint: "black" });
}));

// Two white sheds side by side, a small one with a lean roof and a door, and a longer with a flat roof.
register("sheds-virginia", house(({ kit, P, Z, part, white }) => {
  kit.body([part(131.9, 126, 133.8, 128, 1.3, 2.5, { roof: "lean", up: "back", over: 0.08, skin: pale })], { facade: white });
  kit.body([part(133.8, 126.1, 136.8, 128.6, 2.15, 2.4, { roof: "lean", up: "back", over: 0.1, skin: pale })], { facade: white });
  door(kit, P(131.9, 126), P(133.8, 126), { x: 0.85, y: Z(-0.1), w: 0.65, h: 1.35, light: 0, trim: "white", paint: "black" });
  door(kit, P(133.8, 126.1), P(136.8, 126.1), { x: 1.8, y: Z(0.1), w: 0.3, h: 1.15, light: 0, trim: "white", paint: "black" });
}));

// The second house: a white gable to the south with two windows, whose roof runs lower to the east, and
// a shed of dark boards behind it.
register("cottage-second", house(({ kit, P, Q, Z, part, white, planks, side }) => {
  const [W, m, r, E, S, N, eave, ridge] = [109.8, 112.2, 114.6, 117.1, 183, 190.5, 3.4, 5.15];
  kit.body([part(W, S, r, N, eave, ridge, { ridge: "in", over: 0.25, skin: old })], { facade: white });
  kit.body([part(r, S, E, N, 2.75, 3.4, { roof: "lean", up: "left", over: 0.22, skin: old })], { facade: white });
  kit.body([part(E, 184.2, 121, N, 2.05, 2.95, { roof: "lean", up: "left", over: 0.2, skin: old })], { facade: planks });
  battens(kit, P(E, 184.2), P(121, 184.2), Z(0.1), Z(2), 0.3);
  courses(kit, [Q(W - 0.25, N + 0.25, eave - 0.2), Q(W - 0.25, S - 0.25, eave - 0.2), Q(m, S - 0.25, ridge), Q(m, N + 0.25, ridge)], 10, old);
  side([W, S], [r, S], 2.27, 1.3, 0.75, 1.3, { bars: [2, 2] });
  side([r, S], [E, S], 0.78, 1.28, 0.78, 1.35, { bars: [2, 2] });
  side([W, N], [W, S], 2.2, 1.2, 0.8, 1.35, { bars: [2, 2] });
  door(kit, P(W, N), P(W, S), { x: 4.6, y: Z(0.3), w: 0.85, h: 2, light: 0.1, trim: "white", paint: "brown" });
  kit.chimney(P(m, 189), Z(4.4), Z(6), { wide: 0.45, deep: 0.45 });
}));

// A narrow white shed as high as two storeys, and an open one beside it under a roof of new boards.
register("shed-tall-second", house(({ kit, P, Z, part, white, side }) => {
  kit.body([part(125.5, 211, 129, 215.5, 11.75, 12.7, { ridge: "in", over: 0.15, skin: pale })], { facade: white });
  side([125.5, 211], [129, 211], 1.55, 8.7, 0.7, 1.3, { trim: "weathered", bars: [2, 2] });
  door(kit, P(129, 211), P(129, 215.5), { x: 2.2, y: Z(7.45), w: 1, h: 2, light: 0, trim: "white", paint: "weathered" });
}));
register("shed-open-second", house(({ kit, P, Q, Z, part, planks, stick }) => {
  const [W, E, S, N, eave, ridge] = [129.3, 137.3, 212, 216.5, 10.75, 12.7];
  // Open to the south: a back and two sides of boards, and posts under the eave.
  kit.body([part(W, 215.2, E, N, 11.6, 12.4, { roof: "flat", over: 0, skin: pale })], { facade: planks });
  kit.quad(Q(W - 0.1, S - 0.3, eave), Q(E + 0.3, S - 0.3, eave), Q(E + 0.3, N + 0.1, ridge), Q(W - 0.1, N + 0.1, ridge), pale);
  kit.quad(Q(E + 0.3, S - 0.3, eave - 0.08), Q(W - 0.1, S - 0.3, eave - 0.08), Q(W - 0.1, N + 0.1, ridge - 0.08), Q(E + 0.3, N + 0.1, ridge - 0.08), "boards/weathered");
  stick([W - 0.1, S - 0.3, eave - 0.05], [E + 0.3, S - 0.3, eave - 0.05], 0.05, "plain/canvas", 0.12);
  for (const e of [W + 0.1, 131.6, 134.1, E - 0.1]) stick([e, S, 7.2], [e, S, eave], 0.14, "plain/weathered");
  battens(kit, P(W, 215.2), P(E, 215.2), Z(7.9), Z(11.6), 0.3);
}));

// The square white house south of Lenora: two storeys, a low roof with a chimney at its middle, and one
// column of windows on the side to the south.
register("house-second-2034", house(({ kit, P, Z, part, white, side }) => {
  const [W, E, S, N, eave, ridge] = [110.4, 119.8, 240.3, 248.6, 14.85, 17];
  kit.body([part(W, S, E, N, eave, ridge, { roof: "hip", over: 0.45, skin: shingle })], { facade: white });
  side([W, S], [E, S], 6.45, 12.2, 0.95, 1.75, { bars: [2, 2] });
  side([W, S], [E, S], 6.45, 9.35, 0.95, 1.75, { bars: [2, 2] });
  // The front to Second Street is a guess.
  for (const x of [1.6, 4.15, 6.7]) side([W, N], [W, S], x, 12.2, 0.95, 1.75, { bars: [2, 2] });
  for (const x of [1.6, 6.7]) side([W, N], [W, S], x, 9.35, 0.95, 1.75, { bars: [2, 2] });
  door(kit, P(W, N), P(W, S), { x: 4.15, y: Z(8.6), w: 1, h: 2.3, light: 0.2, trim: "white", paint: "brown" });
  kit.chimney(P(114.7, 244.4), Z(16.4), Z(18), { wide: 0.5, deep: 0.5 });
}));

// North of Lenora: one storey under a low roof with four sides, a door and three windows to the south.
register("house-second-2110", house(({ kit, P, Z, part, white, side }) => {
  const [W, E, S, N, eave, ridge] = [116.1, 128.1, 294, 302, 19.05, 21.35];
  kit.body([part(W, S, E, N, eave, ridge, { roof: "hip", over: 0.4, skin: shingle })], { facade: white });
  for (const e of [117.8, 122.75, 126.25]) side([W, S], [E, S], e - W, 16.25, 0.95, 2.05, { bars: [2, 2] });
  door(kit, P(W, S), P(E, S), { x: 120.2 - W, y: Z(15.35), w: 0.95, h: 2.9, light: 0.3, trim: "white", paint: "brown" });
  for (const x of [1.8, 6.2]) side([W, N], [W, S], x, 16.25, 0.95, 2.05, { bars: [2, 2] });
  kit.chimney(P(120.4, 298), Z(20.7), Z(22.1), { wide: 0.5, deep: 0.5 });
}));

register("hut-second-2110", house(({ kit, P, part, white, side }) => {
  kit.body([part(132.1, 300, 138.3, 304.5, 18.95, 19.3, { roof: "lean", up: "back", over: 0.15, skin: shingle })], { facade: white });
  side([132.1, 300], [138.3, 300], 3.2, 16.25, 0.8, 1.65, { trim: "weathered", bars: [2, 2] });
}));

// 2123 Third: a white gable to the south, low rooms on its west side, and a long wing to the east with a
// dark porch along it.
register("house-third-2123", house(({ kit, P, Q, Z, part, white, side, stick }) => {
  kit.body([part(153.8, 325, 159.7, 334, 19.75, 22.4, { ridge: "in", over: 0.3, skin: shingle })], { facade: white });
  kit.body([part(159.7, 327, 171, 333, 19.7, 22.25, { ridge: "across", over: 0.3, skin: shingle })], { facade: white });
  kit.body([part(150.6, 327, 153.8, 333, 18.7, 19.9, { roof: "lean", up: "right", over: 0.2, skin: old })], { facade: white });
  kit.body([part(147.8, 328, 150.6, 332.5, 18.2, 18.9, { roof: "lean", up: "right", over: 0.2, skin: old })], { facade: white });
  side([153.8, 325], [159.7, 325], 2.1, 18, 0.75, 1.35, { bars: [1, 2] });
  side([153.8, 325], [159.7, 325], 2.95, 18, 0.75, 1.35, { bars: [1, 2] });
  // The porch, dark under its roof.
  kit.body([part(159.7, 325, 171, 327, 18.7, 19.5, { roof: "lean", up: "back", over: 0.2, skin: old, open: true })], { facade: kit.facade({ on: "boards", paint: "pile", trim: "white", bays: 0, foot: "boards" }) });
  for (let e = 160.6; e < 171; e += 1.72) stick([e, 324.9, 14.4], [e, 324.9, 18.7], 0.13, "plain/white");
  side([159.7, 327], [171, 327], 1, 19.75, 0.6, 0.5, { bars: [2, 1] });
  for (const e of [163.8, 168.3]) kit.chimney(P(e, 330), Z(21.5), Z(23.2), { wide: 0.4, deep: 0.4 });
}));

// 2117 Third: a small house of two storeys with a roof of four sides and a dark shed beside it.
register("house-third-2117", house(({ kit, P, Z, part, white, planks, side }) => {
  const [W, E, S, N, eave, ridge] = [171, 179.5, 318, 325.5, 20.85, 23.2];
  kit.body([part(W, S, E, N, eave, ridge, { roof: "hip", over: 0.45, skin: shingle })], { facade: white });
  kit.body([part(E, 319.5, 181.4, 325, 17.6, 18.4, { roof: "lean", up: "left", over: 0.15, skin: old })], { facade: planks });
  for (const x of [3.1, 6.8]) side([W, S], [E, S], x, 18.55, 0.9, 1.75, { bars: [2, 2] });
  for (const x of [2.5, 4.7]) side([W, S], [E, S], x, 15, 0.9, 1.85, { bars: [2, 2] });
  door(kit, P(W, S), P(E, S), { x: 7, y: Z(14.2), w: 1, h: 2.7, light: 0.2, trim: "white", paint: "brown" });
  kit.chimney(P(175.2, 321.8), Z(22.7), Z(24.7), { wide: 0.6, deep: 0.6 });
}));
