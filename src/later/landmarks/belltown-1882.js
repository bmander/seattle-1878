// Belltown behind Front and Blanchard Streets as Watkins's plate 5227 shows it, photograph BE, taken
// from the hill at Lenora in the autumn of 1882: the house under the camera, the stable, the cottages
// behind Front Street, the barn on Bell and the sheds under new boards.
//
// Measured in BE with the camera of seattle/fits/fit_belltown.py: south and east sides, roofs, windows
// and chimneys. Where a wall stands along the line of sight is read from the map of 1884 where that has
// the building. BE sees no north and no west side, and what stands there is a guess.
//
// The frame is that of belltown-parts.js: e metres east of the middle of Front, s metres north of
// Stewart, along the streets, and elevations.
import { register } from "./index.js";
import { dwelling } from "../houses.js";
import { mass } from "../mass.js";
import { battens, courses, house, shingle } from "./belltown-parts.js";
import { door } from "./church-parts.js";

// New boards, nearly white in the sun.
const pale = "boards/canvas";
// The joints of a roof of boards that run down the slope. a and b are the ends of its eave, c and d
// those of its ridge, d over a.
const joints = (kit, [a, b, c, d], every = 0.3) => kit.fine(() => {
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / every));
  for (let i = 1; i < n; i++) {
    const on = (p, q) => p.map((v, k) => v + ((q[k] - v) * i) / n + (k === 2 ? 0.03 : 0));
    kit.beam(on(a, b), on(d, c), 0.03, 0.025, kit.rand() < 0.6 ? "plain/tan" : "plain/weathered", { ends: false });
  }
});

// 124 Blanchard, a tall house of two storeys. BE looks down on its roof, on which a ladder hangs, and on
// the chimney of brick that comes out of the nearly flat roof of its kitchen.
const ladder = house(({ kit, Q, stick }) => {
  // Fallen trunks and poles, bleached, that lie in the brush of the slope between the camera and Blanchard.
  kit.fine(() => {
    for (const [thick, ...on] of [[0.08, [77.7, 316, 4.1], [76.4, 319.8, 2.95], [74.9, 325.8, 1.7], [68.3, 346.9, -3.6]], [0.06, [78.5, 318.6, 3.6], [79, 318.8, 3.75]], [0.17, [82.2, 323.5, 3.1], [82.9, 327.5, 2.8]]])
      for (let i = 1; i < on.length; i++) stick(on[i - 1], on[i], thick, "timber/canvas");
  });
  kit.fine(() => {
    const on = (t, e) => [e, 367.35 + t * 4.35, -0.72 + t * 3.24 + 0.1], skin = "plain/weathered";
    for (const e of [80.4, 80.86]) stick(on(0.08, e), on(1.01, e), 0.07, skin);
    for (let i = 1; i < 12; i++) stick(on(0.08 + i * 0.0775, 80.4), on(0.08 + i * 0.0775, 80.86), 0.05, skin);
    // The brick of the chimney has a wider top.
    kit.box(Q(80.28, 365.78, -1.22), Q(80.92, 366.42, -1.02), "brick/darkbrick", { under: true });
    // Boards along the ridge, and one that stands up at its west end.
    for (const w of [-1, 1]) kit.quad(...((q) => (w < 0 ? q : [q[1], q[0], q[3], q[2]]))([Q(76.9, 371.7 + w * 0.2, 2.02), Q(83.8, 371.7 + w * 0.2, 2.02), Q(83.8, 371.7, 2.2), Q(76.9, 371.7, 2.2)]), "plain/white");
    stick([77.35, 371.7, 2.1], [77.4, 371.7, 3.0], 0.1, "plain/white");
  });
});
// The walls and the roof of the house are those of an ordinary one, in the frame of its record.
register("house-blanchard-124", (kit, record, plan) => (dwelling(kit, plan), ladder(kit, record, plan)));

