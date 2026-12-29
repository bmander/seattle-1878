// Houses on both sides of Columbia Street between Third and Sixth avenues, late in 1890, as
// Warner & Randolph saw them from the Hinckley Block (photograph CX).
//
// Measured in CX, whose camera seattle/fits/fit_after_the_fire.py solves from forty corners of
// the Sanborn map of 1893: eaves, ridges, the shape of the roofs, and the windows and doors of
// the walls that face west and south, to about 0.3 m. The plan is that of the map. Guessed: the
// walls to the north and east, whatever a roof or a tree in front hides, and all colours. See
// docs/research/after-the-fire.md.
//
// Written in the metres of the scene and in elevations, as in valley-middle.js.
import { register } from "./index.js";
import { door } from "./church-parts.js";
import { house } from "./valley-middle.js";

const SHINGLE = "roof/shingle";
const lamp = { light: 0.3 };

// A bay of two or three sides that a wall to the south carries, from x0 to x1, floor by floor.
function southBay({ kit, X, Y, Z, trim, paint }, x0, x1, y, out, z0, z1, floors, roof = "flat") {
  const face = kit.facade({ on: "clapboard", paint, trim, window: "sash", first: (z1 - z0) / floors, lit: 0.3, foot: "boards" });
  kit.bay([X((x0 + x1) / 2), Y(y)], "front", { wide: x1 - x0, out, from: Z(z0), high: z1 - z0, storeys: floors, facade: face, roof, rise: 0.4, trim });
}

// ---- 414 and 416 Columbia. The white double house on its bank, with four windows over four
// to the west, two bays on Columbia, and a dark basement that the slope leaves open.
register("atf-columbia-414", house((h) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west, south, stack, belt, deck, posts, lean } = h;
  const e = 0.85, l = 25.8, r = 36.4, f = -401.1, b = -386.5, base = -5.9;
  const main = part(l, f, r, b, e, 4.45, { roof: "hip", storeys: 2, over: 0.55 });
  const back = part(27.2, b, 33.5, -383.8, -3.4, -2.6, { roof: "lean", up: "front", storeys: 1, over: 0.25 });
  kit.body([main, back], { dress: (s) => (s.side === "left" || s.side === "front" ? plain : guess(s.mass === main ? 2 : 1, s.long)) });
  // Below the first floor the walls are dark.
  for (const [p, q] of [[[l, b], [l, f]], [[l, f], [r, f]]]) kit.bar(kit.onWall(P(...p), P(...q)), 0, Math.hypot(q[0] - p[0], q[1] - p[1]), Math.min(Z(-11), kit.ground(X(l), Y(f)) - 0.3), Z(base), 0.04, "boards/barn", { ends: false });
  belt([l, b], [l, f], e - 0.45, e - 0.05, 0.05);
  belt([l, b], [l, f], base - 0.1, base + 0.12, 0.08);
  for (const y of [-387.7, -391.95, -395.4, -398.75]) west(l, y, -2.1, -0.4, 0.76);
  west(l, -387.7, -5.4, -3.5, 0.76);
  for (const y of [-391.34, -392.24, -394.85, -395.75]) west(l, y, -5.43, -3.6, 0.8);
  west(l, -398.7, -5.2, -3.55, 0.76);
  // The two bays, a storey on a storey, and the porch between them.
  southBay(h, l + 0.35, l + 3.35, f, 1.3, base, e - 0.1, 2);
  southBay(h, r - 3.35, r - 0.35, f, 1.3, base, e - 0.1, 2);
  const m0 = l + 3.5, m1 = r - 3.5;
  deck(m0, f - 1.7, m1, f, base);
  posts([[m0 + 0.1, f - 1.6], [m1 - 0.1, f - 1.6]], base, -3.2, 0.15);
  lean(m0, f - 1.8, m1, f, -3.25, -2.7, "back");
  for (const x of [-0.8, 0.8]) { door(kit, P(m0, f), P(m1, f), { x: (m1 - m0) / 2 + x, y: Z(base), w: 0.85, h: 2.1, ...lamp, trim, paint: "brown" }); south(f, (m0 + m1) / 2 + x, -2.1, -0.4, 0.8); }
  kit.fine(() => kit.steps([X((m0 + m1) / 2), Y(f - 1.7)], [0, -1], { wide: 1.8, top: Z(base), skin: "plank", rails: "white" }));
  stack(31, -396.9, 3.2, 4.9, { skin: "brick/brick" });
  stack(31, -398.2, 2.4, 4.4, { skin: "brick/brick" });
}));