// The stable: black old boards under a roof of pale shingles, with one small window to the south.
register("stable-blanchard", house(({ kit, P, Q, Z, part, north, side, stick }) => {
  const [W, E, S, N, eave, ridge, foot] = [54.65, 58.8, 413, 418.2, -10.7, -8.85, -14.45];
  const dark = kit.facade({ on: "boards", paint: "pile", trim: "pile", bays: 0, foot: "boards" });
  kit.body([part(W, S, E, N, eave, ridge, { ridge: "in", over: 0.25, skin: "roof/weathered", trim: "weathered" })], { facade: dark });
  for (const [a, b, top] of [[[W, S], [E, S], eave], [[E, S], [E, N], eave]]) battens(kit, P(...a), P(...b), Z(foot), Z(top), 0.3);
  const m = (W + E) / 2;
  courses(kit, [Q(E + 0.25, S - 0.25, eave - 0.2), Q(E + 0.25, N + 0.25, eave - 0.2), Q(m, N + 0.25, ridge), Q(m, S - 0.25, ridge)], 12, "roof/weathered");
  courses(kit, [Q(W - 0.25, N + 0.25, eave - 0.2), Q(W - 0.25, S - 0.25, eave - 0.2), Q(m, S - 0.25, ridge), Q(m, N + 0.25, ridge)], 12, "roof/weathered");
  side([W, S], [E, S], 2.75, -13.65, 1.15, 0.95, { trim: "weathered", bars: [4, 1], ring: 0.09 });
  door(kit, P(E, S), P(E, N), { x: 3, y: Z(foot), w: 1.4, h: 2.2, light: 0.05, trim: "pile", paint: "pile" });
  // A long pale board along the west slope.
  kit.fine(() => stick([W - 0.2, S - 0.28, eave - 0.1], [m, S - 0.28, ridge + 0.07], 0.05, "plain/weathered", 0.12));
}));

// The long cottage behind Front Street. Its roof runs along the lot, with a chimney on the ridge.
register("cottage-behind-front", house(({ kit, P, Q, Z, part, white, side }) => {
  const [W, E, S, N, eave, ridge] = [18.2, 26.8, 467.4, 472, -18.7, -16.3];
  kit.body([part(W, S, E, N, eave, ridge, { ridge: "across", over: 0.25, skin: "roof/weathered" })], { facade: white });
  const mid = (S + N) / 2;
  courses(kit, [Q(W - 0.25, S - 0.25, eave - 0.2), Q(E + 0.25, S - 0.25, eave - 0.2), Q(E + 0.25, mid, ridge), Q(W - 0.25, mid, ridge)], 13, "roof/weathered");
  side([W, S], [E, S], 3.1, -21, 0.75, 1.55);
  side([W, S], [E, S], 7.2, -20.4, 0.55, 0.9);
  door(kit, P(W, S), P(E, S), { x: 5.4, y: Z(-21.6), w: 0.85, h: 2, light: 0.2, trim: "white", paint: "grey" });
  side([E, S], [E, N], 2.3, -20.9, 0.75, 1.5);
  for (const x of [2, 6.4]) side([E, N], [W, N], x, -20.9, 0.75, 1.5);
  kit.chimney(P(23, mid), Z(-17), Z(-15.1), { wide: 0.5, deep: 0.5 });
  // A brick chimney or a stack of boxes stands at the west gable.
  kit.box(Q(17.6, S + 0.6, -21.6), Q(18.2, S + 1.2, -16.9), "brick/darkbrick");
}));