// ---- The Fifth Avenue House, 819 Fifth. Three hipped blocks round a small court, in which
// a gallery of two floors runs along the wall of the middle one.
register("atf-fifth-819", house(({ kit, X, Y, Z, P, trim, plain, guess, part, west, south, stack, lean, deck, posts, belt }) => {
  const e = 5.1, f = -1.4;
  const main = part(57.6, -355.4, 66.9, -335, e, 8.1, { roof: "hip", storeys: 2, over: 0.5 });
  const wing = part(51.3, -347.1, 57.6, -336.2, e, 7.5, { roof: "none", storeys: 2 });
  const low = part(54, -355.4, 57.6, -349.8, e, 7.9, { roof: "none", storeys: 2 });
  kit.body([main, wing, low], { dress: (s) => (s.side === "left" || s.side === "front" ? plain : guess(2, s.long)) });
  kit.hip([X(51.3), Y(-347.1), X(62.5), Y(-336.2)], Z(e), 2.65, { over: 0.5, trim, skin: SHINGLE });
  kit.hip([X(54), Y(-355.4), X(63.5), Y(-349.8)], Z(e), 2.7, { over: 0.5, trim, skin: SHINGLE });
  for (const y of [-337.8, -339.9, -343.3]) { west(51.3, y, 2.62, 4.4, 0.95); west(51.3, y, -0.4, 1.4, 0.95); }
  west(54, -351.2, 2.63, 4.46, 0.95); west(54, -351.2, -0.41, 1.41, 0.95);
  for (const x of [55.6, 58.4, 61.2, 64.2]) { south(-355.4, x, 2.25, 4.15, 0.9); south(-355.4, x, -0.4, 1.5, 0.9); }
  west(57.6, -347.9, 2.73, 4.45, 0.85); west(57.6, -347.9, -0.23, 1.49, 0.85);
  belt([57.6, -347.1], [57.6, -349.8], 2, 2.2, 0.1);
  // The kitchen at the foot of the court.
  deck(54.2, -349.8, 57.6, -347.1, f + 0.05);
  posts([[54.35, -349.6], [54.35, -347.3]], f, e - 0.1, 0.14);
  kit.fine(() => { for (const z of [f, 2]) kit.rail(P(54.3, -347.1), P(54.3, -349.8), Z(z), { high: 0.85, skin: trim }); });
  kit.flat([P(54.2, -349.8), P(57.6, -349.8), P(57.6, -347.1), P(54.2, -347.1)], Z(2), "deck/plank");
  // The front on Fifth has a stair and a small porch.
  door(kit, P(66.9, -355.4), P(66.9, -335), { x: 10.2, y: Z(f + 0.05), w: 1.1, h: 2.2, ...lamp, trim, paint: "brown" });
  lean(66.9, -346.7, 68.4, -343.7, 1.3, 1.8, "left");
  posts([[68.3, -346.5], [68.3, -343.9]], f, 1.35, 0.14);
  deck(66.9, -346.7, 68.4, -343.7, f + 0.02);
  stack(57.8, -342, 6.4, 8.3); stack(62, -348.6, 6.8, 8.7); stack(59, -352.8, 7.2, 8.7);
}));

// ---- 417 Marion. Two storeys under a hip, white, with a kitchen in front of its south end
// under a hipped roof of its own.
register("atf-marion-417", house(({ kit, X, Y, Z, P, trim, plain, guess, part, west, south, stack, belt, posts, deck, shade }) => {
  const e = 0.75, l = 29.6, r = 37.4, f = -344.5, b = -336;
  const main = part(l, f, r, b, e, 3.0, { roof: "hip", storeys: 2, over: 0.55 });
  const low = part(30.6, -350.2, 36.6, f, -2.35, -0.75, { roof: "hip", storeys: 1, over: 0.45 });
  const shed = part(31.2, -353.4, 35.2, -350.2, -3.6, -2.9, { roof: "lean", up: "back", storeys: 1, over: 0.2 });
  kit.body([main, low, shed], { dress: (s) => (s.side === "left" || s.side === "front" ? plain : guess(s.mass === main ? 2 : 1, s.long)) });
  belt([l, b], [l, f], e - 0.4, e - 0.05, 0.05);
  west(l, -340.3, -1.75, 0.05, 0.85);
  west(l, -337.6, -3.65, -1.95, 0.8);
  west(l, -341.15, -4.5, -3.2, 0.85); west(l, -342.1, -4.5, -3.2, 0.85);
  south(f, 35.6, -1.75, 0.05, 0.8);
  // The side of the kitchen is a porch, dark behind its posts.
  shade(-350.2, 30.7, 36.5, -4.4, -2.6);
  posts([[30.5, f - 0.2], [30.5, -347.2], [30.5, -350.1]], -5.6, -2.4, 0.14);
  door(kit, P(30.6, f), P(30.6, -350.2), { x: 1.4, y: Z(-5.4), w: 0.85, h: 2.05, ...lamp, trim, paint: "brown" });
  west(30.6, -348.6, -4.6, -3.2, 0.8);
  west(31.2, -351.9, -5.2, -4.2, 0.7);
  south(-353.4, 33.2, -5.2, -4.2, 0.7);
  stack(33.5, -340.3, 2.4, 3.9);
}));

// ---- 815 and 811 Fifth. Two small houses of one pattern, each with its gable down the hill
// and a little room with a flat roof before the left half of it.
const cottage = (y0, y1, tone) => house(({ kit, Y, Z, P, trim, plain, guess, part, west, south, stack }) => {
  const e = 2.05, x = 54.2, mid = (y0 + y1) / 2;
  const main = part(x, y0, 65.2, y1, e, 4.15, { ridge: "across", storeys: 1, over: 0.35 });
  const nook = part(x - 1.7, y1 - 3.5, x, y1 - 0.1, 0.95, 1.4, { roof: "lean", up: "right", storeys: 1, over: 0.25 });
  kit.body([main, nook], { dress: (s) => (s.side === "left" || s.side === "front" ? plain : guess(1, s.long, 2.9)) });
  west(x, y0 + 1.75, -0.35, 1.25, 0.8);
  for (const d of [0.85, 1.75, 2.65]) west(x - 1.7, y1 - d, -0.35, 0.6, 0.62);
  for (const q of [57, 61.5]) south(y0, q, -0.35, 1.2, 0.8);
  // Under the houses the hill falls away, so there is a low door to a cellar.
  door(kit, P(x, y1), P(x, y0), { x: 5.2, y: Z(-3.4), w: 0.8, h: 1.7, light: 0, trim, paint: "brown" });
  door(kit, P(65.2, y0), P(65.2, y1), { x: 2, y: Z(-1.15), w: 0.9, h: 2.1, ...lamp, trim, paint: tone });
  stack(60.5, mid + 0.4, 3.6, 5.0);
});
register("atf-fifth-815", cottage(-365.35, -358.25, "brown"));
register("atf-fifth-811", cottage(-374.85, -367.75, "bottle"));

// ---- 321 and 323 Marion. The large white house of two flats with a low hip.
register("atf-marion-321", house(({ kit, Z, P, trim, plain, guess, part, west, south, stack, belt }) => {
  const e = -8.45, l = -43.9, r = -31.8, f = -348.55, b = -333.8;
  const main = part(l, f, r, b, e, -5.1, { roof: "hip", storeys: 2, over: 0.7 });
  kit.body([main], { dress: (s) => (s.side === "left" || s.side === "front" ? plain : guess(2, s.long, 3.3)) });
  belt([l, b], [l, f], e - 0.42, e - 0.05, 0.05); belt([l, f], [r, f], e - 0.42, e - 0.05, 0.05);
  for (const y of [-335.8, -339.7, -342.75, -344.8, -347.05]) west(l, y, -10.66, -8.98, 0.76);
  west(l, -347, -13.75, -11.9, 0.76); west(l, -342.75, -13.5, -11.75, 0.75); west(l, -343.55, -13.5, -11.75, 0.75); west(l, -337.5, -13.6, -11.8, 0.76);
  for (const x of [-41, -39.2, -36.2, -34]) south(f, x, -10.9, -9, 0.75);
  for (const x of [-41, -36.4]) south(f, x, -13.7, -11.9, 0.75);
  door(kit, P(l, f), P(r, f), { x: 9.6, y: Z(-14.55), w: 0.85, h: 2.05, ...lamp, trim, paint: "brown" });
  stack(-38, -339.2, -5.8, -4, { skin: "plain/canvas" }); stack(-38, -344.4, -5.8, -3.8, { skin: "plain/canvas" }); stack(-35.4, -346.4, -6.6, -4.6, { skin: "plain/canvas" });
}));

// ---- 815 Fourth. Two gables one behind the other, the lower one of pale boards.
register("atf-fourth-815", house(({ kit, Z, P, trim, plain, guess, part, west, south, stack, belt }) => {
  const back = part(-43.4, -357.0, -35, -350.1, -11.5, -8.75, { ridge: "across", storeys: 1.5, over: 0.45 });
  const front = part(-46.6, -356.5, -43.4, -349.7, -12.75, -10.05, { ridge: "across", storeys: 1, over: 0.45 });
  kit.body([back, front], { dress: (s) => (s.side === "left" || s.side === "front" ? plain : guess(1.5, s.long, 2.9)) });
  belt([-46.6, -349.7], [-46.6, -356.5], -12.9, -12.65, 0.08);
  west(-43.4, -355.4, -10.9, -9.9, 0.55);
  for (const y of [-351.4, -354.6]) west(-46.6, y, -14.8, -13.2, 0.8);
  south(-357, -39.5, -14.4, -12.8, 0.8);
  door(kit, P(-35, -357), P(-35, -350.1), { x: 3.4, y: Z(-14.9), w: 0.9, h: 2.1, ...lamp, trim, paint: "brown" });
  stack(-39, -353.6, -9.3, -7.8);
}));