// The cottage with the lean-tos. The wall to the south and the bright roof run along the lot; the part
// behind them, which the map has, does not show.
register("cottage-lean-tos", house(({ kit, P, Q, Z, part, white, side }) => {
  const [W, E, S, N, eave, ridge] = [27.6, 35.0, 460.7, 465.3, -19.3, -17.1], mid = (S + N) / 2, floor = -21.7;
  const main = part(W, S, E, N, eave, ridge, { ridge: "across", over: 0.25, skin: "roof/weathered" });
  const back = part(29.7, N, 34.1, 470.7, -19.4, -17.5, { ridge: "in", over: 0.25 });
  kit.body([main, back], { facade: white });
  courses(kit, [Q(W - 0.25, S - 0.25, eave - 0.2), Q(E + 0.25, S - 0.25, eave - 0.2), Q(E + 0.25, mid, ridge), Q(W - 0.25, mid, ridge)], 13, "plain/weathered");
  side([W, S], [E, S], 1.35, -21.25, 0.8, 1.45);
  door(kit, P(W, S), P(E, S), { x: 4.7, y: Z(floor), w: 0.85, h: 1.95, light: 0.1, trim: "white", paint: "pile" });
  side([E, S], [E, N], 2.9, -21, 0.75, 1.4);
  side([34.1, N], [34.1, 470.7], 2.7, -21, 0.75, 1.4);
  // The lean-to at the south-east corner has a roof of new boards that falls to the south.
  const rough = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" });
  kit.body([part(33.5, 458.4, 37.2, S, -20.35, -19.45, { roof: "lean", up: "back", over: 0.2, skin: pale, trim: "weathered" })], { facade: rough });
  joints(kit, [Q(33.3, 458.2, -20.4), Q(37.4, 458.2, -20.4), Q(37.4, S, -19.42), Q(33.3, S, -19.42)]);
  // Another one at the east end, with a stovepipe.
  kit.body([part(E, S + 0.6, 37.6, N - 0.6, -19.9, -19.1, { roof: "lean", up: "left", over: 0.2, skin: pale, trim: "weathered" })], { facade: rough });
  joints(kit, [Q(37.8, S + 0.4, -19.95), Q(37.8, N - 0.4, -19.95), Q(E, N - 0.4, -19.07), Q(E, S + 0.4, -19.07)]);
  kit.cylinder(P(36.9, 463.2), Z(-20), Z(-18.2), 0.09, 0.09, { sides: 8, skin: "plain/iron" });
}));

// A shed of dark boards under a roof of new ones that falls to the east, as five in BE do. low and
// high are the elevations of its eaves, and open says that the south side has posts and no wall.
const boardShed = (W, S, E, N, low, high, foot, { open = false, dark = "pile" } = {}) => house(({ kit, P, Q, Z, part, stick }) => {
  const rough = kit.facade({ on: "boards", paint: dark, trim: dark, bays: 0, foot: "boards" }), none = kit.facade({ on: "boards", paint: "black", trim: "black", bays: 0, foot: "boards" });
  kit.body([part(W, S, E, N, low, high, { roof: "lean", up: "left", over: 0.22, skin: pale, trim: "weathered" })], { dress: (s) => (open && s.side === "front" ? none : rough) });
  joints(kit, [Q(E + 0.22, S - 0.22, low), Q(E + 0.22, N + 0.22, low), Q(W - 0.1, N + 0.22, high + 0.03), Q(W - 0.1, S - 0.22, high + 0.03)], 0.34);
  if (!open) battens(kit, P(W, S), P(E, S), Z(foot), Z(low), 0.3);
  battens(kit, P(E, S), P(E, N), Z(foot), Z(low), 0.3);
  if (open) for (const e of [W + 0.1, (W + E) / 2, E - 0.1]) stick([e, S - 0.06, foot], [e, S - 0.06, low + ((E - e) / (E - W)) * (high - low) - 0.05], 0.13, "timber/weathered");
  else door(kit, P(W, S), P(E, S), { x: (E - W) * 0.3, y: Z(foot), w: 0.9, h: Math.min(1.9, low - foot - 0.15), light: 0.02, trim: dark, paint: dark });
});
register("shed-front-south-of-bell", boardShed(31.3, 429.2, 35.5, 433.6, -18.6, -17.35, -21));
register("shed-behind-the-wing", boardShed(33.8, 435.2, 37.1, 439.5, -18.15, -17.3, -20.6));
register("shed-over-blanchard", boardShed(28.7, 397.4, 32.4, 402.8, -17.2, -16.2, -20.4));
register("shed-new-boards-bell", house(({ kit, P, Q, Z, part }) => {
  const [W, E, S, N, eave, ridge, foot] = [51.4, 55.3, 543.2, 550.4, -19.35, -17.9, -21.9];
  const rough = kit.facade({ on: "boards", paint: "pile", trim: "weathered", bays: 0, foot: "boards" });
  kit.body([part(W, S, E, N, eave, ridge, { ridge: "across", over: 0.2, skin: pale, trim: "weathered" })], { facade: rough });
  const m = (S + N) / 2;
  joints(kit, [Q(W - 0.2, S - 0.2, eave - 0.1), Q(E + 0.2, S - 0.2, eave - 0.1), Q(E + 0.2, m, ridge), Q(W - 0.2, m, ridge)], 0.36);
  battens(kit, P(W, S), P(E, S), Z(foot), Z(eave), 0.32);
}));