// ---- 817 Fourth. The square house of 1880 has a new roof across it, a gable with an arched
// window down the hill, and before that a flat-topped piece of two storeys.
register("atf-fourth-817", house(({ kit, X, Y, Z, P, trim, plain, guess, part, west, south, stack, belt }) => {
  const l = -42.2, r = -33.8, f = -368.6, b = -358.2, e = -9.6, x = -47.6;
  const main = part(l, f, r, b, e, -7.2, { ridge: "in", storeys: 2, over: 0.4 });
  const gable = part(l - 0.6, -365.9, -38, -361.4, -9.1, -6.75, { ridge: "across", storeys: 2, over: 0.4 });
  const box = part(x, -366.8, l - 0.6, -360.4, -9.35, -9.2, { roof: "flat", storeys: 2 });
  kit.body([main, gable, box], { dress: (s) => (s.side === "left" || s.side === "front" ? plain : guess(2, s.long)) });
  kit.cornice([P(x, -360.4), P(x, -366.8), P(l - 0.6, -366.8)], Z(-9.45), { high: 0.25, out: 0.25, skin: trim, style: "plain", closed: false });
  west(l - 0.6, -363.65, -8.95, -7.5, 0.95, { head: "round", bars: [2, 2], ring: 0.2 });
  west(x, -361.9, -11.9, -10.2, 0.72); west(x, -365.4, -11.3, -10.1, 0.72); west(x, -362, -14.9, -13.3, 0.72); west(x, -365.3, -14.9, -13.3, 0.72);
  south(-366.8, -45.9, -11.8, -10.3, 0.6); south(-366.8, -44, -11.8, -10.3, 0.6);
  south(f, -40.6, -11.9, -10.2, 0.8); south(f, -36, -11.9, -10.2, 0.8); south(f, -38, -14.8, -13.1, 0.8);
  door(kit, P(r, f), P(r, b), { x: 5, y: Z(-15.1), w: 0.9, h: 2.1, ...lamp, trim, paint: "brown" });
  stack(-39.9, -366.5, -8.6, -6.9);
}));

// ---- 802 Third, the old veranda house, without its veranda. The end that CX shows is white,
// with a gable to the south. A low piece with a dark flat roof joins it to the Eureka House.
register("atf-third-802", house(({ kit, Z, P, trim, plain, guess, part, west, south, stack, belt, posts }) => {
  const l = -107, r = -99.8, f = -398.9, b = -389.2;
  const main = part(l, f, r, b, -19.55, -16.65, { ridge: "in", storeys: 1.5, over: 0.4 });
  const low = part(-97.6, -404.1, -90.2, -397.6, -19.95, -19.3, { roof: "lean", up: "right", storeys: 1, over: 0.3 });
  const link = part(r, -397.6, -90.2, -391.5, -20.1, -19.4, { roof: "lean", up: "right", storeys: 1, over: 0.2 });
  kit.body([main, low, link], { dress: (s) => (s.side === "left" || s.side === "front" ? plain : guess(1, s.long, 2.9)) });
  west(l, -397.55, -23.3, -21.4, 0.94); west(l, -393.9, -23.3, -21.4, 0.94); west(l, -391.2, -23.3, -21.4, 0.94);
  south(f, -104.8, -23.2, -21.5, 0.8); south(f, -103.4, -19.6, -18.3, 0.75);
  west(-97.6, -401.8, -23.2, -21.6, 0.76);
  door(kit, P(-97.6, -404.1), P(-90.2, -404.1), { x: 2.5, y: Z(-23.8), w: 0.9, h: 2.1, ...lamp, trim, paint: "brown" });
  stack(-103.4, -391.8, -17.2, -15.6);
  kit.fine(() => kit.cylinder(P(-94.5, -402), Z(-19.6), Z(-16.9), 0.12, 0.12, { sides: 8, skin: "plain/iron" }));
}));

// ---- Stables and sheds in the yard between Third and Fourth, of upright boards with battens.
const barn = (list) => house(({ kit, X, Y, Z, P, part }) => {
  const wood = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" });
  const all = list.map(([x0, y0, x1, y1, e, top, ridge]) => part(x0, y0, x1, y1, e, top, { ridge, storeys: 1, over: 0.4, trim: "weathered" }));
  kit.body(all, { dress: () => wood });
  list.forEach(([x0, y0, x1, y1, e, top, , panes = [], gate]) => {
    for (const [y, sill, head, w] of panes) {
      const p = kit.onWall(P(x0, y + w / 2), P(x0, y - w / 2)), t = "plain/weathered";
      kit.bar(p, 0, w, Z(sill), Z(head), 0.05, "plain/black");
      kit.fine(() => { for (const x of [-0.08, w / 3 - 0.02, (2 * w) / 3 - 0.02, w]) kit.bar(p, x, x + 0.05, Z(sill), Z(head), 0.08, t); kit.bar(p, -0.08, w + 0.08, Z(head), Z(head) + 0.08, 0.1, t); kit.bar(p, -0.08, w + 0.08, Z(sill) - 0.08, Z(sill), 0.1, t); });
    }
    if (gate) kit.bar(kit.onWall(P(x0, y1), P(x0, y0)), ...gate, 0, 2.5, 0.05, "boards/barn");
    // The battens of the gable to the west.
    kit.fine(() => {
      const p = kit.onWall(P(x0, y1), P(x0, y0)), wide = y1 - y0;
      for (let x = 0.3; x < wide; x += 0.42) kit.bar(p, x, x + 0.06, 0, Z(ridgeLine(x, wide, e, top)) - 0.05, 0.035, "plain/canvas", { top: false, under: false });
    });
  });
});
const ridgeLine = (x, wide, e, top) => e + (top - e) * (1 - Math.abs((2 * x) / wide - 1));
register("atf-shed-third", barn([[-80, -368.7, -73.9, -363, -15.75, -13.1, "across", [[-365.65, -15.6, -14.9, 0.8]], [3.4, 5.2]]]));
register("atf-stable-third", barn([
  [-83.8, -381.4, -74.2, -372.7, -15.95, -13.15, "across", [[-375.8, -16, -14.8, 0.7], [-377.3, -16, -15, 0.75]], [1.6, 4.4]],
  [-80, -372.7, -74.4, -368.7, -15.3, -13.75, "across", [[-370.9, -15.65, -15, 0.7]]],
]));