// The barn at 112 Bell. Its main roof goes on over an open lean-to on the west side. It has a wide door
// and a hatch over it.
register("barn-bell-112", house(({ kit, P, Q, Z, low, part, stick }) => {
  const [L, W, E, S, N, foot] = [37.6, 40.9, 45.8, 528.5, 536.3, -22.2], [eave, ridge, out] = [-18.25, -15.5, -19.85], mid = (W + E) / 2;
  const rough = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" });
  const main = part(W, S, E, N, eave, ridge, { ridge: "in", over: 0.3, skin: "roof/weathered", trim: "weathered" });
  const lean = part(L, S + 0.1, W, N - 0.2, out, eave + 0.05, { roof: "lean", up: "right", over: 0.25, skin: "roof/weathered", trim: "weathered" });
  kit.body([main, lean], { facade: rough });
  for (const [a, b, top] of [[[W, S], [E, S], eave], [[E, S], [E, N], eave], [[L, S + 0.1], [W, S + 0.1], out]]) battens(kit, P(...a), P(...b), Z(foot), Z(top), 0.33);
  courses(kit, [Q(E + 0.3, S - 0.3, eave - 0.3), Q(E + 0.3, N + 0.3, eave - 0.3), Q(mid, N + 0.3, ridge), Q(mid, S - 0.3, ridge)], 14, "roof/weathered");
  const p = kit.onWall(P(W, S), P(E, S)), black = (x0, x1, z0, z1) => kit.plane([p(x0, Z(z0), 0.05), p(x1, Z(z0), 0.05), p(x1, Z(z1), 0.05), p(x0, Z(z1), 0.05)], "plain/black");
  black(1.2, 4.55, foot + 0.05, -19.3);
  black(2.1, 3.25, -18.75, -17.2);
  kit.fine(() => {
    // Posts and beams of the doorway, and what one sees of the loft.
    for (const x of [1.15, 4.6]) kit.bar(p, x - 0.08, x + 0.08, Z(foot), Z(-19.2), 0.09, "plain/weathered");
    kit.bar(p, 1.07, 4.68, Z(-19.32), Z(-19.17), 0.1, "plain/weathered");
    for (const x of [2.05, 3.3]) kit.bar(p, x - 0.05, x + 0.05, Z(-18.8), Z(-17.15), 0.09, "plain/weathered");
    // The lean-to stands open, with a brace.
    const q = kit.onWall(P(L, S + 0.1), P(W, S + 0.1));
    kit.plane([q(0.9, Z(foot + 0.05), 0.05), q(2.6, Z(foot + 0.05), 0.05), q(2.6, Z(-19.7), 0.05), q(0.9, Z(-19.95), 0.05)], "plain/black");
    stick([L + 1, S + 0.02, -19.95], [L + 2.4, S + 0.02, -21.4], 0.05, "plain/weathered", 0.14);
  });
  // A white post at the corner to the east.
  stick([E + 0.75, S - 0.2, Math.min(foot, low(E + 0.75, S - 0.2))], [E + 0.75, S - 0.2, -18.9], 0.16, "plain/white");
}));