// ---- The Colman house at Fourth and Columbia. Italianate, dark, in three parts to the west:
// a wing with a low hip, the entrance tower with iron cresting, and a bay of two floors.
register("atf-colman-house", house((h) => {
  const { kit, X, Y, Z, P, trim, paint, plain, guess, part, west, south, north, stack, belt, deck, posts, lean } = h;
  const e = 0.95, f = -8.6, mid = -4.0, b = -438.9;
  const main = part(5.6, -450.2, 18.8, b, e, 2.7, { roof: "hip", storeys: 2, over: 0.75 });
  const rear = part(18.8, -450.1, 24.8, -440.8, e, 2.4, { roof: "hip", storeys: 2, over: 0.7 });
  const bay = part(4.4, -453.4, 14.6, -448.3, e, 2.5, { roof: "hip", storeys: 2, over: 0.75 });
  kit.body([main, rear, bay], { dress: (s) => (s.side === "left" || s.side === "front" ? plain : guess(2, s.long, 3)) });
  // The tower stands before the wall, square, with paired round-headed windows on top.
  const t = part(4.0, -448.1, 8, -444.2, 5.45, 6.5, { roof: "none", storeys: 3 });
  kit.body([t], { dress: () => plain });
  kit.hip([X(4), Y(-448.1), X(8), Y(-444.2)], Z(5.5), 1.0, { over: 0.75, trim, skin: "tinroof/tin", deck: 0.55 });
  const top = [[4.95, -447.15], [7.05, -447.15], [7.05, -445.15], [4.95, -445.15]].map((p) => P(...p));
  kit.fine(() => top.forEach((p, i) => { const q = top[(i + 1) % 4]; kit.screen([...p, Z(6.45)], [...q, Z(6.45)], 0.85, "cresting", "iron"); }));
  for (const [y] of [[-445.6], [-446.45]]) west(4, y, 2.4, 4.65, 0.42, { head: "round", bars: [1, 2] });
  for (const x of [5.6, 6.5]) { south(-448.1, x, 2.4, 4.65, 0.42, { head: "round", bars: [1, 2] }); north(-444.2, x, 2.4, 4.65, 0.42, { head: "round", bars: [1, 2] }); }
  const square = [[4, -448.1], [8, -448.1], [8, -444.2], [4, -444.2]];
  square.forEach((p, i) => { const q = square[(i + 1) % 4]; belt(p, q, 1.25, 1.5, 0.12); belt(p, q, 4.95, 5.4, 0.08); });
  // Window of the tower on the second floor, under a pediment, and the front door below it.
  west(4, -446.05, -3.4, -0.95, 0.95, { bars: [1, 2] });
  kit.fine(() => kit.pediment(P(4, -445.3), P(4, -446.8), Z(-0.75), 0.5, { out: 0.22, skin: trim }));
  door(kit, P(4, -444.2), P(4, -448.1), { x: 1.95, y: Z(f), w: 1.2, h: 2.5, ...lamp, trim, paint: "brown" });
  // The wing: windows narrow and tall, two and two.
  for (const y of [-440.4, -443]) { west(5.6, y, -3.35, -0.85, 0.85, { bars: [1, 2] }); west(5.6, y, -7.4, -4.9, 0.85, { bars: [1, 2] }); }
  for (const x of [8.5, 11.5, 15]) { north(b, x, -3.35, -0.85, 0.85, { bars: [1, 2] }); north(b, x, -7.4, -4.9, 0.85, { bars: [1, 2] }); }
  // The bay with three windows side by side on each floor.
  for (const y of [-449.45, -450.45, -451.45]) { west(4.4, y, -3.47, -1.03, 0.62, { bars: [1, 2] }); west(4.4, y, -7, -5.15, 0.62, { bars: [1, 2] }); }
  for (const x of [6, 9.5, 12.6]) { south(-453.4, x, -3.4, -1, 0.85, { bars: [1, 2] }); south(-453.4, x, -7.3, -4.9, 0.85, { bars: [1, 2] }); }
  for (const [p, q] of [[[5.6, b], [5.6, -444.2]], [[4.4, -448.3], [4.4, -453.4]], [[4.4, -453.4], [14.6, -453.4]], [[18.8, b], [5.6, b]]]) {
    belt(p, q, mid - 0.25, mid + 0.1, 0.14); belt(p, q, 0.1, 0.35, 0.07);
    // Pairs of brackets under the eave.
    kit.fine(() => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), w = kit.onWall(P(...p), P(...q));
      for (let x = 0.25; x < l; x += 0.95) kit.bar(w, x, x + 0.14, Z(e) - 0.6, Z(e), 0.5, "plain/" + trim);
    });
  }
  // The veranda turns the north west corner.
  const v = [2.5, -444, 5.6, -437.1], w = [5.6, -438.9, 12.5, -437.1];
  deck(...v, f); deck(...w, f);
  lean(2.4, -444.1, 5.6, -437, -5.2, -4.55, "right"); lean(5.6, b, 12.6, -437, -5.2, -4.55, "front");
  const row = [[2.6, -443.9], [2.6, -441.7], [2.6, -439.4], [2.6, -437.2], [5, -437.2], [7.5, -437.2], [10, -437.2], [12.4, -437.2]];
  posts(row, f, -5.2, 0.17);
  kit.fine(() => row.slice(1).forEach((p, i) => { kit.rail(P(...row[i]), P(...p), Z(f), { high: 0.85, skin: trim, pattern: "spindles" }); kit.arch(P(...row[i]), P(...p), { at: Math.hypot(p[0] - row[i][0], p[1] - row[i][1]) / 2, foot: Z(-6.2), wide: 1.9, high: 0.95, thick: 0.14, out: 0.04, skin: "plain/" + trim, sides: 8 }); }));
  kit.fine(() => kit.steps([X(4), Y(-446.1)], [-1, 0], { wide: 2.2, top: Z(f), skin: "plank", rails: "tan" }));
  stack(11.5, -441.2, 1.8, 4.4); stack(16, -447.5, 1.8, 4.2); stack(9.5, -451, 1.8, 4.2);
}));

// ---- 722 Fifth. Italianate, pale with dark trim: a porch and a balcony on the left, a bay of
// two floors with three windows on the right, and a second bay to the south.
register("atf-fifth-722", house((h) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west, south, stack, belt, deck, posts } = h;
  const e = 12.7, f = 5.1, l = 95.6, y0 = -438.9, y1 = -430.7;
  const main = part(l, y0, 111, y1, e, 15.4, { roof: "hip", storeys: 2, over: 0.75 });
  kit.body([main], { dress: (s) => (s.side === "left" ? plain : guess(2, s.long, 3.2)) });
  const face = kit.facade({ on: "clapboard", paint: h.paint, trim, window: "tall", first: 3.7, lit: 0.3 });
  kit.bay([X(l), Y(-437.2)], "left", { wide: 3.4, out: 0.95, from: Z(f), high: e - f - 0.25, storeys: 2, facade: face, roof: "flat" });
  kit.bay([X(102.5), Y(y0)], "front", { wide: 2.8, out: 0.9, from: Z(f), high: e - f - 0.25, storeys: 2, facade: face, roof: "flat" });
  west(l, -433, 9.9, 12.15, 1.05, { bars: [1, 2] }); west(l, -431.4, 9.9, 12.1, 0.5, { bars: [1, 2] });
  door(kit, P(l, y1), P(l, y0), { x: 2.2, y: Z(f), w: 1.1, h: 2.5, ...lamp, trim, paint: "brown" });
  // The porch, with the balcony on it.
  deck(l - 1.9, -434.9, l, -430.3, f);
  kit.box([X(l - 2), Y(-435), Z(8.9)], [X(l), Y(-430.2), Z(9.35)], "plain/" + trim, { under: true });
  posts([[l - 1.75, -434.75], [l - 1.75, -432.8], [l - 1.75, -430.45]], f, 8.9, 0.17);
  kit.fine(() => {
    kit.rail(P(l - 1.8, -430.3), P(l - 1.8, -432.8), Z(f), { high: 0.8, skin: trim, pattern: "spindles" });
    kit.rail(P(l - 1.9, -430.3), P(l - 1.9, -434.9), Z(9.35), { high: 0.45, skin: trim, pattern: "spindles" });
    kit.steps([X(l - 1.9), Y(-433.8)], [-1, 0], { wide: 1.6, top: Z(f), skin: "plank", rails: "brown" });
    for (const [p, q] of [[[l, y1], [l, y0]], [[l, y0], [111, y0]]]) {
      const s = kit.onWall(P(...p), P(...q)), n = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (let x = 0.2; x < n; x += 0.8) kit.bar(s, x, x + 0.13, Z(e) - 0.55, Z(e), 0.5, "plain/" + trim);
    }
  });
  belt([l, y1], [l, y0], e - 0.75, e - 0.6, 0.08);
  belt([l, y1], [l, -434.9], 9.1, 9.35, 0.1);
  stack(103.5, -435.5, 15, 16.4); stack(101, -433.6, 14.6, 16);
}));

// ---- The shop below Fifth on the south side of Columbia, whose white front ends in a
// cornice.
register("atf-columbia-409", house(({ kit, Z, P, X, Y, trim, plain, guess, part, west, south, north }) => {
  const l = 24.3, r = 38.9, b = -426, f = -433.4;
  const front = part(l, f, l + 7, b, -2.3, -2.2, { roof: "flat", storeys: 1 });
  const back = part(l + 7, f, r, b, -3.4, -2.2, { ridge: "across", storeys: 1, over: 0.3 });
  kit.body([front, back], { dress: (s) => (s.side === "left" ? plain : guess(1, s.long, 3)) });
  kit.cornice([P(l + 7, b), P(l, b), P(l, f), P(l + 7, f)], Z(-2.4), { high: 0.3, out: 0.3, skin: trim, style: "plain", closed: false });
  west(l, -427.6, -4.9, -3.6, 0.8);
  door(kit, P(l + 7, b), P(l, b), { x: 3, y: 0, w: 1, h: 2.1, ...lamp, trim, paint: "brown" });
}));

// ---- 311 Columbia, behind the Shorey Block. Only the west side of its roof and the porch
// under it can be seen: a steep dark roof, then the pale roof of the porch and its shade.
register("atf-columbia-311", house(({ kit, X, Y, Z, P, trim, plain, guess, part, west, stack, lean, deck, posts, shade }) => {
  const l = -86.25, r = -78.75, f = -441.1, b = -428.15, e = -21.15, base = -23.75;
  const main = part(l, f, r, b, e, -17.75, { roof: "gable", ridge: "in", storeys: 1, over: 0.45 });
  kit.body([main], { dress: (s) => (s.side === "left" ? plain : guess(s.side === "right" ? 1 : 2, s.long)) });
  for (const y of [-431.5, -435.5, -439]) west(l, y, -23.1, -21.6, 0.85);
  door(kit, P(l, b), P(l, f), { x: 9.3, y: Z(base), w: 0.9, h: 2.05, ...lamp, trim, paint: "brown" });
  deck(l - 1.8, f + 0.3, l, -433.2, base);
  lean(l - 2, f + 0.2, l, -433.1, -22.35, -21.55, "right", { skin: "roof/canvas" });
  posts([f + 0.45, -438.7, -436, -433.4].map((y) => [l - 1.7, y]), base, -22.35);
  stack(-81.6, -432.5, -19.5, -16.9);
}));