// A frame of white posts under a small roof, dark inside.
register("covered-closet", house(({ kit, record, P, Q, Z, part, stick }) => {
  const [W, E, S, N, eave, ridge, foot] = [31.3, 33.1, 417, 418.8, -18.0, -17.4, -20.4];
  const dark = kit.facade({ on: "boards", paint: "black", trim: "white", bays: 0, foot: "boards" }), white = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0, foot: "boards" });
  kit.body([part(W, S, E, N, eave, ridge, { ridge: "across", over: 0.22, skin: "roof/weathered" })], { dress: (s) => (s.side === "front" ? dark : white) });
  for (const [e, w] of [[W + 0.22, 0.44], [E - 0.2, 0.36]]) stick([e, S - 0.05, foot], [e, S - 0.05, eave], w, "plain/white", 0.08);
}));

// The house below Front between Bell and Battery, 250 metres away: a gabled wing to the south, the main
// roof behind it, and a porch under a bright roof in the corner between them.
register("house-porch-below-front", house(({ kit, P, Q, Z, part, white, side, stick }) => {
  const [w, w2, e, s, s2, n, foot] = [-36.8, -32.7, -25.2, 609.1, 611.2, 617.2, -25.1], eave = -21.9, ridge = -19.7;
  const main = part(-34.4, s2, e, n, eave, ridge, { ridge: "across", over: 0.25, skin: "roof/weathered" });
  const wing = part(w, s, w2, 615, -22.4, -20.95, { ridge: "in", over: 0.2, skin: "roof/weathered" });
  kit.body([main, wing], { facade: white });
  side([w, s], [w2, s], 2.35, -24, 0.75, 1.5);
  const p = kit.onWall(P(w2, s2), P(e, s2));
  kit.plane([p(0.3, Z(foot + 0.1), 0.05), p(4.9, Z(foot + 0.1), 0.05), p(4.9, Z(-22.4), 0.05), p(0.3, Z(-22.4), 0.05)], "plain/pile");
  kit.body([part(w2 + 0.3, s + 0.3, e - 0.7, s2, -22.05, -21.45, { roof: "lean", up: "back", over: 0.12, skin: pale })], { facade: kit.facade({ on: "boards", paint: "pile", trim: "white", bays: 0, foot: "boards" }) });
  for (const x of [w2 + 0.4, -30.3, -28, e - 0.8]) stick([x, s + 0.22, foot], [x, s + 0.22, -22.1], 0.12, "plain/white");
  side([e, s2], [e, n], 3, -24, 0.75, 1.4);
}));

register("closet-white-hall", house(({ kit, P, Z, part, white }) => {
  kit.body([part(45.1, 599.25, 46.6, 600.75, -17.4, -16.9, { ridge: "in", over: 0.12, skin: "roof/weathered" })], { facade: white });
  door(kit, P(45.1, 599.25), P(46.6, 599.25), { x: 0.75, y: Z(-19.1), w: 0.65, h: 1.55, light: 0.02, trim: "white", paint: "white" });
}));

// 2335 Front, long and low, with a strip of small openings right below the eave of its south wall.
register("saloon-front-2335", house(({ kit, P, Q, Z, part, white, side }) => {
  const [W, E, S, N, eave, ridge] = [-22.3, -10.2, 631, 637, -19.0, -17.0], m = (S + N) / 2;
  kit.body([part(W, S, E, N, eave, ridge, { ridge: "across", over: 0.25, skin: "roof/weathered" })], { facade: white });
  courses(kit, [Q(W - 0.25, S - 0.25, eave - 0.15), Q(E + 0.25, S - 0.25, eave - 0.15), Q(E + 0.25, m, ridge), Q(W - 0.25, m, ridge)], 12, "roof/weathered");
  for (let i = 0; i < 9; i++) side([W, S], [E, S], 2.1 + i * 1.12, -20.55, 0.72, 0.95, { trim: "weathered", bars: [1, 1], ring: 0.08 });
  // The front to the street is a shop's.
  door(kit, P(E, S), P(E, N), { x: 3, y: Z(-23.35), w: 1.1, h: 2.2, light: 0.4, trim: "white", paint: "brown" });
  for (const x of [1.4, 4.6]) side([E, S], [E, N], x, -22.6, 1.3, 1.7);
}));