// ---- Bonney & Stewart, undertakers, 716 Third. Of the shop only the board over its front
// shows, above the wall of the Boston Block; the first line and the first word of the second
// are nearly lost. The front under it is a guess.
register("atf-third-716", house(({ kit, X, Y, Z, P, plain, guess, part, west }) => {
  const l = -107.1, r = -90.7, f = -443.7, b = -435.7, top = -24.75;
  const main = part(l, f, r, b, -25.4, -24.9, { roof: "none", storeys: 1 });
  kit.body([main], { dress: (s) => (s.side === "left" ? plain : guess(1, s.long)) });
  kit.flat([P(l, f), P(r, f), P(r, b), P(l, b)], Z(-25.4), "tarroof/tar");
  kit.wall(P(l, b), P(l, f), Z(top) - Z(-25.4), plain, { from: Z(-25.4), foot: 0, relief: false });
  for (const y of [-437.4, -442]) west(l, y, -28.4, -26.2, 2.3, { bars: [2, 1], lit: 0.5 });
  door(kit, P(l, b), P(l, f), { x: 4, y: Z(-29.1), w: 1.1, h: 2.5, ...lamp, trim: "white", paint: "brown" });
  const p = P(l, -439.75), q = P(l, -443.65), sign = { ink: "white", board: "black" };
  kit.box([X(l) - 0.12, Y(-443.75), Z(top)], [X(l), Y(-439.65), Z(-23.6)], "plain/black", { under: true });
  kit.letters("BONNEY & STEWART", p, q, Z(-23.98), 0.3, { ...sign, out: 0.16 });
  kit.letters("O. C. SHOREY & CO.", P(l, -440.5), q, Z(-24.31), 0.3, { ...sign, out: 0.16 });
  kit.letters("UNDERTAKERS.", p, q, Z(-24.7), 0.36, { ...sign, out: 0.16 });
}));

// ---- The big tents along Second Avenue in the summer of 1889. Photograph CV gives each its
// ground: a gable to the west, the long side to the south, and a floor of planks level with
// Second, on posts and braces where the lot falls away. Canvas on a frame, with a low wall.
register("atf-tent", (kit, given) => {
  const record = given.was?.id ? given.was : given, [long, wide] = record.size, u = long / 2, v = wide / 2, wall = record.wall, ridge = wall + record.rise;
  const canvas = "plain/white", frame = "plain/plank";
  const sheet = (...q) => { kit.plane(q, canvas); kit.plane([...q].reverse(), canvas); };
  kit.box([-u - 0.2, -v - 0.2, -0.18], [u + 0.2, v + 0.2, 0], "deck/plank", { under: true });
  const n = Math.max(2, Math.round(long / 3.2));
  for (const y of [-v, 0, v]) for (let i = 0; i <= n; i++) {
    const x = -u + (long * i) / n, g = kit.ground(x, y);
    if (g > -0.4) continue;
    kit.post([x, y], g - 0.3, -0.1, 0.18, frame);
    if (y < 0 && i < n && g < -1.2) kit.fine(() => kit.beam([x, y, g + 0.2], [x + long / n, y, -0.2], 0.08, 0.12, frame));
  }
  // The long walls and the slopes, which hang a little between ridge and eaves.
  for (const s of [-1, 1]) {
    sheet([-u, s * v, 0], [u, s * v, 0], [u, s * v, wall], [-u, s * v, wall]);
    const e = v + 0.3, low = wall - 0.1, mid = (wall + ridge) / 2 - 0.12;
    sheet([-u - 0.15, s * e, low], [u + 0.15, s * e, low], [u + 0.15, s * v * 0.5, mid], [-u - 0.15, s * v * 0.5, mid]);
    sheet([-u - 0.15, s * v * 0.5, mid], [u + 0.15, s * v * 0.5, mid], [u + 0.15, 0, ridge], [-u - 0.15, 0, ridge]);
  }
  // The west end is closed. The end on Second has a wide way in under the gable.
  sheet([-u, v, 0], [-u, -v, 0], [-u, -v, wall], [-u, 0, ridge - 0.05], [-u, v, wall]);
  const o = Math.min(1.7, v * 0.4), top = Math.min(wall - 0.1, 2.3);
  for (const s of [-1, 1]) sheet([u, s * v, 0], [u, s * o, 0], [u, s * o, wall], [u, s * v, wall]);
  sheet([u, -v, wall], [u, v, wall], [u, 0, ridge - 0.05]);
  if (wall > top + 0.15) sheet([u, -o, top], [u, o, top], [u, o, wall], [u, -o, wall]);
  kit.solid(-u, -v, u, v);
  // Poles inside carry the ridge, ropes hold the eaves.
  kit.fine(() => {
    for (let i = 0; i <= 3; i++) kit.post([-u + 0.3 + ((long - 0.6) * i) / 3, 0], 0, ridge - 0.1, 0.12, frame);
    for (const x of [-u + 0.1, u - 0.1]) kit.post([x, 0], ridge, ridge + 0.5, 0.07, frame);
  });
});