// The store and dwelling at Front and Battery. A steep white gable to the south crosses its long roof,
// and its eastern slope comes lower than the other.
register("store-battery-front", house(({ kit, P, Q, Z, part, white, side }) => {
  const [W, E, S, N, eave, ridge, foot] = [-23.3, -10.1, 658.6, 665.6, -18.7, -15.4, -24.3], m = (S + N) / 2;
  const main = part(W, S, E, N, eave, ridge, { ridge: "across", over: 0.3, skin: "roof/weathered" });
  const gable = part(-17.4, 655.5, -13, S + 3, -18.6, -15.7, { ridge: "in", over: 0.25, skin: "roof/weathered" });
  kit.body([main, gable], { facade: white });
  kit.body([part(-13, 655.7, -9.9, S, -19.9, -18.65, { roof: "lean", up: "left", over: 0.2, skin: "roof/weathered" })], { facade: white });
  courses(kit, [Q(W - 0.3, S - 0.3, eave - 0.25), Q(E + 0.3, S - 0.3, eave - 0.25), Q(E + 0.3, m, ridge), Q(W - 0.3, m, ridge)], 14, "roof/weathered");
  side([-17.4, 655.5], [-13, 655.5], 2.1, -18, 0.6, 1.25);
  side([-13, 655.7], [-9.9, 655.7], 1.5, -22, 0.8, 1.7);
  // A dark doorway fills the corner to the west, under a small roof.
  const p = kit.onWall(P(-17.4, 655.5), P(-13, 655.5));
  kit.plane([p(0.05, Z(foot + 0.05), 0.05), p(1.95, Z(foot + 0.05), 0.05), p(1.95, Z(-21.1), 0.05), p(0.05, Z(-21.1), 0.05)], "plain/black");
  kit.quad(Q(-17.6, 654.5, -20.95), Q(-15.2, 654.5, -20.95), Q(-15.2, 655.5, -20.4), Q(-17.6, 655.5, -20.4), "roof/weathered");
  door(kit, P(E, S), P(E, N), { x: 3.5, y: Z(foot + 0.05), w: 1.2, h: 2.3, light: 0.4, trim: "white", paint: "brown" });
  for (const [x, z, w] of [[1.5, -23.6, 1.4], [5.5, -23.6, 1.4], [1.7, -20.6, 0.8], [5.3, -20.6, 0.8]]) side([E, S], [E, N], x, z, w, 1.6);
}));

// A low shed of upright boards under a roof of light ones that falls to the south, in the frame of its record.
register("shed-light-roof", (kit, record) => {
  const [w, d] = record.size, high = record.wall, rise = record.rise, q = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  kit.body([mass({ at: [0, 0], size: [w, d], high, rise, roof: "lean", up: "back", over: 0.2, skin: pale, trim: "weathered" })], { facade: kit.facade({ on: "boards", paint: "pile", trim: "pile", bays: 0, foot: "boards" }) });
  q.forEach((a, i) => battens(kit, a, q[(i + 1) % 4], 0, high, 0.3));
  joints(kit, [[-w / 2 - 0.2, -d / 2 - 0.2, high], [w / 2 + 0.2, -d / 2 - 0.2, high], [w / 2 + 0.2, d / 2 + 0.2, high + rise + 0.03], [-w / 2 - 0.2, d / 2 + 0.2, high + rise + 0.03]], 0.34);
});
